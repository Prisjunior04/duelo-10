// Idioma. El juego está escrito en español; en inglés esta capa cambia cada texto al aparecer en pantalla, así ninguna otra parte tiene que saber de idiomas.
// La primera vez se usa el del teléfono y después el que se elija en Ajustes. Los textos están en ingles.js, que en español ni se descarga.
const CLAVE = 'duelo10-idioma', ATR = ['aria-label', 'title', 'placeholder', 'alt'], hay = typeof document !== 'undefined';
function elige() {
  if (!hay) return 'es'; let g = null; try { g = localStorage.getItem(CLAVE); } catch (_) { /* sin guardado */ }
  if (g === 'es' || g === 'en') return g; if (location.hash.includes('prueba')) return 'es';
  const L = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'es']; return L.some(l => /^es\b/i.test(l)) ? 'es' : 'en';
}
export const idioma = elige();
export const pon = i => { try { localStorage.setItem(CLAVE, i); } catch (_) { /* sin guardado */ } };
const LETRA = /[a-záéíóúñ]/i, mayus = s => s.toUpperCase();
/** 1,3 -> 1.3 · 1.250 -> 1,250 · 50 % -> 50% */
const cifras = s => s.replace(/\d+(?:[.,]\d+)+/g, n => /^\d{1,3}(\.\d{3})+$/.test(n) ? n.replace(/\./g, ',') : /^\d+,\d{1,2}$/.test(n) ? n.replace(',', '.') : n).replace(/(\d) %/g, '$1%');
/** traductor a partir del texto de ingles.js. Se prueba solo, sin navegador */
export function crea(textos) {
  const D = new Map(), X = new Map(), M = new Map(), P = [], ya = new Map();
  for (const l of textos.split('\n')) {
    const i = l.indexOf('|'); if (i < 0) continue; let k = l.slice(0, i), v = l.slice(i + 1); const c = /^#(\w+)>(.+)$/.exec(k); if (c) { X.set(c[1] + '>' + c[2], v); continue; }
    if (!/[§¤]/.test(k)) { D.set(k, v); M.set(mayus(k), mayus(v)); continue; }
    let n = 0; if (!/§\d/.test(v)) v = v.replace(/§/g, () => '§' + ++n); P.push([new RegExp('^' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/§/g, '(.+?)').replace(/¤/g, '([\\d.,]+)') + '$'), v, k.replace(/[§¤]/g, '').length]);
  }
  P.sort((a, b) => b[2] - a[2]);
  const directo = s => { if (D.has(s)) return D.get(s); if (M.has(s)) return M.get(s); const a = mayus(s[0]) + s.slice(1); if (a !== s && D.has(a)) { const t = D.get(a); return t[0].toLowerCase() + t.slice(1); } return null; };
  function porPatron(s, hondo) { // de la frase más larga a la más corta; la misma puede ir en minúscula o con punto final
    const a = mayus(s[0]) + s.slice(1), F = [s], baja = x => x[0].toLowerCase() + x.slice(1); if (a !== s) F.push(a); if (/[^.]\.$/.test(s)) F.push(...F.map(x => x.slice(0, -1)));
    for (const [r, v] of P) for (const f of F) { const m = r.exec(f); if (!m) continue; const t = cifras(v.replace(/§(\d)/g, (_, i) => busca(m[i], hondo + 1) ?? cifras(m[i]))) + (f.length < s.length ? '.' : ''); return f[0] === s[0] ? t : baja(t); }
    return null;
  }
  /** null si no hay forma de traducirlo */
  function busca(s, hondo = 0) {
    if (!LETRA.test(s)) return cifras(s); const d = directo(s); if (d !== null) return d; if (hondo > 5) return null;
    const p = porPatron(s, hondo); if (p !== null) return p;
    for (const sep of [' · ', '. ', ': ', ', ', ' + ', ' ']) { // por partes; con espacios solo si se sueltan números o signos del final, como «Retos +180»
      if (sep === ' ') { const m = /^(.*?[^\s\d+–-])((?:\s*[+–-]?[\d.,]+(?:[–-]\d+)?)|[.!:,]+)$/.exec(s); if (m) { const a = busca(m[1], hondo + 1); if (a !== null) return a + cifras(m[2]); } break; }
      if (!s.includes(sep)) continue; const Q = s.split(sep), L = []; for (let i = 0; i < Q.length;) { let j = Q.length - (i ? 0 : 1); for (; j > i + 1; j--) { const x = Q.slice(i, j).join(sep); if (directo(sep === '. ' && j < Q.length ? x + '.' : x) !== null) break; } j = Math.max(j, i + 1); L.push(Q.slice(i, j).join(sep)); i = j; } // cada parte, lo más larga que se conozca
      const T = L.map((x, i) => x ? busca(sep === '. ' && i < L.length - 1 ? x + '.' : x, hondo + 1) ?? busca(x, hondo + 1) : ''); if (T.some(x => x !== null)) return T.map((x, i) => x === null ? cifras(L[i]) : sep === '. ' && i < L.length - 1 ? x.replace(/\.$/, '') : x).join(sep);
    }
    return null;
  }
  /** `ids`: identificadores de los elementos que contienen el texto */
  const tr = (s, ids) => { const t = s.trim(); if (!t) return s; if (ids) for (const i of ids) { const v = X.get(i + '>' + t); if (v) return s.replace(t, v); } let r = ya.get(t); if (r === undefined) { r = busca(t.replace(/\s+/g, ' ')) ?? cifras(t); if (ya.size > 4000) ya.clear(); ya.set(t, r); } return r === t ? s : s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0]; };
  tr.sabe = s => busca(s.trim().replace(/\s+/g, ' ')) !== null; tr.ids = new Set([...X.keys()].map(k => k.split('>')[0])); return tr;
}
let trad = null; if (idioma === 'en') try { trad = crea((await import('./ingles.js')).TEXTOS); } catch (e) { console.warn('Sin inglés:', e); }          // sin conexión y sin haberlo descargado, se juega en español
export const tr = s => trad ? trad(s) : s;
/** para las fechas */
export const local = trad ? 'en' : 'es';
if (trad) {
  document.documentElement.lang = 'en'; const puesto = new WeakMap(), FUERA = 'script,style,textarea,[lang]:not(html)';
  const dentro = e => { const L = []; for (; e; e = e.parentElement) if (e.id && trad.ids.has(e.id)) L.push(e.id); return L; };
  const texto = n => { const s = n.data; if (puesto.get(n) === s || !n.parentElement || n.parentElement.closest(FUERA)) return; const t = trad(s, dentro(n.parentElement)); puesto.set(n, t); if (t !== s) n.data = t; };
  const atributo = (e, a) => { const s = e.getAttribute(a); if (!s) return; let m = puesto.get(e); if (!m) puesto.set(e, m = {}); if (m[a] === s) return; const t = trad(s); m[a] = t; if (t !== s) e.setAttribute(a, t); };
  const SEL = ATR.map(a => `[${a}]`).join(), nodo = n => { if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll(SEL)]) for (const a of ATR) atributo(e, a); const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); while (w.nextNode()) texto(w.currentNode); };
  nodo(document.body); new MutationObserver(L => { for (const m of L) if (m.type === 'childList') m.addedNodes.forEach(nodo); else if (m.type === 'characterData') texto(m.target); else atributo(m.target, m.attributeName); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATR });
}
