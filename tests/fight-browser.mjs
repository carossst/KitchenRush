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

async function open(name, viewport, touch, lang) {
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.setItem("kr:duel", JSON.stringify({ picked: true, coached: true, stage: 2, history: [{ you: 7, them: 3, stage: 0 }], player: "pass", owned: { pass: true } })); } catch (_) { } });
  await page.goto(BASE + "/index.html?lang=" + lang);
  await page.waitForTimeout(600);
  await page.evaluate(() => { const o = KR_UI.prototype._startDuel; KR_UI.prototype._startDuel = function () { window.__ui = this; return o.call(this); }; });
  return { page, errors, shot: (n) => page.screenshot({ path: OUT + name + "-" + n + ".png" }) };
}
const fightOf = (page) => page.evaluate(() => !!(window.__ui && window.__ui._duel && window.__ui._duel._fight));

async function playMatch(p, label, opts = {}) {
  const { page } = p;
  await page.click('[data-fight="go"]');
  await page.waitForTimeout(500);
  await p.shot(label + "-1-round");
  // A few seconds with the real keys: walk in and swing.
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(1600);
  await page.keyboard.up("ArrowRight");
  for (const k of ["j", "j", "j", "k", "l"]) { await page.keyboard.press(k); await page.waitForTimeout(140); }
  await p.shot(label + "-2-fight");
  // The super, shown on purpose for the screenshot.
  await page.evaluate(() => { const f = window.__ui._duel._fight; f.match.f[0].meter = 100; });
  await page.keyboard.press("o");
  await page.waitForTimeout(380);
  await p.shot(label + "-3-super");
  // Then a scripted player through the fight's own controls until the match ends.
  const t0 = Date.now(); let last = "", lastAt = Date.now(), knocked = false;
  while (Date.now() - t0 < 200000) {
    await page.waitForTimeout(50);
    const r = await page.evaluate(() => {
      const f = window.__ui._duel._fight; if (!f || !f.match) return { gone: 1 };
      if (f.phase === "result") return { done: 1, winner: f.match.winner, rounds: f.match.f.map((x) => x.rounds) };
      const m = f.match, d = m.dist();
      f.keys = { arrowright: d > 1.4 };
      if (m.phase === "fight" && d < 2 && Math.random() < 0.35) f._press(["dink", "dink", "drive", "smash", "step"][Math.floor(Math.random() * 5)]);
      return { k: m.phase + m.round + "|" + m.f.map((x) => Math.round(x.hp)).join("-") + "|" + m.clock.toFixed(0), down: m.f[1].state === "down" };
    });
    if (r.gone) { fail(label + ": the fight closed by itself"); return; }
    if (r.done) { console.log("ok", label, "winner", r.winner === 0 ? "player" : "computer", "rounds", r.rounds.join("-")); break; }
    if (r.down && !knocked) { knocked = true; await p.shot(label + "-4-down"); }
    if (r.k !== last) { last = r.k; lastAt = Date.now(); }
    else if (Date.now() - lastAt > 8000) { fail(label + ": stalled at " + last); return; }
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
  if (!/combat 3D/i.test(label)) fail("phone-fr: the Duel menu button says " + label);
  await p.shot("0-duel-menu");
  await page.click('[data-duel="fight"]');
  await page.waitForSelector(".kr-fight", { timeout: 5000 });
  await page.waitForFunction(() => { const b = document.querySelector('[data-fight="go"]'); return b && !b.disabled; }, null, { timeout: 30000 });
  if (await page.$(".kr-fight-panel :text('ne peut pas')")) fail("phone-fr: no WebGL");
  await p.shot("1-menu");
  const fits = await page.evaluate(() => { const c = document.querySelector(".kr-fight-card"); return c.scrollWidth <= c.clientWidth + 1 && c.getBoundingClientRect().right <= innerWidth; });
  if (!fits) fail("phone-fr: text overflows the fight menu");
  await playMatch(p, "phone-fr");
  // Touch buttons are on screen in a match, and within the screen.
  await page.click('[data-fight="go"]');
  await page.waitForTimeout(400);
  const btns = await page.evaluate(() => [...document.querySelectorAll("[data-fbtn]")].map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.fbtn, ok: r.width >= 44 && r.height >= 44 && r.right <= innerWidth && r.bottom <= innerHeight && r.left >= 0 }; }));
  if (btns.length !== 6 || btns.some((b) => !b.ok)) fail("phone-fr: touch buttons missing or off screen: " + JSON.stringify(btns));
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
  await page.goto(BASE + "/index.html?lang=en&duel=fight");
  await page.waitForTimeout(600);
  await page.evaluate(() => { const o = KR_UI.prototype._startDuel; KR_UI.prototype._startDuel = function () { window.__ui = this; return o.call(this); }; });
  await page.click('[data-action="play-duel"]');
  await page.waitForSelector(".kr-fight", { timeout: 5000 });
  if (!(await fightOf(page))) fail("desktop-en: ?duel=fight did not open the fight");
  await page.waitForFunction(() => { const b = document.querySelector('[data-fight="go"]'); return b && !b.disabled; }, null, { timeout: 30000 });
  await p.shot("1-menu");
  if (await page.isVisible(".kr-fight-pad")) fail("desktop-en: touch buttons shown on a computer");
  await playMatch(p, "desktop-en");
  if (p.errors.length) fail("desktop-en errors: " + p.errors.slice(0, 3).join(" | "));
  await page.close();
}

// 3. Phone held sideways.
{
  const p = await open("landscape", { width: 844, height: 390 }, true, "fr");
  const { page } = p;
  await page.goto(BASE + "/index.html?lang=fr&duel=fight");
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

await browser.close();
console.log(failed ? failed + " failed" : "fight browser test ok");
process.exit(failed ? 1 : 0);
