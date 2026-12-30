// Una ronda de entrenamiento de portero: los tiradores arman y pegan con sus animaciones, el balón vuela con la física del partido y aquí solo se decide quién tira, cuándo y cómo acabó.
import { V, clamp, rnd } from './mates.js';
import { Ball, R, TIROS, predict, calcula, golpea, cruza } from './fisica.js';
import { ENTRENOS, serie, califica, rendimiento, estrellas, anota, PUNTOS_TIRO, RACHA, TOPE_RACHA } from './entrenos.js';
/** dónde se colocan los tiradores (x, z) y cuánto se alejan en cada nivel. El arco del jugador está en z positivo */
const SITIOS = { estiradas: [[0, -2.6, 1.1]], blocajes: [[0, -.6]], reflejos: [[0, -2.2], [-6.2, .6], [6.2, .6]] };
export class Practica {
  /** `m`: piezas del juego { A, tiradores, ball, st, G, tira(k, args), lanza(args), avisa(s, ms, tono), pinta(r), acierto(q), fallo(), fin(r), store } */
  constructor(p, m) {
    this.tipo = p.modo; this.nivel = p.nivel; this.m = m; this.E = ENTRENOS[p.modo]; this.guarda = true; this.zonas = []; this.hechos = []; this.racha = this.mejor = this.pts = 0; this.serie = serie(p.modo, p.nivel); this.i = 0; this.fase = 'listo'; this.t = -1.2; this.act = this.plan = null;
    const { A, ball, st } = m; ball.shoot([4.6, R, st.linea + .8], [0, 0, 0]); ball.free = true; ball.lastBy = null; this.antes = { A: A.onShot, k: [] }; A.onShot = (...a) => m.lanza(a);
    this.T = SITIOS[p.modo].map(([x, z, lejos = 0], j) => { z -= lejos * p.nivel; const k = m.tiradores[j]; this.antes.k.push({ k, onShot: k.onShot, side: k.side, yaw0: k.yaw0 }); k.side = -1; k.yaw0 = 0; k.libre = true; k.neutro(); k.reset(true); k.fuerza = 1; k.giro = 1; k.err = .55; k.skill = 1; k.awareT = 1; k.p = [x, 0, z]; k.aimX = 0; k.onShot = (...a) => m.tira(k, a); const b = new Ball(st); b.p = k.wd([0, 1.1, .3]); k.grab(b); return { k, b, x0: x, x, z, rep: 0, busca: 0 }; });
    this.prepara(); m.avisa(this.E.aviso, 2200);
  }
  /** deja a los arqueros como estaban: los usan también los partidos y los menús */
  sal() { this.m.A.onShot = this.antes.A; this.m.A.frente = false; for (const { k, ...o } of this.antes.k) { Object.assign(k, o); k.libre = false; k.has = false; k.shot = k.carga = k.puesto = null; k.reset(true); } }
  get tiro() { return this.serie[this.i]; }
  get rend() { return rendimiento(this.hechos); }
  get paradas() { return this.hechos.filter(h => h.como !== 'gol').length; }
  /** lo que pide el entrenador, cuando ya lo ha dicho */
  get orden() { const t = this.tiro, f = this.fase; return !t || !t.orden || f === 'pausa' || f === 'fin' ? null : t.avisa === 'antes' || f === 'vuelo' || t.avisa === 'arma' && f === 'arma' ? t.orden : null; }
  /** color del aro de llegada */
  get aro() { const o = this.orden; return o === 'atrapar' ? [.2, .95, .4, .85] : o === 'despejar' ? [1, .5, .08, .85] : this.tiro && this.tiro.doble ? [1, .78, .12, .9] : null; }
  get balones() { return this.T.map(t => t.b); }
  prepara() { const t = this.tiro, q = this.T[t.de]; q.x = q.x0 + t.desde; this.m.pinta(this); }
  pon(f) { this.fase = f; this.t = 0; this.m.pinta(this); }
  /** el balón del tirador pasa a ser el del juego, y el anterior sigue rodando como uno más */
  cambia(b) { const g = this.m.ball, e = o => ({ p: o.p.slice(), v: o.v.slice(), w: o.w.slice(), q: o.q.slice() }), x = e(g), y = e(b), quieto = Math.abs(x.p[2]) > this.m.st.linea - .6; g.shoot(y.p, y.v, y.w); g.q = y.q; g.free = false; g.lastBy = null; b.shoot(x.p, quieto ? [0, 0, 0] : x.v, x.w); b.q = x.q; b.free = true; b.lastBy = null; b.servicio = 99; }
  /** potencia del tiro. Si a esa rapidez el balón no puede llegar a la altura pedida sin botar antes, sube lo justo */
  potencia(k, t) {
    const c = TIROS[t.gesto].v, L = this.m.st.linea, P = k.wd([0, t.gesto === 'suelo' ? R : t.gesto === 'volea' ? .5 : 1.7, .8]), T = [t.x, t.y, L]; let v = t.v; const pw = () => clamp((v - c[0]) / (c[1] - c[0]), .02, 1);
    if (t.zona !== 'bajo' && t.gesto !== 'raso') for (let i = 0; i < 12; i++, v += .8) { const q = calcula(t.gesto, P, T, pw(), t.curva, k.side, k); if (cruza(P, golpea(t.gesto, q.dir, pw(), q.toque, k.side, k), L)[1] > t.y - .12) break; } return pw();
  }
  arma() {
    const t = this.tiro, q = this.T[t.de]; for (const o of this.T) if (o.k.carga) o.k.cancelCharge(); this.cambia(q.b); this.act = q; q.sale = false; this.m.G.live = false; this.toco = 0; this.reac = null; this.acc = null; this.falta = null; this.pon('arma');
    q.k.startShot(t.gesto, [t.x, t.y], this.potencia(q.k, t), t.curva);
  }
  /** el balón acaba de salir hacia el arco */
  disparo() { if (this.fase !== 'arma') return; this.act.sale = true; this.act.rep = .7; this.pon('vuelo'); if (this.m.A.busy && this.m.A.diving) { this.reac = 0; this.acc = 'atrapar'; } }
  sigue() {}
  gol() { if (this.fase === 'vuelo') this.resuelve('gol'); }
  /** Estiradas y reflejos: el botón vale desde que se pulsa, pero el gesto sale cuando toca. Mientras tanto el arquero da el paso hacia ese lado, como haría de verdad. `d`: -1, 1 o 0 (de pie). Devuelve si se encarga del gesto */
  pide(d, high) { const { A } = this.m; if (this.tipo === 'blocajes' || this.fase !== 'vuelo' || this.toco || A.busy || A.has) return false; if (this.reac === null) { this.reac = this.t; this.acc = 'atrapar'; } this.plan = { d, high }; return true; }
  /** hacia dónde anda solo: [x, z]: a su sitio en el arco entre un tiro y otro, y hacia el lado elegido antes de lanzarse. `quieto`: el jugador no lo está moviendo */
  empuja(quieto) { const q = this.plan, { A } = this.m; if (A.busy) return null; if (!q) { const x = -A.p[0], z = this.m.st.linea - .8 - A.p[2]; return quieto && (this.fase === 'listo' || this.fase === 'pausa') && !A.has && Math.hypot(x, z) > .12 ? [clamp(x * 2, -1, 1), clamp(z * 2, -1, 1)] : null; } const i = this.m.ve() ? this.m.lee() : null, dx = i ? i.x - A.p[0] : q.d * 2; const v = q.d ? dx * q.d > 1.1 || dx * q.d < 0 ? q.d : 0 : Math.abs(dx) < .8 && Math.abs(dx) > .15 ? Math.sign(dx) * .6 : 0; return v ? [v, 0] : null; }
  cumple() { const q = this.plan, { A } = this.m; if (!q) return; if (this.fase !== 'vuelo' || this.toco || A.busy || A.has) { this.plan = null; return; } const i = this.m.lee(); if (i && i.t > (q.d ? .56 : .34)) return; this.plan = null; A.cool = 0; this.m.hace(q.d, q.high); }
  /** botones del blocaje: el gesto lo elige la altura del balón; la intención, el jugador */
  accion(q) {
    if (this.tipo !== 'blocajes') return false; const { A, ball } = this.m; if (A.busy || A.has) return true; const vivo = this.fase === 'vuelo' && !this.toco && this.m.ve(), l = vivo ? this.m.lee() : null, i = l && l.t < .9 ? { ...l, x: clamp(l.x, A.p[0] - .6, A.p[0] + .6) } : { x: A.p[0], y: 1.2, t: .3 };
    A.save(i, true); const y = i.y; if (q === 'despejar' && y > 1.2) A.play('punos', { fade: .08, state: 'atajada' }); A.rate = clamp(A.clip.pico / Math.max(i.t, .06), .8, 1.7); A.cool = 0; A.cansa(.03); const des = q === 'despejar'; A.manos = { n: 2, s: 'r', dir: Math.sign(i.x - A.p[0]) || (Math.random() < .5 ? -1 : 1), est: 0, y, atrapa: !des, despeja: des, punos: des && y > 1.2, t: 0 };
    if (this.fase === 'vuelo') { this.acc = q; this.falta = l ? l.t : null; } return true;
  }
  /** mueve a los tiradores y sus balones. `path`: trayectoria prevista del balón en juego */
  actua(dt, path) {
    const { ball } = this.m; for (const q of this.T) {
      const { k, b } = q, mio = this.act === q && !q.sale, dx = q.x - k.p[0], dz = q.z - k.p[2], l = Math.hypot(dx, dz); k.move = l > .08 && this.fase !== 'fin' ? [clamp(dx * 2, -1, 1) * .9, clamp(dz * 2, -1, 1) * .9] : [0, 0];
      if (!mio && b.free) { const n = Math.max(1, Math.round(dt * 150)); for (let i = 0; i < n; i++) b.step(dt / n); }
      if (!mio && !k.has && !k.shot && (q.rep -= dt) <= 0) { // le pasan otro balón desde la banda y lo recibe con las manos
        if (!q.busca) { const s = k.p[0] > .5 || Math.abs(k.p[0]) <= .5 && Math.random() < .5 ? 1 : -1, P = [k.p[0] + s * 8, 1.4, k.p[2] - 2.5], D = V.sub(V.add(k.p, [0, 1.15, .3]), P), T = .85; b.shoot(P, [D[0] / T * 1.08, D[1] / T + 4.9 * T * 1.04, D[2] / T * 1.08], [6, 0, 0]); b.free = true; b.lastBy = null; b.servicio = 99; k.cool = 0; }
        q.busca += dt; }
      k.update(dt, mio ? ball : k.has || q.busca ? b : ball, mio ? path : q.busca && b.free ? predict(b, b.p, b.v, b.w, .9, 1 / 60) : []);
      if (q.busca && !k.has && (k.recoge(dt, b, false) || q.busca > 2.2)) { k.grab(b); k.B = null; q.busca = 0; if (k.state === 'atajada') k.toMove(.25); }
      if (k.has) q.busca = 0;
    }
  }
  paso(dt) {
    const { A, ball, G, st } = this.m, L = st.linea; this.t += dt; if (this.E.manual && !this.toco && this.fase !== 'pausa') { if (!A.busy && !A.has) A.cool = Math.max(A.cool, .05); else if (A.cool > 0 && A.cool <= .05) A.cool = 0; }          // sin pulsar no hay manos: los balones que llegan al cuerpo solo rebotan
    if ((this.fase === 'pausa' || this.fase === 'listo') && A.has) { // la aparta hacia la banda y sigue
      this.conBola = (this.conBola || 0) + dt; if (!A.shot && this.conBola > .45 && (!A.busy || A.state === 'atajada' || A.state === 'levantarse')) A.lanza('raso', { dir: (A.p[0] > 0 ? 1 : -1) * 1.1, power: 0, toque: [0, .75] }); if (this.conBola > 5) { A.has = false; A.shot = null; ball.free = true; }
    } else this.conBola = 0;
    A.frente = ball.free && (this.fase === 'listo' || this.fase === 'pausa' && ball.p[2] > A.p[2] - .2);          // el que ya entró o quedó atrás no se sigue mirando
    this.cumple(); if (this.fase === 'listo') {
      const t = this.tiro, q = this.T[t.de], k = q.k; if (t.finta !== undefined && t.finta !== null && !this.amago && this.t > t.espera * .35) { const o = this.T[t.finta].k; if (o.has && !o.busy) { this.amago = o; o.startCharge('mano', this.T[t.finta].b); } else this.amago = true; }
      if (k.has && !k.busy && Math.abs(q.x - k.p[0]) < .25 && this.t > t.espera && !A.has && (!A.busy && (!this.quieto || Math.hypot(A.p[0], st.linea - .8 - A.p[2]) < .4) || this.t > 4)) { this.amago = null; this.arma(); } return;
    }
    if (this.fase === 'arma') { if (this.t > 4) { this.act.k.shot = null; this.act.sale = true; this.act.k.has = false; ball.free = true; this.pon('listo'); } return; }
    if (this.fase === 'vuelo') {
      if (this.reac === null && !this.toco && A.busy) { this.reac = this.t; this.acc = this.acc || 'atrapar'; } const q = G.tiro, v = ball.v, z = ball.p[2]; if (q && q.salvo === A) { if (!this.toco && this.acc === 'despejar') A.cool = .8; this.toco += dt; }
      if (A.has) return this.resuelve('atrapa'); if (this.toco > .7 || this.toco && z < L - 5) return this.resuelve('despeje'); if (z > L + .5 || ball.fuera || this.t > 3.2 || !this.toco && this.t > .8 && V.len(v) < .6) return this.resuelve(this.toco ? 'despeje' : 'nulo'); return;
    }
    if (this.fase === 'pausa' && this.t > this.queda && !A.has) this.siguiente();
  }
  resuelve(como) {
    const { m, tiro: t } = this; m.G.live = false; if (como === 'nulo') { m.avisa(m.G.tiro && m.G.tiro.palo ? 'Al palo: se repite' : 'Fuera: se repite', 1300); this.repite = true; this.queda = .9; return this.pon('pausa'); }
    const r = califica(this.tipo, t, { como, accion: this.acc, reac: this.reac, falta: this.falta }), peso = t.doble ? 2 : 1, ok = r.q >= .5; this.racha = ok ? this.racha + 1 : 0; this.mejor = Math.max(this.mejor, this.racha); const pts = Math.round(PUNTOS_TIRO * peso * r.q) + (ok ? Math.min(TOPE_RACHA, RACHA * (this.racha - 1)) : 0);
    this.pts += pts; this.hechos.push({ como, ok, q: r.q, peso, pts, orden: t.orden, reac: this.reac, x: m.G.tiro ? Math.abs(m.G.tiro.x) : Math.abs(t.x), kmh: m.G.tiro ? Math.round(m.G.tiro.v * 3.6) : 0 }); m.avisa(pts ? `+${pts}  ${r.txt}` : r.txt, 1500, ok ? 'ok' : 'mal'); ok ? m.acierto(r.q) : m.fallo(); this.queda = como === 'gol' ? 1.2 : .8; this.pon('pausa');
  }
  siguiente() { this.act = null; if (!this.repite) this.i++; this.repite = false; if (this.i >= this.serie.length) return this.acaba(); this.prepara(); this.pon('listo'); }
  acaba() { this.i = this.serie.length - 1; this.fase = 'fin'; this.estrellas = estrellas(this.rend); Object.assign(this, anota(this.tipo, this.nivel, this.pts, this.rend, this.m.store)); this.m.fin(this); }
  /** números de la ronda para los resultados */
  get datos() {
    const H = this.hechos, n = f => H.filter(f).length, num = (v, d) => v.toFixed(d).replace('.', ','), at = n(h => h.como === 'atrapa'), de = n(h => h.como === 'despeje'), racha = ['Mejor racha', this.mejor];
    if (this.tipo === 'estiradas') { const D = H.filter(h => h.peso > 1), a = H.filter(h => h.ok).map(h => h.x); return [['Atrapadas y desviadas', `${at} · ${de}`], ['Difíciles', `${D.filter(h => h.ok).length} de ${D.length}`], ['La más lejana', a.length ? num(Math.max(...a), 1) + ' m' : '–'], racha]; }
    if (this.tipo === 'blocajes') { const c = o => `${n(h => h.orden === o && h.ok)} de ${n(h => h.orden === o)}`; return [['Bien atrapadas', c('atrapar')], ['Bien despejadas', c('despejar')], ['Goles', n(h => h.como === 'gol')], racha]; }
    const T = H.filter(h => h.ok && h.reac > .06).map(h => h.reac), v = H.filter(h => h.ok).map(h => h.kmh); return [['Paradas', `${at + de} de ${H.length}`], ['Reacción media', T.length ? num(T.reduce((a, b) => a + b, 0) / T.length, 2) + ' s' : '–'], ['Más rápido detenido', v.length ? Math.max(...v) + ' km/h' : '–'], racha];
  }
}
