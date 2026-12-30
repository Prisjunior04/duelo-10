"""Estadios de la tienda: tribunas fila por fila, techos, entorno y sitio de cada hincha.
   python blender/tienda/estadios_obras.py [nombre ...]   (los diseños están allí; aquí, las herramientas)
Cada uno sale en dos archivos: modelos/estadio_X.glb (malla) y modelos/estadio_X.bin (dónde está cada persona).
En la malla, el color por vértice lleva el tono y la luz propia; `uv.x` = material + oclusión y `uv.y` = sol que le llega. Los materiales (hormigón, ladrillo, butacas, agua...) los dibuja js/render.js (uMat 10).
Aquí x es la banda, +y el arco rival y z la altura. El campo ocupa |x| < 21 y |y| < 27: nada puede entrar ahí."""
from comun import *
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
import struct
def lin(h): v = rgb(h) / 255; return tuple(np.where(v < .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4))
LISO, HORM, BUTACA, LADRI, CHAPA, ROCA, NIEVE, MARMOL, LED, AGUA, MADERA, HOJA, VIDRIO, LAVA, LONA, GAS = range(16)
SOL = np.array([.50, -.42, .70]); SOL /= np.linalg.norm(SOL); PI2 = 2 * math.pi
cos, sen = math.cos, math.sin
def L_(h, k=1.): return np.clip(np.array(lin(h)) * k, 0, 1)
class Obra:
    def __init__(s, semilla=1): s.V, s.F, s.C, s.M, s.S, s.D, s.X, s.g = [], [], [], [], [], [], [], 1; s.macizo = False; s.gente = []; s.r = np.random.default_rng(semilla)
    def cara(s, P, c, m=LISO, luz=0., suave=0, dos=False):
        """`c` y `luz` pueden ser uno por punto. `dos`: hoja que se ve por ambos lados"""
        o = len(s.V); n = len(P); s.V += [tuple(p) for p in P]; s.F.append(tuple(range(o, o + n))); c = np.asarray(c, float); s.C += [(*(c if c.ndim == 1 else c[i]), luz if np.isscalar(luz) else luz[i]) for i in range(n)]; s.M.append(m); s.S.append(suave); s.D.append(dos); s.X.append(s.macizo)
    def solido(f):
        def g(s, *a, **k):
            m = s.macizo; s.macizo = True; f(s, *a, **k); s.macizo = m
        return g
    def grupo(s): s.g += 1; return s.g
    @solido
    def caja(s, c, d, col, m=LISO, giro=0., luz=0., base=False):
        q = Matrix.Rotation(giro, 3, 'Z'); v = [Vector(c) + q @ Vector((d[0] * a, d[1] * b, d[2] * e)) for a in (-.5, .5) for b in (-.5, .5) for e in (0, 1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3)) + (((0, 2, 6, 4),) if base else ()): s.cara([v[i] for i in f], col, m, luz)
    @solido
    def tubo(s, a, b, r, col, n=5, m=LISO, r2=None, luz=0.):
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((.013, .021, 1) if abs(d.z) < .95 else (1, 0, 0))).normalized(); w = d.cross(u); g = s.grupo(); r2 = r if r2 is None else r2; A = [[p + (u * cos(PI2 * i / n) + w * sen(PI2 * i / n)) * q for i in range(n)] for p, q in ((a, r), (b, r2))]
        for i in range(n): j = (i + 1) % n; s.cara([A[0][i], A[0][j], A[1][j], A[1][i]], col, m, luz, g)
    @solido
    def torno(s, x, y, perfil, n, m=LISO, giro=0., esc=(1, 1), suave=True):
        """perfil: [(radio, alto, color, luz)]"""
        T = giro + np.linspace(0, PI2, n + 1)[:-1]; R = [[(x + p[0] * esc[0] * cos(t), y + p[0] * esc[1] * sen(t), p[1]) for t in T] for p in perfil]
        for k in range(len(perfil) - 1):
            g = s.grupo() if suave else 0
            for i in range(n):
                j = (i + 1) % n; P = [R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]]
                if perfil[k + 1][0] == 0: P = P[:3]
                elif perfil[k][0] == 0: P = [P[0], P[2], P[3]]
                s.cara(P, perfil[k][2], m, perfil[k][3] if len(perfil[k]) > 3 else 0., g)
    @solido
    def cupula(s, x, y, z, r, alto, col, n=28, k=7, m=LISO, nervio=None):
        g = s.grupo(); P = [[(x + r * cos(math.pi / 2 * j / k) ** .8 * cos(PI2 * i / n), y + r * cos(math.pi / 2 * j / k) ** .8 * sen(PI2 * i / n), z + alto * sen(math.pi / 2 * j / k)) for i in range(n)] for j in range(k)] + [[(x, y, z + alto)] * n]
        for j in range(k):
            for i in range(n): q = (i + 1) % n; c = nervio if nervio is not None and i % 4 == 0 else col; s.cara([P[j][i], P[j][q], P[j + 1][q], P[j + 1][i]][:4 if j < k - 1 else 3], c, m, 0, g)
    def rejilla(s, G, col, m=LISO, suave=True, cierra=False, dos=False, luz=None):
        """G[j][i] = punto; col(i, j) o un color"""
        g = s.grupo() if suave else 0; nj, ni = len(G), len(G[0]); f = col if callable(col) else (lambda i, j: col)
        for j in range(nj - 1):
            for i in range(ni if cierra else ni - 1): q = (i + 1) % ni; I = ((i, j), (q, j), (q, j + 1), (i, j + 1)); s.cara([G[b][a] for a, b in I], [f(a, b) for a, b in I], m, [luz(a, b) for a, b in I] if luz else 0., g, dos)
