// Rival: solo mira el balón y al jugador (Arquero.visible). No recibe la dirección a la que apunta ni el punto del balón que va a tocar.
// Durante el duelo recuerda por dónde llegaron los tiros anteriores: si se repite un lado lo anticipa, y si el jugador cambia lo toma a contrapié.
import { V, clamp, rnd, gauss, smooth } from './mates.js';
/** mu: segundos de reacción · noise: error al calcular el punto de llegada (m) · vel: rapidez de desplazamiento · apr: cuánto se fía de lo que recuerda · skill: manos · err, pow, miss, wait: su ataque.
    Costumbres opcionales de los rivales de la carrera (carrera.js): apuesta: probabilidad de lanzarse a un lado sin haberlo visto · tarda: < 1 aguanta más antes de estirarse, > 1 se lanza antes · amaga: tamaño de sus pasos mientras el jugador prepara · achica: metros que sale del arco · curva, curvaPie: cuánto efecto busca */
export const NIVEL = { facil: { mu: .42, noise: .42, vel: .92, apr: .4, skill: .82, err: 1.55, pow: [.25, .7], miss: .16, wait: [1.1, 2.2] }, normal: { mu: .30, noise: .26, vel: 1, apr: .7, skill: 1, err: 1.15, pow: [.4, .88], miss: .08, wait: [.7, 1.7] }, dificil: { mu: .21, noise: .18, vel: 1.05, apr: 1, skill: 1.12, err: .8, pow: [.6, .96], miss: .03, wait: [.4, 1.2] } };
/** un tiro cuenta como de un lado si llega a más de esto del centro (m); solo recuerda los últimos `CUANTOS` y cada uno pesa menos que el siguiente */
const LADO = 1, CUANTOS = 8, OLVIDO = .74;
/** Personalidades: cómo juega cada rival, aparte de sus números. Cada una tiene una costumbre que se puede aprender y una grieta para aprovecharla.
    alturas: frecuencia de tiros [bajos, medios, altos] · busca: cuánto se fija en el lado que dejas libre · fiel: cuánto repite el lado por donde acaba de marcar · prefiere: cuánto tira a su lado favorito · finta: pasos falsos antes de tirar · zona: metros [desde, hasta] por delante de su arco al tirar
    fuerte, debil: 'bajo' | 'alto' | 'veloz': tiros que lee mejor o peor · adelanta: metros que tarda en deshacer después de atacar · oportunidad: espera a verte descolocado · potencia: cambia la fuerza de un tiro a otro · prisa, pow, wait, achica, tarda, amaga, apuesta y esquina: como en NIVEL */
