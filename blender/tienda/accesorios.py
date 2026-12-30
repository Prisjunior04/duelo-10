"""Accesorios de la tienda. Van pegados a los huesos del juego y su contorno sale del más ancho de los ocho arqueros, para que nada los atraviese.
   Cada pieza dibuja su dibujo punto a punto en un atlas propio de 512 px, con trama de tela.   python blender/tienda/accesorios.py [capitan cinta gorra casco braga rodilleras]"""
from comun import *
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import equipo as Eq
G = Eq.G; NOM8 = list(G.KEEPERS)
def cuerpos():
    """superficies (piel, uniforme, pelo) y articulaciones de los ocho"""
    out = []
    for n in NOM8:
        bpy.ops.wm.open_mainfile(filepath=os.path.join(BL, 'blend', n + '.blend')); B = {o: BVHTree.FromPolygons([v.co.copy() for v in bpy.data.objects[o].data.vertices], [list(p.vertices) for p in bpy.data.objects[o].data.polygons]) for o in ('piel', 'kit', 'pelo') if o in bpy.data.objects}; out.append((B, {b.name: b.head_local.copy() for b in bpy.data.objects['RigArquero'].data.bones}))
    return out
class Malla:
    def __init__(s): s.v, s.w, s.f, s.pl, s.uv, s.t = [], [], [], [], [], []
    def rejilla(s, fila, nu, nv, peso, col, mat, cierra=True, plano=False, dentro=False, alto=1, reves=False, rel=None, usa=None, hueco=None):
        """fila(i, j) -> punto; peso(p) -> {hueso: valor}; col(i, j) -> rgb 0..1; mat = (rugosidad, metal); alto: parte del atlas; reves: también se ve por detrás; rel(i, j): relieve fino en la textura; usa: comparte la franja de otra rejilla; hueco(i, j): caras que no van"""
        if reves:          # dos caras de verdad: la de atrás va medio milímetro por detrás, con sus propios puntos
            n = s.rejilla(fila, nu, nv, peso, col, mat, cierra, plano, False, alto, False, rel, usa, hueco)
            def atras(i, j): a, b = .25 / nu, .25 / nv; ii = i if cierra else min(max(i, a), 1 - a); jj = min(max(j, b), 1 - b); u, v = Vector(fila(ii + a, jj)) - Vector(fila(ii - a, jj)), Vector(fila(ii, jj + b)) - Vector(fila(ii, jj - b)); w = u.cross(v); return Vector(fila(i, j)) - (w.normalized() * .0005 if w.length > 1e-12 else Vector((0, .0004, 0)))
            s.rejilla(atras, nu, nv, peso, col, mat, cierra, plano, True, alto, False, rel, n, hueco); return n
        o = len(s.v); n = len(s.t) if usa is None else usa
        if usa is None: s.t.append((col, mat, alto, rel))
        for j in range(nv + 1):
            for i in range(nu if cierra else nu + 1): p = Vector(fila(i / nu, j / nv)); s.v.append(p); s.w.append(peso(p))
        k = nu if cierra else nu + 1
        for j in range(nv):
            for i in range(nu):
                if hueco and hueco((i + .5) / nu, (j + .5) / nv): continue
                a, b = o + j * k + i, o + j * k + (i + 1) % k; q = [a, b, b + k, a + k]; u = [(n, i / nu, j / nv), (n, (i + 1) / nu, j / nv), (n, (i + 1) / nu, (j + 1) / nv), (n, i / nu, (j + 1) / nv)]
                for r in (dentro,): s.f.append(q[::-1] if r else q); s.uv += u[::-1] if r else u; s.pl.append(plano)
        return n
    def atlas(s, nombre):
        """pinta cada rejilla en su franja y devuelve dónde quedó"""
        N = 512; tot = sum(t[2] for t in s.t); y = 0; Z = []; F = []; Co, M, h = np.zeros((N, N, 3), np.float32), np.zeros((N, N, 3), np.float32), np.zeros((N, N), np.float32)
        for col, mat, al, rel in s.t:
            y1 = min(N, int(round(y + N * al / tot))); H_ = y1 - y
            for r in range(H_): Co[y + r] = [col((c + .5) / N, min(1, max(0, (r - 1.5) / max(1, H_ - 4)))) for c in range(N)]
            M[y:y1, :, 0], M[y:y1, :, 1] = mat; F.append((y, y1, rel, H_)); Z.append(((y + 2) / N, (H_ - 4) / N)); y = y1
        X, Y = np.meshgrid(np.arange(N), np.arange(N)); h = np.sin(X * math.pi / 2) * np.sin(Y * math.pi / 2) * .5 + ruido(np.stack([X / 6, Y / 6, 0 * X], -1)) * .8; h[M[..., 0] < .7] *= .4
        for y, y1, rel, H_ in F:
            if rel: h[y:y1] += [[rel((c + .5) / N, min(1, max(0, (r - 1.5) / max(1, H_ - 4)))) for c in range(N)] for r in range(H_)]
        Co = Co * 255 * (.90 + .16 * ruido(np.stack([X / 9, Y / 9, 0 * X], -1)))[..., None]; mapas('acc_' + nombre, Co, normal(h, .9), M[..., 0], M[..., 1], 0 * h); return Z
