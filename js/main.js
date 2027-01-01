// Keeper Rush: ciclo de juego, cámara, partido y dibujo.
import { M, V, Q, clamp, lerp, damp, smooth, rnd } from './mates.js';
import { parseGLB } from './glb.js';
import { createRenderer, SEGS } from './render.js';
import { dibujaEsqueleto } from './depura.js';
import { buildClips, measure, repartePeso, FLOTS } from './anim.js';
import { Ball, R, DT, AMB, predict, golpea, cruza, rodara, TIROS } from './fisica.js';
import { Arquero, ajustaPiel } from './arquero.js';
import { IA } from './ia.js';
import { audio } from './audio.js';
import { Sonidos } from './sonidos.js';
import { Controles } from './controles.js';
import { Golpeo } from './golpeo.js';
import { CAMS, vista, repeticion, derecha } from './camara.js';
import { reaccion, ESPECIALES, bonoDe } from './especiales.js';
import { Cinta } from './repeticion.js';
import { Red, Hexagonos } from './red.js';
import { arquero, fisico, manos, perfil } from './rivales.js';
import * as T from './torneo.js';
import * as K from './carrera.js';
import * as D from './diarios.js';
import * as Y from './trayectoria.js';
import { ESCENAS, encuadra } from './escenas.js';
import { Menus } from './menus.js';
import { Reto } from './retos.js';
import { Esquinas, pinta as pintaDianas } from './dianas.js';
import { Practica } from './practica.js';
import { Penales } from './penales.js';
import { esEntreno, premia as premiaEntreno } from './entrenos.js';
import { Tienda } from './tienda.js';
import { ATAJADAS, SITIOS, producto } from './catalogo.js';
import { Equipo, sueltas } from './equipo.js';
import * as mandos from './mandos.js';
import { Anuncios } from './anuncios.js';
import { Publico, aforo } from './publico.js';
import { importancia, punto, valora, tomasMejor, tomaCorta } from './decisivo.js';
import { Clima, dePartido, alAzar } from './clima.js';
import { tr } from './idioma.js';
import { Tutorial } from './tutorial.js';
import * as E from './eventos.js';
import { Gamepad, vibra } from './gamepad.js';
import { Grabacion } from './compartir.js';
import { registra as registraSinRed } from './sinred.js';
const $ = i => document.getElementById(i), canvas = $('c'), ancho = () => canvas.clientWidth || innerWidth, alto = () => canvas.clientHeight || innerHeight, store = { get: k => { try { return localStorage.getItem('duelo10-' + k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem('duelo10-' + k, v); } catch (_) {} } };
let RX, st, clips, mdl = new Map(), tex = {}, campoM = {}, goalFrame, ballM, grass, nets = [], A, B, ball, ia, ctl, ui, tiro, path = [], time = 0, simT = 0, arboles, cinta, cintaGol, trofeoM = {}, focoM, extras = [], enEscena = [], publico = null, clima;
const LV = [{ dpr: 1, sh: 1024, grass: 0, pelo: 3, lod: 4 }, { dpr: 1.5, sh: 2048, grass: 20000, pelo: 5, lod: 7 }, { dpr: 2, sh: 2048, grass: 46000, pelo: 8, lod: 9.5 }];
/** partido en curso: { modo, ronda, fase, yo, rival, regla, meta, dur, dist, d } */
let P = null, torneo = null;
/** carrera guardada (carrera.js) y premio del último partido */
let carrera = null, premio = null;
/** desafío o entrenamiento en marcha (retos.js); null en duelos y torneos */
let reto = null;
/** monedas e inventario (tienda.js), recursos comprados (equipo.js) y anuncios (anuncios.js) */
const tienda = new Tienda(store), uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); let equipo, anuncios, bolaE = null, estadioE = null, fxE = null, festE = null, bolaF;
/** retos del día (diarios.js); `hecho` es lo que se cumplió en el último partido */
let diario = D.nuevo(), hecho = [];
/** entrada diaria y evento de la semana (eventos.js); mando físico (gamepad.js) */
let regalos = E.nuevo(), pad = null;
/** premios, temporadas y reputación (trayectoria.js); `fama`: lo que cambió con el último partido */
let tray = Y.nueva(), fama = null;
const esReto = p => !!p && (p.modo === 'desafio' || p.modo === 'precision' || p.modo === 'esquinas' || p.modo === 'tutorial' || p.modo === 'penales' || esEntreno(p.modo));
/** entrenamiento de portero en marcha (practica.js): el jugador solo ataja y los tiradores los mueve la práctica */
const practica = () => reto && reto.guarda ? reto : null, sinReto = () => { if (reto && reto.sal) reto.sal(); reto = null; };
/** `racha`: atajadas seguidas ahora mismo · `mejor`: la racha más larga · `vpar`: km/h del tiro más fuerte detenido · `angulo`: atajadas arriba, junto al palo */
const nuevaSuma = () => ({ goles: 0, atajadas: 0, palos: 0, tiros: 0, vmax: 0, racha: 0, mejor: 0, vpar: 0, angulo: 0 });
/** lo que se dibuja: en juego sale de los arqueros; en una repetición, de la cinta */
const VW = { a: new Float32Array(FLOTS), b: new Float32Array(FLOTS), c: new Float32Array(FLOTS), d: new Float32Array(FLOTS), p: [0, 0, 0], q: [0, 0, 0, 1], pies: [], aire: [[0, 0, 0, .2], [0, 0, 0, .2]], red: [null, null] };
const gq = { lvl: 2, scale: 1, ema: 16, bad: 0, good: 0 }; { const f = store.get('calidadFija'); if (f !== null && f !== 'auto') gq.manual = +f; const s = gq.manual !== undefined ? gq.manual : store.get('calidad'); const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4; gq.lvl = s !== null && s !== undefined ? +s : cores <= 4 || mem <= 3 ? 1 : 2; }
const G = { idle: 0, mode: 'carga', score: [0, 0], clock: 120, gold: false, prep: null, gesto: store.get('gesto') === 'volea' ? 'volea' : 'mano', hold: 0, slow: 1, cam: null, wait: 0, dead: 0, slowT: 0, clips: [], cola: null, hype: 0, flash: 0, S: { a: nuevaSuma(), b: nuevaSuma() }, tiro: null, X: {}, carga: 0, golpe: 0, vista: CAMS.some(c => c.id === store.get('camara')) ? store.get('camara') : 'tercera', reps: store.get('reps') || 'mejor', mejor: null, cand: null, festejo: null, foco: 0, tShot: -9, tRep: -99, der: [1, 0] };
audio.lee(store.get('audio'), v => store.set('audio', v));
/** todo lo que suena (sonidos.js) */
const son = new Sonidos(G, { get A() { return A; }, get B() { return B; }, get ball() { return ball; }, get st() { return st; }, get reto() { return reto; }, get final() { return !!P && P.ronda === 2; }, get punto() { return !!marcaP; }, get publico() { return hayPublico() ? publico : null; }, get clima() { return P && G.mode !== 'menu' ? clima : null; } });
/** el público solo acompaña a los partidos: los menús siguen igual */
const hayPublico = () => !!publico && !!P && G.mode !== 'menu' && G.mode !== 'carga';
const enJuego = () => G.mode === 'juego' && !G.pausa && !G.repe;
// ---------- carga ----------
async function load() {
  const files = { a: 'models/arquero_a.glb', ce: 'models/ceremonia.glb', tr: 'models/trofeo.glb', fo: 'models/foco.glb', an: 'models/animaciones.glb', ti: 'models/tiros.glb', pa: 'models/patada.glb', vo: 'models/volea.glb', at: 'models/atajadas.glb', e: 'models/campo.glb', g: 'models/arco.glb', p: 'models/balon.glb' }, imgs = ['equipo_normal', 'ojos', 'tela_normal', 'cesped_color', 'cesped_detalle', 'arboles', 'cielo', 'balon', 'balon_normal']; let done = 0; const total = Object.keys(files).length + imgs.length + 10, tick = () => { $('bar').style.width = Math.round(++done / total * 100) + '%'; };
  const get = async u => { const r = await fetch('assets/' + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; }, g = {}; RX = createRenderer(canvas); clima = new Clima(RX);
  const image = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { tick(); ok(i); }; i.onerror = () => no(new Error(n)); i.src = 'assets/textures/' + n + '.webp'; });
  const [meta, mt, mp, mv, mc, ma, est, ims] = await Promise.all([get('models/animaciones.json').then(r => r.json()).then(j => (tick(), j)), get('models/tiros.json').then(r => r.json()).then(j => (tick(), j)), get('models/patada.json').then(r => r.json()).then(j => (tick(), j)), get('models/volea.json').then(r => r.json()).then(j => (tick(), j)), get('models/ceremonia.json').then(r => r.json()).then(j => (tick(), j)), get('models/atajadas.json').then(r => r.json()).then(j => (tick(), j)), get('models/campo.json').then(r => r.json()).then(j => (tick(), j)), Promise.all(imgs.map(image)), ...Object.entries(files).map(async ([k, u]) => { g[k] = parseGLB(await (await get(u)).arrayBuffer()); tick(); })]);
  st = est; try { publico = new Publico(RX, await (await get('models/publico.bin')).arrayBuffer()); } catch (e) { console.warn('Sin público:', e); } tick(); imgs.forEach((n, i) => tex[n] = RX.texture(ims[i], { srgb: !n.endsWith('_normal') && n !== 'cesped_detalle', repeat: ['tela_normal', 'cesped_detalle', 'cesped_color', 'cielo', 'balon', 'balon_normal'].includes(n) }));
  const yo0 = 'condor', el0 = 'jaguar'; await pideArquero(yo0, g.a); tick(); await pideArquero(el0); tick();
  clips = { ...buildClips(g.an, meta, g.a.skin), ...buildClips(g.ti, mt, g.a.skin), ...buildClips(g.pa, mp, g.a.skin), ...buildClips(g.vo, mv, g.a.skin), ...buildClips(g.ce, mc, g.a.skin), ...buildClips(g.at, ma, g.a.skin) }; measure(g.a.skin, clips); for (const m of g.e.meshes) campoM[m.name] = RX.mesh(m); goalFrame = RX.mesh(g.g.meshes[0]); ballM = RX.mesh(g.p.meshes[0]); for (const m of g.tr.meshes) trofeoM[m.name] = RX.mesh(m); focoM = g.fo.meshes.map(RX.mesh); setupNets(); arboles = RX.trees(st.arboles.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]))); cinta = new Cinta(); cintaGol = new Cinta();
  ball = new Ball(st); ball.ev = onBall; ball.redes = nets; A = new Arquero('a', mdl.get(yo0), clips, 1, st); B = new Arquero('b', mdl.get(el0), clips, -1, st); for (const k of [A, B]) k.onChoque = (q, n, f, p) => { son.choca(q, n, f, p); if (q === A && f > 1.5) vib(f > 3.5 ? 35 : 18); }; extras = [new Arquero('c', mdl.get(yo0), clips, 1, st), new Arquero('d', mdl.get(yo0), clips, -1, st)]; [A, B, ...extras].forEach((k, i) => k.vi = i); equipo = new Equipo(RX, g.a.skin, clips); ia = new IA(B, 'normal'); A.onShot = (...a) => shot(A, ...a); B.onShot = (...a) => shot(B, ...a); medidas(25); applyLevel(); ctl = new Controles(canvas, G, api); tiro = new Golpeo(G, mando); fotoBalon();
}
// ---------- lo comprado, puesto ----------
/** productos que se ven ahora: lo equipado y, en la tienda, lo que se está mirando */
const puestos = () => { const o = Object.fromEntries(SITIOS.map(h => [h, tienda.puesto(h)])), v = G.vit && producto(G.vit.id); if (v && v.sitio) o[v.sitio] = v.gratis ? null : v.id; if (v && v.piezas) for (const q of v.piezas) o[producto(q).sitio] = q; return SITIOS.map(h => o[h]).filter(Boolean); }, recientes = [];
/** pone lo que ya está cargado. Son mallas y texturas, que nunca tocan la física ni los atributos; la patada solo cambia el gesto; la única excepción es la atajada especial, que cambia el gesto y su bonificación mientras se ejecuta (especiales.js) */
function viste() {
  const L = puestos(), de = h => { const id = L.find(i => producto(i).sitio === h); return id ? equipo.ya(id) : null; }; A.ropa = A.ajeno ? null : equipo.viste(A, L); bolaE = de('balon'); estadioE = de('estadio'); fxE = L.find(i => producto(i).cat === 'efecto') || null; { const f = de('fest'); festE = f && f.clip; } { const e = ATAJADAS.map(de).filter(Boolean).map(q => q.clave); A.especial = A.ajeno || !e.length ? null : e; A.bono = bonoDe(e.length); } { const e = de('patada'); A.patada = A.ajeno || !e ? null : e.clip; } { const m = de('mandos'); mandos.viste(m && m.clave); }
  if (bolaF !== bolaE) { bolaF = bolaE; G.foto = true; }          // el dibujo del balón que se golpea se rehace en el próximo fotograma, justo antes de pintar la escena
}
let turnoE = 0;
/** descarga lo que falte y lo pone. Si algo falla se juega con el diseño original */
async function equipa() { const n = ++turnoE, L = puestos(); viste(); await Promise.all(L.map(i => equipo.pide(i).catch(() => null))); if (n !== turnoE) return; viste(); for (const i of L) { const k = recientes.indexOf(i); if (k >= 0) recientes.splice(k, 1); recientes.push(i); } recientes.splice(0, Math.max(0, recientes.length - 12)); equipo.poda(new Set([...L, ...G.mode === 'menu' && G.vit ? recientes : []]), A.model.id); }
/** el festejo del jugador es el que compró; el estado sigue siendo «celebrar» */
const festeja = (k, fade) => k === A && festE && clips[festE] ? k.play(festE, { fade, state: 'celebrar' }) : k.play('celebrar', { fade });
/** paga los retos de hoy ya cumplidos. La clave de cada uno impide cobrarlo dos veces, así que se puede llamar siempre: si una vez no se pudo guardar, se cobra a la siguiente */
const cobraRetos = () => { const L = []; for (const r of D.hoy(leeDiario())) if (r.hecho && !tienda.pagado(D.pago(r))) { const q = tienda.paga(D.pago(r), 'reto'); if (q.ok) L.push([`Reto ${r.nombre}`, q.monedas]); } return L; };
/** monedas del resultado. Se cobran antes de guardar el marcador: si el juego se cierra en medio, la clave impide pagar dos veces */
function cobra(w) {
  const L = [], pon = (r, t) => { if (r.ok && r.monedas) L.push([t, r.monedas]); }; let k = null; if (P.modo === 'duelo' || P.modo === 'penales') k = P.modo + ':' + P.uid; else if (P.modo === 'torneo' && torneo && torneo.estado === 'curso' && T.actual(torneo).ronda === P.ronda) k = `torneo:${torneo.id}:${P.ronda}`; else if (P.modo === 'carrera' && carrera && K.actual(carrera).clave === P.clave) k = `carrera:${carrera.id}:${P.clave}`;
  if (k) { if (w) { pon(tienda.paga(k, 'victoria'), 'Victoria'); if (P.ronda === 2) pon(tienda.paga(k + ':copa', 'campeonato'), 'Campeonato'); } } return L;
}
/** a los torneos y carreras de versiones anteriores les falta el identificador: se les da uno sin tocar nada más */
function identifica() { if (torneo && !torneo.id) { torneo.id = uid(); guardaTorneo(); } if (carrera && !carrera.id) { carrera.id = uid(); guardaCarrera(); } }
// ---------- arqueros ----------
const pedidos = new Map(), usos = []; let quieren = [];
/** carga el modelo y las texturas de un arquero una sola vez; en memoria quedan los cinco últimos */
function pideArquero(id, glb) {
  const i = usos.indexOf(id); if (i >= 0) usos.splice(i, 1); usos.push(id); if (pedidos.has(id)) return pedidos.get(id);
  const a = arquero(id), foto = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = `assets/textures/${a.f}_${n}.webp`; });
  const q = (async () => {
    const [g, kit, piel, equipo] = await Promise.all([glb || fetch(`assets/models/${a.f}.glb`).then(r => { if (!r.ok) throw new Error(a.f + ' ' + r.status); return r.arrayBuffer(); }).then(parseGLB), foto('kit'), foto('piel'), foto('equipo')]);
    ajustaPiel(g); repartePeso(g); const parts = g.meshes.filter(m => !m.node.endsWith('_lod')).map(RX.mesh), l = g.meshes.filter(m => m.node.endsWith('_lod')).map(RX.mesh), m = { id, skin: g.skin, parts, lod: l.concat(parts.filter(p => !l.some(q => q.name === p.name))), kit: RX.texture(kit), piel: RX.texture(piel, { repeat: true }), equipo: RX.texture(equipo), pelo: a.pelo }; mdl.set(id, m); poda(); return m;
  })(); pedidos.set(id, q); q.catch(() => pedidos.delete(id)); return q;
}
function poda() { const vivos = new Set([...[A, B, ...extras].filter(Boolean).map(k => k.model.id), ...quieren]); for (const id of usos.slice()) { if (mdl.size <= 5) break; if (vivos.has(id) || !mdl.has(id)) continue; const m = mdl.get(id); RX.suelta(new Set([...m.parts, ...m.lod]), [m.kit, m.piel, m.equipo]); mdl.delete(id); pedidos.delete(id); usos.splice(usos.indexOf(id), 1); } }
/** separa las porterías `d` metros: líneas, postes, mallas, banderines y sombras se colocan de nuevo */
function medidas(d) {
  st.linea = d / 2; RX.F.campo = [st.banda, st.linea, ...st.area]; RX.campo(st.linea); ball.medidas(); const [a, b, c] = RX.SOL, y = .014, S = new Float32Array([1, 0, 0, 0, -a / b, 0, -c / b, 0, 0, 0, 1, 0, a / b * y, y, c / b * y, 1]);          // S: la sombra de la malla se aplasta contra el césped en la dirección del sol
  for (const o of nets) { o.m = M.tq([0, 0, o.s * st.linea], o.s > 0 ? [0, 1, 0, 0] : [0, 0, 0, 1]); o.ms = M.mul(S, o.m); } st.bm = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, st.linea / 12.5, 0, 0, 0, 0, 1]);
  const F = st.linea * .72, X = st.banda + 5.5; st.focos = [[-X, F], [X, F], [-X, -F], [X, -F]].map(([x, z]) => { const h = Math.atan2(-x, -z * .5); return M.tq([x, 0, z], [0, Math.sin(h / 2), 0, Math.cos(h / 2)]); }); RX.focos(st.focos.map(m => [m[12] + m[8] * .35, 8.5, m[14] + m[10] * .35]));
}
function setupNets() { // tela física + malla hexagonal cosida a ella, una por portería
  const { X, Y, D } = st.arco; for (const s of [-1, 1]) { const red = new Red({ X, Y, D }), hex = new Hexagonos(red, gq.lvl === 0 ? .20 : .152); nets.push({ red, hex, r: RX.netVAO(hex), s, copia: null }); }
}
/** con el balón en juego la malla avanza junto a él (Ball.malla); si alguien lo tiene, sigue oscilando sola. Aquí solo se copia a la GPU lo que cambió */
function updateNets(dt) { for (const o of nets) { const r = o.red; if (!ball.free && !r.dormida) for (let i = 0; i < 5; i++) r.paso(dt / 5, null); if (r.nueva) { r.copia(); r.nueva = false; o.copia = r.f.slice(); sube(o, o.copia); } } }
const sube = (o, f, bp = ball.p) => { const gl = RX.gl, h = o.hex, k = -o.s; o.gpu = f; h.calcula(f, [bp[0] * k, bp[1], (bp[2] - o.s * st.linea) * k]); gl.bindBuffer(gl.ARRAY_BUFFER, o.r.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, h.d); gl.bindBuffer(gl.ARRAY_BUFFER, o.r.nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, h.p); };
const clockTxt = () => reto && reto.reloj ? reto.reloj : G.gold ? 'ORO' : P && P.regla === 'goles' ? 'A ' + P.meta : Math.floor(Math.max(0, Math.ceil(G.clock)) / 60) + ':' + String(Math.max(0, Math.ceil(G.clock)) % 60).padStart(2, '0');
// ---------- decorado de los menús ----------
/** apodo pintado en el césped y vallas LED. Las texturas se dibujan una vez por arquero, con la letra de la interfaz */
const deco = { quien: null, pinta: null, valla: null };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, letra = (x, px) => { x.font = `900 ${px}px Archivo, "Arial Black", sans-serif`; try { x.fontStretch = 'expanded'; } catch (_) {} };
function decora(txt) {
  if (deco.quien === txt) return; deco.quien = txt; const s = txt.toUpperCase(), old = [deco.pinta, deco.valla].filter(Boolean); { const [c, x] = lienzo(1024, 384); letra(x, 300); x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; const m = x.measureText(s), k = 1000 / m.width, sube = (m.actualBoundingBoxAscent || 215), y = 372 / sube; x.setTransform(k, 0, 0, y, 12, 378); x.fillText(s, 0, 0); deco.pinta = RX.texture(c); }
  { const [c, x] = lienzo(2048, 128); x.fillStyle = '#06140c'; x.fillRect(0, 0, 2048, 128); let p = 0; for (const [w, t, f, l] of [[1024, 'KEEPER RUSH', '#0f56c4', '#d5ddd7'], [1024, s, '#0f56c4', '#7fa38d']]) { x.fillStyle = f; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(p + 34 + i * 34, 0); x.lineTo(p + 54 + i * 34, 0); x.lineTo(p + 20 + i * 34, 128); x.lineTo(p + i * 34, 128); x.fill(); } letra(x, 84); x.fillStyle = l; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, p + w / 2 + 90, 70, w - 260); p += w; } deco.valla = RX.texture(c, { repeat: true }); } RX.suelta([], old);
}
const VALLAS = [[-24, -16.4, 24, -16.4], [-16.6, 16, -16.6, -16.4], [16.6, -16.4, 16.6, 16]];
function pintaDeco() { if (!deco.valla || G.repe || G.mode !== 'menu' && G.mode !== 'campeon') return; RX.valla(deco.valla, VALLAS); if (G.mode === 'menu' && G.esc.dorsal) RX.pintura(deco.pinta, [-3.4, -8.2, 2.45, -1.2]); }
// ---------- calidad ----------
function applyLevel() { const L = LV[gq.lvl]; if (publico && !gq.lvl) publico.nivel = Math.min(publico.nivel, 1); RX.shadowSize(L.sh); if (!grass && LV[2].grass) grass = RX.grass(LV[2].grass); resize(); }
function resize() { const L = LV[gq.lvl], d = Math.min(devicePixelRatio || 1, L.dpr) * gq.scale; canvas.width = Math.max(2, Math.round(ancho() * d)); canvas.height = Math.max(2, Math.round(alto() * d)); G.techo = ($('hud').offsetTop + 61) / alto(); }
function adapt(ms) {
  if (G.mode === 'carga' || ms > 200) return; if ((gq.warm = (gq.warm || 0) + ms) < 2500) return; gq.ema += (ms - gq.ema) * .05; if (hayPublico() && publico.nivel > 0 && gq.ema > 18.5) { if ((gq.pub = (gq.pub || 0) + ms) > 700) { gq.pub = 0; gq.bad = 0; publico.baja(); } return; } gq.pub = 0;          // lo primero que se recorta es el público de fondo; la nitidez y el partido, solo si con eso no basta
  if (gq.fijo || gq.manual !== undefined) return; if (gq.ema > 19.5) { gq.bad += ms; gq.good = 0; } else { gq.bad = Math.max(0, gq.bad - ms * 2); gq.good += ms; if (gq.good > 6000 && gq.ref) store.set('calidad', gq.lvl); } if (gq.bad < 1600) return;
  gq.bad = 0; if (!gq.ref) gq.ref = { ms: gq.ema, lvl: gq.lvl };
  if (gq.scale > .72) { gq.scale -= .12; resize(); } else if (gq.lvl > 0) { gq.lvl--; gq.scale = 1; applyLevel(); }
  else { gq.fijo = true; if (gq.ema > gq.ref.ms * .9 && gq.ref.ms < 36) { gq.lvl = gq.ref.lvl; gq.scale = 1; applyLevel(); } }  // bajar no ayudó: el teléfono limita los FPS (ahorro de batería), se recupera la calidad
  gq.ema = Math.max(16, gq.ema);
}
// ---------- partido ----------
function onBall(t, f, p) { son.balon(t, f, p); if (t === 'red') G.red = { t: simT, f, p, pano: ball.impacto.pano }; if (t === 'palo' && G.mode === 'juego') { const q = G.tiro; if (q && !q.palo && !q.salvo && G.live) { q.palo = true; suma(q.k).palos++; } } if (t === 'palo' && f > 3) { toast('¡Palo!', 1300, 'mal'); G.hype = .5; } if (t === 'bote' && f > 3 || t === 'palo') puff(p, 5); }
const suma = k => k === A ? G.S.a : G.S.b, estela = [], parts = []; function puff(p, n) { for (let i = 0; i < n; i++) parts.push({ p: p.slice(), v: [rnd(-1, 1), rnd(.4, 1.8), rnd(-1, 1)], t: rnd(.25, .5) }); }
function shot(k, kind, v, pw, o) { son.tiro(k, TIROS[kind].son === 'pie', v, ball.p); G.tShot = simT; G.vShot = v; G.golpe = clamp((v - 17) / 20, 0, 1); { const s = suma(k); s.tiros++; s.vmax = Math.max(s.vmax, Math.round(v * 3.6)); const o2 = k === A ? B : A, c = cruza(o.P, o, -k.side * st.linea); G.cand = null; G.tiro = { k, o, palo: false, salvo: null, v, angulo: D.esAngulo(c[0], c[1], st.arco), x: c[0], y: Math.max(R, c[1]), t: simT, p0: o2.p.slice(), giro: Math.abs(c[0] - o.P[0] - o.v[0] / o.v[2] * (-k.side * st.linea - o.P[2])) }; } if (reto && (k === A || reto.tipo === 'penales')) reto.disparo(); if (k === A) { ia.seen(); toast(Math.round(v * 3.6) + ' km/h'); } else { A.awareT = 0; G.piloto && G.piloto.seen(); } G.live = true; puff([ball.p[0], .05, ball.p[2]], TIROS[kind].son === 'pie' ? 7 : 0); }
function caught(k) { const vuela = k.state === 'estirada', fuerte = V.len(ball.v) > 11; son.atrapa(k, ball); k.grab(ball); G.tuvo = k === A && G.live; if (ball.lastBy && ball.lastBy !== k && G.live) { G.live = false; salva(k); son.parada(k, vuela && fuerte); if (k === A) { toast(k.esp ? ESPECIALES[k.esp].grito : '¡Atajada!', 1300, 'ok'); vib(25); } else if (!reto) toast(`Atajó ${ui.rival}`, 1300, 'mal'); G.hype = .45; if (!reto && vuela && fuerte && G.reps === 'todas' && simT - G.tRep > 28) G.rep = { k, t: simT, tiro: G.tShot, en: .75 }; } G.hold = 0; }
/** cuenta la atajada una sola vez por tiro; si el desvío acaba entrando, goal() la descuenta */
function salva(k) { const q = G.tiro; if (!q || q.k === k || q.salvo) return; const s = suma(k); q.salvo = k; q.antes = { racha: s.racha, mejor: s.mejor, vpar: s.vpar, angulo: s.angulo }; s.atajadas++; s.mejor = Math.max(s.mejor, ++s.racha); s.vpar = Math.max(s.vpar, Math.round(q.v * 3.6)); if (q.angulo) s.angulo++; if (!reto) G.cand = { n: nota('atajada', k), tiro: q.t, t: simT, k, en: .72 }; if (k === A && fxE) G.fx = { t: 0, p: ball.p.slice() }; }
/** nota de la jugada que acaba de terminar: `o` es quien defendía */
const nota = (tipo, o) => { const q = G.tiro; return valora({ tipo, v: q.v, x: q.x, y: q.y, X: st.arco.X, Y: st.arco.Y, mov: Math.hypot(o.p[0] - q.p0[0], o.p[2] - q.p0[2]), vuela: o.state === 'estirada', una: !!(o.manos && o.manos.n === 1), giro: q.giro, punto: !!marcaP }); };
/** se queda con la jugada solo si supera a la mejor hasta ahora: en memoria nunca hay más de una */
function aspira(tipo, n, tiro, t, lado, quien, c) {
  if (reto) return; const propio = quien === A, ve = G.reps !== 'no' && !(G.mejor && G.mejor.nota >= n), mia = propio && !(G.mia && G.mia.nota >= n); if (!ve && !mia) return;          // G.mejor: la que se repite al terminar · G.mia: la mejor del jugador, para compartirla
  const seg = tomasMejor(tiro, t); c = c || cinta.recorta(seg[0].t0 - .1, seg[1].t1 + .1); if (c.n < 9) return; const q = { tipo, nota: n, seg, lado, propio, c, kmh: G.tiro ? Math.round(G.tiro.v * 3.6) : 0 }; if (ve) G.mejor = q; if (mia) G.mia = q;
}
const vib = n => { if (ctl && ctl.medio === 'mando') vibra(n); try { navigator.vibrate && navigator.vibrate(n); } catch (_) {} };
function serve(k) { if (reto) { k = A; if (B.has && !B.busy) B.toMove(.25); } ball.free = true; A.has = B.has = false; const s = k.p[0] > 0 ? 1 : -1, P = [k.p[0] + s * 10.5, 1.5, k.side * (st.linea - 3.4)], T = V.add(k.p, [0, 1.12, -k.side * .3]); estela.length = 0; ball.shoot(P, solveServe(P, T, 1.1)); ball.servicio = 1.2; ball.lastBy = null; ball.para = { k, p: k.p.slice() }; G.dead = 0; G.live = false; k.cool = 0; }
const solveServe = (P, T, t) => { const d = V.sub(T, P); return [d[0] / t * 1.09, d[1] / t + .5 * 9.81 * t * 1.04, d[2] / t * 1.09]; };
/** deja el campo limpio: nada pendiente del partido anterior */
function limpia() { G.cierre = undefined; /* quién juega el último tiro con el reloj en cero; null: ya salió */ G.pausa = son.enPausa = false; son.limpia(); G.repe = null; G.cola = null; G.rep = G.cand = G.festejo = G.gala = null; G.goal = null; G.prep = null; tiro.cancela(); G.tiro = null; G.live = false; G.red = null; G.cam = null; G.X = {}; G.fx = null; G.dead = G.idle = G.hold = G.wait = 0; estela.length = 0; parts.length = 0; document.body.classList.remove('repe', 'pausa'); marca(null); A.celebro = B.celebro = 0; for (const k of [A, B]) { k.shot = k.carga = k.puesto = null; k.has = false; k.aimX = undefined; k.reset(true); } ball.free = false; ball.v = [0, 0, 0]; ball.w = [0, 0, 0]; big(''); $('toast').className = ''; ctl.reset(); }
/** lo que un desafío o un entrenamiento usa del partido */
const piezas = {
  get A() { return A; }, get B() { return B; }, get ball() { return ball; }, get st() { return st; }, G, store, sirve: () => { G.tuvo = false; serve(A); }, avisa: (s, ms) => toast(s, ms), pinta: r => ui.reto(r),
  /** `suave` 0..1: por debajo de fácil, para las primeras rondas y para entrenar */
  nivel(d, suave) { const q = perfil(arquero(P.rival), d); if (P.modo !== 'desafio') { q.mu *= 1.2; q.vel *= .85; q.apr = 0; } q.mu *= 1 + .4 * suave; q.noise *= 1 + .3 * suave; q.vel *= 1 - .2 * suave; q.skill *= 1 - .1 * suave; ia.set(q); ia.solo = true; ia.quieto = P.modo !== 'desafio' && P.arquero === 'quieto'; },
  suenaRed: (f, p) => { ball.impacto = { pano: 'fondo', n: [0, 0, -1], p: [0, 0, -1] }; son.balon('red', f, p); },          // una diana suena como la malla del arco
  exito() { son.acierto(); G.hype = 1; G.flash = .25; vib([40, 40, 90]); },
  fin(r) { ui.monedas(r.tipo === 'penales' ? cobra(r.gano) : []); G.mode = 'fin'; G.live = false; tiro.cancela(); ctl.reset(); $('toast').className = ''; son.finReto(r.record || r.gano); for (const k of [A, B]) { k.has = k.pies = false; k.shot = k.carga = k.puesto = null; } document.body.className = 'fin'; ui.finReto(r); if (r.record || r.completo || r.tipo === 'precision' && r.aciertos > 2) festeja(A, .3); else A.play('lamento', { fade: .3 }); }
};
/** lo que además usa el tutorial (tutorial.js) */
const piezasT = Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(piezas), ...Object.getOwnPropertyDescriptors({
  medio: () => ctl.medio, pinta: t => ui.tutorial(t), avisa: (s, ms, tono) => toast(s, ms, tono), guia: q => { document.body.dataset.guia = q; },
  /** botón con el que el jugador se lanza hacia ese lado del campo, con la cámara de ahora */
  boton: d => lado(d) < 0 ? 'dl' : 'dr', lee: () => ball.free ? A.read(ball, path) : null, hace: (d, alto) => api.dive(lado(d), alto, true),
  fin() { const r = tienda.paga('tutorial', 'tutorial'); store.set('tutorial', '1'); ui.monedas(r.ok ? [['Tutorial', r.monedas]] : []); G.mode = 'fin'; G.live = false; tiro.cancela(); ctl.reset(); $('toast').className = ''; son.finReto(true); for (const k of [A, B]) { k.has = k.pies = false; k.shot = k.carga = k.puesto = null; } document.body.className = 'fin'; ui.finTutorial(); festeja(A, .3); }
}) });
/** lo mismo para los entrenamientos de portero. Los tiros salen del gesto y de la física de siempre */
const piezasP = {
  get A() { return A; }, get tiradores() { return [B, ...extras]; }, get ball() { return ball; }, get st() { return st; }, G, store, avisa: (s, ms, tono) => toast(s, ms, tono), pinta: r => ui.entreno(r), ve: () => ve(), hace: (d, alto) => d ? api.dive(lado(d), alto, true) : api.jump(true), lee: () => A.read(ball, path),
  tira(k, a) { shot(k, ...a); ball.lastBy = B; reto.disparo(); }, lanza(a) { son.tiro(A, TIROS[a[0]].son === 'pie', a[1], ball.p); },
  acierto(q) { if (q > .9) son.acierto(); G.hype = q; vib(25); }, fallo() { vib(40); },
  fin(r) {
    ui.monedas([]); G.mode = 'fin'; G.live = false; ctl.reset(); son.finReto(r.record); const nueva = !carrera; if (nueva) api.creaCarrera(P.yo); r.premio = { ...premiaEntreno(carrera, r.tipo, r.nivel, r.rend), nueva }; guardaCarrera(); P.st = { ...carrera.st };
    document.body.className = 'fin'; ui.finEntreno(r, carrera); if (r.estrellas > 1) festeja(A, .3); else if (!r.estrellas) A.play('lamento', { fade: .3 });
  }
};
/** lo mismo para la tanda de penaltis (penales.js) */
const piezasN = Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(piezas), ...Object.getOwnPropertyDescriptors({
  get ia() { return ia; }, avisa: (s, ms, tono) => toast(s, ms, tono), pinta: r => { G.score = [r.est.ga, r.est.gb]; ui.penales(r); hud(); }, hace: (d, alto) => d ? api.dive(lado(d), alto, true) : api.jump(true),
  suena(gol, mio) { if (gol) son.gol(mio); G.hype = gol === mio ? 1 : .4; if (gol && mio) G.flash = .3; vib(gol === mio ? [40, 40, 90] : 40); }, festeja: k => festeja(k, .25),
  /** cambio de tirador detrás de la cortinilla */
  corte(f) { const r = reto, pon = () => { descubre(); if (reto !== r || G.mode !== 'juego') return; tiro.cancela(); ctl.reset(); G.cam = null; f(); }, q = cubre(); q ? q.then(pon) : pon(); }
}) });
/** cortinilla diagonal entre pantallas y partido: tapa el cambio de escena. Es solo un `transform`: no frena el dibujo ni los toques */
const cubre = () => { if (G.mudo || matchMedia('(prefers-reduced-motion:reduce)').matches) return null; document.body.classList.add('cubre'); return new Promise(r => setTimeout(r, 230)); }, descubre = () => document.body.classList.remove('cubre');
let turno = 0;
/** prepara un partido: carga a los dos arqueros, coloca el campo y muestra la presentación. `parcial`: marcador guardado de un partido a medias */
async function start(p, parcial) {
  const n = ++turno; p.uid = uid(); G.vit = null; audio.start(); G.espera = true; document.body.classList.add('espera'); const guarda = esEntreno(p.modo), otros = guarda && p.otros || []; if (guarda) { if (carrera) p.yo = carrera.yo; p.st = carrera ? { ...carrera.st } : Object.fromEntries(K.CLAVES.map(k => [k, 20])); } quieren = [p.yo, p.rival, ...otros]; let a, b, c;
  try { [a, b, c] = await Promise.all([pideArquero(p.yo), pideArquero(p.rival), Promise.all(otros.map(i => pideArquero(i))), cubre(), ...puestos().map(i => equipo.pide(i).catch(() => null))]); } catch (e) { if (n === turno) { G.espera = false; document.body.classList.remove('espera'); descubre(); ui.aviso('No se pudo cargar al arquero. Revisa la conexión e inténtalo otra vez.'); } return false; }
  if (n !== turno) return false; G.espera = false; document.body.classList.remove('espera'); descubre(); sinReto(); P = p; p.anotado = false; hecho = []; premio = fama = null; A.ajeno = false; A.viste(a); B.viste(b); c.forEach((m, i) => extras[i].viste(m)); equipa(); if (p.azar) p.clima = alAzar(); clima.pon(dePartido(p), `${p.uid && p.modo === 'duelo' ? p.uid : p.copa || p.t}-${p.ronda}-${p.i ?? ''}-${p.rival}`, p.ronda === 2); p.tiempo = clima.id; p.deci = importancia(p); medidas(p.dist); limpia(); const ya = arquero(p.yo), el = arquero(p.rival); A.neutro(); B.neutro();
  if (guarda) Object.assign(A, K.cuerpo(p.st), { gasto: 0, coloca: 0 }); else if (p.modo === 'carrera') { Object.assign(A, K.cuerpo(p.st)); Object.assign(B, K.cuerpo(p.ficha.st)); ia.set(K.mente(p.ficha.st, p.ficha.estilo, p.ficha.lado)); } else { Object.assign(A, fisico(ya), manos(ya)); Object.assign(B, fisico(el)); ia.set(perfil(el, p.d)); }
  ia.olvida(parcial && parcial.mem); ia.solo = ia.quieto = false; G.piloto && G.pilotoN && G.piloto.set(G.pilotoN);
  cinta.borra(); cintaGol.borra(); G.ultimo = G.mejor = G.mia = null; G.clips = []; G.tRep = -99; G.tShot = -9; simT = 0; G.S = { a: nuevaSuma(), b: nuevaSuma() }; G.repaso = false; Object.assign(G, { score: [0, 0], clock: p.regla === 'goles' ? Infinity : p.dur, gold: false });
  if (publico) { const c = k => arquero(k).c; publico.arma(aforo(p), { clave: `${p.modo}-${p.ronda || 0}-${p.t ?? ''}-${p.i ?? ''}-${p.rival}`, L: st.linea, banda: st.banda, noche: RX.F.noche, yo: c(p.yo), el: c(p.rival), focos: st.focos.map(m => [m[12], m[14]]) }); }
  if (parcial) { G.S = { a: { ...nuevaSuma(), ...parcial.a }, b: { ...nuevaSuma(), ...parcial.b } }; G.score = [parcial.a.goles, parcial.b.goles]; if (p.regla === 'tiempo') G.clock = clamp(parcial.clock, 0, p.dur); G.gold = !!parcial.gold; if (parcial.en) [A, B].forEach((k, i) => k.energia = clamp(+parcial.en[i] || 0, .2, 1)); }
  document.body.dataset.modo = p.modo; ui.marcador(p); hud(); if (esReto(p)) { G.mode = 'intro'; saque(); return true; } G.foco = -1; G.esc = ESCENAS[p.ronda === 2 ? 'final' : p.deci ? 'semi' : 'previa']; G.escT = 0; enEscena = [A, B]; G.esc.arma(enEscena, G.X, st.linea); ball.p = G.X.balon.slice(); G.mode = 'intro'; document.body.className = 'intro'; ui.presenta(p, G.esc.dur); son.presenta(p.entra && !parcial, p.ronda === 2); return true;
}
/** fin de la presentación (sola o porque el jugador la salta) */
function saque() { if (G.mode !== 'intro') return; const s = G.score, c = G.clock, g = G.gold; limpia(); G.score = s; G.clock = c; G.gold = g; G.mode = 'juego'; document.body.className = 'juego'; hud(); if (G.gold) toast('Gol de oro: el próximo gana'); else if (clima.c.di && !esReto(P)) toast(clima.c.di, 2600); son.comienza(esReto(P)); if (esEntreno(P.modo)) { reto = new Practica(P, piezasP); return; } if (P.modo === 'penales') { G.gold = false; ia.solo = true; reto = new Penales(P.d, piezasN); hud(); return; } serve(A); if (P.modo === 'tutorial') { piezas.nivel(0, 1); reto = new Tutorial(piezasT); return; } if (esReto(P)) { reto = P.modo === 'esquinas' ? new Esquinas(piezas) : new Reto(P.modo, piezas); return; } guardaParcial(); if (G.score[0] !== G.score[1] && (G.gold || P.regla === 'goles' && Math.max(...G.score) >= P.meta)) finish(); }          // un partido guardado justo en el gol decisivo ya está terminado
/** el torneo se guarda durante el partido: cerrar el juego no borra el marcador */
function guardaParcial() {
  if (!P || !['juego', 'gol'].includes(G.mode)) return;
  if (P.modo === 'carrera') { if (carrera && K.actual(carrera).clave === P.clave) { carrera.parcial = { clave: P.clave, a: { ...G.S.a }, b: { ...G.S.b }, clock: 0, gold: false, mem: ia.mem.slice(), en: [A.energia, B.energia] }; guardaCarrera(); } return; }
  if (P.modo !== 'torneo' || !torneo || torneo.estado !== 'curso') return; torneo.parcial = { a: { ...G.S.a }, b: { ...G.S.b }, clock: Number.isFinite(G.clock) ? Math.max(0, G.clock) : 0, gold: G.gold, mem: ia.mem.slice() }; guardaTorneo();
}
const guardaCarrera = () => store.set('carrera', carrera ? K.guarda(carrera) : '');
/** lo último guardado manda: así dos pestañas abiertas no se pisan ni cobran dos veces */
const leeDiario = () => { const t = store.get('diarios'); if (t) diario = D.lee(t) || diario; return diario; };
/** suma el partido terminado a los retos de hoy, una sola vez por partido */
function anotaDiario(gano) { if (!P || P.anotado || esReto(P)) return []; P.anotado = true; hecho = D.registra(leeDiario(), { mejor: G.S.a.mejor, angulo: G.S.a.angulo, atajadas: G.S.a.atajadas, recibidos: G.S.b.goles, gano }); store.set('diarios', D.guarda(diario));
  if (P.evento) { E.registra(leeRegalos(), P.evento, { gano, goles: G.S.a.goles, atajadas: G.S.a.atajadas, recibidos: G.S.b.goles, angulo: G.S.a.angulo }); guardaRegalos(); } return [...cobraRetos(), ...cobraEvento()];
}
const leeRegalos = () => { const t = store.get('eventos'); if (t) regalos = E.lee(t) || regalos; return regalos; }, guardaRegalos = () => store.set('eventos', E.guarda(regalos));
/** paga las metas del evento ya cumplidas; como en los retos, la clave de cada una impide cobrarla dos veces */
const cobraEvento = () => { const L = [], e = E.actual(leeRegalos()); for (const m of e.metas) if (m.hecho && !tienda.pagado(E.pagoMeta(e.sem, m.i))) { const q = tienda.paga(E.pagoMeta(e.sem, m.i), 'evento' + (m.i + 1)); if (q.ok) L.push([`Evento, meta ${m.i + 1}`, q.monedas]); } return L; };
const leeTray = () => { const t = store.get('trayectoria'); if (t) tray = Y.lee(t) || tray; return tray; }, guardaTray = () => store.set('trayectoria', Y.guarda(tray));
/** al abrir el juego: recupera lo guardado y le suma las copas que se ganaron antes de que existiera el museo */
function abreTray() { const t = store.get('trayectoria'); if (t && !Y.lee(t)) store.set('trayectoria-dañada', t); if (Y.enlaza(leeTray(), carrera)) guardaTray(); }
const guardaTorneo = () => store.set('torneo', torneo ? T.guarda(torneo) : '');
/** escena de fondo de cada pantalla del menú; los arqueros aparecen cuando terminan de cargar */
let pedidoEsc = 0;
async function escena(nombre, ids = [], noche = 1, rotulo = '') {
  decora(tr(rotulo || (ids.length === 1 ? arquero(ids[0]).n : 'Duelo')));
  sinReto(); delete document.body.dataset.modo;
  const n = ++pedidoEsc; turno++; descubre(); G.espera = false; document.body.classList.remove('espera'); quieren = ids; const pone = l => { if (G.mode !== 'menu') { limpia(); G.mode = 'menu'; } clima.pon(null); RX.F.noche = noche; medidas(25); G.X = {}; G.cam = null; G.esc = ESCENAS[nombre]; G.escT = 0; enEscena = l.map((m, i) => { const k = [A, B, ...extras][i]; k.viste(m); return k; }); A.ajeno = nombre === 'ficha' || nombre === 'elegir'; if (nombre !== 'tienda') G.vit = null; equipa(); ball.free = false; G.esc.arma(enEscena, G.X, st.linea); ball.p = (G.X.balon || [0, R, 0]).slice(); ball.v = [0, 0, 0]; };
  if (ids.every(i => mdl.has(i))) { ids.forEach(i => pideArquero(i)); pone(ids.map(i => mdl.get(i))); return; } const ya = ids.filter(i => mdl.has(i)); if (G.mode !== 'menu' || nombre === 'ficha' || nombre !== 'elegir' && ya.length) pone(ya.map(i => mdl.get(i)));
  for (const i of ids) { try { await pideArquero(i); } catch (_) {} if (n !== pedidoEsc || G.mode !== 'menu') return; } const l = ids.filter(i => mdl.has(i)); if (l.length) { const t = G.escT, igual = G.esc === ESCENAS[nombre]; pone(l.map(i => mdl.get(i))); if (igual && nombre === 'inicio') G.escT = t; }
}
function goal(who) { if (reto) { G.live = false; reto.gol(); return; } const i = who === A ? 0 : 1, o = who === A ? B : A; G.score[i]++; suma(who).goles++; if (who === B) ia.resultado(true); if (G.tiro && G.tiro.salvo === o) { suma(o).atajadas--; Object.assign(suma(o), G.tiro.antes); G.tiro.salvo = null; } suma(o).racha = 0; G.live = false; G.mode = 'gol'; G.wait = who === A && festE ? 2.6 : 2; G.rep = G.cand = null; if (G.tiro && G.tiro.k === who) G.tiro.nota = nota('gol', o); G.goal = { who, o, side: o.side, t: 0, en: simT }; tiro.cancela(); A.carga = null; hud(); son.gol(who === A); G.hype = 1; G.flash = .35; vib([40, 40, 90]); $('toast').className = ''; ctl.reset(); guardaParcial(); }
/** repetición del gol: diagonal y luego desde detrás de la red */
const tomasGol = (tShot, t) => [{ t0: tShot - .55, t1: Math.min(tShot + .22, t), cam: 'tirador', tira: true, vel: .6, lento: .3, golpe: tShot }, { t0: Math.max(tShot + .1, t - .75), t1: t + .4, cam: 'diagonal', vel: .7, lento: .3, golpe: t - .05 }, { t0: Math.max(tShot + .1, t - .3), t1: t + .5, cam: 'fondo', vel: .4, lento: .22, golpe: t }];
/** guarda una jugada para verla al final, si se pidió ver más de una */
function guarda(tipo, seg, lado, propio) { if (G.reps !== 'todas' && G.reps !== 'goles') return; const c = cinta.recorta(seg[0].t0 - .1, seg[seg.length - 1].t1 + .1); if (c.n > 8) G.clips.push({ tipo, seg, lado, propio, c }); if (G.clips.length > 20) G.clips.shift(); }
/** repite seguidas las jugadas guardadas y después llama a `fin`; false si no hay nada que ver */
function montaje(fin, copa) {
  const otras = G.reps === 'todas' ? G.clips.slice() : G.reps === 'goles' ? G.clips.filter(q => q.tipo === 'gol') : [], u = otras[otras.length - 1], m = G.reps === 'no' ? null : G.mejor, cola = m ? [...otras, m] : otras, n = cola.length;
  const sigue = () => { let q; while ((q = G.cola.shift())) if (lanzaRep(q.seg, q.lado, q.tipo, q.c)) { G.cam = null; $('repT').textContent = q === m ? `La mejor jugada: ${q.tipo === 'gol' ? 'gol' : 'atajada'} de ${q.propio ? arquero(P.yo).n : ui.rival}` : copa && q === u && q.tipo === 'gol' && q.propio ? 'El gol del campeonato' : `${$('repT').textContent} · ${n - G.cola.length} de ${n}`; return true; } G.cola = null; return false; };
  if (!n) return false; G.cola = cola; G.sigue = () => { if (!sigue()) fin(); }; return sigue();
}
function lanzaRep(seg, lado, tipo, c = cinta) { if (!c.empieza(seg)) return false; G.repe = { lado, tipo, c }; G.tRep = simT; ctl.reset(); document.body.classList.add('repe'); $('repT').textContent = { gol: 'Repetición del gol', atajada: 'Repetición de la atajada', final: 'El gol del campeonato' }[tipo]; big(''); $('toast').className = ''; return true; }
function finRep(todo) { if (!G.repe) return; if (G.graba) { const g = G.graba; G.graba = null; audio.noGraba(); if (todo) g.cancela(); else g.termina().then(r => ui.comparte(r), () => ui.comparte({})); } if (todo && G.cola) G.cola.length = 0; G.repe = null; G.cam = null; document.body.classList.remove('repe'); for (const o of nets) if (o.copia) sube(o, o.copia); estela.length = 0; if (G.cola) G.sigue(); else if (G.mode === 'campeon') panelCampeon(); }
/** repite la mejor jugada del jugador mientras la graba. Tocar la pantalla lo cancela */
function comparte() {
  const q = G.mia; if (!q || G.repe || G.graba || G.gala || !(G.mode === 'fin' || G.mode === 'campeon' && G.panel)) return; const copa = G.mode === 'campeon', x = G.X; if (copa) { enEscena = [A, B]; G.X = {}; }
  if (!lanzaRep(q.seg, q.lado, q.tipo, q.c)) { if (copa) { G.X = x; enEscena = [A]; } return; } if (copa) { G.xCopa = x; document.body.classList.remove('panel'); } G.cam = null; $('repT').textContent = 'Grabando tu jugada';
  const n = arquero(P.yo).n; G.graba = new Grabacion(canvas, { titulo: tr(q.tipo === 'gol' ? '¡Golazo!' : '¡Atajadón!'), sub: `${n}${q.kmh ? ` · ${q.kmh} km/h` : ''}`, marcador: `${n}  ${G.score[0]} – ${G.score[1]}  ${ui.rival}`, web: (location.host + location.pathname).replace(/index\.html$|\/$/g, '') }, audio.graba());
}
function pausa(p) { if (p && G.mode !== 'juego') return; G.pausa = p; son.pausa(p); document.body.classList.toggle('pausa', p); if (ctl) ctl.reset(); if (p) { guardaParcial(); tiro.cancela(); ui.pausa(P, G.score, esReto(P) ? '' : ia.lectura); } }
function camaraA(id) { G.vista = id; store.set('camara', id); G.cam = null; toast('Cámara: ' + CAMS.find(c => c.id === id).n); ctl.marca(); }
function endGoal() { const g = G.goal; G.goal = null; guarda('gol', tomasGol(G.tShot, g.en), g.side, g.who === A); if (G.tiro && G.tiro.nota) aspira('gol', G.tiro.nota, G.tShot, g.en, g.side, g.who); const decide = marca(), corta = decide && G.reps !== 'no' && !G.mudo && !G.repaso ? cinta.recorta(g.en - .95, g.en + .5) : null; if (g.who === A) { [cinta, cintaGol] = [cintaGol, cinta]; G.ultimo = { t: G.tShot, en: g.en, lado: g.side }; } cinta.borra(); if (P.regla === 'goles' && Math.max(...G.score) >= P.meta) return finish(); if (G.gold || G.clock <= 0 && G.score[0] !== G.score[1]) return finish(); if (G.clock <= 0) golden(); A.reset(true); B.reset(true); G.mode = 'juego'; big(''); serve(g.o); if (corta && lanzaRep(tomaCorta(G.tShot, g.en), g.side, 'gol', corta)) G.repaso = true; }          // el saque espera a que acabe el repaso: nunca se pierde juego
let marcaP = null;
/** el marcador crece y dice qué está en juego cuando una semifinal o una final se puede decidir. Devuelve si acaba de cambiar a ese momento */
function marca(q = punto(P, G.score, G.clock, G.gold, ui && ui.rival)) { const s = q ? q.join('|') : '', antes = marcaP; if (s === (antes || '')) return false; marcaP = s || null; document.body.classList.toggle('punto', !!q); $('pto').textContent = q ? q[1] : ''; $('pto').dataset.de = q ? q[0] : ''; if (q && G.mode !== 'intro') audio.suena('desbloqueo', { v: .35, cada: 2 }); return !!q; }
function golden() { G.gold = true; toast('Gol de oro: el próximo gana'); hud(); }
function finish() {
  const w = G.score[0] > G.score[1], oro = G.gold; if (G.cand) { G.cand.en = 0; anotaCand(); } marca(null); G.mode = 'fin'; tiro.cancela(); son.final(); big(''); $('toast').className = ''; if (!ball.free) { A.has = B.has = A.pies = B.pies = false; A.shot = B.shot = A.carga = B.carga = A.puesto = B.puesto = null; ball.free = true; ball.shoot(ball.p, [0, .4, 0]); ball.lastBy = null; } ctl.reset(); G.rep = null; ui.monedas([...cobra(w), ...anotaDiario(w)]);
  if (P.modo === 'torneo' && torneo) { const vale = torneo.estado === 'curso' && torneo.ronda === P.ronda; T.registra(torneo, { yo: { ...G.S.a }, el: { ...G.S.b }, oro }); guardaTorneo(); if (vale) { fama = Y.partidoTorneo(leeTray(), torneo, P.ronda, { yo: G.S.a, el: G.S.b, oro }); guardaTray(); } if (torneo.estado === 'campeon') return celebra(w, premia); }
  if (P.modo === 'carrera' && carrera) { premio = K.registra(carrera, P.clave, { yo: G.S.a, el: G.S.b, oro }); guardaCarrera(); if (premio) { fama = Y.partidoCarrera(leeTray(), carrera, premio, P.clave, { yo: G.S.a, el: G.S.b, oro }); guardaTray(); } if (premio && premio.trofeo) return celebra(w, premia); }
  const acta = () => { if (gala(acta)) return; document.body.className = 'fin'; son.resultado(w, premio); if (hecho.length) audio.suena('desbloqueo', { en: 2.6 }); if (P.modo === 'carrera') ui.car.final(P, G.S, premio); else ui.final(P, G.S, oro, torneo); festeja(w ? A : B, .2); (w ? B : A).play('lamento', { fade: .3 }); };
  celebra(w, () => { document.body.className = ''; if (!montaje(acta)) acta(); });
}
/** una atajada entra en la lista cuando ya se vio cómo termina */
function anotaCand() { const q = G.cand; G.cand = null; aspira('atajada', q.n, q.tiro, q.t, q.k.side, q.k); }
/** final de un partido decisivo: el ganador celebra delante del público, unos segundos y siempre se puede saltar. Los demás partidos pasan directos al resultado */
function celebra(w, sigue) {
  if (!P.deci || G.mudo) return sigue(); const g = w ? A : B, f = P.deci === 2; G.cam = null; G.festejo = { t: 0, dur: f ? 4.4 : 3.4, g, f, sigue }; for (const k of [A, B]) { k.toMove(.2); k.move = [0, 0]; } festeja(g, .2); (w ? B : A).play('lamento', { fade: .3 }); ball.free = false; ball.v = [0, 0, 0];
  document.body.className = 'festejo'; $('ceT').textContent = w ? f ? '¡Final ganada!' : '¡A la final!' : f ? `${ui.rival} gana la final` : `${ui.rival} pasa a la final`; $('ceP').textContent = `${arquero(P.yo).n} ${G.score[0]}–${G.score[1]} ${ui.rival}`; son.celebra(w, f);
}
function sigueFestejo() { const q = G.festejo; if (!q) return; G.festejo = null; q.sigue(); }
/** premios individuales de la competición que acaba de terminar, una sola vez. Los datos ya están guardados: aquí solo se enseñan. Devuelve si hay algo que enseñar */
function gala(sigue) {
  if (!fama || !fama.comp || !fama.comp.pr.length || fama.visto || G.mudo) return false; fama.visto = true; G.gala = true; document.body.className = 'gala'; ui.museo.gala(fama, () => { if (!G.gala) return; G.gala = null; document.body.className = G.mode === 'campeon' ? 'campeon' : ''; sigue(); }); return true;
}
/** ceremonia: copa y confeti, repetición del último gol y estadísticas del campeonato */
function premia() { limpia(); G.mode = 'campeon'; G.panel = false; G.esc = ESCENAS.copa; G.escT = 0; enEscena = [A]; G.esc.arma(enEscena, G.X, st.linea); ball.p = G.X.balon.slice(); document.body.className = 'campeon'; fiesta(false); son.campeon(); vib([60, 60, 60, 60, 160]); }
const fiesta = (panel, gol) => { $('caV').hidden = !G.mia; return P && P.modo === 'carrera' ? ui.car.campeon(P, G.S, premio, panel, gol) : ui.campeon(torneo, panel, gol); };
/** pasa a la siguiente parte de la ceremonia */
function sigueCopa() { if (G.mode !== 'campeon' || G.gala || G.repe || G.panel) return; const x = G.X; enEscena = [A, B]; G.X = {}; G.xCopa = x; if (montaje(panelCampeon, true)) return; G.X = x; G.xCopa = null; enEscena = [A]; if (!verGol()) panelCampeon(); }
function verGol() { const u = G.ultimo; if (!u) return false; enEscena = [A, B]; const x = G.X; G.X = {}; if (!lanzaRep(tomasGol(u.t, u.en), u.lado, 'final', cintaGol)) { G.X = x; enEscena = [A]; return false; } G.xCopa = x; document.body.classList.remove('panel'); return true; }
function panelCampeon() { if (G.xCopa) { G.X = G.xCopa; G.xCopa = null; } enEscena = [A]; ball.p = G.X.balon.slice(); if (gala(panelCampeon)) return; G.panel = true; G.cam = null; ball.p = G.X.balon.slice(); ball.q = [0, 0, 0, 1]; fiesta(true, !!G.ultimo); if (!G.X.dicho) { G.X.dicho = true; son.desbloqueo(P && P.modo === 'carrera' ? premio : null); if (hecho.length && !(premio && premio.abre !== null)) audio.suena('desbloqueo', { en: .25 }); } document.body.classList.add('panel'); }
let tT; function toast(s, ms = 1300, tipo = '') { const e = $('toast'); e.textContent = s; e.className = 'on ' + tipo; clearTimeout(tT); tT = setTimeout(() => e.className = '', ms); } function big(s, ok) { const e = $('big'); e.textContent = s; e.className = s ? 'on ' + (ok ? 'ok' : 'no') : ''; }
let turnoS = '';
/** quién tiene la jugada: una línea bajo el marcador, que solo toca la página cuando cambia */
function jugada() {
  const s = reto && reto.tipo === 'penales' ? reto.fase === 'pausa' ? '|' + (reto.est.muerte ? 'Muerte súbita' : 'Tanda de penaltis') : reto.tuyo ? 'yo|Tu penalti' : 'el|Ataja su penalti' : G.mode === 'gol' ? G.goal && G.goal.who === A ? 'yo|Gol tuyo' : `el|Gol de ${ui.rival}` : A.has || A.shot && !A.shot.done ? 'yo|Tu tiro' : B.has || B.shot && !B.shot.done ? 'el|Prepárate para atajar' : ball.free && G.live && ball.lastBy === A ? 'yo|Tu remate va en camino' : ball.free && G.live && ball.lastBy === B ? 'el|¡Ataja!' : ball.free && ball.servicio > 0 ? '|Saque' : '|Balón suelto';
  if (s === turnoS) return; turnoS = s; const [q, t] = s.split('|'); $('hud').dataset.de = q; $('turno').textContent = t;
}
const cifra = (i, v) => { const e = $(i); if (e.textContent === String(v)) return; e.textContent = v; e.classList.remove('sube'); if (v > 0 && G.mode === 'gol') { void e.offsetWidth; e.classList.add('sube'); } };
function hud() { cifra('sa', G.score[0]); cifra('sb', G.score[1]); $('clk').textContent = clkS = clockTxt(); if (G.mode !== 'gol') marca(); }
/** en la carrera, los reflejos deciden cuándo se distingue el tiro rival; en los demás modos, al instante */
const ve = () => A.reflejo === undefined || !G.live || (A.awareT || 0) >= reaccion(A, A.reflejo, A.especial ? A.read(ball, path) : null);
const lado = d => Math.abs(G.der[0]) > .5 ? d * Math.sign(G.der[0]) : d;          // izquierda y derecha según lo que muestra la cámara
const api = {
  start, toast, pausa, finRep: () => finRep(true), dive(d, high, ya) { if (!enJuego() || A.has) return; d = lado(d); if (reto && reto.pide && !ya && reto.pide(d, high)) return; const inc = ball.free && ball.v[2] > 2, i = inc && ve() ? A.read(ball, path) : null; A.dive(d, i && i.t < 1 && Math.sign(i.x - A.p[0]) === d ? i : null, high); },
  /** blocaje: despejar en vez de atrapar */
  despeja() { if (enJuego() && practica()) reto.accion('despejar'); },
  jump(ya) { if (!enJuego() || A.busy || A.has) return; if (reto && reto.pide && ya !== true && (reto.accion && reto.accion('atrapar') || reto.pide(0))) return; if (A.suelto(ball) && A.aTiro(ball, 3.4)) return A.aTiro(ball, 1.7) ? A.agacha(ball) : undefined; /* balón que rueda cerca: se agacha a por él, no salta; si aún está lejos, corre */ const i = ball.free && ball.v[2] > 2 && ve() ? A.read(ball, path) : null; A.save(i && i.t < .8 ? { ...i, x: clamp(i.x, A.p[0] - .5, A.p[0] + .5) } : { x: A.p[0], y: 2, t: .3 }); },
  hasBall: () => A && A.has, contra: () => A.has && !practica() && !A.pies && !A.shot && G.gesto === 'mano' && G.hold < (A.tContra || 1.9) && G.tuvo, tecla: (k, d) => { if (!d || enJuego() && A.has && !practica()) tiro.tecla(k, d); },
  /** con qué se pega: 'mano' o 'volea' con el balón en las manos, 'suelo' con el balón a los pies */
  gesto(k) { if (!enJuego() || practica() || A.penal || G.prep || A.shot) return; if (k === 'suelo') { if (A.has) A.baja(); return; } G.gesto = k; store.set('gesto', k); if (A.pies) A.sube(); }, gestoAct: () => A.pies || A.state === 'bajar' ? 'suelo' : G.gesto, audio, saque, sigueCopa, sigueFestejo, verGol, escena, store, sonido: () => audio.start(),
  get torneo() { return torneo; }, get partido() { return P; },
  /** crea, abandona o continúa el torneo guardado */
  creaTorneo(c) { torneo = T.nuevo(c); torneo.id = uid(); guardaTorneo(); audio.suena('torneo', { v: .8 }); return torneo; }, dejaTorneo() { torneo = null; guardaTorneo(); }, juegaTorneo() { const c = T.actual(torneo); return start({ modo: 'torneo', ronda: c.ronda, fase: c.fase, entra: c.ronda === 0, copa: torneo.id, yo: torneo.yo, rival: c.rival, regla: torneo.regla, meta: torneo.meta, dur: torneo.dur, dist: 25, d: T.dificultad(torneo.nivel, c.ronda) }, torneo.parcial); },
  /** retos de hoy y los que se cumplieron en el último partido */
  comparte, get jugada() { return G.mia; },
  /** entrada diaria: qué toca y si ya se cobró hoy; y el evento de la semana */
  get regalo() { return { dia: E.escalon(leeRegalos()), cobrado: tienda.pagado(E.pagoDia()) }; }, cobraDia() { if (tienda.pagado(E.pagoDia())) return 0; const e = E.escalon(leeRegalos()), r = tienda.paga(E.pagoDia(), 'dia' + e); if (!r.ok) return 0; E.entra(regalos); guardaRegalos(); audio.suena('desbloqueo'); return r.monedas; },
  get evento() { return E.actual(leeRegalos()); }, cobraEvento, metaCobrada: (s, i) => tienda.pagado(E.pagoMeta(s, i)),
  get diario() { return leeDiario(); }, get hecho() { return hecho; }, get suma() { return G.S; }, cobraRetos, cobrado: r => tienda.pagado(D.pago(r)),
  /** premios, temporadas y reputación, y lo que cambió en el último partido */
  get trayectoria() { return leeTray(); }, get fama() { return fama; },
  // ---------- tienda ----------
  tienda, get anuncios() { return anuncios; }, equipa: () => equipa(),
  /** enseña un producto: suelto, puesto en el arquero o como estadio */
  mira(id) {
    const p = producto(id), c = p.cat, pie = p.sitio === 'patada', S = ESCENAS.tienda.v, modo = c === 'estadio' ? 'estadio' : c === 'kit' || c === 'fest' || c === 'atajada' || c === 'pack' || c === 'acc' ? 'cuerpo' : 'objeto', nuevo = !G.vit || G.vit.modo !== modo || S.balon !== (c === 'pack') || G.esc !== ESCENAS.tienda; G.vit = { id, modo, cat: c, gira: true, t: 0 }; Object.assign(S, { modo, sitio: c === 'acc' ? p.sitio : '', balon: c === 'pack', yaw: c === 'fest' ? 0 : pie ? 1.15 : c === 'atajada' ? (p.giro || 0) : modo === 'cuerpo' ? -.25 : 0, pitch: 0, fest: null, ataja: c === 'atajada' && !pie, patea: null });
    if (nuevo) escena('tienda', modo === 'cuerpo' ? [ui.yo] : [], 1, 'Tienda'); else equipa(); if (c === 'fest' || c === 'atajada') (p.gratis ? Promise.resolve({ clip: pie ? 'patada' : 'estirada_alta_izq' }) : equipo.pide(id)).then(d => { if (G.vit && G.vit.id === id) S[pie ? 'patea' : 'fest'] = d.clip; }).catch(() => {}); return p.piezas ? Promise.all(p.piezas.map(q => equipo.pide(q))) : p.gratis ? Promise.resolve() : equipo.pide(id);
  },
  gira(dx, dy) { if (!G.vit) return; const S = ESCENAS.tienda.v; G.vit.gira = false; S.yaw += dx * .011 * (S.modo === 'estadio' ? -.35 : 1); S.pitch = clamp(S.pitch + dy * .008, -1.1, 1.1); },
  // ---------- carrera ----------
  get carrera() { return carrera; },
  creaCarrera(yo) { if (carrera) carrera.yo = yo; else { carrera = K.nueva(yo); carrera.id = uid(); } guardaCarrera(); if (Y.enlaza(leeTray(), carrera)) guardaTray(); }, borraCarrera() { carrera = null; guardaCarrera(); Y.olvida(leeTray()); guardaTray(); },
  eligeTorneo(t) { const ok = K.elige(carrera, t); if (ok) guardaCarrera(); return ok; }, mejora(k, visto) { const r = K.mejora(carrera, k, visto); if (r) { guardaCarrera(); audio.suena('mejora'); } return r; },
  juegaCarrera() { const q = K.actual(carrera); return start({ modo: 'carrera', ronda: q.rival.final ? 2 : q.i ? 1 : 0, fase: `${q.torneo.n}, partido ${q.i + 1} de ${K.PARTIDOS}`, yo: carrera.yo, rival: q.rival.id, ficha: q.rival, st: { ...carrera.st }, clave: q.clave, t: q.t, i: q.i, entra: q.i === 0, regla: 'goles', meta: q.rival.meta, dur: 0, dist: 25, d: 0 }, q.parcial); },
  sal() { guardaParcial(); const m = P && P.modo; P = null; ui.ve(m === 'torneo' ? 'cuadro' : m === 'carrera' ? 'carrera' : 'inicio'); },
  camara(id) { if (!id) id = CAMS[(CAMS.findIndex(c => c.id === G.vista) + 1) % CAMS.length].id; camaraA(id); }, reps(v) { G.reps = v; store.set('reps', v); },
  calidad(v) { store.set('calidadFija', v); if (publico) { publico.nivel = v === '0' ? 1 : 3; publico.sucio = true; } if (v === 'auto') { gq.manual = undefined; gq.fijo = false; gq.ref = null; gq.bad = gq.good = gq.warm = 0; } else { gq.manual = +v; gq.lvl = +v; gq.scale = 1; applyLevel(); } }, calidadAct: () => gq.manual === undefined ? 'auto' : String(gq.manual)
};
// ---------- tiro del jugador ----------
/** punto del mundo -> píxeles de la pantalla */
function pantalla(p) { const M_ = RX.F.vp, v = [0, 1, 3].map(r => M_[r] * p[0] + M_[4 + r] * p[1] + M_[8 + r] * p[2] + M_[12 + r]); return v[2] < .05 ? null : [(v[0] / v[2] + 1) / 2 * ancho(), (1 - v[1] / v[2]) / 2 * alto()]; }
/** píxel -> punto del césped, o null si apunta al cielo */
function cesped(x, y) { const n = [x / ancho() * 2 - 1, 1 - y / alto() * 2], I = RX.F.inv, un = z => { const v = [n[0], n[1], z, 1], o = [0, 1, 2, 3].map(r => I[r] * v[0] + I[4 + r] * v[1] + I[8 + r] * v[2] + I[12 + r]); return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; }, a = un(-1), b = un(1), t = a[1] / (a[1] - b[1]); return t > 0 && t < 1 ? V.lerp(a, b, t) : null; }
/** arranque de la flecha: el balón si está en el césped; si no, el suelo delante del arquero */
const pieFlecha = () => A.pies ? [ball.p[0], 0, ball.p[2]] : [A.p[0], 0, A.p[2] - .45];
const mando = {
  listo: () => enJuego() && !practica() && A.has && !A.vuelve && !A.shot && (!A.busy || A.penal && A.state === 'carga' || A.pies && A.vuelta && A.state === 'subir' || A.state === 'levantarse' || A.state === 'atajada'),
  empieza() { const k = A.pies ? 'suelo' : api.contra() ? 'contra' : G.gesto; if (!A.penal) A.startCharge(k, ball); return k; },
  cancela: () => A && !A.penal && A.cancelCharge(), balon: () => ball && pantalla(ball.p),
  golpea(p, toque) { if (A.has) A.golpe(p.kind, p.dir, clamp(p.pow, .04, 1), toque); },
  /** sentido (dx, dy) en la pantalla -> ángulo en el campo, con cualquier cámara: la flecha sale justo al contrario del dedo. En las dos vistas pegadas al hombro la cámara está ladeada: ahí hacia atrás siempre es recto */
  rumbo(dx, dy) { if (G.vista === 'potencia' || G.vista === 'cesped') { const a = Math.atan2(dx, -dy); return Math.abs(a) > 1.75 ? null : a * .7; } const o = pieFlecha(), b = pantalla(o); if (!b) return null; const l = Math.hypot(dx, dy) || 1, g = cesped(b[0] + dx / l * 6, b[1] + dy / l * 6); return g ? Math.atan2(g[0] - o[0], -(g[2] - o[2])) : null; }
};
/** el balón ampliado es el mismo modelo del partido, dibujado una vez */
function fotoBalon() {
  const gl = RX.gl, n = Math.min(480, canvas.width, canvas.height), c = $('bola'), x = c.getContext('2d'), d = 3, q = Math.asin(R / d); c.width = c.height = 480; RX.camera([.25, 60.35, d], [0, 60, 0], q * 2.02, 1); gl.viewport(0, 0, n, n); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); RX.bind(0, RX.sh.tex);
  const u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, M.tq([0, 60, 0], [.1, .2, 0, .975])); pintaBalon(u); x.save(); x.beginPath(); x.arc(240, 240, 236, 0, 7); x.clip(); x.drawImage(canvas, 0, canvas.height - n, n, n, 0, 0, 480, 480); x.restore();
}
/** por qué falló el último tiro del jugador, a partir de su propia trayectoria */
function motivo(x, y) {
  const o = G.tiro.o, X = st.arco.X; if (o.tuerce && Math.abs(x) >= X && Math.abs(x - Math.tan(o.tuerce) * (o.P[2] + st.linea)) < X - .15) return reto ? 'Se te desvió: tan fuerte es difícil apuntar' : 'Se te desvió: mejora la precisión'; const fuera = Math.abs(x) >= X; if (!fuera) return y >= st.arco.Y ? o.toque[1] < -.12 ? o.power > .75 ? 'Alto: muy fuerte para pegarle tan abajo' : 'Alto: le pegaste muy abajo' : 'Alto' : '';
  if (Math.abs(AMB.viento) > 2) { const a = AMB.viento; AMB.viento = 0; const sin = cruza(o.P, o, -st.linea)[0]; AMB.viento = a; if (Math.abs(sin) < X) return 'Se lo llevó el viento'; }
  const s = cruza(o.P, { v: o.v, w: [o.w[0], 0, o.w[2]] }, -st.linea)[0]; return Math.abs(s) < X ? 'Se fue por el efecto' : Math.abs(o.toque[0]) > .2 && Math.sign(o.toque[0]) === Math.sign(x) ? 'Afuera: le faltó curva' : 'Afuera: apuntaste muy abierto';
}
// ---------- simulación ----------
function sim(dt) {
  const prac = practica(), dos = prac ? [A] : [A, B]; simT += dt; if (G.mode === 'menu' || G.mode === 'intro' || G.mode === 'campeon') { // escenas: los arqueros actúan y el balón espera quieto
    G.escT += dt; path = []; if (G.esc.paso) G.esc.paso(G.escT, dt, enEscena, G.X); if (G.esc === ESCENAS.tienda && (G.esc.v.ataja || G.esc.v.patea)) { ball.p = (G.X.balon || [0, .11, -200]).slice(); const a = (G.X.giro || 0) / 2; ball.q = [Math.sin(a), 0, 0, Math.cos(a)]; } if (G.mode === 'intro') { const f = G.esc.foco ? G.esc.foco(G.escT) : 0; if (f !== G.foco) $('pres').dataset.foco = G.foco = f; } for (const k of enEscena) k.update(dt, ball, path); if (G.mode === 'intro' && G.escT >= G.esc.dur) saque(); else if (G.mode === 'campeon' && !G.panel && !G.gala && G.escT > 7.5) sigueCopa(); updateNets(dt); return; }
  if (G.mode === 'juego' && (P.modo === 'torneo' || P.modo === 'carrera') && (G.tGuarda = (G.tGuarda || 0) + dt) > 5) { G.tGuarda = 0; guardaParcial(); }
  if (ball.servicio > 0) { ball.servicio -= dt; }
  path = ball.free ? predict(ball, ball.p, ball.v, ball.w) : [];
  if (G.mode === 'juego') {
    if (!(ball.free && ball.lastBy === null && ball.servicio > 0)) G.clock -= dt; if (G.clock <= 0 && !G.gold) { if (G.score[0] === G.score[1]) golden(); else if (acabo()) return finish(); }
    A.awareT = (A.awareT || 0) + dt; const m0 = ctl.move(), D = G.der, mv = [D[0] * m0[0] - D[1] * -m0[1], D[1] * m0[0] + D[0] * m0[1]]; A.move = mv; { const p = G.prep, d = p ? p.dir : A.shot && A.shot.dir; if (!G.piloto) A.aimX = !A.has && !A.shot ? undefined : d === undefined || d === null ? 0 : A.p[0] + Math.tan(d) * (A.p[2] + st.linea); } A.alerta = ball.free && ball.lastBy === B && ball.v[2] > 3;
    if (prac) { prac.quieto = Math.hypot(...mv) < .1; const e = prac.empuja(prac.quieto); if (e) A.move = [e[0], prac.quieto ? e[1] : mv[1]]; }
    if (!prac && !(reto && reto.mueve) && !A.busy && !A.has && ball.free && Math.hypot(...mv) < .1 && ball.p[2] > .15 && !(ball.servicio > 0) && V.len(ball.v) < (G.live ? 3.2 : 7) && Math.abs(ball.p[2]) < st.linea) { const q = A.cruce(ball), dx = q[0] - A.p[0], dz = q[2] - A.p[2], l = Math.hypot(dx, dz); if (l > .55) A.move = [dx / l, dz / l]; }
    if (A.coloca) { G.quieto = B.has && !A.busy && !A.has && Math.hypot(...mv) < .1 ? (G.quieto || 0) + dt : 0; if (G.quieto > .6) { const dx = clamp(B.p[0] * .22, -.9, .9) - A.p[0]; if (Math.abs(dx) > .1) A.move = [clamp(dx * 2, -1, 1) * A.coloca, 0]; } }          // carrera: con buena colocación, si no lo mueves se centra solo mientras el rival prepara
    if (G.piloto) G.piloto.update(dt, ball, path, B); else if (A.awareT > reaccion(A, Math.min(.3, A.reflejo ?? .16), A.especial ? A.read(ball, path) : null)) A.auto(ball, path);
    if (reto && reto.mueve) reto.mueve(dt, path); else if (!prac) ia.update(dt, ball, path, A);
    if (G.prep) A.pw = damp(A.pw, G.prep.pow, 9, dt); if (prac) G.hold = 0; else if (A.has) { G.hold += dt; if (!A.shot && !G.piloto) tiro.paso(dt, (A.tenencia || TENENCIA) - G.hold); else if (tiro.hecho > 0) tiro.paso(dt, 9); } else { if (!A.shot && G.prep) tiro.cancela(); if (tiro.hecho > 0) tiro.paso(dt, 9); }
    if (G.cand && (G.cand.en -= dt) < 0) anotaCand();
    if (G.rep && (G.rep.en -= dt) < 0) { const q = G.rep; G.rep = null; G.tRep = q.t; guarda('atajada', [{ t0: Math.max(q.tiro - .25, q.t - 1.3), t1: q.t + .6, cam: Math.random() < .5 ? 'diagonal' : 'bajo', vel: .7, lento: .24, golpe: q.t }], q.k.side); }
  } else { A.move = B.move = [0, 0]; }
  if (G.mode === 'gol') { const g = G.goal; g.t += dt; for (const k of [A, B]) if (g.t > .35 && !k.busy) { if (!k.celebro) { k.celebro = 1; if (k === g.who) festeja(k, .25); else k.play('lamento', { fade: .25 }); } } G.wait -= dt; if (g.t > 1.0) G.corta = true; if (G.wait <= 0) { A.celebro = B.celebro = 0; endGoal(); return; } }
  A.update(dt, ball, path); if (prac) prac.actua(dt, path); else B.update(dt, ball, path);
  if (ball.free) {
    A.rewind(dt); B.rewind(dt); let v0 = V.len(ball.v), red = Math.abs(ball.p[2]) > st.linea - 1.2 - v0 * dt || dos.some(k => Math.abs(ball.p[2] - k.p[2]) < 1.6 + v0 * dt && Math.abs(ball.p[0] - k.p[0]) < 3.6), n = Math.max(1, Math.round(dt / DT), red ? Math.min(32, Math.ceil(v0 * dt / .045)) : 1), h = dt / n, z0;          // junto a la malla y a los arqueros el paso se afina: el balón avanza menos de medio radio cada vez
    for (let i = 0; i < n && ball.free; i++) {
      A.advance(h); B.advance(h); z0 = ball.p[2]; ball.step(h); if (reto) reto.sigue(); if (G.mode === 'juego' && ball.free) for (const k of dos) { const c = k.collide(ball); if (c === 'atrapa') { caught(k); break; } if (c === 'desvia' && k.lastDef !== time) { k.lastDef = time; if (G.live && G.tiro && G.tiro.k !== k) { salva(k); son.parada(k, k.state === 'estirada'); G.live = false; if (k === A) { toast(k.esp && (k.esp === 'escorpion' ? k.toque_ === 'pie' : k.toque_ === 'mano') ? ESPECIALES[k.esp].grito : { pie: '¡Con el pie!', punos: '¡De puños!', cuerpo: '¡Con el cuerpo!' }[k.toque_] || '¡Desvío!', 1300, 'ok'); vib(15); } else if (!reto) toast(`Lo desvió ${ui.rival}`, 1300, 'mal'); } } } else for (const k of dos) k.collide(ball);
      if (G.mode === 'juego') { const L = st.linea, z = ball.p[2]; if (Math.abs(z) > L + R + .05 && Math.abs(z0) <= L + R + .05 && Math.abs(ball.p[0]) < st.arco.X - .02 && ball.p[1] < st.arco.Y) { if (ball.lastBy) goal(z < 0 ? A : B); else ball.fuera = true; } if (G.mode === 'juego' && z < -L && z0 >= -L && ball.lastBy === A && G.tiro && G.tiro.k === A && !G.tiro.salvo && !G.tiro.palo && !G.tiro.dicho) { G.tiro.dicho = true; const m = motivo(ball.p[0], ball.p[1]); if (reto) G.tiro.motivo = m; else if (m) toast(m, 2200, 'mal'); } }          // un saque que nadie toca no es gol: se repite
    }
    if (G.mode === 'juego' && !reto && ball.free && !A.shot && !B.shot) { // balón muerto: fuera, detrás del arco o parado donde nadie llega
      if (varado(dt)) return;
      const p = ball.p, off = Math.abs(p[2]) > st.linea + .35 || ball.fuera || Math.abs(p[0]) > st.banda + .2; if (off && ball.servicio <= 0) G.dead += dt * (ball.fuera ? 2 : 1); else G.dead = Math.max(0, G.dead - dt); if (G.dead > (Math.abs(p[0]) < st.arco.X + .6 && Math.abs(p[2]) < st.linea + 3.2 ? V.len(ball.v) < 2.5 ? .6 : 1.1 : .5)) { if (G.live) { G.live = false; } const to = ball.lastBy ? (Math.abs(p[2]) > st.linea ? (p[2] > 0 ? A : B) : ball.lastBy === A ? B : A) : p[2] < 0 ? B : A; if (!to.busy) serve(to); }
    }
  }
  if (G.mode === 'juego' && ball.free) for (const k of dos) if (k.recoge(dt, ball, G.live)) { caught(k); break; }
  // vigilante: un balón quieto que nadie alcanza vuelve a jugarse siempre
  if (reto && G.mode === 'juego') reto.paso(dt);
  if (G.mode === 'juego' && !reto && ball.free && V.len(ball.v) < .5) { G.idle += dt; /* entre las dos líneas nadie puede ir a buscarlo: se reanuda antes */ if (G.idle > (Math.abs(ball.p[2]) < A.zona - 1 ? 1.1 : 2.6)) { G.idle = 0; A.shot = B.shot = A.carga = B.carga = null; tiro.cancela(); const to = ball.p[2] > 0 ? A : B; to.reset(true); serve(to); } } else G.idle = 0;
  updateNets(dt); for (let i = parts.length; i--;) { const q = parts[i]; q.t -= dt; q.v[1] -= 6 * dt; q.p = V.mad(q.p, q.v, dt); if (q.t < 0) parts.splice(i, 1); }
}
/** con el reloj en cero, ¿ya no queda nada por ver? Quien preparaba su tiro lo termina (su tiempo de posesión lo limita) y un balón en juego sigue hasta que entra, lo atrapan o habría que sacar */
function acabo() {
  if (ball.free) { G.cierre = null; return ball.lastBy === null; } const k = A.has ? A : B; if (G.cierre === k && k.has) return false; if (G.cierre === null || !k.has || !(k.carga || k.shot || k === A && G.prep)) return true;
  G.cierre = k; if (k === A) toast('¡Último tiro!', 1600); return false;
}
/** ¿el balón se va a quedar entre las dos líneas que ningún arquero puede pasar? En cuanto se ve que no llega a nadie, o que llegaría arrastrándose, se saca otra vez */
function varado(dt) {
  const p = ball.p, v = ball.v, s = Math.hypot(v[0], v[2]), tope = A.zona - .75; if (ball.servicio > 0 || Math.abs(p[2]) > tope || p[1] > R + .5 || Math.abs(v[1]) > 1.6) { G.varado = 0; return false; }
  const d = rodara(s), u = s > .01 ? Math.abs(v[2]) / s : 0, falta = tope - p[2] * Math.sign(v[2] || 1), llega = d * u > falta + .15, lento = s < 2.6 && falta / Math.max(.05, s * u) > 1.3; if (llega && !lento) { G.varado = 0; return false; }
  if ((G.varado = (G.varado || 0) + dt) < .22) return false; const fin = llega ? Math.sign(v[2]) : Math.sign(p[2] + v[2] * .3), to = fin > 0 ? A : B, k = to; if (k.busy && !(k.state === 'levantarse' && k.t > k.clip.dur * .45)) return false;          // espera solo a que quien recibe termine de levantarse
  G.varado = 0; G.idle = 0; serve(to); return true;
}
// ---------- cámara ----------
function camera(dt) {
  const asp = canvas.width / canvas.height, por = asp < 1, L = st.linea, g = G.goal, t = time; let c, key;
  if (G.repe) { const s = VW.tramo; key = 'rep' + VW.k; const ld = s.tira ? -G.repe.lado : G.repe.lado, k = VW.pies[ld > 0 ? 2 : 5]; c = repeticion(s.cam, VW.p, ld, k, L, asp, VW.u); }
  else if (G.mode === 'menu' || G.mode === 'intro' || G.mode === 'campeon') { c = G.esc.cam(G.escT, asp, por, enEscena, G.panel); key = c.key; }
  else if (G.mode === 'fin' || g && g.t > .95) { const k = g ? g.who : (reto || G.score[0] > G.score[1] ? A : B), q = g ? .5 + g.t * .16 : G.festejo ? -.75 + G.festejo.t * .24 : Math.sin(t * .3) * .5; key = 'fest'; c = { eye: [k.p[0] + Math.sin(q) * 3.3, 1.25, k.p[2] - k.side * Math.cos(q) * 3.6], tgt: [k.p[0], 1.05, k.p[2]], fov: por ? 1.05 : .70 }; if (!g && !por && !G.festejo) c = encuadra(c.eye, c.tgt, c.fov, -.46, asp); }
  else if (reto && reto.camara && (c = reto.camara(G.vista, asp))) { key = 'pen' + G.vista + reto.tuyo; G.der = derecha(c); }
  else { key = G.vista; G.carga = damp(G.carga, G.prep || A.shot && !A.shot.done || ball.free && ball.lastBy === A && G.live && ball.v[2] < -3 ? 1 : 0, 5, dt); G.pie = damp(G.pie || 0, A.pies ? 1 : 0, 5, dt); c = vista(G.vista, A, B, ball, L, asp, G.carga, G.pie, G.techo); }
  if (!G.cam || G.camM !== key) G.cam = c; else { const k = 1 - Math.exp(-(G.repe ? 9 : 6.5) * dt); G.cam = { eye: V.lerp(G.cam.eye, c.eye, k), tgt: V.lerp(G.cam.tgt, c.tgt, k), fov: lerp(G.cam.fov, c.fov, k) }; }
  G.camM = key; if (G.dbg) G.cam = { ...G.dbg }; G.cam.eye[1] = Math.max(.22, G.cam.eye[1]); if (!G.repe && key === G.vista) G.der = derecha(G.cam); G.golpe = damp(G.golpe, 0, 7, dt); const q = key === G.vista && ball.lastBy === A ? G.golpe : 0, s = Math.sin(time * 71) * q * .018;          // el golpe fuerte sacude un instante la cámara y abre la vista
  RX.camera(V.add(G.cam.eye, [s, s * .7, 0]), V.add(G.cam.tgt, [s * .5, -s, 0]), G.cam.fov + q * .05, asp);
}
// ---------- dibujo ----------
/** zonas de 50, 100 y 150 puntos */
const COLOR_ZONA = [[.10, .62, 1], [1, .70, .08], [1, .22, .30]];
const MAT = { kit: 0, piel: 1, ojos: 2, pelo: 3, guantes: 4, botas: 5 };
/** pasa el estado vivo a la vista (y a la cinta de repeticiones) */
function captura() {
  const E = G.mode === 'menu' || G.mode === 'campeon' || G.mode === 'intro' ? enEscena : practica() ? [A, ...reto.T.map(q => q.k)] : [A, B]; VW.quien = E; VW.pies = []; VW.aire = []; VW.p = ball.p; VW.q = ball.q; VW.red = null;
  for (const k of E) { VW[k.id].set(k.rig.matrices()); for (const p of k.feet()) VW.pies.push(p.slice()); const v = k.bodies[0].va, l = V.len(v); k.air = k.air || [0, 0, 0, .15]; for (let i = 0; i < 3; i++) k.air[i] += (clamp(v[i] - (i ? 0 : AMB.viento * .7), -7, 7) - k.air[i]) * .18; k.air[3] += (clamp(.12 + l * .22, .12, 1.1) - k.air[3]) * .12; VW.aire.push(k.air.slice()); }
}
const ENTERO = [9, 0], SUELTO = new Float32Array(8), CORTA = new Float32Array([0, 0, 0, 9, 0, 0, 0, 9]);          // pelo sin gorro ni cinta
function drawKeeper(k, shadow) {
  const M_ = VW[k.id], lle = k === A && !k.ajeno && k.ropa || null, otro = p => lle && (p.name === 'guantes' && lle.guantes || p.name === 'botas' && lle.botas), u = RX.use(shadow ? 'sombraPiel' : 'piel'), gl = RX.gl, L = LV[gq.lvl], far = V.dist(G.cam.eye, VW.pies[k.vi * 3 + 2]) * G.cam.fov > L.lod; gl.uniform4fv(u.uB, M_);
  if (shadow) { gl.uniformMatrix4fv(u.uVP, false, RX.SMVP); for (const p of k.model.lod) if (p.name !== 'ojos' && !otro(p)) RX.draw(p); if (lle) for (const q of lle.piezas) for (const p of q.lod) RX.draw(p); return; }
  gl.uniform3fv(u.uPelo, k.model.pelo); gl.uniform4fv(u.uAire, VW.aire[k.vi]); gl.uniform1f(u.uShell, 0); gl.uniform2fv(u.uCorte, lle ? lle.corte : ENTERO); gl.uniform4fv(u.uPrensa, lle ? lle.prensa : SUELTO); gl.uniform1f(u.uLicra, lle ? lle.licra : -9); gl.uniform4fv(u.uManga, lle && lle.manga || CORTA); gl.uniform1f(u.uMapa, lle && lle.kit ? 1 : 0); if (lle && lle.kit) RX.bind(3, lle.kit[1]);
  for (const p of far ? k.model.lod : k.model.parts) {
    if (otro(p)) continue; const m = MAT[p.name]; gl.uniform1i(u.uMat, m); RX.bind(2, m >= 4 ? tex.equipo_normal : tex.tela_normal); RX.bind(1, m === 0 ? lle && lle.kit ? lle.kit[0] : k.model.kit : m === 1 ? k.model.piel : m === 2 ? tex.ojos : k.model.equipo);
    if (m === 0) gl.disable(gl.CULL_FACE); if (m !== 3) { RX.draw(p); if (m === 0) gl.enable(gl.CULL_FACE); continue; }          // la tela se ve también por dentro
    const n = far ? 2 : L.pelo; for (let i = 0; i <= n; i++) { gl.uniform1f(u.uShell, i / n * .96); RX.draw(p); } gl.uniform1f(u.uShell, 0);
  }
  if (lle && lle.piezas.length) { gl.uniform1i(u.uMat, 6); for (const q of lle.piezas) { for (let i = 0; i < 3; i++) RX.bind(i + 1, q.tex[i]); for (const p of far ? q.lod : q.parts) RX.draw(p); } }
}
/** colores de la hinchada de cada arquero, en luz lineal */
const lin1 = v => v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, camisas = k => (k.model.camisas ||= arquero(k.model.id).c.slice(0, 2).map(h => [1, 3, 5].map(i => lin1(parseInt(h.slice(i, i + 2), 16) / 255))));
/** el balón del partido: el original o el equipado. El tamaño es siempre el mismo */
function pintaBalon(u) { const gl = RX.gl; if (bolaE) { gl.uniform1i(u.uMat, 9); for (let i = 0; i < 3; i++) RX.bind(i + 1, bolaE.tex[i]); RX.draw(bolaE.malla); } else { gl.uniform1i(u.uMat, 5); RX.bind(1, tex.balon); RX.bind(2, tex.balon_normal); RX.draw(ballM); } }
const GIRAN = { efecto_oro: 1 }, DURA = .75, BV = new Float32Array(FLOTS), AIRE0 = [0, 0, 0, 0];
/** tienda: la pieza ampliada, girada con el dedo */
function pintaVitrina() {
  const v = G.vit, S = ESCENAS.tienda.v; if (!v || G.esc !== ESCENAS.tienda || v.modo !== 'objeto') return; const gl = RX.gl, d = equipo.ya(v.id), y = S.yaw / 2, x = S.pitch / 2, giro = Q.mul([Math.sin(x), 0, 0, Math.cos(x)], [0, Math.sin(y), 0, Math.cos(y)]), O = [0, 1.32, 0], orig = v.id === 'balon_original';
  if (orig || v.cat === 'balon' || v.cat === 'efecto') { const e = v.cat === 'efecto' ? 2.1 : 3.9, u = RX.use('solido'), base = Q.mul(giro, [.17, .28, 0, .945]); const pinta = () => { const u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, M.tq(O, base, e)); pintaBalon(u); }; if (orig || v.cat === 'efecto' || d) pinta(); if (v.cat === 'efecto' && d) { const t = v.t % 1.5 / DURA; if (t < 1) { RX.destello(d.tex[0], O, t, e, GIRAN[v.id], GIRAN[v.id]); gl.depthFunc(gl.LEQUAL); pinta(); gl.depthFunc(gl.LESS); } } return; }
  if (!d || !d.g) return; const q = equipo.prenda(v.id, A.model), an = A.rig.an, G_ = M.tq(O, giro, 1), T = (p, s = 1) => M.tq(p, [0, 0, 0, 1], s), c = s => q.cen[s || 'l'].c;
  const m = s => {
    if (v.cat === 'guante') { const k = s || 'l', { fd, pn } = an['a' + k], sg = k === 'l' ? 1 : -1, z = V.norm(V.mad(pn, fd, -V.dot(pn, fd))), xx = V.cross(fd, z), Z = [0, 0, -sg], X = V.cross([0, 1, 0], Z), R_ = new Float32Array(16); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R_[j * 4 + i] = X[i] * xx[j] + (i === 1 ? 1 : 0) * fd[j] + Z[i] * z[j]; R_[15] = 1; return M.mul(G_, M.mul(T([-sg * .29, 0, 0], 2.75), M.mul(R_, T(V.mul(c(k), -1))))); }
    if (v.cat === 'bota') { const k = s || 'l', sg = k === 'l' ? 1 : -1, a = -.85; return M.mul(G_, M.mul(M.tq([sg * .17, sg * .13, -sg * .16], [0, Math.sin(a), 0, Math.cos(a)], 2.75), T(V.mul(c(k), -1)))); }
  };
  const u = RX.use('piel'); gl.uniform4fv(u.uB, sueltas(A.model.skin, m, BV)); gl.uniform4fv(u.uAire, AIRE0); gl.uniform1f(u.uShell, 0); gl.uniform1i(u.uMat, 6); for (let i = 0; i < 3; i++) RX.bind(i + 1, q.tex[i]); gl.disable(gl.CULL_FACE); for (const p of q.parts) RX.draw(p); gl.enable(gl.CULL_FACE);
}
/** partes que dan sombra de contacto: hueso inicial, hueso final y radios. Salen de las mismas matrices de la piel, así valen también en las repeticiones */
const CONTACTO = [['foot_l', 'ball_l', .046, .040], ['foot_r', 'ball_r', .046, .040], ['foot_l', 'calf_l', .05, .06], ['foot_r', 'calf_r', .05, .06], ['calf_l', 'thigh_l', .06, .08], ['calf_r', 'thigh_r', .06, .08], ['pelvis', 'neck_01', .13, .13]].slice(0, SEGS), CT = { a: new Float32Array(SEGS * 16), b: new Float32Array(SEGS * 16), c: new Float32Array(16), t: -1 };
function contactos(u) {
  const gl = RX.gl; if (CT.t !== RX.F.frame) { // una vez por fotograma
    CT.t = RX.F.frame; CT.c.fill(0); (G.repe ? [A, B] : VW.quien).slice(0, 4).forEach((k, n) => {
      const m = VW[k.id], X0 = k.rig.an.X0, ix = k.rig.ix, pt = b => { const i = ix[b], x = X0[i], o = i * 12; return [0, 4, 8].map(r => m[o + r] * x[0] + m[o + r + 1] * x[1] + m[o + r + 2] * x[2] + m[o + r + 3]); }, c = pt('pelvis');
      CONTACTO.forEach(([a, b, ra, rb], i) => { let p = pt(a), q = pt(b); if (q[1] < p[1]) [p, q, ra, rb] = [q, p, rb, ra]; CT.a.set([...p, ra], (n * SEGS + i) * 4); CT.b.set([...q, rb], (n * SEGS + i) * 4); }); CT.c.set([c[0], c[2], 1.55, c[1] < 2.4 ? 1 : 0], n * 4); }); }
  gl.uniform4fv(u.uSA, CT.a); gl.uniform4fv(u.uSB, CT.b); gl.uniform4fv(u.uCaja, CT.c); gl.uniform4f(u.uBola, VW.p[0], VW.p[2], .11 + VW.p[1] * .12, .8 * Math.max(0, 1 - (VW.p[1] - R) / 2.4));
}
function render() {
  if (G.mudo || G.ciego) return;          // las pruebas avanzan la simulación sin dibujar; `ciego` conserva además celebraciones y repasos
  const gl = RX.gl, L = LV[gq.lvl], F = RX.F, X = G.X, quien = G.repe ? [A, B] : VW.quien; F.t = time; F.hype = G.hype; F.flash = G.flash; const estad = estadioE && (G.mode !== 'menu' || G.vit && G.vit.modo === 'estadio') ? estadioE : null; if (F.tema !== (estad && estad.tema)) { F.tema = estad ? estad.tema : null; F.frame++; } const bm = M.tq(VW.p, VW.q), otros = practica() ? reto.balones : reto && reto.L && G.mode === 'juego' ? reto.quietos : [];
  if (VW.red) for (let i = 0; i < 2; i++) if (VW.red[i] && (nets[i].gpu !== VW.red[i] || VW.red[i].nueva)) { sube(nets[i], VW.red[i], VW.p); VW.red[i].nueva = false; }
  if (RX.sh.n) { RX.shadowBegin(); quien.forEach(k => drawKeeper(k, 1)); const u = RX.use('sombra'); gl.uniformMatrix4fv(u.uVP, false, RX.SMVP); gl.uniformMatrix4fv(u.uM, false, bm); RX.draw(ballM); for (const b of otros) { gl.uniformMatrix4fv(u.uM, false, M.tq(b.p, b.q)); RX.draw(ballM); } for (const o of nets) { gl.uniformMatrix4fv(u.uM, false, o.m); RX.draw(goalFrame); } const t = copaM(); if (t) { gl.uniformMatrix4fv(u.uM, false, t); RX.draw(trofeoM.oro); RX.draw(trofeoM.marmol); } if (X.pedestal) { gl.uniformMatrix4fv(u.uM, false, RX.I4); RX.draw(trofeoM.pedestal); } RX.shadowEnd(); }
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); RX.bind(0, RX.sh.tex); RX.bind(4, tex.cesped_color); let u;
  if (G.fondo !== undefined) { gl.clearColor(G.fondo, G.fondo, G.fondo, 1); gl.clear(gl.COLOR_BUFFER_BIT); quien.forEach(k => drawKeeper(k)); if (G.vit) { u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, bm); pintaBalon(u); } gl.clearColor(.6, .74, .9, 1); return; }          // solo para generar los retratos y las miniaturas (blender/tienda/mini_atajadas.cjs)
  quien.forEach(k => drawKeeper(k));
  u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, bm); pintaBalon(u); for (const b of otros) { gl.uniformMatrix4fv(u.uM, false, M.tq(b.p, b.q)); pintaBalon(u); } gl.uniformMatrix4fv(u.uM, false, bm); const bola = bolaE ? bolaE.malla : ballM;
  const vb = V.len(ball.v), borron = !G.repe && ball.free ? smooth(13, 26, vb) : 0; if (borron > .02) { // lo que recorre mientras el obturador está abierto: dos copias tenues detrás
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); for (const [k, a] of [[.0045, .30], [.009, .15]]) { gl.uniformMatrix4fv(u.uM, false, M.tq(V.mad(VW.p, ball.v, -k), VW.q)); gl.uniform1f(u.uAlpha, a * borron); RX.draw(bola); } gl.depthMask(true); gl.disable(gl.BLEND); gl.uniform1f(u.uAlpha, 1); }
  gl.uniformMatrix4fv(u.uM, false, RX.I4); if (estad) { gl.uniform1i(u.uMat, 10); gl.disable(gl.CULL_FACE); for (const m of estad.mallas) RX.draw(m); gl.enable(gl.CULL_FACE); if (estad.hinchas) RX.gradas(estad.hinchas, [.40, .75, 1][gq.lvl] * (publico && publico.nivel < 2 ? .7 : 1), camisas(A), camisas(B)); } pintaVitrina();
  const ez = G.cam.eye[2], tras = [ez < -(st.linea + 1.4), ez > st.linea + 1.4], juego = (G.mode === 'juego' || G.mode === 'gol') && !G.repe;
  const netS = o => { const u = RX.use('red'); gl.uniformMatrix4fv(u.uM, false, o.ms); gl.uniform1f(u.uPx, F.px); gl.uniform1f(u.uAlpha, .34); gl.uniform1f(u.uSom, 1); gl.bindVertexArray(o.r.v); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.r.n); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  const goalD = (o, a) => { const u = RX.use('solido'); gl.uniform1i(u.uMat, 1); gl.uniform1f(u.uAlpha, a); gl.uniformMatrix4fv(u.uM, false, o.m); RX.draw(goalFrame); }, netD = (o, a) => { const u = RX.use('red'); gl.uniformMatrix4fv(u.uM, false, o.m); gl.uniform1f(u.uPx, F.px); gl.uniform1f(u.uAlpha, a); gl.uniform1f(u.uSom, 0); gl.bindVertexArray(o.r.v); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.r.n); if (gq.lvl > 0 && a > .5 && Math.abs(G.cam.eye[2] - o.s * st.linea) < 11) { const k = RX.use('nudo'); gl.uniformMatrix4fv(k.uM, false, o.m); gl.uniformMatrix4fv(k.uV, false, F.view); gl.bindVertexArray(o.r.nv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.r.nn); } gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  nets.forEach((o, i) => { if (!(tras[i] && juego)) goalD(o, 1); }); u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, RX.I4); gl.disable(gl.CULL_FACE);
  gl.uniform1i(u.uMat, 8); gl.uniformMatrix4fv(u.uM, false, st.bm); RX.draw(campoM.banderin); gl.enable(gl.CULL_FACE);
  { const t = copaM(); if (t) { gl.uniformMatrix4fv(u.uM, false, t); gl.uniform1i(u.uMat, 6); RX.draw(trofeoM.oro); gl.uniform1i(u.uMat, 1); RX.draw(trofeoM.marmol); } if (X.pedestal) { gl.uniform1i(u.uMat, 1); gl.uniformMatrix4fv(u.uM, false, RX.I4); RX.draw(trofeoM.pedestal); } if (F.noche > 0) for (const m of st.focos) { gl.uniformMatrix4fv(u.uM, false, m); for (const p of focoM) { gl.uniform1i(u.uMat, p.name === 'lampara' ? 7 : 8); RX.draw(p); } } }
  const gente = hayPublico(); if (gente) publico.dibuja(G.cam);          // antes que el césped: así no se pinta dos veces lo que tapan
  if (L.grass) { const e = G.cam.eye, d = V.norm(V.sub(G.cam.tgt, e)), q = Math.min(4.2, 1.5 + e[1] * 1.2), l = Math.hypot(d[0], d[2]) || 1; u = RX.use('brizna'); gl.uniform3f(u.uFoco, e[0] + d[0] / l * q, e[2] + d[2] / l * q, smooth(4.6, 2.6, e[1])); if (e[1] < 4.6) { contactos(u); gl.bindVertexArray(grass.v); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, L.grass * 3); gl.enable(gl.CULL_FACE); } }
  u = RX.use('cesped'); contactos(u); RX.bind(2, tex.cesped_detalle); RX.draw(campoM.cesped); if (gente) publico.sombras(); pintaDeco();
  RX.bind(1, tex.cielo); RX.sky(); RX.bind(1, tex.arboles); { const t = RX.use('arbol'); gl.uniform3fv(t.uCam2, G.cam.eye); } if (!estad) RX.drawTrees(arboles); if (gente && (G.mode !== 'campeon' || G.repe)) publico.vallas();
  if (gq.lvl > 0) for (const o of nets) netS(o);
  nets.forEach((o, i) => { if (!(tras[i] && juego)) netD(o, .95); }); nets.forEach((o, i) => { if (!tras[i] || !juego) return; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); goalD(o, 1); gl.depthMask(true); gl.disable(gl.BLEND); netD(o, G.vista === 'travesano' ? .8 : .22); });          // tu arco, visto desde atrás: marco blanco sólido y malla clara que deja ver la jugada; desde arriba la malla se ve entera
  if (reto && reto.L && G.mode === 'juego') pintaDianas(RX, reto.L, st);
  if (reto && G.mode === 'juego' && reto.zonas.length) for (const z of reto.zonas) RX.zona([z.x, z.y, -st.linea - .02], z.r, COLOR_ZONA[z.i], z.i + 1, reto.dado === z ? reto.luz : 0, reto.fase === 'pausa' && reto.dado !== z ? .45 : 1);
  if (X.confeti !== undefined && G.escT > X.confeti) RX.confeti([0, 0, .8], G.escT - X.confeti); if (F.noche > 0) { RX.brillo(3.4, .85); RX.brillo(.9, .5); }
  if (G.fx && fxE && !G.repe && equipo.ya(fxE)) { const e = clamp(V.dist(G.cam.eye, G.fx.p) * .13, 1, 1.9); RX.destello(equipo.ya(fxE).tex[0], G.fx.p, G.fx.t / DURA, e, GIRAN[fxE], GIRAN[fxE]); const u = RX.use('solido'); gl.depthFunc(gl.LEQUAL); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, bm); pintaBalon(u); gl.depthFunc(gl.LESS); }          // el balón se repinta encima: el destello nunca lo tapa
  if (!G.repe && estela.length > 2) RX.estela(estela, .085, clamp((V.len(ball.v) - 9) / 16, 0, 1) * .42);
  if (G.depura && !G.repe) dibujaEsqueleto(RX, quien, ball, path);
  if (G.festejo && G.festejo.f && !G.repe) { const q = G.festejo, p = q.g.p; RX.confeti([p[0], 0, p[2]], q.t); } if (G.mode !== 'menu') clima.dibuja(gq.lvl);
  if (parts.length && !G.repe) RX.points(parts.slice(0, 60).flatMap(q => [...q.p, clamp(q.t * 3, 0, 1) * .7]), [.30, .34, .14, .8], .016); if (G.repe) return;
  // flecha de orientación: solo dirección y potencia desde el balón. No enseña altura, curva ni destino
  if (G.mode === 'juego' && G.prep && G.prep.vale) { const p = G.prep; const o = pieFlecha(); o[1] = .035; RX.flecha(o, p.dir, p.pow, p.fase === 'elige' ? .75 : 1, clamp(V.dist(G.cam.eye, o) / 9, 1, 1.9)); }
  // aviso de llegada del balón rival
  if (G.mode === 'juego' && ball.free && ball.lastBy === B && G.live && A.awareT > (A.reflejo ?? .12)) { const q = A.read(ball, path); if (q && q.t > .05 && Math.abs(q.x) < 3 && q.y < 2.7) RX.reticle([q.x, q.y, A.p[2] - .32], .16 + Math.min(1, q.t) * .35, reto && reto.aro || [1, .42, .14, .75], 1 - q.t); }
}
/** matriz del trofeo: sobre el pedestal o en las manos del campeón */
function copaM() { if (G.X.trofeo) return M.tq(G.X.trofeo, [0, Math.sin(.35), 0, Math.cos(.35)]); if (G.mode !== 'campeon' || G.repe || !A.copa) return null; const { o, x, y, z } = A.copa; return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]); }
/** segundos que se puede tener el balón antes de tirar */
const TENENCIA = 10;
/** con el teléfono en vertical se ve el aviso de girarlo: todo queda quieto y el partido, en pausa */
const gira = matchMedia('(orientation:portrait)'); gira.addEventListener('change', () => { audio.pause(document.hidden || gira.matches); if (gira.matches && G.mode === 'juego' && !G.pausa && !G.repe) pausa(true); });
let last = 0, clkS = '';
function frame(now) { requestAnimationFrame(frame); const ms = now - last; last = now; if (!document.hidden && pad) pad.paso(Math.min(.1, ms / 1000)); if (document.hidden || gira.matches) return; adapt(ms); const dt = Math.min(.034, ms / 1000 || .016); step(dt); }
function step(dt) {
  if (G.foto) { G.foto = false; fotoBalon(); }
  time += dt; if (G.fx && !G.pausa && (G.fx.t += dt) > DURA) G.fx = null; if (G.festejo && (G.festejo.t += dt) > G.festejo.dur) sigueFestejo(); if (!G.pausa) clima.paso(dt, simT, G.repe ? .5 : 1); if (G.vit) { G.vit.t += dt; if (G.vit.gira && G.vit.modo === 'objeto') ESCENAS.tienda.v.yaw += dt * .55; } son.paso(dt, G.mode === 'menu' || G.mode === 'intro' || G.mode === 'campeon' ? enEscena : [A, B]); if (G.pausa) { camera(0); render(); return; } if (hayPublico()) publico.paso(dt, G.repe ? VW.p : ball.p);
  if (G.repe) { G.hype = damp(G.hype, G.repe.tipo !== 'atajada' ? .6 : .3, 1.4, dt); if (G.repe.c.avanza(dt, VW)) { const s = VW.tramo; if (s.cam !== 'tirador' && !s.visto && G.repe.c.t >= s.golpe) { s.visto = true; if (hayPublico()) publico.reacciona(G.repe.tipo === 'atajada' ? 'paradon' : 'gol', 1, G.repe.tipo === 'atajada' ? G.repe.lado > 0 : G.repe.lado < 0); } camera(dt); render(); if (G.graba) G.graba.cuadro(s.cam !== 'tirador' && s.cam !== 'sigue' && G.repe.c.t >= s.golpe); } else { finRep(); } return; }
   G.hype = damp(G.hype, G.mode === 'gol' ? 1 : G.mode === 'fin' ? .7 : 0, 1.4, dt); G.flash = damp(G.flash, 0, 5, dt); sim(dt); if (G.repe) return; captura(); rastro(); if (G.mode === 'juego' || G.mode === 'gol' && G.goal.t < 1.1) cinta.graba(simT, VW, nets.map(o => o.copia)); if (G.mode === 'juego') { const s = clockTxt(); if (s !== clkS) { clkS = s; $('clk').textContent = s; marca(); } if (A.gasto) energias(); veleta(); } if (G.mode === 'juego' || G.mode === 'gol') jugada(); if (G.mode === 'juego' || G.mode === 'gol') ctl.ui(!practica() && (A.has || !!(A.shot && !A.shot.done)), api.gestoAct()); camera(dt); tiro.dibuja(G.mode === 'juego' && !practica() && A.has && !A.shot, !G.prep && api.contra(), (A.tenencia || TENENCIA) - G.hold); render(); }
