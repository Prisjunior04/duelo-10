// Vista de depuración: esqueleto, ejes, volúmenes de colisión, apoyos y trayectoria. Apagada en el juego normal: se abre con ?depura en la dirección o con F9.
import { V, Q } from './mates.js';
import { R } from './fisica.js';
const VERDE = [.2, 1, .45, 1], ROJO = [1, .15, .15, 1], AZUL = [.35, .75, 1, .55], AMAR = [1, .85, .2, .9], BLANCO = [1, 1, 1, .8], MAGENTA = [1, .35, .95, .9], HUESO = [.95, .95, 1, 1];
export function dibujaEsqueleto(RX, quien, ball, path) {
  const d = [], l = (a, b, c) => d.push(a[0], a[1], a[2], ...c, b[0], b[1], b[2], ...c), ejes = n => { const a = V.norm(Math.abs(n[1]) < .9 ? V.cross(n, [0, 1, 0]) : V.cross(n, [1, 0, 0])); return [a, V.cross(n, a)]; };
  const aro = (o, a, b, r, c, k = 12) => { let p = V.mad(o, a, r); for (let i = 1; i <= k; i++) { const t = i / k * 6.28318, q = V.mad(V.mad(o, a, Math.cos(t) * r), b, Math.sin(t) * r); l(p, q, c); p = q; } }, esfera = (o, r, c) => { aro(o, [1, 0, 0], [0, 1, 0], r, c); aro(o, [1, 0, 0], [0, 0, 1], r, c); aro(o, [0, 1, 0], [0, 0, 1], r, c); };
  for (const k of quien) {
    const g = k.rig, X = g.X, par = g.s.par, mal = new Set(g.an.faltas(g.an.mide(g), 1.5).map(f => String(f[0] ?? f)));
    for (let i = 0; i < g.n; i++) { const n = g.s.names[i], p = par[i]; if (p < 0 || g.s.names[p] === 'Root') continue; const s = n.slice(-1), roto = [...mal].some(m => m.endsWith('_' + s) && ({ codo: 'lowerarm', prono: 'hand', muneca: 'hand', desvio: 'hand', rodilla: 'calf', planta: 'foot', pieGiro: 'foot', pieLado: 'foot', cadera: 'thigh', caderaAbre: 'thigh' })[m.slice(0, -2)] === n.slice(0, -2)); l(X[p], X[i], roto ? ROJO : HUESO); }          // en rojo, la articulación que pasa de su tope
    for (const b of k.bodies) { const u = V.sub(b.pb, b.pa), n = V.norm(u), [e, f] = ejes(n); aro(b.pa, e, f, b.r, AZUL); aro(b.pb, e, f, b.r, AZUL); for (const q of [e, f, V.mul(e, -1), V.mul(f, -1)]) l(V.mad(b.pa, q, b.r), V.mad(b.pb, q, b.r), AZUL); }
    for (const s of 'lr') { const h = k.hands[s], w = V.cross(h.n, h.f), P = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => V.mad(V.mad(h.p, h.f, a * .092), w, b * .045)); P.forEach((p, i) => l(p, P[(i + 1) % 4], AMAR)); l(h.p, V.mad(h.p, h.n, .12), AMAR);
      const e = k.cu.pie[s]; if (e) aro([X[g.ix['ball_' + s]][0], .01, X[g.ix['ball_' + s]][2]], [1, 0, 0], [0, 0, 1], .09, e.fijo && !e.paso ? VERDE : ROJO, 16); }          // verde: pie clavado en el césped
    const c = V.lerp(X[g.ix.pelvis], X[g.ix.spine_02], .4); l(c, [c[0], 0, c[2]], MAGENTA); aro([c[0], .01, c[2]], [1, 0, 0], [0, 0, 1], .04, MAGENTA, 8);          // centro de gravedad y su proyección
  }
  for (const c of quien[0] && quien[0].st.solidos || []) { const [e, f] = ejes(V.norm(V.sub(c[1], c[0]))); aro(c[0], e, f, c[2], MAGENTA, 8); aro(c[1], e, f, c[2], MAGENTA, 8); for (const q of [e, f, V.mul(e, -1), V.mul(f, -1)]) l(V.mad(c[0], q, c[2]), V.mad(c[1], q, c[2]), MAGENTA); }          // lo sólido del campo, con el grosor con que se choca
  esfera(ball.p, R, BLANCO); l(ball.p, V.mad(ball.p, ball.v, .08), VERDE); for (let i = 1; i < path.length; i++) l(path[i - 1].slice(1, 4), path[i].slice(1, 4), AMAR); RX.lineas(d);
}
