// Reglas de los retos diarios sin navegador: progreso, cambio de día y guardado.  node pruebas/diarios.mjs
import assert from 'node:assert/strict';
import * as D from '../js/diarios.js';
const nada = { mejor: 0, angulo: 0, atajadas: 0, recibidos: 2, gano: false }, todo = { mejor: 9, angulo: 9, atajadas: 20, recibidos: 0, gano: true }, d0 = D.dia(new Date(2026, 11, 26, 12));
// tres clases distintas cada día, en diez combinaciones; ninguna clase repite la exigencia de ayer y las cinco salen a menudo
{ const veces = {}, combos = new Set(); for (let d = d0; d < d0 + 400; d++) { const a = D.retosDe(d), b = D.retosDe(d + 1), ids = a.map(r => r.id); assert.equal(new Set(ids).size, 3); combos.add(ids.join()); assert.notEqual(ids.join(), b.map(r => r.id).join()); a.forEach(r => { assert(r.n > 0); veces[r.id] = (veces[r.id] || 0) + 1; assert(!b.some(q => q.texto === r.texto), r.texto); }); } assert.equal(combos.size, 10); assert.deepEqual(Object.values(veces), [240, 240, 240, 240, 240]); }
// un partido sin nada no avanza; uno redondo cumple los tres una sola vez
// tres partidos redondos cumplen cualquier día entero
const tres = (s, d) => D.registra(s, todo, d).length + D.registra(s, todo, d).length + D.registra(s, todo, d).length;
{ let s = D.nuevo(); assert.equal(D.registra(s, nada, d0).length, 0); assert(D.hoy(s, d0).every(r => r.p === 0)); assert.equal(tres(s, d0), 3); s = D.lee(D.guarda(s)); assert.equal(D.registra(s, todo, d0).length, 0); assert(D.hoy(s, d0).every(r => r.hecho));
  // al otro día hay retos nuevos; volver el reloj atrás no los cumple otra vez
  assert(D.hoy(s, d0 + 1).every(r => r.p === 0 && !r.hecho)); assert.equal(tres(s, d0 + 1), 3); assert.equal(D.registra(s, todo, d0).length, 0); }
const cae = (f, n = 60) => { for (let d = d0; d < d0 + n; d++) if (f(D.retosDe(d))) return d; throw new Error('no sale'); }, uno = (s, d, id) => D.hoy(s, d).find(r => r.id === id), reto = (L, id) => L.find(r => r.id === id);
// las atajadas al ángulo se suman entre partidos; la racha no
{ const d = cae(L => reto(L, 'racha') && reto(L, 'angulo')?.n === 3), s = D.nuevo(), m = { mejor: 2, angulo: 1, atajadas: 2, recibidos: 1, gano: false }; D.registra(s, m, d); D.registra(s, m, d); assert.equal(uno(s, d, 'angulo').p, 2); assert.equal(uno(s, d, 'racha').p, 2); assert.equal(D.registra(s, m, d).find(r => r.id === 'angulo').id, 'angulo'); }
// el arco en cero pide además las atajadas: un partido sin tiros no vale
{ const d = cae(L => reto(L, 'cero')), s = D.nuevo(); D.registra(s, { ...nada, recibidos: 0 }, d); assert.equal(uno(s, d, 'cero').p, 0); }
// victorias: solo cuentan los partidos ganados
{ const d = cae(L => reto(L, 'victorias')?.n === 2), s = D.nuevo(); D.registra(s, { ...todo, gano: false }, d); assert.equal(uno(s, d, 'victorias').p, 0); D.registra(s, todo, d); assert.equal(uno(s, d, 'victorias').p, 1); assert.deepEqual(D.registra(s, todo, d).map(r => r.id), ['victorias']); }
// atajadas entre todos los partidos, sin pasarse del total
{ const d = cae(L => reto(L, 'atajadas')?.n === 12), s = D.nuevo(), m = { ...nada, atajadas: 7 }; D.registra(s, m, d); assert.equal(uno(s, d, 'atajadas').p, 7); assert.equal(D.registra(s, m, d)[0].id, 'atajadas'); assert.equal(uno(s, d, 'atajadas').p, 12); }
// cada reto se paga con una clave distinta por día
assert.notEqual(D.pago(D.retosDe(d0)[0], d0), D.pago(D.retosDe(d0)[0], d0 + 1));
// un guardado de cuando había tres clases conserva su progreso
{ const s = D.lee('{"v":1,"dias":{"9":{"p":[3,1,0],"h":[true,false,false]}}}'); assert.deepEqual(s.dias[9], { p: [3, 1, 0, 0, 0], h: [true, false, false, false, false] }); }
// medianoche local
assert.equal(D.dia(new Date(2026, 11, 27, 0, 0)) - D.dia(new Date(2026, 11, 26, 23, 59)), 1); assert.equal(D.faltan(new Date(2026, 11, 26, 23, 30)), 30);
// datos dañados
for (const t of ['', 'x', 'null', '{}', '{"v":1}', '{"v":9,"dias":{}}']) assert.equal(D.lee(t), null); assert.deepEqual(D.lee('{"v":1,"dias":{"3":{"p":"no"}}}').dias, {});
{ const s = D.nuevo(); for (let i = 0; i < 60; i++) D.registra(s, todo, d0 + i); assert(Object.keys(s.dias).length <= 14); }
console.log('TODO BIEN');
