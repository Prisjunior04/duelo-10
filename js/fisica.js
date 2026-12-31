// Balón: gravedad, arrastre, efecto Magnus, botes con giro, rodadura, postes y choque con la malla (red.js).
import { V, clamp } from './mates.js';
import { solidos, llega } from './choque.js';
export const R = .11, G = 9.81, DT = 1 / 300, MAG = .0056;
/** los gestos: clip de Blender, rapidez mínima y máxima (m/s) según la potencia, elevación de un golpe al centro (grados), dispersión de la máquina y ritmo de la animación. `penal`: rapidez en los penaltis, unos 30 km/h menos a tope e igual para los dos: ahí no cuenta la fuerza de cada arquero. La patada con el balón en el suelo puede ser otra (`Arquero.clipDe`) */
export const TIROS = {
  mano: { clip: 'lanzar', v: [12, 32], sube: 2.2, err: .72, rate: 1.2, son: 'mano' },
  efecto: { clip: 'lanzar_efecto', v: [12, 29.5], sube: 3, err: .95, rate: 1.2, son: 'mano' },
  raso: { clip: 'lanzar_raso', v: [13, 34], sube: 1, err: .62, rate: 1.25, son: 'mano' },
  contra: { clip: 'lanzar_contra', v: [12, 29], sube: 2.2, err: 1.0, rate: 1.15, son: 'mano' },
  volea: { clip: 'volea_lado', v: [15, 39], sube: 3.6, err: 1.3, rate: 1.15, son: 'pie' },
  suelo: { clip: 'patada', v: [16, 41], penal: [16.3, 32.8], sube: 5, err: 1.0, rate: 1.3, son: 'pie' }
};
/** ambiente: lo pone clima.js y vale igual para los dos arqueros. roce: cuánto frena el césped · bote, agarre: del balón en el suelo · guante: del guante mojado · pisa: de las botas · viento: m/s hacia +x */
export const AMB = { roce: 1, bote: 1, agarre: .42, guante: 1, pisa: 1, viento: 0 };
const ALZA = 16, BAJA = 5, GRADO = Math.PI / 180;
/** Tiro único para el jugador y la máquina: la trayectoria sale solo de estos cuatro datos y nadie la corrige después.
    dir: ángulo respecto al frente del arquero (+ = su derecha) · pow: 0..1 · toque [x, y]: punto del balón que se golpea, -1..1 (x + = lado derecho, y + = arriba)
    centro = recto · abajo = se eleva con retroceso · arriba = sale a ras · un lado = se curva hacia el contrario. m: arquero que tira (fuerza y giro propios) */
