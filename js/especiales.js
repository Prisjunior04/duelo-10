// Atajadas especiales: analiza la jugada y dice si la que está equipada es la que pide el balón. Solo elige el gesto y su bonificación: si toca o no el balón lo decide siempre el choque físico de guantes y botas.
import { clamp } from './mates.js';
/** cuánto mejora cada especial lo suyo, y solo lo suyo, mientras se ejecuta */
export const BONO = 1.2;
/** las bonificaciones se suman: con `n` especiales puestas, cada una mejora lo suyo n × 20 % */
export const bonoDe = n => 1 + (BONO - 1) * Math.max(1, n);
/** lo que enseña la tienda de cada una. `vista`: clip de muestra · `mejora`: qué sube y cómo leerlo */
export const ESPECIALES = {
  vuelo: { clip: 'vuelo_total_izq', mejora: 'alcance de estirada', cuando: 'Balón por el aire y lejos de ti', grito: '¡Vuelo total!' },
  escorpion: { clip: 'escorpion', mejora: 'agilidad acrobática', cuando: 'Balón al centro, a la altura de la cabeza', grito: '¡Escorpión!' },
  mano: { clip: 'mano_salvadora_izq', mejora: 'alcance con una mano', cuando: 'Balón al costado, a una mano de distancia', grito: '¡Mano salvadora!' },
  reflejos: { clip: 'reflejos_izq', mejora: 'velocidad de reacción', cuando: 'Disparo cercano o desviado', grito: '¡Qué reflejos!' }
};
/** alcance de pie con las manos (m) y rapidez con la que como mucho se acelera un gesto original */
export const DE_PIE = 1.12, PRISA = 1.7;
/** hasta dónde estira el brazo la mano salvadora desde donde está parado (m) */
export const alcanceMano = k => DE_PIE * k.alcance * k.bono;
/** lo que llega una estirada original en `t` segundos: lo que se desplaza el cuerpo más lo que estira los brazos. `vuelo`: rapidez del cuerpo (m/s) */
export const alcanceVuelo = (k, t, vuelo) => { const c = k.C.estirada_alta_izq, rx = Math.abs(c.m.root[0]), T = c.pico / clamp(c.pico / Math.max(t, .05), .85, 1.55); return Math.abs(c.m.hx) - rx + Math.min(rx * 1.36, vuelo * T); };
/** ¿Es un disparo cercano o inesperado? Entre que sale y llega pasa muy poco, o cambió de rumbo (un poste, un rebote, un bote raro) cuando ya estaba encima */
export const cercano = (k, i) => (k.awareT ?? 9) + i.t < .60 || k.susto > 0;
/** ¿El tiro da poco tiempo? Cercano o inesperado, y ya casi encima */
export const apremia = (k, i) => i.t < .34 && cercano(k, i);
/** segundos que tarda en reaccionar a un tiro. Los reflejos extremos los recortan, pero solo ante un disparo cercano o inesperado */
export const reaccion = (k, t, i) => k.especial && k.especial.includes('reflejos') && i && cercano(k, i) ? t / k.bono : t;
/** `i`: lo que leyó del balón (x, y, t, sp, vx, vy) · `via`: 'solo' (reacciona él), 'salto' o 'vuelo' (lo pidió el jugador). Devuelve la especial que corresponde, o null si va mejor un gesto original */
export function elige(k, i, via, vuelo) { const E = k.especial; if (!E || !i) return null; for (const e of ORDEN) if (E.includes(e) && pide(k, i, via, vuelo, e)) return e; return null; }
/** si dos sirven, primero la más urgente */
const ORDEN = ['reflejos', 'escorpion', 'mano', 'vuelo'];
function pide(k, i, via, vuelo, e) {
  if (!e || !i || !i.sp || k.busy && via !== 'salto' || k.has) return null; const dx = i.x - k.p[0], ax = Math.abs(dx), dir = Math.sign(dx) || 1, y = i.y, contra = -k.vel[0] * dir;          // contra: rapidez con la que el cuerpo se está yendo al otro lado
  if (i.sp < 9 || contra > 2.4) return null;          // un balón flojo se toma con las dos manos, y yéndose al lado contrario no hay cómo lanzarse
  if (e === 'vuelo') { // lejos, por el aire y con tiempo de despegar. Si ni con la bonificación llega, tampoco finge
    if (via !== 'vuelo' || y < .62 || y > 2.35 || i.t < .26 || i.t > .85) return null; const L = alcanceVuelo(k, i.t, vuelo); return ax > L * .80 && ax < L * k.bono + .42 ? e : null; }
  if (e === 'mano') return via !== 'salto' && ax > .74 * k.alcance && ax <= alcanceMano(k) && y > .48 && y < 1.74 && i.t > .10 && i.t < (via === 'vuelo' ? .34 : .5) ? e : null;
  if (e === 'reflejos') return via !== 'vuelo' && i.sp > 13 && ax < (y > 1.72 ? .7 : .98) * k.alcance && y > .55 && y < 2.12 && apremia(k, i) ? e : null;
  if (e === 'escorpion') { // al centro, entre el pecho y la cabeza, casi horizontal, ni flojo ni imparable, con el cuerpo quieto y césped libre delante
    const t = tacon(k, i).t; return via !== 'vuelo' && Math.abs(dx + .09 * k.side * -1) < .30 && y > 1.36 && y < 1.98 && i.sp > 13 && i.sp < 34 && Math.abs(i.vy || 0) < i.sp * .30 && Math.hypot(k.vel[0], k.vel[1]) < 1.8 && k.p[2] * k.side - k.zona > 1.1 && t > .33 / (1.45 * k.bono) && t < .40 ? e : null; }
  return null;
}
/** cuándo y a qué altura pasa el balón por donde estará el talón (bastante delante de la línea del arquero) */
export const tacon = (k, i) => { const m = k.C.escorpion ? k.C.escorpion.mt : [0, 1.5, .55], d = (m[2] - .32 + .10) / Math.max(i.sp, 1); return { t: i.t - d, y: i.y - (i.vy || 0) * d }; };
