// Los dos modos de un jugador: desafíos de tiro encadenados y entrenamiento de precisión. El tipo de tiro se deduce de lo que hizo el balón, nunca del gesto ni del punto tocado.
import { V, clamp, lerp, rnd } from './mates.js';
import { R, cruza } from './fisica.js';
export const TIROS_RONDA = 5;
/** sigue el balón desde que sale hasta la línea de gol, o hasta que lo toca alguien o da en un palo */
export class Medidor {
  constructor(ball, st) { this.L = st.linea; this.p0 = ball.p.slice(); this.kmh = V.len(ball.v) * 3.6; this.q = [ball.p.slice()]; this.ult = null; this.rumbo = null; this.limpio = true; this.cruce = null; this.alto = ball.p[1]; }
  /** `intacto`: nadie lo ha tocado todavía */
  punto(ball, intacto) {
    if (!this.limpio || this.cruce) return; if (!intacto) { this.limpio = false; return; } const p = ball.p, a = this.ult ? this.ult.p : this.p0; if (p[2] <= -this.L) { const u = clamp((a[2] + this.L) / Math.max(a[2] - p[2], 1e-6), 0, 1); this.cruce = [lerp(a[0], p[0], u), lerp(a[1], p[1], u)]; }
    this.ult = { p: p.slice(), v: ball.v.slice(), w: ball.w.slice() }; this.alto = Math.max(this.alto, p[1]); const l = this.q[this.q.length - 1], d = this.p0[2] - p[2]; if (!this.rumbo && d > 1) this.rumbo = (p[0] - this.p0[0]) / d; if (l[2] - p[2] > .2) this.q.push(p.slice());
  }
  /** por dónde cruzó la línea, o por dónde la habría cruzado si nadie lo hubiera tocado */
  get llegada() { if (this.cruce) return this.cruce; const u = this.ult; if (!u) return null; if (u.v[2] > -2) return [u.p[0], u.p[1]]; const c = cruza(u.p, u, -this.L); return [c[0], Math.max(R, c[1])]; }
  /** rasgos del tiro. curva: metros que se apartó de la recta por la que salió, a la altura de la línea de gol (+ = hacia la derecha del jugador) */
  datos() {
    const f = this.llegada || [this.p0[0], this.p0[1]], d = this.p0[2] + this.L, tramo = this.q.filter(p => p[2] < this.p0[2] - d * .55), media = tramo.length ? tramo.reduce((s, p) => s + p[1], 0) / tramo.length : f[1];
    return { x: f[0], y: f[1], kmh: this.kmh, curva: this.rumbo === null ? 0 : f[0] - (this.p0[0] + this.rumbo * d), sube: this.alto - this.p0[1], media, raso: f[1] < .6 && media < .5 && tramo.every(p => p[1] < .75) && this.alto < Math.max(this.p0[1] + .15, .8) };
  }
}
// ---------- desafíos ----------
/** requisito: { raso, efecto: metros, gira: ±1, fuerte: km/h, alto: metros, lado: ±1 }. Uno vacío es tiro libre */
const m1 = v => v.toFixed(1).replace('.', ',') + ' m', der = s => s > 0 ? 'derecha' : 'izquierda';
export function nombre(r) {
  const n = []; if (r.raso) n.push('raso'); if (r.efecto) n.push(r.gira ? `efecto a la ${der(r.gira)}` : 'con efecto'); if (r.fuerte) n.push(`${r.fuerte} km/h`); if (r.alto) n.push('arriba'); if (r.lado) n.push(`lado ${r.lado > 0 ? 'derecho' : 'izquierdo'}`);
  const s = n.length ? n.join(' + ') : 'libre'; return s[0].toUpperCase() + s.slice(1);
}
/** cómo se consigue, en una línea */
export function pista(r) {
  if (r.raso && r.efecto) return 'Que llegue pegado al césped y se curve'; if (r.raso) return 'Que llegue pegado al césped'; if (r.efecto) return r.gira ? `Que se curve ${m1(r.efecto)} hacia la ${der(r.gira)}` : `Que se curve al menos ${m1(r.efecto)}`; if (r.alto) return `Que entre por encima de ${m1(r.alto)}`; if (r.lado) return 'Que entre por ese lado del arco'; if (r.fuerte) return 'Carga más el tiro'; return 'Marca como quieras';
}
/** null si el tiro cumple; si no, qué faltó, con la medida real */
export function falta(r, d) {
  if (r.raso && !d.raso) return `No fue raso: ${d.y >= .6 ? 'llegó a ' + m1(d.y) : 'iba por el aire'}`;
  if (r.efecto) { const c = r.gira ? d.curva * r.gira : Math.abs(d.curva); if (c < 0 && -c >= r.efecto - .05) return `Se curvó hacia la ${der(-r.gira)}`; if (c < r.efecto - .05) return `Le faltó efecto: ${m1(Math.max(0, c))} de ${m1(r.efecto)}`; }
  if (r.fuerte && d.kmh < r.fuerte - .5) return `Le faltó fuerza: ${Math.round(d.kmh)} de ${r.fuerte} km/h`; if (r.alto && d.y < r.alto - .05) return `Entró bajo: ${m1(d.y)} de ${m1(r.alto)}`; if (r.lado && d.x * r.lado < .1) return 'Entró por el otro lado'; return null;
}
/** qué se pide en el tiro `i` (0..2) de la ronda `n` (desde 1): raso, con efecto y libre; cada ronda añade requisitos y sube las exigencias */
export function pide(n, i, r = Math.random) {
  const s = () => r() < .5 ? -1 : 1, ef = Math.min(2, .8 + .2 * (n - 1)), kmh = Math.min(100, 65 + 5 * n), q = [{ raso: 1 }, { efecto: +ef.toFixed(1) }, {}][i]; if (n === 1) return q;
  const op = [['fuerte', 'lado', 'efecto'], ['gira', 'alto', 'raso', 'lado'], ['fuerte', 'alto', 'lado']][i].slice(), pon = Math.min(n > 4 ? 3 : n > 2 ? 2 : 1, op.length); let k = 0;
  while (k < pon && op.length) { const o = op.splice(r() * op.length | 0, 1)[0]; if (o === 'raso' && q.alto || o === 'alto' && q.raso) continue; k++;
    if (o === 'fuerte') q.fuerte = kmh; if (o === 'lado') q.lado = s(); if (o === 'gira') q.gira = s(); if (o === 'raso') q.raso = 1; if (o === 'alto') q.alto = +Math.min(1.6, 1 + .1 * n).toFixed(1); if (o === 'efecto') q.efecto = +Math.max(.6, ef - .5).toFixed(1); }
  if (q.alto && q.efecto) { q.alto = Math.min(q.alto, 1.4); q.efecto = Math.min(q.efecto, 1.2); } if (q.raso && q.efecto) q.efecto = Math.min(q.efecto, 1); if (q.raso && q.fuerte) q.fuerte = Math.min(q.fuerte, 90); if (q.lado && q.gira) delete q.gira; return q;
}
/** nivel del arquero rival en cada ronda (0 fácil, 2 difícil) */
export const nivelRonda = n => Math.min(2.2, (n - 1) * .3);
// ---------- precisión ----------
export const ZONAS = [{ r: .52, pts: 50 }, { r: .42, pts: 100 }, { r: .32, pts: 150 }];
/** tres zonas pequeñas repartidas por el arco: lejos del centro, sin tocarse y en sitios distintos a los del intento anterior */
export function zonas({ X, Y }, antes = [], r = Math.random) {
  const L = [], a = (x, y) => x + r() * (y - x); for (const z of [2, 1, 0]) { const c = ZONAS[z]; let q; for (let k = 0; k < 200; k++) { q = { ...c, i: z, x: a(1.1 + c.r, X - c.r - .16) * (r() < .5 ? -1 : 1), y: a(c.r + .06, Y - c.r - .16) }; if (k > 150 ? L.every(o => Math.hypot(o.x - q.x, o.y - q.y) > o.r + q.r + .05) : L.every(o => Math.hypot(o.x - q.x, o.y - q.y) > o.r + q.r + .3) && antes.every(o => Math.hypot(o.x - q.x, o.y - q.y) > .7) && !(L.length === 2 && L.every(o => o.x * q.x > 0))) break; } L.push(q); }
  return L.reverse();
}
/** resultado de un tiro que cruza el plano del arco en (x, y): zona tocada, puntos (hasta el 50 % más por centrarlo) y precisión 0..100 respecto a la más cercana */
export function puntua(L, x, y) {
  let mejor = null, cerca = 9; for (const z of L) { const d = Math.hypot(z.x - x, z.y - y); cerca = Math.min(cerca, Math.max(0, d - z.r * .35)); if (d <= z.r) { const pts = Math.round(z.pts * (1 + .5 * (1 - d / z.r)) / 5) * 5; if (!mejor || pts > mejor.pts) mejor = { z, pts }; } } return { zona: mejor && mejor.z, pts: mejor ? mejor.pts : 0, pre: Math.round(100 * clamp(1 - cerca / 1.8, 0, 1)) };
}
// ---------- partida ----------
/** lleva una partida de cualquiera de los dos modos. `m` son las piezas del juego: { A, B, ball, st, G, ia, sirve(), avisa(s, ms), nivel(d, suave), pinta(reto), fin(reto), exito(), store } */
export class Reto {
  constructor(tipo, m) { this.tipo = tipo; this.m = m; this.marca = Reto.mejor(tipo, m.store); this.t = 0; this.fase = 'espera'; this.med = null; this.racha = 0; this.ronda = 1; this.i = 0; this.hechos = []; this.pts = 0; this.zonas = []; this.luz = 0; this.dado = null; this.cierra = null; if (tipo === 'precision') m.nivel(0, 1); this.prepara(); }
  static mejor(tipo, store) { try { const o = JSON.parse(store.get('reto-' + tipo) || '{}'), n = x => Number.isFinite(x) && x >= 0 ? x : 0; return tipo === 'desafio' ? { racha: n(o.racha), ronda: Math.max(1, n(o.ronda)) } : { pts: n(o.pts), aciertos: n(o.aciertos), pre: n(o.pre) }; } catch (_) { return tipo === 'desafio' ? { racha: 0, ronda: 1 } : { pts: 0, aciertos: 0, pre: 0 }; } }
  /** deja listo el siguiente tiro */
  prepara() { if (this.tipo === 'desafio') { this.req = pide(this.ronda, this.i); this.m.nivel(nivelRonda(this.ronda), clamp(1 - (this.ronda - 1) / 4, 0, 1)); } else { this.zonas = zonas(this.m.st.arco, this.zonas); this.dado = null; } this.luz = 0; this.m.pinta(this); }
  /** el balón acaba de salir de los pies o de las manos del jugador */
  disparo() { if (this.fase === 'vuelo' || this.fase === 'pausa') return; this.fase = 'vuelo'; this.t = 0; this.toco = 0; this.med = new Medidor(this.m.ball, this.m.st); }
  /** en cada paso de la física */
  sigue() { const { ball, A, G } = this.m; if (this.fase !== 'vuelo') return; const antes = this.med.cruce; this.med.punto(ball, ball.lastBy === A && !(G.tiro && G.tiro.palo)); if (!antes && this.med.cruce && this.tipo === 'precision') this.resuelve('cruza'); }
  gol() { if (this.fase === 'vuelo') this.resuelve('gol'); }
  paso(dt) {
    const { A, B, ball, G } = this.m; this.t += dt; if (this.luz > 0) this.luz = Math.max(0, this.luz - dt * .8);
    if (this.fase === 'pausa') { if ((this.queda -= dt) <= 0) this.siguiente(); return; }
    if (this.fase === 'espera') { if (A.has) { this.fase = 'listo'; this.t = 0; } else if (this.t > 2.8 || B.has) this.saca(); return; }
    if (this.fase === 'listo') { if (A.has || A.shot) this.t = 0; else if (this.t > .7) this.saca(); return; }          // se le escapó sin tirar: otra vez
    const L = this.m.st.linea, sp = V.len(ball.v), z = ball.p[2], tocado = ball.lastBy === B || G.tiro && (G.tiro.palo || G.tiro.salvo); if (tocado) this.toco += dt;
    if (B.has) return this.resuelve('atajado'); if (A.has) return this.resuelve(ball.lastBy === B || G.tiro && G.tiro.salvo ? 'atajado' : 'fuera');
    if (this.toco > 0 && (this.toco > 1.6 || sp < 1.5 || z > -L + 4)) return this.resuelve(G.tiro && G.tiro.palo && !G.tiro.salvo ? 'palo' : 'atajado'); if (z < -L - .5 || ball.fuera || sp < .4 || this.t > 5) this.resuelve('fuera');
  }
  resuelve(como) {
    const { m, tipo } = this, d = this.med.datos(); this.fase = 'pausa'; this.como = como; this.d = d; const motivo = { atajado: 'Atajado', palo: 'Al palo', fuera: m.G.tiro && m.G.tiro.motivo || 'Afuera' }[como];
    if (tipo === 'precision') { const X = m.st.arco.X, dentro = Math.abs(d.x) < X && d.y < m.st.arco.Y, q = puntua(this.zonas, d.x, d.y); this.dado = q.zona && como === 'cruza' ? q.zona : null; const pts = this.dado ? q.pts : 0; this.pts += pts; this.hechos.push({ ok: !!this.dado, pts, pre: q.pre }); this.queda = 1.1; if (this.dado) { this.luz = 1; m.exito(); m.avisa(`+${pts}`, 1100); } else m.avisa(como === 'atajado' ? q.zona ? 'Iba a la zona, pero lo atajó' : 'Atajado' : como === 'cruza' && dentro ? 'Fuera de las zonas' : como === 'palo' ? 'Al palo' : 'Afuera', 1300); m.pinta(this); return; }
    const f = como === 'gol' ? falta(this.req, d) : motivo; if (!f) { this.racha++; this.queda = 1.5; m.exito(); m.avisa(this.elogio(d), 1700); } else { this.cierra = f; this.queda = 1.5; m.avisa(f, 2200); } this.ok = !f; m.pinta(this);
  }
  /** lo medido en el tiro que se pedía */
  elogio(d) { const r = this.req; return '¡Bien! ' + (r.efecto ? `Curva de ${m1(Math.abs(d.curva))}` : r.raso ? `Entró a ${m1(d.y)} del suelo` : r.alto ? `Entró a ${m1(d.y)}` : `${Math.round(d.kmh)} km/h`); }
  siguiente() {
    if (this.tipo === 'precision') { if (this.hechos.length >= TIROS_RONDA) return this.acaba(); } else { if (this.cierra) return this.acaba(); if (++this.i > 2) { this.i = 0; this.ronda++; this.m.avisa(`Ronda ${this.ronda}`, 1500); } } this.prepara(); this.saca();
  }
  saca() { this.fase = 'espera'; this.t = 0; this.m.sirve(); }
  get aciertos() { return this.hechos.filter(h => h.ok).length; }
  get precision() { const n = this.hechos.length; return n ? Math.round(this.hechos.reduce((s, h) => s + h.pre, 0) / n) : 0; }
  acaba() {
    this.fase = 'fin'; const a = this.marca, y = this.tipo === 'desafio' ? { racha: this.racha, ronda: this.ronda } : { pts: this.pts, aciertos: this.aciertos, pre: this.precision }, k = this.tipo === 'desafio' ? 'racha' : 'pts'; this.record = y[k] > a[k]; const n = {}; for (const c in a) n[c] = Math.max(a[c], y[c]); this.marca = n; this.m.store.set('reto-' + this.tipo, JSON.stringify(n)); this.m.fin(this);
  }
}
