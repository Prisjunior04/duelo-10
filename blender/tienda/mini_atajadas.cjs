// Miniaturas de las atajadas de la tienda: el propio juego dibuja el gesto en el instante del contacto, sin fondo.  node blender/tienda/mini_atajadas.cjs [url]   (hace falta un servidor en la raíz del juego)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), url = process.argv[2] || 'http://localhost:8000', OUT = path.join(__dirname, '../../assets/tienda/mini');
/** producto: giro del arquero. El encuadre se ajusta solo a lo que ocupa la figura con el balón */
const V = { atajada_original: 0, atajada_vuelo: 0, atajada_escorpion: 1.25, atajada_mano: 0, atajada_reflejos: 0 };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 480, height: 360 }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log(e.stack));
  await p.addInitScript(() => { localStorage.setItem('duelo10-calidadFija', '2'); localStorage.setItem('duelo10-tienda', '{"v":1,"saldo":0,"tengo":[],"puesto":{},"pagos":[]}'); }); await p.goto(url + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  for (const id in V) {
    const u = await p.evaluate(async ([id, giro]) => {
      const d = __d, { ESCENAS } = await import('./js/escenas.js'), E = ESCENAS.tienda; await d.api.mira(id); await new Promise(r => setTimeout(r, 200)); E.v.yaw = giro; for (let i = 0; i < 400; i++) { d.step(1 / 60); const g = d.A.guion; if (E.fase === 'gesto' && g.t >= d.clips[g.clip].pico - .002) break; }
      const R = d.RX, cam = R.camera, c = document.getElementById('c'), P = d.A.rig.X[d.A.rig.ix.neck_01], T = [P[0], 1.1, P[2]], foto = f => { d.G.fondo = f; R.camera = () => cam.call(R, [T[0], T[1] + .35, T[2] + 6], T, .78, 4 / 3); d.dib(); R.camera = cam; const q = document.createElement('canvas'); q.width = 960; q.height = 720; const x = q.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 960, 720); return x.getImageData(0, 0, 960, 720); }, N = foto(0), B = foto(1); delete d.G.fondo;
      for (let i = 0; i < N.data.length; i += 4) { const a = 1 - Math.max(0, Math.min(1, (B.data[i] + B.data[i + 1] + B.data[i + 2] - N.data[i] - N.data[i + 1] - N.data[i + 2]) / 765)); for (let k = 0; k < 3; k++) N.data[i + k] = a > .01 ? Math.min(255, N.data[i + k] / a) : 0; N.data[i + 3] = a * 255; }
      let a = [9999, 9999], z = [0, 0]; for (let y = 0; y < 720; y++) for (let x = 0; x < 960; x++) if (N.data[(y * 960 + x) * 4 + 3] > 24) { a = [Math.min(a[0], x), Math.min(a[1], y)]; z = [Math.max(z[0], x), Math.max(z[1], y)]; }
      const w = Math.max((z[0] - a[0]) * 1.07, (z[1] - a[1]) * 1.07 * 4 / 3), h = w * .75, q = document.createElement('canvas'), s = document.createElement('canvas'); q.width = 960; q.height = 720; q.getContext('2d').putImageData(N, 0, 0); s.width = 480; s.height = 360; const y = s.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(q, (a[0] + z[0] - w) / 2, (a[1] + z[1] - h) / 2, w, h, 0, 0, 480, 360); return s.toDataURL('image/webp', .9);
    }, [id, V[id]]); fs.writeFileSync(path.join(OUT, id + '.webp'), Buffer.from(u.split(',')[1], 'base64')); console.log(id);
  } await b.close();
})();
