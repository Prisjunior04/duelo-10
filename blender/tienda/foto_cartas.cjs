// Fotos de las cartas: el juego dibuja a cada arquero en su pose, sin fondo.  node blender/tienda/foto_cartas.cjs [url] [carpeta de salida]   (hace falta un servidor en la raíz del juego)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), url = process.argv[2] || 'http://localhost:8000', OUT = process.argv[3] || path.join(__dirname, '../../assets/cartas');
/** arquero: [clip, instante, giro, altura del centro, alto que abarca la foto (m)] */
const V = JSON.parse(process.argv[4] || 'null') || {
  condor: ['desafio', 1, -.35, 1.30, 1.02], jaguar: ['fest_muralla', .8, .3, 1.30, 1.02], bufalo: ['saludo', .9, 0, 1.31, 1.04], halcon: ['fest_reverencia', .6, 0, 1.28, 1.08, -.10],
  lince: ['reflejos_izq', .16, -.1, 1.50, 1.22, .10], cobra: ['fest_latido', .9, .2, 1.33, 1.02], ciclon: ['celebrar', 1, 0, 1.24, 1.05, .04], titan: ['firme', 1.5, -.3, 1.33, 1.02], lobo: ['desafio', 1, .3, 1.30, 1.02],
  guepardo: ['fest_muralla', .8, .3, 1.30, 1.02], dragon: ['firme', 1.5, .3, 1.33, 1.02], alce: ['saludo', .9, 0, 1.31, 1.04], bisonte: ['desafio', 1, -.35, 1.30, 1.02], grulla: ['fest_latido', .9, .2, 1.33, 1.02], buho: ['firme', 1.5, -.3, 1.33, 1.02]
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 420, height: 480 }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log(e.stack));
  await p.addInitScript(() => { localStorage.setItem('duelo10-calidadFija', '2'); }); await p.goto(url + '/index.html#prueba'); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  for (const n in V) {
    const u = await p.evaluate(async ([id, [clip, t, giro, y, alto, dx = 0]]) => {
      const d = __d; await d.pideArquero(id); await d.equipo.pide('fest_latido'); await d.equipo.pide('atajada_vuelo'); await d.api.escena('ficha', [id]); await new Promise(r => setTimeout(r, 60)); const A = d.A; A.reset(true); A.p = [0, 0, 0]; A.yaw = giro; A.actua(clip, { yaw: giro, fade: 0 }); for (let i = 0; i < t * 60; i++) { A.p = [0, 0, 0]; A.update(1 / 60, { p: [0, 1.5, 4], v: [0, 0, 0], free: false }, []); }
      const R = d.RX, cam = R.camera, c = document.getElementById('c'), paso = d.sim, foto = f => { d.G.fondo = f; R.camera = () => cam.call(R, [dx, y + .1, 6], [dx, y, 0], 2 * Math.atan(alto / 12), .875); d.dib(); R.camera = cam; const q = document.createElement('canvas'); q.width = 840; q.height = 960; const x = q.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 840, 960); return x.getImageData(0, 0, 840, 960); }, N = foto(0), B = foto(1); delete d.G.fondo;
      for (let i = 0; i < N.data.length; i += 4) { const a = 1 - Math.max(0, Math.min(1, (B.data[i] + B.data[i + 1] + B.data[i + 2] - N.data[i] - N.data[i + 1] - N.data[i + 2]) / 765)); for (let k = 0; k < 3; k++) N.data[i + k] = a > .01 ? Math.min(255, N.data[i + k] / a) : 0; N.data[i + 3] = a * 255; }
      const q = document.createElement('canvas'), s = document.createElement('canvas'); q.width = 840; q.height = 960; q.getContext('2d').putImageData(N, 0, 0); s.width = 560; s.height = 640; const z = s.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(q, 0, 0, 560, 640); return s.toDataURL('image/webp', .88);
    }, [n.split('@')[0], V[n]]); fs.writeFileSync(path.join(OUT, n + '.webp'), Buffer.from(u.split(',')[1], 'base64'));
  } await b.close();
})();
