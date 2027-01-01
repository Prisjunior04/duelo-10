// Pantalla de la tienda: categorías, filtros, rejilla de productos, vista previa y confirmación. La economía está en tienda.js.
import { ATAJADAS, PRODUCTOS, CATEGORIAS, RAREZAS, ZONAS, enZona, producto } from './catalogo.js';
import { GRATIS, PREMIOS, REGALOS } from './precios.js';
import { TEXTOS } from './anuncios.js';
import { ARQUEROS } from './rivales.js';
import { carta, amplia, cartaDe } from './cartaUI.js';
import { RAREZAS_CARTA } from './cartas.js';
import { cuenta } from './interfaz.js';
import { muestra, ajusta } from './mandos.js';
import { ESPECIALES, bonoDe } from './especiales.js';
const $ = i => document.getElementById(i), n = v => String(v).replace(/\B(?=(\d{3})+$)/g, '.'), MO = '<i class="mo" aria-hidden="true"></i>', ESTADO = { disponible: 'Disponible', comprado: GRATIS.todo ? 'Gratis' : 'Comprado', equipado: 'Equipado' };
const ERROR = { saldo: 'No te alcanzan las monedas', repetido: 'Ya lo tienes', precio: 'El precio cambió. Revísalo y confirma otra vez', guardar: 'No se pudo guardar en este navegador. No se cobró nada', falta: 'Todavía no lo tienes' };
export class MenuTienda {
  constructor(menus) {
    this.m = menus; this.api = menus.api; this.cat = 'pack'; this.id = 'pack_lava'; this.zona = ''; const T = this.t = this.api.tienda;
    $('tiC').innerHTML = [['mio', 'Mi colección'], ['cartas', 'Mis cartas'], ...CATEGORIAS].map(([k, t]) => `<button role="tab" data-cat="${k}">${t}</button>`).join('');
    $('tiZ').innerHTML = ZONAS.map(([k, t]) => `<button data-z="${k}">${t}</button>`).join('');
    $('tiR').insertAdjacentHTML('beforeend', RAREZAS.map((r, i) => `<option value="${i}">${r}</option>`).join(''));
    const clic = (i, s, f) => $(i).addEventListener('click', e => { const b = e.target.closest(s); if (b && !b.disabled) { this.api.sonido(); f(b); } });
    clic('tiC', '[data-cat]', b => { const c = this.cat === 'cartas'; this.cat = b.dataset.cat; this.rejilla(true); this.centra(); if (this.cat === 'cartas') this.miraCarta(this.car || this.m.yo); else if (c) this.mira(this.id); }); clic('tiZ', '[data-z]', b => { this.zona = b.dataset.z; this.rejilla(true); }); clic('tiG', '[data-id]', b => this.mira(b.dataset.id)); clic('tiG', '[data-carta]', b => this.miraCarta(b.dataset.carta)); clic('tiF', '[data-id]', b => this.mira(b.dataset.id)); clic('tiF', '[data-acc]', b => this.accion(b.dataset.acc));
    for (const i of ['tiE', 'tiR']) $(i).addEventListener('change', () => this.rejilla()); clic('tiS', 'button', () => this.ganar()); clic('tiA', 'button', () => { this.api.anuncios.muestra(); });
    $('tiD').addEventListener('click', e => { if (e.target === $('tiD')) return this.cierra(); const b = e.target.closest('[data-d]'); if (!b) return; this.api.sonido(); b.dataset.d === 'si' ? this.confirma() : this.cierra(); });
    const V = $('tiV'); if (window.ResizeObserver) new ResizeObserver(() => ajusta(V)).observe(V); let q = null; V.addEventListener('pointerdown', e => { if (e.target.closest('.mv,.kc')) return; V.setPointerCapture(e.pointerId); q = [e.clientX, e.clientY]; $('p-tienda').classList.add('gira'); }); V.addEventListener('pointermove', e => { if (!q) return; this.api.gira(e.clientX - q[0], e.clientY - q[1]); q = [e.clientX, e.clientY]; }); for (const x of ['pointerup', 'pointercancel']) V.addEventListener(x, () => { q = null; $('p-tienda').classList.remove('gira'); });
    V.addEventListener('click', e => { if (e.target.closest('.kc')) this.accion('grande'); });
    T.alCambiar(() => { this.saldo(); if (this.m.p === 'tienda') this.refresca(); });
  }
  entra() { this.m.en = 'tienda'; this.saldo(); this.rejilla(true); if (this.cat === 'cartas') this.miraCarta(this.car || this.m.yo); else this.mira(this.id); this.centra(); this.api.anuncios.prepara(); this.anuncio(); }
  /** saldo en la portada y en la cabecera */
  saldo() { const s = n(this.t.saldo); $('tiB').querySelector('b').textContent = s; $('inT').querySelector('em b').textContent = s; }
  rejilla(arriba) {
    const ca = this.cat === 'cartas'; $('tiE').parentElement.hidden = ca; $('tiG').classList.toggle('cartas', ca); const E = $('tiE').value, R = $('tiR').value, mio = this.cat === 'mio', L = PRODUCTOS.filter(p => (mio ? !p.piezas && this.t.tiene(p.id) : p.cat === this.cat && (this.cat !== 'acc' || enZona(p, this.zona))) && (!E || (E === 'comprado' ? this.t.tiene(p.id) : this.t.estado(p.id) === E)) && (R === '' || p.rareza === +R)); if (mio) L.sort((a, b) => this.t.equipado(b.id) - this.t.equipado(a.id));
    for (const b of $('tiC').children) b.setAttribute('aria-selected', b.dataset.cat === this.cat); $('tiZ').hidden = this.cat !== 'acc'; for (const b of $('tiZ').children) b.setAttribute('aria-pressed', b.dataset.z === this.zona);
    $('tiG').innerHTML = ca ? this.cartas().map(([k, d]) => `<button class="cta" data-carta="${k}">${carta(d, { mini: true })}${k === 'mia' ? '<b>Tu carrera</b>' : ''}</button>`).join('') : L.map(p => `<button class="prod r${p.rareza}${p.cat === 'atajada' ? ' ata' : ''}" data-id="${p.id}"><img src="${p.mini}" alt="" width="480" height="360" loading="lazy" decoding="async"><b>${p.nombre}</b><span></span></button>`).join('') || '<p>No hay productos con estos filtros.</p>'; if (arriba) $('tiG').scrollTop = 0; this.marcas();
  }
  /** deja a la vista la categoría elegida */
  centra() { const b = $('tiC').querySelector('[aria-selected=true]'); if (b) b.scrollIntoView({ block: 'nearest' }); }
  marcas() { for (const b of $('tiG').querySelectorAll('[data-id]')) { const id = b.dataset.id, e = this.t.estado(id), t = e === 'disponible' ? MO + n(this.t.precio(id)) : ESTADO[e]; b.dataset.e = e; b.setAttribute('aria-pressed', id === this.id); const s = b.lastElementChild; if (s.dataset.t !== t) { s.innerHTML = t; s.dataset.t = t; } } }
  refresca() { this.marcas(); this.ficha(); }
  async mira(id) {
    this.id = id; this.refresca(); const p = producto(id), V = $('tiV'), c = p.cat === 'tarjeta', m = p.cat === 'mandos'; V.innerHTML = c ? carta(cartaDe(this.m.yo), { marco: id, viva: true, clase: 'entra' }) : m ? muestra(p.clave) : ''; V.classList.toggle('conmandos', m); if (m) ajusta(V); V.classList.add('espera_'); let mal = false; try { await this.api.mira(id); } catch (_) { mal = true; }
    if (this.id !== id || this.cat === 'cartas') return; V.classList.remove('espera_'); if (mal && !p.gratis) V.innerHTML = `<img class="plan" src="${p.mini}" alt=""><p>No se pudo cargar el modelo. Revisa la conexión.</p>`;
  }
  /** la carta de tu arquero de carrera, con sus atributos de ahora, y las de los ocho arqueros */
  cartas() { const c = this.api.carrera; return [...(c ? [['mia', cartaDe(c.yo, { st: c.st })]] : []), ...ARQUEROS.map(a => [a.id, cartaDe(a.id)]).sort((a, b) => b[1].val - a[1].val)]; }
  async miraCarta(k) {
    const L = this.cartas(), d = (L.find(x => x[0] === k) || L[0]); this.car = d[0]; this.d = d[1]; const V = $('tiV'); V.classList.remove('conmandos', 'espera_'); V.innerHTML = carta(this.d, { marco: this.marcoDe(this.car), viva: true, clase: 'entra' }); this.refresca(); try { await this.api.mira('tarjeta_real'); } catch (_) { /* sin escena de fondo la carta se ve igual */ }
  }
  /** el marco comprado adorna las cartas de tu arquero; las demás conservan el de su rareza */
  marcoDe(k) { return k === 'mia' || k === this.m.yo ? this.t.puesto('tarjeta') : null; }
  fichaCarta() {
    const d = this.d; if (!d) return; for (const b of $('tiG').children) b.setAttribute('aria-pressed', b.dataset.carta === this.car); $('tiF').className = 'kr' + d.rareza;
    $('tiF').innerHTML = `<div class="tiN"><span class="rar">${RAREZAS_CARTA[d.rareza][1]}</span><span>Valoración ${d.val}</span></div><h3>${d.nombre}</h3><p>${this.car === 'mia' ? 'Tu arquero de la carrera. La carta sube cuando mejoras sus atributos.' : `Portero, ${d.pais[1]}. ${d.club[1]}`}</p><div class="dos"><button class="pri" data-acc="grande">Ver en grande</button></div>`;
  }
  ficha() {
    if (this.cat === 'cartas') return this.fichaCarta();
    const p = producto(this.id), T = this.t, e = T.estado(p.id), c = T.precio(p.id), lista = p.piezas && !T.tiene(p.id) && c < p.precio;
    $('tiF').className = 'r' + p.rareza; $('tiF').innerHTML = `<div class="tiN"><span class="rar">${RAREZAS[p.rareza]}</span><span>${ESTADO[e]}</span></div><h3>${p.nombre}</h3>${ESPECIALES[p.clave] && p.cat === 'atajada' ? `<div class="bono"><b>+${Math.round((bonoDe(e === 'equipado' ? ATAJADAS.filter(q => T.equipado(q)).length : 1) - 1) * 100)} %</b><span>${ESPECIALES[p.clave].mejora}</span></div>` : ''}<p>${p.desc}</p>` + (p.piezas ? `<div class="pzs">${p.piezas.map(q => { const x = producto(q), t = T.tiene(q); return `<button data-id="${q}" class="${t ? 'si' : ''}" aria-label="${x.nombre}${t ? ', ya lo tienes' : ''}"><img src="${x.mini}" alt=""></button>`; }).join('')}</div>` : '')
      + `<div class="dos">${p.cat === 'tarjeta' ? '<button class="sec" data-acc="grande">Ampliar</button>' : ''}${e === 'disponible' ? `<button class="pri" data-acc="compra">Comprar ${MO}${n(c)}${lista ? ` <s>${n(p.precio)}</s>` : ''}</button>` : e === 'comprado' ? '<button class="pri" data-acc="equipa">Equipar</button>' : p.gratis ? '<button class="sec" disabled>Equipado</button>' : p.cat === 'mandos' ? '<button class="sec" disabled>Equipado</button><button class="sec" data-acc="quita">Quitar</button>' : '<button class="sec" data-acc="quita">Quitar</button>'}</div>`;
  }
  accion(a) {
    if (a === 'grande') return void (this.cat === 'cartas' ? amplia(this.d, { marco: this.marcoDe(this.car) }) : amplia(cartaDe(this.m.yo), { marco: this.id }));
    if (a === 'compra') return this.pregunta(); const r = this.t[a](this.id); if (!r.ok) return this.m.aviso(ERROR[r.error] || 'No se pudo hacer'); this.api.equipa(); this.m.aviso(producto(this.id).sitio === 'patada' ? a === 'equipa' && !producto(this.id).gratis ? 'Equipada. Así le pegarás al balón en el suelo' : 'Vuelve la patada original' : producto(this.id).cat === 'atajada' ? a === 'equipa' && !producto(this.id).gratis ? 'Equipada. Su +20 % se suma al de las demás' : 'Vuelven las atajadas originales' : a === 'equipa' ? 'Equipado. Lo verás en tu próximo partido' : 'Vuelve el diseño original');
  }
  dialogo(h) { $('tiD').firstElementChild.innerHTML = h; $('tiD').hidden = false; const b = $('tiD').querySelector('.pri,.sec'); if (b) b.focus({ preventScroll: true }); }
  /** devuelve true si había algo que cerrar */
  cierra() { const a = !$('tiD').hidden; $('tiD').hidden = true; this.visto = null; return a; }
  pregunta() {
    const p = producto(this.id), c = this.t.precio(p.id), s = this.t.saldo; if (s < c) return this.ganar(c - s); this.visto = c; const ya = p.piezas ? p.piezas.filter(q => this.t.tiene(q)).length : 0;
    this.dialogo(`<img src="${p.mini}" alt=""><div><h3 id="tiDt">¿Comprar ${p.nombre}?</h3><p>Cuesta ${MO}<b>${n(c)}</b>. Te quedarán ${n(s - c)}.</p>${ya ? `<p>Ya tienes ${ya} de ${p.piezas.length} piezas: su parte está descontada.</p>` : ''}</div><div class="dos"><button class="sec" data-d="no">Cancelar</button><button class="pri" data-d="si">Comprar</button></div>`);
  }
  confirma() { if (this.visto === null || this.visto === undefined) return; const r = this.t.compra(this.id, this.visto); this.cierra(); if (!r.ok) { this.refresca(); return this.m.aviso(ERROR[r.error] || 'No se pudo comprar'); } this.api.audio.suena('desbloqueo', { v: .7 }); if (producto(this.id).cat === 'atajada') { this.api.equipa(); this.m.aviso(`${producto(this.id).nombre}: comprada y equipada`); } else this.m.aviso(`${producto(this.id).nombre} ya es tuyo`); }
  /** cómo se consiguen monedas; `falta`: lo que le falta para lo que quería comprar */
  ganar(falta) {
    const f = (a, b) => `<div class="est"><span>${a}</span><em>${MO}${b}</em></div>`; this.dialogo(`<div><h3 id="tiDt">${falta ? `Te faltan ${n(falta)} monedas` : 'Cómo ganar monedas'}</h3>${f('Ganar un partido', PREMIOS.victoria)}${f('Ganar un torneo', PREMIOS.campeonato)}${f('Cumplir un reto diario', PREMIOS.reto)}${f('Entrar cada día, hasta', REGALOS.dia7)}${f('Metas del evento semanal, hasta', REGALOS.evento3)}${f('Ver un anuncio completo, si quieres', PREMIOS.anuncio)}<p>Todo se puede conseguir jugando.</p></div><div class="dos"><button class="pri" data-d="no">Entendido</button></div>`);
  }
  anuncio() { const e = this.api.anuncios.estado, A = $('tiA'); A.querySelector('button').disabled = e !== 'listo'; A.querySelector('span').textContent = TEXTOS[e]; }
  /** monedas del resultado, en el acta y en la premiación */
  monedas(L) { if (L.length > 2) { const g = new Map(); for (const [q, v] of L) { const k = /^Reto /.test(q) ? 'Retos' : /^Evento/.test(q) ? 'Evento' : q; g.set(k, (g.get(k) || 0) + v); } L = [...g]; } const t = L.reduce((s, x) => s + x[1], 0); for (const i of ['finM', 'caM']) { const e = $(i); e.hidden = !t; e.innerHTML = t ? `${MO}<b>+<i>${t}</i></b><span>${L.map(([a, v]) => `${a} +${v}`).join(' · ')}</span>` : ''; if (t && i === 'finM') cuenta(e.querySelector('b i'), t, 700, 500); } }
  /** carta de quien juega, para la presentación y el resultado. `o`: atributos de carrera o ficha del rival; `mia`: lleva el marco equipado */
  marco(caja, id, o = {}, mia = true) { $(caja).innerHTML = carta(cartaDe(id, o), { marco: mia ? this.t.puesto('tarjeta') : null, mini: true, viva: true, clase: 'entra' }); }
}
