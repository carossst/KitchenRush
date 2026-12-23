// Checks the fight's music loops and arena list (v86) without a browser: fight.js is loaded with a bare window,
// then each song is played step by step on paper. Run: node tests/fight-music.test.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
const ROOT = new URL("../", import.meta.url).pathname;
const ctx = vm.createContext({ window: {}, document: {}, navigator: {}, Math, Object, Array, JSON, Number, String });
ctx.window.window = ctx.window;
vm.runInContext(readFileSync(ROOT + "fight.js", "utf8"), ctx);
const T = ctx.window.KR_FIGHT._test;
let failed = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { failed++; console.error("FAIL", m); } };

ok(T.ARENA_IDS.length === 3, "three arenas");
T.ARENA_IDS.forEach((id) => {
  const a = T.ARENAS[id], s = T.SONGS[id];
  ok(a && a.sky.length === 2 && a.ground.length >= 1 && a.court && a.court.court, id + ": arena colours");
  ok(!!s, id + ": has a song");
  if (!s) return;
  ["kick", "snare", "hat", "bass", "arp"].forEach((k) => ok(s[k].length === 16, id + ": " + k + " pattern is 16 steps"));
  ok(s.bpm >= 90 && s.bpm <= 160, id + ": tempo " + s.bpm);
  const steps = 16 * s.chords.length;
  let notes = 0, kicks = 0, extra = 0;
  for (let i = 0; i < steps; i++) {
    const calm = T.songStep(s, i, false), hot = T.songStep(s, i, true);
    hot.length >= calm.length || ok(false, id + ": intense step " + i + " plays less");
    extra += hot.length - calm.length;
    calm.forEach((n) => {
      if (n.inst === "kick") kicks++;
      const list = n.notes || (n.note != null ? [n.note] : []);
      list.forEach((x) => { notes++; ok(Number.isInteger(x) && x >= 28 && x <= 96, id + ": note " + x + " in range at step " + i); });
    });
  }
  ok(kicks >= 8, id + ": a beat (" + kicks + " kicks a loop)");
  ok(notes >= 30, id + ": a tune (" + notes + " notes a loop)");
  ok(extra >= steps / 2, id + ": the final round adds layers");
});
// The three songs differ (tempo or chords), so each arena sounds like itself.
const sig = T.ARENA_IDS.map((id) => T.SONGS[id].bpm + ":" + JSON.stringify(T.SONGS[id].chords));
ok(new Set(sig).size === 3, "three different songs");
// The save keeps a valid arena and the music switch, and drops anything else.
ctx.localStorage = { getItem: () => JSON.stringify({ arena: "toit", music: false }) };
let sv = T.loadSave();
ok(sv.arena === "toit" && sv.music === false, "save keeps arena and music off");
ctx.localStorage = { getItem: () => JSON.stringify({ arena: "<b>", music: "x" }) };
sv = T.loadSave();
ok(sv.arena === "auto" && sv.music === true, "a bad saved arena falls back to auto");
console.log(failed ? failed + " of " + checks + " checks failed" : "fight music: " + checks + " checks pass");
process.exit(failed ? 1 : 0);
