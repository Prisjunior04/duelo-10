// Trayectoria del jugador: temporadas terminadas, premios individuales, logros y reputación. Sin nada de pantalla ni de 3D: se prueba en Node.
// Solo guarda lo que pasó de verdad en la Carrera y en el Torneo. Los trofeos del museo, el nivel de reputación y los logros salen de aquí.
import * as K from './carrera.js';
import * as T from './torneo.js';
import { arquero, nivelDe, ARQUEROS } from './rivales.js';
const VERSION = 1, TOPE = 600, num = x => Number.isFinite(x), ent = x => Number.isInteger(x) && x >= 0;
// ---------- premios individuales ----------
/** id, nombre y qué se mide. Los requisitos están en `reparte` y se explican con `exige` */
export const PREMIOS = [
  { id: 'mejor', n: 'Mejor arquero', trofeo: 'Guante de Oro' },
  { id: 'atajadas', n: 'Más atajadas', trofeo: 'El Muro' },
  { id: 'efectividad', n: 'Mejor efectividad', trofeo: 'La Diana' },
  { id: 'revelacion', n: 'Jugador revelación', trofeo: 'Estrella Naciente' }
];
/** mínimos de cada competición: atajadas por partido, tiros recibidos y porcentaje */
export const MINIMOS = { porPartido: 2, tiros: { carrera: 10, torneo: 8 }, efectividad: 50, victorias: .6 };
export const exige = (id, tipo) => tipo === 'carrera' ? {
  mejor: `Rendir más que tus cinco rivales, con ${MINIMOS.efectividad} % de efectividad y ganar 6 de cada 10 partidos`,
  atajadas: `Atajar más que tus rivales juntos y al menos ${MINIMOS.porPartido} por partido`,
  efectividad: `El porcentaje más alto, desde ${MINIMOS.efectividad} % y con ${MINIMOS.tiros.carrera} tiros recibidos`,
  revelacion: 'Ganar la copa la primera vez que la juegas, sin perder ningún partido'
}[id] : {
  mejor: `El mejor rendimiento entre quienes llegan a semifinales, con ${MINIMOS.efectividad} % de efectividad`,
  atajadas: `Sumar más atajadas que nadie y al menos ${MINIMOS.porPartido} por partido`,
  efectividad: `El porcentaje más alto, desde ${MINIMOS.efectividad} % y con ${MINIMOS.tiros.torneo} tiros recibidos`,
  revelacion: 'Llegar más lejos entre los arqueros que empezaron por debajo de la media, desde semifinales'
}[id];
/** porcentaje de atajadas sin redondear; 0 si no le tiraron */
const efe = q => q.at + q.gc ? q.at / (q.at + q.gc) * 100 : 0;
/** nota de 0 a 100: efectividad, partidos ganados y atajadas por partido */
export const nota = q => efe(q) * .6 + (q.pj ? q.pg / q.pj : 0) * 30 + Math.min(10, q.pj ? q.at / q.pj * 2 : 0);
/** el primero de la lista según `f`; con empate exacto decide la efectividad y luego los goles recibidos */
const lider = (L, f) => L.slice().sort((a, b) => f(b) - f(a) || efe(b) - efe(a) || a.gc - b.gc)[0] || null;
/** Reparte los cuatro premios con las estadísticas de la competición. `L`: un arquero por fila { yo, n, id, pj, pg, at, gc, nivel, debut }.
    Cada premio puede ser del jugador, de otro arquero o quedar desierto si nadie cumple */