# ---------- recorridos ----------
class Recta:
    """tramo recto de a hasta b; hacia fuera queda a la derecha de quien camina"""
    def __init__(s, a, b): s.a, s.b = np.array(a, float), np.array(b, float); d = s.b - s.a; s.L = np.linalg.norm(d); s.u = d / s.L; s.n = np.array((s.u[1], -s.u[0])); s.cierra = False; s.curvas = [(0, s.L, 0)]
    def en(s, t): return s.a + s.u * t, s.n
class Ovalo:
    """rectángulo de esquinas redondas, en sentido antihorario desde el centro de la banda derecha. `abre`: ángulo (grados) que se deja abierto alrededor de +y"""
    def __init__(s, hx, hy, r):
        s.hx, s.hy, s.r = hx, hy, r; s.cierra = True; a, b = hx - r, hy - r; q = r * math.pi / 2; s.T = [('l', (hx, 0), (0, 1), b), ('c', (a, b), 0, q), ('l', (a, hy), (-1, 0), 2 * a), ('c', (-a, b), 90, q), ('l', (-hx, b), (0, -1), 2 * b), ('c', (-a, -b), 180, q), ('l', (-a, -hy), (1, 0), 2 * a), ('c', (a, -b), 270, q), ('l', (hx, -b), (0, 1), b)]; s.L = sum(t[3] for t in s.T)
        s.curvas = []; o = 0
        for t in s.T: s.curvas.append((o, o + t[3], t[0] == 'c')); o += t[3]
    def en(s, t):
        t = t % s.L
        for k, p, d, l in s.T:
            if t <= l + 1e-9:
                if k == 'l': return np.array(p) + np.array(d) * t, np.array((d[1], -d[0]), float)
                a = math.radians(d) + t / s.r; n = np.array((cos(a), sen(a))); return np.array(p) + n * s.r, n
            t -= l
class Tramo:
    """parte de otro recorrido"""
    def __init__(s, C, t0, t1): s.C, s.t0, s.L, s.cierra = C, t0, t1 - t0, False
    def en(s, t): return s.C.en(s.t0 + t)
def cortes(C, paso=3.2, pasillo=9.6, ancho=1.15):
    """[(t0, t1, es_pasillo)]: bloques de butacas separados por escaleras"""
    n = max(1, round(C.L / pasillo)); b = C.L / n; o = []
    for k in range(n):
        a0 = k * b; fin = (k + 1) * b; p1 = fin - (ancho if (C.cierra or k < n - 1) else 0); q = max(1, round((p1 - a0) / paso)); o += [(a0 + (p1 - a0) * i / q, a0 + (p1 - a0) * (i + 1) / q, False) for i in range(q)]
        if p1 < fin: o.append((p1, fin, True))
    return o
