// Rival: solo mira el balón y al jugador (Arquero.visible). No recibe la dirección a la que apunta ni el punto del balón que va a tocar.
// Durante el duelo recuerda por dónde llegaron los tiros anteriores: si se repite un lado lo anticipa, y si el jugador cambia lo toma a contrapié.
import { V, clamp, rnd, gauss, smooth } from './mates.js';
/** mu: segundos de reacción · noise: error al calcular el punto de llegada (m) · vel: rapidez de desplazamiento · apr: cuánto se fía de lo que recuerda · skill: manos · err, pow, miss, wait: su ataque.
    Costumbres opcionales de los rivales de la carrera (carrera.js): apuesta: probabilidad de lanzarse a un lado sin haberlo visto · tarda: < 1 aguanta más antes de estirarse, > 1 se lanza antes · amaga: tamaño de sus pasos mientras el jugador prepara · achica: metros que sale del arco · curva, curvaPie: cuánto efecto busca */
export const NIVEL = { facil: { mu: .42, noise: .42, vel: .92, apr: .4, skill: .82, err: 1.55, pow: [.25, .7], miss: .16, wait: [1.1, 2.2] }, normal: { mu: .30, noise: .26, vel: 1, apr: .7, skill: 1, err: 1.15, pow: [.4, .88], miss: .08, wait: [.7, 1.7] }, dificil: { mu: .21, noise: .18, vel: 1.05, apr: 1, skill: 1.12, err: .8, pow: [.6, .96], miss: .03, wait: [.4, 1.2] } };
/** un tiro cuenta como de un lado si llega a más de esto del centro (m); solo recuerda los últimos `CUANTOS` y cada uno pesa menos que el siguiente */
const LADO = 1, CUANTOS = 8, OLVIDO = .74;
export class IA {
  constructor(k, n) { this.k = k; this.mem = []; this.sigue = null; this.set(n); this.t = 0; this.wait = 1; this.tx = 0; this.last = ''; }
  /** nivel por nombre o perfil de un arquero concreto (rivales.js) */
  set(n) { this.n = typeof n === 'string' ? NIVEL[n] : n; this.k.skill = this.n.skill; this.k.err = this.n.err; this.k.ritmo = this.n.vel; }
  // ---------- memoria del duelo ----------
  olvida(m) { this.mem = Array.isArray(m) ? m.filter(x => x === -1 || x === 0 || x === 1).slice(-CUANTOS) : []; this.sigue = null; this.espero = 0; this.prep = null; }
  /** anota por dónde llegó el último tiro, cuando ya se ha visto llegar */
  anota(x) { this.mem.push(x > LADO ? 1 : x < -LADO ? -1 : 0); if (this.mem.length > CUANTOS) this.mem.shift(); }
  /** sigue con la vista el tiro del jugador; al llegar, pararse o tocarlo alguien, lo recuerda */
  observa(ball, foe) { const q = this.sigue; if (!q) return; const s = this.k.side, vivo = ball.free && ball.lastBy === foe && ball.v[2] * s > .5 && ball.p[2] * s < this.k.st.linea; if (vivo) { q.x = ball.p[0]; q.z = ball.p[2] * s; return; } this.sigue = null; if (q.z > this.k.st.linea * .5) this.anota(q.x); }
  /** lado preferido y confianza 0..1. Hacen falta al menos dos tiros; alternar lados la deja en cero */
  get patron() { const c = [.6, .6, .6]; let w = 1; for (let i = this.mem.length; i--; w *= OLVIDO) c[this.mem[i] + 1] += w; const j = c[2] >= c[0] ? c[2] > c[1] ? 2 : 1 : c[0] > c[1] ? 0 : 1; return { lado: j - 1, conf: this.mem.length < 2 ? 0 : clamp((c[j] / (c[0] + c[1] + c[2]) - .46) / .32, 0, 1) }; }
  /** el jugador acaba de soltar el balón: empieza a contar el tiempo de reacción */
  seen() { const n = this.n; this.react = Math.max(.11, n.mu + gauss() * .055 + (Math.random() < n.miss ? .16 : 0)); this.nx = gauss() * n.noise; this.ny = gauss() * n.noise * .7; this.plan = true; this.sigue = { x: 0, z: -99 };
    const p = this.patron; this.espero = p.lado && Math.random() < p.conf * n.apr ? p.lado : 0; this.fe = p.conf * n.apr;
    if (n.apuesta && !this.espero && Math.random() < n.apuesta) { this.espero = p.lado || Math.sign(rnd(-1, 1)); this.fe = Math.max(this.fe, .6); } }          // se la juega al lado que espera, antes de ver nada
  /** apuesta en marcha: arranca hacia el lado esperado y, al distinguir el balón, acierta (reacciona antes) o queda a contrapié (pierde tiempo y calcula peor) */
  anticipa(ball, path) {
    const k = this.k, e = this.espero; if (ball.age < .07) return; if (ball.age >= this.react * .72) { const i = k.read(ball, path); if (i) { this.espero = 0; if ((i.x - k.p[0]) * e > .25) this.react = ball.age; else { this.react += .06 + .13 * this.fe; this.nx += e * .3 * this.fe; } return; } } k.move = [e * .85, 0];
  }
  update(dt, ball, path, foe) {
    const k = this.k, s = k.side; k.move = [0, 0]; this.t += dt; this.observa(ball, foe); if (this.quieto) { this.guard(0); return; } if (k.has) { if (!this.solo) this.attack(dt, ball, foe); return; } this.init = false; if (k.busy || !ball.free) { if (!k.busy) this.vigila(foe.visible, ball, dt); return; }
    const inc = ball.v[2] * s > 2.5, sp = V.len(ball.v); if (ball.lastBy === foe && this.plan && inc) {
      if (this.espero) this.anticipa(ball, path); if (ball.age < this.react) return; k.awareT = ball.age - this.react + .05; const i = k.read(ball, path); if (!i) return;
      const conf = clamp(i.t / .5, .15, 1), x = i.x + this.nx * conf, y = i.y + this.ny * conf, dx = x - k.p[0], X = 3.95; if (Math.abs(x) > X || y > 2.78) return;       // cree que va fuera
      if (Math.abs(dx) < .82) { k.move = [clamp(dx * 5, -1, 1), 0]; k.auto(ball, path); return; }
      const lead = ((y > .92 ? .45 : .40) / 1.2 + .06) * (this.n.tarda ?? 1); if (i.t <= lead || Math.abs(dx) - (i.t - lead) * 3.2 * this.n.vel < 1.2 && i.t < lead + .12) { k.dive(Math.sign(dx), { ...i, x, y }); this.plan = false; } else k.move = [Math.sign(dx), 0]; return;
    }
    if (ball.lastBy === null && ball.servicio > 0) { if (ball.para && ball.para.k === k) this.goTo(ball.para.p, .1); else this.vigila(foe.visible, ball, dt); return; }          // el saque es para mí: lo espero donde cae, sin irme a cubrir el arco
    k.awareT = 1; k.auto(ball, path); if (k.busy) return; const mine = ball.p[2] * s > .1 || (Math.abs(ball.p[2]) < .5 && sp < 1.2);
    if (mine && sp < 7) this.goTo(k.cruce(ball)); else this.vigila(foe.visible, ball, dt);
  }
  goTo(p, cerca = .5) { const k = this.k, dx = p[0] - k.p[0], dz = p[2] - k.p[2], l = Math.hypot(dx, dz); if (l > cerca) k.move = [dx / l, dz / l]; }
  /** mientras el jugador prepara el tiro: se centra con él, sale a achicar si ve un armado fuerte y a veces se la juega a un lado: el que más se repite si lo hay, o uno al azar */
  vigila(v, ball, dt) {
    if (!v.gesto) { this.prep = null; this.guard(v.tiene ? v.x : ball.p[0]); return; }
    const n = this.n, m = this.patron, fe = m.lado && Math.random() < m.conf * n.apr, q = this.prep || (this.prep = fe ? { t: 0, cuando: rnd(.3, .9), lado: m.lado, cuanto: .25 + .6 * m.conf * n.apr, vuelve: 9 } : { t: 0, cuando: rnd(.35, 1.2), lado: Math.random() < .5 ? Math.sign(rnd(-1, 1)) : 0, cuanto: rnd(.35, .95) * clamp(n.mu * 3, .55, 1.1), vuelve: rnd(.5, 1.2) }); q.t += dt;
    if (q.lado && q.t > q.cuando + q.vuelve) { q.lado = Math.random() < .5 ? 0 : -q.lado; q.cuando = q.t; q.vuelve = rnd(.4, 1); }
    this.guard(v.x, q.t > q.cuando ? q.lado * q.cuanto * (n.amaga ?? 1) : 0, (v.gesto === 'suelo' || v.gesto === 'volea' ? .35 : .2) * v.fuerza + (n.achica || 0));
  }
  guard(x, paso = 0, sale = 0) { const k = this.k, tx = clamp(x * .22, -1.1, 1.1) + Math.sin(this.t * .9) * .18 + paso, tz = k.side * (k.st.linea - .75 - sale), dx = tx - k.p[0], dz = tz - k.p[2]; k.move = [Math.abs(dx) > .12 ? clamp(dx * 2, -.75, .75) : 0, Math.abs(dz) > .12 ? clamp(dz * 2, -.8, .8) : 0]; }
  attack(dt, ball, foe) {
    const k = this.k, n = this.n; if (k.busy || k.vuelve) return; if (!this.init) { this.init = true; this.wait = rnd(...n.wait); this.wx = rnd(-2.3, 2.3); this.wz = rnd(k.zona, k.st.linea - 1.2); if (Math.random() < (n.prisa || .28)) this.wait = rnd(.05, .25), this.rapido = true; else this.rapido = false; this.fake = Math.random() < .35; }
    this.wait -= dt; const dx = this.wx - k.p[0], dz = this.wz * k.side - k.p[2]; k.move = [clamp(dx * 2.5, -.8, .8), clamp(dz * 2.5, -.8, .8)]; if (Math.hypot(dx, dz) < .2) k.move = [0, 0];
    if (this.fake && this.wait < .4) { this.fake = false; this.wx = clamp(-this.wx + rnd(-.5, .5), -2.3, 2.3); this.wait += rnd(.3, .7); }
    if (this.wait <= 0) { // elige zona: suele buscar el lado que el jugador deja libre, pero no siempre
      const side = Math.random() < .68 ? (foe.p[0] > .15 ? -1 : foe.p[0] < -.15 ? 1 : Math.sign(rnd(-1, 1))) : Math.sign(rnd(-1, 1)), hi = Math.random(), aim = [side * rnd(...(n.esquina || [.9, 3.35])), hi < .42 ? rnd(.14, .5) : hi < .72 ? rnd(.7, 1.3) : rnd(1.4, 2.25)]; // varía el gesto y no repite siempre el mismo; a veces se precipita y falla la puntería
      const op = this.rapido ? ['contra', 'contra', 'mano', 'raso'] : n.tiros ? Object.keys(n.tiros).flatMap(k => Array(n.tiros[k]).fill(k)) : ['mano', 'efecto', 'raso', 'volea', 'volea', 'suelo', 'suelo'], pool = op.filter(q => q !== this.last), kind = pool[Math.random() * pool.length | 0]; this.last = kind; if (kind === 'raso') aim[1] = .15; if (Math.random() < n.miss * 1.4) { aim[0] *= rnd(1.15, 1.45); if (kind !== 'raso') aim[1] += rnd(0, .7); }
      k.aimX = aim[0]; k.aimY = aim[1]; k.startShot(kind, aim, .39 + .61 * rnd(...n.pow), kind === 'efecto' || kind === 'suelo' && n.curvaPie ? (Math.random() < .75 ? 1 : -1) * rnd(...(n.curva || [.45, .95])) : kind === 'volea' ? clamp(gauss() * .18, -.4, .4) : kind === 'suelo' ? clamp(.15 + gauss() * .2, -.4, .6) : 0); this.init = false;
    }
  }
}
