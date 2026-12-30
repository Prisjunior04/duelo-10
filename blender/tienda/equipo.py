"""Guantes y guayos de la tienda, con la mano y el esqueleto del juego: sirven a los ocho arqueros.
   python blender/tienda/equipo.py [magma cosmos real glaciar clasico voltio]  [b_lava b_cosmos b_real b_hielo b_retro]"""
from comun import *
import bmesh, importlib.util
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from PIL import ImageDraw
from scipy.ndimage import gaussian_filter
import balones as Bal
_s = importlib.util.spec_from_file_location('arqueros', os.path.join(BL, '01_arqueros.py')); G = importlib.util.module_from_spec(_s); _s.loader.exec_module(G)
from pinturas import fbm
W, HH = 1024, 512
def mm(*L): return [(a / 1000, b / 1000) for a, b in L]
def capsula(p, q, r0, r1, n=5):
    """contorno alargado de p a q"""
    d = np.subtract(q, p); an = math.atan2(d[1], d[0]); return [(p[0] + r0 * math.cos(an + math.pi / 2 + t), p[1] + r0 * math.sin(an + math.pi / 2 + t)) for t in np.linspace(0, math.pi, n)] + [(q[0] + r1 * math.cos(an - math.pi / 2 + t), q[1] + r1 * math.sin(an - math.pi / 2 + t)) for t in np.linspace(0, math.pi, n)]
