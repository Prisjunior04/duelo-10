"""Espectadores: un cuerpo de dos niveles de detalle, nueve peinados y doce animaciones, en assets/models/publico.bin.
   python 02_animaciones.py publico     (primero: crea blend/publico_clips.blend con los movimientos)
   python 06_publico.py
   La variedad no son modelos distintos: cada persona es la misma malla con otra estatura, complexión, sexo, ropa, peinado y colores, que el juego le pasa por instancia (js/publico.js)."""
import bpy, bmesh, os, sys, json, math, struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils import noise as mn
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhbase import Human, HERE
SAL = os.path.join(HERE, '..', 'assets', 'models', 'publico.bin')
HUESOS = ['pelvis', 'spine_02', 'spine_03', 'head'] + [f'{b}_{s}' for s in 'lr' for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot')]
# partes: lo que decide el color en el juego
CARA, MANO, BRAZO, TORSO, PIERNA, ZAPATO, PELO, GORRA, MOVIL, BUFANDA = range(10)
ESTILO = dict(rapado=1, corto=2, rizado=3, largo=4, coleta=5, mono=6, gorra=7, lana=8, media=9)
FPS = dict(relajado=10, cruzados=10, bolsillos=10, graba=10, charla=10, cabeza=15, boca=15)          # las esperas son lentas: con 10 poses por segundo mezcladas sobra
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

H = Human(.12, 0.); V = H.V
# el cuerpo de base es de atleta: hombros, brazos y muslos bajan a los de una persona cualquiera
for l, k in (('l', 1), ('r', -1)):
    w = H.wsum(*[f'{b}_{l}' for b in ('upperarm', 'lowerarm')]); a, b, c = H.j('upperarm_' + l), H.j('lowerarm_' + l), H.j('hand_' + l)
    for u, v in ((a, b), (b, c)): d = v - u; t = ((V - u) @ d) / (d @ d); m = w * ((t > -.2) & (t <= 1)); V += (m * .12)[:, None] * (u + np.clip(t, 0, 1)[:, None] * d - V)
V[:, 0] *= 1 - .045 * np.clip((V[:, 2] - 1.20) / .15, 0, 1) * np.clip((1.62 - V[:, 2]) / .06, 0, 1) * (1 - H.wsum('hand', 'lowerarm'))
J = {b: H.j(b) for b in H.names}; g = lambda *p: H.wsum(*p)
DED = ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'); wA, wM, wL, wF, wH = g('upperarm', 'lowerarm'), g(*DED), g('thigh', 'calf'), g('foot', 'ball'), g('head', 'neck')
def eje(p, a, b): d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return a + t[:, None] * d, t
def brazo(p):
    """0 en el hombro, 1 en la muñeca"""
    s = np.where(p[:, 0] > 0, 1, 0); o = np.zeros(len(p))
    for k, l in ((1, 'l'), (0, 'r')): a, b, c = J[f'upperarm_{l}'], J[f'lowerarm_{l}'], J[f'hand_{l}']; _, t = eje(p, a, b); _, u = eje(p, b, c); o = np.where(s == k, (t + u) / 2, o)
    return o
pierna = lambda p: np.clip((1.02 - p[:, 2]) / (1.02 - .07), 0, 1)

def mujer(p):
    """lo que cambia el cuerpo de una mujer respecto al de base, punto a punto"""
    q = p.copy(); z = p[:, 2]; ab = np.abs(p[:, 0]); sg = np.sign(p[:, 0]); L = 'l'; bz = sm(.15, .24, ab) * sm(1.02, 1.25, z) * (z < 1.66)
    tr = (1 - bz) * sm(.86, .96, z) * (1 - sm(1.52, 1.60, z)); q[:, 0] *= 1 + tr * (-.12 * np.exp(-((z - 1.17) / .10) ** 2) + .06 * np.exp(-((z - .97) / .09) ** 2) - .07 * sm(1.28, 1.42, z)); q[:, 1] *= 1 - tr * .07 * np.exp(-((z - 1.17) / .12) ** 2)
    q[:, 1] -= tr * (p[:, 1] < -.05) * .040 * np.exp(-((ab - .085) / .055) ** 2 - ((z - 1.355) / .055) ** 2) ; q[:, 1] += tr * (p[:, 1] > .02) * .020 * np.exp(-((ab - .08) / .07) ** 2 - ((z - .95) / .07) ** 2)
    for l, k in (('l', 1), ('r', -1)):          # brazos más finos y hombros más estrechos
        m = bz * (sg == k); a, t = eje(p, J['upperarm_' + l], J['lowerarm_' + l]); b, u = eje(p, J['lowerarm_' + l], J['hand_' + l]); c = np.where((t < 1)[:, None], a, b); q += m[:, None] * (c - p) * .16; q[:, 0] -= m * k * .022
        m = (1 - sm(.74, .86, z)) * sm(.05, .12, z) * (sg == k); a, t = eje(p, J['thigh_' + l], J['calf_' + l]); b, u = eje(p, J['calf_' + l], J['foot_' + l]); c = np.where((t < 1)[:, None], a, b); q += m[:, None] * (c - p) * .07; q[:, 0] -= (1 - sm(.5, .95, z)) * (sg == k) * k * .014
    he = sm(1.56, 1.62, z) * (ab < .14); q[:, 0] *= 1 - he * (.12 * (1 - sm(1.68, 1.78, z)) + .035); q[:, 1] += he * (p[:, 1] < -.06) * .008 * (1 - sm(1.70, 1.77, z)); return q - p

# ---------- piezas de alta resolución ----------
def malla(caras):
    ix = {}; F = [[ix.setdefault(i, len(ix)) for i in f] for f, _ in caras]; k = np.array(list(ix)); return V[k].copy(), F, H.W[k].copy(), k
def suaviza(P, F, n, f=.5, fijo=None):
    vec = [set() for _ in P]
    for q in F:
        for i, a in enumerate(q): vec[a] |= {q[i - 1], q[(i + 1) % len(q)]}
    I = np.concatenate([np.full(len(v), i) for i, v in enumerate(vec)]); K = np.concatenate([list(v) for v in vec]).astype(int); c = np.bincount(I, minlength=len(P))[:, None]
    for _ in range(n):
        m = np.stack([np.bincount(I, P[K, j], len(P)) for j in range(3)], 1) / c; d = (m - P) * f
        if fijo is not None: d *= (1 - fijo)[:, None]
        P = P + d
    return P
def normales(P, F):
    N = np.zeros_like(P)
    for q in F:
        n = np.cross(P[q[1]] - P[q[0]], P[q[-1]] - P[q[0]])
        for i in q: N[i] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
W_ = lambda W, *p: W[:, [i for i, n in enumerate(H.names) if n.startswith(p)]].sum(1)
PZ = []          # (nombre, P, F, W, parte, coord, tela, barriga, triángulos cerca, lejos)
def pieza(n, P, F, W, parte, coord, tela, barriga, cerca, lejos): PZ.append((n, P, F, W, parte, coord, tela, barriga, cerca, lejos))
body, tig = H.F['body'], H.F['helper-tights']; med = lambda f, w: w[f[0]].mean()
cero = lambda P: np.zeros(len(P))
# cabeza y cuello, con los ojos puestos
fs = [f for f in body if med(f, wH) > .35 and V[f[0]].mean(0)[1] < .2]; P, F, W, _ = malla(fs + H.F['helper-l-eye'] + H.F['helper-r-eye']); pieza('cabeza', P, F, W, CARA, cero(P), cero(P), cero(P), 520, 110)
fs = [f for f in body if med(f, wM) > .45]; P, F, W, _ = malla(fs); pieza('manos', P, F, W, MANO, cero(P), cero(P), cero(P), 190, 36)
# la ropa sale de la malla lisa que envuelve el cuerpo: ni dedos de los pies ni músculos marcados
fs = [f for f in tig if med(f, wA) > .38 and med(f, wM) < .5]; P, F, W, _ = malla(fs); t = brazo(P); pieza('brazos', P, F, W, BRAZO, t * 255, 8 + 10 * sm(0, .35, t) * (1 - sm(.45, .9, t)), cero(P), 230, 80)
fs = [f for f in tig if V[f[0]].mean(0)[2] < 1.10 and med(f, wF) < .5 and med(f, wA) + med(f, wM) < .3]; P, F, W, _ = malla(fs); P = suaviza(P, F, 3); t = pierna(P); pieza('piernas', P, F, W, PIERNA, t * 255, 6 + 12 * sm(.25, 1., t), 60 * sm(.95, 1.1, P[:, 2]) * (P[:, 1] < 0), 270, 96)
fs = [f for f in tig if med(f, wF) >= .35 and V[f[0]].mean(0)[2] < .13]; P, F, W, _ = malla(fs); P = suaviza(P, F, 4); N = normales(P, F); P = P + N * .010; P[:, 2] = np.maximum(P[:, 2] - .006, 0); P[:, 1] = np.where(P[:, 1] < -.1, (P[:, 1] + .1) * 1.12 - .1, P[:, 1]); pieza('zapatos', P, F, W, ZAPATO, P[:, 2] / .12 * 255, cero(P), cero(P), 110, 32)
# camiseta: capa suelta por encima del pantalón, con el pecho y la espalda tensados
fs = [f for f in tig if V[f[0]].mean(0)[2] > 1.0 and med(f, wA) + med(f, wM) < .70]; P, F, W, _ = malla(fs); lim = sm(.10, .4, W_(W, 'upperarm')); P = suaviza(P, F, 9, .5, np.maximum(lim, sm(1.56, 1.6, P[:, 2]))); N = normales(P, F); baj = 1 - sm(1.0, 1.25, P[:, 2]); P = P + N * (.012 + .016 * baj)[:, None]
pier = np.unique([i for f, _ in tig for i in f if H.W[i][[H.names.index(b) for b in ('thigh_l', 'thigh_r', 'pelvis')]].sum() > .5]); ari = {}          # el bajo cae recto desde la cadera: el borde inferior se prolonga en dos anillos
for q in F:
    for a, b in zip(q, q[1:] + q[:1]): ari[(a, b)] = ari.get((a, b), 0) + 1
bor = [(a, b) for (a, b) in ari if (b, a) not in ari and P[a, 2] < 1.08 and P[b, 2] < 1.08]; an = sorted({i for e in bor for i in e}); P[an, 2] = 1.0; W0 = W.copy()
W0[:, :] = 0; W0[:, H.names.index('pelvis')] = 1; ant = {i: i for i in an}
for z, k in ((.945, 1.035), (.885, 1.05)):
    c = P[an].mean(0); nue = {i: len(P) + n for n, i in enumerate(an)}; Q = P[an].copy(); Q[:, 2] = z; u = Q[:, :2] - c[:2]; r0 = np.linalg.norm(u, axis=1, keepdims=True); u /= r0; pr = V[pier][np.abs(V[pier, 2] - z) < .07][:, :2] - c[:2]; r1 = (u @ pr.T).max(1, keepdims=True); Q[:, :2] = c[:2] + u * np.maximum(r0 * k, r1 * (u ** 2 @ np.array([[1.], [.9]])) + .016); P = np.concatenate([P, Q]); W = np.concatenate([W, W0[an]]); F += [[ant[b], ant[a], nue[a], nue[b]] for a, b in bor]; ant = nue
N = normales(P, F)
pieza('torso', P, F, W, TORSO, sm(.88, 1.6, P[:, 2]) * 255, cero(P), 255 * np.exp(-((P[:, 2] - 1.12) / .15) ** 2) * np.clip(.35 - N[:, 1], 0, 1), 250, 84)

# ---------- pelo ----------
cab = [f for f in body if med(f, g('head')) > .6]
def linea(p):
    """altura del nacimiento del pelo según lo atrás que esté el punto; las orejas quedan fuera"""
    z = np.interp(p[:, 1], [-.16, -.115, -.075, -.035, .0, .09], [1.846, 1.826, 1.780, 1.765, 1.71, 1.665]); return np.where((np.abs(p[:, 0]) > .076) & (p[:, 1] < .012) & (p[:, 1] > -.06), np.maximum(z, 1.80), z)
def casco(alto, desde=None, ruido=0., esc=20., liso=2):
    zl = linea if desde is None else desde; fs = [f for f in cab if (V[f[0]][:, 2] > zl(V[f[0]])).all()]; P, F, W, _ = malla(fs); c = np.array([0, -.03, 1.775]); N0 = P - c; N0 /= np.linalg.norm(N0, axis=1, keepdims=True); P = suaviza(P, F, liso); q = P[:, 2] - zl(P); h = alto(P) * (.25 + .75 * sm(0, .035, q))
    if ruido: h = h * (1 + ruido * np.array([mn.noise(Vector(p * esc)) for p in P]))
    P = P + N0 * h[:, None]; return P, F, W
def rig_(P, b): W = np.zeros((len(P), len(H.names)), np.float32); W[:, H.names.index(b)] = 1; return W
def cabello(n, P, F, W, parte=PELO, c=130, l=40): pieza('pelo_' + n, P, F, rig_(P, 'head') if W is None else W, parte, np.full(len(P), ESTILO[n]), cero(P), cero(P), c, l)
def tubo(pts, rad, n=8, ap=1.):
    P, F = [], []; pts = [np.array(p, float) for p in pts]
    for i, (p, r) in enumerate(zip(pts, rad)):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a)
        for k in range(n): t = 2 * math.pi * k / n; P.append(p + r * (a * math.cos(t) * ap + b * math.sin(t)))
    for i in range(len(pts) - 1):
        for k in range(n): F.append([i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k])
    F += [list(range(n))[::-1], [len(P) - n + k for k in range(n)]]; P = np.array(P)
    if ((P[F[0][0]] - pts[0]) @ np.cross(P[F[0][1]] - P[F[0][0]], P[F[0][3]] - P[F[0][0]])) < 0: F = [f[::-1] for f in F]
    return P, F
