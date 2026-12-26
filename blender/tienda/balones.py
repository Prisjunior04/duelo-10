"""Seis balones con paneles, costuras y materiales propios. Cada uno es una función de relieve sobre la esfera: de ella salen la malla en alta (foto de la tienda),
   la malla ligera del juego y sus mapas.   python blender/tienda/balones.py [lava galaxia oro hielo rayo retro]
   El punto más alto de todos mide exactamente 0,11 m: el tamaño que usa la física."""
from comun import *
from scipy.spatial import cKDTree
R = .11; W, H = 1024, 512; PHI = (1 + 5 ** .5) / 2
def dirs(w, h, borde=False):
    u = np.arange(w + 1) / w if borde else (np.arange(w) + .5) / w; v = np.arange(h + 1) / h if borde else (np.arange(h) + .5) / h; th, ph = np.meshgrid(u * 2 * math.pi, v * math.pi); return np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], -1)
def uni(P): P = np.array(P, float); return P / np.linalg.norm(P, axis=1)[:, None]
ICO = uni([(0, a, b * PHI) for a in (-1, 1) for b in (-1, 1)] + [(a, b * PHI, 0) for a in (-1, 1) for b in (-1, 1)] + [(b * PHI, 0, a) for a in (-1, 1) for b in (-1, 1)])
DOD = uni([ICO[i] + ICO[j] + ICO[k] for i in range(12) for j in range(i) for k in range(j) if min(ICO[i] @ ICO[j], ICO[j] @ ICO[k], ICO[i] @ ICO[k]) > .4])
def fib(n, j=0, s=1): r = np.random.default_rng(s); i = np.arange(n) + .5; z = 1 - 2 * i / n; a = math.pi * (1 + 5 ** .5) * i; q = np.sqrt(1 - z * z); return uni(np.stack([q * np.cos(a), q * np.sin(a), z], 1) + r.normal(size=(n, 3)) * j)
def paneles(D, S, w=None):
    """panel de cada punto y distancia (rad) a la costura más cercana"""
    if w is None: a, b = np.moveaxis(cKDTree(S).query(D, 2)[1], -1, 0)          # árbol: con miles de paneles la matriz completa no cabe en memoria
    else: o = np.argsort(-(D @ S.T + w), -1); a, b = o[..., 0], o[..., 1]
    A_, B_ = S[a], S[b]; n = A_ - B_; e = ((D * n).sum(-1) + (0 if w is None else w[a] - w[b])) / np.linalg.norm(n, axis=-1); return a, np.maximum(e, 0)
def local(D, S, k):
    """coordenadas planas dentro de cada panel"""
    c = S[k]; up = np.where(np.abs(c[..., 2:]) > .9, np.array([1., 0, 0]), np.array([0, 0, 1.])); u = np.cross(up, c); u /= np.linalg.norm(u, axis=-1)[..., None]; v = np.cross(c, u); return (D * u).sum(-1), (D * v).sum(-1)
lleno = lambda e, a, r: 1 - (1 - np.clip(e / r, 0, 1)) ** 2 * a          # perfil acolchado: cae redondeado hacia la costura
az = lambda k, s=1: _az[(k * 7 + s * 13) % 997]
_az = np.random.default_rng(4).random(997)

# Cada diseño devuelve: relieve en mm (0 = superficie), color 0-255, rugosidad, metal y luz propia
def lava(D):
    """placas de basalto rotas, cada una a su altura, con magma en las grietas"""
    Q = D + (np.stack([fbm3(D * 5 + i * 9, 3, i) for i in range(3)], -1) - .5) * .16; k, e = paneles(uni(Q.reshape(-1, 3)).reshape(D.shape), fib(34, .10, 3)); n, n2 = fbm3(D * 9, 5, 5), fbm3(D * 34, 3, 8)
    gr = ss(.050, .012, e); al = -.55 * az(k) * ss(0, .06, e); h = al - 3.4 * gr + (n - .5) * 1.1 * (1 - gr) + (n2 - .5) * .45 * (1 - gr); poro = ss(.70, .78, fbm3(D * 16, 2, 11)) * (1 - gr); h -= poro * .7
    c = np.ones(D.shape) * rgb('#2b2422'); c = mezcla(c, n, rgb('#5b4a44'), .75); c = mezcla(c, ss(.12, .05, e), rgb('#7a1c08'), .8); cal = ss(.030, .0, e) * (.75 + .5 * n2); c = mezcla(c, gr, rgb('#ff6a00')); c = mezcla(c, cal * 1.1 - .35, rgb('#ffd34a')); c *= (1 - .5 * poro)[..., None]
    return h, c, .92 - .35 * gr, 0 * e, np.clip(gr * 1.0 + ss(.11, .04, e) * .16, 0, 1)
