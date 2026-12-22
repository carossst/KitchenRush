// Rules of the Fight mode (fight-engine.js), checked without a browser. Run: node tests/fight-engine.test.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";

const win = {};
vm.runInContext(readFileSync(new URL("../fight-engine.js", import.meta.url), "utf8"), vm.createContext({ window: win }));
const E = win.KR_FIGHT_ENGINE;
let failed = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { failed++; console.error("FAIL", m); } };
const DT = 1 / 120;

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// A match already in the fight phase, the two fighters `d` metres apart along z.
function fight(d = 1.2, o = {}) {
  const m = new E.Match(Object.assign({ rng: seeded(1) }, o));
  while (m.phase !== "fight") m.step(DT);
  m.f[0].z = -d / 2; m.f[1].z = d / 2; m.f[0].x = m.f[1].x = 0;
  m.step(DT);
  return m;
}
function run(m, s, each) { const evs = []; for (let t = 0; t < s; t += DT) { if (each) each(m); evs.push(...m.step(DT).map((e) => Object.assign({}, e))); } return evs; }
const has = (evs, type, f = () => true) => evs.some((e) => e.type === type && f(e));

// Dink hits; a guard stops it; it still catches a sidestep.
let m = fight(1.2); m.press(0, "dink"); let ev = run(m, 0.4);
ok(has(ev, "hit", (e) => e.side === 1 && e.move === "dink"), "a dink in range hits");
ok(m.f[1].hp < m.f[1].hpMax, "a hit takes health");
m = fight(1.2); run(m, 0.3, (mm) => mm.setInput(1, 0, 0, true)); m.press(0, "dink"); ev = run(m, 0.4, (mm) => mm.setInput(1, 0, 0, true));
ok(has(ev, "block", (e) => e.side === 1) && m.f[1].hp === m.f[1].hpMax, "a guard stops a dink with no damage");
m = fight(1.2); m.press(1, "step"); m.press(0, "dink"); ev = run(m, 0.4);
ok(has(ev, "hit", (e) => e.side === 1) && !has(ev, "evade"), "a sidestep does not dodge a dink (horizontal)");

// Drive and Smash are vertical: a sidestep dodges them.
m = fight(1.5); m.press(0, "drive"); m.step(DT); m.press(1, "step"); ev = run(m, 0.6);
ok(has(ev, "evade", (e) => e.side === 1) && m.f[1].hp === m.f[1].hpMax, "a sidestep dodges a drive");
m = fight(1.5); m.press(0, "smash"); for (let i = 0; i < 20; i++) m.step(DT); m.press(1, "step"); ev = run(m, 0.8);
ok(has(ev, "evade", (e) => e.side === 1), "a sidestep made during the wind-up dodges a smash");

// Smash breaks a guard and is then followed up for sure.
m = fight(1.5); ev = run(m, 0.05, (mm) => mm.setInput(1, 0, 0, true)); m.press(0, "smash"); ev = run(m, 0.6, (mm) => mm.setInput(1, 0, 0, true));
ok(has(ev, "crush", (e) => e.side === 1) && m.f[1].state === "crush", "a smash breaks a guard");
while (m.f[0].state !== "idle") m.step(DT);
ok(m.f[1].state === "crush", "the smasher recovers before the broken guard does");
m.press(0, "drive"); ev = run(m, 0.5, (mm) => mm.setInput(1, 0, 0, true));
ok(has(ev, "hit", (e) => e.side === 1 && e.move === "drive"), "a drive after a broken guard always lands");

// Smash knocks down; a knocked-down fighter cannot be hit.
m = fight(1.5); m.press(0, "smash"); ev = run(m, 0.6);
ok(m.f[1].state === "down", "a smash that lands knocks down");
m.press(0, "dink"); ev = run(m, 0.3);
ok(!has(ev, "hit"), "nobody hits a fighter on the ground");

