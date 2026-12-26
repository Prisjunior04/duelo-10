// Arquero: movimiento, estados, atajadas por contacto físico real, IK hacia el balón y disparos.
import { V, Q, clamp, lerp, damp, smooth, rnd, gauss } from './mates.js';
import { Rig, Pose, sample, blend, suma } from './anim.js';
import { R, G, TIROS, golpea, calcula } from './fisica.js';
const norm4 = q => { const l = Math.hypot(...q) || 1; return q.map(x => x / l); };
/** cuánto pesa cada variante del golpeo según el punto [x, y] del balón que se toca */
const PESOS = ([x, y]) => ({ int: Math.max(0, x), ext: Math.max(0, -x), abajo: Math.max(0, -y), arriba: Math.max(0, y) });
/** dónde queda el balón cuando se lleva con los pies (x = izquierda, z = adelante) */
const AL_PIE = [-.09, R, .52];
const REF = { paso: 2.4, trote: 3.0, atras: 2.4 };
export class Arquero {
  constructor(id, model, clips, side, st) {
    this.id = id; this.model = model; this.C = clips; this.side = side; this.st = st;      // side: +1 = defiende z positivo (jugador), -1 = rival
    this.fuerza = this.giro = this.agil = 1; this.rig = new Rig(model.skin); this.out = new Pose(this.rig.n); this.tmp = new Pose(this.rig.n); this.mix = new Pose(this.rig.n); this.old = new Pose(this.rig.n); this.hold = new Pose(this.rig.n); this.yaw0 = side > 0 ? Math.PI : 0; this.reset(true);
    const f = n => this.rig.ix[n]; this.bodies = [['pelvis', 'spine_03', .155], ['spine_03', 'neck_01', .16], ['neck_01', 'head', .09], ['thigh_l', 'calf_l', .085], ['thigh_r', 'calf_r', .085], ['calf_l', 'foot_l', .06], ['calf_r', 'foot_r', .06], ['foot_l', 'ball_l', .05], ['foot_r', 'ball_r', .05], ['upperarm_l', 'lowerarm_l', .055], ['upperarm_r', 'lowerarm_r', .055], ['lowerarm_l', 'hand_l', .05], ['lowerarm_r', 'hand_r', .05]].map(([a, b, r]) => ({ a: f(a), b: f(b), r, pa: [0, 0, 0], pb: [0, 0, 0], va: [0, 0, 0], vb: [0, 0, 0] })); this.hands = { l: { p: [0, 0, 0], v: [0, 0, 0] }, r: { p: [0, 0, 0], v: [0, 0, 0] } };
  }
  /** cambia de arquero: mismo esqueleto y animaciones, otro cuerpo y uniforme */
  viste(model) { if (this.model === model) return; this.model = model; this.rig = new Rig(model.skin); this.first = true; }
  // ---------- escenas (menú, presentación y trofeo) ----------
  /** interpreta un clip fuera del partido. v: velocidad en el suelo; luego: clip que sigue al terminar; mira: punto al que mira; copa: lleva el trofeo en las manos */
  actua(clip, { yaw = this.yaw, v = [0, 0], fade = .35, luego = null, mira = null, copa = false } = {}) { const g = this.guion; if (g && g.clip === clip) { Object.assign(g, { yaw, v, luego, mira, copa }); return; } this.old.copy(this.out); this.fade = fade ? 0 : 1; this.fadeT = fade || 1; this.clip = null; this.state = 'escena'; this.guion = { clip, yaw, v, luego, mira, copa, t: 0 }; }
  escena(dt) {
    const g = this.guion, c = this.C[g.clip]; g.t += dt; if (g.luego && g.t >= c.dur - .02) { this.actua(g.luego, { ...g, luego: null, fade: .4 }); return this.escena(0); }
    this.p[0] += g.v[0] * dt; this.p[2] += g.v[1] * dt; let d = ((g.yaw - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yaw += clamp(d, -4 * dt, 4 * dt); sample(c, g.t, this.mix); this.fade = Math.min(1, this.fade + dt / this.fadeT); this.out.copy(this.mix);
    if (this.fade < 1) { const f = this.fade * this.fade * (3 - 2 * this.fade); this.tmp.copy(this.old); blend(this.tmp, this.mix, f); this.out.copy(this.tmp); } this.rig.pose.copy(this.out); this.rig.fk(this.p, this.yaw); if (g.mira) this.rig.look(g.mira, .6);
    if (g.copa) { // el trofeo va entre las palmas y las manos se cierran en las asas
      const a = this.rig.palmPos('l'), b = this.rig.palmPos('r'), x = V.norm(V.sub(a, b)), z = V.norm(V.cross(x, [0, 1, 0])), y = V.cross(z, x), m = V.lerp(a, b, .5), o = V.mad(m, y, -.255), H = s => V.mad(V.mad(o, y, .255), x, s * .176); this.rig.reach('l', H(1), V.mul(x, -1), 1); this.rig.reach('r', H(-1), x, 1); this.copa = { o, x, y, z }; }
    this.lp = this.rig.palmPos('l'); this.rp = this.rig.palmPos('r'); this.track(Math.max(dt, .004));
  }
  reset(hard) { this.guion = null; if (hard) { this.p = [0, 0, this.side * (this.st.linea - .7)]; this.vel = [0, 0]; this.yaw = this.yaw0; this.ph = 0; } this.state = 'mover'; this.clip = null; this.t = 0; this.rate = 1; this.fade = 1; this.fadeT = 1; this.move = [0, 0]; this.has = false; this.ik = { l: 0, r: 0 }; this.holdW = 0; this.lastRoot = [0, 0]; this.rootK = 1; this.cool = 0; this.tried = 0; this.shot = null; this.carga = null; this.puesto = null; this.pies = false; this.toque = null; this.vr = 0; this.incl = 0; this.pw = 0; this.first = true; this.reactAt = 0; this.skill = this.skill || 1; }
  play(name, { fade = .12, rate = 1, state = name, rootK = 1, from = 0 } = {}) { this.old.copy(this.out); this.clip = this.C[name]; this.t = from; this.rate = rate; this.fade = 0; this.fadeT = fade; this.state = state; this.rootK = rootK; sample(this.clip, from, this.tmp); this.lastRoot = this.tmp.r.slice(); }
  toMove(f = .2) { this.old.copy(this.out); this.clip = null; this.state = 'mover'; this.fade = 0; this.fadeT = f; }
  get busy() { return this.state !== 'mover'; }
  get diving() { return this.state === 'estirada' || this.state === 'suelo' || this.state === 'levantarse'; }
  L(x) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [x[0] * c + x[2] * s, x[1], -x[0] * s + x[2] * c]; }        // local -> mundo
  wd(x) { return V.add(this.p, this.L(x)); }
  // ---------- defensa ----------
  /** qué hará el balón al llegar a mi plano */
  read(ball, path) { const s = this.side, pz = this.p[2] - s * .32; let best = null; for (const q of path) { if ((q[3] - pz) * s >= 0) { best = { t: q[0], x: q[1], y: q[2] }; break; } } return best; }
  dive(dir, info, high) {
    if (this.busy || this.has) return false; const wL = dir * this.side > 0 ? 'izq' : 'der';       // dir en x del mundo; la izquierda del jugador es -x
    const side = dir * (this.side > 0 ? -1 : 1) > 0 ? 'izq' : 'der'; let y = info ? info.y : .8, dx = info ? (info.x - this.p[0]) * dir : 1.9; if (high !== undefined) y = high ? 1.6 : .3; const n = (y > .92 ? 'estirada_alta_' : 'estirada_baja_') + side, c = this.C[n], hx = Math.abs(c.m.hx - c.m.root[0]), rx = Math.abs(c.m.root[0]);
    const k = info && dx > .2 ? clamp((dx - hx) / rx, .30, 1.50) : 1, rate = info && info.t < 1.1 ? clamp(c.pico / Math.max(info.t, .05), .85, 1.55) : 1.12; this.play(n, { fade: .09, rate, state: 'estirada', rootK: k }); this.diveDir = dir; this.tried = 0; return true;
  }
  /** atajada de pie elegida según la altura y el lado reales del balón */
  save(info, slow) { const dx = (info.x - this.p[0]) * (this.side > 0 ? -1 : 1), y = info.y; let n; if (y < .62) n = 'atajada_baja'; else if (y > 1.72) n = 'atajada_alta'; else if (Math.abs(dx) < .42) n = 'atajada_pecho'; else n = 'desvio_' + (dx > 0 ? 'izq' : 'der'); const c = this.C[n]; this.play(n, { fade: .08, rate: slow ? 1.15 : clamp(c.pico / Math.max(info.t, .06), .8, 1.7), state: 'atajada' }); this.tried = 0; }
  auto(ball, path) {
    if (this.busy || this.has || !ball.free || this.cool > 0) return; const d = V.sub(ball.p, this.p), dist = Math.hypot(d[0], d[2]), sp = V.len(ball.v);
    if (sp < 4.5 && dist < .85 && ball.p[1] < 1.3) { this.save({ x: ball.p[0], y: ball.p[1], t: .2 }, true); return; }
    const i = this.read(ball, path); if (!i || i.t > .5 || i.t < .02) return; const ax = Math.abs(i.x - this.p[0]); if (ax > (i.y > 1.72 ? .7 : 1.12) || i.y > 2.62) return; const need = i.y > 1.72 ? .31 : i.y < .62 ? .25 : .21; if (i.t <= need * 1.05) this.save(i);
  }
  /** balón suelto al alcance: lento, o cualquier saque de banda. `vivo`: hay un tiro en juego y solo cuenta si ya casi está parado */
  alcanza(ball, vivo) {
    if (!ball.free || this.has || this.shot || this.cool > 0 || !['mover', 'atajada', 'levantarse'].includes(this.state)) return false; const saque = ball.lastBy === null, sp = V.len(ball.v), y = ball.p[1];
    return Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]) < (saque ? .8 : .9) && y < (saque ? 1.9 : 1.3) && (saque || sp < (vivo ? 4.5 : 7));
  }
  /** lo recoge en cuanto el gesto de agacharse llega abajo: las manos no tienen que acertar justo encima del balón */
  recoge(dt, ball, vivo) {
    if (!this.alcanza(ball, vivo)) { this.cerca = 0; return false; } this.cerca = (this.cerca || 0) + dt; if (this.state === 'mover' && ball.p[1] < .62) this.save({ x: ball.p[0], y: ball.p[1], t: .2 }, true);
    return this.cerca > (ball.p[1] < .62 ? .2 : .06);
  }
  /** adónde correr para encontrarse con un balón que rueda */
  cruce(ball) { const t = Math.min(.8, Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]) / 5), f = t * (1 - .1 * t); return [ball.p[0] + ball.v[0] * f, 0, ball.p[2] + ball.v[2] * f]; }
  // ---------- ataque ----------
  /** empieza la preparación y se queda en la pose de carga hasta que se suelta el tiro. Con el balón a los pies ya está colocado: solo retrocede */
  startCharge(kind, ball) {
    const T = TIROS[kind], c = this.C[T.clip], pie = kind === 'suelo' && this.pies; this.play(T.clip, { fade: pie ? .2 : .13, rate: pie ? 1.35 : kind === 'suelo' ? 1.55 : 1.2, state: 'carga', from: pie ? .46 : 0 }); this.carga = { kind, c }; this.pw = 0; this.puesto = null; this.toque = null; this.vr = 0; this.aimY = undefined; this.tPrep = 0;
    if (pie) { const w = [ball.p[0], R, ball.p[2]], d = V.sub(w, this.p), k = Math.cos(this.yaw), s = Math.sin(this.yaw); this.puesto = { loc: [d[0] * k - d[2] * s, 0, d[0] * s + d[2] * k], w, from: w.slice(), q: 1 }; this.apoya(c); }
  }
  /** el cuerpo se acomoda para que el empeine llegue al balón colocado, según la variante del golpe */
  apoya(c) { const m = this.footAt(c), q = this.puesto; q.meta = [m[0], 0, m[2] + .165]; }
  /** tiro de la máquina: elige un punto del arco y calcula cómo pegarle; el error propio se añade al salir */
  startShot(kind, aim, power, lado = 0) {
    if (!this.has || this.shot) return; const P = this.wd([0, kind === 'suelo' ? R : kind === 'volea' ? .5 : kind === 'raso' ? .45 : 1.7, .8]), T = [aim[0], Math.max(R, aim[1]), -this.side * this.st.linea];
    this.lanza(kind, { aim: aim.slice(), toque: calcula(kind, P, T, power, lado, this.side, this).toque, lado, power }); this.aimX = aim[0];
  }
  /** tiro del jugador: dirección, potencia y punto de contacto elegidos por separado. Nada los corrige */
  golpe(kind, dir, power, toque) { if (!this.has || this.shot) return; this.lanza(kind, { dir, power, toque }); if (!this.shot.c.contacto) this.aimY = .95 - toque[1] * 1.3; }
  lanza(kind, s) {
    const T = TIROS[kind], c = this.C[T.clip]; if (this.carga && this.carga.kind === kind && this.state === 'carga') this.rate = T.rate; else { this.play(T.clip, { fade: .13, rate: T.rate }); this.pw = s.power; this.puesto = null; this.vr = 0; this.tPrep = 0; }
    this.carga = null; this.state = 'tiro'; this.toque = s.toque; this.shot = { kind, c, key: c.contacto || c.suelta, rel: false, hit: false, ...s }; if (this.puesto) this.apoya(c);
  }
  cancelCharge() { if (this.state !== 'carga') return; this.carga = null; this.puesto = null; this.toMove(this.pies ? .42 : .22); }
  /** deja el balón en el césped delante de los pies */
  baja() { if (!this.has || this.pies || this.busy && this.state !== 'levantarse' || this.shot) return false; this.pw = 0; this.play('tiro_suelo', { fade: .12, rate: 1.5, state: 'bajar' }); return true; }
  /** lo recoge con las manos: el mismo gesto al revés */
  sube() { if (!this.has || !this.pies || this.busy || this.shot) return false; this.pw = 0; this.play('tiro_suelo', { fade: .22, rate: -1.25, state: 'subir', from: .48 }); return true; }
  /** lo que un rival puede ver de la preparación: posición, gesto, amplitud aproximada del armado y tiempo. Ni la dirección ni el punto de contacto salen de aquí; la posición es la de antes de prepararse, porque el cuerpo se acomoda según la mira */
  get visible() { const c = this.carga || this.shot && !this.shot.done && this.shot; if (!c) this.xPrep = this.p[0]; return { x: this.xPrep, tiene: this.has, pies: this.pies, gesto: c ? c.kind : null, fuerza: c ? Math.round(this.pw * 2) : 0, t: c ? this.tPrep : 0 }; }
  fire(ball, from) {
    const s = this.shot; let dir = s.dir, toque = s.toque;
    if (s.aim) { const e = (s.power > .97 ? .20 : .05 + .07 * s.power) * TIROS[s.kind].err * (this.err || 1), T = [s.aim[0] + gauss() * e * 1.7, Math.max(R, s.aim[1] + gauss() * e * 1.35), -this.side * this.st.linea]; ({ dir, toque } = calcula(s.kind, from, T, s.power, s.lado, this.side, this)); }
    else dir += clamp(gauss(), -2, 2) * .0025 * (this.err || 1);          // pulso del arquero: unos centímetros en el arco rival
    const o = golpea(s.kind, dir, s.power, toque, this.side, this); ball.shoot(from, o.v, o.w); ball.lastBy = this; ball.free = true; this.has = this.pies = false; this.puesto = null; this.cool = .5; this.tried = 0; this.onShot && this.onShot(s.kind, V.len(o.v), s.power, { P: from.slice(), v: o.v, w: o.w, toque, power: s.power });
  }
  // ---------- ciclo ----------
  update(dt, ball, path) {
    if (this.guion) return this.escena(dt);
    this.cool -= dt; const c0 = this.C, side = this.side; let look = this.has ? [this.aimX || 0, 1.1, -side * this.st.linea] : ball.p;
    if (!this.clip) {
      // locomoción: mezcla continua de espera, pasos laterales, trote y retroceso según la velocidad real
      const lejos = ball.free && V.len(ball.v) < 7 && ball.p[2] * side > 0 && Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]) > 2.2; this.vuelve = this.has && !this.shot && this.p[2] * side < this.zona - .02; if (this.vuelve) this.move = [this.move[0] * .4, side];          // con el balón se saca desde el área: si lo tomó más adelante, regresa trotando
      const sp = (this.vuelve ? 4.4 : this.has ? 2.8 : lejos ? 5.4 : 4.7) * this.agil, m = Math.hypot(this.move[0], this.move[1]), k = m > 1 ? 1 / m : 1; this.vel[0] = damp(this.vel[0], this.move[0] * k * sp, 11, dt); this.vel[1] = damp(this.vel[1], this.move[1] * k * sp, 11, dt); this.p[0] += this.vel[0] * dt; this.p[2] += this.vel[1] * dt; this.limits();
      let ty = this.yaw0; const bx = ball.p[0] - this.p[0], bz = ball.p[2] - this.p[2]; if (!this.has && ball.free) { const a = Math.atan2(bx, bz); let da = ((a - this.yaw0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const mine = ball.p[2] * side > .3 && V.len(ball.v) < 5; ty = this.yaw0 + (mine ? da : clamp(da, -.5, .5)); } else if (this.aimX !== undefined) ty = this.yawAim(.8);
      let d = ((ty - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yaw += clamp(d, -7 * dt, 7 * dt);
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), lx = this.vel[0] * cy - this.vel[1] * sy, lz = this.vel[0] * sy + this.vel[1] * cy, v = Math.hypot(lx, lz), wl = Math.abs(lx) / (Math.abs(lx) + Math.abs(lz) + 1e-5), mv = smooth(.12, .9, v), cl = lx > 0 ? c0.paso_izq : c0.paso_der, cf = lz > 0 ? c0.trote : c0.atras, T = lerp(cf.dur, cl.dur, wl);
      this.ph = (this.ph + dt / T * clamp(v / lerp(lz > 0 ? REF.trote : REF.atras, REF.paso, wl), .55, 1.9)) % 1; this.idleT = (this.idleT || rnd(0, 2)) + dt; sample(this.has && !this.pies ? c0.con_balon : c0.espera, this.idleT, this.mix); if (mv > 0) { sample(cf, this.ph * cf.dur, this.tmp); if (wl > 0) blend(this.tmp, sample(cl, this.ph * cl.dur, this.hold), wl); blend(this.mix, this.tmp, mv); }
      if (this.has && !this.pies) { sample(c0.con_balon, this.idleT, this.hold); blend(this.mix, this.hold, 1, this.rig.upper); }
    } else {
      const c = this.clip, t0 = this.t, sh = this.shot; this.t += dt * this.rate; if (sh || this.carga) this.tPrep += dt;
      if (this.state === 'bajar' && this.t >= c.suelta) { this.pies = true; if (this.t > .47) this.toMove(.26); } else if (this.state === 'subir') { if (this.t <= c.suelta && this.pies) { this.pies = false; this.holdW = .15; this.lastT = null; this.gq = null; ball.v = [0, 0, 0]; } if (this.t <= .04) this.toMove(.2); } if (this.carga) { this.hold_ = (this.hold_ || 0) + dt; if (this.t > c.carga) this.t = c.carga - .008 + .008 * Math.sin(this.hold_ * 5); }
      if (sh) for (const k of [c.suelta, c.contacto]) if (k && t0 < k && this.t > k) this.t = k;          // el fotograma del contacto se dibuja siempre, exacto
      sample(c, this.t, this.mix); const cf = this.C[c.name + '_f']; if (cf && this.pw > 0) { sample(cf, this.t, this.hold); blend(this.mix, this.hold, this.pw); } if (this.toque && c.carga && this.t > c.carga) this.varia(c, dt);          // la potencia mezcla el gesto suave con el máximo
      if ((this.carga || sh && !sh.done) && this.aimX !== undefined && this.t < (c.contacto || c.suelta) - .09) this.turnTo(this.yawAim(1), this.puesto ? 1.3 : 3.2, dt);
      const r = this.mix.r, k = this.rootK, d = this.L([(r[0] - this.lastRoot[0]) * k, 0, (r[1] - this.lastRoot[1])]); this.lastRoot = r.slice(); this.p[0] += d[0]; this.p[2] += d[2]; this.vel = [0, 0]; if (!this.puesto) this.limits(); this.finish();
      if (this.has && !this.shot && this.state !== 'tiro' && this.state !== 'carga' && !this.pies && this.state !== 'bajar' && this.state !== 'subir') { sample(c0.con_balon, 0, this.hold); blend(this.mix, this.hold, this.state === 'atajada' ? 0 : .8 * smooth(.2, .7, this.t / c.dur), this.rig.arms); }
    }
    this.fade = Math.min(1, this.fade + dt / this.fadeT); this.out.copy(this.mix); if (this.fade < 1) { const f = this.fade * this.fade * (3 - 2 * this.fade); this.tmp.copy(this.old); blend(this.tmp, this.mix, f); this.out.copy(this.tmp); }
    this.rig.pose.copy(this.out); this.rig.fk(this.p, this.yaw);
    const act = this.carga || this.shot; if (act && this.aimY !== undefined && act.kind !== 'raso' || Math.abs(this.incl) > .002) { // un tiro alto o bajo inclina el tronco
      const on = act && this.aimY !== undefined && act.kind !== 'raso', u = !on ? 0 : this.carga ? smooth(0, act.c.carga, this.t) : 1 - smooth(act.key + .1, act.key + .45, this.t), ax = this.L([1, 0, 0]), an = this.incl = damp(this.incl, on ? clamp((this.aimY - .95) * -.13, -.16, .09) * u : 0, 16, dt); this.rig.turn('spine_01', Q.axis(ax, an * .5)); this.rig.turn('spine_02', Q.axis(ax, an * .5)); }
    if (this.state !== 'celebrar' && this.state !== 'lamento') this.rig.look(look, this.diving ? .5 : .85); this.pisa(dt); this.arms(dt, ball, path); this.shotEvents(ball); this.track(dt);
  }
  /** suma al gesto la variante que corresponde al punto elegido: por debajo, por arriba, con el interior o con el exterior */
  varia(c, dt) {
    this.vr = Math.min(1, this.vr + dt * 7); const W = PESOS(this.toque), vr = this.vr * this.vr * (3 - 2 * this.vr);
    if (!c.contacto) { // con la mano: brazo lateral para el efecto y pendular para el tiro a ras
      if (c.name !== 'lanzar') return; for (const [n, w] of [['lanzar_efecto', smooth(.12, .7, Math.max(W.int, W.ext))], ['lanzar_raso', smooth(.2, .8, W.arriba)]]) if (w > 0) { sample(this.C[n], this.t, this.hold); sample(this.C[n + '_f'], this.t, this.tmp); blend(this.hold, this.tmp, this.pw); blend(this.mix, this.hold, w * vr); } return; }
    const F = this.C[c.name + '_f'], k = lerp(.65, 1, this.pw) * vr; sample(F, this.t, this.tmp); for (const n in W) { const v = this.C[c.name + '_' + n]; if (v && W[n] > .02) suma(this.mix, this.tmp, sample(v, this.t - v.desde, this.hold), W[n] * k); }
  }
  /** en los tiros, el pie que se traslada se despega del césped en vez de patinar; el de apoyo no se toca */
  pisa(dt) {
    const X = this.rig.X, ix = this.rig.ix, tiro = this.state === 'carga' || this.state === 'tiro'; if (tiro) this.pasoT = .3; else { this.pasoT = (this.pasoT || 0) - dt; if (this.pasoT <= 0) { this.pie = null; return; } } const on = tiro || this.state === 'mover', P = this.pie || (this.pie = { l: { h: 0 }, r: { h: 0 } });
    for (const s of 'lr') {
      const o = P[s], q = X[ix['ball_' + s]].slice(), v = o.p ? Math.hypot(q[0] - o.p[0], q[2] - o.p[2]) / Math.max(dt, .004) : 0; o.p = q; const k = this.shot || this.carga, golpe = s === 'r' && k && k.c.contacto && this.t > k.c.contacto - .16 && this.t < k.c.contacto + .1, low = smooth(.09, .02, q[1]);
      const h = on && !golpe ? clamp((v - .22) * .05, 0, .075) * low + Math.max(0, .006 - q[1]) * (tiro ? 1 : 0) : 0; o.h = damp(o.h, h, h > o.h ? 26 : 16, dt); if (o.h > .001) this.rig.leg(s, [0, o.h, 0]);
    }
  }
  limits() { const z = this.p[2] * this.side; const L = this.st.linea; const X = this.st.banda - .6; this.p[0] = clamp(this.p[0], -X, X); if (this.has && !this.clip && this.move[1] * this.side < 0 && z < this.zona) { this.p[2] = Math.max(z, Math.min(this.zona, this.zAnt || 0)) * this.side; } else this.p[2] = clamp(z, .45, L - .18) * this.side; this.zAnt = this.p[2] * this.side; }
  /** límite adelantado para sacar: el borde del área */
  get zona() { return this.st.linea - this.st.area[1] + .35; }
  yawAim(k) { const x = this.aimX || 0, dx = x - this.p[0], dz = -this.side * this.st.linea - this.p[2]; let a = Math.atan2(dx, dz) - this.yaw0; a = ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return this.yaw0 + clamp(a * k, -.62, .62); }
  turnTo(ty, w, dt) { let d = ((ty - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yaw += clamp(d * Math.min(1, dt * 9), -w * dt, w * dt); if (this.puesto) { const q = this.puesto; if (q.meta) q.loc = V.lerp(q.loc, q.meta, 1 - Math.exp(-11 * dt)); const o = this.L(q.loc); this.p[0] = this.puesto.w[0] - o[0]; this.p[2] = this.puesto.w[2] - o[2]; } }
  finish() {
    const c = this.clip; if (!c) return; if (this.t < c.dur) { if (this.state === 'atajada' && !this.has && this.t > c.pico + .22) this.toMove(.24); else if (this.state === 'tiro' && this.shot && this.shot.done) { const go = Math.hypot(this.move[0], this.move[1]) > .2 || this.alerta; if (this.t > this.shot.key + (go ? .32 : .62)) { this.shot = null; this.settle(); this.toMove(go ? .24 : .34); } } return; }
    if (this.state === 'estirada') { this.state = 'suelo'; this.lie = this.has ? .12 : .05; } else if (this.state === 'suelo') { if (this.t > c.dur + this.lie) this.play('levantarse_' + c.name.slice(-3), { fade: .12, rate: 1.35, state: 'levantarse' }); } else { if (this.state === 'tiro') { this.shot = null; this.settle(); } if (this.state !== 'carga') this.toMove(this.state === 'celebrar' ? .3 : .18); }
  }
  /** los clips de tiro avanzan con la pelvis: se traslada ese avance al arquero para que no "salte" al volver */
  settle() { const o = this.L([this.out.p[0], 0, this.out.p[2]]); this.p[0] += o[0]; this.p[2] += o[2]; this.out.p[0] = 0; this.out.p[2] = 0; this.limits(); }
  arms(dt, ball, path) {
    const G_ = this.rig, ik = this.ik; let tl = 0, tr = 0, B = null, soon = 9; this.lp = G_.palmPos('l'); this.rp = G_.palmPos('r'); this.rawN = G_.palmN('r');
    if (this.has) { // ambas manos sujetan el balón por los lados, sin atravesarlo
      const a = this.lp, b = this.rp, act = this.shot || this.carga, rel = act && !act.c.contacto, una = rel ? act.c.una : 9; if (this.puesto) { this.place(ball, dt); return; } if (this.pies) { this.lleva(ball, dt); return; } this.carry(ball, dt, rel, una); const c = ball.p; this.holdW = Math.min(1, this.holdW + dt * 9); let ax = V.sub(a, b); if (V.len(ax) < .05) ax = this.L([1, 0, 0]); ax = V.norm(ax); const one = rel && this.t > una, wr = this.holdW, wl = one ? Math.max(0, 1 - (this.t - una) * 10) : this.holdW; ik.l = damp(ik.l, wl, 30, dt); ik.r = wr;
      const back = one ? V.norm(V.lerp(V.mul(ax, -1), V.sub(b, c), smooth(una, una + .12, this.t))) : V.mul(ax, -1); G_.reach('l', V.mad(c, ax, R + .004), V.mul(ax, -1), ik.l); G_.reach('r', V.mad(c, back, R + .004), V.mul(back, -1), ik.r); return;
    }
    this.holdW = 0; const canReach = ball.free && this.cool <= 0 && (this.state === 'estirada' || this.state === 'atajada' || (this.state === 'mover' && this.awareT > .12)) && !this.shot;
    if (canReach) { // punto futuro del balón más cercano a cada hombro
      const S = V.lerp(G_.X[G_.ix.upperarm_l], G_.X[G_.ix.upperarm_r], .5); let bd = 9; for (const q of path) { if (q[0] > .5) break; const p = [q[1], q[2], q[3]], d = V.dist(p, S) + q[0] * .35; if (d < bd) { bd = d; B = p; soon = q[0]; } }
      if (B && V.dist(B, S) < 1.05) { const w = smooth(.36, .08, soon) * (this.state === 'mover' ? .75 : 1), one = this.state === 'atajada' && this.clip.name.startsWith('desvio'); tl = one && this.clip.name.endsWith('der') ? 0 : w; tr = one && this.clip.name.endsWith('izq') ? 0 : w; } else B = null;
    }
    ik.l = damp(ik.l, tl, tl > ik.l ? 22 : 9, dt); ik.r = damp(ik.r, tr, tr > ik.r ? 22 : 9, dt); if (B) this.B = this.B ? V.lerp(this.B, B, 1 - Math.exp(-28 * dt)) : B.slice(); else if (ik.l + ik.r < .02) this.B = null;
    if (this.B && ik.l + ik.r > .01) { const v = V.norm(ball.v), n = V.len(ball.v) > 1 ? V.mul(v, -1) : V.norm(V.sub(ball.p, G_.X[G_.ix.spine_03])), right = V.norm(V.sub(G_.X[G_.ix.upperarm_l], G_.X[G_.ix.upperarm_r])); for (const s of 'lr') { if (ik[s] < .01) continue; const side = V.mul(right, s === 'l' ? 1 : -1), off = V.norm(V.add(V.mul(n, -.8), V.mul(side, .75))); G_.reach(s, V.mad(this.B, off, R + .008), V.mul(off, -1), ik[s], ik[s] * .8); } }
  }
  /** punto local donde el empeine golpea, según la potencia mezclada */
  footAt(c) { const f = this.C[c.name + '_f']; let m = V.lerp(c.mc, f.mc, this.pw); if (this.toque) { const W = PESOS(this.toque), k = lerp(.65, 1, this.pw); for (const n in W) { const v = this.C[c.name + '_' + n]; if (v) m = V.mad(m, V.sub(v.mc, f.mc), W[n] * k); } } return m; }
  /** del centro del balón al punto que golpea el pie, en el mundo */
  lado(kind) { const [x, y] = this.toque || [0, 0], b = kind === 'suelo' ? .12 : .35; return V.norm(this.L([-x * .8, y * .5 - b, -1])); }
  shotEvents(ball) {
    const s = this.shot, act = s || this.carga; if (!act) return; const c = act.c, t = this.t, X = this.rig.X, ix = this.rig.ix;
    if (act.kind === 'suelo' && this.has && !this.puesto && t >= c.suelta) { // deja el balón quieto en el césped, justo donde llegará el empeine
      const m = this.footAt(c), loc = [m[0], 0, m[2] + .165], w = this.wd(loc); w[1] = R; this.puesto = { loc, w, from: ball.p.slice(), q: 0 }; this.lastT = null; }
    if (!s) return;
    if (!c.contacto) { if (!s.rel && t >= c.suelta) { s.rel = s.done = true; this.fire(ball, ball.p.slice()); } return; }
    if (s.kind === 'volea' && !s.rel && t >= c.suelta) { // suelta el balón: cae libre hasta el pie
      s.rel = true; this.has = false; ball.free = true; this.cool = 2; ball.lastBy = this; const T = (c.contacto - c.suelta) / this.rate, foot = V.mad(this.wd(this.footAt(c)), this.lado(s.kind), -(R + .035)), v = V.mul(V.sub(foot, ball.p), 1 / T); v[1] += .5 * G * T; ball.shoot(ball.p.slice(), v, this.L([-3, 0, 0])); }
    if (!s.hit) { // el pie busca el balón en el último tramo y sale despedido en el instante del golpe
      const u = smooth(c.contacto - .11, c.contacto - .01, t); if (u > 0) { const q = V.mad(ball.p, this.lado(s.kind), R + .035); q[1] = Math.max(.05, q[1]); this.rig.kick(q, u); }
      if (t >= c.contacto) { s.hit = s.done = true; const f = V.lerp(X[ix.foot_r], X[ix.ball_r], .55); this.gap = V.dist(f, ball.p) - R; if (V.dist(f, ball.p) < .45) this.fire(ball, ball.p.slice()); else { this.has = this.pies = false; ball.free = true; this.puesto = null; } } }
    else if (t < c.contacto + .05) { const u = 1 - smooth(c.contacto, c.contacto + .05, t); if (u > 0 && s.last) this.rig.kick(s.last, u); }
    if (!s.last && s.hit) s.last = V.lerp(X[ix.foot_r], X[ix.ball_r], .55);
  }
  /** balón a los pies: rueda por el césped delante del arquero y lo acompaña si camina */
  lleva(ball, dt) {
    const T = this.wd(AL_PIE), a = ball.p, b = [damp(a[0], T[0], 13, dt), Math.max(R, damp(a[1], R, 18, dt)), damp(a[2], T[2], 13, dt)], d = [b[0] - a[0], 0, b[2] - a[2]], l = Math.hypot(d[0], d[2]); ball.p = b; ball.v = [0, 0, 0]; ball.w = [0, 0, 0]; if (l > 1e-5) ball.q = norm4(Q.mul(Q.axis([d[2] / l, 0, -d[0] / l], l / R), ball.q));
    this.holdW = 0; this.ik.l = damp(this.ik.l, 0, 12, dt); this.ik.r = damp(this.ik.r, 0, 12, dt); this.B = null;
  }
  /** balón colocado en el suelo antes del remate */
  place(ball, dt) { const q = this.puesto; q.q = Math.min(1, q.q + dt * 9); const u = q.q * q.q * (3 - 2 * q.q), y = q.from[1] + (R - q.from[1]) * q.q * q.q; ball.p = [lerp(q.from[0], q.w[0], u), y, lerp(q.from[2], q.w[2], u)]; ball.v = [0, 0, 0]; ball.w = [0, 0, 0]; this.holdW = 0; const w = 1 - q.q; this.ik.l = this.ik.r = w; if (w > 0) { const ax = V.norm(V.sub(this.lp, this.rp)); this.rig.reach('l', V.mad(ball.p, ax, R + .004), V.mul(ax, -1), w); this.rig.reach('r', V.mad(ball.p, ax, -R - .004), ax, w); } }
  /** el balón sostenido sigue a las manos con un muelle: llega a ellas, no aparece en ellas */
  carry(ball, dt, one, una) {
    let T = V.lerp(this.lp, this.rp, .5); if (one && this.t > una) T = V.lerp(T, V.mad(this.rp, this.rawN, R + .004), smooth(una, una + .13, this.t));
    const o = lerp(20, one && this.shot ? 150 : 60, this.holdW), x = V.sub(ball.p, T), e = Math.exp(-o * dt), vr = V.sub(ball.v, this.hv || [0, 0, 0]), k = V.mul(V.mad(vr, x, o), dt), q0 = ball.p; ball.p = V.add(T, V.mul(V.add(x, k), e)); ball.v = V.add(this.hv || [0, 0, 0], V.mul(V.sub(vr, V.mul(k, o)), e)); this.hv = this.lastT ? V.mul(V.sub(T, this.lastT), 1 / Math.max(dt, .004)) : [0, 0, 0]; const l = V.len(this.hv); if (l > 14) this.hv = V.mul(this.hv, 14 / l); this.lastT = T;
    if (ball.p[1] < R) ball.p[1] = R; const g = this.rig.G[this.rig.ix.hand_r]; if (this.gq) ball.q = norm4(Q.mul(Q.mul(g, Q.conj(this.gq)), ball.q)); this.gq = g.slice();          // el balón gira con la mano que lo sujeta
  }
  /** velocidad de manos y cuerpo para que los rebotes usen el movimiento real */
  track(dt) {
    const X = this.rig.X, k = 1 / Math.max(dt, .004), f = (o, p, n, v) => { if (!this.first) { o[v] = V.mul(V.sub(n, o[p]), k); const l = V.len(o[v]); if (l > 14) o[v] = V.mul(o[v], 14 / l); } o[p] = n.slice(); }; for (const b of this.bodies) { f(b, 'pa', X[b.a], 'va'); f(b, 'pb', X[b.b], 'vb'); } for (const s of 'lr') f(this.hands[s], 'p', this.rig.palmPos(s), 'v'); this.first = false;
  }
  /** colisión del balón contra guantes y cuerpo. Devuelve 'atrapa' | 'desvia' | null */
  collide(ball) {
    if (!ball.free) return null; let res = null; const own = ball.lastBy === this && (this.cool > 0);
    if (own) return null; if (Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]) > 3.2) return null;
    for (const s of 'lr') {
      const h = this.hands[s], d = V.sub(ball.p, h.p), l = V.len(d), rr = R + .072; if (l >= rr) continue; const o = this.hands[s === 'l' ? 'r' : 'l'], rel = V.sub(ball.v, h.v), sp = V.len(rel), near = V.dist(ball.p, o.p) < .36, n = l > 1e-4 ? V.mul(d, 1 / l) : [0, 0, -this.side];
      if (this.tried <= 0 || sp < 5) { this.tried = 1; const two = near ? 1 : .25, lim = (this.state === 'estirada' ? 18 : 23) * this.skill, q = clamp(1.25 - sp / lim * .62, 0, 1) * two; if (sp < 5.5 || ball.lastBy === null || Math.random() < q) return 'atrapa'; }
      const vn = V.dot(rel, n); ball.p = V.mad(h.p, n, rr); if (vn < 0) { ball.hit(n, vn, .42, .5); ball.v = V.add(ball.v, V.mul(h.v, .18)); if (ball.v[2] * this.side > 0 && Math.abs(ball.v[2]) > 3) ball.v[2] *= .55; ball.lastBy = this; ball.emit('guante', sp); res = 'desvia'; }
    }
    if (res) return res;
    for (const b of this.bodies) { const d = V.sub(b.pb, b.pa), t = clamp(V.dot(V.sub(ball.p, b.pa), d) / Math.max(V.dot(d, d), 1e-6), 0, 1), c = V.mad(b.pa, d, t), n = V.sub(ball.p, c), l = V.len(n), rr = R + b.r; if (l >= rr || l < 1e-4) continue; if (ball.lastBy === null && c[1] > .7) return 'atrapa'; const u = V.mul(n, 1 / l), v = V.lerp(b.va, b.vb, t), vn = V.dot(V.sub(ball.v, v), u); ball.p = V.mad(c, u, rr); if (vn < 0) { ball.hit(u, vn, .34, .4); ball.lastBy = this; if (vn < -2) ball.emit('cuerpo', -vn); res = 'desvia'; } }
    return res;
  }
  grab(ball) { this.has = true; this.pies = false; this.toque = null; this.carga = null; this.puesto = null; this.gq = null; ball.free = false; this.lastT = null; this.hv = [0, 0, 0]; this.shot = null; this.holdW = Math.max(this.ik.l, this.ik.r, .3); this.cool = 0; ball.w = [0, 0, 0]; }
  rewind(dt) { const f = (p, v) => { p[0] -= v[0] * dt; p[1] -= v[1] * dt; p[2] -= v[2] * dt; }; for (const b of this.bodies) { f(b.pa, b.va); f(b.pb, b.vb); } for (const s of 'lr') f(this.hands[s].p, this.hands[s].v); }
  advance(h) { this.rewind(-h); }
  feet() { const X = this.rig.X, i = this.rig.ix; return [X[i.foot_l], X[i.foot_r], X[i.pelvis]]; }
}

