// Browser test of the Fight mode (fight.js): opens it from the Duel menu and from a ?duel=fight link, plays whole
// matches on a phone screen and a computer screen, and fails on any page error, a missing 3D arena or a match that
// never ends. Saves screenshots in test-results/fight/ (uploaded by CI) so the arena can be looked at.
// Needs a static server and playwright. Run: node tests/fight-browser.mjs
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL || "http://localhost:8123";
const OUT = new URL("../test-results/fight/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
let failed = 0;
const fail = (m) => { failed++; console.error("FAIL", m); };

// Headless Chrome draws WebGL in software only with this switch.
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist"] });

async function open(name, viewport, touch, lang, fightSave) {
  // Scale 1: software WebGL in CI draws a few frames a second at most, and the game slows down with it.
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript((fs) => { try { localStorage.setItem("kr:duel", JSON.stringify({ picked: true, coached: true, stage: 2, history: [{ you: 7, them: 3, stage: 0 }], player: "pass", owned: { pass: true } })); if (fs) localStorage.setItem("kr:fight", JSON.stringify(fs)); } catch (_) { } }, fightSave || null);
  await page.goto(BASE + "/classic.html?lang=" + lang);
  await page.waitForTimeout(600);
  await page.evaluate(() => { const o = KR_UI.prototype._startDuel; KR_UI.prototype._startDuel = function () { window.__ui = this; return o.apply(this, arguments); }; });
  const shot = async (n) => {
    await page.screenshot({ path: OUT + name + "-" + n + ".png" });
    // FIGHT_SHOTS_LOG=1 also prints a small JPEG in the log, for a reviewer who cannot download the artifact.
    if (process.env.FIGHT_SHOTS_LOG) console.log("SHOT " + name + "-" + n + " " + (await page.screenshot({ type: "jpeg", quality: 55 })).toString("base64"));
  };
  return { page, errors, shot };
}
const fightOf = (page) => page.evaluate(() => !!(window.__ui && window.__ui._duel && window.__ui._duel._fight));

// The tutorial (v84), played through the fight's own controls: each step must be done by doing it.
async function playTutorial(p, label) {
  const { page } = p;
  await page.waitForSelector(".kr-fight-tuto:not([hidden])", { timeout: 5000 });
  await p.shot(label + "-tuto-1");
  const seen = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    await page.waitForTimeout(30);
    const r = await page.evaluate(() => {
      const f = window.__ui._duel._fight; if (!f || !f.match) return { gone: 1 };
      for (let i = 0; i < 24 && f.tuto; i++) {
        const m = f.match, tu = f.tuto, id = ["move", "dink", "combo", "guard", "parry", "low", "lowguard", "throw", "step", "special", "super"][tu.i], o = m.f[1];
        const tick = (m.time * 120) | 0;
        f.keys = {}; f.btn = {};
        if (tu.wait <= 0 && m.phase === "fight") {
          if (id === "move") f.keys.arrowright = true;
          if (id === "low" && tick % 30 === 0) f._press("low");
          if (id === "lowguard" && o.state === "atk") { f.btn.guard = true; f.keys.arrowdown = true; }
          if (id === "throw") { if (m.dist() > 1.0) f.keys.arrowright = true; else if (tick % 30 === 0) f._press("throw"); }
          if (id === "special" && tick % 40 === 0) f._press("special");
          if ((id === "dink" || id === "combo") && (m.time * 120 | 0) % 24 === 0) f._press("dink");
          if (id === "combo" && (m.time * 120 | 0) % 24 === 8) f._press("drive");
          if (id === "guard" && o.state === "atk") f.btn.guard = true;
          if (id === "parry" && o.state === "atk" && o.move && o.st > o.move.start - 0.1) f.btn.guard = true;
          if (id === "step" && o.state === "atk" && o.st > 0.2) f._press("step");
          if (id === "super") f._press("super");
        }
        f._readStick();
        f.ai.tick(1 / 120);
        m.step(1 / 120).forEach((e) => f._onEvent(e));
      }
      return { step: f.tuto ? f.tuto.i : -1, text: f.tutoText.textContent, practice: f.match.practice };
    });
    if (r.gone) { fail(label + ": the fight closed during the tutorial"); return; }
    if (!seen.includes(r.step)) { seen.push(r.step); if (r.step === 3) await p.shot(label + "-tuto-4-guard"); if (r.step === 6) await p.shot(label + "-tuto-7-lowguard"); }
    if (r.step === -1) break;
  }
  if (seen.length < 11) fail(label + ": the tutorial did not go through its 11 steps: " + seen.join(","));
  // After the last step, the real fight starts by itself.
  await page.waitForFunction(() => { const f = window.__ui._duel._fight; return f && f.match && !f.match.practice; }, null, { timeout: 8000 }).catch(() => fail(label + ": no real fight after the tutorial"));
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kr:fight") || "{}"));
  if (saved.tuto !== true) fail(label + ": the tutorial was not saved as done");
  console.log("ok", label, "tutorial, steps", seen.join(","));
}

