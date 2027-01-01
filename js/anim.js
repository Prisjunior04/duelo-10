// Esqueleto, clips de Blender, mezclas y cinemática inversa de brazos y cabeza.
import { V, Q, M, clamp, lerp, smooth } from './mates.js';
import { Anatomia, LIM, marco, perp, giroEn } from './anatomia.js';
const FPS0 = 30;          // los clips de tiro traen su propio ritmo (60 fps) en los metadatos
export function buildClips(glb, meta, skin) {
  const nj = skin.names.length, ix = new Map(skin.names.map((n, i) => [n, i])), C = {}, iR = ix.get('Root'), iP = ix.get('pelvis');
  for (const a of glb.anims) {
    const md = meta[a.name]; if (!md) continue; const FPS = md.fps || FPS0, nf = Math.round(md.dur * FPS) + 1, q = new Float32Array(nf * nj * 4), pel = new Float32Array(nf * 3), root = new Float32Array(nf * 2);
    for (let f = 0; f < nf; f++) for (let j = 0; j < nj; j++) q.set(skin.r[j], (f * nj + j) * 4);
    for (let f = 0; f < nf; f++) pel.set(skin.t[iP], f * 3);
    for (const c of a.ch) {
      const j = ix.get(c.node); if (j === undefined || c.path === 'scale') continue; const w = c.path === 'rotation' ? 4 : 3; if (w === 3 && j !== iR && j !== iP) continue; let k = 0;
      for (let f = 0; f < nf; f++) {
        const t = f / FPS; while (k < c.t.length - 2 && c.t[k + 1] <= t) k++; const k1 = Math.min(k + 1, c.t.length - 1), u = c.step || k1 === k ? 0 : clamp((t - c.t[k]) / (c.t[k1] - c.t[k]), 0, 1), A = c.v.subarray(k * w, k * w + w), B = c.v.subarray(k1 * w, k1 * w + w);
        if (w === 4) q.set(Q.nlerp(A, B, u), (f * nj + j) * 4); else { const p = V.lerp(A, B, u); if (j === iP) pel.set(p, f * 3); else root.set([p[0] - skin.t[iR][0], p[2] - skin.t[iR][2]], f * 2); }
      }
    }
    C[a.name] = { name: a.name, ...md, fps: FPS, nf, q, pel, root };
  }
  return C;
}
export class Pose { constructor(n) { this.q = new Float32Array(n * 4); this.p = [0, 0, 0]; this.r = [0, 0]; } copy(o) { this.q.set(o.q); this.p = o.p.slice(); this.r = o.r.slice(); return this; } }
export function sample(c, t, o) {
  if (c.loop) { t %= c.dur; if (t < 0) t += c.dur; } else t = clamp(t, 0, c.dur); const f = Math.min(t * c.fps, c.nf - 1), a = Math.floor(f), b = Math.min(a + 1, c.nf - 1), u = f - a, n = o.q.length, q = c.q, A = a * n, B = b * n;
  for (let i = 0; i < n; i += 4) { let d = q[A + i] * q[B + i] + q[A + i + 1] * q[B + i + 1] + q[A + i + 2] * q[B + i + 2] + q[A + i + 3] * q[B + i + 3]; const s = d < 0 ? -u : u, v = 1 - u, x = q[A + i] * v + q[B + i] * s, y = q[A + i + 1] * v + q[B + i + 1] * s, z = q[A + i + 2] * v + q[B + i + 2] * s, k = q[A + i + 3] * v + q[B + i + 3] * s, l = 1 / Math.sqrt(x * x + y * y + z * z + k * k); o.q[i] = x * l; o.q[i + 1] = y * l; o.q[i + 2] = z * l; o.q[i + 3] = k * l; }          // sin normalizar, el hueso cambia de largo entre dos fotogramas
  for (let k = 0; k < 3; k++) o.p[k] = lerp(c.pel[a * 3 + k], c.pel[b * 3 + k], u); for (let k = 0; k < 2; k++) o.r[k] = lerp(c.root[a * 2 + k], c.root[b * 2 + k], u); return o;
}
export function blend(a, b, t, mask) {   // a <- mezcla(a, b)
  if (t <= 0) return a; const A = a.q, B = b.q;
  for (let i = 0; i < A.length; i += 4) { const w = mask ? t * mask[i >> 2] : t; if (w <= 0) continue; const d = A[i] * B[i] + A[i + 1] * B[i + 1] + A[i + 2] * B[i + 2] + A[i + 3] * B[i + 3], s = d < 0 ? -w : w, v = 1 - w; let x = A[i] * v + B[i] * s, y = A[i + 1] * v + B[i + 1] * s, z = A[i + 2] * v + B[i + 2] * s, k = A[i + 3] * v + B[i + 3] * s; const l = 1 / Math.hypot(x, y, z, k); A[i] = x * l; A[i + 1] = y * l; A[i + 2] = z * l; A[i + 3] = k * l; }
  if (!mask) a.p = V.lerp(a.p, b.p, t); return a;
}
/** a <- a + w·(v - b): suma a la pose la diferencia entre una variante y su gesto base */
export function suma(a, b, v, w) {
  if (w <= 0) return a; const A = a.q, B = b.q, C = v.q;
  for (let i = 0; i < A.length; i += 4) {
    const q0 = [A[i], A[i + 1], A[i + 2], A[i + 3]], d = Q.mul(Q.conj([B[i], B[i + 1], B[i + 2], B[i + 3]]), [C[i], C[i + 1], C[i + 2], C[i + 3]]); if (Math.abs(d[3]) > .999999) continue;
    const r = Q.mul(q0, Q.nlerp([0, 0, 0, 1], d, w)); A[i] = r[0]; A[i + 1] = r[1]; A[i + 2] = r[2]; A[i + 3] = r[3];
  }
  a.p = V.mad(a.p, V.sub(v.p, b.p), w); return a;
}
/** codo hacia donde lo lleva un brazo relajado, según adónde va la mano (en ejes del pecho: x = hacia fuera, y = arriba, z = adelante) */
const codoNatural = ([x, y, z]) => { const u = Math.max(y, 0), d = Math.max(-y, 0); return [.40 + .85 * u, -1.05 * (1 - .9 * u * u) * (1 - .75 * d * d), -.95 * d - .40 * Math.max(x, 0) + .30 * u + .25 * Math.max(-x, 0)]; };
/** Gira `p` (hacia dónde apunta un codo o una rodilla) alrededor de la extremidad `d` lo justo para que valga al menos `m` en el eje `e`, por el lado en que ya estaba: nunca salta de un lado a otro */
const alMenos = (p, d, e, m) => { if (V.dot(p, e) >= m) return p; const k = V.dot(d, e), u = Math.sqrt(Math.max(0, 1 - k * k)); if (u < .05) return p; const a = V.mul(V.mad(e, d, -k), 1 / u), v = V.cross(d, a), c = clamp(m / u, -1, 1); return V.mad(V.mul(a, c), v, (V.dot(p, v) < 0 ? -1 : 1) * Math.sqrt(1 - c * c)); };
/** la articulación que quedaría bajo el césped se apoya en él. `z`: altura del centro de ese giro · `r`: su radio */
const sobreCesped = (p, d, z, r, suelo) => r < .02 ? p : alMenos(p, d, [0, 1, 0], (suelo - z) / r);
/** huesos que solo existen para la piel: reparten el giro a lo largo del segmento y conservan el volumen de codos y rodillas */
export const GIROS = ['l', 'r'].flatMap(s => [
  { de: 'lowerarm_' + s, t: 'prono', s, f: .5 }, { de: 'lowerarm_' + s, t: 'prono', s, f: 1 }, { de: 'upperarm_' + s, t: 'hombro', s, f: 1 }, { de: 'upperarm_' + s, t: 'hombro', s, f: .5 },
  { de: 'thigh_' + s, t: 'cadera', s, f: 1 }, { de: 'lowerarm_' + s, t: 'medio', s, a: 'upperarm_' + s }, { de: 'calf_' + s, t: 'medio', s, a: 'thigh_' + s }]);
