// Copia de seguridad: ida y vuelta, códigos dañados o maliciosos y falta de espacio, sin navegador.  node pruebas/copia.mjs
import assert from 'node:assert/strict';
import * as C from '../js/copia.js';
import * as K from '../js/carrera.js';
class Caja { constructor(tope = 1e9) { this.m = new Map(); this.tope = tope; } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i]; } getItem(k) { return this.m.get(k) ?? null; } setItem(k, v) { if (v.length > this.tope) throw new Error('lleno'); this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
const a = new Caja(), c = K.nueva('condor'); c.id = 'x';
a.setItem('duelo10-carrera', K.guarda(c)); a.setItem('duelo10-tienda', JSON.stringify({ v: 1, saldo: 777, tengo: ['balon_oro'], puesto: { balon: 'balon_oro' }, pagos: ['duelo:1'] })); a.setItem('duelo10-reto-desafio', '{"racha":9,"ronda":3}'); a.setItem('duelo10-calidad', '1'); a.setItem('otra', 'cosa');
const d = C.reune(a); assert.deepEqual(Object.keys(d).sort(), ['carrera', 'reto-desafio', 'tienda']); const cod = await C.escribe(d, 5); assert.match(cod, /^KR1\.[0-9a-z]{7}\.[\w-]+$/);
const r = await C.lee(' ' + cod.slice(0, 40) + '\n' + cod.slice(40) + ' '); assert.deepEqual(r, { fecha: 5, d }); assert.deepEqual(C.resume(r.d), { arquero: 'Cóndor', torneos: 0, victorias: 0, saldo: 777, compras: 1 });
// en otro teléfono: sustituye el progreso y respeta sus gráficos y lo que no es del juego
const b = new Caja(); b.setItem('duelo10-calidad', '2'); b.setItem('duelo10-torneo', 'viejo'); b.setItem('otra', 'mía'); assert(C.pon(b, r.d)); assert.equal(b.getItem('duelo10-torneo'), null); assert.equal(b.getItem('duelo10-calidad'), '2'); assert.equal(b.getItem('otra'), 'mía'); assert.deepEqual(C.reune(b), d);
// sin espacio: todo queda como estaba
const e = new Caja(40); e.setItem('duelo10-reto-desafio', '{"racha":1}'); assert.equal(C.pon(e, r.d), false); assert.deepEqual(C.reune(e), { 'reto-desafio': '{"racha":1}' });
const mal = async (t, m) => assert.rejects(() => C.lee(t), { message: m });
await mal('', 'formato'); await mal('hola', 'formato'); await mal(cod.slice(0, -4), 'dañada'); await mal(cod.replace(/.$/, x => x === 'A' ? 'B' : 'A').slice(0, -1) + 'AA', 'dañada');
await mal(await C.escribe({ carrera: '{"v":1}' }), 'dañada'); await mal(await C.escribe({ inventada: '1' }), 'dañada'); await mal(await C.escribe({ duelo: '{"yo":"<img src=x onerror=alert(1)>"}' }), 'dañada'); await mal(await C.escribe({ duelo: '{"yo":"\\u003cimg>"}' }), 'dañada'); await mal(await C.escribe({ duelo: 'x'.repeat(7e6) }), 'dañada');
console.log('copia: bien,', cod.length, 'letras');