def une(*L):
    P, F = [], []; o = 0
    for p, f in L: P.append(p); F += [[i + o for i in q] for q in f]; o += len(p)
    return np.concatenate(P), F
arriba = lambda p: sm(1.80, 1.87, p[:, 2])
cabello('rapado', *casco(lambda p: .0045 + 0 * p[:, 0])); cabello('corto', *casco(lambda p: .010 + .020 * arriba(p), ruido=.5, esc=26)); cabello('rizado', *casco(lambda p: .034 + .018 * arriba(p), ruido=.55, esc=30), c=190, l=56)
P, F, W = casco(lambda p: .009 + .005 * arriba(p)); a = tubo([(0, .085, 1.815), (0, .125, 1.80), (0, .150, 1.72), (0, .140, 1.62), (0, .130, 1.55)], [.016, .026, .030, .024, .006]); P, F = une((P, F), a); cabello('coleta', P, F, None, c=170, l=54)
P, F, W = casco(lambda p: .009 + .005 * arriba(p)); a = tubo([(0, .030, 1.868), (0, .042, 1.885), (0, .055, 1.905), (0, .068, 1.925), (0, .076, 1.936)], [.020, .042, .048, .036, .010]); P, F = une((P, F), a); cabello('mono', P, F, None, c=170, l=54)
# melenas: la malla de pelo de la base, cortada a la altura que toque y con el casco debajo
def melena(corta, abre):
    P, F, W, _ = malla(H.F['helper-hair']); fs = [q for q in F if P[q][:, 2].mean() > corta]; fs = [q for q in fs if not (P[q][:, 1].mean() < -.078 and P[q][:, 2].mean() < 1.845)]; us = sorted({i for q in fs for i in q}); m = {i: k for k, i in enumerate(us)}; P = P[us]; F = [[m[i] for i in q] for q in fs]; b = 1 - sm(corta, 1.75, P[:, 2]); P[:, 0] *= 1 + abre * b; P[:, 2] = np.maximum(P[:, 2], corta - .01); return P, F