export const HUESOS = 53 + GIROS.length, FLOTS = HUESOS * 12;
/** lo más rápido que giran el codo alrededor del brazo y la mano sobre la muñeca (rad/s) */
const ABRE = Math.sin(LIM.caderaAbre[0] * Math.PI / 180), ATRAS = -LIM.cadera[0] * Math.PI / 180, ARRIBA = LIM.cadera[1] * Math.PI / 180, VEL_MANO = 20, GIRO_BRAZO = 44, GIRO_CODO = 16, GIRO_MANO = 24, GIRO_RODILLA = 14, GIRO_PIE = 26;
export class Rig {
  constructor(skin) {
    this.s = skin; this.n = skin.names.length; this.ix = {}; skin.names.forEach((n, i) => this.ix[n] = i); this.G = Array.from({ length: this.n }, () => [0, 0, 0, 1]); this.X = Array.from({ length: this.n }, () => [0, 0, 0]); this.B = new Float32Array(FLOTS); this.an = new Anatomia(skin); this.pr = { l: 0, r: 0 }; this.listo = { l: false, r: false };
    this.pose = new Pose(this.n); const ch = i => skin.names.map((_, k) => k).filter(k => { for (let p = k; p >= 0; p = skin.par[p]) if (p === i) return true; return false; }); this.desc = {}; skin.names.forEach((n, i) => { this.desc[n] = ch(i).sort((a, b) => skin.order.indexOf(a) - skin.order.indexOf(b)); });
    this.upper = new Float32Array(this.n); for (const k of this.desc.spine_02) this.upper[k] = 1; this.upper[this.ix.spine_01] = .4; this.arms = new Float32Array(this.n); this.brazoM = {}; for (const s of 'lr') { this.brazoM[s] = new Float32Array(this.n); for (const k of this.desc['upperarm_' + s]) this.arms[k] = this.brazoM[s][k] = 1; }
    // eje de la palma en el espacio del hueso de la mano (de la pose de reposo)
    for (let i = 0; i < this.n; i++) this.pose.q.set(skin.r[i], i * 4); this.pose.p = Array.from(skin.t[this.ix.pelvis]);          // copia: la pose se reescribe en cada fotograma y el reposo no puede cambiar
     this.fk([0, 0, 0], 0); this.palm = {};
    for (const s of 'lr') { const h = this.X[this.ix['hand_' + s]], { fd, pn } = this.an['a' + s], g = Q.conj(this.G[this.ix['hand_' + s]]); this.palm[s] = { fd: Q.rot(g, fd), pn: Q.rot(g, pn), off: Q.rot(g, V.add(V.mul(fd, .088), V.mul(pn, .026))) }; }
    this.giros = GIROS.map(g => ({ ...g, i: this.ix[g.de], j: g.a ? this.ix[g.a] : -1 }));
  }
  fk(pos, yaw) { const { par, order, t } = this.s, Y = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], q = this.pose.q, iP = this.ix.pelvis; this.yaw = yaw; this.pos = pos; this.listo.l = this.listo.r = false; this.ant = this.dt ? this.act : null; this.act = { l: null, r: null };
    for (const i of order) { const p = par[i], l = [q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]], tr = i === iP ? this.pose.p : t[i]; if (p < 0) { this.G[i] = Q.mul(Y, l); this.X[i] = V.add(pos, Q.rot(Y, tr)); } else { this.G[i] = Q.mul(this.G[p], l); this.X[i] = V.add(this.X[p], Q.rot(this.G[p], tr)); } } }
  turn(name, dq) { const L = this.desc[name], o = this.X[L[0]]; for (const i of L) { this.G[i] = Q.mul(dq, this.G[i]); if (i !== L[0]) this.X[i] = V.add(o, Q.rot(dq, V.sub(this.X[i], o))); } }
  /** gira un hueso (y lo que cuelga de él) hasta la orientación mundial `g` */
  pon(name, g) { const q = Q.mul(g, Q.conj(this.G[this.ix[name]])), l = Math.hypot(q[0], q[1], q[2], q[3]); for (let i = 0; i < 4; i++) q[i] /= l; this.turn(name, q); }          // siempre unitario: recolocar un hueso muchas veces seguidas no acumula error
  /** traslada el cuerpo entero: nunca cambia la longitud de ningún hueso */
  mueve(d) { for (const x of this.X) { x[0] += d[0]; x[1] += d[1]; x[2] += d[2]; } }
  D(n) { return this.an.D(this, n); }
  palmPos(s) { const i = this.ix['hand_' + s]; return V.add(this.X[i], Q.rot(this.G[i], this.palm[s].off)); }
  palmF(s) { return Q.rot(this.G[this.ix['hand_' + s]], this.palm[s].fd); }
  palmN(s) { return Q.rot(this.G[this.ix['hand_' + s]], this.palm[s].pn); }
  /** acompaña con el tronco a un brazo que no llega: gira el pecho hacia `P` como mucho `a` radianes */
  estira(s, P, a) { const o = this.X[this.ix.spine_02], d = V.norm(V.sub(this.X[this.ix['upperarm_' + s]], o)), q = V.norm(V.sub(P, o)), c = V.cross(d, q); if (V.len(c) < .02) return; this.turn('spine_02', Q.axis(V.norm(c), Math.min(a, Math.acos(clamp(V.dot(d, q), -1, 1))))); }
  /** mira hacia `d` (dirección mundial): el cuello pone dos quintos y la cabeza el resto, sin pasar de lo que gira un cuello */
  look(d, w) {
    if (w <= 0) return; const h = this.ix.head; for (const [n, k] of [['neck_01', .4], ['head', .65]]) { const f = Q.rot(this.D('head'), [0, 0, 1]), c = V.cross(f, d), a = Math.acos(clamp(V.dot(f, d), -1, 1)); if (a > .01 && V.len(c) > 1e-3) this.turn(n, Q.axis(V.norm(c), Math.min(a, 1.15) * k * w)); }
    const R = Q.mul(Q.conj(this.D('spine_03')), this.D('head')), t = 2 * Math.acos(clamp(Math.abs(R[3]), 0, 1)), m = 1.36; if (t > m) { const D = Q.mul(this.D('spine_03'), Q.nlerp([0, 0, 0, 1], R, m / t)); this.pon('head', Q.mul(D, this.an.G0[h])); }
  }
  /** saca un punto del tronco, la cabeza y los muslos. `r`: grosor de lo que se aparta */
  fuera(p, r, muslos) {
    const D = this.dorso || (this.dorso = { q: [0, 0, 0, 1] }), X = this.X, ix = this.ix, a = X[ix.pelvis], b = X[ix.neck_01], u = V.sub(b, a), l = V.len(u), y = V.dot(V.sub(p, a), u) / l; D.q = this.D('spine_02');
    if (y > -.12 && y < l + .02) { const c = V.mad(a, u, y / l), e = Q.rot(Q.conj(D.q), V.sub(p, c)), ancho = lerp(.165, .185, clamp(y / l, 0, 1)) + r, hondo = .118 + r, k = Math.hypot(e[0] / ancho, (e[2] - .012) / hondo); if (k < 1 && k > 1e-3) { const m = 1 / k; p = V.add(c, Q.rot(D.q, [e[0] * m, e[1], (e[2] - .012) * m + .012])); } }
    const h = V.add(X[ix.head], Q.rot(this.D('head'), [0, .09, .01])), d = V.sub(p, h), n = V.len(d); if (n < .115 + r) p = V.mad(h, V.norm(d), .115 + r);
    if (muslos) for (const s of 'lr') { const a = X[ix['thigh_' + s]], b = X[ix['calf_' + s]], u = V.sub(b, a), t = clamp(V.dot(V.sub(p, a), u) / V.dot(u, u), 0, 1), c = V.mad(a, u, t), d = V.sub(p, c), n = V.len(d), m = .075 + r; if (n < m) p = V.mad(c, n > 1e-3 ? V.mul(d, 1 / n) : [0, 1, 0], m); }
    return p;
  }
  /** Brazo completo: muñeca en `H`, codo hacia `pole`, mano con la orientación `g`. El codo es una bisagra exacta; el giro del antebrazo y la muñeca respetan sus topes */
  brazo(s, H, pole, g, libre) {
    const an = this.an, a = an['a' + s], ix = this.ix, iU = ix['upperarm_' + s], iH = ix['hand_' + s], DT = this.D('spine_03'), inv = Q.conj(DT), ant0 = this.ant && this.ant[s]; if (ant0) { const T = this.X[ix.spine_03], q = V.add(T, Q.rot(DT, ant0.h)), e = V.sub(H, q), n = V.len(e), m = VEL_MANO * this.dt; if (n > m) H = V.mad(q, e, m / n); }          // más rápido que un lanzamiento no se mueve ninguna mano
    if (!libre) { const q = this.fuera(H, .03); if (q[1] >= Math.min(H[1], .05)) H = q; }          // la muñeca rodea el tronco, no lo cruza ni se hunde en el césped
    let S = this.X[iU], d = V.sub(H, S), l = V.len(d); const max = a.l1 + a.l2;
    if (l > max * .90) { // el hombro sube y avanza con la clavícula antes de que el codo quede recto
      const c = this.X[ix['clavicle_' + s]], v = V.norm(V.sub(S, c)), q = V.cross(v, V.norm(d)), n = V.len(q); if (n > .05) { this.turn('clavicle_' + s, Q.axis(V.mul(q, 1 / n), .30 * smooth(max * .90, max * 1.12, l) * Math.min(1, n))); S = this.X[iU]; d = V.sub(H, S); l = V.len(d); } }
    const bl = .035, tope = max * .998; l = Math.max(l, .17); const L = l > tope - bl ? tope - bl * Math.exp(-(l - tope + bl) / bl) : l; d = V.norm(d);          // llega estirado de forma gradual, sin el tirón de la última décima
    if (ant0) { const q = Q.rot(DT, ant0.d), t = Math.acos(clamp(V.dot(q, d), -1, 1)), m = GIRO_BRAZO * this.dt; if (t > m) d = V.norm(V.add(V.mul(q, Math.sin(t - m)), V.mul(d, Math.sin(m)))); }
    { const y = (.03 - S[1]) / L, h = Math.hypot(d[0], d[2]); if (d[1] < y && y > -1 && y < 1 && h > .05) { const k = Math.sqrt(1 - y * y) / h; d = [d[0] * k, y, d[2] * k]; } }          // ninguna mano acaba bajo el césped, venga de donde venga
    const dl = Q.rot(inv, d), nat = codoNatural([dl[0] * a.sg, dl[1], dl[2]]), N = perp(Q.rot(DT, [nat[0] * a.sg, nat[1], nat[2]]), d, [0, -1, 0]); let p = perp(pole, d, N), an_ = Math.acos(clamp(V.dot(p, N), -1, 1));
    if (an_ > 1.05) { const eje = V.dot(V.cross(N, p), d) > 0 ? 1 : -1; p = Q.rot(Q.axis(d, eje * (1.05 + .25 * (1 - Math.exp(-(an_ - 1.05) / .25)))), N); }          // el hombro no permite llevar el codo a cualquier lado
    const ant = this.ant && this.ant[s], frena = p => { if (!ant) return p; const q = perp(Q.rot(DT, ant.p), d, p), t = Math.acos(clamp(V.dot(q, p), -1, 1)), m = GIRO_CODO * this.dt; return t > m ? Q.rot(Q.axis(d, V.dot(V.cross(q, p), d) > 0 ? m : -m), q) : p; }; p = frena(p);          // un codo tiene inercia: no cambia de lado de un fotograma a otro
    const ca = clamp((a.l1 * a.l1 + L * L - a.l2 * a.l2) / (2 * a.l1 * L), -1, 1), h = a.l1 * Math.sqrt(1 - ca * ca); let sobra = 0, r, f, D2;
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 2 && h > .02; i++) { const e = V.add(S, V.add(V.mul(d, a.l1 * ca), V.mul(p, h))); let q = libre ? e : this.fuera(e, .045); if (q[1] < .055) q = [q[0], .055, q[2]]; if (V.dist(q, e) < .002) break; p = perp(V.sub(q, V.mad(S, d, a.l1 * ca)), d, p); }          // el codo tampoco entra en el tronco ni en el césped
      p = sobreCesped(frena(p), d, S[1] + d[1] * a.l1 * ca, h, .040);
      const e = V.add(S, V.add(V.mul(d, a.l1 * ca), V.mul(p, h))), w = V.mad(S, d, L), u = V.norm(V.sub(e, S)), M = marco(u, p); f = V.norm(V.sub(w, e)); const c = Q.rot(M, [0, 0, 1]), M2 = marco(f, V.cross(c, f)); D2 = Q.mul(M2, a.M2); r = an.topaMuneca(Q.mul(Q.conj(D2), Q.mul(g, an.inv[iH])), a, ant && ant.m, GIRO_MANO * this.dt); this.sol = [Q.mul(M, a.M1), D2];
      if (k || Math.abs(r.sobra) < .04) break; sobra = clamp(r.sobra * .6, -.7, .7); p = Q.rot(Q.axis(d, sobra), p);          // si a la muñeca le falta giro, lo aporta el hombro abriendo o cerrando el codo
    }
     const g0 = an.G0; this.pon('upperarm_' + s, Q.mul(this.sol[0], g0[iU])); this.pon('lowerarm_' + s, Q.mul(D2, g0[ix['lowerarm_' + s]])); this.pon('hand_' + s, Q.mul(Q.mul(D2, r.q), g0[iH])); this.act[s] = { p: Q.rot(inv, p), m: r.m, d: Q.rot(inv, d), h: Q.rot(inv, V.sub(this.X[iH], this.X[ix.spine_03])) }; this.pr[s] = r.pr; this.listo[s] = true;
  }
  codo(s) { const X = this.X, ix = this.ix, S = X[ix['upperarm_' + s]], H = X[ix['hand_' + s]]; return V.sub(X[ix['lowerarm_' + s]], V.lerp(S, H, .5)); }
  /** vuelve a armar el brazo tal como lo dejó la animación, ya con bisagra, topes y sin atravesar el cuerpo ni el suelo */
  cierraBrazo(s) {
    if (this.listo[s]) return; const iH = this.ix['hand_' + s], g = this.G[iH]; let H = this.fuera(this.X[iH], .045, true); const f = this.palmF(s), pt = V.add(H, V.mul(f, .17)), y = Math.min(H[1] - .04, pt[1] - .018, H[1] + Q.rot(g, this.palm[s].off)[1] - .022); if (y < 0) H = [H[0], H[1] - y, H[2]]; this.brazo(s, H, this.codo(s), g);
  }
  /** lleva la palma `s` al punto `P` mirando hacia `nd`; w = peso 0..1. Los dedos siguen la línea del brazo, así la muñeca trabaja casi recta. Devuelve la distancia que faltó */
  reach(s, P, nd, w, wn = w) {
    if (w <= .001) return 0; const iH = this.ix['hand_' + s], H0 = this.X[iH], g0 = this.G[iH], S = this.X[this.ix['upperarm_' + s]], pole = this.codo(s), off = this.palm[s].off; let g = g0;
    if (nd && wn > 0) { // orientación buscada: palma contra el balón y dedos hacia donde apunta el brazo
      const n = this.palmN(s), f = this.palmF(s), dir = V.norm(V.sub(P, S)), y = P[1] - S[1], sube = clamp(y * 1.6 + .25, -1, 1), fd = perp(V.add(V.lerp(f, dir, .55), [0, sube * .8, 0]), nd, f), A = marco(perp(f, n), n), B = marco(fd, nd); g = Q.nlerp(g0, Q.mul(Q.mul(B, Q.conj(A)), g0), Math.min(1, wn)); }
    for (let k = 0; k < 2; k++) { let H = V.lerp(H0, V.sub(P, Q.rot(k ? this.G[iH] : g, off)), w); if (H[1] < .05) H = [H[0], .05, H[2]]; this.brazo(s, H, pole, g); } return V.dist(this.palmPos(s), P);
  }
  /** Pierna completa: tobillo en `F`, rodilla hacia `pole`, pie con la orientación `g`. Rodilla de bisagra; si al tobillo le falta giro, lo pone la cadera */
  pierna(s, F, pole, g) {
    const an = this.an, a = an['p' + s], ix = this.ix, iT = ix['thigh_' + s], iC = ix['calf_' + s], iF = ix['foot_' + s], S = this.X[iT], max = a.l1 + a.l2, bl = .02, tope = max * .999; let d = V.sub(F, S), l = Math.max(V.len(d), a.min); const L = l > tope - bl ? tope - bl * Math.exp(-(l - tope + bl) / bl) : l; d = V.norm(d);
    const ca = clamp((a.l1 * a.l1 + L * L - a.l2 * a.l2) / (2 * a.l1 * L), -1, 1), h = a.l1 * Math.sqrt(1 - ca * ca), P = this.D('pelvis'), alto = smooth(.25, .45, F[1]);
    if (alto > 0) { // pierna en el aire: con la rodilla estirada los isquiotibiales no dejan subirla más, y baja entera
      const p0 = perp(pole, d, Q.rot(P, [0, .12, 1])), t = Q.rot(Q.conj(P), V.add(V.mul(d, ca), V.mul(p0, h / a.l1))), rod = Math.PI - Math.acos(clamp((a.l1 * a.l1 + a.l2 * a.l2 - L * L) / (2 * a.l1 * a.l2), -1, 1)), ex = Math.atan2(t[2], -t[1]) - LIM.isquios[0] * Math.PI / 180 - LIM.isquios[1] * rod;
      if (ex > 0 && Math.abs(t[0]) < .85) { const q = Q.axis(Q.rot(P, [1, 0, 0]), ex * alto); d = Q.rot(q, d); pole = Q.rot(q, pole); g = Q.mul(q, g); } }
    const fr = Q.rot(P, [a.sg * .15, .12, 1]); let p = perp(pole, d, fr), N = perp(fr, d, p), t = Math.acos(clamp(V.dot(p, N), -1, 1)), r, D1, D2;
    const eje = V.dot(V.cross(N, p), d) > 0 ? 1 : -1, tp = eje * a.sg > 0 ? .50 : .95; if (t > tp) p = Q.rot(Q.axis(d, eje * (tp + .2 * (1 - Math.exp(-(t - tp) / .2)))), N);          // la rodilla mira hacia delante de la pelvis: se abre hasta 65 grados y se cierra hasta 40
    const kp = 'p' + s, ant = this.ant && this.ant[kp], frena = p => { if (!ant) return p; const q = perp(Q.rot(P, ant.p), d, p), u = Math.acos(clamp(V.dot(q, p), -1, 1)), m = GIRO_RODILLA * this.dt; return u > m ? Q.rot(Q.axis(d, V.dot(V.cross(q, p), d) > 0 ? m : -m), q) : p; }; if (h > .05) for (const [e, m] of [[[0, -Math.sin(ATRAS), Math.cos(ATRAS)], 0], [[0, -Math.sin(ARRIBA), -Math.cos(ARRIBA)], 0], [[a.sg, 0, 0], ABRE]]) { const x = Q.rot(P, e); p = alMenos(p, d, x, (m - V.dot(d, x) * ca) * a.l1 / h); } p = frena(p);          // el muslo no se va hacia atrás, ni sube, ni cruza al otro más de lo que deja la cadera
    for (let k = 0; k < 2; k++) {
      p = sobreCesped(p, d, S[1] + d[1] * a.l1 * ca, h, .058); const e = V.add(S, V.add(V.mul(d, a.l1 * ca), V.mul(p, h)));          // la rodilla se apoya en el césped, no lo atraviesa
      const w = V.mad(S, d, L), M = marco(V.norm(V.sub(e, S)), p), f = V.norm(V.sub(w, e)); D1 = Q.mul(M, a.M1); D2 = Q.mul(marco(f, V.cross(Q.rot(M, [0, 0, 1]), f)), a.M2); r = an.topaTobillo(Q.mul(Q.conj(D2), Q.mul(g, an.inv[iF])), a.sg); if (k || Math.abs(r.sobra) < .03) break; p = frena(Q.rot(Q.axis(d, clamp(-r.sobra, -.6, .6)), p));
    }
    if (ant) { const u = 2 * Math.acos(clamp(Math.abs(Q.mul(Q.conj(ant.q), r.q)[3]), 0, 1)), m = GIRO_PIE * this.dt; if (u > m) r.q = Q.nlerp(ant.q, r.q, m / u); }
    this.act[kp] = { p: Q.rot(Q.conj(P), p), q: r.q }; this.pon('thigh_' + s, Q.mul(D1, an.G0[iT])); this.pon('calf_' + s, Q.mul(D2, an.G0[iC])); this.pon('foot_' + s, Q.mul(Q.mul(D2, r.q), an.G0[iF]));
  }
  rodilla(s) { const X = this.X, ix = this.ix; return V.sub(X[ix['calf_' + s]], V.lerp(X[ix['thigh_' + s]], X[ix['foot_' + s]], .5)); }
  /** punto del empeine con el que se golpea */
  empeine(s = 'r') { return V.lerp(this.X[this.ix['foot_' + s]], this.X[this.ix['ball_' + s]], .55); }
  /** punto del talón con el que se golpea por detrás: la parte trasera del pie, entre la suela y el tobillo */
  talon(s = 'r') { const f = this.X[this.ix['foot_' + s]], b = this.X[this.ix['ball_' + s]]; return V.mad(f, V.norm(V.sub(f, b)), .045); }
  /** lleva el empeine al punto `P` (contacto exacto del pie con el balón). s: qué pie · max: metros que puede apartarse del gesto */
  kick(P, w, s = 'r', max = .24, con = 'empeine') {
    if (w <= .001) return; const iF = this.ix['foot_' + s], g = this.G[iF], pole = this.rodilla(s), F0 = this.X[iF]; let dl = V.mul(V.sub(P, this[con](s)), w); const n = V.len(dl); if (n > max) dl = V.mul(dl, max / n);
    this.pierna(s, V.add(F0, dl), pole, g); if (w > .98) { const e = V.sub(P, this[con](s)); if (V.len(e) > .004 && V.len(e) < .1) this.pierna(s, V.add(this.X[iF], e), pole, g); }          // si el tobillo llegó a su tope, corrige lo que se movió el empeine
  }
  matrices() {
    const m = this._m || (this._m = new Float32Array(16)), I = this.s.ibm, B = this.B, pone = (i, X, G, k) => { M.tq(X, G, 1, m); const o = i * 16; k *= 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) B[k + r * 4 + c] = m[r] * I[o + c * 4] + m[4 + r] * I[o + c * 4 + 1] + m[8 + r] * I[o + c * 4 + 2] + m[12 + r] * I[o + c * 4 + 3]; };
    for (let i = 0; i < this.n; i++) pone(i, this.X[i], this.G[i], i); const an = this.an;
    this.giros.forEach((g, k) => {
      const a = an[(g.t === 'cadera' ? 'p' : 'a') + g.s], D = Q.mul(this.G[g.i], an.inv[g.i]); let q;
      if (g.t === 'prono') q = Q.mul(D, Q.axis(a.d2, this.pr[g.s] * g.f)); else if (g.t === 'medio') q = Q.nlerp(Q.mul(this.G[g.j], an.inv[g.j]), D, .5);
      else { const R = Q.mul(Q.conj(this.D(g.t === 'hombro' ? 'spine_03' : 'pelvis')), D), w = 1 - smooth(2.5, 3.05, 2 * Math.acos(clamp(Math.abs(V.dot(Q.rot(R, a.d1), a.d1) > -1 ? Math.sqrt((1 + V.dot(Q.rot(R, a.d1), a.d1)) / 2) : 0), 0, 1))), t = giroEn(R, a.d1); q = Q.mul(D, Q.axis(a.d1, -clamp(t, -2, 2) * g.f * w)); }          // cerca del tronco el segmento no gira sobre sí mismo
      pone(g.i, this.X[g.i], Q.mul(q, an.G0[g.i]), this.n + k);
    }); return B;
  }
}
/** Reparte los pesos de la piel entre los huesos de giro. Se hace una vez, al cargar el modelo: con un solo hueso por segmento la muñeca y el hombro se estrangulan al rotar */
export function repartePeso(g) {
  const sk = g.skin, an = new Anatomia(sk), id = (t, s, f) => 53 + GIROS.findIndex(q => q.t === t && q.s === s && (f === undefined || q.f === f)), medio = de => 53 + GIROS.findIndex(q => q.t === 'medio' && q.de === de);
  const S = {}; for (const s of 'lr') { const seg = (a, b) => { const A = an.X0[an.ix[a + s]], d = V.sub(an.X0[an.ix[b + s]], A); return { A, d, q: V.dot(d, d) }; }; S[an.ix['lowerarm_' + s]] = { ...seg('lowerarm_', 'hand_'), t: 0, s }; S[an.ix['upperarm_' + s]] = { ...seg('upperarm_', 'lowerarm_'), t: 1, s }; S[an.ix['thigh_' + s]] = { ...seg('thigh_', 'calf_'), t: 2, s }; }
  const pares = 'lr'.split('').flatMap(s => [[an.ix['upperarm_' + s], an.ix['lowerarm_' + s], medio('lowerarm_' + s)], [an.ix['thigh_' + s], an.ix['calf_' + s], medio('calf_' + s)]]);
  for (const m of g.meshes) if (m.joi) {
    const P = m.pos, n = P.length / 3, J = new Uint8Array(n * 4), W = new Float32Array(n * 4); const w = new Float32Array(HUESOS);
    for (let v = 0; v < n; v++) {
      const us = new Set(); for (let k = 0; k < 4; k++) if (m.wei[v * 4 + k] > 0) { const j = m.joi[v * 4 + k]; w[j] += m.wei[v * 4 + k]; us.add(j); }
      const mueve = (a, b, x) => { if (x <= 0) return; w[a] -= x; w[b] += x; us.add(b); };
      for (const [a, b, h] of pares) if (w[a] > 0 && w[b] > 0) { const x = Math.min(w[a], w[b]); mueve(a, h, x * .85); mueve(b, h, x * .85); }
      for (const j of [...us]) { const s = S[j]; if (!s || w[j] <= 0) continue; const t = clamp(((P[v * 3] - s.A[0]) * s.d[0] + (P[v * 3 + 1] - s.A[1]) * s.d[1] + (P[v * 3 + 2] - s.A[2]) * s.d[2]) / s.q, 0, 1), x = w[j];
        if (s.t === 0) { const u = smooth(.12, 1, t) * 2; if (u <= 1) mueve(j, id('prono', s.s, .5), x * u); else { mueve(j, id('prono', s.s, .5), x * (2 - u)); mueve(j, id('prono', s.s, 1), x * (u - 1)); } }
        else if (s.t === 1) { const u = smooth(.05, .85, t) * 2; if (u <= 1) { mueve(j, id('hombro', s.s, 1), x * (1 - u)); mueve(j, id('hombro', s.s, .5), x * u); } else mueve(j, id('hombro', s.s, .5), x * (2 - u)); }
        else mueve(j, id('cadera', s.s, 1), x * (1 - smooth(.08, .85, t))); }
      const L = [...us].filter(j => w[j] > 1e-4).sort((a, b) => w[b] - w[a]).slice(0, 4), t = L.reduce((a, j) => a + w[j], 0); L.forEach((j, k) => { J[v * 4 + k] = j; W[v * 4 + k] = w[j] / t; }); for (const j of us) w[j] = 0;
    } m.joi = J; m.wei = W;
  }
}
/** datos medidos en los clips: dónde quedan las palmas en el instante clave (para sincronizar estiradas y tiros) */
export function measure(skin, C) {
  const r = new Rig(skin), out = {}; const at = (n, t) => { sample(C[n], t, r.pose); const c = C[n], rt = r.pose.r; r.fk([rt[0], 0, rt[1]], 0); return { l: r.palmPos('l'), r: r.palmPos('r'), root: rt.slice(), golpe: r.empeine(c.pie) }; };
  for (const n in C) { const c = C[n]; if (c.pico !== undefined) { const m = at(n, c.pico); c.m = { root: m.root, hx: (m.l[0] + m.r[0]) / 2, hy: (m.l[1] + m.r[1]) / 2, hz: (m.l[2] + m.r[2]) / 2, l: m.l, r: m.r }; } if (c.talon) { at(n, c.pico); c.mt = r.talon(c.talon); } if (c.suelta !== undefined) { const m = at(n, c.suelta); c.ms = V.lerp(m.l, m.r, .5); c.msR = m.r; } if (c.contacto !== undefined) { c.mc = at(n, c.contacto).golpe; } if (c.de) { c.mc = at(n, C[c.de].contacto - c.desde).golpe; } }
  for (const n in C) apoyos(r, C[n]);
  for (const n in C) { const c = C[n]; if (!n.startsWith('estirada') && !c.vuela) continue; const k = Math.round(c.pico * c.fps); let d = 0, e = c.nf - 1; for (let f = 0; f < k; f++) if (c.ap.l[f] || c.ap.r[f]) d = f; for (let f = c.nf - 1; f > k; f--) { sample(c, f / c.fps, r.pose); if (r.pose.p[1] < .27) e = f; } c.desp = d / c.fps; c.cae = e / c.fps; }          // despegue y caída de cada estirada
  C.carrera = C.carrera || C.trote; return out;
}
/** la volea de un zurdo: los mismos clips vistos en un espejo, con nombre `z` + el suyo. Interior y exterior se cambian, porque el pie llega por el otro lado del balón */
export function zurdea(skin, C) {
  const r = new Rig(skin), n = r.n, Z = {}, otro = skin.names.map(b => r.ix[b.replace(/_([lr])$/, (_, s) => s === 'l' ? '_r' : '_l')]), rep = r.G.map(q => Q.conj(q)), re = r.G.map(q => q.slice()), iP = r.ix.pelvis, pa = skin.par[iP], gira = q => [q[0], -q[1], -q[2], q[3]];
  for (const k in C) {
    if (!/^volea(_|$)/.test(k)) continue; const c = C[k], z = 'z' + k.replace(/_(int|ext)$/, (_, s) => s === 'int' ? '_ext' : '_int'), o = { ...c, name: z, pie: 'l', q: new Float32Array(c.q.length), pel: new Float32Array(c.pel.length), root: c.root.map((v, i) => i % 2 ? v : -v) }; for (const a of ['base', 'de']) if (c[a]) o[a] = 'z' + c[a];
    for (const a of ['ap', 'mc', 'ms', 'msR', 'm']) delete o[a];
    for (let f = 0; f < c.nf; f++) {
      r.pose.q.set(c.q.subarray(f * n * 4, (f + 1) * n * 4)); r.pose.p = Array.from(c.pel.subarray(f * 3, f * 3 + 3)); r.fk([0, 0, 0], 0); const W = r.G.map((_, i) => Q.mul(gira(Q.mul(r.G[otro[i]], rep[otro[i]])), re[i]));
      for (let i = 0; i < n; i++) o.q.set(skin.par[i] < 0 ? W[i] : Q.mul(Q.conj(W[skin.par[i]]), W[i]), (f * n + i) * 4); const p = r.X[iP]; o.pel.set(Q.rot(Q.conj(W[pa]), V.sub([-p[0], p[1], p[2]], r.X[pa])), f * 3);
    } Z[z] = o;
  } measure(skin, Z); delete Z.carrera; return Z;
}
/** Apoyos de cada pie en cada fotograma, sacados de la propia animación: está abajo y no se traslada. En los ciclos de marcha el suelo pasa hacia atrás, así que basta la altura; de ahí sale también la velocidad real a la que el clip no patina */
function apoyos(r, c) {
  const nf = c.nf, B = { l: [], r: [] }; for (let f = 0; f < nf; f++) { sample(c, Math.min(f / c.fps, c.dur - 1e-5), r.pose); r.fk([r.pose.r[0], 0, r.pose.r[1]], 0); for (const s of 'lr') B[s].push([...r.X[r.ix['ball_' + s]], r.X[r.ix.pelvis][1]]); }
  const alto = r.an.pl.altoB, marcha = /^(paso|trote|atras|carrera|entrada)/.test(c.name); c.ap = {}; let vs = [0, 0], nv = 0;
  for (const s of 'lr') { const a = c.ap[s] = new Float32Array(nf); for (let f = 0; f < nf; f++) { const p = B[s][f], i = Math.max(0, f - 1), j = Math.min(nf - 1, f + 1), v = [(B[s][j][0] - B[s][i][0]) / (j - i) * c.fps, (B[s][j][2] - B[s][i][2]) / (j - i) * c.fps], bajo = p[1] < alto + (marcha ? .016 : .030); a[f] = bajo && p[3] > .34 && (marcha || Math.hypot(...v) < .75) ? 1 : 0; if (marcha && a[f] && i !== f && j !== f && a[i]) { vs[0] += v[0]; vs[1] += v[1]; nv++; } } }
  if (marcha) c.vel = nv ? Math.hypot(vs[0] / nv, vs[1] / nv) : 1;
}
export const apoyo = (c, t, s) => { if (c.loop) { t %= c.dur; if (t < 0) t += c.dur; } return c.ap[s][clamp(Math.round(t * c.fps), 0, c.nf - 1)]; };