def galaxia(D):
    """ocho gajos en espiral y dos casquetes, laca brillante con nebulosa y estrellas"""
    z = np.clip(D[..., 2], -1, 1); lat = np.arcsin(z); th = np.arctan2(D[..., 1], D[..., 0]) + 1.35 * np.sin(lat) * 1.2; q = th / (2 * math.pi) * 8; f = q - np.floor(q); cu = np.minimum(f, 1 - f) * 2 * math.pi / 8 * np.cos(lat); cas = np.abs(np.abs(lat) - 1.12); pol = np.abs(lat) > 1.12
    e = np.where(pol, cas, np.minimum(cu * .8, cas)); k = np.where(pol, 9, np.floor(q).astype(int) % 8); h = -1.5 * ss(.022, .0, e) - 1.0 * (1 - lleno(e, 1, .16)); fil = ss(.004, .0, np.abs(e - .052)); h += fil * .35
    w = np.stack([fbm3(D * 2.2 + i * 5, 4, 20 + i) for i in range(3)], -1); n = fbm3(D * 3 + (w - .5) * 3.2, 5, 30); n2 = fbm3(D * 4 + (w - .5) * 4 + 8, 5, 40)
    c = np.ones(D.shape) * rgb('#120a3a'); c = mezcla(c, ss(.40, .70, n), rgb('#5a1fb8')); c = mezcla(c, ss(.52, .78, n2), rgb('#e0389e'), .85); c = mezcla(c, ss(.60, .80, n) * ss(.45, .7, n2), rgb('#58d8ff'), .8); c *= np.where(k % 2 == 0, 1., .62)[..., None]
    S = fib(620, .05, 9); d, i = cKDTree(S).query(D); tam = .0045 + .016 * az(i) ** 5; st = ss(tam, tam * .35, d); c = mezcla(c, st, (255, 248, 255)); c = mezcla(c, ss(.020, .008, e), rgb('#0a0620')); c = mezcla(c, fil, rgb('#7df3ff'))
    return h, c, .16 + .25 * ss(.02, 0, e), .25 * ss(.45, .7, n), np.clip(st * .9 + fil * .75 + .22 * ss(.62, .8, n2), 0, 1)
def oro(D):
    """32 paneles clásicos: pentágonos de oro pulido con una corona grabada, hexágonos martillados y cordón en cada costura"""
    S = np.concatenate([ICO, DOD]); w = np.array([0.] * 12 + [.0235] * 20); k, e = paneles(D, S, w); pe = k < 12; u, v = local(D, S, k); r = np.hypot(u, v); h = -1.1 * (1 - lleno(e, 1, .10)) - 1.6 * ss(.015, .0, e)
    cord = ss(.010, .004, np.abs(e - .030)); h += cord * (.55 + .25 * np.sin((u * 1.0 + v * 1.7) * 260)); m = paneles(D, fib(900, .02, 7))[1]; mart = 1 - np.clip(m / .035, 0, 1) ** 2; h -= (~pe) * (1 - mart) * .0 + (~pe) * mart * .30 * ss(.035, .06, e)
    x, y = u / .115, v / .115; pico = -.05 + .75 * np.abs(((x * 1.25 + .5) % 1) * 2 - 1); cor = (np.abs(x) < .8) & (y > -.62) & (y < pico + .18 * (1 - np.abs(x))); bor = pe * cor; from_ = bor.astype(np.float32); h -= pe * .55 * from_; aro = pe * ss(.008, .003, np.abs(r - .205)); h -= aro * .5
    c = np.where(pe[..., None], rgb('#fbf3e0'), rgb('#ffb93a')); n = fbm3(D * 7, 4, 3); c = c * (.90 + .2 * n)[..., None]; c = mezcla(c, bor, rgb('#ffae1c')); c = mezcla(c, aro, rgb('#ffae1c')); c = mezcla(c, cord, rgb('#ffb21e')); c = mezcla(c, ss(.014, .003, e), rgb('#3a1f06'), .9)
    return h, c, np.where(pe, .22, .20 + .16 * n) - .08 * cord, np.where(pe, np.maximum(bor, aro), 1.), 0 * e
