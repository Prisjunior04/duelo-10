// Balón: gravedad, arrastre, efecto Magnus, botes con giro, rodadura, postes y choque con la malla (red.js).
import { V, clamp } from './mates.js';
export const R = .11, G = 9.81, DT = 1 / 300, MAG = .0056;
/** los seis tiros: clip de Blender, rapidez mínima y máxima (m/s), dispersión y ritmo de la animación */
export const TIROS = {
  mano: { clip: 'lanzar', v: [20, 32], err: .72, rate: 1.2, son: 'mano' },
  efecto: { clip: 'lanzar_efecto', v: [19, 29], err: .95, rate: 1.2, son: 'mano' },
  raso: { clip: 'lanzar_raso', v: [21, 34], err: .62, rate: 1.25, son: 'mano' },
  contra: { clip: 'lanzar_contra', v: [20, 29], err: 1.0, rate: 1.15, son: 'mano' },
  volea: { clip: 'volea', v: [24, 39], err: 1.3, rate: 1.15, son: 'pie' },
  suelo: { clip: 'tiro_suelo', v: [25, 41], err: 1.0, rate: 1.25, son: 'pie' }
};
/** velocidad y giro de salida de un tiro. fx: signo en x de la izquierda del arquero (+1 mira a -z => izquierda es -x) */
export function launch(kind, P, T, pow, side, rx = 0, m = {}) {          // m: arquero que tira (fuerza y giro propios)
  const c = TIROS[kind], sp = (c.v[0] + (c.v[1] - c.v[0]) * pow) * (m.fuerza || 1), gi = m.giro || 1, s = -side;          // s: sentido del ataque en z
  if (kind === 'raso') { // rasante: rueda y patina sobre el césped, sin arco
    const dx = T[0] - P[0], dz = T[2] - P[2], l = Math.hypot(dx, dz), v = [dx / l * sp, -.4, dz / l * sp]; return { v, w: [v[2] / R * .55, 0, -v[0] / R * .55], sp };
  }
  const w = kind === 'mano' ? [s * -16, 0, 0]                    // retroceso: vuela tendido
    : kind === 'contra' ? [s * -10, 6, 0]
    : kind === 'efecto' ? [s * 8, (38 + 22 * pow) * gi, 0]              // corte lateral: se cierra hacia la izquierda del que lanza
    : kind === 'volea' ? [s * (8 + 30 * pow), rx * 16 * gi, 0]        // empeine por encima: sube y cae de golpe
    : [s * (-16 + 20 * pow), (12 + rx * 16) * gi, 0];                   // desde el suelo: comba ligera
  return { v: solveShot(P, T, sp, w), w, sp };
}
export class Ball {
  constructor(st) { this.p = [0, R, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.st = st; this.ev = null; this.free = true; this.age = 0; this.medidas(); }
  /** postes y travesaños: se rehacen al cambiar la distancia entre porterías */
  medidas() { const { X, Y, D } = this.st.arco, L = this.st.linea; this.caps = [];
    for (const s of [-1, 1]) { const z = s * L, zb = s * (L + D); this.caps.push([[-X, 0, z], [-X, Y, z], .06], [[X, 0, z], [X, Y, z], .06], [[-X, Y, z], [X, Y, z], .06], [[-X, .016, zb], [X, .016, zb], .016], [[-X, .016, z], [-X, .016, zb], .016], [[X, .016, z], [X, .016, zb], .016]); for (const x of [-1, 1]) this.caps.push([[x * (X + .85), 0, s * (L + D + 1.4)], [x * (X + .85), Y + .12, s * (L + D + 1.4)], .032]); } }
  /** arrastre con la caída real del coeficiente a alta velocidad (el tiro fuerte "corre" y luego se frena) + efecto Magnus */
  accel(v, w) { return accel(v, w); }
  hit(n, vn, e, mu) { // impulso con fricción que transfiere giro
    const v = this.v, w = this.w, r = V.mul(n, -R), vt = V.add(V.sub(v, V.mul(n, vn)), V.cross(w, r)), tl = V.len(vt); this.v = V.mad(v, n, -(1 + e) * vn); if (tl > 1e-4) { const j = Math.min(mu * (1 + e) * -vn, tl / 2.5), t = V.mul(vt, -j / tl); this.v = V.add(this.v, t); this.w = V.add(w, V.mul(V.cross(r, t), 1.5 / (R * R))); } }
  step(h) {
    const a = this.accel(this.v, this.w); this.v = V.mad(this.v, a, h); this.p = V.mad(this.p, this.v, h); this.age += h; const p = this.p, st = this.st;
    if (p[1] < R) { p[1] = R; const vn = this.v[1]; if (vn < -.35) { // el césped es irregular: el bote se desvía un poco y pierde altura cuanto más fuerte cae
        this.emit('bote', -vn); const k = Math.min(.035, -vn * .006), n = V.norm([(Math.random() - .5) * k, 1, (Math.random() - .5) * k]); this.hit(n, V.dot(this.v, n), vn < -1 ? clamp(.66 - .016 * -vn, .42, .64) : .25, .42); if (this.v[1] < 0) this.v[1] = 0; } else { this.v[1] = 0; const s = Math.hypot(this.v[0], this.v[2]), f = Math.max(0, s - (.65 + .070 * s) * h) / (s || 1); this.v[0] *= f; this.v[2] *= f;
        const k = 1 - Math.exp(-14 * h), wy = this.w[1] * (1 - 1.6 * h); this.v[0] -= this.v[2] * wy * .0011 * h * 60; this.w = [this.w[0] + (this.v[2] / R - this.w[0]) * k, wy, this.w[2] + (-this.v[0] / R - this.w[2]) * k]; } }
    for (const [A, B, r] of this.caps) { if (Math.abs(p[2]) < st.linea - .4) break; const d = V.sub(B, A), t = clamp(V.dot(V.sub(p, A), d) / V.dot(d, d), 0, 1), c = V.mad(A, d, t), n = V.sub(p, c), l = V.len(n), rr = R + r; if (l < rr && l > 1e-5) { const u = V.mul(n, 1 / l); this.p = V.mad(c, u, rr); const vn = V.dot(this.v, u); if (vn < 0) { if (vn < -.8 && r > .05) this.emit('palo', -vn); this.hit(u, vn, .66, .28); } } }
    if (!(this.servicio > 0) && (Math.abs(p[0]) > st.banda + 1.5 || Math.abs(p[2]) > st.linea + 9)) this.fuera = true; this.malla(h);
    const wl = V.len(this.w); if (wl > .01) { const s = Math.sin(wl * h / 2) / wl, q = this.q, d = [this.w[0] * s, this.w[1] * s, this.w[2] * s, Math.cos(wl * h / 2)]; this.q = [d[3] * q[0] + d[0] * q[3] + d[1] * q[2] - d[2] * q[1], d[3] * q[1] - d[0] * q[2] + d[1] * q[3] + d[2] * q[0], d[3] * q[2] + d[0] * q[1] - d[1] * q[0] + d[2] * q[3], d[3] * q[3] - d[0] * q[0] - d[1] * q[1] - d[2] * q[2]]; const l = Math.hypot(...this.q); this.q = this.q.map(x => x / l); }
    this.w = V.mul(this.w, 1 - .25 * h);
  }
  /** choque real con las dos mallas. El balón pasa a coordenadas de cada arco, la malla lo frena y vuelve al mundo */
  malla(h) {
    const L = this.st.linea; if (!this.redes) return;
    for (const o of this.redes) {
      const k = -o.s, r = o.red, p = this.p, v = this.v, w = this.w, b = { r: R, p: [p[0] * k, p[1], (p[2] - o.s * L) * k], v: [v[0] * k, v[1], v[2] * k], w: [w[0] * k, w[1], w[2] * k] }; if (r.dormida && !r.cerca(b.p)) continue; if (!r.paso(h, b)) continue;
      if (r.sinTocar > 0) continue; this.p = [b.p[0] * k, b.p[1], b.p[2] * k + o.s * L]; this.v = [b.v[0] * k, b.v[1], b.v[2] * k]; this.w = [b.w[0] * k, b.w[1], b.w[2] * k];
      const t = r.toque; if (t && t.golpe) { t.golpe = false; t.mundo = [t.p[0] * k, t.p[1], t.p[2] * k + o.s * L]; this.impacto = t; this.emit('red', t.f); }
    }
  }
  emit(t, f) { this.ev && this.ev(t, f, this.p.slice()); }
  shoot(p, v, w = [0, 0, 0]) { this.p = p.slice(); this.v = v.slice(); this.w = w.slice(); this.age = 0; this.reset(); }
  reset() { this.fuera = false; this.servicio = 0; }
}
export function accel(v, w) { const s = V.len(v), u = clamp((s - 9) / 9, 0, 1), k = (.0175 - .0078 * u * u * (3 - 2 * u)) * s, m0 = V.cross(w, v), tope = .0185 * s * s / Math.max(V.len(m0) * MAG, 1e-6), m = tope < 1 ? V.mul(m0, tope) : m0;          // el efecto se satura: girar más no curva sin límite
  return [-k * v[0] + m[0] * MAG, -k * v[1] - G + m[1] * MAG, -k * v[2] + m[2] * MAG]; }
/** simula la trayectoria libre (sin manos ni postes) */
export function predict(ball, p, v, w, tmax = 2.2, dt = 1 / 90) { const out = [[0, ...p]]; p = p.slice(); v = v.slice(); for (let t = dt; t < tmax; t += dt) { v = V.mad(v, accel(v, w), dt); p = V.mad(p, v, dt); if (p[1] < R) { p[1] = R; if (Math.abs(v[1]) > .4) { v[1] = -v[1] * .58; v[0] *= .9; v[2] *= .9; } else { v[1] = 0; const k = 1 - .08 * dt; v[0] *= k; v[2] *= k; } } out.push([t, ...p]); } return out; }
/** velocidad inicial para ir de P a T a cierta rapidez, corrigiendo caída, arrastre y efecto */
export function solveShot(P, T, speed, w) {
  const d = V.dist(P, T), t0 = d / speed, dz = Math.sign(T[2] - P[2]), h = 1 / 200; let v = V.mul(V.sub(T, P), 1 / t0); v[1] += .5 * G * t0;
  for (let k = 0; k < 7; k++) { let p = P, u = v, tt = 0; while (tt < 2.5 && (T[2] - p[2]) * dz > 0) { u = V.mad(u, accel(u, w), h); p = V.mad(p, u, h); tt += h; } v[0] += (T[0] - p[0]) / Math.max(tt, .1); v[1] += (T[1] - p[1]) / Math.max(tt, .1); }
  return v;
}
