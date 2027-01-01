// Monedas, inventario y equipamiento. No toca la página: se prueba con Node (pruebas/tienda.mjs).
import { GRATIS, PREMIOS, REGALOS } from './precios.js';
import { ATAJADAS, PRODUCTOS, SITIOS, producto } from './catalogo.js';
const CLAVE = 'tienda', VERSION = 1, PAGOS = 600;
export const vacia = () => ({ v: VERSION, saldo: 0, tengo: [], puesto: {}, pagos: [] });
const entero = x => Number.isSafeInteger(x) && x >= 0 ? x : 0;
/** lee lo guardado y descarta lo que no cuadre; devuelve null si el texto no es una tienda */
export function lee(txt) {
  let o; try { o = JSON.parse(txt); } catch (_) { return null; } if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const s = vacia(), lista = x => Array.isArray(x) ? x.filter(q => typeof q === 'string') : []; s.saldo = entero(o.saldo); s.tengo = [...new Set(lista(o.tengo))]; s.pagos = lista(o.pagos).slice(-PAGOS);          // lo comprado se conserva aunque esta versión no conozca el producto
  const puesto = { ...(o.puesto && typeof o.puesto === 'object' ? o.puesto : {}) }; if (ATAJADAS.includes(puesto.atajada)) puesto[puesto.atajada] = puesto.atajada;          // antes las especiales compartían un solo hueco
  for (const h of SITIOS) { const p = producto(puesto[h]); if (p && p.sitio === h && (GRATIS.todo || s.tengo.includes(p.id))) s.puesto[h] = p.id; }
  return s;
}
export class Tienda {
  /** `store`: { get(k), set(k, v) } */
  constructor(store) { this.store = store; this.oyen = []; this.s = vacia(); this.recarga(); }
  recarga() { const t = this.store.get(CLAVE), s = t ? lee(t) : vacia(); if (!s) this.store.set(CLAVE + '-dañada', t); this.s = s || vacia(); }
  alCambiar(f) { this.oyen.push(f); }
  avisa() { for (const f of this.oyen) f(this); }
  /** toda operación parte de lo que hay en el disco (puede haber otra pestaña) y solo vale si se pudo guardar */
  cambia(f) {
    this.recarga(); const n = structuredClone(this.s), r = f(n); if (r.ok === false) return r;
    const t = JSON.stringify(n); this.store.set(CLAVE, t); if (this.store.get(CLAVE) !== t) return { ok: false, error: 'guardar' }; this.s = n; this.avisa(); return { ok: true, ...r };
  }
  get saldo() { return this.s.saldo; }
  tiene(id) { const p = producto(id); return !!p && (GRATIS.todo || !!p.gratis || (p.piezas ? p.piezas.every(q => this.tiene(q)) : this.s.tengo.includes(id))); }
  /** producto puesto en un hueco, o null si va el original */
  puesto(h) { return this.s.puesto[h] || null; }
  equipado(id) { const p = producto(id); return !p ? false : p.gratis ? !this.puesto(p.sitio) && !(p.sitio === 'atajada' && ATAJADAS.some(h => this.puesto(h))) : p.piezas ? this.tiene(id) && p.piezas.every(q => this.equipado(q)) : this.puesto(p.sitio) === id; }
  estado(id) { return this.equipado(id) ? 'equipado' : this.tiene(id) ? 'comprado' : 'disponible'; }
  /** lo que falta por pagar. En un paquete se descuenta la parte de cada pieza que ya se tiene */
  precio(id) {
    const p = producto(id); if (!p || this.tiene(id)) return 0; if (!p.piezas) return p.precio;
    const v = q => producto(q).precio, todo = p.piezas.reduce((a, q) => a + v(q), 0), falta = p.piezas.filter(q => !this.tiene(q)).reduce((a, q) => a + v(q), 0); return Math.min(falta, Math.ceil(p.precio * falta / todo / 5) * 5);
  }
  /** `visto`: precio que se mostró al confirmar; si cambió entretanto, no se cobra. Una atajada especial queda equipada en la misma operación */
  compra(id, visto) {
    const p = producto(id); if (!p) return { ok: false, error: 'producto' };
    return this.cambia(n => {
      if (this.tiene(id)) return { ok: false, error: 'repetido' }; const c = this.precio(id); if (!Number.isSafeInteger(c) || c <= 0) return { ok: false, error: 'producto' }; if (visto !== undefined && visto !== c) return { ok: false, error: 'precio', precio: c }; if (n.saldo < c) return { ok: false, error: 'saldo', falta: c - n.saldo };
      const nuevas = (p.piezas || [id]).filter(q => !n.tengo.includes(q)); n.saldo -= c; n.tengo.push(...nuevas); if (p.cat === 'atajada') n.puesto[p.sitio] = id; return { precio: c, nuevas };
    });
  }
  equipa(id) { const p = producto(id); return this.cambia(n => { if (!p || !this.tiene(id)) return { ok: false, error: 'falta' }; if (p.gratis) for (const h of p.sitio === 'atajada' ? [p.sitio, ...ATAJADAS] : [p.sitio]) delete n.puesto[h]; else for (const q of p.piezas || [id]) n.puesto[producto(q).sitio] = q; return {}; }); }
  quita(id) { const p = producto(id); return this.cambia(n => { if (!p) return { ok: false, error: 'producto' }; for (const q of p.piezas || [id]) { const h = producto(q).sitio; if (n.puesto[h] === q) delete n.puesto[h]; } return {}; }); }
  pagado(clave) { return this.s.pagos.includes(clave); }
  /** paga una sola vez por `clave` */
  paga(clave, tipo) { const c = PREMIOS[tipo] || REGALOS[tipo]; return this.cambia(n => { if (!clave || !c || n.pagos.includes(clave)) return { ok: false, error: 'pagado' }; n.pagos.push(clave); if (n.pagos.length > PAGOS) n.pagos.splice(0, n.pagos.length - PAGOS); n.saldo += c; return { monedas: c }; }); }
}
export { PRODUCTOS, PREMIOS };
