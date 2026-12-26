/* ============================================================
   Portería 3D — núcleo (geometría + red hexagonal + físicas)
   JS puro, sin THREE: se puede probar en node.
   Unidades: metros, kilogramos, segundos.
   ============================================================ */
/* Tiros Libres · portería de tubos plateados con red hexagonal (física de la red).
   En el juego el balón lo mueve la física del tiro; aquí entra como cuerpo
   "cinemático" (masa infinita) y la red reacciona a su paso. */
(function (root) {
'use strict';
const PI = Math.PI;

/* ---------- medidas (portería profesional 7,32 x 2,44 m) ---------- */
const GEO = {
  X: 3.72,    // eje de los postes (7,32 libres + 2 x radio)
  Y: 2.50,    // eje del travesaño (2,44 libres + radio)
  R: 0.06,    // radio de los tubos (Ø 12 cm)
  RC: 0,      // esquinas superiores en ángulo recto
  D: 2.00,    // profundidad de la base
  XR: 3.50,   // semiancho de la parte trasera
  YR: 2.62,   // altura de los postes traseros
  RB: 0.035,  // radio de las barras de base
  RP: 0.024,  // radio de los postes traseros
  RK: 0.008,  // radio de los cables
  YB: 0.035,  // altura del eje de las barras de base
  S: 0.069,   // lado del hexágono (≈ 12 cm entre lados opuestos)
  /* postes de atrás sueltos (como en los estadios): detrás y por fuera de la red, con un cable a cada esquina */
  PX: 0.55,   // cuánto quedan por fuera del ancho de la red
  PZ: 0.95,   // cuánto quedan por detrás del fondo de la red
  YP: 2.95,   // altura de los postes de atrás
  RPP: 0.03   // radio de los postes de atrás
};

/* ---------- utilidades vectoriales pequeñas ---------- */
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/* Curva paramétrica por longitud de arco normalizada sobre una polilínea */
function makeCurve(pts) {
  const n = pts.length, cum = new Float64Array(n);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + dist(pts[i - 1], pts[i]);
  const L = cum[n - 1];
  function at(u) {
    const d = Math.min(Math.max(u, 0), 1) * L;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
    const seg = cum[hi] - cum[lo];
    return lerp(pts[lo], pts[hi], seg > 1e-12 ? (d - cum[lo]) / seg : 0);
  }
  return { pts, L, at };
}

/* Redondea las esquinas interiores de una polilínea con curvas de Bézier */
function fillet(P, rad, steps) {
  const out = [P[0].slice()];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], c = P[i + 1];
    const l1 = dist(a, b), l2 = dist(b, c), d = Math.min(rad, l1 * 0.5, l2 * 0.5);
    const p0 = lerp(b, a, d / l1), p1 = lerp(b, c, d / l2);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      out.push(lerp(lerp(p0, b, t), lerp(b, p1, t), t));
    }
  }
  out.push(P[P.length - 1].slice());
  return out;
}

/* ============================================================
   MARCO METÁLICO
   ============================================================ */
function buildFrame(G) {
  const { X, Y, R, RC, D, XR, YR, RB, RP, RK, YB, PX, PZ, YP, RPP } = G;
  const CX = XR, CZ = D;   /* esquina de arriba de la red (igual que antes: la red no cambia) */
  const PL = [-(XR + PX), 0, -(D + PZ)], PR = [XR + PX, 0, -(D + PZ)], PLt = [PL[0], YP, PL[2]], PRt = [PR[0], YP, PR[2]];
  /* esquinas en ángulo recto: el travesaño se une al poste y la unión lleva
     un remate redondeado (como en la foto de referencia) */
  const roofFront = [[-X, Y, 0], [X, Y, 0]];
  const base = fillet([[-X, YB, 0], [-XR, YB, -D], [XR, YB, -D], [X, YB, 0]], 0.20, 10);
  const tubes = [
    { name: 'marco', pts: [[-X, 0, 0], [-X, Y, 0]], r: R, capStart: 'flat', capEnd: 'round', mat: 'silver' },
    { name: 'marco', pts: [[X, 0, 0], [X, Y, 0]], r: R, capStart: 'flat', capEnd: 'round', mat: 'silver' },
    { name: 'marco', pts: [[-X, Y, 0], [X, Y, 0]], r: R * 0.999, capStart: 'flat', capEnd: 'flat', mat: 'silver' },
    { name: 'base', pts: base, r: RB, capStart: 'round', capEnd: 'round', mat: 'silver2' },
    { name: 'poste-tras-izq', pts: [PL, PLt], r: RPP, capStart: 'flat', capEnd: 'round', mat: 'silver2' },
    { name: 'poste-tras-der', pts: [PR, PRt], r: RPP, capStart: 'flat', capEnd: 'round', mat: 'silver2' },
    { name: 'cable-trasero', pts: [[-XR, YR, -D], [XR, YR, -D]], r: RK, capStart: 'round', capEnd: 'round', mat: 'cable' },
    { name: 'tensor-izq', pts: [PLt, [-CX, YR, -CZ]], r: RK, capStart: 'round', capEnd: 'round', mat: 'cable' },
    { name: 'tensor-der', pts: [PRt, [CX, YR, -CZ]], r: RK, capStart: 'round', capEnd: 'round', mat: 'cable' },
    { name: 'cable-izq', pts: [[-X, Y - RC, 0], [-CX, YR, -CZ]], r: RK, capStart: 'round', capEnd: 'round', mat: 'cable' },
    { name: 'cable-der', pts: [[X, Y - RC, 0], [CX, YR, -CZ]], r: RK, capStart: 'round', capEnd: 'round', mat: 'cable' }
  ];
  const balls = [   // esferas decorativas (remates de los postes traseros y anclajes)
    { c: PLt, r: 0.036 }, { c: PRt, r: 0.036 }, { c: [-CX, YR, -CZ], r: 0.016 }, { c: [CX, YR, -CZ], r: 0.016 },
    { c: [-X, Y, -R * 0.7], r: 0.022 }, { c: [X, Y, -R * 0.7], r: 0.022 }
  ];
  /* cápsulas de colisión (a, b, radio) */
  const caps = [];
  tubes.forEach((t, ti) => {
    for (let i = 0; i < t.pts.length - 1; i++) {
      const a = t.pts[i], b = t.pts[i + 1];
      caps.push({ a, b, r: t.r, tube: ti, front: t.name === 'marco' });
    }
  });
  return { tubes, balls, caps, roofFront };
}

/* ============================================================
   MALLADO DE TUBOS (marco)  -> arrays para BufferGeometry
   ============================================================ */