def rombo(p, q, r): p, q = np.array(p), np.array(q); d = q - p; n = np.array([-d[1], d[0]]) / np.linalg.norm(d) * r; m = p + d * .45; return [tuple(p), tuple(m - n), tuple(q), tuple(m + n)]
def dedo(S, i, u, v):
    """tramo del dedo i entre las fracciones u y v de su largo, por el dorso"""
    P = np.array(S[i]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; f = lambda t: (np.interp(t * L[-1], L, P[:, 0]), np.interp(t * L[-1], L, P[:, 1])); return f(u), f(v)
def voro(n, caja, s, junta=.0012):
    """placas irregulares: celdas de Voronoi recortadas a un óvalo y separadas por una junta"""
    r = np.random.default_rng(s); (ax, ay, rx, ry) = caja; P = []
    while len(P) < n:
        q = r.uniform(-1, 1, 2)
        if np.hypot(*q) < .96 and all(np.hypot(*(q - k)) > 1.45 / math.sqrt(n) for k in P): P.append(q)
    P = [(ax + a * rx, ay + b * ry) for a, b in P]; out = []
    for i, p in enumerate(P):
        pol = [(ax + rx * math.cos(t), ay + ry * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 14)[:-1]]
        for j, q in enumerate(P):
            if i == j: continue
            n_ = np.subtract(q, p); l = np.linalg.norm(n_); n_ = n_ / l; k = np.dot(np.add(p, q) / 2, n_) - junta; new = []
            for a, b in zip(pol, pol[1:] + pol[:1]):
                da, db = np.dot(a, n_) - k, np.dot(b, n_) - k
                if da <= 0: new.append(tuple(a))
                if da * db < 0: t = da / (da - db); new.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            pol = new
        if len(pol) > 2: out.append(pol)
    return out
CEN = (-.004, .052)          # centro del dorso (hacia el pulgar, hacia los dedos)
def corona(c, k): return [(c[0] + x * k, c[1] + y * k) for x, y in ((-1, -.7), (1, -.7), (1.12, .75), (.55, .1), (0, 1.0), (-.55, .1), (-1.12, .75))]
def bolt(c, k): return [(c[0] + x * k, c[1] + y * k) for x, y in ((.35, 1.35), (.75, .15), (.18, .15), (.42, -1.3), (-.78, .28), (-.12, .28), (-.35, 1.35))]
# ---------- guantes: placas (polígono, alto mm, grupo) y colores. grupo: p = placa principal, d = dedo, v = vivo ----------
def g_magma(S): return [(p, 2.6 + 1.6 * Bal.az(i), 'p') for i, p in enumerate(voro(9, (*CEN, .040, .034), 5))] + [(rombo(*dedo(S, i, a, b), .0072), 3.4, 'd') for i in range(1, 5) for a, b in ((.02, .34), (.37, .62), (.66, .92))] + [(rombo(*dedo(S, 0, .42, .9), .0075), 3., 'd')]
def g_cosmos(S):
    L = []
    for k, r in enumerate((.012, .022, .032)):
        t0, t1 = .5 + k * .9, 4.6 + k * .9; T = np.linspace(t0, t1, 9); L += [([(CEN[0] + (r + s * .0022) * 1.1 * math.cos(t), CEN[1] + (r + s * .0022) * math.sin(t)) for s, t in ((-1, T[i]), (1, T[i]), (1, T[i + 1]), (-1, T[i + 1]))], 2.2, 'v') for i in range(8)]
    return L + [([(CEN[0] + .0075 * math.cos(t), CEN[1] + .0075 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 13)[:-1]], 4.6, 'p')] + [(capsula(*dedo(S, i, .06, .90), .0026, .0016), 2.0, 'd') for i in range(5)]
def g_real(S): return [(corona((CEN[0], CEN[1] - .002), .021), 3.2, 'p'), (capsula((CEN[0] - .028, CEN[1] - .026), (CEN[0] + .028, CEN[1] - .026), .003, .003), 2.4, 'v')] + [(capsula(*dedo(S, i, a, b), .0074, .0066), 2.2, 'd') for i in range(1, 5) for a, b in ((.04, .26), (.44, .56), (.76, .86))] + [(capsula(*dedo(S, 0, .5, .8), .0076, .0066), 2.2, 'd')]
def g_glaciar(S): return [([(a + x, b + y) for x, y in ((-w, -l * .5), (w * .9, -l * .62), (w * 1.05, l * .2), (0, l), (-w * .9, l * .3))], h, 'p') for a, b, w, l, h in ((-.004, .058, .011, .026, 7.5), (.019, .050, .008, .020, 5.6), (-.027, .050, .008, .019, 5.4), (.007, .030, .007, .014, 4.2), (-.016, .029, .007, .014, 4.0))] + [([*[(p[0] + x, p[1] + y) for x, y in ((-.0062, 0), (.0062, 0))], q], 3.8, 'd') for i in range(1, 5) for a, b in ((.04, .36), (.42, .66), (.70, .94)) for p, q in [dedo(S, i, a, b)]]
def g_clasico(S): return [(capsula((CEN[0] + x, .022), (CEN[0] + x * 1.12, .078), .0052, .0058, 6), 3.0, 'p') for x in (-.029, -.0095, .0095, .029)] + [(capsula(*dedo(S, i, a, b), .0068, .0064), 2.4, 'd') for i in range(1, 5) for a, b in ((.05, .15), (.27, .37), (.49, .59), (.71, .81))]
def g_voltio(S): return [(bolt((CEN[0], CEN[1] + .001), .024), 3.4, 'p')] + [([(p[0] - .0066, p[1]), (p[0], p[1] + .006), (p[0] + .0066, p[1]), (p[0] + .0066, p[1] + .0055), (p[0], p[1] + .0115), (p[0] - .0066, p[1] + .0055)], 1.9, 'd') for i in range(1, 5) for a in (.06, .24, .42, .60, .78) for p in [dedo(S, i, a, a)[0]]]
# palma, dorso, dedos, placa, placa de dedo, correa, vivo: (color, rugosidad, metal, luz)
GUANTES = dict(
 magma=dict(f=g_magma, plano=True, grosor=.0012, palma=('#e2541a', .82, 0, 0), dorso=('#ff5a0a', .5, 0, .9), dedos=('#1c1817', .78, 0, 0), p=('#2e2623', .85, 0, 0), d=('#3a2f2a', .8, 0, 0), correa=('#141110', .6, 0, 0), v=('#ff7a18', .5, 0, .8), hebilla='#ff5a0a', fondo='magma'),
 cosmos=dict(f=g_cosmos, plano=False, grosor=0., palma=('#d9d2f5', .70, 0, 0), dorso=('#2a1170', .24, .3, 0), dedos=('#1a0d4a', .28, .3, 0), p=('#ff5fd0', .12, .4, .55), d=('#62e6ff', .2, .2, .7), correa=('#0d0828', .35, 0, 0), v=('#8a6bff', .15, .7, .15), hebilla='#62e6ff', fondo='nebulosa'),
 real=dict(f=g_real, plano=False, grosor=.0008, palma=('#f7f0de', .78, 0, 0), dorso=('#f4ead2', .55, 0, 0), dedos=('#f4ead2', .55, 0, 0), p=('#ffb42a', .16, 1, 0), d=('#ffb42a', .20, 1, 0), correa=('#5a0f22', .50, 0, 0), v=('#ffb42a', .18, 1, 0), hebilla='#ffb42a', fondo='rombos'),
 glaciar=dict(f=g_glaciar, plano=True, grosor=.0018, palma=('#eaf6fd', .74, 0, 0), dorso=('#1c6fc4', .42, 0, 0), dedos=('#cfeafa', .50, 0, 0), p=('#7fd4ff', .06, .1, .14), d=('#a8e4ff', .08, .1, .10), correa=('#0b2c5a', .45, 0, 0), v=('#ffffff', .4, 0, 0), hebilla='#7fd4ff', fondo='escarcha'),
 clasico=dict(f=g_clasico, plano=False, grosor=.0005, palma=('#b8452c', .88, 0, 0), dorso=('#8a5228', .68, 0, 0), dedos=('#a5682f', .66, 0, 0), p=('#d9a55c', .62, 0, 0), d=('#d9a55c', .62, 0, 0), correa=('#4a2a14', .60, 0, 0), v=('#efe0bd', .7, 0, 0), hebilla='#d8b04a', fondo='cuero'),
 voltio=dict(f=g_voltio, plano=True, grosor=0., palma=('#20242e', .80, 0, 0), dorso=('#1b1e27', .38, .4, 0), dedos=('#2a2e3a', .42, .3, 0), p=('#ffe81c', .30, 0, .45), d=('#ffe81c', .34, 0, .30), correa=('#0b0d13', .5, 0, 0), v=('#4cc4ff', .3, 0, .6), hebilla='#ffe81c', fondo='carbono'))

def suave_poly(p, n):
    """subdivide el contorno para que se adapte a la curva de la mano"""
    return [tuple(np.add(np.multiply(a, 1 - i / n), np.multiply(b, i / n))) for a, b in zip(p, p[1:] + p[:1]) for i in range(n)]
def placa(bm, dl, ul, bvh, kd, src, marco, pol, alto, plano, uv):
    w, sdv, fd, pn = marco; c = np.mean(pol, 0); big = max(np.linalg.norm(np.subtract(p, c)) for p in pol); P = suave_poly(pol, 2 if big > .012 else 1); alto /= 1000; m = min(np.linalg.norm(np.subtract(p, c)) for p in P); bi = min(.0016, m * .3)
    def pt(q, h):
        o = w + sdv * q[0] + fd * q[1]; r = bvh.ray_cast(o - pn * .09, pn, .2)
        if r[0] is None: r = bvh.find_nearest(o - pn * .02)
        n = (r[1] if r[1].dot(pn) < 0 else -r[1]); n = (n * .5 - pn * .8).normalized(); v = bm.verts.new(r[0] + n * h); i = kd.find(r[0])[1]
        for g, x in src[i].items(): v[dl][g] = x
        return v
    esc = lambda q, k: tuple(np.add(c, np.multiply(np.subtract(q, c), k))); R_ = [[pt(q, -.0012) for q in P], [pt(q, alto * (.55 if plano else .72)) for q in P], [pt(esc(q, 1 - bi / m), alto * (1 if not plano else .8)) for q in P]]; ce = pt(c, alto * (1.12 if not plano else 1.25)); Fs = []
    for A_, B_ in zip(R_, R_[1:]): Fs += [bm.faces.new([A_[i], A_[(i + 1) % len(P)], B_[(i + 1) % len(P)], B_[i]]) for i in range(len(P))]
    T = [bm.faces.new([R_[2][i], R_[2][(i + 1) % len(P)], ce]) for i in range(len(P))]; bm.normal_update()
    if sum((f.normal * f.calc_area() for f in T), Vector()).dot(pn) > 0: bmesh.ops.reverse_faces(bm, faces=Fs + T)
    for f in Fs + T:
        f.smooth = not plano
        for l in f.loops: l[ul].uv = uv(l.vert.co, True)
def mano(H, J, s, E):
    ix = lambda *p: [i for i, n in enumerate(H.names) if n.startswith(p)]; V = H.V; T = {b: Vector(H.j(b, 'tail')) for b in H.names}; smooth = G.smooth; wt = G.wt
    HAND = ix(*[f'{b}_{q}_{s}' if b != 'hand' else f'hand_{s}' for b in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky') for q in ('01', '02', '03')]); w, e = J[f'hand_{s}'], J[f'lowerarm_{s}']; d = (w - e).normalized(); arm = HAND + ix(f'lowerarm_{s}')
    fs = [f for f in H.F['body'] if H.W[f[0]][:, arm].sum(1).mean() > .9 and (Vector(V[f[0]].mean(0)) - w).dot(d) > -.10]; bm, dl, ul = G.sub_bm(H, fs); G.cut(bm, w - d * .082, -d); G.lap(bm, 3, .45); bm.normal_update()
    k1, k5, m1 = J[f'index_01_{s}'], J[f'pinky_01_{s}'], J[f'middle_01_{s}']; pn = (k1 - w).cross(k5 - w).normalized()
    if pn.dot(J[f'thumb_02_{s}'] - (k1 + w) / 2) < 0: pn = -pn
    fd = m1 - w; fd = (fd - pn * fd.dot(pn)).normalized(); sdv = fd.cross(pn) * (1 if s == 'l' else -1); fing = [i for i in HAND if '_0' in H.names[i]]
    S = [[((q - w).dot(sdv), (q - w).dot(fd)) for q in [J[f'{fi}_0{k}_{s}'] for k in (1, 2, 3)] + [T[f'{fi}_03_{s}']]] for fi in ('thumb', 'index', 'middle', 'ring', 'pinky')]; retro = E['fondo'] == 'cuero'
    for v in bm.verts:
        t = (v.co - w).dot(d); fg = min(1, wt(v, dl, fing)); pal = v.normal.dot(pn); hand = float(smooth(-.012, .012, t)); st = float(smooth(-.012, -.018, t) * smooth(-.062, -.054, t)); cu = float(smooth(-.058, -.075, t))
        v.co += v.normal * (.0055 + E['grosor'] + hand * (.0030 + .0032 * max(0, pal) + .0026 * max(0, -pal) * (1 - fg) + .0012 * fg) + .0062 * st + (.0085 if retro else .0050) * cu)
    G.lap(bm, 1, .3); G.subdivide(bm); bm.normal_update(); rollo = .0022 if retro else .0013
    for v in bm.verts:
        t = (v.co - w).dot(d); pal = v.normal.dot(pn); q = v.co - w; b = q.dot(fd); fg = min(1, wt(v, dl, fing))
        if t > 0: v.co -= v.normal * .0018 * math.exp(-(pal / .16) ** 2)          # costura lateral hundida
        if pal < -.2 and fg > .4: v.co += v.normal * rollo * math.cos(b * 2 * math.pi / .0135)
        if pal > .3 and fg < .3 and .012 < b < .085: v.co += v.normal * .0010 * math.cos(b * 2 * math.pi / .034)          # almohadillas de la palma
    def uv(p, back): q = p - w; return ((.5 if back else 0) + .5 * min(.995, max(.005, (q.dot(sdv) + .115) / .25)), min(.995, max(.005, (q.dot(fd) + .09) / .32)))
    for f in bm.faces:
        back = f.normal.dot(pn) < 0
        for l in f.loops: l[ul].uv = uv(l.vert.co, back)
    bm.normal_update(); bm.verts.ensure_lookup_table(); bvh = BVHTree.FromBMesh(bm); kd = KDTree(len(bm.verts)); src = []
    for i, v in enumerate(bm.verts): kd.insert(v.co, i); src.append(dict(v[dl].items()))
    kd.balance(); G.hem(bm, lambda v: (G.closest_axis(v.co, e, w)[0] - v.co).normalized(), .009); base = G.finish(bm, f'guante_{s}', bpy.data.materials['guantes'], H); alta = base.copy(); alta.data = base.data.copy(); bpy.context.collection.objects.link(alta); G.decimate(base, .20)
    bm = bmesh.new(); dl = bm.verts.layers.deform.new(); ul = bm.loops.layers.uv.new('UV')
    for pol, alto, _ in E['f'](S): placa(bm, dl, ul, bvh, kd, src, (w, sdv, fd, pn), pol, alto, E['plano'], uv)
    # muñequera: lengüeta con hebilla sobre el dorso
    for pol, h, *_ in CIERRES[E.get('cierre', 'clasico')]: placa(bm, dl, ul, bvh, kd, src, (w, sdv, fd, pn), pol, h, False, uv)
    pl = G.finish(bm, f'placas_{s}', bpy.data.materials['guantes'], H); return base, pl, alta, S
# cierres: (contorno en mm, alto, color que lleva: None = el de la tira, 'h' = hebilla, 'v' = vivo)
CIERRES = dict(
 clasico=((mm((-24, -52), (22, -52), (26, -36), (22, -20), (-24, -20)), 2.6, None), (mm((-13, -46), (9, -46), (11, -36), (9, -26), (-13, -26)), 4.6, 'h')),
 punto=(),
 doble=((mm((-26, -33), (24, -33), (27, -25), (24, -17), (-26, -17)), 2.8, None), (mm((-27, -55), (20, -55), (23, -47), (20, -39), (-27, -39)), 2.8, None), (mm((4, -30), (17, -30), (19, -25), (17, -20), (4, -20)), 4.6, 'h'), (mm((-20, -52), (-7, -52), (-5, -47), (-7, -42), (-20, -42)), 4.6, 'h')),
 cruzado=((mm((-27, -55), (-15, -57), (26, -23), (22, -15), (12, -16)), 2.6, None), (mm((27, -55), (15, -57), (-26, -23), (-22, -15), (-12, -16)), 3.6, 'v'), (mm((-8, -36), (0, -44), (8, -36), (0, -28)), 5.4, 'h')),
 ancho=((mm((-28, -57), (17, -57), (27, -47), (27, -27), (17, -17), (-28, -17)), 3.0, None), (mm((-22, -51), (12, -51), (20, -43), (20, -40), (-22, -40)), 4.4, 'v'), (mm((-22, -35), (20, -35), (20, -31), (12, -23), (-22, -23)), 4.4, 'h')))
def dentro(A_, B_, pol, sup=1):
    """máscara suave de un polígono en metros sobre la rejilla (a, b) del dorso"""
    im = Image.new('L', (W * 2, HH * 2)); f = lambda p: ((.5 + .5 * (p[0] + .115) / .25) * W * 2, (1 - (p[1] + .09) / .32) * HH * 2); ImageDraw.Draw(im).polygon([f(p) for p in pol], fill=255); return np.asarray(im.resize((W, HH), Image.BOX), np.float32) / 255
def pinta_guante(n, E, S):
    U, Vv = np.meshgrid((np.arange(W) + .5) / W, 1 - (np.arange(HH) + .5) / HH); back = U > .5; a = ((U % .5) * 2) * .25 - .115; b = Vv * .32 - .09; C = np.zeros((HH, W, 3), np.float32); M = np.zeros((HH, W, 3), np.float32); h = np.zeros((HH, W), np.float32)
    def pon(m, q, k=1.): C[:] = mezcla(C, m, rgb(q[0]), k); M[:] = mezcla(M, m, q[1:], k)
    D = []
    for sg in S:
        dm = np.full((HH, W), 9., np.float32)
        for (x0, y0), (x1, y1) in zip(sg, sg[1:]): t = np.clip(((a - x0) * (x1 - x0) + (b - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); dm = np.minimum(dm, np.hypot(a - x0 - t * (x1 - x0), b - y0 - t * (y1 - y0)))
        D.append(dm)
    o = np.sort(np.stack(D), 0); near, d2 = o[0], o[1] - o[0]; kn = np.mean([s[0][1] for s in S[1:]]); ded = (b > kn + .010); pal, dor = ~back, back; fin = fbm(HH, W, 200, 31, 2); me_ = fbm(HH, W, 22, 8, 4); P3 = np.stack([a * 30, b * 30, 0 * a], -1)
    # palma: látex con poro, líneas de flexión y rebordes de costura
    pon(pal, E['palma']); C[:] = np.where(pal[..., None], C * (.88 + .2 * me_ + .08 * fin)[..., None], C); h += pal * .35 * fin
    if E['fondo'] == 'cuero': g = np.maximum(np.cos(a * 2 * math.pi / .0042) * np.cos(b * 2 * math.pi / .0042), 0); h += pal * g * 1.5; C[:] = np.where(pal[..., None], C * (.82 + .3 * g)[..., None], C)          # goma de puntos, como las de los setenta
    else:
        for y in (kn - .004, kn - .040): l = pal * np.exp(-((b - y - .010 * np.sin(a * 26)) / .0014) ** 2) * (b > 0); h -= l * 1.6; C *= (1 - .35 * l)[..., None]
        hx = np.abs(np.sin(a * 700) * np.sin(b * 700)) * ss(.012, .018, b) * (near > .001); h += pal * hx * .25
    pon(pal * ded * ss(.0095, .0112, near), E['dedos'], .9)
    # dorso
    pon(dor, E['dorso']); f = E['fondo']
    if f == 'magma': g = paneles_2d(a, b, 26, 3); pon(dor * ss(.004, .0075, g), ('#1a1412', .85, 0, 0)); C[:] = mezcla(C, dor * ss(.0022, .0, g), rgb('#ffd24a'), .8)
    elif f == 'nebulosa': n1, n2 = Bal.fbm3(P3 * 1.3, 5, 3), Bal.fbm3(P3 * 1.6 + 5, 5, 9); C[:] = mezcla(C, dor * ss(.45, .7, n1), rgb('#c2329a'), .9); C[:] = mezcla(C, dor * ss(.55, .75, n2), rgb('#3aa6ff'), .8); r = np.random.default_rng(2).random((HH, W)); e = dor * (r > .9955); C[:] = mezcla(C, e, (255, 255, 255)); M[..., 2] = np.maximum(M[..., 2], e)
    elif f == 'rombos': q = np.minimum(np.abs(((a + b) / .013) % 1 - .5), np.abs(((a - b) / .013) % 1 - .5)); h += dor * ss(0, .4, q) * 1.6; l = dor * ss(.05, .015, q); C *= (1 - .22 * l)[..., None]
    elif f == 'escarcha': n1 = Bal.fbm3(P3 * 1.5, 5, 4); C[:] = mezcla(C, dor * ss(.42, .75, n1 + (b - .03) * 3), rgb('#dff4ff'), .85); h += dor * n1 * 1.2
    elif f == 'cuero': n1 = Bal.fbm3(P3 * 1.2, 5, 6); C[:] = np.where(dor[..., None], C * (.72 + .55 * n1)[..., None], C); h += dor * (Bal.ruido(P3 * 30) * .6 + n1 * .5)
    elif f == 'carbono': te = ((np.floor(a / .0028) + np.floor(b / .0028)) % 2) * 2 - 1; C[:] = np.where(dor[..., None], C * (1 + .28 * te)[..., None], C); h += dor * te * .22; z = np.abs(b - .006 - .010 * np.abs(((a / .022) % 1) * 2 - 1)); pon(dor * ss(.0016, .0008, z) * ~ded, E['v'])
    pon(dor * ded * ss(.0112, .0095, near), E['dedos']); h += dor * ded * (.5 + .5 * np.cos(b * 2 * math.pi / .0135)) * .8; C *= (1 - .18 * dor * ded * (.5 - .5 * np.cos(b * 2 * math.pi / .0135)))[..., None]
    if callable(f): f(pon, dor, ded, a, b, C, M, h, near)          # dibujos de guantes_pro.py: cubren también los dedos
    sm = np.exp(-(d2 / .0014) ** 2) * ded; C *= (1 - .5 * sm)[..., None]; h -= sm * 1.4
    for x in (.0088,): pu = ded * ss(.0011, .0005, np.abs(near - x)) * (np.sin(b * 2 * math.pi / .0034) > -.2); C[:] = mezcla(C, pu, rgb(E['v'][0]), .75); h += pu * .9          # pespunte
    for pol, alto, gr in E['f'](S):
        m = dentro(a, b, pol); pon(m, E[gr]); h *= 1 - m; n1 = Bal.fbm3(P3 * 4, 4, 7)
        if E[gr][2] < .5: C[:] = mezcla(C, m, C * (.80 + .4 * n1)[..., None]); h += m * n1 * (2.2 if E['plano'] and f == 'magma' else .5)
        else: M[..., 0] += m * (n1 - .5) * .25
    # muñequera elástica, tira y hebilla
    if E.get('cierre', 'clasico') == 'clasico':
        wr = b < -.010; pon(wr, E['correa']); h += wr * .35 * np.sin(a * 2100); st = ss(-.013, -.016, b) * ss(-.060, -.057, b); pon(st, E['correa']); C[:] = mezcla(C, st, rgb(E['correa'][0]) * 1.25 + 6)
        for y in (-.0205, -.0525): pon(st * ss(.0019, .0010, np.abs(b - y)), E['v'])
        te = (np.sin(a * 1700) * np.sin(b * 1700)) * st; h += te * .5; heb = dentro(a, b, mm((-13, -46), (9, -46), (11, -36), (9, -26), (-13, -26))); pon(heb, (E['hebilla'], *E['p'][1:])); h -= heb * ss(.35, .6, np.sin(a * 1500)) * .8
    elif E['cierre'] == 'punto':          # sin tira: manga de punto acanalado con dos anillos de color
        wr = b < -.010; pon(wr, E['correa']); ca = .5 + .5 * np.sin(a * 2 * math.pi / .0052); h += wr * ca * 1.5; C *= (1 - .22 * wr * (1 - ca))[..., None]
        for y, w in ((-.0185, .0032), (-.0640, .0045), (-.0560, .0012)): pon(wr * ss(w, w - .0006, np.abs(b - y)), E['v'])
    else:
        wr = b < -.010; pon(wr, E['correa']); h += wr * .35 * np.sin(a * 2100); C[:] = np.where(wr[..., None], C * .82, C); pon(wr * ss(.0014, .0008, np.abs(b + .0125)), E['v']); pon(wr * ss(.0014, .0008, np.abs(b + .0635)), E['v'])
        for pol, _, k in CIERRES[E['cierre']]:
            m = dor * dentro(a, b, pol); q = (E['hebilla'], *E['p'][1:]) if k == 'h' else E['v'] if k == 'v' else E['correa']; pon(m, q); C[:] = mezcla(C, m, rgb(q[0]) * (1. if k else 1.25) + (0 if k else 6)); h = h * (1 - m) + m * ((np.sin(a * 1700) * np.sin(b * 1700)) * .5 if k != 'h' else ss(.35, .6, np.sin(a * 1500)) * -.8)
            bo = m - gaussian_filter(m, 3.2); pon(ss(.10, .30, bo) * m, E['v'] if not k else E['correa'], .8)
    mapas('guante_' + n, C, normal(gaussian_filter(h, .6), 1.1), M[..., 0], M[..., 1], M[..., 2])
def paneles_2d(a, b, n, s, caja=(-.06, .07, -.02, .19)): from scipy.spatial import cKDTree; r = np.random.default_rng(s); P = np.stack([r.uniform(*caja[:2], n * 3), r.uniform(*caja[2:], n * 3)], 1); d = cKDTree(P).query(np.stack([a, b], -1), 2)[0]; return d[..., 1] - d[..., 0]

# ---------- guayos ----------
# tacos: c = cónico, h = hoja, m = mixto; caña: alto extra del cuello en m; cordon: pasadas de cordón (0 = sin cordones)
GUAYOS = dict(
 b_lava=dict(tacos='h', cana=.045, cordon=0, piel=('#1e1816', .55, 0, 0), suela=('#ff5a0a', .35, 0, .55), vivo=('#ff7a18', .4, 0, .8), punta=('#3a2a24', .8, 0, 0), dib='grietas'),
 b_cosmos=dict(tacos='m', cana=.030, cordon=0, piel=('#2b1278', .16, .35, 0), suela=('#62e6ff', .2, .2, .4), vivo=('#ff5fd0', .2, .3, .5), punta=('#140a3c', .2, .3, 0), dib='nebulosa'),
 b_real=dict(tacos='c', cana=.0, cordon=6, piel=('#f8f1e0', .38, 0, 0), suela=('#ffb42a', .18, 1, 0), vivo=('#ffb42a', .18, 1, 0), punta=('#ece0c2', .45, 0, 0), dib='laurel'),
 b_hielo=dict(tacos='m', cana=.020, cordon=5, piel=('#bfe6fa', .20, .05, 0), suela=('#1257b0', .25, .1, .1), vivo=('#1c6fc4', .25, .1, 0), punta=('#eefaff', .55, 0, 0), dib='facetas'),
 b_retro=dict(tacos='c', cana=.0, cordon=7, piel=('#1b1715', .42, 0, 0), suela=('#e9dfc8', .70, 0, 0), vivo=('#f2ead6', .6, 0, 0), punta=('#241e1b', .5, 0, 0), dib='cuero'))
def bota(H, J, s, E):
    V = H.V; ix = lambda *p: [i for i, n in enumerate(H.names) if n.startswith(p)]; ankle = J['foot_l'].z; smooth = G.smooth; fi = ix(f'foot_{s}', f'ball_{s}', f'calf_{s}'); P = np.array([V[i] for i in np.unique([i for f, _ in H.F['body'] for i in f]) if H.W[i, fi].sum() > .6 and V[i][2] < ankle + .05 + E['cana']])
    a, b = np.array(J[f'foot_{s}']), np.array(J[f'ball_{s}']); ax = b - a; ax[2] = 0; ax /= np.linalg.norm(ax); sd = np.array([-ax[1], ax[0], 0]); sg = 1 if s == 'l' else -1; L = (P - a) @ ax; l0, l1 = L[P[:, 2] < ankle + .05].min() - .009, L.max() + .013; Sx = (P - a) @ sd; Z = P[:, 2]; LL = l1 - l0
    bm = bmesh.new(); dl = bm.verts.layers.deform.new(); ul = bm.loops.layers.uv.new('UV'); NS, NR = 34, 28; prof = []; ca = E['cana']; gi = {n: i for i, n in enumerate(H.names)}
    for k in range(NS):
        u2 = .5 - .5 * math.cos(math.pi * k / (NS - 1)); l = l0 + LL * u2; m = np.abs(L - np.clip(l, l0 + .02, l1 - .028)) < .017; m &= Z < (ankle + .045 if l < .04 else 9); prof.append([l, Sx[m].min(), Sx[m].max(), Z[m].max()])
    prof = np.array(prof)
    for _ in range(3): prof[1:-1, 1:] = .25 * prof[:-2, 1:] + .5 * prof[1:-1, 1:] + .25 * prof[2:, 1:]
    def pesos(v, l, z): bw = float(smooth(np.dot(b - a, ax) - .02, np.dot(b - a, ax) + .03, l)); cw = .55 * float(smooth(ankle - .01, ankle + .05, z)); cw = max(cw, float(smooth(ankle + .04, ankle + .09, z))); v[dl][gi[f'ball_{s}']] = bw * (1 - cw); v[dl][gi[f'foot_{s}']] = (1 - bw) * (1 - cw); v[dl][gi[f'calf_{s}']] = cw
    rings = []
    for k in range(NS):
        l, q0, q1, zt = prof[k]; hc = min(1, (l - l0) / .042); tc = min(1, (l1 - l) / .074); cap = math.sqrt(max(0, 1 - (1 - hc) ** 2)) * max(0, 1 - (1 - tc) ** 2.3) ** .5; toe = float(smooth(l1 - .085, l1, l)); waist = 1 - .10 * math.exp(-((l - (l0 + .42 * LL)) / .035) ** 2)
        c = (q0 + q1) / 2 - sg * .006 * toe * (1 if sd[0] > 0 else -1); hw = ((q1 - q0) / 2 + .0035) * (.10 + .90 * cap) * waist * .95; z0 = .013 + .006 * toe ** 2 + .006 * math.exp(-((l - (l0 + .40 * LL)) / .03) ** 2); ht = .016 + (zt - .010) * (.42 + .58 * min(1, cap * 1.15))
        if l < .05: ht = max(ht, ankle + .030 * float(smooth(l0, l0 + .03, l)))
        if l > l0 + .5 * LL: t2 = min(1, (l1 - l) / .040); ht = max(ht, z0 + .006 + (.046 + .02 * min(1, (l1 - l) / .12)) * math.sqrt(max(0, 1 - (1 - t2) ** 2)))          # puntera redonda
        ring = []; uu = (l - l0) / LL
        for r in range(NR):
            t = 2 * math.pi * r / NR - math.pi / 2; cx, cz = math.cos(t), math.sin(t); x = math.copysign(abs(cx) ** (.58 if cz < 0 else .92), cx); zz = math.copysign(abs(cz) ** (.42 if cz < 0 else 1.0), cz); mid = z0 + (ht - z0) * .30; z = mid + zz * ((ht - mid) if zz > 0 else (mid - z0)); taper = 1 - .34 * max(0, zz) ** 1.4 * (1 - .4 * toe); wel = 1 + .035 * math.exp(-((z - z0 - .008) / .005) ** 2)
            extra = 0
            if E['dib'] == 'grietas' and .28 < uu < .9 and abs(cz) < .8: extra = .0022 * (Bal.az(k // 2 * 9 + r // 3) - .3)
            if E['dib'] == 'nebulosa' and uu > .25 and cz > -.5: extra = .0014 * math.cos(uu * 60 + zz * 3)
            if E['dib'] == 'facetas' and .15 < uu < .95 and cz > -.6: extra = .0020 * ((k % 3 == 0) - .4) * ((r % 4 == 0) + .3)
            if E['dib'] in ('laurel', 'cuero') and uu < .24 and abs(cz) < .75: extra = .0016          # contrafuerte del talón
            pos = a + ax * l + sd * (c + (hw + extra) * x * taper * wel); v = bm.verts.new((pos[0], pos[1], z + (extra if cz > .5 else 0))); pesos(v, l, z); ring.append(v)
        rings.append(ring)
    def uvb(k, r): return (.005 + .99 * (prof[k, 0] - l0) / LL, .01 + .98 * (r / NR if sg * sd[0] > 0 else 1 - r / NR))
    for k in range(NS - 1):
        for r in range(NR):
            f = bm.faces.new([rings[k][r], rings[k][(r + 1) % NR], rings[k + 1][(r + 1) % NR], rings[k + 1][r]])
            for l_, (kk, rr) in zip(f.loops, ((k, r), (k, r + 1), (k + 1, r + 1), (k + 1, r))): l_[ul].uv = uvb(kk, rr)
    for f, kk in ((bm.faces.new(rings[0][::-1]), 0), (bm.faces.new(rings[-1]), NS - 1)):
        for l_ in f.loops: l_[ul].uv = uvb(kk, NR * .25)
    def pinta(vs, uv, hueso=None):
        vs = set(vs)
        for v in vs:
            if hueso: v[dl][gi[hueso]] = 1
            for l_ in v.link_loops: l_[ul].uv = uv
    zona = {'suela': (.5, .015), 'vivo': (.012, .5), 'cordon': (.988, .5)}
    # cuello tejido: anillos alrededor de la pantorrilla
    if ca:
        cs = [Vector(J[f'foot_{s}']) + Vector((0, .012, 0)), Vector(J[f'calf_{s}'])]; prev = None; z_ = np.linspace(ankle + .012, ankle + .030 + ca, 6)
        for j, zz in enumerate(z_):
            m = np.abs(Z - zz) < .012; Q = P[m][:, :2]; o = Q.mean(0); ring = []
            for r in range(20): t = 2 * math.pi * r / 20; dr = np.array([math.cos(t), math.sin(t)]); ra = ((Q - o) @ dr).max() + .0115 + .0012 * (j % 2) + (.002 if j == 5 else 0); v = bm.verts.new((o[0] + dr[0] * ra, o[1] + dr[1] * ra, zz)); cw = float(smooth(ankle - .01, ankle + .06, zz)); v[dl][gi[f'calf_{s}']] = cw; v[dl][gi[f'foot_{s}']] = 1 - cw; ring.append(v)
            if prev:
                for r in range(20):
                    f = bm.faces.new([prev[r], prev[(r + 1) % 20], ring[(r + 1) % 20], ring[r]])
                    for l_ in f.loops: l_[ul].uv = (.02 + .1 * (l_.vert in ring), .30 + .4 * r / 20) if j < 5 else zona['vivo']
            prev = ring
    # tacos
    cn, ho = 'c' in E['tacos'], 'h' in E['tacos']; mix = E['tacos'] == 'm'
    for i, (l, x) in enumerate(((l0 + .030, -.020), (l0 + .030, .020), (l0 + .055, -.022), (l0 + .055, .022), (l0 + .60 * LL, -.032), (l0 + .60 * LL, .030), (l0 + .745 * LL, -.030), (l0 + .745 * LL, .026), (l0 + .67 * LL, -.002), (l0 + .88 * LL, 0))):
        k = int(np.abs(prof[:, 0] - l).argmin()); pos = a + ax * l + sd * (x + (prof[k, 1] + prof[k, 2]) / 2); hoja = ho or mix and i < 4 or mix and i in (6, 7); g = f'ball_{s}' if l > l0 + .57 * LL else f'foot_{s}'; an = math.atan2(ax[1], ax[0]) + (.45 * (1 if x > 0 else -1) if hoja else 0)
        if hoja: M_ = Matrix.Translation((pos[0], pos[1], .0080)) @ Matrix.Rotation(an, 4, 'Z') @ Matrix.Diagonal((1.75, .62, 1, 1)); r_ = bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=.0052, radius2=.0082, depth=.016, matrix=M_)
        else: r_ = bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=.0046, radius2=.0078, depth=.016, matrix=Matrix.Translation((pos[0], pos[1], .0080)))
        pinta(r_['verts'], zona['suela'], g)
    # cordones: tubo que cruza la lengüeta de un ojal al otro
    bm.faces.ensure_lookup_table(); bm.normal_update(); bvh = BVHTree.FromBMesh(bm); kd = KDTree(NS * NR); FL = [v for R_ in rings for v in R_]
    for i, v in enumerate(FL): kd.insert(v.co, i)
    kd.balance(); src = [dict(v[dl].items()) for v in FL]
    def tubo(pts, r, uv, nr=6):
        prev = None; allv = []
        for j, p in enumerate(pts):
            d = (pts[min(j + 1, len(pts) - 1)] - pts[max(j - 1, 0)]).normalized(); u = d.cross(Vector((0, 0, 1))).normalized(); w_ = u.cross(d); ring = [bm.verts.new(p + (u * math.cos(t) + w_ * math.sin(t)) * r) for t in np.linspace(0, 2 * math.pi, nr + 1)[:-1]]; q = src[kd.find(p)[1]]
            for v in ring:
                for g, x in q.items(): v[dl][g] = x
            allv += ring
            if prev:
                for t in range(nr): bm.faces.new([prev[t], prev[(t + 1) % nr], ring[(t + 1) % nr], ring[t]])
            prev = ring
        pinta(allv, uv)
    def sobre(l, x, h=.0016):
        k = int(np.abs(prof[:, 0] - l).argmin()); p = a + ax * l + sd * (x + (prof[k, 1] + prof[k, 2]) / 2); r = bvh.ray_cast(Vector((p[0], p[1], .2)), Vector((0, 0, -1)), .3); return (r[0] + r[1] * h) if r[0] else Vector((p[0], p[1], prof[k, 3]))
    for i in range(E['cordon']):
        l = l0 + (.33 + .27 * i / max(1, E['cordon'] - 1)) * LL; tubo([sobre(l + .006 * q, .017 * q) for q in np.linspace(-1, 1, 6)], .0017, zona['cordon']); tubo([sobre(l + .008 * -q, .017 * q, .0030) for q in np.linspace(-1, 1, 6)], .0017, zona['cordon'])
    if E['cordon']:          # lazada
        for q in (-1, 1): c0 = sobre(l0 + .33 * LL, 0, .003); tubo([c0 + Vector(ax * (.012 * math.sin(t)) + sd * q * (.017 * (1 - math.cos(t))) + np.array((0, 0, .003 - .0085 * math.sin(t / 2)))) for t in np.linspace(0, 2 * math.pi * .93, 9)], .0015, zona['cordon'], 5)
    for f in bm.faces: f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return G.finish(bm, f'bota_{s}', bpy.data.materials['botas'], H)
def pinta_bota(n, E):
    U, Vv = np.meshgrid((np.arange(W) + .5) / W, 1 - (np.arange(HH) + .5) / HH); l = np.clip((U - .005) / .99, 0, 1); v = np.clip((Vv - .01) / .98, 0, 1); e = np.abs(v - .5); C = np.zeros((HH, W, 3), np.float32); M = np.zeros((HH, W, 3), np.float32); h = np.zeros((HH, W), np.float32); P3 = np.stack([l * 9, v * 9, 0 * l], -1); n1, n2 = Bal.fbm3(P3, 5, 3), Bal.fbm3(P3 * 1.4 + 4, 5, 8); dib = E['dib']
    def pon(m, q, k=1.): C[:] = mezcla(C, m, rgb(q[0]), k); M[:] = mezcla(M, m, q[1:], k)
    pon(np.ones_like(l), E['piel']); pun = ss(.70, .74, l + .10 * np.cos(e * 7)); pon(pun, E['punta']); C *= (.86 + .28 * n1)[..., None]; h += n2 * .5
    def cos_(d, w=.004): h[:] -= np.exp(-(d / w) ** 2) * 1.6; C[:] *= (1 - .45 * np.exp(-(d / w) ** 2))[..., None]
    cos_(l + .10 * np.cos(e * 7) - .72); cos_(l + e * .10 - .20); tal = ss(.205, .195, l + e * .10)
    if dib == 'grietas': g = paneles_2d(l * .3, v * .2, 46, 6, (-.02, .32, -.02, .22)); pon(ss(.0030, .0008, g) * (e < .33) * (l > .13), E['vivo']); C[:] = mezcla(C, ss(.0008, 0, g) * (e < .33) * (l > .13), rgb('#ffe08a'), .8); h -= ss(.004, 0, g) * 2; h += n1 * 2.
    elif dib == 'nebulosa': C[:] = mezcla(C, ss(.48, .72, n1), rgb('#c2329a'), .9); C[:] = mezcla(C, ss(.52, .74, n2), rgb('#3aa6ff'), .85); r = np.random.default_rng(5).random((HH, W)) > .996; C[r] = 255; M[..., 2] = np.maximum(M[..., 2], r); q = np.abs(np.sin(l * 60 + e * 18)); h += q * .9; pon(ss(.07, .03, np.abs(l * 1.6 - e * 1.4 - .38)) * (e > .10) * (e < .33) * ss(.25, .3, l), E['vivo'])
    elif dib == 'laurel':
        for i in range(7): x0, y0 = .26 + i * .055, .235 - .02 * math.sin(i * .5); d = np.hypot(((l - x0) * .9 + (e - y0) * .55) / .030, ((e - y0) * .9 - (l - x0) * .55) / .0105); pon(ss(1.05, .9, d), E['vivo']); d = np.hypot(((l - x0) * .9 - (e - y0 - .035) * .55) / .030, ((e - y0 - .035) * .9 + (l - x0) * .55) / .0105); pon(ss(1.05, .9, d), E['vivo']); 
        pon(tal, E['vivo'])
    elif dib == 'facetas': g = paneles_2d(l * .3, v * .2, 60, 9, (-.02, .32, -.02, .22)); C[:] = mezcla(C, ss(.35, .7, n1), rgb('#6cc2f2'), .7); pon(ss(.0016, .0006, g) * (e < .33), ('#ffffff', .5, 0, 0)); h -= ss(.003, 0, g); pon(ss(.03, .015, np.abs(l * 1.3 + e * 1.2 - .80)) * (e > .10) * (e < .33), E['vivo']); pon(tal, E['vivo'])
    elif dib == 'cuero':
        h += Bal.ruido(P3 * 26) * .9; pl = np.exp(-((((l * 26) + np.sin(v * 9) * .4) % 1 - .5) / .13) ** 2) * ss(.60, .64, l) * ss(.72, .69, l) * (e < .28); h -= pl * 1.4; C *= (1 - .4 * pl)[..., None]
        pon(ss(.030, .024, np.abs(l * 1.15 + e * .9 - .62)) * (e > .10) * (e < .33), E['vivo']); pon(ss(.011, .006, np.abs(l * 1.15 + e * .9 - .675)) * (e > .10) * (e < .33), E['vivo']); x = pun * (e < .24) * (np.abs(((l * 26) % 1) - .5) < .06); h -= x
    if E['cordon']: t = ss(.056, .050, e) * ss(.28, .30, l) * ss(.63, .61, l); pon(t, (E['piel'][0], .75, 0, 0)); C[:] = mezcla(C, t, C * .72); cos_(np.where((l > .27) & (l < .64), e - .058, 9)); oj = np.exp(-(np.hypot(((l - .33) % (.27 / max(1, E['cordon'] - 1)) - .02) / 1.4, e - .070) / .006) ** 2) * (l > .3) * (l < .63); pon(oj, E['vivo'])
    else: h += (e < .12) * (l < .62) * np.sin(l * 420) * .5
    tj = (l < .14) & (v > .28) & (v < .72) & (E['cana'] > 0); h += tj * np.sin(v * 900) * .5
    su = e > .345; pon(su, E['suela']); C[:] = np.where(su[..., None], C * (.75 + .35 * (np.sin(l * 80) * np.sin(v * 60) > -.1))[..., None], C); pon(ss(.008, .004, np.abs(e - .345)), E['vivo'])
    gr = np.sin(l * 330) * np.sin(v * 330); h += (l > .62) * (e < .30) * ss(.1, .5, gr) * (.9 if dib != 'cuero' else 0)
    for (a_, b_), q in (((0, .025), E['suela']), ((.0, .0), E['vivo'])): pass
    pon(v < .03, E['suela']); pon((l < .02) & (np.abs(v - .5) < .1), E['vivo']); pon((l > .975) & (np.abs(v - .5) < .1), (dict(b_real='#ffffff', b_hielo='#ffffff', b_retro='#f7f0de').get(n, E['vivo'][0]), .75, 0, 0))
    mapas('bota_' + n[2:], C, normal(gaussian_filter(h, .6), 1.0), M[..., 0], M[..., 1], M[..., 2])

def sombra(objs, extra=()):
    """oclusión por vértice en el alfa del color, igual que en 01_arqueros.py"""
    V_, F_, o = [], [], 0
    for ob in [*objs, *extra]: V_ += [v.co.copy() for v in ob.data.vertices]; F_ += [[i + o for i in p.vertices] for p in ob.data.polygons]; o += len(ob.data.vertices)
    bvh = BVHTree.FromPolygons(V_, F_); r = np.random.default_rng(3).normal(size=(28, 3)); dirs = [Vector(d / np.linalg.norm(d)) for d in r]
    for ob in objs:
        ca = ob.data.color_attributes.get('Color') or ob.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        for v in ob.data.vertices:
            h = t = 0
            for d in dirs:
                k = d.dot(v.normal)
                if k > .05:
                    t += k; q = bvh.ray_cast(v.co + v.normal * .003, d, .12)
                    if q[0] is not None: h += k * (1 - q[3] / .12) ** .5
            ca.data[v.index].color = (*ca.data[v.index].color[:3], 1 - .75 * h / max(t, 1e-6))
        ob.data.color_attributes.active_color = ca
def junta(L, nombre):
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1: bpy.ops.object.join()
    L[0].name = nombre; return L[0]
def esqueleto():
    """abre el arquero base y deja solo el esqueleto"""
    bpy.ops.wm.open_mainfile(filepath=os.path.join(BL, 'blend', 'arquero_a.blend'))
    for o in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
    C = G.KEEPERS['arquero_a']; H = G.Human(C['african'], .5, C['extra']); return bpy.data.objects['RigArquero'], H, {b: Vector(H.j(b)) for b in H.names}
def cierra(rig, L, nombre, archivo, lod):
    o = junta(L, nombre); q = o.copy(); q.data = o.data.copy(); q.name = nombre + '_lod'; bpy.context.collection.objects.link(q); G.decimate(q, lod)
    for x in (o, q):
        x.parent = rig; x.modifiers.new('rig', 'ARMATURE').object = rig; bpy.context.view_layer.objects.active = x; bpy.ops.object.select_all(action='DESELECT'); x.select_set(True); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
    print('TRIS', archivo, len(o.data.polygons), len(q.data.polygons)); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, archivo + '.blend'), compress=True); exporta(os.path.join(MOD, archivo + '.glb'), export_skins=True)
def blanco(o):
    ca = o.data.color_attributes.get('Color') or o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for v in range(len(o.data.vertices)): ca.data[v].color = (1, 1, 1, 1)
def hace_guante(n):
    E = GUANTES[n]; rig, H, J = esqueleto(); bpy.data.materials.new('guantes'); L = []; al = []
    for s in 'lr': b, p, a, S = mano(H, J, s, E); L += [b, p]; al.append(a)
    if True: pinta_guante(n, E, S)
    for o in L: blanco(o)
    sombra(L)
    for o in al: bpy.data.objects.remove(o)
    cierra(rig, L, 'guantes', 'guante_' + n, .30)
def hace_bota(n):
    E = GUAYOS[n]; rig, H, J = esqueleto(); bpy.data.materials.new('botas'); L = [bota(H, J, s, E) for s in 'lr']; pinta_bota(n, E)
    for o in L: blanco(o)
    sombra(L); cierra(rig, L, 'botas', 'bota_' + n[2:], .34)
def foto_equipo(n, **k):
    """dos piezas: una por delante y otra por detrás"""
    b = n.startswith('b_'); arch = ('bota_' + n[2:]) if b else 'guante_' + n; bpy.ops.wm.open_mainfile(filepath=os.path.join(BLEND, arch + '.blend')); o = bpy.data.objects['botas' if b else 'guantes']; [bpy.data.objects.remove(x) for x in list(bpy.data.objects) if x != o and x.type == 'MESH']; [o.modifiers.remove(m) for m in list(o.modifiers)]; o.parent = None; m = mat_mapas('m', os.path.join(TEX, arch), luz=.8 if 'magma' in n or 'lava' in n else 1.6); o.data.materials.clear(); o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.object.mode_set(mode='OBJECT'); piezas(o, b); 
    if b: estudio((0.05, -1.35, .55), (-.01, 0, .012), 98, esc=.55, **k)
    else: estudio((0, -1.5, .10), (0, 0, .005), 113, esc=.55, **k)
    foto(os.path.join(MINI, arch + '.webp'))
def piezas(o, bota):
    """separa izquierda y derecha y las coloca como en un anuncio"""
    P = np.array([v.co for v in o.data.vertices]); J = {b.name: b.head_local.copy() for b in bpy.data.objects['RigArquero'].data.bones}
    for s, sg in (('l', 1), ('r', -1)):
        q = o.copy(); q.data = o.data.copy(); bpy.context.collection.objects.link(q); bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x * sg < 0], context='VERTS'); bm.to_mesh(q.data); bm.free()
        if bota:
            c = Vector((J['foot_l'].x * sg, -.06, .05)); M_ = Matrix.Rotation(math.radians(-62 if s == 'l' else 100), 4, 'Z') @ Matrix.Translation(-c); q.matrix_world = Matrix.Translation((-.045 if s == 'l' else .05, -.05 if s == 'l' else .09, 0 if s == 'l' else .055)) @ (Matrix.Rotation(math.radians(0 if s == 'l' else -38), 4, 'Y')) @ M_
        else:
            w, k1, k5, m1 = (J[f'{b}_{s}'] for b in ('hand', 'index_01', 'pinky_01', 'middle_01')); pn = (k1 - w).cross(k5 - w).normalized(); pn = pn if pn.dot(J[f'thumb_02_{s}'] - (k1 + w) / 2) > 0 else -pn; fd = (m1 - w); fd = (fd - pn * fd.dot(pn)).normalized(); out = -pn if s == 'l' else pn; x = fd.cross(-out).normalized() * 1
            y = -out; x = y.cross(fd); B = Matrix((x, y, fd)).to_4x4(); q.matrix_world = Matrix.Translation((-.088 if s == 'l' else .088, 0 if s == 'l' else .02, 0)) @ Matrix.Rotation(math.radians(-9 if s == 'l' else 9), 4, 'Y') @ Matrix.Rotation(math.radians(14 if s == 'l' else -14), 4, 'Z') @ B @ Matrix.Translation(-(w + fd * .055))
    bpy.data.objects.remove(o)
if __name__ == '__main__':
    Q = sys.argv[1:]
    for n in [n for n in (*GUANTES, *GUAYOS) if n in Q or not Q]: (hace_bota if n in GUAYOS else hace_guante)(n); foto_equipo(n)
