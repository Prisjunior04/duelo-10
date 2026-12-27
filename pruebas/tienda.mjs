// Economía de la tienda y anuncios. No necesita navegador.  node pruebas/tienda.mjs
import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { Tienda, lee } from '../js/tienda.js';
import { PRODUCTOS, CATEGORIAS, producto } from '../js/catalogo.js';
import { PRECIOS, PREMIOS } from '../js/precios.js';
import { Anuncios } from '../js/anuncios.js';
const disco = (o = {}) => ({ o, get(k) { return this.o[k] ?? null; }, set(k, v) { this.o[k] = v; } }), rico = (s, d = disco()) => { d.set('tienda', JSON.stringify({ v: 1, saldo: s })); return d; };
// catálogo
const pago = PRODUCTOS.filter(p => !p.gratis); assert(pago.length >= 30); assert.equal(new Set(PRODUCTOS.map(p => p.id)).size, PRODUCTOS.length); assert.deepEqual(Object.keys(PRECIOS).sort(), pago.map(p => p.id).sort());
for (const p of pago) { assert(Number.isInteger(p.precio) && p.precio >= 150 && p.precio <= 3000, p.id); assert(p.nombre && p.desc && CATEGORIAS.some(c => c[0] === p.cat)); } for (const p of PRODUCTOS) assert(existsSync(p.mini), p.mini);
assert.equal(Math.min(...Object.values(PRECIOS)), 150); assert.equal(Math.max(...Object.values(PRECIOS)), 3000); assert.deepEqual(PREMIOS, { victoria: 50, campeonato: 250, anuncio: 100 });
for (const p of PRODUCTOS) { const c = p.clave, f = { balon: [`modelos/${p.id}.glb`, `texturas/${p.id}_c.webp`], guante: [`modelos/${p.id}.glb`, `texturas/${p.id}_m.webp`], bota: [`modelos/${p.id}.glb`, `texturas/${p.id}_n.webp`], acc: [`modelos/${p.id}.glb`, `texturas/${p.id}_c.webp`], kit: [`texturas/${p.id}_c.webp`, `texturas/${p.id}_m.webp`], efecto: [`texturas/destello_${c}.webp`], tarjeta: [`texturas/${p.id}.webp`], estadio: [`modelos/${p.id}.glb`], mandos: ['def', 'def_luz', 'atq', 'atq_luz'].map(x => `mandos/${c}_${x}.webp`) }[p.cat] || []; if (!p.gratis) for (const x of f) assert(existsSync('assets/tienda/' + x), x); if (p.piezas) { assert(p.piezas.every(q => producto(q) && !producto(q).piezas)); assert(p.precio < p.piezas.reduce((a, q) => a + producto(q).precio, 0), p.id + ' no ahorra'); assert.equal(new Set(p.piezas.map(q => producto(q).sitio)).size, p.piezas.length); } }
console.log(`1. catálogo: ${pago.length} productos de pago y ${PRODUCTOS.length - pago.length} gratuitos, todos con precio, miniatura y archivos`);
// compra
let d = rico(800), t = new Tienda(d); assert.equal(t.compra('balon_oro').error, 'saldo'); assert.equal(t.saldo, 800); assert.equal(t.compra('balon_lava', 600).error, 'precio'); assert.equal(t.saldo, 800); assert(t.compra('balon_lava', 700).ok); assert.equal(t.saldo, 100); assert.equal(t.compra('balon_lava').error, 'repetido'); assert.equal(t.compra('balon_original').error, 'repetido'); assert.equal(t.compra('nada').error, 'producto'); assert.equal(t.saldo, 100);
assert.equal(t.estado('balon_lava'), 'comprado'); assert.equal(t.equipa('balon_oro').error, 'falta'); assert(t.equipa('balon_lava').ok); assert.equal(t.estado('balon_lava'), 'equipado'); assert.equal(t.estado('balon_original'), 'comprado'); let t2 = new Tienda(d); assert.equal(t2.puesto('balon'), 'balon_lava'); assert.equal(t2.saldo, 100); t2.quita('balon_lava'); assert(t2.tiene('balon_lava') && t2.equipado('balon_original'));
console.log('2. compra, precio confirmado, sin saldo negativo ni duplicados; equipar y quitar; sigue tras recargar');
// dos pestañas con el mismo saldo
d = rico(700); t = new Tienda(d); t2 = new Tienda(d); assert(t.compra('balon_lava').ok); assert.equal(t2.compra('bota_lava').error, 'saldo'); assert.equal(t2.saldo, 0);
// el navegador no deja guardar
d = rico(700); t = new Tienda(d); d.set = () => {}; assert.equal(t.compra('balon_lava').error, 'guardar'); assert.equal(t.saldo, 700); assert(!t.tiene('balon_lava')); console.log('3. dos pestañas no gastan lo mismo dos veces; si no se puede guardar, no se cobra');
// paquetes
for (const k of PRODUCTOS.filter(p => p.piezas)) { d = rico(9000); t = new Tienda(d); const todo = t.precio(k.id); assert.equal(todo, k.precio); let a = todo; for (const q of k.piezas) { t.compra(q); const x = t.precio(k.id); assert(x < a, k.id); a = x; } assert.equal(a, 0); assert(t.tiene(k.id)); assert.equal(t.compra(k.id).error, 'repetido'); }
d = rico(3000); t = new Tienda(d); t.compra('guante_magma'); const c = t.precio('pack_lava'); assert(t.compra('pack_lava', c).ok); assert.equal(t.saldo, 3000 - 750 - c); assert.equal(t.s.tengo.length, 6); t.equipa('pack_lava'); assert(t.equipado('pack_lava')); assert.equal(t.puesto('guante'), 'guante_magma'); t.quita('pack_lava'); assert.deepEqual(t.s.puesto, {}); console.log('4. paquetes: descuentan lo que ya tienes y se equipan enteros; Lava Infernal con los guantes ya comprados cuesta', c);
// recompensas
d = disco(); t = new Tienda(d); assert.equal(t.saldo, 0); assert.equal(t.paga('duelo:1', 'victoria').monedas, 50); assert.equal(t.paga('duelo:1', 'victoria').error, 'pagado'); assert.equal(new Tienda(d).paga('duelo:1', 'victoria').error, 'pagado'); assert.equal(t.paga('torneo:a:2:copa', 'campeonato').monedas, 250); assert.equal(t.saldo, 300); assert.equal(t.paga('x', 'inventado').ok, false);
console.log('5. victoria 50 y campeonato 250; repetir un resultado no paga');
// guardado dañado o raro
assert.equal(lee('{'), null); assert.equal(lee('[]'), null); assert.equal(lee('{"saldo":-5,"tengo":["balon_oro",3],"puesto":{"balon":"guante_real","guante":"guante_real"}}').saldo, 0); assert.deepEqual(lee('{"tengo":["balon_oro"],"puesto":{"balon":"guante_real","guante":"guante_real","kit":"__proto__"}}').puesto, {}); d = disco({ tienda: 'roto', torneo: 'T', carrera: 'C' }); t = new Tienda(d); assert.equal(t.saldo, 0); assert.equal(d.o['tienda-dañada'], 'roto'); assert.equal(d.o.torneo, 'T'); assert.equal(d.o.carrera, 'C'); console.log('6. un guardado dañado no rompe el juego ni toca torneos y carrera');
// anuncios: proveedor de mentira, solo para la prueba
const arma = () => { const log = [], a = new Anuncios({ cobra: k => log.push(k), silencia: s => log.push(s ? 'mudo' : 'suena'), cambia: () => {} }, { proveedor: 'h5games', cliente: 'ca-pub-0000000000000000' }); a.pr = { valido: () => true, carga: async () => {}, pide(h) { a.h = h; } }; return { a, log }; };
{ const a = new Anuncios({ cambia() {} }); assert.equal(a.estado, 'sin-proveedor'); await a.prepara(); assert.equal(a.muestra(), false); assert.equal(new Anuncios({ cambia() {} }, { proveedor: 'h5games', cliente: 'mal' }).estado, 'sin-proveedor'); }
{ const { a, log } = arma(); await a.prepara(); a.h.fin(); assert.equal(a.estado, 'sin-anuncio'); assert.equal(a.muestra(), false); assert.deepEqual(log, []); }
{ const { a, log } = arma(); let abre = 0; await a.prepara(); a.h.visto(); a.h.oferta(() => abre++); assert.equal(a.estado, 'listo'); assert.equal(abre, 0); assert(a.muestra()); assert.equal(a.muestra(), false); assert.equal(abre, 1); a.h.abre(); a.h.cierra(); a.h.saltado(); a.h.fin(); assert.deepEqual(log, ['mudo', 'suena']); }
{ const { a, log } = arma(); await a.prepara(); const h = a.h; h.oferta(() => {}); a.muestra(); h.abre(); h.cierra(); h.visto(); h.fin(); h.visto(); assert.equal(log.length, 3); assert.match(log[2], /^anuncio:/); }
console.log('7. anuncios: sin proveedor no hay nada; saltarlo no paga; visto entero paga una sola vez'); console.log('TODO BIEN'); process.exit(0);
