// Entrenamiento «Esquinas»: una diana de red en cada esquina del arco y veinte intentos para meter un gol en las cuatro. El balón vuela con la física del partido; aquí se decide si entró en una diana y se dibujan.
import { M, clamp, lerp } from './mates.js';
import { Reto } from './retos.js';
export const INTENTOS = 20, RADIO = .42;
/** centros de las cuatro dianas, pegadas a los postes. i: 0 y 1 arriba, 2 y 3 abajo */
export const dianas = ({ X, Y }) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([l, a], i) => ({ i, l, a, x: l * (X - RADIO - .12), y: a > 0 ? Y - RADIO - .14 : RADIO + .1, n: 0, t: 9 }));
/** diana por la que pasa el centro del balón al cruzar la línea en (x, y), o null */
export const cual = (L, x, y) => L.find(d => Math.hypot(d.x - x, d.y - y) <= RADIO) || null;
const VACIA = { hechas: 0, tiros: 0 };
/** ¿`a` es mejor que `b`? Primero cuentan las esquinas; con las cuatro, menos intentos */
export const supera = (a, b) => a.hechas > b.hechas || a.hechas === 4 && b.hechas === 4 && a.tiros < b.tiros;
export function marcaDe(store) { try { const o = JSON.parse(store.get('reto-esquinas') || '{}'), h = Number(o.hechas), t = Number(o.tiros); return h >= 1 && h <= 4 && t >= h && t <= INTENTOS ? { hechas: Math.floor(h), tiros: Math.floor(t) } : { ...VACIA }; } catch (_) { return { ...VACIA }; } }
export class Esquinas extends Reto {
  constructor(m) { super('esquinas', m); this.marca = marcaDe(m.store); m.nivel(0, 1); }
  prepara() { this.L ||= dianas(this.m.st.arco); this.m.pinta(this); }
  get hechas() { return this.L.filter(d => d.n).length; }
  get completo() { return this.hechas === 4; }
  disparo() { super.disparo(); this.ant = this.m.ball.p.slice(); }
  sigue() {
    if (this.fase !== 'vuelo') return; const { ball, st, G } = this.m, a = this.ant, p = ball.p, L = -st.linea; this.ant = p.slice(); if (!(a[2] > L && p[2] <= L)) return;
    const u = clamp((a[2] - L) / Math.max(a[2] - p[2], 1e-6), 0, 1), x = lerp(a[0], p[0], u), y = lerp(a[1], p[1], u); if (Math.abs(x) >= st.arco.X || y >= st.arco.Y) return; const d = cual(this.L, x, y); if (d) { d.t = 0; ball.v = [ball.v[0] * .1, ball.v[1] * .1, ball.v[2] * .12]; ball.w = [0, 0, 0]; } G.live = false; this.resuelve('gol', d);          // la red de la diana frena el balón, que cae dentro del arco
  }
  gol() {}
  paso(dt) { for (const d of this.L) d.t += dt; super.paso(dt); }
  resuelve(como, d = null) {
    const { m } = this, nueva = !!d && !d.n; if (d) d.n++; this.fase = 'pausa'; this.queda = nueva ? 1.4 : 1; this.hechos.push({ ok: nueva, como }); 
    if (nueva) { m.exito(); m.avisa(this.completo ? '¡Las cuatro esquinas!' : `¡Diana! ${this.hechas} de 4`, 1500); } else m.avisa(d ? 'Esa esquina ya la tenías' : { gol: 'Gol, pero fuera de las dianas', atajado: 'Atajado', palo: 'Al palo', fuera: m.G.tiro && m.G.tiro.motivo || 'Afuera' }[como], 1400); m.pinta(this);
  }
  siguiente() { if (this.completo || this.hechos.length >= INTENTOS) return this.acaba(); this.prepara(); this.saca(); }
  acaba() { this.fase = 'fin'; const y = { hechas: this.hechas, tiros: this.hechos.length }; this.record = supera(y, this.marca); if (this.record) { this.marca = y; this.m.store.set('reto-esquinas', JSON.stringify(y)); } this.m.fin(this); }
}
// ---------- dibujo ----------
const NEGRO = [.012, .012, .014], AMARILLO = [.95, .74, .03], VERDE = [.05, .62, .16];
/** bolsa de la diana: r 0 (fondo) a 1 (aro). El origen está en lo alto del aro, de donde cuelga */
const bolsa = (r, g) => { const h = 1 - r * r; return [Math.cos(g) * r * RADIO, Math.sin(g) * r * RADIO - RADIO - .15 * h, -.30 * h ** .8]; };
function armazon(color, d, { X, Y }) {
  const o = { pos: [], nor: [], uv: [], col: [], idx: [], name: 'diana' }, pon = (p, n, c) => { o.pos.push(...p); o.nor.push(...n); o.uv.push(0, 0); o.col.push(...c, 1); return o.pos.length / 3 - 1; }, cuatro = (a, b, c, e) => o.idx.push(a, b, c, c, b, e);
  const cinta = (P, w, c) => { let ant = null; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w], v = [pon([p[0] + n[0], p[1] + n[1], p[2]], [0, 0, 1], c), pon([p[0] - n[0], p[1] - n[1], p[2]], [0, 0, 1], c)]; if (ant) cuatro(...ant, ...v); ant = v; }); };
  const N = 36, K = 8; for (let i = 0; i <= N; i++) for (let k = 0; k <= K; k++) { const g = i / N * Math.PI * 2, f = k / K * Math.PI * 2, n = [Math.cos(g) * Math.cos(f), Math.sin(g) * Math.cos(f), Math.sin(f)], q = pon([Math.cos(g) * RADIO + n[0] * .024, Math.sin(g) * RADIO - RADIO + n[1] * .024, n[2] * .024], n, color); if (i && k) cuatro(q - K - 2, q - K - 1, q - 1, q); }
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) cinta(Array.from({ length: 9 }, (_, k) => bolsa(1 - k / 8 * .94, i / 18 * Math.PI * 2 + s * k * .13)), .006, AMARILLO);
  const po = (d.l * X - d.x), techo = Y - d.y - RADIO; cinta([[d.l * (RADIO - .02), -RADIO, .005], [po, -RADIO, .005]], .022, NEGRO); if (d.a > 0) cinta([[0, -.01, .005], [0, techo, .005]], .022, NEGRO); else cinta([[d.l * RADIO * .72, -RADIO * .3, .005], [po, -RADIO * .3 + .08, .005]], .022, NEGRO);          // correas a los postes y al travesaño
  return o;
}
function tela() { const o = { pos: [], nor: [], uv: [], col: [], idx: [], name: 'tela' }, N = 28, K = 6; for (let k = 0; k <= K; k++) for (let i = 0; i <= N; i++) { o.pos.push(...bolsa(k / K, i / N * Math.PI * 2)); o.nor.push(0, 0, 1); o.uv.push(0, 0); o.col.push(...AMARILLO, 1); if (k && i) { const q = k * (N + 1) + i; o.idx.push(q, q - 1, q - N - 1, q - N - 1, q - 1, q - N - 2); } } return o; }
const sube = (RX, o) => RX.mesh({ ...o, ...Object.fromEntries(['pos', 'nor', 'uv', 'col'].map(k => [k, new Float32Array(o[k])])) });
let malla = null;
/** dibuja las cuatro. El aro es negro y pasa a verde al meterla; la bolsa se balancea con el golpe. `u`: programa 'solido' ya activo */
export function pinta(RX, L, st) {
  const gl = RX.gl; malla ||= { aro: L.map(d => [NEGRO, VERDE].map(c => sube(RX, armazon(c, d, st.arco)))), tela: sube(RX, tela()) }; const u = RX.use('solido'), m = L.map(d => { const a = Math.sin(d.t * 9) * Math.exp(-d.t * 2.2) * .3; return M.tq([d.x, d.y + RADIO, -st.linea], [Math.sin(a), 0, 0, Math.cos(a)]); });
  gl.uniform1i(u.uMat, 8); gl.uniform1f(u.uAlpha, 1); gl.disable(gl.CULL_FACE); L.forEach((d, i) => { gl.uniformMatrix4fv(u.uM, false, m[i]); RX.draw(malla.aro[i][d.n ? 1 : 0]); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); L.forEach((d, i) => { gl.uniform1f(u.uAlpha, d.n ? .3 : .55); gl.uniformMatrix4fv(u.uM, false, m[i]); RX.draw(malla.tela); }); gl.depthMask(true); gl.disable(gl.BLEND); gl.uniform1f(u.uAlpha, 1); gl.enable(gl.CULL_FACE);
}