function tubeMesh(P, r, seg, capStart, capEnd) {
  const n = P.length;
  const T = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, n - 1)];
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1;
    T.push([x / l, y / l, z / l]);
  }
  // normal inicial perpendicular a T0
  let up = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let N0 = [T[0][1] * up[2] - T[0][2] * up[1], T[0][2] * up[0] - T[0][0] * up[2], T[0][0] * up[1] - T[0][1] * up[0]];
  let l0 = Math.hypot(N0[0], N0[1], N0[2]); N0 = [N0[0] / l0, N0[1] / l0, N0[2] / l0];
  const Ns = [], Bs = [];
  let N = N0;
  for (let i = 0; i < n; i++) {
    const t = T[i], d = N[0] * t[0] + N[1] * t[1] + N[2] * t[2];
    let nn = [N[0] - t[0] * d, N[1] - t[1] * d, N[2] - t[2] * d];
    const l = Math.hypot(nn[0], nn[1], nn[2]); nn = [nn[0] / l, nn[1] / l, nn[2] / l];
    N = nn; Ns.push(nn);
    Bs.push([t[1] * nn[2] - t[2] * nn[1], t[2] * nn[0] - t[0] * nn[2], t[0] * nn[1] - t[1] * nn[0]]);
  }
  // anillos: {c, rad, k (índice de marco), phi, sgn}
  const rings = [];
  const CAPR = 5;
  if (capStart === 'round') for (let k = 0; k < CAPR; k++) { const phi = (1 - k / CAPR) * PI / 2; rings.push({ i: 0, off: -Math.sin(phi) * r, rad: Math.cos(phi) * r, ny: -Math.sin(phi), nr: Math.cos(phi) }); }
  for (let i = 0; i < n; i++) rings.push({ i, off: 0, rad: r, ny: 0, nr: 1 });
  if (capEnd === 'round') for (let k = 1; k <= CAPR; k++) { const phi = k / CAPR * PI / 2; rings.push({ i: n - 1, off: Math.sin(phi) * r, rad: Math.cos(phi) * r, ny: Math.sin(phi), nr: Math.cos(phi) }); }
  const pos = [], nor = [], idx = [];
  rings.forEach(rg => {
    const c = P[rg.i], t = T[rg.i], nn = Ns[rg.i], bb = Bs[rg.i];
    for (let j = 0; j < seg; j++) {
      const a = j / seg * PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const dx = nn[0] * ca + bb[0] * sa, dy = nn[1] * ca + bb[1] * sa, dz = nn[2] * ca + bb[2] * sa;
      pos.push(c[0] + t[0] * rg.off + dx * rg.rad, c[1] + t[1] * rg.off + dy * rg.rad, c[2] + t[2] * rg.off + dz * rg.rad);
      const ex = dx * rg.nr + t[0] * rg.ny, ey = dy * rg.nr + t[1] * rg.ny, ez = dz * rg.nr + t[2] * rg.ny;
      const el = Math.hypot(ex, ey, ez) || 1;
      nor.push(ex / el, ey / el, ez / el);
    }
  });
  for (let k = 0; k < rings.length - 1; k++) {
    for (let j = 0; j < seg; j++) {
      const a = k * seg + j, b = k * seg + (j + 1) % seg, c = (k + 1) * seg + j, d = (k + 1) * seg + (j + 1) % seg;
      idx.push(a, c, b, b, c, d);
    }
  }
  // tapas planas
  const flat = (ringIdx, sgn) => {
    const base = pos.length / 3, i = rings[ringIdx].i, c = P[i], t = T[i];
    pos.push(c[0], c[1], c[2]); nor.push(t[0] * sgn, t[1] * sgn, t[2] * sgn);
    for (let j = 0; j < seg; j++) {
      const p = ringIdx * seg + j;
      pos.push(pos[p * 3], pos[p * 3 + 1], pos[p * 3 + 2]); nor.push(t[0] * sgn, t[1] * sgn, t[2] * sgn);
    }
    for (let j = 0; j < seg; j++) {
      const a = base + 1 + j, b = base + 1 + (j + 1) % seg;
      if (sgn < 0) idx.push(base, b, a); else idx.push(base, a, b);
    }
  };
  if (capStart === 'flat') flat(0, -1);
  if (capEnd === 'flat') flat(rings.length - 1, 1);
  return { pos, nor, idx };
}

/* ============================================================
   RED HEXAGONAL
   Red de panal "pared de ladrillos": cada nodo tiene 3 vecinos;
   hexágonos regulares de lado S. 4 paneles: techo, fondo y 2 laterales.
   ============================================================ */
function buildPanel(def, S) {
  const { B, T, L, Rr } = def;
  const p00 = B.at(0), p10 = B.at(1), p01 = T.at(0), p11 = T.at(1);
  const Wl = (B.L + T.L) / 2, Hl = (L.L + Rr.L) / 2;
  const dx = 0.8660254 * S;
  const K = Math.max(3, Math.round(Wl / dx) + 1);
  const R = Math.max(3, Math.round((Hl - 0.5 * S) / (1.5 * S)) + 1);
  const ymax = 1.5 * (R - 1) + 0.5;
  const nodes = [];   // {p:[x,y,z], pin:boolean}
  const id = new Int32Array(K * R);
  const bd = def.bulge, amp = def.amp;
  for (let r = 0; r < R; r++) for (let k = 0; k < K; k++) {
    const high = ((k + r) & 1) === 1;
    const u = k / (K - 1), v = (1.5 * r + (high ? 0.5 : 0)) / ymax;
    const b = B.at(u), t = T.at(u), l = L.at(v), rr = Rr.at(v);
    const p = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      p[c] = (1 - v) * b[c] + v * t[c] + (1 - u) * l[c] + u * rr[c]
        - ((1 - u) * (1 - v) * p00[c] + u * (1 - v) * p10[c] + (1 - u) * v * p01[c] + u * v * p11[c]);
    }
    const f = Math.pow(Math.max(Math.sin(PI * u), 0), 0.8) * Math.pow(Math.max(Math.sin(PI * v), 0), 0.8);
    p[0] += bd[0] * amp * f; p[1] += bd[1] * amp * f; p[2] += bd[2] * amp * f;
    const pin = (k === 0 || k === K - 1 || (r === 0 && !high) || (r === R - 1 && high));
    id[r * K + k] = nodes.length;
    nodes.push({ p, pin });
  }
  const edges = [];
  for (let r = 0; r < R; r++) for (let k = 0; k < K; k++) {
    const a = id[r * K + k];
    if (k + 1 < K) edges.push([a, id[r * K + k + 1]]);
    if (r + 1 < R && ((k + r) & 1) === 1) edges.push([a, id[(r + 1) * K + k]]);
  }
  return { nodes, edges, K, R };
}

