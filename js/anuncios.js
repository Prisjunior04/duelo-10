// Anuncios recompensados. Solo se piden en la tienda, solo se ven si el jugador toca el botón y solo pagan cuando el proveedor confirma que se vieron enteros. Aquí no se simula nada.
import C from './anuncios.config.js';
export const TEXTOS = { 'sin-proveedor': 'Sin proveedor de anuncios', cargando: 'Buscando un anuncio…', listo: '', 'sin-anuncio': 'No hay anuncios disponibles ahora', mostrando: 'Anuncio en curso', error: 'No se pudo conectar con los anuncios' };
/** Google H5 Games Ads. `estado(e)` informa; `oferta(ver)` entrega la función que abre el anuncio */
const h5games = {
  valido: c => /^ca-pub-\d{10,20}$/.test(c.cliente),
  carga(c) {
    if (this.p) return this.p; const q = window.adsbygoogle = window.adsbygoogle || []; if (!c.personalizados) q.requestNonPersonalizedAds = 1; window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
    this.p = new Promise((ok, no) => { const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${c.cliente}`; s.dataset.adFrequencyHint = c.frecuencia; if (c.prueba) s.dataset.adbreakTest = 'on'; if (c.infantil) s.dataset.tagForChildDirectedTreatment = '1'; if (c.menorConsentimiento) s.dataset.tagForUnderAgeOfConsent = '1'; s.onload = ok; s.onerror = () => { this.p = null; s.remove(); no(new Error('red')); }; document.head.append(s); window.adConfig({ preloadAdBreaks: 'on', sound: 'on' }); }); return this.p;
  },
  pide(h) { window.adBreak({ type: 'reward', name: 'monedas_tienda', beforeAd: h.abre, afterAd: h.cierra, beforeReward: h.oferta, adDismissed: h.saltado, adViewed: h.visto, adBreakDone: h.fin }); }
};
const PROVEEDORES = { h5games };
export class Anuncios {
  /** `m`: { cobra(clave), silencia(bool), cambia(estado) } */
  constructor(m, c = C) { this.m = m; this.c = c; this.pr = PROVEEDORES[c.proveedor] || null; if (this.pr && !this.pr.valido(c)) this.pr = null; this.estado = this.pr ? 'cargando' : 'sin-proveedor'; this.ver = null; this.n = 0; }
  pon(e) { this.estado = e; this.m.cambia(e); }
  /** al entrar en la tienda: pregunta si hay un anuncio. Todavía no enseña nada */
  async prepara() {
    if (!this.pr || this.ver || this.estado === 'mostrando' || this.pide) return; this.pide = true; this.pon('cargando'); const n = ++this.n, clave = `anuncio:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`, mio = f => (...a) => { if (n === this.n) f(...a); }; let sale = false, listo = false, toca = false;
    try { await this.pr.carga(this.c); } catch (_) { this.pide = false; if (n === this.n) this.pon('error'); return; }
    const lim = setTimeout(mio(() => { if (!listo) { this.pide = false; this.n++; this.pon('sin-anuncio'); } }), 12000);
    this.pr.pide({
      oferta: mio(ver => { listo = true; clearTimeout(lim); this.pide = false; this.ver = () => { toca = true; ver(); }; this.pon('listo'); }),
      abre: mio(() => { sale = true; this.m.silencia(true); this.pon('mostrando'); }), cierra: () => { if (sale) this.m.silencia(false); sale = false; },
      visto: mio(() => { if (toca) this.m.cobra(clave); }), saltado: mio(() => {}),
      fin: mio(() => { clearTimeout(lim); this.pide = false; this.ver = null; this.n++; if (sale) { this.m.silencia(false); sale = false; } this.pon('sin-anuncio'); })
    });
  }
  /** el jugador tocó el botón */
  muestra() { if (this.estado !== 'listo' || !this.ver) return false; const v = this.ver; this.ver = null; this.pon('mostrando'); v(); return true; }
}
