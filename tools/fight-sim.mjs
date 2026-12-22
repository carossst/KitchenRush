// Balancing sims for the Fight mode (not part of CI): plays scripted players against the computer at every level.
// Run: node tools/fight-sim.mjs [matches per level, default 40]
import { readFileSync } from "node:fs";
import vm from "node:vm";

const win = {};
vm.createContext({ window: win, Math, Object, console });
vm.runInContext(readFileSync(new URL("../fight-engine.js", import.meta.url), "utf8"), vm.createContext(Object.assign({ window: win })));
const E = win.KR_FIGHT_ENGINE;

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Scripted players. "novice": walks in and presses buttons at random, never guards or steps.
// "steady": a club player who reacts in 0.3 s, guards or steps, punishes and mixes in smashes on a guard.
function bot(kind, m, rng) {
  const st = { next: 0, seen: 0, react: -1, guardUntil: 0, pun: 0 };
  return (dt) => {
    const me = m.f[0], o = m.f[1], d = m.dist(), now = m.time;
    if (m.phase !== "fight") { m.setInput(0, 0, 0, false); return; }
    if (kind === "masher") {
      // Taps a button ten times a second, the way many people play a fighting game on a phone at first.
      if (now >= st.next) {
        st.next = now + 0.1;
        const r = rng();
        if (me.meter >= 100) m.press(0, "super");
        else if (d < 2.1) m.press(0, r < 0.45 ? "dink" : r < 0.7 ? "drive" : r < 0.82 ? "smash" : r < 0.9 ? "step" : "dink");
      }
      m.setInput(0, d > 1.5 ? 1 : 0, 0, rng() < 0.03);
      return;
    }
    if (kind === "novice") {
      if (now >= st.next) {
        st.next = now + 0.25 + rng() * 0.25;
        if (me.meter >= 100) m.press(0, "super");
        else if (d < 2.1) { const w = ["dink", "dink", "drive", "smash", "low", "special", "throw"][Math.floor(rng() * 7)]; m.press(0, w, ["n", "f", "b"][Math.floor(rng() * 3)]); }
      }
      m.setInput(0, d > 1.4 ? 1 : 0, 0, false);
      return;
    }
    // steady (and "skilled": quicker, and times its guard to parry about half the time)
    const sk = kind === "skilled";
    // v85: breaks a throw now and then, crouches for a low it sees coming.
    if (me.state === "grabbed") { if (!st.inGrab) { st.inGrab = true; st.techAt = now + (sk ? 0.2 : 0.3); } if (now >= st.techAt && st.techAt) { st.techAt = 0; if (rng() < (sk ? 0.5 : 0.3)) m.press(0, "throw"); } m.setInput(0, 0, 0, false); return; }
    st.inGrab = false;
    if (o.state === "atk" && o.atkId !== st.seen) { st.seen = o.atkId; st.react = now + (sk ? 0.2 : 0.28) + rng() * 0.12; st.done = false; }
    const p = E.phaseOf(o);
    if (o.state === "atk" && !st.done && now >= st.react && p !== "rec" && E.free(me)) {
      st.done = true; const mv = o.move, toHit = mv.start - o.st;
      if (mv.hi === "low" && !mv.unblock) { if (rng() < (sk ? 0.6 : 0.4)) { st.guardUntil = now + 0.35; st.low = true; } }
      else if (sk && !mv.unblock && toHit > 0.12 && rng() < 0.5) { st.parryAt = now + toHit - 0.08; st.guardUntil = st.parryAt + 0.3; st.low = false; }
      else if (mv.kind === "v" || (mv.kind === "p" && !mv.home)) { if (rng() < 0.55) m.press(0, "step"); else if (!mv.crush && !mv.unblock) st.guardUntil = now + 0.35; }
      else if (!mv.unblock && rng() < 0.6) st.guardUntil = now + 0.3;
    }
    if (st.parryAt && now < st.parryAt) { m.setInput(0, 0, 0, false); return; }
    st.parryAt = 0;
    if (o.state === "atk" && p === "rec" && o.atkId !== st.pun && E.free(me) && now >= st.guardUntil) {
      st.pun = o.atkId; if (d < 2.1 && rng() < 0.6) m.press(0, "drive");
    }
    if (o.state === "crush" && d < 2) m.press(0, "drive");
    if (now < st.guardUntil) { m.setInput(0, 0, 0, true, !!st.low); return; }
    st.low = false;
    if (now >= st.next) {
      st.next = now + 0.3 + rng() * 0.2;
      if (me.meter >= 100 && d < 2.2) m.press(0, "super");
      else if (d < 2 && rng() < 0.6) {
        const r2 = rng();
        if (o.state === "block") m.press(0, r2 < 0.4 ? "smash" : r2 < 0.7 ? "low" : d < 1.2 ? "throw" : "smash");
        else if (r2 < 0.2) m.press(0, "special", ["n", "f", "b"][Math.floor(rng() * 3)]);
        else m.press(0, r2 < 0.6 ? "dink" : "drive");
      }
    }
    // Strings (v84): after a hit lands, goes on with a Dink, a Drive or a Smash.
    if (me.state === "atk" && me.move && me.landed && me.atkId !== st.link) {
      st.link = me.atkId; const id = me.move.id, r = rng();
      if (id === "drive" && r < 0.4) m.press(0, "smash");
      else if ((id === "dink" || id === "dink2") && r < 0.8) m.press(0, r < 0.5 ? "dink" : "drive");
    }
    if (o.state === "down" && o.airborne && !o.ko && d < 1.7 && E.free(me) && rng() < 0.3) m.press(0, "dink");
    m.setInput(0, d > 1.7 ? 1 : d < 1.1 ? -0.6 : 0, 0, false);
  };
}

