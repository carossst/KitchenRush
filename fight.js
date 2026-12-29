// fight.js - Fight mode (v82, v84, v86): the Duel's characters fight in a 3D arena, at the paddle, like a 3D fighting game.
// v84: a one-minute tutorial before the first fight, parries, combos with a hit counter, a big energy bar, swing trails,
// hit flashes and a livelier arena (light towers, LED strips, screens, trees, confetti).
// v85: a style per character (Special button, alone or with the stick forward or back), Low, low guard (Guard + down),
// Throw; stronger poses and hit reactions, slow motion on critical hits, the fight's own sounds (Web Audio).
// Rules and the computer opponent live in fight-engine.js; this file draws them with three.js (vendor/three.module.min.js,
// loaded only when a fight starts) and handles the screens, the keys and the touch buttons.
// Cartoon on purpose (the opponents are inspired by real players who agreed to a light likeness): hits throw sparks
// and pickleballs, a knockout shows spinning stars. Never blood.
// Entry point: KR_FIGHT.start({ lang, t, player, opponents, difficulty, sound(name), soundOn(), haptic(type), onExit(result) }).
// v86: three arenas of its own (stadium, beach, night rooftop) and a music loop per arena; the Duel's venue is no longer used.
(() => {
  "use strict";

  var STORE = "kr:fight";
  var T = null, threeLoading = null;
  function loadThree() {
    if (T) return Promise.resolve(T);
    if (!threeLoading) threeLoading = import("./vendor/three.module.min.js").then(function (m) { T = m; return m; });
    return threeLoading;
  }
  function E() { return window.KR_FIGHT_ENGINE; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (_) { return false; } }

  function loadSave() {
    var d = {};
    try { d = JSON.parse(localStorage.getItem(STORE) || "{}"); } catch (_) { d = {}; }
    if (!d || typeof d !== "object" || Array.isArray(d)) d = {};
    var tips = {};
    if (d.tips && typeof d.tips === "object") Object.keys(d.tips).forEach(function (k) { if (d.tips[k] === true && /^[a-z]{2,12}$/.test(k)) tips[k] = true; });
    return { stage: clamp(Math.floor(Number(d.stage) || 0), 0, 98), wins: clamp(Math.floor(Number(d.wins) || 0), 0, 99999),
      losses: clamp(Math.floor(Number(d.losses) || 0), 0, 99999), tips: tips, tuto: d.tuto === true,
      arena: ARENAS.hasOwnProperty(d.arena) ? d.arena : "auto", music: d.music !== false };
  }
  function writeSave(d) { try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (_) { } }

  // Colours of a super (same as the Duel's power colours).
  var SUPER_RGB = { reach: "63,208,255", touch: "180,140,255", power: "255,122,46", precision: "255,214,10", sprint: "60,230,140", pass: "255,93,162" };
  // Swing colours, the same on the trail, the wind-up glow and the touch buttons: green Dink (guard it), blue Drive
  // (sidestep it), orange Smash (sidestep it, a guard breaks).
  var MOVE_RGB = { dink: "60,230,140", dink2: "60,230,140", dink3: "60,230,140", drive: "63,208,255", smash: "255,122,46", low: "255,93,162", throw: "255,255,255" };
  // A Special takes the colour of its height: pink low, green high, blue mid.
  function moveRgb(mv) {
    if (mv.id === "super") return SUPER_RGB[mv.sup] || "255,214,10";
    if (mv.id === "special") return mv.hi === "low" ? MOVE_RGB.low : mv.hi === "high" ? MOVE_RGB.dink : mv.crush || mv.launch ? MOVE_RGB.smash : MOVE_RGB.drive;
    return MOVE_RGB[mv.id] || "255,255,255";
  }
  // The tutorial: one short step each, done when the player does it once.
  var TUTO = ["move", "dink", "combo", "guard", "parry", "low", "lowguard", "throw", "step", "special", "super"];
  var TUTO_BTN = { dink: ["dink"], combo: ["dink", "drive"], guard: ["guard"], parry: ["guard"], low: ["low"], lowguard: ["guard"], throw: ["throw"], step: ["step"], special: ["special"], super: ["super"] };

  // The three arenas (v86). "auto" (the default) gives each opponent of the ladder its arena in turn, so a player sees
  // all three without choosing; the menu can pin one. Each arena has its own music loop (SONGS).
  var ARENA_IDS = ["stade", "plage", "toit"];
  var ARENAS = {
    stade: { kind: "park", sky: ["#2f8cff", "#aee4ff"], ground: ["#2fa862", "#3cba70"], stand: ["#24407a"], glow: "#3fd0ff",
      crowd: ["#ff5d8f", "#ffd60a", "#3fd0ff", "#ffffff", "#9bffb0", "#ff8a3d", "#c9a6ff"],
      court: { apron: "#1f7fd1", court: "#2f6fed", kitN: "#ff7a45", kitF: "#ff8d5c", line: "#ffffff" },
      hemi: 1.25, sun: [0xffffff, 1.7], rim: [0xbfd8ff, 0.7], clouds: 0xffffff },
    plage: { kind: "beach", sky: ["#ff7e5f", "#ffd8a0"], fog: "#ffcf9a", ground: ["#e2c286", "#ecd29a"], stand: ["#7a4b2a"], glow: "#2ec4b6",
      crowd: ["#ffffff", "#ffcf6b", "#ff6b6b", "#2ec4b6", "#ffe8b0"],
      court: { apron: "#1b8aa6", court: "#14a9b5", kitN: "#ff7f66", kitF: "#ff957e", line: "#fffaf0" },
      hemi: 1.2, sun: [0xffd9a8, 1.7], rim: [0xffb38a, 0.6], clouds: 0xffe2cc, sea: "#1b9fc0" },
    toit: { kind: "roof", sky: ["#070726", "#3b1d6e"], fog: "#24124f", ground: ["#2c2a45", "#34314f"], stand: ["#1e1b3a"], glow: "#ff5c9e",
      crowd: ["#ffffff", "#ff9f68", "#c9a6ff", "#ff7a9c", "#3fd0ff"],
      court: { apron: "#2a2470", court: "#5b47d8", kitN: "#ff5c9e", kitF: "#ff76ae", line: "#ffffff" },
      hemi: 0.85, sun: [0xc9b8ff, 1.25], rim: [0xff7ac0, 0.9] }
  };
  // Music: four bars of sixteen steps, one chord per bar, played live by Web Audio (no files). A step pattern is a
  // string: "x" plays on that sixteenth. arp gives chord tones (0 root, 1 third, 2 fifth, 3 octave) for the lead,
  // "-" is a rest. In the final round, or when a fighter is low, a second faster line and more hats come in.
  var SONGS = {
    stade: { bpm: 128, root: 45, chords: [[0, "m"], [-4, "M"], [3, "M"], [-2, "M"]], bassWave: "square", bassCut: 700, leadWave: "square", leadVol: 0.05,
      kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x.", bass: "x.x.x.xxx.x.x.xx", arp: "0-2-1-2-3-2-1-2-" },
    plage: { bpm: 108, root: 50, chords: [[0, "M"], [5, "M"], [-3, "m"], [-5, "M"]], bassWave: "triangle", bassCut: 0, leadWave: "sine", leadVol: 0.09, lead2Wave: "triangle",
      kick: "x......x..x.....", snare: "....x.......x...", clap: true, hat: "x.xxx.xxx.xxx.xx", hatVol: 0.06, bass: "x..x..x...x..x..", arp: "3-2-1-2--0-1-2--" },
    toit: { bpm: 140, root: 40, chords: [[0, "m"], [-4, "M"], [-7, "M"], [-2, "M"]], bassWave: "sawtooth", bassCut: 520, leadWave: "sawtooth", leadVol: 0.035, leadCut: 2400, pad: true,
      kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x.", open: true, bass: "xxxxxxxxxxxxxxxx", octBass: true, arp: "0--2--3--2--1-2-" }
  };
  var CHORD = { M: [0, 4, 7, 12], m: [0, 3, 7, 12] };
  // Phone held upright (v87): a wider lens, a quarter turn toward your side, and where the camera aims.
  var PORTRAIT_FOV = 58, PORTRAIT_TURN = 0.32, PORTRAIT_AIM = 0.85;
  var MUSIC_VOL = 0.32;
  function midiHz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  // What one step of a song plays: a list of { inst, note } (pure, so tests can check a song without audio).
  function songStep(song, step, intense) {
    var bar = Math.floor(step / 16) % song.chords.length, i = step % 16, ch = song.chords[bar], tones = CHORD[ch[1]], root = song.root + ch[0], out = [];
    if (song.kick[i] === "x") out.push({ inst: "kick" });
    if (song.snare[i] === "x") out.push({ inst: song.clap ? "clap" : "snare" });
    if (song.hat[i] === "x" || (intense && i % 2 === 1)) out.push({ inst: song.open && i % 4 === 2 ? "open" : "hat" });
    if (song.bass[i] === "x") out.push({ inst: "bass", note: root + (song.octBass && i % 2 ? 12 : 0) });
    var a = song.arp[i];
    if (a && a !== "-") out.push({ inst: "lead", note: root + 24 + tones[+a] });
    if (intense) out.push({ inst: "lead2", note: root + 36 + tones[i % 4] });
    if (song.pad && i === 0) out.push({ inst: "pad", notes: tones.slice(0, 3).map(function (t) { return root + 12 + t; }) });
    return out;
  }

  // ───────────────────────── Fight ─────────────────────────
  function Fight(opts) {
    this.o = opts || {};
    this.t = this.o.t || {};
    this.save = loadSave();
    this.touch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
    this.keys = {};
    this.btn = {};
    this.joy = null;
    this.paused = false;
    this.slowT = 0;
    this.pops = [];
    this.fx = [];
    this.reduced = reducedMotion();
    this._mount();
    this._showMenu();
  }

  Fight.prototype._mount = function () {
    var t = this.t, self = this;
    var root = document.createElement("div");
    root.className = "kr-fight";
    root.innerHTML =
      '<canvas class="kr-fight-canvas" role="img" aria-label="' + esc(t.canvasAria || "3D fight arena") + '"></canvas>' +
      '<div class="kr-fight-hud" hidden>' +
        '<button class="kr-btn-icon kr-fight-exit" aria-label="' + esc(t.pause || "Pause") + '">\u2715</button>' +
        '<div class="kr-fight-bars">' + this._sideHtml(0) + '<div class="kr-fight-clock" aria-hidden="true">60</div>' + this._sideHtml(1) + '</div>' +
      '</div>' +
      '<div class="kr-fight-pops" aria-hidden="true"></div>' +
      '<div class="kr-fight-combo kr-fight-combo--0" aria-hidden="true"><b></b><span></span></div>' +
      '<div class="kr-fight-combo kr-fight-combo--1" aria-hidden="true"><b></b><span></span></div>' +
      '<div class="kr-fight-vsplash" aria-hidden="true"><span class="kr-fight-vsplash-a"></span><b>' + esc(t.vs || "vs") + '</b><span class="kr-fight-vsplash-b"></span></div>' +
      '<div class="kr-fight-tuto" hidden><div class="kr-fight-tuto-head"><span class="kr-fight-tuto-n"></span>' +
        '<button type="button" class="kr-fight-tuto-skip" data-fight="skip">' + esc((t.tuto || {}).skip || "Skip") + '</button></div>' +
        '<p class="kr-fight-tuto-text" role="status" aria-live="polite"></p></div>' +
      '<div class="kr-fight-banner" role="status" aria-live="polite"></div>' +
      '<div class="kr-fight-coach" role="status" aria-live="polite" hidden></div>' +
      '<div class="kr-fight-pad" hidden>' +
        '<div class="kr-fight-joy" aria-hidden="true"><i></i></div>' +
        '<div class="kr-fight-btns">' +
          this._btnHtml("step", t.btnStep || "Step") + this._btnHtml("throw", t.btnThrow || "Throw") + this._btnHtml("super", t.btnSuper || "Super") +
          this._btnHtml("special", t.btnSpecial || "Special") + this._btnHtml("drive", t.btnDrive || "Drive") + this._btnHtml("smash", t.btnSmash || "Smash") +
          this._btnHtml("guard", t.btnGuard || "Guard") + this._btnHtml("low", t.btnLow || "Low") + this._btnHtml("dink", t.btnDink || "Dink") +
        '</div>' +
      '</div>' +
      '<div class="kr-fight-panel"></div>';
    document.body.appendChild(root);
    this.root = root;
    this.canvas = root.querySelector("canvas");
    this.hud = root.querySelector(".kr-fight-hud");
    this.clockEl = root.querySelector(".kr-fight-clock");
    this.bannerEl = root.querySelector(".kr-fight-banner");
    this.coachEl = root.querySelector(".kr-fight-coach");
    this.padEl = root.querySelector(".kr-fight-pad");
    this.joyEl = root.querySelector(".kr-fight-joy");
    this.panelEl = root.querySelector(".kr-fight-panel");
    this.popsEl = root.querySelector(".kr-fight-pops");
    this.sides = [0, 1].map(function (i) {
      var el = root.querySelector(".kr-fight-side--" + i);
      return { el: el, hp: el.querySelector(".kr-fight-hp i"), lag: el.querySelector(".kr-fight-hp b"), meter: el.querySelector(".kr-fight-meter i"),
        meterBox: el.querySelector(".kr-fight-meter"), pips: el.querySelector(".kr-fight-pips"), name: el.querySelector(".kr-fight-name"), lagV: 1 };
    });
    this.superBtn = root.querySelector('[data-fbtn="super"]');
    this.comboEls = [0, 1].map(function (i) { var el = root.querySelector(".kr-fight-combo--" + i); return { el: el, n: el.querySelector("b"), w: el.querySelector("span") }; });
    this.vsEl = root.querySelector(".kr-fight-vsplash");
    this.tutoEl = root.querySelector(".kr-fight-tuto");
    this.tutoN = root.querySelector(".kr-fight-tuto-n");
    this.tutoText = root.querySelector(".kr-fight-tuto-text");
    this.tutoEl.addEventListener("click", function (e) { var b = e.target.closest("[data-fight]"); if (b) self._action(b.getAttribute("data-fight")); });

    root.querySelector(".kr-fight-exit").addEventListener("click", function () { if (self.match && self.match.phase !== "over") self._pause(); else self._exit(); });
    this.panelEl.addEventListener("click", function (e) { var b = e.target.closest("[data-fight]"); if (b) self._action(b.getAttribute("data-fight")); });
    // Touch buttons: each finger keeps its role until it lifts.
    Array.prototype.forEach.call(root.querySelectorAll("[data-fbtn]"), function (b) {
      var id = b.getAttribute("data-fbtn");
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } self._btnDown(id); b.classList.add("kr-fight-btn--on"); });
      var up = function () { self._btnUp(id); b.classList.remove("kr-fight-btn--on"); };
      b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("lostpointercapture", up);
      b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    });
    var pad = this.padEl;
    pad.addEventListener("pointerdown", function (e) { if (e.target.closest("[data-fbtn]")) return; self._joyDown(e); });
    pad.addEventListener("pointermove", function (e) { self._joyMove(e); });
    pad.addEventListener("pointerup", function (e) { self._joyUp(e); });
    pad.addEventListener("pointercancel", function (e) { self._joyUp(e); });
    this._onKey = function (e) { self._key(e, true); };
    this._onKeyUp = function (e) { self._key(e, false); };
    this._onResize = function () { self._resize(); };
    this._onVis = function () { if (document.hidden && self.match && self.match.phase !== "over") self._pause(); self.lastTs = 0; };
    this._onBlur = function () { self.keys = {}; };
    document.addEventListener("keydown", this._onKey);
    document.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("resize", this._onResize);
    window.addEventListener("blur", this._onBlur);
    document.addEventListener("visibilitychange", this._onVis);
  };
  Fight.prototype._sideHtml = function (i) {
    var t = this.t;
    return '<div class="kr-fight-side kr-fight-side--' + i + '"><div class="kr-fight-namerow">' + (i === 0 ? '<span class="kr-fight-you">' + esc(t.you || "YOU") + '</span>' : '') + '<span class="kr-fight-name"></span><span class="kr-fight-pips"></span></div>' +
      '<div class="kr-fight-hp"><b></b><i></i></div>' +
      '<div class="kr-fight-en"><span class="kr-fight-en-label">' + esc(t.energy || "Energy") + '</span>' +
      '<div class="kr-fight-meter"><i></i><em>' + esc(t.superReady || "SUPER!") + '</em></div></div></div>';
  };
  // Attack buttons also show their force as dots, so the strong ones read at a glance.
  var BTN_FORCE = { dink: 1, low: 1, drive: 2, special: 2, smash: 3, throw: 3, super: 3 };
  Fight.prototype._btnHtml = function (id, label) {
    var f = BTN_FORCE[id];
    return '<button type="button" class="kr-fight-btn kr-fight-btn--' + id + '" data-fbtn="' + id + '"><span>' + esc(label) + '</span>' +
      (f ? '<small aria-hidden="true">' + dots(f) + '</small>' : '') + '</button>';
  };

  Fight.prototype._sound = function (n) { try { if (this.o.sound) this.o.sound(n); } catch (_) { } };
  // The fight's own sounds (v85), made with Web Audio: no files. Same on/off as the Duel's sound.
  Fight.prototype._sfxOn = function () { try { return typeof this.o.soundOn === "function" ? !!this.o.soundOn() : false; } catch (_) { return false; } };
  Fight.prototype._ac = function () {
    if (!this.ac) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try { this.ac = new AC(); } catch (_) { return null; }
      this.master = this.ac.createGain(); this.master.gain.value = 0.45; this.master.connect(this.ac.destination);
      var n = this.ac.sampleRate, buf = this.ac.createBuffer(1, n, n), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    if (this.ac.state === "suspended" && this.ac.resume) try { this.ac.resume(); } catch (_) { }
    return this.ac;
  };
  Fight.prototype._tone = function (type, f0, f1, dur, vol, at) {
    var ac = this.ac, t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  };
  Fight.prototype._noise = function (filter, f0, f1, dur, vol, at, q) {
    var ac = this.ac, t = ac.currentTime + (at || 0), src = ac.createBufferSource(), bq = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = this.noiseBuf; bq.type = filter; bq.Q.value = q || 1;
    bq.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) bq.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bq); bq.connect(g); g.connect(this.master); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  };
  Fight.prototype._sfx = function (name, k) {
    if (!this._sfxOn() || !this._ac()) return;
    k = k || 1;
    try {
      switch (name) {
        case "swing": this._noise("bandpass", 700, 2600 * k, 0.13, 0.12 * k, 0, 2); break;
        case "whoosh": this._noise("bandpass", 500, 1800, 0.22, 0.14, 0, 1.5); break;
        case "hit": this._noise("bandpass", 1400, 700, 0.07, 0.45 * k, 0, 1.2); this._tone("sine", 170, 60, 0.12, 0.5 * k); break;
        case "heavy": this._noise("lowpass", 900, 200, 0.2, 0.6, 0, 0.8); this._tone("sine", 120, 38, 0.28, 0.75); this._tone("triangle", 240, 90, 0.1, 0.25); break;
        case "slam": this._sfx("heavy"); this._noise("lowpass", 1200, 600, 0.6, 0.12, 0.05, 0.5); break;
        case "crit": this._sfx("heavy"); this._tone("sawtooth", 300, 1300, 0.32, 0.12); this._tone("sine", 1300, 1300, 0.35, 0.12, 0.3); break;
        case "block": this._noise("highpass", 2200, 2200, 0.05, 0.3, 0, 0.7); this._tone("square", 620, 480, 0.06, 0.08); break;
        case "parry": [880, 1320, 2210].forEach(function (f, i) { this._tone("sine", f, f * 0.99, 0.45 - i * 0.1, 0.22 - i * 0.05); }, this); this._noise("highpass", 3000, 3000, 0.04, 0.3); break;
        case "grab": this._noise("lowpass", 500, 300, 0.12, 0.4); this._tone("sine", 200, 120, 0.1, 0.3); break;
        case "super": this._tone("sawtooth", 220, 880, 0.35, 0.12); this._noise("bandpass", 800, 3000, 0.4, 0.15, 0, 1); break;
        case "round": this._tone("sine", 660, 660, 0.5, 0.25); this._tone("sine", 990, 990, 0.6, 0.18, 0.08); break;
        case "bell": this._tone("sine", 880, 880, 0.4, 0.2); this._tone("sine", 1320, 1320, 0.5, 0.15, 0.1); break;
        case "ko": this._sfx("heavy"); this._noise("lowpass", 1800, 1200, 1.3 * k, 0.16 * k, 0.15, 0.4); this._noise("bandpass", 1000, 1600, 1.0, 0.08 * k, 0.3, 0.8); break;
      }
    } catch (_) { }
  };
  // ── Music (v86) ── A loop per arena while a match is on. Same on/off as the Duel's sound, plus its own switch in
  // the fight menu and the pause screen. Notes are scheduled a quarter of a second ahead from the frame loop.
  Fight.prototype._musicWanted = function () {
    return this.phase === "match" && !this.paused && !!this.match && this.save.music !== false && this._sfxOn() && !document.hidden;
  };
  Fight.prototype._musicTick = function () {
    if (!this._musicWanted()) { if (this.mus) this._musicStop(); return; }
    if (!this._ac()) return;
    var ac = this.ac, now = ac.currentTime;
    if (!this.mus || this.mus.id !== this.arena) {
      this._musicStop();
      var bus = ac.createGain(), vol = MUSIC_VOL * (this.match.practice ? 0.6 : 1);
      bus.gain.setValueAtTime(0.0001, now); bus.gain.exponentialRampToValueAtTime(vol, now + 0.8); bus.connect(this.master);
      this.mus = { id: this.arena, song: SONGS[this.arena] || SONGS.stade, step: 0, next: now + 0.08, bus: bus };
    }
    var mu = this.mus, sp = 60 / mu.song.bpm / 4;
    if (mu.next < now) mu.next = now + 0.05;   // after a stall, start again from now rather than catch up
    var m = this.match, low = m.f[0].hp / m.f[0].hpMax < 0.35 || m.f[1].hp / m.f[1].hpMax < 0.35;
    var intense = m.phase !== "intro" && (low || (m.f[0].rounds === 1 && m.f[1].rounds === 1));
    var guard = 0;
    while (mu.next < now + 0.25 && guard++ < 32) {
      try { this._musicPlay(mu, songStep(mu.song, mu.step, intense), mu.next, sp); } catch (_) { }
      mu.step = (mu.step + 1) % (16 * mu.song.chords.length); mu.next += sp;
    }
  };
  Fight.prototype._musicStop = function () {
    var mu = this.mus; this.mus = null;
    if (!mu || !this.ac) return;
    try {
      var t = this.ac.currentTime; mu.bus.gain.cancelScheduledValues(t); mu.bus.gain.setValueAtTime(Math.max(0.0001, mu.bus.gain.value), t);
      mu.bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      setTimeout(function () { try { mu.bus.disconnect(); } catch (_) { } }, 600);
    } catch (_) { }
  };
  Fight.prototype._mVoice = function (bus, wave, hz, t, dur, vol, cut, attack) {
    var ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = wave; o.frequency.setValueAtTime(hz, t);
    if (cut) { var f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cut; o.connect(f); f.connect(g); } else o.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bus); o.start(t); o.stop(t + dur + 0.03);
    return o;
  };
  Fight.prototype._mNoise = function (bus, filter, hz, q, t, dur, vol) {
    var ac = this.ac, src = ac.createBufferSource(), bq = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = this.noiseBuf; bq.type = filter; bq.frequency.value = hz; bq.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bq); bq.connect(g); g.connect(bus); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  };
  Fight.prototype._musicPlay = function (mu, notes, t, sp) {
    var bus = mu.bus, s = mu.song, self = this;
    notes.forEach(function (n) {
      switch (n.inst) {
        case "kick": var k = self._mVoice(bus, "sine", 150, t, 0.3, 0.9); k.frequency.exponentialRampToValueAtTime(42, t + 0.12); break;
        case "snare": self._mNoise(bus, "bandpass", 1800, 0.8, t, 0.14, 0.32); self._mVoice(bus, "triangle", 190, t, 0.08, 0.18); break;
        case "clap": self._mNoise(bus, "bandpass", 1200, 1.4, t, 0.1, 0.3); self._mNoise(bus, "bandpass", 1300, 1.4, t + 0.012, 0.08, 0.22); break;
        case "hat": self._mNoise(bus, "highpass", 7500, 0.7, t, 0.035, s.hatVol || 0.1); break;
        case "open": self._mNoise(bus, "highpass", 6500, 0.7, t, 0.16, 0.08); break;
        case "bass": self._mVoice(bus, s.bassWave, midiHz(n.note), t, sp * 0.95, 0.22, s.bassCut || 0); break;
        case "lead": self._mVoice(bus, s.leadWave, midiHz(n.note), t, sp * 1.8, s.leadVol, s.leadCut || 0); break;
        case "lead2": self._mVoice(bus, s.lead2Wave || s.leadWave, midiHz(n.note), t, sp * 0.8, s.leadVol * 0.55, s.leadCut || 0); break;
        case "pad": n.notes.forEach(function (nt, j) { [-6, 6].forEach(function (cents) { var o = self._mVoice(bus, "sawtooth", midiHz(nt), t, sp * 16, 0.022, 900, 0.35); o.detune.value = cents + j; }); }); break;
      }
    });
  };

  // Name of the Special a fighter is doing (from the wording), shown over its head.
  Fight.prototype._specialName = function (f) {
    var st = (this.t.styles || {})[f.sup], mv = f.move;
    if (!st || !mv || !mv.slot) return "";
    var line = st[mv.slot] || ""; return line.split(/\s*:\s*/)[0];
  };
  Fight.prototype._buzz = function (n) { try { if (this.o.haptic && !this.reduced) this.o.haptic(n); } catch (_) { } };

  // Opponent for the current stage: the Duel ladder in order (6 + the boss), then a tougher world.
  Fight.prototype._oppIdx = function () { return this.save.stage % 7; };
  Fight.prototype._world = function () { return Math.floor(this.save.stage / 7) + 1; };
  Fight.prototype._opp = function () { return (this.o.opponents || [])[this._oppIdx()] || { name: "?", pal: {} }; };

  // ───────────────────────── Screens ─────────────────────────
  Fight.prototype._panel = function (html, focus) {
    this.panelEl.innerHTML = '<div class="kr-fight-card">' + html + '</div>';
    this.panelEl.classList.add("kr-fight-panel--on");
    var b = this.panelEl.querySelector(focus ? '[data-fight="' + focus + '"]' : ".kr-btn--primary");
    if (b) try { b.focus({ preventScroll: true }); } catch (_) { }
  };
  Fight.prototype._hidePanel = function () { this.panelEl.classList.remove("kr-fight-panel--on"); this.panelEl.innerHTML = ""; };

  // How strong and how quick a move is, as 1 to 3 dots (from its damage and its wind-up).
  function moveForce(m) { return !m ? 0 : m.kind === "t" ? 3 : m.stance ? 0 : m.dmg >= 14 ? 3 : m.dmg >= 8 ? 2 : 1; }
  function moveSpeed(m) { return !m || m.stance ? 0 : m.start <= 0.13 ? 3 : m.start <= 0.24 ? 2 : 1; }
  function dots(n) { var o = ""; for (var i = 0; i < 3; i++) o += i < n ? "\u25cf" : "\u25cb"; return o; }
  var MOVE_KEYS = { dink: "J", drive: "K", smash: "L", low: "B", throw: "G", special: "P", guard: "Espace", step: "U", super: "O" };
  // The move list: each attack with how to do it (button or key) and its force and speed; then the defence.
  // open: unfolded (the menu and the pause both open it: players asked how to do each move).
  Fight.prototype._howHtml = function (open) {
    var t = this.t, mv = t.moves || {}, En = E(), self = this, touch = this.touch;
    var sup = (this.o.player || {}).sup || "power", st = (t.styles || {})[sup] || {};
    var btnName = function (id) { return t["btn" + id.charAt(0).toUpperCase() + id.slice(1)] || id; };
    var how = function (id, slot) {
      var b = btnName(id), key = MOVE_KEYS[id] === "Espace" ? (t.keySpace || "Space") : MOVE_KEYS[id];
      var pre = slot === "f" ? "\u2192 + " : slot === "b" ? "\u2190 + " : "";
      return pre + (touch ? (t.btnWord || "button") + " " + b : key + " (" + b + ")");
    };
    var cap = function (x) { return x ? x.charAt(0).toUpperCase() + x.slice(1) : x; };
    var split = function (line) { var i = String(line || "").indexOf(":"); return i < 0 ? [line || "", ""] : [line.slice(0, i).trim(), cap(line.slice(i + 1).trim())]; };
    var row = function (name, howTxt, m, desc) {
      var f = moveForce(m), sp = moveSpeed(m);
      return '<li class="kr-fight-mv"><span class="kr-fight-mv-name">' + esc(name) + '</span><span class="kr-fight-mv-how">' + esc(howTxt) + '</span>' +
        (f ? '<span class="kr-fight-mv-bars"><span>' + esc(t.force || "Power") + ' <b>' + dots(f) + '</b></span><span>' + esc(t.speed || "Speed") + ' <b>' + dots(sp) + '</b></span></span>' : "") +
        (desc ? '<span class="kr-fight-mv-desc">' + esc(desc) + '</span>' : "") + '</li>';
    };
    var M = En.MOVES, SM = (En.STYLE_MOVES || {})[sup] || {};
    var attacks = [["dink", M.dink], ["drive", M.drive], ["smash", M.smash], ["low", M.low], ["throw", M.throw]].map(function (x) {
      var p2 = split(mv[x[0]]); return row(p2[0] || btnName(x[0]), how(x[0]), x[1], p2[1]);
    }).join("");
    var styleRows = ["n", "f", "b"].map(function (k) { var p2 = split(st[k]); return st[k] ? row(p2[0], how("special", k), SM[k], p2[1]) : ""; }).join("");
    var sp = split(mv.super), supM = En.SUPERS[sup];
    var superRow = row(sp[0] || "Super", how("super"), supM, sp[1]);
    var defence = ["guard", "lowGuard", "step", "parry", "combo"].map(function (k) { return mv[k] ? "<li>" + esc(mv[k]) + "</li>" : ""; }).join("");
    void self;
    return '<details class="kr-fight-how-box"' + (open ? " open" : "") + '><summary class="kr-fight-how-title"><strong>' + esc(t.attacksTitle || t.howTitle || "Your moves") + '</strong></summary>' +
        '<ul class="kr-fight-mvs">' + attacks + '</ul>' +
        (styleRows ? '<p class="kr-fight-how-title"><strong>' + esc((t.styleTitle || "Your style: {name}").replace("{name}", st.name || "")) + '</strong></p><ul class="kr-fight-mvs kr-fight-mvs--style">' + styleRows + superRow + '</ul>' : '<ul class="kr-fight-mvs">' + superRow + '</ul>') +
        '<p class="kr-fight-how-title"><strong>' + esc(t.defenceTitle || "Defence") + '</strong></p><ul class="kr-fight-how">' + defence + '</ul></details>' +
      '<p class="kr-muted kr-fight-small">' + esc(this.touch ? (t.touchLine || "") : (t.keysLine || "")) + '</p>' +
      '<p class="kr-muted kr-fight-small">' + esc(t.ringLine || "") + '</p>';
  };
  Fight.prototype._kickerText = function () {
    var t = this.t, opp = this._opp(), w = this._world();
    return (w > 1 ? (t.world || "World {w}").replace("{w}", w) + " \u00b7 " : "") +
      (opp.boss ? (t.bossKicker || "Final boss") : (t.kicker || "Fight {n} of 7").replace("{n}", this._oppIdx() + 1));
  };
  Fight.prototype._showMenu = function () {
    var t = this.t, opp = this._opp(), p = this.o.player || {};
    this.phase = "menu";
    this.hud.hidden = true; this.padEl.hidden = true; this.coachEl.hidden = true; this.bannerEl.textContent = "";
    this.tuto = null; this.tutoEl.hidden = true; this._comboHide(0); this._comboHide(1);
    this._panel(
      '<p class="kr-duel-kicker">' + esc(t.title || "3D Fight") + " \u00b7 " + esc(this._kickerText()) + '</p>' +
      '<h2 class="kr-duel-name">' + esc(p.name || "") + ' <span class="kr-fight-vs">' + esc(t.vs || "vs") + '</span> ' + esc(opp.name) + '</h2>' +
      (opp.tag ? '<p class="kr-muted">' + esc(opp.tag) + '</p>' : '') +
      '<p>' + esc(t.intro || "") + '</p>' +
      (p.supName ? '<p class="kr-muted kr-fight-small">' + esc((t.yourSuper || "Your super: {name}").replace("{name}", p.supName)) + '</p>' : '') +
      // The buttons come before the move list, so Fight is in reach without scrolling on a phone.
      '<button class="kr-btn kr-btn--primary" data-fight="go">' + esc(t.start || "Fight") + '</button>' +
      (this.save.tuto ? '<button class="kr-btn kr-btn--ghost" data-fight="tuto">' + esc((t.tuto || {}).btn || "Tutorial") + '</button>' : '') +
      this._optsHtml(true) +
      this._howHtml(true) +
      '<button class="kr-btn kr-btn--ghost" data-fight="exit">' + esc(t.back || "Back to the Duel") + '</button>');
    if (!this.scene) this._prepare();
    else if (this._arenaId() !== this.arena) this._buildSet(this._arenaId());
  };
  // Arena choice (menu only) and the music switch (menu and pause).
  Fight.prototype._optsHtml = function (arenas) {
    var t = this.t, names = t.arenas || {}, cur = this.save.arena, self = this, h = '<div class="kr-fight-opts">';
    if (arenas) {
      h += '<p class="kr-fight-opt-label" id="kr-fight-arena-l">' + esc(t.arenaTitle || "Arena") + '</p><div class="kr-fight-chips" role="group" aria-labelledby="kr-fight-arena-l">' +
        ["auto"].concat(ARENA_IDS).map(function (id) {
          return '<button type="button" class="kr-fight-chip" data-fight="arena:' + id + '" aria-pressed="' + (cur === id) + '">' + esc(names[id] || id) + '</button>';
        }).join("") + '</div>';
      if (cur === "auto") h += '<p class="kr-muted kr-fight-small" data-fight-arena-note>' + esc((t.arenaAuto || "This match: {name}").replace("{name}", names[self._arenaId()] || self._arenaId())) + '</p>';
    }
    // v87: the Duel's sound is off by default, so the switch for it sits here too, next to the music one.
    h += '<div class="kr-fight-chips">' + this._soundChip() +
      '<button type="button" class="kr-fight-chip kr-fight-music' + (this._sfxOn() ? '' : ' kr-fight-chip--dim') + '" data-fight="music" aria-pressed="' + (this.save.music !== false) + '">' + esc(this.save.music !== false ? (t.musicOn || "Music: on") : (t.musicOff || "Music: off")) + '</button></div>';
    return h + '</div>';
  };
  Fight.prototype._soundChip = function () {
    var t = this.t, on = this._sfxOn();
    if (typeof this.o.toggleSound !== "function") return "";
    return '<button type="button" class="kr-fight-chip kr-fight-music" data-fight="sound" aria-pressed="' + on + '">' + esc(on ? (t.soundOn || "Sound: on") : (t.soundOff || "Sound: off")) + '</button>';
  };
  Fight.prototype._showResult = function () {
    var t = this.t, m = this.match, won = m.winner === 0, opp = this.oppInfo;
    var a = m.f[0], b = m.f[1], s = a.stats;
    var head = won ? (opp.boss ? (t.bossWin || "Champion! You beat {name}.").replace("{name}", opp.name) : (t.youWin || "You win!")) : (t.youLose || "Defeat");
    var lines = '<p class="kr-duel-result kr-duel-result--' + (won ? "win" : "lose") + '">' + esc(head) + ' <span class="kr-duel-final">' +
      esc((t.roundsScore || "Rounds {you}\u2013{them}").replace("{you}", a.rounds).replace("{them}", b.rounds)) + '</span></p>' +
      '<p class="kr-muted">' + esc((t.statsLine || "{hits} hits, {blocks} guards, {evades} dodges").replace("{hits}", s.hits).replace("{blocks}", s.blocks).replace("{evades}", s.evades)) + '</p>';
    if (s.bestCombo >= 3) lines += '<p class="kr-muted">' + esc((t.bestCombo || "Best combo: {n} hits").replace("{n}", s.bestCombo)) + '</p>';
    if (won && this._worldUp) lines += '<p class="kr-muted">' + esc((t.worldUp || "World {w}").replace("{w}", this._world())) + '</p>';
    if (!won && this._advice) lines += '<p class="kr-fight-advice">' + esc(this._advice) + '</p>';
    this._panel(lines +
      '<button class="kr-btn kr-btn--primary" data-fight="go">' + esc(won ? (t.next || "Next opponent") : (t.rematch || "Rematch")) + '</button>' +
      '<button class="kr-btn kr-btn--ghost" data-fight="exit">' + esc(t.back || "Back to the Duel") + '</button>');
  };
  Fight.prototype._pause = function () {
    if (this.paused || !this.match) return;
    var t = this.t;
    this.paused = true; this.keys = {}; this.btn = {}; this.joy = null; this._joyDraw();
    this._musicStop();
    this._panel('<p class="kr-duel-kicker">' + esc(t.paused || "Paused") + '</p>' + this._optsHtml(false) + this._howHtml(true) +
      '<button class="kr-btn kr-btn--primary" data-fight="resume">' + esc(t.resume || "Resume") + '</button>' +
      '<button class="kr-btn kr-btn--ghost" data-fight="quit">' + esc(t.quit || "Quit the fight") + '</button>');
  };
  Fight.prototype._action = function (a) {
    if (a.indexOf("arena:") === 0) {
      var id = a.slice(6); if (id !== "auto" && !ARENAS.hasOwnProperty(id)) return;
      this.save.arena = id; writeSave(this.save);
      if (this.scene && !this.match && this._arenaId() !== this.arena) this._buildSet(this._arenaId());
      if (this.phase === "menu") { this._showMenu(); var b = this.panelEl.querySelector('[data-fight="' + a + '"]'); if (b) try { b.focus({ preventScroll: true }); } catch (_) { } }
      return;
    }
    if (a === "sound") {
      try { this.o.toggleSound(); } catch (_) { }
      var sb = this.panelEl.querySelector('[data-fight="sound"]'), on = this._sfxOn(), ts = this.t;
      if (sb) { sb.setAttribute("aria-pressed", String(on)); sb.textContent = on ? (ts.soundOn || "Sound: on") : (ts.soundOff || "Sound: off"); }
      var mc = this.panelEl.querySelector('[data-fight="music"]'); if (mc) mc.classList.toggle("kr-fight-chip--dim", !on);   // no music without sound
      this._sfx("bell");   // also wakes the sound on a phone, which needs a tap first
      return;
    }
    if (a === "music") {
      this.save.music = this.save.music === false; writeSave(this.save);
      var mb = this.panelEl.querySelector('[data-fight="music"]'), t = this.t;
      if (mb) { mb.setAttribute("aria-pressed", String(this.save.music)); mb.textContent = this.save.music ? (t.musicOn || "Music: on") : (t.musicOff || "Music: off"); }
      return;
    }
    if (a === "go") { this._hidePanel(); if (!this.save.tuto && this.phase === "menu") this._startTuto(); else this._startMatch(); }
    else if (a === "tuto") { this._hidePanel(); this._startTuto(); }
    else if (a === "skip") this._endTuto(true);
    else if (a === "resume") { this.paused = false; this.lastTs = 0; this._hidePanel(); }
    else if (a === "quit") { this.paused = false; this.match = null; this.tuto = null; this._showMenu(); }
    else if (a === "exit") this._exit();
  };
  Fight.prototype._exit = function () {
    var res = { stage: this.save.stage, wins: this.save.wins };
    this.destroy();
    if (typeof this.o.onExit === "function") this.o.onExit(res);
  };
  Fight.prototype.destroy = function () {
    cancelAnimationFrame(this.raf); this.raf = 0;
    document.removeEventListener("keydown", this._onKey);
    document.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("blur", this._onBlur);
    document.removeEventListener("visibilitychange", this._onVis);
    try { if (this.renderer) { this.renderer.dispose(); if (this.renderer.forceContextLoss) this.renderer.forceContextLoss(); } } catch (_) { }
    this.mus = null;
    try { if (this.ac && this.ac.close) this.ac.close(); } catch (_) { }
    if (this.root && this.root.parentNode) this.root.parentNode.removeChild(this.root);
    this.root = null;
  };

  // ───────────────────────── 3D scene ─────────────────────────
  Fight.prototype._prepare = function () {
    var self = this, t = this.t;
    var go = this.panelEl.querySelector('[data-fight="go"]');
    if (go) { go.disabled = true; go.textContent = t.loading || "Loading the arena\u2026"; }
    loadThree().then(function () {
      if (!self.root) return;
      try { self._buildScene(); }
      catch (err) { self._noGl(); return; }
      var b = self.panelEl.querySelector('[data-fight="go"]');
      if (b) { b.disabled = false; b.textContent = t.start || "Fight"; try { b.focus({ preventScroll: true }); } catch (_) { } }
      self.lastTs = 0;
      self.raf = requestAnimationFrame(function loop(ts) { if (!self.root) return; self._frame(ts); self.raf = requestAnimationFrame(loop); });
    }).catch(function () { self._noGl(); });
  };
  Fight.prototype._noGl = function () {
    var t = this.t;
    this._panel('<p>' + esc(t.noGl || "This device cannot show the 3D arena.") + '</p><button class="kr-btn kr-btn--primary" data-fight="exit">' + esc(t.back || "Back to the Duel") + '</button>');
  };

  Fight.prototype._buildScene = function () {
    var C = E().C, v = this.o.venue || {};
    var renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    if (!renderer.getContext()) throw new Error("no webgl");
    this.renderer = renderer;
    renderer.setPixelRatio(clamp(window.devicePixelRatio || 1, 1, 1.75));
    var scene = new T.Scene();
    this.scene = scene;
    this.camera = new T.PerspectiveCamera(42, 1, 0.1, 120);
    this.grad = toonGradient();
    this._buildSet(this._arenaId());
    this._resize();
  };
  // Which arena the next match is in: the one picked in the menu, or (auto) one per opponent in turn.
  Fight.prototype._arenaId = function () {
    var a = this.save.arena;
    if (ARENAS.hasOwnProperty(a)) return a;
    return ARENA_IDS[this._oppIdx() % ARENA_IDS.length];
  };
  // Builds an arena as one group (lights, stage, stands, decor) so it can be swapped between matches.
  Fight.prototype._buildSet = function (id) {
    var scene = this.scene, C = E().C, v = ARENAS[id] || ARENAS.stade, set = new T.Group();
    if (this.set) { scene.remove(this.set); disposeTree(this.set, this.grad); }
    if (scene.background && scene.background.dispose) scene.background.dispose();
    scene.background = gradientTexture(v.sky[0], v.sky[1]);
    scene.fog = new T.Fog(new T.Color(v.fog || v.sky[1]), 30, 75);
    this.arena = id; this.set = set; this.clouds = null; this.sea = null; this.stars = null; this.windows = null;
    set.add(new T.HemisphereLight(0xffffff, new T.Color(v.ground[0]), v.hemi));
    var sun = new T.DirectionalLight(v.sun[0], v.sun[1]); sun.position.set(4, 10, 3); set.add(sun);
    // A cooler light from behind lifts the fighters off the background.
    var rim = new T.DirectionalLight(v.rim[0], v.rim[1]); rim.position.set(-5, 6, -8); set.add(rim);
    // _arena and _decor add their meshes to "this.scene": point it at the group while they run.
    this.scene = set;
    try { this._arena(v, C); } finally { this.scene = scene; }
    scene.add(set);
  };
  function disposeTree(root, keep) {
    root.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(function (m) { if (m.map && m.map !== keep) m.map.dispose(); m.dispose(); });
    });
  }

  function gradientTexture(top, bottom) {
    var c = document.createElement("canvas"); c.width = 4; c.height = 256;
    var g = c.getContext("2d"), lg = g.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0, top); lg.addColorStop(1, bottom); g.fillStyle = lg; g.fillRect(0, 0, 4, 256);
    var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; return tx;
  }
  function toonGradient() {
    var tx = new T.DataTexture(new Uint8Array([110, 110, 110, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);
    tx.minFilter = T.NearestFilter; tx.magFilter = T.NearestFilter; tx.generateMipmaps = false; tx.needsUpdate = true;
    return tx;
  }
  Fight.prototype._mat = function (color, opts) {
    return new T.MeshToonMaterial(Object.assign({ color: new T.Color(color), gradientMap: this.grad }, opts || {}));
  };

  // The stage: the court (6.1 x 13.4 m) with its kitchens and lines, on a raised stage. Fences on the long sides,
  // open baselines with a drop to the ground and the crowd behind them.
  Fight.prototype._arena = function (v, C) {
    var scene = this.scene, cc = v.court || {}, W = C.HX * 2, L = C.HZ * 2;
    var cv = document.createElement("canvas"), ppm = 48;
    cv.width = Math.round(W * ppm); cv.height = Math.round(L * ppm);
    var g = cv.getContext("2d"), X = function (m) { return (m + C.HX) * ppm; }, Z = function (m) { return (m + C.HZ) * ppm; };
    g.fillStyle = cc.apron || "#1f7fd1"; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = cc.court || "#2f6fed"; g.fillRect(X(-3.05), Z(-6.7), 6.1 * ppm, 13.4 * ppm);
    g.fillStyle = cc.kitN || "#ff7a45"; g.fillRect(X(-3.05), Z(-2.13), 6.1 * ppm, 2.13 * ppm);
    g.fillStyle = cc.kitF || "#ff8d5c"; g.fillRect(X(-3.05), Z(0), 6.1 * ppm, 2.13 * ppm);
    g.strokeStyle = cc.line || "#ffffff"; g.lineWidth = 0.06 * ppm;
    g.strokeRect(X(-3.05), Z(-6.7), 6.1 * ppm, 13.4 * ppm);
    g.beginPath();
    [-2.13, 0, 2.13].forEach(function (z) { g.moveTo(X(-3.05), Z(z)); g.lineTo(X(3.05), Z(z)); });
    g.moveTo(X(0), Z(-6.7)); g.lineTo(X(0), Z(-2.13)); g.moveTo(X(0), Z(2.13)); g.lineTo(X(0), Z(6.7));
    g.stroke();
    // Danger strips along the two open ends.
    g.fillStyle = "rgba(255,255,255,0.9)";
    for (var i = 0; i < W * 2; i++) { g.fillRect(i * ppm / 2, 0, ppm / 4, 0.12 * ppm); g.fillRect(i * ppm / 2, cv.height - 0.12 * ppm, ppm / 4, 0.12 * ppm); }
    var tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    var top = new T.MeshToonMaterial({ map: tex, gradientMap: this.grad });
    var side = this._mat(shade(cc.apron || "#1f7fd1", -0.35));
    var stage = new T.Mesh(new T.BoxGeometry(W, 1.2, L), [side, side, top, side, side, side]);
    stage.position.y = -0.6; scene.add(stage);
    // Ground and stands.
    var groundC = (v.ground || ["#2fa862", "#3cba70"])[0];
    // The beach is an island of sand in the sea; the other two stand on a wide floor.
    var ground = new T.Mesh(v.kind === "beach" ? new T.CircleGeometry(31, 48) : new T.PlaneGeometry(80, 80), this._mat(groundC));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -1.6; scene.add(ground);
    // Fences on the long sides: posts and a see-through mesh.
    var fc = document.createElement("canvas"); fc.width = 64; fc.height = 64;
    var fg = fc.getContext("2d"); fg.strokeStyle = "rgba(230,240,255,0.85)"; fg.lineWidth = 3;
    fg.beginPath(); fg.moveTo(0, 0); fg.lineTo(64, 64); fg.moveTo(64, 0); fg.lineTo(0, 64); fg.stroke();
    var ft = new T.CanvasTexture(fc); ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(L * 3, 3);
    var self = this;
    // One fence per long side. The one between the camera and the fighters fades out, so it never hides them.
    this.fences = [-1, 1].map(function (sx) {
      var fenceMat = new T.MeshBasicMaterial({ map: ft, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false });
      var postMat = new T.MeshToonMaterial({ color: new T.Color("#2b2f45"), gradientMap: self.grad, transparent: true });
      var g = new T.Group(); scene.add(g);
      var f = new T.Mesh(new T.PlaneGeometry(L, 1.1), fenceMat);
      f.rotation.y = Math.PI / 2; f.position.set(sx * (C.HX - 0.1), 0.55, 0); g.add(f);
      for (var z = -C.HZ; z <= C.HZ + 0.01; z += 2.6) {
        var p = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.2, 8), postMat);
        p.position.set(sx * (C.HX - 0.1), 0.6, z); g.add(p);
      }
      var rail = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, L, 8), postMat);
      rail.rotation.x = Math.PI / 2; rail.position.set(sx * (C.HX - 0.1), 1.18, 0); g.add(rail);
      return { sx: sx, group: g, mesh: fenceMat, post: postMat, a: 1 };
    });
    // Danger glow at each open end (lit when a fighter stands close to it).
    this.edgeGlow = [-1, 1].map(function (sz) {
      var m = new T.Mesh(new T.PlaneGeometry(W, 0.6), new T.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(0, 0.012, sz * (C.HZ - 0.3)); scene.add(m); return m;
    });
    // Crowd: rows of fans behind the open ends and along the sides, jumping on big hits.
    var crowdCols = v.crowd || ["#ff5d8f", "#ffd60a", "#3fd0ff", "#ffffff", "#9bffb0"];
    var standMat = this._mat((v.stand || ["#24407a"])[0]);
    var fans = [];
    function stand(cx, cz, w, rotY) {
      var s = new T.Mesh(new T.BoxGeometry(w, 1.6, 3.2), standMat);
      s.position.set(cx, -0.9, cz); s.rotation.y = rotY; scene.add(s);
      for (var r = 0; r < 3; r++) for (var i2 = 0; i2 < Math.floor(w / 0.75); i2++) {
        var lx = -w / 2 + 0.4 + i2 * 0.75 + (r % 2) * 0.3, lz = -1.1 + r * 1.0, ly = -0.1 + r * 0.45;
        var c = Math.cos(rotY), sn = Math.sin(rotY);
        fans.push({ x: cx + lx * c + lz * sn, y: ly, z: cz - lx * sn + lz * c, col: crowdCols[(i2 * 7 + r * 3) % crowdCols.length], ph: Math.random() * 6 });
      }
    }
    stand(0, C.HZ + 13, W + 26, 0);
    stand(0, -C.HZ - 13, W + 26, Math.PI);
    stand(C.HX + 13, 0, L + 14, -Math.PI / 2);
    stand(-C.HX - 13, 0, L + 14, Math.PI / 2);
    var fanGeo = new T.CapsuleGeometry(0.17, 0.3, 3, 8);
    var crowd = new T.InstancedMesh(fanGeo, this._mat("#ffffff"), fans.length);
    var dummy = new T.Object3D();
    fans.forEach(function (f, i3) { dummy.position.set(f.x, f.y, f.z); dummy.updateMatrix(); crowd.setMatrixAt(i3, dummy.matrix); crowd.setColorAt(i3, new T.Color(f.col)); });
    scene.add(crowd);
    this.crowd = { mesh: crowd, fans: fans, dummy: dummy, jump: 0 };
    this.shadowTex = blobTexture();
    this._decor(v, C, W, L);
  };

  // Show dressing: LED strips round the stage, four light towers, banners on the stands, two big
  // screens with the names, trees and clouds far away. All cheap shapes, so phones keep up.
  Fight.prototype._decor = function (v, C, W, L) {
    var scene = this.scene, self = this, accent = (v.court || {}).kitN || "#ff7a45", glowC = v.glow || "#3fd0ff";
    // LED strips along the four top edges of the stage.
    this.leds = [];
    var ledMat = new T.MeshBasicMaterial({ color: new T.Color(glowC) }), ledEnd = new T.MeshBasicMaterial({ color: new T.Color("#ff3b3b") });
    [[W + 0.1, 0.07, 0.07, 0, -0.02, C.HZ + 0.02, ledEnd], [W + 0.1, 0.07, 0.07, 0, -0.02, -C.HZ - 0.02, ledEnd],
     [0.07, 0.07, L, C.HX + 0.02, -0.02, 0, ledMat], [0.07, 0.07, L, -C.HX - 0.02, -0.02, 0, ledMat]].forEach(function (b) {
      var m = new T.Mesh(new T.BoxGeometry(b[0], b[1], b[2]), b[6]); m.position.set(b[3], b[4], b[5]); scene.add(m);
    });
    this.leds = [{ mat: ledMat, base: new T.Color(glowC) }, { mat: ledEnd, base: new T.Color("#ff3b3b") }];
    // Light towers at the four corners, behind the stands (out of the way of the camera). None on the beach.
    var poleMat = this._mat("#2b2f45"), lampMat = new T.MeshBasicMaterial({ color: 0xfff6c8 });
    (v.kind === "beach" ? [] : [[1, 1], [1, -1], [-1, 1], [-1, -1]]).forEach(function (c) {
      var x = c[0] * (C.HX + 15), z = c[1] * (C.HZ + 15), h = 13;
      var pole = new T.Mesh(new T.CylinderGeometry(0.14, 0.2, h, 8), poleMat); pole.position.set(x, -1.6 + h / 2, z); scene.add(pole);
      var head = new T.Group(); head.position.set(x, -1.6 + h, z); scene.add(head);
      var box = new T.Mesh(new T.BoxGeometry(1.6, 0.9, 0.3), poleMat); head.add(box);
      for (var i = 0; i < 6; i++) { var l = new T.Mesh(new T.CircleGeometry(0.16, 12), lampMat); l.position.set(-0.5 + (i % 3) * 0.5, i < 3 ? 0.2 : -0.2, 0.16); box.add(l); }
      head.lookAt(0, 0, 0);
    });
    // Banners along the front of the side stands.
    var bc = document.createElement("canvas"); bc.width = 512; bc.height = 96;
    var bg = bc.getContext("2d");
    bg.fillStyle = accent; bg.fillRect(0, 0, 512, 96);
    bg.fillStyle = "#14142a"; bg.fillRect(0, 80, 512, 16);
    bg.fillStyle = "#ffffff"; bg.font = "900 54px system-ui, sans-serif"; bg.textAlign = "center"; bg.textBaseline = "middle";
    bg.fillText("DINK DUEL", 256, 42);
    bg.fillStyle = "#ffe14d"; [40, 472].forEach(function (cx) { bg.beginPath(); bg.arc(cx, 42, 22, 0, Math.PI * 2); bg.fill(); });
    var btex = new T.CanvasTexture(bc); btex.colorSpace = T.SRGBColorSpace;
    var bmat = new T.MeshBasicMaterial({ map: btex });
    [-1, 1].forEach(function (sx) {
      for (var z = -C.HZ + 1.5; z <= C.HZ - 1.4; z += 5) {
        var b = new T.Mesh(new T.PlaneGeometry(4.6, 0.86), bmat);
        b.position.set(sx * (C.HX + 11.3), -0.35, z); b.rotation.y = -sx * Math.PI / 2; scene.add(b);
      }
    });
    // Big screens in two corners, above the stands, with the two names (out of the middle of the view).
    this.screenCv = document.createElement("canvas"); this.screenCv.width = 512; this.screenCv.height = 256;
    this.screenTex = new T.CanvasTexture(this.screenCv); this.screenTex.colorSpace = T.SRGBColorSpace;
    var smat = new T.MeshBasicMaterial({ map: this.screenTex });
    [-1, 1].forEach(function (sx) {
      var g = new T.Group(); g.position.set(sx * (C.HX + 13), 3.4, -sx * (C.HZ + 13)); scene.add(g); g.lookAt(0, 3.4, 0);
      var frame = new T.Mesh(new T.BoxGeometry(8.4, 4.4, 0.4), poleMat); g.add(frame);
      var scr = new T.Mesh(new T.PlaneGeometry(8, 4), smat); scr.position.z = 0.21; g.add(scr);
      var leg = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 5, 8), poleMat); leg.position.set(0, -4.5, -0.1); g.add(leg);
    });
    this._screens("", "");
    if (v.kind === "beach") this._beach(v, C); else if (v.kind === "roof") this._roof(v, C); else this._park(v, C);
    // Clouds (none over the night rooftop).
    if (v.clouds == null) return;
    var cloudMat = new T.MeshBasicMaterial({ color: v.clouds, transparent: true, opacity: 0.9, fog: false }), puff = new T.SphereGeometry(1, 12, 10);
    this.clouds = [];
    for (var c = 0; c < 7; c++) {
      var cg2 = new T.Group(), ca = c / 7 * Math.PI * 2;
      cg2.position.set(Math.cos(ca) * 60, 20 + (c % 3) * 4, Math.sin(ca) * 60);
      for (var j = 0; j < 4; j++) { var pf = new T.Mesh(puff, cloudMat); pf.position.set(j * 2.2 - 3.3, Math.sin(j * 2) * 0.6, 0); pf.scale.set(2.4 - Math.abs(j - 1.5) * 0.5, 1.4, 1.6); cg2.add(pf); }
      cg2.lookAt(0, cg2.position.y, 0);
      scene.add(cg2); this.clouds.push(cg2);
    }
  };
  // Stadium: trees round the ground, far away.
  Fight.prototype._park = function (v) {
    var scene = this.scene;
    var trunk = this._mat("#7a4a2a"), leaf = this._mat(shade(v.ground[0], -0.25).getStyle()), leaf2 = this._mat(shade(v.ground[0], 0.1).getStyle());
    var tg = new T.CylinderGeometry(0.25, 0.35, 2.4, 7), cg = new T.ConeGeometry(1.6, 3.6, 8), sg = new T.SphereGeometry(1.5, 10, 8);
    for (var i = 0; i < 26; i++) {
      var a = i / 26 * Math.PI * 2 + 0.11, r = 34 + (i % 3) * 4;
      var tx = Math.cos(a) * r * 1.05, tz = Math.sin(a) * r * 0.95;
      var tr = new T.Mesh(tg, trunk); tr.position.set(tx, -0.4, tz); scene.add(tr);
      var cr = new T.Mesh(i % 2 ? cg : sg, i % 3 ? leaf : leaf2); cr.position.set(tx, i % 2 ? 2.4 : 1.8, tz); scene.add(cr);
    }
  };
  // Beach at sunset: the sea all round, a foam line, palm trees and parasols on the sand, a low sun.
  Fight.prototype._beach = function (v) {
    var scene = this.scene;
    var seaMat = new T.MeshBasicMaterial({ color: new T.Color(v.sea) });
    var sea = new T.Mesh(new T.PlaneGeometry(220, 220), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.75; scene.add(sea);
    var foam = new T.Mesh(new T.RingGeometry(30.6, 32.2, 64), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
    foam.rotation.x = -Math.PI / 2; foam.position.y = -1.62; scene.add(foam);
    this.sea = { mat: seaMat, base: new T.Color(v.sea), foam: foam };
    var sunDisc = new T.Mesh(new T.CircleGeometry(6, 32), new T.MeshBasicMaterial({ color: 0xfff1b8, fog: false }));
    sunDisc.position.set(48, 7, -62); sunDisc.lookAt(0, 7, 0); scene.add(sunDisc);
    var halo = new T.Mesh(new T.CircleGeometry(11, 32), new T.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0.35, fog: false, depthWrite: false }));
    halo.position.set(47.8, 7, -61.7); halo.lookAt(0, 7, 0); scene.add(halo);
    var trunk = this._mat("#8a5a34"), leaf = this._mat("#2f9e5a"), leaf2 = this._mat("#3cb86a");
    var seg = new T.CylinderGeometry(0.18, 0.24, 1.4, 7), frond = new T.BoxGeometry(2.6, 0.06, 0.55);
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2 + 0.2, r = 27 + (i % 3) * 1.4, x = Math.cos(a) * r, z = Math.sin(a) * r, lean = 0.12 + (i % 4) * 0.05;
      var palm = new T.Group(); palm.position.set(x, -1.6, z); palm.rotation.y = -a; scene.add(palm);
      var top = new T.Group(); palm.add(top);
      for (var k = 0; k < 3; k++) { var sgm = new T.Mesh(seg, trunk); sgm.position.set(k * lean * 1.4 + 0.7 * lean, 0.7 + k * 1.35, 0); sgm.rotation.z = -lean; palm.add(sgm); }
      top.position.set(3 * lean * 1.4 + 0.3, 4.3, 0);
      for (var f = 0; f < 5; f++) { var fr = new T.Mesh(frond, f % 2 ? leaf : leaf2), g = new T.Group(); g.rotation.y = f / 5 * Math.PI * 2; fr.position.x = 1.2; fr.rotation.z = -0.45; g.add(fr); top.add(g); }
    }
    var cols = ["#ff6b6b", "#ffcf6b", "#2ec4b6", "#ffffff"], pole = new T.CylinderGeometry(0.05, 0.05, 2.2, 6), cone = new T.ConeGeometry(1.3, 0.6, 10);
    for (var u = 0; u < 10; u++) {
      var ua = u / 10 * Math.PI * 2 + 0.5, ur = 28.6, ux = Math.cos(ua) * ur, uz = Math.sin(ua) * ur;
      var p = new T.Mesh(pole, this._mat("#f4f1e8")); p.position.set(ux, -0.5, uz); scene.add(p);
      var cn = new T.Mesh(cone, this._mat(cols[u % cols.length])); cn.position.set(ux, 0.75, uz); scene.add(cn);
    }
  };
  // Rooftop at night: city towers all round with lit windows, below and above the roof, a moon and stars.
  Fight.prototype._roof = function (v) {
    var scene = this.scene;
    var wc = document.createElement("canvas"); wc.width = 64; wc.height = 128;
    var wg = wc.getContext("2d"); wg.fillStyle = "#15132e"; wg.fillRect(0, 0, 64, 128);
    for (var yy = 4; yy < 128; yy += 10) for (var xx = 4; xx < 64; xx += 10) {
      var r0 = Math.random(); wg.fillStyle = r0 < 0.45 ? "#ffd38a" : r0 < 0.55 ? "#9fd8ff" : r0 < 0.6 ? "#ff8fd0" : "#221f45"; wg.fillRect(xx, yy, 6, 6);
    }
    var wt = new T.CanvasTexture(wc); wt.colorSpace = T.SRGBColorSpace; wt.wrapS = wt.wrapT = T.RepeatWrapping;
    var box = new T.BoxGeometry(1, 1, 1), mats = [];
    for (var m = 0; m < 3; m++) { var t2 = wt.clone(); t2.needsUpdate = true; t2.repeat.set(1 + m, 2 + m); mats.push(new T.MeshBasicMaterial({ map: t2 })); }
    var roofTop = new T.MeshBasicMaterial({ color: 0x15132e });
    for (var i = 0; i < 44; i++) {
      var a = i / 44 * Math.PI * 2 + (i % 2) * 0.05, r = 36 + (i % 4) * 6, h = 18 + ((i * 37) % 23), w = 4 + (i % 3) * 1.6;
      var mt = mats[i % 3], b = new T.Mesh(box, [mt, mt, roofTop, roofTop, mt, mt]);
      b.scale.set(w, h, w); b.position.set(Math.cos(a) * r, -22 + h / 2, Math.sin(a) * r); b.rotation.y = -a; scene.add(b);
      if (i % 7 === 0) { var bl = new T.Mesh(new T.SphereGeometry(0.3, 8, 6), new T.MeshBasicMaterial({ color: 0xff3b3b, fog: false })); bl.position.set(b.position.x, -22 + h + 0.4, b.position.z); scene.add(bl); }
    }
    var moon = new T.Mesh(new T.CircleGeometry(3.2, 32), new T.MeshBasicMaterial({ color: 0xfff4d6, fog: false }));
    moon.position.set(-40, 34, -52); moon.lookAt(0, 0, 0); scene.add(moon);
    var pts = [];
    for (var s2 = 0; s2 < 320; s2++) { var th = Math.random() * Math.PI * 2, ph = Math.random() * 1.2 + 0.2, rr = 70; pts.push(Math.cos(th) * Math.cos(ph) * rr, Math.sin(ph) * rr, Math.sin(th) * Math.cos(ph) * rr); }
    var sg = new T.BufferGeometry(); sg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    var sm = new T.PointsMaterial({ color: 0xffffff, size: 0.6, fog: false, transparent: true, opacity: 0.9 });
    scene.add(new T.Points(sg, sm));
    this.stars = sm;
  };
  // The big screens: the two names, drawn again for each match.
  Fight.prototype._screens = function (a, b) {
    var cv = this.screenCv; if (!cv) return;
    var g = cv.getContext("2d");
    var lg = g.createLinearGradient(0, 0, 0, 256); lg.addColorStop(0, "#1b1f3a"); lg.addColorStop(1, "#2c1450");
    g.fillStyle = lg; g.fillRect(0, 0, 512, 256);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#ffd60a"; g.font = "900 44px system-ui, sans-serif"; g.fillText("DINK DUEL", 256, 52);
    if (a || b) {
      g.fillStyle = "#ffffff"; g.font = "800 40px system-ui, sans-serif";
      var fit = function (txt, max) { var s = String(txt); while (g.measureText(s).width > max && s.length > 3) s = s.slice(0, -2) + "\u2026"; return s; };
      g.fillText(fit(a, 200), 128, 160); g.fillText(fit(b, 200), 384, 160);
      g.fillStyle = "#ff5d8f"; g.font = "900 36px system-ui, sans-serif"; g.fillText("VS", 256, 160);
    } else { g.fillStyle = "#ffffff"; g.font = "700 30px system-ui, sans-serif"; g.fillText("\u2605 \u2605 \u2605", 256, 160); }
    this.screenTex.needsUpdate = true;
  };
  Fight.prototype._decorUpdate = function (dt) {
    var tt = this.time || 0, boost = this.ledBoost = Math.max(0, (this.ledBoost || 0) - dt * 2);
    if (this.leds) this.leds.forEach(function (l, i) {
      var k = 0.75 + 0.25 * Math.sin(tt * 3 + i * 1.7) + boost * 0.8;
      l.mat.color.copy(l.base).multiplyScalar(k);
    });
    if (this.clouds) this.clouds.forEach(function (c, i) { c.position.y += Math.sin(tt * 0.2 + i) * dt * 0.1; });
    if (this.sea) { this.sea.mat.color.copy(this.sea.base).multiplyScalar(0.94 + 0.06 * Math.sin(tt * 0.8)); this.sea.foam.material.opacity = 0.55 + 0.25 * Math.sin(tt * 1.3); }
    if (this.stars) this.stars.opacity = 0.75 + 0.2 * Math.sin(tt * 2.1);
  };
  function shade(hex, k) {
    var c = new T.Color(hex);
    return k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new T.Color(1, 1, 1), k);
  }
  function blobTexture() {
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var g = c.getContext("2d"), rg = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    rg.addColorStop(0, "rgba(0,0,0,0.45)"); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }

  // ───────────────────────── Fighters (cartoon, built from simple shapes) ─────────────────────────
  // spec: { pal: { jerseyA, jerseyB, shorts, paddle, paddleEdge, band, trim, build }, look: { hairStyle, hair, skin, beard, acc, capColor, hand } }
  Fight.prototype._fighterModel = function (spec, boss) {
    var self = this, pal = spec.pal || {}, look = spec.look || {};
    var outline = new T.MeshBasicMaterial({ color: 0x14142a, side: T.BackSide });
    var root = new T.Group(), mats = [];
    function part(geo, color, parent, x, y, z, noOutline) {
      var mt = typeof color === "string" ? self._mat(color) : color;
      if (mt.emissive && mats.indexOf(mt) < 0) mats.push(mt);
      var m = new T.Mesh(geo, mt);
      m.position.set(x || 0, y || 0, z || 0); parent.add(m);
      if (!noOutline) { var o = new T.Mesh(geo, outline); o.scale.setScalar(1.08); m.add(o); }
      return m;
    }
    function grp(parent, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; }
    var skin = look.skin || "#f4c7a1", hairC = look.hair || "#4a2c17", jerseyA = pal.jerseyA || "#ff8a8a", jerseyB = pal.jerseyB || pal.trim || "#e0244f";
    var shorts = pal.shorts || "#ffffff", padC = pal.paddle || "#3fd0ff", edge = pal.paddleEdge || shade(padC, -0.35).getStyle();
    var hand = look.hand === "left" ? -1 : 1;
    var hips = grp(root, 0, 0.92, 0);
    part(new T.CylinderGeometry(0.17, 0.19, 0.24, 14), shorts, hips, 0, -0.03, 0);
    var spine = grp(hips, 0, 0.08, 0);
    part(new T.CylinderGeometry(0.2, 0.16, 0.5, 14), jerseyA, spine, 0, 0.26, 0);
    part(new T.CylinderGeometry(0.203, 0.19, 0.08, 14), jerseyB, spine, 0, 0.18, 0, true);
    part(new T.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), jerseyA, spine, 0, 0.5, 0).scale.set(1, 0.35, 0.8);
    part(new T.CylinderGeometry(0.055, 0.06, 0.1, 10), skin, spine, 0, 0.56, 0, true);
    var head = grp(spine, 0, 0.7, 0);
    part(new T.SphereGeometry(0.135, 20, 16), skin, head, 0, 0, 0);
    var eyeM = this._mat("#15131c");
    part(new T.SphereGeometry(0.022, 8, 8), eyeM, head, 0.048, 0.015, 0.122, true);
    part(new T.SphereGeometry(0.022, 8, 8), eyeM, head, -0.048, 0.015, 0.122, true);
    var mouth = new T.Mesh(new T.TorusGeometry(0.035, 0.008, 6, 12, Math.PI), eyeM);
    mouth.position.set(0, -0.045, 0.124); mouth.rotation.z = Math.PI; head.add(mouth);
    this._hair(head, look, hairC, pal, part, grp);
    // Arms: shoulder -> elbow -> hand. The strong hand holds the paddle.
    function arm(sx) {
      var sh = grp(spine, sx * 0.235, 0.46, 0);
      part(new T.CylinderGeometry(0.065, 0.06, 0.12, 10), jerseyA, sh, 0, -0.04, 0);
      part(new T.CylinderGeometry(0.05, 0.045, 0.28, 10), skin, sh, 0, -0.15, 0);
      var el = grp(sh, 0, -0.29, 0);
      part(new T.CylinderGeometry(0.044, 0.04, 0.26, 10), skin, el, 0, -0.13, 0);
      var hd = grp(el, 0, -0.28, 0);
      part(new T.SphereGeometry(0.05, 10, 8), skin, hd, 0, 0, 0);
      return { sh: sh, el: el, hd: hd };
    }
    var R = arm(1), Lf = arm(-1);
    var strong = hand > 0 ? R : Lf, weak = hand > 0 ? Lf : R;
    var paddle = grp(strong.hd, 0, -0.02, 0.02);
    part(new T.CylinderGeometry(0.02, 0.02, 0.14, 8), "#2b2f45", paddle, 0, -0.06, 0, true);
    var face = part(new T.CylinderGeometry(0.105, 0.105, 0.018, 22), padC, paddle, 0, -0.24, 0);
    face.rotation.x = Math.PI / 2; face.scale.set(0.95, 1, 1.28);
    var rim = new T.Mesh(new T.TorusGeometry(0.106, 0.012, 6, 22), this._mat(edge));
    rim.position.copy(face.position); rim.scale.set(0.95, 1.28, 1); paddle.add(rim);
    // Wind-up glow on the paddle: its colour says which move is coming (green Dink, blue Drive, orange Smash).
    var glow = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    glow.position.copy(face.position); paddle.add(glow);
    // Legs: hip -> knee -> foot.
    function leg(sx) {
      var hp = grp(hips, sx * 0.095, -0.08, 0);
      part(new T.CylinderGeometry(0.075, 0.065, 0.42, 10), skin, hp, 0, -0.21, 0);
      var kn = grp(hp, 0, -0.42, 0);
      part(new T.CylinderGeometry(0.06, 0.05, 0.38, 10), skin, kn, 0, -0.19, 0);
      part(new T.CylinderGeometry(0.052, 0.052, 0.08, 10), "#ffffff", kn, 0, -0.35, 0, true);
      part(new T.BoxGeometry(0.11, 0.08, 0.24), "#ffffff", kn, 0, -0.42, 0.04);
      return { hp: hp, kn: kn };
    }
    var LL = leg(-1), RL = leg(1);
    var build = pal.build || { w: 1, h: 1 }, bw = build.w || 1, bh = build.h || 1, sc = boss ? 1.12 : 1;
    var body = new T.Group(); body.add(root); body.scale.set(bw * sc, bh * sc, bw * sc);
    var holder = new T.Group(); holder.add(body);
    var shadow = new T.Mesh(new T.PlaneGeometry(1.1 * bw * sc, 1.1 * bw * sc), new T.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.015;
    this.scene.add(shadow); this.scene.add(holder);
    // Aura (super ready, boss) and dizzy stars.
    var aura = new T.Mesh(new T.TorusGeometry(0.55, 0.05, 8, 32), new T.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0, depthWrite: false }));
    aura.rotation.x = Math.PI / 2; aura.position.y = 0.05; holder.add(aura);
    var stars = new T.Group(); stars.position.y = 1.95 * bh * sc;
    for (var i = 0; i < 4; i++) {
      var s = new T.Mesh(new T.OctahedronGeometry(0.07), new T.MeshBasicMaterial({ color: 0xffe14d }));
      s.position.set(Math.cos(i * Math.PI / 2) * 0.28, 0, Math.sin(i * Math.PI / 2) * 0.28); stars.add(s);
    }
    stars.visible = false; holder.add(stars);
    return { holder: holder, body: body, root: root, hips: hips, spine: spine, head: head, strong: strong, weak: weak, legs: [LL, RL],
      paddle: paddle, face: face, glow: glow, hand: hand, shadow: shadow, aura: aura, stars: stars, height: 1.85 * bh * sc, pose: null,
      mats: mats, flash: 0, trail: this._makeTrail() };
  };
  // Swing trail: a ribbon that follows the paddle face during a swing, in the move's colour.
  var TRAIL_N = 16, TRAIL_LIFE = 0.2;
  Fight.prototype._makeTrail = function () {
    var geo = new T.BufferGeometry(), pos = new Float32Array(TRAIL_N * 6), col = new Float32Array(TRAIL_N * 8), idx = [];
    for (var i = 0; i < TRAIL_N - 1; i++) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.BufferAttribute(col, 4));
    geo.setIndex(idx);
    var mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    mesh.frustumCulled = false; this.scene.add(mesh);
    return { mesh: mesh, pos: pos, col: col, pts: [] };
  };
  Fight.prototype._trailUpdate = function (md, f, dt) {
    var tr = md.trail, pts = tr.pts, i;
    for (i = pts.length - 1; i >= 0; i--) { pts[i].age += dt; if (pts[i].age > TRAIL_LIFE) pts.splice(i, 1); }
    var mv = f.state === "atk" && f.move, glowA = 0;
    if (mv) {
      var a = f.st, swinging = a >= mv.start * 0.5 && a <= mv.start + mv.act + 0.07;
      if (a < mv.start) glowA = a / mv.start;
      if (swinging && !this.reduced) {
        md.holder.updateMatrixWorld(true);
        var grip = new T.Vector3(), tip = new T.Vector3();
        md.paddle.getWorldPosition(grip); md.face.getWorldPosition(tip);
        var inner = grip.clone().lerp(tip, 0.25), outer = tip.clone().add(tip.clone().sub(grip).multiplyScalar(0.55));
        var rgb = moveRgb(mv).split(",").map(function (x) { return Number(x) / 255; });
        pts.unshift({ a: inner, b: outer, age: 0, c: rgb });
        if (pts.length > TRAIL_N) pts.length = TRAIL_N;
      }
      if (glowA > 0) {
        md.glow.material.color.setRGB.apply(md.glow.material.color, moveRgb(mv).split(",").map(function (x) { return Number(x) / 255; }));
      }
    }
    md.glow.material.opacity = glowA > 0 ? 0.25 + 0.6 * glowA : Math.max(0, md.glow.material.opacity - dt * 6);
    md.glow.scale.setScalar(1 + glowA * 1.2);
    var P = tr.pos, Cl = tr.col, last = pts[pts.length - 1];
    for (i = 0; i < TRAIL_N; i++) {
      var p = pts[i] || last, al = pts[i] ? (1 - p.age / TRAIL_LIFE) * (1 - i / TRAIL_N) * 0.9 : 0;
      if (!p) { al = 0; }
      for (var e = 0; e < 2; e++) {
        var v = p ? (e ? p.b : p.a) : null, o = (i * 2 + e) * 3, oc = (i * 2 + e) * 4;
        P[o] = v ? v.x : 0; P[o + 1] = v ? v.y : -50; P[o + 2] = v ? v.z : 0;
        Cl[oc] = p ? p.c[0] : 0; Cl[oc + 1] = p ? p.c[1] : 0; Cl[oc + 2] = p ? p.c[2] : 0; Cl[oc + 3] = al * (e ? 0.55 : 1);
      }
    }
    tr.mesh.geometry.attributes.position.needsUpdate = true;
    tr.mesh.geometry.attributes.color.needsUpdate = true;
    tr.mesh.visible = pts.length > 1;
    // Hit flash: the body lights up white for a moment.
    if (md.flash > 0 || md._flashOn) {
      md.flash = Math.max(0, md.flash - dt * 7);
      var k = this.reduced ? 0 : md.flash * 0.85;
      md.mats.forEach(function (m) { m.emissive.setRGB(k, k, k); });
      md._flashOn = md.flash > 0;
    }
  };
  Fight.prototype._hair = function (head, look, hairC, pal, part, grp) {
    var st = look.hairStyle || "short", acc = look.acc || "";
    var cap = function (theta, s) { var m = part(new T.SphereGeometry(0.145, 18, 12, 0, Math.PI * 2, 0, theta), hairC, head, 0, 0.012, -0.012); if (s) m.scale.setScalar(s); return m; };
    if (st === "short") cap(Math.PI * 0.42);
    else if (st === "curly") { cap(Math.PI * 0.48); for (var i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2; part(new T.SphereGeometry(0.05, 8, 6), hairC, head, Math.cos(a) * 0.11, 0.08 + (i % 2) * 0.03, Math.sin(a) * 0.1 - 0.01, true); } }
    else if (st === "bob") { var b = cap(Math.PI * 0.62, 1.07); b.position.z = -0.02; }
    else if (st === "bun") { cap(Math.PI * 0.45); part(new T.SphereGeometry(0.068, 12, 10), hairC, head, 0, 0.12, -0.08); }
    else if (st === "ponytail") {
      cap(Math.PI * 0.47);
      var tail = grp(head, 0, 0.04, -0.13);
      var tl = part(new T.CapsuleGeometry(0.038, 0.16, 4, 8), hairC, tail, 0, -0.1, -0.03); tl.rotation.x = 0.35;
      part(new T.SphereGeometry(0.03, 8, 6), pal.band || "#ffd60a", tail, 0, 0, 0, true);
    } else if (st === "long") { cap(Math.PI * 0.5); part(new T.BoxGeometry(0.25, 0.3, 0.07), hairC, head, 0, -0.1, -0.1); }
    else cap(Math.PI * 0.42);
    if (look.beard) { var bd = part(new T.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), hairC, head, 0, -0.005, 0.02); bd.scale.set(1, 1, 0.95); }
    if (acc === "cap" || acc === "visor") {
      var cc = look.capColor || "#ffffff";
      if (acc === "cap") part(new T.SphereGeometry(0.15, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), cc, head, 0, 0.02, -0.005);
      else part(new T.TorusGeometry(0.14, 0.02, 6, 20), cc, head, 0, 0.06, 0, true).rotation.x = Math.PI / 2;
      var brim = part(new T.CylinderGeometry(0.11, 0.11, 0.016, 18, 1, false, -Math.PI / 2, Math.PI), cc, head, 0, 0.065, 0.1);
      brim.scale.set(1, 1, 1.15);
    } else if (pal.band) {
      var band = part(new T.TorusGeometry(0.139, 0.02, 6, 22), pal.band, head, 0, 0.055, 0, true); band.rotation.x = Math.PI / 2 - 0.1;
    }
  };

  // ───────────────────────── Match ─────────────────────────
  Fight.prototype._startMatch = function (practice) {
    var En = E(), opp = this._opp(), p = this.o.player || {};
    var first = this.save.wins + this.save.losses === 0;
    var skill = En.aiSkill(this.save.stage, { difficulty: this.o.difficulty, first: first });
    this.oppInfo = opp; this.skill = skill;
    this.match = new En.Match({ practice: !!practice, you: { sup: p.sup || "power" }, them: { sup: skill.sup, hp: skill.boss ? En.C.BOSS_HP : En.C.HP, dmg: skill.dmg } });
    var self = this;
    this.ai = practice ? { tick: function (dt) { self._tutor(dt); } } : new En.AI(this.match, 1, skill);
    if (!practice) this.tuto = null;
    this.tutoEl.hidden = !practice;
    this._comboHide(0); this._comboHide(1);
    this._worldUp = false; this._advice = "";
    this.phase = "match"; this.paused = false; this.lastTs = 0; this.slowT = 0; this.shake = 0; this.flash = 0;
    this.tipsThisMatch = {};
    this.seenSmashTell = false; this.blockedBy = 0;
    if (this.scene && this._arenaId() !== this.arena) this._buildSet(this._arenaId());
    if (this.models) this.models.forEach(function (m) { this.scene.remove(m.holder); this.scene.remove(m.shadow); this.scene.remove(m.trail.mesh); if (m.mark) this.scene.remove(m.mark); if (m.youTag) this.scene.remove(m.youTag); }, this);
    this.models = [this._fighterModel(p, false), this._fighterModel(opp, !!opp.boss)];
    this._screens(p.name || "", opp.name || "");
    this._markers();
    if (!practice) this._vsSplash(p.name || "", opp.name || "");
    if (opp.boss) { this.models[1].aura.material.color.set(0xff3b3b); }
    this.balls = {};
    this.hud.hidden = false; this.padEl.hidden = !this.touch;
    this.root.classList.toggle("kr-fight--touch", this.touch);
    this.sides[0].name.textContent = p.name || ""; this.sides[1].name.textContent = opp.name || "";
    this.sides.forEach(function (s) { s.lagV = 1; });
    this.camPos = null;
    this._resize();
    this._sfx("round");
  };

  Fight.prototype._finishMatch = function () {
    var m = this.match, won = m.winner === 0, sv = this.save;
    if (won) {
      sv.wins++;
      var wasBoss = this._oppIdx() === 6;
      sv.stage = Math.min(98, sv.stage + 1);
      this._worldUp = wasBoss;
    } else {
      sv.losses++;
      this._advice = this._adviceFor(m);
    }
    writeSave(sv);
    this.phase = "result";
    this._musicStop();
    this.padEl.hidden = true; this.coachEl.hidden = true; clearTimeout(this._tipT);
    this.btn = {}; this.joy = null; this._joyDraw();
    this._showResult();
    if (window.KR_Analytics) try { window.KR_Analytics.track(won ? "fight-win" : "fight-loss"); } catch (_) { }
  };
  // ───────────────────────── Tutorial ─────────────────────────
  // A practice match against the first opponent: no clock, nobody gets knocked out. One step at a time, each done
  // the first time the player does it; the opponent's swings come slower so they are easy to read. Skip at any time.
  Fight.prototype._startTuto = function () {
    this.tuto = { i: 0, wait: 0, next: 0, tries: 0 };
    this._startMatch(true);
    this._tutoShow();
  };
  Fight.prototype._tutoShow = function () {
    var tu = this.tuto; if (!tu) return;
    var tt = this.t.tuto || {}, id = TUTO[tu.i], st = (tt.steps || {})[id] || {};
    this.tutoN.textContent = (tt.title || "Tutorial") + " \u00b7 " + (tt.step || "{n}/{total}").replace("{n}", tu.i + 1).replace("{total}", TUTO.length);
    this.tutoText.textContent = (this.touch ? st.touch : st.keys) || "";
    this.tutoEl.classList.remove("kr-fight-tuto--ok");
    var hint = TUTO_BTN[id] || [];
    Array.prototype.forEach.call(this.root.querySelectorAll("[data-fbtn]"), function (b) { b.classList.toggle("kr-fight-btn--hint", hint.indexOf(b.getAttribute("data-fbtn")) >= 0); });
  };
  // The step is done: a word of praise, then the next one (or the real fight after the last).
  Fight.prototype._tutoDone = function (almost) {
    var tu = this.tuto; if (!tu || tu.wait > 0) return;
    var tt = this.t.tuto || {};
    tu.wait = almost ? 1.6 : 0.9; tu.tries = 0;
    this.tutoText.textContent = almost ? (tt.almost || "") : (tt.nice || "Nice!");
    this.tutoEl.classList.add("kr-fight-tuto--ok");
    this._sfx("bell"); this._buzz("light");
  };
  Fight.prototype._endTuto = function (skipped) {
    if (!this.tuto) return;
    var tt = this.t.tuto || {}, self = this;
    this.tuto = null;
    this.save.tuto = true;
    ["startTouch", "startKeys", "chain"].forEach(function (k) { self.save.tips[k] = true; });
    writeSave(this.save);
    Array.prototype.forEach.call(this.root.querySelectorAll(".kr-fight-btn--hint"), function (b) { b.classList.remove("kr-fight-btn--hint"); });
    if (skipped) { this.tutoEl.hidden = true; this._startMatch(); return; }
    this.tutoText.textContent = tt.done || "Ready!";
    this.tutoEl.classList.add("kr-fight-tuto--ok");
    this._tutoEnding = true;
    setTimeout(function () { self._tutoEnding = false; if (self.root && self.phase === "match" && self.match && self.match.practice && !self.tuto) { self.tutoEl.hidden = true; self._startMatch(); } }, 1400);
  };
  // The opponent during the tutorial: stands still, or comes in and swings slowly, depending on the step.
  Fight.prototype._tutor = function (dt) {
    var m = this.match, tu = this.tuto, me = m.f[1], you = m.f[0], En = E();
    if (!tu || m.phase !== "fight") { m.setInput(1, 0, 0, false); return; }
    you.hp = Math.max(you.hp, you.hpMax * 0.6); me.hp = Math.max(me.hp, me.hpMax * 0.6);
    if (tu.wait > 0) {
      tu.wait -= dt; m.setInput(1, 0, 0, false);
      if (tu.wait <= 0) { tu.i++; if (tu.i >= TUTO.length) this._endTuto(false); else { tu.next = m.time + 0.6; this._tutoShow(); } }
      return;
    }
    var id = TUTO[tu.i], d = m.dist(), mx = 0, guard = false;
    if (id === "guard" || id === "parry" || id === "step" || id === "lowguard") {
      me.slow = 1;   // its swings come slower: easy to see coming
      var want = id === "step" ? 1.6 : 1.3;
      mx = d > want + 0.25 ? 1 : d < want - 0.35 ? -1 : 0;
      if (En.free(me) && me.state !== "block" && m.time >= tu.next && d < want + 0.5) { m.press(1, id === "step" ? "smash" : id === "lowguard" ? "low" : "drive"); tu.next = m.time + 2.4; }
    } else me.slow = 0;
    // Low and Throw: it stands guarding, which both of them beat.
    if (id === "low" || id === "throw") guard = me.state !== "grabbed";
    if (id === "super" && you.meter < En.C.METER_MAX && you.state !== "atk") you.meter = En.C.METER_MAX;
    m.setInput(1, mx, 0, guard, false);
    if (id === "move" && d < 1.6) this._tutoDone();
  };
  function m_isLow(e) { return e.move === "low"; }
  Fight.prototype._tutoEvent = function (e) {
    var tu = this.tuto; if (!tu || tu.wait > 0) return;
    var id = TUTO[tu.i];
    if (id === "dink" && e.type === "hit" && e.by === 0 && /^dink/.test(e.move)) this._tutoDone();
    else if (id === "combo" && e.type === "hit" && e.by === 0 && e.combo >= 2) this._tutoDone();
    else if (id === "guard" && (e.type === "block" || e.type === "parry") && e.side === 0) this._tutoDone();
    else if (id === "parry" && e.type === "parry" && e.side === 0) this._tutoDone();
    else if (id === "parry" && e.type === "block" && e.side === 0 && ++tu.tries >= 3) this._tutoDone(true);
    else if (id === "step" && e.type === "evade" && e.side === 0) this._tutoDone();
    else if (id === "low" && e.type === "hit" && e.by === 0 && (e.move === "low" || e.hi === "low")) this._tutoDone();
    else if (id === "lowguard" && (e.type === "block" || e.type === "parry") && e.side === 0 && m_isLow(e)) this._tutoDone();
    else if (id === "throw" && e.type === "hit" && e.by === 0 && e.throw) this._tutoDone();
    else if (id === "special" && ((e.type === "hit" && e.by === 0 && e.special) || (e.type === "parry" && e.side === 0 && e.stance) || (e.type === "swing" && e.side === 0 && e.move === "special" && ++tu.tries >= 2))) this._tutoDone();
    else if (id === "super" && e.type === "hit" && e.by === 0 && e.move === "super") this._tutoDone();
  };

  // One line on what to change after a loss, from what happened in the match.
  Fight.prototype._adviceFor = function (m) {
    var t = this.t.advice || {}, a = m.f[0];
    if (this._ringedOut) return t.edge || "";
    if (a.stats.blocks < 2) return t.guard || "";
    if (a.stats.evades < 1 && this._smashHits > 1) return t.step || "";
    return t.mix || "";
  };

  // ───────────────────────── Input ─────────────────────────
  var KEYMAP = { j: "dink", z: "dink", k: "drive", x: "drive", l: "smash", c: "smash", u: "step", shift: "step", o: "super", e: "super", b: "low", v: "low", g: "throw", f: "throw", p: "special", r: "special" };
  Fight.prototype._key = function (e, down) {
    if (!this.root) return;
    var k = String(e.key || "").toLowerCase();
    if (k === "escape" && down) { if (this.match && this.match.phase !== "over" && !this.paused) this._pause(); return; }
    if (this.phase !== "match" || this.paused) return;
    if (e.target && e.target.closest && e.target.closest("button") && (k === " " || k === "enter")) return;
    var nav = ["arrowup", "arrowdown", "arrowleft", "arrowright", " "];
    if (nav.indexOf(k) >= 0) e.preventDefault();
    if (down && e.repeat) return;
    this.keys[k] = down;
    if (down && KEYMAP[k]) this._press(KEYMAP[k]);
    // Double tap up or down: sidestep that way.
    if (down && (k === "arrowup" || k === "w" || k === "arrowdown" || k === "s")) {
      var dir = (k === "arrowup" || k === "w") ? "u" : "d", now = performance.now();
      if (this._lastTap && this._lastTap.dir === dir && now - this._lastTap.t < 260) { this._press("step"); this._lastTap = null; }
      else this._lastTap = { dir: dir, t: now };
    }
  };
  Fight.prototype._press = function (what) {
    if (!this.match || this.match.phase === "over") return;
    if (what === "super" && this.match.f[0].meter < E().C.METER_MAX) return;
    this._readStick(true);
    // The stick says which Special: towards the opponent (forward), away (back) or neither.
    var i = this.match.f[0].inp, dir = i.mx > 0.5 ? "f" : i.mx < -0.5 ? "b" : "n";
    this.match.press(0, what, dir);
  };
  Fight.prototype._btnDown = function (id) {
    if (this.phase !== "match" || this.paused) return;
    this.btn[id] = true;
    if (id !== "guard") this._press(id);
    this._buzz("light");
  };
  Fight.prototype._btnUp = function (id) { this.btn[id] = false; };
  Fight.prototype._joyDown = function (e) {
    if (this.phase !== "match" || this.paused || this.joy) return;
    var r = this.padEl.getBoundingClientRect();
    if (e.clientX - r.left > r.width * 0.55) return;
    try { this.padEl.setPointerCapture(e.pointerId); } catch (_) { }
    this.joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
    this._joyDraw();
  };
  Fight.prototype._joyMove = function (e) { if (this.joy && e.pointerId === this.joy.id) { this.joy.x = e.clientX; this.joy.y = e.clientY; this._joyDraw(); } };
  Fight.prototype._joyUp = function (e) { if (this.joy && e.pointerId === this.joy.id) { this.joy = null; this._joyDraw(); } };
  Fight.prototype._joyDraw = function () {
    var el = this.joyEl; if (!el) return;
    var j = this.joy;
    if (!j) { el.classList.remove("kr-fight-joy--on"); return; }
    var r = this.padEl.getBoundingClientRect(), dx = j.x - j.x0, dy = j.y - j.y0, d = Math.hypot(dx, dy), max = 44;
    if (d > max) { dx *= max / d; dy *= max / d; }
    el.classList.add("kr-fight-joy--on");
    el.style.left = (j.x0 - r.left) + "px"; el.style.top = (j.y0 - r.top) + "px";
    el.firstChild.style.transform = "translate(" + dx + "px," + dy + "px)";
  };
  // Stick: screen right = towards the opponent (you are always on the left), screen up = step away from the camera.
  Fight.prototype._readStick = function () {
    var k = this.keys, mx = 0, mz = 0;
    if (k.arrowright || k.d) mx += 1;
    if (k.arrowleft || k.a || k.q) mx -= 1;
    if (k.arrowup || k.w) mz += 1;
    if (k.arrowdown || k.s) mz -= 1;
    if (this.joy) {
      var dx = this.joy.x - this.joy.x0, dy = this.joy.y - this.joy.y0;
      if (Math.abs(dx) > 12) mx = clamp(dx / 40, -1, 1);
      if (Math.abs(dy) > 14) mz = clamp(-dy / 40, -1, 1);
    }
    var guard = !!(k[" "] || k.i || this.btn.guard);
    // Guard with the stick pulled down (or the down arrow): a crouching guard.
    this.match.setInput(0, mx, mz, guard, guard && mz < -0.4);
  };

  // ───────────────────────── Loop ─────────────────────────
  Fight.prototype._frame = function (ts) {
    var dt = this.lastTs ? clamp((ts - this.lastTs) / 1000, 0, 0.05) : 1 / 60;
    this.lastTs = ts;
    this.time = (this.time || 0) + dt;
    var m = this.match;
    if (m && this.phase === "match" && !this.paused) {
      this._readStick();
      var sdt = dt;
      if (this.slowT > 0) { this.slowT -= dt; sdt = dt * 0.3; }
      this.acc = (this.acc || 0) + sdt;
      while (this.acc >= 1 / 120) {
        this.acc -= 1 / 120;
        this.ai.tick(1 / 120);
        var evs = m.step(1 / 120);
        for (var i = 0; i < evs.length; i++) this._onEvent(evs[i]);
        if (this.phase !== "match") break;
      }
      this._hudUpdate(dt);
      this._coachTick();
    }
    if (this.scene) this._render(dt);
    this._musicTick();
  };

  Fight.prototype._onEvent = function (e) {
    var t = this.t, m = this.match, pops = t.pops || {};
    if (this.tuto) this._tutoEvent(e);
    switch (e.type) {
      case "round": this._banner(e.final ? (t.finalRound || "Final round") : (t.round || "Round {n}").replace("{n}", e.n), 1400); break;
      case "fight": this._banner(t.fight || "Fight!", 700, "go"); break;
      case "swing":
        if (e.side === 1 && e.move === "smash") this._tip("smash");
        if (e.side === 1 && m.f[1].move && m.f[1].move.hi === "low") this._tip("low");
        if (e.move === "special") { var fs = m.f[e.side], nm = this._specialName(fs); if (nm) this._pop(fs, nm, e.side === 0 ? "good" : "hot"); }
        this._sfx("swing", e.move === "smash" || e.move === "special" ? 1.2 : 1);
        break;
      case "duck": this._pop(m.f[e.side], pops.duck || "Ducked!", e.side === 0 ? "good" : ""); this._sfx("whoosh"); break;
      case "grab": this._pop(m.f[e.side], pops.grab || "Caught!", "hot"); this._sfx("grab"); if (e.side === 0) this._tip("grabbed"); break;
      case "tech": this._pop(m.f[e.side], pops.tech || "Throw broken!", e.side === 0 ? "good" : ""); this._ring(m.f[e.by], m.f[e.side], 1, "255,255,255"); this._sfx("parry"); break;
      case "armor": this._pop(m.f[e.side], pops.armor || "Armour!", "hot"); this._spark(m.f[e.side], 0.7, "255,160,60"); this._sfx("hit", 0.6); break;
      case "hit": {
        var f = m.f[e.side], model = this.models[e.side];
        this._spark(f, e.big ? 1.5 : 1, e.sup ? SUPER_RGB[e.sup] : null);
        this.shake = Math.max(this.shake, e.big ? 0.22 : 0.08);
        
        if (e.side === 0) this._buzz(e.big ? "heavy" : "medium");
        if (e.counter) this._pop(f, pops.counter || "Counter!", "gold");
        if (e.big) this.crowd.jump = 1;
        if (e.side === 0 && e.move === "smash") this._smashHits = (this._smashHits || 0) + 1;
        if (e.by === 0 && e.side === 1) this._tip("chain");
        if (e.dmg > 0) this._dmgPop(f, e.dmg, e.big || e.crit, e.side === 0);
        if (e.juggle) this._pop(f, pops.air || "In the air!", "gold");
        if (e.crit) {
          // Critical: slow motion, a gold flash, a bigger punch-in.
          this._pop(f, pops.crit || "Critical!", "gold");
          this.slowT = Math.max(this.slowT, 0.55); this.punch = 1.6; this.flash = Math.max(this.flash, 0.7);
          this._sfx("crit");
        } else if (e.big && !e.ball) this.slowT = Math.max(this.slowT, 0.12);
        this._sfx(e.throw ? "slam" : e.big ? "heavy" : "hit");
        if (e.combo >= 2) this._comboShow(e.by, e.combo);
        model.flash = 1;
        this._ring(m.f[e.by], f, e.big ? 1.4 : 1, e.sup ? SUPER_RGB[e.sup] : e.big ? "255,214,10" : "255,255,255");
        if (e.big) { this.punch = 1; this._ledPulse(); }
        break;
      }
      case "parry": {
        var pf = m.f[e.side];
        this._pop(pf, pops.parry || "Parry!", "good");
        this._ring(m.f[e.by], pf, 1.5, "120,220,255");
        this._spark(pf, 1, "150,230,255");
        this.flash = 0.6; this.slowT = Math.max(this.slowT, 0.25); this.punch = 0.6;
        this._sfx("parry"); if (e.side === 0) this._buzz("medium");
        break;
      }
      case "comboEnd": this._comboEnd(e.side); break;
      case "block":
        this._spark(m.f[e.side], 0.6, "200,230,255");
        this._ring(m.f[e.by], m.f[e.side], 0.8, "200,230,255");
        this._pop(m.f[e.side], pops.block || "Blocked", "");
        this._sfx("block");
        if (e.side === 1) { this.blockedBy++; if (this.blockedBy >= 2) this._tip("crush"); }
        break;
      case "crush":
        this._pop(m.f[e.side], pops.crush || "Guard broken!", "hot");
        this._spark(m.f[e.side], 1.3, "255,160,60");
        this.shake = Math.max(this.shake, 0.15);
        this._sfx("heavy");
        break;
      case "evade":
        this._pop(m.f[e.side], pops.evade || "Dodged!", e.side === 0 ? "good" : "");
        break;
      case "fence": this._pop(m.f[e.side], pops.fence || "Fence!", ""); this.shake = Math.max(this.shake, 0.1); break;
      case "land": if (this.models && this.models[e.side]) this.models[e.side].squash = 1; break;
      case "super": {
        var name = e.side === 0 ? (this.o.player || {}).supName : (this.oppInfo.supName || "");
        this._banner((name || "Super") + " !", 900, "super");
        this.flash = 1; this.slowT = 0.35;
        this._sfx("super");
        break;
      }
      case "ko": {
        var how = e.how, msg = how === "ringout" ? (t.ringout || "Ring out!") : how === "time" ? (t.time || "Time!") : (t.ko || "K.O.!");
        if (how === "time" && e.side < 0) msg = t.draw || "Draw";
        this._banner(msg, 1500, "ko");
        if (e.perfect && how === "ko") setTimeout(function (self) { if (self.root) self._banner(self.t.perfect || "Perfect!", 1000, "go"); }, 1200, this);
        if (how === "ringout" && e.side === 1) this._ringedOut = true;
        this.slowT = 0.9; this.crowd.jump = 1;
        this._sfx("ko", e.side === 0 ? 1 : 0.7);
        break;
      }
      case "over": if (e.winner === 0) this._confetti(); this._finishMatch(); break;
    }
  };

  Fight.prototype._banner = function (text, ms, kind) {
    var el = this.bannerEl, self = this;
    el.textContent = text;
    el.className = "kr-fight-banner kr-fight-banner--on" + (kind ? " kr-fight-banner--" + kind : "");
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(function () { if (self.root) el.classList.remove("kr-fight-banner--on"); }, ms || 1000);
  };
  // Small floating word over a fighter (projected from the 3D position).
  Fight.prototype._pop = function (f, text, kind) {
    if (!this.camera) return;
    var el = document.createElement("span");
    el.className = "kr-fight-pop" + (kind ? " kr-fight-pop--" + kind : "");
    el.textContent = text;
    this.popsEl.appendChild(el);
    this.pops.push({ el: el, x: f.x, z: f.z, y: 2.1, life: 0.9 });
    if (this.pops.length > 6) { var o = this.pops.shift(); if (o.el.parentNode) o.el.parentNode.removeChild(o.el); }
  };
  // Sparks and a few pickleballs flying off a hit.
  Fight.prototype._spark = function (f, size, rgb) {
    var col = new T.Color("rgb(" + (rgb || "255,255,255") + ")");
    var star = new T.Mesh(new T.OctahedronGeometry(0.16 * size), new T.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }));
    star.position.set(f.x, 1.25 + (f.y || 0), f.z);
    this.scene.add(star);
    this.fx.push({ mesh: star, life: 0.25, max: 0.25, kind: "star", s: size });
    var n = Math.round(2 + size * 2);
    for (var i = 0; i < n; i++) {
      var b = new T.Mesh(this._ballGeo || (this._ballGeo = new T.SphereGeometry(0.05, 10, 8)), this._ballMat || (this._ballMat = this._mat("#ffe14d")));
      b.position.copy(star.position);
      var a = Math.random() * Math.PI * 2;
      this.scene.add(b);
      this.fx.push({ mesh: b, life: 0.8, max: 0.8, kind: "ball", vx: Math.cos(a) * 2.5, vz: Math.sin(a) * 2.5, vy: 2 + Math.random() * 2.5 });
    }
  };

  // Who is who, kept light (Caro: "un peu lourd"): a thin ring at each fighter's feet (blue you, red them), and a YOU
  // arrow over your head only for the first moments of each round.
  Fight.prototype._markers = function () {
    var self = this;
    this.models.forEach(function (md, i) {
      var col = i === 0 ? 0x3fd0ff : 0xff5a4f;
      var ring = new T.Mesh(new T.RingGeometry(0.46, 0.5, 40), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, depthWrite: false, side: T.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; self.scene.add(ring); md.mark = ring;
    });
    var cv = document.createElement("canvas"); cv.width = 256; cv.height = 128;
    var g = cv.getContext("2d");
    g.fillStyle = "#3fd0ff"; g.strokeStyle = "#14142a"; g.lineWidth = 8;
    g.beginPath(); g.moveTo(108, 92); g.lineTo(148, 92); g.lineTo(128, 122); g.closePath(); g.stroke(); g.fill();
    g.font = "900 64px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.strokeText(this.t.you || "YOU", 128, 50); g.fillText(this.t.you || "YOU", 128, 50);
    var tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set(0.9, 0.45, 1); sp.renderOrder = 10;
    this.scene.add(sp); this.models[0].youTag = sp;
  };
  // Damage in numbers over the one who was hit (red when it is you).
  Fight.prototype._dmgPop = function (f, n, big, mine) {
    if (!this.camera) return;
    var el = document.createElement("span");
    el.className = "kr-fight-dmg" + (big ? " kr-fight-dmg--big" : "") + (mine ? " kr-fight-dmg--you" : "");
    el.textContent = "-" + n;
    this.popsEl.appendChild(el);
    this.pops.push({ el: el, x: f.x + (Math.random() - 0.5) * 0.4, z: f.z, y: 1.7, life: 0.8 });
    if (this.pops.length > 8) { var o = this.pops.shift(); if (o.el.parentNode) o.el.parentNode.removeChild(o.el); }
  };
  // An expanding ring where a swing meets a body (or a paddle, for a block or a parry).
  Fight.prototype._ring = function (a, b, size, rgb) {
    if (!this.scene) return;
    var geo = this._ringGeo || (this._ringGeo = new T.RingGeometry(0.14, 0.18, 32));
    var r = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color("rgb(" + (rgb || "255,255,255") + ")"), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    r.position.set(lerp(a.x, b.x, 0.7), 1.2 + (b.y || 0), lerp(a.z, b.z, 0.7));
    if (this.camera) r.lookAt(this.camera.position);
    this.scene.add(r);
    this.fx.push({ mesh: r, life: 0.32, max: 0.32, kind: "ring", s: size || 1 });
  };
  // Combo counter on the hitter's side of the screen.
  Fight.prototype._comboShow = function (side, n) {
    var c = this.comboEls && this.comboEls[side]; if (!c) return;
    c.n.textContent = String(n); c.w.textContent = this.t.comboWord || "hits";
    c.el.classList.remove("kr-fight-combo--bump"); void c.el.offsetWidth;
    c.el.classList.add("kr-fight-combo--on", "kr-fight-combo--bump");
    c.el.classList.toggle("kr-fight-combo--big", n >= 4);
    clearTimeout(c.timer);
    var self = this; c.timer = setTimeout(function () { self._comboHide(side); }, 2200);
  };
  Fight.prototype._comboEnd = function (side) {
    var c = this.comboEls && this.comboEls[side]; if (!c) return;
    clearTimeout(c.timer); var self = this; c.timer = setTimeout(function () { self._comboHide(side); }, 900);
  };
  Fight.prototype._comboHide = function (side) {
    var c = this.comboEls && this.comboEls[side]; if (!c) return;
    clearTimeout(c.timer); c.el.classList.remove("kr-fight-combo--on", "kr-fight-combo--bump", "kr-fight-combo--big");
  };
  // Names face to face before the first round.
  Fight.prototype._vsSplash = function (a, b) {
    var el = this.vsEl; if (!el) return;
    el.querySelector(".kr-fight-vsplash-a").textContent = a;
    el.querySelector(".kr-fight-vsplash-b").textContent = b;
    el.classList.remove("kr-fight-vsplash--on"); void el.offsetWidth; el.classList.add("kr-fight-vsplash--on");
    clearTimeout(this._vsT); var self = this;
    this._vsT = setTimeout(function () { if (self.root) el.classList.remove("kr-fight-vsplash--on"); }, 1500);
  };
  Fight.prototype._ledPulse = function () { this.ledBoost = 1; };
  // Confetti over the court when you win the match.
  Fight.prototype._confetti = function () {
    if (!this.scene || this.reduced) return;
    var m = this.match, w = m ? m.f[0] : { x: 0, z: 0 }, cols = ["#ffd60a", "#ff5d8f", "#3fd0ff", "#3ce68c", "#ffffff", "#ff7a2e"];
    var geo = this._confGeo || (this._confGeo = new T.PlaneGeometry(0.09, 0.05));
    for (var i = 0; i < 90; i++) {
      var c = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color(cols[i % cols.length]), side: T.DoubleSide }));
      c.position.set(w.x + (Math.random() - 0.5) * 6, 4 + Math.random() * 3, w.z + (Math.random() - 0.5) * 6);
      this.scene.add(c);
      this.fx.push({ mesh: c, life: 3, max: 3, kind: "confetti", vy: -1 - Math.random(), sp: (Math.random() - 0.5) * 12, ph: Math.random() * 6 });
    }
  };

  // First fights: one short line at the right moment, each once per device.
  Fight.prototype._tip = function (id) {
    var tips = this.t.tips || {};
    if (this.match && this.match.practice) return;
    if (!tips[id] || this.save.tips[id] || this.tipsThisMatch[id]) return;
    this.tipsThisMatch[id] = true; this.save.tips[id] = true; writeSave(this.save);
    var el = this.coachEl, self = this;
    el.textContent = tips[id]; el.hidden = false;
    // A warning about the opponent's swing (v87) goes once that swing is over, so it never outlives what it warns of.
    this._tipThreat = (id === "smash" || id === "low") && this.match ? { at: this.match.time } : null;
    clearTimeout(this._tipT);
    this._tipT = setTimeout(function () { if (self.root) el.hidden = true; }, 4200);
  };
  Fight.prototype._coachTick = function () {
    var m = this.match;
    var th = this._tipThreat;
    if (th && m && (m.time - th.at > 0.5) && (m.f[1].state !== "atk" || m.phase !== "fight")) { this._tipThreat = null; this.coachEl.hidden = true; clearTimeout(this._tipT); }
    if (!m || m.phase !== "fight" || m.practice) return;
    var a = m.f[0];
    if (m.time > 0.5 && m.round === 1 && m.clock < E().C.ROUND_TIME - 0.3) this._tip(this.touch ? "startTouch" : "startKeys");
    if (a.meter >= E().C.METER_MAX) this._tip("super");
    if (E().roomBehind(a) < 1.6 && Math.abs(a.z) > E().C.HZ - 2) this._tip("edge");
  };

  Fight.prototype._hudUpdate = function (dt) {
    var m = this.match, C = E().C;
    this.clockEl.textContent = m.practice ? "\u221e" : String(Math.ceil(m.clock));
    for (var i = 0; i < 2; i++) {
      var f = m.f[i], s = this.sides[i], v = f.hp / f.hpMax;
      s.lagV = s.lagV > v ? Math.max(v, s.lagV - dt * 0.6) : v;
      s.hp.style.transform = "scaleX(" + v.toFixed(3) + ")";
      s.lag.style.transform = "scaleX(" + s.lagV.toFixed(3) + ")";
      s.meter.style.transform = "scaleX(" + (f.meter / C.METER_MAX).toFixed(3) + ")";
      s.meterBox.classList.toggle("kr-fight-meter--full", f.meter >= C.METER_MAX);
      var pips = "";
      for (var r = 0; r < C.ROUNDS_TO_WIN; r++) pips += '<i class="' + (r < f.rounds ? "on" : "") + '"></i>';
      if (s._pips !== pips) { s.pips.innerHTML = pips; s._pips = pips; }
    }
    if (this.superBtn) this.superBtn.classList.toggle("kr-fight-btn--ready", m.f[0].meter >= C.METER_MAX);
  };

  // ───────────────────────── Drawing ─────────────────────────
  Fight.prototype._resize = function () {
    if (!this.root || !this.renderer) return;
    var W = this.root.clientWidth, H = this.root.clientHeight;
    this.renderer.setSize(W, H, false);
    this.camera.aspect = W / H;
    // In portrait the touch buttons take the bottom: aim the view a little lower so the fighters sit above them.
    this.portrait = H > W * 1.1;
    this.short = !this.portrait && H < 520;   // a phone held sideways: the health bars and the buttons take more room
    this.camera.fov = this.portrait ? PORTRAIT_FOV : this.short ? 46 : 40;
    this.camera.updateProjectionMatrix();
  };

  Fight.prototype._render = function (dt) {
    var m = this.match, C = E().C, cam = this.camera;
    if (m && this.models) {
      for (var i = 0; i < 2; i++) this._poseFighter(this.models[i], m.f[i], m, dt);
      // Camera: square to the line between the fighters, you on the left; pulls back as they part.
      var a = m.f[0], b = m.f[1], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      var dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, ax = dx / d, az = dz / d;
      var nx = -az, nz = ax;
      var tanH = Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
      // v87: on a phone held upright the width is the limit, so the frame keeps less room round the fighters and the
      // camera turns a little toward your side (you nearer, them a step back): the fighters come out half as tall again.
      // More room when someone is down or in the air, so a body on the floor stays in the picture.
      var por = this.portrait, margin = por ? 0.95 : 1.7, ob = por && !this.reduced ? PORTRAIT_TURN : 0;
      if (a.state === "down" || b.state === "down" || a.y > 0.25 || b.y > 0.25) margin += por ? 1.3 : 0.3;
      var dist = clamp((d * Math.cos(ob) / 2 + margin) / tanH, por ? 4.6 : this.short ? 6.2 : 5.6, 16);
      if (!this.camN) this.camN = { x: nx, z: nz };
      var k = 1 - Math.exp(-dt * 5);
      this.camN.x = lerp(this.camN.x, nx, k); this.camN.z = lerp(this.camN.z, nz, k);
      var nl = Math.hypot(this.camN.x, this.camN.z) || 1, cnx = this.camN.x / nl, cnz = this.camN.z / nl;
      // Round intro: the camera swings in from behind the opponent. Knockout: it closes in on the one who fell.
      var swing = 0;
      if (m.phase === "intro" && !this.reduced) { var u = 1 - clamp(m.pt / C.INTRO, 0, 1); swing = u * u * 1.25; dist *= 1 + u * 0.35; }
      swing += ob;
      if (swing) { var cs = Math.cos(swing), sn = Math.sin(swing); var rx = cnx * cs - cnz * sn, rz = cnx * sn + cnz * cs; cnx = rx; cnz = rz; }
      if (m.phase === "ko" && m.roundHow === "ko" && m.roundWinner >= 0 && !this.reduced) {
        var lf = m.f[1 - m.roundWinner], zk = clamp(m.pt / 0.6, 0, 1) * 0.6;
        mx = lerp(mx, lf.x, zk); mz = lerp(mz, lf.z, zk); dist *= 1 - zk * 0.4;
      }
      var ty = this.portrait ? PORTRAIT_AIM : this.short ? 0.75 : 0.9, cy = 1.7 + dist * (this.portrait ? 0.2 : this.short ? 0.17 : 0.14);
      var want = { x: mx + cnx * dist, y: cy, z: mz + cnz * dist };
      if (!this.camPos) this.camPos = want;
      var kp = 1 - Math.exp(-dt * 6);
      this.camPos = { x: lerp(this.camPos.x, want.x, kp), y: lerp(this.camPos.y, want.y, kp), z: lerp(this.camPos.z, want.z, kp) };
      this.camLook = this.camLook ? { x: lerp(this.camLook.x, mx, kp), y: ty, z: lerp(this.camLook.z, mz, kp) } : { x: mx, y: ty, z: mz };
      var sh = this.reduced ? 0 : this.shake;
      cam.position.set(this.camPos.x + (Math.random() - 0.5) * sh, this.camPos.y + (Math.random() - 0.5) * sh, this.camPos.z);
      cam.lookAt(this.camLook.x, this.camLook.y, this.camLook.z);
      // A big hit punches the view in a little.
      var baseFov = this.portrait ? PORTRAIT_FOV : this.short ? 46 : 40, wantFov = baseFov - (this.reduced ? 0 : (this.punch || 0) * 4);
      if (Math.abs(cam.fov - wantFov) > 0.01) { cam.fov = wantFov; cam.updateProjectionMatrix(); }
      this.punch = Math.max(0, (this.punch || 0) - dt * 4);
      var self2 = this;
      this.fences.forEach(function (fc) {
        var behind = fc.sx * cam.position.x > C.HX - 0.1, want2 = behind ? 0.08 : 1;
        fc.a = lerp(fc.a, want2, 1 - Math.exp(-dt * 8));
        fc.mesh.opacity = 0.55 * fc.a; fc.post.opacity = fc.a; fc.group.visible = fc.a > 0.03;
        void self2;
      });
      this.shake = Math.max(0, this.shake - dt * 0.9);
      // Danger glow on an open end when someone stands close to it.
      var near = [0, 0];
      m.f.forEach(function (f) { if (f.z > C.HZ - 1.8) near[1] = 1; if (f.z < -C.HZ + 1.8) near[0] = 1; });
      var pulse = 0.35 + 0.25 * Math.sin(this.time * 8);
      this.edgeGlow.forEach(function (g, j) { g.material.opacity = near[j] ? pulse : Math.max(0, g.material.opacity - dt * 2); });
      this._balls(m, dt);
      this._popsUpdate(dt);
    } else {
      // Menu: a slow turn around the empty court.
      var ang = (this.time || 0) * 0.15;
      cam.position.set(Math.sin(ang) * 11, 5.5, Math.cos(ang) * 11);
      cam.lookAt(0, 0.4, 0);
    }
    this._fxUpdate(dt);
    this._crowdUpdate(dt);
    this._decorUpdate(dt);
    this.renderer.render(this.scene, cam);
  };

  Fight.prototype._balls = function (m, dt) {
    var seen = {}, self = this;
    m.proj.forEach(function (p) {
      seen[p.id] = true;
      var b = self.balls[p.id];
      if (!b) {
        var col = SUPER_RGB[p.m.sup] || "255,225,77";
        b = new T.Mesh(new T.SphereGeometry(0.12, 14, 10), new T.MeshBasicMaterial({ color: new T.Color("rgb(" + col + ")") }));
        var glow = new T.Mesh(new T.SphereGeometry(0.22, 12, 8), new T.MeshBasicMaterial({ color: new T.Color("rgb(" + col + ")"), transparent: true, opacity: 0.35, depthWrite: false }));
        b.add(glow); self.scene.add(b); self.balls[p.id] = b;
      }
      b.position.set(p.x, p.y, p.z);
      if (Math.random() < 0.6) {
        var tr = new T.Mesh(self._ballGeo || (self._ballGeo = new T.SphereGeometry(0.05, 10, 8)), b.material);
        tr.position.copy(b.position); self.scene.add(tr);
        self.fx.push({ mesh: tr, life: 0.25, max: 0.25, kind: "trail" });
      }
    });
    Object.keys(this.balls).forEach(function (id) { if (!seen[id]) { self.scene.remove(self.balls[id]); delete self.balls[id]; } });
    void dt;
  };
  Fight.prototype._fxUpdate = function (dt) {
    for (var i = this.fx.length - 1; i >= 0; i--) {
      var f = this.fx[i], m = f.mesh; f.life -= dt;
      if (f.kind === "star") { var k = 1 - f.life / f.max; m.scale.setScalar(1 + k * 2.2); m.material.opacity = Math.max(0, f.life / f.max); m.rotation.y += dt * 8; }
      else if (f.kind === "ball") { f.vy -= 9 * dt; m.position.x += f.vx * dt; m.position.y += f.vy * dt; m.position.z += f.vz * dt; if (m.position.y < 0.05) { m.position.y = 0.05; f.vy = Math.abs(f.vy) * 0.45; } }
      else if (f.kind === "trail") m.scale.setScalar(Math.max(0.05, f.life / f.max));
      else if (f.kind === "ring") { var kr = 1 - f.life / f.max; m.scale.setScalar(1 + kr * 3.2 * f.s); m.material.opacity = Math.max(0, f.life / f.max); if (this.camera) m.lookAt(this.camera.position); }
      else if (f.kind === "confetti") { m.position.y += f.vy * dt; m.position.x += Math.sin(this.time * 3 + f.ph) * dt * 0.6; m.rotation.x += f.sp * dt; m.rotation.y += f.sp * 0.7 * dt; if (m.position.y < 0.02) { m.position.y = 0.02; f.vy = 0; f.sp = 0; } }
      if (f.life <= 0) { this.scene.remove(m); if (f.kind === "star") { m.geometry.dispose(); m.material.dispose(); } else if (f.kind === "ring" || f.kind === "confetti") m.material.dispose(); this.fx.splice(i, 1); }
    }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 3); this.root.style.setProperty("--kr-fight-flash", (this.reduced ? 0 : this.flash * 0.5).toFixed(2)); }
  };
  Fight.prototype._crowdUpdate = function (dt) {
    var c = this.crowd; if (!c) return;
    c.jump = Math.max(0, c.jump - dt * 0.8);
    this._crowdT = (this._crowdT || 0) + dt;
    if (this._crowdT < 1 / 20 && !c.jump) return;   // fans move at 20 fps unless they are jumping
    this._crowdT = 0;
    var tt = this.time || 0;
    for (var i = 0; i < c.fans.length; i++) {
      var f = c.fans[i], h = Math.max(0, Math.sin(tt * (c.jump ? 9 : 2) + f.ph)) * (c.jump ? 0.35 * c.jump : 0.04);
      c.dummy.position.set(f.x, f.y + h, f.z); c.dummy.updateMatrix(); c.mesh.setMatrixAt(i, c.dummy.matrix);
    }
    c.mesh.instanceMatrix.needsUpdate = true;
  };
  Fight.prototype._popsUpdate = function (dt) {
    var W = this.root.clientWidth, H = this.root.clientHeight, v = new T.Vector3();
    for (var i = this.pops.length - 1; i >= 0; i--) {
      var p = this.pops[i]; p.life -= dt; p.y += dt * 0.6;
      v.set(p.x, p.y, p.z).project(this.camera);
      p.el.style.transform = "translate(" + ((v.x + 1) / 2 * W).toFixed(0) + "px," + ((1 - v.y) / 2 * H).toFixed(0) + "px) translate(-50%,-50%)";
      p.el.style.opacity = String(clamp(p.life / 0.3, 0, 1));
      if (p.life <= 0) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); this.pops.splice(i, 1); }
    }
  };

  // Pose of a fighter from its state: joint angles, blended so moves read smoothly but hits stay snappy.
  Fight.prototype._poseFighter = function (md, f, m, dt) {
    var En = E(), s = md.hand, P = { hipsY: 0.92, spX: 0, spY: s * 0.3, spZ: 0, hdX: 0,
      sX: -0.55, sZ: s * 0.25, eX: -1.35, wX: -0.4, wZ: -s * 0.2, weX: -1.0,
      lHX: -0.3, lKX: 0.55, rHX: -0.3, rKX: 0.55, lHZ: 0.08, rHZ: -0.08, padX: 0.2, bodyX: 0, bodyY: 0, lie: 0 };
    var st = f.state, tt = this.time || 0, speed = 22;
    P.hipsY = 0.88 + Math.sin(tt * 3 + f.side) * 0.012;
    if (st === "walk") {
      var ph = tt * 9;
      P.lHX = -0.3 + Math.sin(ph) * 0.45; P.rHX = -0.3 - Math.sin(ph) * 0.45;
      P.lKX = 0.5 + Math.max(0, -Math.sin(ph)) * 0.5; P.rKX = 0.5 + Math.max(0, Math.sin(ph)) * 0.5;
    } else if ((st === "block" || st === "bstun") && f.low) {
      // Crouching guard: knees bent, paddle held low in front.
      P.sX = -0.9; P.sZ = -s * 0.3; P.eX = -1.2; P.wX = -0.8; P.wZ = s * 0.3; P.weX = -1.3; P.spY = 0; P.spX = 0.3; P.hdX = -0.2;
      P.hipsY = 0.6; P.lHX = -1.1; P.lKX = 1.7; P.rHX = -0.7; P.rKX = 1.5; P.padX = -0.4; speed = 30;
      if (st === "bstun") P.spX = 0.15;
    } else if (st === "block" || st === "bstun") {
      P.sX = -1.45; P.sZ = -s * 0.35; P.eX = -1.75; P.wX = -1.2; P.wZ = s * 0.3; P.weX = -1.6; P.spY = 0; P.hipsY = 0.84;
      P.lHX = -0.5; P.lKX = 0.8; P.rHX = 0.1; P.rKX = 0.6;
      if (st === "bstun") P.spX = -0.12;
    } else if (st === "step") {
      P.spZ = -f.stepDir * 0.35; P.lHZ = 0.35; P.rHZ = -0.35; P.hipsY = 0.82;
    } else if (st === "hstun") {
      // Hit reaction by where the hit came from: thrown back by a vertical, twisted by a horizontal, buckled by a low.
      var kick = 1 - Math.min(1, f.st / 0.25) * 0.35;
      if (f.hitHi === "low") { P.hipsY = 0.7; P.lKX = 1.3; P.rKX = 1.0; P.lHX = -0.8; P.spX = 0.35 * kick; P.hdX = 0.3; }
      else if (f.hitKind === "v") { P.spX = -0.7 * kick; P.hdX = -0.5 * kick; P.hipsY = 0.84; P.lHX = 0.2; P.rHX = -0.6; }
      else { P.spX = -0.3 * kick; P.spY = -s * 0.9 * kick; P.spZ = s * 0.3 * kick; P.hdX = -0.2; }
      P.sX = 0.3; P.sZ = s * 0.9; P.wX = 0.3; P.wZ = -s * 0.9; P.eX = -0.3; P.weX = -0.3; speed = 32;
    } else if (st === "throwing") {
      // The throw: both hands on the other one, a spin.
      var tu = Math.min(1, f.st / (En.C.THROW_TECH || 0.4));
      P.sX = -1.5; P.eX = -0.4; P.wX = -1.5; P.weX = -0.4; P.sZ = s * 0.1; P.wZ = -s * 0.1;
      P.spY = s * lerp(0, -1.4, tu); P.spX = 0.25; P.hipsY = 0.78; P.lHX = -0.8; P.lKX = 1.0; P.rHX = 0.4; speed = 26;
    } else if (st === "grabbed") {
      P.spX = -0.35; P.hdX = -0.4; P.hipsY = 0.98; P.sX = -0.6 + Math.sin(tt * 18) * 0.5; P.wX = -0.6 - Math.sin(tt * 18) * 0.5; P.eX = -0.5; P.weX = -0.5;
      P.lHX = -0.5 + Math.sin(tt * 16) * 0.3; P.rHX = -0.1 - Math.sin(tt * 16) * 0.3; P.lKX = 0.8; P.rKX = 0.8;
    } else if (st === "crush") {
      P.spZ = Math.sin(tt * 7) * 0.25; P.spX = -0.2; P.sX = 0.1; P.sZ = s * 0.6; P.wZ = -s * 0.6; P.eX = -0.4; P.weX = -0.4;
    } else if (st === "down" || st === "rise") {
      var k = st === "down" ? Math.min(1, f.st / 0.25) : 1 - Math.min(1, f.st / En.C.DOWN_TIME * 1.8);
      P.lie = k; P.sX = -2.8; P.sZ = s * 0.5; P.wX = -2.8; P.wZ = -s * 0.5; P.eX = 0; P.weX = 0; P.lKX = 0.2; P.rKX = 0.6; speed = 14;
    } else if (st === "atk" && f.move) {
      var mv = f.move, a = f.st, p1 = mv.start, p2 = mv.start + mv.act, p3 = p2 + mv.rec, u;
      speed = 40;
      var id = mv.anim || (mv.id === "super" ? ({ reach: "dink3", power: "smash", sprint: "dink", touch: "spin", precision: "drive", pass: "drive" })[mv.sup] : mv.id);
      if (id === "low") {
        // Low: down on one knee, the paddle sweeps at the ankles.
        P.sX = -0.55; P.eX = -0.2; P.sZ = s * 0.5; P.hipsY = 0.6; P.spX = 0.55; P.hdX = -0.35;
        P.lHX = -1.2; P.lKX = 1.7; P.rHX = 0.3; P.rKX = 1.2; P.padX = -0.5;
        if (a < p1) { u = a / p1; P.spY = s * lerp(0.3, 1.15, u); }
        else if (a < p2) { u = (a - p1) / mv.act; P.spY = s * lerp(1.15, -1.0, u); }
        else { u = (a - p2) / mv.rec; P.spY = s * lerp(-1.0, 0.2, u); P.hipsY = lerp(0.6, 0.82, u); }
      } else if (id === "throw") {
        if (a < p2) { u = Math.min(1, a / p2); P.sX = lerp(-0.6, -1.6, u); P.wX = lerp(-0.4, -1.6, u); P.eX = -0.3; P.weX = -0.3; P.spX = 0.3 * u; P.hipsY = 0.8; P.lHX = -0.9; P.lKX = 0.9; }
        else { u = (a - p2) / mv.rec; P.sX = lerp(-1.6, -0.6, u); P.wX = lerp(-1.6, -0.4, u); P.spX = lerp(0.4, 0, u); P.hipsY = 0.82; }
      } else if (id === "stance") {
        // Counter stance: paddle held out, weight back, ready.
        P.sX = -1.65; P.eX = -0.25; P.sZ = s * 0.1; P.spY = s * 0.6; P.spX = -0.1; P.hipsY = 0.76; P.lHX = -0.7; P.lKX = 1.0; P.rHX = 0.4; P.rKX = 0.8; P.padX = 0.6;
      } else if (id === "lunge") {
        // A long rush: low and stretched out.
        P.sX = -1.5; P.eX = -0.2; P.sZ = s * 0.4; P.spX = lerp(0.1, 0.55, Math.min(1, a / Math.max(0.01, p2))); P.hipsY = 0.74;
        P.lHX = -1.0; P.lKX = 0.9; P.rHX = 0.8; P.rKX = 0.3;
        if (a >= p1 && a < p2) { u = (a - p1) / mv.act; P.spY = s * lerp(0.9, -1.0, u); } else if (a < p1) P.spY = s * 0.9; else P.spY = s * -0.6;
      } else if (id === "dink" || id === "dink2" || id === "dink3") {
        // Dink: a deeper wind-up and a full follow-through.
        var dir = id === "dink2" ? -1 : 1;
        P.sX = -1.45; P.eX = -0.35; P.sZ = s * 0.55;
        if (a < p1) { u = a / p1; P.spY = s * dir * lerp(0.2, 1.2, u); P.hipsY = lerp(0.84, 0.76, u); }
        else if (a < p2) { u = (a - p1) / mv.act; P.spY = s * dir * lerp(1.2, -1.15, u); P.hipsY = 0.76; P.spX = 0.15; }
        else { u = (a - p2) / mv.rec; P.spY = s * dir * lerp(-1.15, 0.3, u); P.sX = lerp(-1.45, -0.55, u); P.hipsY = lerp(0.76, 0.84, u); }
        P.lHX = -0.65; P.lKX = 0.9; P.rHX = 0.2;
        if (id === "dink3") { P.hipsY -= 0.04; P.lHX = -0.9; }
        if (mv.sup === "sprint") { P.spY = s * Math.sin(a * 40) * 0.9; P.lHX = -0.3 + Math.sin(tt * 18) * 0.6; P.rHX = -0.3 - Math.sin(tt * 18) * 0.6; }
      } else if (id === "drive") {
        if (a < p1) { u = a / p1; P.sX = lerp(-0.4, 1.15, u); P.eX = -0.4; P.spY = s * lerp(0.4, 0.9, u); P.hipsY = lerp(0.84, 0.76, u); P.spX = -0.1 * u; }
        else if (a < p2) { u = (a - p1) / mv.act; P.sX = lerp(1.15, -2.2, u); P.eX = -0.15; P.spY = s * lerp(0.9, -0.5, u); P.spX = 0.3; P.hipsY = 0.78; }
        else { u = (a - p2) / mv.rec; P.sX = lerp(-2.0, -0.6, u); P.eX = lerp(-0.2, -1.3, u); P.spY = s * lerp(-0.3, 0.3, u); }
        P.lHX = -0.7; P.rHX = 0.15; P.lKX = 0.8;
      } else if (id === "smash" || id === "pound" || id === "jump") {
        if (a < p1) { u = a / p1; P.sX = lerp(-0.6, -3.05, Math.min(1, u * 1.6)); P.eX = lerp(-1.3, -1.6, u); P.spX = lerp(0, -0.35, u); P.hipsY = 0.9 + u * 0.12; P.wX = -2.2; P.weX = -0.5; }
        else if (a < p2) { u = (a - p1) / mv.act; P.sX = lerp(-3.05, -0.5, u); P.eX = -0.1; P.spX = lerp(-0.35, 0.5, u); P.hipsY = 0.8; }
        else { u = (a - p2) / mv.rec; P.sX = lerp(-0.5, -0.6, u); P.eX = -0.4; P.spX = lerp(0.5, 0, u); P.hipsY = 0.8; }
        P.lHX = -0.6; P.rHX = 0.2; P.lKX = 0.7;
        if (id === "pound" && a >= p1) { P.hipsY = 0.6; P.spX = 0.95; P.lHX = -1.2; P.lKX = 1.6; P.rKX = 1.3; }
        if (id === "jump" && a < p2) { P.lKX = 1.4; P.rKX = 1.4; P.lHX = -1.0; P.rHX = -0.6; }
      } else if (id === "spin") {
        P.spY = a * 22; P.sX = -1.5; P.sZ = s * 1.2; P.eX = 0; P.wX = -1.5; P.wZ = -s * 1.2;
      }
    }
    if (f.ko || (m.phase === "ko" && m.roundWinner >= 0 && m.roundWinner !== f.side && m.roundHow === "time")) { P.hdX = 0.4; }
    var winPose = (m.phase === "ko" || m.phase === "over") && m.roundWinner === f.side && (m.pt > 0.8 || m.phase === "over");
    if (winPose && st !== "atk") { P.sX = -3.0; P.sZ = s * 0.2; P.eX = -0.2; P.hipsY = 0.92 + Math.abs(Math.sin(tt * 6)) * 0.08; }
    // Blend.
    var cur = md.pose || (md.pose = Object.assign({}, P)), k2 = 1 - Math.exp(-dt * speed);
    Object.keys(P).forEach(function (key) { cur[key] = lerp(cur[key], P[key], k2); });
    md.hips.position.y = cur.hipsY;
    md.spine.rotation.set(cur.spX, cur.spY, cur.spZ);
    md.head.rotation.x = cur.hdX;
    md.strong.sh.rotation.set(cur.sX, 0, cur.sZ); md.strong.el.rotation.x = cur.eX;
    md.weak.sh.rotation.set(cur.wX, 0, cur.wZ); md.weak.el.rotation.x = cur.weX;
    md.legs[0].hp.rotation.set(cur.lHX, 0, cur.lHZ); md.legs[0].kn.rotation.x = cur.lKX;
    md.legs[1].hp.rotation.set(cur.rHX, 0, cur.rHZ); md.legs[1].kn.rotation.x = cur.rKX;
    md.paddle.rotation.x = cur.padX;
    // Lying down (knocked down, knocked out): the body tips onto its back.
    md.root.rotation.x = -cur.lie * Math.PI / 2;
    md.root.position.y = cur.lie * 0.16;
    md.root.position.z = cur.lie * 0.35;
    var hop = 0;
    if (st === "atk" && f.move && f.move.jump) { var jp = clamp(f.st / (f.move.start + f.move.act), 0, 1); hop = Math.sin(jp * Math.PI) * 0.7; }
    md.holder.position.set(f.x, f.y + hop, f.z);
    // Landing squash.
    md.squash = Math.max(0, (md.squash || 0) - dt * 6);
    var sq = this.reduced ? 0 : md.squash * 0.14;
    md.root.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    md.holder.rotation.y = f.face;
    md.shadow.position.set(f.x, 0.015, f.z);
    if (md.mark) { md.mark.position.set(f.x, 0.02, f.z); md.mark.visible = !f.ringout; }
    if (md.youTag) {
      // Shown during the round intro and 2 seconds into the round, then it fades out.
      var showT = m.phase === "intro" ? 1 : m.phase === "fight" ? clamp((2 - m.pt) / 0.5, 0, 1) : 0;
      md.youTag.position.set(f.x, f.y + hop + md.height + 0.45 + Math.sin(tt * 4) * 0.04, f.z);
      md.youTag.material.opacity = showT; md.youTag.visible = showT > 0.01 && !f.ringout;
    }
    md.shadow.visible = !f.ringout;
    md.stars.visible = !!(f.ko || st === "crush");
    if (md.stars.visible) md.stars.rotation.y += dt * 5;
    md.stars.position.y = f.ko ? 0.55 : md.height + 0.1;
    var auraOn = f.meter >= En.C.METER_MAX || (this.oppInfo && this.oppInfo.boss && f.side === 1);
    md.aura.material.opacity = auraOn ? 0.45 + 0.3 * Math.sin(tt * 6) : 0;
    md.aura.scale.setScalar(1 + 0.08 * Math.sin(tt * 4));
    md.body.children[0].visible = true;
    this._trailUpdate(md, f, dt);
  };

  window.KR_FIGHT = {
    start: function (opts) { return new Fight(opts || {}); },
    load: loadThree,
    _test: { loadSave: loadSave, setThree: function (m) { T = m; }, songStep: songStep, SONGS: SONGS, ARENAS: ARENAS, ARENA_IDS: ARENA_IDS }
  };
})();