function buildNetData(G, frame) {
  const { X, Y, RC, D, XR, YR, YB, R } = G;
  const C = makeCurve;
  const ZF = -(R + 0.006);                       // la red cuelga de la cara trasera del tubo
  const roofFront = frame.roofFront.map(p => [p[0], p[1], ZF]);
  const defs = [
    { name: 'techo', B: C(roofFront), T: C([[-XR, YR, -D], [XR, YR, -D]]),
      L: C([[-X, Y - RC, ZF], [-XR, YR, -D]]), Rr: C([[X, Y - RC, ZF], [XR, YR, -D]]), bulge: [0, -1, 0], amp: 0.09 },
    { name: 'fondo', B: C([[-XR, YB, -D], [XR, YB, -D]]), T: C([[-XR, YR, -D], [XR, YR, -D]]),
      L: C([[-XR, YB, -D], [-XR, YR, -D]]), Rr: C([[XR, YB, -D], [XR, YR, -D]]), bulge: [0, 0, -1], amp: 0.05 },
    { name: 'lateral-izq', B: C([[-X, YB, ZF], [-XR, YB, -D]]), T: C([[-X, Y - RC, ZF], [-XR, YR, -D]]),
      L: C([[-X, YB, ZF], [-X, Y - RC, ZF]]), Rr: C([[-XR, YB, -D], [-XR, YR, -D]]), bulge: [1, 0, 0], amp: 0.20 },
    { name: 'lateral-der', B: C([[X, YB, ZF], [XR, YB, -D]]), T: C([[X, Y - RC, ZF], [XR, YR, -D]]),
      L: C([[X, YB, ZF], [X, Y - RC, ZF]]), Rr: C([[XR, YB, -D], [XR, YR, -D]]), bulge: [-1, 0, 0], amp: 0.20 }
  ];
  const panels = defs.map(d => buildPanel(d, G.S));
  let N = 0, E = 0;
  panels.forEach(p => { p.off = N; N += p.nodes.length; E += p.edges.length; });
  const pos = new Float64Array(N * 3), pin = new Uint8Array(N);
  const ea = new Int32Array(E), eb = new Int32Array(E), rest = new Float64Array(E);
  const panelOf = new Uint8Array(N);
  let e = 0;
  panels.forEach((p, pi) => {
    p.eOff = e;
    p.nodes.forEach((nd, i) => {
      const g = p.off + i;
      pos[g * 3] = nd.p[0]; pos[g * 3 + 1] = nd.p[1]; pos[g * 3 + 2] = nd.p[2];
      pin[g] = nd.pin ? 1 : 0; panelOf[g] = pi;
    });
    p.edges.forEach(ed => { ea[e] = p.off + ed[0]; eb[e] = p.off + ed[1]; e++; });
  });
  for (let i = 0; i < E; i++) {
    const a = ea[i] * 3, b = eb[i] * 3;
    rest[i] = Math.hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]);
  }
  let hexes = 0;
  panels.forEach(p => { hexes += p.edges.length - p.nodes.length + 1; });
  return { N, E, pos, pin, ea, eb, rest, panelOf, panels: panels.map((p, i) => ({ name: defs[i].name, off: p.off, n: p.nodes.length, eOff: p.eOff, eN: p.edges.length, K: p.K, R: p.R })), hexes };
}

/* ============================================================
   MUNDO FÍSICO
   Red: sistema masa-resorte explícito (integrador simpléctico con
   subpasos según CFL). Cada cuerda es un resorte unilateral (solo tira)
   con rigidez en N/m, amortiguación propia y pretensión. Los nodos
   tienen masa real, así el balón recibe fuerzas coherentes con la
   tensión y conserva el momento.
   Balón: masa real 0,43 kg; contactos penalizados nodo-esfera y
   cápsulas rígidas para los tubos.
   ============================================================ */
const GRAV = 9.81;
const DT = 1 / 60;
const NODE_MASS = 0.003;       // kg por nodo
const STRAND_R = 0.0026;       // radio de la cuerda (visual y de contacto)
const E_REST = 0.0;           // restitución del contacto balón-red
const MU = 0.45;
const NET_G = 0.25;            // peso aparente de la red (una red real pesa ~0,1 kg/m²)               // fricción balón-red

