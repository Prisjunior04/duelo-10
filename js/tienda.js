// Monedas, inventario, equipamiento y reto diario. No toca la página: se prueba con Node (pruebas/tienda.mjs).
import { PREMIOS } from './precios.js';
import { PRODUCTOS, SITIOS, producto } from './catalogo.js';
const CLAVE = 'tienda', VERSION = 1, PAGOS = 600;
export const vacia = () => ({ v: VERSION, saldo: 0, tengo: [], puesto: {}, pagos: [], reto: { dia: '', n: 0 }, ultimo: '' });
const entero = x => Number.isSafeInteger(x) && x >= 0 ? x : 0, dia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, ES_DIA = /^\d{4}-\d\d-\d\d$/;
/** lee lo guardado y descarta lo que no cuadre; devuelve null si el texto no es una tienda */
export function lee(txt) {
  let o; try { o = JSON.parse(txt); } catch (_) { return null; } if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const s = vacia(), lista = x => Array.isArray(x) ? x.filter(q => typeof q === 'string') : []; s.saldo = entero(o.saldo); s.tengo = [...new Set(lista(o.tengo))]; s.pagos = lista(o.pagos).slice(-PAGOS);          // lo comprado se conserva aunque esta versión no conozca el producto
  for (const h of SITIOS) { const p = producto(o.puesto && o.puesto[h]); if (p && p.sitio === h && s.tengo.includes(p.id)) s.puesto[h] = p.id; }
  if (o.reto && ES_DIA.test(o.reto.dia)) s.reto = { dia: o.reto.dia, n: entero(o.reto.n) }; if (ES_DIA.test(o.ultimo)) s.ultimo = o.ultimo; return s;
}
/** retos diarios: `suma` acumula durante el día, `mayor` se queda con la mejor marca */
export const RETOS = [
  { t: 'Ataja 10 tiros', meta: 10, suma: e => e.atajadas || 0 },
  { t: 'Marca 10 goles', meta: 10, suma: e => e.goles || 0 },
  { t: 'Gana 2 partidos', meta: 2, suma: e => e.gana ? 1 : 0 },
  { t: 'Consigue 250 puntos en una ronda de Entrenamiento', meta: 250, mayor: e => e.puntos || 0 },
  { t: 'Termina 3 partidos', meta: 3, suma: e => e.partido ? 1 : 0 },
  { t: 'Gana un partido por 2 goles o más', meta: 1, suma: e => e.gana && e.goles - e.recibidos >= 2 ? 1 : 0 },
  { t: 'Encadena 3 aciertos en Desafíos', meta: 3, mayor: e => e.racha || 0 }
];
export const retoDe = d => { const [a, m, x] = d.split('-').map(Number); return RETOS[Math.round(Date.UTC(a, m - 1, x) / 864e5) % RETOS.length]; };
export class Tienda {
  /** `store`: { get(k), set(k, v) }; `ahora`: reloj, para las pruebas */
  constructor(store, ahora = () => new Date()) { this.store = store; this.ahora = ahora; this.oyen = []; this.s = vacia(); this.recarga(); }
  recarga() { const t = this.store.get(CLAVE), s = t ? lee(t) : vacia(); if (!s) this.store.set(CLAVE + '-dañada', t); this.s = s || vacia(); }
  alCambiar(f) { this.oyen.push(f); }
  avisa() { for (const f of this.oyen) f(this); }
  /** toda operación parte de lo que hay en el disco (puede haber otra pestaña) y solo vale si se pudo guardar */
  cambia(f) {
    this.recarga(); const n = structuredClone(this.s), r = f(n); if (r.ok === false) return r;
    const t = JSON.stringify(n); this.store.set(CLAVE, t); if (this.store.get(CLAVE) !== t) return { ok: false, error: 'guardar' }; this.s = n; this.avisa(); return { ok: true, ...r };
  }
  get saldo() { return this.s.saldo; }
  tiene(id) { const p = producto(id); return !!p && (!!p.gratis || (p.piezas ? p.piezas.every(q => this.tiene(q)) : this.s.tengo.includes(id))); }
  /** producto puesto en un hueco, o null si va el original */
  puesto(h) { return this.s.puesto[h] || null; }
  equipado(id) { const p = producto(id); return !p ? false : p.gratis ? !this.puesto(p.sitio) : p.piezas ? this.tiene(id) && p.piezas.every(q => this.equipado(q)) : this.puesto(p.sitio) === id; }
  estado(id) { return this.equipado(id) ? 'equipado' : this.tiene(id) ? 'comprado' : 'disponible'; }
  /** lo que falta por pagar. En un paquete se descuenta la parte de cada pieza que ya se tiene */
  precio(id) {
    const p = producto(id); if (!p || this.tiene(id)) return 0; if (!p.piezas) return p.precio;
    const v = q => producto(q).precio, todo = p.piezas.reduce((a, q) => a + v(q), 0), falta = p.piezas.filter(q => !this.tiene(q)).reduce((a, q) => a + v(q), 0); return Math.min(falta, Math.ceil(p.precio * falta / todo / 5) * 5);
  }
  /** `visto`: precio que se mostró al confirmar; si cambió entretanto, no se cobra */
  compra(id, visto) {
    const p = producto(id); if (!p) return { ok: false, error: 'producto' };
    return this.cambia(n => {
      if (this.tiene(id)) return { ok: false, error: 'repetido' }; const c = this.precio(id); if (!Number.isSafeInteger(c) || c <= 0) return { ok: false, error: 'producto' }; if (visto !== undefined && visto !== c) return { ok: false, error: 'precio', precio: c }; if (n.saldo < c) return { ok: false, error: 'saldo', falta: c - n.saldo };
      const nuevas = (p.piezas || [id]).filter(q => !n.tengo.includes(q)); n.saldo -= c; n.tengo.push(...nuevas); return { precio: c, nuevas };
    });
  }
  equipa(id) { const p = producto(id); return this.cambia(n => { if (!p || !this.tiene(id)) return { ok: false, error: 'falta' }; if (p.gratis) delete n.puesto[p.sitio]; else for (const q of p.piezas || [id]) n.puesto[producto(q).sitio] = q; return {}; }); }
  quita(id) { const p = producto(id); return this.cambia(n => { if (!p) return { ok: false, error: 'producto' }; for (const q of p.piezas || [id]) { const h = producto(q).sitio; if (n.puesto[h] === q) delete n.puesto[h]; } return {}; }); }
  /** paga una sola vez por `clave` */
  paga(clave, tipo) { const c = PREMIOS[tipo]; return this.cambia(n => { if (!clave || !c || n.pagos.includes(clave)) return { ok: false, error: 'pagado' }; n.pagos.push(clave); if (n.pagos.length > PAGOS) n.pagos.splice(0, n.pagos.length - PAGOS); n.saldo += c; return { monedas: c }; }); }
  // ---------- reto diario ----------
  get reto() { const d = dia(this.ahora()), r = retoDe(d), n = this.s.reto.dia === d ? this.s.reto.n : 0; return { dia: d, texto: r.t, meta: r.meta, n: Math.min(n, r.meta), cobrado: this.s.ultimo >= d }; }
  /** suma lo que pasó en un partido o entrenamiento. `clave` evita contarlo dos veces. Cobra solo al completarlo; atrasar el reloj no abre retos ya cobrados */
  avanza(clave, e) {
    return this.cambia(n => {
      const d = dia(this.ahora()), r = retoDe(d), k = 'r:' + clave; if (n.ultimo >= d) return { ok: false, error: 'cobrado' }; if (n.pagos.includes(k)) return { ok: false, error: 'pagado' }; n.pagos.push(k); if (n.reto.dia !== d) n.reto = { dia: d, n: 0 };
      n.reto.n = r.mayor ? Math.max(n.reto.n, entero(r.mayor(e))) : n.reto.n + entero(r.suma(e)); if (n.reto.n < r.meta) return { monedas: 0 }; n.ultimo = d; n.pagos.push('reto:' + d); n.saldo += PREMIOS.reto; return { monedas: PREMIOS.reto };
    });
  }
}
export { PRODUCTOS, PREMIOS };