def hielo(D):
    """bloque tallado en facetas planas: aristas vivas, escarcha en los bordes y grietas por dentro"""
    S = fib(46, .055, 12); k, e = paneles(D, S); ap = np.cos(.335); pl = ap / np.maximum((D * S[k]).sum(-1), .5); h = (np.minimum(pl / 1.0, 1.0) - 1) * 110 * .62; h -= .55 * ss(.010, .0, e)
    n = fbm3(D * 6, 5, 2); Q = D + (np.stack([fbm3(D * 4 + i * 7, 3, 50 + i) for i in range(3)], -1) - .5) * .5; g = paneles(uni(Q.reshape(-1, 3)).reshape(D.shape), fib(22, .15, 5))[1]; gri = ss(.010, .001, g) * ss(.35, .6, n); es = ss(.034, .0, e) * (.45 + .6 * fbm3(D * 24, 3, 6))
    c = np.ones(D.shape) * rgb('#2f9be0'); c = mezcla(c, az(k, 2), rgb('#9fe2ff'), .7); c = mezcla(c, ss(.45, .75, n), rgb('#1257b0'), .6); c = mezcla(c, gri, (250, 254, 255), .9); c = mezcla(c, es, (244, 252, 255), .95); h += (fbm3(D * 40, 2, 3) - .5) * .22 * es
    return h, c, .07 + .60 * es + .06 * az(k, 5), .12 * (1 - es), .10 * (1 - es) + .16 * gri
def rayo(D):
    """doce pentágonos con costura en zigzag, fibra de carbono y un relámpago en relieve en cada uno"""
    tri = lambda x: np.abs((x % 1) * 2 - 1) - .5; Q = D + np.stack([tri(D[..., 1] * 3.4 + D[..., 2] * 2.1), tri(D[..., 2] * 3.4 + D[..., 0] * 2.1), tri(D[..., 0] * 3.4 + D[..., 1] * 2.1)], -1) * .085
    k, e = paneles(uni(Q.reshape(-1, 3)).reshape(D.shape), ICO); u, v = local(D, ICO, k); h = -.9 * (1 - lleno(e, 1, .09)) - 1.5 * ss(.016, .0, e)
    def seg(*t):
        L = [(u - p[0]) * (q[1] - p[1]) - (v - p[1]) * (q[0] - p[0]) for p, q in zip(t, t[1:] + t[:1])]; return np.minimum(np.maximum.reduce(L), -np.minimum.reduce(L))          # negativo dentro, sin importar el orden de los vértices
    T = (.30, 1.05), (-.46, -.16), (.20, .12); s = .31; T1, T2 = (seg(*[(x * s * g, y * s * g) for x, y in T]) for g in (1, -1)); bo = np.minimum(T1, T2) / .20; b = ss(.004, -.002, bo); filo = ss(.022, .010, np.abs(bo - .012)) * (1 - b); h += b * .75
    te = ((np.floor(u * 58) + np.floor(v * 58)) % 2) * 2 - 1; fi = np.where(te > 0, np.sin(u * 58 * math.pi * 4), np.sin(v * 58 * math.pi * 4)); h += (1 - b) * .10 * fi; c = np.ones(D.shape) * rgb('#23262e'); c = c * (1 + .30 * te + .12 * fi)[..., None]
    c = mezcla(c, k % 3 == 0, rgb('#1b48c8'), .55); c = mezcla(c, b, rgb('#ffe81c')); c = mezcla(c, filo, rgb('#05060a')); se = ss(.012, .0, e); c = mezcla(c, se, rgb('#5cc8ff'))
    return h, c, np.where(b > .5, .28, .36 + .10 * te), .45 * (1 - b), np.clip(b * .55 + se * .9, 0, 1)
