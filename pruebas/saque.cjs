// Balón lento entre las dos líneas que ningún arquero puede pasar: ¿cuánto tarda en sacarse otra vez? Y al revés: si va a llegar a alguien, no se corta.  node pruebas/saque.cjs [url]
const { chromium } = require('playwright'), assert = require('assert'), url = process.argv[2] || 'http://localhost:8000';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), errs = []; p.on('pageerror', e => errs.push(String(e.stack || e))); await p.goto(url + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  for (const clima of ['despejado', 'lluvia']) {
    const r = await p.evaluate(async clima => {
      const d = __d, G = d.G, o = []; G.mudo = true; G.reps = 'no'; await d.start({ modo: 'duelo', yo: 'condor', rival: 'titan', regla: 'goles', meta: 999, dur: 120, dist: 25, d: 1, ronda: null, clima }); d.saque(); G.piloto = { update() { d.A.move = [0, 0]; }, seen() {} };
      for (const [n, z, v] of [['parado', 0, 0], ['casi parado', 1, .6], ['lento hacia el rival', 2, -1.5], ['lento hacia mí', -2, 1.5], ['medio, no llega', 4, -2.6], ['rápido hacia el rival', 4, -9], ['rápido hacia mí', -4, 9]]) {
        for (const k of [d.A, d.B]) { k.reset(true); k.has = false; } G.live = false; G.dead = G.idle = G.varado = 0; const q = d.ball; q.free = true; q.shoot([0, .11, z], [0, 0, v]); q.lastBy = v > 0 ? d.B : d.A; let t = 0, como = 'nada'; for (; t < 6; t += 1 / 60) { d.step(1 / 60); if (q.servicio > 0) { como = 'saque'; break; } if (!q.free) { como = d.A.has ? 'lo toma el jugador' : 'lo toma el rival'; break; } } o.push([n, como, +t.toFixed(2)]);
      } return o; }, clima);
    for (const [n, c, t] of r) { console.log(clima.padEnd(10), n.padEnd(24), c.padEnd(20), t + ' s'); if (/rápido/.test(n)) assert(/toma/.test(c), n); else assert(c === 'saque' && t < .6, n); }
  }
  assert.equal(errs.length, 0, errs[0]); console.log('TODO BIEN'); await b.close();
})().catch(e => { console.log(e); process.exit(1); });