def pt(C, t, d, z): p, n = C.en(t); return (p[0] + n[0] * d, p[1] + n[1] * d, z)
def franja(E, C, K, d0, z0, d1, z1, col, m=LISO, luz=0., dos=False, col2=None):
    """cinta a lo largo del recorrido, de (d0, z0) a (d1, z1)"""
    for t0, t1, _ in K: E.cara([pt(C, t0, d0, z0), pt(C, t1, d0, z0), pt(C, t1, d1, z1), pt(C, t0, d1, z1)], col, m, luz, 0, dos)
def grada(E, C, z0, d0, filas, col, butaca, fondo=.82, alza=(.36, .50), pasillo=9.6, lleno=.86, m=HORM, dibujo=None, frente=1.05, borde=None, sep=.60, respaldo=True, K=None):
    """tribuna completa. `butaca`: color, o función (t/L, fila/filas) -> color. Devuelve los cortes, el fondo y la altura del último escalón"""
    K = K or cortes(C, pasillo=pasillo); col = np.asarray(col); z = z0; d = d0; r = E.r; bc = butaca if callable(butaca) else (lambda u, v: butaca)
    if frente: franja(E, C, K, d0 - .02, z0 - frente, d0 - .02, z0 + .95, borde if borde is not None else col * .9, m); franja(E, C, K, d0 - .02, z0 + .95, d0 + .14, z0 + .95, col * 1.1, m)
    for k in range(filas):
        h = alza[0] + (alza[1] - alza[0]) * k / max(1, filas - 1)
        for t0, t1, p in K:
            c = np.clip(col * (1.18 if p else 1.), 0, 1); a, b = pt(C, t0, d, z), pt(C, t1, d, z); E.cara([a, b, pt(C, t1, d + fondo, z), pt(C, t0, d + fondo, z)], c, m)
            E.cara([pt(C, t0, d + fondo, z), pt(C, t1, d + fondo, z), pt(C, t1, d + fondo, z + h), pt(C, t0, d + fondo, z + h)], c * .86, m)
            if p:
                E.cara([pt(C, t0, d + fondo * .55, z), pt(C, t1, d + fondo * .55, z), pt(C, t1, d + fondo * .55, z + h * .5), pt(C, t0, d + fondo * .55, z + h * .5)], np.clip(c * 1.25, 0, 1), m); E.cara([pt(C, t0, d + fondo * .55, z + h * .5), pt(C, t1, d + fondo * .55, z + h * .5), pt(C, t1, d + fondo, z + h * .5), pt(C, t0, d + fondo, z + h * .5)], c, m); continue
            q = d + fondo * .80
            if respaldo: E.cara([pt(C, t0, q, z + .06), pt(C, t1, q, z + .06), pt(C, t1, q + .10, z + .66), pt(C, t0, q + .10, z + .66)], bc((t0 + t1) / 2 / C.L, k / max(1, filas - 1)), BUTACA, [0, 0, 1, 1], 0, True)
            n = max(1, int(np.linalg.norm(np.array(pt(C, t1, q, 0)) - np.array(pt(C, t0, q, 0))) / sep))
            for i in range(n):
                if r.random() < lleno: E.gente.append(pt(C, t0 + (t1 - t0) * (i + .5 + r.uniform(-.22, .22)) / n, d + fondo * .46 + r.uniform(-.08, .08), z))
        d += fondo; z += h
    return K, d, z
def muro(E, C, K, d, z0, z1, col, m=HORM, luz=0.): franja(E, C, K, d, z0, d, z1, col, m, luz)
def techo(E, C, K, d0, z0, d1, z1, col, m=CHAPA, esp=.35, canto=None, luz=0.):
    """losa inclinada: cara de abajo, de arriba y canto que mira al campo"""
    franja(E, C, K, d0, z0, d1, z1, np.asarray(col) * .9, m, luz, True); franja(E, C, K, d0, z0 + esp, d1, z1 + esp, col, m); franja(E, C, K, d0, z0 - .15, d0, z0 + esp + .1, col if canto is None else canto, LISO, luz)