function create(opt) {
  opt = opt || {};
  const G = Object.assign({}, GEO, opt.geo || {});
  const frame = buildFrame(G);
  const net = buildNetData(G, frame);
  const N = net.N, E = net.E, PN = net.panels.length;
  const X = net.pos, V = new Float64Array(N * 3), F = new Float64Array(N * 3);
  const ea = net.ea, eb = net.eb, rest = net.rest;
  const invM = new Float64Array(N);
  const nodeMass = NODE_MASS * Math.pow(G.S / 0.069, 2);   // hexágonos más grandes -> nudos con más cuerda (más masa)
  const invMass = 1 / nodeMass;
  for (let i = 0; i < N; i++) invM[i] = net.pin[i] ? 0 : invMass;
  const X0 = new Float64Array(X);   // se rellena tras asentar

  /* parámetros ajustables (0..1, fuerza en m/s) */
  const P = { tension: 0.5, elast: 0.45, damp: 0.45, force: 20 };
  const SLEEP_V = opt.sleepV || 0.015;
  let restF = 1, kS = 800, cE = 0.4, drag = 1, sub = 20, strainLim = 0.08, subCap = 40;
  function derive() {
    const eps = -0.05 + 0.07 * P.tension;        // <0: red floja, >0: red pretensada
    restF = 1 - eps;
    kS = 1600 * Math.exp(-2.4 * P.elast);        // rigidez de cada cuerda (N/m)
    cE = 0.15 + 1.6 * P.damp;                    // amortiguación interna (N·s/m)
    drag = 0.2 + 1.8 * P.damp;                   // rozamiento con el aire (1/s)
    strainLim = 0.02 + 0.16 * P.elast;           // alargamiento máximo de una cuerda
    const om = Math.sqrt(6 * kS / nodeMass);    // frecuencia máx. de la malla
    sub = Math.max(6, Math.min(subCap, Math.ceil(DT * om / 1.1)));   // con tope: h·ω se mantiene < 2 (estable)
  }
  derive();

  /* paneles: rangos, caja y sueño individual (los paneles no comparten nodos) */
  const pan = net.panels.map((p) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = p.off; i < p.off + p.n; i++) {
      const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const m = 0.9;     // margen: la red se abomba hasta ~0,8 m
    return { n0: p.off, n1: p.off + p.n, e0: p.eOff, e1: p.eOff + p.eN, box: [x0 - m, x1 + m, y0 - m, y1 + m, z0 - m, z1 + m], awake: true, calm: 0, maxV: 0 };
  });
  const panelOf = net.panelOf;

  /* Esquinas de atrás sin tubo: los bordes verticales del fondo y de los laterales ya no van fijos.
     Solo quedan amarrados arriba (cable) y abajo (barra del piso), y el lateral va "cosido" al fondo,
     así al pegar en la esquina la red cede como el resto en vez de frenar como si hubiera un poste. */
  const welds = [], anc = [];   /* anc: cuerda elástica de la esquina (nodo, x, y, z de reposo) */
  const K_ANC = 6, C_ANC = 0.1, USE_WELD = true;
  if (PN >= 4 && G.freeBack !== false) {
    const NP = net.panels;
    const col = (pi, k) => { const p = NP[pi], o = []; for (let r = 0; r < p.R; r++) o.push(p.off + r * p.K + k); return o; };
    for (const [lp, fk] of [[2, 0], [3, NP[1].K - 1]]) {
      const Ln = col(lp, NP[lp].K - 1), Fn = col(1, fk);
      for (const arr of [Ln, Fn]) for (let q = 1; q < arr.length - 1; q++) { invM[arr[q]] = invMass; anc.push(arr[q], X[arr[q] * 3], X[arr[q] * 3 + 1], X[arr[q] * 3 + 2]); }
      for (let q = 1; q < Ln.length - 1; q++) {
        const a = Ln[q], ya = X[a * 3 + 1];
        let j = 0; while (j < Fn.length - 2 && X[Fn[j + 1] * 3 + 1] < ya) j++;
        const y0 = X[Fn[j] * 3 + 1], y1 = X[Fn[j + 1] * 3 + 1];
        welds.push(a, Fn[j], Fn[j + 1], Math.min(1, Math.max(0, (ya - y0) / ((y1 - y0) || 1))));
      }
    }
  }
  function ancForces() {
    for (let q = 0; q < anc.length; q += 4) {
      if (!pan[panelOf[anc[q]]].awake) continue;   /* panel dormido: no se integra, no acumular fuerza */
      const i3 = anc[q] * 3;
      F[i3] += (anc[q + 1] - X[i3]) * K_ANC - V[i3] * C_ANC;
      F[i3 + 1] += (anc[q + 2] - X[i3 + 1]) * K_ANC - V[i3 + 1] * C_ANC;
      F[i3 + 2] += (anc[q + 3] - X[i3 + 2]) * K_ANC - V[i3 + 2] * C_ANC;
    }
  }
  /* costura: resorte entre cada nudo del borde del lateral y el punto equivalente del borde del fondo (igual de firme que una cuerda) */
  function weldForces() {
    const kw = kS, cw = cE;
    const aw1 = pan[1].awake;
    for (let q = 0; q < welds.length; q += 4) {
      const ai = welds[q], a = ai * 3, j0 = welds[q + 1] * 3, j1 = welds[q + 2] * 3, w = welds[q + 3], w0 = 1 - w;
      const awA = pan[panelOf[ai]].awake; if (!awA && !aw1) continue;
      for (let c = 0; c < 3; c++) {
        const f = -kw * (X[a + c] - (X[j0 + c] * w0 + X[j1 + c] * w)) - cw * (V[a + c] - (V[j0 + c] * w0 + V[j1 + c] * w));
        if (awA) F[a + c] += f;
        if (aw1) { F[j0 + c] -= f * w0; F[j1 + c] -= f * w; }
      }
    }
  }


  /* cápsulas */
  const nc = frame.caps.length;
  const capA = new Float64Array(nc * 3), capB = new Float64Array(nc * 3), capR = new Float64Array(nc);
  frame.caps.forEach((c, i) => { capA.set(c.a, i * 3); capB.set(c.b, i * 3); capR[i] = c.r; });
  function segDist(px, py, pz, ci) {
    const ax = capA[ci * 3], ay = capA[ci * 3 + 1], az = capA[ci * 3 + 2];
    const bx = capB[ci * 3] - ax, by = capB[ci * 3 + 1] - ay, bz = capB[ci * 3 + 2] - az;
    const l2 = bx * bx + by * by + bz * bz;
    let t = l2 > 0 ? ((px - ax) * bx + (py - ay) * by + (pz - az) * bz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(px - ax - bx * t, py - ay - by * t, pz - az - bz * t);
  }
  /* nodos cercanos a los tubos frontales -> colisión red/tubo */
  const ntNode = [], ntStart = [], ntCaps = [];
  const frontCaps = [];
  frame.caps.forEach((c, i) => { if (c.front) frontCaps.push(i); });
  for (let i = 0; i < N; i++) {
    if (invM[i] === 0) continue;
    const list = []; let dm = 1e9;
    for (const ci of frontCaps) {
      const d = segDist(X[i * 3], X[i * 3 + 1], X[i * 3 + 2], ci);
      if (d < 0.55) list.push(ci);
      if (d < dm) dm = d;
    }
    if (list.length && dm < 0.35) { ntNode.push(i); ntStart.push(ntCaps.length); ntCaps.push(...list); }
  }
  ntStart.push(ntCaps.length);

  /* balones */
  const balls = [];
  let ballId = 0;
  function addBall(p, v, spin) {
    const b = { id: ++ballId, r: 0.11, m: 0.43, x: [p[0], p[1], p[2]], v: [v[0], v[1], v[2]],
      spin: spin || [0, 0, 0], obj: null, age: 0, hit: 0, netHit: 0 };
    balls.push(b);
    while (balls.length > 4) { const o = balls.shift(); o.dead = true; }
    wakeAll();
    return b;
  }

  /* balón cinemático (lo mueve el juego) */
  let kin = null;
  function setKin(p, r) {
    if (!p) { kin = null; return; }
    if (!kin) kin = { kin: true, r: r || 0.11, m: 1, x: [p[0], p[1], p[2]], v: [0, 0, 0], prev: [p[0], p[1], p[2]], tgt: [p[0], p[1], p[2]], hit: 0, netHit: 0 };
    else if (Math.abs(p[0] - kin.tgt[0]) + Math.abs(p[1] - kin.tgt[1]) + Math.abs(p[2] - kin.tgt[2]) > 1.5) { kin.prev = [p[0], p[1], p[2]]; kin.tgt = [p[0], p[1], p[2]]; kin.x = [p[0], p[1], p[2]]; }
    else { kin.tgt[0] = p[0]; kin.tgt[1] = p[1]; kin.tgt[2] = p[2]; }
  }
  function colliders() { return kin ? balls.concat([kin]) : balls; }

  /* agarre (modo estirar) */
  let grab = null;
  function pickNode(o, d, maxPerp, tmin) {
    let best = -1, bt = 1e9;
    const mp2 = maxPerp * maxPerp;
    for (let i = 0; i < N; i++) {
      const px = X[i * 3] - o[0], py = X[i * 3 + 1] - o[1], pz = X[i * 3 + 2] - o[2];
      const t = px * d[0] + py * d[1] + pz * d[2];
      if (t < (tmin || 0.3)) continue;
      const perp2 = px * px + py * py + pz * pz - t * t;
      if (perp2 < mp2 && t < bt) { bt = t; best = i; }
    }
    return best < 0 ? null : { i: best, t: bt };
  }
  function grabBegin(i, radius) {
    radius = radius || 0.30;
    const c = [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]];
    const list = [];
    const pi = panelOf[i], pp = pan[pi];
    for (let j = pp.n0; j < pp.n1; j++) {
      if (invM[j] === 0) continue;
      const dx = X[j * 3] - c[0], dy = X[j * 3 + 1] - c[1], dz = X[j * 3 + 2] - c[2];
      const d = Math.hypot(dx, dy, dz);
      if (d < radius) { const q = d / (radius * 0.55); list.push({ j, w: Math.exp(-q * q), o: [dx, dy, dz] }); }
    }
    grab = { i, panel: pi, origin: c, list, target: c.slice() };
    pp.awake = true; pp.calm = 0;
    return c;
  }
  function grabMove(t) {
    if (!grab) return;
    let dx = t[0] - grab.origin[0], dy = t[1] - grab.origin[1], dz = t[2] - grab.origin[2];
    const l = Math.hypot(dx, dy, dz), mx = 2.4;
    if (l > mx) { dx *= mx / l; dy *= mx / l; dz *= mx / l; }
    grab.target = [grab.origin[0] + dx, grab.origin[1] + dy, grab.origin[2] + dz];
    pan[grab.panel].awake = true; pan[grab.panel].calm = 0;
  }
  function grabEnd() { if (grab) { pan[grab.panel].calm = 0; pan[grab.panel].awake = true; } grab = null; }

  function wakeAll() { for (const p of pan) { p.awake = true; p.calm = 0; } }

  /* colisión dura balón - tubos / suelo */
  function ballHard(b) {
    for (let ci = 0; ci < nc; ci++) {
      const ax = capA[ci * 3], ay = capA[ci * 3 + 1], az = capA[ci * 3 + 2];
      const bx = capB[ci * 3] - ax, by = capB[ci * 3 + 1] - ay, bz = capB[ci * 3 + 2] - az;
      const R = b.r + capR[ci];
      const px = b.x[0], py = b.x[1], pz = b.x[2];
      const l2 = bx * bx + by * by + bz * bz;
      let t = l2 > 0 ? ((px - ax) * bx + (py - ay) * by + (pz - az) * bz) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const dx = px - ax - bx * t, dy = py - ay - by * t, dz = pz - az - bz * t;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d, nz = dz / d;
      b.x[0] += nx * (R - d); b.x[1] += ny * (R - d); b.x[2] += nz * (R - d);
      const vn = b.v[0] * nx + b.v[1] * ny + b.v[2] * nz;
      if (vn < 0) {
        const e = -vn > 1.5 ? 0.62 : 0.2;
        b.v[0] -= (1 + e) * vn * nx; b.v[1] -= (1 + e) * vn * ny; b.v[2] -= (1 + e) * vn * nz;
        b.v[0] *= 0.97; b.v[1] *= 0.97; b.v[2] *= 0.97;
        if (-vn > b.hit) b.hit = -vn;
      }
    }
  }
  function ballGround(b, h) {
    if (b.x[1] < b.r) {
      b.x[1] = b.r;
      if (b.v[1] < 0) { if (-b.v[1] * 0.5 > b.hit) b.hit = -b.v[1] * 0.5; b.v[1] = -b.v[1] > 1.2 ? -b.v[1] * 0.5 : 0; }
      const fr = Math.max(0, 1 - 1.8 * h);          // rodadura
      b.v[0] *= fr; b.v[2] *= fr;
    }
  }
  function ballsPairs() {
    for (let a = 0; a < balls.length; a++) for (let c = a + 1; c < balls.length; c++) {
      const A = balls[a], B = balls[c];
      const dx = B.x[0] - A.x[0], dy = B.x[1] - A.x[1], dz = B.x[2] - A.x[2];
      const d = Math.hypot(dx, dy, dz), R = A.r + B.r;
      if (d < R && d > 1e-6) {
        const nx = dx / d, ny = dy / d, nz = dz / d, pen = (R - d) * 0.5;
        A.x[0] -= nx * pen; A.x[1] -= ny * pen; A.x[2] -= nz * pen;
        B.x[0] += nx * pen; B.x[1] += ny * pen; B.x[2] += nz * pen;
        const vn = (B.v[0] - A.v[0]) * nx + (B.v[1] - A.v[1]) * ny + (B.v[2] - A.v[2]) * nz;
        if (vn < 0) {
          const j = -(1 + 0.5) * vn * 0.5;
          A.v[0] -= j * nx; A.v[1] -= j * ny; A.v[2] -= j * nz;
          B.v[0] += j * nx; B.v[1] += j * ny; B.v[2] += j * nz;
        }
      }
    }
  }
  function ballNearPanel(b, p) {
    const bx = p.box;
    return b.x[0] > bx[0] && b.x[0] < bx[1] && b.x[1] > bx[2] && b.x[1] < bx[3] && b.x[2] > bx[4] && b.x[2] < bx[5];
  }

  /* ---------- isla de contacto ----------
     Alrededor de cada balón se resuelve, con varias iteraciones, el límite de
     estiramiento de las cuerdas y la salida de los nodos de la esfera. El balón
     participa en el reparto de masas, así la red lo frena de verdad y ningún
     nodo se cuela entre hexágonos. Los desplazamientos se convierten en
     velocidad (momento conservado). */
  const nbE = new Int32Array(N * 3).fill(-1);
  for (let e = 0; e < E; e++) {
    const a = ea[e], b = eb[e];
    for (let k = 0; k < 3; k++) if (nbE[a * 3 + k] < 0) { nbE[a * 3 + k] = e; break; }
    for (let k = 0; k < 3; k++) if (nbE[b * 3 + k] < 0) { nbE[b * 3 + k] = e; break; }
  }
  const stE = new Int32Array(E), actN = new Int32Array(N), actE = new Int32Array(E), sav = new Float64Array(N * 3);
  let stampId = 0;
  const ISL_IT = 6, ISL_R = 0.6;
  let ISL_DAMP = 0.1;
  function island(b, p, h) {
    const c0x = b.x[0] + b.v[0] * h, c0y = b.x[1] + b.v[1] * h, c0z = b.x[2] + b.v[2] * h;
    let cx = c0x, cy = c0y, cz = c0z;
    const Rr = b.r + ISL_R, R2 = Rr * Rr;
    stampId++;
    let nn = 0, ne = 0;
    for (let i = p.n0; i < p.n1; i++) {
      const i3 = i * 3;
      const dx = X[i3] - cx; if (dx > Rr || dx < -Rr) continue;
      const dy = X[i3 + 1] - cy; if (dy > Rr || dy < -Rr) continue;
      const dz = X[i3 + 2] - cz;
      if (dx * dx + dy * dy + dz * dz < R2) { actN[nn] = i; sav[nn * 3] = X[i3]; sav[nn * 3 + 1] = X[i3 + 1]; sav[nn * 3 + 2] = X[i3 + 2]; nn++; }
    }
    if (!nn) return;
    for (let q = 0; q < nn; q++) {
      const i = actN[q];
      for (let k = 0; k < 3; k++) { const e = nbE[i * 3 + k]; if (e >= 0 && stE[e] !== stampId) { stE[e] = stampId; actE[ne++] = e; } }
    }
    const Rc = b.r + STRAND_R + 0.002, Rc2 = Rc * Rc, lim = 1 + strainLim, rf = restF, wb = b.kin ? 0 : 1 / b.m;
    for (let it = 0; it < ISL_IT; it++) {
      for (let q = 0; q < ne; q++) {
        const e = actE[q], ia = ea[e], ib = eb[e], i = ia * 3, j = ib * 3;
        const dx = X[i] - X[j], dy = X[i + 1] - X[j + 1], dz = X[i + 2] - X[j + 2];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz), Lm = rest[e] * rf * lim;
        if (len <= Lm || len < 1e-9) continue;
        const wi = invM[ia], wj = invM[ib], ws = wi + wj;
        if (ws === 0) continue;
        const k = (len - Lm) / (len * ws);
        X[i] -= dx * k * wi; X[i + 1] -= dy * k * wi; X[i + 2] -= dz * k * wi;
        X[j] += dx * k * wj; X[j + 1] += dy * k * wj; X[j + 2] += dz * k * wj;
      }
      for (let q = 0; q < nn; q++) {
        const i = actN[q], i3 = i * 3;
        if (invM[i] === 0) continue;
        const dx = X[i3] - cx, dy = X[i3 + 1] - cy, dz = X[i3 + 2] - cz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= Rc2) continue;
        let d = Math.sqrt(d2), nx = 0, ny = 0, nz = 1;
        if (d > 1e-6) { nx = dx / d; ny = dy / d; nz = dz / d; } else d = 0;
        const pen = Rc - d, wi = invM[i], k = pen / (wi + wb);
        X[i3] += nx * wi * k; X[i3 + 1] += ny * wi * k; X[i3 + 2] += nz * wi * k;
        cx -= nx * wb * k; cy -= ny * wb * k; cz -= nz * wb * k;
      }
    }
    // desplazamientos -> velocidades
    const ih = 1 / h;
    for (let q = 0; q < nn; q++) {
      const i3 = actN[q] * 3;
      if (invM[actN[q]] === 0) continue;
      V[i3] += (X[i3] - sav[q * 3]) * ih; V[i3 + 1] += (X[i3 + 1] - sav[q * 3 + 1]) * ih; V[i3 + 2] += (X[i3 + 2] - sav[q * 3 + 2]) * ih;
    }
    if (!b.kin) { b.v[0] += (cx - c0x) * ih; b.v[1] += (cy - c0y) * ih; b.v[2] += (cz - c0z) * ih; }
    // la red cerca del balón disipa energía (cuerdas que rozan y se estiran)
    const kd = 1 - ISL_DAMP;
    for (let q = 0; q < nn; q++) {
      const i3 = actN[q] * 3;
      V[i3] *= kd; V[i3 + 1] *= kd; V[i3 + 2] *= kd;
    }
  }

  /* ---------- un cuadro de física (1/60 s) ---------- */
  function frameStep() {
    const cols = colliders();
    let kdx = 0, kdy = 0, kdz = 0;
    if (kin) {
      kdx = kin.tgt[0] - kin.prev[0]; kdy = kin.tgt[1] - kin.prev[1]; kdz = kin.tgt[2] - kin.prev[2];
      kin.v[0] = kdx / DT; kin.v[1] = kdy / DT; kin.v[2] = kdz / DT;
    }
    // despertar paneles con balones cerca y moviéndose
    for (const p of pan) {
      if (!p.awake) for (const b of cols) {
        if (Math.abs(b.v[0]) + Math.abs(b.v[1]) + Math.abs(b.v[2]) > 0.08 && ballNearPanel(b, p)) { p.awake = true; p.calm = 0; break; }
      }
    }
    const n = sub, h = DT / n, dragF = 1 / (1 + drag * h);
    const gh = GRAV * h, ghn = gh * NET_G, rf = restF, kk = kS, cc = cE, im = invMass * h;
    for (const p of pan) p.mv2 = 0;
    for (let s = 0; s < n; s++) {
      if (anc.length) ancForces();
      if (USE_WELD && welds.length) weldForces();
      if (kin) { const f = s / n; kin.x[0] = kin.prev[0] + kdx * f; kin.x[1] = kin.prev[1] + kdy * f; kin.x[2] = kin.prev[2] + kdz * f; }
      for (let pi = 0; pi < PN; pi++) {
        const p = pan[pi];
        if (!p.awake) continue;
        /* fuerzas de las cuerdas */
        for (let e = p.e0; e < p.e1; e++) {
          const ia = ea[e] * 3, ib = eb[e] * 3;
          const dx = X[ia] - X[ib], dy = X[ia + 1] - X[ib + 1], dz = X[ia + 2] - X[ib + 2];
          const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const C = len - rest[e] * rf;
          if (C <= 0) continue;                       // una cuerda floja no empuja
          const inv = 1 / len, nx = dx * inv, ny = dy * inv, nz = dz * inv;
          let f = kk * C + cc * ((V[ia] - V[ib]) * nx + (V[ia + 1] - V[ib + 1]) * ny + (V[ia + 2] - V[ib + 2]) * nz);
          if (f < 0) f = 0;
          const fx = f * nx, fy = f * ny, fz = f * nz;
          F[ia] -= fx; F[ia + 1] -= fy; F[ia + 2] -= fz;
          F[ib] += fx; F[ib + 1] += fy; F[ib + 2] += fz;
        }
        /* agarre con el dedo (muelle blando sobre los nodos agarrados) */
        if (grab && grab.panel === pi) {
          const t = grab.target;
          for (const g of grab.list) {
            const j3 = g.j * 3, kg = 500 * g.w;
            F[j3] += (t[0] + g.o[0] - X[j3]) * kg - V[j3] * 0.5 * g.w;
            F[j3 + 1] += (t[1] + g.o[1] - X[j3 + 1]) * kg - V[j3 + 1] * 0.5 * g.w;
            F[j3 + 2] += (t[2] + g.o[2] - X[j3 + 2]) * kg - V[j3 + 2] * 0.5 * g.w;
          }
        }
        /* integrar nodos */
        let mv2 = 0;
        for (let i = p.n0; i < p.n1; i++) {
          const i3 = i * 3;
          if (invM[i] === 0) { F[i3] = 0; F[i3 + 1] = 0; F[i3 + 2] = 0; continue; }
          const vx = (V[i3] + F[i3] * im) * dragF, vy = (V[i3 + 1] + F[i3 + 1] * im - ghn) * dragF, vz = (V[i3 + 2] + F[i3 + 2] * im) * dragF;
          F[i3] = 0; F[i3 + 1] = 0; F[i3 + 2] = 0;
          V[i3] = vx; V[i3 + 1] = vy; V[i3 + 2] = vz;
          X[i3] += vx * h; X[i3 + 1] += vy * h; X[i3 + 2] += vz * h;
          const v2 = vx * vx + vy * vy + vz * vz; if (v2 > mv2) mv2 = v2;
        }
        if (mv2 > p.mv2) p.mv2 = mv2;
      }
      /* isla de contacto */
      for (const b of cols) {
        for (let pi = 0; pi < PN; pi++) {
          const p = pan[pi];
          if (p.awake && ballNearPanel(b, p)) island(b, p, h);
        }
      }
      /* contacto balón <-> nodos por impulsos (conserva el momento) */
      for (const b of cols) {
        const Rc = b.r + STRAND_R + 0.002, Rc2 = Rc * Rc, ibm = b.kin ? 0 : 1 / b.m;
        for (let pi = 0; pi < PN; pi++) {
          const p = pan[pi];
          if (!p.awake || !ballNearPanel(b, p)) continue;
          const cx = b.x[0], cy = b.x[1], cz = b.x[2];
          for (let i = p.n0; i < p.n1; i++) {
            const i3 = i * 3;
            if (invM[i] === 0) continue;
            const dx = X[i3] - cx; if (dx > Rc || dx < -Rc) continue;
            const dy = X[i3 + 1] - cy; if (dy > Rc || dy < -Rc) continue;
            const dz = X[i3 + 2] - cz;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= Rc2) continue;
            let d = Math.sqrt(d2), nx, ny, nz;
            if (d < 1e-6) { nx = 0; ny = 0; nz = 1; d = 0; } else { nx = dx / d; ny = dy / d; nz = dz / d; }
            const pen = Rc - d;
            X[i3] += nx * pen; X[i3 + 1] += ny * pen; X[i3 + 2] += nz * pen;      // el nodo sale de la esfera
            const rvx = V[i3] - b.v[0], rvy = V[i3 + 1] - b.v[1], rvz = V[i3 + 2] - b.v[2];
            const vn = rvx * nx + rvy * ny + rvz * nz;
            if (vn < 0) {
              const j = -(1 + E_REST) * vn / (invMass + ibm);
              V[i3] += nx * j * invMass; V[i3 + 1] += ny * j * invMass; V[i3 + 2] += nz * j * invMass;
              b.v[0] -= nx * j * ibm; b.v[1] -= ny * j * ibm; b.v[2] -= nz * j * ibm;
              // fricción tangencial
              const tx = rvx - vn * nx, ty = rvy - vn * ny, tz = rvz - vn * nz, tl = Math.sqrt(tx * tx + ty * ty + tz * tz);
              if (tl > 1e-6) {
                const jt = Math.min(MU * j, tl / (invMass + ibm)), ux = tx / tl, uy = ty / tl, uz = tz / tl;
                V[i3] -= ux * jt * invMass; V[i3 + 1] -= uy * jt * invMass; V[i3 + 2] -= uz * jt * invMass;
                b.v[0] += ux * jt * ibm; b.v[1] += uy * jt * ibm; b.v[2] += uz * jt * ibm;
              }
              if (-vn > b.netHit) b.netHit = -vn;
            }
          }
        }
      }
      /* red contra tubos del marco y suelo */
      for (let q = 0; q < ntNode.length; q++) {
        const i = ntNode[q], i3 = i * 3;
        if (!pan[panelOf[i]].awake) continue;
        for (let m = ntStart[q]; m < ntStart[q + 1]; m++) {
          const ci = ntCaps[m];
          const ax = capA[ci * 3], ay = capA[ci * 3 + 1], az = capA[ci * 3 + 2];
          const bx = capB[ci * 3] - ax, by = capB[ci * 3 + 1] - ay, bz = capB[ci * 3 + 2] - az;
          const l2 = bx * bx + by * by + bz * bz;
          const px = X[i3], py = X[i3 + 1], pz = X[i3 + 2];
          let t = l2 > 0 ? ((px - ax) * bx + (py - ay) * by + (pz - az) * bz) / l2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = ax + bx * t, qy = ay + by * t, qz = az + bz * t;
          const dx = px - qx, dy = py - qy, dz = pz - qz;
          const d2 = dx * dx + dy * dy + dz * dz, R = capR[ci] + STRAND_R + 0.002;
          if (d2 < R * R) {
            const d = Math.sqrt(d2);
            let nx = 0, ny = 0, nz = -1;
            if (d > 1e-6) { nx = dx / d; ny = dy / d; nz = dz / d; }
            X[i3] = qx + nx * R; X[i3 + 1] = qy + ny * R; X[i3 + 2] = qz + nz * R;
            const vn = V[i3] * nx + V[i3 + 1] * ny + V[i3 + 2] * nz;
            if (vn < 0) { V[i3] -= vn * nx; V[i3 + 1] -= vn * ny; V[i3 + 2] -= vn * nz; }
          }
        }
      }
      for (let pi = 0; pi < PN; pi++) {
        const p = pan[pi];
        if (!p.awake) continue;
        for (let i = p.n0; i < p.n1; i++) {
          if (invM[i] === 0) continue;
          const i3 = i * 3;
          if (X[i3 + 1] < 0.004) { X[i3 + 1] = 0.004; if (V[i3 + 1] < 0) V[i3 + 1] = 0; V[i3] *= 0.9; V[i3 + 2] *= 0.9; }
        }
      }
      /* integrar balones y colisiones duras */
      for (const b of balls) {
        b.v[1] -= gh;
        const k = 1 - 0.012 * h;                       // resistencia del aire mínima
        b.v[0] *= k; b.v[1] *= k; b.v[2] *= k;
        b.x[0] += b.v[0] * h; b.x[1] += b.v[1] * h; b.x[2] += b.v[2] * h;
        ballHard(b); ballGround(b, h);
      }
      if (balls.length > 1) ballsPairs();
    }
    /* sueño de los paneles */
    for (const p of pan) {
      if (!p.awake) continue;
      p.maxV = Math.sqrt(p.mv2);
      let busy = !!(grab && pan[grab.panel] === p);
      if (!busy) for (const b of cols) {
        if (Math.abs(b.v[0]) + Math.abs(b.v[1]) + Math.abs(b.v[2]) > 0.08 && ballNearPanel(b, p)) { busy = true; break; }
      }
      if (p.maxV < SLEEP_V && !busy) { if (++p.calm > 40) p.awake = false; } else p.calm = 0;
    }

    for (const b of balls) b.age += DT;
    if (kin) { kin.prev[0] = kin.tgt[0]; kin.prev[1] = kin.tgt[1]; kin.prev[2] = kin.tgt[2]; kin.x[0] = kin.tgt[0]; kin.x[1] = kin.tgt[1]; kin.x[2] = kin.tgt[2]; }
  }

  /* ---------- balones solos (red dormida, balón lejos) ---------- */
  function stepBallsOnly() {
    if (kin) { kin.prev[0] = kin.tgt[0]; kin.prev[1] = kin.tgt[1]; kin.prev[2] = kin.tgt[2]; }
    const n = 6, h = DT / n;
    for (let s = 0; s < n; s++) {
      for (const b of balls) {
        b.v[1] -= GRAV * h; b.x[0] += b.v[0] * h; b.x[1] += b.v[1] * h; b.x[2] += b.v[2] * h;
        ballHard(b); ballGround(b, h);
      }
      if (balls.length > 1) ballsPairs();
    }
  }
  function anyAwake() { for (const p of pan) if (p.awake) return true; return false; }
  function anyBallNear() {
    if (kin) {      // el balón del juego: basta con que se mueva cerca de la red
      const dx = kin.tgt[0] - kin.prev[0], dy = kin.tgt[1] - kin.prev[1], dz = kin.tgt[2] - kin.prev[2];
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 1e-4) { const here = { x: kin.tgt }; for (const p of pan) if (ballNearPanel(here, p) || ballNearPanel(kin, p)) { kin.x = kin.prev.slice(); return true; } }
    }
    for (const b of balls) {
      if (Math.abs(b.v[0]) + Math.abs(b.v[1]) + Math.abs(b.v[2]) < 0.08) continue;
      for (const p of pan) if (ballNearPanel(b, p)) return true;
    }
    return false;
  }

  /* ---------- API pública ---------- */
  let acc = 0, msAvg = 4, maxSteps = 2;
  const now = (typeof performance !== 'undefined' && performance.now) ? () => performance.now() : () => Date.now();
  function update(dt) {
    acc += Math.min(dt, 0.05);
    let steps = 0, ran = false;
    const t0 = now();
    while (acc >= DT && steps < maxSteps) {
      if (anyAwake() || anyBallNear()) { frameStep(); ran = true; } else stepBallsOnly();
      acc -= DT; steps++;
    }
    if (acc > DT) acc = 0;
    if (steps) msAvg = msAvg * 0.9 + (now() - t0) / steps * 0.1;
    return anyAwake();
  }

  function settle(frames) {
    const sv = { drag, cE };
    for (let f = 0; f < frames; f++) {
      const hard = f < frames * 0.8;
      drag = hard ? 12 : sv.drag; cE = hard ? 1.2 : sv.cE;
      for (const p of pan) { p.awake = true; p.calm = 0; }
      frameStep();
    }
    drag = sv.drag; cE = sv.cE;
    V.fill(0);
    X0.set(X);
    wakeAll();
  }
  function reset() {
    X.set(X0); V.fill(0);
    balls.length = 0; grab = null; kin = null; wakeAll();
  }
  function setParam(k, v) { P[k] = v; derive(); wakeAll(); }
  function shoot(S, T, speed, spin) {
    // velocidad inicial para llegar a T desde S compensando la gravedad
    const dx = T[0] - S[0], dy = T[1] - S[1], dz = T[2] - S[2];
    const d = Math.hypot(dx, dy, dz), t = Math.max(0.06, d / speed);
    return addBall(S, [dx / t, dy / t + 0.5 * GRAV * t, dz / t], spin);
  }
  function stats() {
    let ymin = 1e9, zmin = 1e9, mv = 0, aw = 0;
    for (const p of pan) { if (p.awake) aw++; mv = Math.max(mv, p.maxV || 0); }
    for (let i = 0; i < N; i++) { if (invM[i] === 0) continue; ymin = Math.min(ymin, X[i * 3 + 1]); zmin = Math.min(zmin, X[i * 3 + 2]); }
    return { N, E, hexes: net.hexes, awakePanels: aw, maxV: mv, sub, ymin, zmin, ms: msAvg };
  }

  return {
    G, frame, net, N, E, X, V, ea, eb, invM, balls, P, STRAND_R, GRAV, pan,
    update, frameStep, settle, reset, setParam, shoot, addBall, pickNode, grabBegin, grabMove, grabEnd,
    setKin, stats, setMaxSteps: (n) => { maxSteps = Math.max(1, n | 0); }, setSubCap: (n) => { subCap = Math.max(6, n | 0); derive(); }, wake: wakeAll, isAwake: anyAwake, getGrab: () => grab, getSub: () => sub, setIslDamp: (v) => { ISL_DAMP = v; }
  };
}

const api = { create, GEO, tubeMesh, makeCurve, NODE_MASS, STRAND_R };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Goal = api;
})(typeof window !== 'undefined' ? window : globalThis);