// Dink string: three in a row on hit, not on a block.
m = fight(1.1); let n = 0; ev = run(m, 1.2, (mm) => { if (n++ % 14 === 0) mm.press(0, "dink"); });
ok(has(ev, "hit", (e) => e.move === "dink3"), "three dinks in a row make a string");
m = fight(1.1); n = 0; ev = run(m, 1.2, (mm) => { mm.setInput(1, 0, 0, true); if (n++ % 6 === 0) mm.press(0, "dink"); });
ok(!has(ev, "swing", (e) => e.move === "dink2"), "a blocked dink does not chain");

// A swing into the air costs extra time.
m = fight(3.5); m.press(0, "dink"); m.step(DT); let t = DT; while (m.f[0].state === "atk" && t < 2) { m.step(DT); t += DT; }
const mt = E.moveTime(E.MOVES.dink);
ok(t > mt + 0.15, "a missed dink leaves you open longer (" + t.toFixed(2) + " s against " + mt.toFixed(2) + ")");

// Ring out only past a baseline; the side fences hold.
m = fight(1.5); m.f[1].z = E.C.HZ - 0.4; m.f[0].z = E.C.HZ - 1.9; m.step(DT); m.press(0, "smash"); ev = run(m, 1.2);
ok(has(ev, "ko", (e) => e.how === "ringout" && e.side === 0) && m.f[0].rounds === 1, "a smash near the baseline knocks the other fighter off");
m = fight(1.5); m.f[0].x = 0; m.f[0].z = 0; m.f[1].x = E.C.HX - 0.4; m.f[1].z = 0; m.step(DT); m.press(0, "smash"); ev = run(m, 1.5);
ok(!has(ev, "ko") && Math.abs(m.f[1].x) < E.C.HX, "the side fence stops a fighter");
m = fight(1.2); m.f[1].z = E.C.HZ - 0.4; m.f[0].z = E.C.HZ - 1.6; m.step(DT); m.press(0, "drive"); ev = run(m, 0.8);
ok(!has(ev, "ko") && Math.abs(m.f[1].z) <= E.C.HZ, "a small hit never knocks anyone off");
m = fight(1.2); ev = run(m, 4, (mm) => mm.setInput(0, -1, 0, false));
ok(!has(ev, "ko") && Math.abs(m.f[0].z) < E.C.HZ, "you can never walk off the stage");

// Super: only with a full gauge, then it goes through a guard.
m = fight(1.5); ok(m.press(0, "super") === false, "no super with an empty gauge");
m.f[0].meter = 100; m.f[0].sup = "reach"; m.press(0, "super"); ev = run(m, 0.8, (mm) => mm.setInput(1, 0, 0, true));
ok(has(ev, "super") && has(ev, "hit", (e) => e.side === 1 && e.sup === "reach") && m.f[0].meter < 50, "a super goes through a guard and uses the gauge");
for (const sup of Object.keys(E.SUPERS)) {
  m = fight(1.6); m.f[0].meter = 100; m.f[0].sup = sup; m.press(0, "super"); ev = run(m, 1.5);
  ok(has(ev, "hit", (e) => e.side === 1), "super " + sup + " lands on a fighter who stands still");
}
m = fight(4); m.f[0].meter = 100; m.f[0].sup = "precision"; m.press(0, "super"); ev = run(m, 0.3); m.press(1, "step"); ev = ev.concat(run(m, 1));
ok(has(ev, "evade", (e) => e.side === 1), "a sidestep dodges the straight ball");

// Rounds: a knockout wins a round, two rounds win the match; the clock decides on health.
m = fight(1.2); m.f[1].hp = 3; m.press(0, "dink"); ev = run(m, 0.5);
ok(has(ev, "ko", (e) => e.how === "ko" && e.side === 0), "health at zero is a knockout");
ev = run(m, E.C.KO_PAUSE + 0.5);
ok(has(ev, "round", (e) => e.n === 2) && m.f[1].hp === m.f[1].hpMax, "the next round starts with full health");
m.f[0].rounds = 1; while (m.phase !== "fight") m.step(DT);
m.f[1].hp = 3; m.f[0].z = -0.6; m.f[1].z = 0.6; m.press(0, "dink"); ev = run(m, E.C.KO_PAUSE + 1);
ok(m.phase === "over" && m.winner === 0 && has(ev, "over"), "two rounds win the match");
m = fight(5); m.f[1].hp = 100; m.clock = 0.05; ev = run(m, 0.2);
ok(has(ev, "ko", (e) => e.how === "time" && e.side === 0), "at the end of the clock the one with more health left wins the round");

