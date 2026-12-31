// Premio por entrar cada día y evento de la semana: qué toca, progreso y guardado. Sin pantalla ni 3D: se prueba en Node (pruebas/eventos.mjs).
import { dia } from './diarios.js';
const VERSION = 1;
export const DIAS = 7;
/** Partidos con condiciones fijas; cada semana toca uno. `metas`: [qué se cuenta, cuánto]. El orden no se cambia: de él sale el de cada semana */
export const EVENTOS = [
  { id: 'tormenta', n: 'Bajo la tormenta', t: 'Lluvia, rayos y viento: el balón resbala y nadie lo tiene fácil.', clima: 'tormenta', dist: 25, regla: 'goles', meta: 3, dur: 120, nivel: 1, metas: [['gana', 1], ['atajadas', 15], ['gana', 4]] },
  { id: 'lejos', n: 'De arco a arco', t: 'Los arcos a 35 metros: hay que pegarle fuerte y elegir bien.', clima: 'despejado', dist: 35, regla: 'tiempo', meta: 5, dur: 120, nivel: 1, metas: [['goles', 5], ['gana', 2], ['goles', 15]] },
  { id: 'cero', n: 'Arco cerrado', t: 'Un minuto para que no te metan ninguno.', clima: 'noche', dist: 30, regla: 'tiempo', meta: 5, dur: 60, nivel: 1, metas: [['atajadas', 8], ['cero', 1], ['cero', 3]] },
  { id: 'viento', n: 'Contra el viento', t: 'El viento empuja cada tiro: apunta pensando en él.', clima: 'viento', dist: 30, regla: 'goles', meta: 3, dur: 120, nivel: 1, metas: [['goles', 4], ['gana', 2], ['gana', 4]] },
  { id: 'relampago', n: 'Minuto loco', t: 'Partidos de un minuto con sol de frente.', clima: 'sol', dist: 25, regla: 'tiempo', meta: 5, dur: 60, nivel: 1, metas: [['gana', 1], ['goles', 10], ['gana', 5]] },
  { id: 'muralla', n: 'La muralla', t: 'Un rival en su mejor forma y muchos tiros por detener.', clima: 'despejado', dist: 25, regla: 'goles', meta: 5, dur: 120, nivel: 2, metas: [['atajadas', 10], ['gana', 1], ['atajadas', 40]] },
  { id: 'lluvia', n: 'Cancha mojada', t: 'Con lluvia el balón corre más y bota menos: prueba los tiros rasos.', clima: 'lluvia', dist: 30, regla: 'goles', meta: 3, dur: 120, nivel: 1, metas: [['goles', 4], ['atajadas', 15], ['gana', 4]] },
  { id: 'clasico', n: 'Clásico nocturno', t: 'Bajo los focos y contra un rival difícil: el primero en cinco goles.', clima: 'noche', dist: 25, regla: 'goles', meta: 5, dur: 120, nivel: 2, metas: [['gana', 1], ['angulo', 5], ['gana', 3]] }
];
const plural = (n, uno, varios) => n === 1 ? uno : `${n} ${varios}`;
/** qué se cuenta. `suma(progreso, partido)`: igual que en los retos diarios, más `goles`: los que metió el jugador */
const CUENTA = {
  gana: { texto: n => `Gana ${plural(n, 'un partido', 'partidos')} del evento`, suma: m => m.gano ? 1 : 0 },
  goles: { texto: n => `Mete ${plural(n, 'un gol', 'goles')} en el evento`, suma: m => m.goles },
  atajadas: { texto: n => `Haz ${plural(n, 'una atajada', 'atajadas')} en el evento`, suma: m => m.atajadas },
  cero: { texto: n => `Termina ${plural(n, 'un partido', 'partidos')} del evento sin recibir goles`, suma: m => m.recibidos === 0 ? 1 : 0 },
  angulo: { texto: n => `Haz ${plural(n, 'una atajada', 'atajadas')} al ángulo en el evento`, suma: m => m.angulo }
};
/** número de la semana: empieza el lunes, en la hora del teléfono */
export const semana = (d = dia()) => Math.floor((d + 3) / 7);
/** días que quedan de evento, contando hoy */
export const quedan = (d = dia()) => (semana(d) + 1) * 7 - 3 - d;
export const eventoDe = s => EVENTOS[((s % EVENTOS.length) + EVENTOS.length) % EVENTOS.length];
export const nuevo = () => ({ v: VERSION, ultimo: 0, racha: 0, sem: 0, p: [0, 0, 0] });
// ---------- premio del día ----------
/** qué día de la escalera toca hoy (1..7). Entrar un día tras otro sube; saltarse uno la empieza otra vez, y después del séptimo vuelve al primero */
export function escalon(s, d = dia()) { return s.ultimo === d ? s.racha : s.ultimo === d - 1 ? s.racha % DIAS + 1 : 1; }
export const pagoDia = (d = dia()) => `entrada:${d}`;
/** anota que hoy se cobró y devuelve el escalón */
export function entra(s, d = dia()) { const e = escalon(s, d); s.ultimo = d; s.racha = e; return e; }
// ---------- evento de la semana ----------
/** el evento de ahora con el progreso de cada meta */
export function actual(s, d = dia()) {
  const n = semana(d), e = eventoDe(n), p = s.sem === n ? s.p : [0, 0, 0];
  return { ...e, sem: n, metas: e.metas.map(([k, q], i) => ({ i, texto: CUENTA[k].texto(q), n: q, p: Math.min(q, p[i]), hecho: p[i] >= q })) };
}
export const pagoMeta = (sem, i) => `evento:${sem}:${i}`;
/** Suma un partido del evento. `sem`: la semana con la que empezó el partido; si ya pasó, no cuenta. Devuelve las metas recién cumplidas */
export function registra(s, sem, partido, d = dia()) {
  if (sem !== semana(d)) return []; if (s.sem !== sem) { s.sem = sem; s.p = [0, 0, 0]; }
  const antes = actual(s, d).metas; eventoDe(sem).metas.forEach(([k, q], i) => { s.p[i] = Math.min(q, s.p[i] + CUENTA[k].suma(partido)); });
  return actual(s, d).metas.filter((m, i) => m.hecho && !antes[i].hecho);
}
export const guarda = s => JSON.stringify(s);
/** lee lo guardado; si está dañado devuelve null */
export function lee(txt) {
  try { const s = JSON.parse(txt), num = x => Number.isInteger(x) && x >= 0; return s && s.v === VERSION && num(s.ultimo) && num(s.racha) && s.racha <= DIAS && num(s.sem) && Array.isArray(s.p) && s.p.length === 3 && s.p.every(num) ? { v: VERSION, ultimo: s.ultimo, racha: s.racha, sem: s.sem, p: s.p } : null; } catch (_) { return null; }
}
