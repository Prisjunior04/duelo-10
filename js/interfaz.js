// Piezas que comparten todas las pantallas: lista de textos, números que suben y marcador de los resultados.
const $ = i => document.getElementById(i);
const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Lista de textos: una opción marcada siempre, que sigue al dedo, al ratón o a las flechas. `texto(botón)` da la línea de abajo */
export function lista(caja, pie, texto) {
  const e = $(caja), marca = b => { if (!b) return; for (const o of e.children) o.classList.toggle('sel', o === b); if (pie) { const p = $(pie), t = texto(b); if (p.textContent !== t) { p.textContent = t; p.classList.remove('nuevo'); void p.offsetWidth; p.classList.add('nuevo'); } } };
  const de = v => { const b = v.target.closest('.op'); if (b && e.contains(b)) marca(b); }; for (const n of ['pointerdown', 'focusin']) e.addEventListener(n, de); e.addEventListener('pointerover', v => { if (v.pointerType === 'mouse') de(v); });
  e.addEventListener('keydown', v => { const d = { ArrowDown: 1, ArrowUp: -1 }[v.key]; if (!d) return; v.preventDefault(); const L = [...e.children].filter(b => !b.hidden), i = L.indexOf(e.querySelector('.sel')); L[(i + d + L.length) % L.length].focus({ focusVisible: true }); });
  return () => marca(e.querySelector('.sel') || e.firstElementChild);
}
/** sube un número desde cero. Tocar la pantalla lo deja en su valor final (ver `salta`) */
export function cuenta(e, v, ms = 600, espera = 0) { if (calmo()) { e.textContent = v; return; } const t0 = performance.now() + espera; e.dataset.fin = v; e.textContent = 0; const f = t => { if (e.dataset.fin === undefined || !e.isConnected) return; const u = Math.max(0, Math.min(1, (t - t0) / ms)); e.textContent = Math.round(v * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(f); else delete e.dataset.fin; }; requestAnimationFrame(f); }
/** marcador grande: cada número entra por su lado */
export const marca = S => `<strong><i>${S.a.goles}</i><u></u><i>${S.b.goles}</i></strong>`;
export const moneda = '<svg class="mon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 7l4.5 5-4.5 5-4.5-5z"/></svg>';
/** resumen del arquero en el partido. Sin tiros al arco no hay porcentaje: se muestra una raya */
export function resumen(S) {
  const s = S.a, gc = S.b.goles, n = s.atajadas + gc;
  return `<div class="res">${[[n, n === 1 ? 'Tiro recibido' : 'Tiros recibidos'], [s.atajadas, s.atajadas === 1 ? 'Atajada' : 'Atajadas'], [gc, gc === 1 ? 'Gol recibido' : 'Goles recibidos'], [n ? Math.round(s.atajadas / n * 100) + '<small>%</small>' : '–', 'De atajadas'], [s.mejor, 'Mejor racha'], [s.vpar ? s.vpar + '<small>km/h</small>' : '–', 'Más fuerte detenido']].map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>`;
}