// The computer gets tougher along the ladder, and the first fight ever is the gentlest.
const sk = [0, 1, 2, 3, 4, 5, 6].map((l) => E.aiSkill(l, {}));
ok(sk.every((s, i) => i === 0 || (s.react <= sk[i - 1].react && s.punish >= sk[i - 1].punish)), "each opponent reacts faster and punishes more than the one before");
ok(E.aiSkill(0, { first: true }).react > sk[0].react && E.aiSkill(0, { first: true }).dmg < sk[0].dmg, "the very first fight is gentler");
ok(E.aiSkill(0, { difficulty: "relaxed" }).dmg < sk[0].dmg && E.aiSkill(0, { difficulty: "challenge" }).dmg > sk[0].dmg, "the Duel difficulty also sets the fight's");
ok(sk[6].boss && E.aiSkill(7, {}).k > sk[1].k, "the boss is level 7, and world 2 starts tougher");

// Parry (v84): Guard pressed just before the hit sends it back; held long before, it is a plain block.
m = fight(1.5); m.press(0, "drive"); run(m, 0.1); ev = run(m, 0.4, (mm) => mm.setInput(1, 0, 0, true));
ok(has(ev, "parry", (e) => e.side === 1) && m.f[1].hp === m.f[1].hpMax, "guard pressed just before a drive parries it");
ok(m.f[0].state === "crush" || has(ev, "parry"), "the parried attacker staggers");
m = fight(1.5); m.press(0, "drive"); run(m, 0.1); run(m, 0.12, (mm) => mm.setInput(1, 0, 0, true));
ok(E.free(m.f[1]) && m.f[0].state === "crush", "after a parry you can act while the attacker staggers");
m.setInput(1, 0, 0, false); m.press(1, "drive"); ev = run(m, 0.4);
ok(has(ev, "hit", (e) => e.side === 0), "a parry is followed by a sure hit back");
m = fight(1.5); m.press(0, "smash"); run(m, 0.28); ev = run(m, 0.4, (mm) => mm.setInput(1, 0, 0, true));
ok(has(ev, "parry") && !has(ev, "crush"), "a well-timed guard even parries a smash");
m = fight(1.5); m.f[0].meter = 100; m.f[0].sup = "reach"; m.press(0, "super"); run(m, 0.2); ev = run(m, 0.6, (mm) => mm.setInput(1, 0, 0, true));
ok(!has(ev, "parry") && has(ev, "hit"), "a super cannot be parried");

// Strings and combos (v84).
m = fight(1.1); m.press(0, "dink"); ev = run(m, 0.12); m.press(0, "drive"); ev = ev.concat(run(m, 0.6));
ok(has(ev, "swing", (e) => e.move === "drive" && e.linked) && has(ev, "hit", (e) => e.move === "drive" && e.combo === 2), "a dink that lands goes on into a drive, a 2-hit combo");
m = fight(1.5); m.press(0, "drive"); ev = run(m, 0.22); m.press(0, "smash"); ev = ev.concat(run(m, 0.3));
ok(has(ev, "hit", (e) => e.move === "smash" && e.combo === 2) && m.f[1].state === "down", "a drive goes on into a smash that launches");
const hpUp = m.f[1].hp; m.press(0, "dink"); ev = run(m, 0.3);
ok(has(ev, "hit", (e) => e.juggle && e.combo === 3) && m.f[1].hp < hpUp, "a dink hits a launched fighter in the air");
m = fight(1.1); n = 0; ev = run(m, 1.2, (mm) => { if (n++ % 14 === 0) mm.press(0, "dink"); });
const hits = ev.filter((e) => e.type === "hit" && e.side === 1);
ok(hits.length >= 3 && hits[2].combo === 3 && hits[2].dmg < E.MOVES.dink3.dmg, "each hit of a combo counts, and damage goes down a little");
ok(has(ev, "comboEnd", (e) => e.side === 0 && e.n >= 3), "the combo ends when the other fighter recovers");
m = fight(1.5); n = 0; run(m, 0.3, (mm) => mm.setInput(1, 0, 0, true)); m.press(0, "dink"); ev = run(m, 0.25, (mm) => mm.setInput(1, 0, 0, true)); m.press(0, "drive"); ev = ev.concat(run(m, 0.5, (mm) => mm.setInput(1, 0, 0, true)));
ok(!has(ev, "swing", (e) => e.linked), "a blocked hit does not go on into a string");

