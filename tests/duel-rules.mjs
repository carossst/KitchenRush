// Rule tests for Duel: drives the game's own methods with crafted ball states (the loop is paused), so it
// is fast and deterministic. Needs a static server and `playwright`. Run: node tests/duel-rules.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE_URL || "http://localhost:8123";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
// The old match engine (doubles, Daily, drills); ?single=classic also plays ladder singles on it.
await page.goto(BASE + "/index.html?single=classic");
await page.waitForTimeout(700);
await page.evaluate(() => { const o = KR_UI.prototype._startDuel; KR_UI.prototype._startDuel = function () { window.__ui = this; return o.call(this); }; });
// A player who has already picked a character, so the Duel opens on the select screen (a brand-new player skips it; tested below).
await page.evaluate(() => localStorage.setItem("kr:duel", JSON.stringify({ picked: true })));
await page.click('[data-action="play-duel"]');
await page.waitForTimeout(300);

const results = await page.evaluate(() => {
  const out = [], d0 = window.__ui._duel, T = KR_DUEL._test;
  const t = (name, fn) => { try { const r = fn(); out.push([name, r === true, r === true ? "" : String(r)]); } catch (e) { out.push([name, false, "threw " + e.message]); } };
  const d = d0;
  // Rule checks run with strict timing (later levels); the forgiving early-level timing has its own checks below.
  const fresh = () => { d.save.coached = true; d._startMatch(); d.paused = true; d.phase = "rally"; d.power = null; d.charge = 0; d.score = [0, 0]; d._forgiving = () => false; };
  const forgiving = () => { delete d._forgiving; };
  // Who won the point just played (null while the rally goes on). Scoring is side-out, so the score alone does not say it.
  const won = () => (d.phase === "point" ? d._pointTeam : null);
  const ball = (o) => Object.assign({ x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, live: true, held: false, dead: false, lastHitTeam: 0, bounces: 0, hits: 2, isServe: false, id: ++d.ballId }, o);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b) || ("got " + JSON.stringify(a) + " expected " + JSON.stringify(b));
  const hitter = (x, y) => { d.human.x = x; d.human.y = y; return d.human; };

  t("opponent names follow the language: Rae la Recrue in French, Rookie Rae in English, the others unchanged (v73)", () => {
    const keep = [d.lang, d.t], L = T.LADDER;
    d.lang = "fr"; d.t = d._dict(); const fr = L.map((o) => o.name);
    d.lang = "en"; d.t = d._dict(); const en = L.map((o) => o.name);
    [d.lang, d.t] = keep; d.t = d._dict();
    return eq([fr[0], en[0], fr.slice(1).join("|") === en.slice(1).join("|")], ["Rae la Recrue", "Rookie Rae", true]);
  });
  t("ball into the net: point for the other team", () => { fresh(); d.ball = ball({ y: -0.05, vy: 10 }); d._stepBall(0.016); return eq(won(), 1); });
  t("first bounce out of bounds: point for the other team", () => { fresh(); d.ball = ball({ y: 23, z: 0, vz: -1, hits: 4 }); d._stepBall(0.016); return eq(won(), 1); });
  t("first bounce in bounds: rally continues", () => { fresh(); d.ball = ball({ y: 15, z: 0, vz: -1, hits: 4 }); d._stepBall(0.016); return eq([d.score, d.phase], [[0, 0], "rally"]); });
  t("serve landing in the kitchen is a fault", () => { fresh(); d.ball = ball({ y: 4, z: 0, vz: -1, hits: 1, isServe: true }); d._stepBall(0.016); return eq(won(), 1); });
  t("second bounce wins the point for the hitter", () => { fresh(); d.ball = ball({ y: 15, z: 0, vz: -1, bounces: 1, hits: 4 }); d._stepBall(0.016); return eq(won(), 0); });
  t("ball landing back on the hitter's own side is a net fault", () => { fresh(); d.ball = ball({ y: -8, z: 0, vz: -1, hits: 4 }); d._stepBall(0.016); return eq(won(), 1); });
  t("volley before the 3rd shot is a fault", () => { fresh(); const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12.5, z: 2, lastHitTeam: 1, hits: 1 }); d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0); return eq(won(), 1); });
  t("volley while standing in the kitchen is a fault", () => { fresh(); const h = hitter(0, -3); d.ball = ball({ x: 0, y: -3.5, z: 2, lastHitTeam: 1, hits: 3 }); d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0); return eq(won(), 1); });
  t("Kitchen Pass power allows that volley", () => { fresh(); const h = hitter(0, -3); d.power = { key: "pass", until: d.now + 5 }; d.ball = ball({ x: 0, y: -3.5, z: 2, lastHitTeam: 1, hits: 3 }); const r = d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0); return eq([r, d.score, d.ball.lastHitTeam], [true, [0, 0], 0]); });
  t("legal volley outside the kitchen is returned", () => { fresh(); const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12.5, z: 2, lastHitTeam: 1, hits: 3 }); const r = d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0); return eq([r, d.score, d.ball.vy > 0], [true, [0, 0], true]); });
  t("a dead ball can never be hit", () => { fresh(); const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12.5, z: 2, lastHitTeam: 1, bounces: 1, hits: 3, dead: true }); return eq(d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0), false); });
  t("the same team cannot hit twice in a row", () => { fresh(); const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12.5, z: 2, lastHitTeam: 0, bounces: 1, hits: 3 }); return eq(d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0), false); });
  t("clean shots (no error) always clear the net", () => {
    for (const ay of [-1, -0.5, 0, 0.5, 1]) for (const ax of [-1, 0, 1]) {
      fresh(); const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3 });
      d._launch(h, T.aimToShot(ax, ay, 1), 0, 0);
      let n = 0; while (d.ball.y < 0.5 && n++ < 2000 && d.phase === "rally") d._stepBall(1 / 240);
      if (d.phase !== "rally" || d.score[1] !== 0) return "net fault for aim " + ax + "," + ay;
    }
    return true;
  });
  t("reach power widens the catch radius", () => {
    fresh(); const h = hitter(0, -12); d.ball = ball({ x: 5.5, y: -12, z: 1, lastHitTeam: 1, bounces: 1, hits: 3 });
    const before = d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0);
    fresh(); h.x = 0; h.y = -12; d.power = { key: "reach", until: d.now + 5 }; d.ball = ball({ x: 5.5, y: -12, z: 1, lastHitTeam: 1, bounces: 1, hits: 3 });
    return eq([before, d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0)], [false, true]);
  });
  t("winning a point charges the gauge; the super spends it on one special shot and starts no lasting power (v70)", () => {
    fresh(); d.save.owned = { reach: true }; d.save.player = "reach";
    d._point(0, "winner"); const c1 = d.charge; d.phase = "rally"; d.charge = 3; d._armSuper();
    return eq([c1, d._superShot, d.charge, d._pw("any")], [1, true, 0, false]);
  });
  t("the super cannot start without a full charge", () => { fresh(); d.save.owned = { reach: true }; d.save.player = "reach"; d.phase = "rally"; d.charge = 2; d._armSuper(); return eq([d._superShot, d._pw("any")], [false, false]); });
  t("seeded RNG is reproducible and seed-sensitive", () => {
    const a = T.seeded(42), b = T.seeded(42), c = T.seeded(43), xa = [], xb = [], xc = [];
    for (let i = 0; i < 20; i++) { xa.push(a()); xb.push(b()); xc.push(c()); }
    return eq(xa, xb) === true && JSON.stringify(xa) !== JSON.stringify(xc) && xa.every((v) => v >= 0 && v < 1) ? true : "seed behaviour wrong";
  });
  t("daily info is well formed and stable within a day", () => { const a = T.dailyInfo(), b = T.dailyInfo(); return /^\d{4}-\d{2}-\d{2}$/.test(a.key) && a.idx >= 0 && a.idx < 7 && a.seed === b.seed ? true : "bad daily info"; });
  t("rally ramp: later shots are faster (max +30%)", () => {
    const rate = (hits) => { fresh(); const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits }); d._launch(h, { tx: 0, ty: 15, speed: 30 }, 0, 0); return d.ball.rate; };
    const r1 = rate(1), r12 = rate(12), r40 = rate(40);
    // and the faster clock really moves the ball further per step
    fresh(); d.ball = ball({ x: 0, y: -12, z: 5, vy: 10, rate: 1 }); d._stepBall(0.01); const slow = d.ball.y + 12;
    fresh(); d.ball = ball({ x: 0, y: -12, z: 5, vy: 10, rate: 1.3 }); d._stepBall(0.01); const fast = d.ball.y + 12;
    return (r1 < 1.05 && r12 > 1.25 && r12 <= 1.3001 && r40 === r12 && fast > slow * 1.25) ? true : "rates " + r1 + " / " + r12 + " / " + r40 + " moves " + slow + " vs " + fast;
  });
  t("a capsule spawns in a rally, on the player's half, and not in the Daily", () => {
    fresh(); d.capsule = null; d.capSpawnIn = 0; d.ball = ball({ hits: 3 }); d._capsules(0.016);
    const c = d.capsule; const okSpawn = !!c && c.y < -8 && c.y > -18 && T.POWERS.includes(c.kind);
    fresh(); d.daily = { key: "2026-01-01", idx: 0, seed: 1 }; d.capsule = null; d.capSpawnIn = 0; d.ball = ball({ hits: 3 }); d._capsules(0.016); const none = d.capsule === null; d.daily = null;
    return eq([okSpawn, none], [true, true]);
  });
  t("catching a capsule gives +1 super charge (no random power); an old capsule vanishes", () => {
    fresh(); const h = hitter(3, -12); d.charge = 0; d.capsule = { x: 3, y: -12, kind: "sprint", born: d.now - 2, until: d.now + 5 }; d._capsules(0.016);
    const got = [d.charge, d._pw("any"), d.capsule === null];
    fresh(); d.capsule = { x: 3, y: -12, kind: "sprint", born: d.now - 20, until: d.now - 1 }; d._capsules(0.016);
    return eq([got, d.capsule === null, d._pw("any")], [[1, false, true], true, false]);
  });
  t("the boss: stage 7 is the boss, official scoring, rage triggers at 6 points", () => {
    d.stage = 6; const boss = d._opp(); d._startMatch(); d.paused = true;
    for (let i = 0; i < 7; i++) { d.phase = "rally"; d._point(1, "winner"); }
    const r = d._rage; d.stage = 0;
    return eq([boss.boss === true, boss.name, r], [true, "Captain Kitchen", true]);
  });
  t("coins: a 7-2 win vs opponent 1 pays 37 (+15 for its first 3 stars), a loss little, the Daily once a day (v77 curve)", () => {
    const ms = d._missions().state; ["win", "points", "caps", "rally", "super"].forEach((k) => { ms.done[k] = true; });   // missions pay separately
    d.save.stars = {};
    fresh(); d.save.coins = 0; d.score = [7, 2]; d._afterPoint(); const win = d.save.coins; d.stage = 0;
    fresh(); d.save.coins = 0; d.score = [3, 7]; d._afterPoint(); const lose = d.save.coins; d.stage = 0;
    fresh(); d.save.coins = 0; d.save.daily = null; d.daily = { key: "2099-01-01", idx: 0, seed: 1 }; d.score = [7, 1]; d._afterPoint(); const d1 = d.save.coins;
    fresh(); d.save.coins = 0; d.daily = { key: "2099-01-01", idx: 0, seed: 1 }; d.score = [7, 1]; d._afterPoint(); const d2 = d.save.coins; d.save.daily = null; d.stage = 0;
    d.save.stars = {};
    return eq([win, lose, d1, d2], [52, 9, 25, 0]);
  });
  t("shop: no purchase without coins, one purchase, equip only what you own", () => {
    fresh(); d.save.coins = 100; d.save.owned = {}; d.save.player = "touch";
    d._panelAction("act-sprint"); const a1 = [d.save.coins, !!d.save.owned.sprint, d.save.player];
    d.save.coins = 160; d._panelAction("act-sprint"); const a2 = [d.save.coins, !!d.save.owned.sprint, d.save.player];
    d.save.player = "touch"; d._panelAction("act-sprint"); const a3 = [d.save.coins, d.save.player];
    d._panelAction("act-nobody"); d.save.player = "touch"; d.save.owned = {};
    return eq([a1, a2, a3], [[100, false, "touch"], [10, true, "sprint"], [10, "sprint"]]);
  });
  t("player skills apply; the Daily always uses the base player", () => {
    fresh(); d.save.owned = { precision: true, sprint: true }; d.save.player = "sprint"; const sp = d._pstat("speed"); d._startMatch(); d.paused = true; const s0 = d.charge;
    d.save.player = "precision"; d._startMatch(); d.paused = true; const start = d.charge, need = d._chargeMax();
    d.daily = { key: "2099-01-01", idx: 0, seed: 1 }; const dly = [d._player().id, d._equippedKey(), d._pstat("speed")]; d.daily = null; d.save.player = "touch"; d.save.owned = {};
    return eq([sp, s0, start, need, dly], [1.12, 0, 1, 3, ["base", "", 1]]);
  });
  t("tutorial: the first match is gentler and completes the tutorial", () => {
    d.save.coached = false; d.stage = 0; const easy = d._opp(), base = KR_DUEL.ladder[0];
    const a = [easy.speed < base.speed, easy.err > base.err];
    d._startMatch(); d.paused = true; d.phase = "rally"; d.score = [5, 1]; d._afterPoint(); d.stage = 0;
    const done = d.save.coached, back = d._opp().speed === base.speed; d.save.coached = true;
    return eq([a, done, back], [[true, true], true, true]);
  });
  t("first Duel opens with a guided return and records the first legal hit", () => {
    d.daily = null; d.save.coached = false; d._startMatch(); d.paused = true;
    d._coachTick();
    const guided = d.server.team === 1 && d._guidedReturn && !d.coachEl.hidden && d._coachKey === "coachStart";
    d.now += 1.2; d._update(0.016);
    const held = !(d.ball.live && d.ball.isServe && d.ball.lastHitTeam === 1);   // the first serve waits for a first touch
    d.paused = false; d._key({ key: "x", target: null, preventDefault() {} }, true); d._key({ key: "x", target: null, preventDefault() {} }, false); d.paused = true;
    d.now += 1.2; d._update(0.016);
    const feed = held && d.ball.live && d.ball.isServe && d.ball.lastHitTeam === 1;
    d.ball = ball({ x: d.human.x, y: d.human.y, z: 2, lastHitTeam: 1, bounces: 1, hits: 1 });
    const returned = d._tryHit(d.human, { tx: 0, ty: 13, speed: 30 }, 0);
    d._coachTick();
    const done = d.save.coached && !d._guidedReturn && d._coachKey === "coachFirstReturn";
    d._startMatch(); d.paused = true;
    return eq([guided, feed, returned, done, d.serverTeam], [true, true, true, true, 0]);
  });
  t("menu tabs switch panels without re-rendering", () => {
    d.tab = "play"; d._showMenu(); d._panelAction("tab-players");
    const sel = [...d.panelEl.querySelectorAll(".kr-duel-tab")].map((b) => b.getAttribute("aria-selected"));
    const vis = [...d.panelEl.querySelectorAll("[data-tabpanel]")].map((p) => !p.hidden);
    d._panelAction("tab-nope"); d._panelAction("tab-play");
    return eq([sel, vis, d.tab], [["false", "false", "true", "false", "false"], [false, false, true, false, false], "play"]);
  });
  t("player preview: tapping explains, the action button buys only when affordable", () => {
    d.save.owned = {}; d.save.coins = 0; d.save.player = "touch"; d._showMenu(); d._panelAction("pl-pass");
    const b1 = d.panelEl.querySelector('[data-duel="act-pass"]'), r1 = [d.previewPlayer, b1 && b1.disabled, d.save.coins];
    d.save.coins = 920; d._panelAction("pl-pass"); const b2 = d.panelEl.querySelector('[data-duel="act-pass"]'), r2 = b2 && b2.disabled;
    d._panelAction("act-pass"); const r3 = [!!d.save.owned.pass, d.save.coins, d.save.player];
    d.save.owned = {}; d.save.coins = 0; d.save.player = "touch"; d.previewPlayer = null;
    return eq([r1, r2, r3], [["pass", true, 0], false, [true, 20, "pass"]]);
  });
  t("a locked court explains itself when tapped and is not selected", () => {
    d.stage = 0; d.save.venue = "auto"; d._showMenu(); d._panelAction("venue-rooftop");
    const msg = d.panelEl.textContent.includes(d.t.venueLocked.replace("{n}", 4)), kept = d.save.venue;
    d._panelAction("venue-auto"); return eq([msg, kept], [true, "auto"]);
  });
  t("playtest log: one entry per match, exportable, capped", () => {
    localStorage.removeItem("kr:duel-stats"); fresh(); d.score = [7, 2]; d._afterPoint(); d.stage = 0;
    const log = JSON.parse(localStorage.getItem("kr:duel-stats")), ex = JSON.parse(d._exportData());
    return eq([log.length, log[0].you, log[0].them, Array.isArray(log[0].pts), ex.matches.length, ex.app], [1, 7, 2, true, 1, "kitchen-rush-duel"]);
  });
  t("sound is off by default, the visible button toggles it, vibration respects reduced motion", () => {
    const calls = [], hap = [], old = [d.opts.sound, d.opts.haptic, d.opts.setSound];
    d.opts.sound = (n) => calls.push(n); d.opts.haptic = (n) => hap.push(n); d.opts.setSound = () => {};
    d.save.sound = false; d._updateSoundBtn(); d._sound("smash"); const muted = calls.length === 0, label0 = d.soundEl.getAttribute("aria-pressed");
    d.soundEl.click(); const on = [d.save.sound, d.soundEl.getAttribute("aria-pressed"), calls.length > 0];
    calls.length = 0; d._sound("smash"); const played = calls.length === 1;
    d._buzz("smash"); const buzzed = hap.length === 1; d.fx.reduced = true; d._buzz("smash"); const calm = hap.length === 1; d.fx.reduced = false;
    d.soundEl.click(); const off = [d.save.sound, d.soundEl.getAttribute("aria-pressed")];
    [d.opts.sound, d.opts.haptic, d.opts.setSound] = old; d.save.sound = false; d._updateSoundBtn();
    return eq([muted, label0, on, played, buzzed, calm, off], [true, "false", [true, "true", true], true, true, true, [false, "false"]]);
  });
  t("sharing the Daily pays a bonus once a day", () => {
    d.save.shareDay = ""; d.save.coins = 0; d._shareReward(); const a = d.save.coins; d._shareReward(); const b = d.save.coins;
    d.save.shareDay = "2000-01-01"; d._shareReward(); const c = d.save.coins; d.save.shareDay = ""; d.save.coins = 0;
    return eq([a, b, c], [10, 10, 20]);
  });
  t("the playtest log keeps the campaign source tag", () => {
    localStorage.removeItem("kr:duel-stats"); localStorage.setItem("kr:src", "club-test"); fresh(); d.score = [7, 2]; d._afterPoint(); d.stage = 0;
    const log = JSON.parse(localStorage.getItem("kr:duel-stats")); localStorage.removeItem("kr:src");
    return eq(typeof log[0].src, "string");
  });
  t("worlds: stage 7 restarts the ladder, tougher", () => { d.stage = 7; const o = d._opp(), w = d._world(); d.stage = 0; return eq([w, o.name, o.speed > KR_DUEL.ladder[0].speed], [2, KR_DUEL.ladder[0].name, true]); });
  t("venues follow the stage; locked or invalid choices are ignored", () => {
    const at = (stage, sel) => { d.stage = stage; d.save.venue = sel; d.daily = null; return d._venueId(); };
    const r = [at(0, "auto"), at(2, "auto"), at(6, "auto"), at(7, "auto"), at(0, "rooftop"), at(5, "beach"), at(5, "constructor")];
    d.stage = 0; d.save.venue = "auto";
    return eq(r, ["park", "beach", "garden", "park", "park", "beach", "garden"]);
  });
  t("body language: the point winner cheers, the loser slumps, the ball's target waits ready", () => {
    fresh(); const C = window.KR_CHARACTERS, orig = C.draw, seen = []; C.draw = (g, o) => seen.push(o.state);
    try {
      const g = d.canvas.getContext("2d");
      d.ball = ball({ y: 10, z: 3, vy: -20, lastHitTeam: 1, hits: 3 }); d.human.vx = d.human.vy = 0; d.human.swingAnim = 0;
      d._drawActor(g, d.human); const ready = seen.pop();
      d._point(1, "out"); d.phaseAt = d.now - 0.5; d.actors.forEach((a) => { a.vx = a.vy = 0; a.swingAnim = 0; });
      d._drawActor(g, d.human); d._drawActor(g, d.actors[1]);
      d.phaseAt = d.now - 1; d._drawActor(g, d.actors[1]);
      return eq([ready, seen[0], seen[1], seen[2]], ["ready", "slump", "clap", "cheer"]);
    } finally { C.draw = orig; }
  });
  t("doubles: the partners who win the point walk to each other and tap paddles, the losers slump", () => {
    const C = window.KR_CHARACTERS, orig = C.draw, seen = [];
    d.save.official = false; d.mode = "doubles"; d.side = "right"; d.save.coached = true; d._startMatch(); d.paused = true; d.phase = "rally";
    try {
      const mates = d.actors.filter((a) => a.team === 0), gap0 = Math.abs(mates[0].x - mates[1].x);
      d.ball = ball({ y: 10, lastHitTeam: 0, hits: 4 }); d._point(0, "winner");
      for (let i = 0; i < 60; i++) { d.now += 1 / 60; d._celebrate(1 / 60); }
      const gap1 = Math.abs(mates[0].x - mates[1].x), met = !!(d._cheer && d._cheer.met);
      C.draw = (g, o) => seen.push([o.state, o.side]);
      d.actors.forEach((a) => { a.vx = a.vy = 0; a.swingAnim = 0; d._drawActor(d.canvas.getContext("2d"), a); });
      const left = mates[0].x < mates[1].x ? mates[0] : mates[1], st = d.actors.map((a, i) => a.team === 0 ? seen[i][0] + ":" + (a === left ? seen[i][1] : -seen[i][1]) : seen[i][0]);
      return eq([gap1 < gap0, gap1 < 3.1, met, st.sort()], [true, true, true, ["slump", "slump", "tap:1", "tap:1"]]) === true ? true : "gaps " + gap0 + " " + gap1;
    } finally { C.draw = orig; d.mode = "singles"; }
  });
  t("the point text says what happened: an easy ball the opponent missed is their mistake, a ball that got past you says why", () => {
    fresh(); d.daily = null; d.drill = null; const w = d.t, at = (o) => { d.ball = ball(Object.assign({ x: d.human.x, y: d.human.y - 2, lastHitTeam: 1, hits: 4, bounces: 2 }, o)); return d.ball.id; };
    at({ lastHitTeam: 1, bounces: 0 }); const easyNet = d._pointText(0, "net") === w.pointWhyEasy.net, easyOut = d._pointText(0, "out") === w.pointWhyEasy.out;
    at({ forced: "run" }); const forced = d._pointText(0, "out") === w.pointWhyForced.run;
    at({ isServe: true, hits: 1 }); const serve = d._pointText(0, "net") === w.pointWhy.net.them;
    let id = at({}); d._noteTap(id, "double"); d._greenBall = id; const dbl = d._pointText(1, "winner") === w.pointMiss.double;
    id = at({}); d._greenBall = id; const noTap = d._pointText(1, "winner") === w.pointMiss.noTap;
    id = at({}); d._greenBall = -1; const far = d._pointText(1, "winner") === w.pointMiss.far;
    id = at({}); d._noteTap(id, "ring"); d._greenBall = id; const tried = d._pointText(1, "winner") === w.pointWhy.winner.you;
    // Real taps: a tap while the ball comes is kept (v77); a second tap on the same ball cancels it and is the reason.
    id = at({ y: 12, bounces: 0 }); d.human.recoverUntil = 0; d.human.armedBall = null; d._swing(0, 0, 0); const kept = d.human.armedBall === id && !d._tapNote.double;
    d._swing(0, 0, 0); const realDouble = d._tapNote.id === id && d._tapNote.double && d.human.armedBall === null;
    d.human.recoverUntil = 0; d.human.armedBall = null;
    return eq([easyNet, easyOut, forced, serve, dbl, noTap, far, tried, kept, realDouble], [true, true, true, true, true, true, true, true, true, true]);
  });
  t("a clean hit (well placed) is marked, a stretched one is not", () => {
    fresh(); const h = hitter(0, -12);
    d.ball = ball({ x: 0.3, y: -12.4, z: 1.5, lastHitTeam: 1, bounces: 1, hits: 4 }); d._clean = null; d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0); const near = !!d._clean;
    d.ball = ball({ x: 4.4, y: -12, z: 1.5, lastHitTeam: 1, bounces: 1, hits: 4 }); d._clean = null; d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0); const far = !!d._clean;
    return eq([near, far], [true, false]);
  });
  t("mouse aim: the marker follows the cursor and the ball goes to the court point under it, with the right shot", () => {
    fresh(); d.daily = null; d.level = null; d.drill = null; d.stage = 3; d._guidedReturn = false;
    const rect = d.canvas.getBoundingClientRect();
    const mouse = (cx, cy) => { const p = d._project(cx, cy, 0); return { pointerType: "mouse", pointerId: 1, clientX: rect.left + p.x, clientY: rect.top + p.y, preventDefault() {} }; };
    const at = (cx, cy) => { d._pMove(mouse(cx, cy)); const a = d._liveAim(), s = d._shotFor(a.x, a.y); return [s.kind || "plain", Math.round(s.tx), Math.round(s.ty)]; };
    const got = [at(0, 5), at(-4, 11), at(2, 17)];
    // Space goes back to the arrows' aim (keys are ignored while paused).
    d.paused = false; d._key({ key: " ", target: null, repeat: false, preventDefault() {} }, true); d._key({ key: " ", target: null, repeat: false, preventDefault() {} }, false); d.paused = true;
    const keys = JSON.stringify(d._liveAim()) === JSON.stringify(d._keyAim());
    // A click swings at the point under the cursor.
    d.human.recoverUntil = 0; d._pDown(mouse(-4, 11)); const s = d._shotFor(d.human.aimX, d.human.aimY);
    // Before the drop opens (level 1) a click close to the net stays a plain ball.
    d.stage = 0; d._pMove(mouse(0, 5)); const early = d._shotFor(d._liveAim().x, d._liveAim().y).kind || "plain";
    d._aimInput = null; d._mouseAim = null;
    return eq([got, keys, Math.round(s.tx), Math.round(s.ty), early], [[["drop", 0, 5], ["plain", -4, 11], ["topspin", 2, 17]], true, -4, 11, "plain"]);
  });
  t("the aim marker names the shot (from level 2) and turns gold when you stand right for a perfect hit", () => {
    fresh(); d.daily = null; d.level = null; d._guidedReturn = false; d.drill = null;
    const g = d.ctx, texts = [], strokes = []; const ft = g.fillText, st = g.stroke;
    g.fillText = function (txt) { texts.push(String(txt)); return ft.apply(this, arguments); };
    g.stroke = function () { strokes.push(String(this.strokeStyle)); return st.apply(this, arguments); };
    const draw = (bx) => { texts.length = 0; strokes.length = 0; d.human.x = 0; d.human.y = -12; d.ball = ball({ x: bx, y: -12, z: 1, lastHitTeam: 1, bounces: 1, hits: 4 }); d._drawAim(g); return texts.slice(); };
    try {
      d.stage = 3; d._aimInput = "mouse"; d._mouseAim = { x: 0, y: -0.8 }; const drop = draw(0.3);
      d._mouseAim = { x: 0, y: 0 }; const plain = draw(0.3);
      d._mouseAim = { x: 0, y: 0.8 }; const top = draw(0.3);
      const gold = strokes[0]; draw(1.4 + 0.8 * (d._hitReach(d.human) - 1.4)); const white = strokes[0];
      d.stage = 0; const lv1 = draw(0.3);
      const n = d.t.aimNames || {};
      return eq([drop, plain, top, lv1, gold, white !== gold], [[n.drop], [n.plain], [n.topspin], [], "#ffd60a", true]);
    } finally { delete g.fillText; delete g.stroke; d._aimInput = null; d._mouseAim = null; d.stage = 0; }
  });
  t("a perfect hit goes almost exactly where you aimed, a stretched hit goes wide and its miss says why", () => {
    fresh(); d.daily = null; d.level = null; d.drill = null; const h = hitter(0, -12), reach = d._hitReach(h);
    let sg = null; const orig = d._launch; d._launch = function (a, shot, sigma) { sg = sigma; return orig.apply(this, arguments); };
    try {
      d.stage = 3; d._shotFeedback = "";
      d.ball = ball({ x: 0.3, y: -12.4, z: 1.5, lastHitTeam: 1, bounces: 1, hits: 4 }); d._clean = null; d._tryHit(h, d._shotFor(0, -0.8), 0.55);
      const perfect = [sg < 0.55 * 0.5, (d._clean && d._clean.text) || "", d._shotFeedback];
      d.ball = ball({ x: 1.4 + 0.85 * (reach - 1.4), y: -12, z: 1.5, lastHitTeam: 1, bounces: 1, hits: 4 }); d._tryHit(h, d._shotFor(0, -0.8), 0.55);
      const stretched = [sg > 0.55 + 1.5, d.ball.youStretched];
      // If that stretched ball misses, the point says why (not on every stretched hit: most of them land).
      d._point(1, "net");
      return eq([perfect, stretched, d._pointText(1, "net"), d.t.cleanHit.length > 0], [[true, "", ""], [true, true], d.t.shotStretch, true]);
    } finally { d._launch = orig; d.stage = 0; }
  });
  t("the opponent misses because of your shot: an easy ball is played clean; a placed perfect hit, a run or a drop push it, and its miss says which", () => {
    fresh(); d.daily = null; d.level = null; d.drill = null;
    const o = d.actors.find((a) => a.team === 1); let bad = null;
    const orig = d._launch; d._launch = function (a, shot, sigma, badness) { if (a === o) bad = badness; return orig.apply(this, arguments); };
    try {
      // It stood at `from` when you hit, and is at `at` one second later, with the ball right at its racket.
      const play = (from, at, extra) => {
        o.runFrom = { x: from[0], y: from[1], t: d.now - 1 }; o.x = at[0]; o.y = at[1];
        d.ball = ball(Object.assign({ x: at[0] + 0.5, y: at[1], z: 1.5, lastHitTeam: 0, bounces: 1, hits: 4 }, extra));
        d._tryHit(o, { tx: 0, ty: -13, speed: 32 }, o.skill.err);
        return [Math.round(bad * 100) / 100, d.ball.forced];
      };
      const easy = play([0, 15], [0, 15], {});
      const perfect = play([0, 15], [0, 15], { perfect: true, placed: true });
      const middle = play([0, 15], [0, 15], { perfect: true, placed: false });   // a perfect ball to the middle is easy
      const run = play([-8, 15], [8, 15], {});
      const drop = play([0, 18], [0, 18], { kind: "drop" });
      d._point(0, "out");
      const why = d.t.pointWhyForced || {};
      return eq([easy, middle, perfect[1], run[1], drop[1], perfect[0] > easy[0] + 0.3, run[0] > easy[0] + 0.3, d._pointText(0, "out"), !!(why.run && why.perfect && why.drop && why.top)],
        [[0.4, ""], [0.4, ""], "perfect", "run", "drop", true, true, why.drop, true]);
    } finally { d._launch = orig; }
  });
  t("a serve is never a perfect hit, and only a placed perfect hit (to a side, a drop or a top spin) counts as placed", () => {
    fresh(); d.daily = null; d.level = null; d.drill = null;
    const h = d.human, launch = (hits, aimX, shot) => { h.aimX = aimX; d.ball = ball({ x: h.x, y: h.y, z: 1.5, lastHitTeam: 1, bounces: 1, hits: hits }); d._launch(h, shot, 0.55, 0.1); return [d.ball.perfect, d.ball.placed]; };
    return eq([launch(0, 0.8, { tx: 6, ty: 13, speed: 33 }), launch(3, 0, { tx: 0, ty: 13, speed: 33 }), launch(3, 0.65, { tx: 5, ty: 13, speed: 33 }), launch(3, 0, { tx: 0, ty: 6, speed: 22, kind: "drop" })],
      [[false, true], [true, false], [true, true], [true, true]]);
  });
  t("a computer opponent in the ball's path waits for a clean contact instead of hitting at the edge of its reach", () => {
    fresh(); d.daily = null; d.level = null; d.drill = null;
    const o = d.actors.find((a) => a.team === 1); o.x = 0; o.y = 15;
    d.ball = ball({ x: 0, y: 12.5, z: 2, vy: 10, lastHitTeam: 0, bounces: 1, hits: 4 });
    Object.assign(o, { planId: d.ball.id, mine: true, leave: false, reactAt: 0, goalX: 0, goalY: 15 });
    d._ai(o, 0.016); const far = d.ball.lastHitTeam;
    d.ball.y = 14.3; d._ai(o, 0.016);
    return eq([far, d.ball.lastHitTeam], [0, 1]);
  });
  t("every venue renders", () => { d.stage = 6; for (const id of ["park", "beach", "rooftop", "garden"]) { d.save.venue = id; d._bg = null; d._drawBackground(); if (d._bgVenue !== id) return "venue not applied: " + id; } d.stage = 0; d.save.venue = "auto"; d._bg = null; return true; });
  t("every capsule kind renders", () => { fresh(); for (const key of T.POWERS) { d.capsule = { x: 0, y: -12, kind: key, born: d.now - 2, until: d.now + 5 }; d._drawCapsule(d.ctx); } d.capsule = null; d.ball = ball({ hits: 8 }); d._drawRally(d.ctx); return true; });
  t("every power renders without errors", () => {
    fresh(); d.paused = true;
    for (const key of T.POWERS) { d.power = { key, until: d.now + 5 }; d.flashUntil = d.now + 0.2; d._flashKey = key; d._drawPowerFx(d.ctx); d._drawPowerTint(d.ctx); d._powerHud(); }
    d.power = null; d._powerHud(); d._drawPowerFx(d.ctx); d._drawPowerTint(d.ctx);
    return true;
  });
  t("cast: same stats in both editions, names change, neutral by default", () => {
    const names = (lang, mode) => { d.lang = lang; window.KR_CONFIG.duelNames = mode; return T.cast.map((p) => d._pname(p)); };
    const neutral = names("fr", "neutral"), neutralEn = names("en", "neutral"), fr = names("fr", "fun"), en = names("en", "fun");
    window.KR_CONFIG.duelNames = "neutral"; d.lang = window.KR_LANG || "en";
    const uniq = (a) => new Set(a).size === a.length && a.every((x) => x && x.length < 30);
    return eq([T.cast.length, eq(neutral, neutralEn), uniq(fr), uniq(en), JSON.stringify(fr) === JSON.stringify(en), uniq(neutral)], [6, true, true, true, false, true]);
  });
  t("cast: one super power per character, free first, rising prices, a look per edition", () => {
    const sups = T.cast.map((p) => p.sup).sort(), costs = T.cast.map((p) => p.cost);
    const looks = T.cast.every((p) => p.look && p.look.fr && p.look.en && p.look.fr.skin && p.look.en.skin);
    return eq([sups, costs[0], costs.every((c, i) => i === 0 || c > costs[i - 1]), looks], [[...T.POWERS].sort(), 0, true, true]);
  });
  t("the character look follows the edition", () => {
    const pr = T.cast.find((p) => p.id === "precision"); d.lang = "fr"; const f = d._plook(pr); d.lang = "en"; const e = d._plook(pr); d.lang = window.KR_LANG || "en";
    return eq([f.skin !== e.skin, !!f.hairStyle && !!e.hairStyle], [true, true]);
  });
  t("inspired looks only apply with the fun names switch; missing traits keep the generic value", () => {
    const re = T.cast.find((p) => p.id === "reach"), pa = T.cast.find((p) => p.id === "pass");
    window.KR_CONFIG.duelNames = "neutral"; d.lang = "fr"; const n = d._plook(re).skin;
    window.KR_CONFIG.duelNames = "fun"; const f = d._plook(re), keep = f.hairStyle === re.look.fr.hairStyle && f.skin === "#f4c7a1";
    const none = d._plook(pa).hair === "#a07c52";
    d.lang = "en"; const en = d._plook(pa).hair === "#604537";
    window.KR_CONFIG.duelNames = "neutral"; d.lang = window.KR_LANG || "en";
    return eq([n, keep, none, en], ["#f7d7bd", true, true, true]);
  });
  t("select screen: 6 tiles, preview, buy, continue goes to the menu", () => {
    d.save.owned = {}; d.save.coins = 160; d.save.player = "touch"; d.save.picked = false; d.matchSetup = false; d.previewPlayer = null; d._showSelect();
    const tiles = d.panelEl.querySelectorAll(".kr-duel-tile").length, hero = !!d.panelEl.querySelector(".kr-duel-super");
    d._panelAction("sel-sprint"); const prev = [d.previewPlayer, d.panelEl.querySelector(".kr-duel-hero-name").textContent.length > 0];
    d._panelAction("selact-sprint"); const bought = [d.save.coins, !!d.save.owned.sprint, d.save.player];
    d._panelAction("selok"); const after = [d.save.picked, d.phase, !!d.panelEl.querySelector(".kr-duel-tab")];
    d.save.owned = {}; d.save.coins = 0; d.save.player = "touch"; d.previewPlayer = null;
    return eq([tiles, hero, prev, bought, after], [6, true, ["sprint", true], [10, true, "sprint"], [true, "menu", true]]);
  });
  t("character cards stay short: super name and effect in one line, strength in one line with no number, no weakness line, no how-to, no 10 s power (v67, v68, v70, v75)", () => {
    const keep = [d.lang, d.t, d.save.player, d.matchSetup, d.previewPlayer], bad = [];
    d.save.player = "touch"; d.matchSetup = false;
    for (const lang of ["en", "fr"]) {
      d.lang = lang; d.t = d._dict();
      for (const P of T.cast) {
        d.previewPlayer = P.id; d._showSelect();
        const q = (c) => (d.panelEl.querySelector(c) || {}).textContent || "";
        const sup = q(".kr-duel-super"), fx = q(".kr-duel-super-effect"), skill = q(".kr-duel-skill"), weak = q(".kr-duel-weakness") + q(".kr-player-profile-facts");
        const hero = d.panelEl.querySelector(".kr-duel-hero-info").textContent;
        const prof = window.KR_DUEL.getPlayerProfile(P.id, window.KR_WORDING, lang);
        // Phone-width limits: every line fits about one line of a 390 px screen.
        const ok = sup.includes(d._powerName(P.sup)) && sup.length <= 30 && !/10/.test(fx) && fx.length >= 20 && !/\d[\s\u00a0]?(s|%)/.test(sup + fx + skill) && fx.length <= 45 && skill.length <= 55 && weak === "" &&
          !/Point faible|Weakness|Droiti|Right-handed/.test(hero) && !("weakness" in prof) &&
          !/double tap|Espace|Space|Pouvoir/.test(hero) && prof.superCard.length > 10 && prof.superCard.length <= 45;
        if (!ok) bad.push(lang + ":" + P.id + ":" + [sup.length, fx.length, skill.length, weak.length].join("/"));
      }
    }
    [d.lang, d.t, d.save.player, d.matchSetup, d.previewPlayer] = keep;
    return eq(bad, []);
  });
  t("versus screen shows before the match and starts it on tap", () => {
    d.save.coached = true; d._showMenu(); d._panelAction("go");
    const players = d.panelEl.querySelectorAll(".kr-duel-tile").length;
    d._panelAction("selok");
    const courts = d.panelEl.querySelectorAll("[data-court-preview]").length;
    d._panelAction("setup-back");
    const back = !!d.panelEl.querySelector('[data-duel="selok"]');
    d._panelAction("selok"); d._panelAction("court-park"); d._panelAction("court-ok");
    const vs = [!!d.panelEl.querySelector(".kr-duel-versus"), d.phase, d.panelEl.querySelectorAll("canvas").length];
    d._panelAction("versus-go"); d.paused = true;
    return eq([players, courts, back, d.save.venue, vs, d.panelEl.classList.contains("kr-duel-panel--on"), d.phase === "serve" || d.phase === "rally"], [6, 5, true, "park", [true, "menu", 2], false, true]);
  });
  t("defeat offers immediate rematch and keeps the chosen player and court", () => {
    fresh(); d.daily = null; d.save.venue = "park"; d._lastFault = "out";
    d._lastScore = [2, 5]; d._lastEarn = 8; d._lastDailyIdx = null; d._lastResult = "lose"; d.phase = "menu";
    const player = d._player().id, stage = d.stage;
    d._showSplash("lose");
    const note = !!d.panelEl.querySelector(".kr-duel-result-note") && !d._splashT;
    d._panelAction("splash-next"); d.paused = true;
    return eq([note, d.phase, d._player().id, d._venueId(), d.stage], [true, "serve", player, "park", stage]);
  });
  t("victory splash shows the result and returns to the menu", () => {
    d._lastScore = [5, 2]; d._lastEarn = 25; d._lastBoss = false; d._lastResult = "win"; d._showSplash("win");
    const sp = [!!d.panelEl.querySelector(".kr-duel-splash--win"), d.panelEl.textContent.indexOf("5\u20132") >= 0];
    d._panelAction("splash-go");
    return eq([sp, d.phase, !!d.panelEl.querySelector(".kr-duel-tab")], [[true, true], "menu", true]);
  });
  t("Duel difficulty changes the opponent and aim window but leaves Daily fixed", () => {
    fresh(); d.daily = null; d._showMenu();
    d._panelAction("difficulty-relaxed");
    const relaxed = [d._opp().speed, d._opp().react, d._slowBudget()];
    const persisted = JSON.parse(localStorage.getItem("kr:duel")).difficulty;
    d._panelAction("difficulty-challenge");
    const challenge = [d._opp().speed, d._opp().react, d._slowBudget()];
    d.daily = { idx: 0, key: "2099-01-01", seed: 1 };
    const daily = [d._opp().speed, d._slowBudget()];
    d.save.difficulty = "relaxed";
    const sameDaily = JSON.stringify(daily) === JSON.stringify([d._opp().speed, d._slowBudget()]);
    d.daily = null; d.save.difficulty = "standard";
    return eq([relaxed[0] < challenge[0], relaxed[1] > challenge[1], relaxed[2] > challenge[2], persisted, sameDaily],
      [true, true, true, "relaxed", true]);
  });
  t("touch zones stay stable in slow motion and use the final release coordinates", () => {
    fresh(); d.timeScale = 0.2;
    const rect = d.canvas.getBoundingClientRect();
    const touch = (id, x, y) => ({ pointerType: "touch", pointerId: id, clientX: rect.left + x, clientY: rect.top + y, preventDefault() {} });
    d._pDown(touch(1, d.W * 0.25, 100));
    d._pDown(touch(2, d.W * 0.75, 100));
    const both = !!d.joy && !!d.swipe;
    d._pUp(touch(2, d.W * 0.75 - 45, 62));
    const aim = d.human.aimX < 0 && d.human.aimY > 0 && !!d.joy;
    const swing = d.human.swingUntil;
    d._pDown(touch(3, d.W * 0.75, 100));
    d._pUp(touch(3, d.W * 0.75, 100), true);
    const cancelled = !d.swipe && d.human.swingUntil === swing;
    d._pUp(touch(1, d.W * 0.25, 100));
    return eq([both, aim, cancelled, !d.joy], [true, true, true, true]);
  });
  t("drill scores the actual bounce, pays only the first success, and preserves ladder progress", () => {
    d.save.coins = 0; d.save.drillBests.deep = 0;
    const stage = d.stage, history = d.save.history.length, mode = d.mode;
    function run() {
      d._panelAction("drill-deep"); d.paused = true;
      const practice = d.server.team === 1 && d.actors.length === 2 && !d._equippedKey();
      for (let i = 0; i < 5; i++) {
        d.phase = "rally";
        d.ball = ball({ x: i < 3 ? 0 : 8, y: 15, z: 0.01, vz: -2, lastHitTeam: 0, bounces: 0 });
        d._stepBall(0.016);
        d._afterPoint();
      }
      return practice;
    }
    const practice = run(), first = d.save.coins;
    run();
    return eq([practice, first, d.save.coins, d.save.drillBests.deep, d.stage, d.save.history.length, d.mode, d.drill],
      [true, 30, 30, 3, stage, history, mode, null]);
  });
  t("power shop debits once, equips only a purchased alternative and leaves Daily neutral", () => {
    d.save.coins = 39; d.save.powerLicenses = {}; d.save.shopPower = "";
    d._panelAction("shop-power-touch"); const refused = d.save.coins;
    d.save.coins = 100; d._panelAction("shop-power-reach");
    const bought = [d.save.coins, d._equippedKey(), d.save.powerLicenses.reach];
    d._panelAction("shop-native"); d._panelAction("shop-power-reach");
    d.daily = { key: "2099-01-01", idx: 0, seed: 1 }; const daily = d._equippedKey(); d.daily = null;
    const balance = d.save.coins; d._panelAction("shop-native");
    return eq([refused, bought, balance, daily, d.save.shopPower], [39, [40, "reach", true], 40, "", ""]);
  });
  t("a loss suggests a drill and returns to the same matchup", () => {
    fresh(); d.save.venue = "park"; d.daily = null; d._lastDailyIdx = null; d._lastResult = "lose"; d.phase = "menu";
    d._m.pts = ["1:kitchen", "0:net", "1:kitchen", "1:out"];
    const opponent = d._oppIdx(), player = d._player().id, mode = d.mode;
    d._showSplash("lose");
    const offered = !!d.panelEl.querySelector('[data-duel="splash-drill"]') &&
      d.panelEl.querySelector(".kr-duel-result-note").textContent === d.t.retryTips.kitchen;
    d._panelAction("splash-drill"); d.paused = true;
    const drill = d.drill.id;
    d.drill.attempts = 5;
    d._finishDrill();
    d._panelAction("drill-rematch"); d.paused = true;
    return eq([offered, drill, d.drill, d.phase, d._oppIdx(), d._player().id, d._venueId(), d.mode],
      [true, "soft", null, "serve", opponent, player, "park", mode]);
  });
  t("drill marks a missed bounce and can switch pace without changing target", () => {
    d._panelAction("drill-soft"); d.paused = true; d.phase = "rally";
    const touch = d._returnShot(0.3, -0.8, d.drill.style);
    d.shotStyleEl.click();
    const drive = d._returnShot(0.3, -0.8, d.drill.style);
    d.ball = ball({ x: -8, y: 4, z: 0.01, vz: -2, lastHitTeam: 0, bounces: 0 });
    d._stepBall(0.016);
    const mark = d.drill.mark;
    const feedback = d.bannerEl.textContent === d.t.drillMissReasons.left;
    d._finishDrill();
    return eq([touch.tx === drive.tx, touch.ty === drive.ty, touch.speed < drive.speed, touch.loft, drive.loft,
      mark.x, mark.y, mark.hit, feedback, d.shotStyleEl.hidden],
      [true, true, true, true, false, -8, 4, false, true, true]);
  });
  t("power trial is charged on every feed and does not change wallet, equipment or records", () => {
    const snapshot = () => JSON.stringify([d.save.coins, d.save.shopPower, d.save.powerLicenses, d.save.drillBests]);
    const before = snapshot();
    d._panelAction("trial-reach"); d.paused = true;
    const ready = d.charge === d._chargeMax() && d._equippedKey() === "reach";
    d.phase = "rally"; d._armSuper();
    const active = d._superShot && d._specialKind() === "rainbow" && !d._pw("reach");
    d._superShot = false; d._beginServe();
    const reset = d.charge === d._chargeMax() && !d._pw("reach");
    d.drill.hits = 5; d.drill.attempts = 5; d._finishDrill();
    return eq([ready, active, reset, before === snapshot(), d.drill], [true, true, true, true, null]);
  });
  t("friend link carries a valid daily target, never profile data or a previous day's result", () => {
    const key = T.dailyInfo().key;
    const url = new URL(T.dailyLink({ lang: "fr", date: key, you: 7, them: 3, name: "private" }));
    const friend = T.readFriend(url.search, key);
    const result = score => T.friendLabel(d.t, friend, score);
    return eq([url.searchParams.get("src"), url.href.includes("private"), friend.margin,
      result().includes("7–2"), result([7, 2]), result([7, 3]), result([7, 4]),
      T.readFriend(url.search, "2040-12-31").expired,
      ["7-6", "8-2", "0-0", "100-98", "7-2&score=7-3", "<b>"].every(s => !T.readFriend("?duel=daily&day="+key+"&score="+s, key)),
      T.readFriend("?duel=daily&day="+key+"&score=10-8",key).margin],
      ["daily-share",false,4,true,...[d.t.friendWin,d.t.friendTie,d.t.friendLoss].map(s=>s.replace("{score}","7–3")),true,true,2]);
  });
  t("the match menu offers today's duel and the first result remains shareable", () => {
    const saved = d.save.daily;
    try {
      d.save.daily = null; d.daily = null; d._showMenu();
      const button = !!d.panelEl.querySelector('[data-duel="daily"]');
      d.save.daily = { key: T.dailyInfo().key, idx: T.dailyInfo().idx, you: 7, them: 0 }; d._showMenu();
      return button && !!d.panelEl.querySelector('[data-duel="share"]');
    } finally { d.save.daily = saved; }
  });
  t("a wide singles return leaves a gap, only a well aimed switch gets faster, no automatic point", () => {
    const keep = [d.stage, d.mode, d.level, d.daily, d.drill];
    try {
      d.stage = 0; d.level = null; d.mode = "singles"; d.drill = null; d.daily = null;
      const hit = x => {
        fresh();
        const ai = d.actors[1]; ai.x = -5;
        d.ball = ball({ x: -5, y: 13, z: 3, hits: 2 });
        d._launch(ai, { tx: 1, ty: -15, speed: 30 }, 0, 0);
        const b = d.ball, side = b.openSide;
        Object.assign(b, { x: 0, y: -14, z: 2, bounces: 1 });
        const h = hitter(0,-14); h.aimX = x;
        d._tryHit(h,d._shotFor(x,0),0);
        return [side, b.crossCourt, b.rate, d.score.join("-")];
      };
      const right = hit(0.8), middle = hit(0), left = hit(-0.8);
      return eq([right[0], right[1], middle[1], left[1], right[2] > middle[2], right[3]], [1,true,false,false,true,"0-0"]);
    } finally { [d.stage,d.mode,d.level,d.daily,d.drill] = keep; }
  });
  t("a tap on either wing aims there and keeps the target until contact; drags, cancels and stale taps do not fire", () => {
    const saved = [d.mode, d.level, d.stage, d.daily, d.drill, d._aimInput, d._mouseAim];
    try {
      d.mode = "singles"; d.stage = 0; d.level = d.daily = d.drill = null;
      const run = (side, action) => {
        fresh(); d._aimInput = "key"; const h = hitter(0, -15);
        d.ball = ball({ y: 13, lastHitTeam: 1, hits: 3, openSide: side });
        const rect = d.canvas.getBoundingClientRect(), mark = d._project(side * 6, 13, 0);
        const finger = (dx = 0) => ({ pointerType:"touch", pointerId:6, clientX:rect.left + mark.x + dx, clientY:rect.top + mark.y, preventDefault() {} });
        d._pDown(finger());
        if (action === "drag") d._pMove(finger(24));
        if (action === "stale") d.ball.id++;
        d._pUp(finger(), action === "cancel");
        if (action !== "tap") return h.armedBall == null && !h.swingUntil && !d.joy && !d.swipe;
        d._mouseAim = { x:0, y:0 }; d._aimInput = "mouse";
        const aim = d._liveAim();
        const kept = h.armedBall === d.ball.id && aim.x === h.aimX && aim.x * side > 0.6;
        d.ball.id++;
        return kept && d._liveAim().x === 0;
      };
      return eq([run(-1, "tap"), run(1, "tap"), run(-1, "drag"), run(1, "cancel"), run(-1, "stale")], [true,true,true,true,true]);
    } finally { [d.mode, d.level, d.stage, d.daily, d.drill, d._aimInput, d._mouseAim] = saved; }
  });
  t("Rae reads repeated targets in first-level singles only; a new side breaks the pattern and every ball remains playable", () => {
    const keep = [d.mode, d.level, d.stage, d.daily, d.drill];
    try {
      d.mode = "singles"; d.stage = 0; d.level = d.daily = d.drill = null; fresh();
      const h = hitter(0,-14), ai = d.actors[1];
      d.ball = ball({ y: -13, z: 2, lastHitTeam: 1, bounces: 1 });
      const shot = x => {
        Object.assign(d.ball,{ x:0, y:-13, z:2, bounces:1, lastHitTeam:1 });
        d._launch(h,d._shotFor(x,0),4,0.8);
        const b = d.ball;
        return [b.sameLane, !!d._aiShot(ai).counter, Math.abs(b.vx / b.vy * 26 - x * 8.3) < 0.01];
      };
      const hits = [shot(0), shot(0), shot(0), shot(0.7)];
      d.ball.sameLane = 3;
      d.daily = { idx:0 }; const daily = !!d._aiShot(ai).counter; d.daily = null;
      d.mode = "doubles"; const doubles = !!d._aiShot(ai).counter;
      d.mode = "singles"; d.stage = 1; const next = !!d._aiShot(ai).counter;
      d.stage = 0; d._beginServe();
      return eq([hits, daily, doubles, next, d.ball.sameLane == null, d.score], [[[1,false,true],[2,false,true],[3,true,true],[1,false,true]],false,false,false,true,[0,0]]);
    } finally { [d.mode, d.level, d.stage, d.daily, d.drill] = keep; }
  });
  t("Rae can only attack from a balanced position and has to recover after following a counter", () => {
    const saved = [d.mode, d.level, d.stage, d.daily, d.drill];
    try {
      d.mode = "singles"; d.stage = 0; d.level = d.daily = d.drill = null; fresh();
      const ai = d.actors[1]; ai.x = 0; ai.y = 16; ai.attack = true;
      d.ball = ball({ x:0, y:16, hits:3, lastHitTeam:0 });
      const close = !!d._aiShot(ai).attack;
      d.ball.x = 3; const stretched = !!d._aiShot(ai).attack;
      d.ball = ball({ x:0, y:16, vx:-8, vy:-20, hits:4, lastHitTeam:1, counter:true, rush:true });
      d._ai(ai, 1/60);
      const follows = ai.x < 0 && ai.y < 16 && ai.rushed;
      d._launch(hitter(0,-13), d._shotFor(0,0), 0, 0);
      return eq([close, stretched, follows, d.ball.rush, d.ball.attack, d.ball.counter], [true,false,true,false,false,false]);
    } finally { [d.mode, d.level, d.stage, d.daily, d.drill] = saved; }
  });
  t("a green contact on the first court is controlled and the banner distinguishes taking serve from scoring", () => {
    const keep = [d.mode, d.level, d.stage, d.daily, d.drill, d.save.rulesSeen];
    try {
      d.mode = "singles"; d.stage = 0; d.level = d.daily = d.drill = null; fresh(); forgiving();
      const h = hitter(0,-14); d.serverTeam = 1;
      d.ball = ball({ x: d._hitReach(h)-0.01, y: -14, z: 2, lastHitTeam:1, bounces:1, hits:4, openSide:-1 });
      d._swing(-0.65,0); d._update(1/240);
      const controlled = d.ball.crossCourt && !d.ball.youStretched && won() === null;
      d._point(0,"winner"); const taken = d.bannerEl.textContent === d.t.gapWinner + "\n" + d.t.youServeNext && d.score.join() === "0,0";
      d.phase = "rally"; d._point(0,"winner");
      const scored = d.bannerEl.textContent.endsWith(d.t.youScore) && d.score.join() === "1,0";
      d.phase = "rally"; d.ball = ball({ lastHitTeam:1, counter:true }); d._point(1,"winner");
      const read = d.bannerEl.textContent === d.t.counterWinner + "\n" + d.t.theyServeNext;
      return eq([controlled,taken,scored,read],[true,true,true,true]);
    } finally { [d.mode, d.level, d.stage, d.daily, d.drill, d.save.rulesSeen] = keep; }
  });
  t("Daily shares from the result with a neutral portrait and independent focus", () => {
    fresh();
    d.mode = "doubles";
    d._panelAction("daily"); d.paused = true;
    const vs = d.panelEl.querySelector('[data-portrait="base"]') !== null;
    const stage = d.stage;
    d.stage = 0; const focus = [d._slowScale(), d._slowBudget()];
    d.stage = 9; const fixed = JSON.stringify(focus) === JSON.stringify([d._slowScale(), d._slowBudget()]);
    d.stage = stage;
    d._panelAction("versus-go"); d.paused = true;
    const singles = d.actors.length === 2;
    d.score = [7, 1]; d._afterPoint(); d._showSplash("win");
    const share = !!d.panelEl.querySelector('[data-duel="share"]') && !!d.panelEl.querySelector('[data-portrait="base"]');
    d._panelAction("splash-go");
    const doubles = d.mode === "doubles";
    d.mode = "singles";
    return eq([vs, fixed, singles, share, doubles], [true, true, true, true, true]);
  });
  t("match format: first match 5, ladder 7 then 11, every match uses real (side-out) scoring", () => {
    const keep = [d.stage, d.save.official, d.save.coached]; d.save.official = false;
    d.save.coached = false; d.stage = 0; const first = d._fmt().to; d.save.coached = true;
    const a = [d._fmt().to, d._fmt().sideout]; d.stage = 4; const b = d._fmt().to; d.stage = 6; const c = [d._fmt().to, d._fmt().sideout];
    d.stage = 1; d.save.official = true; const o = d._fmt().sideout;
    d.stage = keep[0]; d.save.official = keep[1]; d.save.coached = keep[2];
    return eq([first, a, b, c, o], [5, [7, true], 11, [11, true], true]);
  });
  t("win by 2: 7-6 goes on, 8-6 ends", () => {
    d.stage = 0; d.save.official = false; fresh(); d.score = [7, 6]; d._afterPoint(); const goes = d.phase !== "menu";
    d.stage = 0; fresh(); d.score = [8, 6]; d._afterPoint(); const ends = d.phase === "menu"; d.stage = 0;
    return eq([goes, ends], [true, true]);
  });
  t("official singles: only the server scores, a lost serve is a side out", () => {
    d.save.official = true; d.mode = "singles"; fresh();
    d._point(1, "winner"); const a = [d.score.slice(), d.serverTeam];
    d.phase = "rally"; d._point(1, "winner"); const b = [d.score.slice(), d.serverTeam, d._scoreCall()];
    d.save.official = false;
    return eq([a, b], [[[0, 0], 1], [[0, 1], 1, "1-0"]]);
  });
  t("official doubles: starts 0-0-2, server 1 then server 2, then side out", () => {
    d.save.official = true; d.mode = "doubles"; d.side = "right"; d.save.coached = true; d._startMatch(); d.paused = true; d.phase = "rally";
    const start = d._scoreCall();
    d._point(1, "winner"); const after1 = [d.serverTeam, d.serverNum];
    d.phase = "rally"; d._point(0, "winner"); const after2 = [d.serverTeam, d.serverNum, d.score.slice()];
    d.phase = "rally"; d._point(0, "winner"); const after3 = [d.serverTeam, d.serverNum];
    d.save.official = false; d.mode = "singles";
    return eq([start, after1, after2, after3], ["0-0-2", [1, 1], [1, 2, [0, 0]], [0, 1]]);
  });
  t("official serve, singles: even score serves from the right, odd from the left, receiver diagonally across", () => {
    d.save.official = false; d.mode = "singles"; fresh(); d.serverTeam = 0; d.srvActor = d.human;
    d.score = [0, 0]; d._beginServe(); const opp = d.actors[1];
    const even = [d.server === d.human, d.human.x > 0, opp.x === -d.human.x, d.ball.box];
    d.score = [3, 0]; d._beginServe(); const odd = [d.human.x < 0, opp.x === -d.human.x, d.ball.box];
    d.serverTeam = 1; d.srvActor = opp; d.score = [0, 2]; d._beginServe(); const them = [d.server === opp, opp.x < 0, d.human.x > 0, d.ball.box];
    return eq([even, odd, them], [[true, true, true, -1], [true, true, 1], [true, true, true, 1]]);
  });
  t("placement help keeps the receiver in the diagonal court until the serve, and the serve banner has no stray dot", () => {
    d.save.official = false; d.mode = "singles"; fresh(); const opp = d.actors[1]; d.save.assist = true;
    d.serverTeam = 1; d.srvActor = opp; d.score = [0, 0]; d._beginServe(); const x0 = d.human.x;
    const goal = d._assistGoal(); const banner = String((d.bannerEl && d.bannerEl.textContent) || "");
    return eq([x0 > 0, goal, /\u00b7\s*$/.test(banner.trim())], [true, null, false]);
  });
  t("official serve: a serve into the wrong court is a fault, the diagonal court is good", () => {
    fresh(); d.ball = ball({ x: 3, y: 15, z: 0, vz: -1, hits: 1, isServe: true, box: -1 }); d._stepBall(0.016); const wrong = [won(), d._lastFault || ""];
    fresh(); d.ball = ball({ x: -3, y: 15, z: 0, vz: -1, hits: 1, isServe: true, box: -1 }); d._stepBall(0.016); const good = [won(), d.phase];
    fresh(); d.ball = ball({ x: 0.1, y: 15, z: 0, vz: -1, hits: 1, isServe: true, box: -1 }); d._stepBall(0.016); const line = won();
    return eq([wrong[0], good, line, !!d.t.serveBox, !!d.t.pointRules.serveBox], [1, [null, "rally"], null, true, true]);
  });
  t("official serve, doubles: the right-court player serves first, the pair switches courts on each point won", () => {
    d.save.official = false; d.mode = "doubles"; d.side = "right"; d.save.coached = true; d._startMatch(); d.paused = true;
    const s1 = d.server, start = [s1.team, s1.homeX > 0, d._scoreCall()];
    d.phase = "rally"; d._point(0, "winner"); d._beginServe(); const won1 = [d.score.slice(), d.server === s1, s1.homeX < 0, d.server.x < 0, d.ball.box, d._scoreCall()];
    d.phase = "rally"; d._point(1, "winner"); d._beginServe(); const out = [d.serverTeam, d.serverNum, d.server.homeX < 0, d._scoreCall()];
    d.phase = "rally"; d._point(0, "winner"); d._beginServe(); const s2 = [d.serverTeam, d.serverNum, d.server === d._partner(d._rightCourt(1)) || d.server.homeX > 0];
    d.mode = "singles";
    return eq([start, won1, out, s2], [[0, true, "0-0-2"], [[1, 0], true, true, true, 1, "1-0-2"], [1, 1, true, "0-1-1"], [1, 2, true]]);
  });
  t("a first side out explains the rule once", () => {
    fresh(); d.save.rulesSeen = { winner: true }; d.serverTeam = 0; d._point(1, "winner"); const first = d._ruleText === d.t.sideOutRule;
    d.phase = "rally"; d.serverTeam = 0; d._point(1, "winner"); const again = d._ruleText === "";
    return eq([first, again, d.score], [true, true, [0, 0]]);
  });
  t("inspired looks: strong hand, outfit and build follow the edition, stats do not", () => {
    const tc = T.cast.find((p) => p.id === "touch"); window.KR_CONFIG.duelNames = "fun";
    d.lang = "fr"; const fr = d._plook(tc); d.lang = "en"; const en = d._plook(tc);
    window.KR_CONFIG.duelNames = "neutral"; d.lang = "fr"; const neutral = d._plook(tc); d.lang = window.KR_LANG || "en";
    const hands = T.cast.every((p) => p.lookFun.fr.hand && p.lookFun.en.hand);
    return eq([fr.hand, fr.jerseyB !== en.jerseyB, fr.build.h > 1.1, neutral.jerseyB === undefined, hands], ["right", true, true, true, true]);
  });
  t("a win in Challenge pays 50% more tokens; a loss and the Daily Duel pay the same", () => {
    const keepDiff = d.save.difficulty, ms = d._missions().state; ["win", "points", "caps", "rally", "super"].forEach((k) => { ms.done[k] = true; });
    const pay = (diff, score, daily) => {
      d.save.difficulty = diff; d.save.stars = {}; fresh(); d.save.coins = 0; d.save.daily = null;
      if (daily) d.daily = { key: "2099-01-01", idx: 0, seed: 1 };
      d.score = score; d._afterPoint(); const c = d.save.coins; d.daily = null; d.save.daily = null; d.stage = 0; return c;
    };
    const res = [pay("standard", [7, 2]), pay("challenge", [7, 2]), pay("standard", [3, 7]), pay("challenge", [3, 7]), pay("challenge", [7, 1], true)];
    const note = d._difficultyHtml().includes(d.t.difficultyBonus);
    d.save.difficulty = keepDiff; d.save.stars = {};
    return eq([res, note], [[52, 71, 9, 9, 25], true]);
  });
  t("inspired looks: Laura plays left-handed (her card says Gauchère under her name, nobody else gets a hand line), Cyril wears a cap, Jay is the tallest with short hair", () => {
    window.KR_CONFIG.duelNames = "fun"; d.lang = "fr";
    const look = (id) => d._plook(T.cast.find((p) => p.id === id)), laura = look("pass"), cyril = look("reach"), jay = look("touch");
    const tallest = T.cast.every((p) => p.id === "touch" || ((look(p.id).build || {}).h || 1) < jay.build.h);
    // v75: the hand left the strength line; only a left-hander shows it, under the name (Laura in French).
    const keep = [d.lang, d.t, d.previewPlayer, d.matchSetup]; d.lang = "fr"; d.t = d._dict(); d.matchSetup = false;
    d.previewPlayer = "pass"; d._showSelect(); const lauraHand = (d.panelEl.querySelector(".kr-duel-hand") || {}).textContent || "";
    d.previewPlayer = "touch"; d._showSelect(); const jayHand = !!d.panelEl.querySelector(".kr-duel-hand");
    const prof = window.KR_DUEL.getPlayerProfile("pass", window.KR_WORDING, "fr");
    [d.lang, d.t, d.previewPlayer, d.matchSetup] = keep;
    window.KR_CONFIG.duelNames = "neutral"; d.lang = window.KR_LANG || "en";
    const card = lauraHand + "|" + prof.hand + "|" + (jayHand ? "jay" : "");
    return eq([laura.hand, card === "Gauchère|Gauchère|", cyril.acc, !!cyril.capColor && cyril.capColor !== cyril.hair, jay.hairStyle, tallest], ["left", true, "cap", true, "short", true]);
  });
  t("inspired looks: the silhouettes follow the players' real heights, tallest to shortest, in both editions", () => {
    window.KR_CONFIG.duelNames = "fun";
    const h = (lang, id) => { d.lang = lang; const P = T.cast.find((p) => p.id === id); return (d._plook(P).build || P.pal.build || {}).h || 1; };
    // EN: Ben 1.85, JW 1.80, Hayden 1.75, Tyra 1.73, Anna Bright 1.70, Anna Leigh 1.68. FR: Jay 1.92, Noé = Cyril 1.78, Valentine = Laura about 1.60, Myriam 1.57.
    const en = ["touch", "sprint", "power", "precision", "pass", "reach"].map((id) => h("en", id));
    const fr = ["touch", "sprint", "reach", "power", "pass", "precision"].map((id) => h("fr", id));
    window.KR_CONFIG.duelNames = "neutral"; d.lang = window.KR_LANG || "en";
    const down = (a, strict) => a.every((x, i) => i === 0 || (strict ? x < a[i - 1] : x <= a[i - 1]));
    return eq([down(en, true), down(fr, false), fr[1] === fr[2], fr[3] === fr[4], fr[4] > fr[5]], [true, true, true, true, true]);
  });
  t("daily missions: progress, reward once, none in drills", () => {
    d.drill = null; d.save.missions = null; d.save.coins = 0; const m = d._missions(), id = m.list[0].id, n = m.list[0].n;
    d._mission(id, n, id === "rally"); const c1 = d.save.coins; d._mission(id, n, id === "rally"); const c2 = d.save.coins;
    d.save.missions = null; d.drill = { id: "deep" }; d._mission(id, n, id === "rally"); const inDrill = !d._missions().state.done[id]; d.drill = null;
    // The very first match pays no mission (v77): it teaches the game.
    d.save.missions = null; d._noMissions = true; d._mission(id, n, id === "rally"); const inFirst = !d._missions().state.done[id]; d._noMissions = false; d.save.missions = null;
    return eq([m.list.length, new Set(m.list.map((x) => x.id)).size, c1, c2, inDrill, inFirst], [3, 3, 10, 10, true, true]);
  });
  t("day streak: consecutive day pays, a gap restarts", () => {
    const day = (o) => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
    d.save.coins = 0; d.save.streak = { last: day(-1), n: 2 }; d._checkStreak(); const a = [d.save.streak.n, d.save.coins];
    d.save.streak = { last: day(-5), n: 9 }; d._checkStreak(); const b = d.save.streak.n; d._checkStreak(); const c = d.save.streak.n;
    d.save.streak = { last: day(-2), n: 4 }; d._checkStreak(); const j1 = [d.save.streak.n, d.save.streak.joker === day(0)];
    d.save.streak = { last: day(-2), n: 4, joker: day(-3) }; d._checkStreak(); const j2 = d.save.streak.n;
    d.save.streak = { last: day(-2), n: 4, joker: day(-8) }; d._checkStreak(); const j3 = d.save.streak.n;
    d._streakBonus = 0; d._streakJoker = false;
    return eq([a, b, c, j1, j2, j3], [[3, 15], 1, 1, [5, true], 1, 5]);
  });
  t("beating the boss unlocks the character's ending on the result screen", () => {
    d.save.endings = {}; d.save.player = "touch"; d.save.official = false; fresh(); d.stage = 6; d.score = [11, 3]; d._afterPoint();
    const got = [!!d.save.endings.touch, d._pendingEnding]; d._showSplash("win");
    const txt = (d.panelEl.querySelector(".kr-duel-ending-text") || {}).textContent || "";
    d.stage = 0; d.save.stage = 0;
    return eq([got, txt.length > 20, d._pendingEnding], [[true, "touch"], true, null]);
  });
  t("mastery: 3 wins with a character gives a gold band", () => {
    const P = T.cast[0]; d.save.mastery = {}; const a = d._masteryPal(P).band; d.save.mastery = { [P.id]: 3 }; const b = d._masteryPal(P).band; d.save.mastery = {};
    return eq([a, b], [undefined, "#ffd60a"]);
  });
  t("menu shows missions, next unlock and the Official toggle", () => {
    d.save.coins = 100; d.save.owned = {}; d.tab = "play"; d._showMenu();
    const ms = d.panelEl.querySelectorAll(".kr-duel-missions li").length, un = (d.panelEl.querySelector(".kr-duel-unlock") || {}).textContent || "";
    const before = d.save.official; d._panelAction("official"); const after = d.save.official; d._panelAction("official");
    return eq([ms, /50/.test(un), before !== after], [0, true, true]);   // 150 for the next player (v77), 100 owned
  });
  // ── v27: spin, special move, placement help, levels ──
  const land = () => { let n = 0; while (!d.ball.bounces && n++ < 4000 && d.ball.live) d._stepBall(1 / 240); return { x: d.ball.x, y: d.ball.y }; };
  t("a curved shot bends in flight and still lands where it was aimed", () => {
    const fly = (spin) => {
      fresh(); d._wind = 0; const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3 });
      d._launch(h, { tx: 4, ty: 15, speed: 30, spin }, 0, 0);
      let bow = 0, n = 0;
      while (!d.ball.bounces && n++ < 4000) { d._stepBall(1 / 240); const line = 4 * (d.ball.y + 12) / 27; if (Math.abs(d.ball.x - line) > Math.abs(bow)) bow = d.ball.x - line; }
      return { bow, x: d.ball.x, y: d.ball.y, score: d.score.slice() };
    };
    const s = fly(1), p = fly(0);
    return (Math.abs(s.x - 4) < 0.4 && Math.abs(s.y - 15) < 0.6 && Math.abs(s.bow) > 0.8 && Math.abs(p.bow) < 0.1 && eq(s.score, [0, 0]) === true) ? true : JSON.stringify([s, p]);
  });
  t("spin kicks the ball sideways off the bounce", () => {
    const kick = (spin) => { fresh(); d._wind = 0; const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3 }); d._launch(h, { tx: 0, ty: 15, speed: 30, spin }, 0, 0); land(); return d.ball.vx; };
    const a = kick(1), b = kick(0);
    return (a > 2 && Math.abs(b) < 0.5) ? true : "vx after bounce " + a + " / " + b;
  });
  t("swipe shape: a straight swipe has no spin, a bowed one has, and the bow sets the side", () => {
    const sw = (bx) => { const pts = []; for (let i = 0; i <= 10; i++) pts.push({ x: 300 + bx * Math.sin(Math.PI * i / 10), y: 700 - i * 10 }); d.swipe = { id: 1, ox: 300, oy: 700, x: 300, y: 600, pts }; const s = d._swipeSpin(); d.swipe = null; return s; };
    const straight = sw(0), right = sw(25), left = sw(-25), slight = sw(6);
    return (straight === 0 && slight === 0 && right !== 0 && left === -right) ? true : [straight, slight, right, left].join(",");
  });
  t("energy: three clean hits give +1; a full gauge and a double tap start the super; the next hit is the special shot", () => {
    d.save.owned = { power: true }; d.save.player = "power"; fresh();
    const hit = () => { const h = hitter(0, -12); d.ball = ball({ x: 1.4, y: -12, z: 1, lastHitTeam: 1, bounces: 1, hits: 3 }); d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0); return d.ball.special || ""; };
    hit(); hit(); const two = d.charge; hit(); const three = d.charge;
    d._lastTapAt = null; const lone = [d._superTap(), d._superTap()];   // gauge not full: taps stay plain taps
    d.charge = d._chargeMax(); d._lastTapAt = null;
    const first = d._superTap(), second = d._superTap(), armed = [d._superShot, d._pw("any"), d.charge, d._superReady()];
    d._point(0, "winner"); d.phase = "rally"; const kept = [d._superShot, d.charge];   // a point in between: still armed, no energy
    const fired = hit(), on = d._pw("power"), after = hit();
    const out = [two, three, lone, first, second, armed, kept, fired, on, after, d._m.specials, !!d._cine];
    d.daily = { key: "2026-01-01", idx: 0, seed: 1 }; const none = [d._specialKind(), d._superReady()]; d.daily = null;
    d.save.player = "touch";
    return eq([out, none], [[0, 1, [false, false], false, true, [true, false, 0, false], [true, 0], "meteor", false, "", 1, true], ["", false]]);
  });
  t("Space twice with a full gauge starts the super; the first tap is kept for the ball, nothing is lost", () => {
    fresh(); d.charge = d._chargeMax(); d._lastTapAt = null; d.paused = false;
    const h = hitter(0, -12); h.recoverUntil = 0; d.ball = ball({ x: 0, y: 12, z: 2, vy: -8, lastHitTeam: 1, bounces: 0, hits: 3 });
    const sp = { key: " ", repeat: false, target: null, preventDefault() {} };
    d._key(sp, true); d._key(sp, false); const kept = h.armedBall === d.ball.id && !(h.recoverUntil > d.now);
    d._key(sp, true); d._key(sp, false); d.paused = true;
    return eq([kept, d._superShot, d.charge, h.recoverUntil, d._shotFeedback, h.armedBall === d.ball.id], [true, true, 0, 0, "", true]);
  });
  t("energy fills from points, capsules, an attacked gold ball and a combo finisher, never while the super runs", () => {
    fresh(); d._point(0, "winner"); const pt = d.charge;
    d.phase = "rally"; d.charge = 0; d.power = { key: "touch", until: d.now + 5 }; d._point(0, "winner"); const during = d.charge;
    fresh(); d.charge = d._chargeMax() - 1; const fill = d._gainEnergy(1); const capped = [d._gainEnergy(1), d.charge === d._chargeMax()];
    return eq([pt, during, fill, capped], [1, 0, true, [false, true]]);
  });
  t("every special shot clears the net and lands in the court", () => {
    for (const kind of ["feather", "bolt", "rainbow", "laser", "meteor", "curve"]) for (const ox of [-5, 5]) {
      fresh(); d._wind = 0; d.actors.filter((a) => a.team === 1).forEach((a) => { a.x = ox; });
      const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12, z: 1.5, lastHitTeam: 1, bounces: 1, hits: 3 });
      d._launch(h, d._specialShot(kind), 0, 0); const at = land();
      if (d.score[1] !== 0 || Math.abs(at.x) > 10 || at.y <= 0 || at.y > 22) return kind + " landed at " + JSON.stringify(at) + " score " + d.score;
      if (Math.sign(at.x) === Math.sign(ox)) return kind + " went toward the opponents";
    }
    return true;
  });
  t("placement help walks to the incoming ball; a key held wins at once; off means no move", () => {
    const run = (assist, keys) => {
      d.save.assist = assist; fresh(); d.keys = keys || {}; const h = hitter(0, -16); const o = d.actors.find((a) => a.team === 1); o.x = 0; o.y = 14;
      d.ball = ball({ x: 0, y: 14, z: 2, lastHitTeam: 0, bounces: 1, hits: 3 }); d._launch(o, { tx: 6, ty: -15, speed: 30 }, 0, 0);
      for (let i = 0; i < 12; i++) d._update(0.03);
      const x = h.x; d.keys = {}; return x;
    };
    const on = run(true), off = run(false), manual = run(true, { l: true });
    d.save.assist = false;
    return (on > 1.5 && Math.abs(off) < 0.01 && manual < -1) ? true : [on, off, manual].join(" / ");
  });
  t("placement help leaves a ball that is going out", () => {
    d.save.assist = true; fresh(); const h = hitter(0, -16); const o = d.actors.find((a) => a.team === 1); o.x = 0; o.y = 14;
    d.ball = ball({ x: 0, y: 14, z: 2, lastHitTeam: 0, bounces: 1, hits: 3 }); d._launch(o, { tx: 14, ty: -15, speed: 30 }, 0, 0);
    const g = d._assistGoal(); d.save.assist = false;
    return eq(g, null);
  });
  t("placement help works on level 1 only; from level 2 the menu says so", () => {
    const keep = [d.stage, d.level]; d.save.assist = true; d.level = null;
    d.stage = 0; const lv1 = d._assistOn(); d.stage = 2; const lv3 = d._assistOn();
    const sw = d._assistHtml().includes('data-duel="assist"');
    d.stage = keep[0]; d.level = keep[1]; d.save.assist = false;
    return eq([lv1, lv3, sw], [true, false, false]);
  });
  t("from level 2 a coach line says to move to the ball, until 3 returns there", () => {
    const keep = [d.stage, d.level, d.save.moveHits]; d.level = null;
    const show = () => { fresh(); d._shotFeedback = ""; d._shotFeedbackUntil = 0; d.ball = ball({ y: 10, lastHitTeam: 1 }); d._coachKey = "x"; d._coachTick(); return d._coachKey; };
    d.save.moveHits = 0; d.stage = 0; const lv1 = show(); d.stage = 1; const lv2 = show();
    d.ball = ball({ x: 0, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3 }); d._launch(hitter(0, -12), { tx: 0, ty: 15, speed: 30 }, 0, 0);
    const counted = d.save.moveHits; d.save.moveHits = 3; const after = show();
    d.stage = keep[0]; d.level = keep[1]; d.save.moveHits = keep[2];
    return eq([lv1, lv2, counted, after], ["", "moveTip", 1, ""]);
  });
  t("from level 3 a coach line says to aim away from the opponent, until 3 aimed returns", () => {
    const keep = [d.stage, d.level, d.save.moveHits, d.save.aimHits, d.save.comboHits]; d.level = null; d.save.comboHits = 2;
    const show = () => { fresh(); d._shotFeedback = ""; d._shotFeedbackUntil = 0; d.ball = ball({ y: 10, lastHitTeam: 1 }); d._coachKey = "x"; d._coachTick(); return d._coachKey; };
    const ret = (ax) => { const h = hitter(0, -12); h.aimX = ax; d.ball = ball({ x: 0, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3 }); d._launch(h, { tx: ax * 8, ty: 15, speed: 30 }, 0, 0); };
    d.save.moveHits = 3; d.save.aimHits = 0; d.stage = 1; const lv2 = show(); d.stage = 2; const lv3 = show();
    d.save.moveHits = 0; const moveFirst = show(); d.save.moveHits = 3;
    show(); ret(0); const straight = d.save.aimHits; ret(-0.6); const aimed = d.save.aimHits;
    d.save.aimHits = 3; const after = show();
    d.stage = keep[0]; d.level = keep[1]; d.save.moveHits = keep[2]; d.save.aimHits = keep[3]; d.save.comboHits = keep[4];
    const both = [d.t.aimTipTouch, d.t.aimTipKeys, window.KR_WORDING.duelFr.aimTipTouch, window.KR_WORDING.duelFr.aimTipKeys].every((x) => typeof x === "string" && x.length > 20);
    return eq([lv2, lv3, moveFirst, straight, aimed, after, both], ["", "aimTip", "moveTip", 0, 1, "", true]);
  });
  t("from level 3 three different shots in a row make a combo; repeating a shot or losing the point breaks it, a stretched ball does not count", () => {
    const keep = [d.stage, d.level, d.daily]; d.level = null; d.daily = null; fresh();
    const plain = (ax) => ({ tx: ax * 8, ty: 15, speed: 33 });
    const step = (ax, shot, bad) => d._comboStep(shot || plain(ax), ax, bad || 0);
    d.stage = 1; d.combo = { n: 0, last: "" }; const lv2 = [step(0), step(-0.6), step(0.6)];
    d.stage = 2; d.combo = { n: 0, last: "" }; const same = [step(0), step(0.1), step(-0.2)];
    d.combo = { n: 0, last: "" }; const chain = [step(0), step(-0.6), step(0, { kind: "drop", tx: 0, ty: 6, speed: 22 }), step(0.6)];
    d.combo = { n: 0, last: "" }; const broken = [step(0), step(-0.6), step(0.6, null, 0.9), step(0)];
    d.combo = { n: 2, last: "mid" }; d._point(0, "out", null); const won = d.combo.n; d.phase = "rally"; d._point(1, "out", null); const afterPoint = [won, d.combo.n]; d.phase = "rally";
    d.combo = { n: 2, last: "mid" }; const h = hitter(0, -12); h.aimX = -0.6; h.greenSwing = false;
    d.ball = ball({ x: 0.4, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3 });
    const hit = d._tryHit(h, d._shotFor(-0.6, 0), 0.55); const fin = !!d.ball.combo;
    d.daily = { seed: 1 }; d.combo = { n: 0, last: "" }; const daily = [step(0), step(-0.6), step(0.6)];
    d.stage = keep[0]; d.level = keep[1]; d.daily = keep[2];
    return eq([lv2, same, chain, broken, afterPoint, hit, fin, daily], [[0, 0, 0], [1, 1, 1], [1, 2, 3, 1], [1, 2, 0, 3], [2, 0], true, true, [0, 0, 0]]);
  });
  t("a combo finisher goes to the open side, unless the player aimed wider there or it is the boss", () => {
    const keep = [d.stage, d.level, d.daily]; d.level = null; d.daily = null;
    const opp = () => d.actors.find((a) => a.team === 1);
    const finish = (stage, oppX, ax) => {
      d.stage = stage; fresh(); d.combo = { n: 2, last: "drop" }; opp().x = oppX;
      const h = hitter(0, -12); h.aimX = ax; h.greenSwing = false;
      d.ball = ball({ x: 0.4, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3 });
      d._tryHit(h, d._shotFor(ax, 0), 0.3);
      return Math.round(d._predict().bounce.x);
    };
    const res = [finish(2, -3, 0) >= 5, finish(2, 3, 0) <= -5, finish(2, 3, -0.9) <= -7, Math.abs(finish(6, -3, 0)) <= 1];
    [d.stage, d.level, d.daily] = keep;
    return eq(res, [true, true, true, true]);
  });
  t("from level 3 a coach line explains the combo once the aiming line is done, until 2 combos", () => {
    const keep = [d.stage, d.level, d.save.moveHits, d.save.aimHits, d.save.comboHits]; d.level = null;
    const show = () => { fresh(); d._shotFeedback = ""; d._shotFeedbackUntil = 0; d.ball = ball({ y: 10, lastHitTeam: 1 }); d._coachKey = "x"; d._coachTick(); return d._coachKey; };
    d.save.moveHits = 3; d.save.aimHits = 3; d.save.comboHits = 0; d.stage = 1; const lv2 = show(); d.stage = 2; const lv3 = show();
    d.save.aimHits = 0; const aimFirst = show(); d.save.aimHits = 3;
    show(); d.combo = { n: 2, last: "mid" }; d._comboStep({ tx: -5, ty: 15, speed: 33 }, -0.6, 0); const counted = d.save.comboHits;
    d.save.comboHits = 2; const after = show();
    d.stage = keep[0]; d.level = keep[1]; d.save.moveHits = keep[2]; d.save.aimHits = keep[3]; d.save.comboHits = keep[4];
    const fr = window.KR_WORDING.duelFr;
    const both = [d.t.comboTipTouch, d.t.comboTipKeys, fr.comboTipTouch, fr.comboTipKeys].every((x) => typeof x === "string" && x.length > 20);
    return eq([lv2, lv3, aimFirst, counted, after, both], ["", "comboTip", "aimTip", 1, "", true]);
  });
  t("a high ball (from level 2): attacking it to the side puts it away to the open side, a tap to the middle is a safe return", () => {
    const keep = [d.stage, d.level, d.daily, d.drill]; d.level = null; d.daily = null;
    const on = []; d.stage = 0; on.push(d._highOn()); d.stage = 1; on.push(d._highOn());
    const opp = () => d.actors.find((a) => a.team === 1);
    const hitHigh = (ax) => {
      d.stage = 1; fresh(); d.combo = { n: 0, last: "" }; opp().x = -3;
      const h = hitter(0, -12); h.aimX = ax; h.greenSwing = false;
      d.ball = ball({ x: 0.4, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3, popup: true });
      d._tryHit(h, d._shotFor(ax, 0), 0.3);
      return [!!d.ball.popKill, !!d.ball.hadPop, Math.round(d._predict().bounce.x) >= 5];
    };
    const attack = hitHigh(0.6), middle = hitHigh(0);
    [d.stage, d.level, d.daily, d.drill] = keep;
    return eq([on, attack, middle.slice(0, 2)], [[false, true], [true, true, true], [false, true]]);
  });
  t("a high ball coming at you glows gold and gets its coach line, until 2 attacks", () => {
    const keep = [d.stage, d.level, d.save.highHits, d.save.moveHits]; d.level = null; d.stage = 1;
    const show = (popup) => { fresh(); d._shotFeedback = ""; d._shotFeedbackUntil = 0; d.ball = ball({ y: 10, lastHitTeam: 1, popup }); d._coachKey = "x"; d._coachTick(); return d._coachKey; };
    d.save.moveHits = 3; d.save.highHits = 0; const plain = show(false), high = show(true);
    const h = hitter(0, -12); h.aimX = 0.6; h.greenSwing = false; d.combo = { n: 0, last: "" };
    d.ball = ball({ x: 0.4, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3, popup: true }); d._tryHit(h, d._shotFor(0.6, 0), 0.3); const counted = d.save.highHits;
    d.save.highHits = 2; const after = show(true);
    [d.stage, d.level, d.save.highHits, d.save.moveHits] = keep;
    const fr = window.KR_WORDING.duelFr;
    const both = [d.t.highTipTouch, d.t.highTipKeys, fr.highTipTouch, fr.highTipKeys].every((x) => typeof x === "string" && x.length > 20);
    return eq([plain !== "highTip", high, counted, after !== "highTip", both], [true, "highTip", 1, true, true]);
  });
  t("on the keyboard a held side arrow aims part way to the side, not onto the sideline", () => {
    fresh(); d.paused = false; d.phase = "rally"; const h = hitter(0, -12);
    const press = (k, down) => d._key({ key: k, target: null, repeat: false, preventDefault() {} }, down);
    d.keys = {}; h.recoverUntil = 0; press("ArrowLeft", true); press(" ", true); const left = h.aimX; press(" ", false); press("ArrowLeft", false);
    d.keys = {}; h.recoverUntil = 0; press("ArrowRight", true); press(" ", true); const right = h.aimX; press(" ", false); press("ArrowRight", false);
    d.keys = {}; h.recoverUntil = 0; press(" ", true); const middle = h.aimX; press(" ", false);
    d.paused = true;
    return eq([left, right, middle], [-0.65, 0.65, 0]);
  });
  t("on the keyboard a held up arrow attacks with a firm top spin, not the strongest one", () => {
    fresh(); d.paused = false; d.phase = "rally"; const h = hitter(0, -12);
    const press = (k, down) => d._key({ key: k, target: null, repeat: false, preventDefault() {} }, down);
    d.keys = {}; h.recoverUntil = 0; press("ArrowUp", true); press(" ", true); const up = h.aimY; press(" ", false); press("ArrowUp", false);
    d.keys = {}; h.recoverUntil = 0; press("ArrowDown", true); press(" ", true); const downY = h.aimY; press(" ", false); press("ArrowDown", false);
    d.keys = {}; h.recoverUntil = 0; press(" ", true); const middle = h.aimY; press(" ", false);
    d.paused = true;
    return eq([up, downY, middle], [0.65, -1, 0]);
  });
  t("the player's contact stops the world for a blink (hit stop); an opponent's does not", () => {
    fresh(); const h = d.actors.find((a) => a.human), ai = d.actors.find((a) => a.team === 1);
    d.realNow = 100; d._hitStopUntil = 0;
    d.ball = ball({ x: h.x, y: h.y, z: 1, lastHitTeam: 1, bounces: 1, hits: 3 });
    d._launch(h, { tx: 0, ty: 12, speed: 30 }, 0, 0);
    const mine = Math.round((d._hitStopUntil - d.realNow) * 1000);
    d._hitStopUntil = 0; d.ball = ball({ x: ai.x, y: ai.y, z: 1, lastHitTeam: 0, bounces: 1, hits: 4 });
    d._launch(ai, { tx: 0, ty: -12, speed: 30 }, 0, 0);
    const theirs = d._hitStopUntil;
    return eq([mine, theirs, d._hitPulse.human], [40, 0, false]);
  });
  t("on the keyboard the aim marker shows where held arrows really send the ball", () => {
    fresh(); d.paused = false; d.phase = "rally"; const h = hitter(0, -12);
    const press = (k, down) => d._key({ key: k, target: null, repeat: false, preventDefault() {} }, down);
    d.keys = {}; d.swipe = null; press("ArrowRight", true); press("ArrowUp", true);
    const marker = d._liveAim(); press(" ", true); const shot = [h.aimX, h.aimY]; press(" ", false);
    press("ArrowUp", false); press("ArrowRight", false); d.paused = true;
    return eq([marker.x, marker.y, shot[0], shot[1]], [0.65, 0.65, 0.65, 0.65]);
  });
  t("a full sideways swipe aims part way to the side, not onto the sideline", () => {
    const keep = d.swipe, far = d.W;
    d.swipe = { id: 1, ox: 100, oy: 300, x: 100 + far, y: 300, pts: [] }; const right = d._swipeAim();
    d.swipe = { id: 1, ox: 100, oy: 300, x: 100 - far, y: 300 - far, pts: [] }; const leftUp = d._swipeAim();
    d.swipe = keep;
    return eq([right.x, right.y, leftUp.x, leftUp.y], [0.65, 0, -0.65, 1]);
  });
  t("each new world the boss gets half as much tougher as the other opponents", () => {
    const keep = [d.stage, d.level, d.daily];
    const at = (st) => { d.stage = st; d.level = null; d.daily = null; return d._opp(); };
    const boss2 = at(13), boss3 = at(20), ace2 = at(12), ace3 = at(19);
    [d.stage, d.level, d.daily] = keep;
    const r = (x) => Math.round(x * 1000) / 1000;
    return eq([boss2.boss, boss3.boss, r(boss2.err / boss3.err), r(ace2.err / ace3.err)], [true, true, 1.136, 1.25]);
  });
  t("a strong opponent nets a stretched ball much less often than a weak one", () => {
    const ai = d.actors.find((a) => a.team === 1), keep = ai.skill;
    const nets = (err) => {
      ai.skill = Object.assign({}, keep, { err }); let n = 0;
      for (let i = 0; i < 300; i++) {
        fresh(); ai.x = 0; ai.y = 12; d.ball = ball({ x: 0, y: 12, z: 1, lastHitTeam: 0, bounces: 1, hits: 3 });
        d._launch(ai, { tx: 0, ty: -15, speed: 32 }, 0, 1);
        for (let f = 0; f < 120 && d.phase === "rally" && d.ball.y > -1; f++) d._stepBall(0.016);
        if (d.score[0] === 1) n++;
      }
      return n;
    };
    const weak = nets(2.6), strong = nets(0.7); ai.skill = keep;
    return strong < weak * 0.6 ? true : "weak " + weak + " strong " + strong;
  });
  t("replaying a level keeps your ladder place and keeps the best stars", () => {
    d.save.official = false; d.save.stars = {}; d.stage = 3; d.save.stage = 3; d.save.coins = 0;
    d.level = 1; fresh(); const idx = d._oppIdx(); d.score = [7, 1]; d._afterPoint(); clearTimeout(d._splashT);
    const a = [d.stage, d.save.stars[1], d.level, d._lastStars, d._advanced];
    d.level = 1; fresh(); d.score = [7, 5]; d._afterPoint(); clearTimeout(d._splashT);
    const b = [d.stage, d.save.stars[1], d._lastStars, d._newStars];
    d.level = null; fresh(); d.score = [7, 5]; d._afterPoint(); clearTimeout(d._splashT);
    const c = [d.stage, d.save.stars[3], d._advanced];
    d.stage = 0; d.save.stage = 0; d.level = null; d.save.stars = {};
    return eq([idx, a, b, c], [1, [3, 3, null, 3, false], [3, 3, 1, 0], [4, 1, true]]);
  });
  t("level twists: none in world 1 or on a boss, wind or fast ball from world 2", () => {
    d.stage = 21; const tw = []; for (let n = 0; n < 21; n++) tw.push(d._levelInfo(n).twist); d.stage = 0;
    const w1 = tw.slice(0, 7).every((x) => x === ""), boss = tw[13] === "" && tw[20] === "", w2 = tw.slice(7, 13).every((x) => x === "wind" || x === "fast");
    return (w1 && boss && w2 && tw.slice(7, 13).includes("wind") && tw.slice(7, 13).includes("fast")) ? true : tw.join(",");
  });
  t("wind pushes the ball sideways and is not corrected", () => {
    fresh(); d._wind = 3.5; const h = hitter(0, -12); d.ball = ball({ x: 0, y: -12, z: 2, lastHitTeam: 1, bounces: 1, hits: 3 });
    d._launch(h, { tx: 0, ty: 15, speed: 30 }, 0, 0); const at = land(); d._wind = 0;
    return at.x > 0.5 ? true : "landed at x " + at.x;
  });
  t("levels tab: map of reached worlds, locked levels, and a replay starts from a node", () => {
    d.stage = 9; d.save.stage = 9; d.tab = "levels"; d.levelPick = null; d._showMenu();
    const all = d.panelEl.querySelectorAll(".kr-duel-level").length, locked = d.panelEl.querySelectorAll(".kr-duel-level:disabled").length;
    d._panelAction("lvl-2"); const picked = d.levelPick; d._panelAction("lvl-play"); const lv = d.level;
    d._panelAction("lvl-15"); const refused = d.levelPick;
    d.matchSetup = false; d.level = null; d.levelPick = null; d.stage = 0; d.save.stage = 0; d.tab = "play"; d._showMenu();
    return eq([all, locked, picked, lv, refused], [21, 11, 2, 2, 2]);
  });
  t("placement help switch and the five tabs are in the menu", () => {
    d.tab = "play"; d._showMenu(); const sw = d.panelEl.querySelector('[data-duel="assist"]'), tabs = d.panelEl.querySelectorAll(".kr-duel-tab").length;
    const before = sw.getAttribute("aria-checked"); d._panelAction("assist"); const after = d.panelEl.querySelector('[data-duel="assist"]').getAttribute("aria-checked"); d._panelAction("assist");
    return eq([tabs, before !== after], [5, true]);
  });
  t("early levels forgive timing: no fault for a swing before the bounce, the coach says why", () => {
    d.stage = 0; d.level = null; d.save.difficulty = "standard"; fresh(); forgiving();
    const on = d._forgiving(); const h = hitter(0, -12);
    d.ball = ball({ x: 0, y: -12.5, z: 2, lastHitTeam: 1, hits: 1 });
    const r = d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0);
    return eq([on, r, d.score, d.phase, d._shotFeedback], [true, false, [0, 0], "rally", "shotBounce"]);
  });
  t("from level 4 on standard, timing is strict again; Daily is always strict", () => {
    d.stage = 3; d.level = null; d.save.difficulty = "standard"; fresh(); forgiving(); const strict = d._forgiving();
    d.save.difficulty = "relaxed"; const relaxed = d._forgiving(); d.save.difficulty = "standard";
    d.stage = 0; const daily0 = d.daily; d.daily = { key: "x" }; const daily = d._forgiving(); d.daily = daily0;
    return eq([strict, relaxed, daily], [false, true, false]);
  });
  t("a forgiving swing waits for a closer contact while the ball still comes in", () => {
    d.stage = 0; d.level = null; fresh(); forgiving(); const h = hitter(0, -12); h.swingUntil = d.now + 0.5;
    d.ball = ball({ x: 0, y: -8, z: 1.5, vy: -20, lastHitTeam: 1, bounces: 1, hits: 4 }); const waits = d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0);
    d.ball = ball({ x: 0, y: -8, z: 1.5, vy: 20, lastHitTeam: 1, bounces: 1, hits: 4 }); const goes = d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0);
    return eq([waits, goes], [false, true]);
  });
  t("first match keeps 'first to 5' and its easier opponent after the first return", () => {
    const keep = [d.stage, d.save.official]; d.save.official = false; d.stage = 0; d.level = null;
    d.daily = null; d.save.coached = false; d._startMatch(); d.paused = true;
    const base = KR_DUEL.ladder[0], before = [d._fmt().to, d._opp().err > base.err];
    d.save.coached = true;   // what the first legal return does
    const after = [d._fmt().to, d._opp().err > base.err];
    d.phase = "rally"; d.score = [5, 1]; d._afterPoint();
    const ended = d._fmt().to;
    d.stage = keep[0]; d.save.official = keep[1]; fresh();
    return eq([before, after, ended], [[5, true], [5, true], 7]);
  });
  t("a tap far from the incoming ball is kept for it, never as a perfect hit (v77); a tap on the green ring hits at once", () => {
    d.stage = 0; d.level = null; d.save.difficulty = "standard"; fresh(); forgiving(); d.save.assist = false;
    const h = hitter(0, -12); h.recoverUntil = 0; h.armedBall = null;
    d.ball = ball({ x: 0, y: 6, z: 3, vy: -12, lastHitTeam: 1, bounces: 0, hits: 4 }); d._swing(0, 0);
    const far = [h.armedBall === d.ball.id, h.armEarly, !(h.swingUntil > d.now), !(h.recoverUntil > d.now)];
    // The kept tap fires when the ball is in reach, with the green ring's reach, but its hit is never perfect.
    d.ball.x = 0.3; d.ball.y = -12.4; d.ball.z = 1.5; d.ball.bounces = 1; d.ball.vy = -1; d._update(0.0001);
    const fired = h.armedBall === null && h.greenSwing, hitK = d.ball.lastHitTeam === 0, perfectK = !!d.ball.perfect;
    h.armedBall = null; h.armEarly = false; h.recoverUntil = 0;
    d.ball = ball({ x: 0, y: -9, z: 1.5, vy: -20, lastHitTeam: 1, bounces: 1, hits: 4 }); const green = d._hittable(); d._swing(0, 0);
    const win = +(h.swingUntil - d.now).toFixed(2), hit = d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0);
    return eq([far, fired, hitK, perfectK, green, h.greenSwing, win, hit], [[true, true, true, true], true, true, false, true, true, 0.6, true]);
  });
  t("one swing per ball: taps nonstop never swing when the ball arrives; a single tap on the green ring still hits", () => {
    d.stage = 0; d.level = null; d.save.difficulty = "standard"; fresh(); forgiving(); d.save.assist = false;
    const h = hitter(0, -12); h.recoverUntil = 0; h.armedBall = null;
    d.ball = ball({ x: 0, y: 6, z: 3, vy: -12, lastHitTeam: 1, bounces: 0, hits: 4 }); d._swing(0, 0);   // kept for the ball (v77)
    d._swing(0, 0);   // a second tap on the same ball cancels the kept one and starts a recovery
    const recovering = h.armedBall === null && h.recoverUntil > d.now;
    d.now += 0.3; d._swing(0, 0);   // tapping again while recovering is lost and restarts the recovery
    const lost = h.recoverUntil > d.now + 0.4, note = d._shotFeedback;
    d.ball = ball({ x: 0, y: -9, z: 1.5, vy: -20, lastHitTeam: 1, bounces: 1, hits: 4 }); d.now += 0.2; h.swingUntil = 0; d._swing(0, 0);
    const blocked = !(h.swingUntil > d.now) && h.armedBall === null;
    h.recoverUntil = 0; d._swing(0, 0);   // the same tap with no swing in the air before it
    const hit = h.swingUntil > d.now && d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0);
    const words = [window.KR_WORDING.duel.shotSpam, window.KR_WORDING.duelFr.shotSpam].every((x) => typeof x === "string" && x.length > 10);
    return eq([recovering, lost, note, blocked, hit, words], [true, true, "shotSpam", true, true, true]);
  });
  t("from level 4 an orange ring shows just before the green one; a tap on it fires when it turns green", () => {
    d.stage = 3; d.level = null; d.save.difficulty = "standard"; fresh(); forgiving(); d.save.assist = false; d.paused = false;
    const strict = !d._forgiving(), h = hitter(0, -12), reach = d._hitReach(h);
    d.ball = ball({ x: 0, y: -12 + reach + 1.5, z: 1.5, vy: -20, lastHitTeam: 1, bounces: 1, hits: 4 });
    const ready = d._cueState(); d._swing(0, 0);
    const armed = h.armedBall === d.ball.id, waiting = h.swingUntil === 0;
    let fired = false; for (let i = 0; i < 20 && !fired; i++) { d._update(1 / 60); fired = d.ball.lastHitTeam === 0; }
    d.stage = 0; fresh(); forgiving(); h.armedBall = null;
    d.ball = ball({ x: 0, y: -12 + reach + 1.5, z: 1.5, vy: -20, lastHitTeam: 1, bounces: 1, hits: 4 }); const early = d._cueState();
    d.paused = true;
    return eq([strict, ready, armed, waiting, fired, early], [true, "ready", true, true, true, ""]);
  });
  t("in Relaxed mode the orange ring still shows from level 4, and a tap on it still fires at green", () => {
    const keepDiff = d.save.difficulty;
    d.stage = 3; d.level = null; d.save.difficulty = "relaxed"; fresh(); forgiving(); d.save.assist = false; d.paused = false;
    const relaxed = d._forgiving(), h = hitter(0, -12), reach = d._hitReach(h);
    d.ball = ball({ x: 0, y: -12 + reach + 1.5, z: 1.5, vy: -20, lastHitTeam: 1, bounces: 1, hits: 4 });
    const ready = d._cueState(); d._swing(0, 0);
    let fired = false; for (let i = 0; i < 20 && !fired; i++) { d._update(1 / 60); fired = d.ball.lastHitTeam === 0; }
    d.stage = 1; fresh(); forgiving(); h.armedBall = null;
    d.ball = ball({ x: 0, y: -12 + reach + 1.5, z: 1.5, vy: -20, lastHitTeam: 1, bounces: 1, hits: 4 }); const lv2 = d._cueState();
    d.save.difficulty = keepDiff; d.paused = true;
    return eq([relaxed, ready, fired, lv2], [true, "ready", true, ""]);
  });
  t("Relaxed mode gives a little more reach, but not in the Daily Duel or a drill", () => {
    const keepDiff = d.save.difficulty, keepDaily = d.daily, keepDrill = d.drill;
    d.stage = 3; d.level = null; d.daily = null; d.drill = null; fresh(); const h = hitter(0, -12);
    d.save.difficulty = "standard"; const std = d._hitReach(h);
    d.save.difficulty = "challenge"; const hard = d._hitReach(h);
    d.save.difficulty = "relaxed"; const rel = d._hitReach(h);
    d.ball = ball({ x: 0, y: -12 + std + 0.3, z: 1.5, lastHitTeam: 1, bounces: 1, hits: 4 }); const inReach = d._hittable();
    const plain = (k, v) => { d[k] = v; d.save.difficulty = "relaxed"; const r = d._hitReach(h); d.save.difficulty = "standard"; const s2 = d._hitReach(h); d[k] = null; return r === s2; };
    const drill = plain("drill", { id: "deep" }), daily = plain("daily", { key: "2099-01-01", idx: 0, seed: 1 });
    d.daily = keepDaily; d.drill = keepDrill; d.save.difficulty = keepDiff; d.paused = true;
    return eq([Math.round(rel / std * 100), hard === std, inReach, drill, daily], [115, true, true, true, true]);
  });
  t("placement help pauses while a swing waits to connect", () => {
    d.stage = 0; d.level = null; fresh(); forgiving(); d.save.assist = true; d.paused = false;
    const h = hitter(-6, -14); d.ball = ball({ x: 4, y: -2, z: 3, vy: -14, lastHitTeam: 1, bounces: 0, hits: 4 });
    h.swingUntil = d.now + 0.5; h.swung = false; const x0 = h.x; d._update(0.05); const still = Math.abs(h.x - x0) < 1e-6;
    hitter(-6, -14); d.ball = ball({ x: 4, y: -2, z: 3, vy: -14, lastHitTeam: 1, bounces: 0, hits: 4 }); h.swingUntil = 0; d._update(0.05); const moves = Math.abs(h.x + 6) > 1e-3;
    d.save.assist = false; d.paused = true;
    return eq([still, moves], [true, true]);
  });
  t("the hit cue is on only when a swing would hit legally", () => {
    fresh(); hitter(0, -12);
    d.ball = ball({ x: 0.5, y: -12, z: 1, lastHitTeam: 1, bounces: 1, hits: 4 }); const ok = d._hittable();
    d.ball = ball({ x: 0.5, y: -12, z: 2, lastHitTeam: 1, bounces: 0, hits: 1 }); const mustBounce = d._hittable();
    d.ball = ball({ x: 0, y: 8, z: 1, lastHitTeam: 1, bounces: 0, hits: 4 }); const far = d._hittable();
    return eq([ok, mustBounce, far], [true, false, false]);
  });
  t("every point says why and who: you, your partner or them", () => {
    fresh(); const P = d.t.pointWhy;
    d.ball = ball({ lastHitTeam: 0, lastHitter: d.human }); d._point(1, "out"); const you = d.bannerEl.textContent.indexOf(P.out.you) === 0;
    d.phase = "rally"; d.ball = ball({ lastHitTeam: 0, lastHitter: { human: false, team: 0 } }); d._point(1, "net"); const partner = d.bannerEl.textContent.indexOf(P.net.partner) === 0;
    d.phase = "rally"; d.ball = ball({ lastHitTeam: 1, lastHitter: d.actors[1] }); d._point(0, "out"); const them = d.bannerEl.textContent.indexOf(d.t.pointWhyEasy.out) === 0;
    d.phase = "rally"; const h = hitter(0, -3); d.ball = ball({ x: 0, y: -3.5, z: 2, lastHitTeam: 1, hits: 3 }); d._tryHit(h, { tx: 0, ty: 15, speed: 30 }, 0); const kitchen = d.bannerEl.textContent.indexOf(P.kitchen.you) === 0;
    return eq([you, partner, them, kitchen], [true, true, true, true]);
  });
  t("the rule behind a point is explained once, with a longer pause to read it", () => {
    fresh(); d.save.rulesSeen = {};
    d.ball = ball({}); d._point(1, "net"); const first = [d._ruleText === d.t.pointRules.net, d._pointHold];
    d.phase = "rally"; d.ball = ball({}); d._point(1, "net"); const again = [d._ruleText, d._pointHold];
    return eq([first, again, d.save.rulesSeen.net], [[true, 3.2], ["", 1.35], true]);
  });
  t("the partner is steady at the first levels and keeps the ball in", () => {
    const run = (stage) => {
      d.stage = stage; d.level = null; d.mode = "doubles"; d.side = "left"; fresh();
      const ally = d.actors.find((a) => a.team === 0 && !a.human); let faults = 0, safe = true;
      for (let i = 0; i < 150; i++) {
        d.phase = "rally"; d.score = [0, 0]; ally.x = 5; ally.y = -14;
        d.ball = ball({ x: 5.3, y: -14.2, z: 1.2, lastHitTeam: 1, bounces: 1, hits: 4 });
        const shot = d._aiShot(ally); if (stage === 0 && (Math.abs(shot.tx) > 5 || Math.abs(shot.ty) < 12 || Math.abs(shot.ty) > 16.5)) safe = false;
        d._tryHit(ally, shot, ally.skill.err);
        let n = 0; while (d.phase === "rally" && d.ball.bounces < 1 && n++ < 3000) d._stepBall(1 / 240);
        if (d.score[1] > 0) faults++;
      }
      return { err: ally.skill.err, faults, safe };
    };
    const early = run(0), late = run(6); d.stage = 0; d.mode = "singles";
    if (!(early.err < 0.6 && early.safe && early.faults <= 6)) return "early partner " + JSON.stringify(early);
    return late.err > early.err ? true : "late partner " + JSON.stringify(late);
  });
  t("a capsule shows +1 and is explained the first time it falls", () => {
    fresh(); d.save.capsTip = false; d._banner("", 0); d._spawnCapsule();
    const hint = d.bannerEl.textContent === d.t.capsuleHint, saved = d.save.capsTip;
    d._banner("", 0); d.capsule = null; d._spawnCapsule(); const once = d.bannerEl.textContent === "";
    d.capsule = null;
    return eq([hint, saved, once], [true, true, true]);
  });
  t("shot by swipe: tap is safe, drop opens at level 2, top spin at level 4", () => {
    const kinds = (stage) => { d.stage = stage; d.level = null; d.daily = null; return [d._returnShot(0, 0).kind || "plain", d._returnShot(0, -1).kind || "plain", d._returnShot(0, 1).kind || "plain"]; };
    const l1 = kinds(0), l2 = kinds(1), l4 = kinds(3);
    d.stage = 0; const lockedDown = Math.abs(d._returnShot(0, -1).ty), lockedUp = Math.abs(d._returnShot(0, 1).ty);
    return eq([l1, l2, l4, lockedDown >= 9, lockedUp <= 16.5], [["plain", "plain", "plain"], ["plain", "drop", "plain"], ["plain", "drop", "topspin"], true, true]);
  });
  t("the swipe's length sets the force: a longer drop lands nearer the net, a longer top spin goes faster", () => {
    d.stage = 3; d.level = null;
    const d1 = d._returnShot(0, -0.5), d2 = d._returnShot(0, -1), t1 = d._returnShot(0, 0.5), t2 = d._returnShot(0, 1); d.stage = 0;
    return eq([d2.ty < d1.ty, t2.speed > t1.speed], [true, true]);
  });
  t("clean drops and top spins clear the net and land in, the top spin arrives sooner", () => {
    d.stage = 3; d.level = null; const times = {};
    for (const [kind, ay] of [["drop", -0.6], ["drop", -1], ["topspin", 0.6], ["topspin", 1], ["plain", 0.35]]) for (const y0 of [-19, -12, -8]) {
      fresh(); const h = hitter(0, y0); d.ball = ball({ x: 0, y: y0, z: 1.5, lastHitTeam: 1, bounces: 1, hits: 4 });
      const shot = kind === "plain" ? T.aimToShot(0, ay, 1) : d._returnShot(0, ay);
      d._launch(h, shot, 0, 0); let n = 0;
      while (d.phase === "rally" && d.ball.bounces < 1 && n++ < 4000) d._stepBall(1 / 240);
      if (d.phase !== "rally" || d.score[1] !== 0) return kind + " from " + y0 + " lost the point";
      if (kind === "drop" && !(d.ball.y > 0 && d.ball.y < 7.5)) return "drop landed at " + d.ball.y;
      if (kind === "topspin" && !(d.ball.y > 14 && d.ball.y < 22)) return "top spin landed at " + d.ball.y;
      times[kind] = (times[kind] || 0) + n;
    }
    d.stage = 0;
    return times.topspin / 6 < times.plain / 3 ? true : "top spin not faster " + JSON.stringify(times);
  });
  t("a newly opened shot is announced once at the start of a match", () => {
    d.save.shotTips = { drop: false, topspin: false }; d.stage = 1; d.level = null; fresh();
    const first = d._unlockText === d.t.shotUnlock.drop; fresh(); const again = d._unlockText;
    d.stage = 0;
    return eq([first, again, d.save.shotTips.drop], [true, "", true]);
  });
  t("a brand-new player goes straight to the versus screen, and the menu shows only the Play tab", () => {
    const keep = [d.save.picked, d.stage, d.level];
    d.save.picked = false; d.stage = 0; d.level = null; d.daily = null; d._beginMatchSetup();
    const vs = [!!d.panelEl.querySelector(".kr-duel-versus"), !!d.panelEl.querySelector(".kr-duel-steps"), !!d.panelEl.querySelector('[data-duel="selok"]')];
    d._clearScreenTimers(); d._showMenu(); const tabsNew = d.panelEl.querySelectorAll(".kr-duel-tab").length;
    d.save.picked = true; d._showMenu(); const tabsPicked = d.panelEl.querySelectorAll(".kr-duel-tab").length;
    d.save.picked = keep[0]; d.stage = keep[1]; d.level = keep[2];
    return eq([vs, tabsNew, tabsPicked], [[true, false, false], 0, 5]);
  });
  t("Captain Kitchen's signature lob: announced, deep, away from you, only when you are at the net", () => {
    const keep = [d.stage, d.level, d.mode]; d.mode = "singles"; d.stage = 6; d.level = null; fresh(); d._rage = false;
    const boss = d.actors.find((a) => a.team === 1), h = d.human;
    const plans = (hy) => {
      let n = 0;
      for (let i = 0; i < 60; i++) {
        h.x = 3; h.y = hy; boss.x = 0; boss.y = 16; boss.planId = -1; boss.sig = false;
        d.ball = ball({ x: 0, y: -2, z: 3, vx: 0, vy: 26, vz: 6, lastHitTeam: 0, hits: 3 }); d._ai(boss, 0.001);
        if (boss.sig) n++;
      }
      return n;
    };
    const atNet = plans(-6), back = plans(-20);
    boss.sig = true; h.x = 3; h.y = -6; const shot = d._aiShot(boss), still = boss.sig === true;
    d.ball = ball({ x: 0, y: 16, z: 2, lastHitTeam: 0, hits: 3, bounces: 1 }); d._launch(boss, shot, 0, 0);
    const tell = [shot.loft === true, shot.sig === true, shot.tx < 0, shot.ty < -17, still, boss.sig === false, d.save.bossSigSeen === true];
    d.stage = keep[0]; d.level = keep[1]; d.mode = keep[2];
    return atNet >= 3 && atNet <= 40 && back === 0 && tell.every(Boolean) ? true : "atNet " + atNet + " back " + back + " tell " + JSON.stringify(tell);
  });
  t("three opponents each play their own way (v74): Lou lobs with LOB over its head, Bo waits deep, Ace moves up", () => {
    const keep = [d.stage, d.level, d.mode, d.daily, d.drill, d.save.lobTellSeen]; d.level = null; d.daily = null; d.drill = null; d.mode = "singles";
    try {
      d.stage = 2; const lou = d._opp(); d.stage = 3; const bo = d._opp(); d.stage = 5; const ace = d._opp(); d.stage = 1; const dee = d._opp();
      const styles = [lou.style, bo.style, ace.style, dee.style || ""];
      // Bo waits behind the others' spot.
      d.stage = 3; fresh(); const boHome = d.actors.find((a) => a.team === 1).homeY;
      // Ace moves up to the Kitchen line once the rally is on, and stays home before the return.
      d.stage = 5; fresh(); const a5 = d.actors.find((a) => a.team === 1);
      const run = (hits) => { a5.x = 0; a5.y = 15; a5.planId = -1; d.ball = ball({ x: 0, y: 5, z: 2, vx: 0, vy: -20, vz: 2, lastHitTeam: 1, hits: hits }); for (let i = 0; i < 30; i++) d._ai(a5, 0.05); return a5.y; };
      const aceUp = run(3), aceReturn = run(1);
      // Lou plans lobs only when you stand forward, says so once, and the lob goes deep.
      d.stage = 2; fresh(); const l = d.actors.find((a) => a.team === 1), h = d.human; d.save.lobTellSeen = false;
      const plans = (hy) => { let n = 0; for (let i = 0; i < 60; i++) { h.x = 3; h.y = hy; l.x = 0; l.y = 15; l.planId = -1; l.lobPlan = false; d.ball = ball({ x: 0, y: -2, z: 3, vx: 0, vy: 26, vz: 6, lastHitTeam: 0, hits: 3 }); d._ai(l, 0.001); if (l.lobPlan) n++; } return n; };
      const fwd = plans(-8), back = plans(-20), told = d.save.lobTellSeen === true;
      l.lobPlan = true; h.x = 3; h.y = -8; const shot = d._aiShot(l);
      const g = d.ctx, texts = [], ft = g.fillText; g.fillText = function (txt) { texts.push(String(txt)); return ft.apply(this, arguments); };
      try { d.ball = ball({ x: 0, y: -2, z: 3, vy: 26, lastHitTeam: 0, hits: 3 }); d._drawActor(g, l); } finally { delete g.fillText; }
      const lobWord = texts.indexOf(d.t.lobWord) >= 0;
      d.ball = ball({ x: 0, y: 15, z: 2, lastHitTeam: 0, hits: 3, bounces: 1 }); d._launch(l, shot, 0, 0); const cleared = l.lobPlan === false;
      // The versus card says the style and how to beat it (not in the Daily).
      d.stage = 3; const card = d._habitHtml().indexOf(d.t.styleTips.back) >= 0;
      return eq([styles, boHome, aceUp < 11, aceReturn > 14, fwd >= 15 && fwd <= 45, back, told, shot.loft === true && shot.ty < -17, lobWord, cleared, card],
        [["lob", "back", "rush", ""], 18, true, true, true, 0, true, true, true, true, true]) === true ? true : "fwd " + fwd + " " + eq([styles, boHome, aceUp, aceReturn, back, told, shot, lobWord, cleared, card], []);
    } finally { d.stage = keep[0]; d.level = keep[1]; d.mode = keep[2]; d.daily = keep[3]; d.drill = keep[4]; d.save.lobTellSeen = keep[5]; d.paused = true; }
  });
  t("from world 2 opponents get a habit (lob, then mix), never the boss", () => {
    const keep = [d.stage, d.level]; d.level = null;
    d.stage = 8; const w2 = d._opp(); const html2 = d._habitHtml();
    d.stage = 15; const w3 = d._opp();
    d.stage = 13; const bossW2 = d._opp();
    d.stage = 1; const w1 = d._opp();
    d.stage = keep[0]; d.level = keep[1];
    return eq([w2.lobP >= 0.35, !!w2.mix, !!w3.mix, !!bossW2.mix, bossW2.lobP, !!w1.mix, html2.indexOf("kr-duel-twist--habit") > 0], [true, false, true, false, 0.1, false, true]);
  });
  t("a point given away by a stretched opponent credits your placement", () => {
    fresh(); d.ball = ball({ y: 0.05, vy: -10, lastHitTeam: 1, hits: 4, forced: "run" }); d._stepBall(0.016);
    const credit = d.bannerEl.textContent.indexOf(d.t.pointWhyForced.run) >= 0;
    fresh(); d.ball = ball({ y: 0.05, vy: -10, lastHitTeam: 1, hits: 4 }); d._stepBall(0.016);
    const plain = d.bannerEl.textContent.indexOf(d.t.pointWhyForced.run) < 0;
    return eq([d.score, credit, plain], [[1, 0], true, true]);
  });
  t("three losses in a row on a level offer a rematch in Relaxed mode", () => {
    const keep = [d.save.history, d.save.difficulty, d.stage, d.level]; d.stage = 2; d.level = null; d.daily = null;
    const loss = { d: 1, stage: 2, mode: "singles", you: 3, them: 7 };
    d.save.difficulty = "standard"; d.save.history = [loss, loss, loss]; const stuck = d._stuck();
    d._lastScore = [3, 7]; d._lastEarn = 0; d._lastDailyIdx = null; d._lastResult = "lose"; d._lastFault = "out"; d.phase = "menu"; d._showSplash("lose");
    const btn = !!d.panelEl.querySelector('[data-duel="relax-retry"]');
    d.save.history = [loss, { d: 1, stage: 2, mode: "singles", you: 7, them: 3 }, loss, loss]; const twoOnly = d._stuck();
    d.save.history = [loss, loss, loss]; d.save.difficulty = "relaxed"; const relaxed = d._stuck();
    d.save.difficulty = "standard"; d._panelAction("relax-retry"); const switched = d.save.difficulty; d.paused = true;
    d.save.history = keep[0]; d.save.difficulty = keep[1]; d.stage = keep[2]; d.level = keep[3];
    return eq([stuck, btn, twoOnly, relaxed, switched], [true, true, false, false, "relaxed"]);
  });
  t("corrupted saved data is sanitised", () => {
    d.destroy();
    localStorage.setItem("kr:duel", JSON.stringify({ history: "x", beaten: { 99999: true, a: true, 2: true }, equipped: "hack", daily: { key: "bad" }, lang: "zz", bestMargin: 9999, venue: "../x", coached: "yes", sound: "yes", shareDay: "bad", coins: -5, owned: { sprint: true, hacker: true }, player: "hacker" }));
    window.__ui._startDuel(); const s = window.__ui._duel.save;
    return eq([Array.isArray(s.history), Object.keys(s.beaten), s.equipped, s.daily, s.lang, s.bestMargin, s.venue, s.coins, Object.keys(s.owned), s.player, s.coached, s.sound, s.shareDay], [true, ["2"], "", null, "", 99, "auto", 0, ["sprint"], "touch", false, false, ""]);
  });
  return out;
});

let failed = 0;
for (const [name, ok, detail] of results) { if (ok) console.log("ok  ", name); else { failed++; console.error("FAIL", name, detail); } }
if (errors.length) { failed++; console.error("FAIL console/page errors:", errors.slice(0, 3).join(" | ")); }
console.log(results.length + " rule checks, " + failed + " failed");
await browser.close();
process.exit(failed ? 1 : 0);
