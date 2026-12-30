// Entrenamientos de portero (estiradas, blocajes y reflejos): qué tiros salen, cómo se puntúa cada uno y qué se gana. Sin pantalla ni 3D: se prueba en Node (pruebas/entrenos.mjs).
import { clamp, lerp } from './mates.js';
import { nivel, costo, PUNTOS } from './carrera.js';
export const NIVELES = [['facil', 'Fácil'], ['medio', 'Medio'], ['dificil', 'Difícil']];
/** `sube`: atributos de la carrera que mejoran y cómo se llaman aquí · `manual`: el arquero no ataja solo, hay que pulsar */
export const ENTRENOS = {
  estiradas: {
    n: 'Estiradas', tiros: 12, sube: [['agi', 'Estirada'], ['col', 'Alcance']], aviso: 'Lánzate al lado del tiro',
    que: ['Doce tiros a todas las zonas del arco: bajos, medios y altos, a los dos lados. Lánzate con <b>Izquierda</b> y <b>Derecha</b>, o desliza en el campo.', 'Los balones de <b>aro dorado</b> van junto al palo y valen el doble.']
  },
  blocajes: {
    n: 'Blocajes', tiros: 12, manual: true, sube: [['ata', 'Blocaje'], ['con', 'Control']], aviso: 'Colócate y pulsa a tiempo',
    que: ['El entrenador lanza balones bajos, medios y altos y dice qué hacer: <b>Atrapar</b> (verde) o <b>Despejar</b> (naranja).', 'Ponte delante del balón y pulsa justo antes de que llegue.']
  },
  reflejos: {
    n: 'Reflejos', tiros: 14, manual: true, sube: [['ref', 'Reflejos']], aviso: 'Puede tirar cualquiera de los tres',
    que: ['Tres tiradores: no sabes cuál patea ni cuándo, y cada vez tiran más rápido.', 'Nada se ataja solo: usa <b>Atajar</b>, <b>Izquierda</b> o <b>Derecha</b>. Reaccionar antes da más puntos.']
  }
};
export const esEntreno = m => Object.hasOwn(ENTRENOS, m);
const mezcla = (L, r) => { for (let i = L.length; i-- > 1;) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
const ALTURAS = { bajo: [.16, .42], medio: [.8, 1.35], alto: [1.65, 2.2] };
/** lista de tiros de una ronda. x, y: por dónde llega al arco · v: rapidez al salir (m/s) · gesto y curva: cómo se pega · de: qué tirador · desde: metros a un lado desde donde tira · espera: segundos antes de armar el tiro · doble: vale el doble · orden: qué pide el entrenador · avisa: cuándo se sabe la orden · finta: otro tirador amaga antes */
export function serie(modo, n, r = Math.random) {
  const a = ([p, q]) => lerp(p, q, r()), de = L => L[r() * L.length | 0], N = ENTRENOS[modo].tiros, lados = mezcla(Array.from({ length: N }, (_, i) => i % 2 ? 1 : -1), r), S = [];
  if (modo === 'estiradas') { // cada zona sale dos veces y los difíciles se reparten por la ronda
    const Z = mezcla(['bajo', 'medio', 'alto'].flatMap(h => [[h, -1], [h, 1], [h, -1], [h, 1]]), r), D = new Set(mezcla(Array.from({ length: N - 2 }, (_, i) => i + 2), r).slice(0, [2, 3, 4][n]));
    Z.forEach(([h, l], i) => { const u = i / (N - 1), doble = D.has(i); S.push({ zona: h, x: l * a(doble ? [[2.6, 2.9], [2.8, 3.1], [2.95, 3.3]][n] : [[1.3, 2.2], [1.6, 2.6], [1.9, 2.9]][n]), y: a(ALTURAS[h]), v: a([[15, 17], [18, 20], [20, 22.5]][n]) + u * 1.5, gesto: de([['mano', 'mano', 'volea'], ['mano', 'volea', 'suelo'], ['volea', 'suelo', 'efecto']][n]), curva: 0, de: 0, desde: a([-3.4, 3.4]), espera: a([.3, .8]), doble }); });
  } else if (modo === 'blocajes') {
    const H = mezcla(Array.from({ length: N }, (_, i) => ['bajo', 'medio', 'alto'][i % 3]), r), O = mezcla(Array.from({ length: N }, (_, i) => i < [3, 4, 5][n] ? 'despejar' : 'atrapar'), r);
    H.forEach((h, i) => { const u = i / (N - 1), f = O[i] === 'despejar'; S.push({ zona: h, x: lados[i] * a([[0, .7], [.2, 1.1], [.4, 1.6]][n]), y: a(ALTURAS[h]), v: (f ? a([[16, 18], [19, 21], [22, 24]][n]) : a([[12, 13], [13.5, 16], [16, 19]][n])) + u, gesto: h === 'bajo' ? 'raso' : 'mano', curva: 0, de: 0, desde: a([-1.2, 1.2].map(q => q * (n + 1))), espera: a([.4, .9]), orden: O[i], avisa: ['antes', 'arma', 'sale'][n] }); });
  } else {
    let ant = -1; for (let i = 0; i < N; i++) { let k; do k = r() * 3 | 0; while (k === ant && r() < .6); ant = k; const u = i / (N - 1), h = de(['bajo', 'medio', 'alto']), g = de([['mano', 'raso', 'mano'], ['mano', 'raso', 'contra', 'efecto'], ['contra', 'raso', 'efecto', 'volea', 'contra']][n]); S.push({ zona: h, x: lados[i] * a([[.2, 1.5 + .5 * u], [.4, 1.8 + .6 * u], [.6, 2.1 + .7 * u]][n]), y: g === 'raso' ? .2 : a(ALTURAS[h]), v: [13, 16, 19][n] + r() * 1.5 + u * [3.5, 4.5, 5.5][n], gesto: g, curva: g === 'efecto' ? (r() < .5 ? -1 : 1) * a([.4, .9]) : 0, de: k, desde: 0, espera: a([[.7, 1.8], [.4, 1.7], [.2, 1.5]][n]) * (1 - .3 * u), finta: r() < [0, .3, .5][n] ? (k + 1 + (r() * 2 | 0)) % 3 : null }); }
  }
  return S;
}
// ---------- puntos ----------
export const PUNTOS_TIRO = 100, RACHA = 10, TOPE_RACHA = 50;
/** nota 0..1 de un tiro y qué decir. `como`: 'atrapa' | 'despeje' | 'gol' · `accion`: 'atrapar' | 'despejar' | null si no hizo nada · `reac`: segundos desde que salió el balón hasta que se movió · `falta`: segundos que le quedaban al balón al pulsar */
export function califica(modo, t, { como, accion, reac, falta }) {
  if (como === 'gol') return { q: 0, txt: 'Gol' }; const cogio = como === 'atrapa';
  if (modo === 'estiradas') return cogio ? { q: 1, txt: '¡Atrapada!' } : { q: .8, txt: '¡Desviada!' };
  if (modo === 'blocajes') {
    if (!accion) return { q: .2, txt: 'Te dio en el cuerpo: usa las manos' }; if (cogio !== (t.orden === 'atrapar')) return { q: .4, txt: cogio ? 'La atrapaste: había que despejar' : 'Se te escapó: había que atrapar' };
    const u = falta == null ? .5 : 1 - clamp((Math.abs(falta - .28) - .1) / .3, 0, 1); return { q: .7 + .3 * u, txt: `${cogio ? '¡Blocaje' : '¡Despeje'} ${u > .8 ? 'perfecto' : 'bueno'}!` };
  }
  if (!accion || reac == null) return { q: .3, txt: 'Te dio: reacciona tú' }; if (reac <= .06) return { q: .5, txt: 'Te adelantaste y acertaste' };
  return { q: .6 + .4 * clamp((.62 - reac) / .34, 0, 1), txt: `¡${cogio ? 'Atrapada' : 'Desviada'}! ${reac.toFixed(2).replace('.', ',')} s` };
}
/** rendimiento 0..100 de lo jugado. La racha da puntos, pero no cuenta aquí */
export const rendimiento = H => { const p = H.reduce((s, h) => s + h.peso, 0); return p ? Math.round(H.reduce((s, h) => s + h.q * h.peso, 0) / p * 100) : 0; };
export const estrellas = v => v >= 85 ? 3 : v >= 65 ? 2 : v >= 40 ? 1 : 0;
// ---------- premios ----------
/** Experiencia y avance de una ronda perfecta, y hasta qué valor puede subir un atributo entrenando en cada nivel. Un punto de atributo pide 100 de avance por lo que cuesta en la carrera (`costo`) */
export const PREMIO = { xp: [15, 25, 40], avance: [100, 160, 220], techo: [50, 75, 100] };
export const necesita = v => 100 * costo(v);
const avance = (c, k) => { const x = c.ent && c.ent[k]; return Number.isFinite(x) && x >= 0 ? Math.min(x, necesita(c.st[k]) - 1) : 0; };
/** suma a la carrera `c` lo ganado en una ronda. Lo que no llega a un punto entero se guarda para la siguiente */
export function premia(c, modo, n, rend) {
  const u = clamp(rend, 0, 100) / 100, S = ENTRENOS[modo].sube, antes = nivel(c.xp).n, xp = Math.round(PREMIO.xp[n] * u), techo = PREMIO.techo[n], da = Math.round(PREMIO.avance[n] * u * (S.length === 1 ? 1.5 : 1)); c.xp += xp; const ahora = nivel(c.xp).n, pts = (ahora - antes) * PUNTOS.nivel; c.pts += pts; c.ent = { ...c.ent };
  const sube = S.map(([k, nom]) => { const de = c.st[k]; let v = de, a = avance(c, k); if (v < techo) { a += da; while (v < techo && a >= necesita(v)) { a -= necesita(v); v++; } if (v >= techo) a = 0; } c.st[k] = v; c.ent[k] = a; return { k, n: nom, de, a: v, pct: v >= 100 ? 100 : Math.floor(a / necesita(v) * 100), techo: v >= techo }; });
  return { xp, pts, antes, nivel: ahora, sube };
}
// ---------- marcas ----------
const VACIA = () => ({ pts: 0, rend: 0 });
export function marcas(modo, store) { try { const o = JSON.parse(store.get('reto-' + modo) || '[]'), n = x => Number.isFinite(x) && x >= 0 ? x : 0; return NIVELES.map((_, i) => { const q = Array.isArray(o) && o[i] || {}; return { pts: n(q.pts), rend: Math.min(100, n(q.rend)) }; }); } catch (_) { return NIVELES.map(VACIA); } }
/** guarda la marca del nivel si se superó. Devuelve { marca, record } */
export function anota(modo, n, pts, rend, store) { const M = marcas(modo, store), a = M[n], record = pts > a.pts; M[n] = { pts: Math.max(a.pts, pts), rend: Math.max(a.rend, rend) }; store.set('reto-' + modo, JSON.stringify(M)); return { marca: M[n], record }; }