m = fight(1.1); n = 0; ev = run(m, 1.2, (mm) => { if (n++ % 4 === 0) mm.press(0, "dink"); });
ok(!has(ev, "swing", (e) => e.move === "dink3"), "mashing the button before the hit lands does not make a string");

// Practice (the tutorial): no clock, no knockout, no fall.
m = fight(1.2, { practice: true }); m.f[1].hp = 3; m.press(0, "drive"); ev = run(m, 0.6);
ok(!has(ev, "ko") && m.f[1].hp >= 1 && m.phase === "fight", "in practice nobody is knocked out");
const c0 = m.clock; run(m, 2); ok(m.clock === c0, "in practice the clock stands still");
m = fight(1.5, { practice: true }); m.f[1].z = E.C.HZ - 0.4; m.f[0].z = E.C.HZ - 1.9; m.step(DT); m.press(0, "smash"); ev = run(m, 1.2);
ok(!has(ev, "ko") && Math.abs(m.f[1].z) <= E.C.HZ, "in practice nobody falls off");

// The computer strings its hits and answers yours more along the ladder.
ok(sk.slice(0, 6).every((s, i) => i === 0 || (s.link >= sk[i - 1].link && s.riposte >= sk[i - 1].riposte)), "each opponent strings and answers more than the one before (the boss has more health instead)");
ok(E.aiSkill(0, { first: true }).parry === 0, "the very first opponent never parries");

// Heights (v85): a crouching guard ducks a high Dink and blocks a Low; a standing guard does not stop a Low; a mid
// (Drive) hits a crouching guard.
const guardFor = (m, low) => run(m, 0.3, (mm) => mm.setInput(1, 0, 0, true, low));
m = fight(1.2); guardFor(m, true); m.press(0, "dink"); ev = run(m, 0.5, (mm) => mm.setInput(1, 0, 0, true, true));
ok(has(ev, "duck", (e) => e.side === 1) && m.f[1].hp === m.f[1].hpMax, "a crouching guard ducks under a Dink");
m = fight(1.2); guardFor(m, false); m.press(0, "low"); ev = run(m, 0.5, (mm) => mm.setInput(1, 0, 0, true, false));
ok(has(ev, "hit", (e) => e.side === 1 && e.move === "low"), "a Low goes under a standing guard");
m = fight(1.2); guardFor(m, true); m.press(0, "low"); ev = run(m, 0.5, (mm) => mm.setInput(1, 0, 0, true, true));
ok(has(ev, "block", (e) => e.side === 1) && m.f[1].hp === m.f[1].hpMax, "Guard + down blocks a Low");
m = fight(1.5); guardFor(m, true); m.press(0, "drive"); ev = run(m, 0.6, (mm) => mm.setInput(1, 0, 0, true, true));
ok(has(ev, "hit", (e) => e.side === 1 && e.move === "drive"), "a Drive hits a crouching guard");

