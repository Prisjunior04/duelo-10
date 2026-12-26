// Escenas fuera del partido: menú, vestuario, presentación y premiación. Cada una coloca a los arqueros y decide la cámara de cada instante.
import { V, clamp, lerp, smooth } from './mates.js';
const PI = Math.PI;
/** corre el encuadre para que el sujeto quede a la derecha (off > 0) o a la izquierda de la pantalla, donde la interfaz deja sitio */
export const encuadra = (eye, tgt, fov, off, asp) => { const d = V.sub(tgt, eye), l = Math.hypot(d[0], d[2]) || 1, k = -off * Math.tan(fov / 2) * asp * V.len(d); return { eye, tgt: [tgt[0] - d[2] / l * k, tgt[1], tgt[2] + d[0] / l * k], fov }; };
const plano = (t, dur, a, b) => { const u = clamp(t / dur, 0, 1); return { eye: V.lerp(a.e, b.e, u), tgt: V.lerp(a.t, b.t, u) }; };
/** 0 en pantallas alargadas (19,5:9), 1 en las cortas (16:9), donde queda menos hueco entre los paneles */
const corto = asp => clamp((2.16 - asp) / .38, 0, 1);
/** `K`: arqueros en escena; `X`: { trofeo: null | posición, balon } que lee el dibujo */
export const ESCENAS = {
  // cuatro arqueros en el medio campo; la cámara va cambiando de plano
  inicio: {
    arma(K, X, L) { const P = [[0, 0, 1.0, .10], [1.45, 0, .25, -.15], [.70, 0, -1.25, .05], [2.7, 0, -.75, -.30]], C = ['desafio', 'firme', 'desafio', 'desafio']; K.forEach((k, i) => { k.reset(true); k.p = P[i].slice(0, 3); k.yaw = P[i][3]; k.actua(C[i], { yaw: P[i][3], fade: 0 }); k.guion.t = i * 1.1; }); X.balon = [.55, .11, 1.55]; },
    cam(t, asp, por) {
      const D = 7.5, n = Math.floor(t / D) % 4, u = t % D, off = por ? 0 : .40, S = [
        [.62, plano(u, D, { e: [-1.6, .42, 5.6], t: [.5, 1.02, .4] }, { e: [-.2, .50, 5.0], t: [.6, 1.04, .4] })],
        [.46, plano(u, D, { e: [2.0, 1.50, 3.5], t: [0, 1.46, 1.0] }, { e: [.9, 1.55, 3.8], t: [0, 1.48, 1.0] })],
        [.60, plano(u, D, { e: [-5.8, 2.3, 7.8], t: [.6, .95, 0] }, { e: [-3.4, 1.5, 7.2], t: [.6, .95, 0] })],
        [.52, plano(u, D, { e: [3.6, .34, 4.0], t: [1.4, 1.10, .2] }, { e: [2.8, .40, 4.4], t: [1.2, 1.10, .2] })]][n];
      return { key: 'in' + n, ...encuadra(S[1].eye, S[1].tgt, por ? S[0] + .42 : S[0], off, asp) };
    }
  },
  // un arquero solo: se elige viéndolo en 3D
  elegir: {
    arma(K, X) { const k = K[0]; X.balon = [.62, .11, 1.25]; if (!k) return; k.reset(true); k.p = [0, 0, 1]; k.yaw = 0; k.actua('saludo', { yaw: 0, fade: 0, luego: 'desafio' }); },
    cam(t, asp, por) { const a = Math.sin(t * .30) * .26 + .16; return { key: 'el', ...encuadra([Math.sin(a) * 4.5, 1.02, 1 + Math.cos(a) * 4.5], [0, por ? this.alto || .55 : .96, 1], por ? .86 : .52, por ? 0 : (this.off || .28) + corto(asp) * (this.off ? .08 : -.11), asp) }; }
  },
  // los dos frente a frente
  duelo: {
    arma(K, X) { K.forEach((k, i) => { const s = i ? 1 : -1; k.reset(true); k.p = [s * .92, 0, .6]; k.yaw = -s * .95; k.actua('desafio', { yaw: -s * .95, fade: 0 }); k.guion.t = i * 1.7; }); X.balon = [0, .11, .95]; },
    cam(t, asp, por) { const a = Math.sin(t * .2) * .12; return { key: 'du', ...encuadra([Math.sin(a) * 5.4, .62, .6 + Math.cos(a) * 5.4], [0, por ? .5 : .95, .6], por ? .95 : .56 + corto(asp) * .10, por ? 0 : -.52 - corto(asp) * .04, asp) }; }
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
  // final: los dos caminan hacia la copa bajo los focos, con la cámara a ras del césped
  final: {
    dur: 10.4,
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
/** ficha del rival en la carrera: el personaje entero, a un lado de sus datos */
ESCENAS.ficha = { ...ESCENAS.elegir, off: .50, alto: .28 };
ESCENAS.reglas = { ...ESCENAS.elegir, off: .56, alto: 1.35 };          // el mismo plano, con más sitio para las opciones