async function playMatch(p, label, opts = {}) {
  const { page } = p;
  if (!opts.noClick) await page.click('[data-fight="go"]');
  await page.waitForTimeout(500);
  await p.shot(label + "-1-round");
  // A few seconds with the real keys: walk in and swing.
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(1600);
  await page.keyboard.up("ArrowRight");
  for (const k of ["j", "j", "b", "k", "p", "l"]) { await page.keyboard.press(k); await page.waitForTimeout(140); }
  await p.shot(label + "-2-fight");
  // The super, shown on purpose for the screenshot.
  await page.evaluate(() => { const f = window.__ui._duel._fight; f.match.f[0].meter = 100; });
  await page.keyboard.press("o");
  await page.waitForTimeout(380);
  await p.shot(label + "-3-super");
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else res(n); })(); }));
  console.log(label, "frames a second here:", fps);
  // Then a scripted player through the fight's own controls and event handlers until the match ends. The game
  // clock is stepped here (the drawing still runs), because software WebGL in CI is too slow to play in real time.
  const t0 = Date.now(); let last = "", lastAt = 0, knocked = false;
  while (Date.now() - t0 < 200000) {
    await page.waitForTimeout(30);
    const r = await page.evaluate(() => {
      const f = window.__ui._duel._fight; if (!f || !f.match) return { gone: 1 };
      for (let i = 0; i < 24 && f.phase === "match"; i++) {
        const m = f.match, d = m.dist();
        f.keys = { arrowright: d > 1.4 }; f._readStick();
        if (m.phase === "fight" && d < 2 && Math.random() < 0.05) f._press(["dink", "dink", "drive", "smash", "step", "low", "throw", "special"][Math.floor(Math.random() * 8)]);
        f.ai.tick(1 / 120);
        m.step(1 / 120).forEach((e) => f._onEvent(e));
      }
      const m = f.match;
      if (f.phase === "result") return { done: 1, winner: m.winner, rounds: m.f.map((x) => x.rounds) };
      return { k: m.phase + m.round + "|" + m.f.map((x) => Math.round(x.hp)).join("-") + "|" + m.clock.toFixed(0), t: m.time, down: m.f[1].state === "down" };
    });
    if (r.gone) { fail(label + ": the fight closed by itself"); return; }
    if (r.done) { console.log("ok", label, "winner", r.winner === 0 ? "player" : "computer", "rounds", r.rounds.join("-")); break; }
    if (r.down && !knocked) { knocked = true; await p.shot(label + "-4-down"); }
    if (r.k !== last) { last = r.k; lastAt = r.t; }
    else if (r.t - lastAt > 10) { fail(label + ": nothing changed in 10 s of game time at " + last); return; }
  }
  if (!(await page.$('[data-fight="go"]'))) { fail(label + ": no result screen"); return; }
  await p.shot(label + "-5-result");
  if (opts.after) await opts.after();
}