def retro(D):
    """dieciocho tiras de cuero curtido, grano a la vista, puntadas y cordón de cierre"""
    a = np.abs(D); k0 = a.argmax(-1); s = np.take_along_axis(D, k0[..., None], -1)[..., 0]; m = np.abs(s); P = np.stack([np.take_along_axis(D, ((k0 + i) % 3)[..., None], -1)[..., 0] / m for i in (1, 2)], -1); u, v = np.arctan(P[..., 0]), np.arctan(P[..., 1]); q = math.pi / 4; t = u / (q * 2 / 3) + 1.5; fr = t - np.floor(t); eu = np.minimum(fr, 1 - fr) * q * 2 / 3; eb = np.minimum(q - np.abs(u), q - np.abs(v)); e = np.minimum(np.where(np.abs(u) > q * .98, eb, eu), eb)
    k = k0 * 2 + (s > 0) + 6 * np.clip(np.floor(t), 0, 2).astype(int); lr = np.where(eu < eb, v, u + v); h = -1.7 * (1 - lleno(e, 1, .13)) - 1.7 * ss(.014, .0, e); n = fbm3(D * 5, 5, 60); g = paneles(D, fib(5200, .012, 13))[1]; gr = np.clip(g / .014, 0, 1); h += (gr - .5) * .20 + (n - .5) * .5
    pu = ss(.0065, .003, np.abs(e - .036)) * (np.sin(lr * 130) > -.25); h += pu * .5; c = np.ones(D.shape) * rgb('#a8622c'); c = c * (.78 + .34 * az(k, 3)[..., None]) ; c = mezcla(c, ss(.35, .75, n), rgb('#d79a58'), .6); c = mezcla(c, ss(.62, .82, fbm3(D * 9, 4, 70)), rgb('#5a3014'), .5); c *= (.84 + .20 * gr)[..., None]; c = mezcla(c, ss(.05, .0, e), rgb('#4a250e'), .65); c = mezcla(c, pu, rgb('#f0dfb8'))
    lz = (k0 == 0) & (s > 0) & (np.abs(u) < .16) & (np.abs(v) < .46); boca = lz & (np.abs(u) < .020); h -= boca * 1.4; c = mezcla(c, boca, rgb('#2a140a'), .9)
    y = ((v / .115) % 1 - .5) * .115 + u * .22; co = lz * ss(.017, .010, np.abs(y)) * (np.abs(u) < .13); h += co * 1.7; c = mezcla(c, co, rgb('#efe3c8') * .98); oj = lz * ss(.014, .008, np.hypot(np.abs(u) - .135, ((v / .115) % 1 - .5) * .115 + np.sign(u) * .03)); c = mezcla(c, oj, rgb('#c9a24a'))
    return h, c, .74 - .16 * (n > .55) + .1 * (1 - gr) - .35 * oj, oj, 0 * e
DISENOS = dict(lava=lava, galaxia=galaxia, oro=oro, hielo=hielo, rayo=rayo, retro=retro)

def malla(f, w, h, lisa, tope):
    """esfera en cuadrícula con el relieve aplicado; el UV coincide con el de los mapas"""
    D = dirs(w, h, True); D[:, -1] = D[:, 0]; r = R * 1000 + np.clip(f(D)[0] - tope, -9, 0); P = D * r[..., None] / 1000; me = bpy.data.meshes.new('balon'); i = np.arange((w + 1) * (h + 1)).reshape(h + 1, w + 1)
    F = [(i[a, b], i[a + 1, b], i[a + 1, b + 1], i[a, b + 1]) if 0 < a < h - 1 else (i[a, b], i[a + 1, b], i[a + 1, b + 1]) if a == 0 else (i[a, b], i[a + 1, b], i[a, b + 1]) for a in range(h) for b in range(w)]
    me.from_pydata(P.reshape(-1, 3), [], [tuple(int(x) for x in t) for t in F]); uv = me.uv_layers.new(name='UV'); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li); U = np.stack([(li % (w + 1)) / w, 1 - (li // (w + 1)) / h], 1); uv.data.foreach_set('uv', U.astype(np.float32).ravel()); me.shade_smooth()
    if lisa: me.normals_split_custom_set_from_vertices(D.reshape(-1, 3).tolist())          # el detalle fino va en el mapa normal
    o = bpy.data.objects.new('balon', me); bpy.context.collection.objects.link(o); return o
def tope_de(f): return float(f(dirs(W, H))[0].max())
def hace(n):
    f = DISENOS[n]; h, c, ru, me, em = f(dirs(W, H)); t = float(h.max()); sn = np.maximum(np.sin((np.arange(H) + .5) / H * math.pi), .06)[:, None]; paso = math.pi * R * 1000 / H          # mm por píxel
    mapas('balon_' + n, c, normal(h, .5 / paso, 1 / sn), ru, me, em); limpia(); o = malla(f, 56, 32, True, t); o.data.materials.append(bpy.data.materials.new('balon'))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, f'balon_{n}.blend'), compress=True); exporta(os.path.join(MOD, f'balon_{n}.glb'))
def foto_balon(n, ruta=None, **k):
    f = DISENOS[n]; limpia(); o = malla(f, 720, 360, False, tope_de(f)); o.data.materials.append(mat_mapas('b', os.path.join(TEX, 'balon_' + n), normal=False, luz={'lava': 1.5}.get(n, 3))); o.rotation_euler = {'retro': (.25, .25, -1.45), 'oro': (.5, .1, .4)}.get(n, (.35, .2, .6)); estudio((0, -1, .22), (0, 0, 0), 122, esc=.5, **k); foto(ruta or os.path.join(MINI, f'balon_{n}.webp'))
if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if a in DISENOS] or DISENOS: hace(n); foto_balon(n)