def crea(nombre, M, rig, corte=None, lod=.32):
    me = bpy.data.meshes.new(nombre); me.from_pydata(M.v, [], M.f); o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o); me.materials.append(bpy.data.materials.new(nombre)); hs = sorted({h for w in M.w for h in w}); vg = {h: o.vertex_groups.new(name=h) for h in hs}; uv = me.uv_layers.new(name='UV'); Z = M.atlas(nombre)
    for i, w in enumerate(M.w):
        for h, x in w.items(): vg[h].add([i], x, 'REPLACE')
    for l, (n, i, j) in zip(me.loops, M.uv): uv.data[l.index].uv = (i, 1 - (Z[n][0] + Z[n][1] * j))
    for p, pl in zip(me.polygons, M.pl): p.use_smooth = not pl
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00002); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); Eq.blanco(o); Eq.sombra([o]); Eq.cierra(rig, [o], 'accesorio', 'acc_' + nombre, lod)
def color(*c): t = [tuple(rgb(h) / 255) for h in c]; return t
# ---------- perfiles ----------
def tubo_hueso(Cu, a, b, t0, t1, capas, nu, nv, holgura, rm=.16, tope=1.3):
    """radio del miembro a lo largo del eje a->b para cada ángulo (el máximo de los ocho, medido desde cada esqueleto)"""
    R = np.zeros((nv + 1, nu)); L0 = (Cu[0][1][b] - Cu[0][1][a]).length
    for (B, J), real in [(q, r) for q in Cu for r in (0, 1)]:          # a la misma fracción del hueso y a la misma distancia: la prenda se mueve entera con él
        A_, B_ = J[a], J[b]; d = (B_ - A_).normalized(); u = d.cross(Vector((0, 1, 0))).normalized(); w = d.cross(u)
        for j in range(nv + 1):
            c = A_.lerp(B_, (t0 + (t1 - t0) * j / nv) * (L0 / (B_ - A_).length if real else 1))
            for i in range(nu):
                t = 2 * math.pi * i / nu; r = u * math.cos(t) + w * math.sin(t)
                for k in capas:
                    if k not in B: continue
                    h = B[k].ray_cast(c + r * rm, -r, rm - .001)
                    if h[0] and h[1].dot(r) > .1: R[j, i] = max(R[j, i], rm - h[3])
    for j in range(nv + 1): R[j][R[j] < .02] = R[j][R[j] > .02].mean(); R[j] = np.minimum(R[j], np.median(R[j]) * tope)
    from scipy.ndimage import gaussian_filter; R = np.maximum(R, gaussian_filter(R, (.8, 1.2), mode=('nearest', 'wrap'))) + holgura; J = Cu[0][1]; A_, B_ = J[a], J[b]; d = (B_ - A_).normalized(); u = d.cross(Vector((0, 1, 0))).normalized(); w = d.cross(u)
    def p(i, j, extra=0.): x, y = (i % 1) * nu, min(j, 1) * nv; i0, j0 = int(x) % nu, min(int(y), nv - 1); fx, fy = x - int(x), y - j0; r = (R[j0, i0] * (1 - fx) + R[j0, (i0 + 1) % nu] * fx) * (1 - fy) + (R[j0 + 1, i0] * (1 - fx) + R[j0 + 1, (i0 + 1) % nu] * fx) * fy; t = 2 * math.pi * i; return A_.lerp(B_, t0 + (t1 - t0) * j) + (u * math.cos(t) + w * math.sin(t)) * (r + extra)
    return p