def tapas(E, C, d0, z0, filas, fondo, alza, zt, col, m=HORM, lados=(0, 1)):
    """costados de una tribuna recta"""
    for q in lados:
        t = C.L * q; z = z0; d = d0
        for k in range(filas): h = alza[0] + (alza[1] - alza[0]) * k / max(1, filas - 1); E.cara([pt(C, t, d, 0), pt(C, t, d + fondo, 0), pt(C, t, d + fondo, z + 1.0), pt(C, t, d, z + 1.0)], col, m, 0, 0, True); d += fondo; z += h
def cercha(E, a, b, alto, col, n=6, r=.07, abajo=True):
    a, b = Vector(a), Vector(b); h = Vector((0, 0, -alto if abajo else alto)); E.tubo(a, b, r, col, 4); p0 = a
    for i in range(n): t0, t1 = i / n, (i + 1) / n; k = lambda t: h * (.35 + .65 * sen(math.pi * min(1, t * 1.0) * .5)); A, B = a.lerp(b, t0) + k(t0), a.lerp(b, t1) + k(t1); E.tubo(A, B, r, col, 4); E.tubo(a.lerp(b, t0), B if i % 2 else A, r * .6, col, 3); E.tubo(a.lerp(b, t1), A if i % 2 else B, r * .6, col, 3)
def arcos(E, a, b, z0, z1, n, col, sombra, prof=1.4, hueco=.66, alto=.80, m=MARMOL, ms=LISO, clave=None, luz=0.):
    """muro con arcos de medio punto que mira al campo. a -> b deja el fondo a la derecha"""
    C = Recta(a, b); w = C.L / n; q = w * hueco / 2; ztop = z0 + (z1 - z0) * alto; zi = ztop - q
    for k in range(n):
        c = (k + .5) * w; P = lambda t, z, d=0.: pt(C, c + t, d, z); A = [(q * cos(t), zi + q * sen(t)) for t in np.linspace(math.pi, 0, 9)]
        for s in (-1, 1): E.cara([P(-w / 2, z0), P(-q, z0), P(-q, zi), P(-w / 2, zi)] if s < 0 else [P(q, z0), P(w / 2, z0), P(w / 2, zi), P(q, zi)], col, m)
        for (x0, y0), (x1, y1) in zip(A, A[1:]): E.cara([P(x0, y0), P(x1, y1), P(x1, z1), P(x0, z1)], col, m); E.cara([P(x0, y0), P(x1, y1), P(x1, y1, prof), P(x0, y0, prof)], col * .8, m)
        for s in (-1, 1): E.cara([P(s * w / 2, zi), P(s * q, zi), P(s * q, z1), P(s * w / 2, z1)], col, m); E.cara([P(s * q, z0), P(s * q, zi), P(s * q, zi, prof), P(s * q, z0, prof)], col * .8, m)
        E.cara([P(-q, z0, prof), P(q, z0, prof), P(q, ztop, prof), P(-q, ztop, prof)], sombra, ms, luz)
        if clave is not None: E.caja(P(0, ztop - .1, -.12), (.5, .5, .7), clave)
def terreno(E, r0, r1, nr, na, alto, color, m, a0=0., a1=PI2, luz=None, centro=(0, 0)):
    """relieve continuo en anillo: `alto(x, y, k)` y `color(x, y, z, pendiente)`; k va de 0 (cerca) a 1"""
    c = abs(a1 - a0 - PI2) < 1e-6; A = np.linspace(a0, a1, na + 1)[:-1] if c else np.linspace(a0, a1, na); K = np.linspace(0, 1, nr) ** 1.25; R = r0 + (r1 - r0) * K; X = centro[0] + R[:, None] * np.cos(A); Y = centro[1] + R[:, None] * np.sin(A); Z = alto(X, Y, K[:, None] * np.ones_like(X)); g0 = np.gradient(Z, axis=0) / np.gradient(R)[:, None]; g1 = (np.roll(Z, -1, 1) - np.roll(Z, 1, 1)) / (R[:, None] * 2 * (A[1] - A[0])); S = np.hypot(g0, g1); C = color(X, Y, Z, S); Lz = luz(X, Y, Z, S) if luz else None
    E.rejilla([[(X[j, i], Y[j, i], Z[j, i]) for i in range(X.shape[1])] for j in range(nr)], lambda i, j: C[j, i], m, True, c, False, (lambda i, j: float(Lz[j, i])) if luz else None); return X, Y, Z
