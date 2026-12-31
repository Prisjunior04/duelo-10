// Público de pie alrededor de la competición: cuánta gente va a cada copa, dónde se pone, cómo es cada persona y cómo reacciona. Solo mira el partido: nunca cambia nada en él.
import { esEntreno } from './entrenos.js';
import { clamp, lerp, damp } from './mates.js';
import { CLIPS } from './publicoGL.js';
export const MAX = 240;
/** límites (m): barrera lateral desde la banda, barrera del fondo desde la línea de gol, y pasillo libre detrás de cada arco para que el balón se vea siempre contra el césped */
export const LATERAL = 3, FONDO = 4.4, PASILLO = 6.2;
const F = 17, PASO = F * 4;          // cada persona: 12 números y 5 colores
/** azar propio: la misma copa trae siempre a la misma gente, y el del partido no se toca */
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const semilla = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h; };
/** Gente según la copa. `total`: personas · `cerca`: qué parte se junta junto a las porterías · `final`: bufandas y más hinchas.
    Carrera: crece con cada una de las veinte copas y un poco en cada partido; la final siempre es el día grande. Torneo: cuartos, semifinal y final */
export function aforo(p) {
  if (!p || p.modo === 'precision' || p.modo === 'esquinas' || esEntreno(p.modo)) return { total: 0, cerca: 0, final: false };
  const final = p.ronda === 2; if (p.modo === 'desafio' || p.modo === 'tutorial') return { total: 9, cerca: .3, final: false }; if (p.modo === 'duelo' || p.modo === 'penales') return { total: 28, cerca: .4, final: false };
  if (p.modo === 'torneo') return { total: [46, 96, 230][p.ronda], cerca: [.45, .6, .72][p.ronda], final };
  const t = p.t || 0, i = p.i || 0, n = 13 + t * 4.4 + i * (1.5 + t * .3); return { total: Math.round(Math.min(MAX, final ? n * 1.6 + 34 : n)), cerca: clamp(.32 + t * .018 + (final ? .15 : 0), 0, .74), final };
}
// ---------- colores ----------
const lin = v => Math.round(255 * (v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)), hex = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const PIEL = ['#e3b99c', '#d9a886', '#cd946e', '#c98d66', '#b27750', '#955f3e', '#744730', '#543222'].map(hex), PELO = ['#15110f', '#1c1512', '#2b1d15', '#3d2819', '#5a3a22', '#7c552f', '#b08a50', '#8f8b86', '#6d2f1a'].map(hex);
const ROPA = ['#e9e7e1', '#e9e7e1', '#26282d', '#26282d', '#3a3f48', '#7d828a', '#1f3557', '#2f5d8c', '#7fa3c4', '#8c2f2f', '#b5483a', '#d9a53a', '#3f6b4a', '#6f7f4f', '#5a4632', '#a58b6a', '#c9b79a', '#6b4a70', '#d88b7a', '#2f7f80'].map(hex);
const PANTALON = ['#27344d', '#2f4263', '#46618a', '#1d1e22', '#1d1e22', '#4a4a4d', '#8b7a60', '#b5a588', '#5b5f4a', '#74777c'].map(hex);
const [RELAJADO, CRUZADOS, BOLSILLOS, GRABA, CHARLA, BRAZOS, SALTA, APLAUDE, ALTO, CABEZA, BOCA, PUNO] = Array(CLIPS).keys();
const ORDEN = ['relajado', 'cruzados', 'bolsillos', 'graba', 'charla', 'brazos', 'salta', 'aplaude', 'aplaude_alto', 'cabeza', 'boca', 'puno'];
const sortea = (L, r) => { let x = r() * L.reduce((s, q) => s + q[1], 0); for (const [v, w] of L) if ((x -= w) < 0) return v; return L[0][0]; };
/** peinados (los números son los de blender/06_publico.py; 0 = sin pelo) */
const ELLOS = [[2, 5], [1, 2.6], [3, 1.3], [7, 1.8], [0, .8], [8, .5], [9, .4], [5, .25]], ELLAS = [[4, 3], [5, 2.6], [9, 2], [6, 1.6], [3, .9], [2, .6], [7, .7], [8, .4]];
/**
 * Reparte a la gente en grupos irregulares detrás de las barreras. Función pura: se prueba en Node.
 * Devuelve { n, f, c, grupos }: `f` y `c` son la misma memoria vista como números y como colores.
 */
