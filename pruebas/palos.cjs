// El cuerpo no atraviesa los postes al lanzarse ni al caminar junto a ellos.  node pruebas/palos.cjs [url]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 200, height: 150 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.stack));
  await p.goto((process.argv[2] || 'http://localhost:8000') + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  await p.evaluate(() => { document.querySelector('[data-va=duelo]').click(); document.querySelector('#duOk').click(); }); await p.waitForFunction(() => ['intro', 'juego'].includes(__d.G.mode), null, { timeout: 90000 });
  const r = await p.evaluate(() => { const d = __d, A = d.A, st = A.st, X = st.arco.X, L = st.linea; d.saque(); d.G.mode = 'juego'; let peor = 9, n = 0, malos = 0; const det = {};
    const toca = () => { let m = 9; for (const c of A.bodies) for (let i = 0; i <= 6; i++) { const u = i / 6, q = c.pa.map((v, k) => v + (c.pb[k] - v) * u); if (q[1] > 2.4) continue; for (const s of [-1, 1]) m = Math.min(m, Math.hypot(q[0] - s * X, q[2] - A.side * L) - Math.max(.05, c.r * .85) - .055); } return m; };
    for (const dz of [.18, .35, .7]) for (const x0 of [-3, -2.4, -1.6, -.8, 0, .8, 1.6, 2.4, 3]) for (const dir of [-1, 1]) for (const alto of [0, 1]) { A.reset(true); A.has = false; A.p = [x0, 0, A.side * (L - dz)]; d.ball.free = false; d.ball.p = [0, .11, 0]; for (let i = 0; i < 10; i++) A.update(1 / 60, d.ball, []); A.dive(dir, null, !!alto); let m = 9; for (let i = 0; i < 100; i++) { A.update(1 / 60, d.ball, []); m = Math.min(m, toca()); } n++; if (m < -.02) { malos++; det[dz] = (det[dz] || 0) + 1; } peor = Math.min(peor, m); }
    return { n, malos, peor, det, X, L }; });
  console.log(`${r.malos} de ${r.n} estiradas atraviesan un poste; lo peor ${(r.peor * 100).toFixed(1)} cm`, JSON.stringify(r.det), r.X, r.L); await b.close(); if (r.malos) process.exit(1); console.log('TODO BIEN');
})().catch(e => { console.log(e); process.exit(1); });
