// Premios, reputación, logros y guardado de la trayectoria sin navegador.  node pruebas/trayectoria.mjs
import assert from 'node:assert/strict';
import * as K from '../js/carrera.js';
import * as T from '../js/torneo.js';
import * as Y from '../js/trayectoria.js';
const L = (o = {}) => ({ goles: 0, atajadas: 0, palos: 0, tiros: 0, vmax: 0, mejor: 0, vpar: 0, ...o });
/** juega el partido pendiente de la carrera */
function juega(c, s, gano, at, ea, gc = 1) {
  const q = K.actual(c), yo = L(gano ? { goles: q.rival.meta, atajadas: at, mejor: Math.min(at, 4), vpar: 90 } : { goles: 0, atajadas: at }), el = L({ goles: gano ? gc : q.rival.meta, atajadas: ea }), p = K.registra(c, q.clave, { yo, el }); assert(p); const f = Y.partidoCarrera(s, c, p, q.clave, { yo, el }, 1e12 + c.n);
  assert.equal(Y.partidoCarrera(s, c, p, q.clave, { yo, el }), null); return f;          // el mismo partido no se anota dos veces
}
const nueva = () => { const c = K.nueva('condor'); c.id = 'prueba'; const s = Y.nueva(); Y.enlaza(s, c); return [c, s]; }, mios = f => f.comp.pr.filter(x => x.yo).map(x => x.id);
// de cero: nada desbloqueado
{ const [, s] = nueva(); assert.equal(Y.reputacion(s), 0); assert.equal(Y.etapa(s).n, 'Promesa'); assert(Y.trofeos(s).every(t => !t.L.length)); assert.equal(Y.trofeos(s).length, 23); assert(Y.premios(s).every(p => !p.L.length)); assert(Y.logros(s).every(l => !l.si)); assert.equal(Y.temporadas(s).length, 0); }
// copa redonda: los cuatro premios, un trofeo, una temporada
{ const [c, s] = nueva(); let f; for (let i = 0; i < 5; i++) { f = juega(c, s, true, 5, 2, 1); if (i < 4) assert.equal(f.comp, null); assert(f.mas > 0); } assert.deepEqual(mios(f), ['mejor', 'atajadas', 'efectividad', 'revelacion']); assert.match(f.comp.pr[1].d, /25 atajadas en 5/); assert.match(f.comp.pr[2].d, /83 %, 25 de 30/);
  assert.equal(Y.trofeos(s).filter(t => t.L.length).length, 1); assert.equal(Y.trofeos(s)[0].L[0].gf, 17); assert.equal(Y.temporadas(s)[0].pj, 5); assert(Y.logros(s).find(l => l.id === 'pleno').si); assert(Y.premios(s).every(p => p.L.length === 1));
  // repetir la copa: queda en el historial, pero no da más fama por victorias, título ni los mismos premios
  const r0 = Y.reputacion(s); K.elige(c, 0); for (let i = 0; i < 5; i++) f = juega(c, s, true, 5, 2, 1); assert.equal(Y.reputacion(s), r0); assert.equal(Y.trofeos(s)[0].L.length, 2); assert(!mios(f).includes('revelacion'));
  // 200 repeticiones más tampoco
  for (let k = 0; k < 40; k++) { K.elige(c, 0); for (let i = 0; i < 5; i++) juega(c, s, true, 5, 2, 0); } assert.equal(Y.reputacion(s), r0); assert.deepEqual(Y.lee(Y.guarda(s)), s); }
// ganar sin atajar: hay trofeo, pero ningún premio de atajadas ni de mejor arquero; los gana quien los merece o nadie
{ const [c, s] = nueva(); let f; for (let i = 0; i < 5; i++) f = juega(c, s, true, 0, 6, 2); assert.deepEqual(mios(f), ['revelacion']); assert.equal(f.comp.pr[0].n, ''); assert.equal(f.comp.pr[1].n, ''); assert(f.comp.pr[2].n && !f.comp.pr[2].yo); assert.equal(Y.trofeos(s)[0].L.length, 1); }
// perder muchas veces atajando mucho no regala premios: cuentan todos los intentos
{ const [c, s] = nueva(); let f; for (let k = 0; k < 6; k++) juega(c, s, false, 4, 0); for (let i = 0; i < 5; i++) f = juega(c, s, true, 4, 3, 1); assert(!mios(f).includes('mejor')); assert(!mios(f).includes('revelacion')); assert.equal(f.comp.pr[3].n, K.TORNEOS[0].r[0].n); assert.equal(f.comp.pj, 11); assert.equal(Y.reputacion(s) > 0, true); }
// perder nunca da reputación ni deja números negativos ni quita una etapa
{ const [c, s] = nueva(); for (let k = 0; k < 50; k++) juega(c, s, false, 9, 0); assert.equal(Y.reputacion(s), 0); for (let t = 0; t < 2; t++) for (let i = 0; i < 5; i++) juega(c, s, true, 5, 2); const e = Y.etapa(s); assert(e.i > 0); for (let k = 0; k < 200; k++) juega(c, s, false, 9, 0); assert.equal(Y.etapa(s).i, e.i); assert.equal(Y.reputacion(s), e.de); }
// la carrera entera: de promesa a leyenda, pasando por todas las etapas
{ const [c, s] = nueva(), v = new Set([0]); for (let t = 0; t < 20; t++) { for (let i = 0; i < 5; i++) { const f = juega(c, s, true, 3, 3, 1); v.add(f.etapa.i); } console.log(String(t + 1).padStart(2), K.TORNEOS[t].n.padEnd(26), Y.reputacion(s), Y.etapa(s).n); } assert.equal(v.size, Y.ETAPAS.length); assert.equal(Y.etapa(s).n, 'Leyenda del fútbol'); assert(Y.logros(s).find(l => l.id === 'todo').si); console.log(Y.fuentes(s)); }
// una carrera de antes del museo: trofeos y reputación, sin premios inventados, y una sola vez
{ const c = K.nueva('lince'); c.id = 'vieja'; for (let i = 0; i < 12; i++) K.registra(c, K.actual(c).clave, { yo: L({ goles: 5 }), el: L() }); c.hist.forEach(h => delete h.s); const s = Y.nueva(); assert(Y.enlaza(s, c)); assert(!Y.enlaza(s, c)); assert.equal(Y.trofeos(s).filter(t => t.L.length).length, 2); assert(s.c.comp.every(q => q.previa && !q.pr.length && q.at === null && q.gf === 25)); assert(Y.reputacion(s) > 0); assert.equal(s.c.tot.pj, 12); assert.deepEqual(Y.lee(Y.guarda(s)), s);
  let f; for (let i = 0; i < 3; i++) f = juega(c, s, true, 5, 1); assert.equal(f.comp.t, 2); assert.equal(f.comp.pr.length, 0); assert.equal(f.comp.pj, 5);          // a medias: sin todos los datos no se reparte nada
  // reiniciar la carrera se lleva lo suyo y deja lo del Torneo
  s.t.r.cam = 55; Y.olvida(s); assert.equal(Y.reputacion(s), 55); assert.equal(Y.temporadas(s).length, 0); const d = K.nueva('lince'); d.id = 'otra'; Y.enlaza(s, d); assert.equal(s.idc, 'otra'); assert.equal(Y.reputacion(s), 55); }
