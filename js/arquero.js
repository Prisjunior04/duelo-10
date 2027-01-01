// Arquero: movimiento, estados, atajadas por contacto físico real, IK hacia el balón y disparos.
import { V, Q, clamp, lerp, damp, smooth, rnd, gauss } from './mates.js';
import { Rig, Pose, sample, blend, suma, apoyo } from './anim.js';
import { Cuerpo, vuelta } from './cuerpo.js';
import { R, G, AMB, TIROS, golpea, calcula } from './fisica.js';
import { Choque, aparta } from './choque.js';
import { BONO, PRISA, elige, alcanceMano, alcanceVuelo, tacon } from './especiales.js';
const norm4 = q => { const l = Math.hypot(...q) || 1; return q.map(x => x / l); };
/** cuánto pesa cada variante del golpeo según el punto [x, y] del balón que se toca */
const PESOS = ([x, y]) => ({ int: Math.max(0, x), ext: Math.max(0, -x), abajo: Math.max(0, -y), arriba: Math.max(0, y) });
/** dónde queda el balón cuando se lleva con los pies (x = izquierda, z = adelante) */
const AL_PIE = [-.09, R, .52];
/** guante: mitad de la palma a lo largo de los dedos y a lo ancho, y grosor (m) */
const GUANTE = [.092, .045, .02];
/** lo más rápido que el cuerpo se desplaza en una estirada (m/s) */
const VUELO = 5.4;
/** rapidez máxima de la mano respecto al pecho (m/s) */
/** roce del cuerpo al deslizarse por el césped (en g) y tope de aceleración al arrancar o frenar (m/s²) */
const VMANO = 12, ROCE = 1.15, EMPUJE = 34;
/** ritmo con que deja el balón en el césped y retrocede antes de correr a pegarle */
const RETROCEDE = 1.9;
export class Arquero {
  constructor(id, model, clips, side, st) {
    // patada: familia de clips con la que le pega al balón en el suelo, o null para la de siempre · penal: está pateando un penalti (penales.js)
    // especial: la atajada especial equipada (especiales.js) o null. No es un atributo: su bonificación solo vale mientras se ejecuta ese gesto
    this.especial = null; this.patada = null; this.penal = false; this.bono = BONO; this.id = id; this.model = model; this.C = clips; this.side = side; this.st = st;      // side: +1 = defiende z positivo (jugador), -1 = rival
    this.neutro(); this.rig = new Rig(model.skin); this.out = new Pose(this.rig.n); this.tmp = new Pose(this.rig.n); this.mix = new Pose(this.rig.n); this.outA = new Pose(this.rig.n); this.hold = new Pose(this.rig.n); this.prev = new Pose(this.rig.n); this.cu = new Cuerpo(this.rig.n); this.ch = new Choque(); this.yaw0 = side > 0 ? Math.PI : 0; this.reset(true);
    const f = n => this.rig.ix[n]; this.bodies = [['pelvis', 'spine_03', .155], ['spine_03', 'neck_01', .16], ['neck_01', 'head', .09], ['thigh_l', 'calf_l', .085], ['thigh_r', 'calf_r', .085], ['calf_l', 'foot_l', .06], ['calf_r', 'foot_r', .06], ['foot_l', 'ball_l', .05], ['foot_r', 'ball_r', .05], ['upperarm_l', 'lowerarm_l', .055], ['upperarm_r', 'lowerarm_r', .055], ['lowerarm_l', 'hand_l', .05], ['lowerarm_r', 'hand_r', .05]].map(([a, b, r], i) => ({ a: f(a), b: f(b), r, e: i < 2 ? .26 : i === 2 ? .45 : i < 5 ? .36 : i < 9 ? .52 : .42, pa: [0, 0, 0], pb: [0, 0, 0], va: [0, 0, 0], vb: [0, 0, 0] })); this.hands = { l: { p: [0, 0, 0], v: [0, 0, 0], f: [0, 1, 0], n: [0, 0, 1] }, r: { p: [0, 0, 0], v: [0, 0, 0], f: [0, 1, 0], n: [0, 0, 1] } };
  }
  /** Atributos que solo cambian en la carrera (carrera.js los calcula). Con estos valores todo queda como en los modos rápidos.
      disp: desvío del tiro del jugador (rad) · llevo: rapidez con el balón · toma: alcance al recoger · salto: rapidez y alcance de la estirada · pronto: cuánto antes arma la atajada de pie · alcance: lo que cubre de pie · gasto: cansancio por esfuerzo */
  neutro() { this.fuerza = this.giro = this.agil = this.ritmo = 1; this.disp = 0; this.llevo = this.toma = this.salto = this.pronto = this.alcance = 1; this.coloca = 0; this.gasto = 0; this.energia = 1; this.reflejo = this.tenencia = this.tContra = undefined; }
  cansa(x) { if (this.gasto) this.energia = clamp(this.energia - x * this.gasto, 0, 1); }
  /** 1 descansado, .8 agotado: afecta a la carrera, a la estirada y al golpeo */
  get brio() { return 1 - .2 * (1 - smooth(0, .75, this.energia)); }
  /** `libre`: puede estar en cualquier parte del campo (los tiradores de los entrenamientos, practica.js) */
  /** cambia de arquero: mismo esqueleto y animaciones, otro cuerpo y uniforme */
  viste(model) { if (this.model === model) return; this.model = model; this.rig = new Rig(model.skin); this.cu.reinicia(); this.ch.reinicia(); this.first = true; }
  // ---------- escenas (menú, presentación y trofeo) ----------
  /** interpreta un clip fuera del partido. v: velocidad en el suelo; luego: clip que sigue al terminar; mira: punto al que mira; copa: lleva el trofeo en las manos; raiz: avanza lo que avanza el clip */
  actua(clip, { yaw = this.yaw, v = [0, 0], fade = .35, luego = null, mira = null, copa = false, raiz = false } = {}) { const g = this.guion; if (g && g.clip === clip) { Object.assign(g, { yaw, v, luego, mira, copa, raiz }); return; } this.salta = fade; this.clip = null; this.state = 'escena'; this.guion = { clip, yaw, v, luego, mira, copa, raiz, r0: null, t: 0 }; }
  escena(dt) {
    const g = this.guion, c = this.C[g.clip]; g.t += dt; if (g.luego && g.t >= c.dur - .02) { this.actua(g.luego, { ...g, luego: null, fade: .4 }); return this.escena(0); }
    this.p[0] += g.v[0] * dt; this.p[2] += g.v[1] * dt; let d = ((g.yaw - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yaw += clamp(d, -4 * dt, 4 * dt); sample(c, g.t, this.mix); if (g.raiz) { const a = this.mix.r, b = g.r0 || a, d = this.L([a[0] - b[0], 0, a[1] - b[1]]); this.p[0] += d[0]; this.p[2] += d[2]; g.r0 = a.slice(); } this.pasa(dt); const r = this.rig, cu = this.cu; r.dt = this.first ? 0 : Math.max(dt, .004); r.pose.copy(this.out); r.fk(this.p, this.yaw); cu.posa(r); cu.pies(r, dt, { l: apoyo(c, g.t, 'l'), r: apoyo(c, g.t, 'r') }, { lim: c.vel ? .30 : .09 }); if (g.mira) cu.mira(r, g.mira, .6, dt);
    if (g.copa) { // el trofeo va entre las palmas y las manos se cierran en las asas
      const a = this.rig.palmPos('l'), b = this.rig.palmPos('r'), x = V.norm(V.sub(a, b)), z = V.norm(V.cross(x, [0, 1, 0])), y = V.cross(z, x), m = V.lerp(a, b, .5), o = V.mad(m, y, -.255), H = s => V.mad(V.mad(o, y, .255), x, s * .176); this.rig.reach('l', H(1), V.mul(x, -1), 1); this.rig.reach('r', H(-1), x, 1); this.copa = { o, x, y, z }; }
    for (const s of 'lr') r.cierraBrazo(s); this.lp = this.rig.palmPos('l'); this.rp = this.rig.palmPos('r'); this.track(Math.max(dt, .004));
  }
  /** la pose nueva entra con la inercia de la anterior */
  /** `nueva`: la postura ya es la del gesto recién empezado. Si el cambio ocurrió con la anterior todavía en `mix`, la unión espera al fotograma siguiente */
  pasa(dt, nueva = true) {
    const h = Math.max(dt, .004), a = this.raizA, vr = a ? [(this.p[0] - a[0]) / h, (this.p[2] - a[1]) / h] : [0, 0], v0 = this.vRaiz || vr; if (Math.hypot(...vr) > 9) vr[0] = vr[1] = 0;
    if (this.salta && nueva) { // el cuerpo no se para en seco al empezar un gesto: lo que traía de velocidad se gasta durante la unión
      const c = this.guion ? null : this.clip, n = c ? sample(c, Math.max(0, this.t - (this.avance || 0)), this.prev) : null, hn = h, A = this.out.p, B = this.outA.p, C = this.mix.p, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), x = v0[0] - vr[0], z = v0[1] - vr[1], q = [x * cy - z * sy, 0, x * sy + z * cy].map((e, i) => [e + (A[i] - B[i]) / (this.dtA || h) - (n ? (C[i] - n.p[i]) / hn : 0), (A[i] - B[i]) / (this.dtA || h)]), va = Math.hypot(v0[0] + q[0][1] * cy + q[2][1] * sy, v0[1] - q[0][1] * sy + q[2][1] * cy), vn = Math.hypot(vr[0], vr[1]) + (n ? Math.hypot(C[0] - n.p[0], C[2] - n.p[2]) / hn : 0), g = va < vn ? .35 : 1, w = [clamp(q[0][0] * g, -3.2, 3.2), clamp(q[1][0], -.6, 1.6), clamp(q[2][0] * g, -3.2, 3.2)];
      this.cu.empalma(this.out, this.outA, this.dtA || dt, this.mix, clamp(this.salta * 1.7 + .06, .17, .55), n, hn, w); }          // al arrancar se corrige menos: si no, tendría que correr de más para alcanzar el gesto
    this.raizA = [this.p[0], this.p[2]]; this.vRaiz = vr; if (nueva) this.salta = 0; this.dtA = Math.max(dt, .004); this.outA.copy(this.out); this.out.copy(this.mix); this.cu.inercia(this.out, dt); }
  reset(hard) { this.guion = null; this.busca = 0; this.grada = this.raizA = this.vRaiz = null; if (hard) { this.p = [0, 0, this.side * (this.st.linea - .7)]; this.vel = [0, 0]; this.yaw = this.yaw0; this.ph = 0; } this.state = 'mover'; this.clip = null; this.t = 0; this.rate = 1; this.salta = 0; this.cu.reinicia(); this.ch.reinicia(); this.vd = null; this.vr_ = null; this.sube_ = null; this.move = [0, 0]; this.has = false; this.ik = { l: 0, r: 0, v: { l: 0, r: 0 } }; this.holdW = 0; this.lastRoot = [0, 0]; this.rootK = 1; this.cool = 0; this.tried = 0; this.shot = null; this.carga = null; this.puesto = null; this.vuelta = null; this.pies = false; this.toque = null; this.vr = 0; this.incl = 0; this.manos = null; this.manosV = null; this.ultG = this.ultL = ''; this.resbalo = 0; this.piW = 0; this.piP = null; this.toque_ = ''; this.tras = null; this.rot = { l: null, r: null }; this.suelta = { l: 0, r: 0 }; this.nb = null; this.esp = null; this.susto = 0; this.preve = null; this.una = null; this.pw = 0; this.first = true; this.reactAt = 0; this.skill = this.skill || 1; }
  play(name, { fade = .12, rate = 1, state = name, rootK = 1, from = 0 } = {}) { this.salta = fade; this.busca = 0; this.vd = null; this.sube_ = null; this.esp = null; this.clip = this.C[name]; this.t = from; this.rate = rate; this.state = state; this.rootK = rootK; sample(this.clip, from, this.tmp); this.lastRoot = this.tmp.r.slice(); }
  toMove(f = .2) { this.salta = f; this.grada = null; this.busca = 0; this.clip = null; this.state = 'mover'; this.vAnt = 0; this.paso = { ap: { l: 1, r: 1 }, mv: 0 }; }
  /** lo que suman las demás especiales puestas: 1 con una sola */
  get extra() { return Math.max(1, this.bono / BONO); }
  get busy() { return this.state !== 'mover'; }
  get diving() { return this.state === 'estirada' || this.state === 'suelo' || this.state === 'levantarse'; }
  L(x) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [x[0] * c + x[2] * s, x[1], -x[0] * s + x[2] * c]; }        // local -> mundo
  wd(x) { return V.add(this.p, this.L(x)); }
  // ---------- defensa ----------
  /** qué hará el balón al llegar a mi plano */
  read(ball, path) { const s = this.side, pz = this.p[2] - s * .32; let best = null, ant = null; for (const q of path) { if ((q[3] - pz) * s >= 0) { best = { t: q[0], x: q[1], y: q[2], sp: V.len(ball.v), vx: ant ? (q[1] - ant[1]) / Math.max(q[0] - ant[0], .001) : ball.v[0], vy: ant ? (q[2] - ant[2]) / Math.max(q[0] - ant[0], .001) : ball.v[1] }; break; } ant = q; } return best; }
  /** Una mano o dos, y si intenta quedarse con el balón o desviarlo. Sale de la altura, la rapidez, la distancia, la dirección y el tiempo que queda.
      n: manos · s: cuál si es una ('l' o 'r') · atrapa: intención · dir: hacia qué lado está el balón */
  decide(i, vuela, clip) {
    const dx = i.x - this.p[0], ax = Math.abs(dx), dir = Math.sign(dx) || 1, y = i.y, sp = i.sp || 15, abre = (i.vx || 0) * dir, cerca = dir * this.side > 0 ? 'r' : 'l', lejos = cerca === 'l' ? 'r' : 'l'; let n = 2, s = cerca, est = 0;          // abre: el balón se aleja del cuerpo; est: cuánto se estira, 0..1
    if (vuela) { const c = clip || this.C[(y > .92 ? 'estirada_alta_izq' : 'estirada_baja_izq')], T = Math.min(i.t, c.pico / .85), rx = Math.abs(c.m.root[0]), llega = Math.abs(c.m.hx) - rx + Math.min(rx * 1.5, VUELO * this.salto * T); est = clamp(ax / llega, 0, 1.3) + clamp(abre, 0, 6) * .015 + smooth(1.75, 2.2, y) * .3 + smooth(22, 32, sp) * .12 + smooth(.36, .26, i.t) * .15; if (est > .84) n = 1; s = y > 1.6 || y > .42 && y < .92 ? lejos : cerca; }          // arriba llega mejor la mano de encima; abajo, la que va pegada al césped
    else if (y > 1.72) { est = ax / .75 + smooth(2.05, 2.4, y) * .7; if (est > .75) n = 1; }
    else { est = ax / .95 + smooth(17, 27, sp) * .22 + clamp(abre, 0, 6) * .03; if (ax > .42 && est > .8) n = 1; }
    const lim = (vuela ? 18 : 23) * this.skill * AMB.guante, firme = 1.25 - sp / lim * .62 - Math.max(0, est - .7) * .35, seguro = (n === 2 ? firme : (firme - .35) * .5) - .5; return { n, s, dir, est, y, atrapa: seguro + clamp(gauss() * .22, -.45, .45) > 0, t: 0 };          // lo último: su lectura del tiro no es perfecta
  }
  dive(dir, info, high) {
    if (this.busy || this.has) return false; const vs = this.salto * this.brio, esp = info && (high === undefined || Math.abs((high ? 1.6 : .3) - info.y) < .75) ? elige(this, info, 'vuelo', VUELO * vs) : null; if (esp === 'mano') return this.lanza_(esp, info); const total = esp === 'vuelo', wL = dir * this.side > 0 ? 'izq' : 'der';       // dir en x del mundo; la izquierda del jugador es -x
    const side = dir * (this.side > 0 ? -1 : 1) > 0 ? 'izq' : 'der'; let y = info ? info.y : .8, dx = info ? (info.x - this.p[0]) * dir : 1.9; if (high !== undefined && !total) y = high ? 1.6 : .3; const gesto = total ? 'vuelo_total_' : this.gestoVuelo(info, y, dx, side), n = gesto + side, c = this.C[n], hx = Math.abs(c.m.hx - c.m.root[0]), rx = Math.abs(c.m.root[0]);
    const rate = info && info.t < 1.1 ? clamp(c.pico / Math.max(info.t, .05), .85, 1.55 * Math.min(1.12, vs)) : 1.12, k = total ? clamp((Math.min(dx, alcanceVuelo(this, info.t, VUELO * vs) * this.bono) - hx) / rx, .30, VUELO * 1.1 * this.extra * vs * c.pico / rate / rx) : Math.min(info && dx > .2 ? clamp((dx - hx) / rx, .30, 1.36) : 1, VUELO * vs * c.pico / rate / rx); this.manos = info && info.sp ? this.manosV || this.decide(info, true, c) : null; this.manosV = null; this.ultG = gesto; this.play(n, { fade: .09, rate, state: 'estirada', rootK: k }); if (info || high !== undefined) this.sube_ = clamp(y - c.m.hy, y > .92 ? -.34 : -.10, y > .92 ? total ? .22 : .03 : .30) * .8; if (total) this.esp = esp; this.diveDir = dir; this.tried = 0; this.cansa(.10); return true;
  }
  /** qué estirada pide el balón: a ras y cerca se desploma; a ras y lejos, se lanza; a media altura vuela plano; arriba va con dos manos o cruza la de encima. Si dos sirven, no repite la última */
  gestoVuelo(info, y, dx, side) {
    this.manosV = null; const u = this.ultG, otra = (a, b) => u === a ? b : u === b ? a : Math.random() < .5 ? a : b, vio = info && info.sp; if (y < .92) { if (vio && y < .7 && dx < 1.15 && info.t < .5) return 'estirada_corta_'; if (y > .62) return 'estirada_media_'; return y > .45 ? otra('estirada_baja_', 'estirada_media_') : 'estirada_baja_'; }
    if (y < 1.18) return otra('estirada_media_', 'estirada_alta_'); if (vio) { const m = this.manosV = this.decide(info, true, this.C['estirada_alta_' + side]); return m.n === 1 && m.s !== (m.dir * this.side > 0 ? 'r' : 'l') ? 'estirada_palo_' : 'estirada_alta_'; } return otra('estirada_alta_', 'estirada_palo_');
  }
  /** atajada de pie elegida según la altura y el lado reales del balón. Con los pies cuando el tiro va a ras y las manos no llegan a bajar */
  save(info, slow) { const esp = slow ? null : elige(this, info, info.solo ? 'solo' : 'salto', VUELO); if (esp) return this.lanza_(esp, info); const dx = (info.x - this.p[0]) * (this.side > 0 ? -1 : 1), y = info.y; let n; if (y < .62) n = 'atajada_baja'; else if (y > 1.72) n = 'atajada_alta'; else if (Math.abs(dx) < .42) n = 'atajada_pecho'; else n = 'desvio_' + (dx > 0 ? 'izq' : 'der'); let m = slow ? { n: 2, s: 'r', dir: Math.sign(info.x - this.p[0]) || 1, est: 0, y, atrapa: true, t: 0 } : info.sp ? this.decide(info, false) : null;
    if (m && !slow) { const ax = Math.abs(dx), s = dx > 0 ? 'izq' : 'der'; if (y < .55 && ax > .34 && ax < 1.2 && (info.sp > 13 || info.t < .24) && Math.random() < smooth(.22, .60, ax) + (info.sp > 21 ? .3 : .1)) { n = (ax < (Math.random() < .4 ? .8 : .52) && this.ultG !== 'bloqueo_' && info.t > .17 ? 'bloqueo_' : 'pie_') + s; m = { ...m, n: 0, s: s === 'izq' ? 'l' : 'r', atrapa: false }; } else if (y > 1.72 && !m.atrapa && m.n === 2 && ax < .5) { n = 'punos'; m.punos = true; } else if (y > .7 && y < 1.5 && ax < .34 && info.sp > 17 && m.n === 2) n = 'atajada_abrazo'; this.ultG = n.replace(/(izq|der)$/, ''); }
    const c = this.C[n]; this.manos = m; this.play(n, { fade: .08, rate: slow ? 1.15 : clamp(c.pico / Math.max(info.t, .06), .8, 1.7), state: 'atajada' }); this.tried = 0; }
  /** ejecuta una especial de pie. La bonificación entra aquí: metros para la mano salvadora, rapidez del gesto para los reflejos y para la acrobacia del escorpión */
  lanza_(e, i) {
    const b = this.bono, dx = i.x - this.p[0], lado = dx * (this.side > 0 ? -1 : 1) > 0 ? 'izq' : 'der', ax = Math.abs(dx), m = this.decide(i, false); this.tried = 0;
    if (e === 'escorpion') { const c = this.C.escorpion, q = tacon(this, i); this.manos = { ...m, n: 0, s: c.talon, atrapa: false }; this.play('escorpion', { fade: .08, rate: clamp(c.pico / Math.max(q.t, .05), .8, 1.45 * b), state: 'estirada' }); this.sube_ = clamp(q.y - c.mt[1], -.24, .26); this.diveDir = Math.sign(dx) || 1; this.cansa(.10); }
    else if (e === 'mano') { const n = 'mano_salvadora_' + lado, c = this.C[n], s = lado === 'izq' ? 'l' : 'r', rx = Math.abs(c.m.root[0]), brazo = Math.abs(c.m[s][0]) - rx - .06, rate = clamp(c.pico / Math.max(i.t, .06), .8, PRISA); this.manos = { ...m, n: 1, s }; this.play(n, { fade: .08, rate, state: 'atajada', rootK: Math.min(clamp((Math.min(ax, alcanceMano(this)) - brazo) / rx, .25, this.extra), VUELO * this.extra * this.salto * this.brio * c.pico / rate / rx) }); this.cansa(.05); }
    else { const n = 'reflejos_' + lado, c = this.C[n]; this.manos = m; this.play(n, { fade: .05, rate: clamp(c.pico / Math.max(i.t, .05), .8, PRISA * b), state: 'atajada' }); this.cansa(.04); }
    this.ultG = e; this.esp = e; return true;
  }
  auto(ball, path) {
    if (this.busy || this.has || !ball.free || this.cool > 0) return; const d = V.sub(ball.p, this.p), dist = Math.hypot(d[0], d[2]), sp = V.len(ball.v);
    if (this.suelto(ball)) { if (this.aTiro(ball)) this.agacha(ball); if (this.busy) return; }
    else if (sp < 4.5 && dist < .85 && ball.p[1] < 1.3) { this.save({ x: ball.p[0], y: ball.p[1], t: .2 }, true); return; }
    const i = this.read(ball, path); if (!i || i.t > .5 || i.t < .02) return; const ax = Math.abs(i.x - this.p[0]); i.solo = true;
    { const e = elige(this, i, 'solo', VUELO); if (e && (e === 'escorpion' ? tacon(this, i).t <= .32 : i.t <= .22 * this.pronto)) { this.lanza_(e, i); return; } if (e === 'escorpion') return; }          // cada especial sale en su momento; el escorpión necesita armarse antes
    if (ax > (i.y > 1.72 ? .7 : 1.12) * this.alcance || i.y > 2.62) return; const need = i.y > 1.72 ? .31 : i.y < .62 ? .25 : .21; if (i.t <= need * 1.05 * this.pronto) { this.save(i); this.cansa(.03); }
  }
  /** balón rastrero sin dueño: ya rebotó en alguien, en un poste o en el césped y rueda despacio. Un tiro que todavía va al arco con fuerza no cuenta: ese se ataja */
  suelto(ball) { const v = ball.v; return ball.free && !this.has && !this.shot && this.cool <= 0 && !(ball.servicio > 0) && ball.p[1] < .55 && Math.abs(v[1]) < 2.2 && Math.hypot(v[0], v[2]) < (v[2] * this.side > 2 ? 4.5 : 7); }
  /** ¿llega a él con un paso y agachándose? Mira dónde estará el balón cuando las manos bajen, no dónde está ahora */
  aTiro(ball, m = 1.05) { const t = .2; return Math.hypot(ball.p[0] + ball.v[0] * t - this.p[0], ball.p[2] + ball.v[2] * t - this.p[2]) < m * this.toma; }
  /** se agacha a por un balón que rueda y no lo suelta de vista: da el paso que falta en el mismo gesto (ver `acude`) */
  agacha(ball) { this.save({ x: ball.p[0], y: ball.p[1], t: .2 }, true); this.busca = .001; }
  /** agachado: el cuerpo acompaña al balón hasta tenerlo delante de las manos */
  acude(dt, ball) {
    this.busca += dt; const f = .06, dx = ball.p[0] + ball.v[0] * f - this.p[0], dz = ball.p[2] + ball.v[2] * f - this.p[2], l = Math.hypot(dx, dz) || 1, falta = Math.max(0, l - .40), vm = Math.min(3.6, falta * 11) * this.agil * this.ritmo * this.brio, k = Math.min(1, falta * 6);
    for (const [i, d, b] of [[0, dx, ball.v[0]], [1, dz, ball.v[2]]]) { const q = clamp(b, -3, 3) * k * .8 + d / l * vm, e = clamp(damp(this.vel[i], q, 14, dt) - this.vel[i], -EMPUJE * dt, EMPUJE * dt); this.vel[i] += e; } { const v = Math.hypot(...this.vel); if (v > 4.7) this.vel = this.vel.map(x => x * 4.7 / v); }
    this.p[0] += this.vel[0] * dt; this.p[2] += this.vel[1] * dt; const da = ((Math.atan2(dx, dz) - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yaw += clamp(da, -6 * dt, 6 * dt);
  }
  /** balón suelto al alcance: lento, o cualquier saque de banda. `vivo`: hay un tiro en juego y solo cuenta si ya casi está parado */
  alcanza(ball, vivo) {
    if (!ball.free || this.has || this.shot || this.cool > 0 || !['mover', 'atajada', 'levantarse'].includes(this.state)) return false; const saque = ball.lastBy === null, sp = V.len(ball.v), y = ball.p[1];
    return Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]) < (saque ? .8 : .9) * this.toma && y < (saque ? 1.9 : 1.3) && (saque || sp < (vivo ? 4.5 : 7));
  }
  /** lo recoge en cuanto el gesto de agacharse llega abajo: las manos no tienen que acertar justo encima del balón */
  recoge(dt, ball, vivo) {
    if (this.suelto(ball)) { // rastrero: una sola agachada, o estirando la mano si ya está en el césped
      const m = Math.min(V.dist(ball.p, this.lp), V.dist(ball.p, this.rp)), l = Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]); if (this.busca) { if (this.busca > .12 && (m < .3 || l < .55 && this.busca > .2)) { this.toco = null; return true; } return false; }
      if (this.state === 'suelo' || this.state === 'estirada' && this.t > this.clip.cae) { if (m > .4) return false; this.toco = null; return true; }
      if ((this.state === 'mover' || this.state === 'levantarse' && this.t > this.clip.dur * .5) && this.aTiro(ball)) this.agacha(ball);
      return false;
    }
    if (!this.alcanza(ball, vivo)) { this.cerca = 0; return false; } this.cerca = (this.cerca || 0) + dt; if (this.state === 'mover' && ball.p[1] < .62) this.save({ x: ball.p[0], y: ball.p[1], t: .2 }, true);
    const mano = Math.min(V.dist(ball.p, this.lp), V.dist(ball.p, this.rp)); if (this.cerca <= (ball.p[1] < .62 ? .2 : .06) || mano > .3 && this.cerca < .55 || mano > .5 && this.cerca < 1.2) return false; this.toco = null; return true;          // espera a que las manos estén sobre el balón
  }
  /** adónde correr para encontrarse con un balón que rueda */
  cruce(ball) { const t = Math.min(.8, Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]) / 5), f = t * (1 - .1 * t); return [ball.p[0] + ball.v[0] * f, 0, ball.p[2] + ball.v[2] * f]; }
  // ---------- ataque ----------
  /** clip de cada golpe. Con el balón en el suelo depende de la patada comprada (`patada`) y de si es un penalti (`penal`: el balón ya está en su punto y se corre desde atrás). Todas ponen el pie en el mismo sitio y en el mismo instante: solo cambia el gesto */
  /** quien lleva una patada de zurda es zurdo: también en la volea y con el balón a los pies */
  get zurdo() { const c = this.patada && this.C[this.patada]; return !!c && c.pie === 'l'; }
  clipDe(kind) { const n = TIROS[kind].clip; if (kind !== 'suelo') return this.zurdo && this.C['z' + n] || this.C[n]; const f = this.patada && this.C[this.patada] ? this.patada : n; return this.C[this.penal ? f + '_penal' : f]; }
  /** empieza la preparación y se queda en la pose de carga hasta que se suelta el tiro. Con el balón a los pies ya está colocado: solo retrocede */
  startCharge(kind, ball) {
    if (kind === 'suelo' && this.state === 'subir' && this.vuelta) { this.carga = { kind, c: this.clip }; this.vuelta = null; this.state = 'carga'; this.rate = RETROCEDE; this.pw = 0; this.toque = null; this.aimY = undefined; this.tPrep = 0; return; }          // volvió a apuntar mientras regresaba
    const c = this.clipDe(kind), pie = kind === 'suelo' && this.pies; this.play(c.name, { fade: pie ? .2 : .13, rate: kind === 'suelo' ? RETROCEDE : 1.2, state: 'carga', from: pie && !this.penal ? .46 : 0 }); this.carga = { kind, c }; this.pw = 0; this.puesto = null; this.toque = null; this.vr = 0; this.aimY = undefined; this.tPrep = 0;
    if (pie) { const w = [ball.p[0], R, ball.p[2]], d = V.sub(w, this.p), k = Math.cos(this.yaw), s = Math.sin(this.yaw); this.puesto = { loc: [d[0] * k - d[2] * s, 0, d[0] * s + d[2] * k], w, from: w.slice(), q: 1 }; this.apoya(c); }
  }
  /** el cuerpo se acomoda para que el empeine llegue al balón colocado, según la variante del golpe */
  apoya(c) { const m = this.footAt(c), q = this.puesto; q.meta = [m[0], 0, m[2] + .165]; }
  /** tiro de la máquina: elige un punto del arco y calcula cómo pegarle; el error propio se añade al salir */
  startShot(kind, aim, power, lado = 0) {
    if (!this.has || this.shot) return; const P = this.wd([0, kind === 'suelo' ? R : kind === 'volea' ? .7 : kind === 'raso' ? .45 : 1.7, .8]), T = [aim[0], Math.max(R, aim[1]), -this.side * this.st.linea];
    this.lanza(kind, { aim: aim.slice(), toque: calcula(kind, P, T, power, lado, this.side, this).toque, lado, power }); this.aimX = aim[0];
  }
  /** tiro del jugador: dirección, potencia y punto de contacto elegidos por separado. Nada los corrige */
  golpe(kind, dir, power, toque) { if (!this.has || this.shot) return; this.lanza(kind, { dir, power, toque, de: this.p.slice() }); if (!this.shot.c.contacto) this.aimY = .95 - toque[1] * 1.3; }
  lanza(kind, s) {
    this.cansa(.03 + .06 * s.power);
    const T = TIROS[kind], c = this.clipDe(kind); if (this.carga && this.carga.kind === kind && this.state === 'carga') this.rate = T.rate; else { this.play(c.name, { fade: .13, rate: T.rate }); this.pw = s.power; this.puesto = null; this.vr = 0; this.tPrep = 0; }
    this.carga = null; this.state = 'tiro'; this.toque = s.toque; this.shot = { kind, c, key: c.contacto || c.suelta, rel: false, hit: false, ...s }; if (this.puesto) this.apoya(c);
  }
  cancelCharge() {
    if (this.state !== 'carga' || !this.carga) return; if (this.carga.kind === 'suelo') { this.carga = null; this.vuelta = { pies: this.pies }; this.state = 'subir'; this.rate = -RETROCEDE; return; }          // desanda la carrera hasta el balón: el mismo gesto al revés
    if (this.carga.kind === 'volea') this.settle(); /* la volea se arma medio paso atrás: se queda ahí, no resbala */ this.carga = null; this.puesto = null; this.toMove(.22);
  }
  /** deja el balón en el césped delante de los pies */
  baja() { if (!this.has || this.pies || this.busy && this.state !== 'levantarse' || this.shot) return false; this.pw = 0; this.play('tiro_suelo', { fade: .12, rate: 1.5, state: 'bajar' }); return true; }
  /** lo recoge con las manos: el mismo gesto al revés */
  sube() { if (!this.has || !this.pies || this.busy || this.shot) return false; this.pw = 0; this.vuelta = null; this.play('tiro_suelo', { fade: .22, rate: -1.25, state: 'subir', from: .48 }); return true; }
  /** lo que un rival puede ver de la preparación: posición, gesto, amplitud aproximada del armado y tiempo. Ni la dirección ni el punto de contacto salen de aquí; la posición es la de antes de prepararse, porque el cuerpo se acomoda según la mira */
  get visible() { const c = this.carga || this.shot && !this.shot.done && this.shot; if (!c) this.xPrep = this.p[0]; return { x: this.xPrep, tiene: this.has, pies: this.pies, gesto: c ? c.kind : null, fuerza: c ? Math.round(this.pw * 2) : 0, t: c ? this.tPrep : 0 }; }
  fire(ball, from) {
    const s = this.shot; let dir = s.dir, toque = s.toque, alza = 0, tuerce = 0;
    if (s.aim) { const e = (s.power > .97 ? .20 : .05 + .07 * s.power) * TIROS[s.kind].err * (this.err || 1), T = [s.aim[0] + gauss() * e * 1.7, Math.max(R, s.aim[1] + gauss() * e * 1.35), -this.side * this.st.linea]; ({ dir, toque } = calcula(s.kind, from, T, s.power, s.lado, this.side, this)); }
    else { if (s.kind === 'volea' && s.de) { const L = this.side * this.st.linea; dir = Math.atan((this.side * (s.de[0] - from[0]) + Math.tan(dir) * Math.abs(s.de[2] + L)) / Math.abs(from[2] + L)); } /* le pega a un lado del cuerpo: cruza la línea de gol donde apuntaba la flecha, que sale de los pies */ dir += clamp(gauss(), -2, 2) * .0025 * (this.err || 1); }          // pulso del arquero: unos centímetros en el arco rival
    if (this.disp && !s.aim) { const e = this.disp * (.55 + .65 * s.power); dir += tuerce = clamp(gauss(), -2, 2) * e; alza = clamp(gauss(), -2, 2) * e * .5; }          // en la carrera manda la precisión, y pegarle fuerte la empeora
    const o = golpea(s.kind, dir, s.power, toque, this.side, this); if (alza) o.v[1] += V.len(o.v) * alza; ball.shoot(from, o.v, o.w); ball.lastBy = this; ball.free = true; this.has = this.pies = false; this.puesto = null; this.cool = .5; this.tried = 0; this.onShot && this.onShot(s.kind, V.len(o.v), s.power, { P: from.slice(), v: o.v, w: o.w, toque, power: s.power, tuerce });
  }
  // ---------- ciclo ----------
  update(dt, ball, path) {
    if (this.guion) return this.escena(dt);
    this.cool -= dt; this.sorpresa(dt, ball, path); this.urge = ball.free && ball.p[2] * this.side > 0 && !(ball.servicio > 0); if (this.gasto) { const v = Math.hypot(this.vel[0], this.vel[1]); this.energia = clamp(this.energia + (this.busy ? 0 : .020 * dt) - .0035 * v * this.gasto * dt, 0, 1); } const c0 = this.C, side = this.side; const fr = this.frente && !this.has && !this.diving; /* entrenamiento: el balón de antes ya no cuenta, se espera el siguiente mirando a la cancha */ let look = this.has ? [this.aimX || 0, 1.1, -side * this.st.linea] : fr ? [0, 1.2, -side * 2] : ball.p;
    const de = this.clip; if (!de) {
      // locomoción: mezcla continua de espera, pasos laterales, trote y retroceso según la velocidad real
      const lejos = ball.free && V.len(ball.v) < 7 && ball.p[2] * side > 0 && Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]) > 2.2; this.vuelve = this.has && !this.shot && !this.libre && this.p[2] * side < this.zona - .02; if (this.vuelve) this.move = [this.move[0] * .4, side]; else if (!this.has && !this.libre && this.p[2] * side < this.zona - .05) this.move = [this.move[0], Math.max(this.move[1] * side, .8) * side];          // con el balón se saca desde el área: si lo tomó más adelante, regresa trotando
      const sp = (this.vuelve ? 4.4 * this.llevo : this.has ? 2.8 * this.llevo : lejos ? 5.4 : 4.7) * this.agil * (this.ritmo || 1) * this.brio, m = Math.hypot(this.move[0], this.move[1]), k = m > 1 ? 1 / m : 1; for (let i = 0; i < 2; i++) { const q = damp(this.vel[i], this.move[i] * k * sp, 11, dt) - this.vel[i]; this.vel[i] += clamp(q, -EMPUJE * this.salto * (.45 + .55 * AMB.pisa) * dt, EMPUJE * this.salto * (.45 + .55 * AMB.pisa) * dt); } { const f = this.p[2] * side - this.zona, z = this.vel[1] * side, m = .12 + Math.sqrt(30 * Math.max(0, f)); if (z < -m && !this.shot) this.vel[1] = -m * side; }          /* frena antes de su línea: no se detiene de golpe en ella */ for (const m of this.ch.muros) { const n = m.n, vn = this.vel[0] * n[0] + this.vel[1] * n[2]; if (vn < 0) { this.vel[0] -= n[0] * vn; this.vel[1] -= n[2] * vn; } }          /* contra un poste no se corre: solo queda lo que resbala a su lado */ this.p[0] += this.vel[0] * dt; this.p[2] += this.vel[1] * dt; this.limits();
      let ty = this.yaw0; const bx = ball.p[0] - this.p[0], bz = ball.p[2] - this.p[2]; if (fr) ty = this.yaw0; else if (!this.has && ball.free) { const a = Math.atan2(bx, bz); let da = ((a - this.yaw0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const mine = ball.p[2] * side > .3 && V.len(ball.v) < 5; ty = this.yaw0 + (mine ? da : clamp(da, -.5, .5)); } else if (this.aimX !== undefined) ty = this.yawAim(.8);
      let d = ((ty - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yaw += clamp(d, -7 * dt, 7 * dt);
      this.marcha(dt);
      if (this.has && !this.pies) { sample(c0.con_balon, this.idleT, this.hold); blend(this.mix, this.hold, 1, this.rig.upper); }
    } else {
      const c = this.clip, t0 = this.t, sh = this.shot; if (this.state === 'estirada' && this.t > c.pico) this.rate = damp(this.rate, 1, 14, dt); this.t += dt * (sh && sh.kind === 'suelo' && this.t < c.carga ? RETROCEDE : this.rate); if (sh || this.carga) this.tPrep += dt;          // después del balón manda la gravedad, no la prisa
      if (this.state === 'bajar' && this.t >= c.suelta) { this.pies = true; if (this.t > .47) this.toMove(.26); } else if (this.state === 'subir' && this.vuelta) { const q = this.vuelta.pies; if (!q && this.t <= c.suelta && this.puesto) { this.puesto = null; this.holdW = .15; this.lastT = null; this.gq = null; ball.v = [0, 0, 0]; } if (this.t <= (q ? .46 : .04)) { this.puesto = this.vuelta = null; this.toMove(q ? .26 : .2); } } else if (this.state === 'subir') { if (this.t <= c.suelta && this.pies) { this.pies = false; this.holdW = .15; this.lastT = null; this.gq = null; ball.v = [0, 0, 0]; } if (this.t <= .04) this.toMove(.2); } if (this.carga) { this.hold_ = (this.hold_ || 0) + dt; if (this.t > c.carga) this.t = c.carga - .008 + .008 * Math.sin(this.hold_ * 5); }
      if (sh) for (const k of [c.suelta, c.contacto]) if (k && t0 < k - 1e-6) { const q = k - t0, n = q / Math.max(this.t - t0, 1e-4); if (n < 8) this.t = t0 + q / Math.max(1, Math.round(n)); break; }          // el fotograma del contacto se dibuja siempre, exacto: los anteriores reparten lo que falta y el gesto no se atasca al llegar
      this.avance = Math.abs(this.t - t0) < .1 ? this.t - t0 : 0; sample(c, this.t, this.mix); const cf = this.C[c.name + '_f']; if (cf && this.pw > 0) { sample(cf, this.t, this.hold); blend(this.mix, this.hold, this.pw); } if (this.toque && c.carga && this.t > c.carga) this.varia(c, dt);          // la potencia mezcla el gesto suave con el máximo
      for (const s of 'lr') { const m = this.manos, w = m && m.n === 1 && m.s !== s && !this.has && !/^(desvio|vuelo|mano|refl)/.test(c.name) && (this.state === 'estirada' || this.state === 'atajada') ? .72 : 0; this.suelta[s] = damp(this.suelta[s], w, w ? 13 : 7, dt); if (this.suelta[s] > .01) { sample(c0.espera, 0, this.hold); blend(this.mix, this.hold, this.suelta[s], this.rig.brazoM[s]); } }          // con una mano, el otro brazo se recoge en vez de acompañar
      if ((this.carga && !this.penal || sh && !sh.done) && this.aimX !== undefined && this.t < (c.contacto || c.suelta) - .09) this.turnTo(this.yawAim(1), this.puesto ? 1.3 : 3.2, dt);
      const r = this.mix.r, k = this.rootK; let d = this.L([(r[0] - this.lastRoot[0]) * k, 0, (r[1] - this.lastRoot[1])]); this.lastRoot = r.slice();
      if (this.vd) { // ya en el aire: conserva el impulso con el que saltó y, al tocar el césped, resbala hasta que el roce lo frena
        const v = this.vd, l = Math.hypot(v[0], v[1]); if (this.t >= c.cae || this.state === 'suelo') { const f = Math.max(0, l - ROCE * AMB.pisa * G * dt) / (l || 1); v[0] *= f; v[1] *= f; } d = [v[0] * dt, 0, v[1] * dt]; }
      else if (this.state === 'estirada' && this.t >= c.pico) this.vd = [d[0] / Math.max(dt, .004), d[2] / Math.max(dt, .004)];
      this.vr_ = [d[0] / Math.max(dt, .004), d[2] / Math.max(dt, .004)]; this.p[0] += d[0]; this.p[2] += d[2]; if (this.busca && this.suelto(ball) && this.aTiro(ball, 1.5)) this.acude(dt, ball); else if (this.busca) this.busca = Math.max(this.busca, .8); if (this.busca && this.busca < .75) this.t = Math.min(this.t, c.pico + .12); else if (this.state === 'estirada' || this.state === 'suelo') this.vel = [0, 0]; else this.vel = [this.vel[0] * Math.exp(-16 * dt), this.vel[1] * Math.exp(-16 * dt)]; if (!this.puesto) this.limits(); this.finish();
      if (this.has && !this.shot && this.state !== 'tiro' && this.state !== 'carga' && !this.pies && this.state !== 'bajar' && this.state !== 'subir') { sample(c0.con_balon, 0, this.hold); blend(this.mix, this.hold, this.state === 'atajada' ? 0 : .8 * smooth(.2, .7, this.t / c.dur), this.rig.arms); }
    }
    this.pasa(dt, this.clip === de); const rig = this.rig, cu = this.cu, c = this.clip, X = rig.X, ix = rig.ix; rig.dt = this.first ? 0 : Math.max(dt, .004); rig.pose.copy(this.out); rig.fk(this.p, this.yaw);
    let ap, op, libre = false; if (c) {
      ap = { l: apoyo(c, this.t, 'l'), r: apoyo(c, this.t, 'r') }; const vuela = this.diving && !ap.l && !ap.r, act = this.carga || this.shot, pega = act && act.c.contacto && this.t > act.c.contacto - .30 && this.t < act.c.contacto + .30; libre = this.diving || vuela;
      if (this.sube_ && this.t > c.desp) { const f = this.t - c.pico, y = f < 0 ? this.sube_ * Math.sin(Math.PI / 2 * (this.t - c.desp) / (c.pico - c.desp)) : Math.sign(this.sube_) * Math.max(0, Math.abs(this.sube_) - 4.9 * f * f); rig.mueve([0, y, 0]); }          // el salto alcanza la altura del balón: lo hace todo el cuerpo, no los brazos
      op = { tumbado: this.state === 'suelo' || this.state === 'estirada' && this.t > c.cae + .06, lim: this.state === 'estirada' ? 9 : act ? .13 : .11, suelto: vuela, golpe: pega ? act.c.pie || 'r' : null }; if (cu.cad) cu.cad = damp(cu.cad, 0, 12, dt);
    } else { ap = this.paso.ap; op = { lim: this.paso.mv > .5 ? .30 : .075, zanc: this.paso.mv > .02 ? this.paso : null }; }
    const cae = this.state === 'suelo' || this.state === 'estirada' && this.t > c.cae; this.ch.antes(this, rig.dt, { aire: !!c && !ap.l && !ap.r && !cae, tumbado: cae });
    if (Math.abs(cu.cad) > .004) { const g = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)]; rig.turn('pelvis', g(cu.cad)); for (const [n, k] of [['spine_01', .33], ['spine_02', .37], ['spine_03', .30]]) rig.turn(n, g(-cu.cad * k)); }          // corre con la cadera hacia donde va y el pecho hacia el balón
    cu.tronco(this, Math.max(dt, .004), libre, !c && this.paso.mv > .3);
    const act = this.carga || this.shot; if (act && this.aimY !== undefined && act.kind !== 'raso' || Math.abs(this.incl) > .002) { // un tiro alto o bajo inclina el tronco
      const on = act && this.aimY !== undefined && act.kind !== 'raso', u = !on ? 0 : this.carga ? smooth(0, act.c.carga, this.t) : 1 - smooth(act.key + .1, act.key + .45, this.t), ax = this.L([1, 0, 0]), an = this.incl = damp(this.incl, on ? clamp((this.aimY - .95) * -.13, -.16, .09) * u : 0, 16, dt); rig.turn('spine_01', Q.axis(ax, an * .5)); rig.turn('spine_02', Q.axis(ax, an * .5)); }
    if (this.state !== 'celebrar' && this.state !== 'lamento') cu.mira(rig, look, this.diving ? .5 : .85, dt); else cu.mira(rig, look, 0, dt);
    cu.aterriza(rig, dt, cae, this.sube_ ? Math.sqrt(2 * G * Math.abs(this.sube_)) : 1.2); cu.posa(rig); this.ch.nucleo(this, rig.dt); cu.pies(rig, dt, ap, op); if (c && !act) this.conPie(dt, ball, path); this.arms(dt, ball, path); for (const s of 'lr') rig.cierraBrazo(s); this.shotEvents(ball); this.ch.miembros(this, rig.dt); if (this.has && !this.puesto) ball.p = aparta(this.st, ball.p, R); this.track(dt);
  }
  /** Locomoción: el paso sale de la velocidad real. La cadencia y la zancada se reparten para que el pie de apoyo quede quieto en el césped a cualquier velocidad */
  marcha(dt) {
    const c0 = this.C, cu = this.cu, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), lx = this.vel[0] * cy - this.vel[1] * sy, lz = this.vel[0] * sy + this.vel[1] * cy, v = Math.hypot(lx, lz), f0 = this.fi || 0, fi = v > .05 ? this.fi === undefined || this.vAnt < .3 ? Math.atan2(lx, lz) : vuelta(f0 + clamp(vuelta(Math.atan2(lx, lz) - f0), -16 * dt, 16 * dt)) : f0, af = Math.abs(fi); this.fi = fi; this.vAnt = v;
    cu.cad = damp(cu.cad, (af < 1.95 ? clamp(fi, -1.0, 1.0) : clamp(vuelta(fi - Math.PI), -.6, .6)) * smooth(2.4, 3.6, v) * (this.has && !this.pies ? .5 : 1), 9, dt);
    const r = vuelta(fi - cu.cad), ar = Math.abs(r), en = this.has && !this.pies, gr = this.grada || (this.grada = { mv: 0, wl: 0, wr: 0, en }), hacia = (n, x, k) => gr[n] += clamp(x - gr[n], -k * dt, k * dt), atras = ar > 1.7, izq = r > 0;          // arrancar, frenar y cambiar de paso lleva su tiempo: la postura no cambia en un fotograma aunque la velocidad sí
    if (gr.mv > .05 && (gr.atras !== atras && gr.wl < .95 || gr.izq !== izq && gr.wl > .05)) this.salta = Math.max(this.salta, .09); gr.atras = atras; gr.izq = izq; if (gr.en !== en) { gr.en = en; this.salta = Math.max(this.salta, .16); }          // tomar o soltar el balón de pie también cambia la postura poco a poco
    const mv = hacia('mv', smooth(.10, .45, v), 9), wl = hacia('wl', smooth(.55, 1.20, ar) * smooth(2.60, 2.0, ar), mv > .3 ? 7 : 40), wr = hacia('wr', atras ? 0 : smooth(2.9, 4.7, v), 6), cl = izq ? c0.paso_izq : c0.paso_der, cf = atras ? c0.atras : c0.trote, cr = c0.carrera;
    const vf = lerp(cf.vel, cr.vel, wr), Tf = lerp(cf.dur, cr.dur, wr), vm = lerp(vf, cl.vel, wl), T = lerp(Tf, cl.dur, wl), ritmo = clamp(Math.sqrt(v / vm), .72, 1.32), Zf = lerp(cf.vel * cf.dur, cr.vel * cr.dur, wr) * (1 - wl) * (atras ? -1 : 1), Zl = cl.vel * cl.dur * wl * Math.sign(r), zk = clamp(v * T / (ritmo * Math.hypot(Zf, Zl)), 0, 1.8);          // zancada real de la mezcla: hacia delante y de lado a la vez
    this.ph = (this.ph + dt / T * ritmo * (v > .05 ? 1 : 0)) % 1; this.idleT = (this.idleT || rnd(0, 2)) + dt; sample(en ? c0.con_balon : c0.espera, this.idleT, this.mix); const ap = { l: 1, r: 1 };
    if (mv > 0) { sample(cf, this.ph * cf.dur, this.tmp); if (wr > 0) blend(this.tmp, sample(cr, this.ph * cr.dur, this.hold), wr); if (wl > 0) blend(this.tmp, sample(cl, this.ph * cl.dur, this.hold), wl); blend(this.mix, this.tmp, mv);
      if (mv > .35) for (const s of 'lr') { const a = lerp(apoyo(cf, this.ph * cf.dur, s), apoyo(cr, this.ph * cr.dur, s), wr); ap[s] = lerp(a, apoyo(cl, this.ph * cl.dur, s), wl); } }
    const dir = this.yaw + cu.cad + Math.atan2(Zl, Zf), x0 = lerp(.11, .20, wl), h = this.yaw + cu.cad, c = {}; for (const [s, g] of [['l', 1], ['r', -1]]) c[s] = [this.p[0] + Math.cos(h) * x0 * g, this.p[2] - Math.sin(h) * x0 * g];
    const w0 = this.paso && this.paso.mv > .02 ? this.paso : null, gi = clamp(vuelta(this.yaw + fi - dir), -.8, .8) * mv, ka = lerp(1, zk, mv);          // la zancada cambia de rumbo y de largo de forma gradual
    this.paso = { ap, mv, k: w0 ? w0.k + clamp(ka - w0.k, -7 * dt, 7 * dt) : Math.min(ka, .6), giro: w0 ? w0.giro + clamp(gi - w0.giro, -9 * dt, 9 * dt) : gi, eje: [Math.sin(dir), Math.cos(dir)], c };
  }
  /** suma al gesto la variante que corresponde al punto elegido: por debajo, por arriba, con el interior o con el exterior */
  varia(c, dt) {
    this.vr = Math.min(1, this.vr + dt * 7); const W = PESOS(this.toque), vr = this.vr * this.vr * (3 - 2 * this.vr);
    if (!c.contacto) { // con la mano: brazo lateral para el efecto y pendular para el tiro a ras
      if (c.name !== 'lanzar') return; for (const [n, w] of [['lanzar_efecto', smooth(.12, .7, Math.max(W.int, W.ext))], ['lanzar_raso', smooth(.2, .8, W.arriba)]]) if (w > 0) { sample(this.C[n], this.t, this.hold); sample(this.C[n + '_f'], this.t, this.tmp); blend(this.hold, this.tmp, this.pw); blend(this.mix, this.hold, w * vr); } return; }
    const b = this.C[c.base || c.name], t = this.t + b.contacto - c.contacto, F = this.C[b.name + '_f'], k = lerp(.65, 1, this.pw) * vr; sample(F, t, this.tmp); for (const n in W) { const v = this.C[b.name + '_' + n]; if (v && W[n] > .02 && t >= v.desde) suma(this.mix, this.tmp, sample(v, t - v.desde, this.hold), W[n] * k); }
  }
  /** ¿el balón cambió de rumbo sin avisar? Compara dónde iba a llegar hace un instante con dónde llega ahora: un poste, un desvío o un bote extraño */
  sorpresa(dt, ball, path) { if (!this.especial) return; this.susto -= dt; const i = ball.free && ball.v[2] * this.side > 4 ? this.read(ball, path) : null, a = this.preve; if (i && i.t < .55 && (!a ? ball.lastBy === this || ball.lastBy && this.awareT > .5 : Math.hypot(i.x - a[0], i.y - a[1]) > .55)) this.susto = .45; this.preve = i ? [i.x, i.y] : null; }
  /** la línea blanca gruesa es el límite: ningún arquero la pasa. Solo la carrera de un tiro puede rebasarla unos centímetros al soltar el balón, y después no avanza más */
  /** `raya`: hasta dónde puede retroceder el portero en un penalti, con los pies sobre la línea de gol (penales.js) */
  limits() { if (this.libre) return; const z = this.p[2] * this.side; const L = this.st.linea; const X = this.st.banda - .3; this.p[0] = clamp(this.p[0], -X, X); if (z < this.zona && !this.shot && !this.carga && !(this.has && this.clip)) { this.p[2] = Math.max(z, Math.min(this.zona, this.zAnt ?? this.zona)) * this.side; if (this.vel[1] * this.side < 0) this.vel[1] = 0; } else this.p[2] = clamp(z, .45, this.raya ?? L - .18) * this.side; this.zAnt = this.p[2] * this.side; }
  /** hasta dónde puede adelantarse: justo detrás de su línea */
  get zona() { return this.libre ? -99 : this.st.linea - this.st.area[1] + .35; }
  yawAim(k) { const x = this.aimX || 0, dx = x - this.p[0], dz = -this.side * this.st.linea - this.p[2]; let a = Math.atan2(dx, dz) - this.yaw0; a = ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return this.yaw0 + clamp(a * k, -.62, .62); }
  turnTo(ty, w, dt) { let d = ((ty - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.yaw += clamp(d * Math.min(1, dt * 9), -w * dt, w * dt); if (this.puesto) { const q = this.puesto; if (q.meta) q.loc = V.lerp(q.loc, q.meta, 1 - Math.exp(-11 * dt)); const o = this.L(q.loc); this.p[0] = this.puesto.w[0] - o[0]; this.p[2] = this.puesto.w[2] - o[2]; } }
  finish() {
    const c = this.clip; if (!c) return; if (this.t < c.dur) { if (this.state === 'atajada' && !this.has && this.t > c.pico + (c.entero ? this.urge ? .36 : 9 : .22) && !(this.busca > 0 && this.busca < .75)) this.toMove(.24); else if (this.state === 'tiro' && this.shot && this.shot.done) { const go = Math.hypot(this.move[0], this.move[1]) > .2 || this.alerta; if (this.t > this.shot.key + (go ? .32 : .62)) { this.shot = null; this.settle(); this.toMove(go ? .24 : .34); } } return; }
    if (this.state === 'estirada') { this.state = 'suelo'; this.lie = (this.has ? .12 : .05) + .28 * this.ch.golpe; if (this.vd) this.lie += (this.resbalo = Math.hypot(...this.vd)) / (ROCE * AMB.pisa * G); else this.resbalo = 0; } else if (this.state === 'suelo') { if (this.t > c.dur + this.lie) this.levanta(c.name.slice(-3)); } else { if (this.state === 'tiro') { this.shot = null; this.settle(); } if (this.state !== 'carga') this.toMove(this.state === 'celebrar' ? .3 : .18); }
  }
  /** se incorpora según cómo cayó: con el balón en las manos, despacio; si el tiro sigue vivo, apoya una mano y sale; con mucho impulso, rueda y se apoya en las dos */
  levanta(lado) {
    if (this.clip.alza) { this.ultL = ''; this.play(this.clip.alza, { fade: .12, rate: 1.2 * this.salto, state: 'levantarse' }); return; }
    const vivo = !this.has && this.urge, r = vivo ? 'levantarse_rapido_' : !this.has && (this.resbalo > 1.9 || this.ultL !== 'levantarse_rueda_' && Math.random() < .35) ? 'levantarse_rueda_' : 'levantarse_'; this.ultL = r; this.play(r + lado, { fade: .12, rate: (r === 'levantarse_rapido_' ? 1.34 : r === 'levantarse_rueda_' ? 1.5 : 1.35) * this.salto, state: 'levantarse' });
  }
  /** el pie busca el balón: lo espera en su trayectoria, con lo que da la pierna y sin salirse del gesto */
  conPie(dt, ball, path) {
    if (this.clip.talon) return this.conTalon(dt, ball, path);
    const m = this.manos, on = m && m.n === 0 && this.state === 'atajada'; let P = null, soon = 9; if (on && ball.free && this.cool <= 0) { const f = this.rig.empeine(m.s); [P, soon] = encuentro(path, f, 0, .4); if (P) { const d = V.norm(ball.v); P = [P[0] + d[0] * (R + .03), Math.max(.05, P[1] - .02), P[2] + d[2] * (R + .03)]; if (V.dist(P, f) > .55 || soon === 0 && V.dot(ball.v, V.sub(ball.p, f)) > 0) P = null; } }
    this.piW = damp(this.piW || 0, P ? smooth(.34, .08, soon) : 0, P ? 24 : 10, dt); if (P) { this.piP = this.piP ? V.lerp(this.piP, P, 1 - Math.exp(-26 * dt)) : P; this.piS = m.s; } if (this.piW > .01 && this.piP) this.rig.kick(this.piP, this.piW, this.piS, .32); else this.piP = null;
  }
  /** escorpión: el talón va al punto por donde pasará el balón en el instante del golpe, con lo que da la cadera. Si el balón no pasa por ahí, no lo toca */
  conTalon(dt, ball, path) {
    const c = this.clip, s = c.talon, q = (c.pico - this.t) / this.rate; let P = null; if (ball.free && this.cool <= 0 && this.t > .12 && q > -.05 && this.state === 'estirada') { const d = V.norm(ball.v), f = this.rig.talon(s); let b = ball.p; for (let i = 1, t = Math.max(q, 0); i < path.length; i++) { const e = path[i], a = path[i - 1]; b = [e[1], e[2], e[3]]; if (e[0] > t) { b = V.lerp([a[1], a[2], a[3]], b, clamp((t - a[0]) / (e[0] - a[0]), 0, 1)); break; } } P = V.mad(b, d, R + .02); if (q < .05 && V.dist(P, f) > .45) P = null; }
    this.piW = damp(this.piW || 0, P ? smooth(.16, .04, q) : 0, P ? 30 : 10, dt); if (P) this.piP = P; if (this.piW > .01 && this.piP) this.rig.kick(this.piP, this.piW, s, .20 * this.bono, 'talon'); else this.piP = null;
  }
  /** los clips de tiro avanzan con la pelvis: se traslada ese avance al arquero para que no "salte" al volver. También en `mix`: la pose de este fotograma ya está calculada y si no, el avance contaría dos veces */
  settle() { const x = this.out.p[0], z = this.out.p[2], o = this.L([x, 0, z]); this.p[0] += o[0]; this.p[2] += o[2]; if (this.raizA) { this.raizA[0] += o[0]; this.raizA[1] += o[2]; } this.zAnt = Math.min(this.zAnt ?? 99, this.p[2] * this.side); /* si la carrera lo dejó más adelante, vuelve trotando: no se le coloca de golpe */ for (const q of [this.outA, this.out, this.mix]) { q.p[0] -= x; q.p[2] -= z; } this.limits(); }
  /** la mano va hacia donde debe tan rápido como puede un brazo, no más. Se mide respecto al pecho */
  lleva_(s, P, dt) { const S = this.rig.X[this.rig.ix.spine_03], a = this.rot[s] || V.sub(s === 'l' ? this.lp : this.rp, S), d = V.sub(V.sub(P, S), a), l = V.len(d), m = VMANO * dt; return V.add(S, this.rot[s] = l > m ? V.mad(a, d, m / l) : V.add(a, d)); }
  arms(dt, ball, path) {
    const G_ = this.rig, ik = this.ik; let tl = 0, tr = 0, B = null, soon = 9; this.lp = G_.palmPos('l'); this.rp = G_.palmPos('r'); this.rawN = G_.palmN('r');
    if (this.has) { this.B = this.nb = null; if (this.shot || this.carga || this.pies) this.rot = { l: null, r: null }; // ambas manos sujetan el balón por los lados, sin atravesarlo
      const a = this.lp, b = this.rp, act = this.shot || this.carga, rel = act && !act.c.contacto, una = rel ? act.c.una : 9; if (this.puesto) { this.place(ball, dt); return; } if (this.pies) { this.lleva(ball, dt); return; } this.carry(ball, dt, rel, una); const c = ball.p; this.holdW = Math.min(1, this.holdW + dt * 9); let ax = V.sub(a, b); if (V.len(ax) < .05) ax = this.L([1, 0, 0]); ax = V.norm(ax); const one = rel && this.t > una, wr = this.holdW, wl = one ? Math.max(0, 1 - (this.t - una) * 10) : this.holdW; if (act) { ik.l = damp(ik.l, wl, 30, dt); ik.r = wr; } else { ik.l = Math.min(wl, ik.l + dt * 8); ik.r = Math.min(wr, ik.r + dt * 8); }          // tras atrapar con una mano, la otra llega a asegurar el balón
      const back = one ? V.norm(V.lerp(V.mul(ax, -1), V.sub(b, c), smooth(una, una + .12, this.t))) : V.mul(ax, -1); const pl = V.mad(c, ax, R + .004), pr = V.mad(c, back, R + .004), li = !act && (this.rot.l || this.rot.r); G_.reach('l', li ? this.lleva_('l', pl, dt) : pl, V.mul(ax, -1), ik.l); G_.reach('r', li ? this.lleva_('r', pr, dt) : pr, V.mul(back, -1), ik.r); return;
    }
    this.holdW = 0; const canReach = ball.free && this.cool <= 0 && (this.state === 'estirada' || this.state === 'atajada' || (this.state === 'mover' && this.awareT > .12)) && !this.shot;
    if (canReach) { // punto futuro del balón más cercano a cada hombro
      const S = V.lerp(G_.X[G_.ix.upperarm_l], G_.X[G_.ix.upperarm_r], .5); [B, soon] = encuentro(path, S, .58, .5);          // lo espera por delante del cuerpo, con los brazos a medio estirar
      if (B && soon === 0 && V.dot(ball.v, V.sub(ball.p, S)) > 0 && V.len(ball.v) > 5) B = null;          // ya pasó: los brazos no lo persiguen
      const m = this.manos || (B && this.state !== 'mover' && ball.v[2] * this.side > 2 && soon < .4 ? this.manos = this.decide({ ...(this.read(ball, path) || { x: B[0], y: B[1], t: soon }), sp: V.len(ball.v) }, this.state === 'estirada') : null);          // se lanzó antes de ver el balón: elige las manos cuando lo ve venir
      if (B && V.dist(B, S) < (m && m.n === 1 ? 1.22 : 1.05)) { const w = smooth(.36, .08, soon) * (this.state === 'mover' ? .75 : 1); tl = m && (m.n === 0 || m.n === 1 && m.s !== 'l') ? 0 : w; tr = m && (m.n === 0 || m.n === 1 && m.s !== 'r') ? 0 : w; } else B = null;
    }
    const q = this.tras; if (q && !this.shot) { q.t -= dt; if (q.t > 0) { B = q.B = V.mad(q.B, q.v, dt); q.v = V.mul(q.v, Math.exp(-14 * dt)); tl = q.l; tr = q.r; } else this.tras = null; }          // después de desviar, el brazo termina el gesto antes de recogerse
    for (const [s, w] of [['l', tl], ['r', tr]]) { const a = ik[s], b = damp(a, w, w > a ? 22 : 9, dt); if (b > a) { ik.v[s] = Math.min(ik.v[s] + 120 * dt, 10); ik[s] = Math.min(b, a + ik.v[s] * dt); } else { ik.v[s] = 0; ik[s] = b; } }          // el brazo acelera: no salta hacia el balón
    if (B) this.B = this.B ? V.lerp(this.B, B, 1 - Math.exp(-28 * dt)) : B.slice(); else if (ik.l + ik.r < .02) { this.B = null; this.nb = null; if (this.state === 'mover') this.manos = null; }
    if (this.B && ik.l + ik.r > .01) {
      if (!this.nb || !this.tras && B && canReach) this.nb = V.len(ball.v) > 1 ? V.norm(V.mul(ball.v, -1)) : V.norm(V.sub(ball.p, G_.X[G_.ix.spine_03])); const m = this.manos, n = this.nb, right = V.norm(V.sub(G_.X[G_.ix.upperarm_l], G_.X[G_.ix.upperarm_r])), fuera = m && !m.atrapa;
      for (const s of 'lr') { // atrapar: las palmas envuelven el balón por detrás. Desviar: la palma firme mira hacia afuera del arco, y hacia arriba si el tiro es alto
        if (ik[s] < .01) { this.rot[s] = null; continue; } const side = V.mul(right, s === 'l' ? 1 : -1), off = V.norm(fuera ? V.add(V.mul(n, -1), V.add(V.mul(side, m.n === 2 ? .45 : 0), [-m.dir * (m.n === 1 ? .62 : .3), m.y > 1.5 ? -.55 : m.y < .5 ? 0 : -.12, 0])) : m && m.n === 1 ? V.add(V.mul(n, -1), [-m.dir * .12, 0, 0]) : V.add(V.mul(n, -.8), V.mul(side, .75))); let P = V.mad(this.B, off, R + .008); P = this.lleva_(s, P, dt);
        if (m && m.n === 1 && m.s === s) { const d = V.dist(P, G_.X[G_.ix['upperarm_' + s]]); if (d > .56) G_.estira(s, P, .26 * smooth(.56, .8, d) * ik[s]); } G_.reach(s, P, V.mul(off, -1), ik[s], ik[s] * .8);
      }
    }
  }
  /** punto local donde el empeine golpea, según la potencia mezclada */
  footAt(c) { const b = c.base || c.name, f = this.C[b + '_f']; let m = c.base ? c.mc : V.lerp(c.mc, f.mc, this.pw); if (this.toque) { const W = PESOS(this.toque), k = lerp(.65, 1, this.pw); for (const n in W) { const v = this.C[b + '_' + n]; if (v) m = V.mad(m, V.sub(v.mc, f.mc), W[n] * k); } } return m; }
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
      const u = smooth(c.contacto - .11, c.contacto - .01, t); if (u > 0) { const q = V.mad(ball.p, this.lado(s.kind), R + .035); q[1] = Math.max(.05, q[1]); this.rig.kick(q, u, c.pie); }
      if (t >= c.contacto) { s.hit = s.done = true; const f = this.rig.empeine(c.pie); this.gap = V.dist(f, ball.p) - R; if (V.dist(f, ball.p) < .45) this.fire(ball, ball.p.slice()); else { this.has = this.pies = false; ball.free = true; this.puesto = null; } } }
    else if (t < c.contacto + .05) { const u = 1 - smooth(c.contacto, c.contacto + .05, t); if (u > 0 && s.last) this.rig.kick(s.last, u, c.pie); }
    if (!s.last && s.hit) s.last = this.rig.empeine(c.pie);
  }
  /** balón a los pies: rueda por el césped delante del arquero y lo acompaña si camina */
  lleva(ball, dt) {
    const T = this.wd(this.zurdo ? [-AL_PIE[0], AL_PIE[1], AL_PIE[2]] : AL_PIE), a = ball.p, b = [damp(a[0], T[0], 13, dt), Math.max(R, damp(a[1], R, 18, dt)), damp(a[2], T[2], 13, dt)], d = [b[0] - a[0], 0, b[2] - a[2]], l = Math.hypot(d[0], d[2]); ball.p = b; ball.v = [0, 0, 0]; ball.w = [0, 0, 0]; if (l > 1e-5) ball.q = norm4(Q.mul(Q.axis([d[2] / l, 0, -d[0] / l], l / R), ball.q));
    this.holdW = 0; this.ik.l = damp(this.ik.l, 0, 12, dt); this.ik.r = damp(this.ik.r, 0, 12, dt); this.B = null;
  }
  /** balón colocado en el suelo antes del remate */
  place(ball, dt) { const q = this.puesto; q.q = Math.min(1, q.q + dt * 9); const u = q.q * q.q * (3 - 2 * q.q), y = q.from[1] + (R - q.from[1]) * q.q * q.q; ball.p = [lerp(q.from[0], q.w[0], u), y, lerp(q.from[2], q.w[2], u)]; ball.v = [0, 0, 0]; ball.w = [0, 0, 0]; this.holdW = 0; const w = 1 - q.q; this.ik.l = this.ik.r = w; if (w > 0) { const ax = V.norm(V.sub(this.lp, this.rp)); this.rig.reach('l', V.mad(ball.p, ax, R + .004), V.mul(ax, -1), w); this.rig.reach('r', V.mad(ball.p, ax, -R - .004), ax, w); } }
  /** el balón sostenido sigue a las manos con un muelle: llega a ellas, no aparece en ellas */
  carry(ball, dt, one, una) {
    const act_ = this.shot || this.carga;          // al armar el tiro el gesto ya lo lleva por fuera; si no, el cuerpo no deja que el balón entre en el pecho
    let T = V.lerp(this.lp, this.rp, .5); const u1 = this.una; if (u1) { u1.t += dt; T = V.lerp(V.mad(u1.s === 'l' ? this.lp : this.rp, this.rig.palmN(u1.s), R + .004), T, smooth(.08, .42, u1.t)); if (u1.t > .42) this.una = null; } if (one && this.t > una) T = V.lerp(T, V.mad(this.rp, this.rawN, R + .004), smooth(una, una + .13, this.t));
    if (one && this.t > una) { const X = this.rig.X, ix = this.rig.ix, a = X[ix.lowerarm_r], u = V.sub(X[ix.hand_r], a), q = V.mad(a, u, clamp(V.dot(V.sub(T, a), u) / V.dot(u, u), 0, 1)), d = V.sub(T, q), l = V.len(d), m = R + .045; if (l < m && l > 1e-3) T = V.mad(q, d, m / l); }          // en la palma, pero sin meterse en el antebrazo
    const o = lerp(20, one && this.shot ? 150 : 60, this.holdW), x = V.sub(ball.p, T), e = Math.exp(-o * dt), vr = V.sub(ball.v, this.hv || [0, 0, 0]), k = V.mul(V.mad(vr, x, o), dt), q0 = ball.p; ball.p = V.add(T, V.mul(V.add(x, k), e)); ball.v = V.add(this.hv || [0, 0, 0], V.mul(V.sub(vr, V.mul(k, o)), e)); this.hv = this.lastT ? V.mul(V.sub(T, this.lastT), 1 / Math.max(dt, .004)) : [0, 0, 0]; const l = V.len(this.hv); if (l > 14) this.hv = V.mul(this.hv, 14 / l); this.lastT = T;
    ball.p = this.rig.fuera(ball.p, act_ ? R * .9 : R * .95, true); if (ball.p[1] < R) ball.p[1] = R; const g = this.rig.G[this.rig.ix.hand_r]; if (this.gq) ball.q = norm4(Q.mul(Q.mul(g, Q.conj(this.gq)), ball.q)); this.gq = g.slice();          // el balón gira con la mano que lo sujeta
  }
  /** velocidad de manos y cuerpo para que los rebotes usen el movimiento real */
  track(dt) {
    const X = this.rig.X, k = 1 / Math.max(dt, .004), f = (o, p, n, v) => { if (!this.first) { o[v] = V.mul(V.sub(n, o[p]), k); const l = V.len(o[v]); if (l > 14) o[v] = V.mul(o[v], 14 / l); } o[p] = n.slice(); }; for (const b of this.bodies) { f(b, 'pa', X[b.a], 'va'); f(b, 'pb', X[b.b], 'vb'); } for (const s of 'lr') { const h = this.hands[s]; f(h, 'p', this.rig.palmPos(s), 'v'); h.f = this.rig.palmF(s); h.n = this.rig.palmN(s); } this.first = false;
  }
  /** colisión del balón contra guantes y cuerpo. Devuelve 'atrapa' | 'desvia' | null */
  collide(ball) {
    if (!ball.free) return null; let res = null; const own = ball.lastBy === this && (this.cool > 0);
    if (own) return null; if (Math.hypot(ball.p[0] - this.p[0], ball.p[2] - this.p[2]) > 3.2) return null;
    for (const s of 'lr') { // el guante es una placa del tamaño de la mano: el balón rebota donde de verdad la toca
      const h = this.hands[s], e = V.sub(ball.p, h.p); if (V.dot(e, e) > .06) continue; const w = V.cross(h.n, h.f), a = V.dot(e, h.f), c = V.dot(e, w), q = V.add(V.mul(h.f, clamp(a, -GUANTE[0], GUANTE[0])), V.mul(w, clamp(c, -GUANTE[1], GUANTE[1]))), d = V.sub(e, q), l = V.len(d), rr = R + GUANTE[2]; if (l >= rr) continue;
      const o = this.hands[s === 'l' ? 'r' : 'l'], rel = V.sub(ball.v, h.v), sp = V.len(rel), n = l > 1e-4 ? V.mul(d, 1 / l) : h.n, m = this.manos, dos = V.dist(ball.p, o.p) < .36;
      const frente = clamp(-V.dot(rel, n) / Math.max(sp, .1), 0, 1), palma = V.dot(n, h.n), punta = clamp((Math.abs(a) - .05) / .06, 0, 1);          // qué tan de lleno llega, si da en la palma y si solo lo tocan los dedos
      if (this.tried <= 0 || sp < 5) { // una sola oportunidad de quedárselo por intento
        this.tried = 1; const lim = (this.state === 'estirada' ? 18 : 23) * this.skill * AMB.guante, dosM = dos && (!m || m.n === 2), carga = sp * (1.45 - .45 * frente) * (1 + .25 * punta * (dosM ? 0 : 1)) / lim, aguanta = dosM ? 1.42 : .80, limpio = palma > .15 || dosM, si = limpio && carga < aguanta && (m ? m.atrapa || carga < aguanta * .45 : dos);
        if (!(m && m.despeja) && (sp < 5.5 || ball.lastBy === null || si)) { this.toco = s; return 'atrapa'; } }
      const vn = V.dot(rel, n); ball.p = V.add(V.add(h.p, q), V.mul(n, rr)); if (vn < 0) { const blando = smooth(.05, .5, frente); const punos = m && m.punos, saca = m && !m.atrapa && !punos; /* agarrar cede: si se le escapa, el balón muere cerca. Desviar empuja hacia fuera. Los puños lo devuelven lejos */ ball.hit(n, vn, punos ? .66 : saca ? lerp(.42, .54, punta) : lerp(.20, .40, palma > 0 ? 1 - blando : .8), .5); ball.v = V.add(ball.v, V.mul(h.v, (punos ? .5 : saca ? .32 : .10) * blando)); if (saca) { ball.v[0] += m.dir * (1.2 + sp * .07) * blando; if (m.y > 1.6) ball.v[1] += 1.4 * blando; } if (ball.v[2] * this.side > 0 && Math.abs(ball.v[2]) > 3) ball.v[2] *= lerp(.80, .52, blando); ball.lastBy = this; this.toque_ = punos ? 'punos' : 'mano'; ball.emit('guante', sp * (.35 + .65 * frente)); this.tras = { t: .15, B: ball.p.slice(), v: V.mul(n, 1.1 * blando), l: this.ik.l > .35 ? 1 : 0, r: this.ik.r > .35 ? 1 : 0 }; this.empuje(rel, .5 * frente); res = 'desvia'; }
    }
    if (res) return res; const mm = this.manos, abraza = mm && mm.n === 2 && mm.atrapa && this.tried === 0 && this.state === 'atajada' && ['l', 'r'].every(s => V.dist(ball.p, this.hands[s].p) < .46);
    for (const [j, b] of this.bodies.entries()) { const d = V.sub(b.pb, b.pa), t = clamp(V.dot(V.sub(ball.p, b.pa), d) / Math.max(V.dot(d, d), 1e-6), 0, 1), c = V.mad(b.pa, d, t), n = V.sub(ball.p, c), l = V.len(n), rr = R + b.r; if (l >= rr || l < 1e-4) continue; if (ball.lastBy === null && c[1] > .7) return 'atrapa'; if (abraza && (j < 3 || j > 8)) { this.tried = 1; return 'atrapa'; } /* contra el pecho y con los dos brazos alrededor, lo embolsa */ const u = V.mul(n, 1 / l), v = V.lerp(b.va, b.vb, t), vn = V.dot(V.sub(ball.v, v), u); ball.p = V.mad(c, u, rr); if (vn < 0) { ball.hit(u, vn, b.e, .4); this.toque_ = j < 9 && j > (mm && mm.n === 0 ? 2 : 4) ? 'pie' : 'cuerpo'; this.empuje(V.sub(ball.v, v), Math.min(1, -vn / 20)); ball.lastBy = this; if (vn < -2) ball.emit('cuerpo', -vn); res = 'desvia'; } }
    return res;
  }
  /** el golpe del balón echa el tronco hacia atrás un instante */
  empuje(v, k) { for (const [i, j] of [[0, 0], [1, 2]]) this.cu.acc[i] = clamp(this.cu.acc[i] + v[j] * .34 * k, -16, 16); }
  grab(ball) { this.empuje(ball.v, 1); this.B = this.nb = null; const m = this.manos; this.una = !this.has && m && m.n === 1 && this.toco ? { s: this.toco, t: 0 } : null; this.toco = null; this.tras = null; this.manos = null; this.has = true; this.pies = false; this.toque = null; this.carga = null; this.puesto = null; this.gq = null; ball.free = false; this.lastT = null; this.hv = [0, 0, 0]; this.shot = null; this.holdW = Math.max(this.ik.l, this.ik.r, .3); this.cool = 0; ball.w = [0, 0, 0]; }
  rewind(dt) { const f = (p, v) => { p[0] -= v[0] * dt; p[1] -= v[1] * dt; p[2] -= v[2] * dt; }; for (const b of this.bodies) { f(b.pa, b.va); f(b.pb, b.vb); } for (const s of 'lr') f(this.hands[s].p, this.hands[s].v); }
  advance(h) { this.rewind(-h); }
  feet() { const X = this.rig.X, i = this.rig.ix; return [X[i.foot_l], X[i.foot_r], X[i.pelvis]]; }
}

