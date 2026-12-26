// Reglas de la carrera sin navegador: mejoras, premios, desbloqueos y guardado.  node pruebas/carrera.mjs
import assert from 'node:assert/strict';
import * as K from '../js/carrera.js';
const gana = c => K.registra(c, K.actual(c).clave, { yo: { goles: K.actual(c).rival.meta }, el: { goles: 1 } }), pierde = c => K.registra(c, K.actual(c).clave, { yo: { goles: 0 }, el: { goles: 3 } });
let c = K.nueva('condor'); assert.equal(K.CLAVES.length, 10); assert(K.CLAVES.every(k => c.st[k] === 20)); assert.equal(c.pts, 0);
// cada atributo cambia algo propio y siempre en el sentido que promete
{ const b = K.cuerpo(c.st), campos = {}; for (const k of K.CLAVES) { const m = K.cuerpo({ ...c.st, [k]: 60 }); campos[k] = Object.keys(b).filter(q => m[q] !== b[q]); assert(campos[k].length, k); } const dueño = {}; for (const k in campos) for (const q of campos[k]) if (q !== 'llevo') { assert(!dueño[q], `${q} lo cambian ${dueño[q]} y ${k}`); dueño[q] = k; } console.log(campos); }
// primera victoria: 3 puntos, una sola vez
{ const cl = K.actual(c).clave, m = { yo: { goles: 3 }, el: { goles: 1 } }, p = K.registra(c, cl, m); assert.equal(p.pts, 3); assert.equal(c.pts, 3); assert(p.xp > 0); assert.equal(K.registra(c, cl, m), null); assert.equal(c.pts, 3); assert.equal(c.pos[0], 1); }
// gastar: lo mostrado y lo cobrado coinciden, sin cobrar dos veces ni pasar de 100
{ assert(K.mejora(c, 'pot', 20)); assert.equal(c.st.pot, 22); assert.equal(c.pts, 2); assert.equal(K.mejora(c, 'pot', 20), null); assert.equal(c.pts, 2); K.mejora(c, 'pre', 20); K.mejora(c, 'ref', 20); assert.equal(c.pts, 0); assert.equal(K.mejora(c, 'ata', 20), null); assert.equal(K.mejora(c, 'nada', undefined), null); }
{ const d = K.nueva('lince'); d.pts = 9999; let ant = 0; while (d.st.efe < 100) { const p = K.costo(d.st.efe); assert(p >= ant); ant = p; K.mejora(d, 'efe', d.st.efe); } assert.equal(d.st.efe, 100); const p = d.pts; assert.equal(K.mejora(d, 'efe', 100), null); assert.equal(d.pts, p); console.log('puntos para llevar un atributo de 20 a 100:', 9999 - p); }
// perder no quita nada
{ const st = { ...c.st }, i = c.pos[0]; assert.equal(pierde(c).pts, 0); assert.deepEqual(c.st, st); assert.equal(c.pos[0], i); assert.equal(c.tot.d, 1); }
// torneo completo: trofeo, 5 puntos y siguiente torneo
assert(!K.abierto(c, 1)); assert(!K.elige(c, 1)); gana(c); gana(c); gana(c); { const f = gana(c); assert(f.trofeo); assert.equal(f.abre, 1); assert.equal(f.partes.find(p => p[0] === 'Torneo ganado')[1], 5); } assert(K.abierto(c, 1)); assert(!K.abierto(c, 2)); assert.equal(c.t, 1); assert.equal(c.pos[1], 0);
assert.deepEqual(K.lee(K.guarda(c)), c); for (const x of ['', 'null', '{}', '{"v":1}', K.guarda({ ...c, pts: -1 }), K.guarda({ ...c, st: { ...c.st, pot: 101 } })]) assert.equal(K.lee(x), null);
K.elige(c, 0); { const p = gana(c); assert(p.repite); assert.equal(p.partes[0][1], 1); } K.elige(c, 1);
// los veinte torneos
const estilos = new Set(), nombres = new Set(); assert(K.TORNEOS.length >= 20);
for (const T of K.TORNEOS) { assert.equal(T.r.length, 5); for (const r of T.r) { estilos.add(r.estilo); assert(!nombres.has(r.n), r.n); nombres.add(r.n); } assert.equal(new Set(T.r.map(r => r.estilo)).size, 5); for (const yo of ['condor', 'titan', 'cobra', 'jaguar']) { const L = [0, 1, 2, 3, 4].map(i => K.rival(T.i, i, yo)); assert.equal(new Set([yo, ...L.map(r => r.id)]).size, 6); assert(L.every((r, i) => !i || r.media > L[i - 1].media), T.n + ' ' + L.map(r => r.media)); } }
while (c.ganados.length < 20) gana(c); assert.equal(c.ganados.length, 20); assert.deepEqual(K.lee(K.guarda(c)), c); console.log('rivales', nombres.size, 'estilos', estilos.size, 'puntos totales de la carrera', c.pts, 'nivel', K.nivel(c.xp).n);
for (const T of K.TORNEOS) console.log(String(T.i + 1).padStart(2), T.n.padEnd(26), [0, 1, 2, 3, 4].map(i => { const r = K.rival(T.i, i, 'condor'); return `${r.media} ${r.difN}`; }).join(' · '));
