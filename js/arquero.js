// Arquero: movimiento, estados, atajadas por contacto físico real, IK hacia el balón y disparos.
import { V, Q, clamp, lerp, damp, smooth, rnd, gauss } from './mates.js';
import { Rig, Pose, sample, blend } from './anim.js';
import { R, G, predict, solveShot } from './fisica.js';
const REF = { paso: 2.4, trote: 3.0, atras: 2.4 };
export class Arquero {
  constructor(id, model, clips, side, st) {
    this.id = id; this.model = model; this.C = clips; this.side = side; this.st = st;      // side: +1 = defiende z positivo (jugador), -1 = rival
    this.rig = new Rig(model.skin); this.out = new Pose(this.rig.n); this.tmp = new Pose(this.rig.n); this.mix = new Pose(this.rig.n); this.old = new Pose(this.rig.n); this.hold = new Pose(this.rig.n); this.yaw0 = side > 0 ? Math.PI : 0; this.reset(true);
    const f = n => this.rig.ix[n]; this.bodies = [['pelvis', 'spine_03', .155], ['spine_03', 'neck_01', .16], ['neck_01', 'head', .09], ['thigh_l', 'calf_l', .085], ['thigh_r', 'calf_r', .085], ['calf_l', 'foot_l', .06], ['calf_r', 'foot_r', .06], ['foot_l', 'ball_l', .05], ['foot_r', 'ball_r', .05], ['upperarm_l', 'lowerarm_l', .055], ['upperarm_r', 'lowerarm_r', .055], ['lowerarm_l', 'hand_l', .05], ['lowerarm_r', 'hand_r', .05]].map(([a, b, r]) => ({ a: f(a), b: f(b), r, pa: [0, 0, 0], pb: [0, 0, 0], va: [0, 0, 0], vb: [0, 0, 0] })); this.hands = { l: { p: [0, 0, 0], v: [0, 0, 0] }, r: { p: [0, 0, 0], v: [0, 0, 0] } };
  }
  reset(hard) { if (hard) { this.p = [0, 0, this.side * 4.3]; this.vel = [0, 0]; this.yaw = this.yaw0; this.ph = 0; } this.state = 'mover'; this.clip = null; this.t = 0; this.rate = 1; this.fade = 1; this.fadeT = 1; this.move = [0, 0]; this.has = false; this.ik = { l: 0, r: 0 }; this.holdW = 0; this.lastRoot = [0, 0]; this.rootK = 1; this.cool = 0; this.tried = 0; this.shot = null; this.first = true; this.reactAt = 0; this.skill = this.skill || 1; }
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
    const k = info && dx > .2 ? clamp((dx - hx) / rx, .30, 1.30) : 1, rate = info && info.t < 1.1 ? clamp(c.pico / Math.max(info.t, .05), .85, 1.55) : 1.12; this.play(n, { fade: .09, rate, state: 'estirada', rootK: k }); this.diveDir = dir; this.tried = 0; return true;
  }
  /** atajada de pie elegida según la altura y el lado reales del balón */
  save(info, slow) { const dx = (info.x - this.p[0]) * (this.side > 0 ? -1 : 1), y = info.y; let n; if (y < .62) n = 'atajada_baja'; else if (y > 1.72) n = 'atajada_alta'; else if (Math.abs(dx) < .42) n = 'atajada_pecho'; else n = 'desvio_' + (dx > 0 ? 'izq' : 'der'); const c = this.C[n]; this.play(n, { fade: .08, rate: slow ? 1.15 : clamp(c.pico / Math.max(info.t, .06), .8, 1.7), state: 'atajada' }); this.tried = 0; }
  auto(ball, path) {
    if (this.busy || this.has || !ball.free || this.cool > 0) return; const d = V.sub(ball.p, this.p), dist = Math.hypot(d[0], d[2]), sp = V.len(ball.v);
    if (sp < 4.5 && dist < .85 && ball.p[1] < 1.3) { this.save({ x: ball.p[0], y: ball.p[1], t: .2 }, true); return; }
    const i = this.read(ball, path); if (!i || i.t > .5 || i.t < .02) return; const ax = Math.abs(i.x - this.p[0]); if (ax > (i.y > 1.72 ? .7 : 1.12) || i.y > 2.62) return; const need = i.y > 1.72 ? .31 : i.y < .62 ? .25 : .21; if (i.t <= need * 1.05) this.save(i);
  }
  // ---------- ataque ----------
  startShot(kind, aim, power) { if (!this.has || this.shot) return; const n = { mano: 'lanzar', volea: 'volea', suelo: 'tiro_suelo' }[kind], c = this.C[n], rate = { mano: 1.25, volea: 1.12, suelo: 1.25 }[kind]; this.cargando = false; if (kind === 'mano' && this.state === 'lanzar') { this.rate = 1.35; this.state = 'tiro'; } else this.play(n, { fade: .14, rate, state: 'tiro' }); this.shot = { kind, aim, power, c, rel: false, hit: false }; }
  fire(ball, from) { const s = this.shot, e = s.power > .97 ? .20 : .05 + .07 * s.power, k = this.err || 1, sp = { mano: lerp(8.5, 15, s.power), volea: lerp(12, 21, s.power), suelo: lerp(12, 22.5, s.power) }[s.kind], ex = { mano: .55, volea: 1.15, suelo: .85 }[s.kind] * k; const T = [s.aim[0] + gauss() * e * ex * 1.6, Math.max(R, s.aim[1] + gauss() * e * ex * 1.3), -this.side * this.st.linea]; const w = s.kind === 'mano' ? [-this.side * 14, 0, 0] : s.kind === 'volea' ? [this.side * 10, gauss() * 14, 0] : [-this.side * 8, gauss() * 10, 0]; ball.shoot(from, solveShot(ball, from, T, sp, w), w); ball.lastBy = this; ball.free = true; this.has = false; this.cool = .5; this.onShot && this.onShot(s.kind, sp); }
  // ---------- ciclo ----------
  update(dt, ball, path) {
    this.cool -= dt; const c0 = this.C, side = this.side; let look = this.has ? [this.aimX || 0, 1.1, -side * 5] : ball.p;
    if (!this.clip) {
      // locomoción: mezcla continua de espera, pasos laterales, trote y retroceso según la velocidad real
      const sp = this.has ? 2.5 : 3.7, m = Math.hypot(this.move[0], this.move[1]), k = m > 1 ? 1 / m : 1; this.vel[0] = damp(this.vel[0], this.move[0] * k * sp, 11, dt); this.vel[1] = damp(this.vel[1], this.move[1] * k * sp, 11, dt); this.p[0] += this.vel[0] * dt; this.p[2] += this.vel[1] * dt; this.limits();
      let ty = this.yaw0; const bx = ball.p[0] - this.p[0], bz = ball.p[2] - this.p[2]; if (!this.has && ball.free) { const a = Math.atan2(bx, bz); let da = ((a - this.yaw0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const mine = ball.p[2] * side > .3 && V.len(ball.v) < 5; ty = this.yaw0 + (mine ? da : clamp(da, -.5, .5)); } else if (this.aimX !== undefined) ty = this.yaw0 + clamp(Math.atan2(this.aimX - this.p[0], 9) * side * -1, -.35, .35);
      let d = ((ty - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yaw += clamp(d, -7 * dt, 7 * dt);
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), lx = this.vel[0] * cy - this.vel[1] * sy, lz = this.vel[0] * sy + this.vel[1] * cy, v = Math.hypot(lx, lz), wl = Math.abs(lx) / (Math.abs(lx) + Math.abs(lz) + 1e-5), mv = smooth(.12, .9, v), cl = lx > 0 ? c0.paso_izq : c0.paso_der, cf = lz > 0 ? c0.trote : c0.atras, T = lerp(cf.dur, cl.dur, wl);
      this.ph = (this.ph + dt / T * clamp(v / lerp(lz > 0 ? REF.trote : REF.atras, REF.paso, wl), .55, 1.7)) % 1; this.idleT = (this.idleT || rnd(0, 2)) + dt; sample(this.has ? c0.con_balon : c0.espera, this.idleT, this.mix); if (mv > 0) { sample(cf, this.ph * cf.dur, this.tmp); if (wl > 0) blend(this.tmp, sample(cl, this.ph * cl.dur, this.hold), wl); blend(this.mix, this.tmp, mv); }
      if (this.has) { sample(c0.con_balon, this.idleT, this.hold); blend(this.mix, this.hold, 1, this.rig.upper); }
    } else {
      this.t += dt * this.rate; const c = this.clip, pre = this.cargando && c === c0.lanzar; if (pre) this.t = Math.min(this.t, .30); sample(c, this.t, this.mix); const r = this.mix.r, k = this.rootK, d = this.L([(r[0] - this.lastRoot[0]) * k, 0, (r[1] - this.lastRoot[1])]); this.lastRoot = r.slice(); this.p[0] += d[0]; this.p[2] += d[2]; this.vel = [0, 0]; this.limits(); this.finish();
      if (this.has && !this.shot && this.state !== 'tiro' && this.state !== 'lanzar') { sample(c0.con_balon, 0, this.hold); blend(this.mix, this.hold, this.state === 'atajada' ? 0 : .8 * smooth(.2, .7, this.t / c.dur), this.rig.arms); }
    }
    this.fade = Math.min(1, this.fade + dt / this.fadeT); this.out.copy(this.mix); if (this.fade < 1) { const f = this.fade * this.fade * (3 - 2 * this.fade); this.tmp.copy(this.old); blend(this.tmp, this.mix, f); this.out.copy(this.tmp); }
    this.rig.pose.copy(this.out); this.rig.fk(this.p, this.yaw);
    if (this.state !== 'celebrar' && this.state !== 'lamento') this.rig.look(look, this.diving ? .5 : .85); this.arms(dt, ball, path); this.shotEvents(ball); this.track(dt);
  }
  limits() { const z = this.p[2] * this.side; this.p[0] = clamp(this.p[0], -4.7, 4.7); this.p[2] = clamp(z, this.has || this.shot ? 2.65 : .45, 4.82) * this.side; }
  finish() {
    const c = this.clip; if (this.t < c.dur) { if (this.state === 'atajada' && !this.has && this.t > c.pico + .22) this.toMove(.24); else if (this.state === 'tiro' && this.shot && this.shot.done && this.t > (c.contacto || c.suelta) + .42) { this.shot = null; this.settle(); this.toMove(.3); } return; }
    if (this.state === 'estirada') { this.state = 'suelo'; this.lie = this.has ? .12 : .05; } else if (this.state === 'suelo') { if (this.t > c.dur + this.lie) this.play('levantarse_' + c.name.slice(-3), { fade: .12, rate: 1.35, state: 'levantarse' }); } else { if (this.state === 'tiro') { this.shot = null; this.settle(); } if (this.state !== 'lanzar') this.toMove(this.state === 'celebrar' ? .3 : .18); }
  }
  /** los clips de tiro avanzan con la pelvis: se traslada ese avance al arquero para que no "salte" al volver */
  settle() { const o = this.L([this.out.p[0], 0, this.out.p[2]]); this.p[0] += o[0]; this.p[2] += o[2]; this.out.p[0] = 0; this.out.p[2] = 0; this.limits(); }
  arms(dt, ball, path) {
    const G_ = this.rig, ik = this.ik; let tl = 0, tr = 0, B = null, soon = 9; this.lp = G_.palmPos('l'); this.rp = G_.palmPos('r'); this.rawN = G_.palmN('r');
    if (this.has) { // ambas manos sujetan el balón por los lados, sin atravesarlo
      const a = this.lp, b = this.rp, rel = this.shot && this.shot.kind === 'mano' || this.state === 'lanzar'; this.carry(ball, dt, rel); const c = ball.p; this.holdW = Math.min(1, this.holdW + dt * 9); let ax = V.sub(a, b); if (V.len(ax) < .05) ax = this.L([1, 0, 0]); ax = V.norm(ax); const one = rel && this.t > .17, wr = this.holdW, wl = one ? Math.max(0, 1 - (this.t - .17) * 9) : this.holdW; ik.l = damp(ik.l, wl, 30, dt); ik.r = wr;
      const back = one ? V.norm(V.lerp(V.mul(ax, -1), V.sub(b, c), smooth(.17, .3, this.t))) : V.mul(ax, -1); G_.reach('l', V.mad(c, ax, R + .004), V.mul(ax, -1), ik.l); G_.reach('r', V.mad(c, back, R + .004), V.mul(back, -1), ik.r); return;
    }
    this.holdW = 0; const canReach = ball.free && this.cool <= 0 && (this.state === 'estirada' || this.state === 'atajada' || (this.state === 'mover' && this.awareT > .12)) && !this.shot;
    if (canReach) { // punto futuro del balón más cercano a cada hombro
      const S = V.lerp(G_.X[G_.ix.upperarm_l], G_.X[G_.ix.upperarm_r], .5); let bd = 9; for (const q of path) { if (q[0] > .5) break; const p = [q[1], q[2], q[3]], d = V.dist(p, S) + q[0] * .35; if (d < bd) { bd = d; B = p; soon = q[0]; } }
      if (B && V.dist(B, S) < 1.05) { const w = smooth(.36, .08, soon) * (this.state === 'mover' ? .75 : 1), one = this.state === 'atajada' && this.clip.name.startsWith('desvio'); tl = one && this.clip.name.endsWith('der') ? 0 : w; tr = one && this.clip.name.endsWith('izq') ? 0 : w; } else B = null;
    }
    ik.l = damp(ik.l, tl, tl > ik.l ? 22 : 9, dt); ik.r = damp(ik.r, tr, tr > ik.r ? 22 : 9, dt); if (B) this.B = this.B ? V.lerp(this.B, B, 1 - Math.exp(-28 * dt)) : B.slice(); else if (ik.l + ik.r < .02) this.B = null;
    if (this.B && ik.l + ik.r > .01) { const v = V.norm(ball.v), n = V.len(ball.v) > 1 ? V.mul(v, -1) : V.norm(V.sub(ball.p, G_.X[G_.ix.spine_03])), right = V.norm(V.sub(G_.X[G_.ix.upperarm_l], G_.X[G_.ix.upperarm_r])); for (const s of 'lr') { if (ik[s] < .01) continue; const side = V.mul(right, s === 'l' ? 1 : -1), off = V.norm(V.add(V.mul(n, -.8), V.mul(side, .75))); G_.reach(s, V.mad(this.B, off, R + .008), V.mul(off, -1), ik[s], ik[s] * .8); } }
  }
  shotEvents(ball) {
    const s = this.shot; if (!s) return; const c = s.c, t = this.t;
    if (s.kind === 'mano') { if (!s.rel) { if (t >= c.suelta) { s.rel = s.done = true; this.fire(ball, ball.p.slice()); } } return; }
    if (!s.rel) { if (t >= c.suelta) { s.rel = true; this.has = false; ball.free = true; this.cool = 2; ball.lastBy = this; const T = (c.contacto - c.suelta) / this.rate, foot = this.wd(c.mc), k = s.kind === 'suelo'; if (k) foot[1] = R; const v = V.mul(V.sub(V.mad(foot, V.norm(this.L([0, 0, 1])), k ? .17 : .10), ball.p), 1 / T); if (!k) v[1] += .5 * G * T; else v[1] = 0; ball.shoot(ball.p.slice(), v); s.wait = true; } return; }
    if (!s.hit && t >= c.contacto) { s.hit = s.done = true; const f = V.lerp(this.rig.X[this.rig.ix.foot_r], this.rig.X[this.rig.ix.ball_r], .55); if (V.dist(f, ball.p) < .42) this.fire(ball, ball.p.slice()); }
  }
  /** el balón sostenido sigue a las manos con un muelle: llega a ellas, no aparece en ellas */
  carry(ball, dt, one) {
    let T = V.lerp(this.lp, this.rp, .5); if (one && this.t > .17) T = V.lerp(T, V.mad(this.rp, this.rawN, R + .004), smooth(.17, .32, this.t));
    const o = lerp(20, 60, this.holdW), x = V.sub(ball.p, T), e = Math.exp(-o * dt), vr = V.sub(ball.v, this.hv || [0, 0, 0]), k = V.mul(V.mad(vr, x, o), dt); ball.p = V.add(T, V.mul(V.add(x, k), e)); ball.v = V.add(this.hv || [0, 0, 0], V.mul(V.sub(vr, V.mul(k, o)), e)); this.hv = this.lastT ? V.mul(V.sub(T, this.lastT), 1 / Math.max(dt, .004)) : [0, 0, 0]; const l = V.len(this.hv); if (l > 12) this.hv = V.mul(this.hv, 12 / l); this.lastT = T;
    if (ball.p[1] < R) ball.p[1] = R;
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
      if (this.tried <= 0 || sp < 5) { this.tried = 1; const two = near ? 1 : .25, lim = (this.state === 'estirada' ? 11.5 : 15) * this.skill, q = clamp(1.25 - sp / lim * .62, 0, 1) * two; if (sp < 5.5 || Math.random() < q) return 'atrapa'; }
      const vn = V.dot(rel, n); ball.p = V.mad(h.p, n, rr); if (vn < 0) { ball.hit(n, vn, .42, .5); ball.v = V.add(ball.v, V.mul(h.v, .18)); if (ball.v[2] * this.side > 0 && Math.abs(ball.v[2]) > 3) ball.v[2] *= .55; ball.lastBy = this; ball.emit('guante', sp); res = 'desvia'; }
    }
    if (res) return res;
    for (const b of this.bodies) { const d = V.sub(b.pb, b.pa), t = clamp(V.dot(V.sub(ball.p, b.pa), d) / Math.max(V.dot(d, d), 1e-6), 0, 1), c = V.mad(b.pa, d, t), n = V.sub(ball.p, c), l = V.len(n), rr = R + b.r; if (l >= rr || l < 1e-4) continue; const u = V.mul(n, 1 / l), v = V.lerp(b.va, b.vb, t), vn = V.dot(V.sub(ball.v, v), u); ball.p = V.mad(c, u, rr); if (vn < 0) { ball.hit(u, vn, .34, .4); ball.lastBy = this; if (vn < -2) ball.emit('cuerpo', -vn); res = 'desvia'; } }
    return res;
  }
  grab(ball) { this.has = true; ball.free = false; this.lastT = null; this.hv = [0, 0, 0]; this.shot = null; this.holdW = Math.max(this.ik.l, this.ik.r, .3); this.cool = 0; ball.w = [0, 0, 0]; }
  rewind(dt) { const f = (p, v) => { p[0] -= v[0] * dt; p[1] -= v[1] * dt; p[2] -= v[2] * dt; }; for (const b of this.bodies) { f(b.pa, b.va); f(b.pb, b.vb); } for (const s of 'lr') f(this.hands[s].p, this.hands[s].v); }
  advance(h) { this.rewind(-h); }
  feet() { const X = this.rig.X, i = this.rig.ix; return [X[i.foot_l], X[i.foot_r], X[i.pelvis]]; }
}
