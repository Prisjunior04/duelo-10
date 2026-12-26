// Duelo 10: ciclo de juego, cámara, partido y dibujo.
import { M, V, Q, clamp, lerp, damp, smooth, rnd } from './mates.js';
import { parseGLB } from './glb.js';
import { createRenderer } from './render.js';
import { buildClips, measure } from './anim.js';
import { Ball, R, DT, predict, solveShot, launch, TIROS } from './fisica.js';
import { Arquero } from './arquero.js';
import { IA } from './ia.js';
import { audio, sfx } from './audio.js';
import { Controles } from './controles.js';
import { CAMS, vista, repeticion, derecha } from './camara.js';
import { Cinta } from './repeticion.js';
const $ = i => document.getElementById(i), canvas = $('c'), store = { get: k => { try { return localStorage.getItem('duelo10-' + k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem('duelo10-' + k, v); } catch (_) {} } };
let RX, st, clips, mdl = {}, tex = {}, stadium = {}, goalFrame, ballM, fans, grass, nets = [], A, B, ball, ia, ctl, path = [], time = 0, simT = 0, arboles, cinta;
const LV = [{ dpr: 1, sh: 1024, grass: 0, fans: .36, pelo: 3, lod: 4 }, { dpr: 1.5, sh: 2048, grass: 16000, fans: .8, pelo: 5, lod: 7 }, { dpr: 2, sh: 2048, grass: 42000, fans: 1, pelo: 8, lod: 9.5 }];
/** lo que se dibuja: en juego sale de los arqueros; en una repetición, de la cinta */
const VW = { a: new Float32Array(636), b: new Float32Array(636), p: [0, 0, 0], q: [0, 0, 0, 1], pies: [], aire: [[0, 0, 0, .2], [0, 0, 0, .2]], red: [null, null] };
const gq = { lvl: 2, scale: 1, ema: 16, bad: 0, good: 0 }; { const f = store.get('calidadFija'); if (f !== null && f !== 'auto') gq.manual = +f; const s = gq.manual !== undefined ? gq.manual : store.get('calidad'); const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4; gq.lvl = s !== null && s !== undefined ? +s : cores <= 4 || mem <= 3 ? 1 : 2; }
const G = { idle: 0, mode: 'carga', score: [0, 0], clock: 120, gold: false, aim: [0, 1.1], pow: 0, charge: null, hold: 0, slow: 1, cam: null, wait: 0, nivel: store.get('nivel') || 'normal', dead: 0, slowT: 0, hype: 0, flash: 0, saves: 0, shots: 0, vista: CAMS.some(c => c.id === store.get('camara')) ? store.get('camara') : 'tercera', reps: store.get('reps') || 'todas', tShot: -9, tRep: -99, der: [1, 0] };
const enJuego = () => G.mode === 'juego' && !G.pausa && !G.repe;
// ---------- carga ----------
async function load() {
  const files = { a: 'models/arquero_a.glb', b: 'models/arquero_b.glb', an: 'models/animaciones.glb', e: 'models/estadio.glb', g: 'models/arco.glb', p: 'models/balon.glb', f: 'models/publico.glb' }, imgs = ['arquero_a_kit', 'arquero_a_piel', 'arquero_a_equipo', 'arquero_b_kit', 'arquero_b_piel', 'arquero_b_equipo', 'equipo_normal', 'ojos', 'tela_normal', 'cancha', 'cesped_color', 'cesped_detalle', 'arboles', 'cielo', 'vallas', 'balon', 'balon_normal']; let done = 0; const total = Object.keys(files).length + imgs.length + 2, tick = () => { $('bar').style.width = Math.round(++done / total * 100) + '%'; };
  const get = async u => { const r = await fetch('assets/' + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; }, g = {}; RX = createRenderer(canvas);
  const image = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { tick(); ok(i); }; i.onerror = () => no(new Error(n)); i.src = 'assets/textures/' + n + '.webp'; });
  const [meta, est, ims] = await Promise.all([get('models/animaciones.json').then(r => r.json()).then(j => (tick(), j)), get('models/estadio.json').then(r => r.json()).then(j => (tick(), j)), Promise.all(imgs.map(image)), ...Object.entries(files).map(async ([k, u]) => { g[k] = parseGLB(await (await get(u)).arrayBuffer()); tick(); })]);
  st = est; imgs.forEach((n, i) => tex[n] = RX.texture(ims[i], { srgb: !n.endsWith('_normal') && n !== 'cesped_detalle', repeat: ['tela_normal', 'cesped_detalle', 'cesped_color', 'cielo', 'vallas', 'balon', 'balon_normal'].includes(n) || n.endsWith('piel') }));
  for (const k of 'ab') mdl[k] = { skin: g[k].skin, parts: g[k].meshes.filter(m => !m.node.endsWith('_lod')).map(RX.mesh), lod: [], kit: tex[`arquero_${k}_kit`], piel: tex[`arquero_${k}_piel`], equipo: tex[`arquero_${k}_equipo`], pelo: k === 'a' ? [.060, .034, .020] : [.012, .009, .008] };
  for (const k of 'ab') { const l = g[k].meshes.filter(m => m.node.endsWith('_lod')).map(RX.mesh); mdl[k].lod = l.concat(mdl[k].parts.filter(p => !l.some(q => q.name === p.name))); }
 
  clips = buildClips(g.an, meta, g.a.skin); measure(g.a.skin, clips); for (const m of g.e.meshes) stadium[m.name] = RX.mesh(m); goalFrame = RX.mesh(g.g.meshes[0]); ballM = RX.mesh(g.p.meshes[0]); setupFans(g.f.meshes); setupNets(); setupBoard(); arboles = RX.trees(st.arboles.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]))); cinta = new Cinta(); sombraEstadio();
  ball = new Ball(st); ball.ev = onBall; A = new Arquero('a', mdl.a, clips, 1, st); B = new Arquero('b', mdl.b, clips, -1, st); A.err = .8; A.skill = 1.08; ia = new IA(B, G.nivel); A.onShot = (k, v, w) => shot(A, k, v, w); B.onShot = (k, v, w) => shot(B, k, v, w); applyLevel(); ctl = new Controles(canvas, G, api);
}
/** la sombra de gradas, carpas y torres no cambia: se calcula una sola vez */
function sombraEstadio() { const gl = RX.gl, u = (RX.shadowBegin(RX.est), RX.use('sombra')); gl.uniformMatrix4fv(u.uVP, false, RX.SEVP); gl.uniformMatrix4fv(u.uM, false, RX.I4); gl.disable(gl.CULL_FACE); for (const n of ['estadio', 'tela', 'led']) RX.draw(stadium[n]); gl.enable(gl.CULL_FACE); RX.shadowEnd(); }
function setupFans(ms) {
  const col = [[.03, .30, .26], [.03, .30, .26], [.62, .13, .035], [.62, .13, .035], [.60, .61, .61], [.72, .72, .70], [.035, .05, .11], [.045, .05, .055], [.38, .035, .03], [.10, .20, .42], [.46, .38, .24]], sk = [[.56, .34, .23], [.40, .23, .15], [.22, .115, .07], [.10, .05, .03], [.62, .40, .29]], pick = a => a[Math.random() * a.length | 0], D = { sentado: [], festejo: [], de_pie: [] };
  const add = (k, s, c, l) => { const e = .75 + Math.random() * .4; D[k].push(s[0], s[1], s[2], s[3], c[0] * e, c[1] * e, c[2] * e, Math.random(), ...pick(sk), l); };
  st.gente.forEach((s, i) => add('de_pie', s, i % 4 === 0 ? [.62, .72, .03] : i % 4 === 1 ? [.70, .17, .02] : pick(col), 1)); st.asientos.slice().sort(() => Math.random() - .5).forEach((s, i) => add(i % 9 === 0 ? 'festejo' : i % 13 === 0 ? 'de_pie' : 'sentado', s, pick(col), 1));
  fans = ms.map(m => { const q = RX.mesh(m); RX.instances(q, new Float32Array(D[m.name]), [[4, 4], [5, 4], [6, 4]]); q.fijo = m.name === 'de_pie' ? st.gente.length : 0; return q; });
}
function setupNets() {
  const { X, Y, D } = st.arco, geo = { X, Y, R: .06, RC: 0, D, XR: X - .16, YR: Y + .12, S: gq.lvl === 0 ? .125 : .10, PX: .4, PZ: .7, YP: Y + .42 };
  for (const s of [-1, 1]) { const n = window.Goal.create({ geo, sleepV: .03 }); n.setMaxSteps(1); n.setSubCap(gq.lvl === 0 ? 8 : 14); if (nets.length) { n.X.set(nets[0].n.X); n.settle(1); } else n.settle(36); for (const p of n.pan) { p.awake = false; p.calm = 0; } const r = RX.netVAO(n.E), o = { n, r, s, d: new Float32Array(n.E * 6), copia: null, m: M.tq([0, 0, s * st.linea], s > 0 ? [0, 1, 0, 0] : [0, 0, 0, 1]), first: true }; nets.push(o); }
}
function updateNets(dt) { for (const o of nets) { const p = ball.p, z = (p[2] - o.s * st.linea) * -o.s; o.n.setKin(ball.free && z < .3 && z > -2.6 ? [p[0] * -o.s, p[1], z] : [0, 1, 9], R); const act = o.first || o.n.update(dt) || o.was; o.was = o.n.isAwake(); if (!act) continue; o.first = false; const { X, ea, eb, E } = o.n, d = o.d; for (let e = 0, k = 0; e < E; e++) { const a = ea[e] * 3, b = eb[e] * 3; d[k++] = X[a]; d[k++] = X[a + 1]; d[k++] = X[a + 2]; d[k++] = X[b]; d[k++] = X[b + 1]; d[k++] = X[b + 2]; } sube(o, d); o.copia = d.slice(); } }
const sube = (o, d) => { const gl = RX.gl; o.gpu = d; gl.bindBuffer(gl.ARRAY_BUFFER, o.r.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };
let bdC, bdT; function setupBoard() { bdC = document.createElement('canvas'); bdC.width = 512; bdC.height = 176; drawBoard(); }
function drawBoard() { const g = bdC.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 512, 176); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 30px sans-serif'; g.fillStyle = '#e9ecef'; g.fillText('CÓNDOR', 120, 34); g.fillText('JAGUAR', 392, 34); g.fillStyle = '#17a98a'; g.fillRect(50, 56, 140, 5); g.fillStyle = '#e8622a'; g.fillRect(322, 56, 140, 5); g.fillStyle = '#ffb53a'; g.font = '700 92px sans-serif'; g.fillText(G.score[0], 120, 118); g.fillText(G.score[1], 392, 118); g.font = '700 40px sans-serif'; g.fillStyle = '#ffd98a'; g.fillText(clockTxt(), 256, 104); const gl = RX.gl; if (bdT) { gl.bindTexture(gl.TEXTURE_2D, bdT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, bdC); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); } else { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); bdT = RX.texture(bdC); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); } }
const clockTxt = () => G.gold ? 'ORO' : Math.floor(Math.max(0, Math.ceil(G.clock)) / 60) + ':' + String(Math.max(0, Math.ceil(G.clock)) % 60).padStart(2, '0');
// ---------- calidad ----------
function applyLevel() { const L = LV[gq.lvl]; RX.shadowSize(L.sh); if (!grass && LV[2].grass) grass = RX.grass(LV[2].grass); resize(); }
function resize() { const L = LV[gq.lvl], d = Math.min(devicePixelRatio || 1, L.dpr) * gq.scale; canvas.width = Math.max(2, Math.round(innerWidth * d)); canvas.height = Math.max(2, Math.round(innerHeight * d)); }
function adapt(ms) {
  if (G.mode === 'carga' || gq.fijo || gq.manual !== undefined || ms > 200) return; if ((gq.warm = (gq.warm || 0) + ms) < 2500) return; gq.ema += (ms - gq.ema) * .05; if (gq.ema > 19.5) { gq.bad += ms; gq.good = 0; } else { gq.bad = Math.max(0, gq.bad - ms * 2); gq.good += ms; if (gq.good > 6000 && gq.ref) store.set('calidad', gq.lvl); } if (gq.bad < 1600) return;
  gq.bad = 0; if (!gq.ref) gq.ref = { ms: gq.ema, lvl: gq.lvl };
  if (gq.scale > .72) { gq.scale -= .12; resize(); } else if (gq.lvl > 0) { gq.lvl--; gq.scale = 1; applyLevel(); }
  else { gq.fijo = true; if (gq.ema > gq.ref.ms * .9 && gq.ref.ms < 36) { gq.lvl = gq.ref.lvl; gq.scale = 1; applyLevel(); } }  // bajar no ayudó: el teléfono limita los FPS (ahorro de batería), se recupera la calidad
  gq.ema = Math.max(16, gq.ema);
}
// ---------- partido ----------
function onBall(t, f, p) { if (f > .8 || t === 'red') (sfx[t] || (() => {}))(f); if (t === 'palo' && f > 3) { sfx.uy(); toast('¡Palo!'); G.hype = .5; } if (t === 'bote' && f > 3 || t === 'palo') puff(p, 5); }
const parts = []; function puff(p, n) { for (let i = 0; i < n; i++) parts.push({ p: p.slice(), v: [rnd(-1, 1), rnd(.4, 1.8), rnd(-1, 1)], t: rnd(.25, .5) }); }
function shot(k, kind, v, pw) { sfx[TIROS[kind].son](v, pw); G.tShot = simT; G.vShot = v; if (k === A) { G.shots++; ia.seen(); toast(Math.round(v * 3.6) + ' km/h'); } else { A.awareT = 0; G.piloto && G.piloto.seen(); } G.live = true; puff([ball.p[0], .05, ball.p[2]], TIROS[kind].son === 'pie' ? 7 : 0); }
function caught(k) { const vuela = k.state === 'estirada', fuerte = V.len(ball.v) > 11; k.grab(ball); sfx.atrapa(V.len(ball.v)); G.tuvo = k === A && G.live; if (ball.lastBy && ball.lastBy !== k && G.live) { G.live = false; if (k === A) { G.saves++; toast('¡Atajada!'); vib(25); } sfx.aplauso(); G.hype = .45; if (vuela && fuerte && G.reps === 'todas' && simT - G.tRep > 28) G.rep = { k, t: simT, en: .75 }; } G.hold = 0; }
const vib = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (_) {} };
function serve(k) { ball.free = true; A.has = B.has = false; const s = k.p[0] > 0 ? 1 : -1, P = [s * (st.vallaX - .5), 1.5, k.side * (st.linea - 2.6)], T = V.add(k.p, [0, 1.12, -k.side * .3]); ball.shoot(P, solveServe(P, T, .95)); ball.servicio = 1; ball.lastBy = null; G.dead = 0; G.live = false; k.cool = 0; }
const solveServe = (P, T, t) => { const d = V.sub(T, P); return [d[0] / t * 1.03, d[1] / t + .5 * 9.81 * t, d[2] / t * 1.03]; };
function start() { audio.start(); pausa(false); G.repe = null; G.rep = null; cinta.borra(); G.tRep = -99; G.tShot = -9; simT = 0; A.cancelCharge(); document.body.classList.remove('repe'); A.celebro = B.celebro = 0; A.reset(true); B.reset(true); ia.set(G.nivel); Object.assign(G, { score: [0, 0], clock: 120, gold: false, mode: 'juego', aim: [0, 1.1], charge: null, saves: 0, shots: 0, hold: 0, goal: null, wait: 0 }); hud(); drawBoard(); sfx.silbato(1); serve(A); document.body.className = 'juego'; ctl.reset(); }
function goal(who) { const i = who === A ? 0 : 1, o = who === A ? B : A; G.score[i]++; G.mode = 'gol'; G.wait = 2.5; G.rep = null; G.goal = { who, o, side: o.side, t: 0, en: simT }; G.charge = null; A.carga = null; hud(); drawBoard(); sfx.gol(); sfx.silbato(1); G.hype = 1; G.flash = .35; vib([40, 40, 90]); big(who === A ? '¡GOL!' : 'Gol del rival', who === A); ctl.reset(); }
/** repetición del gol: diagonal y luego desde detrás de la red */
function repiteGol() { const g = G.goal, t = g.en; g.rep = true; if (G.reps === 'no') return false; return lanzaRep([{ t0: G.tShot - .55, t1: Math.min(G.tShot + .22, t), cam: 'tirador', tira: true, vel: .6, lento: .3, golpe: G.tShot }, { t0: Math.max(G.tShot + .1, t - .75), t1: t + .4, cam: 'diagonal', vel: .7, lento: .3, golpe: t - .05 }, { t0: Math.max(G.tShot + .1, t - .3), t1: t + .5, cam: 'fondo', vel: .4, lento: .25, golpe: t }], g.side, 'gol'); }
function lanzaRep(seg, lado, tipo) { if (!cinta.empieza(seg)) return false; G.repe = { lado, tipo, k: -1 }; G.tRep = simT; ctl.reset(); document.body.classList.add('repe'); $('repT').textContent = tipo === 'gol' ? 'Repetición del gol' : 'Repetición de la atajada'; big(''); $('toast').className = ''; return true; }
function finRep() { if (!G.repe) return; G.repe = null; G.cam = null; document.body.classList.remove('repe'); for (const o of nets) sube(o, o.d); if (G.mode === 'gol') { A.celebro = B.celebro = 0; endGoal(); } }
function pausa(p) { if (p && G.mode !== 'juego') return; G.pausa = p; document.body.classList.toggle('pausa', p); if (ctl) ctl.reset(); if (p && G.charge) { G.charge = null; A.cancelCharge(); } }
function camaraA(id) { G.vista = id; store.set('camara', id); G.cam = null; toast('Cámara: ' + CAMS.find(c => c.id === id).n); ctl.marca(); }
function endGoal() { const g = G.goal; G.goal = null; if (G.gold || G.clock <= 0 && G.score[0] !== G.score[1]) return finish(); if (G.clock <= 0) golden(); A.reset(true); B.reset(true); G.mode = 'juego'; big(''); serve(g.o); }
function golden() { G.gold = true; toast('Gol de oro: el próximo gana'); hud(); }
function finish() { G.mode = 'fin'; const w = G.score[0] > G.score[1]; sfx.silbato(3); big(''); $('finT').textContent = w ? '¡Ganaste el duelo!' : 'Ganó el rival'; $('finS').textContent = `${G.score[0]} – ${G.score[1]}`; $('finD').textContent = `${G.saves} ${G.saves === 1 ? 'atajada' : 'atajadas'} · ${G.shots} ${G.shots === 1 ? 'tiro' : 'tiros'}`; $('toast').className = ''; if (!ball.free) { A.has = B.has = false; A.shot = B.shot = A.carga = B.carga = A.puesto = B.puesto = null; ball.free = true; ball.shoot(ball.p, [0, .4, 0]); ball.lastBy = null; } ctl.reset(); document.body.className = 'fin'; G.rep = null; (w ? A : B).play('celebrar', { fade: .2 }); (w ? B : A).play('lamento', { fade: .3 }); }
let tT; function toast(s) { const e = $('toast'); e.textContent = s; e.className = 'on'; clearTimeout(tT); tT = setTimeout(() => e.className = '', 1300); } function big(s, ok) { const e = $('big'); e.textContent = s; e.className = s ? 'on ' + (ok ? 'ok' : 'no') : ''; }
function hud() { $('sa').textContent = G.score[0]; $('sb').textContent = G.score[1]; $('clk').textContent = clockTxt(); }
const lado = d => Math.abs(G.der[0]) > .5 ? d * Math.sign(G.der[0]) : d;          // izquierda y derecha según lo que muestra la cámara
const api = {
  start, toast, pausa, finRep, dive(d, high) { if (!enJuego() || A.has) return; d = lado(d); const inc = ball.free && ball.v[2] > 2, i = inc ? A.read(ball, path) : null; A.dive(d, i && i.t < 1 && Math.sign(i.x - A.p[0]) === d ? i : null, high); },
  jump() { if (!enJuego() || A.busy || A.has) return; const i = ball.free && ball.v[2] > 2 ? A.read(ball, path) : null; A.save(i && i.t < .8 ? { ...i, x: clamp(i.x, A.p[0] - .5, A.p[0] + .5) } : { x: A.p[0], y: 2, t: .3 }); },
  charge(k) { if (!enJuego() || !A.has || G.charge || A.shot) return false; if (A.busy && A.state !== 'levantarse' && A.state !== 'atajada') { return false; } if (k === 'contra' && !api.contra()) k = 'mano'; G.charge = k; G.pow = k === 'contra' ? .5 : 0; G.tc = 0; G.rep = null; A.aimX = G.aim[0]; A.aimY = G.aim[1]; A.startCharge(k); return true; },
  release() { if (!G.charge) return; const k = G.charge; G.charge = null; if (!A.has) { A.cancelCharge(); return; } const pw = G.tc < .16 ? .5 : clamp(G.pow, .1, 1); A.startShot(k, k === 'raso' ? [G.aim[0], .15] : G.aim, pw); },          // un toque rápido = potencia media
  aimBy(dx, dy) { const s = 5.9 / Math.min(innerWidth, 900) * 1.75, sx = Math.abs(G.der[0]) > .5 ? Math.sign(G.der[0]) : 1; G.aim[0] = clamp(G.aim[0] + dx * s * sx, -2.7, 2.7); G.aim[1] = clamp(G.aim[1] - dy * s, .14, 2.35); },
  aimAt(x, y) { const n = [x / innerWidth * 2 - 1, 1 - y / innerHeight * 2]; const I = RX.F.inv, un = z => { const v = [n[0], n[1], z, 1], o = [0, 1, 2, 3].map(r => I[r] * v[0] + I[4 + r] * v[1] + I[8 + r] * v[2] + I[12 + r]); return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; }, a = un(-1), b = un(1), t = (-st.linea - a[2]) / (b[2] - a[2]); if (t < 0 || t > 1) return; const p = V.lerp(a, b, t); G.aim = [clamp(p[0], -2.7, 2.7), clamp(p[1], .14, 2.35)]; },
  hasBall: () => A && A.has, contra: () => A.has && !A.shot && !G.charge && G.hold < 1.9 && G.tuvo, sound: () => audio.toggle(), nivel(n) { G.nivel = n; store.set('nivel', n); ia && ia.set(n); },
  camara(id) { if (!id) id = CAMS[(CAMS.findIndex(c => c.id === G.vista) + 1) % CAMS.length].id; camaraA(id); }, reps(v) { G.reps = v; store.set('reps', v); },
  calidad(v) { store.set('calidadFija', v); if (v === 'auto') { gq.manual = undefined; gq.fijo = false; gq.ref = null; gq.bad = gq.good = gq.warm = 0; } else { gq.manual = +v; gq.lvl = +v; gq.scale = 1; applyLevel(); } }, calidadAct: () => gq.manual === undefined ? 'auto' : String(gq.manual)
};
// ---------- simulación ----------
function sim(dt) {
  simT += dt;
  if (ball.servicio > 0) { ball.servicio -= dt; }
  path = ball.free ? predict(ball, ball.p, ball.v, ball.w) : [];
  if (G.mode === 'juego') {
    if (!(ball.free && ball.lastBy === null && ball.servicio > 0)) G.clock -= dt; if (G.clock <= 0 && !G.gold) { if (G.score[0] === G.score[1]) golden(); else if (!ball.free || V.len(ball.v) < 3 || ball.v[2] === 0) return finish(); }
    A.awareT = (A.awareT || 0) + dt; const m0 = ctl.move(), D = G.der, mv = [D[0] * m0[0] - D[1] * -m0[1], D[1] * m0[0] + D[0] * m0[1]]; A.move = mv; A.aimX = A.has ? G.aim[0] : undefined; A.aimY = G.charge === 'raso' ? undefined : G.aim[1]; A.alerta = ball.free && ball.lastBy === B && ball.v[2] > 3;
    if (!A.busy && !A.has && ball.free && Math.hypot(...mv) < .1 && ball.p[2] > .15 && V.len(ball.v) < 3.2 && Math.abs(ball.p[2]) < st.linea) { const dx = ball.p[0] - A.p[0], dz = ball.p[2] - A.p[2], l = Math.hypot(dx, dz); if (l > .55) A.move = [dx / l, dz / l]; }
    if (G.piloto) G.piloto.update(dt, ball, path, B); else if (A.awareT > .16) A.auto(ball, path);
    ia.update(dt, ball, path, A);
    if (G.charge) { G.tc += dt; G.pow = Math.min(1, G.pow + dt / (G.charge === 'contra' ? .7 : .95)); A.pw = damp(A.pw, G.pow, 9, dt); } if (A.has) { G.hold += dt; if (G.hold > 10 && !A.shot) { if (!G.charge) api.charge('mano'); G.pow = Math.max(G.pow, .5); api.release(); } } else if (!A.shot && G.charge) { G.charge = null; A.cancelCharge(); }
    if (G.rep && (G.rep.en -= dt) < 0) { const q = G.rep; G.rep = null; if (!G.charge && !A.shot && !B.shot && !ball.free) lanzaRep([{ t0: Math.max(G.tShot - .25, q.t - 1.3), t1: q.t + .6, cam: Math.random() < .5 ? 'diagonal' : 'bajo', vel: .7, lento: .24, golpe: q.t }], q.k.side, 'atajada'); }
  } else { A.move = B.move = [0, 0]; }
  if (G.mode === 'gol') { const g = G.goal; g.t += dt; for (const k of [A, B]) if (g.t > .35 && !k.busy) { if (!k.celebro) { k.celebro = 1; k.play(k === g.who ? 'celebrar' : 'lamento', { fade: .25 }); } } G.wait -= dt; if (g.t > 1.0) G.corta = true; if (G.wait <= 0) { if (!g.rep && repiteGol()) return; A.celebro = B.celebro = 0; endGoal(); return; } }
  A.update(dt, ball, path); B.update(dt, ball, path);
  if (ball.free) {
    A.rewind(dt); B.rewind(dt); let n = Math.max(1, Math.round(dt / DT)), h = dt / n, z0;
    for (let i = 0; i < n && ball.free; i++) {
      A.advance(h); B.advance(h); z0 = ball.p[2]; ball.step(h); if (G.mode === 'juego') for (const k of [A, B]) { const c = k.collide(ball); if (c === 'atrapa') { caught(k); break; } if (c === 'desvia' && k.lastDef !== time) { k.lastDef = time; if (k === A && G.live) { toast('¡Desvío!'); vib(15); G.saves++; G.live = false; } } } else for (const k of [A, B]) k.collide(ball);
      if (G.mode === 'juego') { const L = st.linea, z = ball.p[2]; if (Math.abs(z) > L + R + .05 && Math.abs(z0) <= L + R + .05 && Math.abs(ball.p[0]) < st.arco.X - .02 && ball.p[1] < st.arco.Y) goal(z < 0 ? A : B); }
    }
    if (G.mode === 'juego' && ball.free && !A.shot && !B.shot) { // balón muerto: fuera, detrás del arco o parado donde nadie llega
      const p = ball.p, off = Math.abs(p[2]) > st.linea + .35 || ball.fuera || Math.abs(p[0]) > 6.1; if (off && ball.servicio <= 0) G.dead += dt * (ball.fuera ? 2 : 1); else G.dead = Math.max(0, G.dead - dt); if (G.dead > .6) { if (G.live) { G.live = false; } const to = ball.lastBy ? (Math.abs(p[2]) > st.linea ? (p[2] > 0 ? A : B) : ball.lastBy === A ? B : A) : A; if (!to.busy) serve(to); }
    }
  }
  // vigilante: un balón quieto que nadie alcanza vuelve a jugarse siempre
  if (G.mode === 'juego' && ball.free && V.len(ball.v) < .5) { G.idle += dt; if (G.idle > 1.4) { G.idle = 0; A.shot = B.shot = A.carga = B.carga = null; G.charge = null; const to = ball.p[2] > 0 ? A : B; to.reset(true); serve(to); } } else G.idle = 0;
  updateNets(dt); for (let i = parts.length; i--;) { const q = parts[i]; q.t -= dt; q.v[1] -= 6 * dt; q.p = V.mad(q.p, q.v, dt); if (q.t < 0) parts.splice(i, 1); }
}
// ---------- cámara ----------
function camera(dt) {
  const asp = canvas.width / canvas.height, por = asp < 1, L = st.linea, g = G.goal, t = time; let c, key;
  if (G.repe) { const s = VW.tramo; key = 'rep' + VW.k; const ld = s.tira ? -G.repe.lado : G.repe.lado, k = VW.pies[ld > 0 ? 2 : 5]; c = repeticion(s.cam, VW.p, ld, k, L, asp, VW.u); }
  else if (G.mode === 'menu' || G.mode === 'carga') { const a = Math.sin(t * .22) * .24 - .38, r = por ? 3.8 : 3.4, z = A.p[2]; key = 'menu'; c = { eye: [Math.sin(a) * r, 1.15, z - Math.cos(a) * r], tgt: [por ? 0 : .95, por ? .72 : .98, z], fov: por ? 1.0 : .70 }; }
  else if (G.mode === 'fin' || g && g.t > .95) { const k = g ? g.who : (G.score[0] > G.score[1] ? A : B), q = g ? .5 + g.t * .16 : Math.sin(t * .3) * .5; key = 'fest'; c = { eye: [clamp(k.p[0] + Math.sin(q) * 3.3, -6.5, 6.5), 1.25, k.p[2] - k.side * Math.cos(q) * 3.6], tgt: [k.p[0], 1.05, k.p[2]], fov: por ? 1.05 : .70 }; }
  else { key = G.vista; c = vista(G.vista, A, B, ball, L, asp); }
  if (!G.cam || G.camM !== key) G.cam = c; else { const k = 1 - Math.exp(-(G.repe ? 9 : 6.5) * dt); G.cam = { eye: V.lerp(G.cam.eye, c.eye, k), tgt: V.lerp(G.cam.tgt, c.tgt, k), fov: lerp(G.cam.fov, c.fov, k) }; }
  G.camM = key; if (G.dbg) G.cam = { ...G.dbg }; G.cam.eye[1] = Math.max(.22, G.cam.eye[1]); if (!G.repe && key === G.vista) G.der = derecha(G.cam); RX.camera(G.cam.eye, G.cam.tgt, G.cam.fov, asp);
}
// ---------- dibujo ----------
const MAT = { kit: 0, piel: 1, ojos: 2, pelo: 3, guantes: 4, botas: 5 }, SM = { estadio: 0, led: 2, luz: 3, vidrio: 4, marcador: 6, tela: 7 };
/** pasa el estado vivo a la vista (y a la cinta de repeticiones) */
function captura() {
  VW.a.set(A.rig.matrices()); VW.b.set(B.rig.matrices()); VW.p = ball.p; VW.q = ball.q; VW.pies = [...A.feet(), ...B.feet()].map(p => p.slice()); VW.red = null;
  VW.aire = [A, B].map(k => { const v = k.bodies[0].va, l = V.len(v); k.air = k.air || [0, 0, 0, .15]; for (let i = 0; i < 3; i++) k.air[i] += (clamp(v[i], -7, 7) - k.air[i]) * .18; k.air[3] += (clamp(.12 + l * .22, .12, 1.1) - k.air[3]) * .12; return k.air.slice(); });
}
function drawKeeper(k, shadow) {
  const M_ = VW[k.id], u = RX.use(shadow ? 'sombraPiel' : 'piel'), gl = RX.gl, L = LV[gq.lvl], far = V.dist(G.cam.eye, VW.pies[k === A ? 2 : 5]) * G.cam.fov > L.lod; gl.uniform4fv(u.uB, M_);
  if (shadow) { gl.uniformMatrix4fv(u.uVP, false, RX.SMVP); for (const p of k.model.lod) if (p.name !== 'ojos') RX.draw(p); return; }
  gl.uniform3fv(u.uPelo, k.model.pelo); gl.uniform4fv(u.uAire, VW.aire[k === A ? 0 : 1]); gl.uniform1f(u.uShell, 0);
  for (const p of far ? k.model.lod : k.model.parts) {
    const m = MAT[p.name]; gl.uniform1i(u.uMat, m); RX.bind(2, m >= 4 ? tex.equipo_normal : tex.tela_normal); RX.bind(1, m === 0 ? k.model.kit : m === 1 ? k.model.piel : m === 2 ? tex.ojos : k.model.equipo);
    if (m !== 3) { RX.draw(p); continue; } const n = far ? 2 : L.pelo; for (let i = 0; i <= n; i++) { gl.uniform1f(u.uShell, i / n * .96); RX.draw(p); } gl.uniform1f(u.uShell, 0);
  }
}
function render() {
  const gl = RX.gl, L = LV[gq.lvl], F = RX.F; F.t = time; F.hype = G.hype; F.flash = G.flash; const bm = M.tq(VW.p, VW.q);
  if (VW.red) for (let i = 0; i < 2; i++) if (VW.red[i] && nets[i].gpu !== VW.red[i]) sube(nets[i], VW.red[i]);
  if (RX.sh.n) { RX.shadowBegin(); drawKeeper(A, 1); drawKeeper(B, 1); const u = RX.use('sombra'); gl.uniformMatrix4fv(u.uVP, false, RX.SMVP); gl.uniformMatrix4fv(u.uM, false, bm); RX.draw(ballM); for (const o of nets) { gl.uniformMatrix4fv(u.uM, false, o.m); RX.draw(goalFrame); } RX.shadowEnd(); }
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); RX.bind(0, RX.sh.tex); RX.bind(3, RX.est.tex); RX.bind(4, tex.cesped_color); let u;
  drawKeeper(A); drawKeeper(B);
  u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, bm); gl.uniform1i(u.uMat, 5); RX.bind(1, tex.balon); RX.bind(2, tex.balon_normal); RX.draw(ballM); gl.uniformMatrix4fv(u.uM, false, RX.I4);
  const ez = G.cam.eye[2], tras = [ez < -(st.linea + 1.2), ez > st.linea + 1.2], juego = (G.mode === 'juego' || G.mode === 'gol') && !G.repe;
  const goalD = (o, a) => { const u = RX.use('solido'); gl.uniform1i(u.uMat, 1); gl.uniform1f(u.uAlpha, a); gl.uniformMatrix4fv(u.uM, false, o.m); RX.draw(goalFrame); }, netD = (o, a) => { const u = RX.use('red'); gl.uniformMatrix4fv(u.uM, false, o.m); gl.uniform1f(u.uPx, F.px); gl.uniform1f(u.uAlpha, a); gl.bindVertexArray(o.r.v); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.r.n); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  nets.forEach((o, i) => { if (!(tras[i] && juego)) goalD(o, 1); }); u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, RX.I4); gl.disable(gl.CULL_FACE);
  for (const n in SM) { const m = stadium[n]; if (!m) continue; gl.uniform1i(u.uMat, SM[n]); if (n === 'led') RX.bind(1, tex.vallas); if (n === 'marcador') RX.bind(1, bdT); RX.draw(m); } gl.enable(gl.CULL_FACE);
  u = RX.use('fan'); for (const f of fans) { gl.bindVertexArray(f.vao); gl.drawElementsInstanced(gl.TRIANGLES, f.n, f.t, 0, Math.round(f.fijo + (f.inst - f.fijo) * L.fans)); }
  if (L.grass) { const e = G.cam.eye, d = V.norm(V.sub(G.cam.tgt, e)), q = Math.min(4.2, 1.5 + e[1] * 1.2), l = Math.hypot(d[0], d[2]) || 1; u = RX.use('brizna'); gl.uniform3f(u.uFoco, e[0] + d[0] / l * q, e[2] + d[2] / l * q, smooth(4.6, 2.6, e[1])); if (e[1] < 4.6) { RX.bind(1, tex.cancha); gl.bindVertexArray(grass.v); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, L.grass * 3); gl.enable(gl.CULL_FACE); } }
  u = RX.use('cesped'); const bl = new Float32Array(28); for (let i = 0; i < 6; i++) { const p = VW.pies[i], c = i % 3 === 2, h = Math.max(0, p[1] - (c ? .1 : .07)); bl.set([p[0], p[2], (c ? .55 : .17) + h * .35, (c ? .40 : .66) * Math.max(0, 1 - h / (c ? 1.3 : .5))], i * 4); } bl.set([VW.p[0], VW.p[2], .11 + VW.p[1] * .12, .8 * Math.max(0, 1 - (VW.p[1] - R) / 2.4)], 24); gl.uniform4fv(u.uBlob, bl); RX.bind(1, tex.cancha); RX.bind(2, tex.cesped_detalle); RX.draw(stadium.cesped);
  RX.bind(1, tex.cielo); RX.sky(); RX.bind(1, tex.arboles); { const t = RX.use('arbol'); gl.uniform3fv(t.uCam2, G.cam.eye); } RX.drawTrees(arboles);
  nets.forEach((o, i) => { if (!(tras[i] && juego)) netD(o, .95); }); nets.forEach((o, i) => { if (!tras[i] || !juego) return; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); goalD(o, .13); gl.depthMask(true); gl.disable(gl.BLEND); netD(o, .07); });          // el arco que queda delante de la cámara se vuelve translúcido
  if (parts.length && !G.repe) RX.points(parts.slice(0, 60).flatMap(q => [...q.p, clamp(q.t * 3, 0, 1) * .7]), [.30, .34, .14, .8], .016); if (G.repe) return;
  if (G.mode === 'juego' && A.has && !(A.shot && A.shot.rel)) { const kd = G.charge || (A.shot && A.shot.kind) || 'mano', a = [G.aim[0], kd === 'raso' ? .15 : G.aim[1], -st.linea + .02], P = ball.p, pw = G.charge || A.shot ? Math.max(G.pow, .1) : .5, v = launch(kd, P, a, pw, 1, 0), pt = predict(ball, P, v.v, v.w, 1.1, 1 / 40), dots = []; for (let j = 2; j < pt.length && dots.length < 220; j += 2) { if (pt[j][3] < -st.linea) break; dots.push(pt[j][1], pt[j][2], pt[j][3], .9 * (1 - j / pt.length)); } if (dots.length) RX.points(dots, [1, 1, 1, .85], .075); RX.reticle(a, .30, G.pow > .96 && G.charge ? [1, .30, .16, 1] : [1, .84, .22, 1], G.charge || A.shot ? G.pow : 0); }
  // aviso de llegada del balón rival
  if (G.mode === 'juego' && ball.free && ball.lastBy === B && G.live && A.awareT > .12) { const q = A.read(ball, path); if (q && q.t > .05 && Math.abs(q.x) < 3 && q.y < 2.7) RX.reticle([q.x, q.y, A.p[2] - .32], .16 + q.t * .35, [1, .42, .14, .75], 1 - q.t); }
}
let last = 0, clkS = '';
function frame(now) { requestAnimationFrame(frame); const ms = now - last; last = now; if (document.hidden) return; adapt(ms); const dt = Math.min(.034, ms / 1000 || .016); step(dt); }
function step(dt) {
  time += dt; if (G.pausa) { camera(0); render(); return; }
  if (G.repe) { G.hype = damp(G.hype, G.repe.tipo === 'gol' ? .6 : .3, 1.4, dt); if (cinta.avanza(dt, VW)) { camera(dt); render(); } else { finRep(); } return; }
   G.hype = damp(G.hype, G.mode === 'gol' ? 1 : G.mode === 'fin' ? .7 : 0, 1.4, dt); G.flash = damp(G.flash, 0, 5, dt); const near = G.mode === 'gol' && G.goal.t < .5 ? .45 : 1; sim(dt * near); if (G.repe) return; captura(); if (G.mode === 'juego' || G.mode === 'gol' && G.goal.t < 1.1) cinta.graba(simT, VW, nets.map(o => o.copia)); if (G.mode === 'juego') { const s = clockTxt(); if (s !== clkS) { clkS = s; $('clk').textContent = s; drawBoard(); } } ctl.ui(A.has || !!(A.shot && !A.shot.done), G.charge, G); mira(); camera(dt); render(); }
