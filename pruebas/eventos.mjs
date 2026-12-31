// Premio diario y evento semanal, sin navegador.  node pruebas/eventos.mjs
import assert from 'node:assert/strict';
import * as E from '../js/eventos.js';
import { REGALOS } from '../js/precios.js';
import { Tienda } from '../js/tienda.js';
const s = E.nuevo(), D = 20800, m = new Map(), t = new Tienda({ get: k => m.get(k) ?? null, set: (k, v) => m.set(k, v) });
// la escalera sube cada día, vuelve al uno después del séptimo y también si se salta uno
const L = []; for (let d = D; d < D + 9; d++) L.push(E.entra(s, d)); assert.deepEqual(L, [1, 2, 3, 4, 5, 6, 7, 1, 2]); assert.equal(E.escalon(s, D + 8), 2); assert.equal(E.escalon(s, D + 9), 3); assert.equal(E.escalon(s, D + 10), 1);
assert.equal(t.paga(E.pagoDia(D), 'dia7').monedas, 150); assert.equal(t.paga(E.pagoDia(D), 'dia7').ok, false); assert.equal(t.saldo, 150);
for (let i = 1; i <= E.DIAS; i++) assert(REGALOS['dia' + i] > 0);
// la semana empieza el lunes y dura siete días
const lunes = Math.round(Date.UTC(2026, 11, 28) / 864e5); assert.equal(E.semana(lunes - 1) + 1, E.semana(lunes)); assert.equal(E.semana(lunes), E.semana(lunes + 6)); assert.equal(E.quedan(lunes), 7); assert.equal(E.quedan(lunes + 6), 1);
// progreso: solo cuentan los partidos de la semana en curso y cada meta se cumple una vez
for (let w = 0; w < E.EVENTOS.length; w++) {
  const q = E.nuevo(), d = lunes + w * 7, n = E.semana(d), g = { gano: true, goles: 3, atajadas: 6, recibidos: 0, angulo: 2 }; let hechas = 0;
  assert.equal(E.registra(q, n - 1, g, d).length, 0); assert.deepEqual(q.p, [0, 0, 0]); for (let i = 0; i < 30; i++) hechas += E.registra(q, n, g, d).length; assert.equal(hechas, 3); const a = E.actual(q, d); assert(a.metas.every(x => x.hecho && x.p === x.n && !/undefined/.test(x.texto)));
  assert(E.actual(q, d + 7).metas.every(x => x.p === 0)); assert.deepEqual(E.lee(E.guarda(q)), q);
}
assert.equal(new Set(E.EVENTOS.map((_, i) => E.eventoDe(i).id)).size, E.EVENTOS.length);
for (const x of ['', '{', 'null', '{"v":1}', '{"v":1,"ultimo":1,"racha":9,"sem":1,"p":[0,0,0]}']) assert.equal(E.lee(x), null);
console.log('eventos: bien');