def fb(X, Y, e, n=5, s=0, q=False):
    v = fbm3(np.stack([X * e, Y * e, np.zeros_like(X) + s * 3.7], -1), n, s); return 1 - np.abs(v * 2 - 1) if q else v
def esfera(E, x, y, z, r, col, n=20, k=12, m=LISO, luz=0., def_=0., s=0):
    G = []
    for j in range(k + 1):
        f = []
        for i in range(n): a, b = math.pi * j / k, PI2 * i / n; v = np.array((sen(a) * cos(b), sen(a) * sen(b), cos(a))); q = r * (1 + (def_ * (fbm3(v[None] * 1.7 + s, 3, s)[0] * 2 - 1) if def_ else 0)); f.append((x + v[0] * q, y + v[1] * q, z + v[2] * q))
        G.append(f)
    v = E.macizo; E.macizo = True; E.rejilla(G[::-1], col, m, True, True, False, (lambda i, j: luz) if luz else None); E.macizo = v
def arbol(E, x, y, h, col, tronco, r, copa=3, m=HOJA):
    E.tubo((x, y, -.1), (x, y, h * .45), h * .028, tronco, 5, MADERA, h * .018)
    for k in range(copa): a = r.uniform(0, PI2); q = h * r.uniform(.17, .25); esfera(E, x + cos(a) * h * .13, y + sen(a) * h * .13, h * (.52 + .20 * k / max(1, copa - 1)) + q * .3, q, np.clip(col * r.uniform(.75, 1.25), 0, 1), 8, 5, m, 0, .35, int(r.integers(1, 99)))
def cipres(E, x, y, h, col, r): E.torno(x, y, [(h * .10, 0, col * .7), (h * .135, h * .22, col), (h * .12, h * .5, col * 1.1), (h * .07, h * .78, col * 1.2), (0, h, col * 1.2)], 9, HOJA)
def palmera(E, x, y, h, col, tronco, r):
    a = r.uniform(0, PI2); k = r.uniform(.4, 1.3); p = [Vector((x + cos(a) * k * t * t, y + sen(a) * k * t * t, h * t)) for t in np.linspace(0, 1, 5)]
    for u, v, q in zip(p, p[1:], (.24, .19, .16, .14)): E.tubo(u, v, q, tronco, 6, MADERA, q * .85)
    n = 11
    for i in range(n):
        b = PI2 * i / n + r.uniform(-.2, .2); l = h * r.uniform(.30, .38); e = r.uniform(.35, .75); d = Vector((cos(b), sen(b), 0)); w = Vector((-sen(b), cos(b), 0)); P = [p[-1] + d * l * t + Vector((0, 0, l * (e * t - 1.05 * t * t))) for t in np.linspace(0, 1, 5)]; W = [.05, .34, .40, .30, .02]
        for j in range(4):
            for s in (-1, 1): q = lambda t: P[t] + w * s * W[t] - Vector((0, 0, W[t] * .55)); E.cara([P[j], q(j), q(j + 1), P[j + 1]], np.clip(col * (1.25 if s > 0 else .85) * r.uniform(.85, 1.15), 0, 1), LISO, 0, 0, True)
    for i in range(4): b = PI2 * i / 4; esfera(E, p[-1].x + cos(b) * .2, p[-1].y + sen(b) * .2, h - .28, .15, L_('#6b4a22'), 6, 4)