export function reparte(tipo, L) {
  const car = tipo === 'carrera', yo = L.find(q => q.yo), otros = L.filter(q => !q.yo), M = MINIMOS, pct = q => Math.round(efe(q)) + ' %', pl = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`, da = (id, q, d) => ({ id, yo: !!(q && q.yo), n: q ? q.n : '', q: q ? q.id : '', d: q ? d(q) : '', tu: q && !q.yo && id !== 'revelacion' && yo ? d(yo) : '' });
  const apto = q => efe(q) >= M.efectividad, media = L.reduce((s, q) => s + q.nivel, 0) / L.length;
  const m = lider(L.filter(q => apto(q) && (car ? q.pg / q.pj >= M.victorias : q.pj >= 2)), nota), suma = otros.reduce((s, q) => s + q.at, 0);
  // en la carrera cada rival juega solo contra ti: se comparan tus atajadas con las de todos ellos, que son los mismos partidos
  const a = car ? yo.at >= M.porPartido * yo.pj && yo.at > suma ? yo : null : lider(L.filter(q => q.at >= M.porPartido * q.pj), q => q.at), e = lider(L.filter(q => apto(q) && q.at + q.gc >= (car ? q.yo ? M.tiros.carrera : 4 : M.tiros.torneo)), efe);
  const r = car ? yo.debut && yo.pg === yo.pj ? yo : lider(otros.filter(q => q.pg), q => q.pg * 1000 - q.nivel) : lider(L.filter(q => q.nivel < media && q.pj >= 2), q => q.pg * 1000 - q.nivel);
  return [da('mejor', m, q => `Rendimiento ${Math.round(nota(q))} de 100`), da('atajadas', a, q => `${pl(q.at, 'atajada')} en ${pl(q.pj, 'partido')}`), da('efectividad', e, q => `${pct(q)}, ${q.at} de ${q.at + q.gc} tiros`),
    da('revelacion', r, q => car ? q.yo ? 'Cinco de cinco en su primera copa' : `Te ganó ${q.pg === 1 ? 'un partido' : q.pg + ' partidos'}` : `${pl(q.pg, 'partido')} ganado${q.pg === 1 ? '' : 's'} desde abajo`)];
}
// ---------- reputación ----------
/** etapas de reconocimiento y puntos con los que se alcanza cada una */
export const ETAPAS = [[0, 'Promesa', 'Todos empiezan aquí. Tu nombre todavía se aprende.'], [70, 'Titular', 'El arco ya es tuyo.'], [230, 'Figura', 'Los rivales preguntan cómo patearte.'], [560, 'Estrella', 'La gente va a la cancha por ti.'], [1100, 'Ídolo', 'Tu camiseta se ve en cada esquina.'], [1900, 'Referente mundial', 'Los demás arqueros te estudian.'], [3000, 'Leyenda del fútbol', 'Tu nombre queda para siempre.']];
/** de dónde sale la reputación */
export const FUENTES = [['vic', 'Victorias en torneos'], ['cam', 'Campeonatos'], ['ren', 'Rendimiento en los partidos'], ['pre', 'Premios individuales']];
/** puntos. `t` es la copa de la carrera (0..19); `f`, la dificultad del torneo */
const FACTOR = { facil: .6, normal: 1, dificil: 1.7 }, REP = { victoria: t => 4 + (t >> 1), copa: t => 32 + 8 * t, premio: t => 9 + 2 * t, torneo: { victoria: 5, final: 15, copa: 55, premio: 12 }, derrota: 3 };
const vacio = () => ({ r: { vic: 0, cam: 0, ren: 0, pre: 0 }, tot: { pj: 0, pg: 0, at: 0, gc: 0, cero: 0, racha: 0, vpar: 0, oro: 0 }, comp: [] });
/** `c`: lo que pertenece a la carrera guardada · `t`: lo del modo Torneo · `logros`: id -> { f: fecha, de } · `idc`: a qué carrera corresponde `c` */
export const nueva = () => ({ v: VERSION, idc: null, c: vacio(), t: vacio(), logros: {}, ult: '' });
const PARTES = ['c', 't'];
export const reputacion = s => Math.max(0, PARTES.reduce((a, p) => a + FUENTES.reduce((x, [k]) => x + s[p].r[k], 0), 0));
export const fuentes = s => FUENTES.map(([k, n]) => [k, n, s.c.r[k] + s.t.r[k]]);
/** etapa actual: número, nombre, puntos y cuánto falta para la siguiente */
export function etapa(s) { const v = typeof s === 'number' ? s : reputacion(s); let i = 0; while (i + 1 < ETAPAS.length && v >= ETAPAS[i + 1][0]) i++; const [de, n, lema] = ETAPAS[i], sig = ETAPAS[i + 1] || null; return { i, n, lema, v, de, sig: sig && { n: sig[1], en: sig[0], falta: sig[0] - v }, k: sig ? (v - de) / (sig[0] - de) : 1 }; }
/** suma a una fuente. Las derrotas restan, pero nunca hacen perder una etapa ya alcanzada */
function mueve(s, p, k, x) { x = Math.round(x); if (!x) return 0; if (x < 0) x = -Math.min(-x, Math.max(0, reputacion(s) - etapa(s).de)); s[p].r[k] += x; return x; }
/** rendimiento de un partido ganado, de 0 a 3: sin goles en contra, efectividad y diferencia. Sin atajadas no hay premio por atajar */
const rinde = m => (m.gc === 0 && m.at >= 2 ? 1 : 0) + (m.at >= 3 && efe(m) >= 65 ? 1 : 0) + (m.gf - m.gc >= 3 ? 1 : 0);
// ---------- logros ----------
/** `ve(s)` devuelve [cuánto lleva, cuánto pide] */
const copas = s => s.c.comp.filter(q => q.res === 'campeon'), ganadas = s => new Set(copas(s).map(q => q.t)).size, total = (s, k) => s.c.tot[k] + s.t.tot[k], maximo = (s, k) => Math.max(s.c.tot[k], s.t.tot[k]), propios = s => PARTES.reduce((a, p) => a + s[p].comp.reduce((x, q) => x + q.pr.filter(z => z.yo).length, 0), 0);
export const LOGROS = [
  { id: 'debut', n: 'Primera victoria', d: 'Gana un partido de Carrera o Torneo', ve: s => [total(s, 'pg'), 1] },
  { id: 'cero', n: 'Arco cerrado', d: 'Gana 5 partidos sin recibir goles', ve: s => [total(s, 'cero'), 5] },
  { id: 'racha', n: 'Imbatible', d: 'Haz 6 atajadas seguidas en un partido', ve: s => [maximo(s, 'racha'), 6] },
  { id: 'cien', n: 'Cien atajadas', d: 'Suma 100 atajadas', ve: s => [total(s, 'at'), 100] },
  { id: 'canon', n: 'Manos de acero', d: 'Detén un tiro de 110 km/h', ve: s => [maximo(s, 'vpar'), 110] },
  { id: 'oro', n: 'Sangre fría', d: 'Gana un partido con gol de oro', ve: s => [total(s, 'oro'), 1] },
  { id: 'premio', n: 'Premiado', d: 'Gana tu primer premio individual', ve: s => [propios(s), 1] },
  { id: 'pleno', n: 'Gala completa', d: 'Gana los cuatro premios de una competición', ve: s => [Math.max(0, ...PARTES.flatMap(p => s[p].comp.map(q => q.pr.filter(z => z.yo).length))), 4] },
  { id: 'grande', n: 'Rey del cuadro', d: 'Gana un torneo en difícil', ve: s => [s.t.comp.filter(q => q.res === 'campeon' && q.nivel === 'dificil').length, 1] },
  { id: 'pro', n: 'Profesional', d: 'Gana doce copas de la carrera', ve: s => [ganadas(s), 12] },
  { id: 'todo', n: 'Carrera perfecta', d: 'Gana las veinte copas de la carrera', ve: s => [ganadas(s), K.TORNEOS.length] },
  { id: 'leyenda', n: 'Leyenda viva', d: 'Llega a la última etapa de reputación', ve: s => [etapa(s).i, ETAPAS.length - 1] }
];
/** apunta los logros recién conseguidos y los devuelve */
function revisa(s, de, f) { const ya = []; for (const l of LOGROS) { if (s.logros[l.id]) continue; const [a, b] = l.ve(s); if (a >= b) { s.logros[l.id] = { f, de }; ya.push(l); } } return ya; }
export const logros = s => LOGROS.map(l => { const [a, b] = l.ve(s), x = s.logros[l.id]; return { ...l, a: x ? b : Math.min(a, b), b, f: x ? x.f : null, si: !!x }; });
// ---------- partidos y competiciones ----------
function suma(z, m, oro) { z.pj++; z.at += m.at; z.gc += m.gc; z.racha = Math.max(z.racha, m.racha); z.vpar = Math.max(z.vpar, m.vpar); if (m.gano) { z.pg++; if (!m.gc && m.at) z.cero++; if (oro) z.oro++; } }
const medida = (yo, el) => ({ gf: yo.goles, gc: el.goles, at: yo.atajadas || 0, racha: yo.mejor || 0, vpar: yo.vpar || 0, gano: yo.goles > el.goles });
/** deja sitio: primero se van las temporadas viejas sin trofeo ni premio */
function poda(L) { for (const pasa of [q => q.res !== 'campeon' && !q.pr.some(z => z.yo), () => true]) while (L.length > TOPE) { const i = L.findIndex(pasa); if (i < 0) break; L.splice(i, 1); } }
/** Estadísticas de la última copa `t` completada, a partir del historial de la carrera. Cuentan todos los intentos: también las derrotas. null si falta algún dato */
function filas(c, t) {
  const H = []; for (const h of c.hist) { if (h.t !== t) continue; const copa = h.i === K.PARTIDOS - 1 && h.w; if (copa && H.length) break; if (!copa && !H.length) continue; H.push(h); } const de = i => H.filter(h => h.i === i); if (H.some(h => !h.s) || new Set(H.filter(h => h.w).map(h => h.i)).size < K.PARTIDOS) return { H, L: null };
  const S = (L, f) => L.reduce((a, h) => a + f(h), 0), debut = c.hist.filter(h => h.t === t).length === H.length && H[0].s.r === 0;
  return { H, L: [{ yo: true, n: arquero(c.yo).n, id: c.yo, pj: H.length, pg: S(H, h => +h.w), at: S(H, h => h.s.at), gc: S(H, h => h.gc), nivel: K.media(c.st), debut }, ...K.TORNEOS[t].r.map((r, i) => { const L = de(i), q = K.rival(t, i, c.yo); return { yo: false, n: r.n, id: q.id, pj: L.length, pg: S(L, h => +!h.w), at: S(L, h => h.s.ea), gc: S(L, h => h.gf), nivel: q.media }; })] };
}
const cuentas = (H, at) => ({ pj: H.length, pg: H.filter(h => h.w).length, gf: H.reduce((a, h) => a + h.gf, 0), gc: H.reduce((a, h) => a + h.gc, 0), at });
/** resultado común de anotar un partido: cuánto se movió la reputación y qué se consiguió */
const cierra = (s, de, antes, f, comp) => { const a = etapa(antes), nuevos = revisa(s, de, f), b = etapa(s); return { mas: b.v - a.v, etapa: b, sube: b.i > a.i, logros: nuevos, comp }; };
/** Anota un partido de la carrera que `K.registra` acaba de aceptar. `p` es lo que devolvió; `clave`, la del partido. No anota dos veces la misma */
export function partidoCarrera(s, c, p, clave, { yo, el, oro }, f = Date.now()) {
  const id = `c:${c.id}:${clave}`; if (!p || s.ult === id) return null; enlaza(s, c, f, p.trofeo ? p.t : -1); s.ult = id; const antes = reputacion(s), m = medida(yo, el), z = s.c; suma(z.tot, m, oro); let comp = null;
  if (!m.gano) mueve(s, 'c', 'ren', -REP.derrota); else if (!p.repite) { mueve(s, 'c', 'vic', REP.victoria(p.t)); mueve(s, 'c', 'ren', rinde(m)); }          // repetir una copa ya ganada no da fama
  if (p.trofeo) {
    const { H, L } = filas(c, p.t), pr = L ? reparte('carrera', L) : [], ya = new Set(z.comp.filter(q => q.t === p.t).flatMap(q => q.pr.filter(x => x.yo).map(x => x.id)));
    comp = { k: 'c', id: `${id}`, t: p.t, f, res: 'campeon', yo: c.yo, ...cuentas(H, L ? L[0].at : null), pr }; z.comp.push(comp); poda(z.comp); if (!p.repite) mueve(s, 'c', 'cam', REP.copa(p.t));
    for (const x of pr) if (x.yo && !ya.has(x.id)) mueve(s, 'c', 'pre', REP.premio(p.t));          // el mismo premio en la misma copa solo cuenta una vez
  }
  return cierra(s, 'c', antes, f, comp);
}
/** Anota un partido del torneo ya registrado en el cuadro `t`. `ronda`: la que se jugó */
export function partidoTorneo(s, t, ronda, { yo, el, oro }, f = Date.now()) {
  const id = `t:${t.id}:${ronda}`; if (s.ult === id || s.t.comp.some(q => q.id === 't:' + t.id)) return null; s.ult = id; const antes = reputacion(s), m = medida(yo, el), z = s.t, k = FACTOR[t.nivel] / (1 + z.comp.filter(q => q.res === 'campeon' && q.nivel === t.nivel).length), R_ = REP.torneo; suma(z.tot, m, oro); let comp = null;          // cada título en la misma dificultad vale menos que el anterior
  if (m.gano) { mueve(s, 't', 'vic', (R_.victoria + ronda * 2) * k); mueve(s, 't', 'ren', rinde(m) * k); } else mueve(s, 't', 'ren', -REP.derrota);
  if (t.estado !== 'curso') {
    const tb = T.tabla(t), L = tb.map(q => ({ yo: q.id === t.yo, n: arquero(q.id).n, id: q.id, pj: q.pj, pg: q.pg, at: q.atajadas, gc: q.gc, nivel: nivelDe(arquero(q.id)) })), y = tb.find(q => q.id === t.yo), pr = reparte('torneo', L), campeon = t.estado === 'campeon';
    comp = { k: 't', id: 't:' + t.id, nivel: t.nivel, f, res: campeon ? 'campeon' : ['cuartos', 'semifinal', 'final'][t.caida], yo: t.yo, pj: y.pj, pg: y.pg, gf: y.goles, gc: y.gc, at: y.atajadas, pr }; z.comp.push(comp); poda(z.comp);
    if (campeon) mueve(s, 't', 'cam', R_.copa * k); else if (t.caida === 2) mueve(s, 't', 'vic', R_.final * k); for (const x of pr) if (x.yo) mueve(s, 't', 'pre', R_.premio * k);
  }
  return cierra(s, 't', antes, f, comp);
}
/** Une la trayectoria con la carrera guardada. Las copas que se ganaron antes de que existiera el museo entran con lo que se sabe de ellas: el trofeo y su reputación, sin premios.
    `salvo`: copa que se está anotando ahora mismo. Devuelve si cambió algo */
export function enlaza(s, c, f = Date.now(), salvo = -1) {
  if (!c || !c.id) return false; let cambio = false; if (s.idc !== c.id) { if (s.idc) olvida(s); s.idc = c.id; cambio = true; }
  const ya = new Set(copas(s).map(q => q.t)), falta = c.ganados.filter(t => t !== salvo && !ya.has(t)); if (!cambio && !falta.length) return false;
  if (cambio && !s.c.tot.pj) { const L = c.hist.filter(h => h.w && !h.s); s.c.tot.pj = c.tot.v + c.tot.d; s.c.tot.pg = c.tot.v; s.c.tot.oro = L.filter(h => h.oro).length; const act = c.t; if (!c.ganados.includes(act)) mueve(s, 'c', 'vic', REP.victoria(act) * c.pos[act]); if (salvo >= 0) { s.c.tot.pj--; s.c.tot.pg--; } }
  for (const t of falta) { const { H } = filas(c, t), h = H.find(h => h.i === K.PARTIDOS - 1 && h.w); s.c.comp.push({ k: 'c', id: `c:${c.id}:previa-${t}`, t, f: h ? h.f : null, res: 'campeon', yo: c.yo, ...(H.length >= K.PARTIDOS ? cuentas(H, null) : { pj: K.PARTIDOS, pg: K.PARTIDOS, gf: null, gc: null, at: null }), pr: [], previa: true }); mueve(s, 'c', 'vic', REP.victoria(t) * K.PARTIDOS); mueve(s, 'c', 'cam', REP.copa(t)); }
  revisa(s, 'c', f); return true;
}
/** al reiniciar la carrera se va lo que era suyo. Lo del modo Torneo se queda */
export function olvida(s) { s.c = vacio(); s.idc = null; for (const k in s.logros) if (s.logros[k].de === 'c') delete s.logros[k]; }
// ---------- lo que enseña el museo ----------
/** temporadas, de la más nueva a la más vieja, numeradas en el orden en que se terminaron */
export const temporadas = s => [...s.c.comp, ...s.t.comp].map((q, i) => ({ q, i })).sort((a, b) => (a.q.f || 0) - (b.q.f || 0) || a.i - b.i).map(({ q }, i) => ({ ...q, num: i + 1 })).reverse();
/** nombre de la competición */
const NIVEL = { facil: 'fácil', normal: 'normal', dificil: 'difícil' }, COPA_T = { facil: 'Placa de los Ocho', normal: 'Copa de los Ocho', dificil: 'Templo de los Ocho' };
export const nombreDe = q => q.k === 'c' ? K.TORNEOS[q.t].n : `Torneo de los Ocho, ${NIVEL[q.nivel]}`;
export const FASE = { campeon: 'Campeón', final: 'Subcampeón', semifinal: 'Semifinalista', cuartos: 'Cuartos de final' };
/** los 23 trofeos: con `L`, las veces que se ganó cada uno, de la primera a la última */
export function trofeos(s) {
  const de = f => temporadas(s).filter(q => q.res === 'campeon' && f(q)).reverse();
  return [...K.TORNEOS.map(t => ({ id: String(t.i), n: t.trofeo, comp: t.n, pie: `Carrera, ${K.GRUPOS[t.grupo].toLowerCase()}`, como: `Gana los ${K.PARTIDOS} partidos de ${t.n} en la Carrera`, L: de(q => q.k === 'c' && q.t === t.i) })), ...['facil', 'normal', 'dificil'].map((d, i) => ({ id: 't' + i, n: COPA_T[d], comp: `Torneo en ${NIVEL[d]}`, pie: 'Modo Torneo, ocho arqueros', como: `Gana el modo Torneo en dificultad ${NIVEL[d]}`, L: de(q => q.k === 't' && q.nivel === d) }))];
}
/** los cuatro premios, con cada temporada en la que los ganó el jugador */
export const premios = s => PREMIOS.map(p => ({ ...p, L: temporadas(s).filter(q => q.pr.some(x => x.yo && x.id === p.id)).map(q => ({ q, d: q.pr.find(x => x.id === p.id).d })) }));
// ---------- guardado ----------
export const guarda = s => JSON.stringify(s);
/** lee lo guardado; si está dañado o es de otra versión devuelve null en vez de romper el juego */
export function lee(txt) {
  try {
    const s = JSON.parse(txt); if (!s || s.v !== VERSION) return null; const N = nueva(); s.logros = s.logros && typeof s.logros === 'object' && !Array.isArray(s.logros) ? s.logros : {}; for (const k in s.logros) if (!s.logros[k] || !num(s.logros[k].f)) delete s.logros[k]; if (typeof s.ult !== 'string') s.ult = ''; if (typeof s.idc !== 'string') s.idc = null;
    for (const p of PARTES) { const z = s[p]; if (!z || !z.r || !z.tot || !Array.isArray(z.comp)) return null; for (const k in N[p].r) if (!Number.isInteger(z.r[k])) return null; for (const k in N[p].tot) if (!ent(z.tot[k])) z.tot[k] = 0;
      z.comp = z.comp.filter(q => q && typeof q.id === 'string' && q.res in FASE && ARQUEROS.some(a => a.id === q.yo) && ent(q.pj) && ent(q.pg) && Array.isArray(q.pr) && (p === 'c' ? ent(q.t) && q.t < K.TORNEOS.length : q.nivel in FACTOR)); for (const q of z.comp) { q.k = p; q.pr = q.pr.filter(x => x && PREMIOS.some(y => y.id === x.id) && typeof x.n === 'string' && typeof x.d === 'string').map(x => ({ ...x, tu: typeof x.tu === 'string' ? x.tu : '' })); for (const k of ['gf', 'gc', 'at', 'f']) if (!num(q[k])) q[k] = null; } }
    return s;
  } catch (_) { return null; }
}
