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
import { Red, Hexagonos } from './red.js';
const $ = i => document.getElementById(i), canvas = $('c'), store = { get: k => { try { return localStorage.getItem('duelo10-' + k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem('duelo10-' + k, v); } catch (_) {} } };
let RX, st, clips, mdl = {}, tex = {}, campoM = {}, goalFrame, ballM, grass, nets = [], A, B, ball, ia, ctl, path = [], time = 0, simT = 0, arboles, cinta;
const LV = [{ dpr: 1, sh: 1024, grass: 0, pelo: 3, lod: 4 }, { dpr: 1.5, sh: 2048, grass: 20000, pelo: 5, lod: 7 }, { dpr: 2, sh: 2048, grass: 46000, pelo: 8, lod: 9.5 }];
/** lo que se dibuja: en juego sale de los arqueros; en una repetición, de la cinta */
const VW = { a: new Float32Array(636), b: new Float32Array(636), p: [0, 0, 0], q: [0, 0, 0, 1], pies: [], aire: [[0, 0, 0, .2], [0, 0, 0, .2]], red: [null, null] };
const gq = { lvl: 2, scale: 1, ema: 16, bad: 0, good: 0 }; { const f = store.get('calidadFija'); if (f !== null && f !== 'auto') gq.manual = +f; const s = gq.manual !== undefined ? gq.manual : store.get('calidad'); const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4; gq.lvl = s !== null && s !== undefined ? +s : cores <= 4 || mem <= 3 ? 1 : 2; }
const G = { idle: 0, mode: 'carga', score: [0, 0], clock: 120, gold: false, aim: [0, 1.1], pow: 0, charge: null, hold: 0, slow: 1, cam: null, wait: 0, nivel: store.get('nivel') || 'normal', dead: 0, slowT: 0, hype: 0, flash: 0, saves: 0, shots: 0, carga: 0, golpe: 0, vista: CAMS.some(c => c.id === store.get('camara')) ? store.get('camara') : 'tercera', reps: store.get('reps') || 'todas', tShot: -9, tRep: -99, der: [1, 0] };
const enJuego = () => G.mode === 'juego' && !G.pausa && !G.repe;
// ---------- carga ----------
async function load() {
  const files = { a: 'models/arquero_a.glb', b: 'models/arquero_b.glb', an: 'models/animaciones.glb', ti: 'models/tiros.glb', e: 'models/campo.glb', g: 'models/arco.glb', p: 'models/balon.glb' }, imgs = ['arquero_a_kit', 'arquero_a_piel', 'arquero_a_equipo', 'arquero_b_kit', 'arquero_b_piel', 'arquero_b_equipo', 'equipo_normal', 'ojos', 'tela_normal', 'cesped_color', 'cesped_detalle', 'arboles', 'cielo', 'balon', 'balon_normal']; let done = 0; const total = Object.keys(files).length + imgs.length + 3, tick = () => { $('bar').style.width = Math.round(++done / total * 100) + '%'; };
  const get = async u => { const r = await fetch('assets/' + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; }, g = {}; RX = createRenderer(canvas);
  const image = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { tick(); ok(i); }; i.onerror = () => no(new Error(n)); i.src = 'assets/textures/' + n + '.webp'; });
  const [meta, mt, est, ims] = await Promise.all([get('models/animaciones.json').then(r => r.json()).then(j => (tick(), j)), get('models/tiros.json').then(r => r.json()).then(j => (tick(), j)), get('models/campo.json').then(r => r.json()).then(j => (tick(), j)), Promise.all(imgs.map(image)), ...Object.entries(files).map(async ([k, u]) => { g[k] = parseGLB(await (await get(u)).arrayBuffer()); tick(); })]);
  st = est; RX.F.campo = [st.banda, st.linea, ...st.area]; imgs.forEach((n, i) => tex[n] = RX.texture(ims[i], { srgb: !n.endsWith('_normal') && n !== 'cesped_detalle', repeat: ['tela_normal', 'cesped_detalle', 'cesped_color', 'cielo', 'balon', 'balon_normal'].includes(n) || n.endsWith('piel') }));
  for (const k of 'ab') mdl[k] = { skin: g[k].skin, parts: g[k].meshes.filter(m => !m.node.endsWith('_lod')).map(RX.mesh), lod: [], kit: tex[`arquero_${k}_kit`], piel: tex[`arquero_${k}_piel`], equipo: tex[`arquero_${k}_equipo`], pelo: k === 'a' ? [.060, .034, .020] : [.012, .009, .008] };
  for (const k of 'ab') { const l = g[k].meshes.filter(m => m.node.endsWith('_lod')).map(RX.mesh); mdl[k].lod = l.concat(mdl[k].parts.filter(p => !l.some(q => q.name === p.name))); }
 
  clips = { ...buildClips(g.an, meta, g.a.skin), ...buildClips(g.ti, mt, g.a.skin) }; measure(g.a.skin, clips); for (const m of g.e.meshes) campoM[m.name] = RX.mesh(m); goalFrame = RX.mesh(g.g.meshes[0]); ballM = RX.mesh(g.p.meshes[0]); setupNets(); arboles = RX.trees(st.arboles.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]))); cinta = new Cinta();
  ball = new Ball(st); ball.ev = onBall; ball.redes = nets; A = new Arquero('a', mdl.a, clips, 1, st); B = new Arquero('b', mdl.b, clips, -1, st); A.err = .8; A.skill = 1.08; ia = new IA(B, G.nivel); A.onShot = (k, v, w) => shot(A, k, v, w); B.onShot = (k, v, w) => shot(B, k, v, w); applyLevel(); ctl = new Controles(canvas, G, api);
}
function setupNets() { // tela física + malla hexagonal cosida a ella, una por portería
  const { X, Y, D } = st.arco; for (const s of [-1, 1]) { const red = new Red({ X, Y, D }), hex = new Hexagonos(red, gq.lvl === 0 ? .20 : .152); nets.push({ red, hex, r: RX.netVAO(hex), s, copia: null, m: M.tq([0, 0, s * st.linea], s > 0 ? [0, 1, 0, 0] : [0, 0, 0, 1]) }); }
  // sombra de la malla: se aplasta contra el césped en la dirección del sol
  const [a, b, c] = RX.SOL, y = .014, S = new Float32Array([1, 0, 0, 0, -a / b, 0, -c / b, 0, 0, 0, 1, 0, a / b * y, y, c / b * y, 1]); for (const o of nets) o.ms = M.mul(S, o.m);
}
/** con el balón en juego la malla avanza junto a él (Ball.malla); si alguien lo tiene, sigue oscilando sola. Aquí solo se copia a la GPU lo que cambió */
function updateNets(dt) { for (const o of nets) { const r = o.red; if (!ball.free && !r.dormida) for (let i = 0; i < 5; i++) r.paso(dt / 5, null); if (r.nueva) { r.copia(); r.nueva = false; o.copia = r.f.slice(); sube(o, o.copia); } } }
const sube = (o, f, bp = ball.p) => { const gl = RX.gl, h = o.hex, k = -o.s; o.gpu = f; h.calcula(f, [bp[0] * k, bp[1], (bp[2] - o.s * st.linea) * k]); gl.bindBuffer(gl.ARRAY_BUFFER, o.r.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, h.d); gl.bindBuffer(gl.ARRAY_BUFFER, o.r.nb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, h.p); };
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
function onBall(t, f, p) { if (f > .8 || t === 'red') (sfx[t] || (() => {}))(f, t === 'red' ? ball.impacto.pano : undefined); if (t === 'red') G.red = { t: simT, f, p, pano: ball.impacto.pano }; if (t === 'palo' && f > 3) { sfx.uy(); toast('¡Palo!'); G.hype = .5; } if (t === 'bote' && f > 3 || t === 'palo') puff(p, 5); }
const estela = [], parts = []; function puff(p, n) { for (let i = 0; i < n; i++) parts.push({ p: p.slice(), v: [rnd(-1, 1), rnd(.4, 1.8), rnd(-1, 1)], t: rnd(.25, .5) }); }
function shot(k, kind, v, pw) { sfx[TIROS[kind].son](v, pw); G.tShot = simT; G.vShot = v; G.golpe = clamp((v - 17) / 20, 0, 1); if (k === A) { G.shots++; ia.seen(); toast(Math.round(v * 3.6) + ' km/h'); } else { A.awareT = 0; G.piloto && G.piloto.seen(); } G.live = true; puff([ball.p[0], .05, ball.p[2]], TIROS[kind].son === 'pie' ? 7 : 0); }
function caught(k) { const vuela = k.state === 'estirada', fuerte = V.len(ball.v) > 11; k.grab(ball); sfx.atrapa(V.len(ball.v)); G.tuvo = k === A && G.live; if (ball.lastBy && ball.lastBy !== k && G.live) { G.live = false; if (k === A) { G.saves++; toast('¡Atajada!'); vib(25); } sfx.aplauso(); G.hype = .45; if (vuela && fuerte && G.reps === 'todas' && simT - G.tRep > 28) G.rep = { k, t: simT, en: .75 }; } G.hold = 0; }
const vib = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (_) {} };
function serve(k) { ball.free = true; A.has = B.has = false; const s = k.p[0] > 0 ? 1 : -1, P = [k.p[0] + s * 10.5, 1.5, k.side * (st.linea - 3.4)], T = V.add(k.p, [0, 1.12, -k.side * .3]); estela.length = 0; ball.shoot(P, solveServe(P, T, 1.1)); ball.servicio = 1.2; ball.lastBy = null; G.dead = 0; G.live = false; k.cool = 0; }
const solveServe = (P, T, t) => { const d = V.sub(T, P); return [d[0] / t * 1.09, d[1] / t + .5 * 9.81 * t * 1.04, d[2] / t * 1.09]; };
function start() { audio.start(); pausa(false); G.repe = null; G.rep = null; cinta.borra(); G.tRep = -99; G.tShot = -9; G.red = null; simT = 0; A.cancelCharge(); document.body.classList.remove('repe'); A.celebro = B.celebro = 0; A.reset(true); B.reset(true); ia.set(G.nivel); Object.assign(G, { score: [0, 0], clock: 120, gold: false, mode: 'juego', aim: [0, 1.1], charge: null, saves: 0, shots: 0, hold: 0, goal: null, wait: 0 }); hud(); sfx.silbato(1); serve(A); document.body.className = 'juego'; ctl.reset(); }
function goal(who) { const i = who === A ? 0 : 1, o = who === A ? B : A; G.score[i]++; G.mode = 'gol'; G.wait = 2.5; G.rep = null; G.goal = { who, o, side: o.side, t: 0, en: simT }; G.charge = null; A.carga = null; hud(); sfx.gol(); sfx.silbato(1); G.hype = 1; G.flash = .35; vib([40, 40, 90]); big(who === A ? '¡GOL!' : 'Gol del rival', who === A); ctl.reset(); }
/** repetición del gol: diagonal y luego desde detrás de la red */
function repiteGol() { const g = G.goal, t = g.en; g.rep = true; if (G.reps === 'no') return false; return lanzaRep([{ t0: G.tShot - .55, t1: Math.min(G.tShot + .22, t), cam: 'tirador', tira: true, vel: .6, lento: .3, golpe: G.tShot }, { t0: Math.max(G.tShot + .1, t - .75), t1: t + .4, cam: 'diagonal', vel: .7, lento: .3, golpe: t - .05 }, { t0: Math.max(G.tShot + .1, t - .3), t1: t + .5, cam: 'fondo', vel: .4, lento: .22, golpe: t }], g.side, 'gol'); }
function lanzaRep(seg, lado, tipo) { if (!cinta.empieza(seg)) return false; G.repe = { lado, tipo, k: -1 }; G.tRep = simT; ctl.reset(); document.body.classList.add('repe'); $('repT').textContent = tipo === 'gol' ? 'Repetición del gol' : 'Repetición de la atajada'; big(''); $('toast').className = ''; return true; }
function finRep() { if (!G.repe) return; G.repe = null; G.cam = null; document.body.classList.remove('repe'); for (const o of nets) if (o.copia) sube(o, o.copia); estela.length = 0; if (G.mode === 'gol') { A.celebro = B.celebro = 0; endGoal(); } }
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
  charge(k) { if (!enJuego() || !A.has || A.vuelve || G.charge || A.shot) return false; if (A.busy && A.state !== 'levantarse' && A.state !== 'atajada') { return false; } if (k === 'contra' && !api.contra()) k = 'mano'; G.charge = k; G.pow = k === 'contra' ? .5 : 0; G.tc = 0; G.rep = null; A.aimX = G.aim[0]; A.aimY = G.aim[1]; A.startCharge(k); return true; },
  release() { if (!G.charge) return; const k = G.charge; G.charge = null; if (!A.has) { A.cancelCharge(); return; } const pw = G.tc < .16 ? .5 : clamp(G.pow, .1, 1); A.startShot(k, k === 'raso' ? [G.aim[0], .15] : G.aim, pw); },          // un toque rápido = potencia media
  aimBy(dx, dy) { const s = 7.6 / Math.min(innerWidth, 900) * 1.75, sx = Math.abs(G.der[0]) > .5 ? Math.sign(G.der[0]) : 1; G.aim[0] = clamp(G.aim[0] + dx * s * sx, -3.9, 3.9); G.aim[1] = clamp(G.aim[1] - dy * s, .14, 2.7); },
  aimAt(x, y) { const n = [x / innerWidth * 2 - 1, 1 - y / innerHeight * 2]; const I = RX.F.inv, un = z => { const v = [n[0], n[1], z, 1], o = [0, 1, 2, 3].map(r => I[r] * v[0] + I[4 + r] * v[1] + I[8 + r] * v[2] + I[12 + r]); return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; }, a = un(-1), b = un(1), t = (-st.linea - a[2]) / (b[2] - a[2]); if (t < 0 || t > 1) return; const p = V.lerp(a, b, t); G.aim = [clamp(p[0], -3.9, 3.9), clamp(p[1], .14, 2.7)]; },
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
    A.rewind(dt); B.rewind(dt); let v0 = V.len(ball.v), red = Math.abs(ball.p[2]) > st.linea - 1.2 - v0 * dt, n = Math.max(1, Math.round(dt / DT), red ? Math.min(32, Math.ceil(v0 * dt / .045)) : 1), h = dt / n, z0;          // junto a la malla el paso se afina: el balón avanza menos de medio radio cada vez
    for (let i = 0; i < n && ball.free; i++) {
      A.advance(h); B.advance(h); z0 = ball.p[2]; ball.step(h); if (G.mode === 'juego') for (const k of [A, B]) { const c = k.collide(ball); if (c === 'atrapa') { caught(k); break; } if (c === 'desvia' && k.lastDef !== time) { k.lastDef = time; if (k === A && G.live) { toast('¡Desvío!'); vib(15); G.saves++; G.live = false; } } } else for (const k of [A, B]) k.collide(ball);
      if (G.mode === 'juego') { const L = st.linea, z = ball.p[2]; if (Math.abs(z) > L + R + .05 && Math.abs(z0) <= L + R + .05 && Math.abs(ball.p[0]) < st.arco.X - .02 && ball.p[1] < st.arco.Y) goal(z < 0 ? A : B); }
    }
    if (G.mode === 'juego' && ball.free && !A.shot && !B.shot) { // balón muerto: fuera, detrás del arco o parado donde nadie llega
      const p = ball.p, off = Math.abs(p[2]) > st.linea + .35 || ball.fuera || Math.abs(p[0]) > st.banda + .2; if (off && ball.servicio <= 0) G.dead += dt * (ball.fuera ? 2 : 1); else G.dead = Math.max(0, G.dead - dt); if (G.dead > (Math.abs(p[0]) < st.arco.X + .6 && Math.abs(p[2]) < st.linea + 3.2 ? 1.1 : .6)) { if (G.live) { G.live = false; } const to = ball.lastBy ? (Math.abs(p[2]) > st.linea ? (p[2] > 0 ? A : B) : ball.lastBy === A ? B : A) : A; if (!to.busy) serve(to); }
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
  else if (G.mode === 'fin' || g && g.t > .95) { const k = g ? g.who : (G.score[0] > G.score[1] ? A : B), q = g ? .5 + g.t * .16 : Math.sin(t * .3) * .5; key = 'fest'; c = { eye: [k.p[0] + Math.sin(q) * 3.3, 1.25, k.p[2] - k.side * Math.cos(q) * 3.6], tgt: [k.p[0], 1.05, k.p[2]], fov: por ? 1.05 : .70 }; }
  else { key = G.vista; G.carga = damp(G.carga, G.charge || A.shot && !A.shot.hit ? 1 : 0, 5, dt); c = vista(G.vista, A, B, ball, L, asp, G.carga); }
  if (!G.cam || G.camM !== key) G.cam = c; else { const k = 1 - Math.exp(-(G.repe ? 9 : 6.5) * dt); G.cam = { eye: V.lerp(G.cam.eye, c.eye, k), tgt: V.lerp(G.cam.tgt, c.tgt, k), fov: lerp(G.cam.fov, c.fov, k) }; }
  G.camM = key; if (G.dbg) G.cam = { ...G.dbg }; G.cam.eye[1] = Math.max(.22, G.cam.eye[1]); if (!G.repe && key === G.vista) G.der = derecha(G.cam); G.golpe = damp(G.golpe, 0, 7, dt); const q = key === G.vista && ball.lastBy === A ? G.golpe : 0, s = Math.sin(time * 71) * q * .018;          // el golpe fuerte sacude un instante la cámara y abre la vista
  RX.camera(V.add(G.cam.eye, [s, s * .7, 0]), V.add(G.cam.tgt, [s * .5, -s, 0]), G.cam.fov + q * .05, asp);
}
// ---------- dibujo ----------
const MAT = { kit: 0, piel: 1, ojos: 2, pelo: 3, guantes: 4, botas: 5 };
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
  if (VW.red) for (let i = 0; i < 2; i++) if (VW.red[i] && (nets[i].gpu !== VW.red[i] || VW.red[i].nueva)) { sube(nets[i], VW.red[i], VW.p); VW.red[i].nueva = false; }
  if (RX.sh.n) { RX.shadowBegin(); drawKeeper(A, 1); drawKeeper(B, 1); const u = RX.use('sombra'); gl.uniformMatrix4fv(u.uVP, false, RX.SMVP); gl.uniformMatrix4fv(u.uM, false, bm); RX.draw(ballM); for (const o of nets) { gl.uniformMatrix4fv(u.uM, false, o.m); RX.draw(goalFrame); } RX.shadowEnd(); }
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); RX.bind(0, RX.sh.tex); RX.bind(4, tex.cesped_color); let u;
  drawKeeper(A); drawKeeper(B);
  u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, bm); gl.uniform1i(u.uMat, 5); RX.bind(1, tex.balon); RX.bind(2, tex.balon_normal); RX.draw(ballM); gl.uniformMatrix4fv(u.uM, false, RX.I4);
  const ez = G.cam.eye[2], tras = [ez < -(st.linea + 1.4), ez > st.linea + 1.4], juego = (G.mode === 'juego' || G.mode === 'gol') && !G.repe;
  const netS = o => { const u = RX.use('red'); gl.uniformMatrix4fv(u.uM, false, o.ms); gl.uniform1f(u.uPx, F.px); gl.uniform1f(u.uAlpha, .34); gl.uniform1f(u.uSom, 1); gl.bindVertexArray(o.r.v); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.r.n); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  const goalD = (o, a) => { const u = RX.use('solido'); gl.uniform1i(u.uMat, 1); gl.uniform1f(u.uAlpha, a); gl.uniformMatrix4fv(u.uM, false, o.m); RX.draw(goalFrame); }, netD = (o, a) => { const u = RX.use('red'); gl.uniformMatrix4fv(u.uM, false, o.m); gl.uniform1f(u.uPx, F.px); gl.uniform1f(u.uAlpha, a); gl.uniform1f(u.uSom, 0); gl.bindVertexArray(o.r.v); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.r.n); if (gq.lvl > 0 && a > .5 && Math.abs(G.cam.eye[2] - o.s * st.linea) < 11) { const k = RX.use('nudo'); gl.uniformMatrix4fv(k.uM, false, o.m); gl.uniformMatrix4fv(k.uV, false, F.view); gl.bindVertexArray(o.r.nv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.r.nn); } gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  nets.forEach((o, i) => { if (!(tras[i] && juego)) goalD(o, 1); }); u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniformMatrix4fv(u.uM, false, RX.I4); gl.disable(gl.CULL_FACE);
  gl.uniform1i(u.uMat, 8); RX.draw(campoM.banderin); gl.enable(gl.CULL_FACE);
  if (L.grass) { const e = G.cam.eye, d = V.norm(V.sub(G.cam.tgt, e)), q = Math.min(4.2, 1.5 + e[1] * 1.2), l = Math.hypot(d[0], d[2]) || 1; u = RX.use('brizna'); gl.uniform3f(u.uFoco, e[0] + d[0] / l * q, e[2] + d[2] / l * q, smooth(4.6, 2.6, e[1])); if (e[1] < 4.6) { gl.bindVertexArray(grass.v); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, L.grass * 3); gl.enable(gl.CULL_FACE); } }
  u = RX.use('cesped'); const bl = new Float32Array(28); for (let i = 0; i < 6; i++) { const p = VW.pies[i], c = i % 3 === 2, h = Math.max(0, p[1] - (c ? .1 : .07)); bl.set([p[0], p[2], (c ? .55 : .17) + h * .35, (c ? .40 : .66) * Math.max(0, 1 - h / (c ? 1.3 : .5))], i * 4); } bl.set([VW.p[0], VW.p[2], .11 + VW.p[1] * .12, .8 * Math.max(0, 1 - (VW.p[1] - R) / 2.4)], 24); gl.uniform4fv(u.uBlob, bl); RX.bind(2, tex.cesped_detalle); RX.draw(campoM.cesped);
  RX.bind(1, tex.cielo); RX.sky(); RX.bind(1, tex.arboles); { const t = RX.use('arbol'); gl.uniform3fv(t.uCam2, G.cam.eye); } RX.drawTrees(arboles);
  if (gq.lvl > 0) for (const o of nets) netS(o);
  nets.forEach((o, i) => { if (!(tras[i] && juego)) netD(o, .95); }); nets.forEach((o, i) => { if (!tras[i] || !juego) return; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); goalD(o, .13); gl.depthMask(true); gl.disable(gl.BLEND); netD(o, .07); });          // el arco que queda delante de la cámara se vuelve translúcido
  if (!G.repe && estela.length > 2) RX.estela(estela, .085, clamp((V.len(ball.v) - 9) / 16, 0, 1) * .42);
  if (parts.length && !G.repe) RX.points(parts.slice(0, 60).flatMap(q => [...q.p, clamp(q.t * 3, 0, 1) * .7]), [.30, .34, .14, .8], .016); if (G.repe) return;
  if (G.mode === 'juego' && A.has && !(A.shot && A.shot.rel)) { const kd = G.charge || (A.shot && A.shot.kind) || 'mano', a = [G.aim[0], kd === 'raso' ? .15 : G.aim[1], -st.linea + .02], P = ball.p, pw = G.charge || A.shot ? Math.max(G.pow, .1) : .5, v = launch(kd, P, a, pw, 1, 0), pt = predict(ball, P, v.v, v.w, 1.7, 1 / 45), dots = []; for (let j = 2; j < pt.length && dots.length < 240; j += 1) { if (pt[j][3] < -st.linea) break; dots.push(pt[j][1], pt[j][2], pt[j][3], .9 * (1 - j / pt.length)); } if (dots.length) RX.points(dots, [1, 1, 1, .85], .085); RX.reticle(a, .38, G.pow > .96 && G.charge ? [1, .30, .16, 1] : [1, .84, .22, 1], G.charge || A.shot ? G.pow : 0); }
  // aviso de llegada del balón rival
  if (G.mode === 'juego' && ball.free && ball.lastBy === B && G.live && A.awareT > .12) { const q = A.read(ball, path); if (q && q.t > .05 && Math.abs(q.x) < 3 && q.y < 2.7) RX.reticle([q.x, q.y, A.p[2] - .32], .16 + Math.min(1, q.t) * .35, [1, .42, .14, .75], 1 - q.t); }
}
let last = 0, clkS = '';
function frame(now) { requestAnimationFrame(frame); const ms = now - last; last = now; if (document.hidden) return; adapt(ms); const dt = Math.min(.034, ms / 1000 || .016); step(dt); }
function step(dt) {
  time += dt; if (G.pausa) { camera(0); render(); return; }
  if (G.repe) { G.hype = damp(G.hype, G.repe.tipo === 'gol' ? .6 : .3, 1.4, dt); if (cinta.avanza(dt, VW)) { camera(dt); render(); } else { finRep(); } return; }
   G.hype = damp(G.hype, G.mode === 'gol' ? 1 : G.mode === 'fin' ? .7 : 0, 1.4, dt); G.flash = damp(G.flash, 0, 5, dt); const near = G.mode === 'gol' && G.goal.t < .5 ? .45 : 1; sim(dt * near); if (G.repe) return; captura(); rastro(); if (G.mode === 'juego' || G.mode === 'gol' && G.goal.t < 1.1) cinta.graba(simT, VW, nets.map(o => o.copia)); if (G.mode === 'juego') { const s = clockTxt(); if (s !== clkS) { clkS = s; $('clk').textContent = s; } } ctl.ui(A.has || !!(A.shot && !A.shot.done), G.charge, G); mira(); camera(dt); render(); }
