// Retos diarios: qué se pide cada día, progreso y guardado. Sin nada de pantalla ni de 3D: se prueba en Node.
const VERSION = 1, GUARDA = 14;
/** Clases de reto; cada día salen tres, según `MENU`. El orden no se cambia: el progreso guardado usa el número de la clase. `n`: cuánto se pide · `suma(progreso, partido)`: progreso después de un partido terminado.
    `partido`: { mejor: racha más larga, angulo: atajadas al ángulo, atajadas, recibidos: goles en contra, gano } */
const CLASES = [
  { id: 'racha', n: 'Muralla', ops: [[3], [4], [5]], texto: n => `Haz ${n} atajadas seguidas en un partido`, suma: (p, m) => Math.max(p, m.mejor) },
  { id: 'angulo', n: 'Al ángulo', ops: [[1], [2], [3]], texto: n => `Haz ${n === 1 ? 'una atajada' : `${n} atajadas`} arriba, cerca del palo`, suma: (p, m) => p + m.angulo },
  { id: 'cero', n: 'Arco en cero', ops: [[1, 1], [1, 2], [1, 3]], texto: (n, a) => `Termina un partido sin recibir goles y con ${a === 1 ? 'una atajada' : `${a} atajadas`} o más`, suma: (p, m, a) => p + (m.recibidos === 0 && m.atajadas >= a ? 1 : 0) },
  { id: 'atajadas', n: 'Turno completo', ops: [[8], [12], [15]], texto: n => `Haz ${n} atajadas entre todos tus partidos`, suma: (p, m) => p + m.atajadas },
  { id: 'victorias', n: 'A ganar', ops: [[1], [2], [3]], texto: n => `Gana ${n === 1 ? 'un enfrentamiento' : `${n} enfrentamientos`}`, suma: (p, m) => p + (m.gano ? 1 : 0) }
];
/** qué tres clases tocan cada día: las diez combinaciones posibles, sin repetir la de ayer */
const MENU = [[0, 3, 4], [1, 2, 3], [0, 2, 4], [1, 3, 4], [0, 2, 3], [0, 1, 4], [2, 3, 4], [0, 1, 3], [1, 2, 4], [0, 1, 2]], N = CLASES.length, PASOS = [d => d, d => d + 1 + Math.floor(d / 3), d => d * 2, d => d + 2 + Math.floor(d / 3), d => d * 2 + 1];
/** zona del ángulo: la mitad de arriba del arco, a menos de dos metros del palo */
export const esAngulo = (x, y, { X, Y }) => Math.abs(x) < X && Math.abs(x) > X - 2 && y < Y && y > Y * .5;
/** número del día en la hora local del teléfono: cambia a medianoche */
export const dia = (f = new Date()) => Math.round(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 864e5);
/** minutos hasta los próximos retos */
export const faltan = (f = new Date()) => Math.max(1, Math.ceil((new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1) - f) / 6e4));
/** qué se pide un día: sale solo de la fecha, y ninguna clase repite exigencia dos días seguidos */
export const retosDe = d => MENU[d % MENU.length].map(i => { const c = CLASES[i], [n, extra] = c.ops[PASOS[i](d) % 3]; return { i, id: c.id, nombre: c.n, texto: c.texto(n, extra), n, extra }; });
export const nuevo = () => ({ v: VERSION, dias: {} });
const ficha = (s, d) => s.dias[d] || { p: Array(N).fill(0), h: Array(N).fill(false) };
/** retos de hoy con su progreso, sin tocar lo guardado */
export function hoy(s, d = dia()) { const q = ficha(s, d); return retosDe(d).map(r => ({ ...r, p: Math.min(q.p[r.i], r.n), hecho: q.h[r.i] })); }
/** Suma un partido terminado. Cada día guarda qué retos ya se cumplieron, así ninguno se cumple dos veces aunque cambie el reloj. Devuelve los recién cumplidos */
export function registra(s, partido, d = dia()) {
  const q = s.dias[d] = ficha(s, d), ya = [];
  retosDe(d).forEach(r => { const i = r.i; if (q.h[i]) return; q.p[i] = Math.min(r.n, CLASES[i].suma(q.p[i], partido, r.extra)); if (q.p[i] >= r.n) { q.h[i] = true; ya.push(r); } });
  const v = Object.keys(s.dias).map(Number).sort((a, b) => b - a); for (const x of v.slice(GUARDA)) if (x !== d) delete s.dias[x]; return ya;
}
/** clave con la que la tienda paga un reto: la misma no se paga dos veces */
export const pago = (r, d = dia()) => `reto:${d}:${r.id}`;
export const guarda = s => JSON.stringify(s);
/** lee lo guardado; si está dañado o es de otra versión devuelve null en vez de romper el juego */
export function lee(txt) {
  try {
    const s = JSON.parse(txt), num = x => Number.isInteger(x) && x >= 0; if (!s || s.v !== VERSION || !s.dias || typeof s.dias !== 'object') return null;
    for (const k in s.dias) { const q = s.dias[k]; if (q && Array.isArray(q.p) && Array.isArray(q.h) && q.p.length === 3 && q.h.length === 3) { q.p.push(0, 0); q.h.push(false, false); } /* guardado de cuando había tres clases */ if (!(q && Array.isArray(q.p) && q.p.length === N && q.p.every(num) && Array.isArray(q.h) && q.h.length === N && q.h.every(x => typeof x === 'boolean'))) delete s.dias[k]; } return s;
  } catch (_) { return null; }
}