c0 = casco(lambda p: .010 + .008 * arriba(p))[:2]
for n, z, ab in (('largo', 1.50, .02), ('media', 1.645, .06)):
    P, F = melena(z, ab); N = normales(P, F); D = (P - N * .012, [f[::-1] for f in F]); P, F = une(c0, (P, F), D); cabello(n, P, F, None, c=230, l=74)
# gorra y gorro de lana, con el pelo corto asomando
def tapa(z0, inc): return lambda p: np.maximum(z0 + inc * p[:, 1], 0)
P, F, W = casco(lambda p: .015 + .010 * arriba(p), desde=tapa(1.812, -.10)); vs, vf = [], []
for i in range(9):
    a = math.radians(-62 + 124 * i / 8)
    for r, z in ((.082, 1.832), (.150 + .018 * math.cos(a), 1.822 - .010 * math.cos(a))): vs.append((math.sin(a) * r * .92, -.055 - math.cos(a) * r * (1 if r < .1 else 1.05), z - .010 * abs(math.sin(a)) ** 2))
for i in range(8): q = [i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]; vf += [q, q[::-1]]
P, F = une((P, F), (np.array(vs), vf)); cabello('gorra', P, F, None, GORRA, 150, 50); cabello('gorra', *casco(lambda p: .006 + 0 * p[:, 0]), c=60, l=20)
P, F, W = casco(lambda p: .020 + .014 * arriba(p), desde=tapa(1.795, -.22)); cabello('lana', P, F, W, GORRA, 110, 36); cabello('lana', *casco(lambda p: .007 + 0 * p[:, 0]), c=60, l=20)
# teléfono en la mano derecha y bufanda
hx = J['hand_r']; md = J['middle_01_r'] - hx; md /= np.linalg.norm(md); ix_ = J['index_01_r'] - J['pinky_01_r']; pn = np.cross(ix_, md); pn /= np.linalg.norm(pn)
if pn @ (J['thumb_02_r'] - hx) < 0: pn = -pn
ln = np.cross(md, pn); c = hx + md * .105 + pn * .030; P = np.array([c + md * a * .074 + ln * b * .036 + pn * e * .005 for a in (-1, 1) for b in (-1, 1) for e in (-1, 1)]); F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
if ((P[0] - c) @ np.cross(P[1] - P[0], P[2] - P[0])) < 0: F = [f[::-1] for f in F]
pieza('movil', P, F, rig_(P, 'hand_r'), MOVIL, cero(P), cero(P), cero(P), 0, 0)
an = [(.098 * math.sin(a), -.035 - .088 * math.cos(a), 1.585 - .030 * math.cos(a)) for a in np.linspace(math.pi * .06, math.pi * 1.94, 13)]; cae = [(.045, -.150, 1.50), (.055, -.172, 1.38), (.060, -.170, 1.26)]
P, F = une(tubo(an, [.034] * 13, 6), tubo([(.035, -.128, 1.56)] + cae, [.030, .034, .036, .036], 6, .4)); pieza('bufanda', P, F, rig_(P, 'spine_03'), BUFANDA, np.clip((1.56 - P[:, 2]) / .30, 0, 1) * 255, cero(P), cero(P), 0, 70)

