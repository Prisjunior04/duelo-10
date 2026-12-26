// Esqueleto, clips de Blender, mezclas y cinemática inversa de brazos y cabeza.
import { V, Q, M, clamp, lerp, smooth } from './mates.js';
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
  for (let i = 0; i < n; i += 4) { let d = q[A + i] * q[B + i] + q[A + i + 1] * q[B + i + 1] + q[A + i + 2] * q[B + i + 2] + q[A + i + 3] * q[B + i + 3]; const s = d < 0 ? -u : u, v = 1 - u; for (let k = 0; k < 4; k++) o.q[i + k] = q[A + i + k] * v + q[B + i + k] * s; }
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
export class Rig {
  constructor(skin) {
    this.s = skin; this.n = skin.names.length; this.ix = {}; skin.names.forEach((n, i) => this.ix[n] = i); this.G = Array.from({ length: this.n }, () => [0, 0, 0, 1]); this.X = Array.from({ length: this.n }, () => [0, 0, 0]); this.B = new Float32Array(159); this.B = new Float32Array(53 * 12);
    this.pose = new Pose(this.n); const ch = i => skin.names.map((_, k) => k).filter(k => { for (let p = k; p >= 0; p = skin.par[p]) if (p === i) return true; return false; }); this.desc = {}; for (const n of ['neck_01', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'spine_01', 'spine_02', 'thigh_r', 'calf_r', 'foot_r', 'thigh_l', 'calf_l', 'foot_l']) this.desc[n] = ch(this.ix[n]).sort((a, b) => skin.order.indexOf(a) - skin.order.indexOf(b));
    this.upper = new Float32Array(this.n); for (const k of this.desc.spine_02) this.upper[k] = 1; this.upper[this.ix.spine_01] = .4; this.arms = new Float32Array(this.n); this.brazo = {}; for (const s of 'lr') { this.brazo[s] = new Float32Array(this.n); for (const k of this.desc['upperarm_' + s]) this.arms[k] = this.brazo[s][k] = 1; }
    // eje de la palma en el espacio del hueso de la mano (de la pose de reposo)
    for (let i = 0; i < this.n; i++) this.pose.q.set(skin.r[i], i * 4); this.pose.p = skin.t[this.ix.pelvis]; this.fk([0, 0, 0], 0); this.palm = {};
    for (const s of 'lr') { const X = n => this.X[this.ix[n + '_' + s]], h = X('hand'), fd = V.norm(V.sub(X('middle_01'), h)); let pn = V.norm(V.cross(V.sub(X('index_01'), h), V.sub(X('pinky_01'), h))); if (V.dot(pn, V.sub(X('thumb_02'), V.lerp(X('index_01'), h, .5))) < 0) pn = V.mul(pn, -1); const g = Q.conj(this.G[this.ix['hand_' + s]]); this.palm[s] = { fd: Q.rot(g, fd), pn: Q.rot(g, pn), off: Q.rot(g, V.add(V.mul(fd, .088), V.mul(pn, .026))) }; }
  }
  fk(pos, yaw) { const { par, order, t, r } = this.s, Y = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], q = this.pose.q, iP = this.ix.pelvis; this.yaw = yaw; this.pos = pos;
    for (const i of order) { const p = par[i], l = [q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]], tr = i === iP ? this.pose.p : t[i]; if (p < 0) { this.G[i] = Q.mul(Y, l); this.X[i] = V.add(pos, Q.rot(Y, tr)); } else { this.G[i] = Q.mul(this.G[p], l); this.X[i] = V.add(this.X[p], Q.rot(this.G[p], tr)); } } }
  turn(name, dq) { const L = this.desc[name], o = this.X[L[0]]; for (const i of L) { this.G[i] = Q.mul(dq, this.G[i]); if (i !== L[0]) this.X[i] = V.add(o, Q.rot(dq, V.sub(this.X[i], o))); } }
  palmPos(s) { const i = this.ix['hand_' + s]; return V.add(this.X[i], Q.rot(this.G[i], this.palm[s].off)); }
  palmF(s) { return Q.rot(this.G[this.ix['hand_' + s]], this.palm[s].fd); }
  /** acompaña con el tronco a un brazo que no llega: gira el pecho hacia `P` como mucho `a` radianes */
  estira(s, P, a) { const o = this.X[this.ix.spine_02], d = V.norm(V.sub(this.X[this.ix['upperarm_' + s]], o)), q = V.norm(V.sub(P, o)), c = V.cross(d, q); if (V.len(c) < .02) return; this.turn('spine_02', Q.axis(V.norm(c), Math.min(a, Math.acos(clamp(V.dot(d, q), -1, 1))))); }
  palmN(s) { return Q.rot(this.G[this.ix['hand_' + s]], this.palm[s].pn); }
  look(target, w) { if (w <= 0) return; const h = this.ix.head, Y = [0, Math.sin(this.yaw / 2), 0, Math.cos(this.yaw / 2)]; for (const [n, k] of [['neck_01', .4], ['head', .65]]) { const cur = Q.rot(Q.mul(this.G[h], Q.conj(this.restHead || (this.restHead = [0, 0, 0, 1]))), [0, 0, 1]); let f = Q.rot(this.G[h], this.hf || (this.hf = [0, 0, 1])), d = V.norm(V.sub(target, V.add(this.X[h], [0, .1, 0]))); let c = V.dot(f, d); const a = Math.acos(clamp(c, -1, 1)); if (a < .01) return; const lim = Math.min(a, 1.15) * k * w, ax = V.norm(V.cross(f, d)); this.turn(n, Q.axis(ax, lim)); } }
  /** lleva la palma `s` al punto `P` mirando hacia `nd`; w = peso 0..1. Devuelve la distancia que faltó */
  reach(s, P, nd, w, wn = w) {
    if (w <= .001) return 0; const U = this.ix['upperarm_' + s], L = this.ix['lowerarm_' + s], H = this.ix['hand_' + s]; const cl = V.dist(this.X[U], this.X[L]), cf = V.dist(this.X[L], this.X[H]);
    if (nd && wn > 0) { const n = this.palmN(s), a = Math.acos(clamp(V.dot(n, nd), -1, 1)); if (a > .01) this.turn('hand_' + s, Q.axis(V.norm(V.cross(n, nd)), Math.min(a, 1.2) * wn)); }
    const off = Q.rot(this.G[H], this.palm[s].off), h0 = this.X[H], T = V.lerp(h0, V.sub(P, off), w), S = this.X[U], E = this.X[L]; let d = V.sub(T, S), l = V.len(d); const Lm = clamp(l, .15, (cl + cf) * .995); d = V.mul(d, 1 / l); let pole = V.sub(E, V.lerp(S, h0, .5)); pole = V.sub(pole, V.mul(d, V.dot(pole, d))); pole = V.len(pole) < .01 ? [0, -1, 0] : V.norm(pole);
    const ca = clamp((cl * cl + Lm * Lm - cf * cf) / (2 * cl * Lm), -1, 1), e = V.add(S, V.add(V.mul(d, cl * ca), V.mul(pole, cl * Math.sqrt(1 - ca * ca)))), hn = V.add(S, V.mul(d, Lm)), gh = this.G[H].slice();
    this.turn('upperarm_' + s, Q.arc(V.norm(V.sub(E, S)), V.norm(V.sub(e, S)))); this.turn('lowerarm_' + s, Q.arc(V.norm(V.sub(this.X[H], this.X[L])), V.norm(V.sub(hn, this.X[L])))); this.turn('hand_' + s, Q.mul(gh, Q.conj(this.G[H]))); return Math.max(0, l - Lm);
  }
  /** lleva el empeine derecho al punto `P` (contacto exacto del pie con el balón), sin cambiar la orientación del pie */
  kick(P, w) {
    if (w <= .001) return; const X = this.X, ix = this.ix, cur = V.lerp(X[ix.foot_r], X[ix.ball_r], .55); let dl = V.mul(V.sub(P, cur), w); const n = V.len(dl); if (n > .24) dl = V.mul(dl, .24 / n); this.leg('r', dl);
  }
  /** desplaza un pie (IK de dos huesos) conservando su orientación */
  leg(s, dl) {
    const ix = this.ix, U = ix['thigh_' + s], L = ix['calf_' + s], F = ix['foot_' + s], f0 = this.X[F];
    const T = V.add(f0, dl), S = this.X[U], E = this.X[L], a = V.dist(S, E), b = V.dist(E, f0); let d = V.sub(T, S); const l = clamp(V.len(d), .2, (a + b) * .998); d = V.norm(d); let pole = V.sub(E, V.lerp(S, f0, .5)); pole = V.sub(pole, V.mul(d, V.dot(pole, d))); pole = V.len(pole) < .01 ? [0, 0, 1] : V.norm(pole);
    const c = clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1), e = V.add(S, V.add(V.mul(d, a * c), V.mul(pole, a * Math.sqrt(1 - c * c)))), h = V.add(S, V.mul(d, l)), g = this.G[F].slice();
    this.turn('thigh_' + s, Q.arc(V.norm(V.sub(E, S)), V.norm(V.sub(e, S)))); this.turn('calf_' + s, Q.arc(V.norm(V.sub(this.X[F], this.X[L])), V.norm(V.sub(h, this.X[L])))); this.turn('foot_' + s, Q.mul(g, Q.conj(this.G[F])));
  }
  matrices() { const m = this._m || (this._m = new Float32Array(16)), I = this.s.ibm, B = this.B; for (let i = 0; i < this.n; i++) { M.tq(this.X[i], this.G[i], 1, m); const o = i * 16, k = i * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) B[k + r * 4 + c] = m[r] * I[o + c * 4] + m[4 + r] * I[o + c * 4 + 1] + m[8 + r] * I[o + c * 4 + 2] + m[12 + r] * I[o + c * 4 + 3]; } return B; }
}
/** datos medidos en los clips: dónde quedan las palmas en el instante clave (para sincronizar estiradas y tiros) */
export function measure(skin, C) {
  const r = new Rig(skin), out = {}; const at = (n, t) => { sample(C[n], t, r.pose); const c = C[n], rt = r.pose.r; r.fk([rt[0], 0, rt[1]], 0); return { l: r.palmPos('l'), r: r.palmPos('r'), root: rt.slice(), foot: V.add(r.X[r.ix.ball_r], [0, 0, 0]), ankle: r.X[r.ix.foot_r].slice() }; };
  for (const n in C) { const c = C[n]; if (c.pico !== undefined) { const m = at(n, c.pico); c.m = { root: m.root, hx: (m.l[0] + m.r[0]) / 2, hy: (m.l[1] + m.r[1]) / 2, hz: (m.l[2] + m.r[2]) / 2, l: m.l, r: m.r }; } if (c.suelta !== undefined) { const m = at(n, c.suelta); c.ms = V.lerp(m.l, m.r, .5); c.msR = m.r; } if (c.contacto !== undefined) { const m = at(n, c.contacto); c.mc = V.lerp(m.ankle, m.foot, .55); } if (c.de) { const m = at(n, C[c.de].contacto - c.desde); c.mc = V.lerp(m.ankle, m.foot, .55); } }
  sample(C.espera, 0, r.pose); return out;
}