/** carrera: raya de energía bajo cada nombre del marcador */
function energias() { for (const [k, i] of [[A, 'na'], [B, 'nb']]) { const v = Math.round(k.energia * 50) * 2; if (k.vE !== v) { k.vE = v; $(i).style.setProperty('--e', v + '%'); } } }
/** hacia dónde empuja el viento, visto desde la cámara de ahora: solo toca la página si cambia */
function veleta() { if (!clima.base) return; const a = Math.round(Math.atan2(AMB.viento * G.der[0], AMB.viento * G.der[1]) * 57.3 / 5) * 5, k = clima.kmh; if (veleta.a !== a) { veleta.a = a; $('cliF').style.transform = `rotate(${a}deg)`; } if (veleta.k !== k) { veleta.k = k; $('cliV').textContent = k + ' km/h'; } }
/** estela corta detrás del balón rápido: ayuda a seguirlo cuando está a 25 metros */
function rastro() { const p = ball.p, u = estela[0]; if (!ball.free || V.len(ball.v) < 9 || u && V.dist(u, p) > 3) { if (estela.length) estela.length = Math.max(0, estela.length - 3); return; } if (u && V.dist(u, p) < .02) return; estela.unshift(p.slice()); let l = 0; for (let i = 1; i < estela.length; i++) if ((l += V.dist(estela[i], estela[i - 1])) > 2.4) { estela.length = i; break; } if (estela.length > 24) estela.length = 24; }
new ResizeObserver(() => RX && resize()).observe(canvas); addEventListener('resize', () => RX && resize());          // el lienzo mide lo que ocupa de verdad: en iPhone las barras del navegador aparecen y desaparecen sin avisar a tiempo
 G.depura = /depura/.test(location.hash + location.search); addEventListener('keydown', e => { if (e.key === 'F9') G.depura = !G.depura; });          // vista de depuración: apagada salvo que se pida con ?depura o F9
 document.addEventListener('visibilitychange', () => { audio.pause(document.hidden || gira.matches); if (document.hidden) { if (G.graba) finRep(true); guardaParcial(); if (G.mode === 'juego') pausa(true); } }); addEventListener('pagehide', guardaParcial);
