// Joue un match en Simple dans le vrai jeu, au doigt, dans Chromium et WebKit, en taille téléphone.
// Usage : python3 -m http.server 8123 (à la racine), puis node simple/browser-test.mjs
import { chromium, webkit } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const URL = "http://localhost:8123/index.html";
const OUT = "test-results/simple";
mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) failed++; };

async function shot(page, name) {
  const path = `${OUT}/${name}.jpg`;
  await page.screenshot({ path, type: "jpeg", quality: 45, scale: "css" });
  if (process.env.SIMPLE_SHOTS_LOG) console.log(`SHOT ${name} ${readFileSync(path).toString("base64")}`);
}
// L'écran « VS » avance tout seul au bout de 2 s : on le touche seulement s'il est encore là.
const skipVersus = (page) => page.locator('[data-duel="versus-go"]').click({ timeout: 2000 }).catch(() => {});
const save = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("kr:duel") || "{}"));
const frameOf = async (page) => (await (await page.waitForSelector(".kr-duel-simple", { timeout: 10000 })).contentFrame());
const state = (frame) => frame.evaluate(() => window.__simple && ({ mode: window.__simple.mode(), me: window.__simple.game.state.me, foe: window.__simple.game.state.foe, time: window.__simple.game.state.time }));

// Un joueur simple : vise le côté que l'adversaire laisse libre, avec le pouce, en bas de l'écran.
async function thumb(page, frame) {
  const move = await frame.evaluate(() => {
    const api = window.__simple, S = api.game.state;
    if (api.mode() !== "play" || S.phase !== "rally" || S.ball.by !== "coco" || S.ball.t < 0.3 || S.aim) return null;
    const r = document.querySelector("canvas").getBoundingClientRect();
    const side = S.coco.x > 0 ? -1 : 1;
    return { x: r.left + r.width * (0.5 + side * 0.3), y: r.top + r.height * (Math.random() < 0.5 ? 0.62 : 0.85) };
  });
  if (move) await page.touchscreen.tap(move.x, move.y);
}
async function playMatch(page, frame, tag, shots) {
  const started = Date.now();
  let shotDone = false;
  // WebKit sans carte graphique est lent sur la machine de test : on lui laisse le temps.
  while (Date.now() - started < 270000) {
    const s = await state(frame);
    if (s && s.mode === "over") return s;
    await thumb(page, frame);
    await page.waitForTimeout(60);
    if (shots && !shotDone && Date.now() - started > 6000) { shotDone = true; await shot(page, `${tag}-3-echange`); }
  }
  return state(frame);
}