function play(kind, level, seed, difficulty) {
  const rng = seeded(seed);
  const skill = E.aiSkill(level, { difficulty, first: false });
  const m = new E.Match({ rng, you: { sup: "power" }, them: { sup: skill.sup, hp: skill.boss ? E.C.BOSS_HP : E.C.HP, dmg: skill.dmg } });
  const ai = new E.AI(m, 1, skill, rng), me = bot(kind, m, rng);
  const dt = 1 / 60; let t = 0, rounds = 0, ko = 0, ring = 0, time = 0, roundLen = [], start = 0;
  while (m.phase !== "over" && t < 600) {
    me(dt); ai.tick(dt);
    const ev = m.step(dt); t += dt;
    for (const e of ev) {
      if (e.type === "fight") start = t;
      if (e.type === "ko") { rounds++; roundLen.push(t - start); if (e.how === "ko") ko++; else if (e.how === "ringout") ring++; else time++; }
    }
  }
  return { won: m.winner === 0, rounds, ko, ring, time, len: roundLen.reduce((a, b) => a + b, 0) / (roundLen.length || 1), stalled: t >= 600 };
}

const N = Number(process.argv[2]) || 40;
for (const diff of ["standard"]) {
  console.log("difficulty", diff);
  for (const kind of ["masher", "novice", "steady", "skilled"]) {
    const row = [];
    for (let lv = 0; lv < 8; lv++) {
      let w = 0, r = 0, ko = 0, ring = 0, time = 0, len = 0, stall = 0;
      for (let i = 0; i < N; i++) { const x = play(kind, lv, 1000 * lv + i + (kind === "steady" ? 77 : kind === "skilled" ? 155 : 0), diff); w += x.won; r += x.rounds; ko += x.ko; ring += x.ring; time += x.time; len += x.len; stall += x.stalled; }
      row.push(`L${lv + 1} ${w}/${N} (ko ${ko} out ${ring} time ${time}, ${(len / N).toFixed(0)}s${stall ? " STALL " + stall : ""})`);
    }
    console.log(kind.padEnd(7), row.join(" | "));
  }
}
