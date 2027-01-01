// Los arqueros: nombre, uniforme y estilo. Los atributos (0-100, 75 = medio) cambian de verdad el juego de quien los use, humano o máquina.
import { NIVEL, PERSONAS, viste } from './ia.js';
import { clamp, lerp } from './mates.js';
/** `f`: archivos de assets; `c`: color del uniforme y de contraste para la interfaz; `pelo`: color en lineal; `tiros`: gesto -> frecuencia cuando lo maneja la máquina; `per`: su personalidad (PERSONAS, ia.js) y `lado`: su lado favorito, 1 = la derecha del jugador */
export const ARQUEROS = [
  { id: 'condor', f: 'arquero_a', n: 'Cóndor', nombre: 'Mateo Rivas', estilo: 'Completo', lema: 'Sin puntos débiles', c: ['#14c49c', '#064a52'], pelo: [.060, .034, .020], pot: 75, pre: 75, rea: 75, efe: 75, per: 'impredecible', lado: 1, tiros: { mano: 2, efecto: 2, raso: 2, volea: 2, suelo: 2 } },
  { id: 'jaguar', f: 'arquero_b', n: 'Jaguar', nombre: 'Dairo Mina', estilo: 'Potencia', lema: 'Volea seca y arriba', c: ['#fa6824', '#60102c'], pelo: [.012, .009, .008], pot: 88, pre: 66, rea: 78, efe: 68, per: 'alto', lado: -1, tiros: { mano: 2, efecto: 1, raso: 1, volea: 5, suelo: 3 } },
  { id: 'bufalo', f: 'arquero_bufalo', n: 'Búfalo', nombre: 'Bruno Krause', estilo: 'Potencia', lema: 'El disparo más fuerte del torneo', c: ['#7036ba', '#221242'], pelo: [.019, .009, .006], pot: 97, pre: 64, rea: 70, efe: 66, per: 'agresivo', lado: 1, tiros: { mano: 2, efecto: 1, raso: 1, volea: 4, suelo: 6 } },
  { id: 'halcon', f: 'arquero_halcon', n: 'Halcón', nombre: 'Luca Ferri', estilo: 'Precisión', lema: 'Siempre junto al palo', c: ['#eef0f4', '#b01422'], pelo: [.24, .13, .045], pot: 72, pre: 96, rea: 72, efe: 62, per: 'preciso', lado: -1, tiros: { mano: 5, efecto: 1, raso: 5, volea: 1, suelo: 2 } },
  { id: 'lince', f: 'arquero_lince', n: 'Lince', nombre: 'Elías Navarro', estilo: 'Reacción', lema: 'Ataja y contraataca al instante', c: ['#fcd41c', '#1c1c22'], pelo: [.011, .008, .006], pot: 66, pre: 72, rea: 97, efe: 66, per: 'defensivo', lado: 1, tiros: { mano: 4, efecto: 2, raso: 4, volea: 1, suelo: 1 } },
  { id: 'cobra', f: 'arquero_cobra', n: 'Cobra', nombre: 'Iker Salas', estilo: 'Efecto', lema: 'La pelota se le dobla a ras del suelo', c: ['#ec287a', '#3a0a3a'], pelo: [.070, .026, .010], pot: 68, pre: 74, rea: 66, efe: 95, per: 'bajo', lado: -1, tiros: { mano: 1, efecto: 7, raso: 1, volea: 1, suelo: 3 } },
  { id: 'ciclon', f: 'arquero_ciclon', n: 'Ciclón', nombre: 'Tomás Prado', estilo: 'Efecto', lema: 'Comba y velocidad', c: ['#1868f2', '#081852'], pelo: [.009, .007, .006], pot: 78, pre: 66, rea: 76, efe: 88, per: 'agresivo', lado: -1, tiros: { mano: 1, efecto: 4, raso: 1, volea: 3, suelo: 4 } },
  { id: 'titan', f: 'arquero_titan', n: 'Titán', nombre: 'Kofi Mensah', estilo: 'Completo', lema: 'El campeón vigente', c: ['#c02430', '#1a1b20'], pelo: [.008, .006, .006], pot: 85, pre: 81, rea: 83, efe: 75, per: 'defensivo', lado: -1, tiros: { mano: 2, efecto: 2, raso: 3, volea: 3, suelo: 3 } },
  { id: 'lobo', f: 'arquero_lobo', n: 'Lobo', nombre: 'Nils Varden', estilo: 'Reacción', lema: 'Huele el tiro antes de que salga', c: ['#78ccf0', '#0e1e3c'], pelo: [.025, .012, .008], pot: 72, pre: 82, rea: 81, efe: 66, per: 'preciso', lado: 1, tiros: { mano: 4, efecto: 1, raso: 4, volea: 2, suelo: 2 } },
  { id: 'guepardo', f: 'arquero_guepardo', n: 'Guepardo', nombre: 'Seydou Barka', estilo: 'Potencia', lema: 'Se estira y ya está al otro lado', c: ['#7cc61e', '#102c22'], pelo: [.002, .001, .001], pot: 86, pre: 68, rea: 84, efe: 64, per: 'alto', lado: 1, tiros: { mano: 2, efecto: 1, raso: 1, volea: 4, suelo: 3 } },
  { id: 'dragon', f: 'arquero_dragon', n: 'Dragón', nombre: 'Ren Takamori', estilo: 'Precisión', lema: 'Cada tiro, al milímetro', c: ['#ce1c28', '#420612'], pelo: [.002, .002, .002], pot: 70, pre: 90, rea: 80, efe: 72, per: 'preciso', lado: -1, tiros: { mano: 3, efecto: 2, raso: 4, volea: 2, suelo: 2 } },
  { id: 'alce', f: 'arquero_alce', n: 'Alce', nombre: 'Viktor Drumev', estilo: 'Completo', lema: 'Un muro con muchos partidos encima', c: ['#8490a4', '#262b36'], pelo: [.139, .117, .101], pot: 82, pre: 78, rea: 70, efe: 66, per: 'defensivo', lado: 1, tiros: { mano: 3, efecto: 1, raso: 3, volea: 2, suelo: 3 } },
  { id: 'bisonte', f: 'arquero_bisonte', n: 'Bisonte', nombre: 'Samuel Okandu', estilo: 'Potencia', lema: 'Si arranca, no hay quien lo frene', c: ['#de9e24', '#3e200e'], pelo: [.009, .007, .007], pot: 94, pre: 66, rea: 72, efe: 62, per: 'agresivo', lado: -1, tiros: { mano: 1, efecto: 1, raso: 2, volea: 4, suelo: 5 } },
  { id: 'grulla', f: 'arquero_grulla', n: 'Grulla', nombre: 'Anan Preeda', estilo: 'Efecto', lema: 'Curvas suaves que engañan a cualquiera', c: ['#0a845c', '#042c28'], pelo: [.045, .038, .036], pot: 66, pre: 80, rea: 70, efe: 90, per: 'bajo', lado: 1, tiros: { mano: 2, efecto: 5, raso: 2, volea: 1, suelo: 2 } },
  { id: 'buho', f: 'arquero_buho', n: 'Búho', nombre: 'Ondrej Malinar', estilo: 'Reacción', lema: 'No se le escapa ningún detalle', c: ['#2c307a', '#ff9c7e'], pelo: [.311, .074, .013], pot: 68, pre: 74, rea: 86, efe: 72, per: 'impredecible', lado: -1, tiros: { mano: 3, efecto: 3, raso: 2, volea: 2, suelo: 2 } }
];
export const arquero = id => ARQUEROS.find(a => a.id === id) || ARQUEROS[0];
export const persona = a => PERSONAS[a.per];
export const ATRIBUTOS = [['pot', 'Potencia'], ['pre', 'Precisión'], ['rea', 'Reacción'], ['efe', 'Efecto']];
const s = v => (v - 75) / 25;
/** cuerpo y golpeo: igual para el jugador y para la máquina */
export const fisico = a => ({ fuerza: 1 + .07 * s(a.pot), giro: 1 + .35 * s(a.efe), agil: 1 + .09 * s(a.rea) });
/** lo que en una persona depende del arquero elegido; con Cóndor queda como siempre */
export const manos = a => ({ err: .8 * (1 - .35 * s(a.pre)), skill: 1.08 + .08 * s(a.rea) });
/** cabeza de la máquina: `d` va de 0 (fácil) a 2 (difícil) y un poco más en las finales. Solo cambia reflejos, puntería y costumbres: nunca recibe la mira del jugador */
export function perfil(a, d) {
  const N = [NIVEL.facil, NIVEL.normal, NIVEL.dificil], i = Math.min(1, Math.floor(d)), u = d - i, m = k => lerp(N[i][k], N[i + 1][k], u), v = k => N[i][k].map((x, j) => lerp(x, N[i + 1][k][j], u)), r = s(a.rea), p = s(a.pre), f = s(a.pot);
  return viste({ mu: Math.max(.15, m('mu') * (1 - .26 * r)), noise: Math.max(.08, m('noise') * (1 - .22 * r)), vel: m('vel'), apr: m('apr'), skill: m('skill') * (1 + .07 * r), err: Math.max(.45, m('err') * (1 - .40 * p)), miss: clamp(m('miss') * (1 - .55 * p), .01, .3), pow: v('pow').map(x => clamp(x + .13 * f, .15, .96)), wait: v('wait').map(x => Math.max(.3, x * (1 - .25 * r))), tiros: a.tiros, prisa: clamp(.28 + .24 * r, .08, .6), esquina: [clamp(.9 + 1.0 * p, .5, 2.1), 3.35 - .05 * p] }, a.per, {}, a.lado);
}
/** fuerza global para simular los partidos que no se juegan */
export const nivelDe = a => a.pot + a.pre + a.rea + a.efe;
