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
    smash: { kind: "v", start: 0.38, act: 0.10, rec: 0.42, dmg: 18, reach: 2.0,  push: 1.7,  hs: 0.5,  bs: 0,    lunge: 0.45, cone: 0.9, launch: true, crush: true }
  };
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
  Object.keys(MOVES).forEach(function (k) { MOVES[k].id = k; });
  // Strings: after a hit lands, the next button goes on at once (a faster start). Dink Dink Dink, Dink into Drive,
  // Drive into Smash (the Smash launches: then a Dink can still hit them in the air, up to three times).
  var LINKS = { dink: { dink: "dink2", drive: "drive" }, dink2: { dink: "dink3", drive: "drive" }, dink3: { smash: "smash" }, drive: { smash: "smash" }, smash: { dink: "dink" } };
  var LINKED = {};
  ["dink2", "dink3", "drive", "smash"].forEach(function (k) { LINKED[k] = Object.assign({}, MOVES[k], { start: MOVES[k].start * (k === "smash" ? 0.6 : 0.7), linked: true }, k === "smash" ? { push: 1.3, dmg: 15 } : {}); });
  Object.keys(SUPERS).forEach(function (k) { SUPERS[k].id = "super"; SUPERS[k].sup = k; SUPERS[k].unblock = true; });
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
      think: lerp(0.3, 0.17, kk),
      dmg: lerp(0.85, 1.0, kk) * d.dmg * (k < 0 ? 0.85 : 1),
      sup: OPP_SUPER[idx]
    };
    // The boss already has more health and every trick: it strings and answers a little less, so it stays beatable.
    if (idx === 6) { out.link *= 0.75; out.riposte *= 0.85; out.parry *= 0.7; }
    return out;
  }

  // ───────────────────────── Fighters ─────────────────────────
  function newFighter(side, o) {
    return {
      side: side, sup: o.sup || "", hpMax: o.hp || HP, hp: o.hp || HP, meter: 0, rounds: 0, dmgMul: o.dmg || 1,
      x: 0, z: side === 0 ? -START_GAP : START_GAP, y: 0, vy: 0, kx: 0, kz: 0, face: side === 0 ? 0 : Math.PI,
      state: "idle", st: 0, move: null, hit: false, hits: 0, lockFace: 0, chained: false,
      buf: null, stepDir: 1, stepCd: 0, slow: 0, guardHeld: false, atkId: 0, airborne: false, ringout: false,
      inp: { mx: 0, mz: 0, guard: false }, guardAt: -9, combo: 0, juggles: 0,
      stats: { dealt: 0, blocks: 0, evades: 0, hits: 0, supers: 0, parries: 0, bestCombo: 0 }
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
      f.state = "idle"; f.st = 0; f.move = null; f.buf = null; f.slow = 0; f.airborne = false; f.ringout = false; f.canFall = false;
      f.face = f.side === 0 ? 0 : Math.PI;
    });
    this.proj = []; this.clock = ROUND_TIME; this.phase = "intro"; this.pt = 0; this.roundWinner = -1; this.roundHow = "";
    this._ev("round", { n: this.round, final: this.f[0].rounds === ROUNDS_TO_WIN - 1 && this.f[1].rounds === ROUNDS_TO_WIN - 1 });
    void self;
  };
  // A button press from a player or the computer: kept a short while until the fighter can act.
  Match.prototype.press = function (side, what) {
    var f = this.f[side];
    if (what === "super" && f.meter < METER_MAX) return false;
    // Buttons tapped again and again before the swing lands do not make a string: a combo is timed, not mashed.
    if (f.state === "atk" && !f.landed) f.mash = (f.mash || 0) + 1;
    f.buf = { what: what, t: this.time };
    return true;
  };
  Match.prototype.setInput = function (side, mx, mz, guard) {
    var i = this.f[side].inp; i.mx = clamp(mx || 0, -1, 1); i.mz = clamp(mz || 0, -1, 1); i.guard = !!guard;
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
    }
    if (!f.lockFace && f.state !== "down" && f.state !== "rise") f.face = Math.atan2(o.x - f.x, o.z - f.z);
    if (free(f)) this._control(f, o, ax, fdt);
    // Only a big hit (a smash, a super, the end of a dink string) can push you off the stage; any other hit stops at the edge.
    if (this.practice) f.canFall = false;
    if (!f.canFall) this._clampEdge(f, f.state === "hstun" || f.state === "crush" || f.state === "bstun" ? 0.05 : EDGE);
  };
  Match.prototype._endStates = function (f, dt) {
    if (f.state === "atk" && f.st >= moveTime(f.move)) this._to(f, "idle");
    if ((f.state === "hstun" || f.state === "bstun" || f.state === "crush") && f.st >= f.stun) this._to(f, "idle");
    if (f.state === "step" && f.st >= STEP_TIME) this._to(f, "idle");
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
      else if (MOVES[b.what]) { this._startMove(f, MOVES[b.what]); return; }
    }
    var i = f.inp;
    if (i.guard && this.phase === "fight") { if (f.state !== "block") { this._to(f, "block"); f.guardAt = f.noParry ? -9 : this.time; } return; }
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
      } else if (!f.hit) this._tryHit(f, o, m, true);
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
    var stepping = o.state === "step" && o.st < STEP_EVADE && m.kind === "v";
    if (juggle) { var jd = Math.hypot(o.x - f.x, o.z - f.z); if (jd > m.reach + 0.45) return this._whiff(f, o, m); return this._juggle(f, o, m); }
    if (m.kind !== "r") {
      var cos = (dx * Math.sin(f.face) + dz * Math.cos(f.face)) / d;
      if (d > m.reach + 0.25 || cos < (m.cone || 0)) {
        // Missed because the other one stepped aside: that is a dodge, and it says so.
        if (stepping && d < m.reach + 0.9) { f.hit = true; o.stats.evades++; this._ev("evade", { side: o.side, by: f.side }); return "evade"; }
        return this._whiff(f, o, m);
      }
    } else if (d > m.reach) return this._whiff(f, o, m);
    if (stepping) {
      f.hit = true; o.stats.evades++;
      this._ev("evade", { side: o.side, by: f.side });
      return "evade";
    }
    f.hit = true;
    var guarding = (o.state === "block" || o.state === "bstun") && this._facing(o, f);
    if (guarding && !m.unblock && o.state === "block" && this.time - o.guardAt <= PARRY_WIN) {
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
    var combo = this._comboUp(f, o);
    var dmg = m.dmg * f.dmgMul * (counter ? COUNTER_MUL : 1) * this._comboMul(combo);
    this._damage(o, f, dmg, true);
    o.lockFace = 0; o.move = null;
    if (m.slow) o.slow = m.slow;
    if (m.launch || (m.dash && last)) {
      o.state = "down"; o.st = 0; o.airborne = true; o.vy = m.launch ? 4.2 : 2.5; o.y = Math.max(o.y, 0.01); o.juggles = 0;
    } else { o.state = "hstun"; o.st = 0; o.stun = m.hs; }
    this._knock(o, dx / d, dz / d, (m.dash && !last) ? 0.15 : m.push);
    o.canFall = m.push >= 1.4 && (!m.dash || last);
    f.stats.hits++; f.landed = true;
    this._ev("hit", { side: o.side, by: f.side, move: m.id, sup: m.sup || "", dmg: Math.round(dmg), counter: counter, big: dmg >= 15 || !!m.launch, combo: combo });
    this.hitStop = m.id === "super" ? 0.1 : dmg >= 15 ? 0.09 : 0.05;
    if (o.hp <= 0) this._ko(f, o, "ko");
    return "hit";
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
        else {
          var f = this.f[p.by], combo = this._comboUp(f, o), dmg = m.dmg * f.dmgMul * this._comboMul(combo);
          this._damage(o, f, dmg, true);
          o.state = "hstun"; o.st = 0; o.stun = m.hs; o.move = null; o.lockFace = 0;
          this._knock(o, p.dx, p.dz, m.push);
          o.canFall = true;
          f.stats.hits++;
          this._ev("hit", { side: o.side, by: p.by, move: "super", sup: m.sup, dmg: Math.round(dmg), big: true, ball: true, x: p.x, z: p.z, combo: combo });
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
    if (this.watchT > 6) { this.watchT *= 0.5; this.guardT *= 0.5; this.stepT *= 0.5; }
    if (m.phase !== "fight") { m.setInput(this.side, 0, 0, false); return; }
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
      if (this.r() < s.blockP + 0.25) this.guardUntil = now + 0.4;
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
        if (mv.kind === "v" || (mv.kind === "p" && !mv.home)) {
          if (r < s.stepP * (mv.id === "smash" ? 1.4 : 1)) { m.press(this.side, "step"); this.mz = 0; }
          else if (mv.id === "smash" && r < s.stepP * 1.4 + 0.25 * s.k) { this.plan = { back: now + 0.45 }; }
          else if (!mv.unblock && r < s.stepP + s.blockP) { this.guardUntil = now + moveTime(mv) - you.st + 0.05; guard = true; }
        } else if (!mv.unblock && r < s.blockP) {
          this.guardUntil = now + moveTime(mv) - you.st + 0.05; guard = true;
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
    if (guard) { m.setInput(this.side, 0, 0, true); return; }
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
          var wD = s.style.wD, wV = s.style.wV, wS = s.style.wS, tot = this.watchT || 1;
          if (this.guardT / tot > 0.3) wS *= 3;              // you guard a lot: break it
          if (this.stepT / tot > 0.15) { wD *= 2.5; wS *= 0.5; }   // you sidestep a lot: dink you
          if (mashing) { wD *= 2.5; wV *= 0.6; wS *= 0.4; }          // you swing all the time: the quickest move wins
          if (d > MOVES.dink.reach + 0.15) wD *= 0.25;
          var pick = this.r() * (wD + wV + wS);
          m.press(this.side, pick < wD ? "dink" : pick < wD + wV ? "drive" : "smash");
        } else if (d < 1.9 && this.r() < s.stepP * 0.25) m.press(this.side, "step");
        else if (d >= 2.1 && d < 2.6 && this.r() < s.aggr * 0.2) m.press(this.side, "drive");   // a lunging drive from a distance
      }
    }
    m.setInput(this.side, this.mx, this.mz, false);
  };

  window.KR_FIGHT_ENGINE = {
    Match: Match, AI: AI, aiSkill: aiSkill, MOVES: MOVES, SUPERS: SUPERS, STYLES: STYLES, OPP_SUPER: OPP_SUPER,
    phaseOf: phaseOf, moveTime: moveTime, free: free, roomBehind: roomBehind,
    C: { HX: HX, HZ: HZ, EDGE: EDGE, BODY: BODY, ROUND_TIME: ROUND_TIME, ROUNDS_TO_WIN: ROUNDS_TO_WIN, HP: HP, BOSS_HP: BOSS_HP,
      INTRO: INTRO, KO_PAUSE: KO_PAUSE, METER_MAX: METER_MAX, STEP_EVADE: STEP_EVADE, STEP_TIME: STEP_TIME, CRUSH_STUN: CRUSH_STUN, DOWN_TIME: DOWN_TIME }
  };
})();
