// Traductor y diccionario inglés, sin navegador.  node pruebas/idioma.mjs
import assert from 'assert';
import { crea, idioma, tr } from '../js/idioma.js';
import { TEXTOS } from '../js/ingles.js';
import { TORNEOS, ATRIBUTOS, ESTILOS, GRUPOS } from '../js/carrera.js';
import { PRODUCTOS, CATEGORIAS, RAREZAS } from '../js/catalogo.js';
import { PERSONAS } from '../js/ia.js';
import { EVENTOS } from '../js/eventos.js';
import { ARQUEROS } from '../js/rivales.js';
import { ETAPAS, LOGROS, PREMIOS, FUENTES } from '../js/trayectoria.js';
import { STATS } from '../js/cartas.js';
assert.equal(idioma, 'es'); assert.equal(tr('Jugar'), 'Jugar');
const t = crea(TEXTOS), L = TEXTOS.split('\n').filter(Boolean).map(l => l.split('|')); for (const l of L) { assert.equal(l.length, 2, l[0]); assert(l[1], l[0]); assert.equal(l[0].split(/[§¤]/).length, l[1].split('§').length, 'huecos: ' + l[0]); }
assert.equal(new Set(L.map(l => l[0])).size, L.length, 'repetidos: ' + L.map(l => l[0]).filter((k, i, a) => a.indexOf(k) !== i));
const IGUAL = /^(Amateur|Normal|Magma|Retro( 90)?|Jaguar|Halcón|Titán|Radar|Cosmos|Boreal|Eclipse|Flash|Origami|Vector|Delta|Aurora|Coral|Vapor|Atlas|Pixel|Turbo|Tractor|Metro|Tornado|Frozen Wall|Cosmic Keeper|Royal Gold)$/, sabe = s => assert(t.sabe(s) || IGUAL.test(s), 'sin traducir: ' + s);
for (const T of TORNEOS) { sabe(T.n); sabe(T.trofeo); for (const r of T.r) sabe(r.n); } for (const a of ATRIBUTOS) a.slice(1).forEach(sabe); for (const e of [...Object.values(ESTILOS), ...Object.values(PERSONAS)]) [e.n, e.lema, e.clave].forEach(sabe); GRUPOS.forEach(sabe); for (const p of PRODUCTOS) { sabe(p.nombre); sabe(p.desc); } CATEGORIAS.forEach(c => sabe(c[1])); RAREZAS.forEach(sabe);
for (const e of EVENTOS) { sabe(e.n); sabe(e.t); } for (const a of ARQUEROS) { sabe(a.estilo); sabe(a.lema); } for (const e of ETAPAS) { sabe(e[1]); sabe(e[2]); } for (const l of LOGROS) { sabe(l.n); sabe(l.d); } for (const p of PREMIOS) { sabe(p.n); sabe(p.trofeo); } FUENTES.forEach(f => sabe(f[1])); STATS.forEach(s => { sabe(s[1]); sabe(s[2]); });
for (const [a, b, ids] of [['  Jugar ', '  Play '], ['JUGAR', 'PLAY'], ['Alto', 'High'], ['Alto', 'Too high', ['toast']], ['Mete 4 goles en el evento', 'Score 4 goals in the event'], ['¡Curva de 1,3 m!', '1.3 m of curve!'], ['1.250', '1,250'], ['85 %', '85%'], ['Copa del Barrio, partido 1 de 5 contra Tachuela.', 'Street Cup, match 1 of 5 vs. Tack.'], ['Victoria +50 · Retos +180 · Evento +200', 'Win +50 · Challenges +180 · Event +200'], ['Se curvó hacia la derecha', 'It curved to the right'], ['En la Carrera: rendir más que tus cinco rivales, con 50 % de efectividad y ganar 6 de cada 10 partidos.', 'In Career: outperform your five rivals with a 50% save rate and win 6 out of 10 matches.'], ['Gana los 5 partidos de Copa del Barrio en la Carrera.', 'Win all 5 matches of the Street Cup in Career mode.'], ['En 5 tiros: tira bajo, busca los palos', 'In 5 shots: shoots low, goes for the posts'], ['Cóndor', 'Cóndor'], ['Torneo de la Plaza, 1 de 5', 'Town Square Tournament, 1 of 5'], ['Recuerda tus tiros: varía el lado, la altura y el efecto. No intentes adivinarlo: espera a ver el balón. Se precipita más que los demás.', "Remembers your shots: vary the side, height and curve. Don't try to guess: wait until you see the ball. Rushes more than the others."], ['1:58', '1:58'], ['1,46 m', '1.46 m'], ['Logro: Primera victoria', 'Achievement: First win'], ['La copia tiene: carrera de Lince: 1 torneo ganado y 7 victorias, 1.250 monedas, 0 compras. Reemplaza todo lo que hay ahora.', "The backup has: Lince's career (1 tournament won and 7 wins), 1,250 coins, 0 purchases. It replaces everything you have now."]]) assert.equal(t(a, ids), b);
console.log(L.length, 'textos. Idioma: TODO BIEN');
