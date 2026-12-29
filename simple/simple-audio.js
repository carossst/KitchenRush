// Dink Duel, mode Simple : bruitages synthétisés (aucun fichier son).
(function () {
  'use strict';
  var ctx = null, out = null, noise = null, on = true;
  try { on = localStorage.getItem('kr_simple_sound') !== 'off'; } catch (e) {}

  function unlock() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!on || !AC) return;
    if (!ctx) {
      ctx = new AC();
      out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noise.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
  }
  // Une note qui glisse de f0 à f1.
  function tone(f0, f1, dur, vol, type, delay) {
    if (!on || !ctx) return;
    var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  // Un souffle filtré : claquement, eau, foule.
  function hiss(f0, f1, dur, vol, q, delay, attack) {
    if (!on || !ctx) return;
    var t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true;
    f.type = 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + (attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.02);
  }

  var SFX = {
    // La note monte avec l'échange : on entend la tension.
    hit: function (rally, mine) {
      var f = (mine ? 330 : 270) * Math.pow(1.065, Math.min(14, rally)) * (0.97 + Math.random() * 0.06);
      tone(f * 2, f, 0.09, 0.32, 'triangle');
      hiss(2600, 1500, 0.04, 0.35, 1.2);
    },
    drop: function () { tone(700, 260, 0.14, 0.22, 'sine'); },
    lob: function () { tone(240, 520, 0.22, 0.2, 'sine'); hiss(500, 1500, 0.25, 0.1, 2, 0, 0.08); },
    smash: function () { tone(190, 38, 0.45, 0.8, 'sine'); hiss(3500, 300, 0.3, 0.7, 0.8); tone(900, 200, 0.12, 0.25, 'square'); },
    whoosh: function () { hiss(300, 2600, 0.35, 0.35, 3, 0, 0.12); },
    dive: function () { tone(1100, 500, 0.16, 0.12, 'square'); hiss(900, 200, 0.22, 0.3, 0.8); },
    splash: function () { hiss(1800, 250, 0.7, 0.7, 0.6); tone(300, 60, 0.3, 0.4); [0.25, 0.34, 0.47].forEach(function (d, i) { tone(380 + i * 90, 900 + i * 120, 0.08, 0.14, 'sine', d); }); },
    cheer: function () { hiss(700, 1100, 0.9, 0.3, 0.7, 0, 0.25); [523, 659, 784].forEach(function (f, i) { tone(f, f, 0.14, 0.18, 'triangle', i * 0.08); }); },
    ooh: function () { hiss(600, 320, 0.7, 0.3, 2.5, 0, 0.2); tone(330, 180, 0.4, 0.12, 'sawtooth'); },
    taunt: function () { tone(520, 520, 0.09, 0.12, 'square'); tone(415, 415, 0.16, 0.12, 'square', 0.11); },
    fire: function () { hiss(200, 1800, 0.6, 0.45, 1.5, 0, 0.2); tone(110, 440, 0.5, 0.18, 'sawtooth'); },
    win: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, f, 0.2, 0.25, 'triangle', i * 0.12); }); hiss(800, 1200, 1.4, 0.3, 0.6, 0, 0.4); },
    lose: function () { [392, 370, 349, 262].forEach(function (f, i) { tone(f, f * (i === 3 ? 0.8 : 0.98), i === 3 ? 0.6 : 0.22, 0.2, 'sawtooth', i * 0.22); }); },
    click: function () { tone(600, 900, 0.07, 0.15, 'triangle'); }
  };

  window.SimpleAudio = {
    unlock: unlock,
    play: function (name, a, b) { if (on && ctx && SFX[name]) SFX[name](a, b); },
    get on() { return on; },
    set: function (value) { on = !!value; },
    toggle: function () {
      on = !on;
      try { localStorage.setItem('kr_simple_sound', on ? 'on' : 'off'); } catch (e) {}
      if (on) unlock();
      return on;
    }
  };
})();