# ---------- reducción y empaquetado ----------
def reduce_(P, F, n):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in P], [], F); me.validate(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces[:]); t = len(bm.faces); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(ob)
    if n and t > n: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = n / t; bpy.context.view_layer.objects.active = ob; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    else: ev = me
    Q = np.array([v.co[:] for v in ev.vertices]); T = np.array([p.vertices[:] for p in ev.polygons]); bpy.data.objects.remove(ob); return Q, T
from scipy.spatial import cKDTree
bpy.ops.wm.read_factory_settings(use_empty=True)
MAPA = {'Root': 'pelvis', 'spine_01': 'spine_02', 'ball_l': 'foot_l', 'ball_r': 'foot_r'}
def pesos(W):
    o = np.zeros((len(W), len(HUESOS)))
    for i, n in enumerate(H.names):
        if n == 'neck_01': o[:, 3] += W[:, i] * .5; o[:, 2] += W[:, i] * .5; continue
        d = MAPA.get(n, n if n in HUESOS else 'hand_' + n[-1]); o[:, HUESOS.index(d)] += W[:, i]
    a = np.argsort(-o, 1)[:, :2]; w = np.take_along_axis(o, a, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); return a, w
RAYOS = [Vector((math.cos(a * 2.4) * math.sqrt(1 - z * z), math.sin(a * 2.4) * math.sqrt(1 - z * z), z)) for a, z in ((i, 1 - (i + .5) / 24) for i in range(48))]
todo = une(*[(p[1], p[2]) for p in PZ if not p[0].startswith('pelo') and p[0] not in ('movil', 'bufanda')]); BVH = BVHTree.FromPolygons([tuple(p) for p in todo[0]], todo[1])
def oclusion(p, n):
    n = Vector(n); o = Vector(p) + n * .012; L = [r for r in RAYOS if r.dot(n) > .1]; s = sum(r.dot(n) for r in L); return 1 - .75 * sum(r.dot(n) for r in L if BVH.ray_cast(o, r, .35)[0]) / max(s, 1e-6)
