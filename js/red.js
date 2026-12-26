// Malla del arco: tela de cuerdas simulada por posiciones (PBD) con choque real contra el balón.
// Es una sola bolsa (fondo, techo y laterales comparten nudos en las aristas), así la tensión pasa de un paño a otro.
// Lo que se ve es la malla hexagonal (clase Hexagonos): sus nudos van cosidos a esa tela y se deforman con ella.
// Coordenadas locales: línea de gol en z = 0, el fondo en z = -D. No depende del resto del juego: se puede probar en Node.
const M_BALON = .43;
/** masa de cada nudo (kg), holgura del paño, elasticidad de la cuerda (m/N) y estiramiento máximo junto al balón. MEMORIA: tensión (1/s²) que devuelve el paño a su forma */
const MASA = .012, HOLGURA = 1.004, FLEX = 6e-6, LIMITE = 1.05, CUERDA = .006, BOCA = -.09, MEMORIA = 30;
export const PANOS = ['fondo', 'techo', 'lateral', 'lateral'];
export class Red {
  constructor({ X, Y, D, celda = .15, radio = .06 }) {
    const nx = Math.round(2 * X / celda), ny = Math.round(Y / celda), nz = Math.round(D / celda), id = new Map(), P = [], pin = [], pano = []; this.dim = [nx, ny, nz]; this.med = [X, Y, D];
    // forma tensada: solo las esquinas de atrás están sujetas, así que los bordes se curvan hacia dentro y el techo cuelga en el centro
    const forma = (a, t, c) => { const u = 2 * a - 1, ca = 1 - u * u, cc = 4 * c * (1 - c), z0 = radio + .006, top = Y + .05 * t - .10 * 4 * t * (1 - t) - .27 * ca * Math.pow(t, 1.5); return [u * (X - .19 * cc * Math.pow(t, 1.5)), .03 + (top - .03) * c, -z0 - (D - z0) * t + t * t * (cc * (.10 + .10 * u * u) + .16 * ca * c * c)]; };
    // cada nudo se identifica por (columna, profundidad, altura); los de las aristas salen una sola vez
    const nodo = (i, k, j, pn) => {
      const c = i + ',' + k + ',' + j; if (id.has(c)) return id.get(c); const n = P.length / 3; id.set(c, n);
      P.push(...forma(i / nx, k / nz, j / ny)); pin.push(k === 0 || j === 0 || (k === nz && j === ny && (i === 0 || i === nx)) ? 1 : 0); pano.push(pn); return n;
    };
    this.nodo = (i, k, j) => id.get(i + ',' + k + ',' + j); const E = new Map(), une = (a, b, gruesa) => { const c = Math.min(a, b) + '_' + Math.max(a, b); if (!E.has(c)) E.set(c, [a, b, gruesa ? 1 : 0]); else if (gruesa) E.get(c)[2] = 1; };
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const a = nodo(i, nz, j, 0); if (i) une(a, nodo(i - 1, nz, j, 0), j === ny || j === 0); if (j) une(a, nodo(i, nz, j - 1, 0), i === 0 || i === nx); }
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const a = nodo(i, k, ny, 1); if (i) une(a, nodo(i - 1, k, ny, 1), k === 0); if (k) une(a, nodo(i, k - 1, ny, 1), i === 0 || i === nx); }
    for (const i of [0, nx]) for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) { const a = nodo(i, k, j, i ? 3 : 2); if (k) une(a, nodo(i, k - 1, j, i ? 3 : 2), j === 0); if (j) une(a, nodo(i, k, j - 1, i ? 3 : 2), k === 0); }
    const N = this.N = P.length / 3, L = [...E.values()]; this.E = L.length; this.x = Float64Array.from(P); this.v = new Float64Array(N * 3); this.q = new Float64Array(N * 3); this.pano = Uint8Array.from(pano);
    // orden de colores: las cuerdas seguidas no comparten nudo, y la tensión avanza igual hacia todos los lados
    const col = L.map(([a, b, g], e) => { const p = P, h = Math.abs(p[a * 3] - p[b * 3]) > .04 ? 0 : Math.abs(p[a * 3 + 1] - p[b * 3 + 1]) > .04 ? 2 : 4; return [h + (Math.min(a, b) & 1), a, b, g]; }).sort((a, b) => a[0] - b[0]);
    this.a = Int32Array.from(col, c => c[1]); this.b = Int32Array.from(col, c => c[2]); this.gruesa = Uint8Array.from(col, c => c[3]); this.w = Float64Array.from(pin, (p, i) => p ? 0 : 1 / MASA); this.l = new Float64Array(this.E);
    for (let e = 0; e < this.E; e++) { const a = this.a[e], b = this.b[e]; this.l[e] = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) * (this.gruesa[e] ? 1 : HOLGURA); if (this.gruesa[e]) for (const n of [a, b]) if (this.w[n]) this.w[n] = 1 / (MASA * 2.2); }
    const tr = [], cara = (a, b, d, e) => tr.push(a * 3, b * 3, d * 3, a * 3, d * 3, e * 3), O = this.nodo; for (let i = 0; i < nx; i++) { for (let j = 0; j < ny; j++) cara(O(i, nz, j), O(i + 1, nz, j), O(i + 1, nz, j + 1), O(i, nz, j + 1)); for (let k = 0; k < nz; k++) cara(O(i, k, ny), O(i + 1, k, ny), O(i + 1, k + 1, ny), O(i, k + 1, ny)); }
    for (const i of [0, nx]) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) cara(O(i, k, j), O(i, k + 1, j), O(i, k + 1, j + 1), O(i, k, j + 1)); this.tri = Int32Array.from(tr); this.rechazos = 0;
    const ady = Array.from({ length: N }, () => []); for (let e = 0; e < this.E; e++) { ady[this.a[e]].push(e); ady[this.b[e]].push(e); } this.ady = ady;
    this.marca = new Int32Array(this.E); this.sello = 0; this.cn = new Int32Array(N); this.ce = new Int32Array(this.E); this.caja = [X + 1.1, Y + 1, D + 1.3]; this.reposo = this.x.slice(); this.dormida = false; this.calma = 0; this.toque = null; this.sinTocar = 9; this.f = new Float32Array(N * 3); this.nueva = true; this.dormida = true; this.copia();
  }
  copia() { this.f.set(this.x); this.nueva = true; }
  cerca(p) { const c = this.caja; return Math.abs(p[0]) < c[0] && p[1] < c[1] && p[2] < .35 && p[2] > -c[2]; }
  /** avanza `h` segundos. `bola` = { p, v, w, r } en coordenadas locales, o null. Cambia la bola si la malla la frena. */
  paso(h, bola, roce = 2.0) {
    const { x, v, q, w, a, b, l, N, E, gruesa } = this, toca = bola && this.cerca(bola.p); this.sinTocar += h; if (this.dormida) { if (!toca || Math.hypot(bola.v[0], bola.v[1], bola.v[2]) < .15 || !this.roza(bola)) return false; this.dormida = false; this.calma = 0; }
    const g = MEMORIA * h, z = this.reposo, d = Math.max(0, 1 - roce * h), ih = 1 / h; let mx = 0;
    // amortiguación interna: las cuerdas vecinas igualan su velocidad y la onda se apaga al propagarse
    const ka = Math.min(.45, 8 * h); for (let e = 0; e < E; e++) { const i = a[e] * 3, j = b[e] * 3, wi = w[a[e]], wj = w[b[e]]; if (!wi || !wj) continue; for (let c = 0; c < 3; c++) { const u = (v[j + c] - v[i + c]) * ka * .5; v[i + c] += u; v[j + c] -= u; } }
    for (let i = 0; i < N; i++) { const k = i * 3; q[k] = x[k]; q[k + 1] = x[k + 1]; q[k + 2] = x[k + 2]; if (!w[i]) continue; v[k] = (v[k] + (z[k] - x[k]) * g) * d; v[k + 1] = (v[k + 1] + (z[k + 1] - x[k + 1]) * g) * d; v[k + 2] = (v[k + 2] + (z[k + 2] - x[k + 2]) * g) * d; x[k] += v[k] * h; x[k + 1] += v[k + 1] * h; x[k + 2] += v[k + 2] * h; if (x[k + 1] < .012) x[k + 1] = .012; }
    const al = FLEX * ih * ih; for (let it = 0; it < 2; it++) for (let e = 0; e < E; e++) this.tensa(e, l[e], al);
    if (toca) {
      // garantía: el balón solo cambia de lado por la boca del arco. Si un paso lo dejara al otro lado de la malla, ese paso se deshace y el balón pierde el impulso
      const p = bola.p, V = bola.v, a0 = [p[0] - V[0] * h, p[1] - V[1] * h, p[2] - V[2] * h], u = this.ult, sigue = u && Math.hypot(u[0] - a0[0], u[1] - a0[1], u[2] - a0[2]) < .06, p0 = sigue ? u : a0, y = this.y || (this.y = new Float64Array(N * 3)); y.set(x); x.set(q); const antes = p0[2] < BOCA && this.dentro(p0); x.set(y); this.choca(bola, h);
      const pf = bola.p; if (p0[2] < BOCA && pf[2] < BOCA && this.dentro(pf) !== antes) { this.rechazos++; x.set(q); bola.p = p0.slice(); for (let c = 0; c < 3; c++) bola.v[c] *= -.12; for (let k = 0; k < N * 3; k++) v[k] *= .5; } this.ult = bola.p.slice();
    } else this.ult = null;
    for (let i = 0; i < N; i++) { if (!w[i]) continue; const k = i * 3; v[k] = (x[k] - q[k]) * ih; v[k + 1] = (x[k + 1] - q[k + 1]) * ih; v[k + 2] = (x[k + 2] - q[k + 2]) * ih; const s = v[k] * v[k] + v[k + 1] * v[k + 1] + v[k + 2] * v[k + 2]; if (s > mx) mx = s; }
    if (mx < .006 && (this.sinTocar > .3 || !bola || Math.hypot(bola.v[0], bola.v[2]) < .12)) { if ((this.calma += h) > .4) { this.dormida = true; v.fill(0); } } else this.calma = 0; this.nueva = true; return true;
  }
  /** una cuerda solo tira, nunca empuja */
  tensa(e, L, al) {
    const { x, w } = this, ia = this.a[e], ib = this.b[e], i = ia * 3, j = ib * 3, wi = w[ia], wj = w[ib], W = wi + wj; if (!W) return; const dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2], s = dx * dx + dy * dy + dz * dz; if (s <= L * L) return;
    const n = Math.sqrt(s), k = (n - L) / (n * (W + al)); x[i] += dx * k * wi; x[i + 1] += dy * k * wi; x[i + 2] += dz * k * wi; x[j] -= dx * k * wj; x[j + 1] -= dy * k * wj; x[j + 2] -= dz * k * wj;
  }
  roza(o) { const x = this.x, R = o.r + .16, p = o.p; for (let k = 0; k < x.length; k += 3) { const dx = x[k] - p[0], dy = x[k + 1] - p[1], dz = x[k + 2] - p[2]; if (dx * dx + dy * dy + dz * dz < R * R) return true; } return false; }
  /** choque balón-malla: isla local con varias pasadas de tensión y contacto; el balón reparte su masa con los nudos */
  choca(o, h) {
    const { x, w, l, ady, marca, cn, ce, gruesa } = this, p0 = o.p, wb = 1 / M_BALON, Rc = o.r + CUERDA, Rn = .62; let nn = 0, ne = 0, bx = p0[0], by = p0[1], bz = p0[2], hit = false, best = 9, bi = -1; const S = ++this.sello;
    for (let i = 0; i < this.N; i++) { const k = i * 3, dx = x[k] - bx, dy = x[k + 1] - by, dz = x[k + 2] - bz, s = dx * dx + dy * dy + dz * dz; if (s < Rn * Rn) { cn[nn++] = i; if (s < best) { best = s; bi = i; } for (const e of ady[i]) if (marca[e] !== S) { marca[e] = S; ce[ne++] = e; } } }
    if (!nn || best > (Rc + .13) ** 2) return;
    // F: lado del balón donde está la malla. Se recuerda entre pasos para que ninguna cuerda resbale por el ecuador y quede detrás
    let F = this.frente; if (!F || this.sinTocar > .05) { const q = Math.hypot(o.v[0], o.v[1], o.v[2]) || 1; F = this.frente = [o.v[0] / q, o.v[1] / q, o.v[2] / q]; } const fx = F[0], fy = F[1], fz = F[2]; let sx = 0, sy = 0, sz = 0;
    const saca = (i, j, u) => { // aparta de la esfera el punto u de la cuerda i-j (o el nudo i si j < 0)
      const A = i * 3, B = j < 0 ? A : j * 3, m = 1 - u, dx = x[A] * m + x[B] * u - bx, dy = x[A + 1] * m + x[B + 1] * u - by, dz = x[A + 2] * m + x[B + 2] * u - bz, s = dx * dx + dy * dy + dz * dz; if (s >= Rc * Rc || s < 1e-10) return;
      const n = Math.sqrt(s), wi = w[i], wj = j < 0 ? 0 : w[j], W = (j < 0 ? wi : wi * m * m + wj * u * u) + wb, mi = j < 0 ? 1 : m; let ux = dx / n, uy = dy / n, uz = dz / n; const c = ux * fx + uy * fy + uz * fz; hit = true;
      if (false) { const e = .7 - c; ux += fx * e; uy += fy * e; uz += fz * e; const q = 1 / (Math.hypot(ux, uy, uz) || 1); ux *= q; uy *= q; uz *= q; } const t = dx * ux + dy * uy + dz * uz, k = (Math.sqrt(t * t - s + Rc * Rc) - t) / W;
      x[A] += ux * k * wi * mi; x[A + 1] += uy * k * wi * mi; x[A + 2] += uz * k * wi * mi; if (j >= 0) { x[B] += ux * k * wj * u; x[B + 1] += uy * k * wj * u; x[B + 2] += uz * k * wj * u; } bx -= ux * k * wb; by -= uy * k * wb; bz -= uz * k * wb; sx -= ux * k; sy -= uy * k; sz -= uz * k;
    };
    for (let it = 0; it < 7; it++) {
      for (let c = 0; c < ne; c++) this.tensa(ce[c], l[ce[c]] * (gruesa[ce[c]] ? 1.012 : LIMITE / HOLGURA), 0);
      for (let c = 0; c < nn; c++) saca(cn[c], -1, 0);
      for (let c = 0; c < ne; c++) { const i = this.a[ce[c]], j = this.b[ce[c]], A = i * 3, B = j * 3, ex = x[B] - x[A], ey = x[B + 1] - x[A + 1], ez = x[B + 2] - x[A + 2], L = ex * ex + ey * ey + ez * ez || 1e-9, u = ((bx - x[A]) * ex + (by - x[A + 1]) * ey + (bz - x[A + 2]) * ez) / L; if (u > .04 && u < .96) saca(i, j, u); }
    }
    if (!hit) return; { const q = Math.hypot(sx, sy, sz) || 1, a = .12; F[0] += (-sx / q - F[0]) * a; F[1] += (-sy / q - F[1]) * a; F[2] += (-sz / q - F[2]) * a; const l_ = Math.hypot(F[0], F[1], F[2]) || 1; F[0] /= l_; F[1] /= l_; F[2] /= l_; } const v = o.v, v0 = Math.hypot(v[0], v[1], v[2]), n = Math.hypot(sx, sy, sz) || 1, ux = sx / n, uy = sy / n, uz = sz / n, vn0 = v[0] * ux + v[1] * uy + v[2] * uz;          // u: hacia donde la malla empuja al balón
    v[0] += (bx - p0[0]) / h; v[1] += (by - p0[1]) / h; v[2] += (bz - p0[2]) / h; o.p = [bx, by, bz]; let vn = v[0] * ux + v[1] * uy + v[2] * uz;
    // las fibras rozan entre sí al estirarse: devuelven solo una parte de la energía
    if (vn > .3) { const k = Math.exp(-26 * h) , nv = .3 + (vn - .3) * k, dv = nv - vn; v[0] += ux * dv; v[1] += uy * dv; v[2] += uz * dv; vn = nv; }
    const vf = Math.hypot(v[0], v[1], v[2]), tope = Math.max(v0, 2.5); if (vf > tope) for (let c = 0; c < 3; c++) v[c] *= tope / vf;          // la malla nunca acelera el balón
    // fricción: la malla agarra el balón, frena el deslizamiento y el giro
    const tx = v[0] - ux * vn, ty = v[1] - uy * vn, tz = v[2] - uz * vn, vt = Math.hypot(tx, ty, tz); if (vt > .01) { const f = Math.min(vt, .30 * Math.max(0, vn - vn0) + 2.2 * h) / vt; v[0] -= tx * f; v[1] -= ty * f; v[2] -= tz * f; } const gi = Math.exp(-9 * h); o.w[0] *= gi; o.w[1] *= gi; o.w[2] *= gi;
    if (this.sinTocar > .25) { const f = Math.max(0, -vn0); if (f > .6) { this.toque = { p: [p0[0] - ux * o.r, p0[1] - uy * o.r, p0[2] - uz * o.r], n: [-ux, -uy, -uz], f, v: v0, pano: PANOS[this.pano[bi]], nudo: bi, golpe: true }; } } this.sinTocar = 0;
  }
  /** ¿el punto está dentro de la bolsa deformada? Cuenta cuántas veces un rayo vertical cruza la malla (corrido un pelo para que nunca pase justo por un nudo) */
  dentro(p) {
    const { x, tri } = this, X = p[0] + 1.37e-5, Y = p[1], Z = p[2] + 2.11e-5; let c = 0;
    for (let t = 0; t < tri.length; t += 3) {
      const a = tri[t], b = tri[t + 1], d = tri[t + 2], ax = x[a] - X, bx = x[b] - X, dx = x[d] - X; if ((ax > 0 && bx > 0 && dx > 0) || (ax < 0 && bx < 0 && dx < 0)) continue; const az = x[a + 2] - Z, bz = x[b + 2] - Z, dz = x[d + 2] - Z;
      const A = bx * dz - bz * dx, B = dx * az - dz * ax, C = ax * bz - az * bx; if ((A > 0) !== (B > 0) || (B > 0) !== (C > 0)) continue; const W = A + B + C; if (W && (A * x[a + 1] + B * x[b + 1] + C * x[d + 1]) / W > Y) c++;
    } return (c & 1) === 1;
  }
  /** desplazamiento máximo respecto al reposo y el nudo donde ocurre (para pruebas) */
  bolsa() { let m = 0, n = -1; for (let i = 0; i < this.N; i++) { const k = i * 3, d = Math.hypot(this.x[k] - this.reposo[k], this.x[k + 1] - this.reposo[k + 1], this.x[k + 2] - this.reposo[k + 2]); if (d > m) { m = d; n = i; } } return { m, n }; }
}
/** malla de hexágonos cosida a la tela: cada nudo es una mezcla fija de los cuatro nudos de su celda */
export class Hexagonos {
  constructor(red, paso = .152) {
    const [nx, ny, nz] = red.dim, [X, Y, D] = red.med, Q = [], W = [], L = [], g = [], O = red.nodo, S = 2 * D + 2 * X;
    const pon = (n, u, v) => { Q.push(...n); W.push((1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v); return Q.length / 4 - 1; }, celda = (s, n) => { const f = Math.min(Math.max(s, 0), 1) * n, i = Math.min(n - 1, Math.floor(f)); return [i, f - i]; };
    // laterales y fondo son una sola tira continua que rodea el arco; el techo va aparte
    const tira = (s, h) => { const [j, v] = celda(h / Y, ny); if (s < D) { const [k, u] = celda(s / D, nz); return pon([O(0, k, j), O(0, k + 1, j), O(0, k + 1, j + 1), O(0, k, j + 1)], u, v); } if (s > D + 2 * X) { const [k, u] = celda((S - s) / D, nz); return pon([O(nx, k, j), O(nx, k + 1, j), O(nx, k + 1, j + 1), O(nx, k, j + 1)], u, v); } const [i, u] = celda((s - D) / (2 * X), nx); return pon([O(i, nz, j), O(i + 1, nz, j), O(i + 1, nz, j + 1), O(i, nz, j + 1)], u, v); };
    const techo = (s, h) => { const [i, u] = celda(s / (2 * X), nx), [k, v] = celda(h / D, nz); return pon([O(i, k, ny), O(i + 1, k, ny), O(i + 1, k + 1, ny), O(i, k + 1, ny)], u, v); };
    const teje = (A, H, pone) => { // hexágonos de punta: cada nudo tiene una cuerda vertical y dos inclinadas; en el borde se cortan
      const nc = Math.round(A / paso), w = A / nc, nf = Math.round(H / (paso * .866)), f = H / nf, a = f * 2 / 3, id = new Map(); const nudo = (x, y) => { const c = Math.round(x * 2e3) + ',' + Math.round(y * 2e3); if (!id.has(c)) id.set(c, pone(x, y)); return id.get(c); };
      const une = (x0, y0, x1, y1) => { for (const [lo, hi, e] of [[0, A, 0], [0, H, 1]]) { const p = e ? y0 : x0, q = e ? y1 : x1; let t0 = 0, t1 = 1; if (Math.abs(q - p) < 1e-9) { if (p < lo - 1e-9 || p > hi + 1e-9) return; continue; } const u = (lo - p) / (q - p), v = (hi - p) / (q - p); t0 = Math.max(0, Math.min(u, v)); t1 = Math.min(1, Math.max(u, v)); if (t1 - t0 < 1e-6) return; const dx = x1 - x0, dy = y1 - y0; [x0, y0, x1, y1] = [x0 + dx * t0, y0 + dy * t0, x0 + dx * t1, y0 + dy * t1]; } L.push(nudo(x0, y0), nudo(x1, y1)); g.push(0); };
      for (let r = -1; r <= nf + 1; r++) for (let c = -1; c <= nc + 1; c++) { const x = (c + (r & 1 ? .5 : 0)) * w, y = r * f; une(x, y, x, y + a); une(x, y + a, x + w / 2, y + f); une(x, y + a, x - w / 2, y + f); }
    }; teje(S, Y, tira); teje(2 * X, D, techo); this.nudos = Q.length / 4;
    // relinga: la cuerda gruesa que recorre postes, travesaño, suelo y esquinas
    const pos = new Map(), n1 = n => { if (!pos.has(n)) { pos.set(n, Q.length / 4); Q.push(n, n, n, n); W.push(1, 0, 0, 0); } return pos.get(n); }; for (let e = 0; e < red.E; e++) if (red.gruesa[e]) { L.push(n1(red.a[e]), n1(red.b[e])); g.push(1); }
    this.q = Int32Array.from(Q, n => n * 3); this.w = Float32Array.from(W); this.l = Int32Array.from(L); this.gruesa = Float32Array.from(g); this.N = Q.length / 4; this.E = g.length; this.p = new Float32Array(this.N * 3); this.d = new Float32Array(this.E * 6);
  }
  /** lleva la malla a la forma `f` de la tela. `b`: centro del balón en coordenadas del arco; las cuerdas lo rodean, no lo cortan */
  calcula(f, b, r = .11) {
    const { q, w, p, l, d, N, E } = this, R = r + .009; for (let i = 0; i < N; i++) { const k = i * 4, a = q[k], c = q[k + 1], e = q[k + 2], g = q[k + 3], A = w[k], B = w[k + 1], C = w[k + 2], D = w[k + 3], j = i * 3; for (let m = 0; m < 3; m++) p[j + m] = f[a + m] * A + f[c + m] * B + f[e + m] * C + f[g + m] * D; if (b) { const x = p[j] - b[0], y = p[j + 1] - b[1], z = p[j + 2] - b[2], s = x * x + y * y + z * z; if (s < R * R && s > 1e-8) { const u = R / Math.sqrt(s); p[j] = b[0] + x * u; p[j + 1] = b[1] + y * u; p[j + 2] = b[2] + z * u; } } }
    for (let e = 0, k = 0; e < E; e++) { const i = l[e * 2] * 3, j = l[e * 2 + 1] * 3; d[k++] = p[i]; d[k++] = p[i + 1]; d[k++] = p[i + 2]; d[k++] = p[j]; d[k++] = p[j + 1]; d[k++] = p[j + 2]; }
  }
}
