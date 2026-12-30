// Balón rastrero después de un rebote: el arquero lo recoge de una vez, sin agacharse varias veces en vano.  node pruebas/rastrero.cjs [url]
const { chromium } = require('playwright'), assert = require('assert'), url = process.argv[2] || 'http://localhost:8000';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), errs = []; p.on('pageerror', e => errs.push(String(e.stack || e)));
  await p.addInitScript(() => { let s=7; window.semilla = v => s = v; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; localStorage.setItem('duelo10-calidadFija', '0'); });
  await p.goto(url + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  const r = await p.evaluate(async () => {
    const d = __d, G = d.G, V = d.V, T = {}; G.mudo = true; G.reps = 'no'; await d.start({ modo: 'duelo', yo: 'condor', rival: 'titan', regla: 'goles', meta: 999, dur: 120, dist: 25, d: 1, ronda: null, clima: 'despejado' }); d.saque(); let k = 0;
    // el jugador no toca nada, o pulsa Atajar cada 0,7 s, o camina hacia el balón
    for (const modo of ['quieto', 'pulsa', 'camina']) for (const vivo of [true, false]) for (const sp of [.5, 1.5, 3, 5]) for (const caso of ['viene', 'cruza', 'delante', 'sale']) for (let i = 0; i < 4; i++) {
      semilla(1000 + ++k * 7919); for (const q of [d.A, d.B]) { q.reset(true); q.has = false; } G.mode = 'juego'; G.goal = null; G.dead = G.idle = G.varado = 0; const A = d.A, q = d.ball; q.free = true;
      const lado = i % 2 ? 1 : -1, r = .3 + .25 * i, z = A.p[2]; let P0, v0;
      if (caso === 'viene') { P0 = [lado * r * .4, .11, z - 3]; v0 = [0, 0, sp]; } if (caso === 'cruza') { P0 = [lado * 1.8, .11, z - .7]; v0 = [-lado * sp, 0, 0]; } if (caso === 'delante') { P0 = [lado * r * .5, .11, z - .8]; v0 = [lado * sp * .3, 0, -sp * .3]; } if (caso === 'sale') { P0 = [lado * .4, .11, z - .5]; v0 = [lado * sp * .7, 0, -sp * .7]; }
      q.shoot(P0, v0); q.lastBy = d.B; q.para = null; G.live = vivo; G.tiro = { k: d.B, o: { P: P0, v: v0, w: [0, 0, 0] }, palo: false, salvo: vivo ? null : A, v: 20, angulo: false, x: 0, y: .1, t: d.simT, p0: A.p.slice(), giro: 0 };
      let ges = 0; const pl = A.play; A.play = function (n, o) { if (o && (o.state === 'atajada' || o.state === 'recoge')) ges++; return pl.call(this, n, o); };
      let t = 0, res = 'nada', prox = 0; G.piloto = { update() { if (modo === 'camina') { const x = q.p[0] - A.p[0], zz = q.p[2] - A.p[2], l = Math.hypot(x, zz); A.move = l > .3 ? [x / l, zz / l] : [0, 0]; } if (A.awareT > .16) A.auto(d.ball, d.path); }, seen() {} };
      const score = G.score[1];
      for (let f = 0; f < 60 * 5; f++, t += 1 / 60) { if (modo === 'pulsa' && f % 42 === 10) d.api.jump(); d.step(1 / 60); if (A.has) { res = 'coge'; break; } if (G.score[1] > score) { res = 'gol'; break; } if (q.servicio > 0) { res = 'resaque'; break; } if (d.B.has) { res = 'rival'; break; } if (Math.hypot(q.p[0] - A.p[0], q.p[2] - A.p[2]) < .9 && q.p[1] < .7) prox += 1 / 60; }
      delete A.play; const key = modo + ' ' + (vivo ? 'vivo' : 'muerto'), o = T[key] || (T[key] = {}), c = o[caso] || (o[caso] = { n: 0, prox: 0, proxMax: 0, ges: 0, gesMax: 0 }); c.n++; c[res] = (c[res] || 0) + 1; c.prox += prox; c.proxMax = Math.max(c.proxMax, prox); c.ges += ges; c.gesMax = Math.max(c.gesMax, ges);
    } return T; });
  for (const m in r) for (const c in r[m]) { const o = r[m][c]; console.log(m.padEnd(14), c.padEnd(8), `coge ${o.coge || 0}/${o.n}`, `gol ${o.gol || 0} resaque ${o.resaque || 0} rival ${o.rival || 0} nada ${o.nada || 0}`, `| cerca sin cogerlo: media ${(o.prox / o.n).toFixed(2)} máx ${o.proxMax.toFixed(2)} s | agachos media ${(o.ges / o.n).toFixed(1)} máx ${o.gesMax}`); }
  for (const m in r) for (const c in r[m]) { const o = r[m][c]; assert(o.gesMax <= 2, `${m} ${c}: ${o.gesMax} agachos`); if (c !== 'sale') { assert(!o.gol, `${m} ${c}: gol`); assert(o.coge >= o.n * .9, `${m} ${c}: coge ${o.coge} de ${o.n}`); } }
  assert.equal(errs.length, 0, errs[0]); console.log('TODO BIEN'); await b.close();
})().catch(e => { console.log(e); process.exit(1); });
