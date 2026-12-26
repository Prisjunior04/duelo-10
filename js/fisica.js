// Balón: gravedad, arrastre, efecto Magnus, botes con giro, rodadura, postes, vallas y red.
import { V, clamp } from './mates.js';
export const R = .11, G = 9.81, DT = 1 / 300, MAG = .0056;
/** los seis tiros: clip de Blender, rapidez mínima y máxima (m/s), dispersión y ritmo de la animación */
export const TIROS = {
  mano: { clip: 'lanzar', v: [13, 22], err: .55, rate: 1.2, son: 'mano' },
  efecto: { clip: 'lanzar_efecto', v: [12.5, 19], err: .75, rate: 1.2, son: 'mano' },
  raso: { clip: 'lanzar_raso', v: [14, 22], err: .5, rate: 1.25, son: 'mano' },
  contra: { clip: 'lanzar_contra', v: [14, 20], err: .8, rate: 1.15, son: 'mano' },
  volea: { clip: 'volea', v: [16, 28], err: 1.05, rate: 1.15, son: 'pie' },
  suelo: { clip: 'tiro_suelo', v: [16, 30], err: .8, rate: 1.25, son: 'pie' }
};
/** velocidad y giro de salida de un tiro. fx: signo en x de la izquierda del arquero (+1 mira a -z => izquierda es -x) */
export function launch(kind, P, T, pow, side, rx = 0) {
  const c = TIROS[kind], sp = c.v[0] + (c.v[1] - c.v[0]) * pow, s = -side;          // s: sentido del ataque en z
  if (kind === 'raso') { // rasante: rueda y patina sobre el césped, sin arco
    const dx = T[0] - P[0], dz = T[2] - P[2], l = Math.hypot(dx, dz), v = [dx / l * sp, -.4, dz / l * sp]; return { v, w: [v[2] / R * .55, 0, -v[0] / R * .55], sp };
  }
  const w = kind === 'mano' ? [s * -16, 0, 0]                    // retroceso: vuela tendido
    : kind === 'contra' ? [s * -10, 6, 0]
    : kind === 'efecto' ? [s * 8, 38 + 22 * pow, 0]              // corte lateral: se cierra hacia la izquierda del que lanza
    : kind === 'volea' ? [s * (10 + 34 * pow), rx * 12, 0]       // empeine por encima: cae de golpe
    : [s * (-14 + 26 * pow), 14 + rx * 14, 0];                   // desde el suelo: comba ligera
  return { v: solveShot(P, T, sp, w), w, sp };
}
export class Ball {
  constructor(st) { this.p = [0, R, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.st = st; this.ev = null; this.free = true; this.age = 0; const { X, Y, D } = st.arco, L = st.linea; this.caps = [];
    for (const s of [-1, 1]) { const z = s * L, zb = s * (L + D); this.caps.push([[-X, 0, z], [-X, Y, z], .06], [[X, 0, z], [X, Y, z], .06], [[-X, Y, z], [X, Y, z], .06], [[-X + .16, .035, zb], [X - .16, .035, zb], .035], [[-X, .035, z], [-X + .16, .035, zb], .035], [[X, .035, z], [X - .16, .035, zb], .035]); for (const x of [-1, 1]) this.caps.push([[x * (X + .24), 0, s * (L + D + .7)], [x * (X + .24), Y + .42, s * (L + D + .7)], .03]); } }
  /** arrastre con la caída real del coeficiente a alta velocidad (el tiro fuerte "corre" y luego se frena) + efecto Magnus */
  accel(v, w) { return accel(v, w); }
  hit(n, vn, e, mu) { // impulso con fricción que transfiere giro
    const v = this.v, w = this.w, r = V.mul(n, -R), vt = V.add(V.sub(v, V.mul(n, vn)), V.cross(w, r)), tl = V.len(vt); this.v = V.mad(v, n, -(1 + e) * vn); if (tl > 1e-4) { const j = Math.min(mu * (1 + e) * -vn, tl / 2.5), t = V.mul(vt, -j / tl); this.v = V.add(this.v, t); this.w = V.add(w, V.mul(V.cross(r, t), 1.5 / (R * R))); } }
  step(h) {
    const a = this.accel(this.v, this.w); this.v = V.mad(this.v, a, h); this.p = V.mad(this.p, this.v, h); this.age += h; const p = this.p, st = this.st;
    if (p[1] < R) { p[1] = R; const vn = this.v[1]; if (vn < -.35) { // el césped es irregular: el bote se desvía un poco y pierde altura cuanto más fuerte cae
        this.emit('bote', -vn); const k = Math.min(.035, -vn * .006), n = V.norm([(Math.random() - .5) * k, 1, (Math.random() - .5) * k]); this.hit(n, V.dot(this.v, n), vn < -1 ? clamp(.66 - .016 * -vn, .42, .64) : .25, .42); if (this.v[1] < 0) this.v[1] = 0; } else { this.v[1] = 0; const s = Math.hypot(this.v[0], this.v[2]), f = Math.max(0, s - (.70 + .11 * s) * h) / (s || 1); this.v[0] *= f; this.v[2] *= f;
        const k = 1 - Math.exp(-14 * h), wy = this.w[1] * (1 - 1.6 * h); this.v[0] -= this.v[2] * wy * .0011 * h * 60; this.w = [this.w[0] + (this.v[2] / R - this.w[0]) * k, wy, this.w[2] + (-this.v[0] / R - this.w[2]) * k]; } }
    for (const [A, B, r] of this.caps) { if (Math.abs(p[2]) < st.linea - .4) break; const d = V.sub(B, A), t = clamp(V.dot(V.sub(p, A), d) / V.dot(d, d), 0, 1), c = V.mad(A, d, t), n = V.sub(p, c), l = V.len(n), rr = R + r; if (l < rr && l > 1e-5) { const u = V.mul(n, 1 / l); this.p = V.mad(c, u, rr); const vn = V.dot(this.v, u); if (vn < 0) { if (vn < -.8 && r > .05) this.emit('palo', -vn); this.hit(u, vn, .66, .28); } } }
    this.boards(); this.net(h);
    const wl = V.len(this.w); if (wl > .01) { const s = Math.sin(wl * h / 2) / wl, q = this.q, d = [this.w[0] * s, this.w[1] * s, this.w[2] * s, Math.cos(wl * h / 2)]; this.q = [d[3] * q[0] + d[0] * q[3] + d[1] * q[2] - d[2] * q[1], d[3] * q[1] - d[0] * q[2] + d[1] * q[3] + d[2] * q[0], d[3] * q[2] + d[0] * q[1] - d[1] * q[0] + d[2] * q[3], d[3] * q[3] - d[0] * q[0] - d[1] * q[1] - d[2] * q[2]]; const l = Math.hypot(...this.q); this.q = this.q.map(x => x / l); }
    this.w = V.mul(this.w, 1 - .25 * h);
  }
  boards() { // vallas publicitarias; en las esquinas hay un paso abierto
    const { vallaX: X, vallaZ: Z } = this.st, p = this.p; if (this.fuera || this.servicio > 0) return; if (Math.abs(p[0]) > X + .5 || Math.abs(p[2]) > Z + .5) { this.fuera = true; return; } if (p[1] > .98) return;
    const f = (n, d, ok) => { const s = V.dot(p, n) - d + R; if (s <= 0 || s > .4 || !ok) return; this.p = V.mad(this.p, n, -s); const vn = -V.dot(this.v, n); if (vn < 0) { if (vn < -1) this.emit('valla', -vn); this.hit(V.mul(n, -1), vn, .46, .3); } };
    f([Math.sign(p[0]), 0, 0], X - .04, Math.abs(p[2]) < Z - 1.1); f([0, 0, Math.sign(p[2])], Z - .04, Math.abs(p[0]) < X - 1.1);
  }
  /** red: muelle amortiguado por paño; frena y embolsa el balón, la malla visual la mueve goalnet.js */
  net(h) {
    const { X, Y, D } = this.st.arco, L = this.st.linea, p = this.p, s = Math.sign(p[2]), dz = p[2] * s - L; const inside = dz > -.02 && dz < D + 1.1 && Math.abs(p[0]) < X + .7 && p[1] < Y + .8; if (!inside) { this.dentro = false; return; }
    const top = Y + .12 * clamp(dz / D, 0, 1), side = X - .16 * clamp(dz / D, 0, 1); if (!this.dentro && !this.fueraRed) { if (Math.abs(p[0]) < side && p[1] < top && dz < D) this.dentro = true; else this.fueraRed = true; }
    const K = 260, C = 11, push = (n, d) => { if (d <= 0) return; const vn = V.dot(this.v, n); const a = K * d + C * Math.max(0, -vn) * Math.min(1, d * 8); this.v = V.mad(this.v, n, a * h); this.v = V.mul(this.v, 1 - 5 * h); if (!this.netHit && vn < -1.5) { this.netHit = true; this.emit('red', -vn); } };
    if (this.dentro) { push([0, 0, -s], dz + R - D); push([-Math.sign(p[0]), 0, 0], dz > .1 ? Math.abs(p[0]) + R - side : 0); push([0, -1, 0], dz > .1 ? p[1] + R - top : 0); }
    else { const db = D + R - dz, ds = side + R - Math.abs(p[0]), dt = top + R - p[1]; if (db > 0 && ds > 0 && dt > 0) { if (dt < ds && dt < db) push([0, 1, 0], dt); else if (ds < db) push([Math.sign(p[0]), 0, 0], ds); else push([0, 0, s], db); } }
  }
  emit(t, f) { this.ev && this.ev(t, f, this.p.slice()); }
  shoot(p, v, w = [0, 0, 0]) { this.p = p.slice(); this.v = v.slice(); this.w = w.slice(); this.age = 0; this.reset(); }
  reset() { this.dentro = this.fueraRed = this.netHit = this.fuera = false; this.servicio = 0; }
}
export function accel(v, w) { const s = V.len(v), u = clamp((s - 9) / 9, 0, 1), k = (.0175 - .0078 * u * u * (3 - 2 * u)) * s, m = V.cross(w, v); return [-k * v[0] + m[0] * MAG, -k * v[1] - G + m[1] * MAG, -k * v[2] + m[2] * MAG]; }
/** simula la trayectoria libre (sin manos ni postes) */
export function predict(ball, p, v, w, tmax = 1.8, dt = 1 / 90) { const out = [[0, ...p]]; p = p.slice(); v = v.slice(); for (let t = dt; t < tmax; t += dt) { v = V.mad(v, accel(v, w), dt); p = V.mad(p, v, dt); if (p[1] < R) { p[1] = R; if (Math.abs(v[1]) > .4) { v[1] = -v[1] * .58; v[0] *= .9; v[2] *= .9; } else { v[1] = 0; const k = 1 - .08 * dt; v[0] *= k; v[2] *= k; } } out.push([t, ...p]); } return out; }
/** velocidad inicial para ir de P a T a cierta rapidez, corrigiendo caída, arrastre y efecto */
export function solveShot(P, T, speed, w) {
  const d = V.dist(P, T), t0 = d / speed, dz = Math.sign(T[2] - P[2]), h = 1 / 200; let v = V.mul(V.sub(T, P), 1 / t0); v[1] += .5 * G * t0;
  for (let k = 0; k < 7; k++) { let p = P, u = v, tt = 0; while (tt < 2.5 && (T[2] - p[2]) * dz > 0) { u = V.mad(u, accel(u, w), h); p = V.mad(p, u, h); tt += h; } v[0] += (T[0] - p[0]) / Math.max(tt, .1); v[1] += (T[1] - p[1]) / Math.max(tt, .1); }
  return v;
}
