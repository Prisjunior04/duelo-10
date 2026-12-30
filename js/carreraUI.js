// Pantallas de la carrera: menú, mejoras, ruta de torneos, ficha del rival, vitrina, historial y premios. Los datos y las reglas están en carrera.js.
import * as K from './carrera.js';
import { arquero } from './rivales.js';
import { golpea, cruza, TIROS, R } from './fisica.js';
import { pantalla } from './controles.js';
import { carta, amplia, cartaDe } from './cartaUI.js';
import { lista, cuenta, marca, resumen } from './interfaz.js';
import { etapa } from './trayectoria.js';
const $ = i => document.getElementById(i), color = a => `--k:${a.c[0]};--k2:${a.c[1]}`, foto = id => `assets/retratos/${id}.webp`, num = (v, d = 0) => v.toFixed(d).replace('.', ','), pl = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;
const METAL = [['#e0935a', '#7c3f1b'], ['#dfe6ec', '#76838f'], ['#ffd873', '#b07712'], ['#ffc22e', '#a05a00'], ['#fff0b0', '#e08a00']];
const CUERPOS = ['M16 8h32v12c0 12-7 19-16 19S16 32 16 20z', 'M18 6h28l-4 24c-1 6-5 9-10 9s-9-3-10-9z', 'M32 5a17 17 0 1 0 .01 0z', 'M32 4l17 8v11c0 9-8 14-17 17-9-3-17-8-17-17V12z'], ASAS = ['M16 12H7c0 10 4 15 11 16M48 12h9c0 10-4 15-11 16', 'M19 10C8 6 6 20 20 24M45 10c11-4 13 10-1 14', 'M15 22c-6 2-7 9-3 13M49 22c6 2 7 9 3 13', ''];
/** trofeo dibujado: cada torneo combina forma, metal y número propios */
export const copa = (t, ganado = true) => { const [a, b] = METAL[K.TORNEOS[t].grupo], f = t % 4, id = 'g' + t; return `<svg class="copa ${ganado ? '' : 'falta'}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="${ASAS[f]}" fill="none" stroke="${b}" stroke-width="4"/><path d="M29 36h6v11h-6zM21 47h22v5H21zM17 52h30v8H17z" fill="${b}" stroke="none"/><path d="${CUERPOS[f]}" fill="url(#${id})" stroke="none"/><text x="32" y="${f > 1 ? 28 : 26}" text-anchor="middle">${t + 1}</text></svg>`; };
/** lo que vale un atributo en el campo, medido con las mismas fórmulas del partido */
const curva = g => { const P = [0, R, 9.5], o = golpea('suelo', 0, .75, [.9, -.1], 1, { giro: g }); return Math.abs(cruza(P, o, -12.5)[0]); };
const MIDE = {
  pot: c => `Tiro más fuerte: ${Math.round(TIROS.suelo.v[1] * c.fuerza * 3.6)} km/h`, pre: c => `Desvío habitual en un tiro fuerte: ${Math.round(c.disp * 1.2 * 2200)} cm`, efe: c => `Curva máxima: ${num(curva(c.giro), 2)} m`, con: c => `Tiempo con el balón: ${num(c.tenencia, 1)} s`,
  vel: c => `Carrera: ${num(4.7 * c.ritmo, 2)} m/s`, agi: c => `Estirada: ${num(5.4 * c.salto, 2)} m/s`, ref: c => `Distingues el tiro a los ${num(c.reflejo, 2)} s`, ata: c => `Agarre: ${Math.round(c.skill * 100)} %`, col: c => `De pie cubres ${num(1.12 * c.alcance, 2)} m a cada lado`, res: c => `Cansancio por esfuerzo: ${Math.round(c.gasto * 100)} %`
};
const estado = (c, t) => c.ganados.includes(t) ? 'ganado' : K.abierto(c, t) ? 'abierto' : 'cerrado';
export const PAGINAS = ['carrera', 'mejora', 'ruta', 'rival', 'vitrina', 'historial'];
export class MenuCarrera {
  constructor(menus) {
    this.m = menus; this.api = menus.api; this.sel = 'pot'; this.desc = {}; this.mL = lista('crB', 'crD', b => this.desc[b.dataset.va || 'cambia'] || ''); const clic = (i, f) => $(i).addEventListener('click', f), va = p => menus.ve(p);
    clic('miL', e => { const b = e.target.closest('[data-k]'); if (b) { this.sel = b.dataset.k; this.hecho = null; this.mejora(); } }); clic('miOk', () => this.confirma());
    clic('miSig', () => va('rival')); clic('crB', e => { if (e.target.closest('#miCam')) menus.elige('carrera'); }); clic('rvMe', () => va('mejora')); clic('miK', () => amplia(this.mia(), { marco: menus.ti.t.puesto('tarjeta') })); clic('rvK', () => amplia(cartaDe(this.visto_.id, { ficha: this.visto_ })));
    clic('rvOk', () => { if (this.ver !== null) { this.ver = null; return this.ve('rival'); } pantalla(); this.api.juegaCarrera(); });
    clic('rvS', e => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i; this.ver = i === K.actual(this.c).i ? null : i; this.ve('rival', true); });
    clic('rtL', e => { const b = e.target.closest('[data-t]'); if (b) { this.tor = +b.dataset.t; this.torneo(); } });
    clic('rtP', e => { const b = e.target.closest('[data-i]'); if (!b) return; const t = this.tor; if (!this.api.eligeTorneo(t)) return menus.aviso(`Gana ${K.TORNEOS[t - 1].n} para desbloquearlo`); const i = +b.dataset.i; this.ver = i === K.actual(this.c).i ? null : i; this.ve('rival', true); });
    clic('hiB', () => { const b = $('hiB'); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿Borrar carrera y trofeos?'; return; } this.api.borraCarrera(); va('inicio'); });
  }
  get c() { return this.api.carrera; }
  /** línea de resumen para la portada */
  sub() { const c = this.c; if (!c) return 'Crea tu arquero, gana veinte torneos y llega a la Copa de Leyendas.'; const q = K.actual(c), p = q.parcial; return `${q.torneo.n}, partido ${q.i + 1} de ${K.PARTIDOS}${p ? `: ${p.a.goles}–${p.b.goles}` : ` contra ${q.rival.n}`}.`; }
  /** tarjeta de la esquina: lo siguiente que hay que jugar */
  carta(id) { const c = this.c, [a, b, d] = $(id).children, q = c && K.actual(c); a.textContent = !c ? 'Empieza aquí' : q.parcial ? `Partido a medias, ${q.parcial.a.goles}–${q.parcial.b.goles}` : q.rival.final ? 'Te espera la final' : 'Siguiente partido'; b.textContent = c ? `vs. ${q.rival.n}` : 'Crea tu arquero'; d.textContent = c ? `${q.torneo.n}, ${q.i + 1} de ${K.PARTIDOS}` : 'Entrar al modo carrera'; }
  /** `mismo`: se llegó eligiendo un partido concreto; si no, la ficha es la del partido pendiente */
  ve(p, mismo) {
    const c = this.c, e = this.api.escena; if (!c) return this.m.elige('carrera'); if (p === 'rival' && !mismo) this.ver = null; if (mismo) { this.m.p = p; document.body.dataset.p = p; }
    const antes = this.m.en; this.m.en = p; if (p === 'ruta') this.tor = c.t; if (p === 'mejora') this.hecho = null; this[p]();
    if (p === 'carrera' || p === 'mejora') { if (antes !== 'carrera' && antes !== 'mejora') e('reglas', [c.yo]); } else if (p === 'rival') { const r = this.visto_; e('ficha', [r.id], 1, r.n); } else e('cuadro', []);
  }
  // ---------- menú ----------
  carrera() {
    const c = this.c, q = K.actual(c), n = K.nivel(c.xp), D = this.desc; $('crN').innerHTML = `<b>Nivel ${n.n}</b><i style="--v:${n.xp / n.de * 100}%"></i><span>${n.xp} / ${n.de} XP</span>`;
    D.rival = this.sub(); D.mejora = `Media ${K.media(c.st)} de 100. ${c.pts ? `Tienes ${pl(c.pts, 'punto')} por gastar.` : 'Gana partidos para conseguir puntos.'}`; D.ruta = `${c.ganados.length} de ${K.TORNEOS.length} torneos ganados.`; D.vitrina = c.ganados.length ? `${pl(c.ganados.length, 'trofeo')} en la vitrina.` : 'Tu primer trofeo está a cinco partidos.'; { const e = etapa(this.api.trayectoria); D.museo = `Reputación: ${e.n}, ${e.v}. Trofeos, premios, logros y temporadas.`; } D.historial = `${pl(c.tot.v, 'partido ganado', 'partidos ganados')}, ${pl(c.tot.d, 'perdido')}.`; D.cambia = 'Solo cambia el aspecto. Conservas atributos y progreso.';
    const b = (va, t, x = '') => `<button class="op" ${va ? `data-va="${va}"` : 'id="miCam"'}><b>${t}</b>${x}</button>`;
    $('crB').innerHTML = b('rival', q.parcial || q.i || c.n ? 'Continuar torneo' : 'Empezar torneo') + b('mejora', 'Mejorar arquero', c.pts ? `<em>${c.pts}</em>` : '') + b('ruta', 'Ruta de torneos') + b('vitrina', 'Vitrina') + b('museo', 'Museo') + b('historial', 'Historial') + b('', 'Cambiar arquero'); this.carta('crC'); this.mL();
  }
  // ---------- mejoras ----------
  mia() { return cartaDe(this.c.yo, { st: this.c.st }); }
  /** las barras se crean una vez y después solo cambian de valor: así el avance se ve animado */
  mejora() {
    const c = this.c, k = this.sel, v = c.st[k], p = K.costo(v), n = v + K.sube(v), max = v >= 100, [, nom, , que] = K.ATRIBUTOS.find(a => a[0] === k), alc = c.pts >= p, m = x => MIDE[k](K.cuerpo({ ...c.st, [k]: x })), L = $('miL'), ya = this.hecho && this.hecho.k === k;
    if (!L.children.length) L.innerHTML = K.ATRIBUTOS.map(([q, , corto]) => `<button class="atr" role="radio" data-k="${q}"><span>${corto}</span><b></b><i><s></s><u></u></i></button>`).join('');
    for (const b of L.children) { const q = b.dataset.k, x = c.st[q]; b.setAttribute('aria-checked', q === k); b.style.setProperty('--v', x + '%'); b.style.setProperty('--n', K.sube(x) + '%'); b.children[1].textContent = x; b.classList.toggle('puede', x < 100 && c.pts >= K.costo(x)); }
    { const h = JSON.stringify([c.yo, c.st, this.m.ti.t.puesto('tarjeta')]); if (this.hK !== h) { this.hK = h; $('miK').innerHTML = carta(this.mia(), { marco: this.m.ti.t.puesto('tarjeta'), mini: true }); } }
    { const e = etapa(this.api.trayectoria); $('miR').innerHTML = `<b>${e.n}</b>${e.v}`; $('miR').setAttribute('aria-label', `Reputación: ${e.n}, ${e.v} puntos. Ver el perfil`); } const P = $('miP').children; if (P[0].textContent !== String(c.pts)) { P[0].textContent = c.pts; if (this.hecho) this.late($('miP')); } P[1].textContent = c.pts === 1 ? 'punto disponible' : 'puntos disponibles';
    $('miN').textContent = nom; $('miQ').textContent = que; const a = m(v), d = m(n); $('miM').innerHTML = `${a}${max ? '' : ` <b>${d.slice(d.indexOf(':') + 1).trim()}</b>`}`;
    $('miV').innerHTML = max ? '100' : `${v}<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg><b>${n}</b>`; $('miC').textContent = max ? 'Al máximo' : `Cuesta ${p}${alc ? `, ${c.pts - p === 1 ? 'queda' : 'quedan'} ${c.pts - p}` : p === 1 ? ' punto' : ' puntos'}`;
    const o = $('miOk'); o.disabled = max || !alc; o.textContent = max ? 'Completo' : alc ? 'Mejorar' : 'Faltan puntos'; this.visto = v; if (ya) { this.late(L.querySelector(`[data-k=${k}]`)); this.late($('miV')); }
  }
  late(e) { e.classList.remove('gana_'); void e.offsetWidth; e.classList.add('gana_'); }
  /** cobra lo que la pantalla mostraba. Una pausa breve evita que un doble toque compre dos veces */
  confirma() { const t = performance.now(); if (t - (this.tC || -999) < 450) return; this.tC = t; this.hecho = this.api.mejora(this.sel, this.visto); this.mejora(); }
  // ---------- ruta ----------
  /** camino de veinte paradas. Lo recorrido va en color; lo que falta queda apagado, sin candados */
  ruta() {
    const c = this.c, N = K.TORNEOS.length, X = 104, Y = [62, 30], H = 100, L = $('rtL'), px = i => 52 + i * X, py = i => Y[i % 2]; $('rtN').innerHTML = `<b>${c.ganados.length}</b> de ${N}`;
    const linea = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => `${k ? 'L' : 'M'}${px(a + k)} ${py(a + k)}`).join(''), fin = Math.min(c.ganados.length, N - 1);
    L.innerHTML = `<div class="via" style="--n:${N}"><svg viewBox="0 0 ${N * X} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${linea(0, N - 1)}"/><path class="hecho" d="${linea(0, fin)}"/></svg>${K.GRUPOS.map((g, i) => `<h3 style="--g:${i}">${g}</h3>`).join('')}${K.TORNEOS.map(t => { const e = estado(c, t.i), a = t.i === c.t; return `<button class="para ${e} ${a ? 'activo' : ''}" style="--i:${t.i};--y:${py(t.i) / H}" data-t="${t.i}" aria-label="${t.n}: ${ { ganado: 'ganado', abierto: 'disponible', cerrado: 'bloqueado' }[e]}">${e === 'cerrado' ? `<i>${t.i + 1}</i>` : `<i>${copa(t.i, e === 'ganado')}</i>`}<b>${t.n}</b></button>`; }).join('')}</div>`; this.torneo(true);
  }
  /** panel del torneo elegido con sus cinco partidos */
  torneo(entra) {
    const c = this.c, t = this.tor, T = K.TORNEOS[t], e = estado(c, t), cur = c.pos[t], q = K.actual(c), med = t === c.t && q.parcial; for (const b of $('rtL').querySelectorAll('.para')) b.classList.toggle('sel', +b.dataset.t === t);
    const v = $('rtL').querySelector('.para.sel'); if (v) v.scrollIntoView({ block: 'nearest', inline: 'center', behavior: entra ? 'instant' : 'smooth' });
    const pas = e === 'cerrado' ? `Gana ${K.TORNEOS[t - 1].n} para abrirlo` : e === 'ganado' ? cur ? `Trofeo ganado. Repites el partido ${cur + 1}` : 'Trofeo ganado. Puedes repetirlo' : `Partido ${cur + 1} de ${K.PARTIDOS}`;
    $('rtP').className = e; $('rtP').innerHTML = `<div class="rtT">${copa(t, e === 'ganado')}<div><b>${T.n}</b><span>${T.trofeo}</span><em>${pas}</em></div></div><div class="cinco">${T.r.map((_, i) => { const r = K.rival(t, i, c.yo), s = e === 'cerrado' ? '' : i < cur ? 'si' : i === cur ? 'ya' : ''; return `<button class="cita ${s}" data-i="${i}" style="${color(arquero(r.id))}"><img src="${foto(r.id)}" alt=""><b>${r.n}</b><span>${s === 'si' ? 'Superado' : s === 'ya' ? med ? `Sigue ${med.a.goles}–${med.b.goles}` : 'Jugar' : r.final ? 'Final' : `Partido ${i + 1}`}</span></button>`; }).join('')}</div>`;
  }
  // ---------- ficha del rival ----------
  rival() {
    const c = this.c, q = K.actual(c), i = this.ver ?? q.i, act = i === q.i, r = act ? q.rival : K.rival(q.t, i, c.yo), rep = c.ganados.includes(q.t), D = $('p-rival'); this.visto_ = r; $('rvT').textContent = q.torneo.n; D.style.cssText = color(arquero(r.id)); D.classList.toggle('esFinal', r.final);
    $('rvS').innerHTML = Array.from({ length: K.PARTIDOS }, (_, j) => `<button data-i="${j}" class="${j < q.i ? 'si' : j === q.i ? 'ya' : ''} ${j === i ? 'sel' : ''}" aria-label="Partido ${j + 1}" ${j === i ? 'aria-current="true"' : ''}>${j === K.PARTIDOS - 1 ? 'Final' : j + 1}</button>`).join('');
    $('rvF').innerHTML = `<h3>${r.n}</h3><p class="quienes">${r.nombre}. <b>${r.estiloN}</b><span class="dif" aria-label="Dificultad: ${r.difN}">${Array.from({ length: K.DIFICULTADES }, (_, j) => `<i class="${j < r.dif ? 'on' : ''}"></i>`).join('')}${r.difN}</span></p><div class="bars">${K.ATRIBUTOS.map(([k, , n]) => `<div class="cmp" style="--v:${r.st[k]}%;--m:${c.st[k]}%"><span>${n}</span><i></i><em>${r.st[k]}</em></div>`).join('')}</div><p class="tip">${r.consejo}</p><p class="ley2"><i></i>Tu nivel. Gana el primero en ${r.meta} goles.${rep ? ` Torneo ya ganado: cada victoria da ${K.PUNTOS.repetido} punto.` : ''}</p>`;
    $('rvK').innerHTML = carta(cartaDe(r.id, { ficha: r }), { mini: true, clase: 'entra' });
    $('rvOk').textContent = !act ? `Ir al partido ${q.i + 1}` : q.parcial ? `Continuar ${q.parcial.a.goles}–${q.parcial.b.goles}` : r.final ? 'Jugar la final' : 'Jugar'; $('rvMe').textContent = c.pts ? `Mejorar (${c.pts})` : 'Mejoras';
  }
  // ---------- vitrina e historial ----------
  vitrina() { const c = this.c; $('viN').innerHTML = `<b>${c.ganados.length}</b> de ${K.TORNEOS.length}`; $('viL').innerHTML = K.TORNEOS.map(t => { const g = c.ganados.includes(t.i); return `<div class="trof ${g ? '' : 'no'}">${copa(t.i, g)}<b>${g ? t.trofeo : 'Por ganar'}</b><span>${t.n}</span></div>`; }).join(''); }
  historial() {
    const c = this.c, t = c.tot, b = $('hiB'); delete b.dataset.ok; b.textContent = 'Reiniciar carrera'; $('hiT').innerHTML = [[t.v, 'Victorias'], [t.d, 'Derrotas'], [`${t.v + t.d ? Math.round(t.v / (t.v + t.d) * 100) : 0} %`, 'Ganados'], [`${t.gf}–${t.gc}`, 'Goles']].map(([x, n]) => `<div><b>${x}</b><span>${n}</span></div>`).join('');
    $('hiL').innerHTML = c.hist.length ? c.hist.map(h => `<li class="${h.w ? 'si' : 'no'}"><i>${h.w ? 'V' : 'D'}</i><b>${h.gf}–${h.gc}</b><span>${h.n}</span><em>${K.TORNEOS[h.t].n}, ${h.i === K.PARTIDOS - 1 ? 'final' : 'partido ' + (h.i + 1)}</em></li>`).join('') : '<li class="vac">Todavía no has jugado ningún partido de la carrera.</li>';
  }
  // ---------- después del partido ----------
  premios(q) { const c = this.c, n = K.nivel(c.xp); return `<div class="premio"><div><b>+<i data-n="${q.xp}">${q.xp}</i></b><span>XP</span></div><div><b>+<i data-n="${q.pts}">${q.pts}</i></b><span>${q.pts === 1 ? 'punto' : 'puntos'} de mejora</span></div></div><div class="nivel"><b>Nivel ${n.n}</b><i style="--v:${n.xp / n.de * 100}%"></i></div><p class="desg">${q.partes.map(([a, x]) => `${a} +${x}`).join(' · ')}</p>`; }
  /** los puntos ganados suben desde cero */
  suben(e, espera) { for (const x of e.querySelectorAll('[data-n]')) cuenta(x, +x.dataset.n, 700, espera); }
  final(p, S, q) {
    const w = S.a.goles > S.b.goles, a = arquero(p.yo), c = this.c; this.m.en = 'fin'; this.m.acta(w, K.TORNEOS[p.t].n); this.m.dia('finD'); $('finT').textContent = w ? 'Victoria' : p.ronda === 2 ? 'Perdiste la final' : `Ganó ${p.ficha.n}`;
    $('finR').innerHTML = `<span>${a.n}<small>Tú</small></span>${marca(S)}<span>${p.ficha.n}<small>${p.i === K.PARTIDOS - 1 ? 'Final' : `Partido ${p.i + 1} de ${K.PARTIDOS}`}</small></span>`;
    $('finE').innerHTML = resumen(S) + (w && q ? this.premios(q) + this.m.museo.linea() : `<p class="desg">${w ? 'Este resultado ya estaba guardado.' : `Conservas tus atributos, tus puntos y tu lugar en el torneo.${c && c.pts ? ` Tienes ${pl(c.pts, 'punto')} por gastar.` : ` ${p.ficha.consejo}`}`}</p>${this.m.museo.linea()}`);
    this.suben($('finE'), 750); $('finB').innerHTML = w ? '<button class="sec" data-f="carrera">Carrera</button><button class="sec" data-f="rival">Siguiente</button><button class="pri" data-f="mejora">Mejorar jugador</button>' : '<button class="sec" data-f="carrera">Carrera</button><button class="sec" data-f="mejora">Mejoras</button><button class="pri" data-f="reintenta">Reintentar</button>';
  }
  /** ceremonia del torneo: trofeo, premios y torneo que se abre */
  campeon(p, S, q, panel, gol) {
    const T = K.TORNEOS[p.t]; this.m.en = 'campeon'; document.body.classList.remove('ya'); $('caN').textContent = `${arquero(p.yo).n} gana ${T.n}`; $('caH').textContent = T.trofeo; $('caP').innerHTML = ''; if (!panel) return; this.m.resumenFinal(`Final: ${S.a.goles}–${S.b.goles} contra ${p.ficha.n}`, S);
    $('caE').innerHTML = `<div class="gana">${copa(p.t)}<p>${q.abre !== null ? `Se desbloquea <b>${K.TORNEOS[q.abre].n}</b>` : q.repite ? 'Ya tenías este trofeo en la vitrina' : '<b>Ganaste los veinte torneos.</b> Eres una leyenda'}</p></div>${this.premios(q)}`; $('caO').innerHTML = this.m.museo.linea(); $('caGol').hidden = !gol; this.suben($('caE'), 350); $('caCu').textContent = 'Mejorar'; $('caMe').textContent = 'Seguir';
  }
}