def torre_luz(E, x, y, h, col, giro, filas=4, cols=6, celosia=True):
    """poste de focos con su panel mirando al campo"""
    q = Matrix.Rotation(giro, 3, 'Z'); P = lambda a, b, c: tuple(Vector((x, y, 0)) + q @ Vector((a, b, c)))
    if celosia:
        L4 = ((-1, -1), (1, -1), (1, 1), (-1, 1)); w = lambda z: 1.15 - .75 * z / h; N = 7
        for a, b in L4: E.tubo(P(a * w(0), b * w(0), -.2), P(a * w(h), b * w(h), h), .10, col, 4)
        for k in range(N):
            z0, z1 = h * k / N, h * (k + 1) / N
            for i in range(4): a, b = L4[i], L4[(i + 1) % 4]; E.tubo(P(a[0] * w(z0), a[1] * w(z0), z0), P(b[0] * w(z1), b[1] * w(z1), z1), .045, col, 3)
    else: E.tubo(P(0, 0, -.2), P(0, 0, h), .42, col, 8, LISO, .24)
    W, H = cols * .72, filas * .72; E.caja(P(0, .25, h - .3), (W + .3, .3, H + .3), col * .7, LISO, giro)
    for i in range(cols):
        for j in range(filas): c = P((i - (cols - 1) / 2) * .72, -.02, h + .02 + j * .72 - .14); E.caja(c, (.54, .30, .54), L_('#fff6e0'), LISO, giro, 1.)
def pantalla(E, x, y, z, w, h, giro, marco, col, patas=None):
    q = Matrix.Rotation(giro, 3, 'Z'); P = lambda a, b, c: tuple(Vector((x, y, z)) + q @ Vector((a, b, c))); E.caja(P(0, .35, 0), (w, .7, h), marco, LISO, giro, 0, True); E.cara([P(-w / 2 + .25, -.03, .25), P(w / 2 - .25, -.03, .25), P(w / 2 - .25, -.03, h - .25), P(-w / 2 + .25, -.03, h - .25)], col, LED, 1.)
    if patas: [E.tubo(P(s * w * .32, .4, 0), P(s * w * .32, .4, -patas), .22, marco, 6) for s in (-1, 1)]
def vallas_led(E, C, col, d=-1.2, alto=.95, lados=None):
    """publicidad luminosa delante de la tribuna"""
    K = [(C.L * i / 12, C.L * (i + 1) / 12, False) for i in range(12)] if not C.cierra else cortes(C, 4, 1e9); franja(E, C, K, d, .02, d + .05, alto, col, LED, .75); franja(E, C, K, d + .05, alto, d + .35, alto - .05, L_('#23262c'), LISO)