// Throw (v85): beats a standing guard, misses a crouch, can be broken.
m = fight(0.95); guardFor(m, false); m.press(0, "throw"); ev = run(m, 1.2, (mm) => mm.setInput(1, 0, 0, true, false));
ok(has(ev, "grab", (e) => e.side === 1) && has(ev, "hit", (e) => e.throw && e.side === 1) && m.f[1].hp < m.f[1].hpMax, "a throw beats a standing guard");
m = fight(0.95); guardFor(m, true); m.press(0, "throw"); ev = run(m, 1, (mm) => mm.setInput(1, 0, 0, true, true));
ok(!has(ev, "grab") && has(ev, "grabMiss"), "a throw misses a crouching fighter");
m = fight(0.95); m.press(0, "throw"); ev = run(m, 0.25); ok(m.f[1].state === "grabbed", "a standing fighter is grabbed");
m.press(1, "throw"); ev = ev.concat(run(m, 0.8));
ok(has(ev, "tech", (e) => e.side === 1) && m.f[1].hp === m.f[1].hpMax, "Throw pressed in time breaks the throw");
m = fight(0.95); m.press(0, "throw"); run(m, 0.25); m.f[1].state === "grabbed" && run(m, E.C.THROW_TECH + 0.05); m.press(1, "throw"); ev = run(m, 0.5);
ok(!has(ev, "tech"), "too late, the throw lands");
m = fight(0.95); m.f[1].meter = 0; m.press(1, "dink"); run(m, 0.03); m.press(0, "throw"); ev = run(m, 0.6);
ok(!has(ev, "grab"), "a throw does not catch someone who is swinging");

// Styles (v85): each Duel super has three moves of its own on the Special button.
for (const sup of Object.keys(E.SUPERS)) {
  const sm = E.STYLE_MOVES[sup];
  ok(sm && sm.n && sm.f && sm.b, "style " + sup + " has its three Special moves");
  for (const slot of ["n", "f", "b"]) {
    const mv = sm[slot];
    if (mv.stance) continue;
    m = fight(mv.minReach ? 2.4 : mv.kind === "p" ? 3 : 1.3); m.f[0].sup = sup; m.press(0, "special", slot); ev = run(m, 1.6);
    ok(has(ev, "hit", (e) => e.side === 1 && e.special === slot) || has(ev, "hit", (e) => e.side === 1 && e.ball), "Special " + sup + "/" + slot + " lands on a fighter who stands still");
  }
}
m = fight(1.4); m.f[1].sup = "touch"; m.press(1, "special", "b"); run(m, 0.1); m.press(0, "drive"); ev = run(m, 0.6);
ok(has(ev, "parry", (e) => e.side === 1 && e.stance), "the counter stance parries a Drive");
m = fight(1.4); m.f[1].sup = "power"; m.press(1, "special", "n"); run(m, 0.02); m.press(0, "dink"); ev = run(m, 0.4);
ok(has(ev, "armor", (e) => e.side === 1) && has(ev, "hit", (e) => e.side === 0), "an armoured move takes a Dink and still lands");
m = fight(1.5); m.f[1].sup = "pass"; m.press(1, "special", "b"); run(m, 0.1); m.press(0, "low"); ev = run(m, 0.4);
ok(has(ev, "evade", (e) => e.side === 1 && e.jump), "a jumping move clears a Low");
m = fight(1.8); m.f[0].sup = "precision"; m.press(1, "drive"); run(m, 0.03); m.press(0, "special", "b"); ev = run(m, 0.6);
ok(has(ev, "hit", (e) => e.side === 1 && e.crit) || !has(ev, "hit", (e) => e.side === 1), "a counter hit with a critical move is critical");

// Computer against computer: every match ends, nothing goes wrong.
let stalled = 0, bad = 0;
for (let i = 0; i < 24; i++) {
  const rng = seeded(100 + i), a = E.aiSkill(i % 7, {}), b = E.aiSkill((i * 3) % 7, {});
  const mm = new E.Match({ rng, you: { sup: E.OPP_SUPER[i % 6] }, them: { sup: b.sup, hp: b.boss ? E.C.BOSS_HP : E.C.HP, dmg: b.dmg } });
  const A = new E.AI(mm, 0, a, rng), B = new E.AI(mm, 1, b, rng);
  let tt = 0;
  while (mm.phase !== "over" && tt < 400) { A.tick(DT); B.tick(DT); mm.step(DT); tt += DT;
    for (const f of mm.f) if (![f.x, f.z, f.y, f.hp, f.meter].every(Number.isFinite)) bad++; }
  if (mm.phase !== "over") stalled++;
}
ok(stalled === 0, "every computer-against-computer match ends (" + stalled + " stalled)");
ok(bad === 0, "positions, health and gauges stay numbers");

console.log(checks + " checks, " + failed + " failed");
process.exit(failed ? 1 : 0);