export function golpea(kind, dir, pow, [x, y], side, m = {}) {
  const c = TIROS[kind], e = Math.min(1, Math.hypot(x, y)), pen = m.penal && c.penal, q = pen || c.v, sp = (q[0] + (q[1] - q[0]) * pow) * (pen ? 1 : (m.fuerza || 1) * (m.brio || 1)) * (1 - .14 * e * e);          // pegarle lejos del centro da giro a cambio de velocidad
  const el = (c.sube + (y < 0 ? ALZA * Math.pow(-y, 1.3) : -BAJA * y)) * GRADO, s = -side, ce = Math.cos(el), f = [-s * Math.sin(dir), 0, s * Math.cos(dir)], r = [-f[2], 0, f[0]];          // f: hacia dónde sale; r: su derecha
  const atras = y < 0 ? 4 - 24 * y : 4 - 38 * y, lado = 64 * Math.sign(x) * Math.pow(Math.abs(x), 1.15) * (m.giro || 1) * (.72 + .28 * pow);
  return { v: [f[0] * sp * ce, sp * Math.sin(el), f[2] * sp * ce], w: [r[0] * atras, lado, r[2] * atras], sp };
}
/** punto en que un tiro cruza el plano z = Z en vuelo libre (sin suelo ni manos) */
export function cruza(P, o, Z) { let p = P, u = o.v, t = 0; const h = 1 / 150, dz = Math.sign(Z - P[2]); while (t < 3 && (Z - p[2]) * dz > 0) { u = V.mad(u, accel(u, o.w, p[1]), h); p = V.mad(p, u, h); t += h; if (u[2] * dz < .5) break; } return [p[0], p[1], t]; }
/** cómo tiene que pegarle la máquina para llegar a T con un efecto lateral `x`: busca dirección y altura del toque. No la usa el jugador */
export function calcula(kind, P, T, pow, x, side, m) {
  const s = -side; let dir = Math.atan2(-(T[0] - P[0]) * s, Math.abs(T[2] - P[2])), y = kind === 'raso' ? .75 : 0; const d = Math.abs(T[2] - P[2]);
  const aire = AMB.viento; AMB.viento *= .75;          // cuenta con el viento a ojo, como cualquiera: nunca lo acierta del todo
  for (let k = 0; k < 4; k++) {
    if (kind !== 'raso') { let a = -1, b = 1; for (let i = 0; i < 11; i++) { y = (a + b) / 2; if (cruza(P, golpea(kind, dir, pow, [x, y], side, m), T[2])[1] > T[1]) a = y; else b = y; } }
    dir -= (T[0] - cruza(P, golpea(kind, dir, pow, [x, y], side, m), T[2])[0]) * s / d;
  }
  AMB.viento = aire; return { dir, toque: [x, y] };
}
export class Ball {
  constructor(st) { this.p = [0, R, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.st = st; this.ev = null; this.free = true; this.age = 0; this.medidas(); }
  /** postes y travesaños: se rehacen al cambiar la distancia entre porterías */
  medidas() { this.caps = this.st.solidos = solidos(this.st); }
  /** arrastre con la caída real del coeficiente a alta velocidad (el tiro fuerte "corre" y luego se frena) + efecto Magnus */
  accel(v, w) { return accel(v, w, this.servicio > 0 ? 0 : this.p[1]); }          // el saque lo pone alguien al resguardo: el viento no lo desvía
  hit(n, vn, e, mu) { // impulso con fricción que transfiere giro
    const v = this.v, w = this.w, r = V.mul(n, -R), vt = V.add(V.sub(v, V.mul(n, vn)), V.cross(w, r)), tl = V.len(vt); this.v = V.mad(v, n, -(1 + e) * vn); if (tl > 1e-4) { const j = Math.min(mu * (1 + e) * -vn, tl / 2.5), t = V.mul(vt, -j / tl); this.v = V.add(this.v, t); this.w = V.add(w, V.mul(V.cross(r, t), 1.5 / (R * R))); } }
  step(h) {
    const a = this.accel(this.v, this.w); this.v = V.mad(this.v, a, h); const st = this.st; if (Math.abs(this.p[2]) > st.linea - .5) this.vuela(h); else this.p = V.mad(this.p, this.v, h); this.age += h; const p = this.p;
    if (p[1] < R) { p[1] = R; const vn = this.v[1]; if (vn < -.35) { // el césped es irregular, siempre igual en el mismo sitio: el bote se desvía un poco y pierde altura cuanto más fuerte cae
        this.emit('bote', -vn); const k = Math.min(.035, -vn * .006), n = V.norm([Math.sin(p[0] * 91.7 + p[2] * 47.3) * .5 * k, 1, Math.sin(p[2] * 83.1 - p[0] * 59.9) * .5 * k]); this.hit(n, V.dot(this.v, n), vn < -1 ? clamp(.66 - .016 * -vn, .42, .64) * AMB.bote : .25, AMB.agarre); if (this.v[1] < 0) this.v[1] = 0; } else { this.v[1] = 0; const s = Math.hypot(this.v[0], this.v[2]), f = Math.max(0, s - (.65 + .070 * s) * AMB.roce * h) / (s || 1); this.v[0] *= f; this.v[2] *= f;
        const k = 1 - Math.exp(-14 * h), wy = this.w[1] * (1 - 1.6 * h); this.v[0] -= this.v[2] * wy * .0011 * h * 60; this.w = [this.w[0] + (this.v[2] / R - this.w[0]) * k, wy, this.w[2] + (-this.v[0] / R - this.w[2]) * k]; } }
    if (Math.abs(p[2]) > st.linea - .4) for (const S of this.caps) this.solido(S, R + S[2] - 1e-5);          // por si algo lo empujó dentro: las manos, el césped o la malla
    if (!(this.servicio > 0) && (Math.abs(p[0]) > st.banda + 1.5 || Math.abs(p[2]) > st.linea + 9)) this.fuera = true; this.malla(h);
    const wl = V.len(this.w); if (wl > .01) { const s = Math.sin(wl * h / 2) / wl, q = this.q, d = [this.w[0] * s, this.w[1] * s, this.w[2] * s, Math.cos(wl * h / 2)]; this.q = [d[3] * q[0] + d[0] * q[3] + d[1] * q[2] - d[2] * q[1], d[3] * q[1] - d[0] * q[2] + d[1] * q[3] + d[2] * q[0], d[3] * q[2] + d[0] * q[1] - d[1] * q[0] + d[2] * q[3], d[3] * q[3] - d[0] * q[0] - d[1] * q[1] - d[2] * q[2]]; const l = Math.hypot(...this.q); this.q = this.q.map(x => x / l); }
    this.w = V.mul(this.w, 1 - .25 * h);
  }
  /** avanza `h` segundos deteniéndose en el punto exacto en que toca un poste, el travesaño, un soporte o un banderín, y sigue con la velocidad del rebote */
  vuela(h) {
    for (let k = 0; k < 4 && h > 1e-7; k++) { const q = V.mad(this.p, this.v, h); let t = 1, S = null; for (const c of this.caps) { const u = llega(this.p, q, c, R); if (u >= 0 && u < t) { t = u; S = c; } } this.p = V.lerp(this.p, q, t); if (!S) return; h *= 1 - t; this.solido(S, R + S[2] + 1e-3); }
  }
  /** contacto con un sólido: el balón queda en su superficie y rebota según dónde lo tocó. Un banderín cede; el metal del arco devuelve más */
  solido(S, m) {
    const [A, B, r, n] = S, p = this.p; for (let i = 0; i < 3; i++) if (p[i] + R < S.caja[i][0] - .01 || p[i] - R > S.caja[i][1] + .01) return; const d = V.sub(B, A), t = clamp(V.dot(V.sub(p, A), d) / V.dot(d, d), 0, 1), c = V.mad(A, d, t), e = V.sub(p, c), l = V.len(e); if (l >= m || l < 1e-5) return;
    const u = V.mul(e, 1 / l), vn = V.dot(this.v, u); if (l < R + r) this.p = V.mad(c, u, R + r); if (vn >= 0) return; if (vn < -.8 && r > .05) this.emit('palo', -vn); this.hit(u, vn, vn > -.5 ? 0 : n === 'banderin' ? .3 : n === 'tirante' ? .2 : .66, .28);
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
/** metros que le quedan por rodar a un balón que va a `s` m/s por el césped */
export const rodara = s => { const a = .65 * AMB.roce, b = .070 * AMB.roce; return s / b - a / (b * b) * Math.log(1 + b * s / a); };
/** el arrastre se mide contra el aire: con viento lateral el balón se va yendo poco a poco, más cuanto más vuela. A ras del césped apenas sopla. `y`: altura */
export function accel(v, w, y = 0) { const a = AMB.viento * clamp((y - R) / .5, 0, 1); if (a) v = [v[0] - a, v[1], v[2]]; const s = V.len(v), u = clamp((s - 9) / 9, 0, 1), k = (.0175 - .0078 * u * u * (3 - 2 * u)) * s, m0 = V.cross(w, v), tope = .0185 * s * s / Math.max(V.len(m0) * MAG, 1e-6), m = tope < 1 ? V.mul(m0, tope) : m0;          // el efecto se satura: girar más no curva sin límite
  return [-k * v[0] + m[0] * MAG, -k * v[1] - G + m[1] * MAG, -k * v[2] + m[2] * MAG]; }
/** simula la trayectoria libre (sin manos ni postes) */
export function predict(ball, p, v, w, tmax = 2.2, dt = 1 / 90) { const out = [[0, ...p]]; p = p.slice(); v = v.slice(); const alto = ball.servicio > 0 ? 0 : 1; for (let t = dt; t < tmax; t += dt) { v = V.mad(v, accel(v, w, p[1] * alto), dt); p = V.mad(p, v, dt); if (p[1] < R) { p[1] = R; if (Math.abs(v[1]) > .4) { const f = 1 - .24 * AMB.agarre; v[1] = -v[1] * .58 * AMB.bote; v[0] *= f; v[2] *= f; } else { v[1] = 0; const k = 1 - .08 * AMB.roce * dt; v[0] *= k; v[2] *= k; } } out.push([t, ...p]); } return out; }
