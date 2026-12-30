// Reglas de los entrenamientos de portero: tiros, puntos, premios y marcas. Sin navegador.  node pruebas/entrenos.mjs
import assert from 'node:assert/strict';
import { ENTRENOS, NIVELES, serie, califica, rendimiento, estrellas, premia, necesita, marcas, anota, esEntreno, PREMIO } from '../js/entrenos.js';
import { nueva, guarda, lee, nivel } from '../js/carrera.js';
const caja = () => { const m = new Map(); return { get: k => m.has(k) ? m.get(k) : null, set: (k, v) => m.set(k, v) }; }, media = L => L.reduce((a, b) => a + b, 0) / L.length;
assert(esEntreno('estiradas') && !esEntreno('precision') && !esEntreno('toString'));
// ---------- tiros ----------
for (const m in ENTRENOS) { const vel = [], lado = []; for (let n = 0; n < 3; n++) { const V = [], X = []; for (let k = 0; k < 200; k++) { const S = serie(m, n); assert.equal(S.length, ENTRENOS[m].tiros);
      for (const t of S) { assert(Math.abs(t.x) < 3.45 && t.y > .1 && t.y < 2.3, 'dentro del arco'); assert(['mano', 'volea', 'suelo', 'efecto', 'raso', 'contra'].includes(t.gesto)); V.push(t.v); X.push(Math.abs(t.x)); if (t.finta !== undefined && t.finta !== null) assert(t.finta !== t.de && t.finta >= 0 && t.finta < 3); }
      for (const h of ['bajo', 'medio', 'alto']) if (m !== 'reflejos') assert(S.filter(t => t.zona === h).length === 4); assert(S.some(t => t.x < 0) && S.some(t => t.x > 0));
      if (m === 'estiradas') { assert.equal(S.filter(t => t.doble).length, [2, 3, 4][n]); assert(!S[0].doble && !S[1].doble); } if (m === 'blocajes') assert.equal(S.filter(t => t.orden === 'despejar').length, [3, 4, 5][n]);
      if (m === 'reflejos') { assert(new Set(S.map(t => t.de)).size > 1); assert(S[13].v > S[0].v, 'cada vez más rápido'); } }
    vel.push(media(V)); lado.push(media(X)); } assert(vel[0] < vel[1] && vel[1] < vel[2] && lado[0] < lado[1] && lado[1] < lado[2], m + ' sube la dificultad'); }
// ---------- puntos ----------
const q = (m, t, o) => califica(m, t, o).q; assert.equal(q('estiradas', {}, { como: 'gol' }), 0); assert(q('estiradas', {}, { como: 'atrapa' }) > q('estiradas', {}, { como: 'despeje' }));
const A = { orden: 'atrapar' }, D = { orden: 'despejar' }; assert.equal(q('blocajes', A, { como: 'atrapa', accion: 'atrapar', falta: .28 }), 1); assert(q('blocajes', A, { como: 'atrapa', accion: 'atrapar', falta: .6 }) < 1); assert(q('blocajes', A, { como: 'despeje', accion: 'atrapar' }) < .5); assert(q('blocajes', D, { como: 'atrapa', accion: 'atrapar' }) < .5); assert(q('blocajes', D, { como: 'despeje', accion: 'despejar', falta: .28 }) === 1); assert(q('blocajes', A, { como: 'atrapa', accion: null }) < .5);
const R = x => q('reflejos', {}, { como: 'despeje', accion: 'atrapar', reac: x }); assert(R(.25) > R(.45) && R(.45) > R(.7)); assert(R(0) < R(.7), 'adivinar no se premia'); assert(q('reflejos', {}, { como: 'despeje', accion: null, reac: null }) < .5);
assert.equal(rendimiento([]), 0); assert.equal(rendimiento([{ q: 1, peso: 2 }, { q: 0, peso: 1 }]), 67); assert.deepEqual([0, 40, 65, 85, 100].map(estrellas), [0, 1, 2, 3, 3]);
// ---------- premios ----------
{ const c = nueva('condor'), o = premia(c, 'estiradas', 0, 0); assert.equal(o.xp, 0); assert(Object.values(c.st).every(v => v === 20)); }
for (const m in ENTRENOS) for (let n = 0; n < 3; n++) { const c = nueva('condor'), claves = ENTRENOS[m].sube.map(s => s[0]); let v = 0; while (claves.some(k => c.st[k] < PREMIO.techo[n])) { premia(c, m, n, 100); assert(++v < 2000); }
  premia(c, m, n, 100); for (const k in c.st) assert.equal(c.st[k], claves.includes(k) ? PREMIO.techo[n] : 20); const d = lee(guarda(c)); assert(d); assert.deepEqual([d.st, d.xp, d.pts, d.ent], [c.st, c.xp, c.pts, c.ent]); assert.equal(c.pts, nivel(c.xp).n - 1); }
{ const a = nueva('condor'), b = nueva('condor'); premia(a, 'reflejos', 1, 100); premia(b, 'reflejos', 1, 40); assert(a.xp > b.xp && a.st.ref * 1e4 + a.ent.ref > b.st.ref * 1e4 + b.ent.ref); const alto = nueva('condor'); alto.st.agi = 80; premia(alto, 'estiradas', 0, 100); assert.equal(alto.st.agi, 80, 'un nivel fácil no baja ni sube un atributo alto'); }
{ const c = nueva('condor'); c.ent = { agi: 'x', col: -4 }; premia(c, 'estiradas', 0, 50); assert(Number.isInteger(c.st.agi) && c.ent.agi >= 0 && c.ent.agi < necesita(c.st.agi)); }
// ---------- marcas ----------
{ const s = caja(); assert.equal(marcas('reflejos', s).length, NIVELES.length); assert.equal(anota('reflejos', 1, 500, 60, s).record, true); assert.equal(anota('reflejos', 1, 400, 70, s).record, false); assert.deepEqual(marcas('reflejos', s), [{ pts: 0, rend: 0 }, { pts: 500, rend: 70 }, { pts: 0, rend: 0 }]); assert.equal(marcas('estiradas', s)[1].pts, 0); for (const x of ['{', 'null', '{"pts":3}', '[null,{"pts":"a"}]']) { s.set('reto-reflejos', x); assert.deepEqual(marcas('reflejos', s)[1], { pts: 0, rend: 0 }); } }
console.log('TODO BIEN');
