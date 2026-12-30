// Entrenamiento «Esquinas»: una diana de red en cada esquina del arco y veinte intentos para meter un gol en las cuatro. El balón vuela con la física del partido; aquí se decide si entró en una diana y se dibujan.
import { M, V, clamp, lerp, smooth } from './mates.js';
import { R } from './fisica.js';
import { Reto } from './retos.js';
export const INTENTOS = 20, RADIO = .42;
/** centros de las cuatro dianas, pegadas a los postes. i: 0 y 1 arriba, 2 y 3 abajo */
export const dianas = ({ X, Y }) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([l, a], i) => ({ i, l, a, x: l * (X - RADIO - .12), y: a > 0 ? Y - RADIO - .14 : RADIO + .1, n: 0, t: 9, c: null, v: null, w: 0, q: null }));
// ---------- la malla y el balón que atrapa ----------
/** dónde descansa el balón: colgado en el fondo de la bolsa. Medidas desde el centro del aro; z negativa es hacia dentro del arco */
const FONDO = [0, -.13, -.31], TIRO = 22, FRENO = 11;
/** el balón entra en la bolsa en (x, y): la malla frena los tiros fuertes sin dejar que la atraviesen */
export function atrapa(d, x, y, b) { const s = V.len(b.v), k = 1 / (1 + s / 13); d.c = [x - d.x, y - d.y, 0]; d.v = V.mul(b.v, k); d.w = 0; d.t = 0; d.q = b.q.slice(); }
/** la bolsa se estira con el balón dentro, tira de él y lo deja colgando */
export function mece(d, dt) {
  d.t += dt; if (!d.c || d.t > 4) return; const n = Math.ceil(dt * 240), h = dt / n;
  for (let i = 0; i < n; i++) {
    for (let e = 0; e < 3; e++) { d.v[e] += ((FONDO[e] - d.c[e]) * TIRO * TIRO - 2 * FRENO * d.v[e]) * h; d.c[e] += d.v[e] * h; }
    if (d.t > .05 && d.c[2] > -.15) { d.c[2] = -.15; d.v[2] = Math.min(0, d.v[2]); } const l = Math.hypot(d.c[0], d.c[1]), m = RADIO - R - .02; if (l > m && d.t > .04) { d.c[0] *= m / l; d.c[1] *= m / l; }          // una vez dentro no vuelve a salir por el aro
  }
  d.w = Math.max(d.w, smooth(.02, .24, -d.c[2]));
}
const giro = d => d.t > 4 ? 0 : Math.sin(d.t * 9) * Math.exp(-d.t * 2.2) * .16;
/** sitio del balón atrapado, en el mundo: se balancea con la diana, que cuelga de lo alto del aro */
export const sitio = (d, L) => { const a = giro(d), y = d.c[1] - RADIO, z = d.c[2]; return [d.x + d.c[0], d.y + RADIO + y * Math.cos(a) - z * Math.sin(a), -L + y * Math.sin(a) + z * Math.cos(a)]; };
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
    const u = clamp((a[2] - L) / Math.max(a[2] - p[2], 1e-6), 0, 1), x = lerp(a[0], p[0], u), y = lerp(a[1], p[1], u); if (Math.abs(x) >= st.arco.X || y >= st.arco.Y) return; const d = cual(this.L, x, y); G.live = false; if (d) { const f = V.len(ball.v); atrapa(d, x, y, ball); this.en = d; ball.free = false; ball.p = sitio(d, st.linea); ball.v = [0, 0, 0]; ball.w = [0, 0, 0]; this.m.suenaRed(f, ball.p); } this.resuelve('gol', d);
  }
  gol() {}
  paso(dt) { for (const d of this.L) mece(d, dt); if (this.en) this.m.ball.p = sitio(this.en, this.m.st.linea); if (this.festejo > 0 && (this.festejo -= dt) <= 0) this.m.exito(); super.paso(dt); }
  /** los balones que ya se quedaron en sus dianas; el del último tiro sigue siendo el del juego hasta que sirven otro */
  get quietos() { return this.L.filter(d => d.c && d !== this.en).map(d => ({ p: sitio(d, this.m.st.linea), q: d.q })); }
  saca() { this.en = null; super.saca(); }
  resuelve(como, d = null) {
    const { m } = this, nueva = !!d && !d.n; if (d) d.n++; this.fase = 'pausa'; this.queda = nueva ? 1.9 : d ? 1.4 : 1; this.hechos.push({ ok: nueva, como }); 
    if (nueva) { this.festejo = .28; m.avisa(this.completo ? '¡Las cuatro esquinas!' : `¡Diana! ${this.hechas} de 4`, 1500); /* primero se oye la malla y después el público */ } else m.avisa(d ? 'Esa esquina ya la tenías' : { gol: 'Gol, pero fuera de las dianas', atajado: 'Atajado', palo: 'Al palo', fuera: m.G.tiro && m.G.tiro.motivo || 'Afuera' }[como], 1400); m.pinta(this);
  }
  siguiente() { if (this.completo || this.hechos.length >= INTENTOS) return this.acaba(); this.prepara(); this.saca(); }
  acaba() { this.fase = 'fin'; this.m.ball.p[1] = Math.min(this.m.ball.p[1], R); const y = { hechas: this.hechas, tiros: this.hechos.length }; this.record = supera(y, this.marca); if (this.record) { this.marca = y; this.m.store.set('reto-esquinas', JSON.stringify(y)); } this.m.fin(this); }
}
// ---------- dibujo ----------
const NEGRO = [.012, .012, .014], AMARILLO = [.95, .74, .03], VERDE = [.05, .62, .16];
/** punto de la malla: r 0 (fondo) a 1 (aro), g ángulo. Vacía cuelga floja; con el balón dentro va tensa del aro al balón y lo envuelve. El origen está en lo alto del aro, de donde cuelga */
function bolsa(r, g, d) {
  const h = 1 - r * r, cg = Math.cos(g), sg = Math.sin(g); let p = [cg * r * RADIO, sg * r * RADIO - .13 * h, -.34 * h ** .8];
  if (d && d.c) {
    const m = R + .008, a = V.norm(d.c[2] > -.02 ? [0, 0, -1] : d.c), u = V.norm(V.cross([0, 1, 0], a)), n = V.cross(u, a), e = V.add(V.mul(u, -cg), V.mul(n, -sg)), en = f => V.add(d.c, V.add(V.mul(a, m * Math.cos(f)), V.mul(e, m * Math.sin(f)))), B = .42, F = 1.25; let q = r < B ? en(r / B * F) : V.lerp(en(F), [cg * RADIO, sg * RADIO, 0], (r - B) / (1 - B));
    p = V.lerp(p, q, d.w); const o = V.sub(p, d.c), l = V.len(o); if (l < m && r < 1) p = V.mad(d.c, l > 1e-4 ? V.mul(o, 1 / l) : a, m);
  }
  p[1] -= RADIO; return p;
}
/** cuerdas en rombos, como una red de pesca: cada nudo se ata a dos del anillo siguiente */
const ANILLOS = 10, HILOS = 22, FILA = k => 1 - k / ANILLOS * .95, NUDO = (k, i) => (i + k / 2) / HILOS * Math.PI * 2, CUERDAS = []; for (let k = 0; k < ANILLOS; k++) for (let i = 0; i < HILOS; i++) CUERDAS.push([k, i, k + 1, i], [k, i, k + 1, i - 1]);
function teje(d, o) { const N = []; for (let k = 0; k <= ANILLOS; k++) for (let i = 0; i < HILOS; i++) N.push(bolsa(FILA(k), NUDO(k, i), d)); CUERDAS.forEach(([k, i, l, j], n) => { o.set(N[k * HILOS + i], n * 6); o.set(N[l * HILOS + (j + HILOS) % HILOS], n * 6 + 3); }); return o; }
function armazon(color, d, { X, Y }) {
  const o = { pos: [], nor: [], uv: [], col: [], idx: [], name: 'diana' }, pon = (p, n, c) => { o.pos.push(...p); o.nor.push(...n); o.uv.push(0, 0); o.col.push(...c, 1); return o.pos.length / 3 - 1; }, cuatro = (a, b, c, e) => o.idx.push(a, b, c, c, b, e);
  const cinta = (P, w, c) => { let ant = null; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w], v = [pon([p[0] + n[0], p[1] + n[1], p[2]], [0, 0, 1], c), pon([p[0] - n[0], p[1] - n[1], p[2]], [0, 0, 1], c)]; if (ant) cuatro(...ant, ...v); ant = v; }); };
  const N = 36, K = 8; for (let i = 0; i <= N; i++) for (let k = 0; k <= K; k++) { const g = i / N * Math.PI * 2, f = k / K * Math.PI * 2, n = [Math.cos(g) * Math.cos(f), Math.sin(g) * Math.cos(f), Math.sin(f)], q = pon([Math.cos(g) * RADIO + n[0] * .024, Math.sin(g) * RADIO - RADIO + n[1] * .024, n[2] * .024], n, color); if (i && k) cuatro(q - K - 2, q - K - 1, q - 1, q); }
  const po = (d.l * X - d.x), techo = Y - d.y - RADIO; cinta([[d.l * (RADIO - .02), -RADIO, .005], [po, -RADIO, .005]], .022, NEGRO); if (d.a > 0) cinta([[0, -.01, .005], [0, techo, .005]], .022, NEGRO); else cinta([[d.l * RADIO * .72, -RADIO * .3, .005], [po, -RADIO * .3 + .08, .005]], .022, NEGRO);          // correas a los postes y al travesaño
  return o;
}
const NT = 28, KT = 12, telaP = (d, o) => { let n = 0; for (let k = 0; k <= KT; k++) for (let i = 0; i <= NT; i++) o.set(bolsa(k / KT, i / NT * Math.PI * 2, d), 3 * n++); return o; };
function tela() { const o = { pos: [], nor: [], uv: [], col: [], idx: [], name: 'tela' }, N = NT, K = KT; for (let k = 0; k <= K; k++) for (let i = 0; i <= N; i++) { o.pos.push(0, 0, 0); o.nor.push(0, 0, 1); o.uv.push(0, 0); o.col.push(...AMARILLO, 1); if (k && i) { const q = k * (N + 1) + i; o.idx.push(q, q - 1, q - N - 1, q - N - 1, q - 1, q - N - 2); } } return o; }
const sube = (RX, o) => RX.mesh({ ...o, ...Object.fromEntries(['pos', 'nor', 'uv', 'col'].map(k => [k, new Float32Array(o[k])])) });
let malla = null;
/** dibuja las cuatro. El aro es negro y pasa a verde al meterla; la malla sigue al balón que tiene dentro */
export function pinta(RX, L, st) {
  const gl = RX.gl, cambia = (b, x) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, x); };
  malla ||= { aro: L.map(d => [NEGRO, VERDE].map(c => sube(RX, armazon(c, d, st.arco)))), tela: L.map(() => sube(RX, tela())), red: L.map(() => RX.netVAO({ E: CUERDAS.length, N: 1, gruesa: CUERDAS.map(() => .6), nudos: 0 })), de: [], x: new Float32Array(CUERDAS.length * 6), y: new Float32Array((NT + 1) * (KT + 1) * 3) };
  L.forEach((d, i) => { const k = d.c ? d.c.join() + d.w : '-'; if (malla.de[i] === k) return; malla.de[i] = k; cambia(malla.red[i].b, teje(d, malla.x)); cambia(malla.tela[i].bufs[0], telaP(d, malla.y)); });          // solo se rehace la que se mueve
  const m = L.map(d => { const a = giro(d) / 2; return M.tq([d.x, d.y + RADIO, -st.linea], [Math.sin(a), 0, 0, Math.cos(a)]); }); let u = RX.use('solido');
  gl.uniform1i(u.uMat, 8); gl.uniform1f(u.uAlpha, 1); gl.disable(gl.CULL_FACE); L.forEach((d, i) => { gl.uniformMatrix4fv(u.uM, false, m[i]); RX.draw(malla.aro[i][d.n ? 1 : 0]); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.uAlpha, .24); L.forEach((d, i) => { gl.uniformMatrix4fv(u.uM, false, m[i]); RX.draw(malla.tela[i]); }); gl.uniform1f(u.uAlpha, 1);
  u = RX.use('tejido'); gl.uniform1f(u.uPx, RX.F.px); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uSom, 0); L.forEach((d, i) => { gl.uniformMatrix4fv(u.uM, false, m[i]); gl.bindVertexArray(malla.red[i].v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, malla.red[i].n); }); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
}
