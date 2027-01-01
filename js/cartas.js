// Datos de las cartas de jugador: estadísticas de portero, valoración y rareza. Todo sale de los atributos con los que se juega (rivales.js y carrera.js); aquí no se inventa ningún número. Sin pantalla: se prueba en Node (pruebas/cartas.mjs).
import { arquero } from './rivales.js';
/** clave, nombre y qué parte del juego representa */
export const STATS = [
  ['ref', 'Reflejos', 'Cuánto tarda en ver y reaccionar a un tiro'], ['est', 'Estirada', 'Cuánto llega al lanzarse'], ['pos', 'Posicionamiento', 'Cuánto arco cubre bien parado'],
  ['man', 'Manejo', 'Qué tan fuerte puede ser un tiro para retenerlo'], ['saq', 'Saques', 'Fuerza, puntería y efecto al patear'], ['vel', 'Velocidad', 'Qué tan rápido se mueve por el área']
];
/** cuánto pesa cada estadística en la valoración de un portero: mandan las de atajar */
export const PESOS = { ref: .25, est: .22, pos: .20, man: .20, saq: .08, vel: .05 };
const mezcla = (o, L) => Math.round(Object.entries(L).reduce((s, [k, w]) => s + o[k] * w, 0));
/** de los cuatro atributos de los modos rápidos a las seis estadísticas. La reacción mueve las piernas, las manos y los reflejos (rivales.js: `fisico`, `manos`) */
const RAPIDO = { ref: { rea: 1 }, est: { rea: .6, pot: .4 }, pos: { pre: .65, rea: .35 }, man: { rea: .6, pre: .4 }, saq: { pot: .4, pre: .35, efe: .25 }, vel: { rea: .7, pot: .3 } };
/** de los diez atributos de la carrera: casi todos tienen su equivalente directo (carrera.js: `cuerpo`) */
const CARRERA = { ref: { ref: 1 }, est: { agi: 1 }, pos: { col: 1 }, man: { ata: .8, con: .2 }, saq: { pot: .4, pre: .35, efe: .25 }, vel: { vel: .75, res: .25 } };
export const stats = (a, st) => { const T = st ? CARRERA : RAPIDO, o = st || a, r = {}; for (const k in T) r[k] = mezcla(o, T[k]); return r; };
export const valoracion = s => mezcla(s, PESOS);
/** clave, nombre y valoración desde la que se alcanza */
export const RAREZAS_CARTA = [['normal', 'Normal', 0], ['especial', 'Especial', 70], ['rara', 'Rara', 75], ['elite', 'Élite', 80], ['legendaria', 'Legendaria', 86]];
export const rarezaDe = v => RAREZAS_CARTA.reduce((r, q, i) => v >= q[2] ? i : r, 0);
/** nacionalidad (código de bandera y nombre) y club de cada arquero. Los clubes son inventados */
export const FICHAS = {
  condor: { pais: ['cl', 'Chile'], club: ['CU', 'Cumbre FC'] }, jaguar: { pais: ['co', 'Colombia'], club: ['AS', 'Atlético Selva'] }, bufalo: { pais: ['de', 'Alemania'], club: ['ST', 'Stahlberg 04'] }, halcon: { pais: ['it', 'Italia'], club: ['VF', 'Valferro'] },
  lince: { pais: ['pe', 'Perú'], club: ['RN', 'Rayo Norte'] }, cobra: { pais: ['es', 'España'], club: ['MA', 'Marisma CF'] }, ciclon: { pais: ['ar', 'Argentina'], club: ['BV', 'Bahía Viento'] }, titan: { pais: ['gh', 'Ghana'], club: ['EN', 'Estrella Negra'] },
  lobo: { pais: ['no', 'Noruega'], club: ['FN', 'Fiordo Norte'] }, guepardo: { pais: ['sn', 'Senegal'], club: ['CB', 'Costa Baobab'] }, dragon: { pais: ['jp', 'Japón'], club: ['PS', 'Puerto Sakura'] }, alce: { pais: ['bg', 'Bulgaria'], club: ['MG', 'Monte Gris'] },
  bisonte: { pais: ['ng', 'Nigeria'], club: ['RU', 'Ríos Unidos'] }, grulla: { pais: ['th', 'Tailandia'], club: ['RE', 'Río Esmeralda'] }, buho: { pais: ['cz', 'Chequia'], club: ['BA', 'Bosque Alto'] }
};
/** carta de un arquero. `st`: sus atributos de carrera · `ficha`: rival de la carrera, con nombre propio y sin nacionalidad ni club conocidos */
export function cartaDe(id, { st, ficha } = {}) {
  const a = arquero(id), s = stats(a, ficha ? ficha.st : st), val = valoracion(s), f = ficha ? {} : FICHAS[a.id] || {};
  return { id: a.id, n: ficha ? ficha.n : a.n, nombre: ficha ? ficha.nombre || '' : a.nombre, c: a.c, pos: 'POR', val, rareza: rarezaDe(val), stats: STATS.map(([k, n]) => [k, n, s[k]]), pais: f.pais || null, club: f.club || null, carrera: !!st && !ficha };
}
