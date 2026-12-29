// Page contract tests (no browser): fr.html is up to date with index.html, both load the same scripts,
// every script is in the service-worker cache list, and the versioning contract holds. Run: node tests/pages.test.mjs
import { readFileSync, existsSync } from "node:fs";
import { buildHtml, buildManifest } from "../tools/make-fr.mjs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
let failed = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { failed++; console.error("FAIL", m); } };

const index = read("classic.html"), fr = read("classic-fr.html"), sw = read("sw.js"), cfg = read("config.js");
ok(fr === buildHtml(index), "classic-fr.html is out of date: run `node tools/make-fr.mjs`");
ok(read("manifest.fr.json") === buildManifest(read("manifest.json")), "manifest.fr.json is out of date: run `node tools/make-fr.mjs`");

const scripts = (h) => [...h.matchAll(/<script defer src="\.\/([^"]+)"/g)].map((m) => m[1]);
const a = scripts(index), b = scripts(fr);
ok(JSON.stringify(a) === JSON.stringify(b), "classic.html and classic-fr.html must load the same scripts in the same order");
ok(a.length > 15, "script list looks too short");
for (const s of a) {
  ok(existsSync(new URL("../" + s, import.meta.url)), "script file missing: " + s);
  ok(sw.includes('"./' + s + '"'), "script not in the service-worker cache list: " + s);
}
for (const f of ["./classic.html", "./classic-fr.html", "./fr.html", "./manifest.fr.json", "./index.html", "./manifest.json", "./style.css"]) ok(sw.includes('"' + f + '"'), "not in the service-worker shell list: " + f);

ok(/<html lang="fr">/.test(fr) && /name="kr-lang" content="fr"/.test(fr), "fr.html must declare French");
ok(/rel="canonical" href="https:\/\/carossst\.github\.io\/KitchenRush\/fr\.html"/.test(fr), "fr.html canonical");
ok(!/https:\/\/kitchenrush\.app/.test(index + fr + cfg), "kitchenrush.app is not the owner's domain: links point to GitHub Pages");
ok(/hreflang="fr"/.test(index) && /hreflang="en"/.test(index), "index.html must list the language alternates");
ok(!/Fast Pickleball Arcade/.test(fr.replace(/<!--.*?-->/gs, "")), "fr.html still has English metadata");

ok(/version: "\d+"/.test(cfg), "config.js must define a numeric version");
ok(sw.includes('searchParams.get("v")'), "sw.js must read the version from ?v=");
ok(/goatcounterUrl: ""/.test(cfg), "analytics must be OFF by default (empty goatcounterUrl)");

// Regressions found in the 2026-12 audit (the 2026-11-25 merge had brought back the rally game's files).
const main = read("main.js"), ui = read("ui.js"), manifest = JSON.parse(read("manifest.json"));
ok(!/rally/.test(sw), "sw.js must not cache the rally files: index.html does not load them");
const swInstall = (sw.split('addEventListener("install"')[1] || "").split('addEventListener("activate"')[0];
ok(swInstall && !/skipWaiting\(\)/.test(swInstall), "sw.js must not take over by itself on install (open pages would reload mid-match)");
ok(/__KR_SW_APPLY__/.test(main), "main.js must reload on controllerchange only after the player asked for the update");
ok(!/_toastTimerId/.test(ui), "ui.js must not reference _toastTimerId (undefined: tapping a toast crashed the app)");
ok(/getElementById\("update-toast"\)|el\("update-toast"\)[\s\S]{0,80}addEventListener\("click"/.test(ui), "the update notice buttons need their own click handler (they are outside #app)");
ok(/data-action="apply-update"/.test(index), "the update notice offers a Reload button");
ok(manifest.lang === "en" && !/edition=/.test(manifest.start_url), "manifest.json is the English manifest of the Duel app");
ok(!/rally\.css|leaderboard|classement/i.test(read("privacy.html") + read("terms.html")), "privacy and terms pages describe this app, not the rally prototype");

// Second round (version 24): rally leftovers removed, debug off on the live site, pause on leaving the app.
for (const f of ["rally-app.js", "rally-rules.js", "rally.css", "players.js", "server/server.mjs", "manifest-us.json", "simulate.js"]) {
  ok(!existsSync(new URL("../" + f, import.meta.url)), "rally leftover is back: " + f);
}
ok(/debug: \{[\s\S]{0,200}enabled: isLocalhost,/.test(cfg), "debug must be on only on localhost (players must not see raw error text)");
const duel = read("duel.js");
ok(/visibilitychange[\s\S]{0,40}_onVis|_onVis = function \(\) \{ if \(document\.hidden && self\._inMatch\(\)\) self\._pause\(\)/.test(duel), "leaving the app during a match must pause it");
ok(/kr-duel-exit"\)\.addEventListener\("click", function \(\) \{ if \(self\._inMatch\(\) && !self\.paused\) self\._pause\(\)/.test(duel), "the exit button asks before leaving a match");
ok(/if \(this\.paused\) dt = 0;/.test(duel), "game time must stand still while paused");

// The root page is Dink Duel Splash; fr.html only forwards old French links to it.
const home = read("index.html");
const homeScripts = [...home.matchAll(/<script src="\.\/([^"]+)"/g)].map((m) => m[1]);
ok(homeScripts.includes("splash/splash.js") && homeScripts.includes("splash/splash-engine.js"), "index.html must load Splash");
for (const s of homeScripts) {
  ok(existsSync(new URL("../" + s, import.meta.url)), "script file missing: " + s);
  ok(sw.includes('"./' + s + '"'), "script not in the service-worker cache list: " + s);
}
ok(/location\.replace\("\.\/"\)/.test(read("fr.html")), "fr.html must forward to the home page");

console.log(checks + " checks, " + failed + " failed");
process.exit(failed ? 1 : 0);
