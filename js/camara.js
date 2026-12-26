// Cámaras de juego y de repetición. Cada vista devuelve ojo, objetivo y campo visual; el juego suaviza el paso entre cuadros.
import { V, clamp, lerp } from './mates.js';
export const CAMS = [
  { id: 'tercera', n: 'Tercera persona' }, { id: 'lateral', n: 'Lateral deportiva' }, { id: 'tv', n: 'Transmisión elevada' },
  { id: 'rival', n: 'Detrás del arco rival' }, { id: 'cesped', n: 'A ras del césped' }
];
/** campo vertical que cubre `h` radianes a lo ancho */
const ancho = (h, asp) => 2 * Math.atan(Math.tan(h / 2) / asp);
export function vista(id, A, B, ball, L, asp) {
  const por = asp < 1, b = ball.p, bz = clamp(b[2], -L, L), bx = clamp(b[0], -5, 5);
  if (id === 'lateral') { // desde la banda, con los dos arqueros en cuadro; en vertical sigue la jugada
    const z = por ? lerp(A.p[2], bz, .55) : (A.p[2] + B.p[2]) * .25 + bz * .10; return { eye: [12.3, 4.5, z * .75], tgt: [-.6 + (A.p[0] + bx) * .12, por ? .85 : -.15, z], fov: por ? .86 : clamp(ancho(1.24, asp), .44, .86) };
  }
  if (id === 'tv') { const z = lerp(A.p[2], bz, .5); return { eye: [11.6, 9.0, z * .35 + 3.0], tgt: [bx * .2 - .7, .3, z * .42 - .7], fov: por ? 1.02 : clamp(ancho(1.16, asp), .52, .9) }; }
  if (id === 'rival') return { eye: [B.p[0] * .2 + A.p[0] * .15, por ? 3.3 : 2.95, -(L + 3.05)], tgt: [A.p[0] * .45 + bx * .1, .9, 1.5], fov: por ? clamp(ancho(.62, asp), .8, 1.05) : .60 };
  if (id === 'cesped') { // baja y cercana; dentro del arco si hace falta, nunca atravesando la red ni los postes
    const s = A.p[0] > 1.2 ? -1 : 1; let z = A.p[2] + 2.35, x = A.p[0] + 1.05 * s; if (z > L - .3) { z = Math.min(z, L + .80); x = clamp(x, -1.95, 1.95); } return { eye: [x, .52, z], tgt: [A.p[0] * .7 + bx * .15 - .15 * s, por ? 1.05 : 1.12, z - 6.5], fov: por ? 1.22 : .88 };
  }
  const lejos = Math.max(0, L - A.p[2] - .7); return { eye: [A.p[0] * (por ? .82 : .64), por ? 3.2 : 2.7, A.p[2] + (por ? 4.6 : 4.35) - lejos * .1], tgt: [A.p[0] * (por ? .66 : .48) + bx * .10, por ? .85 : .35, A.p[2] - 8.6], fov: por ? clamp(ancho(.60, asp), .82, 1.2) : .76 };
}
/** ángulos de repetición: `s` es el lado del arco protagonista y `k` el arquero que lo defiende */
export function repeticion(id, p, s, k, L, asp, u) {
  const por = asp < 1, f = por ? 1.05 : .62, d = Math.sign(k[0] - .001 || 1);
  if (id === 'diagonal') return { eye: [-d * lerp(5.0, 4.2, u), lerp(1.7, 1.15, u), s * (L - 5.4 + u * .8)], tgt: [p[0] * .7 + k[0] * .15, clamp(p[1] * .6 + .35, .5, 1.7), clamp(p[2], -L - 1, L + 1) * .30 + s * L * .70], fov: f };
  if (id === 'fondo') return { eye: [clamp(p[0] * .5, -1.8, 1.8) + d * .5, 1.55, s * (L + 2.95)], tgt: [p[0] * .8, clamp(p[1], .5, 1.6), s * (L - 2.5)], fov: por ? 1.1 : .72 };
  if (id === 'tirador') return { eye: [k[0] - 2.5 * s, .62, k[2] - s * 2.7], tgt: [k[0], .98, k[2] - s * .15], fov: por ? 1.05 : .70 };          // de frente y de lado, para ver el gesto completo
  return { eye: [k[0] - d * 2.6, .42, k[2] - s * 3.0], tgt: [k[0] * .8 + p[0] * .2, .95, k[2]], fov: por ? 1.05 : .72 };
}
/** derecha de la cámara proyectada en el suelo: así el control de movimiento coincide con lo que se ve */
export const derecha = c => { const d = V.sub(c.tgt, c.eye), l = Math.hypot(d[0], d[2]) || 1; return [-d[2] / l, d[0] / l]; };