/** estela corta detrás del balón rápido: ayuda a seguirlo cuando está a 25 metros */
function rastro() { const p = ball.p, u = estela[0]; if (!ball.free || V.len(ball.v) < 9 || u && V.dist(u, p) > 3) { if (estela.length) estela.length = Math.max(0, estela.length - 3); return; } if (u && V.dist(u, p) < .02) return; estela.unshift(p.slice()); let l = 0; for (let i = 1; i < estela.length; i++) if ((l += V.dist(estela[i], estela[i - 1])) > 2.4) { estela.length = i; break; } if (estela.length > 24) estela.length = 24; }
/** panel del arco: apuntar es igual de fácil con cualquier cámara */
function mira() { const on = G.mode === 'juego' && A.has && !(A.shot && A.shot.rel), e = $('mira'); if (e.classList.contains('on') !== on) e.classList.toggle('on', on); if (!on) return; const s = Math.abs(G.der[0]) > .5 ? Math.sign(G.der[0]) : 1, X = x => 50 + x * s / st.arco.X * 50, Y = y => 100 - y / st.arco.Y * 100, m = $('miraP'), b = $('miraR'); m.style.left = X(G.aim[0]) + '%'; m.style.top = Y(G.charge === 'raso' ? .15 : G.aim[1]) + '%'; b.style.left = X(clamp(B.p[0], -3.7, 3.7)) + '%'; }
addEventListener('resize', () => RX && resize()); document.addEventListener('visibilitychange', () => audio.pause(document.hidden));
load().then(() => { G.mode = 'menu'; const z = st.linea - 1.1; ball.p = [.75, R, z - .2]; A.p = [0, 0, z]; A.yaw0 = Math.PI; document.body.className = 'menu'; if (!location.hash.includes('prueba')) requestAnimationFrame(t => { last = t; frame(t); }); window.__d = { G, IA, get A() { return A; }, get B() { return B; }, get ball() { return ball; }, get ia() { return ia; }, get path() { return path; }, nets, step, sim, api, gq, clips, captura, rastro, dib: () => { captura(); camera(.016); render(); }, estela, RX, V, resize, applyLevel, serve, goal, st, cinta, launch, predict, CAMS, camera, render, pausa, finRep, get simT() { return simT; }, chg: k => api.charge(k), rel: () => api.release(), api }; }).catch(e => { console.error(e); $('err').textContent = String(e.message).includes('webgl2') ? 'Este navegador no tiene WebGL2. Actualiza el sistema o usa Safari 15+ o Chrome.' : 'No se pudieron cargar los modelos: ' + e.message + '. Abre el juego desde un servidor web, no con doble clic.'; document.body.className = 'error'; });