// 1. Phone, French: from the Duel menu.
{
  const p = await open("phone-fr", { width: 390, height: 844 }, true, "fr");
  const { page } = p;
  await page.click('[data-action="play-duel"]');
  await page.waitForTimeout(400);
  if (await page.$('[data-duel="setup-cancel"]')) await page.click('[data-duel="setup-cancel"]');
  await page.waitForSelector('[data-duel="fight"]', { timeout: 5000 });
  const label = await page.textContent('[data-duel="fight"]');
  if (!/bonus/i.test(label) || !/combat 3D/i.test(label)) fail("phone-fr: the Duel menu button says " + label);
  // A bonus: Singles and Doubles are still there, and the fight button comes after them.
  const order = await page.evaluate(() => { const a = document.querySelector('[data-duel="singles"]'), b = document.querySelector('[data-duel="fight"]'); return !!a && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); });
  if (!order) fail("phone-fr: the fight button must come after the Singles and Doubles choice");
  await page.locator('[data-duel="fight"]').scrollIntoViewIfNeeded();
  await p.shot("0-duel-menu");
  await page.click('[data-duel="fight"]');
  await page.waitForSelector(".kr-fight", { timeout: 5000 });
  await page.waitForFunction(() => { const b = document.querySelector('[data-fight="go"]'); return b && !b.disabled; }, null, { timeout: 30000 });
  if (await page.$(".kr-fight-panel :text('ne peut pas')")) fail("phone-fr: no WebGL");
  await p.shot("1-menu");
  const fits = await page.evaluate(() => { const c = document.querySelector(".kr-fight-card"); return c.scrollWidth <= c.clientWidth + 1 && c.getBoundingClientRect().right <= innerWidth; });
  if (!fits) fail("phone-fr: text overflows the fight menu");
  // The first fight starts with the tutorial.
  await page.click('[data-fight="go"]');
  await playTutorial(p, "phone-fr");
  await playMatch(p, "phone-fr", { noClick: true });
  // The menu now offers the tutorial again.
  if (!(await page.$('[data-fight="tuto"]')) && !(await page.$('[data-fight="go"]'))) fail("phone-fr: no result screen after the match");
  // Touch buttons are on screen in a match, and within the screen.
  await page.click('[data-fight="go"]');
  await page.waitForTimeout(400);
  const btns = await page.evaluate(() => [...document.querySelectorAll("[data-fbtn]")].map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.fbtn, ok: r.width >= 44 && r.height >= 44 && r.right <= innerWidth && r.bottom <= innerHeight && r.left >= 0 }; }));
  if (btns.length !== 9 || btns.some((b) => !b.ok)) fail("phone-fr: touch buttons missing or off screen: " + JSON.stringify(btns));
  const hudFits = await page.evaluate(() => { const r = document.querySelector(".kr-fight-hud").getBoundingClientRect(); return r.right <= innerWidth + 1; });
  if (!hudFits) fail("phone-fr: the health bars do not fit the phone width");
  // Tap Dink with a real touch.
  const dink = await page.$('[data-fbtn="dink"]'); const box = await dink.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  // Pause, then quit, then back to the Duel.
  await page.click(".kr-fight-exit");
  if (!(await page.$('[data-fight="resume"]'))) fail("phone-fr: the exit button does not pause");
  await page.click('[data-fight="quit"]');
  await page.click('[data-fight="exit"]');
  await page.waitForTimeout(300);
  if (await page.$(".kr-fight")) fail("phone-fr: the fight did not close");
  if (!(await page.$('[data-duel="fight"]'))) fail("phone-fr: did not come back to the Duel menu");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kr:fight") || "{}"));
  if (!(saved.wins + saved.losses >= 1)) fail("phone-fr: the fight result was not saved");
  if (p.errors.length) fail("phone-fr errors: " + p.errors.slice(0, 3).join(" | "));
  await page.close();
}

