// Calidad del movimiento en un partido entre dos máquinas: balón metido en el cuerpo, tirones (cambio de velocidad en un solo fotograma) y temblor (ida y vuelta).  node pruebas/calidad.cjs [url] [segundos] [semilla] [hz] [patada]
const { chromium } = require('playwright'), [, , url = 'http://localhost:8000', seg = '80', sem = '7', hz = '60', pat = ''] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), errs = []; p.on('pageerror', e => errs.push(String(e.stack || e)));
  await p.addInitScript(s => { Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; localStorage.setItem('duelo10-calidadFija', '0'); const r = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.para ? 0 : r(f); }, +sem);
  await p.goto(url + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  const r = await p.evaluate(async ([seg, hz, pat, det]) => { const L = [];
    const d = __d, V = d.V, dt = 1 / hz, F = {}, N = ['pelvis', 'spine_03', 'head', 'hand_l', 'hand_r', 'lowerarm_l', 'lowerarm_r', 'foot_l', 'foot_r', 'calf_l', 'calf_r'], R = .11; window.para = true; d.G.mudo = true; const pon = (n, x, e) => { if (det && n.includes(det)) L.push(x.toFixed(1) + ' ' + e); const o = F[n] || (F[n] = { n: 0, max: 0, en: {} }); o.n++; const k = e.split('@')[0]; (o.en[k] = o.en[k] || [0, 0, '']); o.en[k][0]++; if (x > o.en[k][1]) { o.en[k][1] = x; o.en[k][2] = e.split('@')[1]; } o.max = Math.max(o.max, x); };
    await d.start({ modo: 'duelo', yo: 'condor', rival: 'jaguar', regla: 'goles', meta: 999, dur: 9999, dist: 25, d: 1, ronda: 0 }); d.saque(); d.G.piloto = new d.IA(d.A, 'normal'); d.G.reps = 'no'; d.G.desde = 0; if (pat) { await d.equipo.pide('patada_' + pat); d.A.patada = d.B.patada = pat === 'corta' ? pat : 'patada_' + pat; }
    const M = [d.A, d.B].map(k => ({ k, h: [] })); let n = 0, modo = '', choques = 0;
    for (let i = 0; i < seg * hz; i++) {
      d.step(dt); n++; const q = d.ball.p, salto = modo !== d.G.mode; modo = d.G.mode;
      for (const m of M) {
        const k = m.k, X = k.rig.X, ix = k.rig.ix, e = k.state + '/' + (k.clip ? k.clip.name : '-') + (k.has ? ' con balón' : '') + '@' + k.t.toFixed(2) + ' f' + i;
        // volúmenes de la malla, algo más finos que los de choque
        if (V.dist(q, k.p) < 3) { const f = k.rig.fuera(q, R), a = V.dist(f, q); if (a > .012) pon((k.has ? 'balón en mano' : 'balón libre') + ' dentro del tronco o la cabeza (cm)', a * 100, e);
          for (const [a, b2, g] of [['thigh_l', 'calf_l', .07], ['thigh_r', 'calf_r', .07], ['calf_l', 'foot_l', .05], ['calf_r', 'foot_r', .05], ['foot_l', 'ball_l', .03], ['foot_r', 'ball_r', .03], ['upperarm_l', 'lowerarm_l', .045], ['upperarm_r', 'lowerarm_r', .045], ['lowerarm_l', 'hand_l', .035], ['lowerarm_r', 'hand_r', .035]]) { const A = X[ix[a]], u = V.sub(X[ix[b2]], A), t = Math.min(1, Math.max(0, V.dot(V.sub(q, A), u) / V.dot(u, u))), z = R + g - V.dist(q, V.mad(A, u, t)); if (z > .012) pon((k.has ? 'balón en mano' : 'balón libre') + ' dentro de ' + a.replace(/_[lr]/, '') + ' (cm)', z * 100, e); } }
        const P = N.map(b => X[ix[b]].slice()), H = m.h; if (salto || H.length && V.dist(H[H.length - 1][0], P[0]) > .5) H.length = 0; H.push(P); if (H.length > 3) H.shift();
        if (H.length === 3) N.forEach((b, j) => { const v = V.mul(V.sub(H[1][j], H[0][j]), hz), w = V.mul(V.sub(H[2][j], H[1][j]), hz), g = V.dist(v, w), z = b.replace(/_[lr]$/, ''), lim = { pelvis: 1.3, spine_03: 1.7, head: 2.1 }[z] || 4; if (g > lim) pon('tirón ' + z + ' (m/s en un fotograma)', g, e); const a = V.len(v), c = V.len(w); if (a > .5 && c > .5 && V.dot(v, w) < -.5 * a * c) pon('temblor ' + z + ' (m/s)', Math.min(a, c), e); });
      }
    } return { n, F, L, score: d.G.score };
  }, [+seg, +hz, pat, process.env.DETALLE || '']); if (r.L.length) console.log(r.L.join('\n'));
  let t = 0; console.log(r.n, 'fotogramas · marcador', r.score); for (const [k, o] of Object.entries(r.F).sort((a, b) => b[1].n - a[1].n)) { t += o.n; console.log(k.padEnd(52), String(o.n).padStart(5), 'máx', o.max.toFixed(1)); for (const [e, x] of Object.entries(o.en).sort((a, b) => b[1][0] - a[1][0]).slice(0, +(process.env.N || 4))) console.log('      ', e.padEnd(40), x[0], 'máx', x[1].toFixed(1), x[2]); } console.log('total', t, 'errores JS', errs.length, errs[0] || ''); await b.close();
})().catch(e => { console.log(e); process.exit(1); });