load().then(() => document.fonts ? Promise.race([Promise.all(['900 40px Archivo', '600 20px "Barlow Condensed"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : 0).then(() => { audio.carga(); torneo = T.lee(store.get('torneo')); carrera = K.lee(store.get('carrera')); identifica(); abreTray(); leeDiario(); addEventListener('storage', e => { if (e.key === 'duelo10-carrera') carrera = K.lee(e.newValue); if (e.key === 'duelo10-tienda') { tienda.recarga(); tienda.avisa(); equipa(); } }); anuncios = new Anuncios({ cobra: k => tienda.paga(k, 'anuncio'), silencia: s => audio.pause(s || document.hidden || gira.matches), cambia: () => ui && ui.ti.anuncio() }); mandos.prepara(); ui = new Menus(api, G); cobraRetos(); cobraEvento(); pad = new Gamepad(G, api, ctl, tiro, s => ui.aviso(s)); ui.ve('inicio'); if (!location.hash.includes('prueba')) registraSinRed(); if (!location.hash.includes('prueba')) requestAnimationFrame(t => { last = t; frame(t); }); window.__d = { pad, tienda, Y, get ctl() { return ctl; }, get tray() { return tray; }, get fama() { return fama; }, get publico() { return publico; }, get clima() { return clima; }, AMB, get equipo() { return equipo; }, get anuncios() { return anuncios; }, G, IA, ui, start, saque, medidas, pideArquero, mdl, finish, perfil, arquero, get P() { return P; }, get torneo() { return torneo; }, K, get carrera() { return carrera; }, get reto() { return reto; }, get cintaGol() { return cintaGol; }, get enEscena() { return enEscena; }, get A() { return A; }, get B() { return B; }, get ball() { return ball; }, get ia() { return ia; }, get path() { return path; }, nets, step, sim, api, son, audio, shot, caught, gq, clips, captura, rastro, dib: () => { captura(); camera(.016); render(); }, estela, RX, V, resize, applyLevel, serve, goal, st, get cinta() { return cinta; }, golpea, cruza, predict, mando, pantalla, get tiro() { return tiro; }, CAMS, camera, render, pausa, finRep, get simT() { return simT; }, api }; }).catch(e => { console.error(e); $('err').textContent = String(e.message).includes('webgl2') ? 'Este navegador no tiene WebGL2. Actualiza el sistema o usa Safari 15+ o Chrome.' : 'No se pudieron cargar los modelos: ' + e.message + '. Abre el juego desde un servidor web, no con doble clic.'; document.body.className = 'error'; });
if (/[?&]sonido/.test(location.search)) import('./diagnostico.js');          // pantalla para averiguar por qué un teléfono no suena
