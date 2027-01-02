// Dink Duel, mode Simple : règles et physique du prototype (sans dessin, testable avec node).
// Repère : x de -3.05 (gauche) à 3.05 (droite), z = distance au filet (z>0 chez Coco, z<0 chez toi).
(function (root) {
  'use strict';

  var HALF = 3.05, DEEP = 6.7, TARGET = 4;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var dist = function (a, b) { return Math.hypot(a.x - b.x, a.z - b.z); };

  // Réglages d'équilibre, calés avec sim.cjs.
  var TUNE = { cSpeed: 4.036, cSkill: 1.287, cAcc: 17.319, cReact: 0.218, cReach: 0.771, cDive: 0.703, myT: 0.921, cT: 1.02, cTskill: 0.25, pSpeed: 3.72, pReach: 0.8, pDive: 0.632, readW: 0.468, habitW: 0.629, readAt: 0.568, lateS: 0.292, distrust: 0.626, smashT: 0.811, pace: 0.022, fireAt: 5, floatAt: 0.4, dropT: 1.15, driveT: 0.8, lobT: 1.38, lobBack: 0.62 };

  // Le nom du coup d'après la profondeur visée chez l'adversaire.
  function shotAt(z) { return z < 2.1 ? 'drop' : z > 5 ? 'lob' : 'drive'; }

  function create(opts) {
    opts = opts || {};
    var P = {}; for (var k in TUNE) P[k] = TUNE[k]; for (var k2 in opts.tune || {}) P[k2] = opts.tune[k2];
    var rnd = opts.rng || Math.random;
    var base = opts.skill == null ? 0.5 : opts.skill;   // force de l'adversaire, de 0,15 à 0,95
    var gauss = function () { return Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd()); };

    var S = {
      phase: 'idle', t: 0, me: 0, foe: 0, rally: 0, longest: 0, smashes: 0, feints: 0, time: 0,
      player: { x: 0, z: -4.6, vx: 0, vz: 0 },
      coco: { x: 0, z: 4.6, vx: 0, vz: 0, breath: 1 },
      ball: null, aim: null, aimAge: 0, late: false, read: null, mood: 'calm',
      winner: null, how: '', events: [], habits: {}, last: 'C', first: true, giant: false, trust: 1, jitter: 0
    };
    var emit = function (type, data) { var e = data || {}; e.type = type; S.events.push(e); };

    var bucket = function (x) { return x < -0.9 ? 'L' : x > 0.9 ? 'R' : 'C'; };
    // Coco retient ce que tu joues après chaque côté : un schéma répété finit par être attendu.
    function guess() {
      var h = S.habits[S.last];
      if (!h) return null;
      var tot = h.L + h.C + h.R, k = h.L >= h.C && h.L >= h.R ? 'L' : h.R >= h.C ? 'R' : 'C';
      if (tot < 3 || h[k] / tot < 0.6) return null;
      return { x: k === 'L' ? -2.2 : k === 'R' ? 2.2 : 0, z: h['z' + k] || 4.4, sure: h[k] / tot };
    }
    function learn(x, z) {
      var h = S.habits[S.last] || (S.habits[S.last] = { L: 0, C: 0, R: 0 });
      h.L *= 0.85; h.C *= 0.85; h.R *= 0.85;
      var k = bucket(x);
      h[k] += 1; h['z' + k] = h['z' + k] ? lerp(h['z' + k], z, 0.5) : z;
      S.last = k;
    }

    function skill() {
      var s = base + 0.03 * S.me;
      if (S.mood === 'angry') s += 0.2;
      if (S.mood === 'cocky') s -= 0.22;
      return clamp(s, 0.15, 0.95);
    }
    // Au fil d'un long échange, les allonges raccourcissent : personne ne tient indéfiniment.
    function tired() { return Math.max(0.5, 1 - 0.035 * Math.max(0, S.rally - 6)); }
    function pace() { return Math.max(0.68, 1 - P.pace * S.rally); }
    function fire() { return S.rally >= P.fireAt; }

    // Accélération limitée : repartir dans l'autre sens coûte du temps (le contre-pied).
    function move(p, goal, vmax, acc, dt) {
      var dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz), wx = 0, wz = 0;
      if (d > 0.02) {
        var v = Math.min(vmax, Math.sqrt(2 * acc * 0.7 * d), d / dt);
        wx = dx / d * v; wz = dz / d * v;
      }
      var ax = wx - p.vx, az = wz - p.vz, a = Math.hypot(ax, az), m = acc * dt;
      if (a > m) { ax *= m / a; az *= m / a; }
      p.vx += ax; p.vz += az;
      var ox = p.x, oz = p.z;
      p.x = clamp(p.x + p.vx * dt, -4.2, 4.2); p.z += p.vz * dt;
      if (p === S.coco) p.z = clamp(p.z, 1.1, 7.6); else p.z = clamp(p.z, -7.6, -1.1);
      return Math.hypot(p.x - ox, p.z - oz);
    }

    function launch(from, to, T, by, kind) {
      S.ball = { from: { x: from.x, z: from.z }, to: { x: to.x, z: to.z }, t: 0, T: T, by: by, kind: kind,
        fire: fire(), giant: S.giant,
        peak: kind === 'smash' ? 0.25 : kind === 'float' ? 2.4 : kind === 'lob' ? 2.6 : kind === 'drop' ? 0.9 : kind === 'drive' ? 0.6 : 1.1 };
    }

    function serve() {
      S.phase = 'rally'; S.t = 0; S.rally = 0; S.jitter = 0; S.aim = null; S.late = false; S.read = null; S.winner = null;
      S.coco.x = 0; S.coco.z = 4.6; S.coco.vx = S.coco.vz = 0;
      S.player.x = 0; S.player.z = -4.6; S.player.vx = S.player.vz = 0;
      var was = S.giant;
      S.giant = Math.max(S.me, S.foe) === TARGET - 1;
      if (S.giant && !was) emit('giant');
      var to = { x: (rnd() - 0.5) * 2.4, z: -4.2 - rnd() };
      launch(S.coco, to, S.first ? 2.3 : 1.45, 'coco', 'normal');
      S.first = false;
      emit('serve');
    }

    function start() {
      S.me = S.foe = S.longest = S.smashes = S.feints = 0; S.time = 0; S.habits = {}; S.last = 'C'; S.trust = 1;
      S.coco.breath = 1; S.mood = 'calm'; S.giant = false; S.events = [];
      serve();
    }

    function point(winner, how, where) {
      if (winner === 'me') S.me++; else S.foe++;
      S.winner = winner; S.how = how; S.phase = 'point'; S.t = 0;
      S.longest = Math.max(S.longest, S.rally);
      var before = S.mood;
      S.mood = S.foe - S.me >= 2 ? 'cocky' : S.me - S.foe >= 2 ? 'angry' : 'calm';
      emit('point', { winner: winner, how: how, x: where.x, z: where.z, mood: S.mood, moodChanged: before !== S.mood });
    }

    // Vise un point chez Coco. Changer d'avis au tout dernier moment est une feinte.
    function aim(x, z) {
      if (S.phase !== 'rally') return;
      var next = { x: clamp(x, -2.85, 2.85), z: clamp(z, 0.6, 6.35) };
      var b = S.ball, jump = !S.aim || dist(S.aim, next) > 1.1;
      if (jump) S.aimAge = 0;
      // Un doigt qui s'agite dans tous les sens perd en précision : la cible grossit à vue d'œil.
      if (S.aim) S.jitter = Math.min(5, S.jitter + dist(S.aim, next) / 4);
      // Changer au dernier moment, en touchant ou en glissant : moins précis.
      if (b && b.by === 'coco' && S.aim && b.T - b.t < 0.3 && (jump || (S.read && dist(S.read, next) > 1.5))) S.late = true;
      S.aim = next;
    }

    // Dispersion attendue du prochain coup : sert aussi à dessiner la cible.
    function scatter(stretch) {
      var b = S.ball, incomingKind = b ? b.kind : 'normal';
      var s = 0.11 + 0.5 * stretch + (S.late ? P.lateS : 0) + 0.35 * Math.max(0, S.jitter - 1.6);
      if (incomingKind === 'float') s += 0.06;
      return s;
    }
    function stretchNow() {
      var b = S.ball;
      if (!b || b.by !== 'coco') return 0;
      // Distance qu'il restera sans doute à couvrir à l'arrivée de la balle.
      var left = Math.max(0, dist(S.player, b.to) - 4.6 * Math.max(0, b.T - b.t));
      return clamp((left - 0.5) / 1.6, 0, 1);
    }

    function playerHit(d) {
      var b = S.ball, p = S.player;
      var R = P.pReach * (b.kind === 'smash' ? 0.8 : 1) * tired() + (b.giant ? 0.35 : 0);
      var stretched = d > R;
      var stretch = stretched ? clamp(0.4 + (d - R) / 1.5, 0, 1) : clamp(d / R - 0.6, 0, 0.4) * 0.4;
      var smash = b.kind === 'float' && !stretched && !!S.aim;
      var lazy = !S.aim;
      var target = lazy ? { x: (rnd() - 0.5) * 1.6, z: 3.6 + rnd() } : S.aim;
      var sig = scatter(stretch) * (lazy ? 0.5 : 1);
      var land = { x: target.x + gauss() * sig, z: target.z + gauss() * sig };
      S.rally++;
      if (stretched) emit('dive', { who: 'me', x: p.x, z: p.z });
      // Le coup suit la cible choisie, pas le point de chute : le nom affiché sur la cible est celui qui part.
      var kind = smash ? 'smash' : lazy || stretched ? 'soft' : shotAt(target.z);
      var T = smash ? 0.5 : P.myT * (kind === 'soft' ? 1.4 : kind === 'drop' ? P.dropT : kind === 'lob' ? P.lobT : P.driveT);
      T *= smash ? 1 : pace() * (fire() ? 0.9 : 1) * (S.giant ? 1.12 : 1);
      if (!lazy) learn(target.x, target.z);
      var read = S.read;
      if (!lazy && read && Math.abs(read.x - land.x) > 2.3) { S.feints++; S.trust *= P.distrust; emit('feint'); }
      else S.trust = Math.min(1, S.trust + 0.12);
      if (smash) S.smashes++;
      emit('hit', { by: 'me', kind: kind, x: p.x, z: p.z, rally: S.rally, fire: fire(), giant: S.giant });
      if (S.rally === P.fireAt) emit('fire');
      S.aim = null; S.late = false;
      if (S.giant) p.vz -= 2.5;
      // Faute : dehors ou filet.
      if (Math.abs(land.x) > HALF || land.z > DEEP) {
        launch(p, land, T, 'me', kind); S.ball.fault = 'out'; return;
      }
      if (land.z < 0.2) {
        launch(p, { x: land.x, z: 0.05 }, T * 0.7, 'me', kind); S.ball.fault = 'net'; return;
      }
      launch(p, land, T, 'me', kind);
    }

    // Coco choisit : le coin qui te fait le plus courir, avec plus ou moins de justesse.
    function cocoShot(clean) {
      var sk = skill(), best = null, bestScore = -1e9;
      var xs = [-2.5, -1.3, 0, 1.3, 2.5], zs = [-1.7, -4, -5.9];
      var T = (P.cT - P.cTskill * sk) * (1.3 - 0.3 * clean) * pace() * (fire() ? 0.9 : 1) * (S.giant ? 1.12 : 1);
      for (var i = 0; i < xs.length; i++) for (var j = 0; j < zs.length; j++) {
        var c = { x: xs[i], z: zs[j] };
        var score = dist(S.player, c) * (0.4 + sk * clean) + rnd() * 3.4;
        if (score > bestScore) { bestScore = score; best = c; }
      }
      var spread = 0.15 + 0.3 * (1 - clean);
      var to = { x: clamp(best.x + gauss() * spread, -2.9, 2.9), z: clamp(best.z + gauss() * spread, -6.4, -0.9) };
      return { to: to, T: T, kind: to.z > -2.2 ? 'drop' : 'normal' };
    }
    // Ta balle molle : Coco smashe.
    function cocoSmash() {
      var x = S.player.x > 0 ? -2.4 : 2.4;
      var to = { x: x + gauss() * 0.35, z: clamp(-4.3 + gauss() * 1.1, -6.3, -1.6) };
      return { to: to, T: P.smashT * (S.giant ? 1.15 : 1), kind: 'smash' };
    }

    function cocoHit(d) {
      var b = S.ball, c = S.coco;
      var R = P.cReach * (b.kind === 'smash' ? 0.7 : 1) * tired() + (b.giant ? 0.3 : 0);
      var D = P.cDive * (b.kind === 'smash' ? 0.7 : 1) * tired();
      var hard = b.kind === 'smash' || b.fire;
      if (d > R + D) return point('me', b.kind === 'smash' ? 'smash' : 'winner', b.to);
      var dive = d > R;
      if (dive) emit('dive', { who: 'coco', x: c.x, z: c.z });
      if (dive && hard) return point('me', 'plouf', b.to);
      if (b.kind === 'smash' && rnd() < 0.5) return point('me', 'plouf', b.to);
      S.rally++;
      var out;
      if (dive) {
        if (rnd() < 0.14) {
          emit('hit', { by: 'coco', kind: 'soft', x: c.x, z: c.z, rally: S.rally });
          launch(c, { x: (rnd() < 0.5 ? -1 : 1) * 3.6, z: -3 }, 1.0, 'coco', 'float');
          S.ball.fault = 'out'; return;
        }
        out = { to: { x: (rnd() - 0.5) * 2.6, z: -3.2 - rnd() * 1.6 }, T: 1.35 * (S.giant ? 1.1 : 1), kind: 'float' };
      } else if (b.kind === 'soft' && d < R * 0.75) out = cocoSmash();
      else {
        // Coco à bout de bras : la balle remonte mollement, à toi de smasher.
        var clean = clamp(1 - d / R * 0.8, 0.1, 1);
        out = clean < P.floatAt ? { to: { x: (rnd() - 0.5) * 3, z: -3 - rnd() * 1.6 }, T: 1.3 * (S.giant ? 1.1 : 1), kind: 'float' } : cocoShot(clean);
      }
      emit('hit', { by: 'coco', kind: out.kind, x: c.x, z: c.z, rally: S.rally, fire: fire(), giant: S.giant });
      if (S.rally === P.fireAt) emit('fire');
      if (S.giant) c.vz += 2.5;
      launch(c, out.to, out.T, 'coco', out.kind);
      S.read = null;
    }

    function step(dt) {
      if (S.phase === 'idle' || S.phase === 'over') return;
      S.t += dt; S.time += dt;
      var c = S.coco, p = S.player;
      if (S.phase === 'point') {
        move(p, { x: p.x * 0.5, z: -4.6 }, 3, 14, dt);
        if (S.t >= 1.15) {
          if (S.me >= TARGET || S.foe >= TARGET) { S.phase = 'over'; emit('over', { winner: S.me >= TARGET ? 'me' : 'coco' }); }
          else { c.breath = Math.min(1, c.breath + 0.3); serve(); }
        }
        return;
      }
      var b = S.ball;
      b.t += dt; S.aimAge += dt; S.jitter *= Math.exp(-1.3 * dt);
      var sk = skill();
      var cv = (P.cSpeed + P.cSkill * sk) * (0.68 + 0.32 * c.breath), run = 0;
      if (b.by === 'coco') {
        // Ton joueur court tout seul vers la balle.
        if (b.t > 0.12) move(p, b.to, P.pSpeed * (0.5 + 0.5 * tired()), 24, dt);
        // Coco se replace, puis lit ta cible (ou tes habitudes) et commence à partir.
        var home = { x: b.from.x * 0.12, z: 4.4 }, g = guess(), rem = b.T - b.t;
        if (g) home = { x: lerp(home.x, g.x, P.habitW * g.sure), z: lerp(home.z, clamp(g.z, 1.8, 5.8), P.habitW * g.sure * 0.7) };
        var goal = home;
        if (rem < P.readAt) {
          // Juste avant la frappe, Coco est engagé : il ne relit plus.
          if (S.aim && S.aimAge > 0.2 && rem > 0.28) S.read = { x: S.aim.x, z: S.aim.z };
          if (S.read) goal = { x: lerp(home.x, S.read.x, P.readW * (0.5 + sk) * S.trust), z: lerp(home.z, clamp(S.read.z, 2, 5.6), 0.35) };
          if (g && g.sure > 0.75 && !S.saidRead) { emit('read'); S.saidRead = true; }
        }
        run = move(c, goal, cv, P.cAcc, dt);
        if (b.t >= b.T) {
          S.saidRead = false;
          if (b.fault) return point('me', b.fault, b.to);
          var d = dist(p, b.to);
          // Un smash ne se bloque pas tout seul : il faut choisir où le renvoyer.
          // Sans cible choisie, tu bloques mal un smash.
          if (d > (P.pReach + P.pDive) * (b.kind === 'smash' ? (S.aim ? 0.8 : 0.4) : 1) * tired() + (b.giant ? 0.35 : 0)) return point('coco', b.kind === 'smash' ? 'smash' : 'ace', b.to);
          playerHit(d);
        }
      } else {
        move(p, { x: b.to.x * 0.2, z: -4.5 }, 4.2, 20, dt);
        var react = P.cReact * (1.5 - sk);
        // Reculer sous un lob prend plus de temps que courir sur les autres coups.
        var back = b.kind === 'lob' && b.to.z > c.z ? P.lobBack : c.vz > 0.5 || b.to.z > c.z ? 0.82 : 1;
        if (b.t > react) run = move(c, { x: b.to.x, z: clamp(b.to.z + 0.3, 1.1, 7) }, cv * back, P.cAcc + 2, dt);
        else run = move(c, S.read ? { x: S.read.x, z: clamp(S.read.z, 2, 5.6) } : { x: c.x + c.vx * 0.2, z: c.z }, cv * 0.85, P.cAcc, dt);
        if (b.t >= b.T) {
          if (b.fault) return point('coco', b.fault, b.to);
          cocoHit(dist(c, b.to));
        }
      }
      c.breath = clamp(c.breath - run * 0.016 + dt * 0.012, 0.15, 1);
    }

    return { state: S, setSkill: function (v) { if (v != null) base = v; }, start: start, step: step, aim: aim, scatter: scatter, stretchNow: stretchNow, skill: skill };
  }

  var api = { create: create, shotAt: shotAt, TUNE: TUNE, HALF: HALF, DEEP: DEEP, TARGET: TARGET };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SimpleEngine = api;
})(this);