def empaca(k):
    vb, ib, o, cuenta = [], [], 0, {}; by = lambda v: int(np.clip(round(float(v)), 0, 255)); yz = lambda v: (v[0], v[2], -v[1])          # Blender -> juego: Y arriba, mira hacia +Z
    for n, P, F, W, parte, coord, tela, bar, c, l in PZ:
        Q, T = reduce_(P, F, (c, l)[k]); m = min(3, len(P)); d, i = cKDTree(P).query(Q, k=m); w = 1 / (d + 1e-5); w /= w.sum(1, keepdims=True); mez = lambda a: (np.asarray(a, float)[i] * (w if np.ndim(a) == 1 else w[..., None])).sum(1)
        N = normales(Q, T.tolist()); hu, pe = pesos(mez(W)); fem = mujer(Q); co = coord[i[:, 0]] if parte in (PELO, GORRA) else mez(coord); te, ba = mez(tela), mez(bar)
        for j in range(len(Q)):
            vb.append(struct.pack('<4h4b4b4B4B', *[int(round(v / 2 * 32767)) for v in yz(Q[j])], 0, *[int(round(v * 127)) for v in yz(N[j])], 0, *[int(np.clip(round(v / .1 * 127), -127, 127)) for v in yz(fem[j])], 0,
                parte, by(co[j]), by(te[j]), by(ba[j]), int(hu[j, 0]), int(hu[j, 1]), by(pe[j, 0] * 255), by((oclusion(Q[j], N[j]) if parte not in (PELO, GORRA) else .75 + .25 * float(sm(1.70, 1.84, Q[j, 2]))) * 255)))
        ib.append(T + o); o += len(Q); cuenta[n] = cuenta.get(n, 0) + len(T)
    print('NIVEL', k, 'vértices', o, 'triángulos', sum(cuenta.values()), cuenta); return b''.join(vb), np.concatenate(ib).astype('<u2').ravel(), o