// 2. Computer, English: from a ?duel=fight link.
{
  const p = await open("desktop-en", { width: 1280, height: 720 }, false, "en");
  const { page } = p;
  await page.goto(BASE + "/classic.html?lang=en&duel=fight");
  await page.waitForTimeout(600);
  await page.evaluate(() => { const o = KR_UI.prototype._startDuel; KR_UI.prototype._startDuel = function () { window.__ui = this; return o.apply(this, arguments); }; });
  await page.click('[data-action="play-duel"]');
  await page.waitForSelector(".kr-fight", { timeout: 5000 });
  if (!(await fightOf(page))) fail("desktop-en: ?duel=fight did not open the fight");
  await page.waitForFunction(() => { const b = document.querySelector('[data-fight="go"]'); return b && !b.disabled; }, null, { timeout: 30000 });
  await p.shot("1-menu");
  if (await page.isVisible(".kr-fight-pad")) fail("desktop-en: touch buttons shown on a computer");
  // First fight: the tutorial starts; Skip goes straight to the real fight.
  await page.click('[data-fight="go"]');
  await page.waitForSelector(".kr-fight-tuto:not([hidden])", { timeout: 5000 });
  const tutoText = await page.textContent(".kr-fight-tuto-text");
  if (!/right arrow/i.test(tutoText)) fail("desktop-en: the tutorial does not speak of keys on a computer: " + tutoText);
  await p.shot("tuto");
  await page.click('[data-fight="skip"]');
  await page.waitForTimeout(300);
  const skipped = await page.evaluate(() => { const f = window.__ui._duel._fight; return !!(f && f.match && !f.match.practice && !f.tuto) && JSON.parse(localStorage.getItem("kr:fight") || "{}").tuto === true; });
  if (!skipped) fail("desktop-en: Skip did not start the real fight");
  await playMatch(p, "desktop-en", { noClick: true });
  // Energy bar, combo counter and parry are on the page.
  const hud = await page.evaluate(() => ({ en: !!document.querySelector(".kr-fight-en-label"), combo: document.querySelectorAll(".kr-fight-combo").length }));
  if (!hud.en || hud.combo !== 2) fail("desktop-en: energy bar or combo counter missing " + JSON.stringify(hud));
  if (!(await page.$('[data-fight="tuto"]')) && !(await page.$('.kr-fight-panel [data-fight="go"]'))) fail("desktop-en: no result screen");
  if (p.errors.length) fail("desktop-en errors: " + p.errors.slice(0, 3).join(" | "));
  await page.close();
}

// 3. Home screen: the bonus button opens the fight in one tap (v83).
{
  const p = await open("home", { width: 390, height: 844 }, true, "fr");
  const { page } = p;
  const btn = await page.$('[data-action="play-fight"]');
  if (!btn) fail("home: no fight button on the home screen");
  else {
    const txt = await btn.textContent(), r = await btn.boundingBox();
    if (!/combat 3D/i.test(txt)) fail("home: the button says " + txt);
    if (!r || r.y + r.height > 844 || r.width < 200) fail("home: the fight button is off screen or too small");
    await p.shot("1-home");
    // A locator, not the handle found above: the home screen can redraw itself in between.
    await page.click('[data-action="play-fight"]');
    try { await page.waitForSelector(".kr-fight", { timeout: 8000 }); }
    catch (e) { throw new Error("home: the fight did not open. Page errors: " + (p.errors.join(" | ") || "none") + ". Duel open: " + (await page.$(".kr-duel") ? "yes" : "no")); }
    await page.waitForFunction(() => { const b = document.querySelector('[data-fight="go"]'); return b && !b.disabled; }, null, { timeout: 30000 });
    await page.click('[data-fight="exit"]');
    await page.waitForTimeout(300);
    if (!(await page.$('[data-duel="fight"]'))) fail("home: leaving the fight does not land on the Duel menu");
  }
  if (p.errors.length) fail("home errors: " + p.errors.slice(0, 3).join(" | "));
  await page.close();
}

// 4. Phone held sideways.
{
  const p = await open("landscape", { width: 844, height: 390 }, true, "fr", { tuto: true });
  const { page } = p;
  await page.goto(BASE + "/classic.html?lang=fr&duel=fight");
  await page.waitForTimeout(600);
  await page.click('[data-action="play-duel"]');
  await page.waitForFunction(() => { const b = document.querySelector('[data-fight="go"]'); return b && !b.disabled; }, null, { timeout: 30000 });
  await page.click('[data-fight="go"]');
  await page.waitForTimeout(2400);
  await p.shot("fight");
  const btns = await page.evaluate(() => [...document.querySelectorAll("[data-fbtn]")].every((b) => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth && r.top >= 0; }));
  if (!btns) fail("landscape: touch buttons off screen");
  if (p.errors.length) fail("landscape errors: " + p.errors.slice(0, 3).join(" | "));
  await page.close();
}