for (const [engineName, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await engine.launch();
  for (const [w, h, full] of [[390, 844, true], [320, 568, false]]) {
    const tag = `${engineName}-${w}x${h}`;
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(URL + "?lang=fr");
    await page.waitForTimeout(900);
    await page.tap('[data-action="play-duel"]');
    await page.waitForTimeout(300);
    await shot(page, `${tag}-1-versus`);
    await skipVersus(page);
    let frame = await frameOf(page);
    await frame.waitForFunction(() => window.__simple && window.__simple.mode() === "play", null, { timeout: 10000 });
    await page.waitForTimeout(500);
    await shot(page, `${tag}-2-service`);
    const box = await page.locator(".kr-duel-simple").boundingBox();
    check(Math.round(box.width) === w && Math.round(box.height) === h, `${tag} : le Simple remplit l'écran`);
    // Le nom du coup s'affiche sur la cible : on vise court puis long, avec le pouce.
    await frame.waitForFunction(() => { const S = window.__simple.game.state; return S.phase === "rally" && S.ball.by === "coco"; }, null, { timeout: 15000 });
    for (const [shotName, at] of [["lob", 0.57], ["drop", 0.92]]) {
      await page.touchscreen.tap(box.x + box.width * 0.5, box.y + box.height * at);
      const aimed = await frame.evaluate(() => { const S = window.__simple.game.state; return S.aim ? window.SimpleEngine.shotAt(S.aim.z) : ""; });
      if (aimed) { check(aimed === shotName, `${tag} : le pouce ${shotName === "lob" ? "en haut vise un lob" : "en bas vise un amorti"} (${aimed})`); await shot(page, `${tag}-2-cible-${shotName}`); }
    }
    if (full) {
      const end = await playMatch(page, frame, tag, true);
      check(end.mode === "over", `${tag} : un match se termine (${end.me}-${end.foe}, ${end.time.toFixed(0)} s de jeu)`);
      await page.waitForTimeout(800);
      await shot(page, `${tag}-4-fin`);
      if (end.mode !== "over") { await context.close(); continue; }
      const s1 = await save(page);
      const last = (s1.history || [])[s1.history.length - 1] || {};
      check(last.mode === "singles" && last.you === end.me && last.them === end.foe, `${tag} : le résultat est enregistré dans le Duel`);
      check(end.me > end.foe ? s1.stage === 1 : !s1.stage, `${tag} : l'échelle suit le résultat (niveau ${s1.stage || 0}, jetons ${s1.coins || 0})`);
      await frame.locator("#go").tap();
      await page.waitForTimeout(700);
      frame = await frameOf(page);
      await frame.waitForFunction(() => window.__simple && window.__simple.mode() === "play" && window.__simple.game.state.me + window.__simple.game.state.foe === 0, null, { timeout: 10000 });
      check(true, `${tag} : le match suivant repart à 0`);
    }
    await frame.locator("#pause").tap();
    check((await state(frame)).mode === "pause", `${tag} : pause`);
    await shot(page, `${tag}-5-pause`);
    await frame.locator("#alt").tap();
    await page.waitForTimeout(500);
    check(await page.locator(".kr-duel-simple").count() === 0 && await page.locator('[data-duel="go"]').isVisible(), `${tag} : Quitter ramène au menu du Duel`);
    await shot(page, `${tag}-6-menu`);
    check(errors.length === 0, `${tag} : aucune erreur dans la page ${errors.join(" | ")}`);
    await context.close();
  }
  // Le double garde l'ancien moteur.
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.goto(URL + "?lang=fr");
  await page.evaluate(() => localStorage.setItem("kr:duel", JSON.stringify({ picked: true, mode: "doubles", coached: true })));
  await page.reload();
  await page.waitForTimeout(900);
  await page.click('[data-action="play-duel"]');
  await page.click('[data-duel="selok"]');
  await page.click('[data-duel="court-ok"]');
  await skipVersus(page);
  await page.waitForTimeout(800);
  check(await page.locator(".kr-duel-simple").count() === 0, `${engineName} : le double n'a pas changé`);
  // L'aide « ? » en entier, à la largeur d'un petit téléphone.
  await page.setViewportSize({ width: 320, height: 568 });
  // Le bouton n'apparaît qu'à quelqu'un qui a déjà joué.
  await page.evaluate(() => localStorage.setItem("kr:duel", JSON.stringify({ picked: true, coached: true, history: [{ d: Date.now(), stage: 0, mode: "singles", you: 4, them: 2 }] })));
  await page.goto(URL + "?lang=fr");
  await page.waitForTimeout(900);
  await page.click('[data-action="howto"]');
  await page.waitForTimeout(400);
  const help = await page.evaluate(() => { const c = document.getElementById("kr-modal-content"), first = c.querySelector(".kr-howto-steps li").getBoundingClientRect(); return { n: c.querySelectorAll(".kr-howto-steps li").length, fits: document.documentElement.scrollWidth <= window.innerWidth, top: first.top >= 0 && first.bottom <= window.innerHeight }; });
  check(help.n === 14 && help.fits, `${engineName} : l'aide tient sur un petit téléphone (${help.n} étapes)`);
  check(help.top, `${engineName} : l'aide s'ouvre sur sa première étape`);
  await shot(page, `${engineName}-320-aide`);
  await browser.close();
}
process.exit(failed ? 1 : 0);
