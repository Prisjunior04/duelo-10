// Diseños de los mandos (Izquierda, Derecha y Atajar por un lado; Mano, Volea y A los pies por otro). Solo cambia el aspecto: los botones, sus sitios y sus eventos son los de siempre.
// Los marcos salen de blender/tienda/mandos.py y las siluetas, de blender/tienda/mandos_iconos.py. El dibujo de cada diseño y sus animaciones están en css/mandos.css.
const $ = i => document.getElementById(i), DURA = 520;
/** color de los iconos: arriba y abajo */
const TINTAS = { espectral: ['#ffffff', '#c9a6ff'], lava: ['#ffffff', '#ffd3a6'], tormenta: ['#ffffff', '#b9c2ff'], oro: ['#fff6d2', '#f0b23a'], hielo: ['#ffffff', '#b4e4ff'] };
export const TIRAS = ['def', 'def_luz', 'atq', 'atq_luz'];
const GUANTE = '<g stroke-width="4.7" fill="none"><path d="M10.2 17 8.6 9.6M14.8 15.5 14.4 5M19.4 15.5 20 5.2M23.6 17 25.4 9M23.5 23.5 29.6 17.2"/></g><path stroke="none" d="M7.8 15.6h18.1l-.9 7.6q-.4 2.6-3 2.6H11.9q-2.6 0-3-2.6z"/><rect stroke="none" x="9" y="27.3" width="15.8" height="4.9" rx="1.2"/>';
const CUERPO = {
  sj: GUANTE, mano: GUANTE, dl: '<path stroke="none" d="M19.5 4.5h8L16.5 17l11 12.5h-8L8.5 17z"/>', dr: '<path stroke="none" d="M14.5 4.5h-8L17.5 17l-11 12.5h8L25.5 17z"/>',
  volea: '<path stroke="none" d="M24.2 31.9Q23.9 32 23.7 31.9Q23.4 31.7 23.1 30.8Q22.7 29.9 21.5 28.3Q20.3 26.6 20 26Q19.8 25.5 19.9 25.1Q19.9 24.7 19.8 24.5Q19.7 24.3 18.9 24.1Q18.2 24 17.8 24.1Q17.4 24.3 15.4 23.8Q13.3 23.4 12.8 23.5Q12.2 23.5 11.5 22.8Q10.7 22 9.6 21.4Q8.5 20.7 8.4 21Q8.3 21.2 8 21.4Q7.8 21.6 7.2 21.4Q6.7 21.3 5.4 19.3Q4.1 17.3 3.7 16.5Q3.3 15.8 3.1 15.1Q2.9 14.4 2.3 13.8Q1.6 13.3 1.6 12.8Q1.6 12.3 1.9 11.8Q2.1 11.3 2.5 11Q2.9 10.8 3.3 10.7Q3.6 10.7 4.5 11.2Q5.5 11.7 5.8 12.3Q6.1 12.9 6 13.3Q5.8 13.8 6.6 14.1Q7.4 14.5 7.8 14.2Q8.1 14 9.4 11Q10.7 8 11.1 7.5Q11.5 7.1 11.6 7.1Q11.8 7.1 11.9 7.8Q12.1 8.5 11.4 9.5Q10.7 10.5 10.5 12Q10.3 13.5 10.1 14.5Q9.8 15.4 10.3 16Q10.8 16.6 11.4 17Q12 17.3 12.4 16.7Q12.8 16 13.5 15.4Q14.2 14.7 14.6 14.6Q15 14.6 16 13.6Q17.1 12.7 17.9 12.5Q18.7 12.3 21.6 12.1Q24.6 11.9 25.5 11.6Q26.4 11.2 27.2 10.7Q28 10.1 28.1 10.3Q28.2 10.6 28 10.8Q27.9 11.1 27.3 11.9Q26.7 12.6 26.4 13.4Q26.1 14.1 25.9 14.3Q25.6 14.4 25.1 14.1Q24.5 13.8 21.9 14.3Q19.3 14.9 19 14.9Q18.7 14.9 18.4 14.7Q18.2 14.5 17.9 14.5Q17.6 14.6 17.3 15.4Q17 16.2 17 16.6Q17 16.9 16.4 18.3Q15.8 19.7 17 20.3Q18.2 20.9 18.3 21.2Q18.5 21.5 19.8 22.3Q21.2 23.1 21.6 23.8Q22 24.4 23.2 26.9Q24.4 29.4 24.7 29.5Q24.9 29.5 25.6 29.5Q26.3 29.4 26.7 29.1Q27.2 28.8 27.3 29.1Q27.3 29.3 26.9 29.9Q26.5 30.5 26 30.7Q25.4 30.8 25 31.3Q24.6 31.7 24.2 31.9Z"/><circle stroke="none" cx="29.6" cy="6.2" r="3.4"/>',
  suelo: '<path stroke="none" d="M8.9 31.8Q8.6 32 8.1 32Q7.5 31.9 6.9 31.3Q6.4 30.7 5.8 30.4Q5.3 30.2 5.1 29.9Q5 29.6 5.3 29.2Q5.5 28.7 6 28.4Q6.5 28.1 7.9 26Q9.4 23.9 9.7 23.5Q10.1 23.2 10.5 23.2Q10.9 23.2 10.3 22.5Q9.7 21.9 8.5 19.9Q7.3 17.8 7.3 17.4Q7.2 17 7.7 15.9Q8.3 14.9 8.6 12.9Q8.8 11 7.9 10.2Q6.9 9.4 6.9 9Q6.8 8.5 7.2 8.1Q7.6 7.8 8.8 7.4Q10.1 7 10.7 6.1Q11.4 5.2 11.4 4.4Q11.5 3.6 11.7 3.1Q11.9 2.7 12.2 2.4Q12.5 2.1 13 2.1Q13.4 2 14 2.3Q14.7 2.5 14.9 2.8Q15.2 3 15.3 3.3Q15.4 3.6 15.2 4.7Q15 5.8 14.6 6.3Q14.1 6.8 13.7 6.8Q13.2 6.8 13.4 7.9Q13.6 9.1 16 8.9Q18.4 8.7 19 8.8Q19.6 9 19.8 9.2Q20 9.4 19.9 9.6Q19.8 9.8 19.4 10Q18.9 10.3 17.6 10.2Q16.3 10 15.1 10.6Q13.9 11.1 13.7 11.6Q13.5 12.1 13.8 12.5Q14.2 12.9 14.3 13.5Q14.4 14.1 14.1 14.4Q13.8 14.8 13.5 14.8Q13.2 14.9 13.1 15.1Q13 15.3 13.1 15.6Q13.1 16 13.6 16.2Q14.1 16.3 14.7 16.8Q15.3 17.3 17.1 19.2Q18.8 21.1 18.8 21.6Q18.8 22 18.6 22.7Q18.4 23.3 16.8 25.8Q15.2 28.4 15.3 28.6Q15.4 28.9 16.7 29.4Q17.9 30 17.4 30.2Q16.8 30.4 15.8 30.3Q14.8 30.1 14 30.3Q13.2 30.4 13 30.2Q12.7 30.1 12.7 29.4Q12.8 28.8 13.4 27.7Q14 26.6 14.6 25Q15.2 23.4 15.6 22.7Q16 22 16.4 21.8Q16.7 21.7 15.9 21.4Q15.2 21.2 14.9 21.3Q14.7 21.3 13.8 21Q12.9 20.6 12.7 20.9Q12.6 21.2 12.7 22.1Q12.8 23 12.7 23.5Q12.5 24 12.2 24.5Q11.8 25 9.8 27.2Q7.7 29.3 7.7 29.7Q7.8 30.1 8 30.6Q8.2 31.1 8.7 31.3Q9.2 31.6 8.9 31.8Z"/><circle stroke="none" cx="28.2" cy="28.2" r="3.8"/>'
};
const icono = (b, clave) => `<svg class="ip" viewBox="0 0 34 34" aria-hidden="true">${CUERPO[b] ? `<g fill="url(#mi-${clave})" stroke="url(#mi-${clave})">${CUERPO[b]}</g>` : ''}</svg>`;
const DEF = [['dl', 'Izquierda'], ['sj', 'Atajar'], ['dr', 'Derecha']], ATQ = [['mano', 'Mano'], ['volea', 'Volea'], ['suelo', 'A los pies']], GRUPOS = [['def', DEF], ['atq', ATQ]];
const boton = (g, b) => g === 'def' ? $(b) : $('atq').querySelector(`[data-gesto=${b}]`);
/** destello propio del diseño. Dura medio segundo aunque el toque sea muy corto */
function pulsa(e) { const b = e.target.closest && e.target.closest('.mandos button'); if (!b) return; b.classList.remove('pulso'); void b.offsetWidth; b.classList.add('pulso'); clearTimeout(b.pu); b.pu = setTimeout(() => b.classList.remove('pulso'), DURA); }
export function prepara() {
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(TINTAS).map(([k, [a, b]]) => `<linearGradient id="mi-${k}" gradientUnits="userSpaceOnUse" x1="0" y1="3" x2="0" y2="32"><stop offset=".25" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs></svg>`);
  document.addEventListener('pointerdown', pulsa, { passive: true });
}
let puesto = null;
/** viste los dos grupos con un diseño, o con null vuelve al original */
export function viste(clave) {
  if (clave === puesto) return; puesto = clave;
  for (const [g, L] of GRUPOS) {
    const c = $(g); c.classList.toggle('mandos', !!clave); if (clave) c.dataset.diseno = clave; else delete c.dataset.diseno;
    for (const [b] of L) { const e = boton(g, b); for (const x of e.querySelectorAll('.ip,.fx')) x.remove(); e.classList.remove('pulso'); if (clave) e.lastElementChild.insertAdjacentHTML('beforebegin', `<i class="fx" aria-hidden="true"></i>${icono(b, clave)}`); }
  }
}
/** los dos grupos, cada uno en su recuadro, para la tienda. Se pueden tocar para ver el efecto; no juegan */
export function muestra(clave) {
  const original = clave === 'original', f = (g, L) => L.map(([b, t], i) => `<button type="button" tabindex="-1" class="m-${b}"${g === 'atq' ? ` aria-checked="${!i}"` : ''}>${original ? boton(g, b).querySelector('svg:not(.ip)').outerHTML : `<i class="fx"></i>${icono(b, clave)}`}<span>${t}</span></button>`).join('');
  return `<div class="mv" aria-hidden="true">${GRUPOS.map(([g, L]) => `<figure class="mv-${g}"><figcaption>${g === 'def' ? 'Arquero' : 'Pateador'}</figcaption><div><div class="${g === 'def' ? 'bot' : 'm-atq'}${original ? '' : ' mandos'}" data-diseno="${clave}">${f(g, L)}</div></div></figure>`).join('')}</div>`;
}
/** ajusta la vista previa al hueco que haya. Medidas de cada grupo con sus adornos */
const TAM = { def: [208, 214], atq: [262, 112] };
export function ajusta(caja) { for (const f of caja.querySelectorAll('.mv figure')) { const [w, h] = TAM[f.classList.contains('mv-def') ? 'def' : 'atq'], q = f.firstElementChild.offsetHeight; f.style.setProperty('--e', Math.min(1.5, f.clientWidth / w, (f.clientHeight - q) / h).toFixed(3)); } }