/** Afina el muslo por debajo de la pantaloneta: al caminar o estirarse la piel no atraviesa la tela. Se hace una vez, al cargar el modelo. */
export function ajustaPiel(g) {
  const M = g.skin.ibm, en = n => { const i = g.skin.names.indexOf(n) * 16, t = [M[i + 12], M[i + 13], M[i + 14]]; return [0, 1, 2].map(k => -(M[i + k * 4] * t[0] + M[i + k * 4 + 1] * t[1] + M[i + k * 4 + 2] * t[2])); };
  const sm = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const L = ['l', 'r'].map(s => { const a = en('thigh_' + s), b = en('calf_' + s), d = b.map((v, k) => v - a[k]); return { a, d, q: d[0] * d[0] + d[1] * d[1] + d[2] * d[2] }; });
  for (const m of g.meshes) if (m.name === 'piel') for (let i = 0; i < m.pos.length; i += 3) {
    const P = m.pos, e = L[P[i] * L[0].a[0] > 0 ? 0 : 1], w = [P[i] - e.a[0], P[i + 1] - e.a[1], P[i + 2] - e.a[2]], t = (w[0] * e.d[0] + w[1] * e.d[1] + w[2] * e.d[2]) / e.q;
    if (t < -.3 || t > .6) continue; const r = [0, 1, 2].map(k => w[k] - e.d[k] * t); if (Math.hypot(...r) > .17) continue;
    const k = .24 * sm(.59, .47, t) * sm(-.3, -.1, t); for (let j = 0; j < 3; j++) P[i + j] -= r[j] * k;
  }
}
