// Atlas de hinchas para las tribunas: fotografía a las personas 3D del propio juego (models/publico.bin) en cuatro posturas.
// node blender/tienda/hinchas.cjs [url]  ->  assets/tienda/texturas/hinchas.webp
// 10 personas por fila · filas: espera, palmas, brazos arriba, salto. El verde puro marca la camiseta: el juego la tiñe con los colores de cada equipo.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'); const url = process.argv[2] || 'http://localhost:8000/index.html#prueba';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 1040, height: 728 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => console.log('ERR', e.stack));
  await p.addInitScript(() => localStorage.setItem('duelo10-calidadFija', '2')); await p.goto(url); await p.waitForFunction(() => window.__d, null, { timeout: 90000 });
  const im = await p.evaluate(() => {
    const d = __d, R = d.RX, gl = R.gl, P = d.publico, cv = gl.canvas, C = 10, F = 4, W = 1.30, H = 2.36, CW = 104, CH = 182, F_ = 17; cv.width = CW * C * 2; cv.height = CH * F * 2;
    P.arma({ total: 240, cerca: 0, final: false }, { L: 12.5, banda: 13, clave: 'hinchas', noche: 0, yo: ['#888888', '#888888'], el: ['#888888', '#888888'], focos: [] });
    const VERDE = [0, 255, 0], elegidos = [], peinados = {}; for (let i = 0; i < P.n && elegidos.length < C; i++) { const e = P.c[i * 68 + 48 + 15] & 15, m = P.f[i * F_ + 3] < .85; if (m || (peinados[e] = (peinados[e] || 0) + 1) > 2) continue; elegidos.push(i); }
    const f0 = P.f.slice(), c0 = P.c.slice(), pinta = (verde, fondo) => { // una celda por orden: así cada persona queda centrada y de frente
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(fondo, fondo, fondo, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); R.F.noche = 0; R.F.tema = null; R.F.flash = 0;
      for (let j = 0; j < F; j++) for (let i = 0; i < C; i++) {
        const k = elegidos[i]; P.f.set(f0.subarray(k * F_, k * F_ + F_), 0); const o = 0; P.f[0] = 0; P.f[1] = 0; P.f[2] = 0; P.f[3] = .97; P.f[4] = [0, 1, 0, 2, 4][i % 5]; P.f[5] = i * 3.1; P.f[8] = j ? [0, 7, 5, 6][j] + (j === 2 && i % 3 === 1 ? 3 : 0) + (j === 1 && i % 3 === 1 ? 1 : 0) : 0; if (j === 2 && i % 3 === 1) P.f[8] = 11; P.f[9] = j ? -(.55 + i * .23) : -99; P.f[10] = 9; P.f[11] = 1;
        const q = 48; if (verde) for (const s of [4]) P.c.set(VERDE, q + s); P.c[q + 16 + 3] = 0; if (verde) P.c.set(VERDE, q + 16);
        P.grupos = [{ x: 0, z: 0, rad: 1, ini: 0, n: 1, v: -1 }]; P.sucio = true; P.nivel = 3; P.t = 0; P.reloj = [0, 0]; P.mira = [0, 1.7, 30];
        gl.viewport(i * CW * 2, (F - 1 - j) * CH * 2, CW * 2, CH * 2); const D = 26, fov = 2 * Math.atan(H / 2 / D); R.camera([0, H / 2 - .06, D], [0, H / 2 - .06, 0], fov, W / H); P.dibuja({ eye: [0, 1, D], fov: .02 });
      }
      const u = new Uint8Array(cv.width * cv.height * 4); gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, u); return u;
    };
    const N = pinta(true, 0), B = pinta(true, 1), w = cv.width, h = cv.height, out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, al = 1 - Math.max(0, Math.min(1, (B[a] + B[a + 1] + B[a + 2] - N[a] - N[a + 1] - N[a + 2]) / 765)); for (let k = 0; k < 3; k++) out[o + k] = al > .02 ? N[a + k] / al : 0; out[o + 3] = al * 255; }
    // el color se extiende bajo lo transparente para que no aparezca un halo negro al reducir
    const q = document.createElement('canvas'); q.width = w; q.height = h; q.getContext('2d').putImageData(new ImageData(out, w, h), 0, 0); const r = document.createElement('canvas'); r.width = w / 2; r.height = h / 2; const x = r.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(q, 0, 0, r.width, r.height); return r.toDataURL('image/webp', .9);
  }); fs.writeFileSync(path.join(__dirname, '../../assets/tienda/texturas/hinchas.webp'), Buffer.from(im.split(',')[1], 'base64')); await b.close();
})().catch(e => { console.log(e); process.exit(1); });
