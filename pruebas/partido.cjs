// Juega un partido sin dibujar y mide el cuerpo en cada fotograma.  node pruebas/partido.cjs [url] [segundos] [semilla]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const url = process.argv[2] || 'http://localhost:8000', seg = +(process.argv[3] || 90), sem = +(process.argv[4] || 7), hz = +(process.argv[5] || 60);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), errs = []; p.on('pageerror', e => errs.push(String(e.stack || e)));
  await p.addInitScript(s => { Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; localStorage.setItem('duelo10-calidadFija', '0'); }, sem);
  await p.goto(url + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  const src = fs.readFileSync(path.join(__dirname, '../js/anatomia.js'), 'utf8').replace("'./mates.js'", `'${url}/js/mates.js'`);
  const r = await p.evaluate(async ([src, seg, hz]) => {
    const { Anatomia } = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))), d = __d, V = d.V; d.G.mudo = true;
    await d.start({ modo: 'duelo', yo: 'condor', rival: 'jaguar', regla: 'goles', meta: 99, dur: 120, dist: 25, d: 1, ronda: 0 }); d.saque(); const PI = d.G.piloto = new d.IA(d.A, 'normal'); d.G.reps = 'no';
    d.G.desde = 0; const M = [d.A, d.B].map(k => ({ k, an: new Anatomia(k.model.skin), ant: null })), F = {}, est = {}, sum = (n, x, info) => { const o = F[n] || (F[n] = { n: 0, max: 0, en: '' }); o.n++; if (x > o.max) { o.max = x; o.en = info; } };
    let frames = 0, desliza = 0, apoyo = 0, t0 = performance.now(), largo = 0, S = { atrapa: 0, desvia: 0, goles: 0, tiros: 0 }, cost = 0; const dt = 1 / hz;
    for (const m of M) { const c = m.k.collide.bind(m.k); m.k.collide = b => { const r = c(b); if (r) S[r]++; return r; }; }
    for (let i = 0; i < seg * hz; i++) {
      d.step(dt); if (d.G.mode === 'fin') break; frames++;
      for (const m of M) {
        const k = m.k, o = m.an.mide(k.rig), e = k.state + '/' + (k.clip ? k.clip.name : '-') + '@' + k.t.toFixed(2) + ' f' + i; est[k.state] = (est[k.state] || 0) + 1;
        for (const [n, x] of m.an.faltas(o, 3)) sum(n.replace(/_[lr]$/, ''), x, e + ' ' + n);
        for (const s of 'lr') for (const q of ['codo', 'rodilla']) { const a = m.an[(q === 'codo' ? 'a' : 'p') + s]; largo = Math.max(largo, Math.abs(o['l1' + q + s] - a.l1), Math.abs(o['l2' + q + s] - a.l2)); }
        const X = k.rig.X, ix = k.rig.ix, G = k.rig.G, pos = {}; for (const s of 'lr') { pos['b' + s] = X[ix['ball_' + s]].slice(); pos['f' + s] = X[ix['foot_' + s]].slice(); pos['h' + s] = X[ix['hand_' + s]].slice(); if (pos['h' + s][1] < .02) sum('mano bajo el suelo', .02 - pos['h' + s][1], e); if (pos['b' + s][1] < 0) sum('pie bajo el suelo', -pos['b' + s][1], e);
          for (const q of ['lowerarm_', 'hand_']) { const a = X[ix.pelvis], b2 = X[ix.spine_03], c = X[ix[q + s]], u = V.sub(b2, a), t = Math.min(1, Math.max(0, V.dot(V.sub(c, a), u) / V.dot(u, u))), z = .115 - V.dist(c, V.mad(a, u, t)); if (z > .01) sum(q + ' dentro del torso', z, e); } }
        const g = {}; for (const n of ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'spine_03', 'head']) g[n] = G[ix[n]].slice();
        const pv = X[ix.pelvis].slice(); if (m.pv && V.dist(m.pv, pv) > .6) m.salto = true; m.pv = pv;          // reaparece en otro sitio al sacar
        if (m.ant && !m.salto) { for (const s of 'lr') { const a = m.ant.pos['b' + s], b2 = pos['b' + s], v = Math.hypot(a[0] - b2[0], a[2] - b2[2]) / dt; if (a[1] < .014 && b2[1] < .014 && !['suelo', 'levantarse', 'estirada'].includes(k.state)) { apoyo++; if (v > .35) { desliza++; sum('pie patina (m/s)', v, e); } } }
          for (const n in g) { const q = Math.abs(g[n].reduce((x, y, j) => x + y * m.ant.g[n][j], 0)), a = 2 * Math.acos(Math.min(1, q)) * 57.3 / dt; const lim = n[0] === 's' || n === 'head' ? 1100 : 2300; if (a > lim) sum('salto ' + n.replace(/_[lr]$/, '') + ' (°/s)', a, e); } }
        m.ant = { pos, g }; m.salto = m.modo !== d.G.mode; m.modo = d.G.mode;
      }
    }
    return { frames, ms: (performance.now() - t0) / frames, largo, patina: desliza / Math.max(1, apoyo), S, score: d.G.score, tiros: [d.G.S.a, d.G.S.b], est, F };
  }, [src, seg, hz]);
  console.log(`${r.frames} fotogramas, ${r.ms.toFixed(2)} ms c/u · error de longitud ${(r.largo * 1000).toFixed(3)} mm · pies patinando ${(r.patina * 100).toFixed(1)} % del apoyo`); console.log('marcador', r.score, JSON.stringify(r.tiros), JSON.stringify(r.S)); console.log(JSON.stringify(r.est));
  let n = 0; for (const [k, o] of Object.entries(r.F).sort((a, b) => b[1].n - a[1].n)) { n += o.n; console.log(k.padEnd(28), String(o.n).padStart(6), 'máx', o.max.toFixed(o.max < 3 ? 3 : 0).padStart(7), o.en); } console.log('total', n, 'errores JS', errs.length, errs[0] || ''); await b.close();
})();
