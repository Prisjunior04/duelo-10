// Tutorial jugable: moverse, atajar, tirar y dar efecto, con la física y los botones del partido. Cada paso se repite hasta que sale; si se resiste, sigue adelante.
import { V, rnd } from './mates.js';
import { Medidor } from './retos.js';
/** intentos fallidos de un paso antes de pasar al siguiente · metros que hay que moverse · atajadas que se piden · metros de curva que ya cuentan como efecto */
const PACIENCIA = 3, CAMINO = 2.5, ATAJA = 2, CURVA = .45;
/** paso de atajar: a cuánto del jugador llega el tiro y lo más abierto que va (m), fuerza, y segundos antes de llegar en los que una estirada todavía alcanza */
const LEJOS = 1.75, ABIERTO = 3, FUERZA = .4, A_TIEMPO = .85;
/** qué se pide en cada paso y cómo se hace con cada mando: 'toque', 'teclado' o 'mando' */
const PASOS = [
  { id: 'mueve', n: 'Muévete', como: { toque: 'Apoya el pulgar en la parte izquierda de la pantalla y arrástralo a los lados.', teclado: 'Muévete a los lados con A y D.', mando: 'Muévete a los lados con la palanca izquierda.' } },
  { id: 'ataja', n: 'Lánzate y ataja', como: { toque: 'Cuando tire, toca el botón que se ilumina.', teclado: 'Cuando tire, pulsa Q para lanzarte a la izquierda o E a la derecha.', mando: 'Cuando tire, pulsa LB para lanzarte a la izquierda o RB a la derecha.' } },
  { id: 'tira', n: 'Mete un gol', como: { toque: 'Toca el balón y arrastra hacia atrás, un poco de lado. Luego suelta.', teclado: 'Mantén pulsado Espacio para cargar y gira con A y D. Luego suelta.', mando: 'Tira de la palanca derecha hacia atrás, un poco de lado, y pulsa A.' },
    elige: { toque: 'Ahora toca el centro del balón: sale recto.', teclado: 'Pulsa Espacio otra vez: sale recto.', mando: 'Pulsa A otra vez: sale recto.' } },
  { id: 'curva', n: 'Dale efecto', como: { toque: 'Apunta y suelta igual que antes.', teclado: 'Carga con Espacio y suelta igual que antes.', mando: 'Apunta con la palanca derecha y pulsa A igual que antes.' },
    elige: { toque: 'Esta vez toca un lado del balón: se curva hacia el otro.', teclado: 'Esta vez pulsa una flecha a un lado y luego Espacio: se curva hacia el otro.', mando: 'Esta vez mueve la palanca a un lado y pulsa A: se curva hacia el otro.' } }
];
export class Tutorial {
  /** `m`: piezas del juego { A, B, ball, st, G, medio(), boton(dx), sirve(), avisa(s, ms, tono), pinta(t), guia(q), exito(), fin(t) } */
  constructor(m) { this.m = m; this.tipo = 'tutorial'; this.zonas = []; this.i = -1; this.total = PASOS.length; m.G.quieto = 0; this.sigue_(); }
  get paso_() { return PASOS[this.i]; }
  /** la instrucción de ahora mismo */
  get texto() { const p = this.paso_, k = this.m.medio(), pr = this.m.G.prep; return (p.elige && pr && pr.fase === 'elige' ? p.elige : p.como)[k]; }
  sigue_() { this.i++; this.fallos = this.bien = this.camino = 0; if (this.i >= PASOS.length) { this.i = PASOS.length - 1; this.fase = 'fin'; this.m.guia(''); return this.m.fin(this); } this.arma(); }
  /** coloca el balón para el paso: con el rival o servido al jugador */
  arma() {
    const { A, B, ball, G } = this.m, id = this.paso_.id; this.t = 0; this.fase = 'espera'; this.med = null; G.live = false; G.tiro = null; this.x0 = A.p[0]; this.m.guia('');
    if (id === 'mueve' || id === 'ataja') { A.has = A.pies = false; A.shot = A.carga = A.puesto = null; ball.v = [0, 0, 0]; ball.w = [0, 0, 0]; ball.servicio = 0; if (!B.has) { if (B.busy) B.toMove(.2); B.shot = B.carga = B.puesto = null; ball.p = B.wd([0, 1.1, .3]); B.grab(ball); } this.lado = this.bien % 2 ? -1 : 1; this.sale = false; this.pedida = null; } else this.m.sirve();
    this.pinta();
  }
  pinta() { this.visto = this.texto; this.m.pinta(this); }
  disparo() { if (this.fase === 'espera' && this.i > 1) { this.fase = 'vuelo'; this.t = 0; this.med = new Medidor(this.m.ball, this.m.st); } }
  sigue() { if (this.med && this.fase === 'vuelo') this.med.punto(this.m.ball, this.m.ball.lastBy === this.m.A && !(this.m.G.tiro && this.m.G.tiro.palo)); }
  gol() { if (this.fase === 'vuelo') this.acaba(this.paso_.id === 'ataja' ? 'golRival' : 'gol'); }
  /** terminó un intento. `como`: 'ok', 'gol', 'golRival' o 'nada' */
  acaba(como) {
    const { m } = this, id = this.paso_.id; let ok = false, txt = ''; m.G.live = false; m.guia('');
    if (id === 'mueve') { ok = true; txt = '¡Eso es!'; }
    else if (id === 'ataja') { ok = como === 'ok'; txt = ok ? '¡Atajada!' : 'Casi. Lánzate en cuanto salga el balón'; }
    else if (id === 'tira') { ok = como === 'gol'; txt = ok ? '¡Gol!' : m.G.tiro && m.G.tiro.salvo ? 'La tapó: apunta más a un lado' : m.G.tiro && m.G.tiro.motivo || 'Casi. Otra vez'; }
    else { const c = this.med ? Math.abs(this.med.datos().curva) : 0; ok = c >= CURVA; txt = ok ? `¡Curva de ${c.toFixed(1).replace('.', ',')} m!` : 'Salió recto: toca más hacia el borde del balón'; }
    ok ? this.bien++ : this.fallos++; if (ok) m.exito(); m.avisa(txt, 1700, ok ? 'ok' : 'mal');
    this.listo = ok && this.bien >= (id === 'ataja' ? ATAJA : 1) || this.fallos >= PACIENCIA; this.fase = 'pausa'; this.t = 0; this.pinta();
  }
  /** El jugador pide lanzarse. Antes del tiro no se gasta la estirada, y si va hacia el lado bueno pero se adelanta, sale justo a tiempo. Devuelve true si se encarga el tutorial */
  pide(d, alto) {
    if (this.paso_.id !== 'ataja' || this.fase === 'pausa') return false; if (!this.sale) { if (this.fase === 'vuelo' || this.t > .4) this.m.avisa('Espera a que salga el balón', 900); return true; }
    const q = this.m.lee(); if (d !== this.lado || !q || q.t <= A_TIEMPO) return false; this.pedida = { d, alto }; return true;
  }
  paso(dt) {
    const { A, B, ball, G, st } = this.m, id = this.paso_.id; this.t += dt; G.hold = 0;          // sin prisa: aquí la posesión no se acaba
    if (this.visto !== this.texto) this.pinta();
    if (this.fase === 'pausa') { if (this.t > 1.5 && !A.shot && (!A.busy || this.t > 3.5)) this.listo ? this.sigue_() : this.arma(); return; }
    if (id === 'mueve') { this.camino += Math.abs(A.p[0] - this.x0); this.x0 = A.p[0]; if (this.camino > CAMINO) this.acaba('ok'); return; }
    if (id === 'ataja') {
      if (this.fase === 'espera') { if (this.t > 2.2 && !A.busy && B.has && !B.busy) { B.err = .2; if (Math.abs(A.p[0] + this.lado * LEJOS) > ABIERTO) this.lado *= -1; B.startShot('mano', [A.p[0] + this.lado * LEJOS, rnd(.8, 1.1)], FUERZA, 0); /* siempre a la misma distancia de donde está el jugador */ this.fase = 'vuelo'; this.t = 0; this.sale = false; } return; }
      if (!this.sale && ball.free) { this.sale = true; this.t = 0; { const q = this.m.lee(); if (q) this.lado = q.x < A.p[0] ? -1 : 1; } this.m.guia(this.m.boton(this.lado)); }
      if (this.pedida) { const q = this.m.lee(), s = this.pedida; if (!q || q.t <= A_TIEMPO) { this.pedida = null; this.m.hace(s.d, s.alto); } }
      if (A.has || G.tiro && G.tiro.salvo === A) return this.acaba('ok'); if (this.sale && (this.t > 3.5 || Math.abs(ball.p[2]) > st.linea + .4 || this.t > .6 && V.len(ball.v) < .6) || this.t > 5) this.acaba('nada'); return;
    }
    if (this.fase === 'espera') { const p = G.prep; this.m.guia(!A.has ? '' : !p ? 'balon' : p.fase === 'elige' ? id === 'curva' ? 'lado' : 'centro' : ''); if (A.has || A.shot) this.t = 0; else if (this.t > 3.5 || B.has) this.m.sirve(this.t = 0); return; }
    if (B.has || A.has || Math.abs(ball.p[2]) > st.linea + .5 || ball.fuera || this.t > 4.5 || this.t > .8 && V.len(ball.v) < .6 || ball.lastBy === B && ball.p[2] > -st.linea + 5) this.acaba('nada');
  }
}
