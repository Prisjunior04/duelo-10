// Copia de seguridad: todo el progreso en un código que se puede copiar o guardar en un archivo, y volver a poner en otro teléfono. Sin pantalla: se prueba en Node (pruebas/copia.mjs).
import * as T from './torneo.js';
import * as K from './carrera.js';
import * as D from './diarios.js';
import * as Y from './trayectoria.js';
import * as E from './eventos.js';
import { lee as leeTienda } from './tienda.js';
import { arquero } from './rivales.js';
const PRE = 'duelo10-', MAX_CODIGO = 2e6, MAX_DATOS = 6e6;
/** lo que se copia. Los gráficos y el sonido son de cada teléfono y no viajan */
const LEE = { carrera: K.lee, torneo: T.lee, tienda: leeTienda, diarios: D.lee, trayectoria: Y.lee, eventos: E.lee };
const SUELTAS = ['duelo', 'torneoCfg', 'retoCfg', 'gesto', 'camara', 'reps', 'tutorial', 'idioma'], vale = k => k in LEE || SUELTAS.includes(k) || /^reto-[a-z]{3,20}$/.test(k);
/** todo lo guardado que viaja en la copia: { clave: texto }. `s`: localStorage o algo igual */
export function reune(s) { const o = {}; for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k.startsWith(PRE) && vale(k.slice(PRE.length)) && s.getItem(k)) o[k.slice(PRE.length)] = s.getItem(k); } return o; }
const suma = b => { let h = 0x811c9dc5; for (const x of b) h = Math.imul(h ^ x, 16777619); return (h >>> 0).toString(36).padStart(7, '0'); };
const a64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const de64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/** pasa los bytes por un compresor del navegador y para si el resultado es demasiado grande */
async function pasa(b, F) {
  const w = new Blob([b]).stream().pipeThrough(F).getReader(), L = []; let n = 0;
  for (;;) { const { done, value } = await w.read(); if (done) break; n += value.length; if (n > MAX_DATOS) { w.cancel().catch(() => {}); throw new Error('grande'); } L.push(value); }
  const r = new Uint8Array(n); let i = 0; for (const x of L) { r.set(x, i); i += x.length; } return r;
}
/** código de la copia: KR, versión (1 comprimido, 0 sin comprimir en navegadores antiguos), suma de control y datos */
export async function escribe(d, fecha = Date.now()) {
  const b = new TextEncoder().encode(JSON.stringify({ f: fecha, d })), zip = typeof CompressionStream !== 'undefined', z = zip ? await pasa(b, new CompressionStream('deflate')) : b;
  return `KR${zip ? 1 : 0}.${suma(z)}.${a64(z)}`;
}
/** Lee un código. Devuelve { fecha, d } o lanza un Error con el motivo: 'formato', 'dañada' o 'navegador' (no sabe descomprimir) */
export async function lee(txt) {
  const t = String(txt).replace(/\s+/g, ''), m = t.length < MAX_CODIGO && /^KR([01])\.([0-9a-z]{7})\.([\w-]+)$/.exec(t); if (!m) throw new Error('formato');
  let o; if (m[1] === '1' && typeof DecompressionStream === 'undefined') throw new Error('navegador');
  try { const z = de64(m[3]); if (suma(z) !== m[2]) throw 0; o = JSON.parse(new TextDecoder().decode(m[1] === '1' ? await pasa(z, new DecompressionStream('deflate')) : z)); } catch (_) { throw new Error('dañada'); }
  // el código pudo escribirlo cualquiera: solo entran claves conocidas, con datos que el juego sabe leer y sin etiquetas que acaben en la página
  if (!o || !o.d || typeof o.d !== 'object' || Array.isArray(o.d)) throw new Error('dañada'); const d = {};
  for (const k of Object.keys(o.d)) { if (!vale(k)) continue; const v = o.d[k]; if (typeof v !== 'string' || /[<>]|\\u00(3c|3e)/i.test(v) || k in LEE && !LEE[k](v)) throw new Error('dañada'); d[k] = v; }
  if (!Object.keys(d).length) throw new Error('dañada'); return { fecha: Number.isFinite(o.f) ? o.f : null, d };
}
/** lo más importante de una copia, para enseñarlo antes de cambiar nada */
export function resume(d) {
  const c = d.carrera && K.lee(d.carrera), t = d.tienda && leeTienda(d.tienda);
  return { arquero: c ? arquero(c.yo).n : null, torneos: c ? c.ganados.length : 0, victorias: c ? c.tot.v : 0, saldo: t ? t.saldo : 0, compras: t ? t.tengo.length : 0 };
}
/** Pone una copia en lugar de lo que hay. Si el navegador no la puede guardar entera, deja todo como estaba y devuelve false */
export function pon(s, d) {
  const antes = reune(s), quita = o => { for (const k in o) s.removeItem(PRE + k); }, mete = o => { for (const k in o) { s.setItem(PRE + k, o[k]); if (s.getItem(PRE + k) !== o[k]) throw new Error('guardar'); } };
  try { quita(antes); mete(d); return true; } catch (_) { try { quita(d); mete(antes); } catch (_) {} return false; }
}