def cabeza(Cu, capas, hol, pelo=0.):
    """radio desde el centro de la cabeza por dirección: giro (0 = frente) y altura (grados)"""
    NA, NE = 48, 25; R = np.zeros((NE, NA)); E = np.linspace(-35, 90, NE)
    for B, J in Cu:
        c = J['head'] + Vector((0, -.012, .085))
        for j, e in enumerate(np.radians(E)):
            for i in range(NA):
                t = 2 * math.pi * i / NA; d = Vector((math.sin(t) * math.cos(e), -math.cos(t) * math.cos(e), math.sin(e))); h = B['piel'].ray_cast(c + d * .3, -d, .29); r = .3 - h[3] if h[0] else .09
                if pelo and 'pelo' in B: h = B['pelo'].ray_cast(c + d * .3, -d, .29); r = max(r, min(r + pelo, .3 - h[3])) if h[0] else r
                R[j, i] = max(R[j, i], r)
    from scipy.ndimage import gaussian_filter
    R = gaussian_filter(R, (1., 1.2), mode=('nearest', 'wrap')) + hol; c = Cu[0][1]['head'] + Vector((0, -.012, .085))
    def p(az, el, extra=0.): x = (az % 360) / 360 * NA; y = np.clip((el + 35) / 125 * (NE - 1), 0, NE - 1.001); i0, j0 = int(x) % NA, int(y); fx, fy = x - int(x), y - j0; r = (R[j0, i0] * (1 - fx) + R[j0, (i0 + 1) % NA] * fx) * (1 - fy) + (R[j0 + 1, i0] * (1 - fx) + R[j0 + 1, (i0 + 1) % NA] * fx) * fy; t, e = math.radians(az), math.radians(el); return c + Vector((math.sin(t) * math.cos(e), -math.cos(t) * math.cos(e), math.sin(e))) * (r + extra)
    return p, c
CAB = lambda p: {'head': 1.}
def borde(j, r=.12): return math.sqrt(max(0, 1 - max(0, (abs(j * 2 - 1) - (1 - 2 * r)) / (2 * r)) ** 2))          # canto redondo
def capitan(Cu, M):
    p = tubo_hueso(Cu, 'upperarm_l', 'lowerarm_l', .42, .66, ('kit',), 28, 8, .0015, .098); am, ne, bl = color('#ffd21c', '#15181d', '#f7f4ea')
    c0 = sum((p(i / 48, .5) for i in range(48)), Vector()) / 48; fr = max(range(48), key=lambda i: (p(i / 48, .5) - c0).dot(Vector((1, -.5, 1)))) / 48; di = lambda i: (i - fr + .5) % 1 - .5          # la C mira hacia fuera
    def f(i, j): k = max(0, 1 - abs(di(i)) / .11); return p(i, j, .0035 * borde(j, .1) + (.0022 if k > 0 and .16 < j < .84 else 0) - .004 * (j in (0, 1)))
    def c(i, j):
        a = abs(di(i)); y = (j - .5) * .068; x = di(i) * .36
        if a < .13 and .14 < j < .86: r = math.hypot(x, y); t = math.atan2(y, x); return ne if .011 < r < .019 and abs(t) > .75 else am          # C de capitán
        return ne if j < .13 or j > .87 else (bl if .13 <= j < .20 or .80 < j <= .87 else am)
    M.rejilla(f, 56, 12, lambda p: {'upperarm_l': 1.}, c, (.82, 0)); return dict(ojo=(2.1, -1.0, .15))
