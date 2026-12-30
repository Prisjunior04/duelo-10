// Une el sonido con lo que ocurre de verdad: contactos de la física, animaciones, público, marcador y menús. Solo lee el juego: nunca cambia nada en él.
import { V, clamp, lerp, damp } from './mates.js';
import { R } from './fisica.js';
import { audio } from './audio.js';
const S = (k, o) => audio.suena(k, o), cl = (v, a = 0, b = 1) => clamp(v, a, b);
export class Sonidos {
  /** `j` da acceso a las piezas vivas: A, B, ball, st, reto, final */
  constructor(G, j) { this.G = G; this.j = j; this.pies = new Map(); this.esf = 0; this.sigResp = 0; this.nivel = 0; this.limpia(); this.menus(); }
  /** partido nuevo: nada pendiente del anterior */
  limpia() { this.pend = null; this.grito = null; this.tiroV = null; this.ultPalo = this.ultRed = { t: -9, f: 0 }; this.pa = null; this.pies.clear(); this.esf = 0; }
  // ---------- dónde está cada sonido respecto a la cámara ----------
  sitio(p) {
    const c = this.G.cam; if (!c) return { pan: 0, d: 1 }; const f = [c.tgt[0] - c.eye[0], c.tgt[2] - c.eye[2]], l = Math.hypot(...f) || 1, e = [p[0] - c.eye[0], p[2] - c.eye[2]], n = Math.hypot(...e);
    return { pan: (e[0] * -f[1] + e[1] * f[0]) / l / (n + 3) * .8, d: cl(1 / (1 + Math.max(0, n - 4) * .03), .55, 1) };          // lejos suena menos, pero siempre se oye
  }
  en(k, p, o = {}) { const { pan, d } = this.sitio(p); return S(k, { ...o, v: (o.v ?? 1) * d, pan }); }
  // ---------- público ----------
  /** una sola reacción a la vez: la nueva apaga a la anterior. El público que se ve reacciona en el mismo instante (publico.js), y suena más o menos según cuánta gente hay. `mio`: la jugada favorece al jugador */
  reac(k, v = 1, { apaga = .4, tono = 1, mio = true } = {}) { const g = this.j.publico; if (g) { g.reacciona(k, v, mio); v *= g.eco; } if (this.grito) this.grito.apaga(apaga); this.grito = S(k, { v: v * (this.j.reto ? .5 : 1), tono }); }
  /** el público tarda un instante en reaccionar; si entre tanto entra el balón, manda el gol */
  luego(seg, k, v, mio) { this.pend = { t: seg, k, v, mio }; }
  // ---------- balón ----------
  /** el balón sale: del pie, suave, normal o potente según su rapidez real; de la mano, un silbido de aire */
  tiro(k, pie, v, p) {
    const x = cl((v - 12) / 29); this.tiroV = { k, v, linea: false, pasa: false, reac: false }; this.pend = null; audio.aparta(.45, .3);
    if (pie) this.en(x < .3 ? 'patada_suave' : x < .66 ? 'patada' : 'patada_fuerte', p, { v: lerp(.62, 1, x), tono: 1.02 - .05 * x, vario: .012 }); else { this.en('toma', p, { v: .55 + .45 * x, tono: 1.15 }); this.en('pasa', p, { v: .45 + .5 * x, tono: .82 + .25 * x }); }
    if (k === this.j.A) this.esf = cl(this.esf + .05 + .1 * x);
  }
  /** contactos que emite la física del balón. f: rapidez del impacto (m/s) */
  balon(t, f, p) {
    const { ball, st } = this.j, T = audio.t; if (t === 'bote') {
      const h = Math.hypot(ball.v[0], ball.v[2]); if (h > 9 && f < 6) this.en('roce', p, { v: cl(h / 26, .3, 1), tono: .9 + h * .008, cada: .12 }); if (f > .8 && !(h > 9 && f < 1.6)) this.en('bote', p, { v: cl(f / 9, .1, 1) ** .8, tono: 1.08 - cl(f / 14) * .14, cada: .05, opaco: Math.abs(p[2]) > st.linea + .3 ? 2200 : 0 }); return; }
    if (t === 'palo') { // un balón que tiembla contra el poste no vuelve a sonar: tiene que ser un golpe nuevo
      const u = this.ultPalo; if (T - u.t < .1 || T - u.t < .6 && f < u.f * .4) return; this.ultPalo = { t: T, f }; const x = cl(f / 20), arriba = p[1] > st.arco.Y - .14; audio.aparta(.35, .45); this.en(arriba ? 'travesano' : p[0] < 0 ? 'poste_izq' : 'poste_der', p, { v: .22 + .78 * x ** .8, tono: .97 + .05 * x, eco: .3 * x });
      if (f > 3 && this.G.mode === 'juego') { this.reaccion(true); this.luego(.09, 'uy', .55 + .45 * x, !!this.tiroV && this.tiroV.k === this.j.A); } return; }
    if (t === 'red') { const u = this.ultRed, q = ball.impacto, n = q.n; if (T - u.t < .45 && f < u.f * 1.3) return; this.ultRed = { t: T, f }; const x = cl(f / 26), dentro = q.pano === 'fondo' ? n[2] < 0 : q.pano === 'techo' ? n[1] > 0 : n[0] * q.p[0] > 0;          // el balón empuja la malla hacia fuera: está dentro del arco
      if (!dentro) { this.en('red', p, { v: .15 + .3 * x, opaco: 3200 }); return; }          // por fuera solo la roza: nada que parezca un gol
      audio.aparta(.4, .4); this.en('red', p, { v: .32 + .68 * x, tono: 1.06 - .12 * x }); if (f > 7) this.en('red_tensa', p, { v: .25 + .75 * x, tono: .92 + .12 * x, en: .02 }); return; }
    if (t === 'guante') { const k = ball.lastBy, m = k && k.manos; this.esfuerzo(k, .12); audio.aparta(.5, .25); if (f < 6.5) this.en('roza', p, { v: .45 + f / 13, cada: .09 }); else this.en('despeje', p, { v: cl(.35 + f / 26), tono: m && m.n === 1 ? 1.04 : .9, cada: .09 }); return; }          // apenas lo toca con los dedos, lo despeja con una mano o con las dos
    if (t === 'cuerpo') this.en('cuerpo', p, { v: cl(.25 + f / 20), tono: 1.05 - cl(f / 25) * .12, cada: .1 });
  }
  /** un arquero golpea la portería o un banderín: el cuerpo suena seco y el metal, apagado, porque el propio cuerpo lo frena. f: rapidez (m/s) */
  choca(k, n, f, p) {
    const x = cl(f / 6); this.en('cuerpo', p, { v: .3 + .6 * x, tono: .86, cada: .15 }); if (n === 'poste' || n === 'travesano') this.en(n === 'travesano' ? n : p[0] < 0 ? 'poste_izq' : 'poste_der', p, { v: .10 + .26 * x, tono: .9, opaco: 1500, cada: .3 }); this.esfuerzo(k, .1 * x);
  }
  // ---------- arquero ----------
  /** se queda con el balón. Se llama antes de `grab`, cuando todavía se sabe con qué manos lo tomó */
  atrapa(k, b) {
    const v = V.len(b.v), m = k.manos, una = m && m.n === 1 && k.toco, p = b.p; if (v < 6 || b.lastBy === null) return void this.en('toma', p, { v: .5 + v / 12, tono: .95 }); audio.aparta(.45, .3); this.esfuerzo(k, .15);
    const q = { v: cl(.4 + v / 28), tono: 1.05 - cl(v / 34) * .1 }; if (!una && k.state === 'atajada') this.en('blocaje', p, q); else this.en('guante', p, { ...q, tono: q.tono * (una ? 1.06 : 1) });
  }
  /** el tiro no entró por culpa del arquero: asombro si fue una gran atajada, decepción si no */
  parada(k, grande) { if (this.reaccion()) return; const v = this.tiroV ? cl((this.tiroV.v - 8) / 20, .35, 1) : .5; this.luego(.14, grande ? 'paradon' : 'lamento', grande ? .75 + .25 * v : k === this.j.B ? .5 + .4 * v : .35 + .35 * v, k === this.j.A); }
  /** cada tiro tiene una reacción; un palo puede reemplazarla */
  reaccion(fuerza) { const q = this.tiroV; if (!q) return false; const ya = q.reac; q.reac = true; return ya && !fuerza; }
  esfuerzo(k, x) { if (k === this.j.A) this.esf = cl(this.esf + x); }
  /** pisadas, frenadas, saltos y caídas: salen del pie que se planta y del punto exacto de cada animación */
  cuerpo(k, dt) {
    let e = this.pies.get(k); if (!e) this.pies.set(k, e = { l: true, r: true, t: 0, v: [0, 0], q: 0, st: '', clip: null, salto: true, cae: true }); e.t -= dt; e.q -= dt; const v = k.vel || [0, 0], sp = k.guion ? Math.hypot(...k.guion.v) : Math.hypot(v[0], v[1]), c = k.clip;
    if (c !== e.clip || k.state !== e.st) { if (e.st === 'atajada' && e.clip && /^(atajada_alta|punos)$/.test(e.clip.name) && !k.busy) this.en('paso', k.p, { v: 1, tono: .85 }); if (k.state === 'estirada' && e.st !== 'estirada') { e.salto = e.cae = false; this.esfuerzo(k, .3); } if (k.state === 'atajada' && c && /^(atajada_alta|punos)$/.test(c.name)) this.en('salto', k.p, { v: .6 }); if (k.pies && !e.pies) this.en('bote', k.p, { v: .22, tono: .92 }); e.clip = c; e.st = k.state; } e.pies = k.pies;
    if (k.state === 'estirada' && !e.salto && k.t >= c.desp) { e.salto = true; this.en('salto', k.p, { v: .9 }); }
    if (!e.cae && (k.state === 'estirada' && k.t >= c.cae || k.state === 'suelo')) { e.cae = true; const r = k.vd ? Math.hypot(...k.vd) : 0; this.en('caida', k.p, { v: cl(.55 + r * .09), tono: c.name.includes('alta') ? .93 : 1.04 }); if (r > 1.2) this.en('desliza', k.p, { v: cl(r / 5), en: .05 }); }
    const tumbado = k.state === 'estirada' || k.state === 'suelo'; for (const s of 'lr') { const q = k.cu.pie[s], on = !!q && q.fijo && !q.paso; if (on && !e[s] && !tumbado && e.t <= 0) { e.t = .09; this.en('paso', k.p, { v: cl(.2 + sp / 5.2), tono: 1.04 - sp * .012, vario: .07 }); } e[s] = on; }
    // botines que resbalan: frena en seco o cambia de sentido
    if (k.state === 'mover' && e.q <= 0) { const a = Math.hypot(...e.v), giro = v[0] * e.v[0] + v[1] * e.v[1]; if (a > 3 && (sp < a * .42 || giro < 0)) { e.q = .9; this.en('desliza', k.p, { v: .07 + .02 * a, tono: 1.1 }); e.v = v.slice(); } } const u = Math.min(1, dt * 7); e.v = [lerp(e.v[0], v[0], u), lerp(e.v[1], v[1], u)];
  }
  // ---------- cada fotograma ----------
  paso(dt, quienes) {
    const { G } = this, { A, B, ball, st, reto } = this.j; if (G.mudo) return; const vivo = !G.pausa && !G.repe, juego = G.mode === 'juego' || G.mode === 'gol'; if (vivo && this.pend && (this.pend.t -= dt) <= 0) { const q = this.pend; this.pend = null; this.reac(q.k, q.v, { mio: q.mio }); } if (!audio.activo) return;          // la reacción se ve aunque no haya sonido
    // público: siempre las mismas dos grabaciones; solo cambia cuánto suena cada una
    let calma = .12, t = 0; if (juego) { const c = A.carga || B.carga || A.shot && !A.shot.done || B.shot && !B.shot.done, bola = ball.free && G.live; t = bola ? .85 : c || G.prep ? .55 + .35 * Math.max(A.pw || 0, B.pw || 0) : A.has || B.has ? .25 + cl(G.hold / 10) * .3 : .12; if (this.j.final || G.gold) t += .12; if (this.j.punto) t += .14; if (G.mode === 'gol') t = .7; calma = 1; if (reto) { calma = .45; t *= .4; } } else if (G.mode === 'intro') { calma = .9; t = .35; } else if (G.mode === 'campeon' || G.mode === 'fin') { calma = .7; t = .15; }
    this.nivel = damp(this.nivel, cl(t), t > this.nivel ? 1.9 : 1.1, vivo ? dt : 0); const eco = this.j.publico ? this.j.publico.eco : 1; audio.bucle('publico', calma * eco * (.55 + .45 * this.nivel), 1, .5, [-.6, .6]); { const c = this.j.clima; audio.bucle('lluvia', c && !G.pausa ? c.agua : c ? c.agua * .6 : 0, 1, .7, [-.6, .6]); audio.bucle('viento', c ? c.aire * (c.agua ? .7 : 1) : 0, 1, .8); const q = c && c.truena(); if (q) S('trueno', { v: q.v, en: q.en, vario: .06 }); } audio.bucle('tension', this.nivel ** 1.5 * .8, 1, .25); audio.fondo(G.pausa ? .16 : G.repe ? .6 : 1);
    if (!vivo) { audio.bucle('rueda', 0, 1, .03); this.pa = null; return; }
    if (G.mode !== 'menu') for (const k of quienes) this.cuerpo(k, dt); if (!juego) { audio.bucle('rueda', 0, 1, .05); this.pa = null; return; }
    // el balón rueda: suena con lo que avanza de verdad mientras toca el césped
    const p = ball.p, a = this.pa; let h = 0; if (a && p[1] < R + .02 && a[1] < R + .03 && (ball.free || A.pies || B.pies)) h = Math.hypot(p[0] - a[0], p[2] - a[2]) / Math.max(dt, .004); if (h > 50) h = 0; audio.bucle('rueda', h < .3 ? 0 : cl(h / 13, .08, 1) * this.sitio(p).d, Math.round((.75 + cl(h / 24) * .5) * 20) / 20, .05); this.pa = p.slice();
    const q = this.tiroV; if (q && ball.free && a) {
      // pasa cerca del arquero: el silbido empieza un poco antes, para que el máximo coincida con el cruce
      const k = q.k === A ? B : A, v = ball.v, s = Math.abs(v[2]), falta = (k.p[2] - p[2]) / (v[2] || 1e-6); if (!q.pasa && s > 9 && falta > 0 && falta < .16) { q.pasa = true; const x = p[0] + v[0] * falta - k.p[0], y = p[1] + v[1] * falta - 1, l = Math.hypot(x, y); if (l < 2.4) this.en('pasa', k.p, { v: cl(s / 30, .3, 1) * cl(1.5 - l * .45), tono: .85 + s * .01 }); }
      // cruza la línea de fondo sin entrar: se va fuera
      const L = st.linea, z = Math.abs(p[2]); if (!q.linea && z > L && Math.abs(a[2]) <= L) { q.linea = true; const { X, Y } = st.arco, dx = Math.max(0, Math.abs(p[0]) - X), dy = Math.max(0, p[1] - Y), fuera = Math.hypot(dx, dy); if (fuera > .02 && G.mode === 'juego') { this.en('pasa', p, { v: cl(V.len(v) / 34, .15, .8), tono: .8 }); if (p[1] < .4) this.en('roce', p, { v: .6, tono: .85, en: .12 }); if (!this.reaccion()) this.luego(.1, fuera < 1.1 ? 'uy' : 'lamento', fuera < 1.1 ? .6 : .35, (q.k === A) === fuera < 1.1); } } }
    // respiración del jugador: solo después de esforzarse
    const run = Math.hypot(...(A.vel || [0, 0])); this.esf = cl(this.esf + dt * (run * .014 + (ball.free && G.live ? .05 : 0) - .075) + (A.gasto ? (1 - A.energia) * .02 * dt : 0)); this.sigResp -= dt; if (this.esf > .32 && this.sigResp <= 0 && A.state !== 'estirada') { S('respira', { v: .35 + .65 * this.esf, tono: .97 + .08 * this.esf, vario: .04 }); this.sigResp = lerp(2.5, 1.25, this.esf); }
  }
  // ---------- partido ----------
  /** presentación. `entra`: es el primer partido de un torneo · `final`: la final */
  presenta(entra, final) { this.limpia(); S(entra || final ? 'torneo' : 'presenta', {}); }
  comienza(reto) { this.pend = null; S('silbato', { v: reto ? .6 : 1, eco: .35 }); if (!reto) this.reac('gol_rival', .5); }
  gol(mio) { this.pend = null; if (this.tiroV) this.tiroV.reac = true; this.reac(mio ? 'gol' : 'gol_rival', 1, { apaga: .15, mio }); S('silbato_corto', { en: .5, eco: .3 }); this.esfuerzo(this.j.A, .1); }
  /** acierto en un desafío o en el entrenamiento */
  acierto() { this.pend = null; if (this.tiroV) this.tiroV.reac = true; this.reac('gol', .7); S('ui_entra', { en: .12, tono: 1.2 }); }
  final() { this.pend = null; this.tFin = audio.t; S('silbato_final', { eco: .35 }); }
  resultado(gano, premio) { const en = Math.max(0, 2.1 - (audio.t - (this.tFin ?? -9))); S(gano ? 'victoria' : 'derrota', { en }); this.reac(gano ? 'gol' : 'lamento', gano ? .6 : .7, { mio: gano }); if (premio && premio.nivel > premio.antes) S('nivel', { en: en + 2.3 }); }          // la música espera a que termine el silbato
  finReto(record) { S('silbato_corto', { eco: .3 }); S(record ? 'victoria' : 'ui_entra', { en: .35, v: record ? .8 : 1 }); if (record) this.reac('gol', .5); }
  /** ganar un torneo no suena como ganar un partido: fanfarria propia y el estadio entero */
  /** final de un partido decisivo: responde el público que ya está en el campo */
  celebra(gano, copa) { this.reac(copa && gano ? 'campeon_publico' : gano ? 'gol' : 'gol_rival', gano ? 1 : .8, { mio: gano }); }
  campeon() { this.limpia(); S('campeon', {}); this.reac('campeon_publico', 1); }
  desbloqueo(premio) { if (premio && premio.abre !== null) S('desbloqueo', { en: .25 }); else if (premio && premio.nivel > premio.antes) S('nivel', { en: .25 }); }
  pausa(p) { if (this.enPausa === p) return; this.enPausa = p; S(p ? 'pausa' : 'ui_entra', { tono: p ? 1 : 1.1 }); }
  // ---------- menús ----------
  menus() {
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (!b || b.disabled || b.closest('.bot,#atq') || ['miOk', 'reOk', 'sigue', 'bPausa', 'son'].includes(b.id) || b.dataset.sonido) return;          // estos ya tienen su propio sonido
      S(b.classList.contains('atras') || b.id === 'pzSal' ? 'ui_vuelve' : b.getAttribute('role') === 'radio' || b.matches('.para,.cita,#rvS button') ? 'ui_elige' : b.dataset.va ? 'ui_entra' : 'ui_toca', { vario: .015, cada: .05 }); }, true);
  }
}
