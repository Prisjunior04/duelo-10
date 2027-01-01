// Torneo de ocho: cuadro, partidos simulados, estadísticas y guardado. Sin nada de pantalla ni de 3D: se prueba en Node.
import { ARQUEROS, arquero, nivelDe } from './rivales.js';
export const FASES = ['Cuartos de final', 'Semifinal', 'Final'], META = 5;
const VERSION = 1, BASE = { facil: 0, normal: .7, dificil: 1.35 };
/** cada ronda el rival reacciona y apunta mejor */
export const dificultad = (nivel, ronda) => BASE[nivel] + ronda * .45;
const vacio = () => ({ goles: 0, atajadas: 0, palos: 0, tiros: 0, vmax: 0 });
const mezcla = (l, r) => { l = l.slice(); for (let i = l.length; i-- > 1;) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
export function nuevo({ yo, regla, dur, nivel }, r = Math.random) {
  const todos = mezcla(ARQUEROS.map(a => a.id).filter(i => i !== yo), r), otros = mezcla([...todos.filter(i => i === 'titan'), ...todos.filter(i => i !== 'titan')].slice(0, 7), r), k = otros.indexOf('titan'); if (k >= 0 && k < 3) { const j = 3 + (r() * 4 | 0); [otros[k], otros[j]] = [otros[j], otros[k]]; }          // el campeón vigente espera al otro lado del cuadro
  let q = [yo, ...otros]; if (r() < .5) q = [...q.slice(4), ...q.slice(0, 4)];
  return { v: VERSION, yo, regla, meta: META, dur, nivel, ronda: 0, estado: 'curso', campeon: null, parcial: null, rondas: [[0, 2, 4, 6].map(i => cruce(q[i], q[i + 1])), [cruce(), cruce()], [cruce()]] };
}
const cruce = (a = null, b = null) => ({ a, b, ga: null, gb: null, oro: false, sa: null, sb: null });
export const jugado = p => p.ga !== null;
export const ganador = p => !jugado(p) ? null : p.ga > p.gb ? p.a : p.b;
/** el partido pendiente del jugador, visto desde su lado */
export function actual(t) { if (t.estado !== 'curso') return null; const p = t.rondas[t.ronda].find(p => p.a === t.yo || p.b === t.yo); return { p, ronda: t.ronda, fase: FASES[t.ronda], rival: p.a === t.yo ? p.b : p.a }; }
/** partido entre dos arqueros de la máquina con las mismas reglas del torneo */
export function simula(p, t, r = Math.random) {
  const x = 1 / (1 + Math.exp(-(nivelDe(arquero(p.a)) - nivelDe(arquero(p.b))) / 60)); let a = 0, b = 0; const gol = () => { if (r() < x) a++; else b++; };
  if (t.regla === 'goles') while (a < t.meta && b < t.meta) gol(); else { let n = 0; const L = Math.exp(-t.dur / 60 * 2.3); for (let q = r(); q > L; q *= r()) n++; while (n--) gol(); if (a === b) { gol(); p.oro = true; } }
  const lado = (g, c, y) => { const at = Math.round((2 + r() * 4) * (.6 + y)); return { goles: g, atajadas: at, palos: r() < .45 ? 1 + (r() * 2 | 0) : 0, tiros: 0, vmax: 0 }; }; p.ga = a; p.gb = b; p.sa = lado(a, b, x); p.sb = lado(b, a, 1 - x);
  p.sa.tiros = a + p.sb.atajadas + p.sa.palos + (r() * 3 | 0); p.sb.tiros = b + p.sa.atajadas + p.sb.palos + (r() * 3 | 0); return p;
}
function avanza(t) { const R = t.rondas, i = t.ronda; if (i < 2) R[i + 1].forEach((q, k) => { q.a = ganador(R[i][k * 2]); q.b = ganador(R[i][k * 2 + 1]); }); }
/** anota el partido jugado, simula el resto de la ronda y arma la siguiente. `yo` y `el` son las estadísticas de cada lado */
export function registra(t, { yo, el, oro }, r = Math.random) {
  const c = actual(t); if (!c || yo.goles === el.goles) return t; const { p } = c, soyA = p.a === t.yo; Object.assign(p, soyA ? { ga: yo.goles, gb: el.goles, sa: { ...yo }, sb: { ...el } } : { ga: el.goles, gb: yo.goles, sa: { ...el }, sb: { ...yo } }, { oro: !!oro }); t.parcial = null;
  const gano = ganador(p) === t.yo, ronda = () => t.rondas[t.ronda].forEach(q => jugado(q) || simula(q, t, r)); ronda(); avanza(t);
  if (gano && t.ronda === 2) { t.estado = 'campeon'; t.campeon = t.yo; } else if (gano) t.ronda++; else { t.estado = 'eliminado'; t.caida = t.ronda; while (t.ronda < 2) { t.ronda++; ronda(); avanza(t); } t.campeon = ganador(t.rondas[2][0]); }
  return t;
}
/** suma del campeonato por arquero, ordenada por goles */
export function tabla(t) {
  const o = {}; for (const R of t.rondas) for (const p of R) if (jugado(p)) for (const [id, s, gc, w] of [[p.a, p.sa, p.gb, p.ga > p.gb], [p.b, p.sb, p.ga, p.gb > p.ga]]) { const q = o[id] || (o[id] = { id, pj: 0, pg: 0, gc: 0, ...vacio() }); q.pj++; q.pg += w ? 1 : 0; q.gc += gc; for (const k of ['goles', 'atajadas', 'palos', 'tiros']) q[k] += s[k]; q.vmax = Math.max(q.vmax, s.vmax || 0); }
  return Object.values(o).sort((a, b) => b.goles - a.goles || a.gc - b.gc);
}
/** de cada cien tiros que iban a gol, cuántos detuvo */
export const detenidos = (atajadas, recibidos) => atajadas + recibidos ? Math.round(atajadas / (atajadas + recibidos) * 100) : null;
export const guarda = t => JSON.stringify(t);
/** lee un torneo guardado; si está dañado o es de otra versión devuelve null en vez de romper el juego */
export function lee(txt) {
  try {
    const t = JSON.parse(txt), id = i => ARQUEROS.some(a => a.id === i), num = x => Number.isInteger(x) && x >= 0; if (!t || t.v !== VERSION || !id(t.yo) || !['goles', 'tiempo'].includes(t.regla) || !(t.nivel in BASE) || !(t.dur > 0) || !num(t.ronda) || t.ronda > 2 || !['curso', 'eliminado', 'campeon'].includes(t.estado)) return null;
    if (!Array.isArray(t.rondas) || t.rondas.map(r => r.length).join() !== '4,2,1' || new Set(t.rondas[0].flatMap(p => [p.a, p.b])).size !== 8) return null; for (let i = 0; i <= t.ronda; i++) for (const p of t.rondas[i]) { if (!id(p.a) || !id(p.b)) return null; if (i < t.ronda && !(num(p.ga) && num(p.gb) && p.sa && p.sb)) return null; }
    if (t.estado === 'curso' && !actual(t).p) return null; const q = t.parcial; if (q && !(num(q.a && q.a.goles) && num(q.b && q.b.goles) && typeof q.clock === 'number')) t.parcial = null; t.meta = META; return t;
  } catch (_) { return null; }
}
