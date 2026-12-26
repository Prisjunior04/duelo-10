// Retos diarios y monedas: qué se pide cada día, progreso, premio único y guardado. Sin nada de pantalla ni de 3D: se prueba en Node.
const VERSION = 1, GUARDA = 14;
/** Los tres retos del día, siempre uno de cada clase. `n`: cuánto se pide · `premio`: monedas · `suma(progreso, partido)`: progreso después de un partido terminado.
    `partido`: { mejor: racha más larga, angulo: atajadas al ángulo, atajadas, recibidos: goles en contra } */
const CLASES = [
  { id: 'racha', n: 'Muralla', ops: [[3, 40], [4, 60], [5, 90]], texto: n => `Haz ${n} atajadas seguidas en un partido`, suma: (p, m) => Math.max(p, m.mejor) },
  { id: 'angulo', n: 'Al ángulo', ops: [[1, 40], [2, 70], [3, 100]], texto: n => `Haz ${n === 1 ? 'una atajada' : `${n} atajadas`} arriba, cerca del palo`, suma: (p, m) => p + m.angulo },
  { id: 'cero', n: 'Arco en cero', ops: [[1, 60, 1], [1, 80, 2], [1, 100, 3]], texto: (n, a) => `Termina un partido sin recibir goles y con ${a === 1 ? 'una atajada' : `${a} atajadas`} o más`, suma: (p, m, a) => p + (m.recibidos === 0 && m.atajadas >= a ? 1 : 0) }
];
/** zona del ángulo: la mitad de arriba del arco, a menos de dos metros del palo */
export const esAngulo = (x, y, { X, Y }) => Math.abs(x) < X && Math.abs(x) > X - 2 && y < Y && y > Y * .5;
/** número del día en la hora local del teléfono: cambia a medianoche */
export const dia = (f = new Date()) => Math.round(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 864e5);
/** minutos hasta los próximos retos */
export const faltan = (f = new Date()) => Math.max(1, Math.ceil((new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1) - f) / 6e4));
/** qué se pide un día: sale solo de la fecha, y ninguna clase repite exigencia dos días seguidos */
export const retosDe = d => CLASES.map((c, i) => { const [n, premio, extra] = c.ops[(d * (i === 2 ? 2 : 1) + (i === 1 ? 1 + Math.floor(d / 3) : 0)) % 3]; return { id: c.id, nombre: c.n, texto: c.texto(n, extra), n, premio, extra }; });
export const nuevo = () => ({ v: VERSION, monedas: 0, dias: {} });
const ficha = (s, d) => s.dias[d] || { p: [0, 0, 0], h: [false, false, false] };
/** retos de hoy con su progreso, sin tocar lo guardado */
export function hoy(s, d = dia()) { const q = ficha(s, d); return retosDe(d).map((r, i) => ({ ...r, p: Math.min(q.p[i], r.n), hecho: q.h[i] })); }
/** Suma un partido terminado y paga lo que se cumpla. Cada día guarda qué retos ya se cobraron, así ninguno se paga dos veces aunque cambie el reloj. Devuelve los recién cumplidos */
export function registra(s, partido, d = dia()) {
  const q = s.dias[d] = ficha(s, d), ya = [];
  retosDe(d).forEach((r, i) => { if (q.h[i]) return; q.p[i] = Math.min(r.n, CLASES[i].suma(q.p[i], partido, r.extra)); if (q.p[i] >= r.n) { q.h[i] = true; s.monedas += r.premio; ya.push(r); } });
  const v = Object.keys(s.dias).map(Number).sort((a, b) => b - a); for (const x of v.slice(GUARDA)) if (x !== d) delete s.dias[x]; return ya;
}
export const guarda = s => JSON.stringify(s);
/** lee lo guardado; si está dañado o es de otra versión devuelve null en vez de romper el juego */
export function lee(txt) {
  try {
    const s = JSON.parse(txt), num = x => Number.isInteger(x) && x >= 0; if (!s || s.v !== VERSION || !num(s.monedas) || !s.dias || typeof s.dias !== 'object') return null;
    for (const k in s.dias) { const q = s.dias[k]; if (!(q && Array.isArray(q.p) && q.p.length === 3 && q.p.every(num) && Array.isArray(q.h) && q.h.length === 3 && q.h.every(x => typeof x === 'boolean'))) delete s.dias[k]; } return s;
  } catch (_) { return null; }
}
