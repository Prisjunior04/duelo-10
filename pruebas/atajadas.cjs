// Dispara tiros idénticos contra el arquero y clasifica el resultado.  node pruebas/atajadas.cjs [url] [tiros por casilla] [semilla] [dificultad 0..2]
const { chromium } = require('playwright'); const url = process.argv[2] || 'http://localhost:8000', N = +(process.argv[3] || 6), sem = +(process.argv[4] || 5), dif = +(process.argv[5] || 1);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), errs = []; p.on('pageerror', e => errs.push(String(e.stack || e)));
  await p.addInitScript(s => { window.semilla = v => s = v; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; localStorage.setItem('duelo10-calidadFija', '0'); }, sem);
  await p.goto(url + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  const r = await p.evaluate(async ([N, sem, dif]) => {
    const d = __d, V = d.V, T = {}; d.G.mudo = true; await d.start({ modo: 'duelo', yo: 'condor', rival: 'jaguar', regla: 'goles', meta: 999, dur: 120, dist: 25, d: dif, ronda: 0 }); d.saque(); d.G.reps = 'no'; let k = 0, salto = 0, atraviesa = 0, desvAntes = 0;
    for (const [zona, xs, ys] of [['raso cerca', [.3, 1.2], [.11, .3]], ['raso esquina', [1.7, 2.7], [.11, .45]], ['media cuerpo', [0, .7], [.7, 1.4]], ['media lado', [1.2, 2.6], [.7, 1.4]], ['alto centro', [0, .8], [1.8, 2.25]], ['alto esquina', [1.4, 2.7], [1.7, 2.3]]]) for (const pw of [.3, .65, 1]) for (let i = 0; i < N; i++) {
      semilla(sem * 7919 + ++k * 104729); for (const q of [d.A, d.B]) { q.reset(true); q.has = false; } d.G.mode = 'juego'; d.G.goal = null; d.G.live = false; d.G.dead = d.G.idle = 0; d.G.pausa = false; d.ball.free = false; d.ball.p = [0, .11, 12]; for (let f = 0; f < 30; f++) { d.ball.free = false; d.A.has = true; d.step(1 / 60); }
      const s = i % 2 ? 1 : -1, x = s * (xs[0] + (xs[1] - xs[0]) * Math.random()), y = ys[0] + (ys[1] - ys[0]) * Math.random(), A = d.A, B = d.B, g0 = d.G.score.slice(); A.shot = { kind: 'mano', aim: [x, y], power: pw, lado: 0, c: d.clips.lanzar, key: .5, rel: true, hit: true, done: true }; A.err = .05; A.fire(d.ball, [0, 1.7, 9.5]); A.shot = null;
      let c = null, res = null; const col = B.collide; B.collide = b => { const v = V.len(b.v), p0 = b.p.slice(), q = col.call(B, b); if (q && !c) { c = q; salto = Math.max(salto, V.dist(p0, b.p)); } return q; };
      for (let f = 0; f < 110 && !res; f++) { d.step(1 / 60); if (d.G.score[0] > g0[0]) res = 'gol'; else if (B.has) res = 'atrapa'; else if (d.ball.p[2] < -14) res = 'fuera'; } delete B.collide; res = res || (c ? 'rechaza' : 'nada'); if (res === 'fuera' && c) res = 'rechaza'; if (res === 'gol' && c) res = 'gol tocado';
      const o = T[zona] || (T[zona] = {}), key = pw < .5 ? 'suave' : pw < .9 ? 'media' : 'fuerte'; (o[key] || (o[key] = {}))[res] = (o[key][res] || 0) + 1; o.tot = o.tot || {}; o.tot[res] = (o.tot[res] || 0) + 1; T.total = T.total || { tot: {} }; T.total.tot[res] = (T.total.tot[res] || 0) + 1;
    } return { T, salto };
  }, [N, sem, dif]);
  for (const z in r.T) console.log(z.padEnd(14), ['suave', 'media', 'fuerte', 'tot'].filter(k => r.T[z][k]).map(k => k + ' ' + Object.entries(r.T[z][k]).sort().map(([a, b]) => a + ':' + b).join(' ')).join('  |  ')); console.log('salto máximo del balón al contacto', (r.salto * 100).toFixed(1), 'cm', errs[0] || ''); await b.close();
})();
