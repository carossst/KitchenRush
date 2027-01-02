// Dink Duel, mode Simple : dessin, effets et commandes. Les règles sont dans simple-engine.js.
(function () {
  'use strict';
  var E = window.SimpleEngine, A = window.SimpleAudio, CH = window.KR_CHARACTERS;
  var $ = function (s) { return document.querySelector(s); };
  var main = $('main'), canvas = $('canvas'), c = canvas.getContext('2d');
  var alt = $('#alt'), go = $('#go'), pauseBtn = $('#pause'), soundBtn = $('#sound'), panel = $('#panel'), text = $('#text');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var game = E.create(), S = game.state;

  var INK = '#1b1440', LEMON = '#eaff51', WHITE = '#fffaf1', PINK = '#ff5c93', GOLD = '#ffd23f';
  var W = 420, H = 820, scale = 1, G = {}, bg = null;
  var mode = 'intro', clock = 0, held = null, padHint = true;
  var fx = { parts: [], shake: 0, stop: 0, flash: 0, banner: null, bubble: null, trail: [], rings: [], swingMe: 9, swingCo: 9, diveMe: 0, diveCo: 0, fly: null, dizzy: 0, jump: 0, dead: null, splashAt: null };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (l) { return l[Math.random() * l.length | 0]; };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  // Dans le Duel, la page tourne dans un cadre : le Duel envoie l'adversaire et enregistre le résultat.
  var embed = /[?&]embed=1/.test(location.search) && window.parent !== window;
  var cfg = { lang: /[?&]lang=en/.test(location.search) ? 'en' : 'fr', opponent: { name: 'Coco', pal: { hairStyle: 'curly', acc: 'glasses', jerseyA: '#ff9858', jerseyB: '#fb4079', skin: '#e2ab82' } }, me: { pal: { hairStyle: 'ponytail', acc: 'visor', capColor: '#eaff51' } } };
  var T = window.SimpleWording[cfg.lang];
  var send = function (type, data) { if (!embed) return; var m = data || {}; m.type = 'simple:' + type; window.parent.postMessage(m, '*'); };

  /* ── Mise en page et repère ── */
  function layout() {
    var vw = window.innerWidth, vh = window.innerHeight;
    H = clamp(Math.round(W * vh / vw), 720, 930);
    var cssW = Math.min(vw, vh * W / H), cssH = cssW * H / W;
    main.style.width = cssW + 'px'; main.style.height = cssH + 'px';
    scale = Math.min(2, window.devicePixelRatio || 1) * cssW / W;
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    G.farY = H * 0.315; G.netY = H * 0.475; G.nearY = H * 0.765; G.padTop = H * 0.56; G.padBot = H * 0.93;
    bg = null;
  }
  function half(z) { return z >= 0 ? lerp(148, 110, z / E.DEEP) : lerp(148, 198, -z / E.DEEP); }
  function px(x, z) { return 210 + x / E.HALF * half(z); }
  function py(z) { return z >= 0 ? lerp(G.netY, G.farY, z / E.DEEP) : lerp(G.netY, G.nearY, -z / E.DEEP); }
  // Du doigt vers le court adverse : directement sur le terrain d'en face, ou par le bas (zone du pouce).
  function fromScreen(X, Y) {
    if (Y < G.netY + 8) {
      var z = clamp((G.netY - Y) / (G.netY - G.farY) * E.DEEP, 0, E.DEEP);
      return { x: (X - 210) / half(z) * E.HALF, z: z };
    }
    var v = clamp((G.padBot - Y) / (G.padBot - G.padTop), 0, 1);
    return { x: (X - 210) / 160 * 2.85, z: 0.7 + v * 5.65 };
  }

  /* ── Formes ── */
  function oval(g, x, y, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); g.fill(); }
  function poly(g, col, pts) { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); }
  function seg(g, x, y, X, Y, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); }
  function label(str, x, y, size, col, edge, rot) {
    c.save(); c.translate(x, y); if (rot) c.rotate(rot);
    c.font = 'italic 900 ' + size + 'px "Arial Black", "Arial Rounded MT Bold", system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    var m = c.measureText(str).width; if (m > 396) c.scale(396 / m, 396 / m);
    if (edge) { c.lineWidth = edge; c.strokeStyle = INK; c.strokeText(str, 0, 0); }
    c.fillStyle = col || WHITE; c.fillText(str, 0, 0); c.restore();
  }
  function box(g, x, y, w, h, r, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }

  /* ── Décor fixe, dessiné une fois ── */
  function buildBackground() {
    bg = document.createElement('canvas'); bg.width = canvas.width; bg.height = canvas.height;
    var g = bg.getContext('2d'); g.scale(scale, scale);
    var far = G.farY, hor = far - 62;
    var sky = g.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, '#3b2a86'); sky.addColorStop(0.45, '#8a48c4'); sky.addColorStop(0.75, '#ff7a98'); sky.addColorStop(1, '#ffd184');
    g.fillStyle = sky; g.fillRect(0, 0, W, hor);
    var glow = g.createRadialGradient(210, hor - 30, 20, 210, hor - 30, 170);
    glow.addColorStop(0, '#fff1a8cc'); glow.addColorStop(1, '#fff1a800'); g.fillStyle = glow; g.fillRect(0, 0, W, hor);
    oval(g, 210, hor - 12, 58, 58, '#ffe98a');
    for (var i = 0; i < 4; i++) seg(g, 150, hor - 34 + i * 11, 270, hor - 34 + i * 11, 1.5 + i * 1.3, '#ff9a8a');
    poly(g, '#8a4a96', [[0, hor - 40], [46, hor - 66], [92, hor - 22], [150, hor], [0, hor]]);
    poly(g, '#6b3a86', [[270, hor], [330, hor - 30], [372, hor - 58], [420, hor - 36], [420, hor]]);
    var sea = g.createLinearGradient(0, hor, 0, far + 16);
    sea.addColorStop(0, '#31519f'); sea.addColorStop(1, '#14b3b4');
    g.fillStyle = sea; g.fillRect(0, hor, W, far - hor + 16);
    var sand = g.createLinearGradient(0, far, 0, H);
    sand.addColorStop(0, '#ffd9a0'); sand.addColorStop(0.55, '#f0b27a'); sand.addColorStop(1, '#8c5a7c');
    g.fillStyle = sand;
    g.beginPath(); g.moveTo(0, far - 14);
    for (var x = 0; x <= W; x += 30) g.quadraticCurveTo(x + 15, far - 14 + (x % 60 ? -6 : 7), x + 30, far - 14);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    for (var k = 0; k < 130; k++) oval(g, (k * 137) % W, far + (k * 89) % Math.max(1, H - far), 1.2, 0.8, k % 2 ? '#ffffff55' : '#8a4a6a44');
    // Le coin serviette, là où repose le pouce.
    var by = G.nearY + (H - G.nearY) * 0.5;
    g.save(); g.translate(74, by + 26); g.rotate(-0.2);
    box(g, -52, -30, 104, 60, 8, '#ff6f91'); for (var t = 0; t < 4; t++) { g.fillStyle = '#fff6d8'; g.fillRect(-40 + t * 26, -30, 10, 60); }
    g.restore();
    g.save(); g.translate(348, by + 14);
    for (var a = 0; a < 5; a++) { var an = a * Math.PI * 2 / 5 - 1.3; seg(g, 0, 0, Math.cos(an) * 20, Math.sin(an) * 20, 9, '#ff7a45'); }
    oval(g, 0, 0, 7, 7, '#ff9b5e'); g.restore();
    [[300, by + 62, 11], [152, by + 74, 8]].forEach(function (sh) { poly(g, '#ffe9d2', [[sh[0] - sh[2], sh[1]], [sh[0] - sh[2] * 0.7, sh[1] - sh[2]], [sh[0], sh[1] - sh[2] * 1.3], [sh[0] + sh[2] * 0.7, sh[1] - sh[2]], [sh[0] + sh[2], sh[1]], [sh[0], sh[1] + sh[2] * 0.5]]); seg(g, sh[0], sh[1], sh[0], sh[1] - sh[2], 1.5, '#d98d7a'); });
    // Court
    var D = E.DEEP, h = E.HALF;
    var quad = function (z1, z2, col, grow) { var gr = grow || 0; poly(g, col, [[px(-h, z1) - gr, py(z1)], [px(h, z1) + gr, py(z1)], [px(h, z2) + gr, py(z2)], [px(-h, z2) - gr, py(z2)]]); };
    poly(g, '#00000033', [[px(-h, D) - 8, py(D) - 2], [px(h, D) + 8, py(D) - 2], [px(h, -D) + 18, py(-D) + 16], [px(-h, -D) - 18, py(-D) + 16]]);
    quad(D, 0, '#1fa6b5', 9); quad(0, -D, '#1fa6b5', 14);
    quad(D, 0, '#2b7fc4'); quad(0, -D, '#2b7fc4');
    quad(2.1, 0, '#6c56c9'); quad(0, -2.1, '#6c56c9');
    for (var s = 0; s < 6; s++) quad(D - s * 2.2, D - s * 2.2 - 1.1 < -D ? -D : D - s * 2.2 - 1.1, '#ffffff0d');
    [D, 2.1, -2.1, -D].forEach(function (z) { seg(g, px(-h, z), py(z), px(h, z), py(z), z === -D ? 4 : 3, WHITE); });
    [-h, h].forEach(function (x2) { seg(g, px(x2, D), py(D), px(x2, 0), py(0), 3.5, WHITE); seg(g, px(x2, 0), py(0), px(x2, -D), py(-D), 4.5, WHITE); });
    seg(g, 210, py(D), 210, py(2.1), 3, WHITE); seg(g, 210, py(-2.1), 210, py(-D), 4, WHITE);
  }

  function palm(x, y, dir, k) {
    var sway = calm ? 0 : Math.sin(clock * 1.4 + x) * 0.05;
    c.save(); c.translate(x, y); c.scale(dir * k, k);
    poly(c, INK, [[-6, 0], [-24, 112], [-10, 112], [5, 2]]);
    for (var i = 0; i < 6; i++) {
      c.save(); c.rotate(i * 0.78 - 2.75 + sway * (1 + i % 2));
      poly(c, i % 2 ? '#1f6b63' : '#178a6e', [[0, 0], [26, -14], [54, -10], [76, 6], [82, 24], [58, 8], [40, 3], [18, 3]]); c.restore();
    }
    oval(c, -3, 5, 6, 6, '#7a3f35'); oval(c, 7, 6, 6, 6, '#8d4b38');
    c.restore();
  }
  function scenery() {
    if (!bg) buildBackground();
    // Copié pixel pour pixel : un redimensionnement à chaque image coûte cher sur certains navigateurs.
    var m = c.getTransform ? c.getTransform() : null;
    if (m) { c.setTransform(1, 0, 0, 1, Math.round(m.e), Math.round(m.f)); c.drawImage(bg, 0, 0); c.setTransform(m); }
    else c.drawImage(bg, 0, 0, W, H);
    var hor = G.farY - 62;
    for (var i = 0; i < 26; i++) {
      var x = (i * 97 + clock * (8 + i % 4 * 3)) % 460 - 20, y = hor + 5 + i * 17 % 44;
      seg(c, x, y, x + 9 + i % 12, y, 2, x > 160 && x < 260 ? '#ffd9a0aa' : '#8fe0e399');
    }
    [[60, 104, 0.9], [330, 68, 0.7]].forEach(function (cl, i) {
      var cx = (cl[0] + clock * (3 + i * 2)) % 520 - 50;
      oval(c, cx, cl[1], 34 * cl[2], 9 * cl[2], '#ffd9ee88'); oval(c, cx + 16, cl[1] - 6, 22 * cl[2], 10 * cl[2], '#ffd9ee88');
    });
    palm(30, hor - 46, 1, 0.9); palm(392, hor - 62, -1, 1);
    // Le crabe arbitre sursaute à chaque point.
    var cy = G.netY + 18 - (fx.jump > 0 ? Math.abs(Math.sin(fx.jump * 9)) * 26 : 0), cx = 22;
    for (var l = -1; l <= 1; l += 2) {
      seg(c, cx + l * 6, cy + 3, cx + l * 15, cy + 10, 3, '#c8324a');
      seg(c, cx + l * 8, cy - 1, cx + l * 15, cy - 9 - (fx.jump > 0 ? 4 : 0), 3, '#ff5a5f'); oval(c, cx + l * 16, cy - 11 - (fx.jump > 0 ? 4 : 0), 5, 4, '#ff5a5f');
      seg(c, cx + l * 4, cy - 6, cx + l * 4, cy - 13, 2, '#ff5a5f'); oval(c, cx + l * 4, cy - 14, 3, 3, WHITE); oval(c, cx + l * 4, cy - 14, 1.4, 1.4, INK);
    }
    oval(c, cx, cy, 12, 8, '#ff5a5f');
  }
  function net() {
    var y = py(0), l = px(-E.HALF, 0) - 10, r = px(E.HALF, 0) + 10, hh = 30;
    c.fillStyle = '#1b144055'; c.fillRect(l, y - hh, r - l, hh);
    for (var x = l + 6; x < r; x += 9) seg(c, x, y - hh, x, y - 2, 0.8, '#ffffff40');
    for (var yy = y - hh + 8; yy < y; yy += 8) seg(c, l, yy, r, yy, 0.8, '#ffffff40');
    seg(c, l, y - hh, r, y - hh, 5.5, WHITE);
    [l, r].forEach(function (x2) { seg(c, x2, y - hh - 5, x2, y + 4, 7, INK); oval(c, x2, y - hh - 6, 5, 5, GOLD); });
  }

  /* ── Effets ── */
  function burst(x, y, n, cols, speed, up, size) {
    if (calm) n = Math.ceil(n / 5);
    for (var i = 0; i < n && fx.parts.length < 170; i++) {
      var a = rand(0, Math.PI * 2), v = rand(0.3, 1) * speed;
      fx.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), t: rand(0.35, 0.8), col: pick(cols), s: rand(2, size || 6), g: 700 });
    }
  }
  function banner(str, col, size, y) { fx.banner = { str: str, col: col, size: size || 40, t: 0, y: y || H * 0.158 }; $('#live').textContent = str + ' ' + S.me + ' à ' + S.foe; }
  function bubble(key, dur) { fx.bubble = { str: pick(T[key]), t: dur || 1.5 }; }
  function shake(v) { if (!calm) fx.shake = Math.max(fx.shake, v); }
  function buzz(ms) { if (!calm && navigator.vibrate) navigator.vibrate(ms); }
  function ballScreen() {
    var b = S.ball, t = clamp(b.t / b.T, 0, 1.25);
    var x = lerp(b.from.x, b.to.x, t), z = lerp(b.from.z, b.to.z, t);
    var h = Math.max(0, lerp(0.9, b.fault === 'net' ? 0.2 : 0.5, t) + b.peak * 4 * t * (1 - t));
    var k = half(z) / 148;
    return { x: px(x, z), y: py(z) - h * 40 * k, gy: py(z), k: k, z: z };
  }

  function handle() {
    var ev = S.events; if (!ev.length) return;
    for (var i = 0; i < ev.length; i++) react(ev[i]);
    ev.length = 0;
  }
  function react(e) {
    var X, Y;
    if (e.type === 'serve') { fx.dead = null; fx.fly = null; fx.trail = []; fx.diveMe = fx.diveCo = 0; }
    if (e.type === 'hit') {
      var mine = e.by === 'me';
      X = px(e.x, e.z); Y = py(e.z) - (mine ? 48 : 36);
      if (mine) fx.swingMe = 0; else fx.swingCo = 0;
      fx.trail = [];
      if (e.kind === 'smash') {
        A.play('smash'); fx.stop = calm ? 0 : 0.11; shake(14); fx.flash = 0.5; buzz(45);
        burst(X, Y, 42, [WHITE, GOLD, '#ff804f'], 380, 90, 8);
        banner(T.smash, GOLD, 46);
      } else {
        A.play('hit', e.rally, mine);
        if (e.kind === 'drop') A.play('drop'); if (e.kind === 'lob' || e.kind === 'float') A.play('lob');
        if (e.fire) A.play('whoosh');
        fx.stop = calm ? 0 : 0.028; shake(e.fire ? 5 : 2); if (mine) buzz(8);
        burst(X, Y, 9, [WHITE, LEMON], 190, 40, 5);
      }
      fx.rings.push({ x: X, y: Y, t: 0, col: mine ? LEMON : PINK });
      if (e.kind === 'float' && !mine) banner(T.gift, LEMON, 30);
    }
    if (e.type === 'dive') {
      var me = e.who === 'me';
      if (me) fx.diveMe = 0.55; else fx.diveCo = 0.55;
      A.play('dive'); burst(px(e.x, e.z), py(e.z) + (me ? 6 : 2), 20, ['#ffe0ad', '#f0b27a', WHITE], 190, 90, 6);
    }
    if (e.type === 'fire') { banner(T.fire, '#ff8a3d', 34); A.play('fire'); shake(6); }
    if (e.type === 'giant') { banner(T.giant, GOLD, 27); A.play('fire'); fx.jump = 1; }
    if (e.type === 'feint') { banner(T.feint, PINK, 36); bubble('feintLine', 1.1); fx.dizzy = 0.9; }
    if (e.type === 'read') { bubble('read', 1.1); A.play('taunt'); }
    if (e.type === 'point') {
      var won = e.winner === 'me', how = e.how, b = S.ball;
      X = px(clamp(e.x, -4, 4), clamp(e.z, -7.5, 7.5)); Y = py(clamp(e.z, -7.5, 7.5));
      var words = won
        ? { smash: T.wonSmash, plouf: T.wonPlouf, winner: T.wonWinner, out: T.wonOut, net: T.wonNet }
        : { out: T.lostOut, net: T.lostNet, ace: T.lostAce, smash: T.lostSmash };
      banner(words[how] || (won ? T.wonPoint : T.lostPoint), won ? LEMON : PINK, 42);
      fx.jump = 0.9; shake(won ? 9 : 5); buzz(won ? [30, 40, 30] : 60);
      var v = ballScreen();
      fx.dead = { x: v.x, y: v.gy - (how === 'out' || how === 'net' ? 4 : 10), gy: Math.max(v.gy, G.farY), vx: (b.to.x - b.from.x) * 26, vy: -200, k: v.k, giant: b.giant };
      burst(X, Y, 16, ['#ffe0ad', WHITE], 170, 100, 5);
      if (how === 'plouf') {
        fx.fly = { t: 0, x: px(S.coco.x, S.coco.z), y: py(S.coco.z), side: S.coco.x >= 0 ? 1 : -1, done: false };
        A.play('dive');
      }
      if (won) { A.play('cheer'); if (how !== 'plouf') bubble(e.mood === 'angry' && e.moodChanged ? 'angry' : 'cocoLoses'); }
      else { A.play('ooh'); A.play('taunt'); bubble(e.mood === 'cocky' && e.moodChanged ? 'cocky' : 'cocoWins'); }
    }
    if (e.type === 'over') finish(e.winner === 'me');
  }

  /* ── Menus ── */
  function show(m, button, html, other) {
    mode = m; panel.hidden = false; go.textContent = button; text.innerHTML = html;
    alt.hidden = !(embed && other); alt.textContent = other || '';
    pauseBtn.hidden = true; held = null;
    go.focus({ preventScroll: true });
  }
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (ch) { return '&#' + ch.charCodeAt(0) + ';'; }); };
  function finish(won) {
    A.play(won ? 'win' : 'lose');
    fx.bubble = null;
    var line = pick(won ? T.endWon : T.endLost);
    var body = esc(cfg.opponent.name) + ' : « ' + line + ' »<br>' + T.stats.replace('{l}', S.longest).replace('{s}', S.smashes).replace('{f}', S.feints);
    show('over', T.again, body, T.menu);
    over.body = body; over.won = won; over.t = 0;
    $('#live').textContent = (won ? T.won : T.lost) + ' ' + S.me + ' - ' + S.foe;
    send('over', { me: S.me, foe: S.foe, longest: S.longest });
    // Un doigt encore en mouvement ne doit pas relancer avant que tu aies vu la chute.
    go.style.pointerEvents = 'none'; setTimeout(function () { go.style.pointerEvents = ''; }, 500);
  }
  var over = { won: false, t: 0 };
  function play() {
    A.unlock(); A.play('click');
    if (mode === 'pause') { mode = 'play'; panel.hidden = true; pauseBtn.hidden = false; return; }
    // Dans le Duel, la suite (revanche ou adversaire suivant) est décidée par le Duel.
    if (embed && mode === 'over') { send('again'); return; }
    startMatch();
  }
  function startMatch() {
    mode = 'play'; panel.hidden = true; pauseBtn.hidden = false;
    fx.parts = []; fx.banner = null; fx.fly = null; fx.dead = null; fx.trail = []; fx.rings = [];
    game.start(); bubble('start', 1.7); handle();
  }
  function pause() { if (mode === 'play') show('pause', T.resume, T.pause, T.quit); else if (mode === 'pause') play(); }
  alt.addEventListener('click', function () { send(mode === 'over' ? 'menu' : 'quit'); });
  go.addEventListener('click', play);
  pauseBtn.addEventListener('click', pause);
  soundBtn.addEventListener('click', function () { var on = A.toggle(); soundBtn.textContent = on ? '\uD83D\uDD0A' : '\uD83D\uDD07'; soundBtn.setAttribute('aria-pressed', on); A.play('click'); send('sound', { on: on }); });
  soundBtn.textContent = A.on ? '\uD83D\uDD0A' : '\uD83D\uDD07'; soundBtn.setAttribute('aria-pressed', A.on);

  /* ── Commandes : un seul doigt ── */
  function point(e) { var r = canvas.getBoundingClientRect(); return { X: (e.clientX - r.left) / r.width * W, Y: (e.clientY - r.top) / r.height * H }; }
  function steer() { if (held && mode === 'play') { var a = fromScreen(held.X, held.Y); game.aim(a.x, a.z); if (S.aim) padHint = false; } }
  canvas.addEventListener('pointerup', function () { A.unlock(); });
  canvas.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); A.unlock(); held = point(e); if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); steer(); });
  canvas.addEventListener('pointermove', function (e) { if (held) { held = point(e); steer(); } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { canvas.addEventListener(n, function () { held = null; }); });
  document.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (e.key === 'Escape' || e.key === 'p') return pause();
    // Entrée sur un bouton déjà sélectionné ne doit faire que ce que dit le bouton.
    if (e.key === 'Enter' && mode !== 'play' && (!document.activeElement || document.activeElement === document.body)) { e.preventDefault(); return play(); }
    var cur = S.aim || { x: 0, z: 4.2 }, k = e.key;
    if (mode !== 'play' || k.indexOf('Arrow') !== 0) return;
    e.preventDefault();
    game.aim(k === 'ArrowLeft' ? -2.3 : k === 'ArrowRight' ? 2.3 : cur.x, k === 'ArrowUp' ? 5.8 : k === 'ArrowDown' ? 1.3 : cur.z);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && mode === 'play') pause(); });
  window.addEventListener('resize', layout);

  /* ── Personnages ── */
  function athlete(human, x, y, s, o) {
    var p = human ? S.player : S.coco, v = Math.hypot(p.vx, p.vz);
    var swing = human ? fx.swingMe : fx.swingCo, dive = human ? fx.diveMe : fx.diveCo;
    var ballX = S.ball ? (S.ball.by === (human ? 'coco' : 'me') ? S.ball.to.x : p.x) : 0;
    var state = o && o.state ? o.state : swing < 0.26 ? 'swing' : v > 1.2 ? (p.vx < -0.8 ? 'runLeft' : p.vx > 0.8 ? 'runRight' : 'running') : 'ready';
    c.save(); c.translate(x, y);
    if (dive > 0 && !calm) { var d = Math.sin((1 - dive / 0.55) * Math.PI), dir = ballX >= p.x ? 1 : -1; c.translate(dir * 14 * d, -4 * d); c.rotate(dir * 1.15 * d); }
    if (o && o.rot) c.rotate(o.rot);
    CH.draw(c, {
      x: 0, y: -23 * s, now: calm ? 0 : clock * 1000, scale: s, state: state, side: ballX >= p.x ? 1 : -1, swingT: swing / 0.26,
      facing: human ? 'back' : 'front', role: human ? 'player' : 'opponent', lookX: S.ball && !human ? clamp((S.ball.to.x - p.x) / 3, -1, 1) : 0,
      aura: human ? (S.ball && S.ball.kind === 'float' && S.ball.by === 'coco' && S.phase === 'rally' ? '255,210,63' : '') : (S.mood === 'angry' ? '255,70,70' : ''),
      palette: human ? cfg.me.pal : cfg.opponent.pal
    });
    c.restore();
  }
  function cocoDraw() {
    var p = S.coco, x = px(p.x, p.z), y = py(p.z), s = 1.95 * half(p.z) / 148;
    var f = fx.fly;
    if (f) {
      if (f.done) return;
      var t = f.t / 0.75, sx = lerp(f.x, f.x + f.side * 74, t), sy = lerp(f.y, G.farY - 34, t) - Math.sin(t * Math.PI) * 150;
      athlete(false, clamp(sx, 40, 380), sy, s * (1 - t * 0.5), { state: 'cheer', rot: calm ? 0 : f.side * t * 9 });
      return;
    }
    var st = null;
    if (S.phase === 'point') st = S.winner === 'coco' ? 'cheer' : 'slump';
    athlete(false, x, y, s, st ? { state: st, rot: st === 'cheer' && S.mood === 'cocky' && !calm ? Math.sin(clock * 9) * 0.25 : 0 } : null);
    var headY = y - 64 * s;
    if (p.breath < 0.55 && S.phase === 'rally') {
      for (var i = 0; i < 3; i++) { var k = (clock * 1.8 + i / 3) % 1; oval(c, x + (i - 1) * 24 + (i - 1) * k * 12, headY + 16 + k * 26, 2.6, 4, 'rgba(160,230,255,' + (1 - k) + ')'); }
    }
    if (fx.dizzy > 0) for (var j = 0; j < 3; j++) { var a = clock * 7 + j * 2.1; label('★', x + Math.cos(a) * 22, headY + Math.sin(a) * 7, 16, GOLD, 4); }
    if (S.mood === 'angry') label('≠', x + 24, headY + 4, 20, '#ff4d5e', 5, 0.5);
  }
  function meDraw() {
    var p = S.player, x = px(p.x, p.z), y = py(p.z), s = 1.9 * half(p.z) / 148;
    var st = S.phase === 'point' ? (S.winner === 'me' ? 'cheer' : 'slump') : null;
    athlete(true, x, y, s, st ? { state: st } : null);
  }

  /* ── Balle et cible ── */
  function ball(x, y, r, spin) {
    oval(c, x, y, r + 2.2, r + 2.2, INK); oval(c, x, y, r, r, LEMON);
    oval(c, x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.28, '#ffffffaa');
    for (var i = 0; i < 4; i++) { var a = spin + i * Math.PI / 2; oval(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.14, r * 0.14, '#6b8726'); }
  }
  function ballDraw() {
    var d = fx.dead;
    if (S.phase === 'point' || mode === 'over') {
      if (d && !(fx.fly && !fx.fly.done)) { oval(c, d.x, d.gy, 8 * d.k, 3 * d.k, '#00000044'); ball(d.x, d.y, (d.giant ? 17 : 8.5) * d.k, clock * 6); }
      return;
    }
    if (!S.ball) return;
    var b = S.ball, v = ballScreen(), hot = b.fire, smash = b.kind === 'smash';
    var r = (b.giant ? 19 : 8.5) * v.k * (smash ? 1.35 : 1);
    oval(c, v.x, v.gy, r * 1.15, r * 0.42, '#0000004d');
    fx.trail.push({ x: v.x, y: v.y }); if (fx.trail.length > (smash ? 16 : hot ? 13 : 8)) fx.trail.shift();
    if (!calm) for (var i = 1; i < fx.trail.length; i++) {
      var k = i / fx.trail.length;
      seg(c, fx.trail[i - 1].x, fx.trail[i - 1].y, fx.trail[i].x, fx.trail[i].y, r * 1.7 * k,
        smash ? 'rgba(255,128,60,' + k * 0.75 + ')' : hot ? 'rgba(255,90,40,' + k * 0.65 + ')' : 'rgba(255,255,220,' + k * 0.4 + ')');
    }
    if ((hot || smash) && !calm && fx.parts.length < 150) fx.parts.push({ x: v.x + rand(-r, r), y: v.y + rand(-r, r), vx: rand(-25, 25), vy: rand(-70, -10), t: 0.35, col: pick(['#ff5a2a', '#ff9d2e', GOLD]), s: rand(3, 8), g: -60 });
    ball(v.x, v.y, r, clock * 12);
  }
  // Le texte au-dessus de la cible, dessiné après les joueurs et le filet : une cible au fond passe derrière l'adversaire.
  var tag = null;
  function aimTag() { if (tag) label(tag.str, tag.x, tag.y, tag.size, tag.col, 5); }
  function reticle() {
    if (mode !== 'play' || S.phase !== 'rally') return;
    var b = S.ball, gold = b.by === 'coco' && b.kind === 'float';
    // Sur une balle offerte, un anneau doré appelle le smash.
    if (b.by === 'coco') {
      var k = clamp(1 - b.t / b.T, 0, 1), bx = px(b.to.x, b.to.z), by = py(b.to.z);
      c.strokeStyle = gold ? GOLD : '#ffffff99'; c.lineWidth = gold ? 4 : 2;
      c.beginPath(); c.ellipse(bx, by, 17 + k * 40, (17 + k * 40) * 0.34, 0, 0, Math.PI * 2); c.stroke();
    }
    var a = S.aim; if (!a) return;
    var sig = game.scatter(b.by === 'coco' ? game.stretchNow() : 0);
    var x = px(a.x, a.z), y = py(a.z), rx = Math.max(13, sig * 2 * half(a.z) / E.HALF), ry = Math.max(6, rx * 0.42);
    var col = gold ? GOLD : sig > 0.34 ? '#ff6b6b' : LEMON;
    var from = b.by === 'coco' ? { x: px(S.player.x, S.player.z), y: py(S.player.z) - 40 } : null;
    if (from) for (var i = 1; i < 14; i++) { var t = i / 14; oval(c, lerp(from.x, x, t), lerp(from.y, y, t) - Math.sin(t * Math.PI) * 50, 2.4, 2.4, 'rgba(234,255,81,' + (0.25 + t * 0.55) + ')'); }
    c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 3; c.strokeStyle = col; c.stroke();
    oval(c, x, y, 4.5, 2.6, col);
    // Le nom du coup qui part : amorti, drive ou lob, selon la profondeur visée.
    var tx = clamp(x, 70, 350);
    if (gold) tag = { str: T.smashCue, x: tx, y: y - ry - 14, size: 18, col: GOLD };
    else {
      var name = T.shots[E.shotAt(a.z)], risky = sig > 0.34;
      tag = { str: risky ? name + ' \u00b7 ' + T.risky : name, x: tx, y: y - ry - 13, size: risky ? 14 : 17, col: risky ? '#ff8080' : WHITE };
    }
  }

  /* ── Affichage ── */
  function hud() {
    var y = 14 + (window.innerWidth < 500 ? 6 : 0);
    box(c, 10, y, 262, 50, 20, '#1b1440e6');
    label(T.you, 40, y + 17, 15, LEMON);
    var name = cfg.opponent.name.toUpperCase().split(' ').pop(); label(name.slice(0, 9), 232, y + 17, name.length > 6 ? 12 : 15, '#ff92b4');
    for (var i = 0; i < E.TARGET; i++) {
      oval(c, 26 + i * 16, y + 36, 6, 6, i < S.me ? LEMON : '#ffffff2e');
      oval(c, 256 - i * 16, y + 36, 6, 6, i < S.foe ? PINK : '#ffffff2e');
    }
    if (S.rally > 1) { label(String(S.rally), 141, y + 21, S.rally >= 7 ? 28 : 23, S.rally >= 7 ? '#ff9d4a' : WHITE); label(S.rally >= 7 ? T.hot : T.rally, 141, y + 40, 9, '#c9b8ff'); }
  }
  function speech() {
    var b = fx.bubble; if (!b || fx.fly && !fx.fly.done) return;
    var p = S.coco, x = clamp(px(p.x, p.z), 100, 320), y = py(p.z) - 64 * 1.95 * half(p.z) / 148 - 24;
    c.font = '800 15px system-ui, sans-serif'; var w = c.measureText(b.str).width + 24;
    x = clamp(x, w / 2 + 6, W - w / 2 - 6);
    box(c, x - w / 2, y - 16, w, 31, 13, WHITE); poly(c, WHITE, [[x - 7, y + 13], [x + 7, y + 13], [x, y + 23]]);
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.str, x, y);
  }
  function padGuide() {
    if (mode !== 'play' || !padHint || held) return;
    var y = H * 0.885, x = 210 + Math.sin(clock * 2.4) * 110;
    box(c, 45, H * 0.835, 330, H * 0.11, 26, '#1b144066');
    label(T.hint, 210, H * 0.855, 16, WHITE, 5);
    oval(c, x, y + 8, 17, 17, '#ffffff55'); oval(c, x, y + 8, 10, 10, WHITE);
  }
  function introDemo() {
    var t = clock * 1.3, a = { x: Math.sin(t) * 2.2, z: 3.6 + Math.cos(t * 1.7) * 2 };
    var x = px(a.x, a.z), y = py(a.z);
    c.lineWidth = 3; c.strokeStyle = LEMON; c.beginPath(); c.ellipse(x, y, 18, 8, 0, 0, Math.PI * 2); c.stroke();
    label('DINK DUEL', 210, H * 0.062, 24, WHITE, 7);
    label(T.mode, 210, H * 0.148, 60, LEMON, 11, -0.04);
    ball(318, H * 0.215 + Math.sin(clock * 3) * 8, 17, clock * 2);
  }

  function draw() {
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.save();
    if (fx.shake > 0.3) c.translate(rand(-fx.shake, fx.shake) * 0.6, rand(-fx.shake, fx.shake) * 0.6);
    scenery();
    tag = null;
    if (mode === 'intro') introDemo(); else reticle();
    cocoDraw();
    if (S.ball && S.phase === 'rally' && ballScreen().z > 0) { ballDraw(); net(); meDraw(); }
    else { net(); meDraw(); if (mode !== 'intro') ballDraw(); }
    fx.rings.forEach(function (r) { c.strokeStyle = r.col; c.globalAlpha = Math.max(0, 1 - r.t / 0.28); c.lineWidth = 4; c.beginPath(); c.arc(r.x, r.y, 8 + r.t * 150, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; });
    fx.parts.forEach(function (p) { oval(c, p.x, p.y, p.s / 2, p.s / 2, p.col); });
    aimTag();
    c.restore();
    if (fx.flash > 0) { c.fillStyle = 'rgba(255,250,220,' + Math.min(0.55, fx.flash) + ')'; c.fillRect(0, 0, W, H); }
    if (mode !== 'intro') hud();
    speech();
    var b = fx.banner;
    if (b) {
      var pop = b.t < 0.16 ? 0.5 + b.t / 0.16 * 0.65 : Math.max(1, 1.15 - (b.t - 0.16));
      label(b.str, 210, b.y, b.size * pop, b.col, 9, -0.05);
    }
    padGuide();
    if (mode === 'pause' || mode === 'over') {
      c.fillStyle = 'rgba(20,14,48,0.55)'; c.fillRect(0, 0, W, H);
      if (mode === 'pause') label(T.paused, 210, H * 0.34, 46, LEMON, 9);
      else {
        label(over.won ? T.won : T.lost, 210, H * 0.17, 58, over.won ? LEMON : PINK, 11, -0.05);
        label(S.me + ' – ' + S.foe, 210, H * 0.26, 44, WHITE, 8);
        athlete(false, 210, H * 0.62, H * 0.33 / 75, { state: over.won ? 'slump' : 'cheer', rot: !over.won && !calm ? Math.sin(clock * 7) * 0.18 : 0 });
      }
    }
  }

  function update(dt) {
    clock += dt;
    if (mode === 'play') {
      if (held && !S.aim && S.phase === 'rally' && S.ball.by === 'coco') steer();
      if (fx.stop > 0) fx.stop -= dt; else game.step(dt);
      handle();
    }
    if (mode === 'pause') return;
    over.t += dt;
    fx.swingMe += dt; fx.swingCo += dt; fx.diveMe = Math.max(0, fx.diveMe - dt); fx.diveCo = Math.max(0, fx.diveCo - dt);
    fx.shake *= Math.pow(0.002, dt); fx.flash -= dt * 2.6; fx.dizzy -= dt; fx.jump -= dt;
    if (fx.banner && (fx.banner.t += dt) > 1.05 && mode === 'play') fx.banner = null;
    if (mode === 'over') fx.banner = null;
    if (fx.bubble && (fx.bubble.t -= dt) <= 0) fx.bubble = null;
    fx.rings = fx.rings.filter(function (r) { return (r.t += dt) < 0.28; });
    fx.parts = fx.parts.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; return (p.t -= dt) > 0; });
    var d = fx.dead;
    if (d) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 800 * dt; if (d.y > d.gy) { d.y = d.gy; d.vy *= -0.55; d.vx *= 0.7; } }
    var f = fx.fly;
    if (f && !f.done && (f.t += dt) >= 0.75) {
      f.done = true; f.t = 0.75;
      var sx = clamp(f.x + f.side * 74, 40, 380), sy = G.farY - 30;
      A.play('splash'); shake(10);
      burst(sx, sy, 60, ['#bff6ff', WHITE, '#4fd8ff'], 250, 230, 9);
      bubble('plouf', 1.1);
    }
  }

  var prev = null;
  function frame(now) {
    var dt = prev === null ? 0 : Math.min(0.05, (now - prev) / 1000);
    prev = now;
    update(dt); draw();
    window.requestAnimationFrame(frame);
  }
  function words() {
    T = window.SimpleWording[cfg.lang === 'en' ? 'en' : 'fr'];
    document.documentElement.lang = cfg.lang;
    if (mode === 'intro') { go.textContent = T.play; text.innerHTML = T.intro.replace('{n}', E.TARGET); }
  }
  window.addEventListener('message', function (e) {
    if (!embed || e.source !== window.parent || !e.data) return;
    var m = e.data;
    if (m.type === 'simple:config') {
      cfg.lang = m.lang; cfg.opponent = m.opponent; cfg.me = m.me;
      game.setSkill(m.skill); A.set(m.sound); soundBtn.textContent = A.on ? '\uD83D\uDD0A' : '\uD83D\uDD07'; soundBtn.setAttribute('aria-pressed', A.on);
      words(); startMatch(); try { window.focus(); } catch (err) {}
    }
    // Le Duel a enregistré le match : jetons gagnés et libellé du bouton principal.
    if (m.type === 'simple:result' && mode === 'over') {
      go.textContent = m.primary;
      text.innerHTML = over.body + (m.earned ? '<br>' + esc(m.earned) : '');
    }
  });
  layout();
  words();
  if (embed) { panel.hidden = true; send('ready'); } else go.focus({ preventScroll: true });
  window.requestAnimationFrame(frame);
  window.__simple = { game: game, fx: fx, layout: layout, mode: function () { return mode; }, fromScreen: fromScreen };
})();