def cinta(Cu, M):
    p, o = cabeza(Cu, 0, .0025, .010); ro, bl, os = color('#e8283c', '#fbf7ec', '#8f1020')
    M.rejilla(lambda i, j: p(i * 360, 15 + 5 * math.cos(2 * math.pi * i) * -1 + (j - .5) * 17, .0035 * borde(j, .15) - .005 * (j in (0, 1)) + .0006 * math.sin(i * 2 * math.pi * 60) * (.1 < j < .9)), 96, 8, CAB, lambda i, j: bl if .40 < j < .60 else (os if j < .09 or j > .91 else ro), (.95, 0))
    for s in (-1, 1):          # nudo y puntas al viento
        a = p(180, 18, .004); M.rejilla(lambda i, j: a + Vector((s * (.004 + .035 * j + .010 * math.sin(j * 5)) + (i - .5) * .022 * math.cos(s * .5), .004 + .030 * j + .008 * math.sin(j * 6 + s), .004 - .115 * j - s * .010 * j + (i - .5) * .010 * s)), 4, 12, CAB, lambda i, j: ro if abs(i - .5) < .4 else bl, (.9, 0), cierra=False, reves=True)
    a = p(180, 18, .008); M.rejilla(lambda i, j: a + Vector((.013 * math.sin(math.pi * j) * math.cos(2 * math.pi * i), .008 * math.sin(math.pi * j) * math.sin(2 * math.pi * i), .012 * math.cos(math.pi * j))), 12, 8, CAB, lambda i, j: ro, (.9, 0), dentro=True); return dict(ojo=(-.9, -1.3, .25))
def gorra(Cu, M):
    p, o = cabeza(Cu, 0, .006); az, bl, or_ = color('#12305e', '#f4f1e6', '#ffb42a'); lo = lambda a: 9 - 9 * (1 - math.cos(math.radians(a))) / 2
    def f(i, j): a = i * 360; e = lo(a) + (90 - lo(a)) * j; g = abs(((i * 6 + .5) % 1) - .5); return p(a, e, .010 * math.sin(math.pi * min(1, j * 1.2)) ** .7 + .002 - .0022 * max(0, 1 - g / .035) * (j < .97) + (.0012 if j < .10 else 0))
    def c(i, j):
        a = ((i * 360 + 180) % 360) - 180; e = j
        if j > .96: return or_
        x, y = a / 24, (j - .30) / .13
        if abs(x) < .8 and -.75 < y < -.1 + .9 * abs(abs(x) - .4) / .4 and not -.50 < y < -.36: return bl          # corona bordada
        return az
    M.rejilla(f, 84, 16, CAB, c, (.88, 0), alto=5); M.rejilla(lambda i, j: p(i * 360, lo(i * 360) + (3 if j else 0) * (1 - j), -.003 + .004 * (1 - j)), 60, 2, CAB, lambda i, j: az, (.9, 0), dentro=True)
    def vis(i, j, h=0.): a = -58 + 116 * i; b = p(a, lo(a) + 1.5, .002); k = math.cos(math.radians(a) * 1.5) ** .6 * .078 * j; return b + Vector((0, -k, -.010 * j - .30 * k * (abs(a) / 58) ** 2 - .004 + h))
    M.rejilla(lambda i, j: vis(i, j, .0022), 30, 9, CAB, lambda i, j: or_ if j > .93 else az, (.75, 0), cierra=False, dentro=True); M.rejilla(lambda i, j: vis(i, j, -.0022), 30, 9, CAB, lambda i, j: or_ if j > .93 else color('#2a4a80')[0], (.8, 0), cierra=False)
    M.rejilla(lambda i, j: vis(i, 1, .0022 - .0044 * j) + Vector((0, -.0012 * math.sin(math.pi * j), 0)), 30, 2, CAB, lambda i, j: or_, (.7, 0), cierra=False, dentro=True); return dict(ojo=(-.95, -1.25, .35), corte=lo)