/** Dónde recibir el balón: el punto exacto de su trayectoria en que entra en la esfera de radio `r` alrededor de `S` o, si no llega a entrar, el más cercano. Devuelve [punto, segundos que faltan].
    La trayectoria viene en puntos separados por decenas de centímetros: eligiendo uno de ellos, las manos irían de uno a otro en cada fotograma */
function encuentro(path, S, r, tmax) {
  let B = null, t = 9, m = 9; if (!path.length) return [B, t]; const P = q => [q[1], q[2], q[3]], p0 = P(path[0]); if (V.dist(p0, S) <= r) return [p0, path[0][0]];
  for (let i = 1; i < path.length && path[i - 1][0] <= tmax; i++) {
    const a = P(path[i - 1]), b = P(path[i]), d = V.sub(b, a), e = V.sub(a, S), A = V.dot(d, d) || 1e-9, h = V.dot(d, e), x = V.dot(e, e) - r * r, D = h * h - A * x, T = u => lerp(path[i - 1][0], path[i][0], u);
    if (r && D >= 0) { const u = (-h - Math.sqrt(D)) / A; if (u >= 0 && u <= 1) return [V.mad(a, d, u), T(u)]; }
    const u = clamp(-h / A, 0, 1), c = V.mad(a, d, u), l = V.dist(c, S) + T(u) * .3; if (l < m) { m = l; B = c; t = T(u); } }
  return [B, t];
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
