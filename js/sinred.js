// Jugar sin internet: registra sw.js, guarda solo lo que ya se usó y, si el jugador lo pide, descarga el juego entero menos la tienda.
const pide = (sw, m, avance) => new Promise((ok, no) => { const c = new MessageChannel(); c.port1.onmessage = e => { if (e.data.fin) ok(e.data); else avance && avance(e.data); }; setTimeout(() => no(new Error('tiempo')), 15 * 60e3); sw.postMessage(m, [c.port2]); });
export const hay = 'serviceWorker' in navigator && isSecureContext;
let listo = null;
/** se llama cuando el juego ya cargó: así guardar archivos no le quita red a la carga */
export function registra() {
  if (!hay) return; listo = navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready); listo.then(r => {
    const L = [location.pathname, ...performance.getEntriesByType('resource').map(q => q.name).filter(u => u.startsWith(location.origin)).map(u => new URL(u).pathname)]; return pide(r.active, { guarda: [...new Set(L)] });          // lo que se cargó antes de que existiera el guardado
  }).catch(e => console.warn('Sin modo sin internet:', e));
}
/** lista de archivos del juego: { mb, archivos }. La escribe herramientas/sin_internet.mjs */
export const lista = () => fetch('sin-internet.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
/** descarga todo. `avance(0..1)`. Devuelve cuántos archivos fallaron */
export async function descarga(avance) { const [r, l] = await Promise.all([listo || Promise.reject(new Error('sw')), lista()]), base = new URL('./', location.href).pathname; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return (await pide(r.active, { guarda: l.archivos.map(a => base + a) }, q => avance(q.n / q.de))).fallos; }
