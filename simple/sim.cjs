// Simule des profils de joueurs sur simple-engine.js. Usage : [SKILL=0.25] node simple/sim.cjs [matchs] [detail]
const E = require('./simple-engine.js');
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Un profil renvoie une cible à chaque balle qui arrive. "when" = temps restant avant le contact.
function profile(cfg) {
  return (rnd) => {
    let ball = null, plan = null, alt = 1, done = false, flicked = false;
    return (S, game) => {
      const b = S.ball;
      if (S.phase !== 'rally' || !b || b.by !== 'coco') return;
      if (b !== ball) { ball = b; done = false; flicked = false; plan = null; alt = -alt; }
      const rem = b.T - b.t;
      if (!done && b.t >= cfg.delay) {
        plan = cfg.pick(S, rnd, alt);
        if (plan && rnd() < (cfg.miss || 0)) plan = null;
        if (plan) {
          const n = cfg.noise || 0;
          if (cfg.feint && rem > 0.34 && rnd() < cfg.feint) { game.aim(-plan.x, plan.z); }
          else { game.aim(plan.x + (rnd() - .5) * n, plan.z + (rnd() - .5) * n); flicked = true; }
        }
        done = true;
      }
      if (done && plan && !flicked && rem < 0.22) { game.aim(plan.x, plan.z); flicked = true; }
    };
  };
}
// Lit la position de Coco : côté libre, et profondeur opposée à la sienne.
const openSide = (S, rnd, x) => {
  const c = S.coco, lean = c.x + c.vx * 0.25;
  return { x: (lean > 0.15 ? -1 : lean < -0.15 ? 1 : rnd() < .5 ? -1 : 1) * x, z: c.z > 3.9 ? (rnd() < .5 ? 1.3 : 5.6) : 5.8 };
};
const PROFILES = {
  'aucune touche': profile({ delay: 0.3, pick: () => null }),
  'toujours à gauche': profile({ delay: 0.3, pick: () => ({ x: -2.5, z: 4.5 }) }),
  'toujours à droite, court': profile({ delay: 0.3, pick: () => ({ x: 2.5, z: 1.2 }) }),
  'alterne gauche/droite': profile({ delay: 0.3, pick: (S, r, alt) => ({ x: 2.5 * alt, z: 4.5 }) }),
  'alterne court/long': profile({ delay: 0.3, pick: (S, r, alt) => ({ x: 2.3 * alt, z: alt > 0 ? 1.2 : 6 }) }),
  'les quatre coins au hasard': profile({ delay: 0.35, pick: (S, r) => ({ x: r() < .5 ? -2.5 : 2.5, z: r() < .5 ? 1.3 : 5.8 }) }),
  'que des amortis': profile({ delay: 0.3, pick: (S, r) => ({ x: r() < .5 ? -2.5 : 2.5, z: 1.2 }) }),
  'que des drives': profile({ delay: 0.3, pick: (S, r) => ({ x: r() < .5 ? -2.5 : 2.5, z: 4.5 }) }),
  'que des lobs': profile({ delay: 0.3, pick: (S, r) => ({ x: r() < .5 ? -2.5 : 2.5, z: 6 }) }),
  'touche n\'importe où': profile({ delay: 0.4, pick: (S, r) => ({ x: (r() - .5) * 5.6, z: .8 + r() * 5.4 }) }),
  'débutant qui regarde Coco': profile({ delay: 0.65, miss: 0.15, noise: 1.2, pick: (S, r) => openSide(S, r, 1.8) }),
  'joueur qui regarde Coco': profile({ delay: 0.45, noise: 0.5, pick: (S, r) => openSide(S, r, 2.3) }),
  'expert avec feintes': profile({ delay: 0.3, noise: 0.2, feint: 0.6, pick: (S, r) => openSide(S, r, 2.4) }),
  'gigote sans regarder': () => { let i = 0; return (S, game) => { if (S.phase === 'rally') game.aim((i++ / 3 | 0) % 2 ? 2.5 : -2.5, 4.5); }; }
};

function match(make, seed, tune) {
  const rnd = mulberry(seed), game = E.create({ rng: mulberry(seed * 7 + 1), tune, skill: process.env.SKILL ? +process.env.SKILL : undefined }), bot = make(rnd), S = game.state;
  const out = { how: {}, rallies: [], feints: 0, smashes: 0, comeback: false };
  game.start(); let worst = 0;
  for (let i = 0; i < 60 * 150 && S.phase !== 'over'; i++) {
    bot(S, game); game.step(1 / 60);
    for (const e of S.events) if (e.type === 'point') { out.rallies.push(S.rally); const k = e.winner + ':' + e.how; out.how[k] = (out.how[k] || 0) + 1; worst = Math.max(worst, S.foe - S.me); }
    S.events.length = 0;
  }
  return { ...out, win: S.me > S.foe, time: S.time, me: S.me, foe: S.foe, feints: S.feints, smashes: S.smashes, over: S.phase === 'over', comeback: S.me > S.foe && worst >= 2 };
}
function run(name, N, tune, seed0 = 1000) {
  const R = []; for (let i = 0; i < N; i++) R.push(match(PROFILES[name], seed0 + i, tune));
  const avg = f => R.reduce((a, r) => a + f(r), 0) / N, ral = R.flatMap(r => r.rallies).sort((a, b) => a - b);
  const times = R.map(r => r.time).sort((a, b) => a - b), how = {};
  R.forEach(r => Object.entries(r.how).forEach(([k, v]) => how[k] = (how[k] || 0) + v));
  return { name, win: avg(r => r.win), me: avg(r => r.me), foe: avg(r => r.foe), t50: times[N >> 1], t90: times[N * 9 / 10 | 0], ral50: ral[ral.length >> 1], ral90: ral[ral.length * 9 / 10 | 0], feint: avg(r => r.feints), smash: avg(r => r.smashes), comeback: avg(r => r.comeback), stuck: R.filter(r => !r.over).length, how };
}
if (require.main !== module) { module.exports = { run, PROFILES }; return; }
const N = +process.argv[2] || 300;
for (const name of Object.keys(PROFILES)) {
  const r = run(name, N);
  console.log(name.padEnd(28), `victoires ${(100 * r.win).toFixed(0).padStart(3)}%  ${r.me.toFixed(1)}-${r.foe.toFixed(1)}  durée ${r.t50.toFixed(0)}s (90%: ${r.t90.toFixed(0)}s)  échange ${r.ral50}/${r.ral90}  smash ${r.smash.toFixed(1)}  feintes ${r.feint.toFixed(1)}  remontées ${(100 * r.comeback).toFixed(0)}%${r.stuck ? '  BLOQUÉS ' + r.stuck : ''}`);
  if (process.argv[3]) console.log('     ', JSON.stringify(r.how));
}
