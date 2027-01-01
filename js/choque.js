// Choques del cuerpo con lo sólido del campo: porterías, soportes, tirantes y banderines. La animación propone una postura y aquí se resuelve como un cuerpo con masa:
// cada parte es una cápsula, el contacto se busca en todo el recorrido del fotograma y el impulso frena, desvía y hace girar al arquero. Ningún hueso cambia de largo:
// los brazos y las piernas se apartan doblando sus propias articulaciones (Rig.brazo y Rig.pierna, con sus topes) y lo que no puedan ceder mueve el cuerpo entero.
import { V, Q, clamp, damp, smooth } from './mates.js';
/** masa del arquero (kg), rebote de un cuerpo contra un tubo, roce de la ropa y del guante con el metal, y fuerza (N) con que un brazo o una pierna frenan el cuerpo al doblarse */
const MASA = 82, REBOTE = .16, ROCE = .28, FUERZA = { a: 620, p: 1700 };
/** todo lo sólido como cápsulas [desde, hasta, radio, nombre], con las medidas del modelo (blender/03_campo.py). Lo usan el balón y los arqueros: los dos chocan contra lo mismo */
export function solidos(st) {
  const { X, Y, D } = st.arco, L = st.linea, o = [], pon = (a, b, r, n) => o.push([a, b, r, n]);
  for (const s of [-1, 1]) {
    const z = s * L, zb = s * (L + D), zs = s * (L + D + 1.4); for (const x of [-1, 1]) pon([x * X, 0, z], [x * X, Y, z], .06, 'poste'); pon([-X, Y, z], [X, Y, z], .06, 'travesano');
    pon([-X, .016, zb], [X, .016, zb], .016, 'barra'); for (const x of [-1, 1]) { pon([x * X, .016, z], [x * X, .016, zb], .016, 'barra'); pon([x * (X + .85), 0, zs], [x * (X + .85), Y + .12, zs], .032, 'soporte'); pon([x * X, Y + .05, zb], [x * (X + .85), Y + .09, zs], .008, 'tirante'); pon([x * st.banda, 0, z], [x * st.banda, 1.5, z], .018, 'banderin'); }
  }
  for (const c of o) c.caja = [0, 1, 2].map(i => [Math.min(c[0][i], c[1][i]) - c[2], Math.max(c[0][i], c[1][i]) + c[2]]); return o;
}
/** puntos más cercanos entre los segmentos a-b y c-d: [distancia, punto en a-b, punto en c-d, u, w] */
export function cercanos(a, b, c, d) {
  const e = V.sub(b, a), f = V.sub(d, c), r = V.sub(a, c), A = V.dot(e, e), E = V.dot(f, f), F = V.dot(f, r); let s, t;
  if (A < 1e-9) { s = 0; t = E < 1e-9 ? 0 : clamp(F / E, 0, 1); } else { const C = V.dot(e, r); if (E < 1e-9) { t = 0; s = clamp(-C / A, 0, 1); } else { const B = V.dot(e, f), n = A * E - B * B; s = n > 1e-9 ? clamp((B * F - C * E) / n, 0, 1) : .5; t = (B * s + F) / E; if (t < 0) { t = 0; s = clamp(-C / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((B - C) / A, 0, 1); } } }
  const p = V.mad(a, e, s), q = V.mad(c, f, t); return [V.dist(p, q), p, q, s, t];
}
/** primer instante (0..1) en que una esfera de radio `R` que va de `p` a `q` toca el sólido, o -1. Avanza siempre lo que falta para tocar: ni se salta un tubo fino ni se mete en él */
export function llega(p, q, S, R) {
  const d = V.sub(q, p), l = V.len(d), rr = R + S[2]; for (let i = 0; i < 3; i++) if (Math.max(p[i], q[i]) + R < S.caja[i][0] || Math.min(p[i], q[i]) - R > S.caja[i][1]) return -1;
  if (l < 1e-9) return -1; const D = V.sub(S[1], S[0]), DD = V.dot(D, D); let t = 0; for (let k = 0; k < 24; k++) { const x = V.mad(p, d, t), c = V.mad(S[0], D, clamp(V.dot(V.sub(x, S[0]), D) / DD, 0, 1)), f = V.dist(x, c) - rr; if (f < 1e-4) return V.dot(d, V.sub(x, c)) < 0 ? t : -1; t += f / l; if (t > 1) return -1; } return t;
}
/** partes del cuerpo: huesos, radio y fracción de la masa. `t` tronco · `a` brazo · `p` pierna */
const PARTES = [['pelvis', 'spine_03', .145, .30, 't'], ['spine_03', 'neck_01', .150, .17, 't'], ['head', 'coronilla', .105, .08, 't'], ...'lr'.split('').flatMap(s => [
  ['upperarm_' + s, 'lowerarm_' + s, .052, .028, 'a', s], ['lowerarm_' + s, 'hand_' + s, .045, .017, 'a', s], ['hand_' + s, 'dedos_' + s, .034, .007, 'a', s],
  ['thigh_' + s, 'calf_' + s, .078, .10, 'p', s], ['calf_' + s, 'foot_' + s, .054, .043, 'p', s], ['foot_' + s, 'ball_' + s, .046, .010, 'p', s], ['ball_' + s, 'punta_' + s, .036, .003, 'p', s]])].map(([a, b, r, m, t, s]) => ({ a, b, r, m, t, s }));
export class Choque {
  constructor() { this.partes = PARTES.map(p => ({ ...p, A: [0, 0, 0], B: [0, 0, 0], a0: null, b0: null })); this.tronco = this.partes.filter(p => p.t === 't'); this.extr = {}; for (const q of ['al', 'ar', 'pl', 'pr']) this.extr[q] = this.partes.filter(p => p.t + p.s === q); this.reinicia(); }
  /** oy, vy: altura que el choque le quita o le da al salto · giro, w: inclinación del cuerpo y su velocidad angular · kv: impulso en el suelo · toca: cuánto hace del último contacto · n: hacia dónde empujaba · golpe: aturdimiento 0..1 */
  reinicia() { this.oy = this.vy = 0; this.giro = [0, 0, 0, 1]; this.w = [0, 0, 0]; this.kv = [0, 0]; this.toca = 9; this.n = [0, 0, 0]; this.golpe = this.enc = 0; this.sono = 9; this.lista = []; this.muros = []; for (const p of this.partes) { p.a0 = null; p.n = null; } }
  punto(r, n) { const i = r.ix[n]; if (i !== undefined) return r.X[i]; const s = n.slice(-1); return n === 'coronilla' ? V.add(r.X[r.ix.head], Q.rot(r.D('head'), [0, .10, .015])) : n[0] === 'd' ? V.mad(r.X[r.ix['hand_' + s]], r.palmF(s), .15) : V.add(r.X[r.ix['ball_' + s]], Q.rot(r.D('foot_' + s), [0, 0, .055])); }
  lee(r, L) { for (const p of L) { p.A = this.punto(r, p.a); p.B = this.punto(r, p.b); } }
  /** contacto de una parte con un sólido: { n, f (hondura), p, u } o null. Si entre el fotograma anterior y este lo cruzó, vale el lado por el que llegó */
  contacto(p, S) {
    const rr = p.r + S[2], [d, a, c, u] = cercanos(p.A, p.B, S[0], S[1]), k = S.k, mem = p.n && p.n[k], mov = p.a0 ? Math.max(V.dist(p.a0, p.A), V.dist(p.b0, p.B)) : 0; if (d > rr + mov) return null;
    let n1 = null; if (mov > .02) { const m = Math.min(10, Math.ceil(mov / .035)); for (let i = 0; i < m; i++) { const w = i / m, q = cercanos(V.lerp(p.a0, p.A, w), V.lerp(p.b0, p.B, w), S[0], S[1]); if (q[0] < rr + .012 && q[0] > 1e-4) { n1 = V.mul(V.sub(q[1], q[2]), 1 / q[0]); break; } } }
    n1 = n1 || mem; let n = d > 1e-4 ? V.mul(V.sub(a, c), 1 / d) : n1; if (!n) return null; let f = rr - d;
    if (n1 && V.dot(n, n1) < .1) { f = rr - V.dot(V.sub(a, c), n1); n = n1; } if (n[1] < 0 && c[1] < .12) { const h = Math.hypot(n[0], n[2]); if (h > .05) { n = [n[0] / h, 0, n[2] / h]; f = Math.min(rr - V.dot(V.sub(a, c), n), rr); } }          // a ras de césped nada puede salir por debajo
    if (f <= 0) return null; (p.n || (p.n = {}))[k] = n; p.usa = p.usa || {}; p.usa[k] = 1; return { n, f, p: V.mad(a, n, -p.r), u, S };
  }
  hondo(L) { let m = null; for (const p of L) for (const S of this.lista) { const c = this.contacto(p, S); if (c && c.f > 4e-4 && (!m || c.f > m.f)) { m = c; m.parte = p; } } return m; }
  // ---------- masa ----------
  /** centro de masa e inversa del tensor de inercia de la postura actual */
  masa(r) {
    this.lee(r, this.partes); let M = 0, c = [0, 0, 0]; for (const p of this.partes) { M += p.m; c = V.mad(c, V.lerp(p.A, p.B, .5), p.m); } c = V.mul(c, 1 / M); let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0;
    for (const p of this.partes) { const m = MASA * p.m / M, d = V.sub(V.lerp(p.A, p.B, .5), c), l = V.dist(p.A, p.B), i = m * (.4 * p.r * p.r + l * l / 12); xx += m * (d[1] * d[1] + d[2] * d[2]) + i; yy += m * (d[0] * d[0] + d[2] * d[2]) + i; zz += m * (d[0] * d[0] + d[1] * d[1]) + i; xy -= m * d[0] * d[1]; xz -= m * d[0] * d[2]; yz -= m * d[1] * d[2]; }
    const A = yy * zz - yz * yz, B = xz * yz - xy * zz, C = xy * yz - xz * yy, D = 1 / (xx * A + xy * B + xz * C), I = [[A * D, B * D, C * D], [B * D, (xx * zz - xz * xz) * D, (xy * xz - xx * yz) * D], [C * D, (xy * xz - xx * yz) * D, (xx * yy - xy * xy) * D]]; this.c = c; this.I = v => I.map(f => V.dot(f, v));
  }
  /** impulso en un contacto: rebote, roce y giro alrededor del centro de masa. Devuelve la rapidez con la que llegó */
  impulso(k, c, v, e, tope) {
    const h = Math.hypot(c.n[0], c.n[2]), andando = k.state === 'mover'; let roza = 1; if (andando && h > .3) { const q = [c.n[0] / h, 0, c.n[2] / h], m = this.muros.find(m => V.dot(m.n, q) > .8); roza = m ? .08 : 1; if (m) { m.t = .16; m.n = V.norm(V.lerp(m.n, q, .25)); } else this.muros.push({ n: q, t: .16 }); }          // se recuerda contra qué se apoya: seguir andando contra lo mismo no es un golpe nuevo en cada fotograma
    const n = c.n, vn = V.dot(v, n); if (vn >= 0) return 0; const r = V.sub(c.p, this.c), x = d => { const q = V.cross(r, d); return 1 / MASA + V.dot(V.cross(this.I(q), r), d); }, vt = V.mad(v, n, -vn), t = V.len(vt); let J = -(1 + e) * vn / x(n); if (tope !== undefined) J = Math.min(J, tope); let P = V.mul(n, J); if (t > .05) { const d = V.mul(vt, -1 / t); P = V.mad(P, d, Math.min(ROCE * J, t / x(d))); }
    const dv = V.mul(P, 1 / MASA), dw = this.I(V.cross(r, P)); this.reparte(k, dv); for (let i = 0; i < 3; i++) this.w[i] = clamp(this.w[i] + dw[i] * roza * (i === 1 ? .8 : .55), -4.5, 4.5); return -vn;
  }
  /** el impulso va a quien lleva el movimiento ahora: la carrera, el vuelo o, en los demás gestos, un empujón que el roce con el césped frena */
  reparte(k, dv) {
    if (k.state === 'mover') { k.vel[0] += dv[0]; k.vel[1] += dv[2]; } else if (k.state === 'estirada' || k.state === 'suelo') { if (!k.vd) k.vd = k.vr_ ? k.vr_.slice() : [0, 0]; k.vd[0] += dv[0]; k.vd[1] += dv[2]; } else { this.kv[0] = clamp(this.kv[0] + dv[0], -3, 3); this.kv[1] = clamp(this.kv[1] + dv[2], -3, 3); }
    this.vy += dv[1];
  }
  corre(k, d) { k.p[0] += d[0]; k.p[2] += d[2]; this.oy += d[1]; k.rig.mueve(d); this.corr[0] += d[0]; this.corr[2] += d[2]; this.corr[1] += d[1]; }
  // ---------- ciclo ----------
  /** antes de resolver: el cuerpo lleva el giro y la altura que le dejaron los choques anteriores, y los músculos los van corrigiendo */
  antes(k, dt, { aire, tumbado }) {
    const r = k.rig; this.corr = [0, 0, 0]; this.toca += dt; this.sono += dt; this.muros = this.muros.filter(m => (m.t -= dt) > 0); this.golpe = Math.max(0, this.golpe - dt * (this.toca < .1 ? 0 : 1.7)); for (const p of this.partes) { if (p.n) { for (const i in p.n) if (!p.usa || !p.usa[i]) delete p.n[i]; } p.usa = null; }
    const L = k.st.solidos || (k.st.solidos = solidos(k.st)); this.lista = L.filter(S => S.caja[0][0] < k.p[0] + 2.6 && S.caja[0][1] > k.p[0] - 2.6 && S.caja[2][0] < k.p[2] + 2.6 && S.caja[2][1] > k.p[2] - 2.6); this.lista.forEach(S => S.k ??= L.indexOf(S));
    // altura
    if (Math.abs(this.oy) + Math.abs(this.vy) > 1e-4) { const w = aire ? 3 : 11; this.vy += (-w * w * this.oy - 2 * w * this.vy) * Math.min(dt, .03); this.oy = clamp(this.oy + this.vy * dt, -.5, .25); r.mueve([0, this.oy, 0]); }
    // giro sobre el eje vertical: alrededor del centro de masa, y se queda ahí: después el arquero se vuelve a encarar por sus medios
    const s = Math.hypot(...this.w); if (s > 1e-3 || Math.abs(this.giro[3]) < .99999) {
      const dy = this.w[1] * dt; if (Math.abs(dy) > 1e-5 && !k.puesto) { const c = r.X[r.ix.pelvis], x = c[0] - k.p[0], z = c[2] - k.p[2], C = Math.cos(dy), S = Math.sin(dy), d = [x - (x * C + z * S), 0, z - (z * C - x * S)]; k.yaw += dy; k.p[0] += d[0]; k.p[2] += d[2]; const q = [0, Math.sin(dy / 2), 0, Math.cos(dy / 2)], m = [c[0], 0, c[2]]; for (let i = 0; i < r.n; i++) { r.X[i] = V.add(m, Q.rot(q, V.sub(r.X[i], m))); r.G[i] = Q.mul(q, r.G[i]); } }
      this.w[1] *= Math.exp(-(tumbado ? 5 : aire ? 1.2 : 9) * dt); const w = [this.w[0], 0, this.w[2]], q = this.giro, u = q[3] < 0 ? -1 : 1, a = 2 * Math.acos(clamp(Math.abs(q[3]), 0, 1)), l = Math.hypot(q[0], q[2]) || 1, e = [q[0] * u / l * a, 0, q[2] * u / l * a], f = tumbado ? 6 : aire ? 3.5 : 8.5; for (const i of [0, 2]) { w[i] += (-f * f * e[i] - 1.7 * f * w[i]) * Math.min(dt, .03); e[i] += w[i] * dt; this.w[i] = w[i]; }
      const b = Math.hypot(e[0], e[2]), m = tumbado ? .16 : .42, g = b > m ? m : b; if (b > m) for (const i of [0, 2]) this.w[i] *= .5; this.giro = b > 1e-5 ? Q.axis([e[0] / b, 0, e[2] / b], g) : [0, 0, 0, 1]; if (g > 1e-4) r.turn('pelvis', this.giro); }
    // un golpe fuerte lo encoge: el pecho y la barbilla se cierran un instante y vuelve a abrirse
    this.enc = damp(this.enc, this.golpe, this.golpe > this.enc ? 22 : 5, dt); if (this.enc > .01) { const x = Q.rot(r.D('pelvis'), [1, 0, 0]); for (const [n, a] of [['spine_01', .10], ['spine_02', .16], ['spine_03', .12], ['neck_01', .16]]) r.turn(n, Q.axis(x, a * this.enc)); }
    if (Math.hypot(...this.kv) > .01) { k.p[0] += this.kv[0] * dt; k.p[2] += this.kv[1] * dt; r.mueve([this.kv[0] * dt, 0, this.kv[1] * dt]); const f = Math.exp(-7 * dt); this.kv[0] *= f; this.kv[1] *= f; } else this.kv = [0, 0];
  }
  /** tronco y cabeza: lo que no se dobla. Sale del sólido y recibe el impulso entero */
  nucleo(k, dt) {
    if (!this.lista.length) return; const r = k.rig; this.lee(r, this.tronco); let ya = false; for (let i = 0; i < 6; i++) { const c = this.hondo(this.tronco); if (!c) break; if (!ya) { this.masa(r); ya = true; } this.pega(k, c, dt, 1); this.corre(k, V.mul(c.n, c.f)); this.lee(r, this.tronco); }
  }
  pega(k, c, dt, w) {
    const p = c.parte, v = p.a0 && dt > 0 ? V.mul(V.sub(V.lerp(p.A, p.B, c.u), V.lerp(p.a0, p.b0, c.u)), 1 / Math.max(dt, .004)) : [0, 0, 0], l = V.len(v), q = l > 9 ? V.mul(v, 9 / l) : v, vn = -V.dot(q, c.n), nuevo = this.toca > .12, f = this.impulso(k, c, q, nuevo && vn > .7 ? REBOTE : 0); this.toca = 0; this.n = c.n;
    if (nuevo && f > 1.1) { this.golpe = Math.max(this.golpe, smooth(.8, 4.2, f)); if (k.state === 'mover') k.salta = Math.max(k.salta || 0, .10); this.suena(k, c, f * w); }
  }
  suena(k, c, f) { if (this.sono < .22) return; this.sono = 0; k.onChoque && k.onChoque(k, c.S[3], f, c.p, c.parte.t); }
  /** brazos y piernas: se doblan para rodear lo que tocan y frenan el cuerpo con la fuerza que tienen. Después, si algo quedó dentro, se aparta el cuerpo entero */
  miembros(k, dt) {
    const r = k.rig; if (this.lista.length) {
      let ya = false; for (let v = 0; v < 3; v++) {
        for (const q in this.extr) { const L = this.extr[q], brazo = q[0] === 'a', s = q[1]; this.lee(r, L); for (let i = 0; i < 5; i++) { const c = this.hondo(L); if (!c) break; if (!v && !i) { if (!ya) { this.masa(r); this.lee(r, L); ya = true; } this.frena(k, c, dt, brazo); } if (c.parte === L[0] && c.u < .22) break; brazo ? this.brazo(r, s, c, L) : this.pierna(k, s, c, L); this.lee(r, L); } }
        this.lee(r, this.partes); const c = this.hondo(this.partes); if (!c || c.f < .0015) break; this.corre(k, V.mul(c.n, c.f)); }
    }
    for (const p of this.partes) { p.a0 = p.A.slice(); p.b0 = p.B.slice(); } if (!this.lista.length) this.lee(r, this.partes), this.partes.forEach(p => { p.a0 = p.A; p.b0 = p.B; });
  }
  frena(k, c, dt, brazo) {
    const p = c.parte, v = p.a0 && dt > 0 ? V.mul(V.sub(V.lerp(p.A, p.B, c.u), V.lerp(p.a0, p.b0, c.u)), 1 / Math.max(dt, .004)) : [0, 0, 0], vn = -V.dot(v, c.n); if (vn <= .05) return; const nuevo = this.toca > .2; const m = Math.min(vn, brazo ? 5 : 6), w = V.mul(v, Math.min(1, m / vn));
    this.impulso(k, c, w, 0, (brazo ? FUERZA.a : FUERZA.p) * dt); this.toca = Math.min(this.toca, .06); this.n = c.n; if (nuevo && vn > 1.6) this.suena(k, c, vn * (brazo ? .45 : .7));
  }
  brazo(r, s, c, L) {
    const [U, F, M] = L, H = r.X[r.ix['hand_' + s]]; let g = r.G[r.ix['hand_' + s]], d = 0, codo = r.codo(s); const f = c.f + 5e-4;
    if (c.parte === M) { const e = V.sub(M.B, M.A), l = V.len(e) || 1, eje = V.cross(e, c.n), n = V.len(eje); if (c.u > .3 && n > 1e-4) g = Q.mul(Q.axis(V.mul(eje, 1 / n), Math.min(.35, f * .6 * c.u / l)), g); d = f * (1 - .35 * c.u); } else if (c.parte === F) { d = f / Math.max(.45, c.u); codo = V.mad(codo, c.n, f * 2.2 * (1 - c.u)); } else { d = f * .5; codo = V.mad(codo, c.n, f * 3); }
    let P = r.fuera(V.mad(H, c.n, d), .045, true); const y = Math.min(H[1], .05); if (P[1] < y) P = [P[0], y, P[2]]; r.brazo(s, P, codo, g);          // cede hacia donde puede, no hacia dentro del propio cuerpo
  }
  /** seno del ángulo con que el muslo se abre (+) o cruza hacia el otro (-) */
  cruza(r, s) { const X = r.X, i = r.ix; return Q.rot(Q.conj(r.D('pelvis')), V.norm(V.sub(X[i['calf_' + s]], X[i['thigh_' + s]])))[0] * (s === 'l' ? 1 : -1); }
  pierna(k, s, c, L) {
    const r = k.rig, f = c.f + 5e-4, F = r.X[r.ix['foot_' + s]]; const po0 = r.rodilla(s), G0 = r.G[r.ix['foot_' + s]]; let po = po0, d = f; if (c.parte === L[1]) { d = f / Math.max(.5, c.u); po = V.mad(po, c.n, f * 2 * (1 - c.u)); } else if (c.parte === L[0]) { d = f * .35; po = V.mad(po, c.n, f * 3); }
    let m = V.mul(c.n, d); if (F[1] + m[1] < .07) m = [m[0], Math.max(0, .07 - F[1]), m[2]]; const x0 = this.cruza(r, s); r.pierna(s, V.add(F, m), po, G0); const x = this.cruza(r, s); if (x < -.6 && x < x0) { r.pierna(s, F, po0, G0); return; }          // la cadera no da más: lo que falte lo cede el cuerpo entero
    const e = k.cu.pie[s]; if (e && e.fijo) { e.p[0] += m[0]; e.p[2] += m[2]; }          // el pie plantado se queda junto al poste, no vuelve a meterse en él
  }
  /** cuánto queda dentro de algún sólido ahora mismo, en metros (para las pruebas y la vista de depuración) */
  dentro(k) { const r = k.rig; this.lee(r, this.partes); let m = 0, q = null; for (const S of k.st.solidos || []) for (const p of this.partes) { const f = p.r + S[2] - cercanos(p.A, p.B, S[0], S[1])[0]; if (f > m) { m = f; q = p.a + ' ' + S[3]; } } return [m, q]; }
}
/** aparta un punto de radio `R` de todo lo sólido (el balón que alguien lleva en las manos) */
export function aparta(st, p, R) { for (const S of st.solidos || []) { if (p[0] + R < S.caja[0][0] || p[0] - R > S.caja[0][1] || p[2] + R < S.caja[2][0] || p[2] - R > S.caja[2][1]) continue; const [d, , c] = cercanos(p, p, S[0], S[1]), m = R + S[2]; if (d < m && d > 1e-5) p = V.mad(c, V.sub(p, c), m / d); } return p; }
