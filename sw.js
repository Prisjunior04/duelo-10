// Guarda en el teléfono lo que el juego va usando para poder jugar sin internet. Con conexión manda siempre la red: una versión nueva nunca queda tapada por la guardada.
const CAJA = 'keeper-rush-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('keeper-rush-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
/** clave sin parámetros: ?depura o ?sonido son la misma página */
const clave = u => { const q = new URL(u, self.location); return q.origin + (q.pathname.endsWith('/index.html') ? q.pathname.slice(0, -10) : q.pathname); };
/** guarda solo si cambió, para no escribir lo mismo en cada partida */
async function guarda(k, r) { if (r.status !== 200 || r.type !== 'basic') return; const c = await caches.open(CAJA), v = await c.match(k), t = r.headers.get('etag') || r.headers.get('last-modified'); if (v && t && t === (v.headers.get('etag') || v.headers.get('last-modified'))) return; await c.put(k, r); }
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(self.location.origin) || q.headers.has('range')) return; const k = clave(q.url);
  e.respondWith(fetch(q).then(r => { const c = r.clone(); e.waitUntil(guarda(k, c).catch(() => {})); return r; }, async x => { const v = await caches.match(k); if (v) return v; throw x; }));
});
self.addEventListener('message', e => {
  const L = e.data && e.data.guarda, p = e.ports[0]; if (!Array.isArray(L)) return; let n = 0, fallos = 0; const de = L.length, cola = L.slice();
  const uno = async () => { for (let u; (u = cola.shift()) !== undefined;) { const k = clave(u); try { if (!k.startsWith(self.location.origin)) throw 0; const r = await fetch(k); if (r.ok) await guarda(k, r); else throw 0; } catch (_) { if (!await caches.match(k)) fallos++; } n++; if (p) p.postMessage({ n, de }); } };
  e.waitUntil(Promise.all([uno(), uno(), uno(), uno()]).then(() => p && p.postMessage({ fin: true, fallos })));
});