def casco(Cu, M):
    p, o = cabeza(Cu, 0, .004); ne, cy, gr = color('#1b2029', '#22c7d6', '#3a4352')
    ear = lambda a, e: math.hypot((abs(((a + 180) % 360) - 180) - 93) / 17, (e + 13) / 17)
    lo = lambda a: 5 - 30 * float(ss(34, 72, abs(((a + 180) % 360) - 180)))
    def f(i, j):
        a = i * 360; e = lo(a) + (90 - lo(a)) * j; x = math.radians(a); h = 0
        if j > 0: u, v = a / 24, e / 17; u += .5 * (int(math.floor(v)) % 2); d = min(1, max(0, min(abs((u % 1) - .5) * -2 + 1, abs((v % 1) - .5) * -2 + 1) / .28)); h = .011 * d ** .5 * min(1, j / .04)
        k = ear(a, e); h *= float(ss(1.0, 1.22, k)); return p(a, e, h + (.0025 if j else -.002) - .010 * float(ss(.98, .80, k)))
    def c(i, j): a = i * 360; e = lo(a) + (90 - lo(a)) * j; k = ear(a, e); u, v = a / 24, e / 17; u += .5 * (int(math.floor(v)) % 2); d = min(abs((u % 1) - .5) * -2 + 1, abs((v % 1) - .5) * -2 + 1); t = int(math.floor(v)) + 5; return color('#0a0c10')[0] if k < .95 else cy if k < 1.10 or j < .025 else gr if d < .16 else (cy if t == 7 and (int(math.floor(u)) % 3 == 0) else ne)
    M.rejilla(f, 120, 36, CAB, c, (.62, 0), alto=8); M.rejilla(lambda i, j: p(i * 360, lo(i * 360) + 2 * j, .002 - .008 * j), 60, 1, CAB, lambda i, j: ne, (.9, 0), dentro=True)
    def ba(i, j): t = -1 + 2 * i; a = p(80, -24, .003), p(-80, -24, .003); m = a[0].lerp(a[1], i); return m + Vector((0, -.030 * math.cos(t * math.pi / 2) + (j - .5) * .020, -.045 * math.sqrt(max(0, 1 - t * t))))
    M.rejilla(ba, 24, 3, lambda q: {'head': 1.}, lambda i, j: gr, (.8, 0), cierra=False, reves=True); return dict(ojo=(-1.0, -1.2, .35), corte=lo)
def braga(Cu, M):
    p = tubo_hueso(Cu, 'neck_01', 'head', -.10, .86, ('piel', 'kit'), 32, 10, .0030); mo, ro = color('#3b2a78', '#ff5fd0')
    def pe(q): J = Cu[0][1]; t = float(ss(J['neck_01'].z, J['head'].z, q.z)); return {'neck_01': 1 - .55 * t, 'head': .55 * t} if t > 0 else {'neck_01': 1.}
    M.rejilla(lambda i, j: p(i, j, .0045 + .0040 * math.sin(j * 2 * math.pi * 3.2 + 1.1 * math.sin(i * 2 * math.pi)) - .007 * (j in (0, 1))), 48, 20, pe, lambda i, j: ro if .84 < j < .90 else tuple(np.array(mo) * (1.0 + .28 * math.sin(j * 2 * math.pi * 3.2 + 1.1 * math.sin(i * 2 * math.pi)))), (.92, 0)); return dict(ojo=(-.8, -1.4, .15))
