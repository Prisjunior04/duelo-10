// Pantallas del museo de la carrera y de la gala de premios. Los datos y las reglas están en trayectoria.js.
import * as Y from './trayectoria.js';
import { nivel, media } from './carrera.js';
import { arquero } from './rivales.js';
import { local } from './idioma.js';
const $ = i => document.getElementById(i), foto = id => `assets/retratos/${id}.webp`, obra = id => `assets/museo/${id}.webp`, pl = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;
const fecha = f => f ? new Date(f).toLocaleDateString(local, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Antes del museo', pct = q => q.at === null || !(q.at + q.gc) ? '–' : Math.round(q.at / (q.at + q.gc) * 100) + ' %';
const SALAS = [['perfil', 'Perfil'], ['trofeos', 'Trofeos'], ['campeonatos', 'Campeonatos'], ['premios', 'Premios'], ['logros', 'Logros'], ['temporadas', 'Temporadas']];
const VACIO = { campeonatos: 'Todavía no has ganado ningún campeonato. El primero está a cinco partidos en la Carrera.', temporadas: 'Una temporada es una copa de la Carrera o un Torneo jugados hasta el final. Aquí quedará cada una, con tus números y tus premios.' };
export class Museo {
  constructor(menus) {
    this.m = menus; this.sala = 'perfil'; this.sel = {}; this.vuelve = 'inicio';
    $('muS').innerHTML = SALAS.map(([k, n]) => `<button role="tab" data-s="${k}">${n}</button>`).join('');
    $('muS').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) this.ver(b.dataset.s); }); $('muC').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) { this.sel[this.sala] = b.dataset.o; this.ficha(); } });
    $('gala').addEventListener('click', () => this.sigue()); addEventListener('keydown', e => { if (document.body.className === 'gala' && !e.repeat && e.key !== 'Tab') { e.preventDefault(); this.sigue(); } });
  }
  get s() { return this.m.api.trayectoria; }
  /** `sala`: por dónde se empieza; si no, por la última que se miró */
  entra(sala) { this.ver(sala || this.sala); }
  ver(sala) { this.sala = sala; for (const b of $('muS').children) b.setAttribute('aria-selected', b.dataset.s === sala); const e = Y.etapa(this.s); $('muR').innerHTML = `<b>${e.v}</b> ${e.n}`; $('muC').className = 'rueda ' + sala; $('muC').scrollTop = 0; $('p-museo').classList.toggle('con', sala === 'trofeos' || sala === 'premios'); this[sala](); }
  // ---------- perfil ----------
  perfil() {
    this.cabeza('');
    const s = this.s, c = this.m.api.carrera, e = Y.etapa(s), id = this.m.yo, a = arquero(id), t = k => s.c.tot[k] + s.t.tot[k], at = t('at'), gc = t('gc'), F = Y.fuentes(s);
    $('muC').innerHTML = `<div class="peA" style="--k:${a.c[0]};--k2:${a.c[1]}"><img src="${foto(id)}" alt=""><div><h3>${a.n}</h3><p>${c ? `Nivel ${nivel(c.xp).n}, media ${media(c.st)}` : 'Todavía sin carrera'}</p></div></div>
      <div class="peR"><span>Reputación</span><h3>${e.n}</h3><p>${e.lema}</p><div class="peB"><i style="--v:${e.k * 100}%"></i><b>${e.v}</b></div><p>${e.sig ? `Faltan ${e.sig.falta} para ${e.sig.n}` : 'Llegaste a lo más alto'}</p></div>
      <ol class="peE">${Y.ETAPAS.map(([v, n], i) => `<li class="${i < e.i ? 'si' : i === e.i ? 'ya' : ''}"><i></i><b>${n}</b><span>${v}</span></li>`).join('')}</ol>
      <div class="peF">${F.map(([, n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('')}</div>
      <div class="peN">${[[t('pj'), 'Partidos'], [t('pg'), 'Ganados'], [at, 'Atajadas'], [at + gc ? Math.round(at / (at + gc) * 100) + ' %' : '–', 'De atajadas']].map(([v, n]) => `<div><b>${v}</b><span>${n}</span></div>`).join('')}</div>
      <p class="peP">La reputación sube con victorias, títulos, buenos partidos y premios de la Carrera y el Torneo. Una derrota resta un poco. Los duelos rápidos y repetir una copa ya ganada no suman.</p>`;
  }
  // ---------- trofeos y premios ----------
  trofeos() { const L = Y.trofeos(this.s), n = L.filter(t => t.L.length).length; this.piezas(L.map(t => ({ ...t, sub: t.comp }))); this.cabeza(`${n} de ${L.length}`); }
  premios() { const L = Y.premios(this.s); this.piezas(L.map(p => ({ ...p, n: p.trofeo, sub: p.n }))); this.cabeza(pl(L.reduce((a, p) => a + p.L.length, 0), 'premio')); }
  cabeza(t) { $('muN').textContent = t; }
  /** lo ganado se ve; lo que falta es solo una silueta */
  piezas(L) {
    this.L = L; if (!L.some(x => x.id === this.sel[this.sala])) this.sel[this.sala] = (L.find(x => x.L.length) || L[0]).id;
    $('muC').innerHTML = L.map(x => `<button class="obra ${x.L.length ? '' : 'no'}" data-o="${x.id}" aria-label="${x.L.length ? x.n : `${x.sub}: por ganar`}"><img src="${obra(x.id)}" alt="" loading="lazy" width="330" height="396">${x.L.length > 1 ? `<em>×${x.L.length}</em>` : ''}<b>${x.L.length ? x.n : 'Por ganar'}</b><span>${x.sub}</span></button>`).join(''); this.ficha();
  }
  ficha() {
    const id = this.sel[this.sala], x = this.L.find(q => q.id === id), n = x.L.length, tro = this.sala === 'trofeos'; for (const b of $('muC').children) b.setAttribute('aria-pressed', b.dataset.o === id); let h = `<img class="${n ? '' : 'no'}" src="${obra(id)}" alt=""><h3>${n ? x.n : 'Por ganar'}</h3><p>${tro ? `${x.comp}. ${x.pie}` : x.sub}</p>`;
    if (!n) h += tro ? `<p class="como">${x.como}.</p>` : `<p class="como">En la Carrera: ${Y.exige(id, 'carrera').replace(/^./, c => c.toLowerCase())}.</p><p class="como">En el Torneo: ${Y.exige(id, 'torneo').replace(/^./, c => c.toLowerCase())}.</p>`;
    else if (tro) { const q = x.L[0], u = x.L[n - 1]; h += this.datos([['Ganado', fecha(q.f)], ['Con', arquero(q.yo).n], ['Partidos', `${q.pg} de ${q.pj}`], ...(q.gf === null ? [] : [['Goles', `${q.gf}–${q.gc}`]]), ...(q.at === null ? [] : [['Atajadas', `${q.at} (${pct(q)})`]]), ...(n > 1 ? [['Veces', `${n}, la última el ${fecha(u.f)}`]] : [])]); }
    else h += `<ul>${x.L.slice(0, 12).map(({ q, d }) => `<li><b>${Y.nombreDe(q)}</b><span>${d}. ${fecha(q.f)}</span></li>`).join('')}</ul>`;
    $('muF').innerHTML = h; $('muF').scrollTop = 0;
  }
  datos(L) { return `<dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`; }
  // ---------- campeonatos, temporadas y logros ----------
  filas(L, vac) {
    $('muC').innerHTML = L.length ? L.map(q => { const mios = q.pr.filter(x => x.yo), id = q.k === 'c' ? q.t : 't' + ['facil', 'normal', 'dificil'].indexOf(q.nivel); return `<div class="temp ${q.res === 'campeon' ? 'si' : ''}"><i>${q.num}</i>${q.res === 'campeon' ? `<img src="${obra(id)}" alt="">` : '<u></u>'}<div><b>${Y.nombreDe(q)}</b><span>${Y.FASE[q.res]} con ${arquero(q.yo).n}. ${fecha(q.f)}</span></div><p>${q.pg} de ${q.pj} ganados${q.gf === null ? '' : `, goles ${q.gf}–${q.gc}`}<br>${q.at === null ? 'Sin datos de atajadas' : `${pl(q.at, 'atajada')}, ${pct(q)}`}</p><div class="pre">${mios.map(x => `<img src="${obra(x.id)}" alt="${Y.PREMIOS.find(p => p.id === x.id).n}" title="${Y.PREMIOS.find(p => p.id === x.id).n}">`).join('')}</div></div>`; }).join('') : `<p class="vac">${VACIO[vac]}</p>`;
  }
  campeonatos() { const L = Y.temporadas(this.s).filter(q => q.res === 'campeon'); this.filas(L, 'campeonatos'); this.cabeza(pl(L.length, 'título')); }
  temporadas() { const L = Y.temporadas(this.s); this.filas(L, 'temporadas'); this.cabeza(pl(L.length, 'temporada')); }
  logros() { const L = Y.logros(this.s); $('muC').innerHTML = L.map(l => `<div class="logro ${l.si ? 'si' : ''}"><i></i><div><b>${l.n}</b><p>${l.d}</p></div><span>${l.si ? fecha(l.f) : l.b > 1 ? `${l.a} / ${l.b}` : 'Pendiente'}</span><u style="--v:${l.a / l.b * 100}%"></u></div>`).join(''); this.cabeza(`${L.filter(l => l.si).length} de ${L.length}`); }
  // ---------- portada y resultados ----------
  /** chapa de la portada */
  chapa() { const e = Y.etapa(this.s); $('inF').innerHTML = `<span>Reputación</span><b>${e.n}</b><i style="--v:${e.k * 100}%"></i>`; $('inF').setAttribute('aria-label', `Tu perfil. Reputación: ${e.n}, ${e.v} puntos`); }
  /** línea del resultado: cuánto se movió la reputación y qué se consiguió */
  linea() { const f = this.m.api.fama; if (!f) return ''; const x = f.mas; return `<p class="fama ${f.sube ? 'sube' : ''}"><span>Reputación</span><b>${x > 0 ? '+' + x : x < 0 ? '−' + -x : 'sin cambios'}</b>${f.logros.length ? `<strong>${f.logros.length === 1 ? 'Logro' : 'Logros'}: ${f.logros.map(l => l.n).join(', ')}</strong>` : ''}<em>${f.sube ? `Ahora eres ${f.etapa.n}` : f.etapa.n}</em></p>`; }
  // ---------- gala ----------
  /** presenta los premios uno a uno y después los cuatro juntos. Un toque pasa al siguiente */
  gala(f, fin) { this.g = { f, fin, i: -1 }; $('gaC').textContent = Y.nombreDe(f.comp); $('gala').classList.remove('ya'); this.sigue(); }
  sigue() {
    const g = this.g, t = performance.now(); if (!g || t - (g.t || -999) < 280) return; g.t = t; clearTimeout(this.reloj); g.i++; const { comp } = g.f, n = comp.pr.length, S = (k, o) => this.m.api.audio.suena(k, o);
    if (g.i > n) { this.g = null; return g.fin(); } const E = $('gaE'), fila = g.i === n; E.className = fila ? 'todos' : 'uno'; $('gaT').hidden = fila; $('gaOk').hidden = !fila;
    if (fila) { const mios = comp.pr.filter(x => x.yo).length, m = g.f.mas; E.innerHTML = comp.pr.map(x => this.tarjeta(x)).join('') + `<p>${mios ? `Te llevas ${mios === n ? 'los cuatro premios' : pl(mios, 'premio')}` : 'Esta vez no hubo premio para ti'}. Reputación <b>${m > 0 ? '+' + m : m < 0 ? '−' + -m : 'sin cambios'}</b></p>`; if (mios) S('desbloqueo', { v: .8 }); return; }
    const x = comp.pr[g.i], p = Y.PREMIOS.find(q => q.id === x.id); E.dataset.p = x.id; E.innerHTML = `<div class="gaI ${x.yo ? 'mio' : ''}"><s></s><img src="${obra(x.id)}" alt=""></div><div class="gaD"><h2>${p.n}</h2><p class="ex">${Y.exige(x.id, comp.k === 'c' ? 'carrera' : 'torneo')}.</p><div class="gaG ${x.yo ? 'mio' : x.n ? '' : 'des'}">${x.n ? `<img src="${foto(x.q)}" alt=""><div><b>${x.yo ? `¡${x.n}!` : x.n}</b><span>${x.d}</span></div>` : '<div><b>Desierto</b><span>Nadie cumplió los requisitos</span></div>'}</div>${x.yo || !x.tu ? '' : `<p class="tu">Tú: ${x.tu.replace(/^./, c => c.toLowerCase())}</p>`}</div>`;
    S(x.yo ? 'desbloqueo' : 'ui_entra', { en: .75, v: x.yo ? 1 : .6 }); this.reloj = setTimeout(() => this.sigue(), x.yo ? 4600 : 3600);
  }
  tarjeta(x) { const p = Y.PREMIOS.find(q => q.id === x.id); return `<div class="gaK ${x.yo ? 'mio' : ''}"><img src="${obra(x.id)}" alt=""><span>${p.n}</span><b>${x.n || 'Desierto'}</b></div>`; }
}
