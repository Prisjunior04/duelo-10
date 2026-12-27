// Juega partidos contra cada rival y mide su forma de jugar: así se comprueba que cada personalidad se reconoce.  node pruebas/personalidad.cjs [url] [segundos por rival] [semilla]
const { chromium } = require('playwright'), url = process.argv[2] || 'http://localhost:8000', seg = +(process.argv[3] || 240), sem = +(process.argv[4] || 3);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], cola = ['condor', 'jaguar', 'bufalo', 'halcon', 'lince', 'cobra', 'ciclon', 'titan'];
  const f = (x, n = 0) => x.toFixed(n); console.log('rival    personalidad                   tiros  bajo alto  palos  repite  espera  fuerza (±)   sale   goles rival-jugador  ataja bajo/alto');
  const mide = async id => { const p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(); p.on('pageerror', e => errs.push(String(e.stack || e)));
  await p.addInitScript(s => { Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; localStorage.setItem('duelo10-calidadFija', '0'); }, sem); await p.goto(url + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
    const r = await p.evaluate(async ([id, seg]) => {
      const d = __d, G = d.G; G.mudo = true; G.reps = 'no'; await d.start({ modo: 'duelo', yo: id === 'condor' ? 'titan' : 'condor', rival: id, regla: 'goles', meta: 999, dur: 120, dist: 25, d: 1, ronda: null }); d.saque(); G.piloto = new d.IA(d.A, 'normal'); const T = [], B = d.B, st = B.startShot, D = { bajo: [0, 0], alto: [0, 0] }; let t = 0, tomo = null, z = 0, nz = 0, viene = null;
      B.startShot = function (k, a, pw, l) { T.push({ x: a[0], y: a[1], pw, es: tomo === null ? 0 : t - tomo }); return st.call(this, k, a, pw, l); };
      const gol0 = () => G.score[0]; let g = 0;
      for (let i = 0; i < seg * 60; i++) { d.step(1 / 60); t += 1 / 60; if (B.has && tomo === null) tomo = t; if (!B.has) tomo = null; if (G.mode === 'juego') { z += d.st.linea + B.p[2]; nz++; } const q = d.ball; if (q.free && q.lastBy === d.A && q.v[2] < -4 && !viene) { const c = d.cruza(q.p, { v: q.v, w: q.w }, -d.st.linea); if (Math.abs(c[0]) < 3.6 && c[1] < 2.4) viene = { z: c[1] > 1.2 ? 'alto' : 'bajo', g: gol0() }; } if (viene && (G.score[0] > viene.g || B.has || !q.free || q.lastBy !== d.A || q.v[2] > 0)) { D[viene.z][0]++; if (G.score[0] === viene.g) D[viene.z][1]++; viene = null; } }
      delete B.startShot; return { T, s: G.score.slice(), z: z / nz, D, n: d.ia.n.per, lee: d.ia.lectura };
    }, [id, seg]);
    const T = r.T, n = T.length, u = q => 100 * T.filter(q).length / n, m = T.reduce((s, x) => s + x.pw, 0) / n, ds = Math.sqrt(T.reduce((s, x) => s + (x.pw - m) ** 2, 0) / n), rep = 100 * T.filter((x, i) => i && Math.sign(x.x) === Math.sign(T[i - 1].x)).length / Math.max(1, n - 1);
    console.log(id.padEnd(8), r.n.padEnd(30), f(n).padStart(4), f(u(x => x.y < .75)).padStart(5) + '%', f(u(x => x.y > 1.3)).padStart(3) + '%', f(u(x => Math.abs(x.x) > 2.4)).padStart(4) + '%', f(rep).padStart(6) + '%', f(T.reduce((s, x) => s + x.es, 0) / n, 2).padStart(7), f(m, 2).padStart(7), '±' + f(ds, 2), f(r.z, 2).padStart(6), String(r.s[1] + '-' + r.s[0]).padStart(12), '        ', ['bajo', 'alto'].map(z => r.D[z][1] + '/' + r.D[z][0]).join('  '), ' ', r.lee); await p.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { let id; while ((id = cola.shift())) await mide(id); }));
  console.log('errores JS', errs.length, errs[0] || ''); await b.close();
})();
