// Modo carrera: atributos y mejoras del jugador, veinte torneos de cinco partidos, rivales, premios y guardado. Sin nada de pantalla ni de 3D: se prueba en Node.
import { clamp, lerp } from './mates.js';
import { ARQUEROS } from './rivales.js';
import { PERSONAS, viste } from './ia.js';
const VERSION = 1, INICIO = 20, TOPE = 100, PASO = 2, HISTORIAL = 150;
export const PARTIDOS = 5, PUNTOS = { victoria: 3, torneo: 5, repetido: 1, nivel: 1 };
// ---------- atributos ----------
/** clave, nombre, nombre corto y qué cambia en el campo */
export const ATRIBUTOS = [
  ['pot', 'Potencia de tiro', 'Potencia', 'El balón sale más rápido con el mismo arrastre.'],
  ['pre', 'Precisión', 'Precisión', 'El tiro se desvía menos de donde apuntas, sobre todo al pegarle fuerte.'],
  ['efe', 'Efecto', 'Efecto', 'El balón gira más y se curva más al golpearlo de lado.'],
  ['con', 'Control del balón', 'Control', 'Más tiempo de posesión y de contraataque, recoges balones más lejos y caminas mejor con él.'],
  ['vel', 'Velocidad', 'Velocidad', 'Te desplazas más rápido por el área cuando no tienes el balón.'],
  ['agi', 'Agilidad', 'Agilidad', 'Las estiradas llegan más lejos, arrancas antes y te levantas más rápido.'],
  ['ref', 'Reflejos', 'Reflejos', 'Ves antes adónde va el tiro: el aro de aviso y la estirada guiada aparecen antes.'],
  ['ata', 'Capacidad de atajada', 'Atajada', 'Las manos retienen tiros más fuertes en vez de soltarlos.'],
  ['col', 'Colocación del arquero', 'Colocación', 'Cubres más arco de pie y, si no te mueves, te centras solo frente al rival.'],
  ['res', 'Resistencia', 'Resistencia', 'Te cansas menos. Cansado corres, saltas y pateas con menos fuerza.']
];
export const CLAVES = ATRIBUTOS.map(a => a[0]);
/** Lo que cada atributo (0..100) cambia en el cuerpo de un arquero. Vale igual para el jugador y para la máquina, y cada atributo toca campos distintos (arquero.js y main.js los leen) */
export function cuerpo(st) {
  const u = k => st[k] / 100;          // `llevo` se divide por el ritmo para que con el balón cuente el control y no la velocidad
  return {
    fuerza: .80 + .28 * u('pot'),
    disp: .0205 - .018 * u('pre'), err: 2.7 - 3.2 * u('pre') + 1.1 * u('pre') ** 2,          // disp: el jugador (radianes); err: la máquina, que apunta a un punto del arco
    giro: .35 + u('efe'),
    llevo: (.76 + .5 * u('con')) / (.80 + .34 * u('vel')), toma: .85 + .3 * u('con'), tenencia: 7 + 5 * u('con'), tContra: 1.2 + 1.3 * u('con'),
    ritmo: .80 + .34 * u('vel'),
    salto: .74 + .44 * u('agi'), agil: 1,
    reflejo: .33 - .25 * u('ref'), pronto: .82 + .28 * u('ref'),
    skill: .76 + .42 * u('ata'),
    alcance: .80 + .30 * u('col'), coloca: Math.max(0, u('col') - .2) * .8,
    gasto: 1.7 - 1.25 * u('res')
  };
}
/** puntos que cuesta la próxima mejora: los atributos altos son cada vez más caros */
export const costo = v => v < 40 ? 1 : v < 60 ? 2 : v < 75 ? 3 : v < 90 ? 4 : 5;
export const sube = v => Math.min(PASO, TOPE - v);
export const media = st => Math.round(CLAVES.reduce((s, k) => s + st[k], 0) / CLAVES.length);
// ---------- experiencia ----------
/** experiencia que pide pasar del nivel n al siguiente */
const pideXp = n => 100 + 25 * (n - 1);
export function nivel(xp) { let n = 1; while (xp >= pideXp(n)) xp -= pideXp(n++); return { n, xp, de: pideXp(n) }; }
// ---------- estilos de los rivales ----------
/** `d`: puntos sobre la media en cada atributo · `m`: modelos preferidos · `tiros`: gesto -> frecuencia · `x`: costumbres de la máquina (ia.js) */
export const ESTILOS = {
  potente: { n: 'Potente', per: 'alto', lema: 'Patea lo más fuerte que puede.', clave: 'Le cuesta apuntar: cubre el centro y espera sus errores.', m: ['bufalo', 'jaguar'], d: { pot: 14, pre: -8, efe: -4, con: -2, vel: -2, agi: 0, ref: -2, ata: 4, col: -2, res: 2 }, tiros: { mano: 1, raso: 1, volea: 5, suelo: 5 }, x: { pow: .16, wait: [1, 1.9], achica: .15 } },
  preciso: { n: 'Preciso', per: 'preciso', lema: 'Busca siempre las esquinas.', clave: 'No patea fuerte: colócate y estírate a tiempo.', m: ['halcon', 'condor'], d: { pot: -8, pre: 14, efe: -2, con: 6, vel: -2, agi: -2, ref: -2, ata: -2, col: 2, res: -4 }, tiros: { mano: 5, raso: 5, volea: 1, suelo: 2 }, x: { pow: -.04, wait: [.9, 1.8], esquina: [2.1, 3.3] } },
  efecto: { n: 'Especialista en efecto', per: 'bajo', lema: 'La pelota se le dobla en el aire.', clave: 'No te lances al primer rumbo del balón: va a cambiar.', m: ['cobra', 'ciclon'], d: { pot: -4, pre: 2, efe: 16, con: 4, vel: -2, agi: 0, ref: -4, ata: -6, col: -4, res: -2 }, tiros: { efecto: 7, suelo: 4, volea: 1 }, x: { curva: [.65, 1], wait: [.9, 1.8], curvaPie: 1 } },
  anticipa: { n: 'Arquero que anticipa', per: 'impredecible', lema: 'Se la juega a un lado antes de que patees.', clave: 'Cambia de lado o amaga: si adivina mal, llega tarde.', m: ['lince', 'ciclon'], d: { pot: -4, pre: -2, efe: -4, con: -2, vel: 8, agi: 10, ref: 4, ata: 0, col: -8, res: -2 }, tiros: { mano: 3, efecto: 2, raso: 3, volea: 2, suelo: 1 }, x: { apr: 1.5, apuesta: .55, amaga: 1.35, tarda: 1.4, wait: [.7, 1.5] } },
  espera: { n: 'Arquero que espera', per: 'defensivo', lema: 'Aguanta de pie hasta el último momento.', clave: 'No pica con los amagos: busca el rincón, lejos de su alcance.', m: ['titan', 'condor'], d: { pot: -2, pre: 2, efe: -4, con: 0, vel: -4, agi: -4, ref: 4, ata: 4, col: 10, res: -6 }, tiros: { mano: 3, efecto: 1, raso: 2, volea: 2, suelo: 2 }, x: { apr: 0, amaga: 0, tarda: .74, pulso: .72, wait: [1.1, 2] } },
  contra: { n: 'Contragolpeador', per: 'agresivo', lema: 'Ataja y dispara enseguida.', clave: 'Vuelve rápido a tu sitio después de patear.', m: ['jaguar', 'lince'], d: { pot: 0, pre: -4, efe: -4, con: 8, vel: 8, agi: 2, ref: 2, ata: -6, col: -6, res: 0 }, tiros: { mano: 5, raso: 4, volea: 1 }, x: { prisa: .72, wait: [.4, 1], amaga: .8 } },
  muro: { n: 'Muro', per: 'defensivo', lema: 'Sale a achicar y casi no suelta un balón.', clave: 'Pégale fuerte y arriba, o con efecto para rodearlo.', m: ['titan', 'bufalo'], d: { pot: 0, pre: -6, efe: -8, con: 0, vel: -4, agi: 2, ref: 0, ata: 12, col: 6, res: -2 }, tiros: { mano: 2, raso: 1, volea: 3, suelo: 3 }, x: { achica: .95, apr: .6, amaga: .4, wait: [1.1, 2] } },
  completo: { n: 'Completo', per: 'impredecible', lema: 'No tiene puntos débiles.', clave: 'Recuerda tus tiros: varía el lado, la altura y el efecto.', m: ['condor', 'titan'], d: { pot: 2, pre: 2, efe: 2, con: 0, vel: 0, agi: 0, ref: 0, ata: 2, col: 0, res: -8 }, tiros: { mano: 2, efecto: 2, raso: 2, volea: 3, suelo: 3 }, x: { apr: 1.2 } }
};
/** cabeza de la máquina a partir de sus atributos y su estilo. Mismo formato que `perfil` (rivales.js); lo demás son costumbres que ia.js solo mira si existen */
export function mente(st, estilo, lado = 1) {
  const E = ESTILOS[estilo], x = E.x, u = k => st[k] / 100, c = cuerpo(st), p = u('pot'), w = x.wait || [.8, 1.7], prisa = 1.25 - .5 * u('con'), pw = x.pow || 0;
  return viste({
    mu: clamp(.60 - .46 * u('ref'), .15, .6), noise: Math.max(.09, .62 - .5 * u('col')) * (x.pulso || 1), vel: c.ritmo, skill: c.skill, err: c.err, apr: clamp(.15 + .85 * u('ref'), 0, 1) * (x.apr ?? 1), miss: clamp(.30 - .32 * u('con'), .01, .3),
    pow: [clamp(.14 + .42 * p + pw, .1, .85), clamp(.52 + .40 * p + pw, .4, .97)], wait: w.map(v => Math.max(.3, v * prisa)), tiros: E.tiros, prisa: x.prisa || .22, esquina: [.6 + .8 * u('pre'), 3.3]
  }, E.per, { esquina: x.esquina && [lerp(1.2, x.esquina[0], u('pre')), x.esquina[1]], prisa: x.prisa, curva: x.curva, curvaPie: x.curvaPie, apuesta: x.apuesta, amaga: x.amaga, achica: x.achica, tarda: x.tarda, ritmo: x.wait ? 1 : undefined }, lado);
}
// ---------- torneos ----------
export const GRUPOS = ['Principiantes', 'Amateur', 'Semiprofesional', 'Profesional', 'Élite'];
/** nivel medio del primer rival de cada torneo, y cuánto sube en cada partido: la final da el salto más grande */
const BASE = [8, 12, 16, 20, 25, 28, 31, 34, 38, 41, 44, 46, 48, 50, 52, 54, 56, 58, 60, 63], ESCALA = [0, 3, 5, 8, 13];
/** goles para ganar cada partido */
const METAS = [3, 3, 3, 3, 5];
/** nombre, trofeo y los cinco rivales: apodo, nombre y estilo */
export const TORNEOS = [
  ['Copa del Barrio', 'Copa de Hojalata', ['Tachuela', 'Nico Paredes', 'completo'], ['Zapatón', 'Rulo Benítez', 'potente'], ['Dudas', 'Teo Quintana', 'espera'], ['Rosquita', 'Abel Montes', 'efecto'], ['El Vecino', 'Darío Luna', 'contra']],
  ['Torneo de la Plaza', 'Farol de Bronce', ['Pelusa', 'Ciro Vega', 'preciso'], ['Trompo', 'Joel Arce', 'efecto'], ['Apuro', 'Santi Roldán', 'contra'], ['Ladrillo', 'Marcos Peña', 'muro'], ['Adivino', 'Leo Fuentes', 'anticipa']],
  ['Liga del Parque', 'Hoja de Cobre', ['Cañita', 'Iván Soto', 'potente'], ['Farol', 'Tino Aguirre', 'espera'], ['Puntero', 'Rafa Cano', 'preciso'], ['Brinco', 'Omar Díaz', 'anticipa'], ['Guardián', 'Hugo Salcedo', 'muro']],
  ['Copa Primer Silbato', 'Silbato de Bronce', ['Rayo', 'Beto Lara', 'contra'], ['Caracol', 'Simón Ríos', 'efecto'], ['Olfato', 'Pau Ferrer', 'anticipa'], ['Bombardero', 'Gael Ponce', 'potente'], ['Maestro', 'Raúl Cárdenas', 'completo']],
  ['Copa Municipal', 'Escudo de Plata', ['Regla', 'Unai Ortega', 'preciso'], ['Portón', 'Bastián Rojas', 'muro'], ['Liebre', 'Kike Marín', 'contra'], ['Péndulo', 'Noel Vidal', 'efecto'], ['Martillo', 'Igor Bravo', 'potente']],
  ['Trofeo del Puerto', 'Ancla de Plata', ['Marea', 'Lucio Nieto', 'espera'], ['Arpón', 'Gonzalo Mora', 'preciso'], ['Remolino', 'Yago Pinto', 'efecto'], ['Vigía', 'Aldo Serra', 'anticipa'], ['Capitán', 'Elio Barros', 'completo']],
  ['Liga del Valle', 'Espiga de Plata', ['Tractor', 'Fermín Gallo', 'potente'], ['Zorro', 'Adrián Lobo', 'anticipa'], ['Roca', 'Tobías Funes', 'muro'], ['Chispa', 'Milo Acosta', 'contra'], ['Relojero', 'Bruno Esteva', 'espera']],
  ['Copa de las Dos Orillas', 'Puente de Plata', ['Ancla', 'Jairo Pardo', 'muro'], ['Tiralíneas', 'Marc Oliver', 'preciso'], ['Trueno', 'Samir Haddad', 'potente'], ['Búmeran', 'Cai Duarte', 'efecto'], ['Mago', 'Renzo Prat', 'anticipa']],
  ['Copa Regional', 'Corona Regional', ['Flecha', 'Dani Robles', 'contra'], ['Compás', 'Erik Lund', 'preciso'], ['Sereno', 'Ivo Kovac', 'espera'], ['Toro', 'Álvaro Prieto', 'potente'], ['Serpentina', 'Rui Tavares', 'efecto']],
  ['Torneo de la Montaña', 'Cumbre de Plata', ['Alud', 'Stefan Moser', 'potente'], ['Oso', 'Anton Berg', 'muro'], ['Gamuza', 'Luis Alarcón', 'anticipa'], ['Niebla', 'Oriol Puig', 'efecto'], ['Centinela', 'Viktor Hahn', 'espera']],
  ['Liga del Norte', 'Aurora de Plata', ['Hielo', 'Nils Aker', 'espera'], ['Láser', 'Mikko Salo', 'preciso'], ['Ventisca', 'Olaf Dahl', 'contra'], ['Muralla', 'Piotr Zawada', 'muro'], ['Corona', 'Henrik Vik', 'completo']],
  ['Copa Capital', 'Torre de Oro', ['Metro', 'Sergio Llanos', 'contra'], ['Oráculo', 'Emil Costa', 'anticipa'], ['Sacacorchos', 'Paulo Reis', 'efecto'], ['Cirujano', 'Ander Zubia', 'preciso'], ['Cañón', 'Boris Petrov', 'potente']],
  ['Primera Nacional', 'Copa Nacional', ['Estatua', 'Karim Said', 'espera'], ['Vendaval', 'Diego Olmos', 'contra'], ['Ariete', 'Marko Ilic', 'potente'], ['Radar', 'Tomé Freitas', 'anticipa'], ['Cerrojo', 'Paolo Renzi', 'muro']],
  ['Copa Continental', 'Esfera Continental', ['Pincel', 'Hiro Tanaka', 'preciso'], ['Tornado', 'Caio Moura', 'efecto'], ['Coloso', 'Sven Larsen', 'muro'], ['Relámpago', 'Malik Diallo', 'contra'], ['Káiser', 'Jonas Weber', 'completo']],
  ['Supercopa', 'Supercopa de Oro', ['Misil', 'Vlad Ionescu', 'potente'], ['Profeta', 'Youssef Amrani', 'anticipa'], ['Témpano', 'Leif Strand', 'espera'], ['Francotirador', 'Mateus Pires', 'preciso'], ['Hechicero', 'Enzo Moretti', 'efecto']],
  ['Copa de Naciones', 'Globo de Oro', ['Fortaleza', 'Obi Nwosu', 'muro'], ['Cometa', 'Rashid Omar', 'contra'], ['Órbita', 'Lian Chen', 'efecto'], ['Volcán', 'Keoni Mahoe', 'potente'], ['Sombra', 'Dmitri Volkov', 'anticipa']],
  ['Liga de Campeones', 'Orejas de Oro', ['Diamante', 'Theo Laurent', 'preciso'], ['Granito', 'Goran Babic', 'muro'], ['Vértigo', 'Rafael Sousa', 'efecto'], ['Pantera', 'Amadou Keita', 'contra'], ['Paciencia', 'Kenji Mori', 'espera']],
  ['Copa Intercontinental', 'Alas de Oro', ['Meteoro', 'Kwame Asante', 'potente'], ['Presagio', 'Nikola Savic', 'anticipa'], ['Escuadra', 'Oscar Lindh', 'preciso'], ['Glaciar', 'Aksel Holm', 'espera'], ['Emperador', 'Carlo Vitale', 'completo']],
  ['Mundial de Arqueros', 'Copa del Mundo', ['Huracán', 'Ismael Cruz', 'contra'], ['Espiral', 'Joao Batista', 'efecto'], ['Bastión', 'Emre Yildiz', 'muro'], ['Dinamita', 'Lars Brandt', 'potente'], ['Vidente', 'Adil Benali', 'anticipa']],
  ['Copa de Leyendas', 'Corona Eterna', ['Infinito', 'Gabriel Neri', 'efecto'], ['Pulso', 'Akira Sato', 'preciso'], ['Montaña', 'Tor Haugen', 'muro'], ['Eclipse', 'Zaid Mansour', 'espera'], ['Leyenda', 'Máximo Duval', 'completo']]
].map(([n, trofeo, ...r], i) => ({ i, n, trofeo, grupo: i >> 2, r: r.map(([a, nombre, estilo]) => ({ n: a, nombre, estilo })) }));
const DIFICULTAD = [[13, 'Muy fácil'], [23, 'Fácil'], [34, 'Media'], [46, 'Exigente'], [57, 'Difícil'], [68, 'Muy difícil'], [101, 'Extrema']];
/** siempre el mismo valor para el mismo rival: sus atributos no cambian al reintentar */
const azar = (a, b, c) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
/** ficha completa del rival `i` del torneo `t`. Los cinco usan modelos distintos y ninguno repite el del jugador */
export function rival(t, i, yo) {
  const T = TORNEOS[t], usados = new Set([yo]); let m; for (let j = 0; j <= i; j++) { m = [...ESTILOS[T.r[j].estilo].m, ...ARQUEROS.map(a => a.id)].find(id => !usados.has(id)); usados.add(m); }
  const r = T.r[i], E = ESTILOS[r.estilo], L = BASE[t] + ESCALA[i], k = clamp(L / 40, .35, 1), st = {}; CLAVES.forEach((c, j) => st[c] = Math.round(clamp(L + E.d[c] * k + (azar(t, i, j) - .5) * 5, 4, 98)));
  const md = media(st), P = PERSONAS[E.per], d = DIFICULTAD.findIndex(q => md < q[0]); return { ...r, id: m, st, media: md, estiloN: E.n, per: E.per, persona: P.n, lado: azar(t, i, 40) < .5 ? -1 : 1, lema: E.lema, consejo: `${E.clave} ${P.clave}`, dif: d + 1, difN: DIFICULTAD[d][1], final: i === PARTIDOS - 1, meta: METAS[i] };
}
export const DIFICULTADES = DIFICULTAD.length;
// ---------- partida guardada ----------
export const nueva = yo => ({ v: VERSION, yo, st: Object.fromEntries(CLAVES.map(k => [k, INICIO])), xp: 0, pts: 0, t: 0, pos: Array(TORNEOS.length).fill(0), ganados: [], n: 0, tot: { v: 0, d: 0, gf: 0, gc: 0 }, hist: [], parcial: null });
export const abierto = (c, t) => t === 0 || c.ganados.includes(t - 1);
/** partido pendiente del torneo activo. `clave` cambia con cada resultado: así ninguno se anota dos veces */
export function actual(c) { const t = c.t, i = c.pos[t]; return { t, i, torneo: TORNEOS[t], rival: rival(t, i, c.yo), clave: `${t}-${i}-${c.n}`, parcial: c.parcial && c.parcial.clave === `${t}-${i}-${c.n}` ? c.parcial : null }; }
/** cambia de torneo sin perder el partido al que se había llegado en los demás */
export function elige(c, t) { if (!TORNEOS[t] || !abierto(c, t)) return false; c.t = t; return true; }
/** Gasta puntos en un atributo. `visto` es el valor que mostraba la pantalla: si ya cambió, no se cobra nada */
export function mejora(c, k, visto) {
  const v = c.st[k]; if (!CLAVES.includes(k) || v !== visto || v >= TOPE) return null; const p = costo(v); if (c.pts < p) return null;
  c.pts -= p; c.st[k] = v + sube(v); return { k, de: v, a: c.st[k], costo: p };
}
/** Anota un partido terminado y entrega el premio. Devuelve null si `clave` no es la del partido pendiente */
export function registra(c, clave, { yo, el, oro }, fecha = Date.now()) {
  const q = actual(c); if (q.clave !== clave || yo.goles === el.goles) return null; const { t, i } = q, gano = yo.goles > el.goles, fin = i === PARTIDOS - 1, repite = c.ganados.includes(t), antes = nivel(c.xp).n;
  c.n++; c.parcial = null; c.tot[gano ? 'v' : 'd']++; c.tot.gf += yo.goles; c.tot.gc += el.goles; c.hist.unshift({ t, i, n: q.rival.n, id: q.rival.id, gf: yo.goles, gc: el.goles, w: gano, oro: !!oro, f: fecha, s: { at: yo.atajadas || 0, ea: el.atajadas || 0, r: +repite } });          // s: atajadas de los dos y si la copa ya estaba ganada; lo lee trayectoria.js
  c.hist.length = Math.min(c.hist.length, HISTORIAL);
  const p = { gano, t, i, final: fin, repite, trofeo: false, abre: null, xp: 0, partes: [], pts: 0, antes, nivel: antes }; if (!gano) return p;
  const da = (n, x) => { if (x > 0) { p.partes.push([n, x]); p.pts += x; } };
  p.xp = Math.round((50 + 8 * t + 10 * i + 5 * Math.min(5, yo.goles - el.goles) + (fin ? 100 : 0)) * (repite ? .5 : 1)); c.xp += p.xp; p.nivel = nivel(c.xp).n;
  da(repite ? 'Victoria repetida' : 'Victoria', repite ? PUNTOS.repetido : PUNTOS.victoria); if (fin && !repite) da('Torneo ganado', PUNTOS.torneo); da('Subes de nivel', (p.nivel - antes) * PUNTOS.nivel); c.pts += p.pts;
  if (fin) { c.pos[t] = 0; p.trofeo = true; if (!repite) { c.ganados.push(t); if (t + 1 < TORNEOS.length) { p.abre = t + 1; c.t = t + 1; } } } else c.pos[t]++;
  return p;
}
export const guarda = c => JSON.stringify(c);
/** lee la carrera guardada; si está dañada o es de otra versión devuelve null en vez de romper el juego */
export function lee(txt) {
  try {
    const c = JSON.parse(txt), num = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, N = TORNEOS.length; if (!c || c.v !== VERSION || !ARQUEROS.some(a => a.id === c.yo)) return null;
    if (!CLAVES.every(k => num(c.st[k], INICIO, TOPE)) || !num(c.pts, 0, 1e5) || !num(c.xp, 0, 1e7) || !num(c.n, 0, 1e6) || !num(c.t, 0, N - 1)) return null; if (!Array.isArray(c.pos) || c.pos.length !== N || !c.pos.every(i => num(i, 0, PARTIDOS - 1)) || !Array.isArray(c.ganados)) return null;
    let n = 0; while (c.ganados.includes(n)) n++; c.ganados = Array.from({ length: Math.min(n, N) }, (_, i) => i); if (!abierto(c, c.t)) c.t = c.ganados.length;
    if (!c.tot || !['v', 'd', 'gf', 'gc'].every(k => num(c.tot[k], 0, 1e7))) return null; c.hist = Array.isArray(c.hist) ? c.hist.filter(h => h && num(h.t, 0, N - 1) && num(h.i, 0, PARTIDOS - 1) && num(h.gf, 0, 999) && num(h.gc, 0, 999) && typeof h.n === 'string').map(({ s, ...h }) => ({ ...h, n: TORNEOS[h.t].r[h.i].n, ...(s && num(s.at, 0, 999) && num(s.ea, 0, 999) && num(s.r, 0, 1) ? { s } : {}) })) : [];
    const p = c.parcial; if (p && !(typeof p.clave === 'string' && num(p.a && p.a.goles, 0, 999) && num(p.b && p.b.goles, 0, 999))) c.parcial = null; return c;
  } catch (_) { return null; }
}