# ---------- salida ----------
OJOS = [Vector((x, y, z)) for x in (-15, 0, 15, 24) for y in (-22, 0, 22) for z in (.4, 5, 24)]
def termina(E, n):
    """hornea la oclusión y el sol, quita lo que nunca se ve desde el campo y exporta"""
    V = np.array(E.V); r = np.random.default_rng(9); T = BVHTree.FromPolygons([tuple(v) for v in V], [f for f, m in zip(E.F, E.M) if m != LAVA], epsilon=0.);
    dirs = r.normal(size=(18, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; soles = [Vector(SOL + r.normal(size=3) * .035).normalized() for _ in range(5)]; caras, colores, uv, nor, grupos = [], [], [], [], []; memo = {}
    for f, m, g, dos, mac in zip(E.F, E.M, E.S, E.D, E.X):
        P = [Vector(V[i]) for i in f]; c = sum(P, Vector()) / len(P); N = Vector((0, 0, 0))
        for i in range(1, len(P) - 1): N += (P[i] - P[0]).cross(P[i + 1] - P[0])
        if N.length < 1e-7: continue
        N.normalize(); lejos = c.length > 75; d = [N.dot(o - c) for o in OJOS]
        if dos: N = N if N.dot(Vector((0, 0, 9)) - c) > 0 else -N
        elif mac:
            if max(d) <= 0: continue          # la cara de atrás de un cuerpo cerrado: nadie la ve
        elif m in (ROCA, NIEVE, HOJA, AGUA):          # terreno: siempre mira al cielo
            if N.z < 0: N = -N
        elif N.z < -.6 or abs(N.z) <= .6 and N.dot(Vector((0, 0, 6)) - c) < 0: N = -N          # láminas: el piso mira arriba y el muro, al campo
        F_ = []
        for i, p in zip(f, P):
            q = p.lerp(c, .10) + N * .04; k = (round(p.x, 2), round(p.y, 2), round(p.z, 2), round(N.x, 1), round(N.y, 1), round(N.z, 1))
            if k not in memo:
                a = 0
                if m in (LED, LAVA): a = 1; s = 1
                else:
                    D = [Vector(v) if N.dot(Vector(v)) > 0 else -Vector(v) for v in dirs[:10 if lejos else 18]]; to = 0
                    for v in D:
                        w = N.dot(v) + .15; h = T.ray_cast(q, v, 60 if lejos else 26); to += w; k_ = 1 if h[0] is None else min(1, h[3] / (60 if lejos else 26)) ** 1.0 * .85; k_ = min(k_, .35) if v.z < -.05 and h[0] is None and False else k_; a += w * k_
                    a /= to; s = np.mean([T.ray_cast(q, v, 120)[0] is None for v in soles]) if N.dot(Vector(SOL)) > -.05 or dos else 0.
                memo[k] = (a, float(s))
            F_.append(memo[k])
        caras.append(f); grupos.append(g); nor.append(N); colores.append([E.C[i] for i in f]); uv.append([(m + .05 + .90 * a, 1 - s) for a, s in F_])
    # vértices únicos y normales: suaves dentro de cada grupo, planas fuera
    Q = np.round(V, 3); U, inv = np.unique(Q, axis=0, return_inverse=True); inv = inv.ravel(); ac = {}
    for f, g, N in zip(caras, grupos, nor):
        if g:
            for i in f: k = (g, inv[i]); ac[k] = ac.get(k, Vector()) + N
    L5 = [caras, colores, uv, nor, grupos]; bien = []          # sin puntos repetidos en una misma cara: Blender no los admite
    for f, c, u, N, g in zip(*L5):
        v = [int(inv[i]) for i in f]; J = [k for k in range(len(f)) if v[k] not in v[:k]]
        if len(J) > 2: bien.append(([f[k] for k in J], [c[k] for k in J], [u[k] for k in J], N, g))
    caras, colores, uv, nor, grupos = zip(*bien); limpia(); me = bpy.data.meshes.new('escenario'); me.from_pydata([tuple(v) for v in U], [], [tuple(int(inv[i]) for i in f) for f in caras]); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); ul = me.uv_layers.new(name='u'); k = 0; NN = []
    for p, f, g, N, co, u in zip(me.polygons, caras, grupos, nor, colores, uv):
        for l, i, c, t in zip(p.loop_indices, f, co, u): ca.data[l].color = c; ul.data[l].uv = t; NN.append((ac[(g, inv[i])].normalized() if g and ac[(g, inv[i])].length > 1e-6 else N)[:])
        p.use_smooth = True
    me.normals_split_custom_set(NN); me.color_attributes.active_color = ca; o = bpy.data.objects.new('escenario', me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new('escenario'); m.use_nodes = True; nt = m.node_tree; v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'; nt.links.new(v.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); me.materials.append(m)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, f'estadio_{n}.blend'), compress=True); exporta(os.path.join(MOD, f'estadio_{n}.glb'))
    G = np.array(E.gente) if E.gente else np.zeros((0, 3)); G = G[r.permutation(len(G))]; d = bytearray(struct.pack('<I', len(G)))
    for x, y, z in G:
        p = Vector((x, y, z + 1.1)); a = np.mean([T.ray_cast(p, Vector((abs(v[0]) * -np.sign(x) * .6, abs(v[1]) * -np.sign(y) * .6, abs(v[2]) + .2)).normalized(), 24)[0] is None for v in dirs[:8]]); s = np.mean([T.ray_cast(p, v, 120)[0] is None for v in soles[:3]]); d += struct.pack('<hhhBB', round(x * 100), round(z * 100), round(-y * 100), int(255 * (.35 + .65 * a)), int(255 * s))
    if len(G): open(os.path.join(MOD, f'estadio_{n}.bin'), 'wb').write(d)          # solo si tiene público en tribunas
    tr = sum(len(f) - 2 for f in caras); print('ESTADIO', n, 'caras', len(E.F), 'tris', tr, 'gente', len(G), 'glb', os.path.getsize(os.path.join(MOD, f'estadio_{n}.glb')) // 1024, 'KB')