// 5. Arenas and music (v86): the menu picks an arena, the match is in it, the music plays with the sound on.
{
  const p = await open("arenas", { width: 390, height: 844 }, true, "fr", { tuto: true });
  const { page } = p;
  await page.goto(BASE + "/classic.html?lang=fr&duel=fight");
  await page.waitForTimeout(600);
  await page.evaluate(() => { const o = KR_UI.prototype._startDuel; KR_UI.prototype._startDuel = function () { window.__ui = this; return o.apply(this, arguments); }; });
  await page.click('[data-action="play-duel"]');
  await page.waitForFunction(() => { const b = document.querySelector('[data-fight="go"]'); return b && !b.disabled; }, null, { timeout: 30000 });
  // v87: the Duel's sound is off at first; the fight menu has its own switch for it.
  const snd0 = await page.getAttribute('[data-fight="sound"]', "aria-pressed").catch(() => null);
  if (snd0 !== "false") fail("arenas: no Sound switch showing off in the menu (" + snd0 + ")");
  await page.click('[data-fight="sound"]');
  const snd1 = await page.evaluate(() => ({ duel: !!window.__ui._duel.save.sound, chip: document.querySelector('[data-fight="sound"]').getAttribute("aria-pressed") }));
  if (!snd1.duel || snd1.chip !== "true") fail("arenas: the Sound switch did not turn the Duel's sound on " + JSON.stringify(snd1));
  const chips = await page.$$eval('[data-fight^="arena:"]', (b) => b.map((x) => x.textContent));
  if (chips.length !== 4) fail("arenas: expected 4 arena buttons, got " + chips.join(","));
  if (!(await page.$('[data-fight="music"]'))) fail("arenas: no music switch in the menu");
  for (const id of ["plage", "toit", "stade"]) {
    await page.click('[data-fight="arena:' + id + '"]');
    await page.waitForTimeout(400);
    const st = await page.evaluate((id) => ({ arena: window.__ui._duel._fight.arena, pressed: document.querySelector('[data-fight="arena:' + id + '"]').getAttribute("aria-pressed"),
      fits: (() => { const c = document.querySelector(".kr-fight-card"); return c.scrollWidth <= c.clientWidth + 1 && c.getBoundingClientRect().right <= innerWidth; })() }), id);
    if (st.arena !== id || st.pressed !== "true") fail("arenas: picking " + id + " gave " + JSON.stringify(st));
    if (!st.fits) fail("arenas: the menu overflows the phone with " + id);
    await p.shot("menu-" + id);
    await page.click('[data-fight="go"]');
    await page.waitForTimeout(2600);
    await p.shot("fight-" + id);
    const mu = await page.evaluate(() => { const f = window.__ui._duel._fight; return { arena: f.arena, music: f.mus ? f.mus.id : "", step: f.mus ? f.mus.step : -1 }; });
    if (mu.arena !== id) fail("arenas: the match is not in " + id + ": " + JSON.stringify(mu));
    if (mu.music !== id || mu.step < 1) fail("arenas: no music in " + id + ": " + JSON.stringify(mu));
    // v87: on a phone held upright the fighters fill at least a sixth of the screen's height when close.
    const size = await page.evaluate(() => { const f = window.__ui._duel._fight, m = f.match, V = f.camera.position.constructor;
      return { d: m.dist(), h: m.f.map((x) => { const a = new V(x.x, 0, x.z).project(f.camera), b = new V(x.x, 1.75, x.z).project(f.camera); return (b.y - a.y) / 2; }) }; });
    if (size.d < 2.6 && Math.min(...size.h) < 0.16) fail("arenas: fighters too small on a phone: " + JSON.stringify(size));
    await page.click(".kr-fight-exit");
    if (!(await page.$('.kr-fight-panel [data-fight="music"]'))) fail("arenas: no music switch on the pause screen");
    const paused = await page.evaluate(() => !window.__ui._duel._fight.mus);
    if (!paused) fail("arenas: the music goes on during the pause");
    await page.click('[data-fight="quit"]');
    await page.waitForTimeout(300);
  }
  // The music switch is saved.
  await page.click('[data-fight="music"]');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kr:fight") || "{}"));
  if (saved.music !== false || saved.arena !== "stade") fail("arenas: the choices were not saved " + JSON.stringify(saved));
  if (p.errors.length) fail("arenas errors: " + p.errors.slice(0, 3).join(" | "));
  await page.close();
}

await browser.close();
console.log(failed ? failed + " failed" : "fight browser test ok");
process.exit(failed ? 1 : 0);
