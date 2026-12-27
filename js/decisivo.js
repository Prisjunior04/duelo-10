// Partidos decisivos (semifinal y final) y la mejor jugada: cuándo un partido está en el punto que decide, y qué gol o atajada merece verse otra vez. Solo cuentas: el dibujo y el ritmo los lleva main.js.
import { clamp, smooth } from './mates.js';
import { PARTIDOS } from './carrera.js';
/** 0: partido normal · 1: semifinal o el último antes de la final · 2: final */
export const importancia = p => p.modo === 'torneo' ? p.ronda || 0 : p.modo === 'carrera' ? p.i === PARTIDOS - 1 ? 2 : p.i === PARTIDOS - 2 ? 1 : 0 : 0;
/** ¿se decide ahora? Devuelve [de quién es la ocasión: 'yo', 'el' o 'los', texto], o null. No cambia ninguna regla */
export function punto(p, [a, b], reloj, oro, rival) {
  if (!p || !p.deci) return null; if (oro) return ['los', 'Gol de oro']; if (p.regla !== 'goles') return reloj <= 15 && Math.abs(a - b) < 2 ? ['los', 'Últimos segundos'] : null;
  const m = p.meta - 1; return a >= m && b >= m ? ['los', 'El próximo gol decide'] : a >= m ? ['yo', 'Un gol para ganar'] : b >= m ? ['el', `${rival}, a un gol`] : null;
}
/** Lo espectacular que fue una jugada, 0..1. `v`: m/s del tiro · (x, y): por dónde iba a cruzar la línea · `mov`: metros que se movió el arquero mientras venía el balón · `vuela`: se estiró · `una`: la resolvió con una mano · `giro`: cuánto se curvó (m) · `punto`: ya se decidía el partido */
export function valora({ tipo, v, x, y, X, Y, mov = 0, vuela = false, una = false, giro = 0, punto = false }) {
  const rapidez = smooth(14, 36, v), dificil = clamp(.68 * smooth(.15, .92, Math.abs(x) / X) + .32 * smooth(.35, .9, y / Y), 0, 1), va = smooth(.3, 3.2, mov);
  return (tipo === 'gol' ? .32 * rapidez + .34 * dificil + .20 * va + .14 * smooth(.3, 2, giro) : .28 * rapidez + .28 * dificil + .28 * va + (vuela ? .10 : 0) + (una ? .06 : 0)) + (punto ? .10 : 0);
}
/** la jugada entera seguida desde atrás y, de cerca, el instante clave girando alrededor del arquero */
export const tomasMejor = (tiro, t) => [{ t0: tiro - .4, t1: t + .22, cam: 'sigue', vel: .85, lento: .4, golpe: t }, { t0: Math.max(tiro + .05, t - .5), t1: t + .5, cam: 'orbita', vel: .5, lento: .2, golpe: t - .04 }];
/** repaso corto de un gol que deja el partido en el punto decisivo */
export const tomaCorta = (tiro, t) => [{ t0: Math.max(tiro - .1, t - .8), t1: t + .4, cam: 'sigue', vel: .75, lento: .35, golpe: t }];
