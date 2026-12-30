// Anatomía del esqueleto: ejes reales de cada articulación, límites y medición. La usan el armado de extremidades (anim.js), la vista de depuración y las pruebas.
import { V, Q, clamp } from './mates.js';
const GR = 180 / Math.PI;
/** límites en grados. Codo y rodilla son bisagras: solo doblan hacia un lado. La muñeca y el tobillo se reparten en ejes propios */
export const LIM = {
  codo: [0, 148], codoLado: 6, prono: [-95, 95], muneca: [-70, 72], desvio: [-38, 26],
  rodilla: [0, 146], rodillaLado: 5, planta: [-30, 58], pieGiro: [-28, 28], pieLado: [-24, 24],
  /** la cadera llega a 128 solo con la rodilla doblada: estirada la frenan los isquiotibiales. [recta, ganancia por grado de rodilla] */
  isquios: [92, .36], cadera: [-38, 128], caderaAbre: [-32, 72], cabeza: 82
};
/** cuaternión a partir de tres ejes ortonormales (columnas) */
export const deEjes = (x, y, z) => {
  const t = x[0] + y[1] + z[2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; } return q;
};
/** parte de `v` perpendicular a `d` (unitario), normalizada; si se anula usa `alt` */
export const perp = (v, d, alt) => { let p = V.mad(v, d, -V.dot(v, d)); if (V.len(p) < 1e-4 && alt) p = V.mad(alt, d, -V.dot(alt, d)); return V.norm(p); };
/** marco con el eje del hueso y el lado hacia el que apunta la articulación (codo o rodilla) */
export const marco = (d, p) => { p = perp(p, d); return deEjes(d, p, V.cross(d, p)); };
/** separa `q` en giro alrededor de `eje` y lo demás: q = resto · giro. Devuelve el ángulo del giro (-π, π] */
export const giroEn = (q, eje) => { let a = 2 * Math.atan2(q[0] * eje[0] + q[1] * eje[1] + q[2] * eje[2], q[3]); if (a > Math.PI) a -= 2 * Math.PI; if (a <= -Math.PI) a += 2 * Math.PI; return a; };
/** tope blando: libre por dentro y cada vez más firme en los últimos 12 grados, sin pasarse nunca. Un tope seco daría un tirón */
const suave = (x, a, b) => { const m = Math.min(.21, (b - a) * .2); if (x > b - m) return b - m * Math.exp(-(x - b + m) / m); if (x < a + m) return a + m * Math.exp((x - a - m) / m); return x; };
export class Anatomia {
  constructor(skin) {
    this.ix = {}; skin.names.forEach((n, i) => this.ix[n] = i); const G = [], X = []; for (const i of skin.order) { const p = skin.par[i], r = Array.from(skin.r[i]), t = skin.t[i]; if (p < 0) { G[i] = r; X[i] = Array.from(t); } else { G[i] = Q.mul(G[p], r); X[i] = V.add(X[p], Q.rot(G[p], t)); } }
    this.G0 = G; this.X0 = X; this.inv = G.map(Q.conj); const x = n => X[this.ix[n]];
    for (const s of 'lr') {
      const S = x('upperarm_' + s), E = x('lowerarm_' + s), H = x('hand_' + s), T = x('thigh_' + s), K = x('calf_' + s), F = x('foot_' + s), B = x('ball_' + s), sg = s === 'l' ? 1 : -1;
      const d1 = V.norm(V.sub(E, S)), d2 = V.norm(V.sub(H, E)), pole = V.sub(E, V.lerp(S, H, .5)), fd = V.norm(V.sub(x('middle_01_' + s), H)); let pn = V.norm(V.cross(V.sub(x('index_01_' + s), H), V.sub(x('pinky_01_' + s), H))); if (V.dot(pn, V.sub(x('thumb_02_' + s), V.lerp(x('index_01_' + s), H, .5))) < 0) pn = V.mul(pn, -1);
      // el eje de la mano sigue el antebrazo en reposo: así una muñeca recta mide 0
      const pnE = perp(pn, d2), lado = V.mul(V.cross(d2, pnE), V.dot(V.cross(d2, pnE), V.sub(x('thumb_01_' + s), H)) > 0 ? 1 : -1);
      this['a' + s] = { sg, d1, d2, p0: pole, M1: Q.conj(marco(d1, pole)), M2: Q.conj(marco(d2, pole)), fd, pn, pnE, lado, l1: V.dist(S, E), l2: V.dist(E, H), p2: perp(pole, d2) };
      const t1 = V.norm(V.sub(K, T)), t2 = V.norm(V.sub(F, K)), ad = [0, 0, 1]; this['p' + s] = { sg, d1: t1, d2: t2, M1: Q.conj(marco(t1, ad)), M2: Q.conj(marco(t2, ad)), l1: V.dist(T, K), l2: V.dist(K, F), p2: perp(ad, t2), min: Math.sqrt(V.dist(T, K) ** 2 + V.dist(K, F) ** 2 - 2 * V.dist(T, K) * V.dist(K, F) * Math.cos((180 - LIM.rodilla[1] + 1) / GR)), bola: V.sub(B, F), alto: F[1], altoB: B[1] };
    }
  }
  /** giro de un hueso respecto a su reposo, en el mundo */
  D(rig, n) { const i = this.ix[n]; return Q.mul(rig.G[i], this.inv[i]); }
  /** ángulos de las cuatro extremidades y del cuello, en grados, tal como quedaron dibujados */
  mide(rig) {
    const o = {}, X = n => rig.X[this.ix[n]];
    for (const s of 'lr') {
      for (const [k, A, B, C, E, A_] of [['codo', 'upperarm_', 'lowerarm_', 'hand_', 'hand_', 'a'], ['rodilla', 'thigh_', 'calf_', 'foot_', 'foot_', 'p']]) {
        const a = this[A_ + s], D1 = this.D(rig, A + s), f = V.norm(V.sub(X(C + s), X(B + s))), d = Q.rot(D1, a.d1), p = Q.rot(D1, perp(A_ === 'a' ? a.p0 : [0, 0, 1], a.d1)), c = V.cross(d, p);
        o[k + '_' + s] = Math.atan2(-V.dot(f, p), V.dot(f, d)) * GR; o[k + 'Lado_' + s] = Math.asin(clamp(V.dot(f, c), -1, 1)) * GR; o['l1' + k + s] = V.dist(X(A + s), X(B + s)); o['l2' + k + s] = V.dist(X(B + s), X(C + s));
        // giro ideal del segundo hueso (bisagra pura) y desde ahí la muñeca o el tobillo
        const h = perp(V.cross(c, f), f), D2 = Q.mul(marco(f, h), a.M2), R = Q.mul(Q.conj(D2), this.D(rig, E + s));
        o[k + 'Giro_' + s] = giroEn(Q.mul(Q.conj(D2), this.D(rig, B + s)), a.d2) * GR;
        if (A_ === 'a') { const m = this.muneca(R, a); o['prono_' + s] = m.pr * GR; o['muneca_' + s] = m.fl * GR; o['desvio_' + s] = m.de * GR; }
        else { const m = this.tobillo(R); o['planta_' + s] = m.pl * GR; o['pieGiro_' + s] = m.gi * a.sg * GR; o['pieLado_' + s] = m.la * a.sg * GR; }
      }
      const t = Q.rot(Q.conj(this.D(rig, 'pelvis')), V.norm(V.sub(X('calf_' + s), X('thigh_' + s)))); o['cadera_' + s] = Math.atan2(t[2], -t[1]) * GR; o['caderaAbre_' + s] = Math.asin(clamp(t[0] * this['p' + s].sg, -1, 1)) * GR; if (Math.abs(o['caderaAbre_' + s]) > 60) o['cadera_' + s] = 0;
    }
    const R = Q.mul(Q.conj(this.D(rig, 'spine_03')), this.D(rig, 'head')); o.cabeza = 2 * Math.acos(clamp(Math.abs(R[3]), 0, 1)) * GR; return o;
  }
  /** muñeca: pronación (giro sobre el antebrazo), flexión hacia la palma y desvío hacia el pulgar. R: mano respecto al antebrazo */
  muneca(R, a) { const pr = giroEn(R, a.d2), g = Q.axis(a.d2, pr), sw = Q.mul(R, Q.conj(g)), v = Q.rot(sw, a.d2), pn = Q.rot(g, a.pnE), la = Q.rot(g, a.lado); return { pr, fl: Math.atan2(V.dot(v, pn), V.dot(v, a.d2)), de: Math.asin(clamp(V.dot(v, la), -1, 1)) }; }
  /** tobillo: punta abajo (+), giro hacia fuera y ladeo. R: pie respecto a la pantorrilla */
  tobillo(R) { const f = Q.rot(R, [0, 0, 1]); let gi = Math.atan2(f[0], f[2]), pl = -Math.asin(clamp(f[1], -1, 1)); if (Math.abs(gi) > Math.PI / 2) { gi -= Math.sign(gi) * Math.PI; pl = (pl < 0 ? -Math.PI : Math.PI) - pl; }          // punta más allá de la vertical: sigue siendo flexión, no media vuelta
    const b = Q.mul(Q.axis([0, 1, 0], gi), Q.axis([1, 0, 0], pl)), r = Q.mul(Q.conj(b), R); return { pl, gi, la: giroEn(r, [0, 0, 1]) }; }
  /** devuelve la orientación `R` (mano respecto al antebrazo) dentro de lo que permite una muñeca, y cuánto giro sobró: ese resto lo aporta el codo.
      `ant`: ángulos del fotograma anterior, para no pasar de un tope al otro dando la vuelta por detrás; `paso`: cuánto puede cambiar cada uno */
  topaMuneca(R, a, ant, paso) {
    const m = this.muneca(R, a), r = Math.PI / 180, T = Math.PI * 2; if (ant) m.pr = ant[0] + ((m.pr - ant[0]) % T + T + Math.PI) % T - Math.PI; let pr = suave(m.pr, LIM.prono[0] * r, LIM.prono[1] * r), fl = suave(m.fl, LIM.muneca[0] * r, LIM.muneca[1] * r), de = suave(m.de, LIM.desvio[0] * r, LIM.desvio[1] * r); const giro = pr; if (ant && paso) { pr = ant[0] + clamp(pr - ant[0], -paso, paso); fl = ant[1] + clamp(fl - ant[1], -paso, paso); de = ant[2] + clamp(de - ant[2], -paso, paso); } const g = Q.axis(a.d2, pr), pn = Q.rot(g, a.pnE), la = Q.rot(g, a.lado), c = Math.cos(de);
    return { q: Q.mul(Q.arc(a.d2, V.norm(V.add(V.mul(a.d2, c * Math.cos(fl)), V.add(V.mul(pn, c * Math.sin(fl)), V.mul(la, Math.sin(de)))))), g), pr, m: [pr, fl, de], sobra: m.pr - giro };
  }
  /** lo mismo con el pie respecto a la pantorrilla. El giro que sobra lo aporta la cadera, girando la rodilla */
  topaTobillo(R, sg) {
    const m = this.tobillo(R), r = Math.PI / 180, l = ([a, b]) => sg > 0 ? [a * r, b * r] : [-b * r, -a * r], pl = suave(m.pl, LIM.planta[0] * r, LIM.planta[1] * r), gi = suave(m.gi, ...l(LIM.pieGiro)), la = suave(m.la, ...l(LIM.pieLado));
    return { q: Q.mul(Q.mul(Q.axis([0, 1, 0], gi), Q.axis([1, 0, 0], pl)), Q.axis([0, 0, 1], la)), sobra: m.gi - gi };
  }
  /** articulaciones fuera de límite: [nombre, grados de exceso] */
  faltas(o, tol = 1.5) {
    const l = [], e = (n, v, [a, b]) => { const x = v < a ? a - v : v > b ? v - b : 0; if (x > tol) l.push([n, x, v]); };
    for (const s of 'lr') { for (const k of ['codo', 'prono', 'muneca', 'desvio', 'rodilla', 'planta', 'pieGiro', 'pieLado', 'cadera', 'caderaAbre']) e(k + '_' + s, o[k + '_' + s], LIM[k]); for (const k of ['codoLado', 'rodillaLado']) e(k + '_' + s, o[k + '_' + s], [-LIM[k], LIM[k]]); }
    for (const s of 'lr') if (o['cadera_' + s] > 60) e('isquios_' + s, o['cadera_' + s], [-99, LIM.isquios[0] + LIM.isquios[1] * o['rodilla_' + s]]);
    e('cabeza', o.cabeza, [0, LIM.cabeza]); return l;
  }
}
