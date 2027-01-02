// duel.js - Duel mode for Kitchen Rush: a real rally against AI opponents.
// Self-contained (own engine, 3D-projected renderer, input and DOM), mounted full-screen on <body>.
// Singles or doubles (pick your side). You aim every shot; the opponent can be beaten.
//
// World units: feet. x across (-10..10), y along (-22 near baseline .. 22 far), z up. Net at y=0.
// Team 0 = near side (human), team 1 = far side.
// Entry point: KR_DUEL.start({ wording, sound(name), appName, onExit() }).

(() => {
  "use strict";

  var CW = 10, CL = 22, KIT = 7, NET_H = 3, G = 30, BALL_R = 0.24;
  var DIFFICULTIES = {
    // reach: the human's hit reach. Relaxed gives a little more, because a slow player mostly lost balls that passed
    // just out of reach (closest at 4.7 to 5.5 units): 9 and 17 wins of 48 at level 4, in Standard and Relaxed.
    relaxed: { speed: 0.88, reaction: 1.25, error: 1.2, focus: 1.35, reach: 1.15 },
    standard: { speed: 1, reaction: 1, error: 1, focus: 1, reach: 1 },
    // reward: tokens for a win. Challenge pays 50% more (Caro, 2026-12-16): a steady player wins about half as often there
    // (10 to 14 of 48 against 17 to 24 in Standard), so the same pay made Challenge the worst choice for tokens.
    challenge: { speed: 1.12, reaction: 0.82, error: 0.8, focus: 0.8, reach: 1, reward: 1.5 }
  };
  var STORE_KEY = "kr:duel";
  // Local-only playtest log (never sent anywhere): used for balancing, exported by the player on request.
  var STATS_KEY = "kr:duel-stats", STATS_MAX = 60;
  function readStats() {
    try { var a = JSON.parse(localStorage.getItem(STATS_KEY) || "[]"); return Array.isArray(a) ? a.filter(function (e) { return e && typeof e === "object"; }).slice(-STATS_MAX) : []; }
    catch (_) { return []; }
  }
  function writeStats(a) { try { localStorage.setItem(STATS_KEY, JSON.stringify(a)); } catch (_) { } }

  // Opponents wear a white "away kit" with their colour on the stripe, shorts and headband,
  // so they never look like one of the playable characters (who wear full-colour shirts).
  // Kitchen Ace (black) and Captain Kitchen (gold) keep their own kits.
  var LADDER = [
    { name: "Rookie Rae", tag: "Just here for fun", look: 3, trait: "centre", speed: 10, react: 0.38, err: 2.6, aggr: 0.15, lobP: 0.05, dinkP: 0.15, volley: false, judge: 2, pace: 0.85,
      pal: { jerseyA: "#ffffff", jerseyB: "#ffe9b0", trim: "#f5a524", shorts: "#f5a524", hair: "#c9632b", band: "#f5a524", paddle: "#3fd0ff" } },
    { name: "Dinking Dee", tag: "Soft hands, short balls", look: 1, trait: "tempo", speed: 11.5, react: 0.3, err: 2, aggr: 0.35, lobP: 0.05, dinkP: 0.5, volley: false, judge: 1.4, pace: 0.9,
      pal: { jerseyA: "#ffffff", jerseyB: "#c8f5df", trim: "#22b07d", shorts: "#22b07d", hair: "#2b1d12", band: "#22b07d", paddle: "#ff5d8f" } },
    { name: "Lobster Lou", tag: "Loves the high ball", look: 6, trait: "sides", style: "lob", speed: 12.5, react: 0.26, err: 1.7, aggr: 0.5, lobP: 0.05, dinkP: 0.2, volley: false, judge: 1, pace: 0.95,
      pal: { jerseyA: "#ffffff", jerseyB: "#ffd2c9", trim: "#e2452f", shorts: "#e2452f", hair: "#f2e2c4", band: "#e2452f", paddle: "#ffd60a" } },
    { name: "Banger Bo", tag: "Hits everything hard", look: 5, trait: "right", style: "back", speed: 13.5, react: 0.25, err: 2, aggr: 0.7, lobP: 0.05, dinkP: 0.1, volley: true, judge: 0.7, pace: 1.12,
      pal: { jerseyA: "#ffffff", jerseyB: "#e2d3ff", trim: "#7b4dff", shorts: "#7b4dff", hair: "#20182e", band: "#7b4dff", paddle: "#9bffb0" } },
    { name: "Spin Sam", tag: "Finds every corner", look: 4, trait: "left", spin: 0.4, speed: 14.5, react: 0.18, err: 1.2, aggr: 0.82, lobP: 0.15, dinkP: 0.35, volley: true, judge: 0.4, pace: 1.05,
      pal: { jerseyA: "#ffffff", jerseyB: "#cfe6ff", trim: "#0f6fd6", shorts: "#0f6fd6", hair: "#101018", band: "#0f6fd6", paddle: "#ff8a3d" } },
    { name: "Kitchen Ace", tag: "Owns the line", look: 7, trait: "tempo", style: "rush", spin: 0.2, speed: 17, react: 0.12, err: 0.9, aggr: 0.95, lobP: 0.2, dinkP: 0.4, volley: true, judge: 0.2, pace: 1.12,
      pal: { jerseyA: "#3a3a4a", jerseyB: "#11111a", shorts: "#000000", hair: "#101018", band: "#ffd60a", paddle: "#ffd60a", trim: "#ffd60a" } },
    // Final boss: bigger, red aura, "rage" at 3 points (faster, harder shots). Never gives a power.
    { name: "Captain Kitchen", tag: "Final boss: never misses a dink", look: 2, trait: "tempo", boss: true, spin: 0.3, speed: 17, react: 0.1, err: 0.7, aggr: 1, lobP: 0.1, dinkP: 0.45, sig: true, volley: true, judge: 0.1, pace: 1.18,
      pal: { jerseyA: "#ffd66e", jerseyB: "#b8860b", shorts: "#1a1a1a", hair: "#101018", band: "#ff3b3b", paddle: "#ff3b3b", trim: "#ff3b3b" } }
  ];
  // Body shapes, so each opponent reads apart even as a dark shape: small and quick, tall, stocky, lanky.
  var LADDER_BUILD = [{ w: 0.95, h: 0.94 }, { w: 0.86, h: 0.9 }, { w: 0.9, h: 1.16 }, { w: 1.26, h: 0.98 }, { w: 0.92, h: 1.06 }, { w: 1.02, h: 1.12 }, { w: 1.14, h: 1.04 }];
  LADDER.forEach(function (o, i) { o.pal.build = LADDER_BUILD[i]; });
  // Courts ("levels" you can also pick from the menu). `unlock` = opponent index you must have reached.
  var VENUE_ORDER = ["park", "beach", "rooftop", "garden"];
  var AUTO = ["park", "park", "beach", "rooftop", "park", "garden", "garden"];   // venue per ladder step (same length as LADDER)
  // Each court has its own surface colors (the kitchen always stays the warm zone) and its own ground and lights.
  // Everything except the fireflies is painted once into a cached image, so a richer court costs nothing per frame.
  var VENUES = {
    park:    { unlock: 0, sky: ["#2f8cff", "#aee4ff"], glow: [0.82, 0.25, "255,240,170", 0.5], clouds: true, scene: "park", stand: ["#24407a", "#16264f"], crowd: ["#ff5d8f", "#ffd60a", "#3fd0ff", "#ffffff", "#9bffb0", "#ff8a3d", "#c9a6ff"], ground: ["#2fa862", "#3cba70"], floor: "grass", board: ["#0e1b3d", "#ffd60a"],
      court: { apron: "#1f7fd1", court: "#2f6fed", kitN: "#ff7a45", kitF: "#ff8d5c", line: "#ffffff", rim: "" }, bloom: ["#ffffff", "#ffd60a", "#ff8fb1"] },
    beach:   { unlock: 0, sky: ["#ff7e5f", "#ffd8a0"], glow: [0.62, 0.62, "255,214,140", 0.75], scene: "sea", stand: ["#7a4b2a", "#5a361d"], crowd: ["#ffffff", "#ffcf6b", "#ff6b6b", "#2ec4b6", "#ffe8b0"], ground: ["#e2c286", "#ecd29a"], floor: "sand", board: ["#2a1a10", "#ffcf6b"],
      court: { apron: "#1b8aa6", court: "#14a9b5", kitN: "#ff7f66", kitF: "#ff957e", line: "#fffaf0", rim: "" }, lights: "#ffe2a8" },
    rooftop: { unlock: 3, sky: ["#24124f", "#ff9268"], glow: [0.7, 0.85, "255,170,120", 0.6], scene: "skyline", stand: ["#1e1b3a", "#14122b"], crowd: ["#ffffff", "#ff9f68", "#c9a6ff", "#ff7a9c"], ground: ["#2c2a45", "#34314f"], floor: "deck", board: ["#14122b", "#ff7a9c"],
      court: { apron: "#2a2470", court: "#5b47d8", kitN: "#ff5c9e", kitF: "#ff76ae", line: "#ffffff", rim: "255,92,190" }, lights: "#ffd38a" },
    garden:  { unlock: 5, sky: ["#070b2e", "#3a2a7c"], glow: [0.24, 0.3, "200,220,255", 0.35], stars: true, aurora: true, moon: true, scene: "garden", stand: ["#1c2a4a", "#121b33"], crowd: ["#c9f7ff", "#ffe9a8", "#c9a6ff", "#9bffd9", "#ffffff"], ground: ["#16332f", "#1b3b36"], floor: "moss", board: ["#0d1630", "#9bffd9"],
      court: { apron: "#123f46", court: "#168a7d", kitN: "#e9a23b", kitF: "#f2b552", line: "#f6fff9", rim: "120,255,214" }, lights: "#fff1b0", bloom: ["#9bffd9", "#c9a6ff", "#ffe9a8"], fireflies: true }
  };
  function hasVenue(id) { return Object.prototype.hasOwnProperty.call(VENUES, id); }
  // Levels: level n (0-based) is ladder step n. A "world" is 7 levels (6 opponents + the boss); every world after
  // the first is tougher and adds one twist per level (side wind or a faster ball), never on the boss.
  var TWISTS = ["wind", "fast"];
  function levelTwist(lv) {
    var w = Math.floor(lv / LADDER.length) + 1, i = lv % LADDER.length;
    if (w < 2 || LADDER[i].boss) return "";
    return TWISTS[(i + w) % 2];
  }
  // From world 2, every opponent but the boss also plays one new habit, so a world feels different and not only faster:
  // world 2 lobs over a player who comes to the net, world 3 mixes short and deep balls, and so on in turn.
  var HABITS = ["lob", "mix"];
  function worldHabit(lv) {
    var w = Math.floor(lv / LADDER.length) + 1, i = lv % LADDER.length;
    if (w < 2 || LADDER[i].boss) return "";
    return HABITS[(w - 2) % HABITS.length];
  }
  // Stars for a won level: 1 for the win, 2 for a margin of 3 or more, 3 when the opponent scored very little.
  function starsFor(to, you, them) {
    if (you <= them) return 0;
    return them <= Math.floor(to * 0.35) ? 3 : you - them >= 3 ? 2 : 1;
  }
  // A playing style per opponent (v74), so each one asks for its own answer instead of only better timing:
  // "lob" (Lobster Lou) lobs over you when you have moved up, and shows LOB over its head as soon as it plans it;
  // "back" (Banger Bo) waits at the baseline and never dinks, so a drop makes it run the whole court;
  // "rush" (Kitchen Ace) runs up to the Kitchen line after the return, so a deep ball or a top spin goes past it.
  var STYLE_LOB_P = 0.45;   // share of your balls a lob opponent answers with a lob when you stand forward
  var STYLE_LOB_FWD = 13;   // "forward": you stand closer to the net than this (your baseline is 22, your home 15)
  var STYLE_BACK_Y = 18;    // where a baseline opponent waits (others wait at 15)
  var STYLE_RUSH_Y = KIT + 3;   // where a Kitchen-line opponent waits once the rally is on
  // Captain Kitchen's signature lob: how often it is planned when you stand at the net (normal, then in rage).
  var BOSS_SIG = 0.3, BOSS_SIG_RAGE = 0.45;
  var BOSS_WORLD_STEP = 0.5;   // how much tougher the boss gets each new world, as a share of the other opponents' step
  var STUCK_LOSSES = 3;   // losses in a row on one level before the result screen offers Relaxed mode
  var WIND_ACC = 3.5;       // ft/s² sideways on a "wind" level (the ball drifts, nobody corrects it)
  var SPIN_ACC = 16;        // ft/s² of curve at full spin; the shot is aimed so it still lands where it was aimed
  var SPIN_KICK = 4.5;      // ft/s sideways kick at the bounce at full spin
  // One energy gauge (v64): points, clean hits, an attacked gold ball, a combo finisher and capsules fill it; taps never do.
  // When it is full, a double tap (two taps within DOUBLE_TAP seconds, or Space twice, or E) starts the super: the next
  // hit is the character's signature shot. That shot is the whole super (v70, Caro's pick): no lasting power after it.
  // A perfect hit (badness under PERFECT_BAD: you stand right under the ball) goes almost exactly where you aimed:
  // its scatter is PERFECT_SIGMA of the normal one, and the aim marker turns gold when you can make one. A stretched hit
  // (badness from STRETCH_BAD) scatters wide and, if it misses, the point says why, so timing and footwork show on the
  // court instead of the ball seeming to go anywhere.
  var PERFECT_BAD = 0.2, PERFECT_SIGMA = 0.35, STRETCH_BAD = 0.6;
  var CLEAN_PER_ENERGY = 3;   // clean hits for +1 energy
  var DOUBLE_TAP = 0.35;      // real seconds between the two taps of a double tap
  var SPECIAL_KIND = { touch: "feather", sprint: "bolt", reach: "rainbow", precision: "laser", power: "meteor", pass: "curve" };   // keyed by super
  // The cast: 6 characters, identical in both editions (same stats, same super power, same unlock order and price).
  // Only the display name (and, where it matters, the drawn look) depends on the language. Soft currency only.
  // `sup` is the super power the character always has (charged by points and capsules). `look` is drawn per edition.
  // Names: "neutral" (default, invented names) or "fun" (pun names); chosen by KR_CONFIG.duelNames. No real names here.
  var ROSTER = {
    neutral: { touch: "Alex", sprint: "Sam", reach: "Lou", precision: "Nina", power: "Max", pass: "Kit" },
    fun: {
      fr: { touch: "Jay Devine-Tout", sprint: "No\u00e9 Clic-Clac", reach: "Cyril P\u00e2tissier", precision: "Myriam Dans-le-Mille", power: "Valentine Vermicelle", pass: "Laura Rock-Chef" },
      en: { touch: "Bon Jonesy", sprint: "JW Jetson", reach: "Anna Leigh Watermelon", precision: "Tyra Bullseye", power: "Hayden Patty-Melt", pass: "Anna Bright-Whisk" }
    }
  };
  // Heights behind the inspired builds (PPA Tour pages read 2026-12-16; Jay from Caro): EN Ben 1.85, JW 1.80, Hayden 1.75, Tyra 1.73,
  // Anna Bright 1.70, Anna Leigh 1.68 m; FR Jay 1.92, Noé 1.78, Cyril 1.78, Myriam 1.57 m. Valentine and Laura about 1.60 m (Caro).
  // Token curve (v77, Caro's pick "courbe B"): players cost 150, 250, 400, 600 and 900 and a win pays WIN_BASE + WIN_PER_LEVEL
  // a level + WIN_PER_WORLD a world (+60 for a boss), so with one loss per win the next player comes after about 6, 12, 18,
  // 28 and 42 matches (it was 6, 10, 14, 22 and 28, and the daily extras alone bought everyone in about a week).
  var WIN_BASE = 30, WIN_PER_LEVEL = 8, WIN_PER_WORLD = 25;
  var PLAYERS = [
    { id: "touch",     sup: "touch",     cost: 0,   pal: { jerseyA: "#d5b4ff", jerseyB: "#7b4dff", shorts: "#2b1a5c", paddle: "#ffd60a", band: "#ffffff" }, stats: { focus: 1.4 },
      look: { fr: { hairStyle: "short", hair: "#20182e", skin: "#e2ab82" }, en: { hairStyle: "short", hair: "#4a2c17", skin: "#f4c7a1" } },
      // Jay is 1.92 m with short, fine hair (Caro, 2026-12-16): the tallest build of the cast, slim, short hair.
      lookFun: { fr: { hairStyle: "short", hair: "#1f1712", skin: "#d9a074", hand: "right", jerseyA: "#bfe2ff", jerseyB: "#5aa7e8", shorts: "#c9ced8", band: "#1c2f6e", build: { w: 0.98, h: 1.26 } },
        en: { hairStyle: "short", hair: "#4a3324", skin: "#f4c7a1", acc: "cap", capColor: "#f4f6fb", hand: "right", jerseyA: "#eaf4ff", jerseyB: "#7fb8ea", shorts: "#f4f6fb", build: { w: 0.96, h: 1.08 } } } },
    { id: "sprint",    sup: "sprint",    cost: 150, pal: { jerseyA: "#9af0c4", jerseyB: "#22b07d", shorts: "#0e4f3a", paddle: "#ff8a3d", band: "#ffffff", build: { w: 0.86, h: 0.9 } }, stats: { speed: 1.12 },
      look: { fr: { hairStyle: "curly", hair: "#1d1512", skin: "#c68c5e" }, en: { hairStyle: "short", hair: "#1d1512", skin: "#a8734d" } },
      lookFun: { fr: { hairStyle: "curly", hair: "#29221e", skin: "#e2ab82", beard: true, hand: "right", build: { w: 0.88, h: 1.0 } },
        en: { hairStyle: "short", hair: "#8a6a48", skin: "#f4c7a1", acc: "cap", capColor: "#f4f6fb", hand: "right", jerseyA: "#f4fff8", jerseyB: "#7fdc9a", build: { w: 0.84, h: 1.04 } } } },
    { id: "reach",     sup: "reach",     cost: 250, pal: { jerseyA: "#ffe27a", jerseyB: "#f5a524", shorts: "#7a4b12", paddle: "#3fd0ff", band: "#ff5d8f", build: { w: 0.9, h: 1.17 } }, stats: { reach: 1.15 },
      look: { fr: { hairStyle: "short", hair: "#c9632b", skin: "#f7d7bd" }, en: { hairStyle: "ponytail", hair: "#e8c66a", skin: "#f1c9a5" } },
      // Cyril always wears a cap (Caro, 2026-12-16): drawn with its brim to the front and in navy, because the near-white cap worn
      // backwards had no brim from the front and read as hair, so the cap did not show. He is 1.78 m (PPA Tour page, Caro confirmed
      // who he is, 2026-12-16), as tall as Noé, so his build is no longer the second tallest.
      lookFun: { fr: { hairStyle: "short", hair: "#4a3a2c", skin: "#f4c7a1", beard: true, acc: "cap", capColor: "#1c2f6e", hand: "right", build: { w: 0.9, h: 1.0 } },
        en: { hairStyle: "ponytail", hair: "#e6c873", skin: "#f4c7a1", acc: "visor", capColor: "#ffffff", hand: "right", jerseyA: "#ffc2dc", jerseyB: "#ff5fa2", shorts: "#ffffff", band: "#ffffff", build: { w: 0.84, h: 0.96 } } } },
    { id: "precision", sup: "precision", cost: 400, pal: { jerseyA: "#8ad8ff", jerseyB: "#0f6fd6", shorts: "#06254d", paddle: "#ff5d8f", band: "#ffffff", build: { w: 0.92, h: 1.04 } }, stats: {}, startCharge: 1,
      look: { fr: { hairStyle: "bob", hair: "#4a2c17", skin: "#f1c9a5" }, en: { hairStyle: "curly", hair: "#15131c", skin: "#6b4226" } },
      lookFun: { fr: { hairStyle: "ponytail", hair: "#705342", skin: "#f4c7a1", hand: "right", build: { w: 0.86, h: 0.88 } },
        en: { hairStyle: "long", hair: "#1a1412", skin: "#8d5a3b", hand: "right", build: { w: 0.9, h: 0.99 } } } },
    { id: "power",     sup: "power",     cost: 600, pal: { jerseyA: "#ff9d8a", jerseyB: "#e2452f", shorts: "#6b1408", paddle: "#1f2340", paddleEdge: "#ffd60a", band: "#1f2340", build: { w: 1.26, h: 0.98 } }, stats: {}, smash: true,
      look: { fr: { hairStyle: "long", hair: "#c9632b", skin: "#f7d7bd" }, en: { hairStyle: "short", hair: "#d9d9e3", skin: "#f4c7a1" } },
      lookFun: { fr: { hairStyle: "bun", hair: "#c6ae83", skin: "#f4c7a1", hand: "right", build: { w: 0.94, h: 0.9 } },   // Valentine about 1.60 m (Caro, 2026-12-16)
        en: { hairStyle: "short", hair: "#7a5638", skin: "#f4c7a1", hand: "right", build: { w: 1.0, h: 1.0 } } } },
    { id: "pass",      sup: "pass",      cost: 900, pal: { jerseyA: "#ffb3c7", jerseyB: "#ff5d8f", shorts: "#ffffff", paddle: "#9af0c4", band: "#9af0c4", build: { w: 1.07, h: 0.95 } }, stats: {}, lucky: true,
      look: { fr: { hairStyle: "bun", hair: "#101018", skin: "#e2ab82" }, en: { hairStyle: "ponytail", hair: "#6b3a1e", skin: "#f4c7a1" } },
      lookFun: { fr: { hairStyle: "ponytail", hair: "#a07c52", skin: "#f4c7a1", hand: "left", build: { w: 0.92, h: 0.9 } },   // Laura plays left-handed, about 1.60 m (Caro, 2026-12-16)
        en: { hairStyle: "ponytail", hair: "#604537", skin: "#f4c7a1", acc: "cap", hand: "right", build: { w: 0.92, h: 0.97 } } } }
  ];
  // The Daily Duel is played on equal terms: a plain character with no super power and no passive.
  var DAILY_PLAYER = { id: "base", sup: "", cost: 0, pal: {}, stats: {}, look: null };
  var ALLY = { name: "Partner", speed: 12.5, react: 0.25, err: 1.6, aggr: 0.5, lobP: 0.08, dinkP: 0.25, volley: true, judge: 0.8, pace: 0.95,
    pal: { jerseyA: "#ffb3c7", jerseyB: "#ff5d8f", shorts: "#ffffff", hair: "#6b3a1e", band: "#3fd0ff", paddle: "#3fd0ff" } };
  // The partner is a steady helper early on (few errors, safe targets, quick to react), then plays like a club player.
  function allySkill(lv) {
    var k = clamp((Number(lv) || 0) / 5, 0, 1);
    return Object.assign({}, ALLY, { err: lerp(0.45, ALLY.err, k), react: lerp(0.15, ALLY.react, k), speed: lerp(14, ALLY.speed, k),
      aggr: lerp(0.25, ALLY.aggr, k), lobP: lerp(0, ALLY.lobP, k), dinkP: lerp(0.1, ALLY.dinkP, k), safe: k < 0.6 });
  }
  // Player looks: varied hair and skin so everyone can find themselves. Cycled from the match menu.
  var LOOKS = [
    { hairStyle: "ponytail", hair: "#4a2c17", skin: "#f4c7a1" },
    { hairStyle: "curly", hair: "#1d1512", skin: "#8d5a3b" },
    { hairStyle: "short", hair: "#20182e", skin: "#e2ab82" },
    { hairStyle: "bob", hair: "#c9632b", skin: "#f7d7bd" },
    { hairStyle: "bun", hair: "#101018", skin: "#c68c5e" },
    { hairStyle: "long", hair: "#e8c66a", skin: "#f1c9a5" },
    { hairStyle: "short", hair: "#d9d9e3", skin: "#6b4226" },
    { hairStyle: "long", hair: "#15131c", skin: "#a8734d" }
  ];
  var HUMAN_PAL = { jerseyA: "#ff8a8a", jerseyB: "#e0244f", shorts: "#ffffff", hair: "#4a2c17", band: "#ffd60a", paddle: "#3fd0ff", ring: "rgba(255,255,255,0.9)" };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  // Gameplay randomness goes through rand() so a Daily Duel can run on a shared, date-derived seed.
  var RNG = Math.random;
  function rand() { return RNG(); }
  function hash32(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function dailyInfo() {
    var d = new Date(), p2 = function (n) { return n < 10 ? "0" + n : "" + n; };
    var key = d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate());
    var h = hash32("kr-duel-" + key);
    return { key: key, seed: h, idx: h % LADDER.length, resetAt: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) };
  }
  // An invitation is a target only. Never import a result, a reward or an opponent from the URL.
  function readFriend(search, today) {
    var q = new URLSearchParams(search);
    if (q.get("duel") !== "daily" || q.getAll("score").length !== 1 || q.getAll("day").length !== 1) return null;
    var day = q.get("day"), score = /^(0|[1-9]\d?)-(0|[1-9]\d?)$/.exec(q.get("score"));
    if (!score || !/^\d{4}-\d\d-\d\d$/.test(day)) return null;
    var you = Number(score[1]), them = Number(score[2]), winner = Math.max(you, them), gap = Math.abs(you - them);
    // First to seven by two. 7–6, 8–2 and ties cannot finish a Daily Duel.
    if (winner < 7 || (winner === 7 ? gap < 2 : gap !== 2)) return null;
    if (day !== today) return { expired: true };
    return { score: you + "–" + them, margin: you - them };
  }
  function friendLabel(t, friend, result) {
    if (!friend) return "";
    if (friend.expired) return result ? "" : t.friendExpired;
    var m = friend.margin, label;
    if (m === 7) label = t.friendPerfect;
    else if (m === 6) label = t.friendShutout;
    else if (m > 0) label = t.friendTarget.replace("{target}", "7–" + (6 - m));
    else if (m === -2) label = t.friendMustWin;
    else label = t.friendPoints.replace("{points}", (8 + m) + "–7");
    if (result) {
      var diff = result[0] - result[1] - friend.margin;
      label = diff > 0 ? t.friendWin : diff < 0 ? t.friendLoss : t.friendTie;
    }
    return label.replace("{score}", friend.score);
  }
  function dailyLink(o) {
    var url = new URL(window.KR_CONFIG.identity.appUrl);
    url.search = new URLSearchParams({ lang: o.lang, duel: "daily", src: "daily-share", day: o.date, score: o.you + "-" + o.them });
    return url.href;
  }
  function dayKey(off) {
    var d = new Date(Date.now() + (off || 0) * 864e5), p2 = function (n) { return n < 10 ? "0" + n : "" + n; };
    return d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate());
  }
  // Daily missions: 3 drawn from this pool for the day (same for everyone), each pays MISSION_REWARD tokens once.
  var MISSIONS = [{ id: "win", n: 1 }, { id: "points", n: 10 }, { id: "caps", n: 3 }, { id: "rally", n: 6 }, { id: "super", n: 2 }];
  // 10 since v77 (was 15): with 15, three missions plus the Daily, the share and the streak paid 80 to 115 tokens a day,
  // more than a level-1 win, and every player was bought in about a week (Caro: "15 tout de suite, pas équilibré").
  var MISSION_REWARD = 10;
  function missionsFor(key) {
    var r = seeded(hash32("kr-missions-" + key)), pool = MISSIONS.slice(), out = [];
    while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return out;
  }
  function gauss() { return (rand() + rand() + rand() - 1.5) / 0.75; }
  var _reducedMotionMq = null;
  function reducedMotion() {
    try {
      if (!_reducedMotionMq && window.matchMedia) _reducedMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
      return !!(_reducedMotionMq && _reducedMotionMq.matches);
    } catch (_) { return false; }
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }

  var HISTORY_MAX = 20;
  // One signature power per opponent, earned by beating them (same index as LADDER). Charged by winning points.
  var POWERS = ["reach", "touch", "power", "precision", "sprint", "pass"];
  var POWER_SHOP = { touch: 40, reach: 60, precision: 80, sprint: 90, power: 100 };
  var DRILL_BALLS = 5;
  var DRILLS = {
    deep: { difficulty: "relaxed", goal: 3, reward: 30, y: [11, 21], halfWidth: 4.5, feed: -14 },
    angle: { difficulty: "standard", goal: 3, reward: 45, y: [9, 21], halfWidth: 2.8, feed: -14 },
    soft: { difficulty: "challenge", goal: 3, reward: 60, y: [1.5, 7], halfWidth: 6, feed: -10 }
  };
  var POWER_SECONDS = 10, CHARGE_MAX = 3;   // POWER_SECONDS: only the drawing of a timed power reads it; since v70 the super starts none
  // Orange "get ready" ring from level 4: how early it shows before the green one.
  var READY_LEAD = 0.3;
  var KEY_SIDE_AIM = 0.65;  // how far to the side a held arrow key aims (1 = onto the sideline)
  var SWIPE_SIDE_AIM = 0.65;  // how far to the side the widest swipe aims (1 = onto the sideline)
  var SWING_RECOVER = 0.45; // seconds after a swing in the air (ball not near) before the next tap can swing; each tap meanwhile restarts it
  // A tap waits for the ball (v77, Caro's pick): one tap while the ball comes to you is kept and fires the moment it is
  // in reach, so a new player no longer loses the ball by tapping before the ring (26% of a level-2 novice's taps).
  // Timing still decides the quality: a tap kept from more than ARM_TIMED seconds before the ball is in reach can never
  // be a perfect hit and gets no extra reach. A second tap on the same ball cancels the first (one tap per ball).
  var ARM_TIMED = 0.6;
  var HIT_STOP = 0.04;      // seconds the world holds still when the player makes contact (hit stop; a smash holds 0.06)
  var HIT_FLASH = 0.12;     // seconds (real time) of the white impact flash on the player's contact
  var KEY_UP_FORCE = 0.65;  // how hard a held up arrow attacks (1 = the strongest top spin)
  var AIM_TIP_HITS = 3;    // aimed returns from level 3 on after which the "make them run" coach line stops
  var MOVE_TIP_HITS = 3;   // returns from level 2 on after which the "move to the ball" coach line stops
  // Combo (from level 3): returns in a row that are each a different shot (middle, left, right, drop, top spin).
  // The COMBO_NEED-th one is a finisher: it flies faster and straighter, and the opponent reads it late.
  // Repeating a shot starts the count again at 1, so tapping the same way (or at random) never builds one.
  var COMBO_NEED = 3, COMBO_FROM = 2, COMBO_SPEED = 1.12, COMBO_AIM = 0.3, COMBO_LATE = 0.3;
  var COMBO_OPEN = 5.5;     // the finisher goes this far to the side with the most room (unless the player aimed wider there)
  var COMBO_TIP_DONE = 2;  // finishers after which the combo coach line stops
  var COMBO_BAD = 0.85;     // returns at least this stretched (see _tryHit badness) do not count in the combo
  // High ball to attack: a stretched opponent pops the ball up (high and slow, shown gold over the ring). Attacking it
  // (a swipe to the side or a top spin) puts it away to the open side; a tap to the middle is a safe return, a missed chance.
  var HIGH_FROM = 1;        // ladder level (0 = first) from which stretched opponents pop the ball up
  // A computer opponent's shot scatters with the pressure your ball put on it (see _aiPressure), not with chance:
  // an easy ball it waited for is rarely missed, a ball that made it run, a perfect hit, a drop that pulls it in from
  // the back or a top spin is missed far more often. A serve and a perfect ball to the middle are no pressure (v72).
  var PRESS_BASE = 0.4;     // an easy ball (v72: 0.5 gave a player who never aimed too many free points)
  var PRESS_RUN = 1.0;      // added at full when it had to run flat out for the ball (v72: 0.7, now placement pays more)
  var PRESS_RUN0 = 0.25;    // a run under this share of its top speed is no pressure
  var PRESS_PERFECT = 0.4;  // your perfect hit (gold target), when placed
  var PLACED_AIM = 0.3;     // how far to a side you must aim for a shot to count as placed
  var PRESS_DROP = 0.4;     // your drop when it stood at the back
  var PRESS_TOP = 0.4;      // your top spin
  var HIGH_BAD = 0.6;       // how pushed (see _aiPressure) an opponent must be to pop the ball up
  var HIGH_P = 0.5;         // chance that such a stretched return pops up (1 made the game too easy)
  var HIGH_OPEN = 5.5;      // the attack goes this far to the side with the most room
  var HIGH_SPEED = 1.15;    // the attack is this much faster than the shot it comes from
  var HIGH_EASE = 0.8;      // a high ball is this much less stretched to hit (it is slow and sits up)
  var HIGH_TIP_DONE = 2;    // attacks on a high ball after which its coach line stops
  var HIGH_LATE = 0.3;      // seconds the opponent reacts late to the attack (the boss reads it on time)
  var CAPSULE_LIFE = 8;   // an uncaught capsule vanishes after 8 s
  var POWER_RGB = { reach: "63,208,255", touch: "180,140,255", power: "255,122,46", precision: "255,214,10", sprint: "60,230,140", pass: "255,93,162" };

  // Stored data is untrusted (hand-edited, truncated, from an older version): clamp everything.
  function loadSave() {
    var d = {};
    try { d = JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); } catch (_) { d = {}; }
    if (!d || typeof d !== "object" || Array.isArray(d)) d = {};
    d.history = (Array.isArray(d.history) ? d.history : [])
      .filter(function (e) { return e && typeof e === "object"; })
      .slice(-HISTORY_MAX)
      .map(function (e) {
        return { d: Number(e.d) || 0, stage: clamp(Math.floor(Number(e.stage) || 0), 0, 999), mode: e.mode === "doubles" ? "doubles" : "singles",
          you: clamp(Math.floor(Number(e.you) || 0), 0, 99), them: clamp(Math.floor(Number(e.them) || 0), 0, 99) };
      });
    var beaten = {};
    if (d.beaten && typeof d.beaten === "object") Object.keys(d.beaten).forEach(function (k) { var i = Number(k); if (i >= 0 && i < 999 && d.beaten[k] === true) beaten[Math.floor(i)] = true; });
    d.beaten = beaten;
    d.equipped = POWERS.indexOf(d.equipped) >= 0 ? d.equipped : "";
    if (d.venue === "night") d.venue = "beach";
    else if (d.venue === "gym") d.venue = "park";
    else if (d.venue === "stadium") d.venue = "rooftop";
    d.venue = (d.venue === "auto" || (typeof d.venue === "string" && hasVenue(d.venue))) ? d.venue : "auto";
    d.bestMargin = clamp(Math.floor(Number(d.bestMargin) || 0), 0, 99);
    d.lang = (d.lang === "fr" || d.lang === "en") ? d.lang : "";
    d.coached = d.coached === true;
    d.sound = d.sound === true;
    d.picked = d.picked === true;
    // Placement help: on by default for a brand-new player, then whatever the player chose.
    d.assist = d.assist === true || (d.assist !== false && !d.history.length && !(Number(d.stage) > 0) && d.coached !== true);
    d.spinTip = d.spinTip === true;
    // Level 2 tip "move to the ball": shown until the player has returned this many balls from level 2 on.
    // A player already past level 2 before this tip existed does not need it.
    d.moveHits = d.moveHits == null && Number(d.stage) > 1 ? MOVE_TIP_HITS : clamp(Math.floor(Number(d.moveHits) || 0), 0, MOVE_TIP_HITS);
    // Level 3 tip "aim away from the opponent": shown until the player has made this many aimed returns.
    d.aimHits = clamp(Math.floor(Number(d.aimHits) || 0), 0, AIM_TIP_HITS);
    // Level 3 tip "combo": shown until the player has landed this many combo finishers.
    d.comboHits = clamp(Math.floor(Number(d.comboHits) || 0), 0, COMBO_TIP_DONE);
    // Level 2 tip "high ball: attack it": shown on each high ball until the player has attacked this many.
    d.highHits = clamp(Math.floor(Number(d.highHits) || 0), 0, HIGH_TIP_DONE);
    d.capsTip = d.capsTip === true;
    d.bossSigSeen = d.bossSigSeen === true;
    d.lobTellSeen = d.lobTellSeen === true;
    d.shotTips = { drop: !!(d.shotTips && d.shotTips.drop === true), topspin: !!(d.shotTips && d.shotTips.topspin === true) };
    var rs = {};
    if (d.rulesSeen && typeof d.rulesSeen === "object") ["out", "net", "twoBounce", "kitchen", "serveShort", "serveBox", "sideOut", "winner"].forEach(function (k) { if (d.rulesSeen[k] === true) rs[k] = true; });
    d.rulesSeen = rs;
    var stars = {};
    if (d.stars && typeof d.stars === "object") Object.keys(d.stars).forEach(function (k) {
      var i = Math.floor(Number(k)), n = Math.floor(Number(d.stars[k]));
      if (i >= 0 && i < 999 && n >= 1) stars[i] = clamp(n, 1, 3);
    });
    d.stars = stars;
    d.official = d.official === true;
    var en = {}, ma = {};
    PLAYERS.forEach(function (p) {
      if (d.endings && d.endings[p.id] === true) en[p.id] = true;
      var w = Math.floor(Number(d.mastery && d.mastery[p.id]) || 0); if (w > 0) ma[p.id] = clamp(w, 0, 9999);
    });
    d.endings = en; d.mastery = ma;
    var st = d.streak;
    d.streak = (st && typeof st === "object" && /^\d{4}-\d{2}-\d{2}$/.test(String(st.last))) ? { last: String(st.last), n: clamp(Math.floor(Number(st.n) || 1), 1, 9999) } : null;
    if (d.streak && /^\d{4}-\d{2}-\d{2}$/.test(String(st.joker))) d.streak.joker = String(st.joker);
    var ms = d.missions;
    if (ms && typeof ms === "object" && /^\d{4}-\d{2}-\d{2}$/.test(String(ms.key))) {
      var pr = {}, dn = {};
      MISSIONS.forEach(function (m) {
        var v = Math.floor(Number(ms.prog && ms.prog[m.id]) || 0); if (v > 0) pr[m.id] = clamp(v, 0, 9999);
        if (ms.done && ms.done[m.id] === true) dn[m.id] = true;
      });
      d.missions = { key: String(ms.key), prog: pr, done: dn };
    } else d.missions = null;
    d.shareDay = /^\d{4}-\d{2}-\d{2}$/.test(String(d.shareDay)) ? String(d.shareDay) : "";
    d.coins = clamp(Math.floor(Number(d.coins) || 0), 0, 999999);
    var ownedClean = {};
    PLAYERS.forEach(function (p) { if (p.cost > 0 && d.owned && d.owned[p.id] === true) ownedClean[p.id] = true; });
    d.owned = ownedClean;
    d.player = PLAYERS.some(function (p) { return p.id === d.player && (p.cost === 0 || ownedClean[p.id]); }) ? d.player : "touch";
    var dd = d.daily;
    d.daily = (dd && typeof dd === "object" && /^\d{4}-\d{2}-\d{2}$/.test(String(dd.key)))
      ? { key: String(dd.key), you: clamp(Math.floor(Number(dd.you) || 0), 0, 99), them: clamp(Math.floor(Number(dd.them) || 0), 0, 99), idx: clamp(Math.floor(Number(dd.idx) || 0), 0, 99) } : null;
    var powerLicenses = {};
    Object.keys(POWER_SHOP).forEach(function (id) {
      if (d.powerLicenses && d.powerLicenses[id] === true) powerLicenses[id] = true;
    });
    d.powerLicenses = powerLicenses;
    d.shopPower = Object.prototype.hasOwnProperty.call(powerLicenses, d.shopPower) ? d.shopPower : "";
    var drillBests = {};
    Object.keys(DRILLS).forEach(function (id) {
      drillBests[id] = clamp(Math.floor(Number(d.drillBests && d.drillBests[id]) || 0), 0, DRILL_BALLS);
    });
    d.drillBests = drillBests;
    if (!Object.prototype.hasOwnProperty.call(DIFFICULTIES, d.difficulty)) d.difficulty = "standard";
    return d;
  }
  function writeSave(d) { try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (_) { } }

  function Duel(opts) {
    this.opts = opts || {};
    this.save = loadSave();
    this.lang = this.save.lang || window.KR_LANG || (/^fr/i.test(navigator.language || "") ? "fr" : "en");
    this.t = this._dict();
    this._isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
    this.stage = clamp(Math.floor(Number(this.save.stage) || 0), 0, 999);
    this.mode = this.save.mode === "doubles" ? "doubles" : "singles";
    this.side = this.save.side === "left" ? "left" : "right";
    this.look = clamp(Math.floor(Number(this.save.look) || 0), 0, LOOKS.length - 1);
    this.timeScale = 1;
    this.slowLeft = 0;
    this.slowBallId = -1;
    this.fx = window.KR_FX ? window.KR_FX.create() : null;
    this.keys = {};
    this.pointers = {};
    this.joy = null;
    this.swipe = null;
    this.now = 0;
    this.phase = "menu";
    this.raf = 0;
    this._mount();
    this._updateSoundBtn();
    this._checkStreak();
    if (this.opts.entry === "fight") { this._showMenu(); this._startFight(); }
    else if (this.opts.entry === "daily") this._panelAction("daily");
    else if (this.opts.entry === "deep") this._startDrill("deep");
    else this._beginMatchSetup();
  }

  // English is the base dictionary; French overrides it key by key, so a missing key never shows blank.
  Duel.prototype._dict = function () {
    var w = this.opts.wording || {}, en = w.duel || {};
    var t = this.lang === "fr" ? Object.assign({}, en, w.duelFr || {}) : en;
    // Opponent names follow the language (v73: "Rookie Rae" is "Rae la Recrue" in French). Every screen reads LADDER[i].name.
    var names = this.lang === "fr" ? (w.duelFr || {}).oppNames || [] : [];
    LADDER.forEach(function (o, i) { if (o.enName == null) o.enName = o.name; o.name = names[i] || o.enName; });
    return t;
  };

  // ───────────────────────── DOM ─────────────────────────
  Duel.prototype._mount = function () {
    var root = document.createElement("div");
    root.className = "kr-duel";
    root.innerHTML =
      '<canvas class="kr-duel-canvas" role="img" aria-label="' + esc(this.t.canvasAria || "Duel court") + '"></canvas>' +
      '<div class="kr-duel-hud"><button class="kr-btn-icon kr-duel-exit" aria-label="' + esc(this.t.exit || "Exit") + '">✕</button>' +
      '<div class="kr-duel-score" aria-live="polite"></div><button class="kr-btn-icon kr-duel-sound" aria-pressed="false"></button></div>' +
      '<div class="kr-duel-banner" aria-live="polite"></div>' +
      '<div class="kr-duel-controls">' +
      '<div class="kr-duel-coach" role="status" aria-live="polite" hidden></div>' +
      '<button class="kr-duel-power" hidden></button>' +
      '<button class="kr-duel-shot-style kr-btn kr-btn--secondary" hidden></button></div>' +
      '<div class="kr-duel-panel"></div>';
    document.body.appendChild(root);
    this.root = root;
    this.canvas = root.querySelector("canvas");
    this.ctx = this.canvas.getContext("2d");
    this.scoreEl = root.querySelector(".kr-duel-score");
    this.bannerEl = root.querySelector(".kr-duel-banner");
    this.panelEl = root.querySelector(".kr-duel-panel");
    this.powerEl = root.querySelector(".kr-duel-power");
    this.shotStyleEl = root.querySelector(".kr-duel-shot-style");
    this.coachEl = root.querySelector(".kr-duel-coach");
    this.soundEl = root.querySelector(".kr-duel-sound");

    var self = this;
    this._onResize = function () { self._resize(); };
    this._onKey = function (e) { self._key(e, true); };
    this._onKeyUp = function (e) { self._key(e, false); };
    // Leaving the app (call, notification, app switch) pauses a match instead of letting the opponent score.
    this._onVis = function () { if (document.hidden && self._inMatch()) self._pause(); self.lastTs = 0; };
    window.addEventListener("resize", this._onResize);
    document.addEventListener("keydown", this._onKey);
    document.addEventListener("keyup", this._onKeyUp);
    document.addEventListener("visibilitychange", this._onVis);
    // During a match the first tap on the exit button pauses and asks; a second tap (or "Quit match") leaves.
    root.querySelector(".kr-duel-exit").addEventListener("click", function () { if (self._inMatch() && !self.paused) self._pause(); else self.destroy(); });
    this.soundEl.addEventListener("click", function () { self._toggleSound(); });
    this.powerEl.addEventListener("click", function () { self._armSuper(); });
    this.shotStyleEl.addEventListener("click", function () {
      if (!self.drill || !self.drill.style) return;
      self.drill.style = self.drill.style === "touch" ? "drive" : "touch";
      self._syncShotStyle();
    });
    this.panelEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-duel]");
      if (b) self._panelAction(b.getAttribute("data-duel"));
    });
    this.panelEl.addEventListener("keydown", function (e) {
      var tab = e.target.closest(".kr-duel-tab");
      if (!tab) return;
      var tabs = Array.from(self.panelEl.querySelectorAll(".kr-duel-tab"));
      var i = tabs.indexOf(tab);
      if (e.key === "ArrowLeft") i = (i + tabs.length - 1) % tabs.length;
      else if (e.key === "ArrowRight") i = (i + 1) % tabs.length;
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = tabs.length - 1;
      else return;
      e.preventDefault();
      self._panelAction(tabs[i].getAttribute("data-duel"));
      tabs[i].focus();
    });
    var c = this.canvas;
    c.addEventListener("pointerdown", function (e) { self._pDown(e); });
    c.addEventListener("pointermove", function (e) { self._pMove(e); });
    c.addEventListener("pointerup", function (e) { self._pUp(e); });
    c.addEventListener("pointercancel", function (e) { self._pUp(e, true); });
    this._resize();
    this.raf = requestAnimationFrame(function loop(ts) { self._frame(ts); self.raf = requestAnimationFrame(loop); });
  };

  Duel.prototype.destroy = function () {
    RNG = Math.random;
    if (this._fight) { var fi = this._fight; this._fight = null; fi.destroy(); }
    this._closeSimple();
    this._clearScreenTimers();
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) { }
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this._onResize);
    document.removeEventListener("keydown", this._onKey);
    document.removeEventListener("keyup", this._onKeyUp);
    document.removeEventListener("visibilitychange", this._onVis);
    if (this.root && this.root.parentNode) this.root.parentNode.removeChild(this.root);
    if (typeof this.opts.onExit === "function") this.opts.onExit();
  };

  // Sound is OFF until the player turns it on with the visible button (people play in clubs and locker rooms).
  Duel.prototype._sound = function (name) { try { if (this.save.sound && this.opts.sound) this.opts.sound(name); } catch (_) { } };

  Duel.prototype._toggleSound = function () {
    this.save.sound = !this.save.sound; writeSave(this.save);
    try { if (this.opts.setSound) this.opts.setSound(this.save.sound); } catch (_) { }
    this._updateSoundBtn();
    if (this.save.sound) this._sound("bounce");
  };

  Duel.prototype._updateSoundBtn = function () {
    var el = this.soundEl; if (!el) return;
    var on = !!this.save.sound;
    el.setAttribute("aria-pressed", on ? "true" : "false");
    el.setAttribute("aria-label", on ? (this.t.soundOn || "Sound on") : (this.t.soundOff || "Sound off"));
    el.textContent = on ? "\uD83D\uDD0A" : "\uD83D\uDD07";
  };

  // Short vibration (Android only; skipped for reduced motion). The UI decides if haptics are enabled.
  Duel.prototype._buzz = function (type) {
    try { if (this.opts.haptic && !(this.fx && this.fx.reduced)) this.opts.haptic(type); } catch (_) { }
  };

  Duel.prototype._track = function (name) { try { if (window.KR_Analytics) window.KR_Analytics.track(name); } catch (_) { } };

  Duel.prototype._opp = function () {
    if (this.daily) return LADDER[this.daily.idx];
    var base = LADDER[this._oppIdx()], extra = this._world() - 1;   // each new world: the same six + boss, tougher
    // The boss gains only half a step per world: at a full step a steady player beat the world 2 boss 7 times in 48
    // simulated matches, against 17 to 20 for every other opponent of worlds 1 and 2 (13 in 48 at half a step).
    if (base.boss) extra *= BOSS_WORLD_STEP;
    var level = DIFFICULTIES[this.save.difficulty], o = Object.assign({}, base);
    if (!extra && this._firstGame()) {
      o.speed *= 0.8; o.err *= 1.4; o.react *= 1.4; o.aggr *= 0.6;
    } else if (extra) {
      // From world 2 an opponent is harder mostly through a new habit (see worldHabit), and only a little through raw speed.
      o.speed += extra * 0.9; o.err = Math.max(0.4, o.err - extra * 0.15);
      var hb = worldHabit(this._lv());
      if (hb === "lob") o.lobP = Math.max(o.lobP, 0.35);
      else if (hb === "mix") o.mix = true;
      o.react = Math.max(0.07, o.react - extra * 0.02); o.pace *= 1 + extra * 0.05;
    }
    o.speed *= level.speed; o.react *= level.reaction; o.err *= level.error;
    return o;
  };

  // The ladder is one "world" long (6 opponents + the boss). Beating the boss starts the next, tougher world.
  // The level being played: the next one on the ladder, or an earlier one picked on the level map to replay.
  Duel.prototype._lv = function () { return (this.level != null && this.level < this.stage) ? this.level : this.stage; };
  Duel.prototype._replay = function () { return !this.daily && this._lv() < this.stage; };
  Duel.prototype._twist = function () { return (this.daily || this.drill || this._isSimple()) ? "" : levelTwist(this._lv()); };
  Duel.prototype._oppIdx = function () { return this.daily ? this.daily.idx : this._lv() % LADDER.length; };
  Duel.prototype._world = function () { return this.daily ? 1 : Math.floor(this._lv() / LADDER.length) + 1; };

  // Court for the current match: the one you picked (if unlocked), else the one that goes with the ladder step.
  Duel.prototype._venueId = function () {
    if (this.daily) return AUTO[this.daily.idx % AUTO.length];
    var sel = this.save.venue;
    if (sel && sel !== "auto" && hasVenue(sel) && this.stage >= VENUES[sel].unlock) return sel;
    return AUTO[this._lv() % AUTO.length];
  };

  Duel.prototype._modeHtml = function () {
    var t = this.t;
    var m = this.mode, s = this.side;
    function opt(id, label, on) { return '<button class="kr-duel-opt' + (on ? " kr-duel-opt--on" : "") + '" data-duel="' + id + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + '</button>'; }
    return '<div class="kr-duel-opts" role="group" aria-label="' + esc(t.modeAria || "Match type") + '">' +
      opt("singles", t.singles || "Singles", m === "singles") +
      opt("left", t.doublesLeft || "Doubles · Left", m === "doubles" && s === "left") +
      opt("right", t.doublesRight || "Doubles · Right", m === "doubles" && s === "right") + '</div>';
  };

  Duel.prototype._difficultyHtml = function () {
    var t = this.t, current = this.save.difficulty;
    var labels = t.difficultyLevels || { relaxed: "Relaxed", standard: "Standard", challenge: "Challenge" };
    return '<div class="kr-duel-difficulty"><strong>' + esc(t.difficultyLabel || "Duel difficulty") + '</strong>' +
      '<div class="kr-duel-opts" role="group" aria-label="' + esc(t.difficultyLabel || "Duel difficulty") + '">' +
      Object.keys(DIFFICULTIES).map(function (id) {
        var selected = current === id;
        return '<button class="kr-duel-opt' + (selected ? ' kr-duel-opt--on' : '') + '" data-duel="difficulty-' + id +
          '" aria-pressed="' + selected + '">' + esc(labels[id]) + '</button>';
      }).join("") + '</div>' +
      '<p class="kr-muted kr-duel-difficulty-note">' + esc(t.difficultyBonus || "Challenge: +50% Dink Tokens per win") + '</p></div>';
  };

  Duel.prototype._showMenu = function (result, focusAction) {
    this._clearScreenTimers();
    this.phase = "menu";
    var t = this.t, opp = this._opp();
    var head = "";
    var sc = this._lastScore, fin = (result && sc) ? ' <span class="kr-duel-final">' + sc[0] + '\u2013' + sc[1] + '</span>' : "";
    if (result === "win") head = '<p class="kr-duel-result kr-duel-result--win">' + esc((this._lastBoss && t.bossWin) || t.win || "You win!") + fin + '</p>';
    if (result === "lose") head = '<p class="kr-duel-result kr-duel-result--lose">' + esc(t.lose || "So close. Run it back.") + fin + '</p>';
    if (result === "win" && this._lastBoss && this._advanced) head += '<p class="kr-muted">' + esc((t.worldUp || "World {w} unlocked: tougher opponents").replace("{w}", this._world())) + '</p>';
    if (result && this._lastEarn) head += '<p class="kr-duel-earn">' + esc((t.earned || "+{n} Dink Tokens").replace("{n}", this._lastEarn)) + '</p>';
    var touch = this._isTouch;
    var tabs = this._newcomer() ? ["play"] : ["play", "levels", "players", "courts", "progress"], tab = (this.tab && tabs.indexOf(this.tab) >= 0) ? this.tab : "play", tabNames = t.tabs || {};
    function tabBtn(id) {
      var selected = tab === id;
      return '<button role="tab" class="kr-duel-tab" id="kr-duel-tab-' + id + '" data-duel="tab-' + id +
        '" aria-controls="kr-duel-panel-' + id + '" aria-selected="' + selected + '" tabindex="' + (selected ? 0 : -1) +
        '">' + esc(tabNames[id] || id) + "</button>";
    }
    function panel(id, html) {
      return '<div class="kr-duel-tabpanel" role="tabpanel" id="kr-duel-panel-' + id + '" aria-labelledby="kr-duel-tab-' + id +
        '" data-tabpanel="' + id + '"' + (tab === id ? "" : " hidden") + ">" + html + "</div>";
    }
    this.panelEl.innerHTML =
      '<div class="kr-duel-card">' + head +
      '<p class="kr-duel-kicker">' + esc((this._world() > 1 && !this.daily ? (t.worldLabel || "World {w}").replace("{w}", this._world()) + " \u00b7 " : "") + (opp.boss ? (t.bossLabel || "FINAL BOSS") : (t.levelLabel || "Level {n}").replace("{n}", this._lv() + 1)) + (this._replay() ? " \u00b7 " + (t.replayTag || "replay") : "")) + '</p>' +
      '<h2 class="kr-duel-name">' + esc(opp.name) + '</h2>' +
      (this._isSimple() ? "" : '<p class="kr-muted">' + esc((t.tags && t.tags[this._oppIdx()]) || opp.tag || "") + '</p>') +
      (this._isSimple() ? "" : opp.style && t.styles && !this.daily ? '<p class="kr-muted kr-duel-trait">' + esc((t.traitLabel || "Style: {x}").replace("{x}", t.styles[opp.style] || "")) + '</p>' :
        opp.trait && t.traits ? '<p class="kr-muted kr-duel-trait">' + esc((t.traitLabel || "Style: {x}").replace("{x}", t.traits[opp.trait] || "")) + '</p>' : "") +
      this._twistHtml(this._twist()) + this._habitHtml() +
      (tabs.length > 1 ? '<div class="kr-duel-tabs" role="tablist">' + tabs.map(tabBtn).join("") + '</div>' : '') +
      panel("play", this._goalHtml(result) + this._streakHtml() +
        this._dailyHtml() + this._modeHtml() + (this._isSimple() ? "" : this._officialHtml()) + this._difficultyHtml() + (this._isSimple() ? "" : this._assistHtml()) + this._nextUnlockHtml() + this._fightHtml() +
        (this.save.picked ? '<button class="kr-btn kr-btn--secondary" data-duel="resume">' +
          esc((t.resumeMatch || "Resume: {player} · {court}").replace("{player}", this._pname(this._player()))
            .replace("{court}", (t.venues || {})[this._venueId()] || this._venueId())) + '</button>' : '') +

        (this._isSimple() ? '<p class="kr-duel-how">' + esc(t.howSimple || "Drag to aim. Your player runs and hits by itself. First to 4.") + '</p>' :
        '<p class="kr-duel-how">' + esc(touch ? (t.howTouch || "Drag to move. When time slows, swipe toward where you want the ball.") : (t.howKeys || "Arrows / WASD: move. When time slows, hold a direction and press Space, or click where you want the ball.")) + '</p>' +
        '<p class="kr-duel-how">' + esc(t.capsuleHint || "Grab the falling capsules for a short power.") + '</p>' +
        '<p class="kr-duel-how">' + esc(touch ? (t.spinHowTouch || "Curve your swipe to curve the ball.") : (t.spinHowKeys || "Hold Q or R while you hit to curve the ball.")) + '</p>' +
        '<p class="kr-duel-how">' + esc(t.specialHow || "Fill your energy, then double tap: your next hit is your special shot.") + '</p>' +
        '<p class="kr-duel-how">' + esc(this._fmtText()) + '</p>' +
        '<button class="kr-btn kr-btn--ghost" data-duel="tutorial">' + esc(t.tutorialBtn || "Replay the tutorial") + '</button>')) +
      (tabs.length > 1 ? panel("levels", this._levelsHtml()) +
      panel("players", this._playerHtml() +
        '<button class="kr-btn kr-btn--ghost" data-duel="select">' + esc(t.selectOpen || "Open the select screen") + '</button>' +
        this._collectionHtml()) +
      panel("courts", this._venueHtml()) +
      panel("progress", this._progressHtml()) : '') +
      '<button class="kr-btn kr-btn--primary kr-duel-go" data-duel="go">' + esc(result ? (result === "win" ? (t.next || "Next opponent") : (t.retry || "Rematch")) : (t.start || "Start match")) + '</button>' +
      '<button class="kr-btn kr-btn--ghost" data-duel="exit">' + esc(t.home || "Back to menu") + '</button>' +
      '<button class="kr-btn kr-btn--ghost kr-duel-lang" data-duel="lang" lang="' + (this.lang === "fr" ? "en" : "fr") + '">' + (this.lang === "fr" ? "English" : "Français") + '</button>' +
      '</div>';
    this._panelOn();
    this.scoreEl.textContent = "";
    this._setupActors();
    this._drawPortrait();
    var go = this.panelEl.querySelector(".kr-duel-go");
    var target = focusAction && Array.from(this.panelEl.querySelectorAll("[data-duel]:enabled")).find(function (b) {
      return b.getAttribute("data-duel") === focusAction && !b.closest("[hidden]");
    });
    target = target || go;
    if (target) try { target.focus({ preventScroll: true }); } catch (_) { }
  };

  // ───────────────────────── Fight mode (fight.js) ─────────────────────────
  // The 3D fight is a bonus mode (Caro, 2026-12-21: "mode bonus, pas effacer le simple"): one button under the match
  // settings, the Duel itself unchanged. It takes over the screen; the Duel waits behind it and comes back on its menu.
  Duel.prototype._fightHtml = function () {
    if (!window.KR_FIGHT || this.daily) return "";
    var t = this.t;
    return '<div class="kr-duel-fight"><button class="kr-btn kr-btn--secondary kr-duel-fight-btn" data-duel="fight">' + esc(t.fightBtn || "New: 3D Fight") + '</button>' +
      '<p class="kr-muted kr-duel-fight-hint">' + esc(t.fightHint || "") + '</p></div>';
  };
  Duel.prototype._fightSetup = function () {
    var self = this, lang = this.lang, t = this.t, p = this._player();
    var oppSup = (window.KR_FIGHT_ENGINE && window.KR_FIGHT_ENGINE.OPP_SUPER) || [];
    var look = Object.assign({}, LOOKS[this.look] || LOOKS[0], this._plook(p) || {});
    return {
      lang: lang, t: t.fight || {}, difficulty: this.save.difficulty,
      player: { name: this._pname(p), pal: Object.assign({}, HUMAN_PAL, playerPal(p, lang), this._masteryPal(p)), look: look, sup: p.sup || "power", supName: p.sup ? this._powerName(p.sup) : "" },
      opponents: LADDER.map(function (o, i) {
        return { name: o.name, tag: (t.tags && t.tags[i]) || o.tag || "", pal: o.pal, boss: !!o.boss,
          look: LOOKS[o.look % LOOKS.length], supName: oppSup[i] ? self._powerName(oppSup[i]) : "" };
      }),
      venue: VENUES[this._venueId()] || VENUES.park
    };
  };
  Duel.prototype._startFight = function () {
    if (!window.KR_FIGHT || this._fight || !this.root) return;
    var self = this, o = this._fightSetup();
    this._clearScreenTimers();
    this.root.style.display = "none";
    this._track("fight-open");
    o.sound = function (n) { self._sound(n); };
    o.haptic = function (n) { self._buzz(n); };
    o.soundOn = function () { return !!(self.save && self.save.sound); };
    o.toggleSound = function () { self._toggleSound(); };
    o.onExit = function () {
      self._fight = null;
      if (!self.root) return;
      self.root.style.display = "";
      self.lastTs = 0;
      self.tab = "play";
      self._showMenu(self._lastResult, "fight");
    };
    this._fight = window.KR_FIGHT.start(o);
  };

  // ───────────────────────── Levels ─────────────────────────
  // Level n = ladder step n (opponent, court, format). From world 2, most levels add a twist. Stars per level are kept;
  // any level already reached can be replayed for stars (half coins, the ladder does not move).
  Duel.prototype._twistHtml = function (tw) {
    if (!tw) return "";
    var t = this.t;
    return '<p class="kr-duel-twist kr-duel-twist--' + tw + '"><strong>' + esc((t.twistNames || {})[tw] || tw) + '</strong> ' + esc((t.twistDescs || {})[tw] || "") + '</p>';
  };
  // What makes this opponent different: the boss's signature shot, or the habit of the current world.
  Duel.prototype._habitHtml = function () {
    if (this.daily || this.drill || this._isSimple()) return "";
    var t = this.t, opp = this._opp(), hb = worldHabit(this._lv());
    if (opp.sig) return '<p class="kr-duel-twist kr-duel-twist--habit"><strong>' + esc(t.bossSigName || "Signature shot") + '</strong> ' + esc(t.bossSigHow || "When a \"!\" lights up over Captain Kitchen, a deep lob is coming. Step back.") + '</p>';
    // The answer to this opponent's style (v74), then the world's habit.
    var st = opp.style && t.styleTips ? '<p class="kr-duel-twist kr-duel-twist--habit"><strong>' + esc(t.styleBeat || "How to beat it") + '</strong> ' + esc(t.styleTips[opp.style] || "") + '</p>' : "";
    if (!hb) return st;
    return st + '<p class="kr-duel-twist kr-duel-twist--habit"><strong>' + esc((t.habitNames || {})[hb] || hb) + '</strong> ' + esc((t.habitDescs || {})[hb] || "") + '</p>';
  };
  Duel.prototype._assistHtml = function () {
    var t = this.t, on = !!this.save.assist;
    if (!this._assistHere()) return '<p class="kr-muted kr-duel-assist-note">' + esc(t.assistLevel1 || "Placement help is for level 1. From level 2 you move to the ball yourself.") + '</p>';
    return '<div class="kr-duel-assist"><button class="kr-duel-switch" role="switch" aria-checked="' + on + '" data-duel="assist">' +
      '<span class="kr-duel-switch-label">' + esc(t.assistLabel || "Placement help") + '</span>' +
      '<span class="kr-duel-switch-track" aria-hidden="true"><span class="kr-duel-switch-thumb"></span></span></button>' +
      '<p class="kr-muted kr-duel-assist-note">' + esc(on ? (t.assistOn || "Your player walks to the ball by itself. Move yourself whenever you like.") : (t.assistOff || "Turn on to let your player walk to the ball by itself.")) + '</p></div>';
  };
  Duel.prototype._levelInfo = function (n) {
    var keepL = this.level, keepD = this.daily;
    this.daily = null; this.level = n < this.stage ? n : null;
    var info = { n: n, opp: this._opp(), court: AUTO[n % AUTO.length], fmt: this._fmt(), twist: this._twist(), world: this._world(), boss: !!LADDER[n % LADDER.length].boss };
    this.level = keepL; this.daily = keepD;
    return info;
  };
  function starIcons(n) {
    var h = "";
    for (var i = 0; i < 3; i++) h += '<span class="kr-duel-star' + (i < n ? " kr-duel-star--on" : "") + '">\u2605</span>';
    return h;
  }
  Duel.prototype._levelsHtml = function () {
    var t = this.t, st = this.save.stars || {}, cur = this.stage, L = LADDER.length, total = 0;
    Object.keys(st).forEach(function (k) { total += st[k]; });
    var pick = this.levelPick != null && this.levelPick <= cur ? this.levelPick : this._lv();
    var lastWorld = Math.floor(cur / L) + 2, html = '<p class="kr-duel-levels-total">' + esc((t.starsTotal || "{n} stars collected").replace("{n}", total)) + '</p>';
    for (var w = 1; w <= lastWorld; w++) {
      html += '<section class="kr-duel-world' + ((w - 1) * L > cur ? " kr-duel-world--locked" : "") + '"><h3 class="kr-duel-world-title">' +
        esc((t.worldLabel || "World {w}").replace("{w}", w)) + (w >= 2 ? ' <span class="kr-muted">' + esc(t.worldTwists || "with twists") + '</span>' : '') + '</h3><ol class="kr-duel-levels">';
      for (var i = 0; i < L; i++) {
        var n = (w - 1) * L + i, state = n < cur ? "done" : n === cur ? "current" : "locked", s = st[n] || 0, boss = !!LADDER[i].boss;
        var lab = (t.levelLabel || "Level {n}").replace("{n}", n + 1) + ", " + (state === "locked" ? (t.levelLocked || "locked") : state === "current" ? (t.levelNext || "next to play") : (t.starsLine || "{n} of 3 stars").replace("{n}", s));
        html += '<li><button class="kr-duel-level kr-duel-level--' + state + (boss ? " kr-duel-level--boss" : "") + (n === pick ? " kr-duel-level--pick" : "") +
          '" data-duel="lvl-' + n + '"' + (state === "locked" ? " disabled" : "") + ' aria-pressed="' + (n === pick) + '" aria-label="' + esc(lab) + '">' +
          '<span class="kr-duel-level-n" aria-hidden="true">' + (boss ? "\u265b" : n + 1) + '</span>' +
          '<span class="kr-duel-level-stars" aria-hidden="true">' + (state === "done" ? starIcons(s) : "") + '</span></button></li>';
      }
      html += '</ol></section>';
    }
    var I = this._levelInfo(pick), best = st[pick] || 0, again = pick < cur;
    html += '<div class="kr-duel-level-card"><p class="kr-duel-kicker">' + esc((t.worldLabel || "World {w}").replace("{w}", I.world) + " \u00b7 " + (t.levelLabel || "Level {n}").replace("{n}", pick + 1)) + '</p>' +
      '<h3 class="kr-duel-level-opp">' + esc(I.opp.name) + (I.boss ? ' <span class="kr-duel-level-boss">' + esc(t.bossLabel || "FINAL BOSS") + '</span>' : '') + '</h3>' +
      '<p class="kr-muted">' + esc(((t.venues || {})[I.court] || I.court) + " \u00b7 " + (t.fmtShort || "First to {n}").replace("{n}", I.fmt.to)) + '</p>' +
      this._twistHtml(I.twist) +
      (again ? '<p class="kr-duel-level-best"><span class="kr-duel-level-stars" aria-hidden="true">' + starIcons(best) + '</span> ' + esc((t.starsBest || "Best: {n} of 3 stars").replace("{n}", best)) + '</p>' : '') +
      '<p class="kr-muted kr-duel-stars-rule">' + esc((t.starsRule || "3 stars: win and hold them to {n} points or fewer. 2 stars: win by 3 or more. 1 star: win.").replace("{n}", Math.floor(I.fmt.to * 0.35))) + '</p>' +
      '<button class="kr-btn kr-btn--secondary" data-duel="lvl-play">' + esc((again ? (t.levelReplay || "Replay level {n}") : (t.levelPlay || "Play level {n}")).replace("{n}", pick + 1)) + '</button>' +
      (again ? '<p class="kr-muted">' + esc(t.replayNote || "A replay pays half the Dink Tokens, plus 5 per new star.") + '</p>' : '') + '</div>';
    return html;
  };
  // Result stars on the victory splash; each pops in after the last (static under reduced motion, see CSS).
  Duel.prototype._splashStarsHtml = function () {
    var n = this._lastStars || 0, t = this.t, h = "";
    for (var i = 0; i < 3; i++) h += '<span class="kr-duel-sstar' + (i < n ? " kr-duel-sstar--on" : "") + '" style="--i:' + i + '" aria-hidden="true">\u2605</span>';
    return '<span class="kr-duel-sstars" role="img" aria-label="' + esc((t.starsLine || "{n} of 3 stars").replace("{n}", n)) + '">' + h + '</span>' +
      (this._newStars ? '<span class="kr-duel-sstars-new">' + esc((t.starsNew || "+{n} new star(s)").replace("{n}", this._newStars)) + '</span>' : '');
  };

  // Progress block of the match menu: last results, record, goal for the next match, opponents beaten.
  Duel.prototype._goalHtml = function (result) {
    var t = this.t, opp = this._opp(), sc = this._lastScore, goal;
    if (result && this._lastDailyIdx != null && sc) goal = (t.dailyGoal || "Daily Duel: {you}–{them} vs {name}. Back tomorrow!").replace("{you}", sc[0]).replace("{them}", sc[1]).replace("{name}", LADDER[this._lastDailyIdx].name);
    else if (result === "lose" && sc) goal = (t.goalLose || "Lost {you}–{them}. Beat {name} to move up.").replace("{you}", sc[0]).replace("{them}", sc[1]).replace("{name}", opp.name);
    else if (result === "win") goal = (t.goalNext || "Next: beat {name}").replace("{name}", opp.name);
    else goal = (t.goalFirst || "Beat {name} to move up the ladder.").replace("{name}", opp.name);
    return '<p class="kr-duel-goal">' + esc(goal) + '</p>';
  };

  // Progress tab: recent results, record, win rate from the local playtest log, and the export button.
  Duel.prototype._progressHtml = function () {
    var t = this.t, sv = this.save, h = sv.history || [], wl = String(t.winLetter || "W"), ll = String(t.loseLetter || "L"), out = "", self = this;
    out += '<p class="kr-muted">' + esc((t.endingsLine || "Endings unlocked: {n}/{m}").replace("{n}", Object.keys(sv.endings || {}).length).replace("{m}", PLAYERS.length)) + '</p>';
    var mastered = PLAYERS.filter(function (p) { return (sv.mastery || {})[p.id]; });
    if (mastered.length) out += '<p class="kr-muted">' + mastered.map(function (p) {
      return esc((t.masteryLine || "{name}: {n} wins").replace("{name}", self._pname(p)).replace("{n}", sv.mastery[p.id])) + (self._mastery(p) ? " " + "\u2605".repeat(self._mastery(p)) : "");
    }).join(" \u00b7 ") + '</p>';
    if (h.length) {
      out += '<div class="kr-duel-recent" role="list" aria-label="' + esc(t.recent || "Last matches") + '">' + h.slice(-5).map(function (e) {
        var w = e.you > e.them;
        return '<span role="listitem" class="kr-duel-dot kr-duel-dot--' + (w ? "w" : "l") + '" title="' + e.you + '–' + e.them + '">' + esc(w ? wl : ll) + '</span>';
      }).join("") + '</div>';
      out += '<p class="kr-muted">' + esc((t.record || "Wins {w} · Best margin +{m}").replace("{w}", Number(sv.wins) || 0).replace("{m}", sv.bestMargin || 0)) + '</p>';
    }
    var log = readStats();
    if (log.length) {
      var wins = log.filter(function (e) { return e.you > e.them; }).length, avg = Math.round(log.reduce(function (a, e) { return a + (Number(e.sec) || 0); }, 0) / log.length);
      out += '<p class="kr-muted">' + esc((t.winRate || "Win rate {p}% over {n} matches · avg {m}").replace("{p}", Math.round(100 * wins / log.length)).replace("{n}", log.length).replace("{m}", Math.floor(avg / 60) + ":" + (avg % 60 < 10 ? "0" : "") + (avg % 60))) + '</p>';
    } else out += '<p class="kr-muted">' + esc(t.noProgress || "Play a match to see your progress here.") + '</p>';
    out += '<button class="kr-btn kr-btn--secondary" data-duel="export">' + esc(t.exportBtn || "Copy my playtest data") + '</button>';
    return '<div class="kr-duel-stats">' + out + '</div>';
  };

  // Players tab: opponents beaten (a trophy shelf) and the character's super power.
  Duel.prototype._collectionHtml = function () {
    var t = this.t, sv = this.save;
    return '<div class="kr-duel-chips" aria-label="' + esc(t.collection || "Opponents beaten") + '">' + LADDER.map(function (o, i) {
      return (sv.beaten && sv.beaten[i]) ? '<span class="kr-duel-chip kr-duel-chip--on">\u2713 ' + esc(o.name) + '</span>' : '<span class="kr-duel-chip">?</span>';
    }).join("") + '</div>' + this._powerLine() + this._simpleNote();
  };
  // Strengths and supers belong to the old match engine: say so wherever they are shown while Singles is selected.
  Duel.prototype._simpleNote = function () {
    return this._isSimple() ? '<p class="kr-muted kr-duel-nosimple">' + esc(this.t.powerNotSimple || "Strength and super: not active in Singles yet.") + '</p>' : "";
  };

  Duel.prototype._openTrainingPanel = function (html, focusAction) {
    this._clearScreenTimers();
    this.phase = "menu";
    this.panelEl.innerHTML = '<div class="kr-duel-card kr-duel-training">' + html + '</div>';
    this._panelOn();
    this.scoreEl.textContent = "";
    var target = focusAction && this.panelEl.querySelector('[data-duel="' + focusAction + '"]:enabled');
    (target || this.panelEl.querySelector("h2")).focus();
    if (!focusAction) this.panelEl.scrollTop = 0;
  };

  Duel.prototype._showPractice = function () {
    var t = this.t, sv = this.save;
    var names = t.drillNames || {}, goals = t.drillGoals || {}, levels = t.difficultyLevels || {};
    var html = '<h2 class="kr-duel-name" tabindex="-1">' + esc(t.practiceTitle || "Drills") + '</h2>';
    html += Object.keys(DRILLS).map(function (id) {
      var drill = DRILLS[id], best = sv.drillBests[id];
      var progress = (t.drillBest || "Best: {n}/{total}").replace("{n}", best).replace("{total}", DRILL_BALLS);
      var reward = best >= drill.goal ? (t.drillClaimed || "Reward earned") :
        (t.drillReward || "{n} tokens at {goal}/{total}").replace("{n}", drill.reward).replace("{goal}", drill.goal).replace("{total}", DRILL_BALLS);
      return '<article><strong>' + esc(names[id] || id) + '</strong><p>' + esc((levels[drill.difficulty] || drill.difficulty) + " · " + (goals[id] || "")) +
        '</p><p>' + esc(progress + " · " + reward) + '</p><button class="kr-btn kr-btn--secondary" data-duel="drill-' + id + '">' +
        esc(t.drillStart || "Practise") + '<span class="sr-only"> ' + esc(names[id] || id) + '</span></button></article>';
    }).join("");
    this._openTrainingPanel(html + '<button class="kr-btn kr-btn--ghost" data-duel="practice-back">' + esc(t.resultMenu || "Duel menu") + '</button>');
  };

  Duel.prototype._showShop = function (focusAction) {
    var t = this.t, sv = this.save, self = this;
    var html = '<h2 class="kr-duel-name" tabindex="-1">' + esc(t.shopTitle || "Power shop") + '</h2>' +
      '<p class="kr-duel-coins">' + esc((t.coins || "Dink Tokens: {n}").replace("{n}", sv.coins)) + '</p>' +
      '<p>' + esc(t.shopRule || "Equip one alternative super for classic Duel.") + '</p>' +
      '<button class="kr-btn kr-btn--secondary" data-duel="shop-native" aria-pressed="' + (!sv.shopPower) + '">' + esc(t.shopNative || "Character super") + '</button>';
    html += Object.keys(POWER_SHOP).map(function (id) {
      var cost = POWER_SHOP[id], owned = sv.powerLicenses[id], active = id === sv.shopPower;
      var afford = sv.coins >= cost;
      var label = active ? (t.playerEquipped || "Equipped") : owned ? (t.playerEquip || "Equip") :
        (afford ? (t.playerBuy || "Buy for {n} Dink Tokens") : (t.playerMissing || "Need {n} more Dink Tokens"))
          .replace("{n}", afford ? cost : cost - sv.coins);
      return '<article><strong>' + esc(self._powerName(id)) + '</strong><p>' + esc((t.powerDescs || [])[POWERS.indexOf(id)] || "") +
        '</p><button class="kr-btn kr-btn--secondary" data-duel="shop-power-' + id + '" aria-pressed="' + active + '"' +
        (!owned && sv.coins < cost ? ' disabled' : '') + '>' + esc(label) + '<span class="sr-only"> ' + esc(self._powerName(id)) + '</span></button>' +
        '<button class="kr-btn kr-btn--ghost" data-duel="trial-' + id + '">' + esc(t.shopTry || "Try") +
        '<span class="sr-only"> ' + esc(self._powerName(id)) + '</span></button></article>';
    }).join("");
    this._openTrainingPanel(html + '<button class="kr-btn kr-btn--ghost" data-duel="shop-back">' + esc(t.resultMenu || "Duel menu") + '</button>', focusAction);
  };

  Duel.prototype._chooseShopPower = function (id) {
    if (!Object.prototype.hasOwnProperty.call(POWER_SHOP, id)) return;
    var sv = this.save, cost = POWER_SHOP[id];
    if (!sv.powerLicenses[id]) {
      if (sv.coins < cost) return;
      sv.coins -= cost;
      sv.powerLicenses[id] = true;
    }
    sv.shopPower = id;
    writeSave(sv);
    this._showShop("shop-power-" + id);
  };

  Duel.prototype._matchAdvice = function () {
    var map = { net: "deep", out: "angle", twoBounce: "deep", kitchen: "soft", serveShort: "deep", serveBox: "angle", winner: "deep" };
    var counts = {}, best = 0, reason = this._lastFault;
    ((this._m && this._m.pts) || []).forEach(function (point) {
      var code = point.slice(2);
      if (point.slice(0, 2) !== "1:" || !map[code]) return;
      counts[code] = (counts[code] || 0) + 1;
      if (counts[code] > best) { best = counts[code]; reason = code; }
    });
    return { reason: reason, drill: map[reason] || "deep" };
  };

  Duel.prototype._startDrill = function (id, trialPower) {
    this.daily = null;
    this.drill = { id: id, attempts: 0, hits: 0, trialPower: trialPower || "", style: id === "soft" ? "touch" : "" };
    if (!trialPower) this._track("drill-start");
    this._startMatch();
  };

  Duel.prototype._syncShotStyle = function () {
    var el = this.shotStyleEl;
    el.hidden = !this.drill || !this.drill.style;
    if (!el.hidden) {
      var styles = this.t.drillShotStyles || { touch: "Touch", drive: "Drive" };
      el.textContent = (this.t.drillShotStyle || "Shot: {name}").replace("{name}", styles[this.drill.style]);
      el.setAttribute("aria-label", (this.t.drillShotSwitch || "{name}. Switch shot type.").replace("{name}", styles[this.drill.style]));
    }
  };

  Duel.prototype._drillTarget = function () {
    var cfg = DRILLS[this.drill.id];
    var attempt = this.phase === "point" ? this.drill.attempts - 1 : this.drill.attempts;
    var center = this.drill.id === "angle" ? (attempt % 2 ? 6 : -6) : 0;
    return { left: center - cfg.halfWidth, right: center + cfg.halfWidth, near: cfg.y[0], far: cfg.y[1] };
  };

  Duel.prototype._drawDrillTarget = function (g) {
    var target = this._drillTarget(), self = this;
    var corners = [[target.left, target.near], [target.left, target.far], [target.right, target.far], [target.right, target.near]];
    g.save();
    g.beginPath();
    corners.forEach(function (corner, i) {
      var p = self._project(corner[0], corner[1], 0);
      if (i) g.lineTo(p.x, p.y);
      else g.moveTo(p.x, p.y);
    });
    g.closePath();
    g.fillStyle = "rgba(255,214,10,0.34)"; g.fill();
    g.strokeStyle = "#ffdf65"; g.lineWidth = 2.5; g.stroke();
    g.restore();
  };

  Duel.prototype._drawDrillBounce = function (g) {
    var mark = this.drill.mark;
    if (!mark) return;
    var p = this._project(mark.x, mark.y, 0);
    g.save();
    g.fillStyle = mark.hit ? "#d9ff78" : "#ff9d79";
    g.strokeStyle = "#121b2a"; g.lineWidth = 2;
    g.beginPath(); g.ellipse(p.x, p.y, 8, 5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();
  };

  Duel.prototype._drillAttempt = function (hit, reason) {
    if (this.phase !== "rally") return;
    if (this.ball) this.ball.live = false;
    this.phase = "point";
    this.phaseAt = this.now;
    this.drill.attempts += 1;
    if (hit) this.drill.hits += 1;
    this._updateScore();
    var miss = (this.t.drillMissReasons || {})[reason] || (this.t.drillMiss || "Target missed");
    this._banner(hit ? (this.t.drillHit || "Target hit!") : miss, 1300, hit ? "good" : "bad");
    this._sound(hit ? "milestone" : "fault");
  };

  Duel.prototype._finishDrill = function () {
    var round = this.drill, cfg = DRILLS[round.id], sv = this.save, t = this.t;
    var previous = sv.drillBests[round.id];
    var earn = 0;
    if (!round.trialPower) {
      this._track("drill-complete");
      if (previous < cfg.goal && round.hits >= cfg.goal) earn = cfg.reward;
      sv.drillBests[round.id] = Math.max(previous, round.hits);
      sv.coins = clamp(sv.coins + earn, 0, 999999);
      writeSave(sv);
    }
    this.drill = null;
    this.power = null;
    this._syncShotStyle();
    this._banner("", 0);
    var result = (t.drillResult || "Targets hit: {n}/{total}").replace("{n}", round.hits).replace("{total}", DRILL_BALLS);
    var best = (t.drillPrevious || "Previous best: {n}/{total}").replace("{n}", previous).replace("{total}", DRILL_BALLS);
    var title = round.trialPower ? this._powerName(round.trialPower) : (t.drillNames || {})[round.id] || (t.practiceTitle || "Drills");
    var retry = round.trialPower ? "trial-" + round.trialPower : "drill-" + round.id;
    this._openTrainingPanel('<h2 class="kr-duel-name" tabindex="-1">' + esc(title) + '</h2>' + '<p>' + esc(result) + '</p>' +
      (!round.trialPower && previous ? '<p class="kr-muted">' + esc(best) + '</p>' : '') +
      (earn ? '<p class="kr-duel-coins">' + esc((t.earned || "+{n} Dink Tokens").replace("{n}", earn)) + '</p>' : '') +
      (this.drillReturn ? '<button class="kr-btn kr-btn--primary" data-duel="drill-rematch">' + esc(t.retry || "Rematch") + '</button>' : '') +
      '<button class="kr-btn ' + (this.drillReturn ? 'kr-btn--secondary' : 'kr-btn--primary') + '" data-duel="' + retry + '">' + esc(t.drillAgain || "Try again") + '</button>' +
      '<button class="kr-btn kr-btn--secondary" data-duel="practice">' + esc(t.practiceTitle || "Drills") + '</button>' +
      '<button class="kr-btn kr-btn--ghost" data-duel="' + (round.trialPower ? 'review-power-' + round.trialPower : 'shop') + '">' +
        esc(round.trialPower ? (t.shopBack || "Back to this power") : (t.shopTitle || "Power shop")) + '</button>');
  };

  Duel.prototype._logMatch = function (won, s, isDaily) {
    var m = this._m || {}, all = readStats();
    all.push({ day: new Date().toISOString().slice(0, 10), v: String((window.KR_CONFIG && window.KR_CONFIG.version) || ""), stage: this._lv(), world: this._world(), opp: this._opp().enName || this._opp().name,
      twist: this._twist(), assist: !!this.save.assist, specials: m.specials || 0, spins: m.spins || 0,
      mode: isDaily ? "daily" : this.mode, you: s[0], them: s[1], sec: Math.round((Date.now() - (m.t0 || Date.now())) / 1000), maxRally: m.maxRally || 0, caps: m.caps || 0,
      powers: m.powers || 0, player: this._player().id, court: this._venueId(), src: (window.KR_Analytics && window.KR_Analytics.getSrc()) || "", pts: (m.pts || []).slice(0, 40) });
    writeStats(all.slice(-STATS_MAX));
  };

  Duel.prototype._exportData = function () {
    return JSON.stringify({ app: "kitchen-rush-duel", version: String((window.KR_CONFIG && window.KR_CONFIG.version) || ""), exportedAt: new Date().toISOString(), coins: this.save.coins || 0, stage: this.stage, matches: readStats() });
  };

  Duel.prototype._export = function () {
    var t = this.t, btn = this.panelEl.querySelector('[data-duel="export"]'), self = this;
    function done(ok) { if (btn) { btn.textContent = ok ? (t.exportDone || "Copied!") : (t.exportFail || "Copy failed"); setTimeout(function () { if (btn && self.root) btn.textContent = t.exportBtn || "Copy my playtest data"; }, 1800); } }
    try { navigator.clipboard.writeText(this._exportData()).then(function () { done(true); }, function () { done(false); }); } catch (_) { done(false); }
  };

  // From level 2 there is no placement help, so a coach line says to move, until the player has returned a few balls there.
  Duel.prototype._moveTipOn = function () {
    return !this.daily && !this.drill && this.save.coached && this._lv() >= 1 && (this.save.moveHits || 0) < MOVE_TIP_HITS;
  };

  // From level 3, once the "move" line is done: a player who swipes a little to the side away from the opponent
  // won about 3 matches in 4 in simulation, against about 1 in 2 for one who taps down the middle, and the game never
  // said so. The line stops after 3 aimed returns.
  Duel.prototype._aimTipOn = function () {
    return !this.daily && !this.drill && this.save.coached && this._lv() >= 2 && !this._moveTipOn() && (this.save.aimHits || 0) < AIM_TIP_HITS;
  };

  // From level 3, once "make them run" is done: the combo line, until two finishers.
  Duel.prototype._comboOn = function () { return !this.daily && !this.drill && this._lv() >= COMBO_FROM; };
  Duel.prototype._comboTipOn = function () {
    return this._comboOn() && this.save.coached && !this._moveTipOn() && !this._aimTipOn() && (this.save.comboHits || 0) < COMBO_TIP_DONE;
  };

  // Tutorial coach: one short hint at a time during the first match.
  Duel.prototype._coachTick = function () {
    var el = this.coachEl; if (!el) return;
    var t = this.t, key = "", b = this.ball;
    if (this.phase !== "menu" && !this.daily && !this.drill && !this.save.coached) {
      if (this._guidedReturn && this.phase === "serve" && this._waitTouch) key = "coachStart";
      else if (this._guidedReturn && this.phase === "serve") key = "coachReturn";
      else if (this.phase === "serve" && this.server === this.human) key = "coachServe";
      else if (this.phase === "rally" && this.timeScale < 0.7) key = "coachAim";
      else if (this.phase === "rally" && b && b.live && !b.dead && b.lastHitTeam === 1) key = "coachMove";
      else if (this.phase === "rally" && b && b.lastHitTeam === 0) key = "coachNice";
    }
    if (!key && this._superShot && (this.save.superUsed || 0) < 4 && this.phase === "rally" && b && b.live && !b.dead && b.lastHitTeam === 1) key = "superArmed";
    if (!key && this._superReady() && (this.save.superUsed || 0) < 3 && this.phase === "rally" && b && b.live && !b.dead && b.lastHitTeam === 1) key = "superTip";
    if (!key && this._highTipOn() && this.phase === "rally" && this._highIncoming()) key = "highTip";
    if (!key && this._moveTipOn() && this.phase === "rally" && b && b.live && !b.dead && b.lastHitTeam === 1) key = "moveTip";
    if (!key && this._aimTipOn() && this.phase === "rally" && b && b.live && !b.dead && b.lastHitTeam === 1) key = "aimTip";
    if (!key && this._comboTipOn() && this.phase === "rally" && b && b.live && !b.dead && b.lastHitTeam === 1) key = "comboTip";
    // The first match keeps its own step-by-step coach; Rae's placement tips start from the second match.
    if (this.save.coached && this.phase === "rally" && b && b.live && !b.dead && b.lastHitTeam === 1 && this._placementGame() && !this._guidedReturn && !this._superShot) {
      if (this.human.armedBall === b.id) key = "aimLocked";
      else if (b.rush) key = "rushGap";
      else if (b.attack) key = "defendWide";
      else if (b.counter) key = "changeSide";
      else if (b.openSide) key = "playGap";
      else if (b.hits >= 1 && (b.lane != null || b.isServe)) key = "playWide";
    }
    if (this.phase === "rally" && this.now < this._shotFeedbackUntil && this._shotFeedback) key = this._shotFeedback;
    if (this.phase === "point" && this._ruleText) key = "rule";
    if (this.phase === "serve" && this._unlockText && this.score[0] + this.score[1] === 0 && !key) key = "unlock";
    if (this.phase === "rally" && this.now < (this._coachSuccessUntil || 0)) key = "coachFirstReturn";
    if (key === this._coachKey) return;
    this._coachKey = key;
    if (!key) { el.hidden = true; return; }
    el.textContent = key === "rule" ? this._ruleText : key === "unlock" ? this._unlockText : (t[key + (this._isTouch ? "Touch" : "Keys")] || t[key] || "");
    el.hidden = !el.textContent;
  };

  // ───────────────────────── Powers ─────────────────────────
  // The player you picked (Alex in the Daily Duel, so everyone plays on equal terms).
  Duel.prototype._player = function () {
    if (this.daily || this.drill) return DAILY_PLAYER;
    var id = this.save.player, sv = this.save;
    for (var i = 0; i < PLAYERS.length; i++) if (PLAYERS[i].id === id && (PLAYERS[i].cost === 0 || (sv.owned && sv.owned[id]))) return PLAYERS[i];
    return PLAYERS[0];
  };
  function playerName(p, lang) {
    var cfg = window.KR_CONFIG, fun = !!(cfg && cfg.duelNames === "fun");
    return (fun && ROSTER.fun[lang === "fr" ? "fr" : "en"][p.id]) || ROSTER.neutral[p.id] || p.id;
  }
  Duel.prototype._pname = function (p) { return playerName(p, this.lang); };
  // Look per edition. With duelNames "fun" a character may carry an "inspired" look (`lookFun`: hair style, hair colour, skin, and since v53
  // a light resemblance the players agreed to: strong hand, outfit colours (jerseyA/B, shorts, band), silhouette (build), cap or visor; no logos).
  // Traits it leaves out keep the generic value. Stats never change with the look.
  function playerLook(p, lang) {
    if (!p) return null;
    var l = lang === "fr" ? "fr" : "en", cfg = window.KR_CONFIG;
    var base = (p.look && p.look[l]) || null, fun = !!(cfg && cfg.duelNames === "fun") && p.lookFun && p.lookFun[l];
    return fun ? Object.assign({}, base || {}, fun) : base;   // missing traits (unverified) keep the generic value
  }
  Duel.prototype._plook = function (p) { return playerLook(p, this.lang); };
  // The colours a character is drawn in (its shirt can change with the inspired look).
  function playerPal(p, lang) { return Object.assign({}, p.pal, playerLook(p, lang) || {}); }
  Duel.prototype._pstat = function (k) { return (this._player().stats && this._player().stats[k]) || 1; };
  Duel.prototype._chargeMax = function () { return this._player().chargeNeed || CHARGE_MAX; };
  Duel.prototype._capDelay = function (s) { return s * (this._player().lucky ? 0.6 : 1); };

  Duel.prototype._playerHtml = function () {
    var t = this.t, sv = this.save, cur = this._player(), sk = t.playerSkill || {}, coins = sv.coins || 0;
    var pid = this.previewPlayer || cur.id, P = cur;
    PLAYERS.forEach(function (p) { if (p.id === pid) P = p; });
    var self = this, chips = PLAYERS.map(function (p) {
      var owned = p.cost === 0 || !!(sv.owned && sv.owned[p.id]), pp = playerPal(p, self.lang), a = pp.jerseyA || HUMAN_PAL.jerseyA, b = pp.jerseyB || HUMAN_PAL.jerseyB;
      return '<button class="kr-duel-chip' + (cur.id === p.id ? " kr-duel-chip--eq" : "") + (P.id === p.id ? " kr-duel-chip--pick" : "") + '" data-duel="pl-' + p.id + '" aria-pressed="' + (P.id === p.id ? "true" : "false") + '"><i class="kr-duel-swatch" style="background:linear-gradient(135deg,' + a + "," + b + ')"></i>' + esc(self._pname(p)) + (owned ? "" : " · " + p.cost) + "</button>";
    }).join("");
    var owned = P.cost === 0 || !!(sv.owned && sv.owned[P.id]), equipped = cur.id === P.id, afford = coins >= P.cost;
    var label = equipped ? (t.playerEquipped || "Equipped") : owned ? (t.playerEquip || "Equip") : afford ? (t.playerBuy || "Buy for {n} Dink Tokens").replace("{n}", P.cost) : (t.playerMissing || "Need {n} more Dink Tokens").replace("{n}", P.cost - coins);
    return '<p class="kr-duel-coins">' + esc((t.coins || "Dink Tokens: {n}").replace("{n}", coins)) + "</p>" +
      '<div class="kr-duel-venues" role="group" aria-label="' + esc(t.playerLabel || "My player") + '">' + chips + "</div>" +
      '<div class="kr-duel-detail"><canvas class="kr-duel-portrait" width="180" height="200" aria-hidden="true" data-portrait="' + P.id + '"></canvas><strong>' + esc(this._pname(P)) + '</strong><p class="kr-muted">' + esc(sk[P.id] || "") + '</p>' +
      '<button class="kr-btn kr-btn--secondary" data-duel="act-' + P.id + '"' + ((equipped || (!owned && !afford)) ? " disabled" : "") + ">" + esc(label) + "</button></div>";
  };

  // Front-view portraits: canvases with data-portrait="<player id>" (a character) or data-opp="1" (the current opponent).
  function paintPortrait(cv, pal, role, state) {
    if (!window.KR_CHARACTERS) return;
    var g = cv.getContext("2d"); if (!g) return;
    g.clearRect(0, 0, cv.width, cv.height);
    var up = state === "cheer";   // arms up: a little smaller and lower so the paddle stays in the frame
    // Fit the tallest body shapes too: the figure reaches about 14 x build height + 27 units above the hips.
    var y = cv.height * (up ? 0.8 : 0.75), top = 14 * ((pal.build && pal.build.h) || 1) + 27 + (up ? 12 : 0);
    var scale = Math.min(cv.width / (up ? 72 : 62), (y - cv.height * 0.03) / top);
    window.KR_CHARACTERS.draw(g, { x: cv.width * 0.45, y: y, scale: scale, now: 0, state: state || "idle", side: pal && pal.hand === "left" ? 1 : -1, facing: "front", role: role, palette: pal, lookX: 0 });
  }

  Duel.prototype._paintPortraits = function () {
    if (!this.panelEl) return;
    var self = this;
    this.panelEl.querySelectorAll("canvas[data-portrait], canvas[data-opp]").forEach(function (cv) {
      if (cv.hasAttribute("data-opp")) {
        var o = self._opp();
        paintPortrait(cv, Object.assign({}, o.pal, LOOKS[o.look % LOOKS.length]), "opponent");
      } else {
        var id = cv.getAttribute("data-portrait");
        var player = PLAYERS.find(function (p) { return p.id === id; }) || (id === DAILY_PLAYER.id ? DAILY_PLAYER : PLAYERS[0]);
        paintPortrait(cv, Object.assign({}, HUMAN_PAL, LOOKS[self.look], player.pal, self._plook(player) || {}, self._masteryPal(player)), "player", cv.getAttribute("data-pose") || "");
      }
    });
  };

  var castAnimated = false;
  function renderLandingCast(host, wording, lang) {
    if (!host) return;
    var locale = lang === "fr" ? Object.assign({}, wording.duel, wording.duelFr) : wording.duel || {};
    var skills = locale.castSkills || {};
    host.setAttribute("aria-label", locale.castLabel || "Duel players");
    host.innerHTML = PLAYERS.map(function (p) {
      return '<li><a href="#player-profile" class="kr-landing-player" style="--player-color:' + esc(playerPal(p, lang).jerseyB) + '" data-action="player-profile" data-player-id="' + esc(p.id) + '">' +
        '<canvas width="128" height="132" aria-hidden="true"></canvas><strong>' + esc(playerName(p, lang)) + '</strong>' +
        '<span>' + esc(skills[p.id] || "") + '</span></a></li>';
    }).join("");
    var canvases = host.querySelectorAll("canvas");
    PLAYERS.forEach(function (p, index) {
      paintPortrait(canvases[index], Object.assign({}, HUMAN_PAL, LOOKS[0], p.pal, playerLook(p, lang) || {}), "player");
    });
    if (castAnimated || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    castAnimated = true;
    var step = 0;
    var timer = setInterval(function () {
      if (!host.isConnected || step >= 4 || host.scrollLeft + host.clientWidth >= host.scrollWidth - 2) {
        clearInterval(timer);
        return;
      }
      step += 1;
      var card = host.children[step];
      host.scrollTo({ left: card.offsetLeft - host.children[0].offsetLeft, behavior: "smooth" });
    }, 850);
    ["pointerdown", "wheel", "focusin"].forEach(function (event) {
      host.addEventListener(event, function () { clearInterval(timer); }, { once: true });
    });
  }

  // Title screen picture: a court under evening lights with two players squaring up and the ball in the air,
  // so the first screen shows the game instead of a plain background. Drawn once (a still picture: nothing moves).
  function renderLandingHero(cv, lang) {
    if (!cv || !window.KR_CHARACTERS) return;
    var g = cv.getContext && cv.getContext("2d"); if (!g) return;
    var W = 480, H = 300, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // Sky: the page's night blue at the top, so the picture melts into the screen.
    var sky = g.createLinearGradient(0, 0, 0, H * 0.5);
    sky.addColorStop(0, "rgba(11,16,38,0)"); sky.addColorStop(1, "#1d3b78");
    g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.5);
    // Floodlights.
    [[W * 0.1, H * 0.06], [W * 0.9, H * 0.06]].forEach(function (l) {
      var lg = g.createRadialGradient(l[0], l[1], 2, l[0], l[1], W * 0.42);
      lg.addColorStop(0, "rgba(255,248,214,0.85)"); lg.addColorStop(0.12, "rgba(255,240,190,0.35)"); lg.addColorStop(1, "rgba(255,240,190,0)");
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      g.fillStyle = "#fff8d6"; g.beginPath(); g.arc(l[0], l[1], 5, 0, 7); g.fill();
    });
    // Crowd stand with coloured dots, then the green apron.
    var sy = H * 0.3, sh = H * 0.12, cols = ["#ff5d8f", "#ffd60a", "#3fd0ff", "#9af0c4", "#ffffff", "#ff8a3d", "#b28dff"], seed = 7;
    var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    g.fillStyle = "#16224d"; g.fillRect(0, sy - sh, W, sh);
    for (var r = 0; r < 3; r++) for (var x = 4 + (r % 2) * 4; x < W; x += 9) {
      g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.beginPath(); g.arc(x, sy - sh + 7 + r * 11 + rnd() * 2, 2.8, 0, 7); g.fill();
    }
    g.fillStyle = "#0b1026"; g.fillRect(0, sy - 3, W, 5);
    var gr = g.createLinearGradient(0, sy, 0, H); gr.addColorStop(0, "#2aa865"); gr.addColorStop(1, "#1d7a4c");
    g.fillStyle = gr; g.fillRect(0, sy, W, H - sy);
    // Court in perspective: far baseline at the top, near baseline below the picture.
    var yF = H * 0.36, yN = H * 1.28, hF = W * 0.2, hN = W * 0.62;
    var pt = function (u, t) { var k = Math.pow(t, 1.35), y = yF + (yN - yF) * k, hw = hF + (hN - hF) * k; return [W / 2 + u * hw, y]; };
    var quad = function (u0, t0, u1, t1, fill) {
      var a = pt(u0, t0), b = pt(u1, t0), c = pt(u1, t1), d = pt(u0, t1);
      g.fillStyle = fill; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill();
    };
    quad(-1.12, -0.04, 1.12, 1.1, "#2f6fd1");
    quad(-1, 0, 1, 1, "#3c82ec");
    quad(-1, 0.34, 1, 0.66, "#ff7a3d");
    g.strokeStyle = "#ffffff"; g.lineWidth = 2.4; g.lineJoin = "round";
    var line = function (u0, t0, u1, t1) { var a = pt(u0, t0), b = pt(u1, t1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
    line(-1, 0, 1, 0); line(-1, 0, -1, 1); line(1, 0, 1, 1); line(-1, 0.34, 1, 0.34); line(-1, 0.66, 1, 0.66);
    line(0, 0, 0, 0.34); line(0, 0.66, 0, 1);
    // Net with posts.
    var nl = pt(-1.1, 0.5), nr = pt(1.1, 0.5), nh = 18;
    g.fillStyle = "rgba(10,16,40,0.55)"; g.fillRect(nl[0], nl[1] - nh, nr[0] - nl[0], nh);
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 1;
    for (var nx = nl[0]; nx < nr[0]; nx += 7) { g.beginPath(); g.moveTo(nx, nl[1] - nh); g.lineTo(nx, nl[1]); g.stroke(); }
    g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.beginPath(); g.moveTo(nl[0], nl[1] - nh); g.lineTo(nr[0], nr[1] - nh); g.stroke();
    g.fillStyle = "#0b1026"; g.fillRect(nl[0] - 3, nl[1] - nh - 4, 5, nh + 6); g.fillRect(nr[0] - 2, nr[1] - nh - 4, 5, nh + 6);
    // Ball in flight between the two players, with a trail and an impact spark.
    var bx = W * 0.56, by = H * 0.33;
    for (var i = 7; i >= 1; i--) {
      g.fillStyle = "rgba(244,255,138," + (0.5 - i * 0.06).toFixed(2) + ")";
      g.beginPath(); g.arc(bx - i * 11, by + i * i * 1.6, 9 - i * 0.7, 0, 7); g.fill();
    }
    var bl = g.createRadialGradient(bx, by, 2, bx, by, 34); bl.addColorStop(0, "rgba(255,255,220,0.8)"); bl.addColorStop(1, "rgba(255,255,220,0)");
    g.fillStyle = bl; g.beginPath(); g.arc(bx, by, 34, 0, 7); g.fill();
    var bg = g.createRadialGradient(bx - 3, by - 3, 1, bx, by, 10); bg.addColorStop(0, "#fdffb8"); bg.addColorStop(0.6, "#e6ff2e"); bg.addColorStop(1, "#a6c400");
    g.fillStyle = bg; g.beginPath(); g.arc(bx, by, 10, 0, 7); g.fill(); g.strokeStyle = "#0b1026"; g.lineWidth = 1.6; g.stroke();
    // Two players, big and facing each other across the picture.
    var left = PLAYERS[0], right = PLAYERS[2] || PLAYERS[1];
    [[left, W * 0.2, 1, 0.7, "swingForehand", 0.35], [right, W * 0.8, -1, -0.7, "ready", null]].forEach(function (c) {
      var p = c[0]; if (!p) return;
      window.KR_CHARACTERS.draw(g, { x: c[1], y: H * 0.93, scale: 3.4, now: 0, state: c[4], swingT: c[5], side: c[2], facing: "front", role: "player",
        palette: Object.assign({}, HUMAN_PAL, LOOKS[0], p.pal, playerLook(p, lang) || {}), lookX: c[3] });
    });
  }
  function getPlayerProfile(id, wording, lang) {
    var p = PLAYERS.find(function (entry) { return entry.id === id; }) || PLAYERS[0];
    var locale = lang === "fr" ? Object.assign({}, wording.duel, wording.duelFr) : wording.duel || {};
    var powerIndex = POWERS.indexOf(p.sup);
    return {
      id: p.id,
      name: playerName(p, lang),
      skill: (locale.playerSkill || {})[p.id] || "",
      power: (locale.powerDescs || [])[powerIndex] || "",
      superName: ((locale.powerNames || [])[powerIndex]) || p.sup,
      superCard: (locale.superCards || [])[powerIndex] || "",
      slogan: (locale.playerSlogan || {})[p.id] || "",
      // Shown only when the drawn player is left-handed (Laura in the French edition); the hand is looks only.
      hand: (playerLook(p, lang) || {}).hand === "left" ? ((locale.playerHand || {})[p.id] || "") : "",
      palette: Object.assign({}, HUMAN_PAL, LOOKS[0], p.pal, playerLook(p, lang) || {})
    };
  }
  function paintProfilePortrait(canvas, id, lang) {
    if (!canvas) return;
    var p = PLAYERS.find(function (entry) { return entry.id === id; }) || PLAYERS[0];
    paintPortrait(canvas, Object.assign({}, HUMAN_PAL, LOOKS[0], p.pal, playerLook(p, lang) || {}), "player");
  }
  Duel.prototype._drawPortrait = Duel.prototype._paintPortraits;

  // ───────────────────────── Fighting-game screens: select, versus, victory ─────────────────────────
  Duel.prototype._clearScreenTimers = function () {
    if (this._versusT) { clearTimeout(this._versusT); this._versusT = 0; }
    if (this._splashT) { clearTimeout(this._splashT); this._splashT = 0; }
  };

  Duel.prototype._buyOrEquip = function (pid) {
    var sv = this.save, P = null;
    for (var i = 0; i < PLAYERS.length; i++) if (PLAYERS[i].id === pid) P = PLAYERS[i];
    if (!P) return;
    if (P.cost === 0 || sv.owned[pid]) sv.player = pid;
    else if ((sv.coins || 0) >= P.cost) { sv.coins -= P.cost; sv.owned[pid] = true; sv.player = pid; this._sound("milestone"); }
    this.previewPlayer = pid; writeSave(sv);
  };

  // ───────────────────────── Match format (the owner's "mixed" formula) ─────────────────────────
  // First guided match: first to 5. Daily and ladder steps 1-4: rally scoring to 7, win by 2. Steps 5-6: rally scoring to 11, win by 2.
  // Final boss, or every match when "Official match" is on: real side-out scoring to 11, win by 2 (only the serving side scores; doubles calls "0-0-2").
  Duel.prototype._fmt = function () {
    // Every match uses the official (side-out) scoring since v53: only the serving side scores. Shorter matches only lower the target.
    if (this.daily) return { id: "short", to: 7, by: 2, sideout: true };
    if (this._firstGame()) return { id: "first", to: 5, by: 1, sideout: true };
    var opp = LADDER[this._oppIdx()];
    if (this.save.official || opp.boss) return { id: "official", to: 11, by: 2, sideout: true };
    return this._oppIdx() >= 4 ? { id: "long", to: 11, by: 2, sideout: true } : { id: "short", to: 7, by: 2, sideout: true };
  };
  // The first guided match keeps its format and its easier opponent until it ends, even after the first return
  // marks the tutorial as done (before, it switched from "first to 5" to "7, win by 2" in the middle of the match).
  Duel.prototype._firstGame = function () {
    if (this.daily || this.drill) return false;
    return this._firstMatch === true || (!this.save.coached && this._lv() === 0);
  };
  Duel.prototype._fmtText = function () {
    var f = this._fmt(), t = this.t;
    if (f.id === "official") return t.fmtOfficial || "Official: to 11, win by 2, only the serving side scores.";
    return (f.by > 1 ? (t.fmtRally || "First to {n}, win by 2. Only the serving side scores.") : (t.fmtFirst || "First to {n}. Only the serving side scores.")).replace("{n}", f.to);
  };
  // Score call of official play: server's score, receiver's score, and the server number in doubles ("4-2-1").
  Duel.prototype._scoreCall = function () {
    if (this.drill || !this.score || this.phase === "menu" || !this._fmt().sideout) return "";
    var a = this.serverTeam || 0, s = this.score;
    return s[a] + "-" + s[1 - a] + (this.mode === "doubles" ? "-" + (this.serverNum || 1) : "");
  };
  Duel.prototype._officialHtml = function () {
    var t = this.t, on = !!this.save.official;
    return '<button class="kr-duel-opt kr-duel-official' + (on ? " kr-duel-opt--on" : "") + '" data-duel="official" aria-pressed="' + on + '">' + esc(t.officialToggle || "Official match: to 11, real scoring") + '</button>';
  };

  // ───────────────────────── Missions, streak, mastery, next unlock ─────────────────────────
  Duel.prototype._missions = function () {
    var key = dayKey(0), sv = this.save;
    if (!sv.missions || sv.missions.key !== key) sv.missions = { key: key, prog: {}, done: {} };
    return { state: sv.missions, list: missionsFor(key) };
  };
  Duel.prototype._mission = function (id, v, isMax) {
    // No mission progress in the drills or in the very first match (v77): the first match teaches the game, it does not pay a mission.
    if (this.drill || this._noMissions) return;
    var m = this._missions(), def = null;
    m.list.forEach(function (x) { if (x.id === id) def = x; });
    if (!def || m.state.done[id]) return;
    m.state.prog[id] = isMax ? Math.max(m.state.prog[id] || 0, v) : (m.state.prog[id] || 0) + v;
    if (m.state.prog[id] >= def.n) {
      m.state.done[id] = true;
      this.save.coins = clamp((Number(this.save.coins) || 0) + MISSION_REWARD, 0, 999999);
      writeSave(this.save);
      if (this.phase !== "menu") this._banner((this.t.missionDone || "Mission complete! +{n} Dink Tokens").replace("{n}", MISSION_REWARD), 1400, "good");
    }
  };
  Duel.prototype._missionsHtml = function () {
    var t = this.t, m = this._missions(), names = t.missionNames || {};
    return '<div class="kr-duel-missions"><p class="kr-duel-kicker">' + esc(t.missionsTitle || "Today's missions") + '</p><ul>' + m.list.map(function (x) {
      var done = !!m.state.done[x.id], p = Math.min(x.n, m.state.prog[x.id] || 0);
      return '<li class="' + (done ? "kr-duel-mission--done" : "") + '"><span>' + esc((names[x.id] || x.id).replace("{n}", x.n)) + '</span><b>' + (done ? "\u2713" : p + "/" + x.n) + '</b></li>';
    }).join("") + '</ul></div>';
  };
  // Coming back on consecutive days: +5 tokens per day of the streak (up to +35). One missed day a week is forgiven;
  // a longer gap only restarts the count.
  Duel.prototype._checkStreak = function () {
    var sv = this.save, today = dayKey(0), st = sv.streak;
    if (st && st.last === today) return;
    var n = 1, joker = (st && st.joker) || "";
    this._streakJoker = false;
    if (st && st.last === dayKey(-1)) n = st.n + 1;
    // One missed day is forgiven, at most once a week, so a single busy day does not wipe a long streak.
    else if (st && st.last === dayKey(-2) && (!joker || joker <= dayKey(-7))) { n = st.n + 1; joker = today; this._streakJoker = true; }
    sv.streak = { last: today, n: n };
    if (joker) sv.streak.joker = joker;
    this._streakBonus = n > 1 ? 5 * Math.min(n, 7) : 0;
    if (this._streakBonus) sv.coins = clamp((Number(sv.coins) || 0) + this._streakBonus, 0, 999999);
    writeSave(sv);
  };
  Duel.prototype._streakHtml = function () {
    var t = this.t, st = this.save.streak, out = "";
    if (this._streakBonus && st) out = '<p class="kr-duel-earn">' + esc((t.streakBonus || "Day {n} in a row! +{c} Dink Tokens").replace("{n}", st.n).replace("{c}", this._streakBonus)) + '</p>';
    else if (st && st.n > 1) out = '<p class="kr-muted">' + esc((t.streakLine || "Streak: {n} days").replace("{n}", st.n)) + '</p>';
    if (this._streakJoker && out) out += '<p class="kr-muted">' + esc(t.streakJoker || "You missed a day, and your streak kept going. That happens once a week.") + '</p>';
    this._streakBonus = 0; this._streakJoker = false;
    return out;
  };
  Duel.prototype._mastery = function (p) { var w = (this.save.mastery || {})[p.id] || 0; return w >= 10 ? 2 : w >= 3 ? 1 : 0; };
  Duel.prototype._masteryPal = function (p) {
    if (!p || !p.look) return {};
    var lv = this._mastery(p);
    return lv >= 2 ? { band: "#ffd60a", trim: "#ffd60a" } : lv >= 1 ? { band: "#ffd60a" } : {};
  };
  Duel.prototype._nextUnlockHtml = function () {
    var t = this.t, sv = this.save, coins = sv.coins || 0, next = null;
    PLAYERS.forEach(function (p) { if (p.cost > 0 && !(sv.owned && sv.owned[p.id]) && (!next || p.cost < next.cost)) next = p; });
    if (!next) return "";
    var txt = coins >= next.cost ? (t.nextUnlockReady || "You can unlock {name}!") : (t.nextUnlock || "{n} more Dink Tokens for {name}").replace("{n}", next.cost - coins);
    return '<p class="kr-duel-unlock">' + esc(txt.replace("{name}", this._pname(next))) + '</p>';
  };

  // A brand-new player (never picked a character, no level won yet) goes straight to the match: the player and court
  // choices, and the menu tabs, open after the first win.
  Duel.prototype._newcomer = function () {
    return !this.daily && !this.save.picked && this.stage < 1;
  };
  Duel.prototype._beginMatchSetup = function () {
    this.daily = null;
    this.drillReturn = false;
    this.previewPlayer = null;
    this.previewVenue = this._venueId();
    if (this._newcomer()) { this.matchSetup = false; this._showVersus(); return; }
    this.matchSetup = true;
    this._showSelect();
  };

  Duel.prototype._setupSteps = function (step) {
    var t = this.t;
    var labels = [t.setupStepPlayer || "Player", t.venueLabel || "Court", t.setupStepMatch || "Match"];
    return '<ol class="kr-duel-steps">' + labels.map(function (label, i) {
      return '<li' + (i === step ? ' aria-current="step"' : '') + '>' + esc(label) + '</li>';
    }).join("") + '</ol>';
  };

  // Character select: a roster of 6 tiles, a big preview with the super power, then Continue.
  Duel.prototype._showSelect = function (focusAction) {
    this._clearScreenTimers();
    this.phase = "menu";
    var t = this.t, sv = this.save, cur = this._player(), self = this, coins = sv.coins || 0, sk = t.playerSkill || {}, slogans = t.playerSlogan || {};
    var P = cur; PLAYERS.forEach(function (p) { if (p.id === (self.previewPlayer || cur.id)) P = p; });
    var tiles = PLAYERS.map(function (p) {
      var owned = p.cost === 0 || !!(sv.owned && sv.owned[p.id]), on = P.id === p.id;
      return '<button class="kr-duel-tile' + (on ? " kr-duel-tile--on" : "") + (owned ? "" : " kr-duel-tile--locked") + '" data-duel="sel-' + p.id + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        '<canvas width="70" height="78" aria-hidden="true" data-portrait="' + p.id + '"></canvas>' +
        '<span class="kr-duel-tile-name">' + esc(self._pname(p)) + '</span>' +
        '<span class="kr-duel-tile-sub">' + esc(cur.id === p.id ? "\u2605" : owned ? "" : "\uD83E\uDE99 " + p.cost) + '</span></button>';
    }).join("");
    var owned = P.cost === 0 || !!(sv.owned && sv.owned[P.id]), equipped = cur.id === P.id, afford = coins >= P.cost;
    var label = equipped ? (t.playerEquipped || "Equipped") : owned ? (t.playerEquip || "Equip") : afford ? (t.playerBuy || "Buy for {n} Dink Tokens").replace("{n}", P.cost) : (t.playerMissing || "Need {n} more Dink Tokens").replace("{n}", P.cost - coins);
    var pi = POWERS.indexOf(P.sup);
    // The card says, in plain words, what the player does better in a match and what the super does (its signature shot).
    // No weakness line: no player has a minus in the rules, so "normal speed" read as a weakness that was not one; the
    // hand is looks only, so it left the strength line and only a left-hander shows it (Caro, 2026-12-17, v75).
    // One idea per short line, readable in two seconds on a phone (Caro, 2026-12-16: the v65 card was too long). The test
    // "character cards stay short" holds every line to a phone-width limit.
    var hand = (this._plook(P) || {}).hand === "left" ? ((t.playerHand || {})[P.id] || "") : "";
    var sup = "⚡ " + (t.playerProfilePower || "Super") + " " + this._powerName(P.sup), supFx = (t.superCards || [])[pi] || "";
    this.panelEl.innerHTML =
      '<div class="kr-duel-card kr-duel-select" role="group" aria-label="' + esc(t.selectTitle || "Choose your player") + '">' +
      (this.matchSetup ? this._setupSteps(0) : '') +
      '<h2 class="kr-duel-name" tabindex="-1">' + esc(t.selectTitle || "Choose your player") + '</h2>' +
      '<p class="kr-duel-coins">' + esc((t.coins || "Dink Tokens: {n}").replace("{n}", coins)) + '</p>' +
      '<div class="kr-duel-hero" style="--duel-player-color:' + playerPal(P, this.lang).jerseyB + '"><canvas width="240" height="260" aria-hidden="true" data-portrait="' + P.id + '"></canvas><div class="kr-duel-hero-info">' +
      '<strong class="kr-duel-hero-name">' + esc(this._pname(P)) + '</strong>' +
      (hand ? '<p class="kr-duel-hand">' + esc(hand) + '</p>' : '') +
      '<p class="kr-duel-shirt-slogan">“' + esc(slogans[P.id] || "") + '”</p>' +
      '<p class="kr-duel-skill"><strong>' + esc(t.skillLabel || "Strength") + esc(t.labelSep || ":") + '</strong> ' + esc(sk[P.id] || "") + '</p>' +
      '<p class="kr-duel-super">' + esc(sup) + '</p>' + (supFx ? '<p class="kr-duel-super-effect">' + esc(supFx) + '</p>' : '') +
      this._simpleNote() +
      (this.matchSetup && equipped ? '<p class="kr-duel-equipped">' + esc(label) + '</p>' :
        '<button class="kr-btn kr-btn--secondary" data-duel="selact-' + P.id + '"' + ((equipped || (!owned && !afford)) ? " disabled" : "") + '>' + esc(label) + '</button>') + '</div></div>' +
      '<div class="kr-duel-roster" role="group" aria-label="' + esc(t.playerLabel || "My player") + '">' + tiles + '</div>' +
      (this.matchSetup && sv.shopPower ? this._powerLine() : '') +
      '<button class="kr-btn kr-btn--primary kr-duel-go" data-duel="selok"' + (this.matchSetup && !equipped ? ' disabled' : '') + '>' + esc(this.matchSetup ? (t.setupNextCourt || "Choose court") : (t.selectOk || "Continue")) + '</button>' +
      (this.matchSetup ? '<button class="kr-btn kr-btn--ghost" data-duel="setup-cancel">' + esc(t.home || "Back to menu") + '</button>' : '') + '</div>';
    this._panelOn();
    this.scoreEl.textContent = "";
    this._setupActors();
    this._paintPortraits();
    var target = focusAction && this.panelEl.querySelector('[data-duel="' + focusAction + '"]:enabled');
    target = target || this.panelEl.querySelector("h2");
    if (!focusAction) this.panelEl.scrollTop = 0;
    if (target) try { target.focus({ preventScroll: true }); } catch (_) { }
  };

  // Show the panel. Only a panel that was hidden gets the short "materialize" entrance, so
  // re-rendering inside an open panel (a tab, a tile) never flashes.
  Duel.prototype._panelOn = function () {
    var el = this.panelEl;
    if (!el.classList.contains("kr-duel-panel--on")) {
      el.classList.add("kr-duel-panel--enter");
      clearTimeout(this._enterTimer);
      this._enterTimer = setTimeout(function () { el.classList.remove("kr-duel-panel--enter"); }, 320);
    }
    el.classList.add("kr-duel-panel--on");
  };

  Duel.prototype._showCourtSelect = function (focusAction) {
    var t = this.t, self = this, names = t.venues || {}, moods = t.venueMoods || {}, selected = this.previewVenue;
    var cards = VENUE_ORDER.map(function (id) {
      var locked = self.stage < VENUES[id].unlock;
      var name = names[id] || id, C = VENUES[id].court;
      var note = locked ? (t.venueLocked || "Reach opponent {n} to unlock").replace("{n}", VENUES[id].unlock + 1) : (moods[id] || "");
      return '<button class="kr-duel-tile kr-duel-court-tile' + (selected === id ? ' kr-duel-tile--on' : '') + (locked ? ' kr-duel-tile--locked' : '') +
        '" style="--court-glow:' + (C.rim ? "rgb(" + C.rim + ")" : C.kitN) + '" data-duel="court-' + id + '" aria-pressed="' + (selected === id) + '"' + (locked ? ' disabled' : '') + '>' +
        '<canvas width="144" height="96" aria-hidden="true" data-court-preview="' + id + '"></canvas>' +
        (locked ? '<span class="kr-duel-tile-lock" aria-hidden="true">\uD83D\uDD12</span>' : '') +
        '<span class="kr-duel-tile-name">' + esc(name) + '</span>' +
        (note ? '<span class="kr-duel-tile-sub">' + esc(note) + '</span>' : '') + '</button>';
    }).join("");
    this.panelEl.innerHTML =
      '<div class="kr-duel-card kr-duel-select">' + this._setupSteps(1) +
      '<h2 class="kr-duel-name" tabindex="-1">' + esc(t.setupCourtTitle || "Choose a court") + '</h2>' +
      '<figure class="kr-duel-court-hero"><canvas width="480" height="240" aria-hidden="true" data-court-preview="' + selected + '"></canvas>' +
      '<figcaption><strong>' + esc(names[selected] || selected) + '</strong>' + (moods[selected] ? '<span>' + esc(moods[selected]) + '</span>' : '') + '</figcaption></figure>' +
      '<div class="kr-duel-roster kr-duel-court-roster" role="group" aria-label="' + esc(t.venueLabel || "Court") + '">' + cards + '</div>' +
      '<button class="kr-btn kr-btn--primary" data-duel="court-ok">' + esc(t.setupNextMatch || "See the matchup") + '</button>' +
      '<button class="kr-btn kr-btn--ghost" data-duel="setup-back">' + esc(t.setupBackPlayer || "Back to player selection") + '</button></div>';
    if (!focusAction) this.panelEl.scrollTop = 0;
    this.panelEl.querySelectorAll("[data-court-preview]").forEach(function (canvas) {
      self._paintCourtPreview(canvas, canvas.getAttribute("data-court-preview"));
    });
    var target = focusAction && this.panelEl.querySelector('[data-duel="' + focusAction + '"]');
    (target || this.panelEl.querySelector("h2")).focus();
  };

  // A court preview: the same painter as the match, with a landscape camera so the scenery shows,
  // then restored. Previews are cached per size, so the picker stays cheap.
  Duel.prototype._paintCourtPreview = function (canvas, id) {
    var g = canvas.getContext && canvas.getContext("2d");
    if (!g || !hasVenue(id)) return;
    this._previewCache = this._previewCache || {};
    var key = id + ":" + canvas.width + "x" + canvas.height, img = this._previewCache[key];
    if (!img) {
      var keep = { W: this.W, H: this.H, dpr: this.dpr, cam: this.cam, fit: this.fit, netScreenY: this.netScreenY, farScreenY: this.farScreenY };
      // Room above the court for the sky and scenery; the near baseline may run off the bottom edge.
      this._layout(canvas.width, canvas.height, 1, [canvas.height * 0.36, -canvas.height * 0.18]);
      img = this._previewCache[key] = this._drawBackground(id);
      this._drawNet(img.getContext("2d"));
      for (var k in keep) this[k] = keep[k];
    }
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  // "VS" screen before every match; a tap, Enter or Space skips it, otherwise it moves on by itself.
  Duel.prototype._showVersus = function () {
    this._clearScreenTimers();
    this.phase = "menu";
    var t = this.t, opp = this._opp(), self = this, mine = this._player();
    var court = (t.venues || {})[this._venueId()] || "";
    var reduced = false; try { reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (_) { }
    this.panelEl.innerHTML =
      '<div class="kr-duel-card kr-duel-versus-card">' + (this.daily || this._newcomer() ? '' : this._setupSteps(2)) + '<button class="kr-duel-versus" data-duel="versus-go">' +
      '<span class="kr-duel-vs-side kr-duel-vs-side--l"><canvas width="150" height="168" aria-hidden="true" data-portrait="' + mine.id + '"></canvas><strong>' + esc(this.daily ? (t.you || "YOU") : this._pname(mine)) + '</strong></span>' +
      '<span class="kr-duel-vs-mid" aria-hidden="true">' + esc(t.versusVs || "VS") + '</span>' +
      '<span class="kr-duel-vs-side kr-duel-vs-side--r"><canvas width="150" height="168" aria-hidden="true" data-opp="1"></canvas><strong>' + esc(opp.name) + '</strong></span>' +
      '<span class="kr-duel-vs-foot">' + esc((this.daily && friendLabel(t, this._friend)) || court + (this._twist() ? " \u00b7 " + ((t.twistNames || {})[this._twist()] || this._twist()) : "")) + '</span>' +
      '<span class="kr-btn kr-btn--primary kr-duel-vs-action">' + esc(t.start || "Start match") + '</span></button></div>';
    this._panelOn();
    this._setupActors();
    this._paintPortraits();
    this._sound("milestone");
    var b = this.panelEl.querySelector(".kr-duel-versus"); if (b) try { b.focus({ preventScroll: true }); } catch (_) { }
    this._versusT = setTimeout(function () { self._versusT = 0; if (self.root && self.phase === "menu") self._startMatch(); }, reduced ? 900 : 1900);
  };

  // Short victory (or defeat) splash after a match, then the menu.
  Duel.prototype._showSplash = function (result) {
    this._clearScreenTimers();
    var t = this.t, won = result === "win", sc = this._lastScore, daily = this._lastDailyIdx != null;
    var title = won ? (this._lastBoss ? (t.splashBoss || "BOSS DEFEATED!") : (t.splashWin || "VICTORY!")) : (t.splashLose || "Not this time");
    // "New best score" counts your own points only (it used to add both sides, so a 0-5 loss showed a record).
    var matchTotal = this._lastScore ? Number(this._lastScore[0] || 0) : 0;
    var previousBest = Number(this.save.bestPoints || 0);
    var isNewBest = matchTotal > 0 && matchTotal > previousBest;
    if (isNewBest) { this.save.bestPoints = matchTotal; writeSave(this.save); }
    var me = daily ? DAILY_PLAYER : this._player();
    var advice = !won && !daily ? this._matchAdvice() : null;
    var drill = advice ? advice.drill : "";
    var next = won ? (t.next || "Next opponent") : (t.retry || "Rematch");
    var note = won ? (t.nextRival || "Next: {name}").replace("{name}", this._opp().name) : (t.retryTips || {})[advice && advice.reason] || "";
    var unlocked = won && !daily && this._advanced && VENUE_ORDER.find(function (id) { return VENUES[id].unlock === this.stage; }, this);
    var canShare = daily && (this._lastDailyResult || this.save.daily || {}).key === dailyInfo().key;
    var comparison = daily && this._friend && friendLabel(t, this._friend, sc);
    this.panelEl.innerHTML =
      '<div class="kr-duel-card kr-duel-splash-card"><div class="kr-duel-splash kr-duel-splash--' + (won ? "win" : "lose") + '">' +
      '<span class="kr-duel-splash-title">' + esc(title) + '</span>' +
      '<span class="kr-duel-splash-score">' + (sc ? sc[0] + '\u2013' + sc[1] : "") + (this._lastEarn ? " \u00b7 " + esc((t.earned || "+{n} Dink Tokens").replace("{n}", this._lastEarn)) : "") + '</span>' +
      (won && !daily ? this._splashStarsHtml() : '') + (isNewBest ? '<p class="kr-duel-result-note kr-duel-new-record">' + esc(t.newRecord || "New best score!") + '</p>' : '') + '</div>' +
      (!daily && note ? '<p class="kr-duel-result-note">' + esc(note) + '</p>' : '') +
      (this._endingHtml()) +
      (unlocked ? '<p class="kr-duel-result-note">' + esc((t.courtUnlocked || "Court unlocked: {name}").replace("{name}", (t.venues || {})[unlocked] || unlocked)) + '</p>' : '') +
      (won && !daily ? this._nextUnlockHtml() : '') +
      (comparison ? '<p class="kr-duel-result-note" role="status">' + esc(comparison) + '</p>' : '') +
      (daily ? '<p class="kr-duel-result-note">' + esc(this._dailyResetLabel()) + '</p>' : '') +
      (comparison && canShare ? '<button class="kr-btn kr-btn--secondary" data-duel="daily">' + esc(t.friendRetry) + '</button>' : '') +
      (canShare ? '<button class="kr-btn kr-btn--primary" data-duel="share">' + esc(t.shareDaily || "Share the challenge") + '</button>' +
        '<button class="kr-btn kr-btn--secondary" data-duel="card">' + esc(t.saveImage || "Save image") + '</button>' : '') +
      (!daily ? '<button class="kr-btn kr-btn--primary" data-duel="splash-next">' + esc(next) + '</button>' : '') +
      (!won && !daily && !this.save.assist && this._assistHere() ? '<button class="kr-btn kr-btn--secondary" data-duel="assist-retry">' + esc(t.assistRetry || "Rematch with placement help") + '</button>' : '') +
      (!won && !daily && this._stuck() ? '<p class="kr-duel-result-note">' + esc(t.stuckNote || "Three tries on this level. Relaxed mode slows the opponent down; you can switch back any time in the menu.") + '</p>' +
        '<button class="kr-btn kr-btn--secondary" data-duel="relax-retry">' + esc(t.relaxRetry || "Rematch in Relaxed mode") + '</button>' : '') +
      (drill ? '<button class="kr-btn kr-btn--secondary" data-duel="splash-drill">' +
        esc((t.drillRecommended || "Practise: {name}").replace("{name}", (t.drillNames || {})[drill] || drill)) + '</button>' : '') +
      '<button class="kr-btn ' + (daily && !canShare ? 'kr-btn--primary' : 'kr-btn--ghost') + '" data-duel="splash-go">' +
      esc(t.resultMenu || "Duel menu") + '</button>' +
      '<canvas class="kr-duel-result-portrait" width="120" height="132" aria-hidden="true" data-portrait="' + me.id + '" data-pose="' + (won ? "cheer" : "slump") + '"></canvas></div>';
    this._panelOn();
    this._paintPortraits();
    if (won) this._animatePose(this.panelEl.querySelector(".kr-duel-result-portrait"), me);
    this._announce(title);
    this.panelEl.scrollTop = 0;
    this.panelEl.querySelector(".kr-btn--primary").focus({ preventScroll: true });
  };

  // Three losses in a row on the level just played (and not already in Relaxed mode): the result screen offers Relaxed mode.
  Duel.prototype._stuck = function () {
    if (this.save.difficulty === "relaxed") return false;
    var h = this.save.history || [], lv = this._lv(), n = 0;
    for (var i = h.length - 1; i >= 0 && n < STUCK_LOSSES; i--) {
      if (h[i].stage !== lv || h[i].you >= h[i].them) break;
      n++;
    }
    return n >= STUCK_LOSSES;
  };

  // Character ending, shown once on the result screen after the boss is beaten with that character.
  Duel.prototype._endingHtml = function () {
    var pid = this._pendingEnding; if (!pid) return "";
    this._pendingEnding = null;
    var t = this.t, P = PLAYERS.find(function (p) { return p.id === pid; }) || PLAYERS[0], name = this._pname(P);
    return '<div class="kr-duel-ending"><p class="kr-duel-kicker">' + esc((t.endingTitle || "{name}: the ending").replace("{name}", name)) + '</p>' +
      '<p class="kr-duel-ending-text">' + esc(((t.endings || {})[P.id] || "").replace(/\{name\}/g, name)) + '</p>' +
      '<p class="kr-muted">' + esc((t.endingsLine || "Endings unlocked: {n}/{m}").replace("{n}", Object.keys(this.save.endings || {}).length).replace("{m}", PLAYERS.length)) + '</p></div>';
  };

  // Victory pose: the character jumps for joy for a moment (skipped with reduced motion).
  Duel.prototype._animatePose = function (cv, P) {
    if (!cv || !P || !P.look || !window.KR_CHARACTERS || (this.fx && this.fx.reduced)) return;
    var g = cv.getContext("2d"); if (!g) return;
    var pal = Object.assign({}, HUMAN_PAL, LOOKS[this.look], P.pal, this._plook(P) || {}, this._masteryPal(P)), t0 = performance.now(), self = this;
    (function frame(now) {
      if (!cv.isConnected || !self.root || now - t0 > 2000) return;
      g.clearRect(0, 0, cv.width, cv.height);
      window.KR_CHARACTERS.draw(g, { x: cv.width * 0.45, y: cv.height * 0.8, scale: cv.width / 72, now: now, state: "cheer", side: 1, facing: "front", role: "player", palette: pal, lookX: 0 });
      requestAnimationFrame(frame);
    })(t0);
  };

  // Announcer: the browser's own voice, only when the player turned the sound on.
  Duel.prototype._announce = function (text) {
    try {
      if (!this.save.sound || !text || !window.speechSynthesis || typeof SpeechSynthesisUtterance !== "function") return;
      var u = new SpeechSynthesisUtterance(String(text)); u.lang = this.lang === "fr" ? "fr-FR" : "en-US"; u.rate = 1.05; u.pitch = 0.9;
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    } catch (_) { }
  };

  Duel.prototype._pw = function (key) {
    var p = this.power;
    if (!p || this.now >= p.until) return false;
    return key === "any" || p.key === key;
  };

  // The super power is the character's own (none in the Daily Duel).
  Duel.prototype._equippedKey = function () {
    if (this.daily) return "";
    if (this.drill) return this.drill.trialPower || "";
    return this.save.shopPower || this._player().sup || "";
  };

  Duel.prototype._powerName = function (key) { var i = POWERS.indexOf(key); return (this.t.powerNames || [])[i] || key; };

  Duel.prototype._powerLine = function () {
    var t = this.t, key = this._equippedKey();
    if (!key) return '<p class="kr-muted kr-duel-powerline">' + esc(t.powerNone || "Win points and catch capsules to charge your super power.") + '</p>';
    var i = POWERS.indexOf(key);
    return '<p class="kr-muted kr-duel-powerline">' + esc((t.powerEquip || "Power: {name} \u2014 {desc}").replace("{name}", this._powerName(key)).replace("{desc}", (t.powerDescs || [])[i] || "")) + '</p>';
  };

  // Double tap (or E, or the SUPER button) with a full gauge: the gauge is spent and the super is armed. The next decent
  // hit is the signature shot, and that shot is the whole super (v70: the 10 s power after it was dropped, the cards
  // could not explain both in two seconds). It stays armed through a point in between, so it is never lost.
  Duel.prototype._armSuper = function () {
    var key = this._equippedKey();
    if (!this._specialKind() || !this._superReady()) return;
    this.charge = 0; this._cleanHits = 0; this._superShot = true;
    this._sound("milestone");
    this._banner(this._powerName(key) + (this.lang === "fr" ? " !" : "!"), 900, "good");
    if (this.fx && this.human) { var p = this._project(this.human.x, this.human.y, 2); this.fx.ring(p.x, p.y, "#ffd60a", 60); }
  };

  Duel.prototype._superReady = function () {
    return !!this._equippedKey() && !this.daily && (this.phase === "serve" || this.phase === "rally") &&
      (this.charge || 0) >= this._chargeMax() && !this._pw("any") && !this._superShot;
  };
  // A double tap with a full gauge starts the super. The second tap is used up by the super: it never swings, so it is
  // never counted as a tap in the air, and the recovery the first tap may have started is forgiven. With the gauge not
  // full, taps work as always. Tapping cannot fill the gauge, so tapping at random gains nothing here.
  Duel.prototype._superTap = function () {
    var t = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000, last = this._lastTapAt == null ? -9 : this._lastTapAt;
    this._lastTapAt = t;
    if (t - last > DOUBLE_TAP || !this._superReady()) return false;
    this._lastTapAt = null;
    if (this.human) this.human.recoverUntil = 0;
    this._shotFeedback = "";
    this.save.superUsed = (this.save.superUsed || 0) + 1; writeSave(this.save);
    this._armSuper();
    return true;
  };
  // Adds energy. Returns true when this gain filled the gauge. Nothing fills it while the super runs (capsules excepted)
  // or in the Daily Duel.
  Duel.prototype._gainEnergy = function (n, always) {
    if (this.daily || (!always && (this._pw("any") || this._superShot))) return false;
    var max = this._chargeMax(), was = this.charge || 0;
    this.charge = Math.min(max, was + n);
    if (this.charge > was) this._specialPipAt = this.now;
    return was < max && this.charge >= max;
  };
  Duel.prototype._superFullCue = function () {
    if (!this._equippedKey()) return;
    this._sound("milestone");
    this._banner(this.t[this._isTouch ? "superFullTouch" : "superFullKeys"] || this.t.superFull || "Energy full: SUPER ready!", 1500, "good");
  };

  // Small HUD button: energy, ready (double tap, or tap the button, or E) or active countdown. Re-rendered only when the text changes.
  Duel.prototype._powerHud = function () {
    var el = this.powerEl; if (!el) return;
    var act = this._pw("any");
    if (this._wasPw && !act && this.fx && this.human) { var q = this._project(this.human.x, this.human.y, 0); this.fx.ring(q.x, q.y, "rgb(" + POWER_RGB[this._wasPw] + ")", 56, 520); }
    this._wasPw = act ? this.power.key : "";
    var key = this._equippedKey();
    if (!key || this.daily || this.phase === "menu") { if (this._phs !== "hide") { el.hidden = true; this._phs = "hide"; } return; }
    var t = this.t, name = this._powerName(key), state, txt;
    if (this._superShot) { state = "on"; txt = (t.powerArmed || "SUPER {name}: hit!").replace("{name}", name); }
    else if (this._pw("any")) { state = "on"; txt = (t.powerActive || "{name} {s}s").replace("{name}", name).replace("{s}", Math.max(1, Math.ceil(this.power.until - this.now))); }
    else if ((this.charge || 0) >= this._chargeMax()) { state = "ready"; txt = (t[this._isTouch ? "powerReadyTouch" : "powerReadyKeys"] || t.powerReady || "{name} READY").replace("{name}", name); }
    else { state = "charge"; txt = (t.powerCharge || "{name} {n}/{m}").replace("{name}", name).replace("{n}", this.charge || 0).replace("{m}", this._chargeMax()); }
    var sig = state + "|" + txt;
    if (sig === this._phs) return;
    this._phs = sig; el.style.setProperty("--pw", "rgb(" + POWER_RGB[key] + ")"); el.hidden = false; el.textContent = txt; el.disabled = state !== "ready";
    el.className = "kr-duel-power kr-duel-power--" + state;
  };

  Duel.prototype._dailyResetLabel = function () {
    var time = new Intl.DateTimeFormat(this.lang, { hour: "numeric", minute: "2-digit" }).format(dailyInfo().resetAt);
    return (this.t.dailyReset || "Next challenge at {time} (local time)").replace("{time}", time);
  };

  Duel.prototype._dailyHtml = function () {
    var t = this.t, di = dailyInfo(), d = this.save.daily;
    if (d && d.key === di.key) {
      var line = (t.dailyDone || "Daily Duel today: {you}\u2013{them} vs {name}").replace("{you}", d.you).replace("{them}", d.them).replace("{name}", LADDER[d.idx % LADDER.length].name);
      return '<p class="kr-muted kr-duel-daily-line">' + esc(line) + '</p>' +
        '<button class="kr-btn kr-btn--secondary kr-duel-share" data-duel="share">' + esc(t.shareDaily) + '</button>' +
        '<button class="kr-btn kr-btn--ghost" data-duel="card">' + esc(t.saveImage || "Save image") + '</button>';
    }
    return '<button class="kr-btn kr-btn--secondary kr-duel-daily" data-duel="daily">' + esc((t.dailyBtn || "Daily Duel \u00b7 vs {name}").replace("{name}", LADDER[di.idx].name)) + '</button>';
  };

  // Today's result as an image (Web Share with files when available) with a text fallback; no personal data.
  var SHARE_BONUS = 10;

  Duel.prototype._cardOpts = function () {
    var di = dailyInfo(), d = this.save.daily;
    if (this._lastDailyResult && this.panelEl.querySelector(".kr-duel-splash-card")) d = this._lastDailyResult;
    if (!d || d.key !== di.key) return null;
    var address = new URL(window.KR_CONFIG.identity.appUrl);
    return { lang: this.lang, you: d.you, them: d.them, name: LADDER[d.idx % LADDER.length].name, date: d.key, urlText: address.host + address.pathname };
  };

  Duel.prototype._shareReward = function () {
    var sv = this.save, day = dailyInfo().key, t = this.t;
    this._track("daily-share");
    if (sv.shareDay === day) return;
    sv.shareDay = day; sv.coins = clamp((Number(sv.coins) || 0) + SHARE_BONUS, 0, 999999); writeSave(sv);
    var btn = this.panelEl.querySelector('[data-duel="share"]'), self = this;
    if (btn) { btn.textContent = (t.shareBonus || "+{n} Dink Tokens for sharing!").replace("{n}", SHARE_BONUS); setTimeout(function () { if (btn && self.root) btn.textContent = t.shareDaily; }, 2200); }
  };

  Duel.prototype._share = function () {
    var o = this._cardOpts(); if (!o) return;
    var t = this.t, self = this;
    var link = dailyLink(o);
    var text = (t.shareText || "Dink Duel, Daily Duel {date}: {you}–{them} vs {name}").replace("{date}", o.date).replace("{you}", o.you).replace("{them}", o.them).replace("{name}", o.name) + "\n" + link;
    var btn = this.panelEl.querySelector('[data-duel="share"]');
    function done(ok) { if (btn) { btn.textContent = ok ? (t.copied || "Copied!") : (t.copyFailed || "Copy failed"); setTimeout(function () { if (btn && self.root) btn.textContent = t.shareDaily; }, 1600); } }
    function textFlow() {
      try {
        if (navigator.share) { navigator.share({ text: text }).then(function () { self._shareReward(); }, function () { }); return; }
        navigator.clipboard.writeText(text).then(function () { done(true); self._shareReward(); }, function () { done(false); });
      } catch (_) { done(false); }
    }
    if (window.KR_CARD && window.KR_CARD.share) {
      window.KR_CARD.share(o, text).then(function (r) { if (r === "shared") self._shareReward(); else if (r !== "cancelled") textFlow(); }, textFlow);
    } else textFlow();
  };

  Duel.prototype._saveCard = function () {
    var o = this._cardOpts(); if (!o || !window.KR_CARD) return;
    window.KR_CARD.download(o);
  };

  // ───────────────────────── Pause ─────────────────────────
  Duel.prototype._inMatch = function () {
    return !!this.root && (this.phase === "serve" || this.phase === "rally" || this.phase === "point");
  };

  Duel.prototype._pause = function () {
    if (this.paused || !this._inMatch()) return;
    var t = this.t;
    this.paused = true;
    this.keys = {}; this.joy = null; this.swipe = null;
    this.panelEl.innerHTML = '<div class="kr-duel-card kr-duel-pause" role="dialog" aria-modal="true" aria-labelledby="kr-duel-pause-title">' +
      '<h2 id="kr-duel-pause-title" tabindex="-1">' + esc(t.pauseTitle || "Paused") + '</h2>' +
      '<p>' + esc(this.drill ? (t.pauseTextDrill || "If you quit now, this drill ends here.") : (t.pauseText || "If you quit now, this match will not count.")) + '</p>' +
      '<button class="kr-btn kr-btn--primary" data-duel="unpause">' + esc(t.pauseResume || "Resume") + '</button>' +
      '<button class="kr-btn kr-btn--ghost" data-duel="quit-match">' + esc(t.pauseQuit || "Quit match") + '</button>' +
      '</div>';
    this._panelOn();
    var go = this.panelEl.querySelector('[data-duel="unpause"]');
    try { go.focus({ preventScroll: true }); } catch (_) { }
  };

  Duel.prototype._unpause = function () {
    if (!this.paused) return;
    this.paused = false;
    this.lastTs = 0;
    this.panelEl.classList.remove("kr-duel-panel--on");
    this.panelEl.innerHTML = "";
  };

  Duel.prototype._panelAction = function (a) {
    if (a === "fight") { this._startFight(); return; }
    if (a === "unpause") { this._unpause(); return; }
    if (a === "quit-match") { this.destroy(); return; }
    if (a === "exit") { this.destroy(); return; }
    if (a === "practice") { this._showPractice(); return; }
    if (a === "shop") { this._showShop(); return; }
    if (a.indexOf("review-power-") === 0) {
      var power = a.slice(13);
      if (Object.prototype.hasOwnProperty.call(POWER_SHOP, power)) this._showShop("trial-" + power);
      return;
    }
    if (a === "resume") { this.daily = null; this.drillReturn = false; this._showVersus(); return; }
    if (a === "practice-back") { this.drillReturn = false; this.tab = "play"; this._showMenu(this._lastResult, "practice"); return; }
    if (a === "shop-back") { this.drillReturn = false; this.tab = "play"; this._showMenu(this._lastResult, "shop"); return; }
    if (a === "shop-native") { this.save.shopPower = ""; writeSave(this.save); this._showShop(a); return; }
    if (a.indexOf("shop-power-") === 0) { this._chooseShopPower(a.slice(11)); return; }
    if (a === "splash-drill" && this._lastResult === "lose" && this._lastDailyIdx == null) {
      this.drillReturn = true;
      this._startDrill(this._matchAdvice().drill);
      return;
    }
    if (a === "drill-rematch" && this.drillReturn) {
      this.drillReturn = false;
      this._startMatch();
      return;
    }
    if (a.indexOf("trial-") === 0) {
      var trialId = a.slice(6);
      if (Object.prototype.hasOwnProperty.call(POWER_SHOP, trialId)) this._startDrill("deep", trialId);
      return;
    }
    if (a.indexOf("drill-") === 0) {
      var id = a.slice(6);
      if (Object.prototype.hasOwnProperty.call(DRILLS, id)) this._startDrill(id);
      return;
    }
    if (a.indexOf("pl-") === 0) { this.previewPlayer = a.slice(3); this._showMenu(this._lastResult, a); return; }
    if (a.indexOf("act-") === 0) { var pid = a.slice(4); this._buyOrEquip(pid); this._showMenu(this._lastResult, "pl-" + pid); return; }
    if (a.indexOf("sel-") === 0) {
      var previewId = a.slice(4);
      this.previewPlayer = previewId;
      if (this.matchSetup && (previewId === PLAYERS[0].id || this.save.owned[previewId])) {
        this._buyOrEquip(previewId);
        // Selecting an available player is the action: continue straight to the court step.
        this._showCourtSelect();
      } else {
        this._showSelect(a);
      }
      return;
    }
    if (a.indexOf("selact-") === 0) { var sid = a.slice(7); this._buyOrEquip(sid); this._showSelect("sel-" + sid); return; }
    if (a === "selok") {
      if (this.matchSetup && this.previewPlayer && this.previewPlayer !== this._player().id) return;
      this.save.picked = true;
      writeSave(this.save);
      if (this.matchSetup) this._showCourtSelect();
      else this._showMenu(this._lastResult, "select");
      return;
    }
    if (a.indexOf("difficulty-") === 0) {
      var difficulty = a.slice(11);
      if (!Object.prototype.hasOwnProperty.call(DIFFICULTIES, difficulty)) return;
      this.save.difficulty = difficulty; writeSave(this.save);
      if (this.matchSetup) this._showSelect(a);
      else this._showMenu(this._lastResult, a);
      return;
    }
    if (a === "setup-cancel") { this.matchSetup = false; this._showMenu(this._lastResult); return; }
    if (a === "setup-back") { this._showSelect(); return; }
    if (a === "court-ok") {
      this.save.venue = this.previewVenue;
      writeSave(this.save);
      this.matchSetup = false;
      this._showVersus();
      return;
    }
    if (a.indexOf("court-") === 0) {
      var courtId = a.slice(6);
      if (courtId === "auto" || (hasVenue(courtId) && this.stage >= VENUES[courtId].unlock)) {
        this.previewVenue = courtId;
        this._showCourtSelect(a);
      }
      return;
    }
    if (a === "select") { this.previewPlayer = null; this._showSelect(); return; }
    if (a === "versus-go") { this._clearScreenTimers(); this._startMatch(); return; }
    if (a === "splash-next") {
      if (this._lastDailyIdx != null) return;
      if (this._lastResult === "win") this._beginMatchSetup();
      else if (this._lastResult === "lose") this._startMatch();
      return;
    }
    if (a === "official") { this.save.official = !this.save.official; writeSave(this.save); this._showMenu(this._lastResult, a); return; }
    if (a === "splash-go") { this._clearScreenTimers(); this._showMenu(this._lastResult); return; }
    if (a === "tutorial") { this.save.coached = false; writeSave(this.save); this.tab = "play"; this._showMenu(this._lastResult); return; }
    if (a === "export") { this._export(); return; }
    if (a.indexOf("tab-") === 0) {
      var tb = a.slice(4);
      if (["play", "levels", "players", "courts", "progress"].indexOf(tb) < 0) return;
      this.tab = tb;
      this.panelEl.querySelectorAll("[data-tabpanel]").forEach(function (p) { p.hidden = p.getAttribute("data-tabpanel") !== tb; });
      this.panelEl.querySelectorAll(".kr-duel-tab").forEach(function (b) {
        var selected = b.getAttribute("data-duel") === "tab-" + tb;
        b.setAttribute("aria-selected", selected ? "true" : "false");
        b.tabIndex = selected ? 0 : -1;
      });
      return;
    }
    if (a.indexOf("venue-") === 0) {
      var vid = a.slice(6);
      if (vid === "auto" || (hasVenue(vid) && this.stage >= VENUES[vid].unlock)) { this.save.venue = vid; writeSave(this.save); this._bg = null; this.venueMsg = ""; }
      else if (hasVenue(vid)) this.venueMsg = (this.t.venueLocked || "Reach opponent {n} to unlock").replace("{n}", VENUES[vid].unlock + 1);
      this._showMenu(this._lastResult, a); return;
    }
    if (a === "go") { if (this._lastResult !== "lose") this.level = null; this._beginMatchSetup(); return; }
    if (a === "assist") { this.save.assist = !this.save.assist; writeSave(this.save); this._showMenu(this._lastResult, a); return; }
    if (a === "assist-retry") { this.save.assist = true; writeSave(this.save); this._startMatch(); return; }
    if (a === "relax-retry") { this.save.difficulty = "relaxed"; writeSave(this.save); this._startMatch(); return; }
    if (a === "lvl-play") {
      var lp = this.levelPick != null && this.levelPick <= this.stage ? this.levelPick : this.stage;
      this.level = lp < this.stage ? lp : null; this.daily = null;
      this._beginMatchSetup();
      return;
    }
    if (a.indexOf("lvl-") === 0) {
      var ln = Number(a.slice(4));
      if (ln >= 0 && ln <= this.stage && Math.floor(ln) === ln) { this.levelPick = ln; this.tab = "levels"; this._showMenu(this._lastResult, a); }
      return;
    }
    if (a === "daily") {
      this.drillReturn = false;
      this.daily = dailyInfo();
      this._friend = readFriend(location.search, this.daily.key);
      this._showVersus();
      return;
    }
    if (a === "share") { this._share(); return; }
    if (a === "card") { this._saveCard(); return; }
    if (a === "lang") { this.lang = this.lang === "fr" ? "en" : "fr"; this.save.lang = this.lang; this.t = this._dict(); this._bg = null; }
    else if (a === "look") this.look = (this.look + 1) % LOOKS.length;
    else if (a === "singles") this.mode = "singles";
    else { this.mode = "doubles"; this.side = a; }
    this.save.mode = this.mode; this.save.side = this.side; this.save.look = this.look; writeSave(this.save);
    if (this.matchSetup) this._showSelect(a);
    else this._showMenu(this._lastResult, a);
  };

  // ───────────────────────── Match setup ─────────────────────────
  function oppHomeY(o) { return o && o.style === "back" ? STYLE_BACK_Y : 15; }
  Duel.prototype._setupActors = function () {
    var opp = this._opp(), dbl = !this.daily && !this.drill && this.mode === "doubles";
    var hx = dbl ? (this.side === "left" ? -5 : 5) : 0;
    function actor(team, human, hx0, hy0, skill, pal, zone) {
      return { team: team, human: human, x: hx0, y: hy0, homeX: hx0, homeY: hy0, vx: 0, vy: 0, skill: skill, pal: pal, zone: zone,
        swingAnim: 0, swingUntil: 0, aimX: 0, aimY: 0, goalX: hx0, goalY: hy0, reactAt: 0, planId: -1, leave: false, side: 1 };
    }
    var A = [];
    var oppPal = Object.assign({}, opp.pal, LOOKS[opp.look % LOOKS.length]);
    var humanPal = Object.assign({}, HUMAN_PAL, LOOKS[this.look], this._player().pal, this._plook(this._player()) || {}, this._masteryPal(this._player()));
    var allyLook = LOOKS[(this.look + 3) % LOOKS.length];
    this.human = actor(0, true, hx, -15, null, humanPal, dbl ? (hx < 0 ? [-99, 0] : [0, 99]) : [-99, 99]);
    A.push(this.human);
    if (dbl) A.push(actor(0, false, -hx, -15, allySkill(this._lv()), Object.assign({}, ALLY.pal, allyLook), hx < 0 ? [0, 99] : [-99, 0]));
    if (dbl) {
      var partner = opp.boss ? LADDER[5] : opp;
      var pal2 = Object.assign({}, partner.pal, { band: partner.pal.paddle }, LOOKS[(partner.look + 2) % LOOKS.length]);
      A.push(actor(1, false, -5, oppHomeY(opp), opp, oppPal, [-99, 0]));
      A.push(actor(1, false, 5, oppHomeY(partner), partner, pal2, [0, 99]));
    } else A.push(actor(1, false, 0, oppHomeY(opp), opp, oppPal, [-99, 99]));
    this.actors = A;
    this.ball = null;
    this.score = [0, 0];
  };

  // ───────────────────────── Simple (simple/) ─────────────────────────
  // Since v88 (Caro, 2026-12-28: "remplace juste la partie single", "garde le nom simple") a Singles match is the
  // one-finger game in simple/, shown in a frame. The ladder, tokens, stars and history stay here.
  // Doubles, the Daily Duel, the drills and the 3D fight are unchanged. ?single=classic brings the old Singles back.
  var SIMPLE_TO = 4;
  var SIMPLE_SKILL = { relaxed: 0.25, standard: 0.5, challenge: 0.72 };
  Duel.prototype._isSimple = function () {
    return this.mode === "singles" && !this.daily && !this.drill && !/[?&]single=classic/.test(location.search);
  };
  Duel.prototype._simpleConfig = function () {
    var opp = this._opp(), p = this._player(), first = this._firstGame();
    var skill = SIMPLE_SKILL[this.save.difficulty] == null ? SIMPLE_SKILL.standard : SIMPLE_SKILL[this.save.difficulty];
    skill += 0.03 * this._oppIdx() + 0.08 * (this._world() - 1) + (opp.boss ? 0.1 : 0) - (first ? 0.2 : 0);
    return {
      type: "simple:config", lang: this.lang, sound: !!this.save.sound, skill: skill,
      opponent: { name: opp.name, pal: Object.assign({}, opp.pal, LOOKS[opp.look % LOOKS.length]) },
      me: { pal: Object.assign({}, HUMAN_PAL, LOOKS[this.look], p.pal, this._plook(p) || {}, this._masteryPal(p)) }
    };
  };
  Duel.prototype._startSimple = function () {
    this.panelEl.classList.remove("kr-duel-panel--on");
    this.panelEl.innerHTML = "";
    this._clearScreenTimers();
    this.paused = false; this.phase = "menu";
    this._lastResult = null; this._lastDailyIdx = null; this._lastDailyResult = null; this._lastBoss = false; this._lastEarn = 0;
    this._m = { t0: Date.now(), maxRally: 0, caps: 0, powers: 0, pts: [] };
    this._visitMatches = (this._visitMatches || 0) + 1;
    this._track("duel-start");
    if (this._visitMatches === 2) this._track("duel-second");
    this._firstMatch = false; this._firstMatch = this._firstGame(); this._noMissions = this._firstMatch;
    var self = this;
    if (this._simple) { this._simple.frame.contentWindow.postMessage(this._simpleConfig(), "*"); return; }
    var frame = document.createElement("iframe");
    frame.className = "kr-duel-simple";
    frame.title = (this.t.singles || "Singles");
    frame.setAttribute("allow", "autoplay; vibrate");
    var onMessage = function (e) {
      if (!self._simple || e.source !== frame.contentWindow || !e.data) return;
      self._simpleMessage(e.data);
    };
    window.addEventListener("message", onMessage);
    this._simple = { frame: frame, onMessage: onMessage };
    frame.src = "./simple/simple.html?embed=1";
    this.root.appendChild(frame);
  };
  Duel.prototype._closeSimple = function () {
    var s = this._simple; if (!s) return;
    this._simple = null;
    window.removeEventListener("message", s.onMessage);
    if (s.frame.parentNode) s.frame.parentNode.removeChild(s.frame);
  };
  Duel.prototype._simpleMessage = function (m) {
    var frame = this._simple.frame, t = this.t;
    if (m.type === "simple:ready") { frame.contentWindow.postMessage(this._simpleConfig(), "*"); try { frame.focus(); } catch (_) { } return; }
    if (m.type === "simple:sound") { this.save.sound = !!m.on; writeSave(this.save); this._updateSoundBtn(); if (this.opts.setSound) this.opts.setSound(!!m.on); return; }
    if (m.type === "simple:over") {
      var you = clamp(Math.floor(Number(m.me) || 0), 0, SIMPLE_TO), them = clamp(Math.floor(Number(m.foe) || 0), 0, SIMPLE_TO);
      if (this._lastResult || Math.max(you, them) < SIMPLE_TO) return;   // one result per match
      this.score = [you, them];
      this._m.maxRally = clamp(Math.floor(Number(m.longest) || 0), 0, 999);
      this._mission("points", you);
      this._mission("rally", this._m.maxRally, true);
      var won = this._recordMatch(this.score, SIMPLE_TO);
      frame.contentWindow.postMessage({
        type: "simple:result",
        primary: won ? (t.next || "Next opponent") : (t.retry || "Rematch"),
        earned: this._lastEarn ? (t.earned || "+{n} Dink Tokens").replace("{n}", this._lastEarn) : ""
      }, "*");
      return;
    }
    if (m.type === "simple:again" && this._lastResult) {
      // A beaten boss shows its ending screen first, as before.
      if (this._lastResult === "win" && this._lastBoss) { this._closeSimple(); this._showSplash("win"); return; }
      if (this._lastResult === "win") this.level = null;
      this._startSimple();
      return;
    }
    if (m.type === "simple:menu") {
      var result = this._lastResult;
      this._closeSimple();
      if (result === "win" && this._lastBoss) this._showSplash("win");
      else this._showMenu(result);
      return;
    }
    if (m.type === "simple:quit") { this._closeSimple(); this._showMenu(); }
  };

  Duel.prototype._startMatch = function () {
    if (this._isSimple()) { this._startSimple(); return; }
    this.panelEl.classList.remove("kr-duel-panel--on");
    this.paused = false;
    this._clearScreenTimers();
    this.keys = {}; this.joy = null; this.swipe = null;
    this._lastFault = "";
    this._shotAttempt = null; this._shotFeedback = "";
    this._coachSuccessUntil = 0;
    this._lastResult = null;
    this._lastDailyIdx = null;
    this._lastDailyResult = null;
    this.capsule = null; this.capSpawnIn = null; this._rage = false; this._lastBoss = false; this._lastEarn = 0; this._coachKey = "";
    this._m = null;
    if (!this.drill) {
      this._m = { t0: Date.now(), maxRally: 0, caps: 0, powers: 0, pts: [] };
      this._visitMatches = (this._visitMatches || 0) + 1;
      this._track(this.daily ? "daily-start" : "duel-start");
      if (this._visitMatches === 2) this._track("duel-second");
    }
    this.charge = this._player().startCharge || 0;
    this.power = null;
    this._cleanHits = 0; this._superShot = false; this._lastTapAt = null; this._cine = null; this._cineSlowUntil = 0;
    this.combo = { n: 0, last: "" };
    RNG = this.daily ? seeded(this.daily.seed) : Math.random;
    this._firstMatch = false; this._firstMatch = this._firstGame(); this._noMissions = this._firstMatch;
    this._setupActors();
    this._guidedReturn = !this.drill && !this.daily && !this.save.coached;
    // First match: the first serve waits for a first touch, so a beginner reads how to hit before the ball comes.
    this._waitTouch = this._guidedReturn ? Math.max(this.now, 0.001) : 0;   // never 0, which means "not waiting"
    this._unlockText = "";
    if (!this.drill && !this.daily) {
      var st = this.save.shotTips || (this.save.shotTips = {}), self2 = this;
      ["topspin", "drop"].forEach(function (k) { if (!self2._unlockText && !st[k] && self2._shotOpen(k)) { st[k] = true; self2._unlockText = ((self2._isTouch ? null : self2.t.shotUnlockKeys) || self2.t.shotUnlock || {})[k] || ""; } });
      if (this._unlockText) { writeSave(this.save); this._banner(this._unlockText, 3400, "good"); }
    }
    this.serverTeam = this.drill || this._guidedReturn ? 1 : 0;
    this.serveTurn = [0, 0];
    this.serverNum = (!this.drill && this._fmt().sideout && this.mode === "doubles") ? 2 : 1;   // official doubles starts "0-0-2"
    this.srvActor = this._rightCourt(this.serverTeam);   // the first server stands in the right court
    this._updateScore();
    this._syncShotStyle();
    this._beginServe();
    if (!this.drill && this._opp().boss) { this._banner((this.t.bossIntro || "FINAL BOSS: {name}").replace("{name}", this._opp().name), 2200, "bad"); this.shakeUntil = this.now + 0.3; }
    if (!this.drill) this._announce(this._opp().boss ? (this.t.announceBoss || "Final boss!") : (this.t.announceGo || "Play!"));
  };

  Duel.prototype._teamActors = function (team) { return this.actors.filter(function (a) { return a.team === team; }); };

  Duel.prototype._beginServe = function () {
    this.phase = "serve";
    // Wind level: a new gust for every point (strength and side). RNG is only drawn on a wind level, so the Daily stays seeded the same.
    this._wind = this._twist() === "wind" ? (rand() < 0.5 ? -1 : 1) * WIND_ACC * (0.6 + rand() * 0.4) : 0;
    this.phaseAt = this.now;
    this.actors.forEach(function (a) { a.x = a.homeX; a.y = a.homeY; a.vx = a.vy = 0; a.swingUntil = 0; a.recoverUntil = 0; a.planId = -1; a.sig = false; a.lobPlan = false; a.armedBall = null; a.armEarly = false; });
    var srv = this.srvActor && this.srvActor.team === this.serverTeam && this.actors.indexOf(this.srvActor) >= 0 ? this.srvActor : this._rightCourt(this.serverTeam);
    this.server = this.srvActor = srv;
    var box = this._placeForServe(srv);
    this.capsule = null;
    this.ball = { x: srv.x + 1.2, y: srv.y, z: 3.4, vx: 0, vy: 0, vz: 0, live: false, held: true, lastHitTeam: srv.team, bounces: 0, hits: 0, isServe: true, box: box, id: (this.ballId = (this.ballId || 0) + 1) };
    if (this.fx) this.fx.trailClear();
    if (this.drill) {
      this.drill.mark = null;
      if (this.drill.trialPower) {
        this.power = null;
        this.charge = this._chargeMax();
      }
      var message = this.drill.trialPower ? (this.t.shopTrialHelp || "Your energy is full: double tap, then try a return.") : (this.t.drillGoals || {})[this.drill.id] || "";
      this._banner(message, 0);
      return;
    }
    var instruction = this._isTouch ? (this.t.yourServeTouch || "Tap the right side to serve, or swipe up to aim.") :
      (this.t.yourServe || "Press Space or click to serve.");
    var call = this._scoreCall(), from = srv.human ? (this._courtRight(srv) ? this.t.serveFromRight || "You serve from the right." : this.t.serveFromLeft || "You serve from the left.") + " " : "";
    var tail = srv.human ? from + instruction : "";
    this._banner(call && tail ? call + " \u00b7 " + tail : call || tail, 0);
    this._updateScore();
  };

  // ───────────────────────── Official service: courts, diagonal, server rotation ─────────────────────────
  // A side's right court is +x for the near side (team 0) and -x for the far side (team 1), seen from its own baseline.
  var SERVE_X = 4.5;
  Duel.prototype._courtRight = function (a) { return a.team === 0 ? a.x > 0 : a.x < 0; };
  // The player of a team who stands in the right court (singles: the only player).
  Duel.prototype._rightCourt = function (team) {
    var T = this._teamActors(team);
    if (T.length < 2) return T[0];
    return T.filter(function (a) { return team === 0 ? a.homeX > 0 : a.homeX < 0; })[0] || T[0];
  };
  Duel.prototype._partner = function (a) { var T = this._teamActors(a.team); return T.length > 1 ? (T[0] === a ? T[1] : T[0]) : a; };
  // Puts the server behind the baseline in the court the rules give and the receiver diagonally across; returns the side of x the serve must land on.
  // Singles: from the right when the server's score is even, from the left when it is odd. Doubles: the players keep the courts they switched to (see _point).
  Duel.prototype._placeForServe = function (srv) {
    var right = srv.team === 0 ? 1 : -1;
    if (this.drill) { srv.y = (srv.team === 0 ? -1 : 1) * (CL + 0.8); return 0; }
    if (this._teamActors(srv.team).length < 2) {
      srv.x = right * SERVE_X * (this.score[srv.team] % 2 === 0 ? 1 : -1);
      var rc = this._teamActors(1 - srv.team)[0];
      if (rc) rc.x = -srv.x;
    }
    srv.y = (srv.team === 0 ? -1 : 1) * (CL + 0.8);
    return srv.x > 0 ? -1 : 1;
  };
  // In doubles the serving pair switches courts after each point it scores.
  Duel.prototype._switchCourts = function (team) {
    var T = this._teamActors(team); if (T.length < 2) return;
    var hx = T[0].homeX, z = T[0].zone; T[0].homeX = T[1].homeX; T[0].zone = T[1].zone; T[1].homeX = hx; T[1].zone = z;
  };

  Duel.prototype._updateScore = function () {
    if (this.drill) {
      this.scoreEl.textContent = (this.t.drillScore || "{hits} targets · {attempts}/{total} balls")
        .replace("{hits}", this.drill.hits).replace("{attempts}", this.drill.attempts).replace("{total}", DRILL_BALLS);
      return;
    }
    var opp = this._opp(), call = this._scoreCall();
    this.scoreEl.innerHTML = '<span class="kr-duel-you">' + esc(this.t.you || "YOU") + '</span><b>' + this.score[0] + '</b><i>–</i><b>' + this.score[1] + '</b><span class="kr-duel-them">' + esc(opp.name) + '</span>' +
      (call ? '<small class="kr-duel-call">' + esc((this.t.callLabel || "Call: {c}").replace("{c}", call)) + '</small>' : "");
  };

  Duel.prototype._banner = function (text, ms, kind) {
    this.bannerEl.textContent = text || "";
    this.bannerEl.className = "kr-duel-banner" + (text ? " kr-duel-banner--on" : "") + (kind ? " kr-duel-banner--" + kind : "");
    this.bannerUntil = ms ? this.now + ms / 1000 : 0;
  };

  // ───────────────────────── Input ─────────────────────────
  Duel.prototype._key = function (e, down) {
    if (!this.root || this._fight) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    var map = { ArrowLeft: "l", a: "l", ArrowRight: "r", d: "r", ArrowUp: "u", w: "u", ArrowDown: "d", s: "d" };
    if (k === "Escape" && down) {
      // In a match Escape pauses, and a second Escape resumes; elsewhere it leaves as before.
      if (this.paused) this._unpause();
      else if (this._inMatch()) this._pause();
      else this.destroy();
      return;
    }
    if (k === "m" && down && !e.repeat) { this._toggleSound(); return; }
    if (this.paused) return;
    if (this.phase === "menu") return;
    if (down) this._waitTouch = 0;
    if (k === " " && e.target === this.shotStyleEl) return;
    if (k === "e" && down && !e.repeat) { this._armSuper(); return; }
    if (map[k]) { this.keys[map[k]] = down; e.preventDefault(); }
    // Q and R held while you hit curve the ball to the left or to the right.
    if (k === "q" || k === "r") { this.keys[k === "q" ? "cl" : "cr"] = down; return; }
    // A held side arrow aims KEY_SIDE_AIM of the way to the side: aiming fully wide sent most balls out
    // (arrow then Space won 10 and 11 of 24 simulated matches at levels 4 and 6, 16 and 15 at 0.65). Click aiming is unchanged.
    // A held up arrow attacks at KEY_UP_FORCE: the strongest top spin went out or into the net so often that
    // arrow up then Space won 10 and 8 of 24 simulated matches at levels 4 and 6 (22 and 15 at 0.65). The down arrow is unchanged.
    if (k === " " && down && !e.repeat && this._superTap()) { e.preventDefault(); return; }
    if (k === " " && down) this._aimInput = "key";   // Space aims with the arrows: the marker follows them again
    if (k === " " && down && !e.repeat) { e.preventDefault(); var ka = this._keyAim(); this._swing(ka.x, ka.y, (this.keys.cr ? 0.8 : 0) - (this.keys.cl ? 0.8 : 0)); }
    if (k === " ") e.preventDefault();
  };

  Duel.prototype._pos = function (e) { var r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  Duel.prototype._pDown = function (e) {
    if (this.phase === "menu") return;
    e.preventDefault();
    this._waitTouch = 0;
    var p = this._pos(e);
    if (e.pointerType === "mouse") {
      if (this._superTap()) return;   // a double click starts the super
      // Click where you want the ball: the ball goes to the court point under the cursor (the aim marker shows it).
      var ma = this._mouseAimAt(p);
      this._mouseAim = ma; this._aimInput = "mouse";
      this._swing(ma.x, ma.y);
      return;
    }
    try { this.canvas.setPointerCapture(e.pointerId); } catch (_) { }
    if (p.x < this.W / 2) {
      if (!this.joy) this.joy = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
    } else if (!this.swipe) {
      this.swipe = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y, pts: [{ x: p.x, y: p.y }] };
    }
    // A tap on the opponent's court can aim directly. Keep the stick and the swipe for drags.
    var touch = p.x < this.W / 2 ? this.joy : this.swipe, b = this.ball;
    if (!touch || touch.id !== e.pointerId || this.phase !== "rally" || !b || b.dead || !b.live || b.lastHitTeam !== 1) return;
    var court = this._courtAt(p.x, p.y);
    if (!court || court.y < 0 || court.y > CL || Math.abs(court.x) > CW) return;
    var gap = b.openSide && !b.popup && !this._superShot && court.x * b.openSide >= window.KR_CONFIG.duelOpening.aim && court.y >= 9 && court.y <= 17;
    if (this._placementGame() || gap) touch.targetBall = b.id;
  };
  Duel.prototype._pMove = function (e) {
    var p = this._pos(e);
    // The aim marker follows the mouse: it sits where a click would send the ball.
    if (e.pointerType === "mouse") { this._mouseAim = this._mouseAimAt(p); this._aimInput = "mouse"; }
    var touch = this.joy && this.joy.id === e.pointerId ? this.joy : this.swipe;
    if (touch && touch.id === e.pointerId && Math.hypot(p.x - touch.ox, p.y - touch.oy) >= 6) touch.targetBall = null;
    if (this.joy && this.joy.id === e.pointerId) { this.joy.x = p.x; this.joy.y = p.y; }
    if (this.swipe && this.swipe.id === e.pointerId) {
      var s = this.swipe, last = s.pts[s.pts.length - 1];
      s.x = p.x; s.y = p.y;
      if (Math.hypot(p.x - last.x, p.y - last.y) >= 3 && s.pts.length < 64) s.pts.push({ x: p.x, y: p.y });
    }
  };
  Duel.prototype._pUp = function (e, cancelled) {
    var touch = this.joy && this.joy.id === e.pointerId ? this.joy : this.swipe;
    if (!cancelled && touch && touch.id === e.pointerId && touch.targetBall != null) {
      var end = this._pos(e), b = this.ball;
      if (Math.hypot(end.x - touch.ox, end.y - touch.oy) < 6) {
        if (touch === this.joy) this.joy = null; else this.swipe = null;
        if (b && b.id === touch.targetBall && b.live && !b.dead && this.phase === "rally" && !this._superTap()) {
          var aim = this._mouseAimAt({ x: touch.ox, y: touch.oy });
          this._swing(aim.x, aim.y);
        }
        return;
      }
    }
    if (this.joy && this.joy.id === e.pointerId) this.joy = null;
    if (this.swipe && this.swipe.id === e.pointerId) {
      if (!cancelled) {
        var p = this._pos(e);
        this.swipe.x = p.x; this.swipe.y = p.y;
        var a = this._swipeAim();
        if (!this._superTap()) this._swing(a.x, a.y, this._swipeSpin());
      }
      this.swipe = null;
    }
  };
  Duel.prototype._swipeAim = function () {
    var s = this.swipe; if (!s) return { x: 0, y: 0 };
    var distance = clamp(this.W * 0.14, 42, 70);
    var dx = s.x - s.ox, dy = s.oy - s.y;
    if (Math.hypot(dx, dy) < 6) return { x: 0, y: 0 };
    // The widest swipe aims SWIPE_SIDE_AIM of the way to the side, like the arrows: a full sideways swipe used to put
    // the ball on the sideline, and from world 2 that sent 140 to 160 balls out per 48 matches.
    return { x: clamp(dx / distance, -1, 1) * SWIPE_SIDE_AIM, y: clamp(dy / distance, -1, 1) };
  };
  // Spin from the swipe's shape: how far the finger bowed away from the straight line, relative to the swipe's length.
  // A nearly straight swipe gives no spin, so a plain shot never curves by accident. The ball bends the way the finger did.
  Duel.prototype._swipeSpin = function () {
    var s = this.swipe, pts = s && s.pts;
    if (!pts || pts.length < 4) return 0;
    var cx = s.x - s.ox, cy = s.oy - s.y, L = Math.hypot(cx, cy);
    if (L < 24) return 0;
    var bow = 0;
    // Only the end of the swipe counts: the start of a swipe is where fingers wobble.
    for (var i = Math.max(1, Math.floor(pts.length * 0.35)); i < pts.length; i++) {
      var vx = pts[i].x - s.ox, vy = s.oy - pts[i].y, c = (cx * vy - cy * vx) / L;
      if (Math.abs(c) > Math.abs(bow)) bow = c;
    }
    var k = bow / L;
    if (Math.abs(k) < 0.12) return 0;
    return (k > 0 ? 1 : -1) * clamp((Math.abs(k) - 0.12) / 0.2, 0.35, 1);
  };
  Duel.prototype._liveAim = function () {
    var h = this.human, b = this.ball;
    if (h && b && h.armedBall != null && h.armedBall === b.id && b.live && !b.dead && b.lastHitTeam === 1) return { x: h.aimX, y: h.aimY };
    if (this.swipe) return this._swipeAim();
    if (this._aimInput === "mouse" && this._mouseAim) return this._mouseAim;
    return this._keyAim();
  };
  // The point on the ground under a screen position (the inverse of _project at z = 0), or null above the horizon.
  Duel.prototype._courtAt = function (sx, sy) {
    var c = this.cam, k = this.fit; if (!c || !k) return null;
    var q = (k.oy - sy) / k.s, den = q * c.cos - c.sin;
    if (Math.abs(den) < 1e-6) return null;
    var dy = -c.z * (c.cos + q * c.sin) / den, depth = dy * c.cos + c.z * c.sin;
    if (depth < 1) return null;
    return { x: (sx - k.ox) * depth / k.s, y: c.y + dy };
  };
  // Mouse aim: the aim (x, y in -1..1) that sends the ball to the court point under the cursor, as _shotFor reads it.
  // The old mapping stretched the far half over the screen, so the ball did not land where you clicked and a click on
  // your own half silently played a drop. The near half, or above the far baseline, aims at the nearest point you can reach.
  Duel.prototype._mouseAimAt = function (p) {
    var c = this._courtAt(p.x, p.y) || { x: 0, y: CL };
    var ty = clamp(c.y, 3.8, 19.3), drop = this._shotOpen("drop"), top = this._shotOpen("topspin"), f;
    if (drop && ty < 8.4) { f = clamp((7 - ty) / 3, 0, 1); return { x: clamp(c.x / 7, -1, 1), y: -(0.351 + 0.649 * f) }; }
    if (top && ty > 15.35) { f = clamp((ty - 15.5) / 3.5, 0, 1); return { x: clamp(c.x / 8, -1, 1), y: 0.351 + 0.649 * f }; }
    var ay = ty < 13 ? -(13 - ty) / 9.2 : (ty - 13) / 6.3;
    return { x: clamp(c.x / 8.3, -1, 1), y: clamp(ay, drop ? -0.35 : -1, top ? 0.35 : 1) };
  };
  // Where the held arrows aim: the same for the shot (Space) and for the aim marker on the court, so the marker shows
  // where the ball really goes (side arrows aim KEY_SIDE_AIM of the way out, the up arrow attacks at KEY_UP_FORCE).
  Duel.prototype._keyAim = function () {
    var k = this.keys;
    return { x: ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * KEY_SIDE_AIM, y: k.u && !k.d ? KEY_UP_FORCE : k.d && !k.u ? -1 : 0 };
  };

  // Early levels forgive timing: a swing waits for the ball (longer window, no fault for hitting before the bounce).
  Duel.prototype._forgiving = function () {
    if (this.daily) return false;
    if (this.drill) return DRILLS[this.drill.id].difficulty === "relaxed";
    return this._lv() < 3 || this.save.difficulty === "relaxed";
  };

  Duel.prototype._swing = function (ax, ay, spin) {
    var h = this.human;
    if (this.phase !== "serve" && this.phase !== "rally") return;
    // One swing per ball: a tap made while the ball is nowhere near (no green, orange or "almost" ring) is a swing in
    // the air, and the player needs a moment to recover from it. Every tap made while recovering is lost and starts the
    // recovery again, so tapping nonstop never swings when the ball arrives (nonstop tapping while moving won 12 and
    // 14 of 24 simulated matches at levels 1 and 4, more than a player who waits for the ring). One tap per ball is unaffected.
    var inb = this.phase === "rally" && this.ball && this.ball.live && !this.ball.dead && this.ball.lastHitTeam === 1 ? this.ball.id : null;
    // A second tap on a ball you already tapped for cancels the kept tap: one tap per ball, so tapping nonstop never hits.
    if (inb != null && h.armedBall === inb) {
      this._noteTap(inb, "double");
      h.armedBall = null; h.armEarly = false; h.recoverUntil = this.now + SWING_RECOVER;
      this._shotFeedback = "shotSpam"; this._shotFeedbackUntil = this.now + 1.2;
      return;
    }
    if (this.phase === "rally" && this.now < (h.recoverUntil || 0)) {
      if (inb != null) this._noteTap(inb, "double");
      h.recoverUntil = this.now + SWING_RECOVER; h.armedBall = null;
      this._shotFeedback = "shotSpam"; this._shotFeedbackUntil = this.now + 1.2;
      return;
    }
    h.aimX = ax; h.aimY = ay; h.spin = clamp(Number(spin) || 0, -1, 1);
    h.shotStyle = this.drill && this.drill.style;
    // Early levels forgive timing, but only for a swing made on the green ring or just before it: a tap made
    // while the ball is still far gets the normal short window, so tapping at random no longer wins points.
    // A swing on the green ring hits at once (no wait for a "cleaner" contact that could come too late).
    // A tap a split second after the ring went off still counts as on the ring (the time it takes to react).
    var green = this.phase === "rally" && this._hittable(), b = this.ball;
    if (!green && this.phase === "rally" && b && this._greenBall === b.id && this.now - this._greenAt < (this._forgiving() ? 0.35 : 0.2)) green = true;
    var soon = this.phase === "rally" && !green && this._hittableSoon(0.3);
    // From level 4 an orange ring warns just before the green one: a tap made on it waits a little longer for the ball.
    // A tap on it is kept and fires the moment the ring turns green, without ending the slow motion.
    var ready = !green && this.phase === "rally" && b && this._readyCue();
    // Any other tap while the ball comes to you is kept too (v77): it fires when the ball is in reach.
    // A tap just before the ring ("soon") is kept as well, so it gets the green ring's reach when it fires.
    var keep = !green && !ready && inb != null;
    if (inb != null) this._noteTap(inb, "ring");
    h.greenSwing = green;
    h.swingAnim = this.now + 0.3;
    h.swung = false;
    this._shotFeedback = "";
    if (ready || keep) {
      h.armedBall = b.id; h.armEarly = keep && !this._hittableSoon(ARM_TIMED); h.swingUntil = 0; this._shotAttempt = null;
      h.swingAnim = 0;   // no swing in the air: the paddle swings when the ball arrives
      return;
    }
    h.armedBall = null; h.armEarly = false;
    if (this.phase === "rally" && !green && !soon) h.recoverUntil = this.now + SWING_RECOVER;
    h.swingUntil = this.now + ((green || soon) && this._forgiving() ? 0.6 : 0.26);
    this._shotAttempt = this.phase === "rally" && this.ball && this.ball.live && !this.ball.dead ? this.ball.id : null;
  };

  // What the player did with the incoming ball, for the point text when it gets past them: a second tap ("double")
  // cancelled the kept one, or was lost to the recovery of a swing in the air, and stays the reason.
  Duel.prototype._noteTap = function (id, kind) {
    var n = this._tapNote;
    if (!n || n.id !== id) n = this._tapNote = { id: id, double: false, ring: false };
    n[kind] = true;
  };

  // ───────────────────────── Shots ─────────────────────────
  // aimY: -1 dink into the kitchen, 0 safe middle, +1 deep drive.
  function aimToShot(ax, ay, dir) {
    var depth = ay < 0 ? lerp(13, 3.8, -ay) : lerp(13, 19.3, ay);
    var speed = ay < 0 ? lerp(33, 19, -ay) : lerp(33, 46, ay);
    return { tx: ax * 8.3, ty: dir * depth, speed: speed };
  }

  // Shot types by swipe: a tap is a safe ball to the middle, a swipe down a drop (soft, into the kitchen, from level 2),
  // a swipe up a top spin (fast, dips and runs on after the bounce, from level 4). The swipe's length sets the force.
  var SHOT_AT = { drop: 1, topspin: 3 }, TOP_G = 1.45;
  Duel.prototype._shotOpen = function (kind) {
    if (this.daily) return true;
    return Math.max(this.stage || 0, this._lv()) >= SHOT_AT[kind];
  };
  Duel.prototype._shotFor = function (ax, ay) {
    var force = clamp((Math.abs(ay) - 0.35) / 0.65, 0, 1);
    if (ay < -0.35 && this._shotOpen("drop")) return { tx: ax * 7, ty: lerp(7, 4, force), speed: lerp(24, 19, force), minT: 1.15, noSmash: true, kind: "drop" };
    if (ay > 0.35 && this._shotOpen("topspin")) return { tx: ax * 8, ty: lerp(15.5, 19, force), speed: lerp(40, 50, force), top: true, kind: "topspin" };
    // Before a shot type opens, a long swipe stays a plain shot of medium length.
    return aimToShot(ax, clamp(ay, this._shotOpen("drop") ? -1 : -0.35, this._shotOpen("topspin") ? 1 : 0.35), 1);
  };

  Duel.prototype._returnShot = function (ax, ay, style, spin) {
    var shot = style ? aimToShot(ax, ay, 1) : this._shotFor(ax, ay);
    if (spin && !style) shot.spin = spin;
    if (style) {
      shot.speed = style === "touch" ? 23 : 45;
      shot.loft = style === "touch";
      shot.noSmash = true;
    }
    return shot;
  };

  // Rae teaches placement. A steady shot follows the marker and a repeat gives her time to attack.
  Duel.prototype._placementGame = function () { return this.mode === "singles" && this._assistHere(); };

  Duel.prototype._launch = function (a, shot, sigma, badness) {
    var b = this.ball, dir = a.team === 0 ? 1 : -1;
    var pw = a.human && this._pw("power"), pp = a.human && this._player().smash;
    var smash = !shot.noSmash && !shot.loft && b.z > (pw ? 4.2 : pp ? 4.8 : 5.4) && Math.abs(shot.ty) > 8 && !b.held;
    var speed = (smash ? 58 : shot.speed) * (pw ? 1.15 : pp ? 1.06 : 1);
    if (a.human && this._pw("precision")) sigma *= 0.45;
    if (shot.special) { smash = shot.special === "meteor"; speed = shot.speed; sigma = 0; badness = 0; }
    if (shot.combo) { sigma *= COMBO_AIM; badness = 0; }   // a combo finisher goes where it was aimed and clears the net
    // Mark the open wing at the instant the opponent strikes. It remains stable through the flight.
    var opening = window.KR_CONFIG.duelOpening;
    b.openSide = a.team === 1 && b.hits >= 1 && !this.daily && !this.drill && this.mode === "singles" &&
      !shot.loft && !a.skill?.boss && Math.abs(a.x) >= opening.offset ? (a.x > 0 ? -1 : 1) : 0;
    b.crossCourt = !!shot.crossCourt;
    b.counter = !!shot.counter;
    b.rush = b.counter && rand() < opening.rushChance;
    b.attack = !!shot.attack;
    if (this._placementGame()) {
      // No random errors on the introductory court. You still have to get to the ball and get it over the net.
      sigma = 0;
      if (a.human && b.hits >= 1) {
        var lane = Math.abs(shot.tx) < opening.aim ? 0 : Math.sign(shot.tx);
        b.sameLane = b.lane === lane ? (b.sameLane || 0) + 1 : 1;
        b.lane = lane;
      }
    }
    b.combo = !!shot.combo;   // the opponent reads a finisher late (see _ai)
    // Where each opponent stood when this ball was hit: how far it then had to run, and in how long, is how much
    // pressure your shot put on it (see _aiPressure).
    var now = this.now; this._teamActors(1 - a.team).forEach(function (f) { f.runFrom = { x: f.x, y: f.y, t: now }; });
    b.perfect = !!a.human && badness < PERFECT_BAD && !shot.special && b.hits >= 1;   // a serve is never a perfect hit
    // Placed: sent to a side, or a drop or top spin. A perfect hit only pushes the opponent when it is placed (a perfect
    // ball to the middle is tight but easy to return), so timing alone no longer wins points (see _aiPressure).
    b.placed = !!a.human && (Math.abs(a.aimX || 0) >= PLACED_AIM || shot.kind === "drop" || shot.kind === "topspin" || !!shot.combo);
    b.kind = shot.kind || "";
    // (Rally ramp is applied as the ball clock rate `b.rate`, set below: speeding up the shot itself cannot work
    // because the arc must still clear the net.)
    var tx = shot.tx + gauss() * sigma, ty = shot.ty + gauss() * sigma * 1.3;
    var dx = tx - b.x, dy = ty - b.y;
    var D = Math.max(1, Math.hypot(dx, dy));
    var T = D / speed;
    if (shot.loft) T = Math.max(T, 1.75);
    if (shot.minT) T = Math.max(T, shot.minT);
    var gr = G * (shot.top ? TOP_G : 1);   // a top spin dips: it falls faster, so a fast ball still lands in
    // Raise the arc until it clears the net. A stretched or rushed shot gets less margin, so it can clip the tape.
    // A computer player clips the tape less as it gets better (its `err` falls along the ladder), so the
    // strong opponents stop handing over points by netting every stretched ball.
    var tape = a.human || !a.skill ? 1 : clamp(a.skill.err / 2, 0.5, 1);
    // On the first court only a genuinely stretched reply risks the net. Running alone is not a miss.
    var risk;
    if (this._placementGame()) {
      var stretch = a._press && a._press.stretch != null ? a._press.stretch : badness;
      risk = a.human || b.hits < 2 ? 0 : clamp((stretch - STRETCH_BAD) / (1 - STRETCH_BAD), 0, 1);
    } else risk = badness * rand();
    var need = NET_H + 0.9 - risk * (this._placementGame() ? 1 : 1.7) * tape;
    // Only meaningful when the shot actually crosses the net. A ball struck just past the net toward
    // the far side never "clears" it, which used to inflate T without bound (z ~ 1000, point never ends).
    if (b.y * ty < 0 && Math.abs(dy) > 0.01) {
      for (var i = 0; i < 40 && T < 3.2; i++) {
        var vz = (0.5 * gr * T * T - b.z) / T;
        var tn = (0 - b.y) / (dy / T);
        var zn = b.z + vz * tn - 0.5 * gr * tn * tn;
        if (zn >= need) break;
        T *= 1.05;
      }
    }
    // Spin curves the ball sideways until it bounces. The shot is aimed for it, so a curved ball still lands where it
    // was aimed; wind is not corrected (except on a special shot), so on a windy level everyone's ball drifts.
    var spin = clamp(Number(shot.spin) || 0, -1, 1), wind = this._wind || 0, comp = spin * SPIN_ACC + (shot.special ? wind : 0);
    b.spin = spin; b.ax = spin * SPIN_ACC + wind;
    b.vx = (dx - 0.5 * comp * T * T) / T; b.vy = dy / T; b.vz = (0.5 * gr * T * T - b.z) / T;
    b.top = shot.top ? 1 : 0;
    b.live = true; b.held = false; b.lastHitTeam = a.team; b.lastHitter = a; b.bounces = 0; b.hits += 1; b.id = ++this.ballId;
    b.special = shot.special || ""; b.from = { x: b.x, y: b.y, z: b.z };
    // Why your ball made the opponent miss, if it does (see _aiPressure and _pointText).
    b.forced = !a.human && a.team === 1 && a._press ? a._press.cause : "";
    a._press = null;
    b.youStretched = !!a.human && badness >= STRETCH_BAD;   // your own late, stretched hit (said if it misses)
    if (!a.human) { a.sig = false; a.lobPlan = false; if (a.skill && a.skill.mix) this._mixDeep = !this._mixDeep; }   // signature lob played; "mix" turns short/deep
    if (a.human && spin && this._m) this._m.spins = (this._m.spins || 0) + 1;
    b.rate = (1 + clamp(Math.max(0, b.hits - 1) * 0.035, 0, 0.3)) * (this._twist() === "fast" ? 1.12 : 1);
    if (b.crossCourt) b.rate *= opening.pace;
    if (shot.attack) b.rate *= opening.counterPace;
    if (b.counter) b.rate *= b.rush ? 1 : b.sameLane > 2 ? opening.counterPace * (0.82 + rand() * 0.22) : opening.pace;
    if (this._m) this._m.maxRally = Math.max(this._m.maxRally, b.hits);
    if (this._m) this._mission("rally", b.hits, true);
    if (a.human && b.hits > 1 && !this.drill && !this.daily && !this.save.coached) {
      this._guidedReturn = false;
      this._coachSuccessUntil = this.now + 1.25;
      this.save.coached = true;
      writeSave(this.save);
      this._track("tutorial-complete");
    }
    if (a.human && b.hits > 1 && Math.abs(a.aimX || 0) >= 0.3 && this._aimTipOn()) { this.save.aimHits = (this.save.aimHits || 0) + 1; writeSave(this.save); }
    if (a.human && b.hits > 1 && this._moveTipOn()) { this.save.moveHits = (this.save.moveHits || 0) + 1; writeSave(this.save); }
    b.isServe = b.hits === 1;
    a.swingAnim = this.now + 0.3; a.swung = true; a.serveSwing = b.isServe;
    a.side = b.x >= a.x ? 1 : -1;
    this.phase = "rally";
    if (a.human && this.bannerEl.textContent) this._banner("", 0);
    // One-time tip about curving the ball, once the basics are in and the rally is going.
    if (a.human && b.hits > 3 && !this.drill && !this.daily && this.save.coached && !this.save.spinTip && this._lv() >= 1) {
      this.save.spinTip = true; writeSave(this.save);
      this._banner(this._isTouch ? (this.t.spinTipTouch || "Tip: curve your swipe and the ball curves too.") : (this.t.spinTipKeys || "Tip: hold Q or R while you hit to curve the ball."), 2600, "good");
    }
    this._sound("smash");
    if (a.human) this._buzz(smash ? "smash" : "hit");
    var p = this._project(b.x, b.y, b.z);
    this._hitPulse = { x: p.x, y: p.y, t: this.now, smash: !!smash, human: !!a.human, rt: this.realNow || 0 };
    if (this.fx) {
      this.fx.burst(p.x, p.y, smash ? ["#ffd60a", "#ffffff", "#ff8a3d"] : ["#ffffff", "#e8ff3a"], smash ? 20 : 8, { speed: smash ? 380 : 200, up: 40 });
      this.fx.ring(p.x, p.y, smash ? "#ffd60a" : "#ffffff", smash ? 70 : 34);
      if (smash) this.fx.punch(0.025, this.now * 1000);
    }
    // Hit stop, as in fighting games: the world holds still for a blink (real time, so slow motion does not
    // stretch it) when the player makes contact, so every shot lands with weight; a smash keeps its longer freeze.
    // Opponent shots do not stop the world, so the player's own timing is never touched.
    if (smash) this.freezeUntil = this.now + 0.06;
    else if (a.human) this._hitStopUntil = (this.realNow || 0) + HIT_STOP;
    void dir;
  };

  Duel.prototype._hitReach = function (a) {
    if (!a.human) return 3.4;
    // The match difficulty counts too (Relaxed reaches a little further); the Daily Duel and drills keep the plain reach.
    var level = (this.daily || this.drill) ? null : DIFFICULTIES[this.save.difficulty];
    return 4.7 * this._pstat("reach") * (this._pw("reach") ? 1.35 : 1) * (level && level.reach || 1);
  };

  // ───────────────────────── Combo ─────────────────────────
  // Which shot a return was, for the combo: a drop, a top spin, or a plain ball to the left, the middle or the right.
  Duel.prototype._shotFamily = function (shot, ax) {
    if (shot && shot.kind === "drop") return "drop";
    if (shot && shot.kind === "topspin") return "top";
    return ax <= -0.3 ? "left" : ax >= 0.3 ? "right" : "mid";
  };
  // Counts the human's return in the combo and returns the new count (COMBO_NEED or more = this return is the finisher).
  // Only decent contacts count (badness under 0.6); a lost point breaks the chain (see _point).
  // The high ball is on from HIGH_FROM, never in drills (they train one thing at a time).
  Duel.prototype._highOn = function () { return !this.drill && (this.daily ? this.daily.idx : this._lv()) >= HIGH_FROM; };
  // The ball coming at you is a high ball to attack.
  Duel.prototype._highIncoming = function () { var b = this.ball; return !!(b && b.popup && b.live && !b.dead && b.lastHitTeam === 1); };
  Duel.prototype._highTipOn = function () { return !this.daily && this.save.coached && this._highOn() && (this.save.highHits || 0) < HIGH_TIP_DONE; };
  Duel.prototype._comboStep = function (shot, ax, badness) {
    var c = this.combo || (this.combo = { n: 0, last: "" });
    if (!this._comboOn() || shot.special || shot.loft) return 0;
    if (badness >= COMBO_BAD) return 0;   // a badly stretched return neither counts nor breaks the chain
    var fam = this._shotFamily(shot, ax);
    c.n = fam !== c.last ? c.n + 1 : 1; c.last = fam;
    var n = c.n;
    if (n >= COMBO_NEED) {
      c.n = 0; c.last = "";
      if (this._m) this._m.combos = (this._m.combos || 0) + 1;
      if (this._comboTipOn()) { this.save.comboHits = (this.save.comboHits || 0) + 1; writeSave(this.save); }
    }
    return n;
  };
  // The hit counter over the ball ("COMBO x2"), and on the finisher a gold burst and a short freeze.
  Duel.prototype._comboFx = function (n) {
    var b = this.ball, fin = n >= COMBO_NEED, p = this._project(b.x, b.y, b.z), reduced = !this.fx || this.fx.reduced;
    var text = fin ? (this.t.comboFinish || "COMBO!") : String(this.t.comboCount || "COMBO x{n}").replace("{n}", n);
    this._clean = { t: this.now, x: p.x, y: p.y, still: reduced, text: text };
    if (!fin) return;
    this._buzz("smash");
    if (reduced) return;
    this.freezeUntil = Math.max(this.freezeUntil || 0, this.now + 0.07);
    this.fx.burst(p.x, p.y, ["#ffd60a", "#ffffff", "#ff8a3d"], 22, { speed: 400, up: 50 });
    this.fx.ring(p.x, p.y, "#ffd60a", 80);
  };

  // How much your ball pushed a computer opponent, from PRESS_BASE (an easy ball it waited for) to 1: how far it had
  // to run compared with how far it could run in the time it had, your perfect hit, your drop when it stood at the
  // back, your top spin. Its shot then scatters with this, so its misses come from your shots; `cause` (the biggest
  // part) says why on the point, if it misses.
  Duel.prototype._aiPressure = function (a) {
    var b = this.ball, k = a.skill || {}, r = a.runFrom, ratio = 0;
    if (r) { var T = Math.max(0.15, this.now - r.t); ratio = Math.hypot(a.x - r.x, a.y - r.y) / (Math.max(1, k.speed || 12) * T); }
    var parts = {
      run: PRESS_RUN * clamp((ratio - PRESS_RUN0) / 0.5, 0, 1),
      perfect: b.perfect && b.placed ? PRESS_PERFECT : 0,
      drop: b.kind === "drop" && r && Math.abs(r.y) > 12 ? PRESS_DROP : 0,
      top: b.top ? PRESS_TOP : 0
    };
    var p = PRESS_BASE, cause = "", most = 0.2;
    Object.keys(parts).forEach(function (c) { p += parts[c]; if (parts[c] > most) { most = parts[c]; cause = c; } });
    a._press = { p: clamp(p, 0, 1), cause: cause, ratio: ratio };
    return a._press.p;
  };

  Duel.prototype._tryHit = function (a, shot, sigma) {
    var b = this.ball;
    // A dead ball (point already awarded, e.g. into the net) must never be hit: that restarted the rally phase and froze the match.
    if (!b || !b.live || b.dead || b.lastHitTeam === a.team) return false;
    if (a.team === 0 ? b.y > 0.6 : b.y < -0.6) return false;
    // A swing made on the green ring keeps a little extra reach, so the ball that was in reach when you tapped is not lost.
    var reach = this._hitReach(a) * (a.human && a.greenSwing ? 1.35 : 1);
    var d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d > reach || b.z > 8.6) return false;
    var volley = b.bounces === 0;
    if (a.human && this._forgiving()) {
      // An illegal volley is not played: the swing keeps waiting for the bounce, and the coach says why.
      if (volley && (b.hits < 3 || (Math.abs(a.y) < KIT && !this._pw("pass")))) {
        this._shotFeedback = b.hits < 3 ? "shotBounce" : "shotKitchen"; this._shotFeedbackUntil = this.now + 1.4;
        return false;
      }
      // While the ball is still coming closer, wait for a cleaner contact.
      var nd = Math.hypot(b.x + b.vx * 0.05 - a.x, b.y + b.vy * 0.05 - a.y);
      if (!a.greenSwing && nd < d - 0.02 && d > 2.2 && this.now < a.swingUntil - 0.08) return false;
    }
    if (volley && b.hits < 3) { this._point(1 - a.team, "twoBounce", a); return true; }
    if (volley && Math.abs(a.y) < KIT && !(a.human && this._pw("pass"))) { this._point(1 - a.team, "kitchen", a); return true; }
    var badness = clamp((d - 1.4) / (reach - 1.4), 0, 1);
    // A green ring should never report "stretched" at its own leading edge in the placement lesson.
    if (a.human && a.greenSwing && d <= this._hitReach(a) && this._placementGame()) badness = Math.min(badness, 0.5);
    // A tap kept from long before the ball came (see ARM_TIMED) still hits, but never as a perfect hit.
    var untimed = a.human && a.armEarly;
    if (a.human && a.armEarly) { badness = Math.max(badness, PERFECT_BAD); a.armEarly = false; }
    if (!a.human && a.team === 1) {
      var pressure = this._aiPressure(a);
      a._press.stretch = badness;
      badness = Math.max(badness, pressure);
    }
    // Once the super is started (double tap), the next decent hit is the signature shot.
    var kind = a.human ? this._specialKind() : "", fired = "";
    if (kind && this._superShot && badness < 0.6) { shot = this._specialShot(kind); this._superShot = false; fired = kind; }
    var combo = a.human && !fired ? this._comboStep(shot, a.aimX, badness) : 0;
    // The finisher: a plain ball or a top spin goes faster; a drop keeps its soft pace (a faster drop would sail long).
    if (combo >= COMBO_NEED) shot = Object.assign({}, shot, { combo: true, speed: shot.kind === "drop" ? shot.speed : shot.speed * COMBO_SPEED });
    // The finisher goes to the open side: a finisher hit to the middle came straight back to the opponent, so three
    // different shots in a row won the point only 1 to 3 times in about 110 combos per 48 matches. The boss is not
    // fooled: against it the finisher stays where it was aimed.
    if (combo >= COMBO_NEED) {
      var foes = this._teamActors(1 - a.team), gapAt = function (x) { return Math.min.apply(null, foes.map(function (f) { return Math.abs(f.x - x); })); };
      if (!foes.some(function (f) { return f.skill && f.skill.boss; })) {
        var openX = shot.tx;
        [COMBO_OPEN, -COMBO_OPEN].forEach(function (x) { if (gapAt(x) > gapAt(openX) + 0.5) openX = x; });
        shot.tx = openX;
      }
    }
    var pop = false, kill = false, sg = a.human && badness < PERFECT_BAD ? sigma * PERFECT_SIGMA : sigma + badness * 2.6;
    if (this._highOn() && !a.human && !fired && badness >= HIGH_BAD && b.hits >= 2 && !b.popKill && !b.hadPop && rand() < HIGH_P) {
      pop = true; shot = { tx: shot.tx * 0.3, ty: (a.team === 1 ? -1 : 1) * 9, speed: 17, loft: true }; sg = sigma * 0.5;
    } else if (a.human && b.popup && !fired && combo < COMBO_NEED) {
      badness *= HIGH_EASE; sg = sigma + badness * 2.6;   // a high, slow ball gives time: it is easier to hit cleanly
      var famH = this._shotFamily(shot, a.aimX);
      if (famH === "top" || famH === "left" || famH === "right") {
        kill = true;
        var foesH = this._teamActors(1 - a.team), gapH = function (x) { return Math.min.apply(null, foesH.map(function (f) { return Math.abs(f.x - x); })); };
        shot = Object.assign({}, shot, { tx: gapH(HIGH_OPEN) >= gapH(-HIGH_OPEN) ? HIGH_OPEN : -HIGH_OPEN, speed: shot.speed * HIGH_SPEED, noSmash: true });
        sg = sigma * 0.3 + badness * 1.3;
        if (this._highTipOn()) { this.save.highHits = (this.save.highHits || 0) + 1; writeSave(this.save); }
      } else shot = Object.assign({}, shot, { noSmash: true });   // a tap to the middle stays a safe return
    }
    // A well aimed switch gets there sooner, without changing the target or awarding a free point.
    if (a.human && !untimed && b.openSide && shot.tx * b.openSide >= window.KR_CONFIG.duelOpening.aim &&
        badness < STRETCH_BAD && !b.popup && !shot.special && !shot.combo && !shot.loft && shot.kind !== "drop") {
      shot = Object.assign({}, shot, { crossCourt: true });
    }
    var hadPop = !!(b.hadPop || b.popup || pop);   // read before the launch: it may reuse the same ball object
    this._launch(a, shot, sg, badness);
    if (this.ball) { this.ball.popup = pop; this.ball.popKill = kill; this.ball.hadPop = hadPop; }   // one high ball per rally
    if (fired) { this._fireSpecial(fired); if (this._m) this._m.powers++; this._mission("super", 1); }
    else if (a.human && !this.drill && !this._superShot) {
      // Energy from good play: every CLEAN_PER_ENERGY clean hits, an attacked gold ball, a combo finisher.
      var gain = 0;
      if (b.hits > 2 && badness < PERFECT_BAD && !this._pw("any") && ++this._cleanHits >= CLEAN_PER_ENERGY) { this._cleanHits = 0; gain++; }
      if (kill) gain++;
      if (combo >= COMBO_NEED) gain++;
      if (gain && this._gainEnergy(gain)) this._superFullCue();
    }
    // A clean hit (well placed under the ball) gets its own small reward, so good footwork feels good.
    var perfectHit = a.human && b.hits > 2 && badness < PERFECT_BAD;
    if (perfectHit && !this.drill && this.fx && !this.fx.reduced) {
      var cp = this._project(b.x, b.y, b.z);
      this._clean = { t: this.now, x: cp.x, y: cp.y };
      this.fx.ring(cp.x, cp.y, "#ffd60a", 46);
    } else if (perfectHit) this._clean = { t: this.now, x: 0, y: 0, still: true };
    // A perfect hit says so ("PERFECT!"); any other drop or top spin shows its name.
    if (a.human && !fired && shot.kind && combo < 2 && !perfectHit) {
      var sp = this._project(b.x, b.y, b.z), reduced = this.fx && this.fx.reduced;
      this._clean = { t: this.now, x: sp.x, y: sp.y, still: !!reduced || !this.fx, text: (this.t.shotNames || {})[shot.kind] || shot.kind };
    }
    if (shot.crossCourt && combo < 2) {
      var cue = this._project(b.x, b.y, b.z);
      this._clean = { t: this.now, x: cue.x, y: cue.y, still: !this.fx || this.fx.reduced, text: this.t.openingHit };
    }
    if (combo >= 2) this._comboFx(combo);
    return true;
  };

  // ───────────────────────── Placement help ─────────────────────────
  // Off in the Daily Duel (everyone plays the same match) and in drills (they train footwork).
  // Placement help walks you to the ball on level 1 only. From level 2 you move yourself: with the help on,
  // tapping at random still won almost every point (the ring stayed green for over a second).
  Duel.prototype._assistHere = function () { return !this.daily && !this.drill && this._lv() === 0; };
  Duel.prototype._assistOn = function () { return !!this.save.assist && this._assistHere(); };
  Duel.prototype._assistGoal = function () {
    var h = this.human, b = this.ball;
    // Before the serve, stay in the service court you were placed in (diagonal to the server).
    if (!b || this.phase === "point" || this.phase === "menu" || this.phase === "serve") return null;
    var incoming = b.live && !b.dead && b.lastHitTeam !== h.team;
    if (!incoming) return { x: h.homeX, y: h.homeY, home: true };
    var key = b.id + ":" + (b.bounces || 0);
    if (this._aPlanKey !== key) {
      this._aPlanKey = key;
      var pr = this._predict(), bo = pr.bounce, af = pr.after;
      var inside = bo && bo.y < 0.5 && Math.abs(bo.x) <= CW + 0.4 && bo.y >= -CL - 0.4 && bo.x >= h.zone[0] - 0.5 && bo.x <= h.zone[1] + 0.5;
      if (b.bounces) inside = true;   // already bounced on our side: go get it
      if (!inside || !af) this._aPlan = null;   // a ball going out is left alone (that is also the right call)
      else {
        // Stand a step to the side of the ball (paddle side) and slightly behind it: that is a clean hit.
        var side = h.x <= af.x ? 1 : -1;
        this._aPlan = { x: clamp(af.x - side * 1.4, -CW - 1.5, CW + 1.5), y: clamp(af.y - 0.6, -CL - 2.5, -1) };
      }
    }
    return this._aPlan;
  };

  // ───────────────────────── Special move ─────────────────────────
  // The super's first hit is the signature shot of the power in use, with a short cinematic (skipped under reduced
  // motion). Daily challenge and drills stay pure: no special there.
  // The shop trial (a drill with trialPower) lets you try the special shot; plain drills and the Daily stay pure.
  Duel.prototype._specialKind = function () { return (this.daily || (this.drill && !this.drill.trialPower)) ? "" : (SPECIAL_KIND[this._equippedKey()] || ""); };
  Duel.prototype._specialName = function (kind) { kind = kind || this._specialKind(); return (this.t.specialNames || {})[kind] || kind; };
  Duel.prototype._specialShot = function (kind) {
    var foes = this._teamActors(1), mx = 0;
    foes.forEach(function (f) { mx += f.x; });
    var sx = mx / Math.max(1, foes.length) > 0 ? -1 : 1;   // the side away from the opponents
    var S = {
      feather: { tx: sx * 7.5, ty: 2.8, speed: 16 },
      bolt: { tx: sx * 8.6, ty: 19.8, speed: 52 },
      rainbow: { tx: sx * 6, ty: 20.5, speed: 28, loft: true },
      laser: { tx: sx * 9.3, ty: 20.8, speed: 44 },
      meteor: { tx: sx * 6.5, ty: 14, speed: 60 },
      curve: { tx: sx * 8.8, ty: 16, speed: 40, spin: sx * 0.9 }
    }[kind] || { tx: sx * 7, ty: 18, speed: 40 };
    S.noSmash = true; S.special = kind;
    return S;
  };
  Duel.prototype._fireSpecial = function (kind) {
    var rgb = POWER_RGB[this._equippedKey()] || "255,214,10", b = this.ball;
    this._cine = { kind: kind, t: this.realNow || 0, rgb: rgb };
    if (this._m) this._m.specials = (this._m.specials || 0) + 1;
    this._buzz("special");
    this._sound("milestone");
    if (!this.fx || this.fx.reduced) return;
    // Freeze-frame, then a short slow motion while the cut-in plays.
    this.freezeUntil = this.now + 0.08;
    this._cineSlowUntil = (this.realNow || 0) + 0.62;
    var p = this._project(b.x, b.y, b.z);
    this.fx.burst(p.x, p.y, ["rgb(" + rgb + ")", "#ffffff"], 26, { speed: 420, up: 60 });
    this.fx.ring(p.x, p.y, "rgb(" + rgb + ")", 90);
    this.fx.punch(0.03, this.now * 1000);
  };

  // Forward-simulate the ball: first bounce, and where it is shortly after.
  Duel.prototype._predict = function () {
    var b = this.ball, s = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz }, dt = 1 / 60, bounce = null, after = null;
    var ax = b.bounces ? 0 : (b.ax || 0), spin = b.bounces ? 0 : (b.spin || 0), top = b.bounces ? 0 : (b.top || 0);
    for (var t = 0; t < 4; t += dt) {
      if (!bounce) s.vx += ax * dt;
      s.vz -= G * (top && !bounce ? TOP_G : 1) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (s.z <= 0 && s.vz < 0) {
        if (bounce) break;
        bounce = { x: s.x, y: s.y, t: t };
        s.z = 0; s.vz *= -0.62; s.vx *= 0.72; s.vy *= 0.72; s.vx += spin * SPIN_KICK;
        if (top) { s.vy *= 1.22; s.vz *= 0.8; }
      }
      if (bounce && !after && t >= bounce.t + 0.34) after = { x: s.x, y: s.y };
    }
    return { bounce: bounce, after: after || bounce };
  };

  Duel.prototype._aiShot = function (a) {
    var k = a.skill, dir = a.team === 0 ? 1 : -1, foes = this._teamActors(1 - a.team);
    if (a.team === 1 && this._placementGame() && this.ball && this.ball.sameLane >= 3) {
      return { tx: (this.human.x > 0 ? -1 : 1) * window.KR_CONFIG.duelOpening.counterX, ty: -10 - rand() * 9, speed: 35, counter: true };
    }
    if (a.team === 1 && this._placementGame() && this.ball && this.ball.hits > 1 && a.attack && Math.abs(a.x - this.ball.x) < 1.5) {
      return { tx: (this.human.x > 0 ? -1 : 1) * window.KR_CONFIG.duelOpening.counterX, ty: -16, speed: 40, attack: true };
    }
    var atNet = foes.some(function (f) { return Math.abs(f.y) < KIT + 2; });
    // The boss's signature shot, announced by the "!" over its head: a deep lob to the side away from you.
    // (This is called every frame while the ball is playable, so the flag is cleared in _launch, on the real hit.)
    if (a.sig) {
      var fx = foes.length ? foes.reduce(function (s, f) { return s + f.x; }, 0) / foes.length : 0;
      return { tx: (fx > 0 ? -1 : 1) * 5.5, ty: dir * 18.5, speed: 30, loft: true, sig: true };
    }
    // A lob opponent's planned lob (LOB over its head, see _ai): deep, to the side away from you.
    if (a.lobPlan) {
      var lx = foes.length ? foes.reduce(function (s, f) { return s + f.x; }, 0) / foes.length : 0;
      return { tx: (lx > 0 ? -1 : 1) * (3 + rand() * 3), ty: dir * 18.5, speed: 30, loft: true };
    }
    if (atNet && rand() < k.lobP) return { tx: (rand() - 0.5) * 12, ty: dir * 18, speed: 30, loft: true };
    var best = null, bestS = -1;
    var xs = [-7.6, -4, 0, 4, 7.6], ds = [3.8, 13, 18.6];
    if (k.safe) { xs = [-5, -2.5, 0, 2.5, 5]; ds = [12, 14, 16.5]; }   // a safe partner keeps the ball well inside the lines
    for (var i = 0; i < xs.length; i++) for (var j = 0; j < ds.length; j++) {
      var tx = xs[i], ty = dir * ds[j];
      var open = Math.min.apply(null, foes.map(function (f) { return Math.hypot(f.x - tx, (f.y - ty) * 0.8); }));
      var s = open * k.aggr + rand() * 9 * (1 - k.aggr) + (j === 0 ? k.dinkP * 6 - 3 : 0) + (j === 1 ? 1.5 * (1 - k.aggr) : 0);
      var tr = k.trait;
      if (tr === "centre") s += (6 - Math.abs(tx)) * 0.5;
      else if (tr === "sides") s += Math.abs(tx) * 0.45;
      else if (tr === "left") s += (tx < 0 ? 2.5 : 0);
      else if (tr === "right") s += (tx > 0 ? 2.5 : 0);
      if (k.mix && j === (this._mixDeep ? 2 : 0)) s += 5;   // "mix" habit: short ball, then deep ball, in turn
      if (s > bestS) { bestS = s; best = { tx: tx, ty: ty, speed: (j === 0 ? 20 : j === 1 ? 32 : 43) * k.pace * ((k.boss && this._rage) ? 1.1 : 1) }; }
    }
    if (k.trait === "tempo") { this._tempo = !this._tempo; best.speed *= this._tempo ? 1.25 : 0.78; }
    if (k.spin && Math.abs(best.ty) > 6 && rand() < k.spin) best.spin = (best.tx > 0 ? -1 : 1) * 0.7;   // some opponents curve the ball back toward the line
    return best;
  };

  Duel.prototype._ai = function (a, dt) {
    var b = this.ball, k = a.skill, dir = a.team === 0 ? -1 : 1;   // dir: which way is "back" for this actor
    var incoming = b && b.live && !b.dead && b.lastHitTeam !== a.team;
    if (incoming && a.planId !== b.id) {
      a.planId = b.id;
      var pr = this._predict(), bo = pr.bounce;
      a.mine = false; a.leave = false;
      if (bo) {
        var mineSide = a.team === 0 ? bo.y < 0 : bo.y > 0;
        var outBy = Math.max(Math.abs(bo.x) - CW, Math.abs(bo.y) - CL);
        a.mine = mineSide && bo.x >= a.zone[0] && bo.x < a.zone[1];
        a.leave = !mineSide || outBy > k.judge * (0.4 + rand() * 0.8);
        // Plan once per ball. A wide ball can still force Rae to abandon the attack.
        a.attack = this._placementGame() && rand() < window.KR_CONFIG.duelOpening.attackChance && b.hits > 1 && !(b.sameLane >= 2);
        a.goalX = pr.after.x;
        a.goalY = clamp(pr.after.y + dir * 1.2, a.team === 0 ? -CL - 5 : 1, a.team === 0 ? -1 : CL + 5);
        // A curved ball and a special shot are read a little late.
        a.reactAt = this.now + (a.rushed && b.hits > 1 ? window.KR_CONFIG.duelOpening.recoveryTime : 0) + k.react * (0.8 + rand() * 0.5) + Math.abs(b.spin || 0) * 0.12 + (b.special ? (k.boss ? 0.12 : 0.28) : 0) + (b.combo && !k.boss ? COMBO_LATE : 0) + (b.popKill && !k.boss ? HIGH_LATE : 0);
      }
      a.sig = false; a.lobPlan = false;
      if (k.style === "lob" && !this.drill && a.mine && !a.leave && b.hits >= 2 &&
        this._teamActors(1 - a.team).some(function (f) { return Math.abs(f.y) < STYLE_LOB_FWD; }) && rand() < STYLE_LOB_P) {
        a.lobPlan = true;
        if (!this.save.lobTellSeen && !this.daily) { this.save.lobTellSeen = true; writeSave(this.save); this._banner(this.t.lobTell || "LOB over the opponent: a high ball is coming deep. Step back!", 2600, "bad"); }
      }
      if (k.sig && !this.drill && a.mine && !a.leave && b.hits >= 2 && this._teamActors(1 - a.team).some(function (f) { return Math.abs(f.y) < KIT + 2; }) &&
        rand() < (this._rage ? BOSS_SIG_RAGE : BOSS_SIG)) {
        a.sig = true;
        if (!this.save.bossSigSeen && !this.daily) { this.save.bossSigSeen = true; writeSave(this.save); this._banner(this.t.bossSig || "When the \"!\" lights up over Captain Kitchen, a deep lob is coming: step back!", 2600, "bad"); }
      }
    }
    var gx = a.homeX, gy = a.homeY;
    if (this.phase === "serve") { gx = a.x; gy = a.y; }   // everyone waits in place for the serve (the receiver stays in the diagonal court)
    if (incoming && a.mine && !a.leave) { if (this.now >= a.reactAt) { gx = a.goalX; gy = a.goalY; } else { gx = a.x; gy = a.y; } }
    else if (b && b.live) {
      gx = a.homeX + clamp(b.x - a.homeX, -3, 3) * 0.35;
      // Recover partway after running wide. The gap stays where the player saw it.
      if (a.team === 1 && b.hits > 2 && b.openSide && b.from && this._placementGame()) gx = b.from.x * window.KR_CONFIG.duelOpening.recover;
      if (a.team === 1 && b.counter && b.rush) { gy = KIT + 1; gx = Math.sign(b.vx) * 8; }
      a.rushed = !!b.rush;
      // A Kitchen-line opponent moves up once the return is played (the two-bounce rule is done) and waits there.
      if (k.style === "rush" && b.hits >= 2 && this.phase === "rally") gy = (a.team === 1 ? 1 : -1) * STYLE_RUSH_Y;
    }
    var dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy), step = k.speed * ((k.boss && this._rage) ? 1.18 : 1) * dt;
    if (d > 0.15) { var m = Math.min(1, step / d); a.vx = dx * m / dt; a.vy = dy * m / dt; a.x += dx * m; a.y += dy * m; }
    else { a.vx = a.vy = 0; }
    if (incoming && a.mine && !a.leave) {
      var canVolley = k.volley && b.hits >= 3 && Math.abs(a.y) > KIT + 0.3 && b.z > 2.4 && b.z < 7;
      if (b.bounces >= 1 || canVolley) {
        // Like you, a computer player in position waits for a clean contact while the ball still comes closer; it
        // hits at the edge of its reach only when the ball is getting away or about to bounce again. So it is
        // stretched (and misses more) when your ball made it run, not on every ball.
        var bd = Math.hypot(b.x - a.x, b.y - a.y), nd = Math.hypot(b.x + b.vx * 0.05 - a.x, b.y + b.vy * 0.05 - a.y);
        var dropping = b.bounces >= 1 && b.vz < 0 && b.z < 1.2;
        if (a.team !== 1 || dropping || bd <= 1.4 || nd >= bd - 0.02) this._tryHit(a, this._aiShot(a), k.err);
      }
    }
  };

  // ───────────────────────── Rules ─────────────────────────
  // Who lost the point, for the banner: "you", "partner", "team" (your side, no single culprit) or "them".
  Duel.prototype._pointWho = function (team, reason, by) {
    if (team === 0) return "them";
    var b = this.ball, a = by || ((reason === "out" || reason === "net" || reason === "serveShort" || reason === "serveBox") && b ? b.lastHitter : null);
    if (a) return a.human ? "you" : "partner";
    return this.mode === "doubles" && !this.daily ? "team" : "you";
  };

  // The short reason shown on every point, then the rule behind it the first time it happens.
  Duel.prototype._pointText = function (team, reason, by) {
    var t = this.t, who = this._pointWho(team, reason, by), lines = (t.pointWhy || {})[reason] || {}, b = this.ball;
    if (team === 0 && reason === "winner" && b && b.lastHitter && b.lastHitter.human && !b.isServe) {
      if (b.crossCourt) return t.gapWinner;
      if (b.placed && !b.special && !b.kind && !b.combo) return t.wideWinner;
    }
    // A point the opponent gave away under pressure from your ball says which shot did it, so it gets the credit.
    if (team === 0 && (reason === "out" || reason === "net") && b && b.forced && b.lastHitTeam === 1) {
      var forced = (t.pointWhyForced || {})[b.forced];
      if (forced) return forced;
    }
    // An easy ball the opponent missed on its own (nothing in your shot pushed it) says so plainly: it is their mistake.
    if (team === 0 && (reason === "out" || reason === "net") && b && !b.forced && b.lastHitTeam === 1 && !b.isServe) {
      var easy = (t.pointWhyEasy || {})[reason];
      if (easy) return easy;
    }
    // A ball that got past you says why, from what you did: tapped before the ring, no tap on the ring, or never in reach.
    if (team === 1 && reason === "winner" && b && b.lastHitTeam === 1) {
      var miss = this._missWhy(b);
      if (miss) return miss;
    }
    // Your own stretched hit that missed says why: it is the timing, not bad luck.
    if (who === "you" && (reason === "out" || reason === "net") && b && b.youStretched && b.lastHitTeam === 0 && t.shotStretch) return t.shotStretch;
    return lines[who] || lines.you || "";
  };

  Duel.prototype._missWhy = function (b) {
    var m = this.t.pointMiss || {}, h = this.human; if (!h) return "";
    // In doubles only the ball that was yours to play: the one closer to you than to your partner.
    var mate = this.actors.filter(function (a) { return a.team === 0 && !a.human; })[0];
    if (mate && Math.hypot(b.x - mate.x, b.y - mate.y) < Math.hypot(b.x - h.x, b.y - h.y)) return "";
    var n = this._tapNote && this._tapNote.id === b.id ? this._tapNote : null, ring = this._greenBall === b.id;
    if (n && n.double && m.double) return m.double;
    if (b.attack && (!ring || n)) return this.t.attackWinner;
    if (b.counter && (!ring || n)) return this.t.counterWinner;
    if (!ring && m.far) return m.far;
    if (!n && m.noTap) return m.noTap;
    return "";
  };

  Duel.prototype._point = function (team, reason, by) {
    if (this.phase === "point" || this.phase === "menu") return;
    if (this.drill) { this._drillAttempt(false, reason); return; }
    var whyText = this._pointText(team, reason, by);
    var b = this.ball; if (b) b.live = false;
    this.phase = "point";
    // A lost point breaks the combo; a won point keeps it, so the chain can run over several short points.
    if (team !== 0) this.combo = { n: 0, last: "" };
    this._pointTeam = team;
    // Doubles partners who win the point walk to each other and tap paddles (not with reduced motion: they cheer in place).
    var mates = this.actors.filter(function (a) { return a.team === team; });
    this._cheer = this.mode === "doubles" && mates.length === 2 && !reducedMotion() ? { mates: mates, met: false } : null;
    this._guidedReturn = false;
    this._coachSuccessUntil = 0;
    this.phaseAt = this.now;
    var fmt = this._fmt(), scored = true;
    if (fmt.sideout) {
      // Official (side-out) scoring: only the serving side scores. In doubles a lost rally passes the serve to the partner (server 2), then to the other side.
      var dbl = this._teamActors(this.serverTeam).length > 1;
      if (team === this.serverTeam) { this.score[team] += 1; if (dbl) this._switchCourts(team); }
      else {
        scored = false;
        if (dbl && this.serverNum === 1) { this.serverNum = 2; this.serveTurn[this.serverTeam] += 1; this.srvActor = this._partner(this.srvActor || this._rightCourt(this.serverTeam)); }
        else { this.serverTeam = team; this.serverNum = 1; this.serveTurn[team] += 1; this.srvActor = this._rightCourt(team); }
      }
    } else {
      this.score[team] += 1;
      this.serveTurn[team] += (this.serverTeam === team) ? 0 : 1;
      this.serverTeam = team;
    }
    if (this._m && this._m.pts.length < 40) this._m.pts.push(team + ":" + reason);
    if (team === 0) this._gainEnergy(1);
    if (team === 0 && scored) this._mission("points", 1);
    this._updateScore();
    var t = this.t, mine = team === 0;
    if (!mine) this._lastFault = reason;
    var why = whyText || { out: t.out || "Out!", net: t.net || "Net!", twoBounce: t.twoBounce || "It had to bounce!", kitchen: t.kitchen || "Kitchen fault!", serveShort: t.serveShort || "Serve too short!", serveBox: t.serveBox || "Wrong service court!", winner: "" }[reason] || "";
    // The first time each kind of point happens, the coach line explains the rule and the pause is longer to read it.
    var seen = this.save.rulesSeen || (this.save.rulesSeen = {}), rule = (t.pointRules || {})[reason];
    this._ruleText = ""; this._pointHold = 1.35;
    if (rule && !seen[reason] && !this.daily) { seen[reason] = true; writeSave(this.save); this._ruleText = rule; this._pointHold = 3.2; }
    else if (!scored && !seen.sideOut && !this.daily && t.sideOutRule) { seen.sideOut = true; writeSave(this.save); this._ruleText = t.sideOutRule; this._pointHold = 3.2; }
    var result = scored ? (mine ? t.yourPoint : t.theirPoint) : t.sideOut;
    if (this._teamActors(team).length === 1) {
      result = scored ? (mine ? t.youScore : t.theyScore) : (mine ? t.youServeNext : t.theyServeNext);
    }
    this._banner((why ? why + "\n" : "") + result, this._pointHold * 1000 - 50, mine ? "good" : "bad");
    if (!mine && this._opp().boss && !this._rage && this.score[1] >= Math.round(fmt.to * 0.55)) { this._rage = true; this.shakeUntil = this.now + 0.4; this._banner(t.bossRage || "RAGE!", 1500, "bad"); }
    this._sound(mine ? "milestone" : "fault");
    if (!mine) this._buzz("fault");
    if (mine && this.fx && b) { var p = this._project(b.x, b.y, b.z); this.fx.burst(p.x, p.y, ["#ffd60a", "#ffffff", "#3fd0ff"], 16, { speed: 300, up: 120, rect: true }); }
    if (!mine) this.shakeUntil = this.now + 0.2;
  };

  Duel.prototype._afterPoint = function () {
    if (this.drill) {
      if (this.drill.attempts >= DRILL_BALLS) this._finishDrill();
      else this._beginServe();
      return;
    }
    var s = this.score, lead = Math.abs(s[0] - s[1]), fmt = this._fmt();
    if ((s[0] >= fmt.to || s[1] >= fmt.to) && lead >= fmt.by) {
      var won = this._recordMatch(s, fmt.to);
      if (won) { if (this.fx) { this.fx.confetti(this.W, this.H); if (this._lastBoss) this.fx.confetti(this.W, this.H); } this._sound("newBest"); }
      else this._sound("gameOver");
      this._banner("", 0);
      var self = this;
      this._splashT = setTimeout(function () {
        self._splashT = 0;
        if (self.root && self.phase === "menu") self._showSplash(self._lastResult);
      }, won ? 600 : 250);
      this.phase = "menu";
      return;
    }
    this._beginServe();
  };

  // Ladder, stars, tokens, history and missions after a finished match (both engines).
  Duel.prototype._recordMatch = function (s, to) {
      var won = s[0] > s[1], sv = this.save, idx = this._oppIdx(), isDaily = !!this.daily;
      this._lastScore = [s[0], s[1]];
      this._logMatch(won, s, isDaily);
      this._track(isDaily ? "daily-complete" : "duel-complete");
      if (!isDaily && won && !sv.coached) sv.coached = true;
      this._firstMatch = false;
      this._lastBoss = won && !isDaily && !!this._opp().boss;
      // Coins: soft currency earned by playing (the Daily pays once a day, on the first attempt).
      var firstDaily = isDaily && (!sv.daily || sv.daily.key !== this.daily.key);
      var earn = isDaily ? (firstDaily ? (won ? 25 : 10) : 0) : ((won ? WIN_BASE + WIN_PER_LEVEL * idx + WIN_PER_WORLD * (this._world() - 1) + (this._lastBoss ? 60 : 0) : 6) + s[0]);
      // A win in Challenge pays more (see DIFFICULTIES); the Daily Duel pays the same for everyone.
      if (won && !isDaily) earn = Math.round(earn * ((DIFFICULTIES[sv.difficulty] || {}).reward || 1));
      // A replayed level pays half (it is for the stars), and each new star pays 5 tokens.
      var lv = this._lv(), replay = this._replay();
      this._lastStars = 0; this._newStars = 0; this._lastLevel = lv; this._advanced = false;
      if (!isDaily) {
        if (replay) earn = Math.round(earn / 2);
        var st = starsFor(to, s[0], s[1]), prev = (sv.stars && sv.stars[lv]) || 0;
        this._lastStars = st;
        if (st > prev) { sv.stars = sv.stars || {}; sv.stars[lv] = st; this._newStars = st - prev; earn += 5 * (st - prev); }
      }
      sv.coins = clamp((Number(sv.coins) || 0) + earn, 0, 999999); this._lastEarn = earn;
      if (isDaily) {
        // Daily Duel never touches the ladder; only the first attempt of the day is recorded.
        this._lastDailyIdx = this.daily.idx;
        this._lastDailyResult = { key: this.daily.key, you: s[0], them: s[1], idx: this.daily.idx };
        if (!sv.daily || sv.daily.key !== this.daily.key) sv.daily = { key: this.daily.key, you: s[0], them: s[1], idx: this.daily.idx };
        this.daily = null; RNG = Math.random;
      } else {
        sv.history = (sv.history || []).concat([{ d: Date.now(), stage: lv, mode: this.mode, you: s[0], them: s[1] }]).slice(-HISTORY_MAX);
        if (won) { sv.beaten = sv.beaten || {}; sv.beaten[idx] = true; sv.bestMargin = Math.max(Number(sv.bestMargin) || 0, s[0] - s[1]); }
        if (won) {
          var pid = this._player().id;
          sv.mastery = sv.mastery || {}; sv.mastery[pid] = (sv.mastery[pid] || 0) + 1;
          if (this._lastBoss) { sv.endings = sv.endings || {}; sv.endings[pid] = true; this._pendingEnding = pid; }
          if (!replay) { this.stage += 1; this.save.stage = this.stage; this._advanced = true; }
          else this.level = null;   // the replay is done; "Next" goes back to the frontier
          this.save.wins = (Number(this.save.wins) || 0) + 1;
        }
      }
      if (won) this._mission("win", 1);
      writeSave(this.save);
      this._lastResult = won ? "win" : "lose";
      return won;
  };

  Duel.prototype._stepBall = function (dt) {
    var b = this.ball; if (!b || !b.live) return;
    dt *= (b.rate || 1);
    var py = b.y;
    if (!b.bounces && b.ax) b.vx += b.ax * dt;
    b.vz -= G * (b.top && !b.bounces ? TOP_G : 1) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if ((py < 0) !== (b.y < 0) && Math.abs(b.x) < CW + 1.5 && b.z < NET_H + BALL_R) {
      b.y = py; b.vy *= -0.12; b.vx *= 0.3; b.vz = Math.min(b.vz, 0);
      this._sound("bounce");
      this._point(1 - b.lastHitTeam, "net");
      b.live = true; b.dead = true;   // let it drop for the visual, rules are settled
      return;
    }
    if (b.z <= 0 && b.vz < 0) {
      b.z = 0; b.vz *= -0.62; b.vx *= 0.72; b.vy *= 0.72; b.bounces += 1;
      if (b.bounces === 1 && b.spin) { b.vx += b.spin * SPIN_KICK; b.spin = 0; }   // the spin kicks the ball sideways off the bounce
      if (b.bounces === 1 && b.top) { b.vy *= 1.22; b.vz *= 0.8; b.top = 0; }      // a top spin runs on low and fast after the bounce
      b.ax = 0;
      if (b.dead) { if (b.bounces > 3) b.live = false; return; }
      this._sound("bounce");
      var p = this._project(b.x, b.y, 0);
      if (this.fx) this.fx.ring(p.x, p.y, "rgba(255,255,255,0.9)", (b.bounces === 1 ? 3.2 : 2.2) * p.s, 260);
      var side = b.y < 0 ? 0 : 1, inCourt = Math.abs(b.x) <= CW + 0.15 && Math.abs(b.y) <= CL + 0.15;
      if (b.bounces === 1) {
        if (this.drill && b.lastHitTeam === 0) {
          var target = this._drillTarget();
          var miss = b.y < target.near ? "short" : b.y > target.far ? "long" :
            b.x < target.left ? "left" : b.x > target.right ? "right" : "";
          var hit = side === 1 && inCourt && !miss;
          this.drill.mark = { x: b.x, y: b.y, hit: hit };
          this._drillAttempt(hit, miss);
          return;
        }
        if (side === b.lastHitTeam) this._point(1 - b.lastHitTeam, "net");
        else if (!inCourt) this._point(1 - b.lastHitTeam, "out");
        else if (b.isServe && Math.abs(b.y) < KIT) this._point(1 - b.lastHitTeam, "serveShort");
        else if (b.isServe && b.box && b.x * b.box < -0.15) this._point(1 - b.lastHitTeam, "serveBox");   // a serve must land in the diagonal court
        if (this.phase === "point") { b.live = true; b.dead = true; }
      } else if (b.bounces === 2) { this._point(b.lastHitTeam, "winner"); b.live = true; b.dead = true; }
    }
    if (Math.abs(b.y) > 60 || Math.abs(b.x) > 45) b.live = false;
  };

  Duel.prototype._update = function (dt) {
    var self = this, h = this.human, b = this.ball;
    if (this.bannerUntil && this.now > this.bannerUntil) this._banner("", 0);
    if (this.phase === "menu") return;

    // Human movement
    var mx = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0), my = (this.keys.u ? 1 : 0) - (this.keys.d ? 1 : 0);
    if (this.joy) { mx = clamp((this.joy.x - this.joy.ox) / 46, -1, 1); my = clamp((this.joy.oy - this.joy.y) / 46, -1, 1); }
    var ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    if (this.phase === "serve" && this.server === h) { mx = 0; my = 0; }
    // Placement help: with no stick or key held, your player walks to where the ball can be hit cleanly.
    // Any manual input wins at once, so it never fights the player.
    this._aGoal = null;
    // It pauses while a swing waits to connect, so it never walks you out of reach of the ball you just swung at.
    var swingWaits = this.phase === "rally" && this.now < h.swingUntil && !h.swung;
    if (ml < 0.12 && this._assistOn() && !swingWaits && !(this.phase === "serve" && this.server === h)) {
      var ag = this._assistGoal();
      if (ag) {
        var adx = ag.x - h.x, ady = ag.y - h.y, ad = Math.hypot(adx, ady);
        this._aGoal = ag;
        if (ad > 0.25) { var am = Math.min(0.85, ad / 1.5); mx = adx / ad * am; my = ady / ad * am; }
      }
    }
    var spd = (this._pw("sprint") ? 23 : 18) * this._pstat("speed");
    h.vx = mx * spd; h.vy = my * spd;
    h.x = clamp(h.x + h.vx * dt, -CW - 2, CW + 2);
    h.y = clamp(h.y + h.vy * dt, -CL - 3, -0.9);

    if (this.phase === "serve") {
      var srv = this.server; b.x = srv.x + 1.2 * (srv.team === 0 ? 1 : -1); b.y = srv.y; b.z = 3.4;
      var dir = srv.team === 0 ? 1 : -1;
      if (srv.human) {
        if (this.now < h.swingUntil && !h.swung) { var sh = aimToShot(h.aimX, Math.max(-0.1, h.aimY), dir); sh.ty = dir * Math.max(10.5, Math.abs(sh.ty)); if (b.box) sh.tx = b.box * 4.6 + clamp(h.aimX, -1, 1) * 3.4; if (h.spin && !this.drill) sh.spin = h.spin; this._launch(h, sh, 0.7, 0.1); }
      } else if (this._waitTouch && this.now - this._waitTouch < 5) {
        this.phaseAt = this.now - 0.4;   // the first serve waits for a touch (or 5 seconds), then comes 0.7 s later
      } else if (this.now - this.phaseAt > 1.1) {
        if (this.drill) {
          var cfg = DRILLS[this.drill.id];
          this._launch(srv, { tx: h.homeX, ty: cfg.feed, speed: 26, loft: true }, 0, 0);
        } else if (this._guidedReturn) this._launch(srv, { tx: b.box ? b.box * Math.max(2.5, Math.abs(h.x)) : h.homeX, ty: -14, speed: 26, loft: true }, 0, 0);
        else this._launch(srv, { tx: (b.box || (rand() < 0.5 ? -1 : 1)) * (1.8 + rand() * 5.6), ty: dir * (12 + rand() * 6), speed: 34 * srv.skill.pace }, srv.skill.err * 0.6, 0.1);
      }
      this.actors.forEach(function (a) { if (!a.human && a !== srv) self._ai(a, dt); });
      return;
    }

    if (this._hittable()) { this._greenAt = this.now; this._greenBall = b.id; }
    // A tap kept from the orange ring fires as soon as the ring turns green; it is dropped if that ball never gets there.
    if (h.armedBall != null) {
      if (this.phase !== "rally" || !b || b.id !== h.armedBall || b.lastHitTeam !== 1 || !b.live || b.dead) { h.armedBall = null; h.armEarly = false; }
      else if (this._hittable()) {
        h.armedBall = null; h.greenSwing = true; h.swung = false; h.swingAnim = this.now + 0.3;
        h.swingUntil = this.now + (h.armEarly && this._forgiving() ? 0.6 : 0.26); this._shotAttempt = b.id;
      }
    }
    if (this.phase === "rally" && this.now < h.swingUntil && !h.swung) {
      if (this._tryHit(h, this._returnShot(h.aimX, h.aimY, h.shotStyle, h.spin), 0.55)) h.swung = true;
    }
    if (this._shotAttempt != null && (h.swung || this.now >= h.swingUntil)) {
      if (this.phase === "rally" && b.id === this._shotAttempt && !h.swung) {
        if (!(this._shotFeedback && this.now < this._shotFeedbackUntil)) this._shotFeedback = b.lastHitTeam !== 1 || b.y > 0.6 ? "shotEarly" : "shotReach";
        this._shotFeedbackUntil = this.now + 1;
      }
      this._shotAttempt = null;
    }
    if (!this.drill && (this.phase === "rally" || this.phase === "point")) this.actors.forEach(function (a) { if (!a.human) self._ai(a, dt); });
    this._capsules(dt);
    var steps = 4; for (var i = 0; i < steps; i++) this._stepBall(dt / steps);
    // Watchdog: a rally whose ball is no longer live must end, otherwise the match would hang.
    if (this.phase === "rally" && this.ball && !this.ball.live) this._point(1 - this.ball.lastHitTeam, "out");
    this._celebrate(dt);
    if (this.phase === "point" && this.now - this.phaseAt > (this._pointHold || 1.35)) this._afterPoint();
  };

  // Size of a player drawn at p (same rule as _drawActor), used to bring two partners' paddles together on screen.
  Duel.prototype._actorScale = function (a, p) {
    return p.s * (this.H / this.W > 1.25 ? 0.142 : 0.112) * (a.skill && a.skill.boss ? 1.35 : (a.team === 1 ? 1.2 : 1));
  };

  // After a won point in doubles the two partners walk toward each other and tap paddles, with a small spark where they meet.
  Duel.prototype._celebrate = function (dt) {
    var c = this._cheer, since = this.now - this.phaseAt;
    if (!c || this.phase !== "point" || since < 0.15 || since > 1.3) return;
    var A = c.mates[0], B = c.mates[1]; if (A.x > B.x) { A = c.mates[1]; B = c.mates[0]; }
    var y = (A.y + B.y) / 2, mid = (A.x + B.x) / 2, p0 = this._project(mid, y, 0), p1 = this._project(mid + 1, y, 0);
    var ppm = Math.abs(p1.x - p0.x) || 1, gap = clamp(49 * this._actorScale(A, p0) / ppm, 0.8, 3);
    var arrived = 0;
    [[A, mid - gap / 2], [B, mid + gap / 2]].forEach(function (e) {
      var a = e[0], dx = e[1] - a.x, dy = y - a.y, d = Math.hypot(dx, dy), step = 9 * dt;
      if (d > 0.06) { var m = Math.min(1, step / d); a.x += dx * m; a.y += dy * m; a.vx = dx * m / dt; a.vy = dy * m / dt; }
      else { a.vx = a.vy = 0; arrived++; }
    });
    A.cheerSide = 1; B.cheerSide = -1;
    if (arrived === 2 && !c.met) {
      c.met = true;
      if (this.fx && !this.fx.reduced) {
        var sp = this._project(mid, y, 0), s = this._actorScale(A, sp);
        this.fx.burst(sp.x, sp.y - 53 * s, ["#ffd60a", "#ffffff", "#e8ff3a"], 12, { speed: 160, up: 60, life: 420, size: 2.4 });
      }
      if (A.team === 0) this._sound("bounce");
    }
  };

  // ───────────────────────── Camera ─────────────────────────
  Duel.prototype._resize = function () {
    var W = this.root.clientWidth, H = this.root.clientHeight, dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
    this._layout(W, H, dpr);
    this._bg = null;
  };

  // Camera and fit for a W x H view (the match canvas, or a court preview).
  Duel.prototype._layout = function (W, H, dpr, margins) {
    this.W = W; this.H = H; this.dpr = dpr;
    var portrait = H / W > 1.25, pitch = (portrait ? 59 : 34) * Math.PI / 180, dist = portrait ? 78 : 70;
    this.cam = { sin: Math.sin(pitch), cos: Math.cos(pitch), y: -Math.cos(pitch) * dist, z: Math.sin(pitch) * dist };
    this.fit = { s: 1, ox: 0, oy: 0 };
    var pts = [[-CW - 1.3, -CL - 3.5, 0], [CW + 1.3, -CL - 3.5, 0], [-CW - 1.3, CL + 2, 0], [CW + 1.3, CL + 2, 0], [0, CL + 3, portrait ? 12 : 8]];
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (var i = 0; i < pts.length; i++) { var p = this._project(pts[i][0], pts[i][1], pts[i][2]); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    var top = margins ? margins[0] : 64, bottom = margins ? margins[1] : (portrait ? 24 : 12);
    var s = Math.min(W / (x1 - x0), (H - top - bottom) / (y1 - y0));
    this.fit = { s: s, ox: W / 2 - (x0 + x1) / 2 * s, oy: top + ((H - top - bottom) - (y1 - y0) * s) / 2 - y0 * s };
    this.netScreenY = this._project(0, 0, 0).y;
    this.farScreenY = this._project(0, CL, 0).y;
  };

  Duel.prototype._project = function (x, y, z) {
    var c = this.cam, dy = y - c.y, dz = z - c.z;
    var depth = dy * c.cos - dz * c.sin;
    var up = dy * c.sin + dz * c.cos;
    var f = 1 / Math.max(1, depth), k = this.fit;
    return { x: x * f * k.s + k.ox, y: -up * f * k.s + k.oy, s: f * k.s };
  };

  // ───────────────────────── Rendering ─────────────────────────
  Duel.prototype._quad = function (g, x0, y0, x1, y1, fill) {
    var a = this._project(x0, y0, 0), b = this._project(x1, y0, 0), c = this._project(x1, y1, 0), d = this._project(x0, y1, 0);
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath();
    g.fillStyle = fill; g.fill();
  };
  Duel.prototype._line = function (g, x0, y0, x1, y1, w) {
    var a = this._project(x0, y0, 0), b = this._project(x1, y1, 0);
    g.lineWidth = Math.max(1.5, w * (a.s + b.s) / 2); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  };

  Duel.prototype._venueHtml = function () {
    var t = this.t, self = this, names = t.venues || {}, cur = this._venueId();
    var sel = cur;
    function chip(id, label, locked, title, on, sw) {
      return '<button class="kr-duel-chip' + (on ? " kr-duel-chip--eq" : "") + '" data-duel="venue-' + id + '" aria-pressed="' + (on ? "true" : "false") + '"' + (locked ? ' aria-disabled="true"' : "") + (title ? ' title="' + esc(title) + '"' : "") + ">" + (sw || "") + esc(label) + "</button>";
    }
    var chips = "";
    VENUE_ORDER.forEach(function (id) {
      var V = VENUES[id], locked = self.stage < V.unlock;
      chips += chip(id, names[id] || id, locked, locked ? (t.venueLocked || "Reach opponent {n} to unlock").replace("{n}", V.unlock + 1) : "", sel === id,
        '<i class="kr-duel-swatch" style="background:linear-gradient(135deg,' + V.sky[0] + " 0 35%," + V.court.court + " 35% 70%," + V.court.kitN + ' 70%)"></i>');
    });
    return '<div class="kr-duel-venues" role="group" aria-label="' + esc(t.venueLabel || "Court") + '">' + chips + "</div>" +
      '<p class="kr-muted kr-duel-venuenow">' + esc(this.venueMsg || (t.venueNow || "Playing at: {name}").replace("{name}", names[cur] || cur)) + "</p>";
  };

  // Draw the location behind the baseline. Court geometry and colors are shared.
  Duel.prototype._scene = function (g, V, W, H, horizon, rnd) {
    var size = Math.min(W, H);
    if (V.scene === "skyline") {
      for (var x = -size * 0.05; x < W;) {
        var width = size * (0.08 + rnd() * 0.11);
        var height = size * (0.11 + rnd() * 0.27);
        var top = horizon - height;
        g.fillStyle = rnd() > 0.5 ? "#241b49" : "#342452";
        g.fillRect(x, top, width, height + 5);
        g.fillRect(x + width * 0.38, top - size * 0.04, width * 0.24, size * 0.04);
        g.fillStyle = "#ffcb98";
        for (var wy = top + 10; wy < horizon - 7; wy += 11) {
          for (var wx = x + 7; wx < x + width - 5; wx += 12) {
            if (rnd() > 0.36) g.fillRect(wx, wy, 4, 5);
          }
        }
        x += width + 3;
      }
      return;
    }

    if (V.scene === "garden") {
      // Night hills, round trees with tiny lights, and a pale mist on the horizon.
      g.fillStyle = "#132a45";
      g.beginPath(); g.ellipse(W * 0.2, horizon + size * 0.08, W * 0.5, size * 0.2, 0, 0, Math.PI * 2); g.ellipse(W * 0.85, horizon + size * 0.1, W * 0.45, size * 0.24, 0, 0, Math.PI * 2); g.fill();
      [0.06, 0.2, 0.34, 0.66, 0.8, 0.95].forEach(function (fraction, index) {
        var tx = W * fraction, th = size * (index % 2 ? 0.17 : 0.24), base = horizon + th * 0.06;
        g.strokeStyle = "#1a1f3a"; g.lineCap = "round"; g.lineWidth = th * 0.07;
        g.beginPath(); g.moveTo(tx, base); g.lineTo(tx, base - th * 0.7); g.stroke();
        g.fillStyle = index % 2 ? "#1d4a5a" : "#245a63";
        g.beginPath(); g.arc(tx, base - th * 0.78, th * 0.34, 0, Math.PI * 2); g.fill();
        for (var l = 0; l < 6; l++) {
          var lx = tx + (rnd() - 0.5) * th * 0.5, ly = base - th * 0.78 + (rnd() - 0.5) * th * 0.45;
          var lg = g.createRadialGradient(lx, ly, 0, lx, ly, th * 0.07);
          lg.addColorStop(0, "rgba(255,241,176,0.95)"); lg.addColorStop(1, "rgba(255,241,176,0)");
          g.fillStyle = lg; g.beginPath(); g.arc(lx, ly, th * 0.07, 0, Math.PI * 2); g.fill();
        }
      });
      var mist = g.createLinearGradient(0, horizon - size * 0.08, 0, horizon + size * 0.04);
      mist.addColorStop(0, "rgba(160,190,255,0)"); mist.addColorStop(1, "rgba(160,190,255,0.22)");
      g.fillStyle = mist; g.fillRect(0, horizon - size * 0.08, W, size * 0.12);
      return;
    }

    if (V.scene === "park") {
      g.fillStyle = "#459d84";
      g.beginPath();
      g.ellipse(W * 0.28, horizon + size * 0.09, W * 0.49, size * 0.25, 0, 0, Math.PI * 2);
      g.ellipse(W * 0.82, horizon + size * 0.11, W * 0.43, size * 0.27, 0, 0, Math.PI * 2);
      g.fill();
      // A few distant city blocks make the park feel urban without competing with the rally.
      g.fillStyle = "rgba(40,75,105,0.48)";
      [0.42, 0.50, 0.58].forEach(function (fraction, index) {
        var bw = size * (0.07 + index * 0.018), bh = size * (0.12 + index * 0.05);
        g.fillRect(W * fraction, horizon - bh, bw, bh);
        g.fillStyle = "rgba(255,224,140,0.45)";
        g.fillRect(W * fraction + bw * .22, horizon - bh * .72, bw * .12, bh * .08);
        g.fillStyle = "rgba(40,75,105,0.48)";
      });
    } else {
      // Sunset marker keeps the beach readable and gives the venue a clear identity.
      g.fillStyle = "rgba(255,224,140,0.95)";
      g.beginPath(); g.arc(W * 0.78, horizon - size * 0.10, size * 0.065, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#258bad";
      g.fillRect(0, horizon - size * 0.12, W, size * 0.18);
      g.fillStyle = "#edd49c";
      g.fillRect(0, horizon + size * 0.015, W, size * 0.09);
      g.fillStyle = "rgba(255,247,216,0.75)";
      for (var wave = 0; wave < 15; wave++) {
        var length = size * (0.025 + rnd() * 0.11);
        g.fillRect(rnd() * W, horizon - size * (0.02 + rnd() * 0.09), length, 2);
      }
    }

    [0.08, 0.24, 0.77, 0.93].forEach(function (fraction, index) {
      var x = W * fraction, h = size * (index % 2 ? 0.20 : 0.29);
      var base = horizon + h * 0.08, y = base - h;
      g.strokeStyle = "#584530"; g.lineCap = "round"; g.lineWidth = h * 0.075;
      g.beginPath(); g.moveTo(x, base);
      if (V.scene === "park") {
        g.lineTo(x, y + h * 0.24); g.stroke();
        g.fillStyle = "#195e58";
        g.beginPath(); g.arc(x, y + h * 0.23, h * 0.34, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#3aa176";
        g.beginPath(); g.arc(x - h * 0.13, y + h * 0.12, h * 0.23, 0, Math.PI * 2); g.fill();
      } else {
        var tip = x + (index < 2 ? h * 0.22 : -h * 0.22);
        g.quadraticCurveTo(x, y + h * 0.38, tip, y); g.stroke();
        g.strokeStyle = "#175750"; g.lineWidth = h * 0.062;
        [-1, 1].forEach(function (dir) {
          for (var leaf = 0; leaf < 3; leaf++) {
            g.beginPath(); g.moveTo(tip, y);
            g.quadraticCurveTo(tip + dir * h * 0.28, y - h * (0.23 - leaf * 0.08), tip + dir * h * (0.40 - leaf * 0.07), y + h * leaf * 0.14);
            g.stroke();
          }
        });
      }
    });
  };

  Duel.prototype._drawBackground = function (previewId) {
    var id = previewId || this._venueId(), V = VENUES[id] || VENUES.park, W = this.W, H = this.H, dpr = this.dpr;
    var C = V.court;
    var c = document.createElement("canvas"); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    var g = c.getContext("2d"); g.scale(dpr, dpr);
    var horizon = this._project(0, CL + 16, 0).y, i, self = this;
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    // Sky
    var sky = g.createLinearGradient(0, 0, 0, Math.max(60, horizon));
    sky.addColorStop(0, V.sky[0]); sky.addColorStop(1, V.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (V.stars) {
      for (i = 0; i < 90; i++) {
        var sr = rnd() < 0.12 ? 1.6 : 0.9;
        g.globalAlpha = 0.35 + rnd() * 0.65; g.fillStyle = rnd() < 0.2 ? "#ffe9a8" : "#ffffff";
        g.beginPath(); g.arc(rnd() * W, rnd() * horizon * 0.95, sr, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    if (V.aurora) {
      // Soft ribbons of light: two curved bands, painted once.
      [["120,255,214", 0.34, 0.30], ["201,166,255", 0.24, 0.52]].forEach(function (band, k) {
        var y0 = horizon * band[2], amp = horizon * 0.10;
        var ag = g.createLinearGradient(0, y0 - amp * 2, 0, y0 + amp * 2);
        ag.addColorStop(0, "rgba(" + band[0] + ",0)"); ag.addColorStop(0.5, "rgba(" + band[0] + "," + band[1] + ")"); ag.addColorStop(1, "rgba(" + band[0] + ",0)");
        g.fillStyle = ag; g.beginPath(); g.moveTo(0, y0 + amp);
        g.bezierCurveTo(W * 0.3, y0 - amp * (2 - k), W * 0.62, y0 + amp * 1.6, W, y0 - amp * 0.6);
        g.lineTo(W, y0 + amp * 1.4); g.bezierCurveTo(W * 0.62, y0 + amp * 3, W * 0.3, y0 + amp * 0.2, 0, y0 + amp * 2.6); g.closePath(); g.fill();
      });
    }
    if (V.glow) {
      var gx = W * V.glow[0], gy = horizon * V.glow[1], gl = g.createRadialGradient(gx, gy, 4, gx, gy, W * V.glow[3]);
      gl.addColorStop(0, "rgba(" + V.glow[2] + ",0.95)"); gl.addColorStop(0.12, "rgba(" + V.glow[2] + ",0.5)"); gl.addColorStop(1, "rgba(" + V.glow[2] + ",0)");
      g.fillStyle = gl; g.fillRect(0, 0, W, horizon + 10);
    }
    if (V.moon) {
      var mx = W * V.glow[0], my = horizon * V.glow[1], mr = Math.max(7, Math.min(W, H) * 0.035);
      var mg = g.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
      mg.addColorStop(0, "#fffdf0"); mg.addColorStop(1, "#e9e1c4");
      g.fillStyle = mg; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
      g.fillStyle = "rgba(190,180,150,0.35)"; g.beginPath(); g.arc(mx + mr * 0.3, my + mr * 0.15, mr * 0.22, 0, 7); g.arc(mx - mr * 0.25, my - mr * 0.3, mr * 0.14, 0, 7); g.fill();
    }
    if (V.clouds) {
      g.fillStyle = "rgba(255,255,255,0.85)";
      [[0.18, 0.3, 1], [0.55, 0.16, 0.7], [0.36, 0.55, 0.55]].forEach(function (cl) {
        var cx = W * cl[0], cy = horizon * cl[1], r = W * 0.055 * cl[2];
        g.beginPath(); g.ellipse(cx, cy, r * 1.9, r * 0.62, 0, 0, 7); g.ellipse(cx - r * 0.9, cy + r * 0.12, r, r * 0.5, 0, 0, 7); g.ellipse(cx + r * 0.8, cy - r * 0.3, r * 1.1, r * 0.7, 0, 0, 7); g.fill();
      });
    }
    this._scene(g, V, W, H, horizon, rnd);
    // Grandstand behind the far baseline
    var st0 = this._project(-CW - 11, CL + 9, 0), st1 = this._project(CW + 11, CL + 9, 0), sh = Math.max(25, 8 * st0.s);
    var sg = g.createLinearGradient(0, st0.y - sh, 0, st0.y);
    sg.addColorStop(0, V.stand[0]); sg.addColorStop(1, V.stand[1]);
    g.fillStyle = sg; g.beginPath(); g.roundRect ? g.roundRect(st0.x, st0.y - sh, st1.x - st0.x, sh, 10) : g.rect(st0.x, st0.y - sh, st1.x - st0.x, sh); g.fill();
    var cols = V.crowd, rows = 4, dot = Math.max(1.8, sh / 24);
    for (var r = 0; r < rows; r++) for (var x = st0.x + dot * 2; x < st1.x - dot * 2; x += dot * 2.7) {
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      g.beginPath(); g.arc(x + (r % 2) * dot * 1.3, st0.y - sh + dot * 2 + r * (sh - dot * 3) / rows + rnd() * 2, dot, 0, 7); g.fill();
    }
    // Ground: a soft gradient with gentle stripes, then a texture that says grass, sand, deck or moss.
    this._quad(g, -90, -CL - 14, 90, CL + 12, V.ground[0]);
    for (i = 0; i < 14; i++) { var ya = -CL - 14 + i * 5; if (i % 2) this._quad(g, -90, ya, 90, ya + 5, V.ground[1]); }
    this._floorTexture(g, V, rnd);
    // Sponsor boards
    var bd0 = this._project(-CW - 9, CL + 7, 0), bd1 = this._project(CW + 9, CL + 7, 0), bh = Math.max(12, 2.6 * bd0.s);
    g.fillStyle = V.board[0]; g.fillRect(bd0.x, bd0.y - bh, bd1.x - bd0.x, bh);
    g.fillStyle = V.board[1]; g.font = "800 " + Math.round(bh * 0.62) + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    var name = String(this.opts.appName || "DINK DUEL").toUpperCase();
    // The names sit at the quarters, never in the middle where the opponent's head stands. On a narrow screen only the
    // left one is drawn: the power chip sits over the right end of the board there.
    var bw = bd1.x - bd0.x, two = W >= 600 && g.measureText(name).width * 2.6 < bw;
    g.fillText(name, W / 2 - bw / 4, bd0.y - bh / 2);
    if (two) g.fillText(name, W / 2 + bw / 4, bd0.y - bh / 2);
    if (V.lights) this._fairyLights(g, V, st0, st1, sh);
    // Court apron + playing surface (each court has its own colors; the kitchen stays the warm zone)
    if (C.rim) {
      // A soft halo around the court at night.
      g.save(); g.shadowColor = "rgba(" + C.rim + ",0.85)"; g.shadowBlur = Math.max(10, Math.min(W, H) * 0.05);
      this._quad(g, -CW - 3, -CL - 4.5, CW + 3, CL + 4.5, C.apron); g.restore();
    }
    this._quad(g, -CW - 3, -CL - 4.5, CW + 3, CL + 4.5, C.apron);
    this._quad(g, -CW, -CL, CW, CL, C.court);
    this._quad(g, -CW, -KIT, CW, 0, C.kitN);
    this._quad(g, -CW, 0, CW, KIT, C.kitF);
    // Fine grain on the surface, so it reads as a real court and not a flat shape.
    g.save(); this._quad(g, -CW - 3, -CL - 4.5, CW + 3, CL + 4.5, "rgba(0,0,0,0)"); g.clip();
    for (i = 0; i < 260; i++) {
      var gp = this._project(-CW - 3 + rnd() * (2 * CW + 6), -CL - 4.5 + rnd() * (2 * CL + 9), 0);
      g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,40,0.07)";
      g.fillRect(gp.x, gp.y, Math.max(1, gp.s * 0.18), Math.max(1, gp.s * 0.12));
    }
    g.restore();
    // Light falloff toward the far end, plus a pool of light on the near half.
    var a = this._project(0, -CL, 0), b = this._project(0, CL, 0);
    var sheen = g.createLinearGradient(0, b.y, 0, a.y);
    sheen.addColorStop(0, "rgba(10,20,60,0.22)"); sheen.addColorStop(0.5, "rgba(255,255,255,0)"); sheen.addColorStop(1, "rgba(255,255,255,0.10)");
    this._quad(g, -CW - 3, -CL - 4.5, CW + 3, CL + 4.5, sheen);
    // Lines
    g.strokeStyle = C.line; g.lineCap = "round";
    var L = 0.28;
    this._line(g, -CW, -CL, CW, -CL, L); this._line(g, -CW, CL, CW, CL, L);
    this._line(g, -CW, -CL, -CW, CL, L); this._line(g, CW, -CL, CW, CL, L);
    this._line(g, -CW, -KIT, CW, -KIT, L); this._line(g, -CW, KIT, CW, KIT, L);
    this._line(g, 0, -CL, 0, -KIT, L); this._line(g, 0, KIT, 0, CL, L);
    // Night courts: small lights along the apron edges, visible even in portrait where the scenery is off screen.
    if (C.rim) {
      for (var ly = -CL - 4; ly <= CL + 4; ly += 2.6) [-1, 1].forEach(function (sd) {
        var lp = self._project(sd * (CW + 2.6), ly, 0), lr = Math.max(1.2, lp.s * 0.13);
        var lg = g.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, lr * 5);
        lg.addColorStop(0, "rgba(" + C.rim + ",0.55)"); lg.addColorStop(1, "rgba(" + C.rim + ",0)");
        g.fillStyle = lg; g.beginPath(); g.arc(lp.x, lp.y, lr * 5, 0, 7); g.fill();
        g.fillStyle = "#fffdf2"; g.beginPath(); g.arc(lp.x, lp.y, lr, 0, 7); g.fill();
      });
    }
    // Keep the kitchen zone readable through its court markings only; no large word on the surface.
    // A light vignette pulls the eye to the court.
    var vg = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(5,8,30,0.28)");
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (previewId) return c;
    this._bgVenue = id;
    this._bg = c;
  };

  // Ground texture beside the court: mown grass with flowers, sand with shells, deck planks, or glowing moss flowers.
  Duel.prototype._floorTexture = function (g, V, rnd) {
    var i, p, side, x, y;
    var spot = function (lo) { side = rnd() < 0.5 ? -1 : 1; x = side * (CW + lo + rnd() * 26); y = -CL - 10 + rnd() * (2 * CL + 15); return x; };
    if (V.floor === "sand") {
      for (i = 0; i < 520; i++) { p = this._project(-60 + rnd() * 120, -CL - 12 + rnd() * (2 * CL + 19), 0); g.fillStyle = rnd() < 0.5 ? "rgba(255,248,225,0.55)" : "rgba(150,110,60,0.25)"; g.fillRect(p.x, p.y, Math.max(1, p.s * 0.14), Math.max(1, p.s * 0.1)); }
      for (i = 0; i < 14; i++) { spot(5); p = this._project(x, y, 0); g.fillStyle = rnd() < 0.5 ? "#fff3e0" : "#ffc9b5"; g.beginPath(); g.ellipse(p.x, p.y, p.s * 0.5, p.s * 0.32, 0, 0, 7); g.fill(); }
      return;
    }
    if (V.floor === "deck") {
      g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1;
      for (i = -60; i <= 60; i += 3) { var d0 = this._project(i, -CL - 14, 0), d1 = this._project(i, CL + 8, 0); g.beginPath(); g.moveTo(d0.x, d0.y); g.lineTo(d1.x, d1.y); g.stroke(); }
      // Planters with small lights at the court corners.
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (k) {
        var q = this._project(k[0] * (CW + 6), k[1] * (CL + 1), 0), w = q.s * 2.4;
        g.fillStyle = "#3b2a4f"; g.fillRect(q.x - w / 2, q.y - w * 0.45, w, w * 0.45);
        g.fillStyle = "#2f8a5f"; g.beginPath(); g.arc(q.x, q.y - w * 0.5, w * 0.45, Math.PI, 0); g.fill();
      }, this);
      return;
    }
    var blooms = V.bloom || ["#ffffff"], glowing = V.floor === "moss";
    if (V.floor === "grass") {
      for (i = 0; i < 380; i++) { p = this._project(-70 + rnd() * 140, -CL - 12 + rnd() * (2 * CL + 19), 0); g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,60,20,0.12)"; g.fillRect(p.x, p.y, Math.max(1, p.s * 0.1), Math.max(1.5, p.s * 0.28)); }
    } else {
      for (i = 0; i < 300; i++) { p = this._project(-70 + rnd() * 140, -CL - 12 + rnd() * (2 * CL + 19), 0); g.fillStyle = rnd() < 0.5 ? "rgba(120,255,214,0.06)" : "rgba(0,0,0,0.15)"; g.fillRect(p.x, p.y, Math.max(1, p.s * 0.14), Math.max(1, p.s * 0.14)); }
    }
    // Little flowers in clusters beside the court (they glow in the enchanted garden).
    for (i = 0; i < 22; i++) {
      spot(4.5);
      for (var f = 0; f < 4; f++) {
        p = this._project(x + (rnd() - 0.5) * 2.4, y + (rnd() - 0.5) * 2.4, 0);
        var fr = Math.max(1.4, p.s * 0.22), col = blooms[Math.floor(rnd() * blooms.length)];
        if (glowing) {
          var hg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, fr * 4);
          hg.addColorStop(0, col); hg.addColorStop(1, "rgba(0,0,0,0)");
          g.globalAlpha = 0.45; g.fillStyle = hg; g.beginPath(); g.arc(p.x, p.y, fr * 4, 0, 7); g.fill(); g.globalAlpha = 1;
        }
        g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, fr, 0, 7); g.fill();
      }
    }
  };

  // A garland of warm bulbs draped along the top of the grandstand.
  Duel.prototype._fairyLights = function (g, V, st0, st1, sh) {
    var spans = 4, w = (st1.x - st0.x) / spans, bh = sh / 3, sag = Math.max(4, sh * 0.16), top = st0.y - sh - sag * 0.6, n = 9;
    g.strokeStyle = "rgba(20,20,30,0.55)"; g.lineWidth = 1;
    for (var s = 0; s < spans; s++) {
      var x0 = st0.x + s * w;
      g.beginPath(); g.moveTo(x0, top); g.quadraticCurveTo(x0 + w / 2, top + sag * 2, x0 + w, top); g.stroke();
      for (var i = 1; i < n; i++) {
        var t = i / n, x = x0 + w * t, y = top + sag * 2 * 2 * t * (1 - t), r = Math.max(1.3, bh * 0.12);
        var hg = g.createRadialGradient(x, y, 0, x, y, r * 5);
        hg.addColorStop(0, V.lights); hg.addColorStop(1, "rgba(255,220,150,0)");
        g.globalAlpha = 0.55; g.fillStyle = hg; g.beginPath(); g.arc(x, y, r * 5, 0, 7); g.fill();
        g.globalAlpha = 1; g.fillStyle = "#fffbe8"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
    }
  };

  // The only moving part of the scenery: a few fireflies beside the court in the enchanted garden.
  // They live in world space outside the sidelines and are mint, so they never look like the yellow ball.
  Duel.prototype._drawAmbient = function (g, previewId) {
    var V = VENUES[previewId || this._venueId()];
    if (!V || !V.fireflies) return;
    var t = reducedMotion() ? 0 : (this.now || 0);
    for (var i = 0; i < 16; i++) {
      var ph = i * 1.7, side = i % 2 ? 1 : -1;
      var wx = side * (CW + 4.5 + ((i * 0.37) % 1) * 9 + Math.sin(t * 0.5 + ph) * 1.2);
      var wy = -CL + ((i * 0.293 + 0.07) % 1) * (2 * CL + 6) + Math.cos(t * 0.4 + ph) * 1.5;
      var p = this._project(wx, wy, 1.5 + ((i * 0.61) % 1) * 3 + Math.sin(t * 0.9 + ph) * 0.4);
      if (p.x < -10 || p.x > this.W + 10) continue;
      var a = 0.3 + 0.7 * Math.max(0, Math.sin(t * 1.3 + ph * 2)), r = Math.max(1.4, p.s * 0.16);
      var hg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 6);
      hg.addColorStop(0, "rgba(150,255,220," + (0.5 * a).toFixed(2) + ")"); hg.addColorStop(1, "rgba(150,255,220,0)");
      g.fillStyle = hg; g.beginPath(); g.arc(p.x, p.y, r * 6, 0, 7); g.fill();
      g.fillStyle = "rgba(225,255,245," + a.toFixed(2) + ")"; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
    }
  };

  Duel.prototype._drawNet = function (g) {
    var xl = -CW - 1, xr = CW + 1, n = 14, i;
    // Shadow on the near side
    this._quad(g, xl, -1.5, xr, 0, "rgba(0,0,30,0.18)");
    var top = [], bot = [];
    for (i = 0; i <= n; i++) { var x = lerp(xl, xr, i / n), sag = 0.18 * (1 - Math.pow(2 * i / n - 1, 2)); top.push(this._project(x, 0, NET_H - sag)); bot.push(this._project(x, 0, 0.15)); }
    g.beginPath(); g.moveTo(top[0].x, top[0].y);
    for (i = 1; i <= n; i++) g.lineTo(top[i].x, top[i].y);
    for (i = n; i >= 0; i--) g.lineTo(bot[i].x, bot[i].y);
    g.closePath(); g.fillStyle = "rgba(12,22,58,0.42)"; g.fill();
    g.strokeStyle = "rgba(255,255,255,0.32)"; g.lineWidth = 1;
    g.beginPath();
    for (i = 0; i <= n; i++) { g.moveTo(top[i].x, top[i].y); g.lineTo(bot[i].x, bot[i].y); }
    for (var r = 1; r < 4; r++) { g.moveTo(lerp(top[0].x, bot[0].x, r / 4), lerp(top[0].y, bot[0].y, r / 4)); for (i = 1; i <= n; i++) g.lineTo(lerp(top[i].x, bot[i].x, r / 4), lerp(top[i].y, bot[i].y, r / 4)); }
    g.stroke();
    g.strokeStyle = "#ffffff"; g.lineWidth = Math.max(3, 0.34 * top[0].s); g.lineJoin = "round";
    g.beginPath(); g.moveTo(top[0].x, top[0].y); for (i = 1; i <= n; i++) g.lineTo(top[i].x, top[i].y); g.stroke();
    // Posts
    [xl, xr].forEach(function (px) {
      var a = this._project(px, 0, 0), b = this._project(px, 0, NET_H + 0.3);
      g.strokeStyle = "#0e1b3d"; g.lineWidth = Math.max(4, 0.5 * a.s); g.lineCap = "round";
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      g.strokeStyle = "#ffd60a"; g.lineWidth = Math.max(2, 0.22 * a.s);
      g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x, b.y + 0.01); g.stroke();
    }, this);
  };

  Duel.prototype._drawActor = function (g, a) {
    var p = this._project(a.x, a.y, 0), sc = p.s * (this.H / this.W > 1.25 ? 0.142 : 0.112) * (a.skill && a.skill.boss ? 1.35 : (a.team === 1 ? 1.2 : 1)), sp = Math.hypot(a.vx, a.vy), b = this.ball;
    // The serve is underhand: the server waits with the paddle low, then swings from low to high.
    var state = this.now < a.swingAnim ? (a.serveSwing ? "swingServe" : "swingForehand") : this.phase === "serve" && a === this.server && b && b.held ? "serveReady" : (sp > 1.5 ? (Math.abs(a.vx) > Math.abs(a.vy) ? (a.vx < 0 ? "runLeft" : "runRight") : "running") : "idle");
    // Between shots the paddle stays in the strong hand (a front view mirrors it); it crosses over only for a ball clearly on the other side.
    var hand = a.pal && a.pal.hand === "left" ? -1 : 1, handSide = a.team === 0 ? hand : -hand;
    if (this.now >= a.swingAnim) a.side = b && b.live && !b.dead && Math.abs(b.x - a.x) > 1.5 ? (b.x >= a.x ? 1 : -1) : handSide;
    // Body language: celebrate or slump after a point, crouch ready while the ball is coming.
    var since = this.now - this.phaseAt;
    if (this.phase === "point" && this._pointTeam != null && since > 0.2 && since < 1.3 && this.now >= a.swingAnim && sp < 1.5) {
      // Winners: partners in doubles tap paddles once they meet; a singles winner pats the paddle with the free hand.
      var c = this._cheer, mate = c && c.mates.indexOf(a) >= 0;
      if (a.team !== this._pointTeam) state = "slump";
      else if (mate && c.met) { state = "tap"; a.side = a.cheerSide || 1; }
      else if (!c && this.mode !== "doubles") state = since < 0.75 ? "clap" : "cheer";
      else state = "cheer";
    }
    else if (state === "idle" && this.phase === "rally" && b && b.live && !b.dead && b.lastHitTeam !== a.team) state = "ready";
    if (a.skill && a.skill.boss) {
      var rg = !!this._rage, pu = Math.sin(this.now * (rg ? 12 : 4));
      this._ring(g, a.x, a.y, 3.2 + pu * 0.18, 0, Math.PI * 2, true);
      g.save(); g.fillStyle = "rgba(255,59,59," + (rg ? 0.3 : 0.18) + ")"; g.fill(); g.strokeStyle = "rgba(255,90,90,0.95)"; g.lineWidth = 3; g.stroke(); g.restore();
      if (rg && this.fx && !this.fx.reduced && Math.random() < 0.5) { var bp = this._project(a.x, a.y, 4); this.fx.burst(bp.x + (Math.random() - 0.5) * 20, bp.y, ["#ff3b3b", "#ffd60a"], 1, { speed: 50, up: 120, life: 520, gravity: -60, size: 2.6 }); }
      // The tell: a "!" over the boss from the moment it plans its signature lob until it hits it.
      if (a.sig && b && b.live && !b.dead) {
        var fs = clamp(28 * sc, 18, 44), bang = 1 + (this.fx && this.fx.reduced ? 0 : Math.abs(Math.sin(this.now * 10)) * 0.2);
        g.save(); g.font = "900 " + Math.round(fs * bang) + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "bottom";
        g.lineWidth = 4; g.strokeStyle = "#0b1026"; g.fillStyle = "#ffd60a";
        g.strokeText("!", p.x, p.y - 100 * sc); g.fillText("!", p.x, p.y - 100 * sc); g.restore();
      }
    }
    if (a.attack && b && b.live && !b.dead && a.planId === b.id && b.lastHitTeam === 0 && a.mine && !a.leave) {
      var warn = Math.round(clamp(18 * sc, 12, 26));
      g.save(); g.font = "900 " + warn + "px system-ui, sans-serif"; g.textAlign = "center";
      g.lineWidth = 3; g.strokeStyle = window.KR_CONFIG.canvas.colors.courtBg; g.fillStyle = window.KR_CONFIG.canvas.colors.ballDefault;
      g.strokeText(this.t.attackTell, p.x, p.y - 100 * sc); g.fillText(this.t.attackTell, p.x, p.y - 100 * sc); g.restore();
    }
    // A lob opponent's tell: LOB over its head from the moment it plans the lob until it hits it.
    if (a.lobPlan && b && b.live && !b.dead) {
      var lfs = clamp(20 * sc, 14, 32);
      g.save(); g.font = "900 " + Math.round(lfs) + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "bottom";
      g.lineWidth = 4; g.strokeStyle = "#0b1026"; g.fillStyle = "#ffd60a";
      g.strokeText(this.t.lobWord || "LOB", p.x, p.y - 100 * sc); g.fillText(this.t.lobWord || "LOB", p.x, p.y - 100 * sc); g.restore();
    }
    // The special shot lights its hitter up for as long as the ball is on its way.
    var aura = a.human && ((this._cine && (this.realNow || 0) - this._cine.t < 0.9) || (b && b.special && b.lastHitTeam === a.team && b.live && !b.dead)) ? POWER_RGB[this._equippedKey()] || "" : "";
    if (window.KR_CHARACTERS) {
      window.KR_CHARACTERS.draw(g, { x: p.x, y: p.y - 22 * sc, scale: sc, now: this.now * 1000, swingT: 1 - (a.swingAnim - this.now) / 0.3,
        state: state, side: a.side, facing: a.team === 0 ? "back" : "front", role: a.team === 0 ? "player" : "opponent", palette: a.pal,
        lookX: b ? clamp((b.x - a.x) / 8, -1, 1) : 0, aura: aura, still: !!(this.fx && this.fx.reduced) });
    } else { g.fillStyle = a.pal.jerseyB; g.beginPath(); g.arc(p.x, p.y - 30 * sc, 14 * sc, 0, 7); g.fill(); }
    if (a.human) {
      var bob = Math.sin(this.now * 5) * 2;
      g.fillStyle = "#ffd60a"; g.strokeStyle = "#0b1026"; g.lineWidth = 1.5;
      var ty = p.y - 70 * sc + bob;
      g.beginPath(); g.moveTo(p.x, ty + 9); g.lineTo(p.x - 7, ty); g.lineTo(p.x + 7, ty); g.closePath(); g.fill(); g.stroke();
      this._drawSpecialPips(g, p.x, ty - 9);
    }
  };

  // The energy gauge over your player: one segment per energy. When it is full it glows gold, and a gold circle at your
  // feet says the super is ready (double tap). Hidden in the Daily Duel and when no super is equipped.
  Duel.prototype._drawSpecialPips = function (g, x, y) {
    if (!this._equippedKey() || this.daily || this.phase === "menu" || this._pw("any")) return;
    var max = this._chargeMax(), n = this._superShot ? max : Math.min(max, this.charge || 0), ready = n >= max, calm = !this.fx || this.fx.reduced;
    var pop = this._specialPipAt != null ? clamp((this.now - this._specialPipAt) / 0.25, 0, 1) : 1;
    var sw = 11, sh = 5, gap = 2, w = max * sw + (max - 1) * gap, x0 = x - w / 2;
    g.save();
    if (ready && !calm) {
      var gl = 0.35 + Math.sin(this.now * 7) * 0.2;
      g.fillStyle = "rgba(255,214,10," + gl.toFixed(2) + ")"; g.fillRect(x0 - 4, y - sh / 2 - 4, w + 8, sh + 8);
    }
    for (var i = 0; i < max; i++) {
      var sx = x0 + i * (sw + gap), on = i < n, grow = on && i === n - 1 && !calm ? (1 - pop) * 2 : 0;
      g.fillStyle = on ? "#ffd60a" : "rgba(11,16,38,0.55)";
      g.fillRect(sx - grow, y - sh / 2 - grow, sw + grow * 2, sh + grow * 2);
      g.lineWidth = 1.2; g.strokeStyle = on ? "#ffffff" : "rgba(255,255,255,0.7)";
      g.strokeRect(sx - grow, y - sh / 2 - grow, sw + grow * 2, sh + grow * 2);
    }
    if (ready && this.human) {
      var f = this._project(this.human.x, this.human.y, 0), pulse = calm ? 0 : Math.sin(this.now * 6) * 0.08;
      g.strokeStyle = "#ffd60a"; g.lineWidth = 3;
      g.beginPath(); g.ellipse(f.x, f.y, 1.6 * f.s * (1 + pulse), 0.62 * f.s * (1 + pulse), 0, 0, 7); g.stroke();
      g.font = "900 12px system-ui, -apple-system, 'Segoe UI', sans-serif"; g.textAlign = "center"; g.textBaseline = "bottom";
      g.lineWidth = 3; g.strokeStyle = "rgba(11,16,38,0.8)"; g.strokeText("SUPER", x, y - sh / 2 - 5);
      g.fillStyle = "#ffd60a"; g.fillText("SUPER", x, y - sh / 2 - 5);
    }
    g.restore();
  };

  // Special cut-in: a slanted band in the character's colour with their portrait and the move's name.
  // It slides in, holds, and slides out the way it was going; under reduced motion it only fades.
  Duel.prototype._drawCine = function (g) {
    var c = this._cine; if (!c) return;
    var age = (this.realNow || 0) - c.t, D = 1.15;
    if (age > D) { this._cine = null; return; }
    if (age < 0) return;
    var W = this.W, H = this.H, calm = !this.fx || this.fx.reduced, off = 0, alpha = 1;
    if (calm) alpha = age < 0.15 ? age / 0.15 : age > D - 0.3 ? Math.max(0, (D - age) / 0.3) : 1;
    else if (age < 0.22) { var qi = age / 0.22; off = -W * Math.pow(1 - qi, 3); }
    else if (age > 0.86) { var qo = (age - 0.86) / (D - 0.86); off = W * qo * qo; alpha = 1 - qo * 0.6; }
    var bh = clamp(H * 0.13, 62, 104), y = H * 0.27, s = W * 0.04, rgb = c.rgb;
    g.save(); g.globalAlpha = alpha; g.translate(off, 0);
    g.beginPath(); g.moveTo(-12, y + s); g.lineTo(W + 12, y - s); g.lineTo(W + 12, y - s + bh); g.lineTo(-12, y + s + bh); g.closePath();
    var gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, "rgba(" + rgb + ",0.96)"); gr.addColorStop(1, "rgba(" + rgb + ",0.72)");
    g.fillStyle = gr; g.fill();
    g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,0.85)"; g.stroke();
    g.save(); g.clip();
    g.fillStyle = "rgba(11,16,38,0.22)"; g.fillRect(-12, y - s, W + 24, bh * 0.18 + s * 2);
    if (!calm) {
      g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 2;
      for (var i = 0; i < 7; i++) {
        var lx = ((i * 0.17 + age * 2.4) % 1.2) * W - W * 0.1, ly = y + bh * (0.15 + (i % 4) * 0.22);
        g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + W * 0.12, ly - s * 0.24); g.stroke();
      }
    }
    var P = this._player(), px = Math.min(W * 0.18, 120), sc = bh / 52;
    if (window.KR_CHARACTERS && this.human) window.KR_CHARACTERS.draw(g, { x: px, y: y + bh * 0.48, scale: sc, now: (this.realNow || 0) * 1000, state: "cheer", side: 1, facing: "front", role: "player", palette: this.human.pal, aura: rgb, still: calm });
    g.restore();
    var tx = px + bh * 0.75, big = Math.round(clamp(bh * 0.36, 22, 38)), small = Math.round(clamp(bh * 0.18, 11, 16));
    g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = "700 " + small + "px system-ui, -apple-system, 'Segoe UI', sans-serif";
    g.fillStyle = "#ffffff"; g.fillText(this._pname(P).toUpperCase(), tx, y + bh * 0.3);
    g.font = "italic 900 " + big + "px system-ui, -apple-system, 'Segoe UI', sans-serif";
    g.lineWidth = Math.max(3, big * 0.16); g.strokeStyle = "rgba(11,16,38,0.75)";
    var name = this._specialName(c.kind);
    g.strokeText(name, tx, y + bh * 0.62); g.fillStyle = "#ffffff"; g.fillText(name, tx, y + bh * 0.62);
    g.restore();
  };

  Duel.prototype._drawBall = function (g) {
    var b = this.ball; if (!b) return;
    var gp = this._project(b.x, b.y, 0), p = this._project(b.x, b.y, b.z + BALL_R), r = Math.max(4, 0.46 * p.s);
    g.fillStyle = "rgba(0,0,30," + clamp(0.42 - b.z * 0.02, 0.12, 0.42).toFixed(2) + ")";
    g.beginPath(); g.ellipse(gp.x, gp.y, r * 1.15, r * 0.48, 0, 0, 7); g.fill();
    var boosted = this._pw("any") && b.lastHitTeam === 0 && b.live && !b.dead, prgb = boosted ? POWER_RGB[this.power.key] : "";
    // A special shot gets its own trail and glow; a curved ball gets a lavender trail so the curve reads.
    var sk = b.special && b.live && !b.dead ? b.special : "", calm = !this.fx || this.fx.reduced;
    if (this._highIncoming()) { boosted = true; prgb = "255,190,0"; }   // a high ball to attack glows gold
    if (sk) { boosted = true; prgb = (b.lastHitTeam === 0 && POWER_RGB[this._equippedKey()]) || "255,214,10"; }
    var tcol = sk === "rainbow" && !calm ? "hsl(" + Math.round((this.now * 520) % 360) + ",100%,66%)" : boosted ? "rgb(" + prgb + ")" : (b.spin && !b.bounces) ? "#cbb8ff" : "#f4ff8a";
    if (this.fx && b.live && !b.dead) { this.fx.trailPush(b.id, p.x, p.y, sk ? r * 1.35 : r, tcol); this.fx.drawTrail(g, 0); }
    if (sk === "laser" && !b.bounces && b.from) {
      var fp = this._project(b.from.x, b.from.y, b.from.z);
      g.save(); g.globalAlpha = 0.55; g.strokeStyle = "rgb(" + prgb + ")"; g.lineWidth = Math.max(2, r * 0.45); g.lineCap = "round";
      g.beginPath(); g.moveTo(fp.x, fp.y); g.lineTo(p.x, p.y); g.stroke(); g.restore();
    }
    if (sk && !calm && Math.random() < 0.5) {
      var cols = { meteor: ["#ff7a2e", "#ffd60a"], feather: ["#ffffff", "rgb(" + prgb + ")"], bolt: ["#ffffff", "#9af0c4"] }[sk] || ["rgb(" + prgb + ")", "#ffffff"];
      this.fx.burst(p.x, p.y, cols, 1, { speed: sk === "feather" ? 30 : 90, up: sk === "meteor" ? 60 : 20, life: 420, gravity: sk === "feather" ? -40 : 60, size: 2.4 });
    }
    if (boosted) {
      var gr2 = sk ? 3.8 : 2.8;
      g.save(); g.globalCompositeOperation = "lighter";
      var gl = g.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * gr2);
      gl.addColorStop(0, "rgba(" + prgb + ",0.6)"); gl.addColorStop(1, "rgba(" + prgb + ",0)");
      g.fillStyle = gl; g.beginPath(); g.arc(p.x, p.y, r * gr2, 0, 7); g.fill(); g.restore();
    }
    var pulse = this._hitPulse, squash = 0;
    if (pulse) {
      var age = this.now - pulse.t;
      if (age < 0.34) {
        var q = age / 0.34, pr = r * (1.4 + q * (pulse.smash ? 5.2 : 3.4));
        g.save(); g.globalAlpha = (1 - q) * 0.9; g.strokeStyle = pulse.smash ? "#ffd60a" : "#f4ff8a"; g.lineWidth = Math.max(2, r * 0.28);
        g.beginPath(); g.arc(p.x, p.y, pr, 0, Math.PI * 2); g.stroke(); g.restore();
        // White impact flash on the player's contact (skipped under reduced motion), and the ball squashes for a moment.
        var fage = (this.realNow || 0) - (pulse.rt || 0);
        if (pulse.human && !calm && fage < HIT_FLASH) {
          var fq = fage / HIT_FLASH, fa = 1 - fq * fq, fr = r * (pulse.smash ? 5.6 : 4.6) * (0.75 + fq * 0.45);
          g.save();
          var fl = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, fr);
          fl.addColorStop(0, "rgba(255,255,255," + fa.toFixed(2) + ")"); fl.addColorStop(0.35, "rgba(255,255,235," + (0.8 * fa).toFixed(2) + ")"); fl.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = fl; g.beginPath(); g.arc(p.x, p.y, fr, 0, 7); g.fill();
          // A white four-point star on top, the classic "contact" mark of fighting games.
          var sl = fr * 1.25, sw2 = Math.max(2, r * 0.45);
          g.fillStyle = "rgba(255,255,255," + fa.toFixed(2) + ")"; g.beginPath();
          g.moveTo(p.x - sl, p.y); g.lineTo(p.x, p.y - sw2); g.lineTo(p.x + sl, p.y); g.lineTo(p.x, p.y + sw2); g.closePath();
          g.moveTo(p.x, p.y - sl * 0.8); g.lineTo(p.x + sw2, p.y); g.lineTo(p.x, p.y + sl * 0.8); g.lineTo(p.x - sw2, p.y); g.closePath();
          g.fill(); g.restore();
        }
        if (!calm && fage < 0.12) squash = 1 - fage / 0.12;
      } else this._hitPulse = null;
    }
    var gr = g.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    gr.addColorStop(0, "#fdffb8"); gr.addColorStop(0.6, "#e6ff2e"); gr.addColorStop(1, "#a6c400");
    g.fillStyle = gr; g.beginPath();
    if (squash) {
      // Stretched along its flight, flattened across it.
      var np = this._project(b.x + b.vx * 0.05, b.y + b.vy * 0.05, b.z + BALL_R + b.vz * 0.05), ang = Math.atan2(np.y - p.y, np.x - p.x) || 0;
      g.ellipse(p.x, p.y, r * (1 + 0.38 * squash), r * (1 - 0.26 * squash), ang, 0, 7);
    } else g.arc(p.x, p.y, r, 0, 7);
    g.fill();
    g.strokeStyle = "#0b1026"; g.lineWidth = 1.4; g.stroke();
    this._ballScreen = p;
  };

  // Wind level: light streaks blowing across, and a small label with the direction (static label only under reduced motion).
  Duel.prototype._drawWind = function (g) {
    var w = this._wind; if (!w || this.phase === "menu") return;
    var W = this.W, H = this.H, dir = w > 0 ? 1 : -1, k = Math.abs(w) / WIND_ACC, calm = !this.fx || this.fx.reduced;
    g.save();
    if (!calm) {
      g.strokeStyle = "rgba(255,255,255," + (0.12 + 0.12 * k).toFixed(2) + ")"; g.lineWidth = 1.6; g.lineCap = "round";
      for (var i = 0; i < 9; i++) {
        var x = ((i * 0.37 + this.now * (0.16 + (i % 3) * 0.06) * (0.6 + k)) % 1.3) - 0.15;
        if (dir < 0) x = 1 - x;
        var y = H * (0.2 + ((i * 0.083) % 0.55)), len = W * (0.05 + 0.03 * (i % 2));
        g.beginPath(); g.moveTo(x * W, y); g.lineTo(x * W - dir * len, y); g.stroke();
      }
    }
    var size = Math.round(clamp(W * 0.032, 12, 16));
    g.font = "800 " + size + "px system-ui, -apple-system, 'Segoe UI', sans-serif"; g.textBaseline = "middle"; g.textAlign = dir > 0 ? "left" : "right";
    var label = String(this.t.windLabel || "WIND") + (dir > 0 ? " \u2192" : ""), lx = dir > 0 ? 14 : W - 14, ly = H * 0.078;
    if (dir < 0) label = "\u2190 " + String(this.t.windLabel || "WIND");
    g.lineWidth = 3; g.strokeStyle = "rgba(4,8,20,0.7)"; g.lineJoin = "round"; g.strokeText(label, lx, ly);
    g.fillStyle = "#cfefff"; g.fillText(label, lx, ly);
    g.restore();
  };

  // A faint ring where the placement help is taking you, so the movement never looks like the game playing by itself.
  // True when a swing now would hit the incoming ball legally: the "hit now" moment.
  Duel.prototype._hittable = function () {
    var b = this.ball, h = this.human;
    if (this.phase !== "rally" || !b || !b.live || b.dead || b.lastHitTeam !== 1 || b.y > 0.6 || !h) return false;
    if (b.bounces === 0 && (b.hits < 3 || (Math.abs(h.y) < KIT && !this._pw("pass")))) return false;
    return Math.hypot(b.x - h.x, b.y - h.y) <= this._hitReach(h) && b.z <= 8.6;
  };

  // True when the incoming ball will be within reach in about `secs` seconds (a swing "just before" the green ring).
  Duel.prototype._hittableSoon = function (secs) {
    var b = this.ball, h = this.human;
    if (this.phase !== "rally" || !b || !b.live || b.dead || b.lastHitTeam !== 1 || !h) return false;
    if (b.bounces === 0 && b.hits < 3) {
      // Serve or return: it must bounce first, so "soon" means its bounce is close.
      var pr = this._predict && this._predict(), bt = pr && pr.bounce;
      if (!bt || bt.t == null || bt.t > secs) return false;
    }
    var d = Math.hypot(b.x - h.x, b.y - h.y), v = Math.hypot(b.vx || 0, b.vy || 0);
    return d - v * secs <= this._hitReach(h);
  };

  // From level 4 the green ring can be shorter than a reaction, so an orange ring warns about READY_LEAD seconds
  // before it: get ready, the ball is coming into reach. Relaxed mode keeps it: without it a slow player who reacts
  // to the ring won 2 of 48 matches at level 4 in Relaxed mode against 16 in Standard (the mode offered to help).
  Duel.prototype._readyCue = function () {
    if (this._lv() < 3 || (this.drill && this._forgiving())) return false;
    return !this._hittable() && this._hittableSoon(READY_LEAD);
  };
  // What the ring at your feet shows: "green" (hit now), "ready" (orange, get ready) or "".
  Duel.prototype._cueState = function () {
    return this._hittable() ? "green" : this._readyCue() ? "ready" : "";
  };
  Duel.prototype._cueOn = function () { return this._cueState() !== ""; };

  // A green ring at your feet while the ball can be hit: the cue for when to swing. Orange just before it, from level 4.
  Duel.prototype._drawHitCue = function (g) {
    var h = this.human, st = h ? this._cueState() : "", b = this.ball;
    // A kept tap (v77) shows as a thin white ring until the ball is in reach: your tap is waiting for the ball.
    if (!st && h && b && h.armedBall === b.id) st = "kept";
    if (!st) return;
    var p = this._project(h.x, h.y, 0), pulse = reducedMotion() ? 1 : 1 + Math.sin(this.now * 14) * 0.06;
    g.save(); g.translate(p.x, p.y); g.scale(1, 0.5);
    if (st === "kept") {
      g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 2.5; g.setLineDash([5, 4]);
      g.beginPath(); g.arc(0, 0, 1.5 * p.s, 0, 7); g.stroke(); g.setLineDash([]);
      g.restore(); return;
    }
    if (st === "ready") {
      g.strokeStyle = "rgba(255,159,28,0.95)"; g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, 1.5 * p.s, 0, 7); g.stroke();
      g.restore(); return;
    }
    g.fillStyle = "rgba(60,230,140,0.22)"; g.strokeStyle = "rgba(60,230,140,0.95)"; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 1.5 * p.s * pulse, 0, 7); g.fill(); g.stroke();
    g.restore();
  };

  Duel.prototype._drawAssist = function (g) {
    var a = this._aGoal, h = this.human;
    if (!a || a.home || !h || Math.hypot(a.x - h.x, a.y - h.y) < 0.6) return;
    var p = this._project(a.x, a.y, 0);
    g.save(); g.translate(p.x, p.y); g.scale(1, 0.5);
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 2; g.setLineDash([4, 5]);
    g.beginPath(); g.arc(0, 0, 1.1 * p.s, 0, 7); g.stroke(); g.setLineDash([]);
    g.restore();
  };

  // A short strip on the uncovered side, behind the existing aiming circle.
  Duel.prototype._drawOpening = function (g, side, aimed) {
    var edge = window.KR_CONFIG.duelOpening.aim, colors = window.KR_CONFIG.canvas.colors;
    var p = this._project(side * (edge + CW) / 2, 13, 0);
    var corners = [[edge, 9], [CW - 0.35, 9], [CW - 0.35, 17], [edge, 17]];
    g.save();
    g.beginPath();
    for (var i = 0; i < corners.length; i++) {
      var pt = this._project(side * corners[i][0], corners[i][1], 0);
      if (i) g.lineTo(pt.x, pt.y); else g.moveTo(pt.x, pt.y);
    }
    g.closePath();
    g.fillStyle = colors.bounceRing; g.globalAlpha = aimed ? 0.62 : 0.38; g.fill();
    g.globalAlpha = 1; g.strokeStyle = aimed ? colors.ballDefault : colors.netColor; g.lineWidth = aimed ? 3 : 2;
    if (!aimed) g.setLineDash([5, 4]);
    g.stroke(); g.setLineDash([]);
    if (!aimed) {
      var size = Math.round(clamp(p.s, 10, 15));
      g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      g.font = "900 " + size + "px system-ui, sans-serif";
      g.lineWidth = 3; g.strokeStyle = colors.courtBg; g.fillStyle = colors.netColor;
      g.strokeText(this.t.openingHint, p.x, p.y); g.fillText(this.t.openingHint, p.x, p.y);
    }
    g.restore();
  };

  Duel.prototype._drawAim = function (g) {
    var b = this.ball, h = this.human; if (!b) return;
    var serving = this.phase === "serve" && this.server === h;
    var incoming = this.phase === "rally" && b.live && !b.dead && b.lastHitTeam === 1;
    if (!serving && !incoming) return;
    if (this._guidedReturn && incoming && !b.bounces) {
      var bounce = this._project(h.homeX, -14, 0);
      g.save();
      g.translate(bounce.x, bounce.y);
      g.strokeStyle = "#ffffff";
      g.fillStyle = "rgba(255,214,10,0.28)";
      g.lineWidth = 2;
      g.beginPath(); g.ellipse(0, 0, 2.1 * bounce.s, bounce.s, 0, 0, Math.PI * 2);
      g.fill(); g.stroke();
      g.restore();
      return;
    }
    // The marker shows where the ball really goes: the same shot as the swing (drop, plain ball or top spin), and on
    // the serve the same service box. It used to show a plain ball, so a drop or a top spin landed elsewhere.
    var a = this._liveAim(), style = this.drill && this.drill.style, sh;
    if (serving) {
      sh = aimToShot(a.x, Math.max(-0.1, a.y), 1); sh.ty = Math.max(10.5, sh.ty);
      if (b.box) sh.tx = b.box * 4.6 + clamp(a.x, -1, 1) * 3.4;
    } else sh = style ? aimToShot(a.x, a.y, 1) : this._shotFor(a.x, a.y);
    if (incoming && b.openSide && !b.popup && !this._superShot && sh.kind !== "drop") {
      this._drawOpening(g, b.openSide, sh.tx * b.openSide >= window.KR_CONFIG.duelOpening.aim);
    }
    var extension = incoming ? clamp((Math.hypot(b.x - h.x, b.y - h.y) - 1.4) / (this._hitReach(h) - 1.4), 0, 1) : 0;
    // Gold and steady when you stand right for a perfect hit (see PERFECT_BAD in _tryHit); wider the more you stretch.
    var perfect = incoming && extension < PERFECT_BAD && !(h.armEarly && h.armedBall === b.id);   // a tap kept from long before is never perfect
    var p = this._project(sh.tx, sh.ty, 0), r = (1.7 + 1.8 * extension) * p.s, pulse = perfect ? 1 : 1 + Math.sin(this.now * 8) * 0.08;
    g.save(); g.translate(p.x, p.y); g.scale(1, 0.55);
    g.strokeStyle = perfect ? "#ffd60a" : "rgba(255,255,255,0.95)"; g.lineWidth = perfect ? 3.5 : 2.5; g.setLineDash(perfect ? [] : [6, 5]);
    g.beginPath(); g.arc(0, 0, r * pulse, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = "rgba(255,214,10,0.9)"; g.beginPath(); g.arc(0, 0, r * 0.28, 0, 7); g.fill();
    g.restore();
    // The shot's name on the target, once there is more than one shot to choose from.
    var name = incoming && !style && this._shotOpen("drop") ? (this.t.aimNames || {})[sh.kind || "plain"] : "";
    if (name) {
      var fs = Math.round(clamp(Math.min(this.W, this.H) * 0.034, 11, 18));
      g.save(); g.textAlign = "center"; g.textBaseline = "bottom"; g.lineJoin = "round";
      g.font = "900 " + fs + "px system-ui, -apple-system, 'Segoe UI', sans-serif";
      g.lineWidth = Math.max(3, fs * 0.25); g.strokeStyle = "rgba(4,8,20,0.8)";
      var ly = p.y - r * 0.55 - 4;
      g.strokeText(name, p.x, ly); g.fillStyle = perfect ? "#ffd60a" : "#ffffff"; g.fillText(name, p.x, ly);
      g.restore();
    }
    // Curve preview while time is slowed: the path the curved ball will take (it bows the way the finger did).
    var cs = this.swipe ? this._swipeSpin() : ((this.keys.cr ? 0.8 : 0) - (this.keys.cl ? 0.8 : 0));
    if (cs && !this.drill) {
      var sx0 = serving ? b.x : h.x, sy0 = serving ? b.y : h.y, mxw = (sx0 + sh.tx) / 2, myw = (sy0 + sh.ty) / 2;
      var p0 = this._project(sx0, sy0, 0), pc = this._project(mxw - cs * SPIN_ACC / 4, myw, 0);
      g.save(); g.strokeStyle = "rgba(203,184,255,0.9)"; g.lineWidth = 2.5; g.setLineDash([5, 6]); g.lineCap = "round";
      g.beginPath(); g.moveTo(p0.x, p0.y); g.quadraticCurveTo(pc.x, pc.y, p.x, p.y); g.stroke(); g.setLineDash([]); g.restore();
    }
    g.save(); g.translate(p.x, p.y); g.scale(1, 0.55);
    if (this._pw("precision")) {
      g.strokeStyle = "rgba(255,214,10,0.95)"; g.lineWidth = 2; g.setLineDash([]);
      g.beginPath(); g.moveTo(-r * 1.6, 0); g.lineTo(r * 1.6, 0); g.moveTo(0, -r * 1.6); g.lineTo(0, r * 1.6); g.stroke();
    }
    g.restore();
  };

  // ───────────────────────── Capsules (Arkanoid-style pickups) ─────────────────────────
  // During a rally a capsule drops onto YOUR half; run over it to get that power for 7 s. Off in the Daily Duel.
  Duel.prototype._spawnCapsule = function () {
    var h = this.human, lo = Math.max(-8, h.zone[0] + 1), hi = Math.min(8, h.zone[1] - 1);
    if (lo >= hi) { lo = -8; hi = 8; }
    if (!this.save.capsTip) { this.save.capsTip = true; writeSave(this.save); this._banner(this.t.capsuleHint || "Catch the falling capsules: each gives +1 super charge.", 2600); }
    this.capsule = { x: lo + rand() * (hi - lo), y: -(9 + rand() * 8), kind: this._equippedKey() || POWERS[Math.floor(rand() * POWERS.length)], born: this.now, until: this.now + CAPSULE_LIFE * (this._player().lucky ? 1.3 : 1) };
  };

  Duel.prototype._capsules = function (dt) {
    if (this.drill || this.daily || this.phase !== "rally") return;
    var c = this.capsule, h = this.human, b = this.ball;
    if (!c) {
      if (this.capSpawnIn == null) this.capSpawnIn = this._capDelay(3 + rand() * 3);
      this.capSpawnIn -= dt;
      if (this.capSpawnIn <= 0 && b && b.hits >= 2) this._spawnCapsule();
      return;
    }
    if (this.now > c.until) { this.capsule = null; this.capSpawnIn = 6 + rand() * 5; return; }
    if (this.now - c.born > 0.9 && Math.hypot(h.x - c.x, h.y - c.y) < 2.1 * (this._player().lucky ? 1.25 : 1)) this._collectCapsule();
  };

  // A caught capsule gives +1 energy (never a random power).
  Duel.prototype._collectCapsule = function () {
    var c = this.capsule; if (!c) return;
    if (this._m) this._m.caps++;
    this._mission("caps", 1);
    var full = this._gainEnergy(1, true);
    this.capsule = null; this.capSpawnIn = 6 + rand() * 5;
    this.flashUntil = this.now + 0.2; this._flashKey = c.kind;
    if (full) this._superFullCue();
    else { this._sound("milestone"); this._banner((this.t.capsuleGot || "+1 energy") + " " + this.charge + "/" + this._chargeMax(), 800, "good"); }
    var p = this._project(c.x, c.y, 1);
    if (this.fx) { this.fx.burst(p.x, p.y, ["rgb(" + POWER_RGB[c.kind] + ")", "#ffffff"], 14, { speed: 280, up: 70 }); this.fx.ring(p.x, p.y, "rgb(" + POWER_RGB[c.kind] + ")", 56); }
  };

  Duel.prototype._drawCapsule = function (g) {
    var c = this.capsule; if (!c) return;
    var age = this.now - c.born, t = Math.min(1, age / 0.9);
    var z = t < 1 ? 12 * (1 - t) * (1 - t) + 0.9 : 0.9 + Math.sin(this.now * 4) * 0.15;
    if (c.until - this.now < 1.5 && Math.sin(this.now * 22) < 0) return;   // blink before vanishing
    var gp = this._project(c.x, c.y, 0), p = this._project(c.x, c.y, z), rgb = POWER_RGB[c.kind], w = 2.4 * p.s, h = 1.25 * p.s;
    g.save();
    g.fillStyle = "rgba(0,0,30,0.3)"; g.beginPath(); g.ellipse(gp.x, gp.y, w * 0.5, h * 0.3, 0, 0, 7); g.fill();
    g.globalCompositeOperation = "lighter";
    var gl = g.createRadialGradient(p.x, p.y, h * 0.3, p.x, p.y, w * 1.1);
    gl.addColorStop(0, "rgba(" + rgb + ",0.55)"); gl.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gl; g.beginPath(); g.arc(p.x, p.y, w * 1.1, 0, 7); g.fill();
    g.globalCompositeOperation = "source-over";
    var gr = g.createLinearGradient(0, p.y - h / 2, 0, p.y + h / 2);
    gr.addColorStop(0, "rgb(" + rgb + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0.7)");
    g.beginPath();
    if (g.roundRect) g.roundRect(p.x - w / 2, p.y - h / 2, w, h, h / 2); else g.rect(p.x - w / 2, p.y - h / 2, w, h);
    g.fillStyle = gr; g.fill(); g.lineWidth = 2; g.strokeStyle = "#ffffff"; g.stroke();
    g.translate(p.x, p.y);
    g.font = "900 " + Math.max(10, Math.round(h * 0.78)) + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#0b1026"; g.fillText("+1", 0, h * 0.04);
    g.restore();
  };

  // "CLEAN!" above a well placed hit: rises and fades in half a second (a short fixed label with reduced motion).
  Duel.prototype._drawClean = function (g) {
    var c = this._clean; if (!c) return;
    var age = this.now - c.t; if (age > 0.6) { this._clean = null; return; }
    var size = Math.round(Math.min(this.W, this.H) * 0.05), x = c.still ? this.W / 2 : c.x, y = c.still ? this.H * 0.14 : c.y - size * (1.2 + age * 2.2);
    g.save(); g.globalAlpha = c.still ? 1 : clamp(1.4 - age * 2.2, 0, 1);
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = "italic 900 " + size + "px system-ui, -apple-system, 'Segoe UI', sans-serif";
    g.lineWidth = Math.max(3, size * 0.22); g.strokeStyle = "rgba(4,8,20,0.8)";
    var label = String(c.text || this.t.cleanHit || "CLEAN!");
    g.strokeText(label, x, y); g.fillStyle = "#ffd60a"; g.fillText(label, x, y);
    g.restore();
  };

  // Rally counter: the longer the rally, the faster the ball and the hotter the colour.
  Duel.prototype._drawRally = function (g) {
    var b = this.ball;
    if (this.phase !== "rally" || !b || !b.live || b.dead || b.hits < 4) return;
    var heat = clamp((b.hits - 3) * 0.035 / 0.3, 0, 1), W = this.W, H = this.H, size = Math.round(W * 0.045);
    g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = "800 " + size + "px system-ui, -apple-system, 'Segoe UI', sans-serif";
    g.lineWidth = Math.max(3, size * 0.2); g.strokeStyle = "rgba(4,8,20,0.75)";
    var label = String(this.t.rallyLabel || "RALLY {n}").replace("{n}", b.hits);
    g.strokeText(label, W / 2, H * 0.078);
    g.fillStyle = "hsl(" + Math.round(52 - heat * 44) + ",100%,62%)"; g.fillText(label, W / 2, H * 0.078);
    g.restore();
  };

  // ───────────────────────── Power visuals ─────────────────────────
  // Polygon on the court plane (a circle in world feet), so rings follow the perspective.
  Duel.prototype._ring = function (g, x, y, r, a0, a1, close) {
    g.beginPath();
    for (var i = 0; i <= 48; i++) {
      var a = a0 + (a1 - a0) * i / 48, p = this._project(x + Math.cos(a) * r, y + Math.sin(a) * r, 0);
      if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y);
    }
    if (close) g.closePath();
  };

  // Under the actors: aura with a shrinking time arc, plus one signature effect per power.
  Duel.prototype._drawPowerFx = function (g) {
    var key = this._pw("any") ? this.power.key : "";
    if (key !== "sprint") this._ghosts = null;
    if (!key) return;
    var h = this.human, now = this.now, rgb = POWER_RGB[key], col = "rgb(" + rgb + ")";
    var left = clamp((this.power.until - now) / POWER_SECONDS, 0, 1);
    var calm = !!(this.fx && this.fx.reduced), pulse = calm ? 0 : Math.sin(now * 7);
    var blink = (left < 0.2 && !calm) ? (Math.sin(now * 24) > 0 ? 1 : 0.35) : 1, i;
    g.save(); g.lineCap = "round"; g.lineJoin = "round";
    this._ring(g, h.x, h.y, 2.4 + pulse * 0.12, 0, Math.PI * 2, true);
    g.fillStyle = "rgba(" + rgb + "," + (0.22 * blink).toFixed(2) + ")"; g.fill();
    g.strokeStyle = col; g.lineWidth = 3; g.globalAlpha = 0.9 * blink; g.stroke();
    this._ring(g, h.x, h.y, 3.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left, false);
    g.lineWidth = 4; g.globalAlpha = 0.95; g.stroke();
    g.globalAlpha = 1;
    if (key === "reach") {
      this._ring(g, h.x, h.y, 4.7 * 1.35, 0, Math.PI * 2, true);
      g.setLineDash([8, 6]); g.lineWidth = 2.5; g.globalAlpha = 0.75 * blink; g.stroke(); g.setLineDash([]);
    } else if (key === "touch") {
      for (i = 0; i < 2; i++) {
        var ph = (now * 0.8 + i * 0.5) % 1;
        this._ring(g, h.x, h.y, 1.5 + ph * 6, 0, Math.PI * 2, true);
        g.lineWidth = 2.5; g.globalAlpha = (1 - ph) * 0.55; g.stroke();
      }
    } else if (key === "pass") {
      this._quad(g, -CW, -KIT, CW, 0, "rgba(" + rgb + "," + (0.2 + 0.09 * pulse).toFixed(2) + ")");
      g.globalAlpha = 0.9; g.strokeStyle = col; this._line(g, -CW, -KIT, CW, -KIT, 0.35);
    } else if (key === "sprint") {
      var gp = this._project(h.x, h.y, 0), gh = this._ghosts || (this._ghosts = []);
      if (!gh.length || Math.hypot(gp.x - gh[gh.length - 1].x, gp.y - gh[gh.length - 1].y) > 3) gh.push({ x: gp.x, y: gp.y });
      if (gh.length > 12) gh.shift();
      for (i = 0; i < gh.length; i++) {
        var k = (i + 1) / gh.length;
        g.globalAlpha = 0.34 * k * blink; g.fillStyle = col;
        g.beginPath(); g.ellipse(gh[i].x, gh[i].y, 1.7 * gp.s * k, 0.55 * gp.s * k, 0, 0, 7); g.fill();
      }
    } else if (key === "power" && !calm && Math.random() < 0.6) {
      var ep = this._project(h.x, h.y, 3.5);
      this.fx.burst(ep.x + (Math.random() - 0.5) * 16, ep.y, [col, "#ffd60a"], 1, { speed: 40, up: 110, life: 520, gravity: -60, size: 2.4 });
    }
    g.restore();
  };

  // Over everything: a coloured vignette while a power runs, and a short flash when it fires.
  Duel.prototype._drawPowerTint = function (g) {
    var key = this._pw("any") ? this.power.key : "";
    var fl = (this.flashUntil || 0) > this.now ? ((this.flashUntil - this.now) / 0.3) : 0;
    if (!key && !fl) return;
    var W = this.W, H = this.H, calm = !!(this.fx && this.fx.reduced);
    if (key) {
      var rgb = POWER_RGB[key], left = clamp((this.power.until - this.now) / POWER_SECONDS, 0, 1);
      var a = 0.26 + (calm ? 0 : 0.06 * Math.sin(this.now * 5)), blink = (left < 0.2 && !calm) ? (Math.sin(this.now * 24) > 0 ? 1 : 0.4) : 1;
      var v = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
      v.addColorStop(0, "rgba(" + rgb + ",0)"); v.addColorStop(1, "rgba(" + rgb + "," + (a * blink).toFixed(3) + ")");
      g.fillStyle = v; g.fillRect(0, 0, W, H);
    }
    if (fl && !calm) { g.fillStyle = "rgba(" + POWER_RGB[this._flashKey || "power"] + "," + (0.38 * fl).toFixed(3) + ")"; g.fillRect(0, 0, W, H); }
  };

  // ───────────────────────── Focus time (slow motion at contact) ─────────────────────────
  Duel.prototype._slowScale = function () { var v = clamp(0.16 + ((this.daily || this.drill) ? 0 : this._lv()) * 0.035, 0.16, 0.4); return this._pw("touch") ? v * 0.7 : v; };
  Duel.prototype._slowBudget = function () { return clamp(1.1 - ((this.daily || this.drill) ? 0 : this._lv()) * 0.1, 0.5, 1.1) * (this._pw("touch") ? 1.8 : 1) * this._pstat("focus") * (this.daily ? 1 : DIFFICULTIES[this.drill ? DRILLS[this.drill.id].difficulty : this.save.difficulty].focus) * (this._firstGame() ? 1.6 : 1); };   // real seconds per ball

  Duel.prototype._wantSlow = function (realDt) {
    var b = this.ball, h = this.human;
    if (this.phase !== "rally" || !b || !b.live || b.dead || b.lastHitTeam !== 1 || b.y > 0.6) return false;
    if (this.now < h.swingUntil) return false;                       // committed: play it out at full speed
    if (!(b.bounces >= 1 || b.hits >= 3)) return false;              // never slow down on a ball that must still bounce
    if (b.bounces === 0 && Math.abs(h.y) < KIT) return false;        // nor on an illegal kitchen volley
    var d = Math.hypot(b.x - h.x, b.y - h.y);
    if (d > 5.6 || b.z > 8.6) return false;
    if (this.slowBallId !== b.id) { this.slowBallId = b.id; this.slowLeft = this._slowBudget(); }
    if (this.slowLeft <= 0) return false;
    this.slowLeft -= realDt;
    return true;
  };

  Duel.prototype._drawFocus = function (g) {
    var k = clamp((1 - this.timeScale) / 0.6, 0, 1);
    if (k < 0.02) return;
    var W = this.W, H = this.H;
    var v = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.32, W / 2, H * 0.55, Math.max(W, H) * 0.72);
    v.addColorStop(0, "rgba(8,12,40,0)");
    v.addColorStop(1, "rgba(8,12,40," + (0.62 * k).toFixed(3) + ")");
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    // (The shrinking ring that used to count down the slow motion read as a clock; the green ring at your feet says "hit now" instead.)
    // The call-out sits in a dark pill near the top, under the score: drawn in the middle of the court it fell on the
    // opponent and showed through faintly while it faded in.
    g.globalAlpha = Math.min(1, k * 2.5);
    var fs = Math.round(clamp(Math.min(W, H) * 0.045, 16, 30)), label = String(this.t.focus || "AIM!"), fy = Math.max(84, H * 0.115);
    g.font = "800 " + fs + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    var lw = g.measureText(label).width + fs * 1.4, lh = fs * 1.7, fx = W / 2;
    // On a narrow screen the power chip (top right) would cover a centred pill: move the pill to the left edge.
    var pr = this.powerEl && !this.powerEl.hidden ? this.powerEl.getBoundingClientRect() : null, cr = pr && this.canvas.getBoundingClientRect();
    var chip = pr && pr.width ? { left: pr.left - cr.left, top: pr.top - cr.top, bottom: pr.bottom - cr.top } : null;
    if (chip && fx + lw / 2 + 8 > chip.left && fy - lh / 2 < chip.bottom && fy + lh / 2 > chip.top) fx = Math.max(lw / 2 + 12, Math.min(fx, chip.left - lw / 2 - 10));
    g.fillStyle = "rgba(8,12,40,0.86)"; g.beginPath();
    if (g.roundRect) g.roundRect(fx - lw / 2, fy - lh / 2, lw, lh, lh / 2); else g.rect(fx - lw / 2, fy - lh / 2, lw, lh);
    g.fill(); g.strokeStyle = "rgba(255,214,10,0.9)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#ffd60a"; g.fillText(label, fx, fy + 1);
    g.globalAlpha = 1;
  };

  Duel.prototype._drawTouchHints = function (g) {
    if (!(("ontouchstart" in window) || navigator.maxTouchPoints > 0) || this.phase === "menu") return;
    var W = this.W, H = this.H, t = this.t;
    if (this.joy) {
      g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 2; g.beginPath(); g.arc(this.joy.ox, this.joy.oy, 46, 0, 7); g.stroke();
      var dx = clamp(this.joy.x - this.joy.ox, -46, 46), dy = clamp(this.joy.y - this.joy.oy, -46, 46);
      g.fillStyle = "rgba(255,255,255,0.75)"; g.beginPath(); g.arc(this.joy.ox + dx, this.joy.oy + dy, 20, 0, 7); g.fill();
    }
    if (this.swipe) {
      // The stroke follows the finger; it turns lavender as soon as the bend is enough to curve the ball.
      var sw = this.swipe, curved = this._swipeSpin() !== 0, pts = sw.pts || [];
      g.strokeStyle = curved ? "rgba(203,184,255,0.95)" : "rgba(255,214,10,0.9)"; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); g.moveTo(sw.ox, sw.oy);
      for (var i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.lineTo(sw.x, sw.y); g.stroke();
    }
    if (!this.joy && !this.swipe && (this.phase === "serve" || (this.phase === "rally" && this.timeScale < 0.7))) {
      g.font = "700 13px system-ui, sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,0.85)";
      g.fillText(String(t.hintMove || "MOVE"), W * 0.25, H - 34);
      g.fillText(String(t.hintHit || "SWIPE TO HIT"), W * 0.75, H - 34);
    }
  };

  Duel.prototype._frame = function (ts) {
    if (!this.root || this._fight) return;
    // The Simple frame covers the whole screen: drawing the old court behind it would only cost battery and speed.
    if (this._simple) { this.lastTs = 0; return; }
    // Behind a menu the court is only a blurred backdrop: redraw it about 8 times a second instead of 60 to save battery.
    if (this.phase === "menu" && this.lastTs && ts - this.lastTs < 120 && this.panelEl.classList.contains("kr-duel-panel--on")) return;
    var dt = this.lastTs ? clamp((ts - this.lastTs) / 1000, 0, 0.05) : 0.016;
    this.lastTs = ts;
    // While paused, game time stands still (point delays, power timers and shakes wait too).
    if (this.paused) dt = 0;
    var frozen = this.freezeUntil && this.now < this.freezeUntil;
    // Focus time: the world slows while the ball is in reach so the shot can be chosen.
    var want = this._wantSlow(dt) ? this._slowScale() : 1;
    if (this._cineSlowUntil && (this.realNow || 0) < this._cineSlowUntil && !this.paused) want = Math.min(want, 0.3);
    this.timeScale += (want - this.timeScale) * Math.min(1, dt * 16);
    var rdt = dt;
    // Hit stop: game time stands still for a blink after the player's contact (see HIT_STOP).
    var stopped = this._hitStopUntil && (this.realNow || 0) < this._hitStopUntil;
    dt = stopped ? 0 : dt * this.timeScale;
    this.now += dt;
    this.realNow = (this.realNow || 0) + rdt;
    if (!frozen && !stopped && !this.paused) this._update(dt);
    this._powerHud();
    this._coachTick();

    var g = this.ctx, W = this.W, H = this.H, self = this;
    if (!this._bg || this._bgVenue !== this._venueId()) this._drawBackground();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this._bg, 0, 0);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._drawAmbient(g);
    this._drawWind(g);
    g.save();
    // Screen shake is skipped when the system asks for reduced motion (the rest of the game already respects it).
    if (this.shakeUntil > this.now && !reducedMotion()) g.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
    var z = this.fx ? this.fx.getZoom(this.now * 1000) : 1;
    if (z !== 1) { g.translate(W / 2, H * 0.55); g.scale(z, z); g.translate(-W / 2, -H * 0.55); }

    if (this.drill) {
      this._drawDrillTarget(g);
      this._drawDrillBounce(g);
    }
    this._drawAssist(g);
    this._drawHitCue(g);
    this._drawAim(g);
    this._drawPowerFx(g);
    this._drawCapsule(g);
    var far = this.actors.filter(function (a) { return a.team === 1; }).sort(function (a, b) { return b.y - a.y; });
    var near = this.actors.filter(function (a) { return a.team === 0; }).sort(function (a, b) { return b.y - a.y; });
    var b = this.ball, ballFar = b && b.y > 0;
    far.forEach(function (a) { if (b && ballFar && b.y > a.y) self._drawBall(g); self._drawActor(g, a); });
    if (ballFar && !far.some(function (a) { return b.y > a.y; })) this._drawBall(g);
    this._drawNet(g);
    var drawn = false;
    near.forEach(function (a) { if (b && !ballFar && !drawn && b.y > a.y) { self._drawBall(g); drawn = true; } self._drawActor(g, a); });
    if (b && !ballFar && !drawn) this._drawBall(g);
    if (this.fx) this.fx.draw(g, W, H, this.now * 1000, { combo: 0 });
    g.restore();
    this._drawPowerTint(g);
    this._drawRally(g);
    this._drawClean(g);
    this._drawFocus(g);
    this._drawTouchHints(g);
    this._drawCine(g);
  };

  window.KR_DUEL = {
    start: function (opts) { return new Duel(opts || {}); },
    renderLandingCast: renderLandingCast,
    renderLandingHero: renderLandingHero,
    getPlayerProfile: getPlayerProfile,
    paintProfilePortrait: paintProfilePortrait,
    hasPlayed: function () {
      var save = loadSave();
      return save.history.length > 0 || !!save.daily;
    },
    entry: function () {
      var entry = new URLSearchParams(location.search).get("duel");
      return entry === "daily" || entry === "deep" || entry === "fight" ? entry : "";
    },
    friendLabel: function (wording, lang) {
      return friendLabel(lang === "fr" ? wording.duelFr : wording.duel, readFriend(location.search, dailyInfo().key));
    },
    ladder: LADDER,
    _test: { seeded: seeded, dailyInfo: dailyInfo, readFriend: readFriend, friendLabel: friendLabel, dailyLink: dailyLink, aimToShot: aimToShot, POWERS: POWERS, cast: PLAYERS, LADDER: LADDER }
  };
})();