export function reparte({ total, cerca, final }, { L, banda, clave = '', noche = 0, yo = ['#888888', '#888888'], el = ['#888888', '#888888'], focos = [] }) {
  const r = azar(semilla(clave)), e = (a, b) => a + r() * (b - a), mem = new ArrayBuffer(MAX * PASO), f = new Float32Array(mem), c = new Uint8Array(mem), grupos = [], X = banda + LATERAL + .85, Z = L + FONDO + .85, prof = .3 + 3.6 * total / MAX, aire = lerp(1.9, .12, total / MAX); let n = 0, fallos = 0;
  while (n < total && fallos < 4000) {
    const m = Math.min(total - n, sortea([[1, .5], [2, 2.2], [3, 2.6], [4, 2], [5, 1.1], [6, .5 + total / 90], [8, total / 110]], r)), rad = .30 * Math.sqrt(m) + .22, s = grupos.length + (fallos & 1) & 1 ? -1 : 1, q = Math.pow(r(), 1.5) * (prof + fallos / 900) + rad - .3; let x, z;          // se reparten por los dos lados, y algo más hacia el arco rival, que es lo que se tiene delante
    if (r() < cerca) { const a = r() < .62 ? -1 : 1; if (r() < .55) { x = s * lerp(X - 1, PASILLO + rad + .3, Math.pow(r(), .55)); z = a * (Z + q); } else { x = s * (X + q); z = a * (L + 2.2 - Math.abs(e(-1, 1)) * 6.5); } } else { x = s * (X + q); z = e(-L - 1.5, L * (grupos.length < 4 ? .1 : 1));  }
    if (grupos.some(o => Math.hypot(o.x - x, o.z - z) < o.rad + rad + aire * (.4 + r()) * (1 - fallos / 4000)) || focos.some(o => Math.hypot(o[0] - x, o[1] - z) < rad + .9)) { fallos++; continue; }
    // ---- un grupo: gente que vino junta, con el mismo favorito y casi siempre mirando al mismo sitio
    const g = { x, z, rad: rad + .6, ini: n, n: 0, tarda: e(.02, .60), manda: r() < .5 ? sortea([[BRAZOS, 3], [SALTA, 2.5], [APLAUDE, 2], [ALTO, 1.5], [PUNO, 1]], r) : -1, v: -1 }, h = r(), hincha = h < (final ? .36 : .22) ? 1 : h < (final ? .72 : .40) ? -1 : 0, pts = [];
    for (let k = 0; k < 60 && pts.length < m; k++) { const a = r() * 6.2832, d = Math.sqrt(r()) * rad, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (pts.every(o => Math.hypot(o[0] - px, o[1] - pz) > .50) && (Math.abs(px) > X - .35 || Math.abs(pz) > Z - .35)) pts.push([px, pz]); }
    const hondo = o => Math.max(Math.abs(o[0]) - X, Math.abs(o[1]) - Z); pts.sort((a, b) => hondo(a) - hondo(b));
    for (const [px, pz] of pts) {
      const mujer = r() < .46, nino = r() < .10 && hondo([px, pz]) < rad + 1, mayor = !nino && r() < .16, o = n * F, b = n * PASO + 48, mx = 0, mz = clamp(pz * .55, -L, L), piel = PIEL[r() * PIEL.length | 0], ya = Math.atan2(mx - px, mz - pz) + e(-.30, .30);
      const color = L_ => L_[r() * L_.length | 0], est = sortea(mujer ? ELLAS : ELLOS, r), hc = hincha > 0 ? yo : el, suya = hincha && r() < .62, cam = suya ? hex(hc[0]) : color(ROPA), dos = suya ? hex(hc[1]) : color(ROPA), frio = noche ? .6 : .28, tinta = mayor ? PELO[7] : PELO[Math.pow(r(), 1.25) * 7 | 0], roja = r() < .05 ? PELO[8] : tinta;
      const espera = nino ? sortea([[RELAJADO, 4], [CHARLA, 1]], r) : sortea([[RELAJADO, 3], [CRUZADOS, 2.3], [BOLSILLOS, 2.2], [GRABA, 1.1], [CHARLA, pts.length > 1 ? 1.5 : 0]], r);
      f.set([px, pz, ya, nino ? e(.64, .80) : (mujer ? e(.855, .945) : e(.905, 1.02)), espera, r() * 40, nino ? 0 : Math.pow(r(), 2.2) * (mujer ? .8 : 1.15), sortea([[.70, 3], [.02, 3], [.10, 2], [.30, 1]], r), 0, -99, 0, 1], o);
      const pon = (k, rgb, a) => { const luz = e(.80, 1.10); for (let j = 0; j < 3; j++) c[b + k * 4 + j] = clamp(rgb[j] * luz, 0, 255); c[b + k * 4 + 3] = a; };
      const larga = r() < frio, patron = suya ? sortea([[0, 2], [2, 2], [3, 2], [5, 2], [6, 1]], r) : larga && r() < .5 ? 4 : sortea([[0, 6], [1, 1.2], [3, .5], [5, .9], [6, 1.2]], r);
      pon(0, piel, nino ? 90 : mujer ? 255 : 0); pon(1, cam, 255 * (larga ? 1 : mujer && r() < .3 ? .16 : e(.36, .47))); pon(2, color(PANTALON), 255 * (r() < (noche ? .14 : .36) ? e(.36, .47) : r() < .12 ? .76 : 1)); pon(3, roja, est + 16 * (mujer || nino ? 0 : sortea([[0, 5], [1, 2], [2, 2]], r))); pon(4, est > 6 && est < 9 && !suya && r() < .5 ? hex('#1a1b20') : dos, patron + (hincha && r() < (final ? .4 : .08) ? 16 : 0));
      n++; g.n++;
    }
    g.favor = hincha; if (g.n) grupos.push(g); else fallos++;
  }
  return { n, f, c, grupos };
}
/** tramos de valla [x0, z0, x1, z1]: los dos laterales y las esquinas del fondo, con la zona de detrás de cada arco abierta */
export function barreras(L, banda) {
  const o = [], X = banda + LATERAL, Z = L + FONDO, tira = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.round(l / 2.3); for (let i = 0; i < k; i++) { const a = (i + .01) / k, b = (i + .99) / k; o.push([lerp(x0, x1, a), lerp(z0, z1, a), lerp(x0, x1, b), lerp(z0, z1, b)]); } };
  for (const s of [-1, 1]) { tira(s * X, -Z, s * X, Z); for (const e of [-1, 1]) tira(s * PASILLO, e * Z, s * X, e * Z); } return o;
}
/** qué hace la gente en cada momento, según a quién anima. `p`: cuántos reaccionan · `d`: segundos que dura */
const FIESTA = [[BRAZOS, 3], [SALTA, 3], [ALTO, 1.6], [PUNO, 1.4], [APLAUDE, 1]], PENA = [[CABEZA, 3], [BOCA, 1.4]], PALMAS = [[APLAUDE, 3], [ALTO, 1], [BRAZOS, .8]];
const MODOS = {
  gol: { suyo: [FIESTA, .96], otro: [PENA, .62], nadie: [[[APLAUDE, 3], [BRAZOS, 2], [ALTO, 1.2], [SALTA, 1.4], [BOCA, .8]], .86], d: [1.9, 4.2] },
  parada: { suyo: [[[BRAZOS, 2], [APLAUDE, 3], [PUNO, 1.5], [CABEZA, 1]], .9], otro: [PENA, .8], nadie: [[[CABEZA, 2.4], [BOCA, 2], [APLAUDE, 3.4], [ALTO, .8]], .88], d: [1.4, 3.2] },
  uy: { suyo: [PENA, .9], otro: [[[CABEZA, 1], [BOCA, 1], [APLAUDE, 1]], .6], nadie: [PENA, .78], d: [1.1, 2.2] },
  leve: { suyo: [PALMAS, .42], otro: [PENA, .30], nadie: [[[APLAUDE, 2], [BOCA, 1]], .26], d: [.9, 1.9] },
  saque: { suyo: [PALMAS, .55], otro: [PALMAS, .55], nadie: [PALMAS, .40], d: [1.2, 2.6] }
};
export class Publico {
  constructor(RX, buf) {
    const gl = RX.gl, dv = new DataView(buf), jl = dv.getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))); this.RX = RX; this.J = J; let o = 4 + jl;
    this.mallas = J.niveles.map(q => { const vb = RX.buf(new Uint8Array(buf, o, q.v * 24)); o += q.v * 24; gl.bindVertexArray(null); const ib = new Uint16Array(buf.slice(o, o + q.i * 2)); o += q.i * 2 + 3 & ~3; return { vb, ib, n: q.i }; });
    this.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, J.huesos * 3, J.filas); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, J.huesos * 3, J.filas, gl.RGBA, gl.HALF_FLOAT, new Uint16Array(buf.slice(o, o + J.huesos * 3 * J.filas * 8))); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    this.K = new Float32Array(CLIPS * 4); ORDEN.forEach((n, i) => this.K.set(J.clips[n], i * 4));
    // dos listas ya reservadas (cerca y lejos): lo único que se envía durante el partido, y solo cuando cambia algo
    const quad = RX.buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); this.listas = this.mallas.map(m => {
      const u = new Uint32Array(MAX * F), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, u.byteLength, gl.DYNAMIC_DRAW); const por = l => { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); }, v = gl.createVertexArray(), vs = gl.createVertexArray();
      gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); [[3, gl.SHORT, true, 0], [3, gl.BYTE, true, 8], [3, gl.BYTE, true, 12], [4, gl.UNSIGNED_BYTE, false, 16], [4, gl.UNSIGNED_BYTE, false, 20]].forEach(([n, t, nor, off], l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nor, 24, off); });
      gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let k = 0; k < 3; k++) { por(5 + k); gl.vertexAttribPointer(5 + k, 4, gl.FLOAT, false, PASO, k * 16); } for (let k = 0; k < 5; k++) { por(8 + k); gl.vertexAttribPointer(8 + k, 4, gl.UNSIGNED_BYTE, true, PASO, 48 + k * 4); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.ib, gl.STATIC_DRAW);
      gl.bindVertexArray(vs); RX.attr(0, quad, 2); gl.bindBuffer(gl.ARRAY_BUFFER, b); por(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, PASO, 0); gl.bindVertexArray(null); return { u, b, v, vs, m, n: 0 };
    });
    this.bv = gl.createVertexArray(); this.bb = gl.createBuffer(); gl.bindVertexArray(this.bv); RX.attr(0, quad, 2); gl.bindBuffer(gl.ARRAY_BUFFER, this.bb); gl.bufferData(gl.ARRAY_BUFFER, 16, gl.STATIC_DRAW); RX.attr(1, this.bb, 4, gl.FLOAT, 0, 0, 1); gl.bindVertexArray(null);
    this.n = this.nb = 0; this.grupos = []; this.t = 0; this.reloj = [0, 0]; this.mira = [0, 1, 0]; this.nivel = 3; this.clave = null; this.fiesta = false; this.sig = 0; this.eco = 1; this.r = azar(1);
  }
  /** prepara el público de un partido. Aquí se crea todo; durante el juego no se reserva memoria */
  arma(af, donde) {
    const clave = [donde.clave, af.total, donde.L, donde.noche, donde.yo, donde.el].join(); this.fiesta = false; this.eco = clamp(.5 + af.total / 200, .5, 1); if (clave === this.clave) { for (let i = 0; i < this.n; i++) this.f[i * F + 9] = -99; this.sucio = true; return; }
    this.clave = clave; Object.assign(this, reparte(af, donde)); this.u = new Uint32Array(this.f.buffer); this.r = azar(semilla(clave) ^ 77); this.sucio = true; const b = af.total ? barreras(donde.L, donde.banda) : [], gl = this.RX.gl; this.nb = b.length; if (b.length) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(b.flat()), gl.STATIC_DRAW); }
  }
  // ---------- reacciones ----------
  /** `tipo`: el mismo nombre del sonido que está sonando · `v`: su fuerza · `mio`: la jugada favorece al jugador */
  reacciona(tipo, v = 1, mio = true) {
    if (!this.n) return; const copa = tipo === 'campeon_publico'; if (copa) this.fiesta = true; const M = tipo === 'gol' || copa ? MODOS.gol : tipo === 'gol_rival' ? v < .6 ? MODOS.saque : MODOS.gol : tipo === 'paradon' ? MODOS.parada : tipo === 'uy' ? MODOS.uy : MODOS.leve, lado = mio ? 1 : -1;
    for (const g of this.grupos) { const [L, p] = copa ? M.suyo : !g.favor ? M.nadie : g.favor === lado ? M.suyo : M.otro, k = this.nivel > 1 || g.v === 0 ? 1 : this.nivel ? .7 : .45; for (let i = g.ini; i < g.ini + g.n; i++) if (this.r() < p * k) this.actua(i, g, L, g.tarda, M.d); }
  }
  /** una persona empieza una reacción. Quien ya está en una la termina: nadie salta de una pose a otra */
  actua(i, g, L, tarda, d) {
    const o = i * F, f = this.f, r = this.r; if (this.t > f[o + 9] && this.t < f[o + 9] + f[o + 10]) return; const c = g.manda >= 0 && (L === FIESTA) && r() < .55 ? g.manda : sortea(L, r), dura = d[0] + r() * (d[1] - d[0]);
    f[o + 8] = c; f[o + 9] = this.t + tarda + r() * .38; f[o + 10] = dura; f[o + 11] = .86 + r() * .28; this.sucio = true;
  }
  // ---------- cada fotograma ----------
  /** `nivel` 3..0: lo primero que se recorta si el teléfono va justo. 2: los de lejos dejan de balancearse · 1: tampoco los de cerca, y sin sombras · 0: además, la mitad de los grupos. Las reacciones siguen siempre */
  baja() { if (!this.n || this.nivel <= 0) return false; this.nivel--; this.sucio = true; return true; }
  paso(dt, ball) {
    if (!this.n) return; this.t += dt; if (this.t > 3000) { for (let i = 0; i < this.n; i++) this.f[i * F + 9] -= this.t; this.t = 0; this.sig = 0; this.sucio = true; } if (this.nivel > 1) this.reloj[0] += dt; if (this.nivel > 2) this.reloj[1] += dt; for (let i = 0; i < 3; i++) this.mira[i] = damp(this.mira[i], clamp(ball[i], -14, 14), 5, dt);
    if (this.fiesta && this.t > this.sig) { this.sig = this.t + .3; const r = this.r; for (let k = 0; k < 5; k++) { const g = this.grupos[r() * this.grupos.length | 0]; this.actua(g.ini + (r() * g.n | 0), g, FIESTA, 0, MODOS.gol.d); } }
  }
  /** decide qué grupos se ven y con cuánto detalle. Solo si algo cambia se vuelve a llenar la lista */
  elige(ojo, fov) {
    const m = this.RX.F.vp, ex = Math.hypot(m[0], m[4], m[8]), ey = Math.hypot(m[1], m[5], m[9]), corte = [.40, .22, .16, .125][this.nivel], tan = Math.tan(fov / 2); let cambia = this.sucio;
    for (let k = 0; k < this.grupos.length; k++) {
      const g = this.grupos[k], x = g.x, z = g.z, y = 1, R = g.rad + .7, w = m[3] * x + m[7] * y + m[11] * z + m[15], cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13]; let v = 2;
      if (w > -R && Math.abs(cx) < w + R * (ex + 1) && Math.abs(cy) < w + R * (ey + 1) && !(this.nivel < 1 && k & 1)) { const q = .9 / (Math.max(.5, w) * tan); v = q > corte * (g.v === 0 ? .93 : 1) ? 0 : 1; } if (v !== g.v) { g.v = v; cambia = true; }
    }
    if (!cambia) return; this.sucio = false; const gl = this.RX.gl, u = this.u; for (const l of this.listas) l.n = 0;
    for (const g of this.grupos) if (g.v < 2) { const l = this.listas[g.v], a = g.ini * F, b = a + g.n * F; let o = l.n * F; for (let i = a; i < b; i++) l.u[o++] = u[i]; l.n += g.n; }
    for (const l of this.listas) if (l.n) { gl.bindBuffer(gl.ARRAY_BUFFER, l.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, l.u, 0, l.n * F); }
  }
  dibuja(cam) {
    if (!this.n) return; this.elige(cam.eye, cam.fov); const { RX, J } = this, gl = RX.gl, u = RX.use('gente'); RX.bind(5, this.tex); gl.uniform1i(u.tH, 5); gl.uniform4fv(u.uK, this.K); gl.uniform4f(u.uMira, this.mira[0], this.mira[1], this.mira[2], 0); gl.uniform3fv(u.uCu, J.cuello); gl.uniform3fv(u.uOjo, J.ojo); gl.disable(gl.CULL_FACE);
    this.listas.forEach((l, k) => { if (!l.n) return; gl.uniform2f(u.uRel, this.t, this.reloj[k]); gl.uniform1i(u.uFino, k ? 0 : 1); gl.bindVertexArray(l.v); gl.drawElementsInstanced(gl.TRIANGLES, l.m.n, gl.UNSIGNED_SHORT, 0, l.n); }); gl.enable(gl.CULL_FACE);
  }
  /** sombras sobre el césped (después de pintarlo) */
  sombras() { if (!this.n || this.nivel < 2) return; const { RX } = this, gl = RX.gl, u = RX.use('sombraGente'); gl.uniform1f(u.uNo, RX.F.noche); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); for (const l of this.listas) if (l.n) { gl.bindVertexArray(l.vs); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.n); } gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }
  vallas() { if (!this.nb) return; const { RX } = this, gl = RX.gl; RX.use('barrera'); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.bv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nb); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }
}