/** panel del arco: apuntar es igual de fácil con cualquier cámara */
function mira() { const on = G.mode === 'juego' && A.has && !(A.shot && A.shot.rel), e = $('mira'); if (e.classList.contains('on') !== on) e.classList.toggle('on', on); if (!on) return; const s = Math.abs(G.der[0]) > .5 ? Math.sign(G.der[0]) : 1, X = x => 50 + x * s / 3.0 * 50, Y = y => 100 - y / 2.5 * 100, m = $('miraP'), b = $('miraR'); m.style.left = X(G.aim[0]) + '%'; m.style.top = Y(G.charge === 'raso' ? .15 : G.aim[1]) + '%'; b.style.left = X(clamp(B.p[0], -2.9, 2.9)) + '%'; }
addEventListener('resize', () => RX && resize()); document.addEventListener('visibilitychange', () => audio.pause(document.hidden));
load().then(() => { G.mode = 'menu'; const z = st.linea - 1.1; ball.p = [.75, R, z - .2]; A.p = [0, 0, z]; A.yaw0 = Math.PI; document.body.className = 'menu'; if (!location.hash.includes('prueba')) requestAnimationFrame(t => { last = t; frame(t); }); window.__d = { G, IA, get A() { return A; }, get B() { return B; }, get ball() { return ball; }, get ia() { return ia; }, get path() { return path; }, nets, step, sim, api, gq, clips, RX, V, resize, applyLevel, serve, goal, st, cinta, launch, predict, CAMS, camera, render, pausa, finRep, get simT() { return simT; }, chg: k => api.charge(k), rel: () => api.release(), api }; }).catch(e => { console.error(e); $('err').textContent = String(e.message).includes('webgl2') ? 'Este navegador no tiene WebGL2. Actualiza el sistema o usa Safari 15+ o Chrome.' : 'No se pudieron cargar los modelos: ' + e.message + '. Abre el juego desde un servidor web, no con doble clic.'; document.body.className = 'error'; });
