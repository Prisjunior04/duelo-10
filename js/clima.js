// Clima del partido: decide el tiempo que hace, mueve las rachas de viento y los rayos, y reparte sus efectos. La física los lee de AMB (fisica.js), igual para los dos arqueros; el dibujo, de RX.F.
import { V, clamp, rnd } from './mates.js';
import { AMB } from './fisica.js';
/** agua: césped y guantes mojados · nubes: cuánto tapan el sol · aire: viento lateral (m/s) · bajo: sol bajo y de frente · rayos */
export const CLIMAS = {
  despejado: { n: 'Despejado' },
  sol: { n: 'Sol de frente', bajo: 1, di: 'Sol de frente: sombras largas hacia ti' },
  noche: { n: 'Noche', noche: 1, di: 'Noche: se juega con los focos' },
  viento: { n: 'Viento', aire: 6.6, nubes: .25, di: 'Viento: apunta un poco en contra' },
  lluvia: { n: 'Lluvia', agua: 1, nubes: .85, di: 'Lluvia: el balón corre más y bota menos' },
  tormenta: { n: 'Tormenta', agua: 1, nubes: 1, aire: 4.4, rayos: 1, di: 'Tormenta: balón rápido y viento cruzado' }
};
const IDS = Object.keys(CLIMAS), DIA = V.norm([.50, .70, .42]), BAJO = V.norm([.40, .44, -.80]), FOCOS = V.norm([-.44, .80, .40]), SECO = { roce: 1, bote: 1, agarre: .42, guante: 1, pisa: 1 }, MOJADO = { roce: .62, bote: .84, agarre: .22, guante: .93, pisa: .68 };
const mezcla = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
export const alAzar = () => IDS[Math.random() * IDS.length | 0];
/** el tiempo de un partido de copa sale de su sitio en ella: al volver a un partido guardado es el mismo. Las finales son siempre de noche; el primero de la carrera, despejado */
export function dePartido(p) {
  if (p.modo === 'carrera') { const { t, i } = p; if (!t && !i) return 'despejado'; return p.ronda === 2 ? ['noche', 'lluvia', 'viento', 'tormenta'][t % 4] : ['despejado', 'viento', 'lluvia', 'sol', 'noche', 'tormenta'][(t * 5 + i) % 6]; }
  if (p.modo === 'torneo') { const h = mezcla(p.copa || 0); return p.ronda === 2 ? ['noche', 'lluvia', 'viento', 'tormenta'][h % 4] : ['despejado', 'viento', 'lluvia', 'sol', 'noche', 'tormenta'][(h + p.ronda * 2 + 1) % 6]; }
  return CLIMAS[p.clima] ? p.clima : 'despejado';
}
export class Clima {
  constructor(RX) { this.RX = RX; this.calma = matchMedia('(prefers-reduced-motion:reduce)'); this.id = 'despejado'; this.c = CLIMAS.despejado; this.base = this.fase = 0; this.rayo = 0; this.sube = 0; this.falta = 9; this.trueno = null; RX.F.clima = new Float32Array(4); RX.F.tl = 0; }
  /** pone el tiempo de un partido, o el de los menús si no hay `id`. `clave` fija hacia dónde sopla. Hay que llamarla antes de colocar el campo: las sombras dependen de dónde está la luz */
  pon(id, clave = '', noche = 0) {
    const F = this.RX.F, c = this.c = CLIMAS[id] || CLIMAS.despejado, h = mezcla(clave); this.id = CLIMAS[id] ? id : 'despejado'; F.noche = noche || c.noche ? 1 : 0; Object.assign(AMB, c.agua ? MOJADO : SECO); this.base = (c.aire || 0) * (h & 1 ? 1 : -1) * (.85 + (h >> 3 & 7) / 7 * .3); this.fase = h % 628 / 100; AMB.viento = this.base; this.rayo = this.sube = 0; this.falta = rnd(5, 9); F.viento = this.base;
    F.clima[0] = c.nubes || 0; F.clima[1] = c.agua || 0; F.clima[2] = F.noche ? 0 : c.bajo || 0; F.clima[3] = 0; const S = !id ? DIA : F.noche ? FOCOS : c.bajo ? BAJO : DIA, R = this.RX.SOL; for (let i = 0; i < 3; i++) R[i] = S[i]; F.frame = (F.frame || 0) + 1;
  }
  /** `t`: tiempo de juego, para que las rachas no dependan de los fotogramas · `v`: velocidad a la que se ve el partido (cámara lenta) */
  paso(dt, t, v = 1) {
    const F = this.RX.F; F.tl += dt * v; if (this.base) { AMB.viento = this.base * (.86 + .16 * Math.sin(t * .37 + this.fase) + .10 * Math.sin(t * .91 + this.fase * 2.3)); F.viento = AMB.viento; }
    if (!this.c.rayos) return; if ((this.falta -= dt) < 0) { this.falta = rnd(8, 16); this.sube = .07; F.rayoA = (Math.random() < .5 ? -1 : 1) * rnd(2.15, 2.85); this.trueno = { en: rnd(.7, 2.2), v: rnd(.6, 1) }; }          // un solo destello suave cada vez: nunca parpadea
    if (this.sube > 0) { this.sube -= dt; this.rayo = Math.min(1, this.rayo + dt / .07); } else this.rayo *= Math.exp(-4.2 * dt); F.clima[3] = this.rayo * (this.calma.matches ? .2 : 1);
  }
  /** el trueno que toca sonar ahora, si acaba de caer un rayo */
  truena() { const q = this.trueno; this.trueno = null; return q; }
  get agua() { return this.c.agua || 0; } get aire() { return clamp(Math.abs(AMB.viento) / 6, 0, 1.2); }
  get kmh() { return Math.round(Math.abs(AMB.viento) * 3.6); }
  /** gotas o, si solo hay viento, hojas sueltas */
  dibuja(nivel) { const c = this.c, L = [380, 760, 1200]; if (c.agua) this.RX.lluvia(L[nivel], AMB.viento, 0, this.RX.F.noche ? .50 : .62); else if (c.aire) this.RX.lluvia(34, AMB.viento, 1, .9); }
}
