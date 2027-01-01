// Escenas fuera del partido: menú, vestuario, presentación y premiación. Cada una coloca a los arqueros y decide la cámara de cada instante.
import { V, clamp, lerp, damp, smooth } from './mates.js';
const PI = Math.PI;
/** corre el encuadre para que el sujeto quede a la derecha (off > 0) o a la izquierda de la pantalla, donde la interfaz deja sitio */
export const encuadra = (eye, tgt, fov, off, asp) => { const d = V.sub(tgt, eye), l = Math.hypot(d[0], d[2]) || 1, k = -off * Math.tan(fov / 2) * asp * V.len(d); return { eye, tgt: [tgt[0] - d[2] / l * k, tgt[1], tgt[2] + d[0] / l * k], fov }; };
const plano = (t, dur, a, b) => { const u = clamp(t / dur, 0, 1); return { eye: V.lerp(a.e, b.e, u), tgt: V.lerp(a.t, b.t, u) }; };
/** 0 en pantallas alargadas (19,5:9), 1 en las cortas (16:9), donde queda menos hueco entre los paneles */
const corto = asp => clamp((2.16 - asp) / .38, 0, 1);
/** `K`: arqueros en escena; `X`: { trofeo: null | posición, balon } que lee el dibujo */
/** gestos de espera: alterna posturas para que nadie se quede congelado */
const VIDA = [['desafio', 6.8], ['espera', 4.6], ['firme', 5.6], ['espera', 3.4]];
const respira = (t, k) => { if (!k || !k.guion) return; let u = t % 20.4, i = 0; while (u >= VIDA[i][1]) u -= VIDA[i++][1]; const c = VIDA[i][0]; if (k.guion.clip !== c && !(k.guion.clip === 'saludo' && t < 2.4)) k.actua(c, { yaw: k.guion.yaw, fade: .5 }); };
/** plano principal de los menús: cámara algo alta, casi todo el fondo es césped. `off` coloca al arquero en la franja libre; el vaivén es lento y corto */
const hero = (t, asp, off, { d = 6.5, alto = 1.95, mira = .95, fov = .365, giro = 0 } = {}) => { const a = giro + Math.sin(t * .23) * .075, y = alto + Math.sin(t * .31) * .05; return encuadra([Math.sin(a) * d, y, 1 + Math.cos(a) * d], [0, mira, 1], fov, off, asp); };
/** encuadre de cada accesorio en la tienda: altura y apertura */
const PLANOS = { cabeza: [1.57, .13], cara: [1.55, .13], cuello: [1.38, .17], brazo: [1.02, .25], antebrazo: [.88, .28], interior: [1.0, .28], piernas: [.40, .26], media: [.16, .23], licra: [.42, .29] };          // algo por debajo de la pieza: la ficha tapa el tercio de abajo
/** vista previa de una atajada en la tienda: el tiro llega, el gesto completo, se levanta y vuelve a su sitio. Alterna los dos lados, así termina donde empezó. El balón pasa por el punto exacto en que el clip pone la mano o el talón */
function muestra(o, k, v, dt, X) {
  const C = k.C, g = k.guion, yaw = v.yaw, va = (n, x = {}) => k.actua(n, { yaw, fade: .16, raiz: true, ...x }); g.yaw = yaw; X.balon = null;
  if (o.sig !== v.fest) { o.sig = v.fest; o.fase = 'espera'; o.tE = .5; o.otro = 0; k.p = [0, 0, 0]; }
  if (!v.fest || !C[v.fest]) return; const n = o.otro ? v.fest.replace('_izq', '_der') : v.fest, c = C[n], acaba = C[g.clip] && g.t >= C[g.clip].dur - .02;
  if (o.fase === 'espera') { if ((o.tE -= dt) <= 0) { o.fase = 'gesto'; va(n, { fade: .1 }); } }
  else if (o.fase === 'gesto') { if (acaba) { const a = c.alza || (c.cae ? 'levantarse_' + n.slice(-3) : null); if (a) { if (!(o.tE > 0)) o.tE = .3; if ((o.tE -= dt) <= 0) { o.fase = 'alza'; va(a); } } else o.fase = 'vuelve'; } }
  else if (o.fase === 'alza') { if (acaba) o.fase = 'vuelve'; }
  if (o.fase === 'vuelve') { const l = Math.hypot(k.p[0], k.p[2]); if (c.talon && l > .08) { const s = Math.min(1.5, l * 4 + .2); k.actua('atras', { yaw, fade: .25, v: [-k.p[0] / l * s, -k.p[2] / l * s] }); } else { o.fase = 'espera'; o.tE = 1.5; o.otro = /_izq$/.test(v.fest) ? 1 - o.otro : 0; k.actua('desafio', { yaw, fade: .4 }); } }
  if (o.fase === 'gesto' || o.fase === 'espera' && o.tE < .3) { // el balón entra a 15 m/s y sale despedido hacia fuera del arco
    if (o.fase === 'espera') o.p0 = k.p.slice(); const q = (o.fase === 'espera' ? -o.tE : k.guion.t) - c.pico, s = /_der$/.test(n) ? -1 : 1, m = c.talon ? V.add(c.mt, [0, .02, .12]) : V.add(c.name.startsWith('mano') ? c.m[s > 0 ? 'l' : 'r'] : c.name.startsWith('refl') ? c.m[s > 0 ? 'l' : 'r'] : [c.m.hx + s * .04, c.m.hy, c.m.hz], [0, .02, .13]);
    const p = q < 0 ? V.add(m, [0, -q * .9 - 4.9 * q * q, -q * 15]) : V.add(m, c.talon ? [q * -1.5, q * 1.5 - 4.9 * q * q, q * 10] : [q * s * 8, q * 2.2 - 4.9 * q * q, q * 4]), a = Math.cos(yaw), b = Math.sin(yaw); if (p[1] > .11 && Math.abs(q) < .9) X.balon = [o.p0[0] + p[0] * a + p[2] * b, p[1], o.p0[2] - p[0] * b + p[2] * a]; X.giro = q * 14; }
  const P = k.rig.X[k.rig.ix.pelvis]; o.cx = damp(o.cx, P[0] + (P[0] - k.p[0]) * .2 + clamp((P[0] - (o.px ?? P[0])) / Math.max(dt, .004), -6, 6) * .13, 12, dt); o.px = P[0];
}
/** vista previa de una patada en la tienda: la carrera completa con el balón en el césped, y vuelve caminando a su sitio */
function patea(o, k, v, dt, X) {
  const c = k.C[v.patea + '_penal'], yaw = v.yaw, g = k.guion, casa = [0, 0, 0], lleva = (q, s) => { for (const e of [k.outA, k.out, k.mix]) { e.p[0] += q[0] * s; e.p[2] += q[1] * s; } }, pon = p => { if (k.raizA) { k.raizA[0] += p[0] - k.p[0]; k.raizA[1] += p[2] - k.p[2]; } k.p = p; }; X.balon = null; if (!c) return;          // `pon`: cambia el origen sin que el cuerpo lo tome por una carrera
  if (o.sig !== v.patea) { o.sig = v.patea; k.yaw = yaw; o.fase = 'espera'; o.tE = .4; o.desde = [k.C[v.patea + '_penal'].pel[0], k.C[v.patea + '_penal'].pel[2]]; const d = k.L([o.desde[0], 0, o.desde[1]]); pon([d[0], 0, d[2]]); k.cu.reinicia(); } g.yaw = yaw; const ini = k.L([o.desde[0], 0, o.desde[1]]);
  if (o.fase === 'espera' && (o.tE -= dt) <= 0) { o.fase = 'gesto'; pon(casa.slice()); lleva(o.desde, 1); k.actua(v.patea + '_penal', { yaw, fade: .25 }); }
  else if (o.fase === 'gesto' && g.t >= c.dur - .05) { const q = [k.out.p[0], k.out.p[2]], d = k.L([q[0], 0, q[1]]); pon(V.add(k.p, d)); lleva(q, -1); o.fase = 'vuelve'; k.actua('atras', { yaw, fade: .3 }); }
  if (o.fase === 'vuelve') { const dx = ini[0] - k.p[0], dz = ini[2] - k.p[2], l = Math.hypot(dx, dz); if (l > .08) { const s = Math.min(2.2, l * 4 + .2); k.actua('atras', { yaw, fade: .3, v: [dx / l * s, dz / l * s] }); } else { o.fase = 'espera'; o.tE = .9; k.actua('espera', { yaw, fade: .35 }); } }
  const p = V.add(casa, k.L([c.mc[0], 0, c.mc[2] + .165])), t = o.fase === 'gesto' ? k.guion.t - c.contacto : o.fase === 'espera' ? -1 : 9; if (t < 0) { X.balon = [p[0], .11, p[2]]; X.giro = 0; } else if (t < .8) { const d = k.L([0, 0, 1]); X.balon = [p[0] + d[0] * t * 15, .11 + t * 3.4 - 4.9 * t * t * .6, p[2] + d[2] * t * 15]; X.giro = t * 16; }
  const P = k.rig.X[k.rig.ix.pelvis]; o.cx = damp(o.cx, P[0] * .75, 7, dt);
}
export const ESCENAS = {
  // portada: el arquero del jugador, con su apodo pintado en el césped
  inicio: {
    dorsal: 1,
    arma(K, X) { const k = K[0]; X.balon = [.74, .11, 1.62]; if (!k) return; k.reset(true); k.p = [0, 0, 1]; k.yaw = -.22; k.actua('desafio', { yaw: -.22, fade: 0 }); },
    paso(t, dt, K) { respira(t, K[0]); },
    cam(t, asp) { return { key: 'in', ...hero(t, asp, .46 + .10 * corto(asp) * -1) }; }
  },
  // un arquero solo: se elige viéndolo en 3D
  elegir: {
    dorsal: 1,
    arma(K, X) { const k = K[0]; X.balon = [.74, .11, 1.62]; if (!k) return; k.reset(true); k.p = [0, 0, 1]; k.yaw = -.12; k.actua('saludo', { yaw: -.12, fade: 0, luego: 'desafio' }); },
    paso(t, dt, K) { if (t > 2.4) respira(t - 2.4, K[0]); },
    cam(t, asp) { return { key: 'el' + (this.off || 0), ...hero(t, asp, this.off || .20, this.plano) }; }
  },
  // tienda: `v` dice qué se enseña (una pieza suelta, el arquero o el estadio) y cuánto lo ha girado el dedo
  tienda: {
    v: { modo: 'objeto', yaw: 0, pitch: 0 },
    arma(K, X) { X.balon = this.v.balon ? [.62, .11, .35] : [0, .11, -200]; this.fest = null; this.tF = -9; this.sig = null; this.cx = 0; const k = K[0]; if (!k) return; k.reset(true); k.p = [0, 0, 0]; k.yaw = 0; k.actua('desafio', { yaw: 0, fade: 0 }); },
    paso(t, dt, K, X) { const k = K[0], v = this.v; if (!k || !k.guion) return; if (v.patea) return patea(this, k, v, dt, X); if (v.ataja) return muestra(this, k, v, dt, X); if (v.fest && (v.fest !== this.fest || t - this.tF > this.dF)) { this.fest = v.fest; this.tF = t; this.dF = Math.max(4.2, k.C[v.fest].dur + 1.4); k.guion = null; k.actua(v.fest, { yaw: v.yaw, fade: .15, luego: 'desafio' }); } else if (!v.fest) this.fest = null; k.guion.yaw = v.yaw; },
    cam(t, asp) {
      const v = this.v, off = .60; if (v.modo === 'estadio') { const a = v.yaw + t * .05; return { key: 'tiE', ...encuadra([Math.sin(a) * 10, 2.6, Math.cos(a) * 10], [-Math.sin(a) * 20, 6.4, -Math.cos(a) * 20], .95, .34, asp) }; }
      if (v.sitio) { const [y, fov] = PLANOS[v.sitio] || [.84, .44]; return { key: 'tiA', ...encuadra([0, y + .18, 7], [0, y, 0], fov, off, asp) }; }          // accesorio: puesto en el arquero y de cerca
      if (v.patea) return { key: 'tiP', ...encuadra([this.cx, 1.7, 7], [this.cx, asp > 1.9 ? -.8 : .1, 0], asp > 1.9 ? .96 : .82, off, asp) };
      if (v.ataja) return { key: 'tiS', ...encuadra([this.cx, 1.5, 7], [this.cx, -.06, 0], .86, off, asp) };          // la cámara acompaña el vuelo
      if (v.modo === 'cuerpo') return { key: 'tiC', ...encuadra([0, 1.35, 7], [0, .84, 0], .44, off, asp) };
      return { key: 'tiO', ...encuadra([0, 1.32, 4.6], [0, 1.04, 0], .42, off, asp) };
    }
  },
  // los dos frente a frente
  duelo: {
    arma(K, X) { K.forEach((k, i) => { const s = i ? 1 : -1; k.reset(true); k.p = [s * .92, 0, .6]; k.yaw = -s * .95; k.actua('desafio', { yaw: -s * .95, fade: 0 }); k.guion.t = i * 1.7; }); X.balon = [0, .11, .95]; }, dorsal: 1,
    cam(t, asp, por) { const a = Math.sin(t * .2) * .12; return { key: 'du', ...encuadra([Math.sin(a) * 7.6, 1.95, .6 + Math.cos(a) * 7.6], [0, .86, .6], .40 + corto(asp) * .07, por ? 0 : -.52 - corto(asp) * .04, asp) }; }
  },
  // la copa en su pedestal, detrás del cuadro
  cuadro: {
    arma(K, X) { X.trofeo = [0, .92, 0]; X.pedestal = true; X.balon = [.55, .11, .5]; },
    cam(t, asp, por) { const a = t * .10; return { key: 'cu', ...encuadra([Math.sin(a) * 2.7, 1.25, Math.cos(a) * 2.7], [0, 1.14, 0], por ? .70 : .52, por ? 0 : .62, asp) }; }
  },
  // presentación corta: un plano para cada uno en su arco
  previa: {
    dur: 3.8,
    arma(K, X, L) { K.forEach((k, i) => { const s = i ? -1 : 1; k.reset(true); k.p = [0, 0, s * (L - 1.2)]; k.yaw = k.yaw0; k.actua('saludo', { yaw: k.yaw0, fade: 0, luego: 'desafio' }); k.guion.t = i ? -1.9 + .35 : .2; if (i) k.guion.t = .01; }); this.b = false; X.balon = [0, .11, 0]; this.L = L; },
    paso(t, dt, K) { if (!this.b && t > 1.9) { this.b = true; K[1].guion.t = .2; } },
    cam(t, asp, por) { const b = t > 1.9, s = b ? -1 : 1, u = b ? t - 1.9 : t, z = s * (this.L - 1.2); return { key: 'pr' + +b, eye: [s * (1.5 - u * .22), .62 + u * .05, z - s * (3.5 - u * .20)], tgt: [0, por ? .8 : .98, z], fov: por ? .95 : .62 }; }
  },
  // semifinal: salen de su arco y se plantan; un plano para cada uno, con sus números, y otro con los dos
  semi: {
    dur: 7.6, foco: t => t < .5 ? 0 : t < 3.3 ? 1 : t < 6.2 ? 2 : 0,
    arma(K, X, L) { this.L = L; this.f = [0, 0]; K.forEach((k, i) => { const s = i ? -1 : 1; k.reset(true); k.p = [0, 0, s * (L - .6)]; k.yaw = k.yaw0; k.actua('entrada', { yaw: k.yaw0, v: [0, -s * 1.3], fade: 0 }); k.guion.t = i * .52; }); X.balon = [0, .11, 0]; },
    paso(t, dt, K) { K.forEach((k, i) => { if (!this.f[i] && Math.abs(k.p[2]) < this.L - (i ? 5.2 : 3)) { this.f[i] = 1; k.actua(i ? 'saludo' : 'desafio', { yaw: k.yaw0, fade: .35, luego: 'desafio' }); } }); },
    cam(t, asp, por, K) {
      const f = por ? .3 : 0; if (t < 6.2) { const i = +(t >= 3.3), s = i ? -1 : 1, u = i ? t - 3.3 : t, z = K[i] ? K[i].p[2] : s * this.L; return { key: 'se' + i, ...encuadra([s * (.9 - u * .16), .50 + u * .06, z - s * (3.7 - u * .16)], [0, 1.12, z], .62 + f, por ? 0 : i ? -.30 : .30, asp) }; }
      const u = smooth(6.2, 7.6, t); return { key: 'se2', eye: [lerp(14.5, 13, u), lerp(1.9, 2.3, u), 1.1], tgt: [0, .5, 1.1], fov: .74 + f };
    }
  },
  // final: los dos caminan hacia la copa bajo los focos, con la cámara a ras del césped
  final: {
    dur: 10.4, foco: t => t < 3 ? 0 : t < 5.3 ? 1 : t < 7.7 ? 2 : 0,
    arma(K, X) { this.f = 0; K.forEach((k, i) => { const s = i ? -1 : 1; k.reset(true); k.p = [0, 0, s * 7.55]; k.yaw = k.yaw0; k.actua('entrada', { yaw: k.yaw0, v: [0, -s * 1.3], fade: 0 }); k.guion.t = i * .52; }); X.trofeo = [0, .92, 0]; X.pedestal = true; X.balon = [.62, .11, .55]; },
    paso(t, dt, K) { if (!this.f && Math.abs(K[0].p[2]) < 1.02) { this.f = 1; K.forEach((k, i) => k.actua(i ? 'saludo' : 'desafio', { yaw: k.yaw0, fade: .35, luego: i ? 'desafio' : null, mira: [0, 1.7, i ? 1 : -1] })); } },
    cam(t, asp, por, K) {
      const f = por ? .34 : 0, [a, b] = K.map(k => k.p[2]);
      if (t < 3.0) { const u = t / 3; return { key: 'fi0', eye: [lerp(3.3, 2.5, u), .22, lerp(2.6, 2.1, u)], tgt: [0, lerp(1.35, 1.15, u), -.6], fov: .84 + f }; }
      if (t < 5.3) return { key: 'fi1', eye: [-1.15, .40, Math.max(a - 2.5, b + .7)], tgt: [0, 1.16, a], fov: .66 + f };
      if (t < 7.7) return { key: 'fi2', eye: [1.25, .34, b + 2.05 - (t - 5.3) * .08], tgt: [.05, 1.16, b], fov: .80 + f };
      const u = smooth(7.7, 10.4, t); return { key: 'fi3', eye: [lerp(4.9, 4.0, u), lerp(.24, .36, u), lerp(.9, .15, u)], tgt: [0, 1.02, 0], fov: .60 + f * 1.4 };
    }
  },
  // premiación: levanta la copa y llueve confeti
  copa: {
    arma(K, X) { const k = K[0]; k.reset(true); k.p = [0, 0, 1]; k.yaw = 0; k.actua('trofeo', { yaw: 0, fade: 0, luego: 'trofeo_alto', copa: true }); X.balon = [.7, .11, 1.3]; X.confeti = 1.1; },
    cam(t, asp, por, K, panel) {
      if (panel) { const a = Math.sin(t * .22) * .35 - .1; return { key: 'co2', ...encuadra([Math.sin(a) * 4.6, .70, 1 + Math.cos(a) * 4.6], [0, por ? .8 : 1.28, 1], por ? .98 : .62, por ? 0 : -.44, asp) }; }
      if (t < 1.5) return { key: 'co0', eye: [lerp(.9, .6, t / 1.5), 1.25, 3.3], tgt: [0, 1.22, 1], fov: por ? .8 : .50 };
      const u = smooth(1.5, 7, t), a = lerp(-.55, .5, u); return { key: 'co1', eye: [Math.sin(a) * lerp(3.1, 4.2, u), lerp(.30, .55, u), 1 + Math.cos(a) * lerp(3.1, 4.2, u)], tgt: [0, 1.42, 1], fov: por ? 1.05 : .74 };
    }
  }
};
/** ficha del rival: el personaje grande, con su apodo pintado detrás */
ESCENAS.ficha = { ...ESCENAS.elegir, off: .50, plano: { d: 6.2, fov: .36, giro: .10 } };
/** jugador a la derecha de sus atributos y de las opciones */
ESCENAS.reglas = { ...ESCENAS.elegir, off: .60 };
