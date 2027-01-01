// Física del cuerpo: inercia entre animaciones, pies que se plantan y pisan, peso, centro de gravedad y caídas. Todo se calcula con el tiempo real entre fotogramas.
import { V, Q, clamp, lerp, damp, smooth } from './mates.js';
import { perp } from './anatomia.js';
const EJE_Y = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], vuelta = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
const rumbo = D => { const f = Q.rot(D, [0, 0, 1]), u = Q.rot(D, [0, 1, 0]); return Math.abs(f[1]) < .9 ? Math.atan2(f[0], f[2]) : Math.atan2(-Math.sign(f[1]) * u[0], -Math.sign(f[1]) * u[2]); };          // hacia dónde apunta un pie, también de puntillas
export class Cuerpo {
  constructor(n) { this.n = n; this.o = new Float32Array(n * 10); this.reinicia(); }
  reinicia() { this.t = 9; this.T = 0; this.dp = [0, 0, 0]; this.vp = [0, 0, 0]; this.pie = { l: null, r: null }; this.y = this.vy = 0; this.acc = [0, 0]; this.vAnt = null; this.cad = 0; this.cg = [0, 0]; this.alto = null; this.aire = 0; this.vCaida = 0; this.ojo = null; this.baja = this.vBaja = 0; this.lat = this.vLat = 0; this.cayo = true; this.cab = null; }
  // ---------- inercia ----------
  /** Cambio de animación: la nueva empieza ya, y lo que faltaba para llegar a ella se consume como lo haría un cuerpo con masa, partiendo de la velocidad que traía cada hueso.
      `previa`: la animación nueva un fotograma antes (si se mueve ya al empezar, solo se corrige la diferencia) · `vp`: velocidad de la cadera que sobra, en sus propios ejes */
  empalma(ult, ant, dt, nueva, T, previa, dtN, vp) {
    const o = this.o, A = ult.q, B = ant.q, C = nueva.q; this.une = true; this.t = 0; this.T = T; this.dp = V.sub(ult.p, nueva.p); this.vp = vp || [0, 0, 0]; const Bn = previa && previa.q;
    for (let i = 0; i < this.n; i++) {
      const k = i * 4, a = [A[k], A[k + 1], A[k + 2], A[k + 3]], q = Q.mul(a, [-C[k], -C[k + 1], -C[k + 2], C[k + 3]]), s = q[3] < 0 ? -1 : 1, l = Math.hypot(q[0], q[1], q[2]), x0 = 2 * Math.atan2(l, q[3] * s), e = l > 1e-5 ? [q[0] * s / l, q[1] * s / l, q[2] * s / l] : [0, 1, 0], w = Q.mul(a, [-B[k], -B[k + 1], -B[k + 2], B[k + 3]]), z = w[3] < 0 ? -2 : 2; let v1 = 0; if (Bn) { const n = Q.mul([C[k], C[k + 1], C[k + 2], C[k + 3]], [-Bn[k], -Bn[k + 1], -Bn[k + 2], Bn[k + 3]]); v1 = (n[0] * e[0] + n[1] * e[1] + n[2] * e[2]) * (n[3] < 0 ? -2 : 2) / dtN; } const v0 = clamp((w[0] * e[0] + w[1] * e[1] + w[2] * e[2]) * z / Math.max(dt, .004) - v1, -22, 5);
      const t1 = v0 < 0 ? Math.min(T, -5 * x0 / v0) : T, m = i * 10; if (x0 < 1e-3 || t1 < 1e-3) { o[m + 3] = 0; o[m + 9] = 0; continue; }
      const a0 = Math.max(0, (-8 * v0 * t1 - 20 * x0) / (t1 * t1)), t2 = t1 * t1, t3 = t2 * t1; o[m] = e[0]; o[m + 1] = e[1]; o[m + 2] = e[2]; o[m + 3] = x0; o[m + 4] = v0; o[m + 5] = a0;
      o[m + 6] = -(a0 * t2 + 6 * v0 * t1 + 12 * x0) / (2 * t3 * t2); o[m + 7] = (3 * a0 * t2 + 16 * v0 * t1 + 30 * x0) / (2 * t2 * t2); o[m + 8] = -(3 * a0 * t2 + 12 * v0 * t1 + 20 * x0) / (2 * t3); o[m + 9] = t1;
    }
  }
  /** pose <- lo que queda del cambio + pose */
  inercia(pose, dt) {
    if (this.t >= this.T) return; const t = this.t += dt, o = this.o, P = pose.q; if (t >= this.T) return;
    for (let i = 0; i < this.n; i++) { const m = i * 10, t1 = o[m + 9]; if (t >= t1) continue; const x = o[m + 3] + t * (o[m + 4] + t * (o[m + 5] / 2 + t * (o[m + 8] + t * (o[m + 7] + t * o[m + 6])))); if (Math.abs(x) < 1e-4) continue; const k = i * 4, q = Q.mul(Q.axis([o[m], o[m + 1], o[m + 2]], x), [P[k], P[k + 1], P[k + 2], P[k + 3]]); P[k] = q[0]; P[k + 1] = q[1]; P[k + 2] = q[2]; P[k + 3] = q[3]; }
    const u = t / this.T, w = 1 - u * u * u * (10 - 15 * u + 6 * u * u), z = t * (1 - u * u * (6 - 8 * u + 3 * u * u)); pose.p = V.mad(V.mad(pose.p, this.dp, w), this.vp, z);
  }
  // ---------- tronco ----------
  /** Inclinación por la aceleración (se echa hacia donde arranca y se sienta al frenar), caída del peso y equilibrio sobre los pies. `libre`: el gesto manda (en el aire o tumbado) */
  tronco(k, dt, libre, marcha) {
    const r = k.rig, v = k.vel, a = this.vAnt ? [(v[0] - this.vAnt[0]) / dt, (v[1] - this.vAnt[1]) / dt] : [0, 0]; this.vAnt = v.slice(); for (let i = 0; i < 2; i++) this.acc[i] = damp(this.acc[i], libre ? 0 : clamp(a[i], -26, 26), 13, dt);
    const m = Math.hypot(...this.acc), sp = Math.hypot(...v), frena = sp > .1 ? Math.max(0, -(this.acc[0] * v[0] + this.acc[1] * v[1]) / sp) : m * .3, th = Math.min(.24, m * .0125);
    if (th > .004) { const d = [this.acc[0] / m, 0, this.acc[1] / m], ax = V.cross([0, 1, 0], d); r.turn('pelvis', Q.axis(ax, th)); r.turn('spine_02', Q.axis(ax, -th * .45)); r.mueve(V.mul(d, th * .30)); }
    // muelle vertical: el peso baja al frenar y al caer, y las piernas lo devuelven
    const meta = -Math.min(.075, frena * .0036), w = 15, h = Math.min(dt, .034); this.vy += (w * w * (meta - this.y) - 1.5 * w * this.vy) * h; this.y = clamp(this.y + this.vy * h, -.16, .03); if (libre) { this.y = damp(this.y, 0, 14, dt); this.vy = damp(this.vy, 0, 14, dt); } if (Math.abs(this.y) > 1e-4) r.mueve([0, this.y, 0]);
    // centro de gravedad entre los dos apoyos cuando está parado
    const L = this.pie.l, R = this.pie.r; let c = [0, 0]; if (!libre && !marcha && L && R && L.fijo && R.fijo) { const P = r.X[r.ix.pelvis], z = r.an.pl.bola[2] * .55, f = [Math.sin(k.yaw) * z, Math.cos(k.yaw) * z]; c = [clamp((L.p[0] + R.p[0]) / 2 - f[0] - P[0], -.07, .07) * .7, clamp((L.p[2] + R.p[2]) / 2 - f[1] - P[2], -.07, .07) * .7]; }
    for (let i = 0; i < 2; i++) this.cg[i] = damp(this.cg[i], c[i], 7, dt); if (Math.hypot(...this.cg) > .001) r.mueve([this.cg[0], 0, this.cg[1]]);
  }
  /** el golpe contra el césped: el tronco se frena y la cabeza sigue un instante, y los músculos la devuelven. `v`: rapidez de la caída (m/s) */
  aterriza(r, dt, tumbado, v) {
    if (tumbado && !this.cayo) this.vLat += Math.min(2.6, .9 + v * .4); this.cayo = tumbado; const h = Math.min(dt, .03); this.vLat += (-260 * this.lat - 17 * this.vLat) * h; this.lat += this.vLat * h; if (Math.abs(this.lat) + Math.abs(this.vLat) * .05 < .002) return;
    const X = r.X, ix = r.ix, a = X[ix.neck_01], b = X[ix.head], u = V.norm(V.sub(b, X[ix.spine_02])), e = V.cross(u, [0, -1, 0]), n = V.len(e); if (n < .2) return; const libre = smooth(.13, .24, V.add(b, Q.rot(r.D('head'), [0, .09, .01]))[1]), x = this.lat > 0 ? this.lat * libre : this.lat; r.turn('spine_02', Q.axis(V.mul(e, 1 / n), x * .4)); r.turn('neck_01', Q.axis(V.mul(e, 1 / n), x * .9));
  }
  /** nada del tronco ni de la cabeza queda por debajo del césped */
  posa(r) { const X = r.X, ix = r.ix; let y = 0; for (const [n, h] of [['pelvis', .115], ['spine_02', .115], ['spine_03', .115], ['neck_01', .085], ['upperarm_l', .062], ['upperarm_r', .062]]) y = Math.max(y, h - X[ix[n]][1]); y = Math.max(y, .098 - V.add(X[ix.head], Q.rot(r.D('head'), [0, .09, .01]))[1]); if (y > 0) r.mueve([0, y, 0]); this.tope = y; }
  // ---------- pies ----------
  /** Un pie apoyado se queda clavado en el césped mientras el cuerpo se mueve. Cuando la postura lo pide, da un paso: se levanta, viaja y vuelve a plantarse.
      ap: { l, r } apoyo según la animación · lim: cuánto se tolera antes de pisar de nuevo · zanc: ajuste de la zancada { k, giro, c } */
  pies(rig, dt, ap, { lim = .10, zanc = null, suelto = false, base = null, golpe = null, tumbado = false } = {}) {
    const an = rig.an, ix = rig.ix, T = {}, llega = {};
    for (const s of 'lr') { // dónde quiere el pie la animación
      const D = rig.D('foot_' + s), a = an['p' + s]; let b = rig.X[ix['ball_' + s]].slice(); if (zanc) { const c = zanc.c[s], e = [b[0] - c[0], b[2] - c[1]], z = zanc.k * 1, x = Math.cos(zanc.giro), y = Math.sin(zanc.giro), n = [zanc.eje[0], zanc.eje[1]], t = e[0] * n[0] + e[1] * n[1], q = [e[0] + n[0] * t * (z - 1), e[1] + n[1] * t * (z - 1)]; b = [c[0] + q[0] * x + q[1] * y, b[1], c[1] - q[0] * y + q[1] * x]; }
      T[s] = { D, b, y: rumbo(D), pole: rig.rodilla(s), a }; }
    for (const s of 'lr') {
      const q = T[s], o = this.pie[s === 'l' ? 'r' : 'l']; let e = this.pie[s]; if (!e) e = this.pie[s] = { fijo: false, paso: null, p: q.b.slice(), y: q.y, off: [0, 0, 0], oy: 0, h: 0 }; const c = ap[s] > .5 && !suelto && q.b[1] < .17;          // un pie que todavía viene por el aire no puede estar apoyado
      if (base && e.fijo) { e.p[0] += base[0]; e.p[2] += base[1]; }
      const d = [e.p[0] - q.b[0], e.p[2] - q.b[2]], dist = Math.hypot(d[0], d[1]), dy = vuelta(e.y - q.y); let P, Y, alza = 0;
      if (e.fijo && (!c || dist > .52)) { e.fijo = false; e.off = [d[0], clamp((e.yp ?? q.b[1]) - q.b[1], -.25, .25), d[1]]; e.oy = dy; e.t = 0; }
      if (this.une && !e.fijo && e.pp && e.dv) { const x = [e.pp[0] + e.dv[0] - q.b[0], e.pp[2] + e.dv[2] - q.b[2]]; if (Math.hypot(...x) < .5) { e.off = [x[0], clamp((e.yp ?? q.b[1]) - q.b[1], -.25, .25), x[1]]; e.oy = vuelta((e.ya ?? q.y) - q.y); } }          // el gesto nuevo recoge el pie donde iba por el aire
      if (e.fijo && !e.paso && (dist > lim || Math.abs(dy) > .5) && !(o && o.paso && dist < lim * 2.2)) e.paso = { t: 0, T: clamp(.15 + dist * .32, .17, .30), p: e.p.slice(), y: e.y, h: clamp(.028 + dist * .16, .035, .085) };
      if (e.fijo && e.paso) { const g = e.paso; g.t += dt; const u = Math.min(1, g.t / g.T), w = u * u * (3 - 2 * u); P = [lerp(g.p[0], q.b[0], w), q.b[1], lerp(g.p[2], q.b[2], w)]; Y = g.y + vuelta(q.y - g.y) * w; alza = g.h * Math.sin(Math.PI * u) * (1 - .25 * u); if (u >= 1) { e.paso = null; e.p = P.slice(); e.y = Y; } else { e.p = P.slice(); e.y = Y; } }
      else if (e.fijo) { P = [e.p[0], q.b[1], e.p[2]]; Y = e.y; }
      else { e.t = (e.t || 0) + dt; const w = Math.exp(-dt * (golpe === s ? 22 : 13)); e.off = V.mul(e.off, w); e.oy *= w; const m = Math.hypot(e.off[0], e.off[2]); P = [q.b[0] + e.off[0], q.b[1] + e.off[1], q.b[2] + e.off[2]]; Y = q.y + e.oy; if (!suelto && golpe !== s) alza = Math.min(.05, m * .22);
        if (c && m < .30) { e.fijo = true; e.paso = null; e.p = P.slice(); e.y = Y; } }
      const v = e.pp && !e.fijo && !suelto && golpe !== s ? Math.hypot(P[0] - e.pp[0], P[2] - e.pp[2]) / dt : 0; e.dv = e.pp ? V.sub(P, e.pp) : null; e.ya = Y; e.pp = P.slice(); e.libra = damp(e.libra || 0, v < 14 ? clamp(v * .016 - .012, 0, .055) : 0, 24, dt); if (!e.fijo && P[1] < e.libra + .0088) P[1] = e.libra + .0088;          // el pie que avanza pasa por encima del césped, tanto más alto cuanto más rápido
      q.P = P; q.D = Q.mul(EJE_Y(vuelta(Y - q.y)), q.D); q.alza = alza; q.on = e.fijo && !e.paso; q.min = e.yp === undefined ? 0 : e.yp - 4.5 * dt;
    }
    this.une = false;
    // tumbado, la pierna que quedó en alto cae por su peso y descansa en el césped o sobre la otra
    { const [B, A] = T.l.P[1] < T.r.P[1] ? [T.l, T.r] : [T.r, T.l], cruz = .10 * smooth(.32, .14, Math.hypot(A.P[0] - B.P[0], A.P[2] - B.P[2])); for (const s of 'lr') { const e = this.pie[s], q = T[s]; e.vp = tumbado ? Math.min(3.2, (e.vp || 0) + 9 * dt) : 0; e.peso = tumbado ? Math.min(1, (e.peso || 0) + e.vp * dt * 1.6) : damp(e.peso || 0, 0, 7, dt); if (e.peso > .002 && !golpe) { const y = .085 + (q === A ? cruz : 0), w = e.peso * e.peso * (3 - 2 * e.peso); if (q.P[1] > y) q.P[1] = lerp(q.P[1], y, w * .88); } } }
    // las piernas no se cruzan: el pie que pasa rodea al que está plantado
    { const L = T.l, R = T.r, u = Q.rot(rig.D('pelvis'), [1, 0, 0]), h = Math.hypot(u[0], u[2]), A = { l: [0, 0], r: [0, 0] };
      if (!golpe && h > .6) { const x = [u[0] / h, u[2] / h], sx = (L.P[0] - R.P[0]) * x[0] + (L.P[2] - R.P[2]) * x[1], sz = Math.abs(-(L.P[0] - R.P[0]) * x[1] + (L.P[2] - R.P[2]) * x[0]), a = smooth(.30, .14, sz), f = .125 * a - sx, g = f > 0 ? f * smooth(.40, .24, f) * smooth(.6, .75, h) * smooth(0, .3, a) : 0, w = L.on === R.on ? [.5, .5] : L.on ? [0, 1] : [1, 0]; A.l = [x[0] * g * w[0], x[1] * g * w[0]]; A.r = [-x[0] * g * w[1], -x[1] * g * w[1]]; }
      for (const s of 'lr') { const e = this.pie[s], k = e.sep || (e.sep = [0, 0]), q = T[s]; if (q.on) { for (const i of [0, 1]) { const m = k[i] + A[s][i] * (1 - Math.exp(-20 * dt)); q.P[i * 2] += m; e.p[i * 2] += m; k[i] = 0; } continue; } for (const i of [0, 1]) { k[i] = damp(k[i], A[s][i], 20, dt); q.P[i * 2] += k[i]; } } }          // el rodeo entra y sale poco a poco: ningún pie cambia de sitio de un fotograma a otro, y el que pisa se queda donde pisó
    // si una pierna plantada no llega, primero sube el talón y después baja la cadera
    let falta = 0; for (const s of 'lr') { const q = T[s], a = q.a, max = (a.l1 + a.l2) * .994; this.suela(q, a); if (!q.on) continue; for (let i = 0; i < 4; i++) { const F = this.tobillo(q, a), H = rig.X[ix['thigh_' + s]]; if (V.dist(F, H) <= max) break; const x = Q.rot(EJE_Y(rumbo(q.D)), [1, 0, 0]); if (Q.rot(q.D, [0, 0, 1])[1] < -.62) break; q.D = Q.mul(Q.axis(x, .16), q.D); this.suela(q, a); }
      const F = this.tobillo(q, a), H = rig.X[ix['thigh_' + s]], z = Math.hypot(F[0] - H[0], F[2] - H[2]), n = z < max * .92 ? H[1] - F[1] - Math.sqrt(max * max - z * z) : 0; falta = Math.max(falta, Math.min(n, .14)); }
    if (falta > this.baja) { this.vBaja = Math.min((this.vBaja || 0) + 22 * dt, 1.5, 14 * (falta - this.baja) + .1); this.baja = Math.min(falta, this.baja + this.vBaja * dt); } else { this.vBaja = 0; this.baja = damp(this.baja, falta, suelto ? 13 : 9, dt); }          /* la cadera tiene peso: baja cogiendo velocidad, no de un tirón */ if (this.baja > .0005) rig.mueve([0, -(suelto ? Math.min(this.baja, Math.max(0, rig.X[ix.pelvis][1] - .30)) : this.baja), 0]);          // al despegar, la cadera sube seguida: no salta lo que había bajado
    for (const s of 'lr') { const q = T[s], a = q.a, g0 = an.G0[ix['foot_' + s]]; const pr = V.norm(Q.rot(EJE_Y(rumbo(q.D)), [0, 0, 1])), pole = suelto ? q.pole : V.lerp(V.norm(q.pole), pr, .35); rig.pierna(s, this.tobillo(q, a), pole, Q.mul(q.D, g0)); const D = rig.D('foot_' + s); if (Math.abs(D[0] * q.D[0] + D[1] * q.D[1] + D[2] * q.D[2] + D[3] * q.D[3]) < .99995) { q.D = D; this.suela(q, a); rig.pierna(s, this.tobillo(q, a), pole, Q.mul(D, g0)); }          // el tobillo llegó a su tope: se recoloca para que la punta siga donde pisa
      this.dedos(rig, s); this.pie[s].yp = rig.X[ix['ball_' + s]][1]; }
    { const y = -Math.min(rig.X[ix.ball_l][1], rig.X[ix.ball_r][1]); if (y > (suelto ? .001 : .006)) rig.mueve([0, y, 0]); }          // la pierna ya no se dobla más: el césped empuja el cuerpo entero
  }
  tobillo(q, a) { return V.sub(q.P, Q.rot(q.D, a.bola)); }
  /** apoya la suela: ni flota ni se hunde. Mira talón, bola y punta */
  suela(q, a) { const h = V.add(V.mul(a.bola, -1), [0, -a.alto, -.045]), c = [0, -a.altoB, 0], t = [0, -a.altoB + .012, .062], y = Math.min(Q.rot(q.D, h)[1], Q.rot(q.D, c)[1], Q.rot(q.D, t)[1] + (Q.rot(q.D, [0, 0, 1])[1] < 0 ? .05 : 0)); q.P[1] = q.on ? Math.max(-y, Math.min(q.min, .3)) : Math.max(q.P[1] + q.alza, -y + q.alza * .6); }
  /** al despegar el talón, los dedos se quedan planos contra el suelo */
  dedos(rig, s) { const D = rig.D('foot_' + s), b = rig.X[rig.ix['ball_' + s]], f = Q.rot(D, [0, 0, 1]), w = smooth(.10, .045, b[1]), p = -Math.asin(clamp(f[1], -1, 1)); const g = p > 0 ? clamp(p, 0, .85) * w : 0; rig.pon('ball_' + s, Q.mul(Q.mul(D, Q.axis([1, 0, 0], -g)), rig.an.G0[rig.ix['ball_' + s]])); }
  // ---------- mirada ----------
  /** los ojos siguen el balón con la rapidez de una cabeza, no de golpe */
  mira(rig, P, w, dt) { const d = V.norm(V.sub(P, V.add(rig.X[rig.ix.head], [0, .1, 0]))); this.ojo = this.ojo ? V.norm(V.lerp(this.ojo, d, 1 - Math.exp(-13 * dt))) : d; this.wo = damp(this.wo ?? w, w, 8, dt); if (this.wo > .004) rig.look(this.ojo, this.wo);
    const T = rig.D('spine_03'), i = rig.ix.head, R = Q.mul(Q.conj(T), rig.D('head')), a = this.cab, u = a ? 2 * Math.acos(clamp(Math.abs(Q.mul(Q.conj(a), R)[3]), 0, 1)) : 0, m = 13 * dt; this.cab = u > m ? Q.nlerp(a, R, m / u) : R; if (u > m) rig.pon('head', Q.mul(Q.mul(T, this.cab), rig.an.G0[i])); }          // un cuello tampoco da un latigazo cuando el balón cruza de lado
}
export { vuelta, rumbo };
