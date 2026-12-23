// fight-engine.js - Rules, moves and computer opponent of the Fight mode (v82): a 3D arena duel at the paddle.
// Pure logic, no DOM and no 3D: fight.js draws it, tests/fight-engine.test.mjs and the balancing sims run it in Node.
//
// World units: metres and seconds. The arena is a pickleball court on a stage, x across (-HX..HX), z along (-HZ..HZ),
// y up. Two fighters face each other. Every move comes from a pickleball shot:
//   Dink  - quick horizontal swing, chains up to 3. Horizontal moves catch a sidestep.
//   Drive - longer vertical swing, more damage. A sidestep makes it miss.
//   Smash - slow overhead, big hit, breaks a guard and knocks down (and can knock you off the stage).
//   Guard - holds off a Dink or a Drive, not a Smash.
//   Sidestep - a quick step to the side: vertical moves (Drive, Smash, straight balls) miss you, a Dink still hits.
//   Super - with a full gauge, the character's signature move (named like its Duel super).
// A round ends on a knockout, a fall off the stage (ring out) or the clock. First to two rounds wins.
//
// v85: three heights. A Dink is high (a crouching guard ducks under it), a Drive or a Smash is mid (it hits a crouching
// guard), a Low Dink is low (it goes under a standing guard; Guard + down blocks it). A Throw beats any standing guard
// and can be broken by pressing Throw in time. Each character has a style: three moves of its own on the Special
// button (alone, forward + Special, back + Special), from its Duel super.
(() => {
  "use strict";

  var HX = 5.0, HZ = 7.8;           // half size of the stage (the court, 6.1 x 13.4 m, plus a wide apron)
  var EDGE = 0.3;                   // a fighter can never walk closer than this to the edge: only a hit pushes you off
  var BODY = 0.8;                   // the two fighters never come closer than this (centre to centre)
  var ROUND_TIME = 60, ROUNDS_TO_WIN = 2, HP = 150, BOSS_HP = 180;
  var INTRO = 1.7, KO_PAUSE = 2.6, METER_MAX = 100;
  var WALK_FWD = 2.9, WALK_BACK = 2.3, WALK_SIDE = 2.5;
  var START_GAP = 1.45;             // each fighter starts this far from the middle: close enough to fight at once
  var STEP_TIME = 0.34, STEP_EVADE = 0.27, STEP_SPEED = 3.8;   // the sidestep: how long, how long it dodges, how fast
  var KB_DECAY = 8;                 // knockback slows down this fast (its total distance is the move's `push`)
  var GRAVITY = 14;
  var DOWN_TIME = 0.75, RISE_TIME = 0.4;
  var CRUSH_STUN = 0.75, CRUSH_DMG = 4;
  var BUFFER = 0.18;                // a button pressed this early is kept until the fighter can act
  var COUNTER_MUL = 1.25;           // hitting someone during the start of their own move
  // Parry: Guard pressed just before a Dink, a Drive or a Smash lands sends the swing back and leaves the attacker open.
  var PARRY_WIN = 0.18, PARRY_STUN = 0.62, PARRY_METER = 12;
  // Combos: each hit on someone who is still reeling counts; damage goes down a little with each one, so a combo stays
  // a reward and never a one-button win. A launched fighter can be hit in the air up to JUGGLE_MAX times.
  var COMBO_SCALE = 0.1, COMBO_MIN = 0.5, JUGGLE_MAX = 3, JUGGLE_MUL = 0.7;
  // Throw: grabs a fighter who stands (guarding or not) in reach; pressing Throw within THROW_TECH breaks it.
  var THROW_TECH = 0.4, THROW_DMG = 15;
  var CRIT_MUL = 1.6;               // a move marked crit, landing as a counter hit: a critical hit
  // A swing into the air costs time, as in the Duel (one swing per ball): tapping all the time leaves you open.
  var WHIFF_EXTRA = 0.22;

  // kind: "h" horizontal (catches a sidestep), "v" vertical (a sidestep dodges it), "r" all around, "p" a ball.
  // start/act/rec: wind-up, hitting window and recovery (s). reach: m from centre to centre. push: m of knockback.
  // hs/bs: hit stun and block stun of the one who is hit. lunge: m the attacker moves forward during the wind-up.
  var MOVES = {
    dink:  { kind: "h", start: 0.10, act: 0.07, rec: 0.20, dmg: 5,  reach: 1.35, push: 0.25, hs: 0.30, bs: 0.12, lunge: 0.15, chain: "dink2", cone: 0 },
    dink2: { kind: "h", start: 0.08, act: 0.07, rec: 0.22, dmg: 5,  reach: 1.35, push: 0.25, hs: 0.30, bs: 0.12, lunge: 0.15, chain: "dink3", cone: 0 },
    dink3: { kind: "h", start: 0.12, act: 0.08, rec: 0.36, dmg: 8,  reach: 1.4,  push: 1.0,  hs: 0.5,  bs: 0.16, lunge: 0.25, cone: 0 },
    drive: { kind: "v", start: 0.18, act: 0.08, rec: 0.32, dmg: 11, reach: 1.95, push: 0.5,  hs: 0.42, bs: 0.2,  lunge: 0.55, cone: 0.9 },
    smash: { kind: "v", start: 0.38, act: 0.10, rec: 0.42, dmg: 18, reach: 2.0,  push: 1.7,  hs: 0.5,  bs: 0,    lunge: 0.45, cone: 0.9, launch: true, crush: true },
    // v85: a low Dink at the ankles, and the throw.
    low:   { kind: "h", hi: "low", start: 0.16, act: 0.07, rec: 0.30, dmg: 6, reach: 1.45, push: 0.3, hs: 0.36, bs: 0.14, lunge: 0.2, cone: 0, anim: "low" },
    throw: { kind: "t", start: 0.12, act: 0.06, rec: 0.42, dmg: 0, reach: 1.15, push: 0, hs: 0, bs: 0, lunge: 0.1, cone: 0.3, anim: "throw" }
  };
  ["dink", "dink2", "dink3"].forEach(function (k) { MOVES[k].hi = "high"; });
  ["drive", "smash"].forEach(function (k) { MOVES[k].hi = "mid"; });
  // Character styles (v85), keyed by the Duel super: n = Special alone, f = forward + Special, b = back + Special.
  // Flags: track (catches a sidestep on both sides), armor (takes a hit during its start without stopping), jump (lows
  // miss during its start), stance (parries a high or mid hit while it is held out), back (steps back first: verticals
  // miss), minReach (only hits from that far), crit (a counter hit with it is critical), ball (throws a blockable ball).
  var STYLE_MOVES = {
    reach: {
      n: { kind: "h", hi: "high", start: 0.16, act: 0.08, rec: 0.30, dmg: 7, reach: 2.1, push: 0.5, hs: 0.36, bs: 0.14, lunge: 0.3, cone: -0.1, anim: "dink" },
      f: { kind: "v", hi: "mid", start: 0.26, act: 0.08, rec: 0.36, dmg: 12, reach: 2.6, push: 0.8, hs: 0.44, bs: 0.2, lunge: 0.9, cone: 0.85, anim: "drive" },
      b: { kind: "v", hi: "mid", start: 0.42, act: 0.12, rec: 0.38, dmg: 15, reach: 3.3, minReach: 1.7, push: 1.0, hs: 0.5, bs: 0.22, lunge: 0, cone: 0.85, launch: true, anim: "smash" }
    },
    touch: {
      n: { kind: "h", hi: "low", start: 0.11, act: 0.07, rec: 0.26, dmg: 5, reach: 1.4, push: 0.2, hs: 0.48, bs: 0.12, lunge: 0.15, cone: 0, anim: "low" },
      f: { kind: "h", hi: "high", start: 0.14, act: 0.08, rec: 0.26, dmg: 7, reach: 1.6, push: 0.4, hs: 0.38, bs: 0.14, lunge: 0.3, cone: -0.3, track: true, anim: "dink" },
      b: { kind: "r", hi: "mid", start: 0.08, act: 0.55, rec: 0.3, dmg: 0, reach: 1.9, push: 0, hs: 0, bs: 0, lunge: 0, stance: true, anim: "stance" }
    },
    power: {
      n: { kind: "h", hi: "mid", start: 0.22, act: 0.08, rec: 0.32, dmg: 9, reach: 1.5, push: 1.2, hs: 0.42, bs: 0.2, lunge: 0.4, cone: 0, armor: true, anim: "dink" },
      f: { kind: "v", hi: "mid", start: 0.32, act: 0.1, rec: 0.42, dmg: 16, reach: 2.0, push: 1.45, hs: 0.5, bs: 0, lunge: 0.6, cone: 0.85, crush: true, anim: "drive" },
      b: { kind: "v", hi: "low", start: 0.4, act: 0.1, rec: 0.42, dmg: 14, reach: 1.9, push: 0.8, hs: 0.5, bs: 0.22, lunge: 0.3, cone: 0.85, launch: true, anim: "pound" }
    },
    precision: {
      n: { kind: "h", hi: "low", start: 0.12, act: 0.07, rec: 0.28, dmg: 6, reach: 1.5, push: 0.3, hs: 0.38, bs: 0.14, lunge: 0.2, cone: 0, anim: "low" },
      f: { kind: "v", hi: "mid", start: 0.14, act: 0.07, rec: 0.32, dmg: 9, reach: 2.0, push: 0.6, hs: 0.4, bs: 0.18, lunge: 0.5, cone: 0.9, anim: "drive" },
      b: { kind: "v", hi: "mid", start: 0.3, act: 0.08, rec: 0.36, dmg: 12, reach: 2.3, push: 1.0, hs: 0.5, bs: 0.2, lunge: 0.5, cone: 0.9, crit: true, anim: "drive" }
    },
    sprint: {
      n: { kind: "h", hi: "high", start: 0.2, act: 0.08, rec: 0.3, dmg: 7, reach: 1.5, push: 0.5, hs: 0.4, bs: 0.14, lunge: 1.5, cone: -0.1, anim: "lunge" },
      f: { kind: "v", hi: "mid", start: 0.12, act: 0.07, rec: 0.24, dmg: 7, reach: 1.7, push: 0.4, hs: 0.36, bs: 0.16, lunge: 0.4, cone: 0.9, anim: "drive" },
      b: { kind: "h", hi: "mid", start: 0.36, act: 0.08, rec: 0.32, dmg: 10, reach: 2.0, push: 0.8, hs: 0.44, bs: 0.18, lunge: 0, back: 0.5, cone: 0, anim: "lunge" }
    },
    pass: {
      n: { kind: "h", hi: "high", start: 0.12, act: 0.08, rec: 0.26, dmg: 6, reach: 1.6, push: 0.4, hs: 0.36, bs: 0.14, lunge: 0.3, cone: -0.3, track: true, anim: "dink" },
      f: { kind: "p", hi: "mid", start: 0.3, act: 0.05, rec: 0.34, dmg: 8, reach: 0, push: 0.6, hs: 0.4, bs: 0.16, lunge: 0, speed: 10, home: 1.6, ball: true, anim: "drive" },
      b: { kind: "v", hi: "mid", start: 0.42, act: 0.1, rec: 0.4, dmg: 15, reach: 2.0, push: 1.2, hs: 0.5, bs: 0.22, lunge: 0.6, cone: 0.85, launch: true, jump: true, anim: "jump" }
    }
  };
  Object.keys(STYLE_MOVES).forEach(function (sup) { ["n", "f", "b"].forEach(function (k) { var m = STYLE_MOVES[sup][k]; m.id = "special"; m.sup = sup; m.slot = k; }); });
  // Supers, keyed like the Duel's (reach = Long Arm, touch = Slow-Mo, power = Heavy Hit, precision = Sniper,
  // sprint = Turbo, pass = Kitchen Volley). All of them go through a guard; only the vertical ones and the straight
  // ball can be sidestepped.
  var SUPERS = {
    reach:     { kind: "h", start: 0.30, act: 0.12, rec: 0.40, dmg: 22, reach: 3.4, push: 2.2, hs: 0.6, lunge: 0.3, cone: -0.2 },
    power:     { kind: "v", start: 0.30, act: 0.12, rec: 0.45, dmg: 26, reach: 2.4, push: 4.2, hs: 0.6, lunge: 0.5, cone: 0.85, launch: true },
    sprint:    { kind: "h", start: 0.18, act: 0.52, rec: 0.35, dmg: 6,  reach: 1.5, push: 0.4, hs: 0.35, lunge: 0, dash: 5.5, multi: 4, cone: 0 },
    touch:     { kind: "r", start: 0.30, act: 0.10, rec: 0.35, dmg: 12, reach: 3.2, push: 1.2, hs: 0.5, lunge: 0, slow: 4 },
    precision: { kind: "p", start: 0.25, act: 0.05, rec: 0.35, dmg: 22, reach: 0, push: 1.6, hs: 0.5, lunge: 0, speed: 14, home: 0 },
    pass:      { kind: "p", start: 0.25, act: 0.05, rec: 0.35, dmg: 20, reach: 0, push: 1.4, hs: 0.5, lunge: 0, speed: 10, home: 2.2 }
  };
  Object.keys(MOVES).forEach(function (k) { MOVES[k].id = k; if (!MOVES[k].hi) MOVES[k].hi = "mid"; });
  // Strings: after a hit lands, the next button goes on at once (a faster start). Dink Dink Dink, Dink into Drive,
  // Drive into Smash (the Smash launches: then a Dink can still hit them in the air, up to three times).
  var LINKS = { dink: { dink: "dink2", drive: "drive" }, dink2: { dink: "dink3", drive: "drive" }, dink3: { smash: "smash" }, drive: { smash: "smash" }, smash: { dink: "dink" }, low: { drive: "drive", dink: "dink2" } };
  var LINKED = {};
  ["dink2", "dink3", "drive", "smash"].forEach(function (k) { LINKED[k] = Object.assign({}, MOVES[k], { start: MOVES[k].start * (k === "smash" ? 0.6 : 0.7), linked: true }, k === "smash" ? { push: 1.3, dmg: 15 } : {}); });
  Object.keys(SUPERS).forEach(function (k) { SUPERS[k].id = "super"; SUPERS[k].sup = k; SUPERS[k].unblock = true; SUPERS[k].hi = "mid"; });
  var SLOW_MUL = 0.55;              // a slowed fighter (Slow-Mo super) acts at this speed

  // Computer opponents, by Duel ladder index (same 6 opponents + the boss). Their style changes which answer works.
  // wD/wV/wS: how much it likes Dink, Drive and Smash. range: where it likes to stand. step/aggr: added to its level.
  var STYLES = [
    { wD: 1, wV: 1, wS: 0.4, range: 1.6 },                        // Rookie Rae: a bit of everything, slow
    { wD: 2.2, wV: 0.7, wS: 0.3, range: 1.45, chain: 0.7 },       // Dinking Dee: strings of dinks
    { wD: 0.6, wV: 1.6, wS: 0.6, range: 2.0, back: 0.3 },         // Lobster Lou: stays long, drives
    { wD: 0.6, wV: 1, wS: 1.6, range: 1.7, aggr: 0.1 },           // Banger Bo: smashes
    { wD: 1.2, wV: 1, wS: 0.6, range: 1.6, step: 0.12, circle: 0.35 },   // Spin Sam: sidesteps and circles
    { wD: 1.4, wV: 1.2, wS: 0.7, range: 1.4, aggr: 0.05 },        // Kitchen Ace: rushes you
    { wD: 1.2, wV: 1.2, wS: 1, range: 1.6, step: 0.1, aggr: 0.05 }   // Captain Kitchen (boss)
  ];
  var OPP_SUPER = ["reach", "touch", "power", "precision", "sprint", "pass", "power"];   // the Duel's POWERS order, boss: Heavy Hit
  var DIFF = { relaxed: { dmg: 0.8, react: 1.25 }, standard: { dmg: 1, react: 1 }, challenge: { dmg: 1.12, react: 0.85 } };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // How good a computer opponent is: level 0 (first) to 6 (boss), then a tougher world of 7, plus its style.
  function aiSkill(level, opts) {
    opts = opts || {};
    var idx = ((level % 7) + 7) % 7, world = Math.floor(level / 7);
    var k = clamp(world ? 0.45 * world + idx / 6 * 0.7 : idx / 6, 0, 1.25), st = STYLES[idx], d = DIFF[opts.difficulty] || DIFF.standard;
    if (opts.first) k = -0.15;   // the very first fight is gentler still
    var kk = clamp(k, 0, 1);
    var out = {
      idx: idx, k: k, style: st, boss: idx === 6,
      react: lerp(0.44, 0.22, kk) * d.react * (k < 0 ? 1.2 : 1),
      blockP: clamp(lerp(0.2, 0.6, kk) + (k > 1 ? 0.08 : 0), 0, 0.85),
      stepP: clamp(lerp(0.08, 0.4, kk) + (st.step || 0), 0, 0.8),
      // v84: the opponent fights back more: it comes at you, strings its hits and answers yours.
      aggr: clamp(lerp(0.45, 0.7, kk) + (st.aggr || 0), 0.3, 0.97),
      punish: clamp(lerp(0.3, 0.75, kk), 0, 0.9),
      riposte: clamp(lerp(0.2, 0.65, kk), 0, 0.9),
      link: clamp(lerp(0.15, 0.55, kk), 0, 0.85),
      parry: k < 0 ? 0 : clamp(lerp(0.02, 0.15, kk) + (k > 1 ? 0.05 : 0), 0, 0.25),
      tech: k < 0 ? 0.1 : clamp(lerp(0.15, 0.55, kk), 0, 0.7),      // breaks your throw
      lowRead: clamp(lerp(0.15, 0.6, kk), 0, 0.8),                  // crouches in time for your low
      special: clamp(lerp(0.15, 0.35, kk), 0, 0.4),                 // how often it picks one of its style moves
      think: lerp(0.3, 0.17, kk),
      dmg: lerp(0.85, 1.0, kk) * d.dmg * (k < 0 ? 0.85 : 1),
      sup: OPP_SUPER[idx]
    };
    // The boss already has more health and every trick: it strings and answers a little less, so it stays beatable.
    if (idx === 6) { out.link *= 0.75; out.riposte *= 0.85; out.parry *= 0.7; out.tech *= 0.7; out.special *= 0.8; out.dmg *= 0.92; }
    return out;
  }

  // ───────────────────────── Fighters ─────────────────────────
  function newFighter(side, o) {
    return {
      side: side, sup: o.sup || "", hpMax: o.hp || HP, hp: o.hp || HP, meter: 0, rounds: 0, dmgMul: o.dmg || 1,
      x: 0, z: side === 0 ? -START_GAP : START_GAP, y: 0, vy: 0, kx: 0, kz: 0, face: side === 0 ? 0 : Math.PI,
      state: "idle", st: 0, move: null, hit: false, hits: 0, lockFace: 0, chained: false,
      buf: null, stepDir: 1, stepCd: 0, slow: 0, guardHeld: false, atkId: 0, airborne: false, ringout: false,
      inp: { mx: 0, mz: 0, guard: false, low: false }, guardAt: -9, combo: 0, juggles: 0, low: false, hitKind: "h", hitHi: "mid",
      stats: { dealt: 0, blocks: 0, evades: 0, hits: 0, supers: 0, parries: 0, bestCombo: 0, throws: 0, lows: 0, specials: 0 }
    };
  }
  function free(f) { return f.state === "idle" || f.state === "walk" || f.state === "block"; }
  function phaseOf(f) {
    if (f.state !== "atk" || !f.move) return "";
    var m = f.move;
    return f.st < m.start ? "start" : f.st < m.start + m.act ? "act" : "rec";
  }
  function moveTime(m) { return m.start + m.act + m.rec; }

  // ───────────────────────── Match ─────────────────────────
  // opts: { you: { sup, dmg }, them: { sup, hp, dmg }, rng, practice }
  // practice (the tutorial): no clock, nobody falls off or gets knocked out.
  function Match(opts) {
    opts = opts || {};
    this.rng = opts.rng || Math.random;
    this.practice = !!opts.practice;
    this.f = [newFighter(0, opts.you || {}), newFighter(1, opts.them || {})];
    this.round = 0; this.phase = "intro"; this.pt = 0; this.clock = ROUND_TIME; this.time = 0;
    this.events = []; this.proj = []; this.winner = -1; this.roundWinner = -1; this.roundHow = "";
    this.hitStop = 0; this.atkSeq = 0;
    this._newRound();
  }
  Match.prototype._ev = function (type, o) { var e = Object.assign({ type: type, t: this.time }, o || {}); this.events.push(e); return e; };
  Match.prototype._newRound = function () {
    this.round++;
    var self = this;
    this.f.forEach(function (f) {
      f.hp = f.hpMax; f.x = 0; f.z = f.side === 0 ? -START_GAP : START_GAP; f.combo = 0; f.juggles = 0; f.y = 0; f.vy = 0; f.kx = 0; f.kz = 0;
      f.state = "idle"; f.st = 0; f.move = null; f.buf = null; f.slow = 0; f.airborne = false; f.ringout = false; f.canFall = false; f.low = false;
      f.face = f.side === 0 ? 0 : Math.PI;
    });
    this.proj = []; this.clock = ROUND_TIME; this.phase = "intro"; this.pt = 0; this.roundWinner = -1; this.roundHow = "";
    this._ev("round", { n: this.round, final: this.f[0].rounds === ROUNDS_TO_WIN - 1 && this.f[1].rounds === ROUNDS_TO_WIN - 1 });
    void self;
  };
  // A button press from a player or the computer: kept a short while until the fighter can act.
  // dir: "f" (towards the other fighter), "b" (away) or "n"; it only picks which Special.
  Match.prototype.press = function (side, what, dir) {
    var f = this.f[side];
    if (what === "super" && f.meter < METER_MAX) return false;
    // Grabbed: Throw pressed in time breaks the throw.
    if (f.state === "grabbed") { if (what === "throw" && f.st <= THROW_TECH && this.phase === "fight") f.techReq = true; return true; }
    // Buttons tapped again and again before the swing lands do not make a string: a combo is timed, not mashed.
    if (f.state === "atk" && !f.landed) f.mash = (f.mash || 0) + 1;
    f.buf = { what: what, t: this.time, dir: dir === "f" || dir === "b" ? dir : "n" };
    return true;
  };
  // low: with guard, a crouching guard (blocks lows, ducks highs, but a mid hits it).
  Match.prototype.setInput = function (side, mx, mz, guard, low) {
    var i = this.f[side].inp; i.mx = clamp(mx || 0, -1, 1); i.mz = clamp(mz || 0, -1, 1); i.guard = !!guard; i.low = !!low;
  };
  Match.prototype.dist = function () { var a = this.f[0], b = this.f[1]; return Math.hypot(b.x - a.x, b.z - a.z); };

  Match.prototype.step = function (dt) {
    this.events.length = 0;
    if (this.phase === "over") return this.events;
    this.time += dt;
    if (this.hitStop > 0) { this.hitStop = Math.max(0, this.hitStop - dt); return this.events; }
    this.pt += dt;
    if (this.phase === "intro") {
      this._faceAll();
      if (this.pt >= INTRO) { this.phase = "fight"; this.pt = 0; this._ev("fight"); }
      return this.events;
    }
    if (this.phase === "fight" && !this.practice) {
      this.clock = Math.max(0, this.clock - dt);
      if (this.clock <= 0) this._timeUp();
    }
    for (var i = 0; i < 2; i++) this._update(this.f[i], this.f[1 - i], dt);
    this._separate();
    this._projectiles(dt);
    if (this.phase === "fight" && !this.practice) this._checkFalls();
    if (this.phase === "ko" && this.pt >= KO_PAUSE) this._afterRound();
    return this.events;
  };

  Match.prototype._faceAll = function () {
    var a = this.f[0], b = this.f[1], ang = Math.atan2(b.x - a.x, b.z - a.z);
    if (!a.lockFace) a.face = ang;
    if (!b.lockFace) b.face = ang + Math.PI;
  };
  // Unit vector from fighter f to the other one, and the matching side vector ("up" on the player's screen).
  Match.prototype._axis = function (f) {
    var o = this.f[1 - f.side], dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1;
    return { ax: dx / d, az: dz / d, sx: dz / d, sz: -dx / d, d: d };
  };

  Match.prototype._update = function (f, o, dt) {
    var fdt = f.slow > 0 ? dt * SLOW_MUL : dt;
    if (f.slow > 0) f.slow = Math.max(0, f.slow - dt);
    f.st += fdt;
    if (f.stepCd > 0) f.stepCd -= fdt;
    // Knockback and falls.
    if (f.kx || f.kz) {
      f.x += f.kx * fdt; f.z += f.kz * fdt;
      var k = Math.exp(-KB_DECAY * fdt); f.kx *= k; f.kz *= k;
      if (Math.abs(f.kx) + Math.abs(f.kz) < 0.05) { f.kx = 0; f.kz = 0; }
    }
    if (f.airborne || f.y > 0) {
      f.vy -= GRAVITY * fdt; f.y += f.vy * fdt;
      if (f.y <= 0 && !f.ringout && this._onStage(f)) { f.y = 0; f.vy = 0; if (f.airborne) { f.airborne = false; this._ev("land", { side: f.side }); } }
    }
    if (f.ringout) return;
    this._fence(f);
    if (this.phase === "ko" || this.phase === "intro") { this._endStates(f, fdt); return; }
    var ax = this._axis(f);
    switch (f.state) {
      case "atk": this._atk(f, o, ax, fdt); break;
      case "step":
        f.x += ax.sx * f.stepDir * STEP_SPEED * fdt; f.z += ax.sz * f.stepDir * STEP_SPEED * fdt;
        if (f.st >= STEP_TIME) this._to(f, "idle");
        break;
      case "hstun": case "bstun": case "crush":
        if (f.st >= f.stun) this._to(f, "idle");
        break;
      case "down":
        if (!f.airborne && f.st >= DOWN_TIME) this._to(f, "rise");
        break;
      case "rise":
        if (f.st >= RISE_TIME) this._to(f, "idle");
        break;
      case "throwing":
        if (!f.thrown && f.st >= THROW_TECH + 0.02) this._throwLand(f, o);
        if (f.st >= THROW_TECH + 0.3) this._to(f, "idle");
        break;
      case "grabbed":
        if (f.techReq) { f.techReq = false; if (f.st <= THROW_TECH + 0.02) this._tech(f); }
        if (f.state === "grabbed" && f.st > THROW_TECH + 0.5) this._to(f, "idle");   // safety: never stuck
        break;
    }
    if (!f.lockFace && f.state !== "down" && f.state !== "rise" && f.state !== "grabbed") f.face = Math.atan2(o.x - f.x, o.z - f.z);
    if (free(f)) this._control(f, o, ax, fdt);
    // Only a big hit (a smash, a super, the end of a dink string) can push you off the stage; any other hit stops at the edge.
    if (this.practice) f.canFall = false;
    if (!f.canFall) this._clampEdge(f, f.state === "hstun" || f.state === "crush" || f.state === "bstun" ? 0.05 : EDGE);
  };
  Match.prototype._endStates = function (f, dt) {
    if (f.state === "atk" && f.st >= moveTime(f.move)) this._to(f, "idle");
    if ((f.state === "hstun" || f.state === "bstun" || f.state === "crush") && f.st >= f.stun) this._to(f, "idle");
    if (f.state === "step" && f.st >= STEP_TIME) this._to(f, "idle");
    if (f.state === "grabbed" || f.state === "throwing") this._to(f, "idle");
    void dt;
  };
  Match.prototype._to = function (f, s) {
    if ((s === "idle" || s === "rise" || s === "block") && f.state !== s) { var w = this.f[1 - f.side]; if (w && w.combo) { if (w.combo >= 2) this._ev("comboEnd", { side: w.side, n: w.combo }); w.combo = 0; } }
    f.state = s; f.st = 0;
    if (s === "idle" || s === "rise") f.canFall = false;
    if (s !== "atk") { f.move = null; f.lockFace = 0; }
  };
  Match.prototype._clampEdge = function (f, e) {
    e = e == null ? EDGE : e;
    f.x = clamp(f.x, -HX + e, HX - e); f.z = clamp(f.z, -HZ + e, HZ - e);
  };
  // The long sides have a fence, like a real court: you can only be knocked off past a baseline (the open ends).
  Match.prototype._onStage = function (f) { return Math.abs(f.z) <= HZ; };
  Match.prototype._fence = function (f) {
    var lim = HX - 0.35;
    if (Math.abs(f.x) > lim) {
      f.x = Math.sign(f.x) * lim;
      var speed = Math.abs(f.kx);
      if (speed > 6 && (f.state === "hstun" || f.state === "down") && !f.ringout) {
        f.kx = -f.kx * 0.25;
        if (f.state === "hstun") f.stun += 0.25;
        this._ev("fence", { side: f.side });
      } else f.kx = 0;
    }
  };

  // Walking, guarding and starting moves (only when free).
  Match.prototype._control = function (f, o, ax, dt) {
    var b = f.buf;
    if (b && this.time - b.t > BUFFER) { f.buf = null; b = null; }
    if (b && this.phase === "fight") {
      f.buf = null;
      if (b.what === "step") { if (f.stepCd <= 0) { this._startStep(f); return; } }
      else if (b.what === "super") { if (f.meter >= METER_MAX && f.sup && SUPERS[f.sup]) { this._startMove(f, SUPERS[f.sup]); return; } }
      else if (b.what === "special") { var sm = STYLE_MOVES[f.sup] || STYLE_MOVES.power; this._startMove(f, sm[b.dir] || sm.n); f.stats.specials++; return; }
      else if (MOVES[b.what] && b.what !== "dink2" && b.what !== "dink3") { this._startMove(f, MOVES[b.what]); if (b.what === "low") f.stats.lows++; return; }
    }
    var i = f.inp;
    if (i.guard && this.phase === "fight") {
      if (f.state !== "block") { this._to(f, "block"); f.guardAt = f.noParry ? -9 : this.time; }
      if (f.low !== i.low) { f.low = i.low; if (!f.noParry) f.guardAt = this.time; }
      return;
    }
    f.low = false;
    if (f.state === "block") this._to(f, "idle");
    var mx = i.mx, mz = i.mz;
    if (!mx && !mz) { if (f.state !== "idle") this._to(f, "idle"); return; }
    var sp = mx > 0 ? WALK_FWD : WALK_BACK;
    if (mx > 0 && ax.d <= BODY + 0.02) mx = 0;   // already touching
    f.x += (ax.ax * mx * sp + ax.sx * mz * WALK_SIDE) * dt;
    f.z += (ax.az * mx * sp + ax.sz * mz * WALK_SIDE) * dt;
    if (f.state !== "walk") { f.state = "walk"; f.st = 0; }
  };
  Match.prototype._startStep = function (f) {
    var mz = f.inp.mz;
    f.stepDir = mz > 0.2 ? 1 : mz < -0.2 ? -1 : -f.stepDir;   // no direction: alternate sides
    f.stepCd = 0.1;
    this._to(f, "step");
    this._ev("step", { side: f.side });
  };
  Match.prototype._startMove = function (f, m, linked) {
    this._to(f, "atk");
    f.move = m; f.hit = false; f.landed = false; f.hits = 0; f.lockFace = 1; f.chained = !!linked; f.mash = 0;
    f.atkId = ++this.atkSeq;
    if (m.id === "super") {
      f.meter = 0; f.stats.supers++;
      this._ev("super", { side: f.side, sup: m.sup });
    } else this._ev("swing", { side: f.side, move: m.id, linked: !!linked });
  };

  Match.prototype._atk = function (f, o, ax, dt) {
    var m = f.move, st = f.st;
    if (st < m.start) {
      // A step back first (a vertical swing misses while it lasts).
      if (m.back) { var bv = m.back / m.start * dt; f.x -= Math.sin(f.face) * bv; f.z -= Math.cos(f.face) * bv; }
      // Wind-up: lunge forward (never through the other fighter).
      if (m.lunge && ax.d > BODY + 0.05) {
        var mv = Math.min(m.lunge / m.start * dt, ax.d - BODY - 0.05);
        f.x += Math.sin(f.face) * mv; f.z += Math.cos(f.face) * mv;
      }
      if (m.dash === undefined) return;
    }
    if (st >= m.start && st < m.start + m.act) {
      if (m.dash) {
        var dv = Math.min(m.dash * dt, Math.max(0, ax.d - BODY - 0.02));
        f.x += Math.sin(f.face) * dv; f.z += Math.cos(f.face) * dv;
        f.face = Math.atan2(o.x - f.x, o.z - f.z);   // the rush follows you
        var every = m.act / m.multi, due = Math.min(m.multi, Math.floor((st - m.start) / every) + 1);
        if (f.hits < due) { f.hits++; this._tryHit(f, o, m, f.hits === m.multi); }
      } else if (m.kind === "p") {
        if (!f.hit) { f.hit = true; this._throwBall(f, m); }
      } else if (m.kind === "t") {
        if (!f.hit) this._tryGrab(f, o, m);
      } else if (m.stance) { /* held out: a hit on it is parried (see _tryHit) */ }
      else if (!f.hit) this._tryHit(f, o, m, true);
      if (f.state !== "atk") return;   // the throw took hold
    }
    // Strings: a button pressed during a swing that landed goes on to the next move as soon as the hit is out.
    var links = m.id !== "super" && LINKS[m.id];
    if (links && f.landed && (f.mash || 0) < 2 && f.buf && links[f.buf.what] && st >= m.start + m.act * 0.5 && this.time - f.buf.t <= BUFFER + 0.25) {
      var nx = links[f.buf.what];
      f.buf = null; f.chained = true;
      this._startMove(f, LINKED[nx] || MOVES[nx], true);
      return;
    }
    if (st >= moveTime(m) + (f.whiffed === f.atkId ? WHIFF_EXTRA : 0)) this._to(f, "idle");
  };

  // Did the swing reach? Returns "hit", "block", "evade", "miss".
  Match.prototype._tryHit = function (f, o, m, last) {
    var dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 0.001;
    var juggle = o.state === "down" && o.airborne && !o.ko && !o.ringout && o.juggles < JUGGLE_MAX && m.kind !== "p";
    if (o.ringout || o.state === "rise" || o.state === "ko" || (o.state === "down" && !juggle)) return "miss";
    var stepping = (o.state === "step" && o.st < STEP_EVADE && m.kind === "v") ||
      (o.state === "atk" && o.move && o.move.back && o.st < o.move.start && m.kind === "v");
    if (juggle) { var jd = Math.hypot(o.x - f.x, o.z - f.z); if (jd > m.reach + 0.45) return this._whiff(f, o, m); return this._juggle(f, o, m); }
    if (m.kind !== "r") {
      var cos = (dx * Math.sin(f.face) + dz * Math.cos(f.face)) / d;
      if (d > m.reach + 0.25 || cos < (m.cone || 0)) {
        // Missed because the other one stepped aside: that is a dodge, and it says so.
        if (stepping && d < m.reach + 0.9) { f.hit = true; o.stats.evades++; this._ev("evade", { side: o.side, by: f.side }); return "evade"; }
        return this._whiff(f, o, m);
      }
    } else if (d > m.reach) return this._whiff(f, o, m);
    if (m.minReach && d < m.minReach) return this._whiff(f, o, m);
    // Heights: a crouching guard ducks a high; a jump clears a low.
    var crouching = (o.state === "block" || o.state === "bstun") && o.low;
    if (m.hi === "high" && crouching && !m.unblock) { f.hit = true; o.stats.evades++; this._ev("duck", { side: o.side, by: f.side }); this._whiff(f, o, m); return "evade"; }
    if (m.hi === "low" && o.state === "atk" && o.move && o.move.jump && o.st < o.move.start + o.move.act) { f.hit = true; o.stats.evades++; this._ev("evade", { side: o.side, by: f.side, jump: true }); return "evade"; }
    if (stepping) {
      f.hit = true; o.stats.evades++;
      this._ev("evade", { side: o.side, by: f.side });
      return "evade";
    }
    f.hit = true;
    o.hitKind = m.kind === "v" ? "v" : "h"; o.hitHi = m.hi || "mid";
    // A held-out counter stance parries a high or mid swing.
    if (o.state === "atk" && o.move && o.move.stance && o.st >= o.move.start && o.st < o.move.start + o.move.act && m.hi !== "low" && !m.unblock && this._facing(o, f)) {
      f.state = "crush"; f.st = 0; f.stun = PARRY_STUN + 0.1; f.move = null; f.lockFace = 0; f.buf = null; f.combo = 0;
      this._knock(f, -dx / d, -dz / d, 0.35);
      o.meter = Math.min(METER_MAX, o.meter + PARRY_METER); o.stats.parries++;
      this._to(o, "idle");
      this._ev("parry", { side: o.side, by: f.side, move: m.id, stance: true });
      this.hitStop = 0.12;
      return "parry";
    }
    // Armour: a heavy start takes the hit and keeps going.
    if (o.state === "atk" && o.move && o.move.armor && o.st < o.move.start + o.move.act && m.id !== "super" && !m.launch) {
      this._damage(o, f, m.dmg * f.dmgMul * 0.8, true);
      this._ev("armor", { side: o.side, by: f.side, dmg: Math.round(m.dmg * f.dmgMul * 0.8) });
      this.hitStop = 0.05;
      if (o.hp <= 0) this._ko(f, o, "ko");
      return "hit";
    }
    var guarding = (o.state === "block" || o.state === "bstun") && this._facing(o, f) && !m.unblock && (crouching ? m.hi === "low" : m.hi !== "low");
    if (guarding && o.state === "block" && this.time - o.guardAt <= PARRY_WIN) {
      // Parry: the swing bounces back, the attacker staggers and the parrier can hit back.
      f.state = "crush"; f.st = 0; f.stun = PARRY_STUN; f.move = null; f.lockFace = 0; f.buf = null; f.combo = 0;
      this._knock(f, -dx / d, -dz / d, 0.35);
      o.meter = Math.min(METER_MAX, o.meter + PARRY_METER); o.stats.parries++; o.guardAt = -9;
      this._ev("parry", { side: o.side, by: f.side, move: m.id });
      this.hitStop = 0.12;
      return "parry";
    }
    if (guarding && !m.unblock) {
      if (m.crush) {
        this._damage(o, f, CRUSH_DMG, false);
        o.state = "crush"; o.st = 0; o.stun = CRUSH_STUN; o.move = null; o.lockFace = 0;
        this._knock(o, dx / d, dz / d, 0.6);
        this._ev("crush", { side: o.side, by: f.side });
        this.hitStop = 0.08;
        return "hit";
      }
      o.state = "bstun"; o.st = 0; o.stun = m.bs;
      this._knock(o, dx / d, dz / d, m.push * 0.5);
      o.meter = Math.min(METER_MAX, o.meter + 3); f.meter = Math.min(METER_MAX, f.meter + 1);
      o.stats.blocks++;
      this._ev("block", { side: o.side, by: f.side, move: m.id });
      this.hitStop = 0.04;
      return "block";
    }
    var counter = o.state === "atk" && o.st < (o.move ? o.move.start : 0) && m.id !== "super";
    var crit = counter && !!m.crit;
    var combo = this._comboUp(f, o);
    var dmg = m.dmg * f.dmgMul * (crit ? CRIT_MUL : counter ? COUNTER_MUL : 1) * this._comboMul(combo);
    this._damage(o, f, dmg, true);
    o.lockFace = 0; o.move = null;
    if (m.slow) o.slow = m.slow;
    if (m.launch || (m.dash && last)) {
      o.state = "down"; o.st = 0; o.airborne = true; o.vy = m.launch ? 4.2 : 2.5; o.y = Math.max(o.y, 0.01); o.juggles = 0;
    } else { o.state = "hstun"; o.st = 0; o.stun = m.hs; }
    this._knock(o, dx / d, dz / d, (m.dash && !last) ? 0.15 : m.push);
    o.canFall = m.push >= 1.4 && (!m.dash || last);
    f.stats.hits++; f.landed = true;
    this._ev("hit", { side: o.side, by: f.side, move: m.id, sup: m.sup || "", dmg: Math.round(dmg), counter: counter, big: dmg >= 15 || !!m.launch, combo: combo, crit: crit, hi: m.hi, special: m.id === "special" ? m.slot : "" });
    this.hitStop = m.id === "super" ? 0.1 : dmg >= 15 ? 0.09 : 0.05;
    if (o.hp <= 0) this._ko(f, o, "ko");
    return "hit";
  };
  // Throw: takes hold of a fighter who stands in reach (idle, walking or guarding standing up).
  Match.prototype._tryGrab = function (f, o, m) {
    var dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 0.001;
    var cos = (dx * Math.sin(f.face) + dz * Math.cos(f.face)) / d;
    var standing = (o.state === "idle" || o.state === "walk" || (o.state === "block" && !o.low)) && o.y <= 0.01 && !o.ringout;
    if (d > m.reach + 0.15 || cos < m.cone || !standing) {
      if (f.st >= m.start + m.act - 0.01) { f.hit = true; this._whiff(f, o, m); this._ev("grabMiss", { side: f.side, crouch: o.low && o.state === "block" }); }
      return "miss";
    }
    f.hit = true;
    this._to(f, "throwing"); f.thrown = false; f.lockFace = 1;
    this._to(o, "grabbed"); o.buf = null; o.techReq = false;
    o.x = f.x + Math.sin(f.face) * 0.72; o.z = f.z + Math.cos(f.face) * 0.72; o.face = f.face + Math.PI; o.kx = o.kz = 0;
    this._ev("grab", { side: o.side, by: f.side });
    return "grab";
  };
  // The throw lands: a spin that swaps sides, then a push. It can knock someone off.
  Match.prototype._throwLand = function (f, o) {
    f.thrown = true;
    if (o.state !== "grabbed") return;
    var nx = -Math.sin(f.face), nz = -Math.cos(f.face);   // thrown behind the thrower
    o.x = f.x + nx * 0.8; o.z = f.z + nz * 0.8;
    var combo = this._comboUp(f, o), dmg = THROW_DMG * f.dmgMul;
    this._damage(o, f, dmg, true);
    o.state = "down"; o.st = 0; o.airborne = true; o.vy = 3.2; o.y = 0.05; o.juggles = JUGGLE_MAX; o.move = null;
    this._knock(o, nx, nz, 1.5); o.canFall = true;
    f.face = Math.atan2(o.x - f.x, o.z - f.z);
    f.stats.hits++; f.stats.throws++;
    this._ev("hit", { side: o.side, by: f.side, move: "throw", dmg: Math.round(dmg), big: true, combo: combo, throw: true });
    this.hitStop = 0.09;
    if (o.hp <= 0) this._ko(f, o, "ko");
  };
  // Throw broken: both are pushed apart, nobody is hurt.
  Match.prototype._tech = function (o) {
    var f = this.f[1 - o.side];
    if (f.state !== "throwing" || f.thrown) return;
    f.thrown = true;
    var dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1;
    this._to(f, "bstun"); f.stun = 0.25; this._to(o, "bstun"); o.stun = 0.2;
    this._knock(o, dx / d, dz / d, 0.7); this._knock(f, -dx / d, -dz / d, 0.5);
    this._ev("tech", { side: o.side, by: f.side });
    this.hitStop = 0.06;
  };
  Match.prototype._whiff = function (f, o, m) {
    if (m.dash) return "miss";
    if (!f.whiffed || f.whiffed !== f.atkId) { f.whiffed = f.atkId; this._ev("whiff", { side: f.side, move: m.id }); }
    return "miss";
  };
  // A hit on someone still reeling (hit stun, stagger, in the air) adds to the combo; anything else starts a new one.
  Match.prototype._comboUp = function (f, o) {
    var reeling = o.state === "hstun" || o.state === "crush" || (o.state === "down" && o.airborne);
    f.combo = reeling && f.combo > 0 ? f.combo + 1 : 1;
    if (f.combo > f.stats.bestCombo) f.stats.bestCombo = f.combo;
    return f.combo;
  };
  Match.prototype._comboMul = function (c) { return Math.max(COMBO_MIN, 1 - COMBO_SCALE * (c - 1)); };
  // A hit on a fighter in the air (after a launch): less damage, it keeps them up a moment longer.
  Match.prototype._juggle = function (f, o, m) {
    f.hit = true; f.landed = true;
    var combo = this._comboUp(f, o), dmg = m.dmg * f.dmgMul * JUGGLE_MUL * this._comboMul(combo);
    this._damage(o, f, dmg, true);
    o.juggles++; o.vy = Math.max(o.vy, 2.6); o.y = Math.max(o.y, 0.05);
    var dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1;
    this._knock(o, dx / d, dz / d, Math.min(m.push, 0.8));
    o.canFall = m.push >= 1.4;
    f.stats.hits++;
    this._ev("hit", { side: o.side, by: f.side, move: m.id, sup: m.sup || "", dmg: Math.round(dmg), juggle: true, big: false, combo: combo });
    this.hitStop = 0.06;
    if (o.hp <= 0) this._ko(f, o, "ko");
    return "hit";
  };
  Match.prototype._facing = function (o, f) {
    var dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz) || 1;
    return (dx * Math.sin(o.face) + dz * Math.cos(o.face)) / d > 0.2;
  };
  Match.prototype._knock = function (o, nx, nz, push) { o.kx = nx * push * KB_DECAY; o.kz = nz * push * KB_DECAY; };
  Match.prototype._damage = function (o, f, dmg, gauge) {
    o.hp = Math.max(this.practice ? 1 : 0, o.hp - dmg);
    f.stats.dealt += dmg;
    if (gauge) {
      f.meter = Math.min(METER_MAX, f.meter + dmg * 1.1);
      o.meter = Math.min(METER_MAX, o.meter + dmg * 0.8);
    }
  };

  // Balls (two supers throw one). They fly at chest height; a sidestep dodges the straight one.
  Match.prototype._throwBall = function (f, m) {
    this.proj.push({ by: f.side, x: f.x + Math.sin(f.face) * 0.6, z: f.z + Math.cos(f.face) * 0.6, y: 1.15,
      dx: Math.sin(f.face), dz: Math.cos(f.face), m: m, life: 1.6, id: ++this.atkSeq });
    this._ev("ball", { side: f.side, sup: m.sup });
  };
  Match.prototype._projectiles = function (dt) {
    for (var i = this.proj.length - 1; i >= 0; i--) {
      var p = this.proj[i], o = this.f[1 - p.by], m = p.m;
      if (m.home) {
        var want = Math.atan2(o.x - p.x, o.z - p.z), cur = Math.atan2(p.dx, p.dz), da = want - cur;
        while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        cur += clamp(da, -m.home * dt, m.home * dt); p.dx = Math.sin(cur); p.dz = Math.cos(cur);
      }
      p.x += p.dx * m.speed * dt; p.z += p.dz * m.speed * dt; p.life -= dt;
      var d = Math.hypot(o.x - p.x, o.z - p.z), gone = p.life <= 0;
      var dodging = o.state === "step" && o.st < STEP_EVADE + 0.1 && !m.home;
      if (!gone && dodging && d < 1.1 && !p.evaded) { p.evaded = true; o.stats.evades++; this._ev("evade", { side: o.side, by: p.by }); }
      if (!gone && d < 0.55 && !o.ringout && o.state !== "down" && o.state !== "rise") {
        if (dodging || p.evaded) { /* it flies past */ }
        else if (!m.unblock && (o.state === "block" || o.state === "bstun") && !o.low && this._facing(o, this.f[p.by])) {
          o.state = "bstun"; o.st = 0; o.stun = m.bs || 0.16; o.stats.blocks++;
          this._ev("block", { side: o.side, by: p.by, move: "special" });
          gone = true;
        } else {
          var f = this.f[p.by], combo = this._comboUp(f, o), dmg = m.dmg * f.dmgMul * this._comboMul(combo);
          this._damage(o, f, dmg, true);
          o.state = "hstun"; o.st = 0; o.stun = m.hs; o.move = null; o.lockFace = 0;
          this._knock(o, p.dx, p.dz, m.push);
          o.canFall = m.id === "super";
          f.stats.hits++;
          this._ev("hit", { side: o.side, by: p.by, move: m.id, sup: m.id === "super" ? m.sup : "", dmg: Math.round(dmg), big: m.id === "super", ball: true, x: p.x, z: p.z, combo: combo });
          this.hitStop = 0.08;
          if (o.hp <= 0) this._ko(f, o, "ko");
          gone = true;
        }
      }
      if (gone || Math.abs(p.x) > HX + 3 || Math.abs(p.z) > HZ + 3) this.proj.splice(i, 1);
    }
  };

  Match.prototype._checkFalls = function () {
    for (var i = 0; i < 2; i++) {
      var f = this.f[i];
      if (!f.ringout && !this._onStage(f)) {
        f.ringout = true; f.airborne = true; f.vy = Math.min(f.vy, 1); f.state = "down"; f.st = 0;
        this._ko(this.f[1 - i], f, "ringout");
        return;
      }
    }
  };
  Match.prototype._ko = function (w, l, how) {
    if (this.phase !== "fight" || this.practice) return;
    this.phase = "ko"; this.pt = 0; this.roundWinner = w.side; this.roundHow = how;
    w.rounds++;
    if (how === "ko") { l.state = "down"; l.st = 0; l.airborne = true; l.vy = Math.max(l.vy, 3); l.ko = true; }
    var perfect = w.hp >= w.hpMax;
    this._ev("ko", { side: w.side, how: how, perfect: perfect, matchPoint: w.rounds >= ROUNDS_TO_WIN });
  };
  Match.prototype._timeUp = function () {
    if (this.phase !== "fight") return;
    var a = this.f[0], b = this.f[1], ra = a.hp / a.hpMax, rb = b.hp / b.hpMax;
    var w = ra > rb ? a : rb > ra ? b : null;
    this.phase = "ko"; this.pt = 0; this.roundHow = "time";
    if (w) { w.rounds++; this.roundWinner = w.side; } else { a.rounds++; b.rounds++; this.roundWinner = -1; }   // a draw gives both a round
    this._ev("ko", { side: w ? w.side : -1, how: "time", matchPoint: a.rounds >= ROUNDS_TO_WIN || b.rounds >= ROUNDS_TO_WIN });
  };
  Match.prototype._afterRound = function () {
    var a = this.f[0], b = this.f[1];
    a.ko = false; b.ko = false;
    if (a.rounds >= ROUNDS_TO_WIN || b.rounds >= ROUNDS_TO_WIN) {
      // Two drawn rounds at 1-1 can make 2-2: the one with more health left wins, else the player.
      this.winner = a.rounds > b.rounds ? 0 : b.rounds > a.rounds ? 1 : (a.hp / a.hpMax >= b.hp / b.hpMax ? 0 : 1);
      this.phase = "over";
      this._ev("over", { winner: this.winner });
      return;
    }
    this._newRound();
  };
  Match.prototype._separate = function () {
    var a = this.f[0], b = this.f[1];
    if (a.ringout || b.ringout) return;
    var dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < BODY) {
      var n = d > 0.001 ? 1 / d : 0, push = (BODY - d) / 2;
      if (!n) { dx = 0; dz = 1; n = 1; }
      a.x -= dx * n * push; a.z -= dz * n * push; b.x += dx * n * push; b.z += dz * n * push;
      // Bodies never push each other off the stage: only a big hit's knockback does.
      if (!(a.canFall && (a.kx || a.kz))) this._clampEdge(a, 0.05);
      if (!(b.canFall && (b.kx || b.kz))) this._clampEdge(b, 0.05);
    }
  };

  // Metres from a fighter to the edge of the stage straight behind it.
  function roomBehind(f) {
    var bx = -Math.sin(f.face), bz = -Math.cos(f.face), tx = Infinity, tz = Infinity;
    if (bx > 1e-6) tx = (HX - f.x) / bx; else if (bx < -1e-6) tx = (-HX - f.x) / bx;
    if (bz > 1e-6) tz = (HZ - f.z) / bz; else if (bz < -1e-6) tz = (-HZ - f.z) / bz;
    return Math.max(0, Math.min(tx, tz));
  }

  // ───────────────────────── Computer opponent ─────────────────────────
  // It sees your move only after its reaction time, then guards, sidesteps or backs off; it punishes a missed swing;
  // it reads a player who guards all the time (more smashes) or sidesteps all the time (more dinks).
  function AI(match, side, skill, rng) {
    this.m = match; this.side = side; this.s = skill; this.rng = rng || match.rng;
    this.next = 0; this.seen = 0; this.reactAt = -1; this.guardUntil = 0; this.punished = 0; this.plan = null;
    this.mx = 0; this.mz = 0; this.guardT = 0; this.stepT = 0; this.watchT = 0;
  }
  AI.prototype.r = function () { return this.rng(); };
  AI.prototype.tick = function (dt) {
    var m = this.m, me = m.f[this.side], you = m.f[1 - this.side], s = this.s, now = m.time;
    var d = m.dist();
    // What the other player keeps doing (for the reads).
    this.watchT += dt;
    if (you.state === "block") this.guardT += dt;
    if (you.state === "step") this.stepT += dt;
    if (you.state === "block" && you.low) this.lowT = (this.lowT || 0) + dt;
    if (this.watchT > 6) { this.watchT *= 0.5; this.guardT *= 0.5; this.stepT *= 0.5; this.lowT = (this.lowT || 0) * 0.5; }
    if (m.phase !== "fight") { m.setInput(this.side, 0, 0, false); return; }
    // Grabbed: tries to break the throw after its reaction time.
    if (me.state === "grabbed") {
      if (!this.inGrab) { this.inGrab = true; this.techAt = now + s.react * (0.6 + 0.6 * this.r()); this.techDone = false; }
      if (!this.techDone && now >= this.techAt) { this.techDone = true; if (this.r() < s.tech) m.press(this.side, "throw"); }
      m.setInput(this.side, 0, 0, false); return;
    }
    this.inGrab = false;
    // A player who swings all the time gets read: guard, then hit back between two swings.
    if (you.state === "atk" && you.atkId !== this.lastAtk) { this.lastAtk = you.atkId; (this.swings = this.swings || []).push(now); }
    this.swings = (this.swings || []).filter(function (x) { return now - x < 2; });
    var mashing = this.swings.length >= 3;
    if (me.state === "bstun" && !this.wasBlocking) this.interrupt = this.r() < s.riposte + (mashing ? 0.15 : 0);
    // After a parry or a dodge it always answers (at its reaction time).
    if (you.state === "crush" && free(me) && d < MOVES.drive.reach && this.r() < 0.5 + s.riposte * 0.5) m.press(this.side, d < MOVES.dink.reach ? "dink" : "drive");
    this.wasBlocking = me.state === "bstun";
    if (this.interrupt && free(me)) {
      this.interrupt = false; this.guardUntil = 0;
      m.press(this.side, d < MOVES.dink.reach + 0.1 ? "dink" : "drive");
    }
    if (mashing && d < 2.3 && free(me) && me.state !== "atk" && now >= this.guardUntil && now >= (this.readAt || 0)) {
      this.readAt = now + s.think;
      if (this.r() < s.blockP + 0.25) { this.guardUntil = now + 0.4; this.guardLow = false; }
    }
    var guard = now < this.guardUntil && !(this.parryAt && now < this.parryAt);
    me.noParry = !this.parryAt;   // only a guard it timed on purpose can parry
    if (this.parryAt && now >= this.guardUntil) this.parryAt = 0;
    // 1. React to your swing (after the reaction time, once per swing).
    if (you.state === "atk" && you.atkId !== this.seen) {
      this.seen = you.atkId; this.reactAt = now + s.react * (0.75 + 0.5 * this.r()); this.decided = false;
    }
    var yp = phaseOf(you);
    if (you.state === "atk" && you.atkId === this.seen && !this.decided && now >= this.reactAt && yp !== "rec" && free(me)) {
      this.decided = true;
      var mv = you.move, inRange = d < (mv.reach || 2.5) + 0.8 || mv.kind === "p";
      if (inRange) {
        var r = this.r();
        if (mv.hi === "low" && !mv.unblock) {
          // A low: crouch and guard (a standing guard does not stop it).
          if (r < s.lowRead) { this.guardUntil = now + moveTime(mv) - you.st + 0.05; this.guardLow = true; guard = true; }
        } else if (mv.kind === "t") {
          // A throw coming: step away from it.
          if (r < s.stepP + 0.2 * s.k) this.plan = { back: now + 0.3 };
        } else if (mv.kind === "v" || (mv.kind === "p" && !mv.home)) {
          if (r < s.stepP * (mv.id === "smash" ? 1.4 : 1)) { m.press(this.side, "step"); this.mz = 0; }
          else if (mv.id === "smash" && r < s.stepP * 1.4 + 0.25 * s.k) { this.plan = { back: now + 0.45 }; }
          else if (!mv.unblock && r < s.stepP + s.blockP) { this.guardUntil = now + moveTime(mv) - you.st + 0.05; this.guardLow = false; guard = true; }
        } else if (!mv.unblock && r < s.blockP) {
          this.guardUntil = now + moveTime(mv) - you.st + 0.05; guard = true;
          // A high Dink: a good opponent sometimes ducks it instead, and hits back from the crouch.
          this.guardLow = mv.hi === "high" && this.r() < s.lowRead * (mashing ? 1.3 : 0.4);
          // A good opponent times its guard to parry: it raises the paddle just before the hit.
          var toHit = mv.start - you.st;
          if (toHit > 0.1 && this.r() < s.parry) { this.parryAt = now + toHit - 0.09; guard = false; }
        }
        else if (mv.kind === "h" && r < s.blockP + 0.25 * s.k && phaseOf(you) === "start" && you.move.id !== "super") {
          // Beat a slow swing to it with a quick dink.
          if (d < MOVES.dink.reach + 0.2 && you.move.start - you.st > MOVES.dink.start) m.press(this.side, "dink");
        }
      }
    }
    // 2. Punish a missed or blocked swing.
    if (you.state === "atk" && yp === "rec" && you.atkId !== this.punished && free(me) && !guard) {
      this.punished = you.atkId;
      var left = moveTime(you.move) - you.st;
      if (this.r() < s.punish && left > 0.12) {
        if (d < MOVES.drive.reach + 0.2 && left > MOVES.drive.start - 0.02) m.press(this.side, "drive");
        else if (d < MOVES.dink.reach + 0.1) m.press(this.side, "dink");
      }
    }
    // Keep a string going once a hit lands: more dinks, or into a Drive, or a Drive into a Smash.
    if (me.state === "atk" && me.move && me.landed && !me.buf && me.atkId !== this.linked) {
      this.linked = me.atkId;
      var id = me.move.id, rl = this.r();
      if (rl < s.link) {
        if (id === "drive") m.press(this.side, "smash");
        else if (id === "dink3") { if (rl < s.link * 0.5) m.press(this.side, "smash"); }
        else if (id === "dink" || id === "dink2") m.press(this.side, rl < s.link * (s.style.chain || 0.5) ? "dink" : "drive");
      } else if (me.move.chain && this.r() < (s.style.chain || 0.35)) m.press(this.side, "dink");
    }
    // You are in the air after its launch: hit you again before you land.
    if (you.state === "down" && you.airborne && !you.ko && free(me) && d < MOVES.dink.reach + 0.3 && this.r() < s.link * 0.6 && you.juggles < 2) m.press(this.side, "dink");
    if (!guard) this.guardLow = false;
    if (guard) { m.setInput(this.side, 0, 0, true, !!this.guardLow); return; }
    // 3. Move and attack (a decision every `think` seconds).
    if (this.plan && this.plan.back > now) { m.setInput(this.side, -1, 0, false); return; }
    this.plan = null;
    if (now >= this.next) {
      this.next = now + s.think * (0.5 + 0.5 * this.r());
      // Against a player who swings all the time: stand just out of Dink reach, so the swings miss, and drive into them.
      var want = mashing ? 1.85 : s.style.range;
      if (d > 2.6) want = Math.min(want, 1.5);   // never stays away: comes back to fight
      this.mx = d > want + 0.3 ? 1 : d < want - 0.45 ? -1 : (this.r() < 0.3 ? (this.r() < 0.5 ? 1 : -1) * 0.6 : 0);
      if (s.style.back && this.r() < s.style.back) this.mx = -1;
      this.mz = this.r() < (s.style.circle || 0.12) ? (this.r() < 0.5 ? 1 : -1) : 0;
      // Back to the edge: circle back towards the middle instead of backing off (a smash there would knock it out).
      var room = roomBehind(me);
      if (room < 2.6) {
        if (this.mx < 0) this.mx = this.r() < 0.5 ? 0.7 : 0;
        if (this.r() < 0.5 + s.k * 0.4) {
          var ax = m._axis(me);
          this.mz = (ax.sx * -me.x + ax.sz * -me.z) >= 0 ? 1 : -1;
          if (room < 1.8 && this.r() < s.stepP) { m.setInput(this.side, 0, this.mz, false); m.press(this.side, "step"); }
        }
      }
      if (free(me) && you.state !== "down" && you.state !== "rise") {
        if (me.meter >= METER_MAX && me.sup) {
          var sm = SUPERS[me.sup];
          if (sm.kind === "p" ? d > 2.2 || this.r() < 0.4 : d < sm.reach) { m.press(this.side, "super"); }
        }
        if (mashing && this.r() < clamp(s.k, 0, 1)) { /* wait: the guard, the hit back and the punish above do the work */ }
        else if (d < 2.25 && this.r() < s.aggr) {
          var wD = s.style.wD, wV = s.style.wV, wS = s.style.wS, wL = 0.5, wT = d < MOVES.throw.reach + 0.1 ? 0.35 : 0, tot = this.watchT || 1;
          if (this.guardT / tot > 0.3) { wS *= 3; wL *= 3; wT *= 4; }   // you guard a lot: break it, go under it, throw you
          if ((this.lowT || 0) / tot > 0.15) { wV *= 2.5; wD *= 0.3; }     // you crouch a lot: mids
          if (this.stepT / tot > 0.15) { wD *= 2.5; wS *= 0.5; }   // you sidestep a lot: dink you
          if (mashing) { wD *= 2.5; wV *= 0.6; wS *= 0.4; }          // you swing all the time: the quickest move wins
          if (d > MOVES.dink.reach + 0.15) wD *= 0.25;
          if (this.r() < s.special) {
            // One of its style moves: forward when it wants to close in, back when it is close.
            var slot = d > 1.9 ? "f" : d < 1.2 ? (this.r() < 0.5 ? "b" : "n") : ["n", "f", "b"][Math.floor(this.r() * 3)];
            m.press(this.side, "special", slot);
          } else {
            var pick = this.r() * (wD + wV + wS + wL + wT);
            m.press(this.side, pick < wD ? "dink" : pick < wD + wV ? "drive" : pick < wD + wV + wS ? "smash" : pick < wD + wV + wS + wL ? "low" : "throw");
          }
        } else if (d < 1.9 && this.r() < s.stepP * 0.25) m.press(this.side, "step");
        else if (d >= 2.1 && d < 2.6 && this.r() < s.aggr * 0.2) m.press(this.side, "drive");   // a lunging drive from a distance
      }
    }
    m.setInput(this.side, this.mx, this.mz, false);
  };

  window.KR_FIGHT_ENGINE = {
    Match: Match, AI: AI, aiSkill: aiSkill, MOVES: MOVES, SUPERS: SUPERS, STYLES: STYLES, OPP_SUPER: OPP_SUPER, STYLE_MOVES: STYLE_MOVES,
    phaseOf: phaseOf, moveTime: moveTime, free: free, roomBehind: roomBehind,
    C: { HX: HX, HZ: HZ, EDGE: EDGE, BODY: BODY, ROUND_TIME: ROUND_TIME, ROUNDS_TO_WIN: ROUNDS_TO_WIN, HP: HP, BOSS_HP: BOSS_HP,
      INTRO: INTRO, KO_PAUSE: KO_PAUSE, METER_MAX: METER_MAX, THROW_TECH: THROW_TECH, STEP_EVADE: STEP_EVADE, STEP_TIME: STEP_TIME, CRUSH_STUN: CRUSH_STUN, DOWN_TIME: DOWN_TIME }
  };
})();
