// Tanda de penaltis contra la máquina: cinco tiros por lado y, si siguen iguales, muerte súbita. Los tiros y las atajadas usan la física y los gestos del partido; aquí solo se decide a quién le toca, qué intenta el rival y cómo acabó cada tiro.
import { V, clamp, rnd, gauss } from './mates.js';
import { R, TIROS, calcula, golpea, cruza } from './fisica.js';
/** tiros de la serie inicial y distancia del punto a la línea de gol (m) */
export const TANDA = 5, PUNTO = 11;
/** el portero espera con los pies sobre la línea de gol: el centro del cuerpo queda un poco detrás (m) */
const RAYA = .06;
/** cómo va la tanda. a, b: lista de aciertos (true) y fallos de quien empieza y del otro. Termina en cuanto ya no se puede alcanzar */
export function estado(a, b) {
  const n = L => L.filter(Boolean).length, ga = n(a), gb = n(b), muerte = a.length >= TANDA && b.length >= TANDA, q = k => Math.max(0, TANDA - k.length), gana = muerte ? a.length === b.length && ga !== gb ? ga > gb ? 'a' : 'b' : null : ga > gb + q(b) ? 'a' : gb > ga + q(a) ? 'b' : null;
  return { ga, gb, gana, turno: a.length > b.length ? 'b' : 'a', ronda: Math.min(a.length, b.length) + 1, muerte: Math.min(a.length, b.length) >= TANDA };
}
const TOPE = TIROS.suelo.penal[1];
/** el rival según la dificultad. v: rapidez de sus tiros (m/s); en todas llega al mismo tope que el jugador · esquina: a cuánto del centro apunta (m) · falla: probabilidad de mandarla fuera · pista: cuánto gira el cuerpo hacia donde va a tirar · finta: probabilidad de girarlo hacia el otro lado · aguanta: probabilidad de esperar a ver el balón en vez de adivinar · lee: probabilidad de notar tu lado por la carrera · mira: probabilidad de cambiar al lado libre si te ve corrido */
export const RIVAL = [{ v: [16.3, TOPE], esquina: [1.2, 2.8], falla: .12, pista: 1, finta: 0, aguanta: .3, lee: 0, mira: 0 }, { v: [19.3, TOPE], esquina: [2.3, 3.25], falla: .08, pista: .55, finta: .22, aguanta: .2, lee: .2, mira: .12 }, { v: [22.3, TOPE], esquina: [2.6, 3.3], falla: .05, pista: .3, finta: .42, aguanta: .15, lee: .36, mira: .3 }];
/** cuánto se desvía un tiro del jugador a máxima potencia (rad): pegarle más suave es más seguro */
const PULSO = .02;
/** marcas guardadas */
export const marcas = store => { let o = {}; try { o = JSON.parse(store.get('reto-penales') || '{}') || {}; } catch (_) { /* se empieza de cero */ } const n = x => Number.isFinite(x) && x >= 0 ? x : 0; return { ganadas: n(o.ganadas), jugadas: n(o.jugadas), racha: n(o.racha), mejor: n(o.mejor) }; };
export class Penales {
  /** `m`: piezas del juego { A, B, ball, st, G, ia, store, avisa(s, ms, tono), pinta(r), corte(f), hace(d, alto), festeja(k), suena(gol), fin(r) } · `d`: dificultad 0..2 */
  constructor(d, m) { this.tipo = 'penales'; this.m = m; this.n = RIVAL[d]; this.zonas = []; this.a = []; this.b = []; this.paradas = 0; this.fase = 'previo'; m.A.disp = PULSO; this.coloca(); m.avisa('Tu primer penalti: arrastra desde el balón', 2600); }
  get est() { return estado(this.a, this.b); }
  get tuyo() { return this.turno === 'a'; }
  get tira() { return this.tuyo ? this.m.A : this.m.B; }
  get ataja() { return this.tuyo ? this.m.B : this.m.A; }
  /** lo que se lee en el reloj del marcador */
  get reloj() { const e = this.est; return e.muerte ? 'Súbita' : `${Math.min(TANDA, e.ronda)}/${TANDA}`; }
  sal() { for (const k of [this.m.A, this.m.B]) { k.penal = k.libre = false; k.raya = undefined; k.disp = 0; k.has = k.pies = false; k.shot = k.carga = k.puesto = null; k.reset(true); } }
  pon(f) { this.fase = f; this.t = 0; this.m.pinta(this); }
  /** balón en el punto, uno detrás de él y el otro sobre su línea */
  coloca() {
    const { m } = this, { ball, st, G } = m; this.turno = this.est.turno; const k = this.tira, o = this.ataja, p = [0, R, k.side * (PUNTO - st.linea)]; for (const q of [k, o]) { q.penal = q.libre = false; q.raya = undefined; q.reset(true); q.aimX = undefined; }
    ball.shoot(p, [0, 0, 0]); ball.q = [0, 0, 0, 1]; ball.lastBy = null; ball.servicio = 0; ball.free = false; G.hold = 0; G.live = false; G.tiro = null; k.penal = k.libre = true; k.has = k.pies = true; const c = k.clipDe('suelo').mc, l = k.L([c[0], 0, c[2] + .165]); k.p = [p[0] - l[0], 0, p[2] - l[2]]; k.startCharge('suelo', ball); k.salta = 0; k.aimX = 0;
    o.raya = st.linea + RAYA; o.p = [0, 0, o.side * o.raya]; o.cool = 0; this.plan = null; this.toco = 0; this.gesto = false; this.pon('previo');
  }
  /** el tiro del rival: lado, altura y fuerza. Repite poco el mismo sitio y a veces la manda fuera */
  elige() {
    const { n, m } = this, k = m.B, L = m.st.linea; let s = Math.random() < .5 ? -1 : 1; if (s === this.ultimo && Math.random() < .3) s = -s; this.ultimo = s; const alto = Math.random(), x = Math.random() < .08 ? rnd(-.5, .5) : s * rnd(...n.esquina), T = [x, alto < .5 ? rnd(.15, .5) : alto < .8 ? rnd(.6, 1.2) : rnd(1.3, 1.95)]; if (Math.random() < n.falla) Math.random() < .5 ? T[0] = s * rnd(3.85, 4.4) : T[1] = rnd(2.65, 3.1);
    const v = TIROS.suelo.penal, lado = rnd(-.35, .35), P = m.ball.p; let q = rnd(...n.v), pw = 0; for (let i = 0; i < 12; i++, q += .8) { pw = clamp((q - v[0]) / (v[1] - v[0]), .02, 1); const c = calcula('suelo', P, [...T, L], pw, lado, k.side, k); if (T[1] < .6 || cruza(P, golpea('suelo', c.dir, pw, c.toque, k.side, k), L)[1] > T[1] - .15) break; }          // si a esa rapidez no llega arriba sin botar, le pega un poco más fuerte
    this.miro = false; k.startShot('suelo', T, pw, lado); k.aimX = T[0] * n.pista * (Math.random() < n.finta ? -1 : 1);
  }
  /** salió el balón */
  disparo() { if (this.fase === 'vuelo') return; this.pon('vuelo'); if (this.tuyo) { this.vio = Math.max(.12, this.m.ia.n.mu * 1.2 + gauss() * .04); this.ruido = gauss() * this.m.ia.n.noise * .8; } }
  sigue() {}
  gol() { this.resuelve('gol'); }
  /** botones de atajar: se puede elegir el lado durante la carrera; el salto sale con el golpe, hacia ese lado */
  pide(d, high) { if (this.tuyo || !['corre', 'vuelo'].includes(this.fase) || this.toco || this.m.A.busy || this.m.A.has) return true; this.plan = { d, high }; return true; }
  /** segundos que faltan para que el pie llegue al balón */
  get falta() { const k = this.tira, s = k.shot; return s && !s.hit ? (s.c.contacto - k.t) / k.rate : 9; }
  /** quién se mueve y cómo, en lugar de la máquina del partido. `path`: trayectoria prevista del balón */
  mueve(dt, path) {
    const { A, B, ball } = this.m; if (!this.tuyo) { // el jugador se mueve libre a izquierda y derecha, de palo a palo, sin salirse de la línea
      const x = A.move[0], s = B.shot; A.move = this.fase === 'pausa' || x * A.p[0] > 0 && Math.abs(A.p[0]) > 3 ? [0, 0] : [clamp(x, -1, 1), 0]; B.move = [0, 0];
      if (this.fase === 'corre' && !this.miro && this.falta < .3) { this.miro = true; const c = A.p[0]; if (s && s.aim && Math.abs(c) > 1 && s.aim[0] * c > 0 && Math.random() < this.n.mira) { s.aim[0] *= -1; B.aimX = s.aim[0] * this.n.pista; } }          // si dejas un lado libre, lo aprovecha
      const q = this.plan; if (q && this.fase === 'vuelo' && ball.age > .02 && !A.busy) { this.plan = null; A.cool = 0; const i = Math.abs(A.p[0]) > .7 && A.read(ball, path); if (i && Math.abs(i.x - A.p[0]) < .55) this.m.hace(0); /* ya está donde llega: la ataja sin tirarse */ else this.m.hace(q.d, q.high); if (A.state === 'estirada' && !A.manos) { const w = A.clip.m, r = Math.abs(w.root[0]), h = Math.abs(w.hx) - r; A.rootK = Math.min(A.rootK, clamp((2.4 - A.diveDir * A.p[0] - h) / r, .3, 1)); } /* si ya se corrió hacia ese lado, la estirada es más corta: no se pasa del balón */ } return;
    }
    A.move = [0, 0]; B.move = [0, 0]; if (this.fase === 'previo' || this.fase === 'corre') { this.baile = (this.baile || 0) + dt; const x = Math.sin(this.baile * 1.9) * .34 - B.p[0]; if (!B.busy) B.move = [clamp(x * 2.2, -.45, .45), 0]; }
    if (this.fase === 'corre') {
      if (!this.idea) { // a veces lo nota en la carrera; si no, recuerda tus tiros anteriores o se la juega a un lado
        const m = this.m.ia.patron, r = Math.random(), x = this.m.A.aimX || 0; this.idea = { lado: r < this.n.aguanta ? 0 : Math.abs(x) > .8 && Math.random() < this.n.lee ? Math.sign(x) : m.lado && Math.random() < m.conf * this.m.ia.n.apr ? m.lado : Math.random() < .5 ? -1 : 1, alto: Math.random() < .42, cuando: rnd(.02, .16) }; }
      if (this.idea.lado && this.falta < this.idea.cuando && !B.busy) B.dive(this.idea.lado, null, this.idea.alto);
    } else if (this.fase === 'vuelo' && !B.busy && !this.toco) { const i = ball.age > this.vio && B.read(ball, path); if (i) { const x = i.x + this.ruido, dx = x - B.p[0]; if (Math.abs(x) < 4 && Math.abs(dx) > .75) B.dive(Math.sign(dx), { ...i, x }); else B.auto(ball, path); } }
  }
  /** se llama al final de cada paso de la simulación */
  paso(dt) {
    const { m } = this, { ball, st, G } = m, k = this.tira, o = this.ataja, L = st.linea; this.t += dt; if (this.fase === 'previo') {
      if (this.tuyo) { if (k.shot) { this.idea = null; this.pon('corre'); } } else if (this.t > 1.5) { this.elige(); this.pon('corre'); } return; }
    if (this.fase === 'corre') { if (this.t > 5) this.resuelve('fuera'); return; }
    if (this.fase === 'vuelo') {
      k.cool = 1; const z = ball.p[2] * o.side, sale = ball.v[2] * o.side; if (o.has) return this.resuelve('atajado'); if (G.tiro && G.tiro.salvo === o) this.toco += dt;
      if (this.toco && (this.toco > .9 || sale < -.5 && z < L - 1.5 || z > L + .5)) return this.resuelve('atajado'); if (z > L + .6 || ball.fuera) return this.resuelve('fuera'); if (!this.toco && G.tiro && G.tiro.palo && (sale < -.5 && z < L - .8 || this.t > 1.6)) return this.resuelve('palo'); if (this.t > 3.2 || this.t > 1 && V.len(ball.v) < .5) return this.resuelve(this.toco ? 'atajado' : 'fuera'); return;
    }
    if (this.fase === 'pausa') { const ok = this.como === 'gol', g = ok ? k : this.como === 'atajado' ? o : null; if (!this.gesto && this.t > .55) { this.gesto = true; if (g && !g.busy && !g.has) m.festeja(g); const p = g === k ? o : k; if (!p.busy && !p.has) p.play('lamento', { fade: .3 }); } if (this.empieza && this.t > 1.2) { this.empieza = false; m.avisa('Siguen iguales: muerte súbita', 1700); } if (this.t > 2.1) { this.fase = 'cambio'; this.est.gana ? this.acaba() : m.corte(() => this.coloca()); } }
  }
  resuelve(como) {
    if (this.fase !== 'vuelo' && this.fase !== 'corre') return; const { m } = this, q = m.G.tiro, gol = como === 'gol', antes = this.est; this.como = como; m.G.live = false; this[this.turno].push(gol); if (this.tuyo && q) m.ia.anota(q.x); if (!this.tuyo && como === 'atajado') this.paradas++;
    const s = { gol: this.tuyo ? '¡Gol!' : 'Gol del rival', atajado: this.tuyo ? 'Te lo atajó' : '¡Lo atajaste!', palo: '¡Al palo!', fuera: 'Afuera' }[como], mot = this.tuyo && como === 'fuera' && q && q.motivo; m.avisa(mot || s, 1900, gol === this.tuyo ? 'ok' : 'mal'); m.suena(gol, this.tuyo); this.pon('pausa'); const e = this.est; this.empieza = !e.gana && e.muerte && !antes.muerte;
  }
  acaba() {
    const e = this.est, y = marcas(this.m.store); this.fase = 'fin'; this.gano = this.completo = e.gana === 'a'; y.jugadas++; if (this.gano) { y.ganadas++; y.racha++; } else y.racha = 0; this.record = this.gano && y.racha > y.mejor; y.mejor = Math.max(y.mejor, y.racha); this.m.store.set('reto-penales', JSON.stringify(y)); this.marca = y; this.m.fin(this);
  }
  /** las mismas cámaras del partido, encuadradas en el área del penalti. null: sirve tal cual la de camara.js */
  camara(id, asp) {
    const L = this.m.st.linea, por = asp < 1, mia = this.tuyo, s = mia ? -1 : 1, z = s * (L - PUNTO / 2) - (mia ? 0 : 2.2);          // s: hacia qué arco se tira; z: a mitad de camino, y corrido para que los botones de atajar no tapen a quien patea
    if (id === 'tercera') return mia ? { eye: [por ? .5 : 1.25, 2.15, 5.4 - L + PUNTO], tgt: [por ? 0 : .1, .55, 3.5 - L], fov: por ? 1.15 : .72 } : { eye: [0, 2.3, L + (por ? 4.6 : 3.9)], tgt: [0, .8, L - PUNTO], fov: por ? 1.2 : .80 };
    if (id === 'panoramica') return { eye: [18, 4.4, z], tgt: [0, .7, z], fov: por ? 1.2 : .50 };
    if (id === 'lateral') return { eye: [11.5, 2.6, z - s * 2.4], tgt: [0, .7, z - s * .3], fov: por ? 1.3 : .64 };
    if (id === 'tv') return { eye: [11, 8, z - s * 6], tgt: [0, .2, z - s * .2], fov: por ? 1.3 : .62 };
    if (id === 'travesano' && mia) return { eye: [0, 5, 7 - L + PUNTO], tgt: [0, -1.3, 1 - L], fov: por ? 1.2 : .72 };
    if (id === 'rival') return mia ? { eye: [2.3, 1.9, -(L + 3.8)], tgt: [.2, .8, PUNTO - L], fov: por ? 1.1 : .60 } : { eye: [-1.25, 2.1, L - PUNTO - 5.4], tgt: [-.1, .7, L], fov: por ? 1.1 : .66 };          // detrás de su arco, o detrás de él cuando patea
    if (id === 'cesped' && !mia) return { eye: [.9, .6, L + 2.8], tgt: [0, 1.05, L - PUNTO], fov: por ? 1.2 : .92 };
    return null;
  }
}
