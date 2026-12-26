// Reglas de los retos diarios sin navegador: progreso, premio único, cambio de día y guardado.  node pruebas/diarios.mjs
import assert from 'node:assert/strict';
import * as D from '../js/diarios.js';
const nada = { mejor: 0, angulo: 0, atajadas: 0, recibidos: 2 }, todo = { mejor: 9, angulo: 9, atajadas: 9, recibidos: 0 }, d0 = D.dia(new Date(2026, 11, 26, 12));
// una clase de cada cada día, sin repetir la exigencia de ayer
for (let d = d0; d < d0 + 400; d++) { const a = D.retosDe(d), b = D.retosDe(d + 1); assert.deepEqual(a.map(r => r.id), ['racha', 'angulo', 'cero']); a.forEach((r, i) => { assert(r.n > 0 && r.premio > 0); assert.notEqual(r.texto, b[i].texto); }); }
// un partido sin nada no avanza; uno redondo cumple los tres y paga una sola vez
{ let s = D.nuevo(); assert.equal(D.registra(s, nada, d0).length, 0); assert(D.hoy(s, d0).every(r => r.p === 0)); const total = D.retosDe(d0).reduce((x, r) => x + r.premio, 0); assert.equal(D.registra(s, todo, d0).length, 3); assert.equal(s.monedas, total); s = D.lee(D.guarda(s)); assert.equal(D.registra(s, todo, d0).length, 0); assert.equal(s.monedas, total);
  // al otro día hay retos nuevos, sin tocar las monedas; volver el reloj atrás no paga otra vez
  assert(D.hoy(s, d0 + 1).every(r => r.p === 0 && !r.hecho)); assert.equal(D.registra(s, todo, d0 + 1).length, 3); const m = s.monedas; assert(m > total); assert.equal(D.registra(s, todo, d0).length, 0); assert.equal(s.monedas, m); }
// las atajadas al ángulo se suman entre partidos; la racha no
{ const d = [0, 1, 2, 3, 4, 5].map(i => d0 + i).find(x => D.retosDe(x)[1].n === 3), s = D.nuevo(), m = { mejor: 2, angulo: 1, atajadas: 2, recibidos: 1 }; D.registra(s, m, d); D.registra(s, m, d); let h = D.hoy(s, d); assert.equal(h[1].p, 2); assert.equal(h[0].p, 2); assert.equal(h[2].p, 0); assert.equal(D.registra(s, m, d)[0].id, 'angulo'); }
// el arco en cero pide además las atajadas: un partido sin tiros no vale
{ const s = D.nuevo(); D.registra(s, { ...nada, recibidos: 0 }, d0); assert.equal(D.hoy(s, d0)[2].p, 0); }
// medianoche local
assert.equal(D.dia(new Date(2026, 11, 27, 0, 0)) - D.dia(new Date(2026, 11, 26, 23, 59)), 1); assert.equal(D.faltan(new Date(2026, 11, 26, 23, 30)), 30);
// datos dañados
for (const t of ['', 'x', 'null', '{}', '{"v":1,"monedas":-5,"dias":{}}', '{"v":9,"monedas":5,"dias":{}}']) assert.equal(D.lee(t), null); assert.deepEqual(D.lee('{"v":1,"monedas":5,"dias":{"3":{"p":"no"}}}').dias, {});
{ const s = D.nuevo(); for (let i = 0; i < 60; i++) D.registra(s, todo, d0 + i); assert(Object.keys(s.dias).length <= 14); }
console.log('TODO BIEN');