niveles = [empaca(0), empaca(1)]

# ---------- animaciones: matrices de los 18 huesos en cada pose ----------
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'blend', 'publico_clips.blend')); rig = bpy.data.objects['RigArquero']; META = json.load(open(os.path.join(HERE, 'blend', 'publico_clips.json'))); rig.animation_data_create()
for t in rig.animation_data.nla_tracks: t.mute = True
EJ = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); filas, clips = [], {}; f0 = 0
for n, m in META.items():
    act = bpy.data.actions[n]; rig.animation_data.action = act
    if act.slots: rig.animation_data.action_slot = act.slots[0]
    f = FPS.get(n, 30); N = int(round(m['dur'] * f)); clips[n] = [f0, N, round(N / m['dur'], 4)]; f0 += N
    for k in range(N):
        x = k / N * m['dur'] * 30; bpy.context.scene.frame_set(int(x), subframe=x - int(x)); fila = []
        for b in HUESOS:
            pb = rig.pose.bones[b]; M = np.array(pb.matrix @ pb.bone.matrix_local.inverted()); R = EJ @ M[:3, :3] @ EJ.T; t = EJ @ M[:3, 3]; fila.append(np.concatenate([R, t[:, None]], 1))
        filas.append(fila)
A = np.array(filas, np.float16); print('POSES', A.shape, clips)
cz = lambda b: [round(float(v), 4) for v in (J[b][0], J[b][2], -J[b][1])]; ojo = V[np.unique([i for f, _ in H.F['helper-l-eye'] for i in f])].mean(0)
cab_ = dict(huesos=len(HUESOS), filas=int(A.shape[0]), clips=clips, cuello=cz('head'), ojo=[round(float(v), 4) for v in (ojo[0], ojo[2], -ojo[1])], niveles=[dict(v=n[2], i=len(n[1])) for n in niveles]); js = json.dumps(cab_, separators=(',', ':')).encode(); js += b' ' * (-(len(js) + 4) % 4)
with open(SAL, 'wb') as f:
    f.write(struct.pack('<I', len(js)) + js)
    for vb, ib, _ in niveles: f.write(vb); b = ib.tobytes(); f.write(b + b'\0' * (-len(b) % 4))
    f.write(A.tobytes())
print('PUBLICO', os.path.getsize(SAL), 'bytes', js.decode())