def rodilleras(Cu, M):
    ne, li, gr = color('#14181f', '#b8ff2a', '#39424f')
    for s in 'lr':
        J = Cu[0][1]; L1, L2 = (J[f'calf_{s}'] - J[f'thigh_{s}']).length, (J[f'foot_{s}'] - J[f'calf_{s}']).length; q1 = tubo_hueso(Cu, f'thigh_{s}', f'calf_{s}', .80, 1.0, ('kit', 'piel'), 28, 5, .002); q2 = tubo_hueso(Cu, f'calf_{s}', f'foot_{s}', .0, .16, ('kit', 'piel'), 28, 5, .002); fr = max(range(28), key=lambda i: -(q1(i / 28, 1) - J[f'calf_{s}']).y) / 28
        def f(i, j):
            a = min(i - fr, i - fr + 1, i - fr - 1, key=abs); y = (j - .5) * 2; k = math.hypot(a / .17, y / .80); pad = 0
            if k < 1: u, v = a / .034, y / .30; u += .5 * (int(math.floor(v)) % 2); hx = min(1, max(0, .5 - max(abs(u % 1 - .5), abs(v % 1 - .5))) / .10); pad = .013 * (1 - k ** 4) * (.55 + .45 * hx)
            e = .0025 * borde(j, .06) + pad - .004 * (j in (0, 1)); return q1(i, j * 2, e) if j < .5 else q2(i, j * 2 - 1, e) if j > .5 else q1(i, 1, e).lerp(q2(i, 0, e), .5)
        def pe(q): t = float(ss(-.05, .05, (J[f'calf_{s}'].z - q.z))); return {f'thigh_{s}': 1 - t, f'calf_{s}': t} if 0 < t < 1 else {f'calf_{s}' if t else f'thigh_{s}': 1.}
        def c(i, j): a = min(i - fr, i - fr + 1, i - fr - 1, key=abs); y = (j - .5) * 2; k = math.hypot(a / .17, y / .80); return li if .93 < k < 1.08 or j < .05 or j > .95 else gr if k < .93 else ne
        M.rejilla(f, 60, 22, pe, c, (.55, 0))
    return dict(ojo=(-.7, -1.6, .5))
ACC = dict(capitan=capitan, cinta=cinta, gorra=gorra, casco=casco, braga=braga, rodilleras=rodilleras)
def foto_acc(n, ojo):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(BLEND, f'acc_{n}.blend')); [bpy.data.objects.remove(x) for x in list(bpy.data.objects) if x.name.endswith('_lod')]; o = bpy.data.objects['accesorio']; m = mat_mapas('m', os.path.join(TEX, 'acc_' + n)); o.data.materials.clear(); o.data.materials.append(m)
    if np.ptp([v.co.x for v in o.data.vertices]) > .5:          # par de brazos: se juntan para la foto
        X = np.array([v.co.x for v in o.data.vertices]); m = min(np.abs(X).mean() - .062, np.abs(X).min() - .012)
        for v in o.data.vertices: v.co.x -= math.copysign(m, v.co.x)
    P = np.array([o.matrix_world @ v.co for v in o.data.vertices]); c = (P.max(0) + P.min(0)) / 2; r = np.linalg.norm(P - c, axis=1).max(); d = np.array(ojo) / np.linalg.norm(ojo); estudio(tuple(c + d * r * 9), tuple(c), 36 / 2.3 * 9 * .88, esc=r * 3.2); foto(os.path.join(MINI, f'acc_{n}.webp'))
def corre(ACC):
    Q = [n for n in ACC if n in sys.argv[1:] or not sys.argv[1:]]; Cu = cuerpos(); fo = {}
    for n in Q:
        rig, H, J = Eq.esqueleto(); M = Malla(); fo[n] = ACC[n](Cu, M); crea(n, M, rig)
    for n in Q: (fo[n]['foto'] if fo[n].get('foto') else foto_acc)(n, fo[n]['ojo'])
if __name__ == '__main__': corre(ACC)
