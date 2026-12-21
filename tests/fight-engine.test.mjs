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
m = fight(1.2); m.setInput(1, 0, 0, true); m.step(DT); m.press(0, "dink"); ev = run(m, 0.4, (mm) => mm.setInput(1, 0, 0, true));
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
m = fight(1.1); let n = 0; ev = run(m, 1.2, (mm) => { if (n++ % 6 === 0) mm.press(0, "dink"); });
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
