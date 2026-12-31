// Cámaras de juego y de repetición. Cada vista devuelve ojo, objetivo y campo visual; el juego suaviza el paso entre cuadros.
import { V, clamp, lerp } from './mates.js';
export const CAMS = [
  { id: 'tercera', n: 'Tercera persona' }, { id: 'potencia', n: 'Detrás del tiro' }, { id: 'panoramica', n: 'Lateral amplia' }, { id: 'lateral', n: 'Lateral deportiva' }, { id: 'tv', n: 'Transmisión elevada' },
  { id: 'travesano', n: 'Sobre mi arco' }, { id: 'rival', n: 'Detrás del arco rival' }, { id: 'cesped', n: 'A ras del césped' }
];
/** campo vertical que cubre `h` radianes a lo ancho */
const ancho = (h, asp) => 2 * Math.atan(Math.tan(h / 2) / asp);
/** `carga`: 0..1 mientras se prepara el tiro. `pie`: 0..1 con el balón en el césped: la vista se aleja y baja para que quede sitio donde arrastrar. Con el balón en vuelo hacia el rival la vista se cierra sobre él para no perderlo. `techo`: parte de arriba de la pantalla que ocupa el marcador, 0..1 */
export function vista(id, A, B, ball, L, asp, carga = 0, pie = 0, techo = .18) {
  const ls = L / 12.5, por = asp < 1, b = ball.p, bz = clamp(b[2], -L, L), bx = clamp(b[0], -9, 9), va = ball.free && ball.lastBy === A && ball.v[2] < -3 && b[2] > -L - 2, u = va ? clamp((A.p[2] - b[2]) / 16, 0, 1) : 0;
  if (id === 'panoramica') { // los dos arcos completos en cuadro
    const z = bz * .05; return por ? { eye: [40 * ls, 17 * ls, z], tgt: [0, 1.2, z], fov: ancho(.80, asp) } : { eye: [25 * ls, 6.6 * ls, z], tgt: [0, .9, z], fov: clamp(ancho(1.27, asp), .40, .95) };          // ls: escala con la distancia entre porterías
  }
  if (id === 'potencia') { // baja y pegada al arquero: se ve salir el balón y alejarse los 25 m
    const s = A.p[0] > 1.6 ? -1 : 1, lx = A.p[0] + s * (por ? .55 : 1.0); return { eye: [lx, 1.42 + pie * .75, A.p[2] + 3.0 - carga * .35 * (1 - pie) + pie * .7], tgt: [lerp(A.p[0] * .5 + bx * .12, b[0], u * .8), lerp(por ? 1.0 : .92, clamp(b[1], .7, 1.7), u * .7) - pie * 1.9 * (1 - u), A.p[2] - 11], fov: (por ? 1.10 : .84) - carga * .08 * (1 - pie) - u * (por ? .42 : .38) };
  }
  if (id === 'lateral') { // desde la banda, con los dos arqueros en cuadro; en vertical sigue la jugada
    const z = por ? lerp(A.p[2], bz, .7) : (A.p[2] + B.p[2]) * .25 + bz * .12; return { eye: [por ? 12.5 : 17.2 * ls, por ? 3.6 : 4.4 * ls, z * .85], tgt: [-.6 + (A.p[0] + bx) * .1, por ? .95 : .4, z], fov: por ? .98 : clamp(ancho(1.46, asp), .44, 1.0) };
  }
  if (id === 'tv') { const z = lerp(A.p[2], bz, .5); return { eye: [por ? 14 : 17 * ls, 10.5 * ls, por ? z * .8 + 1.6 : z * .35 + 3.6], tgt: [bx * .2 - .5, .2, por ? z * .86 - .8 : z * .3 - .6], fov: por ? 1.12 : clamp(ancho(1.36, asp), .52, .95) }; }
  if (id === 'travesano') { // fija: 2 m por encima de mi travesaño y 5 m por detrás. Solo gira la mirada, y nunca tanto que el arco rival quede debajo del marcador
    const y = 2.5 + 2, z = L + 5, baja = Math.max(carga, pie) * (1 - u), fov = (por ? 1.25 : 1.08) - u * .3, x = lerp(A.p[0] * .3 + bx * .06, b[0] * .8, u * .6);
    const tope = Math.atan((y - 2.5) / (z + L)) + Math.atan((1 - 2 * techo) * Math.tan(fov / 2)); return { eye: [0, y, z], tgt: [x, y - Math.min(4.5 + baja * .5 - u * 1.2, Math.tan(tope) * Math.hypot(x, 10)), z - 10], fov };
  }
  if (id === 'rival') return { eye: [B.p[0] * .2 + A.p[0] * .15, por ? 3.5 : 2.9, -(L + 4.1)], tgt: [A.p[0] * .45 + bx * .1, .8, 1.5], fov: por ? clamp(ancho(.46, asp), .7, 1.0) : .50 };
  if (id === 'cesped') { // baja y cercana; dentro del arco si hace falta, nunca atravesando la red ni los postes
    const s = A.p[0] > 1.2 ? -1 : 1; let z = A.p[2] + 2.35, x = A.p[0] + (por ? .62 : 1.05) * s * (A.pies ? 1 + carga * .7 : 1); if (z > L - .3) { z = Math.min(z, L + 1.0); x = clamp(x, -3.0, 3.0); } return { eye: [x, .52 + pie * .25, z], tgt: [lerp(A.p[0] * .7 + bx * .15 - .15 * s, b[0], u * .7), lerp(por ? 1.05 : 1.06, clamp(b[1], .7, 1.6), u * .5) - pie * 1.1 * (1 - u), z - 9], fov: (por ? 1.18 : .84) - u * .34 };
  }
  const cerca = clamp(carga * .12 * (1 - pie) + u, 0, 1), baja = Math.max(carga, pie); return { eye: [A.p[0] * lerp(por ? .82 : .72, 1, carga), (por ? 2.35 : 2.26) + baja * 1.15 + pie * .35, A.p[2] + (por ? 4.5 : 4.2) + pie * 1.0], tgt: [lerp(A.p[0] * (por ? .66 : .52) + bx * .08 * (1 - carga), b[0] * .8, u * .6), (por ? .75 : .55) - (baja * 1.75 + pie * .75) * (1 - u * .85), A.p[2] - 10], fov: (por ? clamp(ancho(.56, asp), .82, 1.15) : .74) - cerca * (por ? .30 : .27) };
}
/** ángulos de repetición: `s` es el lado del arco protagonista y `k` el arquero que lo defiende */
export function repeticion(id, p, s, k, L, asp, u) {
  const por = asp < 1, f = por ? 1.05 : .62, d = Math.sign(k[0] - .001 || 1);
  if (id === 'diagonal') return { eye: [-d * lerp(5.0, 4.2, u), lerp(1.7, 1.15, u), s * (L - 5.4 + u * .8)], tgt: [p[0] * .7 + k[0] * .15, clamp(p[1] * .6 + .35, .5, 1.7), clamp(p[2], -L - 1, L + 1) * .30 + s * L * .70], fov: f };
  if (id === 'sigue') return { eye: [p[0] * .55 + d * 2.3, clamp(p[1] * .5 + 1.0, 1.1, 2.1), clamp(p[2] - s * 5.2, .25 - L, L - .25)], tgt: [lerp(p[0], k[0], .25), clamp(p[1] * .7 + .3, .5, 1.7), p[2] + s * 3], fov: por ? 1.05 : .70 };          // detrás del balón, camino del arco
  if (id === 'orbita') { const a = lerp(-1.05, .35, u) * d; return { eye: [k[0] + Math.sin(a) * 3.7, lerp(.45, 1.15, u), Math.min(L + 2.6, Math.abs(k[2] - s * Math.cos(a) * 3.7)) * Math.sign(k[2])], tgt: [lerp(k[0], p[0], .35), clamp(lerp(.9, p[1], .4), .5, 1.6), k[2]], fov: por ? 1.0 : .66 }; }          // gira alrededor del arquero
  if (id === 'fondo') return { eye: [clamp(p[0] * .5, -1.8, 1.8) + d * .5, 1.55, s * (L + 2.95)], tgt: [p[0] * .8, clamp(p[1], .5, 1.6), s * (L - 2.5)], fov: por ? 1.1 : .72 };
  if (id === 'tirador') return { eye: [k[0] - 2.5 * s, .62, k[2] - s * 2.7], tgt: [k[0], .98, k[2] - s * .15], fov: por ? 1.05 : .70 };          // de frente y de lado, para ver el gesto completo
  return { eye: [k[0] - d * 2.6, .42, k[2] - s * 3.0], tgt: [k[0] * .8 + p[0] * .2, .95, k[2]], fov: por ? 1.05 : .72 };
}
/** derecha de la cámara proyectada en el suelo: así el control de movimiento coincide con lo que se ve */
export const derecha = c => { const d = V.sub(c.tgt, c.eye), l = Math.hypot(d[0], d[2]) || 1; return [-d[2] / l, d[0] / l]; };
