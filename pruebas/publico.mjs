// El público, sin navegador: nadie dentro del campo, cuánta gente va a cada copa, variedad y reparto repetible.  node pruebas/publico.mjs
import assert from 'node:assert/strict';
import { aforo, reparte, barreras, MAX, LATERAL, FONDO, PASILLO } from '../js/publico.js';
const F = 17, banda = 10, carrera = (t, i) => aforo({ modo: 'carrera', t, i, ronda: i === 4 ? 2 : i ? 1 : 0 });
let casos = 0;
for (const L of [12.5, 15, 17.5]) for (let t = 0; t < 20; t++) for (let i = 0; i < 5; i++) {
  const X = banda + 5.5, Z = L * .72, focos = [[-X, Z], [X, Z], [-X, -Z], [X, -Z]], a = carrera(t, i), q = reparte(a, { L, banda, clave: `${t}-${i}`, focos }); casos++;
  assert(q.n >= a.total * .9 && q.n <= MAX, `caben casi todos: ${q.n} de ${a.total}`);
  for (let k = 0; k < q.n; k++) {
    const x = Math.abs(q.f[k * F]), z = Math.abs(q.f[k * F + 1]); assert(x > banda + LATERAL || z > L + FONDO, 'detrás de la barrera'); assert(!(z > L + FONDO && x < PASILLO), 'nadie detrás del arco');
    for (const o of focos) assert(Math.hypot(q.f[k * F] - o[0], q.f[k * F + 1] - o[1]) > .6, 'nadie dentro de un poste de luz');
  }
  assert.equal(q.grupos.reduce((s, g) => s + g.n, 0), q.n);
}
console.log(`1. ${casos} partidos: todos detrás de las barreras, sin tapar los arcos ni pisar los postes`);
for (let t = 0; t < 20; t++) { for (let i = 1; i < 5; i++) assert(carrera(t, i).total > carrera(t, i - 1).total); if (t) { assert(carrera(t, 0).total > carrera(t - 1, 0).total); assert(carrera(t, 4).total > carrera(t - 1, 4).total); assert(carrera(t, 0).cerca >= carrera(t - 1, 0).cerca); } }
const T = [0, 1, 2].map(ronda => aforo({ modo: 'torneo', ronda }).total); assert(T[0] < T[1] && T[1] < T[2]); console.log(`2. crece con la copa y la final es la mayor: carrera ${carrera(0, 0).total} → ${carrera(19, 4).total} · torneo ${T.join(', ')}`);
const op = { L: 12.5, banda, clave: 'copa' }, a = reparte(carrera(19, 4), op), b = reparte(carrera(19, 4), op); assert.deepEqual(a.f, b.f); assert.notDeepEqual(a.f, reparte(carrera(19, 4), { ...op, clave: 'otra' }).f); console.log('3. la misma copa trae a la misma gente; otra copa, a otra');
const ver = new Set(); for (let k = 0; k < a.n; k++) ver.add([...a.c.slice(k * F * 4 + 48, k * F * 4 + 68)].join() + a.f[k * F + 3]); assert.equal(ver.size, a.n); console.log(`4. ${a.n} personas en ${a.grupos.length} grupos y ninguna repetida`);
assert.equal(aforo({ modo: 'precision' }).total, 0); assert(barreras(12.5, banda).length); console.log('TODO BIEN');
