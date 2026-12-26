// Duelo 10: ciclo de juego, cámara, partido y dibujo.
import { M, V, Q, clamp, lerp, damp, smooth, rnd } from './mates.js';
import { parseGLB } from './glb.js';
import { createRenderer } from './render.js';
import { buildClips, measure } from './anim.js';
import { Ball, R, DT, predict, solveShot } from './fisica.js';
import { Arquero } from './arquero.js';
import { IA } from './ia.js';
import { audio, sfx } from './audio.js';
import { Controles } from './controles.js';
const $ = i => document.getElementById(i), canvas = $('c'), store = { get: k => { try { return localStorage.getItem('duelo10-' + k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem('duelo10-' + k, v); } catch (_) {} } };
let RX, st, clips, mdl = {}, tex = {}, stadium = {}, goalFrame, ballM, fans, grass, nets = [], A, B, ball, ia, ctl, path = [], time = 0;
const LV = [{ dpr: 1, sh: 1024, grass: 0, fans: .35 }, { dpr: 1.5, sh: 1536, grass: 11000, fans: .65 }, { dpr: 2, sh: 2048, grass: 30000, fans: 1 }];
const gq = { lvl: 2, scale: 1, ema: 16, bad: 0, good: 0 }; { const s = store.get('calidad'); const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4; gq.lvl = s !== null ? +s : cores <= 4 || mem <= 3 ? 1 : 2; }
const G = { idle: 0, mode: 'carga', score: [0, 0], clock: 120, gold: false, aim: [0, 1.1], pow: 0, charge: null, hold: 0, slow: 1, cam: null, wait: 0, nivel: store.get('nivel') || 'normal', dead: 0, slowT: 0, hype: 0, flash: 0, saves: 0, shots: 0 };
// ---------- carga ----------
async function load() {
  const files = { a: 'models/arquero_a.glb', b: 'models/arquero_b.glb', an: 'models/animaciones.glb', e: 'models/estadio.glb', g: 'models/arco.glb', p: 'models/balon.glb', f: 'models/publico.glb' }, imgs = ['arquero_a_kit', 'arquero_a_piel', 'arquero_b_kit', 'arquero_b_piel', 'ojos', 'tela_normal', 'cancha', 'cesped_detalle', 'vallas', 'balon']; let done = 0; const total = Object.keys(files).length + imgs.length + 2, tick = () => { $('bar').style.width = Math.round(++done / total * 100) + '%'; };
  const get = async u => { const r = await fetch('assets/' + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; }, g = {}; RX = createRenderer(canvas);
  const image = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { tick(); ok(i); }; i.onerror = () => no(new Error(n)); i.src = 'assets/textures/' + n + '.webp'; });
  const [meta, est, ims] = await Promise.all([get('models/animaciones.json').then(r => r.json()).then(j => (tick(), j)), get('models/estadio.json').then(r => r.json()).then(j => (tick(), j)), Promise.all(imgs.map(image)), ...Object.entries(files).map(async ([k, u]) => { g[k] = parseGLB(await (await get(u)).arrayBuffer()); tick(); })]);
  st = est; imgs.forEach((n, i) => tex[n] = RX.texture(ims[i], { srgb: !['tela_normal', 'cesped_detalle'].includes(n), repeat: ['tela_normal', 'cesped_detalle', 'vallas', 'balon'].includes(n) || n.endsWith('piel') }));
  for (const k of 'ab') mdl[k] = { skin: g[k].skin, parts: g[k].meshes.map(RX.mesh), kit: tex[`arquero_${k}_kit`], piel: tex[`arquero_${k}_piel`] };
  clips = buildClips(g.an, meta, g.a.skin); measure(g.a.skin, clips); for (const m of g.e.meshes) stadium[m.name] = RX.mesh(m); goalFrame = RX.mesh(g.g.meshes[0]); ballM = RX.mesh(g.p.meshes[0]); setupFans(g.f.meshes); setupNets(); setupBoard();
  ball = new Ball(st); ball.ev = onBall; A = new Arquero('a', mdl.a, clips, 1, st); B = new Arquero('b', mdl.b, clips, -1, st); A.err = .8; A.skill = 1.08; ia = new IA(B, G.nivel); A.onShot = (k, v) => shot(A, k, v); B.onShot = (k, v) => shot(B, k, v); applyLevel(); ctl = new Controles(canvas, G, api);
}
function setupFans(ms) {
  const col = [[.02, .42, .34], [.02, .42, .34], [.85, .20, .04], [.85, .20, .04], [.62, .64, .66], [.05, .07, .16], [.75, .72, .10], [.10, .10, .12], [.35, .03, .06]], sk = [[.62, .38, .25], [.42, .24, .15], [.22, .115, .07], [.10, .05, .03], [.72, .48, .34]], pick = a => a[Math.random() * a.length | 0]; const seats = st.asientos.slice().sort(() => Math.random() - .5), D = { sentado: [], festejo: [] };
  seats.forEach((s, i) => { const k = i % 5 === 0 ? 'festejo' : 'sentado', c = pick(col), e = .75 + Math.random() * .4; const l = s[4]; D[k].push(s[0], s[1] + (k === 'festejo' ? 0 : .0), s[2] + 0, s[3], c[0] * e, c[1] * e, c[2] * e, Math.random(), ...pick(sk), l); });
  fans = ms.map(m => { const q = RX.mesh(m); RX.instances(q, new Float32Array(D[m.name]), [[4, 4], [5, 4], [6, 4]]); return q; });
}
function setupNets() {
  const { X, Y, D } = st.arco, geo = { X, Y, R: .06, RC: 0, D, XR: X - .16, YR: Y + .12, S: gq.lvl === 0 ? .125 : .10, PX: .4, PZ: .7, YP: Y + .42 };
  for (const s of [-1, 1]) { const n = window.Goal.create({ geo, sleepV: .03 }); n.setMaxSteps(1); n.setSubCap(gq.lvl === 0 ? 8 : 14); if (nets.length) { n.X.set(nets[0].n.X); n.settle(1); } else n.settle(36); for (const p of n.pan) { p.awake = false; p.calm = 0; } const r = RX.netVAO(n.E), o = { n, r, s, d: new Float32Array(n.E * 6), m: M.tq([0, 0, s * st.linea], s > 0 ? [0, 1, 0, 0] : [0, 0, 0, 1]), first: true }; nets.push(o); }
}
function updateNets(dt) { const gl = RX.gl; for (const o of nets) { const p = ball.p, z = (p[2] - o.s * st.linea) * -o.s; o.n.setKin(ball.free && z < .3 && z > -2.6 ? [p[0] * -o.s, p[1], z] : [0, 1, 9], R); const act = o.first || o.n.update(dt) || o.was; o.was = o.n.isAwake(); if (!act) continue; o.first = false; const { X, ea, eb, E } = o.n, d = o.d; for (let e = 0, k = 0; e < E; e++) { const a = ea[e] * 3, b = eb[e] * 3; d[k++] = X[a]; d[k++] = X[a + 1]; d[k++] = X[a + 2]; d[k++] = X[b]; d[k++] = X[b + 1]; d[k++] = X[b + 2]; } gl.bindBuffer(gl.ARRAY_BUFFER, o.r.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); } }
let bdC, bdT; function setupBoard() { bdC = document.createElement('canvas'); bdC.width = 512; bdC.height = 176; drawBoard(); }
function drawBoard() { const g = bdC.getContext('2d'); g.fillStyle = '#04141a'; g.fillRect(0, 0, 512, 176); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 30px sans-serif'; g.fillStyle = '#2fe0b0'; g.fillText('CÓNDOR', 120, 34); g.fillStyle = '#ff7a38'; g.fillText('JAGUAR', 392, 34); g.fillStyle = '#f4ffd0'; g.font = '700 96px sans-serif'; g.fillText(G.score[0], 120, 112); g.fillText(G.score[1], 392, 112); g.font = '700 38px sans-serif'; g.fillStyle = '#eeff5a'; g.fillText(clockTxt(), 256, 100); const gl = RX.gl; if (bdT) { gl.bindTexture(gl.TEXTURE_2D, bdT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, bdC); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); } else { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); bdT = RX.texture(bdC); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); } }
const clockTxt = () => G.gold ? 'ORO' : Math.floor(Math.max(0, Math.ceil(G.clock)) / 60) + ':' + String(Math.max(0, Math.ceil(G.clock)) % 60).padStart(2, '0');
// ---------- calidad ----------
function applyLevel() { const L = LV[gq.lvl]; RX.shadowSize(L.sh); if (!grass && LV[2].grass) grass = RX.grass(LV[2].grass); resize(); }
function resize() { const L = LV[gq.lvl], d = Math.min(devicePixelRatio || 1, L.dpr) * gq.scale; canvas.width = Math.max(2, Math.round(innerWidth * d)); canvas.height = Math.max(2, Math.round(innerHeight * d)); }
function adapt(ms) {
  if (G.mode === 'carga' || gq.fijo || ms > 200) return; if ((gq.warm = (gq.warm || 0) + ms) < 2500) return; gq.ema += (ms - gq.ema) * .05; if (gq.ema > 19.5) { gq.bad += ms; gq.good = 0; } else { gq.bad = Math.max(0, gq.bad - ms * 2); gq.good += ms; if (gq.good > 6000 && gq.ref) store.set('calidad', gq.lvl); } if (gq.bad < 1600) return;
  gq.bad = 0; if (!gq.ref) gq.ref = { ms: gq.ema, lvl: gq.lvl };
  if (gq.scale > .72) { gq.scale -= .12; resize(); } else if (gq.lvl > 0) { gq.lvl--; gq.scale = 1; applyLevel(); }
  else { gq.fijo = true; if (gq.ema > gq.ref.ms * .9 && gq.ref.ms < 36) { gq.lvl = gq.ref.lvl; gq.scale = 1; applyLevel(); } }  // bajar no ayudó: el teléfono limita los FPS (ahorro de batería), se recupera la calidad
  gq.ema = Math.max(16, gq.ema);
}
// ---------- partido ----------
function onBall(t, f, p) { if (f > .8 || t === 'red') (sfx[t] || (() => {}))(f); if (t === 'palo' && f > 3) { sfx.uy(); toast('¡Palo!'); G.hype = .5; } if (t === 'bote' && f > 3 || t === 'palo') puff(p, 5); }
const parts = []; function puff(p, n) { for (let i = 0; i < n; i++) parts.push({ p: p.slice(), v: [rnd(-1, 1), rnd(.4, 1.8), rnd(-1, 1)], t: rnd(.25, .5) }); }
function shot(k, kind, v) { sfx[kind === 'mano' ? 'mano' : 'pie'](v); if (k === A) { G.shots++; ia.seen(); toast(Math.round(v * 3.6) + ' km/h'); } else { A.awareT = 0; G.piloto && G.piloto.seen(); } G.live = true; puff(k.rig.X[k.rig.ix.ball_r], kind === 'mano' ? 0 : 6); }
function caught(k) { k.grab(ball); sfx.atrapa(); if (ball.lastBy && ball.lastBy !== k && G.live) { G.live = false; if (k === A) { G.saves++; toast('¡Atajada!'); vib(25); } sfx.uy(); G.hype = .45; } G.hold = 0; }
const vib = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (_) {} };
function serve(k) { ball.free = true; A.has = B.has = false; const s = k.p[0] > 0 ? 1 : -1, P = [s * 6.9, 1.5, k.side * 2.6], T = V.add(k.p, [0, 1.12, -k.side * .3]); ball.shoot(P, solveServe(P, T, .95)); ball.servicio = 1; ball.lastBy = null; G.dead = 0; G.live = false; k.cool = 0; }
const solveServe = (P, T, t) => { const d = V.sub(T, P); return [d[0] / t * 1.03, d[1] / t + .5 * 9.81 * t, d[2] / t * 1.03]; };
function start() { audio.start(); A.celebro = B.celebro = 0; A.reset(true); B.reset(true); ia.set(G.nivel); Object.assign(G, { score: [0, 0], clock: 120, gold: false, mode: 'juego', aim: [0, 1.1], charge: null, saves: 0, shots: 0, hold: 0, goal: null, wait: 0 }); hud(); drawBoard(); sfx.silbato(1); serve(A); document.body.className = 'juego'; ctl.reset(); }
function goal(who) { const i = who === A ? 0 : 1, o = who === A ? B : A; G.score[i]++; G.mode = 'gol'; G.wait = 3.4; G.goal = { who, o, side: o.side, t: 0 }; G.charge = null; A.cargando = false; hud(); drawBoard(); sfx.gol(); sfx.silbato(1); G.hype = 1; G.flash = .35; vib([40, 40, 90]); big(who === A ? '¡GOL!' : 'Gol del rival', who === A); ctl.reset(); }
function endGoal() { const g = G.goal; G.goal = null; if (G.gold || G.clock <= 0 && G.score[0] !== G.score[1]) return finish(); if (G.clock <= 0) golden(); A.reset(true); B.reset(true); G.mode = 'juego'; big(''); serve(g.o); }
function golden() { G.gold = true; toast('Gol de oro: el próximo gana'); hud(); }
function finish() { G.mode = 'fin'; const w = G.score[0] > G.score[1]; sfx.silbato(3); big(''); $('finT').textContent = w ? '¡Ganaste el duelo!' : 'Ganó el rival'; $('finS').textContent = `${G.score[0]} – ${G.score[1]}`; $('finD').textContent = `${G.saves} ${G.saves === 1 ? 'atajada' : 'atajadas'} · ${G.shots} ${G.shots === 1 ? 'tiro' : 'tiros'}`; $('toast').className = ''; if (!ball.free) { A.has = B.has = false; ball.shoot(ball.p, [0, .4, 0]); ball.lastBy = null; } ctl.reset(); document.body.className = 'fin'; (w ? A : B).play('celebrar', { fade: .2 }); (w ? B : A).play('lamento', { fade: .3 }); }
let tT; function toast(s) { const e = $('toast'); e.textContent = s; e.className = 'on'; clearTimeout(tT); tT = setTimeout(() => e.className = '', 1300); } function big(s, ok) { const e = $('big'); e.textContent = s; e.className = s ? 'on ' + (ok ? 'ok' : 'no') : ''; }
function hud() { $('sa').textContent = G.score[0]; $('sb').textContent = G.score[1]; $('clk').textContent = clockTxt(); }
const api = {
  start, toast, dive(d, high) { if (G.mode !== 'juego' || A.has) return; const inc = ball.free && ball.v[2] > 2, i = inc ? A.read(ball, path) : null; A.dive(d, i && i.t < 1 && Math.sign(i.x - A.p[0]) === d ? i : null, high); },
  jump() { if (G.mode !== 'juego' || A.busy || A.has) return; const i = ball.free && ball.v[2] > 2 ? A.read(ball, path) : null; A.save(i && i.t < .8 ? { ...i, x: clamp(i.x, A.p[0] - .5, A.p[0] + .5) } : { x: A.p[0], y: 2, t: .3 }); },
  charge(k) { if (G.mode !== 'juego' || !A.has || A.busy || G.charge) return false; G.charge = k; G.pow = 0; if (k === 'mano') { A.play('lanzar', { fade: .12, rate: 1.1, state: 'lanzar' }); A.cargando = true; } return true; },
  release() { if (!G.charge) return; const k = G.charge; G.charge = null; if (A.has) A.startShot(k, G.aim, clamp(G.pow, .08, 1)); else A.cargando = false; },
  aimBy(dx, dy) { const s = RX.F.px * canvas.height / innerHeight * 13 * 1.55; G.aim[0] = clamp(G.aim[0] + dx * s, -2.7, 2.7); G.aim[1] = clamp(G.aim[1] - dy * s, .14, 2.35); }, aimAt(x, y) { const n = [x / innerWidth * 2 - 1, 1 - y / innerHeight * 2]; const I = RX.F.inv, un = z => { const v = [n[0], n[1], z, 1], o = [0, 1, 2, 3].map(r => I[r] * v[0] + I[4 + r] * v[1] + I[8 + r] * v[2] + I[12 + r]); return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; }, a = un(-1), b = un(1), t = (-st.linea - a[2]) / (b[2] - a[2]), p = V.lerp(a, b, t); G.aim = [clamp(p[0], -2.7, 2.7), clamp(p[1], .14, 2.35)]; },
  hasBall: () => A && A.has, sound: () => audio.toggle(), nivel(n) { G.nivel = n; store.set('nivel', n); ia && ia.set(n); }
};
// ---------- simulación ----------
function sim(dt) {
  if (ball.servicio > 0) { ball.servicio -= dt; }
  path = ball.free ? predict(ball, ball.p, ball.v, ball.w) : [];
  if (G.mode === 'juego') {
    if (!(ball.free && ball.lastBy === null && ball.servicio > 0)) G.clock -= dt; if (G.clock <= 0 && !G.gold) { if (G.score[0] === G.score[1]) golden(); else if (!ball.free || V.len(ball.v) < 3 || ball.v[2] === 0) return finish(); }
    A.awareT = (A.awareT || 0) + dt; const mv = ctl.move(); A.move = mv; A.aimX = A.has ? G.aim[0] : undefined;
    if (!A.busy && !A.has && ball.free && Math.hypot(...mv) < .1 && ball.p[2] > .15 && V.len(ball.v) < 3.2 && Math.abs(ball.p[2]) < 5) { const dx = ball.p[0] - A.p[0], dz = ball.p[2] - A.p[2], l = Math.hypot(dx, dz); if (l > .55) A.move = [dx / l, dz / l]; }
    if (G.piloto) G.piloto.update(dt, ball, path, B); else if (A.awareT > .16) A.auto(ball, path);
    ia.update(dt, ball, path, A);
    if (G.charge) { G.pow = Math.min(1, G.pow + dt / .85); } if (A.has) { G.hold += dt; if (G.hold > 9 && !A.shot) { if (!G.charge) api.charge('mano'); G.pow = Math.max(G.pow, .5); api.release(); } } else if (!A.shot) G.charge = null;
  } else { A.move = B.move = [0, 0]; }
  if (G.mode === 'gol') { const g = G.goal; g.t += dt; for (const k of [A, B]) if (g.t > .35 && !k.busy) { if (!k.celebro) { k.celebro = 1; k.play(k === g.who ? 'celebrar' : 'lamento', { fade: .25 }); } } G.wait -= dt; if (G.wait <= 0) { A.celebro = B.celebro = 0; endGoal(); return; } }
  A.update(dt, ball, path); B.update(dt, ball, path);
  if (ball.free) {
    A.rewind(dt); B.rewind(dt); let n = Math.max(1, Math.round(dt / DT)), h = dt / n, z0;
    for (let i = 0; i < n && ball.free; i++) {
      A.advance(h); B.advance(h); z0 = ball.p[2]; ball.step(h); if (G.mode === 'juego') for (const k of [A, B]) { const c = k.collide(ball); if (c === 'atrapa') { caught(k); break; } if (c === 'desvia' && k.lastDef !== time) { k.lastDef = time; if (k === A && G.live) { toast('¡Desvío!'); vib(15); G.saves++; G.live = false; } } } else for (const k of [A, B]) k.collide(ball);
      if (G.mode === 'juego') { const L = st.linea, z = ball.p[2]; if (Math.abs(z) > L + R + .05 && Math.abs(z0) <= L + R + .05 && Math.abs(ball.p[0]) < st.arco.X - .02 && ball.p[1] < st.arco.Y) goal(z < 0 ? A : B); }
    }
    if (G.mode === 'juego' && ball.free && !A.shot && !B.shot) { // balón muerto: fuera, detrás del arco o parado donde nadie llega
      const p = ball.p, off = Math.abs(p[2]) > 5.35 || ball.fuera || Math.abs(p[0]) > 7; if (off && ball.servicio <= 0) G.dead += dt * (ball.fuera ? 2 : 1); else G.dead = Math.max(0, G.dead - dt); if (G.dead > 1.1) { if (G.live) { G.live = false; } const to = ball.lastBy ? (Math.abs(p[2]) > 5 ? (p[2] > 0 ? A : B) : ball.lastBy === A ? B : A) : A; if (!to.busy) serve(to); }
    }
  }
  // vigilante: un balón quieto que nadie alcanza vuelve a jugarse siempre
  if (G.mode === 'juego' && ball.free && V.len(ball.v) < .5) { G.idle += dt; if (G.idle > 3) { G.idle = 0; A.shot = B.shot = null; A.cargando = B.cargando = false; G.charge = null; const to = ball.p[2] > 0 ? A : B; to.reset(true); serve(to); } } else G.idle = 0;
  updateNets(dt); for (let i = parts.length; i--;) { const q = parts[i]; q.t -= dt; q.v[1] -= 6 * dt; q.p = V.mad(q.p, q.v, dt); if (q.t < 0) parts.splice(i, 1); }
}
// ---------- cámara ----------
function camera(dt) {
  const asp = canvas.width / canvas.height, por = asp < 1; let fov = por ? clamp(2 * Math.atan(Math.tan(.33) / asp), .8, 1.24) : .78, eye, tgt; const g = G.goal, t = time;
  if (G.mode === 'menu' || G.mode === 'carga') { const a = Math.sin(t * .25) * .22 - .35, r = por ? 3.7 : 3.3; eye = [Math.sin(a) * r, 1.25, 3.6 - Math.cos(a) * r]; tgt = [por ? 0 : .95, por ? .72 : .95, 3.6]; fov = por ? 1.0 : .72; }
  else if (G.mode === 'fin' || g && g.t > 1.35) { const k = g ? g.who : (G.score[0] > G.score[1] ? A : B), q = g ? .4 + g.t * .2 : Math.sin(t * .3) * .5; eye = [clamp(k.p[0] + Math.sin(q) * 3.3, -5, 5), 1.35, k.p[2] - k.side * Math.cos(q) * 3.6]; tgt = [k.p[0], 1.05, k.p[2]]; fov = por ? 1.05 : .72; }
  else if (g && g.t > .35) { eye = [Math.sign(ball.p[0] || 1) * -3.6, 1.5, g.side * 1.4]; tgt = [ball.p[0] * .7, .9, g.side * 5.4]; }
  else { const bx = ball.p[0]; eye = [A.p[0] * (por ? .86 : .62), por ? 3.35 : 3.05, 8.35 + (por ? .55 : 0) + (A.p[2] - 4.3) * .55]; tgt = [A.p[0] * (por ? .72 : .5) + bx * .10, por ? .95 : 1.0, -.9]; }
  const cut = !G.cam || G.camM !== (g ? g.t > 1.35 ? 2 : g.t > .35 ? 1 : 0 : G.mode); G.camM = g ? g.t > 1.35 ? 2 : g.t > .35 ? 1 : 0 : G.mode; if (cut) G.cam = { eye, tgt, fov }; else { const k = 1 - Math.exp(-7 * dt); G.cam.eye = V.lerp(G.cam.eye, eye, k); G.cam.tgt = V.lerp(G.cam.tgt, tgt, k); G.cam.fov = lerp(G.cam.fov, fov, k); } RX.camera(G.cam.eye, G.cam.tgt, G.cam.fov, asp);
}
// ---------- dibujo ----------
const MAT = { kit: 0, piel: 1, ojos: 2, pelo: 3, guantes: 4, botas: 5 }, SM = { estadio: 0, led: 2, luz: 3, luz_calida: 4, marcador: 6 };
function drawKeeper(k, shadow) { const u = RX.use(shadow ? 'sombraPiel' : 'piel'), gl = RX.gl; gl.uniform4fv(u.uB, k.rig.B); if (shadow) { gl.uniformMatrix4fv(u.uVP, false, RX.SMVP); for (const p of k.model.parts) if (p.name !== 'ojos') RX.draw(p); return; } RX.bind(2, tex.tela_normal); gl.uniform1f(u.uRim, k.id === 'a' ? 1.25 : .42); for (const p of k.model.parts) { const m = MAT[p.name]; gl.uniform1i(u.uMat, m); RX.bind(1, m === 0 ? k.model.kit : m === 1 ? k.model.piel : tex.ojos); RX.draw(p); } }
function render() {
  const gl = RX.gl, L = LV[gq.lvl], F = RX.F; F.t = time; F.hype = G.hype; F.flash = G.flash; A.rig.matrices(); B.rig.matrices(); const bm = M.tq(ball.p, ball.q);
  if (RX.sh.n) { RX.shadowBegin(); drawKeeper(A, 1); drawKeeper(B, 1); const u = RX.use('sombra'); gl.uniformMatrix4fv(u.uVP, false, RX.SMVP); gl.uniformMatrix4fv(u.uM, false, bm); RX.draw(ballM); for (const o of nets) { gl.uniformMatrix4fv(u.uM, false, o.m); RX.draw(goalFrame); } RX.shadowEnd(); }
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); RX.bind(0, RX.sh.tex); let u;
  drawKeeper(A); drawKeeper(B);
  u = RX.use('solido'); gl.uniform1f(u.uAlpha, 1); gl.uniform2f(u.uScroll, 0, 0); gl.uniformMatrix4fv(u.uM, false, bm); gl.uniform1i(u.uMat, 5); RX.bind(1, tex.balon); RX.draw(ballM); gl.uniformMatrix4fv(u.uM, false, RX.I4);
  for (const n in SM) { const m = stadium[n]; if (!m) continue; gl.uniform1i(u.uMat, SM[n]); if (n === 'led') { RX.bind(1, tex.vallas); gl.uniform2f(u.uScroll, time * .012, 0); } if (n === 'marcador') { RX.bind(1, bdT); gl.uniform2f(u.uScroll, 0, 0); } gl.disable(gl.CULL_FACE); RX.draw(m); gl.enable(gl.CULL_FACE); }
  const front = G.cam.eye[2] > st.linea, own = nets[1]; const goalD = (o, a) => { const u = RX.use('solido'); gl.uniform1i(u.uMat, 1); gl.uniform1f(u.uAlpha, a); gl.uniformMatrix4fv(u.uM, false, o.m); RX.draw(goalFrame); }, netD = (o, a) => { const u = RX.use('red'); gl.uniformMatrix4fv(u.uM, false, o.m); gl.uniform1f(u.uPx, F.px); gl.uniform1f(u.uAlpha, a); gl.bindVertexArray(o.r.v); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.r.n); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  goalD(nets[0], 1); if (!front) goalD(own, 1);
  u = RX.use('fan'); for (const f of fans) { gl.bindVertexArray(f.vao); gl.drawElementsInstanced(gl.TRIANGLES, f.n, f.t, 0, Math.round(f.inst * L.fans)); }
  u = RX.use('cesped'); const bl = new Float32Array(28); let i = 0; for (const k of [A, B]) { const ft = k.feet(); ft.forEach((p, j) => { const h = Math.max(0, p[1] - (j === 2 ? .1 : .07)); bl.set([p[0], p[2], (j === 2 ? .55 : .17) + h * .35, (j === 2 ? .42 : .62) * Math.max(0, 1 - h / (j === 2 ? 1.3 : .5))], i++ * 4); }); } bl.set([ball.p[0], ball.p[2], .11 + ball.p[1] * .12, .75 * Math.max(0, 1 - (ball.p[1] - R) / 2.4)], 24); gl.uniform4fv(u.uBlob, bl); RX.bind(1, tex.cancha); RX.bind(2, tex.cesped_detalle); RX.draw(stadium.cesped);
  if (L.grass) { u = RX.use('brizna'); gl.bindVertexArray(grass.v); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, L.grass * 3); gl.enable(gl.CULL_FACE); }
  RX.sky(); netD(nets[0], .95);
  const sp = []; for (const l of st.torres) { const d = V.norm(V.sub(G.cam.eye, l)); const p = V.mad(l, d, .8); sp.push(p[0], p[1], p[2], 5.2, .62, .60, .54, 2); sp.push(p[0], p[1], p[2], 1.9, .8, .8, .76, 1); } RX.sprites(sp);
  if (front) { const fade = G.mode === 'juego' || G.mode === 'gol' ? .30 : 1; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); goalD(own, fade); gl.depthMask(true); gl.disable(gl.BLEND); netD(own, fade * .22); } else netD(own, .95);
  if (parts.length) RX.points(parts.slice(0, 60).flatMap(q => [...q.p, clamp(q.t * 3, 0, 1)]), [.45, .62, .30, .8], .02);
  if (G.mode === 'juego' && A.has && !(A.shot && A.shot.rel)) { const a = [G.aim[0], G.aim[1], -st.linea + .02], kd = G.charge || (A.shot && A.shot.kind) || 'mano', s = kd === 'mano' ? lerp(8.5, 15, G.pow) : lerp(12, 22, G.pow), P = ball.p, v = solveShot(ball, P, a, s, [0, 0, 0]), pt = predict(ball, P, v, [0, 0, 0], .8, 1 / 40), dots = []; for (let j = 2; j < pt.length && dots.length < 200; j += 2) { if (pt[j][3] < -4.9) break; dots.push(pt[j][1], pt[j][2], pt[j][3], .85 * (1 - j / pt.length)); } RX.points(dots, [.93, 1, .35, .9], .10); RX.reticle(a, .30, G.pow > .96 && G.charge ? [1, .35, .12, 1] : [.93, 1, .35, 1], G.charge || A.shot ? G.pow : 0); }
  // aviso de llegada del balón rival
  if (G.mode === 'juego' && ball.free && ball.lastBy === B && G.live && A.awareT > .12) { const q = A.read(ball, path); if (q && q.t > .05 && Math.abs(q.x) < 3 && q.y < 2.7) RX.reticle([q.x, q.y, A.p[2] - .32], .16 + q.t * .35, [1, .42, .14, .75], 1 - q.t); }
}
let last = 0, clkS = '';
function frame(now) { requestAnimationFrame(frame); const ms = now - last; last = now; if (document.hidden) return; adapt(ms); const dt = Math.min(.034, ms / 1000 || .016); step(dt); }
function step(dt) { time += dt; G.hype = damp(G.hype, G.mode === 'gol' ? 1 : G.mode === 'fin' ? .7 : 0, 1.4, dt); G.flash = damp(G.flash, 0, 5, dt); const near = G.mode === 'gol' && G.goal.t < .5 ? .45 : 1; sim(dt * near); if (G.mode === 'juego') { const s = clockTxt(); if (s !== clkS) { clkS = s; $('clk').textContent = s; drawBoard(); } } ctl.ui(A.has, G.charge); camera(dt); render(); }
addEventListener('resize', () => RX && resize()); document.addEventListener('visibilitychange', () => audio.pause(document.hidden));
load().then(() => { G.mode = 'menu'; ball.p = [.75, R, 3.4]; A.p = [0, 0, 3.6]; A.yaw0 = Math.PI; document.body.className = 'menu'; if (!location.hash.includes('prueba')) requestAnimationFrame(t => { last = t; frame(t); }); window.__d = { G, IA, get A() { return A; }, get B() { return B; }, get ball() { return ball; }, get ia() { return ia; }, get path() { return path; }, nets, step, sim, api, gq, clips, RX, V, resize, applyLevel, serve, goal }; }).catch(e => { console.error(e); $('err').textContent = String(e.message).includes('webgl2') ? 'Este navegador no tiene WebGL2. Actualiza el sistema o usa Safari 15+ o Chrome.' : 'No se pudieron cargar los modelos: ' + e.message + '. Abre el juego desde un servidor web, no con doble clic.'; document.body.className = 'error'; });
