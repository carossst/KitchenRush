// Wording checks (pure Node, no browser): every French override targets a real English key, keeps the same
// {placeholders}, and the Duel French dictionary covers every Duel key. Run: node tests/wording.test.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";

function load(lang) {
  const win = { localStorage: { getItem: () => lang }, navigator: { language: lang } };
  const ctx = { window: win, document: { documentElement: {} } };
  vm.createContext(ctx);
  for (const f of ["wording.js", "wording-fr.js"]) vm.runInContext(readFileSync(new URL("../" + f, import.meta.url), "utf8"), ctx);
  return win;
}

let failed = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failed++; console.error("FAIL", msg); } };
const tokens = (s) => (String(s).match(/\{[a-zA-Z]+\}/g) || []).sort().join(",");

const en = load("en"), fr = load("fr");
const base = en.KR_WORDING, over = en.KR_WORDING_FR;

(function walk(o, b, path) {
  for (const k of Object.keys(o)) {
    const p = path + "." + k;
    ok(b && k in b, "French key not in English base: " + p);
    if (!b || !(k in b)) continue;
    if (Array.isArray(o[k])) { ok(Array.isArray(b[k]) && b[k].length === o[k].length, "Array length differs: " + p); }
    else if (o[k] && typeof o[k] === "object") walk(o[k], b[k], p);
    else { ok(typeof o[k] === typeof b[k], "Type differs: " + p); if (typeof o[k] === "string") ok(tokens(o[k]) === tokens(b[k]), "Placeholders differ at " + p + ": " + tokens(b[k]) + " vs " + tokens(o[k])); }
  }
})(over, base, "wording");

const duel = base.duel, duelFr = base.duelFr;
for (const k of Object.keys(duel)) {
  ok(k in duelFr, "duelFr is missing key: " + k);
  if (k in duelFr) {
    if (Array.isArray(duel[k])) ok(Array.isArray(duelFr[k]) && duelFr[k].length === duel[k].length, "duelFr array length differs: " + k);
    else if (typeof duel[k] === "string") ok(tokens(duel[k]) === tokens(duelFr[k]), "duelFr placeholders differ at " + k);
    else if (duel[k] && typeof duel[k] === "object") ok(Object.keys(duel[k]).every((s) => s in duelFr[k]), "duelFr sub-keys missing in " + k);
  }
}
ok(Array.isArray(duelFr.tags) && duelFr.tags.length === 7, "duelFr.tags must list the 7 opponents (6 + boss)");
ok(duel.powerNames.length === 6 && duel.powerDescs.length === 6, "6 power names and descriptions expected");

// How to play (v73): describes the duel as it is now, one short step per line, no lives and no falling balls.
for (const [lang, h] of [["en", en.KR_WORDING.howto], ["fr", fr.KR_WORDING.howto]]) {
  ok(Array.isArray(h.lines) && h.lines.length >= 6 && h.lines.length <= 8, lang + ": howto.lines must list 6 to 8 steps");
  ok(Array.isArray(h.moreLines) && h.moreLines.length >= 6 && h.moreLines.length <= 8, lang + ": howto.moreLines (other modes) must list 6 to 8 steps");
  for (const l of [...(h.lines || []), ...(h.moreLines || []), h.linesNote]) ok(typeof l === "string" && l.length > 0 && l.length <= 100, lang + ": help step too long for a phone (100 max): " + l);
  const all = [h.title, h.linesTitle, ...(h.lines || []), h.linesNote, h.moreTitle, ...(h.moreLines || []), h.ruleTitle, h.ruleSentence].join(" ");
  ok(!/\b(lives?|vies?)\b/i.test(all) && !/tombent|drop onto/i.test(all), lang + ": help still talks about lives or falling balls");
  ok(/(Kitchen|cuisine)/.test(h.ruleSentence) && /(bounce|rebond)/.test(h.ruleSentence), lang + ": help keeps the bounce and Kitchen rules");
}
ok(Array.isArray(duelFr.oppNames) && duelFr.oppNames[0] === "Rae la Recrue", "French first opponent has a French name");

// Opponent styles (v74): one short line each on the versus card, phone-width.
for (const [lang, w] of [["en", duel], ["fr", duelFr]]) {
  for (const k of ["lob", "back", "rush"]) {
    ok(typeof w.styles[k] === "string" && w.styles[k].length > 0 && w.styles[k].length <= 30, lang + ": style line too long (30 max): " + k);
    ok(typeof w.styleTips[k] === "string" && w.styleTips[k].length > 0 && w.styleTips[k].length <= 70, lang + ": style tip too long (70 max): " + k);
  }
  ok(w.lobTell.length <= 80 && w.lobTell.indexOf(w.lobWord) >= 0, lang + ": the LOB banner must name the LOB word and stay short");
}

// Point texts (v76): an easy opponent miss is named as their mistake; a ball that got past you says why. One phone line pair.
for (const [lang, w] of [["en", duel], ["fr", duelFr]]) {
  for (const k of ["net", "out"]) ok(typeof w.pointWhyEasy[k] === "string" && w.pointWhyEasy[k].length > 0 && w.pointWhyEasy[k].length <= 60, lang + ": easy-miss line too long (60 max): " + k);
  for (const k of ["double", "noTap", "far"]) ok(typeof w.pointMiss[k] === "string" && w.pointMiss[k].length > 0 && w.pointMiss[k].length <= 60, lang + ": miss line too long (60 max): " + k);
}

ok(en.KR_WORDING.landing.ctaPlay === "Play Classic", "English must stay the default");
ok(fr.KR_WORDING.landing.ctaPlay === over.landing.ctaPlay && fr.KR_WORDING.landing.ctaPlay !== "Play Classic", "French merge did not apply");
ok(fr.KR_LANG === "fr" && en.KR_LANG === "en", "KR_LANG not set");

console.log(checks + " checks, " + failed + " failed");
process.exit(failed ? 1 : 0);
