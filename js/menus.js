// Pantallas: menú, elección de arquero, reglas, cuadro, duelo rápido, presentación, acta del partido y premiación.
import { ARQUEROS, persona, ATRIBUTOS, arquero } from './rivales.js';
import * as T from './torneo.js';
import { pantalla } from './controles.js';
import { MenuTienda } from './tiendaUI.js';
import { MenuCarrera, PAGINAS } from './carreraUI.js';
import { Museo } from './museo.js';
import { media, CLAVES } from './carrera.js';
import { carta, amplia, cartaDe, colorCarta } from './cartaUI.js';
import { CLIMAS } from './clima.js';
import { lista, cuenta, marca, resumen } from './interfaz.js';
import { hoy, faltan } from './diarios.js';
import { PREMIOS, REGALOS } from './precios.js';
import { quedan, DIAS } from './eventos.js';
import { MenuCopia } from './copiaUI.js';
import * as compartir from './compartir.js';
import * as sinred from './sinred.js';
import { tr, idioma, pon as ponIdioma } from './idioma.js';
import { Reto, ZONAS, TIROS_RONDA, nombre, pista } from './retos.js';
import { INTENTOS, marcaDe } from './dianas.js';
import { TANDA, marcas as marcasP } from './penales.js';
import { ENTRENOS, esEntreno, NIVELES as NIVELES_E, marcas, PREMIO } from './entrenos.js';
const $ = i => document.getElementById(i), color = a => `--k:${a.c[0]};--k2:${a.c[1]}`, foto = id => `assets/retratos/${id}.webp`;
const NIVELES = [['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil']], REGLAS = [['goles', 'Por goles'], ['tiempo', 'Por tiempo']], TIEMPOS = [[60, '1:00'], [120, '2:00'], [180, '3:00']], TIEMPO = [['despejado', 'Despejado'], ['sol', 'Sol'], ['noche', 'Noche'], ['viento', 'Viento'], ['lluvia', 'Lluvia'], ['tormenta', 'Tormenta'], ['azar', 'Al azar']], DIFICULTAD = { facil: 0, normal: 1, dificil: 2 };
const lee = (s, k, base, val) => { try { const o = { ...base, ...JSON.parse(s.get(k) || '{}') }; for (const q in val) if (!val[q].includes(o[q])) o[q] = base[q]; return o; } catch (_) { return { ...base }; } };
const IDS = ARQUEROS.map(a => a.id), pct = v => v === null ? '–' : v + ' %';
export class Menus {
  constructor(api, G) {
    this.api = api; this.G = G; this.car = new MenuCarrera(this); this.ti = new MenuTienda(this); this.museo = new Museo(this); this.copia = new MenuCopia(this); const s = api.store, com = { nivel: ['facil', 'normal', 'dificil'], regla: ['goles', 'tiempo'], dur: [60, 120, 180] };
    this.cd = lee(s, 'duelo', { yo: 'condor', rival: 'jaguar', dist: 25, regla: 'tiempo', meta: 5, dur: 120, nivel: 'normal', clima: 'despejado' }, { ...com, yo: IDS, rival: IDS, dist: [25, 30, 35], meta: [3, 5, 10], clima: TIEMPO.map(q => q[0]) }); if (this.cd.yo === this.cd.rival) this.cd.rival = IDS.find(i => i !== this.cd.yo);
    this.ct = lee(s, 'torneoCfg', { yo: 'condor', regla: 'goles', dur: 120, nivel: 'normal' }, { ...com, yo: IDS });
    this.cr = lee(s, 'retoCfg', { arquero: 'ataja', grado: 'facil', penal: 'normal' }, { arquero: ['ataja', 'quieto'], penal: NIVELES.map(q => q[0]), grado: NIVELES_E.map(q => q[0]) }); this.tipo = 'desafio';
    this.desc = {}; this.mIn = lista('inL', 'inD', b => this.desc[b.dataset.va] || ''); this.mPz = lista('pzB'); this.mAj = lista('ajB'); $('fin').addEventListener('pointerdown', () => this.salta());
    addEventListener('keydown', e => { if (document.body.className.split(' ')[0] !== 'menu') return; if (e.target.matches && e.target.matches('textarea')) return; if (e.key === 'Escape' && this.p === 'tienda' && this.ti.cierra()) return; if (e.key === 'Escape' && this.p !== 'inicio') { e.preventDefault(); this.p === 'ajustes' ? this.ve('inicio') : this.va('atras'); } const s = { inicio: 'inL', carrera: 'crB', ajustes: 'ajB' }[this.p]; if (s && /^Arrow(Up|Down)$/.test(e.key) && document.activeElement === document.body) { e.preventDefault(); $(s).querySelector('.sel').focus({ focusVisible: true }); } });
    const clic = (i, f) => $(i).addEventListener('click', f); document.addEventListener('click', e => { const b = e.target.closest('[data-va]'); if (b) this.va(b.dataset.va); });
    $('elG').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b && !b.disabled) this.marca(b.dataset.id); }); clic('elOk', () => this.elegido()); clic('elC', () => amplia(this.cartaDe(this.sel), { marco: this.para === 'rival' ? null : this.ti.t.puesto('tarjeta') }));
    for (const [i, c, k] of [['reO', this.ct, 'torneoCfg'], ['duO', this.cd, 'duelo']]) $(i).addEventListener('click', e => { const b = e.target.closest('[data-op]'); if (!b) return; const v = b.dataset.v; c[b.dataset.op] = isNaN(v) ? v : +v; s.set(k, JSON.stringify(c)); this.opciones(); });
    $('enO').addEventListener('click', e => { const b = e.target.closest('[data-op]'); if (!b) return; this.cr[b.dataset.op] = b.dataset.v; s.set('retoCfg', JSON.stringify(this.cr)); this.antesala(); }); clic('enOk', () => { pantalla(); this.juegaReto(); }); clic('enK', () => this.elige('reto')); clic('enQ', e => { const b = e.target.closest('[data-tipo]'); if (b && b.dataset.tipo !== this.tipo) this.ve(b.dataset.tipo); });
    $('duK').addEventListener('click', e => { const b = e.target.closest('[data-quien]'); if (b) this.elige(b.dataset.quien); });
    clic('reOk', () => { api.creaTorneo(this.ct); this.ve('cuadro'); }); clic('duOk', () => { pantalla(); this.juegaDuelo(); });
    clic('cuOk', () => { const t = api.torneo; if (t && t.estado === 'curso') { pantalla(); api.juegaTorneo(); } else { api.dejaTorneo(); this.va('torneo'); } });
    clic('cuDeja', () => { const b = $('cuDeja'); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿Borrar el torneo?'; return; } api.dejaTorneo(); this.ve('inicio'); });
    clic('reinicia', () => api.start(api.partido)); clic('pzSal', () => api.sal()); clic('ajOk', () => this.ve('inicio')); clic('caGol', () => api.verGol()); const car = () => document.body.dataset.modo === 'carrera'; clic('caCu', () => this.ve(car() ? 'mejora' : 'cuadro')); clic('caMe', () => this.ve(car() ? 'ruta' : 'inicio'));
    clic('finB', e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = b.dataset.f; if (f === 'revancha') api.start(api.partido); else if (f === 'reintenta') api.juegaCarrera(); else this.ve(f); });
    clic('prD', e => { if (!e.target.closest('#prC')) return; const n = api.cobraDia(); this.premios(); if (n) { const m = $('prD').querySelector('.hoy'); m && m.classList.add('salta_'); } }); clic('prJ', () => { pantalla(); this.juegaEvento(); });
    for (const i of ['finV', 'caV']) clic(i, () => api.comparte()); this.ajustes();
    addEventListener('keydown', e => { if (e.key === 'Escape' && compartir.oculta()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    setInterval(() => { if (document.body.classList.contains('menu')) this.p === 'diarios' ? this.diarios() : this.p === 'premios' ? this.premios() : this.p === 'inicio' && this.chapa(); }, 15000);          // al pasar la medianoche los retos se renuevan con la pantalla abierta
    $('pres').addEventListener('pointerdown', e => { e.preventDefault(); api.saque(); }); $('campeon').addEventListener('pointerdown', e => { if (!e.target.closest('.acta')) api.sigueCopa(); });
  }
  /** termina de golpe las animaciones del resultado */
  salta() { document.body.classList.add('ya'); for (const e of document.querySelectorAll('[data-fin]')) { e.textContent = e.dataset.fin; delete e.dataset.fin; } }
  va(d) {
    this.api.sonido(); if (d === 'seguir') d = this.api.carrera ? 'rival' : this.aprende ? 'tutorial' : 'carrera'; if (d === 'tutorial') { pantalla(); return this.juegaTutorial(); } if (d === 'atras') d = this.p === 'copia' ? 'ajustes' : this.p === 'museo' ? this.museo.vuelve : this.p === 'reglas' ? 'elegir-t' : this.p === 'elegir' && this.para === 'reto' ? this.tipo : PAGINAS.includes(this.p) && this.p !== 'carrera' || this.p === 'elegir' && this.para === 'carrera' && this.api.carrera ? 'carrera' : this.p === 'elegir' && this.para === 'carrera' ? 'inicio' : this.p === 'elegir' && this.para !== 'torneo' ? 'duelo' : 'inicio';
    if (d === 'museo' || d === 'perfil') { if (this.p !== 'museo') this.museo.vuelve = this.p; this.sala = d === 'perfil' ? d : 'trofeos'; d = 'museo'; } if (d === 'torneo') return this.api.torneo ? this.ve('cuadro') : this.elige('torneo'); if (d === 'elegir-t') return this.elige('torneo'); this.ve(d);
  }
  ve(p) {
    if (p === 'desafio' || p === 'penales' || p === 'precision' || p === 'esquinas' || esEntreno(p)) { this.tipo = p; p = 'reto'; } if (PAGINAS.includes(p) && !this.api.carrera) return this.elige('carrera'); this.p = p; document.body.dataset.p = p; document.body.className = 'menu'; const e = this.api.escena;
    this.ti.cierra(); if (PAGINAS.includes(p)) return this.car.ve(p); if (p === 'tienda') return this.ti.entra();
    if (p === 'inicio') { this.portada(); if (!this.en || this.en !== 'inicio') e('inicio', [this.yo]); this.en = 'inicio'; return; }
    if (p === 'ajustes') { $('pzT').textContent = 'Ajustes'; $('pzM').textContent = 'Se guardan solos'; this.mAj(); return; } if (p === 'ayuda') return; if (p === 'copia') return this.copia.entra(); this.en = p; if (p === 'museo') { this.museo.entra(this.sala); this.sala = null; e('cuadro', []); } if (p === 'premios') { this.api.cobraEvento(); this.premios(); e('reglas', [this.yo]); } if (p === 'diarios') { this.api.cobraRetos(); this.diarios(); e('reglas', [this.yo]); }
    if (p === 'reglas') { this.opciones(); e('reglas', [this.ct.yo]); } if (p === 'reto') { this.antesala(); e('reglas', [this.quienReto]); } if (p === 'duelo') { this.opciones(); e('duelo', [this.cd.yo, this.cd.rival]); } if (p === 'cuadro') { this.cuadro(); e('cuadro', []); }
  }
  /** el arquero actual: el de la carrera o, si no hay, el del último duelo */
  get yo() { return (this.api.carrera || this.cd).yo; }
  /** quién entrena: los ejercicios de portero son del arquero de la carrera, si la hay */
  get quienReto() { return esEntreno(this.tipo) ? this.yo : this.cd.yo; }
  portada() {
    const D = this.desc; D.carrera = this.car.sub(); D.ajustes = 'Cámara, repeticiones, gráficos y sonido.'; D.tienda = 'Balones, guantes, uniformes y más con tus monedas.'; D.ayuda = 'Moverte, atajar, apuntar y golpear el balón.';
    const t = this.api.torneo, a = t && T.actual(t), q = t && t.parcial; D.torneo = !t ? 'Ocho arqueros, tres rondas y una copa.' : a ? `Continúa: ${a.fase.toLowerCase()} contra ${arquero(a.rival).n}${q ? `, ${q.a.goles}–${q.b.goles}` : ''}` : t.estado === 'campeon' ? 'Eres el campeón. Mira el cuadro' : `Ganó ${arquero(t.campeon).n}. Mira el cuadro`;
    const de = Reto.mejor('desafio', this.api.store), pr = Reto.mejor('precision', this.api.store); D.desafio = `Tiro raso, con efecto y libre. ${de.racha ? `Mejor racha: ${de.racha}.` : 'El primer fallo termina la racha.'}`; D.precision = `Precisión, esquinas, estiradas, blocajes y reflejos. ${pr.pts ? `Mejor ronda de precisión: ${pr.pts} puntos.` : 'Entrena y mejora a tu arquero.'}`;
    { const y = marcasP(this.api.store); D.penales = `Cinco tiros por lado y, si hay empate, muerte súbita. ${y.mejor > 1 ? `Mejor racha: ${y.mejor} tandas.` : 'Tú pateas y tú atajas.'}`; }
    D.duelo = `Un partido suelto: ${arquero(this.cd.yo).n} contra ${arquero(this.cd.rival).n}.`; this.car.carta('inC'); if (this.aprende) { const [a, b, c] = $('inC').children; a.textContent = 'Empieza aquí'; b.textContent = 'Aprende a jugar'; c.textContent = `Tutorial de un minuto: +${REGALOS.tutorial} monedas`; } this.chapa(); this.museo.chapa(); this.ti.saldo(); this.mIn();
  }
  // ---------- retos diarios ----------
  /** botón de la portada: retos cumplidos hoy */
  chapa() { const s = this.api.diario, L = hoy(s), h = `<b>Retos diarios</b><span>${L.map(r => `<i class="${r.hecho ? 'si' : ''}"></i>`).join('')}</span>`, b = $('inR'); { const r = this.api.regalo, e = this.api.evento, x = $('inP'), t = r.cobrado ? `<b>Evento</b><span>${e.metas.map(m => `<i class="${m.hecho ? 'si' : ''}"></i>`).join('')}</span>` : `<b>Premio del día</b><em>+${REGALOS['dia' + r.dia]}</em>`; if (x.innerHTML !== t) x.innerHTML = t; x.classList.toggle('late', !r.cobrado); } if (b.innerHTML !== h) { b.innerHTML = h; b.setAttribute('aria-label', `Retos diarios: ${L.filter(r => r.hecho).length} de 3 cumplidos`); } }
  /** quien todavía no ha jugado nada empieza por el tutorial */
  get aprende() { const s = this.api.store; return !this.api.carrera && !this.api.torneo && !s.get('tutorial'); }
  // ---------- premio del día y evento de la semana ----------
  premios() {
    const r = this.api.regalo, hoy_ = r.dia, e = this.api.evento, q = quedan(), mo = '<i class="mo" aria-hidden="true"></i>', pon = (i, h) => { const x = $(i); if (x.innerHTML !== h) x.innerHTML = h; };
    pon('prD', Array.from({ length: DIAS }, (_, k) => { const d = k + 1, ya = d < hoy_ || d === hoy_ && r.cobrado; return `<div class="${ya ? 'ya' : d === hoy_ ? 'hoy' : ''}"><span>Día ${d}</span><b>${mo}${REGALOS['dia' + d]}</b>${d === hoy_ && !r.cobrado ? '<button class="pri chico" id="prC">Cobrar</button>' : `<small>${ya ? 'Cobrado' : d === hoy_ + 1 ? 'Mañana' : ''}</small>`}</div>`; }).join(''));
    pon('prE', `<div class="prT"><span>Evento de la semana</span><h3>${e.n}</h3><p>${e.t}</p><em>${q === 1 ? 'Termina hoy' : `Quedan ${q} días`}</em></div><div class="prM">${e.metas.map(m => `<div class="${m.hecho ? 'si' : ''}" style="--v:${m.p / m.n * 100}%"><p>${m.texto}</p><b>${m.p} / ${m.n}</b><i></i><small>${mo}${REGALOS['evento' + (m.i + 1)]}</small></div>`).join('')}</div>`);
  }
  juegaEvento() { const e = this.api.evento, yo = this.cd.yo, L = IDS.filter(i => i !== yo); this.api.start({ modo: 'duelo', evento: e.sem, ronda: null, fase: e.n, yo, rival: L[e.sem % L.length], regla: e.regla, meta: e.meta, dur: e.dur, dist: e.dist, d: e.nivel, clima: e.clima }); }
  // ---------- tutorial ----------
  juegaTutorial() { const yo = this.yo; this.api.start({ modo: 'tutorial', ronda: null, fase: '', yo, rival: IDS.find(i => i !== yo && i !== 'condor'), regla: 'goles', meta: Infinity, dur: 0, dist: 25, d: 0, arquero: 'quieto' }); }
  tutorial(t) { $('reR').textContent = `Tutorial · Paso ${t.i + 1} de ${t.total}`; $('reT').textContent = t.paso_.n; $('reS').textContent = t.texto; $('reP').innerHTML = Array.from({ length: t.total }, (_, i) => `<i class="${i < t.i || i === t.i && t.fase === 'pausa' && t.listo ? 'si' : i === t.i ? 'ya' : ''}"></i>`).join(''); $('reN').innerHTML = ''; }
  finTutorial() {
    this.en = 'fin'; $('finD').textContent = ''; $('finD').classList.remove('cumple'); this.acta(true, 'Tutorial'); $('finT').textContent = '¡Ya sabes jugar!'; $('finR').innerHTML = ''; $('finE').innerHTML = '<p class="desg">En «Cómo se juega» tienes todo esto por escrito y puedes repetir el tutorial cuando quieras.</p>';
    $('finB').innerHTML = `<button class="sec" data-f="inicio">Menú</button><button class="sec" data-f="duelo">Duelo rápido</button><button class="pri" data-f="carrera">${this.api.carrera ? 'Carrera' : 'Crear mi arquero'}</button>`;
  }
  // ---------- compartir, idioma y juego sin internet ----------
  comparte(r) { compartir.muestra(r, `${tr('¡Mira mi jugada en Keeper Rush!')} ${location.origin}${location.pathname}`, s => this.aviso(s)); }
  ajustes() {
    for (const b of document.querySelectorAll('[data-idioma]')) { b.setAttribute('aria-checked', b.dataset.idioma === idioma); b.onclick = () => { if (b.dataset.idioma !== idioma) { ponIdioma(b.dataset.idioma); location.reload(); } }; }
    const b = $('sinB'), hay = sinred.hay && !location.hash.includes('prueba'); $('sinT').hidden = $('sinF').hidden = !hay; if (!hay) return; const pone = t => { b.textContent = t; }; if (this.api.store.get('sinred')) pone('Descargado. Actualizar'); else sinred.lista().then(l => pone(`Descargar el juego (${l.mb} MB)`)).catch(() => {});
    b.onclick = async () => { if (b.disabled) return; b.disabled = true; pone('Descargando: 0 %'); try { const f = await sinred.descarga(u => pone(`Descargando: ${Math.round(u * 100)} %`)); if (f) throw new Error(f + ' archivos'); this.api.store.set('sinred', '1'); pone('Descargado. Actualizar'); this.aviso('Listo: ya puedes jugar sin internet. La tienda sí necesita conexión.'); } catch (e) { console.warn(e); pone('Reintentar la descarga'); this.aviso('La descarga no terminó. Lo que ya bajó se conserva.'); } b.disabled = false; };
  }
  diarios() {
    const s = this.api.diario, L = hoy(s), m = faltan(), h = Math.floor(m / 60);
    $('diL').innerHTML = L.map(r => `<div class="rd ${r.hecho ? 'si' : ''}"><h3>${r.nombre}</h3><p>${r.texto}</p><div class="rdB" style="--v:${r.p / r.n * 100}%" role="progressbar" aria-label="${r.nombre}" aria-valuemin="0" aria-valuemax="${r.n}" aria-valuenow="${r.p}"><i></i><b>${r.p} / ${r.n}</b></div><div class="rdP">${r.hecho ? 'Cumplido' : 'Pendiente'}<small><i class="mo" aria-hidden="true"></i>${r.hecho && this.api.cobrado(r) ? `+${PREMIOS.reto} cobradas` : PREMIOS.reto}</small></div></div>`).join('');
    $('diP').textContent = `${L.every(r => r.hecho) ? 'Cumpliste los tres. ' : ''}Nuevos en ${h ? `${h} h ` : ''}${m % 60} min.${L.every(r => r.hecho) ? '' : ' Cuentan los partidos terminados de Carrera, Torneo y Duelo.'}`;
  }
  /** línea de los resultados: lo que se acaba de cumplir o cómo van los retos de hoy */
  dia(i) { const e = $(i), H = this.api.hecho, L = hoy(this.api.diario); e.classList.toggle('cumple', !!H.length); e.innerHTML = H.length ? `${H.length === 1 ? `Reto cumplido: ${H[0].nombre}` : `${H.length} retos cumplidos`}` : `Retos diarios: ${L.filter(r => r.hecho).length} de 3`; }
  /** resumen de la final dentro de la premiación */
  resumenFinal(txt, S) { $('caP').innerHTML = `<div class="cab"><p>${txt}</p><p class="dia" id="caD"></p></div>${resumen(S)}`; this.dia('caD'); }
  // ---------- elegir arquero ----------
  elige(para) { this.para = para; const c = para === 'torneo' ? this.ct.yo : para === 'reto' ? this.cd.yo : para === 'carrera' ? (this.api.carrera || this.ct).yo : this.cd[para]; $('elT').textContent = para === 'rival' ? 'Elige a tu rival' : 'Elige a tu arquero'; const otro = para === 'yo' || para === 'reto' ? this.cd.rival : para === 'rival' ? this.cd.yo : null;
    $('elG').innerHTML = ARQUEROS.map(a => `<button class="ficha" role="radio" data-id="${a.id}" ${a.id === otro ? 'disabled' : ''}>${carta(this.cartaDe(a.id), { mini: true })}</button>`).join(''); this.ve('elegir'); this.marca(c); }
  /** en la carrera cuentan los atributos ganados (o los 20 del comienzo), no los del arquero */
  cartaDe(id) { return cartaDe(id, this.para === 'carrera' ? { st: this.api.carrera ? this.api.carrera.st : Object.fromEntries(CLAVES.map(k => [k, 20])) } : {}); }
  marca(id) { this.sel = id; const a = arquero(id); for (const b of $('elG').children) b.setAttribute('aria-checked', b.dataset.id === id); const top = Math.max(...ATRIBUTOS.map(([k]) => a[k]));
    $('elF').innerHTML = `<b>${a.n}</b><p>${a.nombre}. ${this.para === 'rival' ? persona(a).n : a.estilo}</p><p class="lema">${this.para === 'rival' ? persona(a).clave : this.para === 'carrera' ? 'En la carrera solo cambia el aspecto: todos empiezan con 20 en cada atributo y tú decides en qué mejoran.' : a.lema}</p>` + (this.para === 'carrera' ? [] : ATRIBUTOS).map(([k, n]) => `<div class="barra ${a[k] === top && a.estilo !== 'Completo' ? 'top' : ''}" style="--v:${a[k]}%">${n}<i></i><em>${a[k]}</em></div>`).join(''); this.api.escena('elegir', [id]); }
  elegido() { const s = this.api.store; if (this.para === 'carrera') { const n = !this.api.carrera; this.api.creaCarrera(this.sel); return this.ve(n ? 'carrera' : 'mejora'); } if (this.para === 'torneo') { this.ct.yo = this.sel; s.set('torneoCfg', JSON.stringify(this.ct)); this.ve('reglas'); } else if (this.para === 'reto') { this.cd.yo = this.sel; s.set('duelo', JSON.stringify(this.cd)); this.ve(this.tipo); } else { this.cd[this.para] = this.sel; s.set('duelo', JSON.stringify(this.cd)); this.ve('duelo'); } }
  // ---------- opciones ----------
  opciones() {
    const fila = (n, op, L, v) => `<h3>${n}</h3><div class="niv n${L.length}" role="radiogroup" aria-label="${n}">${L.map(([k, t]) => `<button role="radio" data-op="${op}" data-v="${k}" aria-checked="${k === v}">${t}</button>`).join('')}</div>`, t = this.ct, d = this.cd;
    $('reO').innerHTML = fila('Gana', 'regla', [['goles', 'El primero en 5 goles'], ['tiempo', 'Más goles al terminar']], t.regla) + (t.regla === 'tiempo' ? fila('Tiempo', 'dur', TIEMPOS, t.dur) : '') + fila('Dificultad', 'nivel', NIVELES, t.nivel) + `<p style="grid-column:1/-1">${t.regla === 'tiempo' ? 'Si hay empate, gol de oro. ' : ''}Los rivales mejoran en cada ronda.</p>`;
    $('duO').innerHTML = fila('Distancia', 'dist', [[25, '25 m'], [30, '30 m'], [35, '35 m']], d.dist) + fila('Se gana', 'regla', REGLAS, d.regla) + (d.regla === 'goles' ? fila('Goles', 'meta', [[3, '3'], [5, '5'], [10, '10']], d.meta) : fila('Tiempo', 'dur', TIEMPOS, d.dur)) + fila('Rival', 'nivel', NIVELES, d.nivel) + fila('Clima', 'clima', TIEMPO, d.clima);
    $('duK').innerHTML = [['yo', 'Tú'], ['rival', 'Rival']].map(([k, n]) => { const a = arquero(d[k]); return `<button class="quien" data-quien="${k}" style="${color(a)}"><span>${n}</span><b>${a.n}</b><span>${k === 'rival' ? persona(a).n : a.estilo}</span><em>Cambiar</em></button>`; }).join('');
  }
  juegaDuelo() { const d = this.cd; this.api.start({ modo: 'duelo', ronda: null, fase: 'Duelo rápido', yo: d.yo, rival: d.rival, regla: d.regla, meta: d.meta, dur: d.dur, dist: d.dist, d: DIFICULTAD[d.nivel], clima: d.clima, azar: d.clima === 'azar' }); }
  // ---------- desafíos y entrenamiento ----------
  antesala() {
    { const q = $('enQ'); q.hidden = this.tipo === 'desafio' || this.tipo === 'penales'; q.innerHTML = [['precision', 'Precisión'], ['esquinas', 'Esquinas'], ...Object.entries(ENTRENOS).map(([k, e]) => [k, e.n])].map(([k, n]) => `<button role="radio" data-tipo="${k}" aria-checked="${k === this.tipo}">${n}</button>`).join(''); } $('enK').hidden = esEntreno(this.tipo) && !!this.api.carrera; if (esEntreno(this.tipo)) return this.antesalaE(); const filaA = `<h3>Arquero</h3><div class="niv n2" role="radiogroup" aria-label="Arquero">${[['ataja', 'Ataja'], ['quieto', 'Quieto']].map(([k, t]) => `<button role="radio" data-op="arquero" data-v="${k}" aria-checked="${k === this.cr.arquero}">${t}</button>`).join('')}</div>`;
    if (this.tipo === 'penales') return this.antesalaP();
    if (this.tipo === 'esquinas') { const m = marcaDe(this.api.store); $('enT').textContent = 'Esquinas'; $('enN').textContent = arquero(this.cd.yo).n; $('enD').innerHTML = `<p>Hay una diana en cada esquina del arco. Mete un gol en <b>las cuatro</b>: tienes <b>${INTENTOS} intentos</b>.</p><p>El aro se pone verde cuando la consigues.</p>`; $('enM').innerHTML = !m.hechas ? 'Todavía no tienes marca' : m.hechas === 4 ? `Mejor marca: <b>las cuatro en ${m.tiros} intentos</b>` : `Mejor marca: <b>${m.hechas} de 4 esquinas</b>`; $('enO').innerHTML = filaA; return; }
    const d = this.tipo === 'desafio', m = Reto.mejor(this.tipo, this.api.store), a = arquero(this.cd.yo); $('enT').textContent = d ? 'Desafíos de tiro' : 'Entrenamiento de precisión'; $('enN').textContent = a.n;
    $('enD').innerHTML = d ? '<p>Tres tiros seguidos: <b>raso</b>, <b>con efecto</b> y <b>libre</b>. Todos tienen que ser gol. Cada ronda pide más, y el primer fallo termina la racha.</p><p>Cuenta lo que hace el balón: a qué altura llega, cuánto se curva y a qué velocidad sale.</p>' : `<p>Cinco tiros a zonas que cambian de sitio en cada intento. Cuanto más al centro de la zona, más puntos.</p><p class="ley">${ZONAS.map((z, i) => `<i class="z${i}"></i>${z.pts}`).join(' ')} puntos</p>`;
    $('enM').innerHTML = d ? m.racha ? `Mejor racha: <b>${m.racha}</b>, hasta la ronda ${m.ronda}` : 'Todavía no tienes una racha' : m.pts ? `Mejor ronda: <b>${m.pts} puntos</b>. Más aciertos: ${m.aciertos} de ${TIROS_RONDA}. Mejor precisión: ${m.pre} %` : 'Todavía no tienes una ronda';
    $('enO').innerHTML = d ? '' : `<h3>Arquero</h3><div class="niv n2" role="radiogroup" aria-label="Arquero">${[['ataja', 'Ataja'], ['quieto', 'Quieto']].map(([k, t]) => `<button role="radio" data-op="arquero" data-v="${k}" aria-checked="${k === this.cr.arquero}">${t}</button>`).join('')}</div>`;
  }
  /** tanda de penaltis: cómo se juega, dificultad, rival y marcas */
  antesalaP() {
    const m = marcasP(this.api.store), r = this.cd.rival; $('enT').textContent = 'Tanda de penaltis'; $('enN').textContent = arquero(this.cd.yo).n; $('enD').innerHTML = `<p><b>Pateas:</b> arrastra desde el balón y elige dónde pegarle. Cuanto más fuerte, menos puntería.</p><p><b>Atajas:</b> muévete por la línea y lánzate a un lado. Mira hacia dónde gira el cuerpo, y no dejes un lado libre.</p>`;
    $('enO').innerHTML = `<h3>Dificultad</h3><div class="niv n3" role="radiogroup" aria-label="Dificultad">${NIVELES.map(([k, t]) => `<button role="radio" data-op="penal" data-v="${k}" aria-checked="${k === this.cr.penal}">${t}</button>`).join('')}</div>`;
    $('enM').innerHTML = `Rival: <b>${arquero(r).n}</b>. ${m.jugadas ? `Ganaste <b>${m.ganadas} de ${m.jugadas}</b>. Mejor racha: <b>${m.mejor}</b>` : `Ganar da <b>${PREMIOS.victoria} monedas</b>`}`;
  }
  /** puntos bajo el marcador: un cuadro por tiro, y en la muerte súbita los últimos cinco */
  penales(r) { const fila = L => { const n = L.length, de = Math.max(0, n - TANDA + (r.fase === 'pausa' || n < TANDA ? 0 : 1)); return Array.from({ length: TANDA }, (_, i) => { const q = L[de + i]; return `<i class="${q === undefined ? de + i === n && r.fase !== 'pausa' && L === r[r.turno] ? 'ya' : '' : q ? 'si' : 'no'}"></i>`; }).join(''); }, h = `<span>${fila(r.a)}</span><span>${fila(r.b)}</span>`; if ($('tanda').innerHTML !== h) $('tanda').innerHTML = h; $('sj').disabled = false; document.body.dataset.penal = r.fase === 'pausa' || r.tuyo ? '' : 'ataja'; }
  finPenales(r) {
    const e = r.est, el = arquero(this.api.partido.rival).n, m = r.marca, est = (a, x) => `<div class="est"><span>${a}</span>${x}</div>`; this.en = 'fin'; $('finD').textContent = ''; $('finD').classList.remove('cumple'); this.acta(r.gano, 'Tanda de penaltis'); $('finT').textContent = r.gano ? '¡Ganaste la tanda!' : `Ganó ${el}`;
    $('finR').innerHTML = `<span>${arquero(this.api.partido.yo).n}<small>${r.a.length} ${r.a.length === 1 ? 'tiro' : 'tiros'}</small></span><strong><i>${e.ga}</i><u></u><i>${e.gb}</i></strong><span>${el}<small>${e.muerte ? 'Muerte súbita' : 'Tanda normal'}</small></span>`;
    $('finE').innerHTML = est('Penaltis atajados', r.paradas) + est('Tandas ganadas', `${m.ganadas} de ${m.jugadas}`) + est('Racha', m.racha) + est('Mejor racha', m.mejor); $('finB').innerHTML = '<button class="sec" data-f="inicio">Menú</button><button class="sec" data-f="penales">Opciones</button><button class="pri" data-f="revancha">Otra tanda</button>';
  }
  /** estiradas, blocajes y reflejos: qué se hace, dificultad, marca y qué atributos mejoran */
  antesalaE() {
    const E = ENTRENOS[this.tipo], n = this.grado, m = marcas(this.tipo, this.api.store)[n], c = this.api.carrera; $('enT').textContent = E.n; $('enN').textContent = arquero(this.yo).n; $('enD').innerHTML = E.que.map(t => `<p>${t}</p>`).join('');
    $('enO').innerHTML = `<h3>Dificultad</h3><div class="niv n3" role="radiogroup" aria-label="Dificultad">${NIVELES_E.map(([k, t]) => `<button role="radio" data-op="grado" data-v="${k}" aria-checked="${k === this.cr.grado}">${t}</button>`).join('')}</div>`;
    $('enM').innerHTML = `Mejora ${E.sube.map(([k, t]) => `<b>${t} ${c ? c.st[k] : 20}</b>`).join(' y ')}, hasta ${PREMIO.techo[n]} en este nivel. ${m.pts ? `Mejor marca: <b>${m.pts} puntos</b> (${m.rend} %).` : 'Todavía no tienes marca.'}`;
  }
  get grado() { return NIVELES_E.findIndex(q => q[0] === this.cr.grado); }
  juegaEntreno() { const yo = this.yo, o = IDS.filter(i => i !== yo).sort(() => Math.random() - .5); this.api.start({ modo: this.tipo, nivel: this.grado, ronda: null, fase: '', yo, rival: o[0], otros: this.tipo === 'reflejos' ? o.slice(1, 3) : [], regla: 'goles', meta: Infinity, dur: 0, dist: 25, d: 0 }); }
  juegaReto() { if (esEntreno(this.tipo)) return this.juegaEntreno(); const c = this.cd; if (this.tipo === 'penales') return this.api.start({ modo: 'penales', ronda: null, fase: '', yo: c.yo, rival: c.rival, regla: 'goles', meta: TANDA, dur: 0, dist: 25, d: DIFICULTAD[this.cr.penal] }); this.api.start({ modo: this.tipo, ronda: null, fase: '', yo: c.yo, rival: c.rival, regla: 'goles', meta: Infinity, dur: 0, dist: 25, d: 0, arquero: this.cr.arquero }); }
  /** panel discreto durante la partida: qué se pide y cómo va */
  reto(r) {
    if (r.tipo === 'esquinas') { const n = r.hechos.length; $('reR').textContent = `Intento ${Math.min(INTENTOS, n + (r.fase === 'pausa' ? 0 : 1))} de ${INTENTOS}`; $('reT').textContent = `${r.hechas} de 4 esquinas`; $('reS').textContent = 'Un gol en cada diana'; $('reP').innerHTML = r.L.map((_, i) => `<i class="${i < r.hechas ? 'si' : ''}"></i>`).join(''); $('reN').innerHTML = `<b>${INTENTOS - n}</b>${INTENTOS - n === 1 ? 'queda' : 'quedan'}`; return; }
    const d = r.tipo === 'desafio', p = d ? [0, 1, 2].map(i => i < r.i || i === r.i && r.fase === 'pausa' && r.ok ? 'si' : i === r.i ? r.fase === 'pausa' ? 'no' : 'ya' : '') : Array.from({ length: TIROS_RONDA }, (_, i) => r.hechos[i] ? r.hechos[i].ok ? 'si' : 'no' : i === r.hechos.length && r.fase !== 'pausa' ? 'ya' : '');
    $('reT').textContent = d ? nombre(r.req) : `${r.pts} puntos`; $('reP').innerHTML = p.map(c => `<i class="${c}"></i>`).join(''); $('reS').innerHTML = d ? pista(r.req) : ZONAS.map((z, i) => `<i class="z${i}"></i>${z.pts}`).join(' '); $('reN').innerHTML = d ? `<b>${r.racha}</b>racha` : `<b>${r.aciertos}</b>${r.aciertos === 1 ? 'acierto' : 'aciertos'}`; $('reR').textContent = d ? `Ronda ${r.ronda}` : `Tiro ${Math.min(TIROS_RONDA, r.hechos.length + (r.fase === 'pausa' ? 0 : 1))} de ${TIROS_RONDA}`;
  }
  /** lo mismo en los entrenamientos de portero */
  entreno(r) {
    const H = r.hechos, n = r.serie.length, t = r.tiro, o = r.orden, p = r.fase === 'pausa' && !r.repite; $('reR').textContent = `${NIVELES_E[r.nivel][1]} · Tiro ${Math.min(n, r.i + 1)} de ${n}`; $('reT').textContent = `${r.pts} puntos`; $('reN').innerHTML = `<b>${r.paradas}</b>${r.paradas === 1 ? 'parada' : 'paradas'}`;
    $('reP').innerHTML = r.serie.map((q, i) => `<i class="${H[i] ? H[i].ok ? 'si' : 'no' : i === H.length && !p ? 'ya' : ''}${q.doble ? ' x2' : ''}"></i>`).join(''); $('reS').textContent = r.racha > 1 ? `Racha de ${r.racha}` : t.doble && !p ? 'Balón difícil: vale doble' : r.E.aviso;
    if (r.tipo === 'blocajes') { const e = $('orden'); e.className = o || ''; e.textContent = o ? { atrapar: 'Atrapar', despejar: 'Despejar' }[o] : ''; }
  }
  finEntreno(r, c) {
    const E = ENTRENOS[r.tipo], q = r.premio, e = $('finE'); this.en = 'fin'; $('finD').textContent = ''; $('finD').classList.remove('cumple'); this.acta(r.estrellas > 0, `${E.n} · ${NIVELES_E[r.nivel][1]}`); $('finT').textContent = r.record && r.estrellas ? '¡Nueva mejor marca!' : ['A seguir entrenando', 'Buen trabajo', '¡Gran entrenamiento!', '¡Entrenamiento perfecto!'][r.estrellas];
    $('finR').innerHTML = `<span><b class="ests" role="img" aria-label="${r.estrellas} de 3 estrellas">${[1, 2, 3].map(i => `<i class="${i <= r.estrellas ? 'si' : ''}">★</i>`).join('')}</b><small>Rendimiento ${r.rend} %</small></span><strong><i>${r.pts}</i></strong><span>${r.marca.pts}<small>Mejor marca</small></span>`;
    e.innerHTML = `<div class="enR">${r.datos.map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('')}</div><div class="enS"><div><span>Experiencia</span><b>+<i data-n="${q.xp}">${q.xp}</i> XP</b></div>${q.sube.map(s => `<div><span>${s.n}</span><u style="--v:${s.pct}%"></u><b>${s.a > s.de ? `${s.de} → ${s.a}` : s.a}</b></div>`).join('')}</div><p class="desg">${this.notaE(q, c)}</p>`;
    cuenta($('finR').querySelector('strong i'), r.pts, 700, 250); this.car.suben(e, 700); $('finB').innerHTML = `<button class="sec" data-f="inicio">Menú</button><button class="sec" data-f="${r.tipo}">Opciones</button><button class="pri" data-f="revancha">Otra ronda</button>`;
  }
  /** una línea con lo más importante del premio */
  notaE(q, c) {
    if (q.nueva) return `Empezó la carrera de ${arquero(c.yo).n}: lo que entrenes se guarda ahí.`; if (q.pts) return `Subiste al nivel ${q.nivel}: +${q.pts} ${q.pts === 1 ? 'punto' : 'puntos'} de mejora para la carrera.`;
    if (q.sube.every(s => s.a >= 100)) return 'Ya tienes estos atributos al máximo.'; if (q.sube.some(s => s.techo)) return 'Este nivel ya no sube más ese atributo: prueba uno más difícil.'; return 'La raya es lo que falta para el siguiente punto de cada atributo.';
  }
  finEsquinas(r) {
    const n = r.hechos.length, c = k => r.hechos.filter(h => h.como === k).length, est = (a, x) => `<div class="est"><span>${a}</span>${x}</div>`, m = r.marca; this.en = 'fin'; $('finD').textContent = ''; $('finD').classList.remove('cumple'); this.acta(r.completo, 'Esquinas'); $('finT').textContent = r.completo ? '¡Las cuatro esquinas!' : r.hechas === 3 ? 'Te faltó una esquina' : `Te faltaron ${4 - r.hechas} esquinas`;
    $('finR').innerHTML = `<span>Esquinas<small>${n} ${n === 1 ? 'intento' : 'intentos'}</small></span><strong><i>${r.hechas}</i><u></u><i>4</i></strong><span>${m.hechas === 4 ? `${m.tiros} intentos` : `${m.hechas} de 4`}<small>${r.record ? '¡Nueva marca!' : 'Mejor marca'}</small></span>`;
    $('finE').innerHTML = est('Goles', c('gol')) + est('Atajados', c('atajado')) + est('Al palo o afuera', c('palo') + c('fuera')); $('finB').innerHTML = '<button class="sec" data-f="inicio">Menú</button><button class="sec" data-f="esquinas">Opciones</button><button class="pri" data-f="revancha">Otra ronda</button>';
  }
  finReto(r) {
    if (r.tipo === 'esquinas') return this.finEsquinas(r); if (r.tipo === 'penales') return this.finPenales(r);
    const d = r.tipo === 'desafio', m = r.marca, est = (n, x) => `<div class="est"><span>${n}</span>${x}</div>`; this.en = 'fin'; $('finD').innerHTML = ''; $('finD').classList.remove('cumple'); this.acta(r.record, d ? 'Desafíos de tiro' : 'Entrenamiento'); $('finT').textContent = r.record ? '¡Nueva mejor marca!' : d ? 'Fin de la racha' : 'Ronda terminada';
    $('finR').innerHTML = d ? `<span>Racha<small>Ronda ${r.ronda}</small></span><strong><i>${r.racha}</i></strong><span>${m.racha}<small>Mejor racha</small></span>` : `<span>Puntos<small>${r.aciertos} de ${TIROS_RONDA}</small></span><strong><i>${r.pts}</i></strong><span>${m.pts}<small>Mejor ronda</small></span>`;
    $('finE').innerHTML = d ? est('Se pedía', nombre(r.req)) + est('Qué pasó', r.cierra) : est('Aciertos', `${r.aciertos} de ${TIROS_RONDA}`) + est('Precisión', `${r.precision} %`) + est('Tiro a tiro', r.hechos.map(h => h.pts).join(' · '));
    cuenta($('finR').querySelector('i'), d ? r.racha : r.pts, 700, 250);
    $('finB').innerHTML = `<button class="sec" data-f="inicio">Menú</button><button class="sec" data-f="${r.tipo}">Opciones</button><button class="pri" data-f="revancha">${d ? 'Otra racha' : 'Otra ronda'}</button>`;
  }
  // ---------- cuadro ----------
  cuadro() {
    const t = this.api.torneo; if (!t) return this.ve('inicio'); const act = T.actual(t), b = $('cuDeja'); delete b.dataset.ok; b.textContent = 'Abandonar'; b.hidden = !act;
    $('cuT').textContent = act ? act.fase : t.estado === 'campeon' ? '¡Campeón!' : `Caíste en ${['cuartos', 'semifinal', 'la final'][t.caida]}`; $('cuOk').textContent = act ? `${t.parcial ? 'Continuar' : 'Jugar'} contra ${arquero(act.rival).n}` : 'Nuevo torneo';
    const fila = (id, g, og, oro, va) => { if (!id) return '<p class="vac">Por definir</p>'; const a = arquero(id), j = g !== null, w = j && g > og; return `<p class="${j ? w ? 'si' : 'no' : ''} ${id === t.yo ? 'yo' : ''}" style="${color(a)}">${a.n}${w && oro ? '<small>oro</small>' : ''}<b>${j ? g : va ?? ''}</b></p>`; };
    const par = p => { const mio = p.a === t.yo || p.b === t.yo, q = act && act.p === p && t.parcial ? t.parcial : null; return `<div class="cru ${mio && T.ganador(p) === t.yo ? 'cam' : ''}"><div class="par ${act && act.p === p ? 'mio' : ''}">${fila(p.a, p.ga, p.gb, p.oro, q && (p.a === t.yo ? q.a : q.b).goles)}${fila(p.b, p.gb, p.ga, p.oro, q && (p.b === t.yo ? q.a : q.b).goles)}</div></div>`; };
    const c = t.campeon && arquero(t.campeon), tb = T.tabla(t), gol = tb[0], n = act ? 'Goleador' : 'Campeón', r = c || (gol && gol.pj ? arquero(gol.id) : null), qr = r && tb.find(x => x.id === r.id);
    $('cuG').innerHTML = ['Cuartos de final', 'Semifinales', 'Final'].map((h, i) => `<div class="col c${i}"><h3>${h}</h3><div class="lista">${t.rondas[i].map(par).join('')}</div></div>`).join('') + `<div class="col c3 ${r ? '' : 'nada'}"><h3>${r ? n : ''}</h3><div class="lista"><div class="cru ${c && c.id === t.yo ? 'cam' : ''}">${r ? `<div class="rey" style="${color(r)}">${carta(cartaDe(r.id), { mini: true })}<span>${qr.goles} ${qr.goles === 1 ? 'gol' : 'goles'}, ${qr.atajadas} ${qr.atajadas === 1 ? 'atajada' : 'atajadas'}</span></div>` : ''}</div></div></div>`;
  }
  // ---------- partido ----------
  /** marcador: la carta de cada uno en pequeño y los bordes del color de esa carta. Son las mismas de la presentación */
  escudos(p) { const m = document.querySelector('.mar'); for (const [i, id, o, marco] of [['a', p.yo, p.ficha ? { st: p.st } : {}, this.ti.t.puesto('tarjeta')], ['b', p.rival, p.ficha ? { ficha: p.ficha } : {}, null]]) { const d = cartaDe(id, o), [c, f] = colorCarta(d, marco); $('k' + i).innerHTML = carta(d, { marco, mini: true }); m.style.setProperty('--' + i, c); m.style.setProperty('--' + i + 'f', f); } }
  marcador(p) { this.en = 'partido'; const a = arquero(p.yo), b = { ...arquero(p.rival), ...p.ficha }; this.rival = b.n; $('clk').classList.toggle('meta', p.regla === 'goles'); { const c = p.tiempo || 'despejado'; $('cli').hidden = c === 'despejado'; $('cli').dataset.c = c; $('cliN').textContent = CLIMAS[c].n; $('cliV').textContent = ''; } for (const [i, k] of [['na', a], ['nb', b]]) { $(i).textContent = k.n; $(i).classList.toggle('largo', k.n.length > 9); } this.escudos(p); const g = p.modo === 'torneo' || p.modo === 'carrera'; $('reinicia').hidden = g; $('pzSal').firstElementChild.textContent = g ? 'Guardar y salir' : 'Salir'; $('pzT').textContent = 'Pausa'; }
  pausa(p, s, lectura = '') { $('pzT').textContent = 'Pausa'; $('pzM').textContent = p.modo === 'tutorial' ? 'Tutorial' : p.modo === 'penales' ? `Tanda de penaltis: ${s[0]}–${s[1]}` : p.modo === 'desafio' ? 'Desafíos de tiro' : p.modo === 'precision' ? 'Entrenamiento' : p.modo === 'esquinas' ? 'Entrenamiento de esquinas' : esEntreno(p.modo) ? `${ENTRENOS[p.modo].n}, nivel ${NIVELES_E[p.nivel][1].toLowerCase()}` : `${arquero(p.yo).n} ${s[0]}–${s[1]} ${this.rival}. ${p.regla === 'goles' ? `Gana el primero en ${p.meta} goles` : 'Gana quien tenga más goles al final'}${lectura ? `. ${this.rival}, ${lectura[0].toLowerCase()}${lectura.slice(1)}.` : ''}`; for (const b of $('pzB').children) b.classList.toggle('sel', b.id === 'sigue'); }
  /** arranque común de los resultados: tono, sello y animaciones desde cero */
  acta(gano, sello) { document.body.classList.remove('ya'); $('fin').dataset.r = gano ? 'si' : 'no'; $('finS').textContent = sello; $('finV').hidden = !this.api.jugada; { const p = this.api.partido; this.ti.marco('finC', p.yo, p.st ? { st: p.st } : {}); } }
  monedas(L) { this.ti.monedas(L); }
  presenta(p) { const f = p.ronda === 2, cli = p.tiempo && p.tiempo !== 'despejado' && !(f && p.tiempo === 'noche') ? `. ${CLIMAS[p.tiempo].n}` : ''; this.ti.marco('prT', p.yo, p.ficha ? { st: p.st } : {}); this.ti.marco('prR', p.rival, p.ficha ? { ficha: p.ficha } : {}, false); document.body.classList.toggle('final', f); document.body.classList.toggle('semi', p.deci === 1); $('pres').dataset.foco = 0; $('prF').textContent = f ? 'Gran final' : p.deci && p.modo === 'carrera' ? 'Antesala de la final' : p.fase !== 'Duelo rápido' ? p.fase : `Duelo rápido a ${p.dist} metros`; $('prF').textContent += cli; const L = $('pres').querySelectorAll('.lado'); [p.yo, p.rival].forEach((id, i) => { const a = i && p.ficha ? { ...arquero(id), ...p.ficha, estilo: p.ficha.estiloN } : arquero(id); L[i].style.cssText = color(a); L[i].children[0].textContent = a.n; L[i].children[1].textContent = `${a.nombre}. ${i && p.ficha ? a.estilo : p.ficha ? 'Tu arquero' : i ? persona(a).n : a.estilo}`; const st = p.ficha && (i ? p.ficha.st : p.st); L[i].children[2].textContent = st ? `Media ${media(st)}` : ''; L[i].children[3].innerHTML = p.deci ? this.datos(p, id, i) : ''; }); }
  /** números de cada arquero en la presentación de una semifinal o una final */
  datos(p, id, i) {
    const a = arquero(id), c = this.api.carrera, t = this.api.torneo, u = (n, x) => `${x} ${n}${x === 1 ? '' : 's'}`, B = p.ficha ? [['Potencia', 'pot'], ['Precisión', 'pre'], ['Reflejos', 'ref'], ['Atajada', 'ata']].map(([n, k]) => [n, (i ? p.ficha.st : p.st)[k]]) : ATRIBUTOS.map(([k, n]) => [n, a[k]]);
    let l = ''; if (p.modo === 'torneo' && t) { const q = T.tabla(t).find(x => x.id === id); if (q) l = `En esta copa: ${u('gol', q.goles).replace('gols', 'goles')} y ${u('atajada', q.atajadas)}`; } else if (p.ficha) l = i ? p.ficha.persona : c && c.tot.v ? `${u('victoria', c.tot.v)} y ${c.tot.gf} goles en tu carrera` : '';
    return `${B.map(([n, v]) => `<div style="--v:${v}%"><span>${n}</span><u></u><b>${v}</b></div>`).join('')}${l ? `<p>${l}</p>` : ''}`;
  }
  /** acta del partido con las estadísticas de los dos */
  final(p, S, oro, t) {
    const a = arquero(p.yo), b = arquero(p.rival), w = S.a.goles > S.b.goles, tor = p.modo === 'torneo'; this.en = 'fin'; this.acta(w, w ? 'Victoria' : 'Derrota'); this.dia('finD');
    $('finT').textContent = tor ? w ? `Estás en la ${T.FASES[t.ronda].toLowerCase()}` : p.ronda === 2 ? 'Subcampeón' : 'Quedas eliminado' : w ? '¡Ganaste el duelo!' : `Ganó ${b.n}`;
    $('finR').innerHTML = `<span>${a.n}<small>Tú</small></span>${marca(S)}<span>${b.n}<small>${oro ? 'Gol de oro' : p.fase === 'Duelo rápido' ? 'Rival' : p.fase}</small></span>`;
    const de = (at, gc) => at + gc ? `${at} (${pct(T.detenidos(at, gc))})` : '0', F = [['Atajadas', de(S.a.atajadas, S.b.goles), de(S.b.atajadas, S.a.goles)], ['Tiros al poste', S.a.palos, S.b.palos], ['Tiro más fuerte', S.a.vmax ? S.a.vmax + ' km/h' : '–', S.b.vmax ? S.b.vmax + ' km/h' : '–']];
    $('finE').innerHTML = resumen(S) + F.map(([n, x, y]) => `<div class="est" data-ancho>${x}<span>${n}</span><em>${y}</em></div>`).join('') + this.museo.linea();
    $('finB').innerHTML = tor ? '<button class="sec" data-f="inicio">Menú</button><button class="pri" data-f="cuadro">Ver el cuadro</button>' : '<button class="sec" data-f="inicio">Menú</button><button class="sec" data-f="' + (p.evento ? 'premios">Evento' : 'duelo">Cambiar') + '</button><button class="pri" data-f="revancha">Revancha</button>';
  }
  campeon(t, panel, gol) {
    const a = arquero(t.yo); this.en = 'campeon'; document.body.classList.remove('ya'); $('caN').textContent = `${a.n} gana el torneo`; $('caH').textContent = 'Tu campeonato'; $('caCu').textContent = 'Ver el cuadro'; $('caMe').textContent = 'Menú'; $('caP').innerHTML = ''; if (!panel) return; this.resumenFinal('Tu final', this.api.suma); const tb = T.tabla(t), y = tb.find(q => q.id === t.yo), g = tb[0], v = tb.slice().sort((p, q) => q.atajadas - p.atajadas)[0];
    $('caE').innerHTML = [['Goles a favor y en contra', `${y.goles} – ${y.gc}`], ['Atajadas', y.atajadas], ['Tiros al poste', y.palos], ['Tiros detenidos', pct(T.detenidos(y.atajadas, y.gc))], ['Tiro más fuerte', y.vmax ? y.vmax + ' km/h' : '–']].map(([n, x]) => `<div class="est"><span>${n}</span>${x}</div>`).join('');
    $('caO').innerHTML = `Goleador: <b>${arquero(g.id).n}</b>, ${g.goles}. Más atajadas: <b>${arquero(v.id).n}</b>, ${v.atajadas}.${this.museo.linea()}`; $('caGol').hidden = !gol;
  }
  aviso(s) { const e = $('aviso'); e.textContent = s; e.classList.add('on'); clearTimeout(this.tA); this.tA = setTimeout(() => e.classList.remove('on'), 4000); }
}
