// Ouvre le prototype dans de vrais moteurs (Chromium, WebKit) en taille téléphone et joue au doigt.
// Usage : python3 -m http.server 8123 (à la racine), puis node splash/browser-test.mjs
import { chromium, webkit } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const URL = "http://localhost:8123/splash/splash.html";
const OUT = "test-results/splash";
mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) failed++; };

async function shot(page, name) {
  const path = `${OUT}/${name}.jpg`;
  await page.screenshot({ path, type: "jpeg", quality: 45, scale: "css" });
  if (process.env.SPLASH_SHOTS_LOG) console.log(`SHOT ${name} ${readFileSync(path).toString("base64")}`);
}

// Un joueur simple : vise le côté que Coco laisse libre, avec le pouce, en bas de l'écran.
async function thumb(page) {
  const move = await page.evaluate(() => {
    const api = window.__splash, S = api.game.state;
    if (S.phase !== "rally" || S.ball.by !== "coco" || S.ball.t < 0.3 || S.aim) return null;
    const r = document.querySelector("canvas").getBoundingClientRect();
    const side = S.coco.x > 0 ? -1 : 1;
    return { x: r.left + r.width * (0.5 + side * 0.3), y: r.top + r.height * (Math.random() < 0.5 ? 0.62 : 0.85) };
  });
  if (move) await page.touchscreen.tap(move.x, move.y);
}

for (const [engineName, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await engine.launch();
  for (const [w, h, full] of [[390, 844, true], [375, 667, false], [320, 568, false]]) {
    const tag = `${engineName}-${w}x${h}`;
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(URL);
    await page.waitForTimeout(600);
    await shot(page, `${tag}-1-accueil`);
    const box = await page.locator("main").boundingBox();
    check(box.width <= w + 0.5 && box.height <= h + 0.5, `${tag} : le jeu tient dans l'écran (${Math.round(box.width)}x${Math.round(box.height)})`);
    const go = await page.locator("#go").boundingBox();
    check(go.height >= 44 && go.y + go.height <= h, `${tag} : bouton JOUER entier et assez grand`);
    await page.tap("#go");
    await page.waitForTimeout(500);
    await shot(page, `${tag}-2-service`);
    const started = Date.now();
    let mid = false, frames = null;
    while (Date.now() - started < (full ? 150000 : 8000)) {
      await thumb(page);
      await page.waitForTimeout(60);
      if (!mid && Date.now() - started > 6000) {
        mid = true;
        await shot(page, `${tag}-3-echange`);
        frames = await page.evaluate(() => new Promise((done) => {
          let n = 0; const t0 = performance.now();
          const f = () => (++n < 60 ? requestAnimationFrame(f) : done((performance.now() - t0) / 60));
          requestAnimationFrame(f);
        }));
      }
      if (await page.evaluate(() => window.__splash.mode() === "over")) break;
    }
    if (frames) console.log(`info ${tag} : ${frames.toFixed(1)} ms par image sur la machine de test`);
    if (full) {
      const end = await page.evaluate(() => ({ mode: window.__splash.mode(), me: window.__splash.game.state.me, foe: window.__splash.game.state.foe, time: window.__splash.game.state.time }));
      check(end.mode === "over", `${tag} : un match se termine (${end.me}-${end.foe}, ${end.time.toFixed(0)} s de jeu)`);
      await page.waitForTimeout(700);
      await shot(page, `${tag}-4-fin`);
      await page.tap("#go");
      await page.waitForTimeout(300);
      check(await page.evaluate(() => window.__splash.mode() === "play" && window.__splash.game.state.me + window.__splash.game.state.foe === 0), `${tag} : la revanche repart à 0`);
    }
    await page.tap("#pause");
    check(await page.evaluate(() => window.__splash.mode() === "pause"), `${tag} : pause`);
    check(errors.length === 0, `${tag} : aucune erreur dans la page ${errors.join(" | ")}`);
    await context.close();
  }
  await browser.close();
}
process.exit(failed ? 1 : 0);
