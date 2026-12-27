// Graba los últimos segundos (huesos, balón y red) y los reproduce a cámara lenta desde varios ángulos.
import { V, Q, clamp, smooth } from './mates.js';
import { FLOTS } from './anim.js';
export class Cinta {
  constructor(N = 260) { this.N = N; this.f = Array.from({ length: N }, () => ({ t: -1, a: new Float32Array(FLOTS), b: new Float32Array(FLOTS), p: [0, 0, 0], q: [0, 0, 0, 1], pies: null, aire: null, red: [null, null] })); this.i = 0; this.n = 0; this.seg = null; this.mz = [null, null]; }
  borra() { this.n = 0; }
  /** una pantalla de 120 Hz no llena la cinta el doble de rápido: basta con unas 60 muestras por segundo */
  graba(t, v, redes) { if (this.n && t - this.at(this.n - 1).t < .011 && t >= this.at(this.n - 1).t) return; const o = this.f[this.i]; o.t = t; o.a.set(v.a); o.b.set(v.b); o.p = v.p.slice(); o.q = v.q.slice(); o.pies = v.pies; o.aire = v.aire; o.red = redes; this.i = (this.i + 1) % this.N; this.n = Math.min(this.N, this.n + 1); }
  at(k) { return this.f[(this.i - this.n + k + 2 * this.N) % this.N]; }
  /** copia suelta de lo grabado entre dos instantes, para repetirlo al terminar el partido */
  recorta(t0, t1) { const l = []; for (let k = 0; k < this.n; k++) { const o = this.at(k); if (o.t >= t0 && o.t <= t1) l.push(o); } const c = new Cinta(l.length || 1); l.forEach(o => c.graba(o.t, o, o.red)); return c; }
  get ini() { return this.n ? this.at(0).t : 0; } get fin() { return this.n ? this.at(this.n - 1).t : 0; }
  /** tramos: [{ t0, t1, cam, vel, golpe }] */
  empieza(tramos) { this.seg = tramos.map(s => ({ ...s, t0: Math.max(s.t0, this.ini + .02), t1: Math.min(s.t1, this.fin - .02) })).filter(s => s.t1 - s.t0 > .15); this.k = 0; this.t = this.seg.length ? this.seg[0].t0 : 0; return this.seg.length > 0; }
  /** avanza y devuelve la vista interpolada, o null cuando termina */
  avanza(dt, v) {
    let s = this.seg[this.k]; if (!s) return null; const cerca = smooth(.42, .06, Math.abs(this.t - s.golpe)); this.t += dt * (s.vel + (s.lento - s.vel) * cerca); if (this.t >= s.t1) { s = this.seg[++this.k]; if (!s) return null; this.t = s.t0; }
    let lo = 0, hi = this.n - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (this.at(m).t <= this.t) lo = m; else hi = m; } const A = this.at(lo), B = this.at(hi), u = clamp((this.t - A.t) / Math.max(B.t - A.t, 1e-4), 0, 1), w = 1 - u;
    for (let i = 0; i < FLOTS; i++) { v.a[i] = A.a[i] * w + B.a[i] * u; v.b[i] = A.b[i] * w + B.b[i] * u; } v.p = V.lerp(A.p, B.p, u); v.q = Q.nlerp(A.q, B.q, u); v.pies = A.pies.map((p, i) => V.lerp(p, B.pies[i], u)); v.aire = A.aire; v.red = A.red && A.red.map((r, i) => { const s = B.red[i]; if (!r || !s || r === s) return r; const o = this.mz[i] && this.mz[i].length === r.length ? this.mz[i] : (this.mz[i] = new Float32Array(r.length)); for (let k = 0; k < o.length; k++) o[k] = r[k] * w + s[k] * u; o.nueva = true; return o; }); v.tramo = s; v.k = this.k; v.u = (this.t - s.t0) / (s.t1 - s.t0); return v;
  }
}