export const PERSONAS = {
  agresivo: { n: 'Agresivo', lema: 'Busca marcar rápido y arriesga.', clave: 'Tira enseguida y queda adelantado: ataja y responde al momento, a su espalda.', x: { alturas: [.38, .34, .28], busca: .5, fiel: .6, prefiere: .6, finta: .12, zona: [4.6, 5.6], adelanta: 1.9, prisa: .55, ritmo: .6, fuerza: .08, achica: .45, fallo: 1.5 } },
  preciso: { n: 'Preciso', lema: 'Coloca cada tiro junto a un palo.', clave: 'Va a los postes y casi nunca al centro. Pégale fuerte: los tiros veloces le ganan.', x: { alturas: [.5, .22, .28], busca: .62, fiel: .25, prefiere: .66, finta: .2, zona: [2.6, 5], prisa: .08, ritmo: 1.2, fuerza: -.07, esquina: [2.45, 3.3], fallo: .45, debil: 'veloz' } },
  defensivo: { n: 'Defensivo', lema: 'Primero ataja. Después espera su oportunidad.', clave: 'Ataca si te ve descolocado: vuelve al centro. Aguanta hasta tarde, así que busca los palos.', x: { alturas: [.45, .4, .15], busca: .95, fiel: .2, prefiere: .5, finta: .08, zona: [1.2, 2.4], prisa: .04, ritmo: 1.35, fuerza: -.04, oportunidad: 1.15, tarda: .82, amaga: .3, calma: .84, fallo: .8 } },
  impredecible: { n: 'Impredecible', lema: 'Cambia de lado, de altura y de fuerza.', clave: 'No intentes adivinarlo: espera a ver el balón. Se precipita más que los demás.', x: { alturas: [.34, .33, .33], busca: .35, fiel: 0, prefiere: .5, finta: .6, zona: [1.4, 5.6], potencia: .34, prisa: .36, amaga: 1.4, apuesta: .28, cambia: .75, fallo: 1.35 } },
  bajo: { n: 'Especialista en tiros bajos', lema: 'Todo a ras de césped.', clave: 'Casi todo viene a ras: estírate pronto a los lados. A él, tírale arriba.', x: { alturas: [.86, .1, .04], busca: .6, fiel: .5, prefiere: .62, finta: .25, zona: [2, 5], prisa: .22, ritmo: 1, fuerza: .03, fuerte: 'bajo', debil: 'alto', fallo: .9 } },
  alto: { n: 'Especialista en tiros altos', lema: 'Siempre arriba.', clave: 'Salta: casi todo viene por arriba. A él, tírale raso.', x: { alturas: [.05, .16, .79], busca: .6, fiel: .5, prefiere: .62, finta: .25, zona: [2, 5], prisa: .22, ritmo: 1, fuerza: .05, fuerte: 'alto', debil: 'bajo', fallo: .95 } }
};
/** viste un perfil de NIVEL con una personalidad. `propio` son costumbres del rival concreto, que mandan sobre las de su personalidad */
export function viste(q, per, propio = {}, lado = 1) {
  const x = PERSONAS[per].x, o = { ...q, ...x, ...Object.fromEntries(Object.entries(propio).filter(e => e[1] !== undefined)), per, favorito: lado };
  o.miss = q.miss; o.esquina = propio.esquina || (x.esquina ? x.esquina.map((v, i) => (v + q.esquina[i]) / 2 + (i ? 0 : .25)) : q.esquina); o.prisa = propio.prisa ?? (x.prisa + (q.prisa ?? .28)) / 2; o.wait = q.wait.map(v => Math.max(.25, v * (x.ritmo ?? 1))); o.pow = q.pow.map(v => clamp(v + (x.fuerza || 0), .08, .97)); o.noise = q.noise * (x.calma || 1); return o;
}
export class IA {
  constructor(k, n) { this.k = k; this.mem = []; this.sigue = null; this.set(n); this.t = 0; this.wait = 1; this.tx = 0; this.last = ''; this.adel = 0; this.tiro = null; this.exito = 0; this.ultimo = 0; this.visto = { n: 0, bajo: 0, alto: 0, izq: 0, der: 0, palo: 0, rapido: 0 }; }
  /** nivel por nombre o perfil de un arquero concreto (rivales.js) */
  set(n) { this.n = typeof n === 'string' ? NIVEL[n] : n; this.k.skill = this.n.skill; this.k.err = this.n.err; this.k.ritmo = this.n.vel; }
  // ---------- memoria del duelo ----------
  olvida(m) { this.mem = Array.isArray(m) ? m.filter(x => x === -1 || x === 0 || x === 1).slice(-CUANTOS) : []; this.sigue = null; this.espero = 0; this.prep = null; this.adel = 0; this.tiro = null; this.exito = 0; this.ultimo = 0; for (const c in this.visto) this.visto[c] = 0; }
  /** anota por dónde llegó el último tiro, cuando ya se ha visto llegar */
  anota(x) { this.mem.push(x > LADO ? 1 : x < -LADO ? -1 : 0); if (this.mem.length > CUANTOS) this.mem.shift(); }
  /** sigue con la vista el tiro del jugador; al llegar, pararse o tocarlo alguien, lo recuerda */
  observa(ball, foe) { const q = this.sigue; if (!q) return; const s = this.k.side, vivo = ball.free && ball.lastBy === foe && ball.v[2] * s > .5 && ball.p[2] * s < this.k.st.linea; if (vivo) { q.x = ball.p[0]; q.z = ball.p[2] * s; return; } this.sigue = null; if (q.z > this.k.st.linea * .5) this.anota(q.x); }
  /** cómo acabó su último tiro: algunos insisten por donde marcaron y otros cambian después de una atajada */
  resultado(gol) { const q = this.tiro; if (!q) return; this.tiro = null; this.exito = gol ? q.lado : this.exito === q.lado ? 0 : this.exito; }
  /** al ver el balón, sus manías: hay tiros que lee bien y tiros que le cuestan. Solo usa lo que ya se ve en ese momento */
  juzga(i) { const n = this.n, z = i.y < .75 ? 'bajo' : i.y > 1.3 ? 'alto' : '', es = t => t && (t === z || t === 'veloz' && i.sp > 25); this.juzgado = true; if (es(n.debil)) { this.react += .075; this.nx *= 1.5; this.ny *= 1.5; this.lento = 1; } else if (es(n.fuerte)) { this.nx *= .7; this.ny *= .7; } }
  /** lado preferido y confianza 0..1. Hacen falta al menos dos tiros; alternar lados la deja en cero */
  get patron() { const c = [.6, .6, .6]; let w = 1; for (let i = this.mem.length; i--; w *= OLVIDO) c[this.mem[i] + 1] += w; const j = c[2] >= c[0] ? c[2] > c[1] ? 2 : 1 : c[0] > c[1] ? 0 : 1; return { lado: j - 1, conf: this.mem.length < 2 ? 0 : clamp((c[j] / (c[0] + c[1] + c[2]) - .46) / .32, 0, 1) }; }
  /** el jugador acaba de soltar el balón: empieza a contar el tiempo de reacción */
  seen() { const n = this.n; this.react = Math.max(.11, n.mu + gauss() * .055 + (Math.random() < n.miss ? .16 : 0)); this.nx = gauss() * n.noise; this.ny = gauss() * n.noise * .7; this.plan = true; this.juzgado = false; this.pierna = Math.random() < .6; this.sigue = { x: 0, z: -99 };
    const p = this.patron; this.espero = p.lado && Math.random() < p.conf * n.apr ? p.lado : 0; this.fe = p.conf * n.apr;
    if (n.apuesta && !this.espero && Math.random() < n.apuesta) { this.espero = p.lado || Math.sign(rnd(-1, 1)); this.fe = Math.max(this.fe, .6); } }          // se la juega al lado que espera, antes de ver nada
  /** apuesta en marcha: arranca hacia el lado esperado y, al distinguir el balón, acierta (reacciona antes) o queda a contrapié (pierde tiempo y calcula peor) */
  anticipa(ball, path) {
    const k = this.k, e = this.espero; if (ball.age < .07) return; if (ball.age >= this.react * .72) { const i = k.read(ball, path); if (i) { this.espero = 0; if ((i.x - k.p[0]) * e > .25) this.react = ball.age; else { this.react += .06 + .13 * this.fe; this.nx += e * .3 * this.fe; } return; } } k.move = [e * .85, 0];
  }
  update(dt, ball, path, foe) {
    const k = this.k, s = k.side; k.move = [0, 0]; this.t += dt; this.adel = Math.max(0, this.adel - dt * 1.15); this.observa(ball, foe); if (this.quieto) { this.guard(0); return; } if (k.has) { if (!this.solo) this.attack(dt, ball, foe); return; } this.init = false; if (k.busy || !ball.free) { if (!k.busy) this.vigila(foe.visible, ball, dt); return; }
    const inc = ball.v[2] * s > 2.5, sp = V.len(ball.v); if (ball.lastBy === foe && this.plan && inc) {
      if (this.espero) this.anticipa(ball, path); if (ball.age < this.react) return; k.awareT = ball.age - this.react + .05; const i = k.read(ball, path); if (!i) return; if (!this.juzgado) { this.juzga(i); if (ball.age < this.react) return; }
      const conf = clamp(i.t / .5, .15, 1), x = i.x + this.nx * conf, y = i.y + this.ny * conf, dx = x - k.p[0], X = 3.95; if (Math.abs(x) > X || y > 2.78) return;       // cree que va fuera
      if (Math.abs(dx) < (this.pierna && y < .5 && i.sp > 15 ? 1.08 : .82)) { k.move = [clamp(dx * 5, -1, 1), 0]; k.auto(ball, path); return; }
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
  guard(x, paso = 0, sale = 0) { const k = this.k, tx = clamp(x * .22, -1.1, 1.1) + Math.sin(this.t * .9) * .18 + paso, tz = k.side * (k.st.linea - .75 - Math.max(sale, this.adel)), dx = tx - k.p[0], dz = tz - k.p[2]; k.move = [Math.abs(dx) > .12 ? clamp(dx * 2, -.75, .75) : 0, Math.abs(dz) > .12 ? clamp(dz * 2, -.8, .8) : 0]; }
  /** a qué lado tira: insiste donde marcó, busca el hueco o va a su lado favorito, según su personalidad */
  lado(foe) {
    const n = this.n, h = foe.p[0] > .15 ? -1 : foe.p[0] < -.15 ? 1 : 0, r = Math.random; if (!n.per) return r() < .68 && h ? h : Math.sign(rnd(-1, 1)); if (this.caza && h) return h; if (this.exito && r() < n.fiel) return this.exito; if (n.cambia && this.ultimo && r() < n.cambia) return -this.ultimo;
    if (h && Math.abs(foe.p[0]) > .45 && r() < n.busca) return h; return r() < n.prefiere ? n.favorito : -n.favorito;
  }
  /** lo que ya se ha podido ver de él en este partido, en una frase. Sin tres tiros no hay nada que concluir */
  get lectura() {
    const v = this.visto, L = []; if (v.n < 3) return ''; const u = q => v[q] / v.n; if (u('bajo') >= .6) L.push('tira bajo'); else if (u('alto') >= .5) L.push('tira arriba'); if (u('palo') >= .75) L.push('busca los palos'); if (u('izq') >= .65) L.push('prefiere tu izquierda'); else if (u('der') >= .65) L.push('prefiere tu derecha'); if (u('rapido') >= .5) L.push('dispara enseguida');
    return L.length ? `En ${v.n} tiros: ${L.join(', ')}` : `En ${v.n} tiros: cambia de lado y de altura`;
  }
  attack(dt, ball, foe) {
    const k = this.k, n = this.n; if (k.busy || k.vuelve) return; if (!this.init) { this.init = true; this.resultado(false); this.wait = rnd(...n.wait); this.wx = rnd(-2.3, 2.3); this.wz = n.zona ? clamp(k.st.linea - rnd(...n.zona), k.zona, k.st.linea - 1.2) : rnd(k.zona, k.st.linea - 1.2); if (Math.random() < (n.prisa ?? .28)) this.wait = rnd(.05, .25), this.rapido = true; else this.rapido = false; this.fake = Math.random() < (n.finta ?? .35); this.caza = false; this.tengo = 0; }
    this.tengo += dt; if (n.oportunidad && this.tengo > .35 && this.wait > .12 && (Math.abs(foe.p[0]) > n.oportunidad || foe.diving)) { this.caza = true; this.wait = .1; this.fake = false; }          // te ve fuera de sitio: no espera más
    this.wait -= dt; const dx = this.wx - k.p[0], dz = this.wz * k.side - k.p[2]; k.move = [clamp(dx * 2.5, -.8, .8), clamp(dz * 2.5, -.8, .8)]; if (Math.hypot(dx, dz) < .2) k.move = [0, 0];
    if (this.fake && this.wait < .4) { this.fake = false; this.wx = clamp(-this.wx + rnd(-.5, .5), -2.3, 2.3); this.wait += rnd(.3, .7); }
    if (this.wait <= 0) { // elige zona: suele buscar el lado que el jugador deja libre, pero no siempre
      const f = this.lado(foe), side = f, hi = Math.random(), [h0, h1] = n.alturas || [.42, .30], bajo = hi < h0, aim = [side * rnd(...(n.esquina || [.9, 3.35])), bajo ? rnd(.14, .5) : hi < h0 + h1 ? rnd(.7, 1.3) : rnd(1.4, 2.25)]; // varía el gesto y no repite siempre el mismo; a veces se precipita y falla la puntería
      const op = this.rapido ? ['contra', 'contra', 'mano', 'raso'] : n.tiros ? Object.keys(n.tiros).flatMap(k => Array(n.tiros[k]).fill(k)) : ['mano', 'efecto', 'raso', 'volea', 'volea', 'suelo', 'suelo'], altos = n.alturas && !bajo ? op.filter(q => q !== 'raso') : op, ot = (altos.length ? altos : op).filter(q => q !== this.last), pool = ot.length ? ot : op, kind = pool[Math.random() * pool.length | 0]; this.last = kind; if (kind === 'raso') aim[1] = .15; if (Math.random() < n.miss * 1.4 * (n.fallo ?? 1)) { aim[0] *= rnd(1.15, 1.45); if (kind !== 'raso') aim[1] += rnd(0, .7); }
      k.aimX = aim[0]; k.aimY = aim[1]; const pw = clamp(rnd(...n.pow) + (n.potencia ? rnd(-1, 1) * n.potencia : 0), .04, 1); this.tiro = { lado: side }; this.ultimo = side; this.adel = n.adelanta || 0; { const v = this.visto; v.n++; v[aim[0] < 0 ? 'izq' : 'der']++; if (aim[1] < .75) v.bajo++; else if (aim[1] > 1.3) v.alto++; if (Math.abs(aim[0]) > 2.4) v.palo++; if (this.rapido) v.rapido++; }
      k.startShot(kind, aim, .39 + .61 * pw, kind === 'efecto' || kind === 'suelo' && n.curvaPie ? (Math.random() < .75 ? 1 : -1) * rnd(...(n.curva || [.45, .95])) : kind === 'volea' ? clamp(gauss() * .18, -.4, .4) : kind === 'suelo' ? clamp(.15 + gauss() * .2, -.4, .6) : 0); this.init = false;
    }
  }
}
