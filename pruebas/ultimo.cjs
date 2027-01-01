// El último segundo: el tiro que se prepara al llegar a 0:00 se juega hasta saber si es gol, se puede pausar y el partido siempre termina.  node pruebas/ultimo.cjs [url] [caso]
const { chromium } = require('playwright'), assert = require('assert'), url = process.argv[2] || 'http://localhost:8000';
const CASOS = ['quieto', 'apunta', 'elige', 'gol', 'empata', 'falla', 'pausa', 'rival'].filter(c => !process.argv[3] || c === process.argv[3]);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], p = await b.newPage({ viewport: { width: 320, height: 200 } }); p.on('pageerror', e => errs.push(String(e.stack || e)));
  await p.addInitScript(s => { Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; localStorage.setItem('duelo10-calidadFija', '0'); }, 7); await p.goto(url + '/index.html#prueba', { waitUntil: 'commit', timeout: 90000 }); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  for (const caso of CASOS) {
    const r = await p.evaluate(async caso => {
      const d = __d, G = d.G, t = d.tiro, paso = () => d.step(1 / 60), k = () => caso === 'rival' ? d.B : d.A; G.ciego = true; G.reps = 'no'; G.mudo = true;
      await d.start({ modo: 'duelo', yo: 'condor', rival: 'jaguar', regla: 'tiempo', meta: 5, dur: 60, dist: 25, d: 1, ronda: 0 }); d.saque();
      const listo = () => caso === 'rival' ? d.B.has && (d.B.carga || d.B.shot) : d.A.has && !d.A.busy; let i = 0; for (; i < 9000 && !listo(); i++) { G.clock = 50; paso(); } if (caso !== 'rival') for (i = 0; i < 20; i++) { G.clock = 50; paso(); }
      const o = { listo: !!listo() }; G.score = caso === 'empata' ? [1, 2] : [0, 2]; G.clock = .3; if (caso !== 'quieto' && caso !== 'rival') { t.intenta(true); if (caso !== 'apunta') t.suelta(); }
      const g0 = [...G.score]; for (i = 0; i < 40; i++) paso(); o.a0 = G.mode; o.prep = G.prep && G.prep.fase; o.aviso = document.getElementById('toast').textContent;
      if (caso === 'pausa') { d.pausa(true); o.pausa = G.pausa && document.body.classList.contains('pausa'); for (i = 0; i < 30; i++) paso(); d.pausa(false); paso(); o.sigue = G.mode === 'juego' && d.A.has; }
      if (caso === 'gol' || caso === 'empata' || caso === 'falla') { d.B.collide = () => null; d.B.recoge = () => false; G.prep.pow = .8; G.prep.dir = caso === 'falla' ? .6 : 0; t.toca(0, 0); }
      for (i = 0; i < 60 * 40 && G.mode !== 'fin' && !G.gold; i++) paso(); o.seg = i / 60; for (i = 0; i < 30; i++) paso(); delete d.B.collide; delete d.B.recoge; o.modo = G.mode; o.oro = G.gold; o.cuerpo = document.body.className; o.mete = [G.score[0] - g0[0], G.score[1] - g0[1]]; return o;
    }, caso);
    console.log(caso.padEnd(7), JSON.stringify(r)); assert(r.listo); if (caso === 'quieto') assert.equal(r.a0, 'fin'); else assert.equal(r.a0, 'juego', 'cortó el último tiro'); if (caso === 'apunta' || caso === 'elige') assert(r.prep && /Último/.test(r.aviso));
    if (caso === 'pausa') assert(r.pausa && r.sigue); if (caso === 'gol') assert.equal(r.mete[0], 1); if (caso === 'falla') assert.equal(r.mete[0], 0); if (caso === 'empata') { assert(r.oro); assert.equal(r.modo, 'juego'); } else { assert.equal(r.modo, 'fin'); assert.match(r.cuerpo, /^fin/); }
  }
  assert.equal(errs.length, 0, errs[0]); console.log('TODO BIEN'); await b.close();
})().catch(e => { console.log(e); process.exit(1); });