// modo Torneo: premios del cuadro real, para quien los gana de verdad
{ let r = 9; const azar = () => (r = r * 16807 % 2147483647) / 2147483647, s = Y.nueva(); let otros = 0, suyos = 0;
  const torneo = (nivel, at, ea, gana = 3) => { const t = T.nuevo({ yo: 'condor', regla: 'goles', dur: 120, nivel }, azar); t.id = 'x' + r; let f, k = 0; while (t.estado === 'curso') { const w = k++ < gana, ro = t.ronda, yo = L({ goles: w ? 5 : 2, atajadas: at }), el = L({ goles: w ? 1 : 5, atajadas: ea }); T.registra(t, { yo, el }, azar); f = Y.partidoTorneo(s, t, ro, { yo, el }); assert.equal(Y.partidoTorneo(s, t, ro, { yo, el }), null); } return [t, f]; };
  let [t, f] = torneo('dificil', 12, 2); assert.equal(f.comp.res, 'campeon'); assert.deepEqual(mios(f).slice(0, 3), ['mejor', 'atajadas', 'efectividad']); assert(Y.trofeos(s)[22].L.length === 1 && !Y.trofeos(s)[21].L.length); assert(Y.logros(s).find(l => l.id === 'grande').si);
  const mas = [f.mas]; for (let i = 0; i < 5; i++) { const a = Y.reputacion(s); torneo('dificil', 12, 2); mas.push(Y.reputacion(s) - a); } assert(mas.every((x, i) => i < 2 || x < mas[i - 1]), String(mas)); console.log('reputación de cada título repetido en difícil', mas);
  for (let i = 0; i < 60; i++) { [t, f] = torneo('normal', 1, 5, i % 3); assert.notEqual(f.comp.res, 'campeon'); const tb = T.tabla(t), a = f.comp.pr.find(x => x.id === 'atajadas'); if (a.n) assert.equal(tb.find(q => q.id === a.q).atajadas, Math.max(...tb.map(q => q.atajadas))); for (const x of f.comp.pr) x.yo ? (assert(x.id === 'revelacion' && i % 3 === 2, x.id), suyos++) : x.n && otros++; } assert(suyos <= 20); assert(otros > 100); assert.deepEqual(Y.lee(Y.guarda(s)), s); }
// los requisitos exactos
{ const q = (o) => ({ yo: false, n: 'x', id: 'titan', pj: 3, pg: 2, at: 6, gc: 6, nivel: 300, ...o }), y = o => q({ yo: true, n: 'yo', id: 'condor', ...o }), gana = (a, id) => Y.reparte('torneo', a).find(x => x.id === id); assert(gana([y({ at: 8, gc: 8 }), q()], 'mejor').yo); assert.equal(gana([y({ at: 7, gc: 8 }), q({ at: 5 })], 'mejor').n, ''); assert(!gana([y({ at: 5, gc: 1 }), q({ at: 5 })], 'atajadas').n); assert(!gana([y({ at: 7, gc: 0 }), q()], 'efectividad').yo); assert(gana([y({ at: 8, gc: 0 }), q()], 'efectividad').yo); }
// guardados dañados
for (const x of ['', 'x', 'null', '{}', '{"v":1}', '{"v":9}', '[]']) assert.equal(Y.lee(x), null); { const s = Y.nueva(); s.c.comp.push({ id: 'c:1', res: 'campeon', yo: 'nadie', pr: [] }, null, { id: 'c:2', t: 99 }); s.logros.x = null; s.t.tot.at = -4; const l = Y.lee(Y.guarda(s)); assert.equal(l.c.comp.length, 0); assert.equal(l.t.tot.at, 0); assert(Y.trofeos(l)); }
console.log('TODO BIEN');
