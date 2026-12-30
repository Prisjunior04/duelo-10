"""Veinte accesorios más. Las piezas de brazos, piernas y pecho copian los pesos de la ropa que tienen debajo: se doblan exactamente igual y nada asoma.
   python blender/tienda/accesorios_pro.py [banda orejera panuelo gorro visera mascara gafas laurel sensor munequeras pulseras vendas mangas coderas bufanda aros rombos espinilleras calentadores muslera]"""
from accesorios import *
from mathutils.kdtree import KDTree
sen, cos, PI2 = math.sin, math.cos, 2 * math.pi
S1 = lambda a, b, x: float(ss(a, b, np.float64(x)))
def pesos_de(capa):
    """pesos del punto más cercano de la ropa o la piel del arquero base, mezclando los cuatro vecinos"""
    W, kd = PESOS[capa]
    def pe(q):
        L = kd.find_n(q, 4); t = {}; T = sum(1 / (d + .002) for _, _, d in L)
        for _, i, d in L:
            for h, x in W[i].items(): t[h] = t.get(h, 0) + x / (d + .002) / T
        t = dict(sorted(t.items(), key=lambda k: -k[1])[:4]); k = sum(t.values()); return {h: x / k for h, x in t.items()}
    return pe
PESOS = {}
def lee_pesos():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(BL, 'blend', 'arquero_a.blend'))
    for capa in ('kit', 'piel'):
        o = bpy.data.objects[capa]; nom = [g.name for g in o.vertex_groups]; W = [{nom[g.group]: g.weight for g in v.groups if g.weight > .001} for v in o.data.vertices]; kd = KDTree(len(W)); [kd.insert(v.co, i) for i, v in enumerate(o.data.vertices)]; kd.balance(); PESOS[capa] = W, kd
def limbo(Cu, a, b, c, t0, t1, capas, nu, nv, hol, rm=(.098, .09), tope=1.3):
    """superficie que cruza una articulación: t de 0 a 1 es el primer hueso y de 1 a 2 el segundo"""
    k = (1 - t0) / (t1 - t0) if t0 < 1 < t1 else (1 if t1 <= 1 else 0); q1 = tubo_hueso(Cu, a, b, t0, min(1, t1), capas, nu, max(2, round(nv * k)), hol, rm[0], tope) if k > 0 else None; q2 = tubo_hueso(Cu, b, c, max(0, t0 - 1), t1 - 1, capas, nu, max(2, round(nv * (1 - k))), hol, rm[1], tope) if k < 1 else None; J = Cu[0][1]; L1, L2 = (J[b] - J[a]).length, (J[c] - J[b]).length
    def p(i, j, e=0.):
        t = t0 + (t1 - t0) * j
        if q2 is None: return q1(i, j, e)
        if q1 is None: return q2(i, j, e)
        A_ = q1(i, min(1, (t - t0) / (1 - t0)), e); B_ = q2(i, max(0, (t - 1) / (t1 - 1)), e); z = S1(-.05, .05, (t - 1) * (L2 if t > 1 else L1)); return A_.lerp(B_, z)
    return p
def estrella(x, y, r):          # estrella de cinco puntas, con una hacia arriba
    q = abs(((math.atan2(x, y) * 5 / (2 * math.pi)) % 1) * 2 - 1); return math.hypot(x, y) < r * (.42 + .58 * q ** 1.6)
def lado(p, d, n=48):          # vuelta (0..1) del punto que más mira hacia d
    c = sum((p(i / n, .5) for i in range(n)), Vector()) / n; return max(range(n), key=lambda i: (p(i / n, .5) - c).dot(Vector(d))) / n
dif = lambda a, b: (a - b + .5) % 1 - .5
canal = lambda n, k=1.: (lambda i, j: k * cos(i * PI2 * n))          # canalé vertical
def caja_(u, v, r=.3):          # perfil de caja redondeada, u y v de -1 a 1
    d = max(abs(u), abs(v)); q = max(0, (d - (1 - r)) / r); return math.sqrt(max(0, 1 - q * q))
def anillo(M, p, j0, r, L, pe, col, mat, nu=64, nv=8, tor=None, usa=None, rel=None, alto=1):
    """cordón cerrado alrededor de un miembro, apoyado en su superficie. L: largo del tramo p en metros"""
    def f(i, j): t = j * PI2; k = r * (1 + (tor(i, j) if tor else 0)); return p(i, j0 + cos(t) * k / L, r + sen(t) * k)
    return M.rejilla(f, nu, nv, pe, col, mat, usa=usa, rel=rel, alto=alto, dentro=True)
# ---------- cabeza ----------
def banda(Cu, M):          # tres gomas finas con puntos de silicona
    p, o = cabeza(Cu, 0, .0015, .011); C_ = color('#f4f4f0', '#ff4f5e', '#16b8a6'); n = None
    for k, e in enumerate((13, 19, 25)):
        fil = lambda i, j, e=e: p(i * 360, e - 4 * cos(PI2 * i) + 2.3 * cos(j * PI2), .0016 + .0020 * sen(j * PI2)); c = C_[k]; M.rejilla(fil, 96, 8, CAB, lambda i, j, c=c: tuple(np.array(c) * (.72 if (i * 90) % 1 < .5 and .15 < j < .35 else 1)), (.55, 0), dentro=True, rel=lambda i, j: 1.2 * (((i * 90) % 1 < .5) and .15 < j < .35))
    return dict(ojo=(-.9, -1.3, .30))
def orejera(Cu, M):          # felpa polar: estrecha en la frente y ancha sobre las orejas
    p, o = cabeza(Cu, 0, .003, .011); az, cl, na = color('#27406b', '#8fb4dc', '#ff8a2b')
    def f(i, j): a = i * 360; w = abs(sen(PI2 * i)) ** 3; c = 17 - 5 * cos(PI2 * i) - 20 * w; an = 8.5 + 11 * w; return p(a, c + (j - .5) * 2 * an, .0055 * borde(j, .10) - .006 * (j in (0, 1)) + .0010 * sen(i * PI2 * 46) * sen(j * math.pi * 9))
    def c(i, j):
        w = abs(sen(PI2 * i)) ** 3; k = abs(dif(i, 0)); m = min(abs(dif(i, .25)), abs(dif(i, .75)))
        if j < .07 or j > .93: return na
        d = math.hypot(m * 9, (j - .5) * 2.2); 
        if .42 < d < .56: return na
        return cl if (j * 3 + .4 * abs(((i * 24) % 1) * 2 - 1)) % 1 < .22 and w < .4 else az
    M.rejilla(f, 96, 14, CAB, c, (.97, 0), alto=4, rel=lambda i, j: 1.4 * ruido(np.array([i * 180, j * 40, 0.]))); return dict(ojo=(-1.2, -1.0, .30))
def nudo(M, a, cs, largo=.115, ancho=.022, n=2):
    for k in range(n):
        s = -1 if k else 1; M.rejilla(lambda i, j: a + Vector((s * (.004 + .030 * j + .008 * sen(j * 5)) + (i - .5) * ancho * (1 + .5 * j), .004 + .020 * j + .006 * sen(j * 6 + s), .004 - largo * (1 - .15 * k) * j + (i - .5) * .008 * s)), 5, 12, CAB, cs, (.9, 0), cierra=False, reves=True)
    M.rejilla(lambda i, j: a + Vector((.014 * sen(math.pi * j) * cos(PI2 * i), .009 * sen(math.pi * j) * sen(PI2 * i), .011 * cos(math.pi * j))), 12, 8, CAB, cs, (.9, 0), dentro=True)
def cachemir(i, j, fondo, a, b, nx=9, ny=4):          # gotas de cachemir con punteado
    u, v = i * nx, j * ny; u += .5 * (int(v) % 2); x, y = u % 1 - .5, v % 1 - .5; s = 1 if int(u) % 2 else -1; x *= s; d = math.hypot(x + .10 * y * 2, y) * 2; g = math.hypot((x - .12 * sen(y * 5)) * 1.5, y * 1.05)
    if g < .16: return a
    if g < .23: return fondo
    if g < .29: return b
    if .36 < g < .40 and int((math.atan2(y, x) + 7) * 4) % 2: return a
    return fondo
def panuelo(Cu, M):          # pañoleta anudada atrás
    p, o = cabeza(Cu, 0, .0035); ro, bl, or_ = color('#a81e2c', '#fbf3e2', '#f0b429'); lo = lambda a: 4 - 24 * (1 - cos(math.radians(a))) / 2
    def f(i, j): a = i * 360; e = lo(a) + (90 - lo(a)) * j; b = max(0, -cos(math.radians(a))); return p(a, e, .0022 + .0022 * b * sen(e * .32 + 2.6 * abs(sen(math.radians(a)))) * (j < .7) + .0010 * sen(i * PI2 * 7 + j * 5) * (1 - j) + (.0016 if j < .05 else 0) - (.0022 if j == 0 else 0))
    cu = lambda i, j: bl if .035 < j < .065 else cachemir(i, max(0, j - .07) / .93, ro, bl, or_) if j > .07 else ro
    M.rejilla(f, 96, 24, CAB, cu, (.9, 0), alto=5); M.rejilla(lambda i, j: p(i * 360, lo(i * 360) + 3 * j, .0010 - .005 * j), 60, 1, CAB, lambda i, j: ro, (.9, 0), dentro=True)
    nudo(M, p(180, lo(180) + 5, .006), lambda i, j: bl if j > .92 or abs(i - .5) > .42 else cachemir(i * .16, j * .5, ro, bl, or_), .13, .040); return dict(ojo=(-1.2, .55, .35), corte=lo)
def gorro(Cu, M):          # gorro de lana: ochos, vuelta doble y pompón
    p, o = cabeza(Cu, 0, .005); vi, cr, am = color('#5a2a6e', '#f3e9d6', '#f2a93b'); lo = lambda a: -3 - 15 * (1 - cos(math.radians(a))) / 2; N = 14
    def tr(i, j): x = (i * N) % 1 - .5; s = j * 11; return math.exp(-((x - .16 * sen(s * math.pi)) / .11) ** 2) + math.exp(-((x + .16 * sen(s * math.pi)) / .11) ** 2)
    def f(i, j): a = i * 360; e = lo(a) + (90 - lo(a)) * j; return p(a, e, .006 * sen(math.pi * min(1, j * 1.1)) ** .6 + .0034 * min(1.2, tr(i, j)) * (1 - j) ** .5 * (j > .16) + .010 * S1(.75, 1, j) + .001)
    def cc(i, j): t = tr(i, j); b = np.array(vi) * (.72 + .38 * min(1, t)); return tuple(b if not (.42 < j < .47 or .52 < j < .57) else np.array(cr) * (.82 + .2 * min(1, t)))
    M.rejilla(f, 126, 26, CAB, cc, (.96, 0), alto=6, rel=lambda i, j: 1.3 * abs(sen(j * math.pi * 60 + 3 * abs((i * 112) % 1 - .5))))
    M.rejilla(lambda i, j: p(i * 360, lo(i * 360) - 1 + 17 * j, .0060 + .0050 * borde(j, .18) - .0085 * (j == 0) + .0011 * cos(i * PI2 * 56)), 168, 8, CAB, lambda i, j: tuple(np.array(am if .40 < j < .60 else cr) * (.80 + .2 * cos(i * PI2 * 56))), (.96, 0), alto=2)
    M.rejilla(lambda i, j: p(i * 360, lo(i * 360) + 3 * j - 1, .001 - .005 * j), 60, 1, CAB, lambda i, j: vi, (.9, 0), dentro=True); c = p(0, 90, .032); r_ = np.random.default_rng(5).random((25, 48))
    M.rejilla(lambda i, j: c + Vector((sen(math.pi * j) * cos(PI2 * i), sen(math.pi * j) * sen(PI2 * i), -cos(math.pi * j))) * (.026 + (.0075 * r_[int(round(j * 16))][int(round(i * 32)) % 32] if 0 < j < 1 else .004)), 32, 16, CAB, lambda i, j: tuple(np.array(am) * (.72 + .4 * ruido(np.array([i * 60, j * 40, 1.])))), (1., 0), dentro=False, plano=False, rel=lambda i, j: 3 * ruido(np.array([i * 170, j * 90, 2.]))); return dict(ojo=(-.95, -1.25, .30), corte=lo)
def visera(Cu, M):          # visera abierta: el pelo queda al aire
    p, o = cabeza(Cu, 0, .003, .011); bl, ne, ve = color('#f5f6f2', '#15181d', '#1f9e5a'); lo = lambda a: 9 - 7 * (1 - cos(math.radians(a))) / 2
    def f(i, j): a = i * 360; b = max(0, cos(math.radians(a))); return p(a, lo(a) + (9 + 8 * b) * j, .0030 * borde(j, .14) - .005 * (j in (0, 1)) + .0012)
    def c(i, j):
        a = dif(i, 0) * 360; x, y = a / 15, (j - .55) / .34
        if j < .10: return ne
        if abs(a) > 60: return ne
        r = math.hypot(x, y); t = math.atan2(y, x)
        if r < .95 and r > .74: return ve
        if estrella(x, y, .64): return ve
        return bl
    M.rejilla(f, 96, 9, CAB, c, (.86, 0), alto=2)
    def vis(i, j, h=0.): a = -64 + 128 * i; b = p(a, lo(a) + 2.0, .002); k = max(0, cos(math.radians(a) * 1.38)) ** .55 * .086 * j; return b + Vector((0, -k, -.016 * j - .34 * k * (abs(a) / 64) ** 2 - .003 + h))
    n = M.rejilla(lambda i, j: vis(i, j, .0020), 32, 10, CAB, lambda i, j: ne if j > .95 or .80 < j < .815 or .66 < j < .675 else bl, (.75, 0), cierra=False, dentro=True, rel=lambda i, j: -2 * (abs((j * 7) % 1 - .5) < .06)); M.rejilla(lambda i, j: vis(i, j, -.0020), 32, 10, CAB, lambda i, j: ve, (.8, 0), cierra=False)
    M.rejilla(lambda i, j: vis(i, 1, .0020 - .0040 * j) + Vector((0, -.0012 * sen(math.pi * j), 0)), 32, 2, CAB, lambda i, j: ne, (.7, 0), cierra=False, dentro=True); return dict(ojo=(-.95, -1.25, .45))
# ---------- cara ----------
def cara(Cu, hol):
    """radio horizontal de la cara por giro (0 = frente) y altura en metros desde los ojos"""
    NA, NZ = 96, 37; R = np.zeros((NZ, NA)); Zz = np.linspace(-.075, .075, NZ); ej = Vector((0, -.012, .039))
    for B, J in Cu:
        for j, z in enumerate(Zz):
            c = J['head'] + ej + Vector((0, 0, z))
            for i in range(NA):
                t = PI2 * i / NA; d = Vector((sen(t), -cos(t), 0)); h = B['piel'].ray_cast(c + d * .2, -d, .19); r = .2 - h[3] if h[0] else 0
                if 'pelo' in B and abs(dif(i / NA, 0)) > .24: h = B['pelo'].ray_cast(c + d * .2, -d, .19); r = max(r, .2 - h[3] + .008) if h[0] else r
                R[j, i] = max(R[j, i], r)
    from scipy.ndimage import gaussian_filter
    R = np.maximum(R, gaussian_filter(R, (.8, 1.), mode=('nearest', 'wrap'))) + hol; c0 = Cu[0][1]['head'] + ej
    def p(az, z, e=0.): x = (az % 360) / 360 * NA; y = np.clip((z + .075) / .150 * (NZ - 1), 0, NZ - 1.001); i0, j0 = int(x) % NA, int(y); fx, fy = x - int(x), y - j0; r = (R[j0, i0] * (1 - fx) + R[j0, (i0 + 1) % NA] * fx) * (1 - fy) + (R[j0 + 1, i0] * (1 - fx) + R[j0 + 1, (i0 + 1) % NA] * fx) * fy; t = math.radians(az); return c0 + Vector((sen(t) * (r + e), -cos(t) * (r + e), z))
    return p
def correa_cab(p, M, a0, z0, z1, an, col, mat=(.85, 0), e=.0015): M.rejilla(lambda i, j: p(a0 + (360 - 2 * a0) * i, z0 + (z1 - z0) * sen(math.pi * i) + (j - .5) * an, e + .0012 * borde(j, .2)), 48, 4, CAB, col, mat, cierra=False, reves=True)
def mascara(Cu, M):          # protector de carbono, con los ojos, la nariz y la boca despejados
    p = cara(Cu, .0022); ne, gr, ro, am = color('#15171b', '#33373e', '#e23a2e', '#e9e9e4')
    OJ = lambda a, z: math.hypot((abs(a) - 21.5) / 14.5, (z + .001) / .0145); NA_ = lambda a, z: math.hypot(a / 15., (z + .036) / .021)
    arr = lambda a: .036 - .010 * (abs(a) / 80) ** 2 - .008 * math.exp(-(a / 9) ** 2); aba = lambda a: -.030 - .016 * math.exp(-((abs(a) - 44) / 20) ** 2) + .030 * S1(58, 84, abs(a)) + .012 * math.exp(-(a / 14) ** 2)
    NU_, NV_ = 92, 34; P = {}; 
    for i in range(NU_ + 1):
        for j in range(NV_ + 1): a = -84 + 168 * i / NU_; P[i, j] = [a, aba(a) + (arr(a) - aba(a)) * j / NV_]
    k_ = lambda a, z: min(OJ(a, z), NA_(a, z)); fuera = lambda i, j: sum(k_(*P[i + x, j + y]) < 1 for x in (0, 1) for y in (0, 1)) >= 2; quita = {(i, j) for i in range(NU_) for j in range(NV_) if fuera(i, j)}; bor = set()
    for i, j in quita: bor |= {(i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1)}
    for q in bor:          # el borde del hueco se pega a la elipse exacta
        a, z = P[q]; oj = OJ(a, z) < NA_(a, z); k = max(.05, k_(a, z))
        if .55 < k < 1.6: P[q] = [math.copysign(21.5 + (abs(a) - 21.5) / k, a), -.001 + (z + .001) / k] if oj else [a / k, -.036 + (z + .036) / k]
    def f(i, j, e): a, z = P[int(round(i * NU_)), int(round(j * NV_))]; b = min(1, (min(k_(a, z) - 1, 9) + .02) / .22, j * NV_ / 2.2 + .1, (1 - j) * NV_ / 2.2 + .1, i * NU_ / 2 + .1, (1 - i) * NU_ / 2 + .1); return p(a, z, e * math.sqrt(max(0, b)))
    hu = lambda i, j: (int(i * NU_), int(j * NV_)) in quita
    def c(i, j):
        a = -84 + 168 * i; z = aba(a) + (arr(a) - aba(a)) * j; k = k_(a, z)
        if k < 1.10 or j < .045 or j > .955: return ro
        if abs(abs(a) - 74) < 4 and abs(z - .004) < .006: return am
        return gr if (int(i * 74) + int(j * 38)) % 2 else ne
    n = M.rejilla(lambda i, j: f(i, j, .0040), NU_, NV_, CAB, c, (.32, .1), cierra=False, alto=5, hueco=hu); M.rejilla(lambda i, j: f(i, j, .0) , NU_, NV_, CAB, lambda i, j: ne, (.8, 0), cierra=False, dentro=True, alto=1, hueco=hu)
    correa_cab(p, M, 79, .006, .018, .020, lambda i, j: ro if .40 < j < .60 else ne); return dict(ojo=(-.75, -1.4, .10))
def gafas(Cu, M):          # gafas deportivas: aro envolvente, lente de espejo y correa
    p = cara(Cu, .0045); ne, na, az, vi, bl = color('#171a20', '#ff7a1a', '#19c2ff', '#7b2cff', '#eef6ff')
    def marco(s):
        def b(t): x, y = cos(t), sen(t); q = 2.6; r = (abs(x) ** q + abs(y) ** q) ** (-1 / q); return s * (24.5 + 19 * r * x), -.002 + (.0165 + .0025 * x) * r * y
        def lente(i, j): a, z = b(i * PI2); a0, z0 = s * 24.5, -.002; return p(a0 + (a - a0) * j, z0 + (z - z0) * j, .0065 - .0015 * j * j)
        n = M.rejilla(lente, 32, 6, CAB, lambda i, j: tuple(np.array(az) * (1 - (u := min(1, max(0, .5 + .5 * j * sen(i * PI2) * (1 if s > 0 else 1))))) + np.array(vi) * u) if not (.25 < i < .33 and .45 < j < .8) else bl, (.07, .55), alto=2, dentro=s > 0)
        def ar(i, j): t = i * PI2; a, z = b(t); a2, z2 = b(t + .01); k = j * PI2; o = p(a, z, .0060 + .0034 * sen(k)); m = p(s * 24.5, -.002, .006); d = (o - m).normalized(); return o + d * .0030 * cos(k)
        M.rejilla(ar, 40, 8, CAB, lambda i, j: na if .45 < i < .56 and j < .5 else ne, (.38, .1), dentro=s > 0)
        def pat(i, j): return p(s * (43 + 44 * i), -.002 + (j - .5) * (.020 - .008 * i), .0060 * (1 - .55 * i) + .0014 * borde(j, .25))
        M.rejilla(pat, 14, 4, CAB, lambda i, j: na if abs(j - .5) < .12 and i > .15 else ne, (.42, .1), cierra=False, reves=True)
    marco(1); marco(-1)
    M.rejilla(lambda i, j: p((i - .5) * 13, .004 + .0042 * cos(j * PI2), .0068 + .0030 * sen(j * PI2)), 10, 8, CAB, lambda i, j: ne, (.38, .1), cierra=False, reves=True); correa_cab(p, M, 82, -.002, .012, .017, lambda i, j: na if abs(j - .5) < .14 or (i * 40) % 1 < .12 else ne); return dict(ojo=(-.70, -1.4, .12))
# ---------- brazos ----------
def laurel(Cu, M):          # brazalete tejido con hojas de laurel y tres estrellas bordadas
    p = tubo_hueso(Cu, 'upperarm_l', 'lowerarm_l', .42, .66, ('kit',), 28, 8, .0015, .098); pe = pesos_de('kit'); az, or_, cl, ro = color('#14264f', '#e8b53a', '#f7efd8', '#b3202e')
    fr = lado(p, (1, -.5, 1))
    def bord(i, j):          # 1 = hoja, 2 = estrella
        x, y = dif(i, fr) * .36 / .068 * 2, (j - .5) * 2
        for s in (-1, 1):
            for k in range(6):
                t = -1.25 + .40 * k; d = t + 1.02; dx, dy = x - s * .92 * cos(t), y - .66 * sen(t); ux, uy = s * cos(d), sen(d); u, v = dx * ux + dy * uy, -dx * uy + dy * ux
                if 0 < u < .36 and abs(v) < .095 * sen(math.pi * u / .36): return 1
        for sx, sy, R_ in ((0, .20, .34), (-.42, -.20, .22), (.42, -.20, .22)):
            dx, dy = x - sx, y - sy; t = math.atan2(dx, dy); q = abs(((t * 5 / PI2) % 1) * 2 - 1)
            if math.hypot(dx, dy) < R_ * (.42 + .58 * q ** 1.6): return 2
        return 0
    def f(i, j): return p(i, j, .0034 * borde(j, .1) - .004 * (j in (0, 1)) + (.0009 if abs(dif(i, fr + .5)) < .06 else 0))
    def c(i, j):
        b = bord(i, j)
        if b: return or_ if b == 1 else cl
        if j < .09 or j > .91: return or_
        if .13 < j < .17 or .83 < j < .87: return ro
        return tuple(np.array(az) * (1.18 if (int(i * 150) + int(j * 30)) % 2 else .9))
    M.rejilla(f, 56, 12, pe, c, (.88, 0), rel=lambda i, j: 2.4 * (bord(i, j) > 0) * (.6 + .4 * sen((i * 5 + j) * 260))); return dict(ojo=(2.1, -1.0, .15))
def sensor(Cu, M):          # banda elástica con medidor de pulso y pantalla
    p = tubo_hueso(Cu, 'upperarm_l', 'lowerarm_l', .47, .63, ('kit',), 28, 6, .0012, .098); pe = pesos_de('kit'); ne, gr, ve, pa, ro = color('#1d2127', '#3b424c', '#38f08a', '#071018', '#ff4a5a')
    fr = lado(p, (1, -.5, 1)); M.rejilla(lambda i, j: p(i, j, .0024 * borde(j, .12) - .003 * (j in (0, 1)) + .0006 * cos(j * PI2 * 6)), 56, 10, pe, lambda i, j: ve if .46 < j < .54 and abs(dif(i, fr)) > .16 else gr if (j * 6) % 1 < .5 else ne, (.92, 0))
    def f(i, j): u, v = i * 2 - 1, j * 2 - 1; return p(fr + u * .115, .5 + v * .43, .0015 + .0110 * caja_(u, v, .32) - .002 * (max(abs(u), abs(v)) == 1))
    def c(i, j):
        u, v = i * 2 - 1, j * 2 - 1
        if abs(u) > .76 or abs(v) > .72: return ro if abs(u) > .92 and abs(v) < .2 else gr
        x = u / .76; y = v / .72; o = {-6: 0, -2: 0, -1: .12, 0: 0}; w = 0
        for a_, b_, h0, h1 in ((-1, -.35, 0, 0), (-.35, -.22, 0, -.25), (-.22, -.05, -.25, .62), (-.05, .10, .62, -.45), (.10, .22, -.45, 0), (.22, .36, 0, .18), (.36, .5, .18, 0), (.5, 1, 0, 0)):
            if a_ <= x < b_: w = h0 + (h1 - h0) * (x - a_) / (b_ - a_)
        s_ = 6 if -.22 < x < .10 else 2; return ve if abs(y - w) < .055 * s_ ** .5 and abs(x) < .92 else pa
    M.rejilla(f, 24, 18, pe, c, (.16, .1), cierra=False, alto=2); return dict(ojo=(2.1, -1.0, .25))
Lb = lambda Cu, a, b: (Cu[0][1][b] - Cu[0][1][a]).length
def munequeras(Cu, M):          # felpa doble, con costura y escudo
    pe = pesos_de('kit'); bl, az, ro = color('#f6f5f0', '#1c3f94', '#e0303a'); n = None
    for s in 'lr':
        p = tubo_hueso(Cu, f'lowerarm_{s}', f'hand_{s}', .38, .63, ('kit',), 26, 6, .0012, .09); fr = lado(p, (1 if s == 'l' else -1, -.5, 1))
        def f(i, j): return p(i, j, .0058 * borde(j, .16) - .0050 * (j in (0, 1)) - .0011 * math.exp(-((j - .5) / .03) ** 2) + .0005 * sen(i * 330) * sen(j * 70))
        def c(i, j):
            x, y = dif(i, fr if n is None else fr) * 3.4, (j - .5); r = math.hypot(x, y)
            if r < .30: return bl if estrella(x, -y, .23) else ro
            return az if .10 < j < .22 or .78 < j < .90 else bl
        M.rejilla(f, 48, 14, pe, c, (1., 0), alto=2, rel=lambda i, j: 3.2 * ruido(np.array([i * 210, j * 46, 0.])))
    return dict(ojo=(-.3, -1.6, .35))
def pulseras(Cu, M):          # cordones trenzados: tres en un brazo y dos en el otro
    pe = pesos_de('kit'); C_ = [color('#e8433f', '#f7ecd0'), color('#1f9e8f', '#f4c542'), color('#3a3f8f', '#ff8fb0'), color('#f08a24', '#14304f'), color('#7a3fa0', '#bfe35a')]
    for s, L in (('l', ((.42, 0), (.485, 1), (.55, 2))), ('r', ((.46, 3), (.525, 4)))):
        p = tubo_hueso(Cu, f'lowerarm_{s}', f'hand_{s}', .36, .62, ('kit',), 26, 7, .0010, .09); Lz = Lb(Cu, f'lowerarm_{s}', f'hand_{s}') * .26; fr = lado(p, (1 if s == 'l' else -1, -.5, 0))
        for t, k in L:
            a, b = C_[k]; tz = 22; anillo(M, p, (t - .36) / .26, .0042, Lz, pe, lambda i, j, a=a, b=b: a if (i * tz + j) % 1 < .5 else b, (.9, 0), 88, 8, tor=lambda i, j: .20 * abs(sen((i * tz + j) * PI2)), rel=lambda i, j: 2 * abs(sen((i * tz + j) * PI2)))
            q = p(fr, (t - .36) / .26, .0065); d = (q - p(fr, (t - .36) / .26, 0)).normalized(); M.rejilla(lambda i, j: q + Vector((sen(math.pi * j) * cos(PI2 * i), sen(math.pi * j) * sen(PI2 * i), cos(math.pi * j))) * .0062, 10, 7, pe, lambda i, j, b=b: b, (.5, .1), dentro=True)
    return dict(ojo=(-.3, -1.6, .30))
def vendas(Cu, M):          # vendaje en espiral con esparadrapo de color
    pe = pesos_de('kit'); bl, so, ro = color('#f3eee2', '#d8cfbd', '#18a0c8'); V_ = 6
    for s in 'lr':
        p = tubo_hueso(Cu, f'lowerarm_{s}', f'hand_{s}', .28, .72, ('kit',), 26, 10, .0010, .09); g = 1 if s == 'l' else -1; k = lambda i, j: (j * V_ + g * i) % 1
        def f(i, j): x = k(i, j); return p(i, j, .0012 + .0026 * S1(0, .16, x) * (1 - .45 * x) - .003 * (j in (0, 1)))
        def c(i, j):
            x = k(i, j)
            if .86 < j < .97 or abs(j - .52 - .03 * sen(i * PI2)) < .035: return tuple(np.array(ro) * (.9 if (j * 90) % 1 < .3 else 1))
            return so if x < .10 or x > .95 else tuple(np.array(bl) * (.95 + .05 * ((x * 9) % 1 < .5)))
        M.rejilla(f, 44, 44, pe, c, (.95, 0), alto=2, rel=lambda i, j: 1.1 * sen(k(i, j) * PI2 * 9))
    return dict(ojo=(-.3, -1.6, .30))
def mangas(Cu, M):          # mangas de compresión, del codo a la muñeca
    pe = pesos_de('kit'); az, tu, bl, ne = color('#10203f', '#17c3c9', '#f3f7fa', '#0b1220')
    for s in 'lr':
        p = limbo(Cu, f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}', .82, 1.72, ('kit',), 26, 22, .0016); fr = lado(p, (1 if s == 'l' else -1, -.5, 1))
        def c(i, j):
            x = abs(dif(i, fr)); t = min(1, max(0, j * 1.15 - .1)); b = np.array(az) * (1 - t) + np.array(tu) * t; v = (j * 9 + x * 5.5) % 1
            if j < .035 or j > .975: return ne
            if .05 < j < .075: return bl
            if x < .16 and .30 < j < .92 and v < .26 + .25 * t: return bl
            if x > .40: return ne if (int(i * 120) + int(j * 170)) % 3 else tuple(np.array(az) * 1.5)
            return tuple(b)
        M.rejilla(lambda i, j: p(i, j, .0010 * borde(j, .05) + (.0010 if j < .06 else 0) - .002 * (j in (0, 1)) + .0011 * (abs(dif(i, fr)) < .17) * (.29 < j < .93) * S1(.30, .20, (j * 9 + abs(dif(i, fr)) * 5.5) % 1)), 48, 60, pe, c, (.62, 0), alto=2, rel=lambda i, j: .5 * sen(i * PI2 * 128))
    return dict(ojo=(-.3, -1.6, .30))
def coderas(Cu, M):          # codera con tres láminas y dos correas
    pe = pesos_de('kit'); ne, gr, na, os = color('#1a1d23', '#59616d', '#ff7a1a', '#0e1013'); J = Cu[0][1]
    for s in 'lr':
        p = limbo(Cu, f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}', .84, 1.34, ('kit',), 26, 16, .0018); a, b, c_ = (J[f'{h}_{s}'] for h in ('upperarm', 'lowerarm', 'hand')); d = b - (a + c_) / 2; d = d.normalized() if d.length > .004 else Vector((0, 1, 0)); fr = lado(p, d + Vector((0, .6, 0)))
        def pad(i, j):
            x, y = dif(i, fr) / .19, (j - .40) / .30; r = (abs(x) ** 2.6 + abs(y) ** 2.6) ** (1 / 2.6); return r, y
        def f(i, j):
            r, y = pad(i, j); h = 0
            if r < 1: g = (y * 1.5 + .5) % 1; h = .0125 * (1 - r ** 3) ** .6 * (.62 + .38 * min(1, min(g, 1 - g) / .16))
            st = max(S1(.055, .04, abs(j - .08)), S1(.055, .04, abs(j - .84))); return p(i, j, .0022 * borde(j, .05) + .0016 * st + h - .004 * (j in (0, 1)))
        def c(i, j):
            r, y = pad(i, j)
            if r < 1: g = (y * 1.5 + .5) % 1; return os if min(g, 1 - g) < .10 else gr if r < .82 else na
            if abs(j - .08) < .05 or abs(j - .84) < .05: return na if abs(dif(i, fr + .5)) < .10 else gr
            return ne
        M.rejilla(f, 56, 40, pe, c, (.60, 0), alto=2, rel=lambda i, j: 1.0 * sen(i * 420) * sen(j * 200) * (pad(i, j)[0] > 1))
    return dict(ojo=(.9, 1.3, .30))
# ---------- cuello ----------
def bufanda(Cu, M):          # bufanda de hincha: vuelta al cuello y dos puntas con flecos sobre el pecho
    pk = pesos_de('kit'); ve, bl, ne, or_ = color('#0f7a46', '#f6f3e8', '#12181a', '#f0b429'); p = tubo_hueso(Cu, 'neck_01', 'head', -.16, .52, ('piel', 'kit'), 32, 8, .0030); J = Cu[0][1]; zn = J['neck_01'].z
    def pe(q): t = S1(zn + .01, J['head'].z, q.z) * .55; w = pk(q); w = {h: x * (1 - t) for h, x in w.items()}; w['head'] = w.get('head', 0) + t; w = dict(sorted(w.items(), key=lambda k: -k[1])[:4]); k = sum(w.values()); return {h: x / k for h, x in w.items()}
    franja = lambda i, j: bl if (i * 16) % 1 < .5 else ve
    M.rejilla(lambda i, j: p(i, j, .0085 + .0080 * sen(math.pi * j) ** .5 + .0035 * sen(j * PI2 * 1.6 + 1.4 * sen(i * PI2)) - .012 * (j in (0, 1))), 56, 16, pe, lambda i, j: tuple(np.array(franja(i, j)) * (.86 + .14 * sen(j * 120))), (.95, 0), alto=2, rel=lambda i, j: 1.3 * sen(i * PI2 * 90))
    X_ = np.linspace(-.12, .12, 25); Zc = np.linspace(-.36, .06, 43); Y = np.full((43, 25), 9.)
    for B, K in Cu:
        for a, z in enumerate(Zc):
            for b, x in enumerate(X_): h = B['kit'].ray_cast(K['neck_01'] + Vector((x, -.4, z)), Vector((0, 1, 0)), .6); y = h[0].y - K['neck_01'].y if h[0] else 9; Y[a, b] = min(Y[a, b], y)
    Y[Y > 1] = np.nan
    for a in range(43):
        m = np.isnan(Y[a]); Y[a][m] = np.interp(X_[m], X_[~m], Y[a][~m]) if (~m).any() else -.10
    from scipy.ndimage import gaussian_filter; Y = np.minimum(Y, gaussian_filter(Y, 1.0)); fy = lambda x, z: float(RGI(((z - Zc[0]) / (Zc[1] - Zc[0]), (x - X_[0]) / (X_[1] - X_[0])), Y))
    def RGI(q, Y): a, b = min(max(q[0], 0), 41.999), min(max(q[1], 0), 23.999); i, j = int(a), int(b); u, v = a - i, b - j; return (Y[i, j] * (1 - v) + Y[i, j + 1] * v) * (1 - u) + (Y[i + 1, j] * (1 - v) + Y[i + 1, j + 1] * v) * u
    for s, l, e0 in ((1, .275, .0055), (-1, .245, .0040)):
        def pt(i, j, h=0.): z = -.005 - l * j; x = s * (.030 + .026 * S1(0, .6, j)) + (i - .5) * (.066 + .008 * j); return J['neck_01'] + Vector((x, fy(x, z) - e0 - h - .010 * (1 - S1(0, .16, j)), z))
        def c(i, j):
            if .60 < j < .84 and abs(i - .5) < .36:
                x, y = (i - .5) / .36, (j - .72) / .12; r = math.hypot(x, y)
                return or_ if .62 < r < .86 or estrella(x, -y, .54) else ve
            return (bl if (j * 9) % 1 < .5 else ve) if j < .56 else ve if j < .90 else bl
        M.rejilla(lambda i, j: pt(i, j, .0040 * borde(i, .12)), 10, 26, pk, c, (.95, 0), cierra=False, reves=True, alto=2, rel=lambda i, j: 1.4 * sen(i * PI2 * 26))
        for k in range(9):
            i0 = .05 + .9 * k / 8; n = M.rejilla(lambda i, j: pt(i0 + .030 * cos(PI2 * i), 1 - .02 + .15 * j, .0025 + .0022 * sen(PI2 * i)), 5, 4, pk, (lambda i, j: bl) if k % 2 else (lambda i, j: ve), (.95, 0), alto=.12, reves=True, usa=None if k < 2 else n - 1)
    return dict(ojo=(-.45, -1.5, .10))
# ---------- piernas ----------
def media(Cu, s, t0=1.092, t1=1.995): p = limbo(Cu, f'thigh_{s}', f'calf_{s}', f'foot_{s}', t0, t1, ('kit', 'piel'), 30, 30, .0008, (.14, .11), 2.2); return p
def vuelta(j, a=.075, b=.20, h=.0030): return h * (S1(a, a + .012, j) * S1(b + .012, b, j)) + .0006 * S1(b, 0, j)          # puño doblado
def medias_(Cu, M, c, rel, ojo=(-.5, -1.6, .20), extra=None):
    pe = pesos_de('kit')
    for s in 'lr':
        p = media(Cu, s); fr = lado(p, (0, -1, 0)); ex = lado(p, (1 if s == 'l' else -1, -.15, 0))
        M.rejilla(lambda i, j: p(i, j, .0012 + vuelta(j) - .0010 * S1(.90, 1., j) - .0025 * (j == 0) + (extra(i, j, fr) if extra else 0)), 52, 56, pe, lambda i, j: c(i, j, fr, ex), (.92, 0), alto=2, rel=rel)
    return dict(ojo=ojo)
def aros(Cu, M):          # medias clásicas de aros anchos
    gr, bl, az = color('#a01228', '#f7f1e3', '#1b2f66')
    def c(i, j, fr, ex):
        if .075 < j < .21: return az if not (.12 < j < .165) else bl
        return bl if j <= .075 else gr if int((j - .21) * 9.5) % 2 == 0 else bl
    return medias_(Cu, M, c, lambda i, j: 1.8 * cos(i * PI2 * 64) * (1 if j < .21 else .5) + .6 * sen(j * 900))
def rombos(Cu, M):          # argyle: rombos con hilo cruzado
    ma, mo, cr, tu = color('#4a2b1c', '#e0a63a', '#f3e7cc', '#2f8f86')
    def c(i, j, fr, ex):
        if j < .21: return cr if .11 < j < .125 or .18 < j < .195 else tu
        u, v = i * 6, (j - .21) * 5.2; a, b = abs((u % 1) - .5) * 2, abs((v % 1) - .5) * 2; k = (int(math.floor(u)) + int(math.floor(v))) % 2; d = a + b
        x, y = (u + v) * 1.0 % 1, (u - v) % 1
        if min(x, 1 - x) < .035 and (j * 300) % 1 < .7 or min(y, 1 - y) < .035 and (j * 300) % 1 < .7: return cr
        return (mo if k else tu) if d < 1 else ma
    return medias_(Cu, M, c, lambda i, j: (1.8 * cos(i * PI2 * 64) if j < .21 else 1.1 * abs(sen(j * 520 + 2 * abs((i * 90) % 1 - .5)))))
def espinilleras(Cu, M):          # canillera por fuera de la media: escudo moldeado, tres nervios y dos correas
    pe = pesos_de('kit'); ne, bl, li, gr = color('#14181f', '#f2f4f6', '#b8ff2a', '#2b323d')
    for s in 'lr':
        p = tubo_hueso(Cu, f'calf_{s}', f'foot_{s}', .16, .80, ('kit',), 30, 16, .0010, .11, 2.2); fr = lado(p, (0, -1, 0))
        for k, (a, b) in enumerate(((.13, .21), (.74, .82))): M.rejilla(lambda i, j: p(i, a + (b - a) * j, .0022 * borde(j, .2) - .003 * (j in (0, 1))), 44, 5, pe, lambda i, j: li if abs(dif(i, fr + .5)) < .07 else (gr if (j * 5) % 1 < .5 else ne), (.9, 0), alto=.6)
        def f(i, j): u, v = i * 2 - 1, j * 2 - 1; an = .215 - .055 * S1(.1, 1, v) - .03 * S1(-.5, -1, v); b = caja_(u, v, .16); ner = math.exp(-(u / .10) ** 2) + .7 * math.exp(-((abs(u) - .55) / .09) ** 2) * S1(1, .7, abs(v)); return p(fr + u * an, .02 + .96 * j, .0010 + .0062 * b + .0036 * ner * b * S1(1, .85, abs(v)) - .003 * (b < .01))
        def c(i, j):
            u, v = i * 2 - 1, j * 2 - 1
            if abs(u) > .90 or abs(v) > .94: return ne
            if abs(abs(u) - .55) < .07: return li
            if .06 < abs(u) and ((v * 5 + abs(u) * 2.0) % 1) < .34 and v > -.1: return gr
            if v < -.35 and math.hypot(u * 1.0, (v + .60) * 2.4) < .36: return ne if math.hypot(u, (v + .60) * 2.4) > .24 else li
            return bl
        M.rejilla(f, 32, 44, pe, c, (.30, 0), cierra=False, alto=3)
    return dict(ojo=(-.55, -1.6, .20))
def calentadores(Cu, M):          # calentadores de lana gruesa, arrugados
    pe = pesos_de('kit'); ro, cr, vi = color('#ff6f91', '#fff0dc', '#6a3aa0')
    for s in 'lr':
        p = tubo_hueso(Cu, f'calf_{s}', f'foot_{s}', .19, .80, ('kit',), 30, 16, .0010, .11, 2.2); g = 1 if s == 'l' else -1; ar = lambda i, j: sen(j * PI2 * 5.5 + 1.5 * sen(i * PI2 + g) + .7 * sen(2 * i * PI2))
        M.rejilla(lambda i, j: p(i, j, .0065 * borde(j, .04) + .0034 * ar(i, j) * S1(.08, .2, j) * S1(.95, .8, j) + .0009 * cos(i * PI2 * 26) + (.0018 if j < .10 or j > .91 else 0) - .007 * (j in (0, 1))), 78, 40, pe, lambda i, j: tuple(np.array(vi if j < .10 or j > .91 else cr if int(j * 14) % 4 == 1 else ro) * (.80 + .14 * cos(i * PI2 * 26) + .08 * ar(i, j))), (.98, 0), alto=2, rel=lambda i, j: 1.6 * abs(sen(j * 330 + 3 * abs((i * 40) % 1 - .5))))
    return dict(ojo=(-.5, -1.6, .25))
def muslera(Cu, M):          # neopreno en el muslo derecho, con cinta elástica en cruz
    pe = pesos_de('piel'); ne, gr, ro, bl = color('#191c22', '#343a44', '#e5332f', '#eef0f2'); p = tubo_hueso(Cu, 'thigh_r', 'calf_r', .665, .90, ('piel',), 32, 10, .0016, .14, 2.2); fr = lado(p, (0, -1, 0))
    def f(i, j): x = dif(i, fr); d = min(abs(j - (.5 + x * 1.5)), abs(j - (.5 - x * 1.5))); al = .0032 * S1(1, .8, math.hypot(x / .15, (j - .5) / .36)); return p(i, j, .0028 * borde(j, .07) + .0016 * S1(.085, .06, d) * (abs(x) < .34) + al - .0035 * (j in (0, 1)))
    def c(i, j):
        x = dif(i, fr); d = min(abs(j - (.5 + x * 1.5)), abs(j - (.5 - x * 1.5)))
        if j < .06 or j > .94: return ro
        if abs(x) < .34 and d < .075: return ro if d < .055 else bl
        if abs(abs(x) - .40) < .012: return bl if (j * 40) % 1 < .6 else ne
        return gr if math.hypot(x / .15, (j - .5) / .36) < 1 and (int(i * 160) + int(j * 60)) % 2 else ne
    M.rejilla(f, 64, 26, pe, c, (.78, 0), rel=lambda i, j: .8 * sen(i * 500) * sen(j * 160)); return dict(ojo=(-.8, -1.6, .20))
# ---------- ropa de compresión negra ----------
NE = color('#101114', '#1b1d22', '#2a2d34', '#e9ebee', '#6d737d')          # base, paño liso, malla, vivo, costura
def tejido(i, j, nx, ny): return 1.0 * sen(i * PI2 * nx) * cos(j * PI2 * ny)
def foto_ropa(n, ojo):
    """miniatura de lo que va por debajo del uniforme: la prenda entera, moldeada sobre el cuerpo de Cóndor"""
    bpy.ops.wm.open_mainfile(filepath=os.path.join(BL, 'blend', 'arquero_a.blend')); J = {b.name: np.array(b.head_local) for b in bpy.data.objects['RigArquero'].data.bones}; V, F = [], []; cam = n == 'camiseta'
    for nom in ('kit',) if cam else ('kit', 'piel'):
        me = bpy.data.objects[nom].data; co_ = np.array([v.co for v in me.vertices]); pad = list(range(len(co_)))
        def raiz(i):
            while pad[i] != i: pad[i] = pad[pad[i]]; i = pad[i]
            return i
        for e in me.edges: x, y = raiz(e.vertices[0]), raiz(e.vertices[1]); pad[x] = y
        R = np.array([raiz(i) for i in range(len(co_))]); mx = {r: co_[R == r, 2].max() for r in set(R)}; alto = np.array([mx[r] for r in R]); cuerpo = (alto > 1.4) if cam else (alto < 1.4)
        if not cam: cuerpo &= co_[:, 2] < 1.2
        o0 = len(V); V += list(co_); F += [[o0 + v for v in f.vertices] for f in me.polygons if all(cuerpo[v] for v in f.vertices)]
    V = np.array(V)
    if not cam:          # el short se ciñe al muslo
        for s, sg in (('l', 1), ('r', -1)):
            A, B = J[f'thigh_{s}'], J[f'calf_{s}']; d = B - A; m = (V[:, 0] * sg > 0) & (V[:, 2] < A[2] + .03) & (V[:, 2] > B[2] + .10); t = (V - A) @ d / (d @ d); e = V - A - t[:, None] * d; r = np.linalg.norm(e, axis=1); lim = .098 - .030 * np.clip(t, 0, 1); k = np.where(m, np.minimum(1, lim / np.maximum(r, 1e-4)), 1); V += e * (k - 1)[:, None]
            A, B = J[f'calf_{s}'], J[f'foot_{s}']; d = B - A; t = (V - A) @ d / (d @ d); m = (V[:, 0] * sg > 0) & (t > -.02) & (t < .34); e = V - A - t[:, None] * d; r = np.linalg.norm(e, axis=1); k = np.where(m, np.minimum(1, (.055 + .012 * np.clip(t / .34, 0, 1)) / np.maximum(r, 1e-4)), 1); V += e * (k - 1)[:, None]
        c = (J['thigh_l'] + J['thigh_r']) / 2; q = np.abs(V[:, 0]) < .055; V[q, 2] = np.maximum(V[q, 2], c[2] - .070); q = np.abs(V[:, 0]) < .10; V[q, 1] = np.maximum(V[q, 1], c[1] - .088)          # entrepierna y frente lisos
    me = bpy.data.meshes.new('ropa'); me.from_pydata([tuple(v) for v in V], [], F); [bpy.data.objects.remove(x) for x in list(bpy.data.objects)]; o = bpy.data.objects.new('ropa', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    for t, kw in (('SOLIDIFY', dict(thickness=.012, offset=0)), ('REMESH', dict(mode='VOXEL', voxel_size=.005)), ('SMOOTH', dict(factor=.5, iterations=22)), ('SUBSURF', dict(levels=1, render_levels=1))):
        q = o.modifiers.new(t, t); [setattr(q, a, b) for a, b in kw.items()]
    bpy.ops.object.convert(target='MESH'); me = o.data
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); co, vi = NE[4], NE[3]
    if not cam:
        for z, d in ((1.085, 1), (.115, -1)): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, d), clear_outer=True)
    bm.to_mesh(me); P = np.array([v.co for v in me.vertices]); C = np.tile(np.array(NE[0]), (len(P), 1)); X = np.abs(P[:, 0]); Z = P[:, 2]; fr = P[:, 1] < -.03
    def pon(m, c): C[m] = np.array(c)
    ang = lambda x, z, r: np.array([estrella(a, b, r) for a, b in zip(x, z)])
    if cam:
        a, h = J['upperarm_l'], J['lowerarm_l']; d = (h - a) / np.linalg.norm(h - a); Q = P.copy(); Q[:, 0] = X; t = (Q - a) @ d; pon((X < .30) & (np.abs(X - .115 - .30 * np.maximum(0, 1.30 - Z) * .2 - .22 * np.maximum(0, Z - 1.40)) < .0028) & (Z < 1.60), co); pon((np.abs(t + .035) < .003) & (Z > 1.33), co); pon((np.abs(Z - 1.075 - X * .25) < .0028) & (X < .115), co); m = fr & (np.abs(P[:, 0] - .075) < .03) & (np.abs(Z - 1.43) < .03); pon(np.where(m)[0][ang(P[m, 0] - .075, Z[m] - 1.43, .021)], vi)
    else:
        pon(Z > 1.050, NE[2]); pon((np.abs(Z - 1.050) < .003), co); pon((np.abs(Z - 1.067) < .006) & ((np.arctan2(P[:, 0], -P[:, 1]) * 14 / PI2) % 1 < .45), vi); k = J['calf_l']; r = np.hypot((X - k[0]) / .050, (Z - k[2]) / .085); pon(fr & (np.abs(r - 1) < .05) | (~fr & (np.abs(r - 1) < 0)), co); ax = np.interp(Z, [J['foot_l'][2], k[2], J['thigh_l'][2]], [J['foot_l'][1], k[1], J['thigh_l'][1]]); pon((np.abs(P[:, 1] - ax) < .0032) & (X > np.interp(Z, [J['foot_l'][2], k[2], J['thigh_l'][2]], [J['foot_l'][0], k[0], J['thigh_l'][0]])) & (Z < 1.05), co); m = fr & (P[:, 0] > .05) & (np.abs(Z - .70) < .035); pon(np.where(m)[0][ang(P[m, 0] - .15, Z[m] - .70, .022)], vi)
    C = C ** 2.2; at = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([C[:, :3], np.ones((len(C), 1))], 1).ravel()); [setattr(f, 'use_smooth', True) for f in me.polygons]
    m = bpy.data.materials.new('n'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .46; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'col'; nt.links.new(at.outputs[0], b.inputs['Base Color']); me.materials.clear(); me.materials.append(m)
    P = np.array([v.co for v in me.vertices]); c = (P.max(0) + P.min(0)) / 2; r = np.linalg.norm(P - c, axis=1).max(); d = np.array(ojo) / np.linalg.norm(ojo); estudio(tuple(c + d * r * 9), tuple(c), 36 / 2.3 * 9 * .95, esc=r * 3.2); foto(os.path.join(MINI, f'acc_{n}.webp'))
def manga_neg(Cu, s, t0, t1, hol):
    """radio de la manga interior: dentro de la manga corta se mantiene el del codo, para quedar por debajo"""
    p = limbo(Cu, f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}', .86, 1.80, ('kit',), 26, 24, hol); a, b = Cu[0][1][f'upperarm_{s}'], Cu[0][1][f'lowerarm_{s}']; sh, ha = Cu[0][1]['upperarm_l'], Cu[0][1]['hand_l']
    def f(i, j, e=0.):
        t = t0 + (t1 - t0) * j; k = min(1, max(0, (t - .86) / .94)); q = p(i, k) + (a - b) * max(0, .86 - t); u = ((abs(q.x) - sh.x) * (ha.x - sh.x) + (q.z - sh.z) * (ha.z - sh.z)) / ((ha.x - sh.x) ** 2 + (ha.z - sh.z) ** 2)
        return p(i, k, e - .009 * S1(.510, .488, u)) + (a - b) * max(0, .86 - t)          # antes del borde pintado de la manga corta se hunde
    return f
def camiseta(Cu, M):          # camisa térmica: cuello alto y manga larga por debajo de la camiseta
    ba, li, ma, vi, co = NE; pe = pesos_de('kit')
    for s in 'lr':
        t0 = .66; p = manga_neg(Cu, s, t0, 1.80, .0022); fr = lado(p, (1 if s == 'l' else -1, -.5, 1)); J0 = lambda j: t0 + (1.80 - t0) * j
        def c(i, j, fr=fr):
            x = dif(i, fr); t = J0(j)
            if t > 1.755: return co if t < 1.763 else ba
            if abs(abs(x) - .20 - .05 * sen(t * 3)) < .006: return co
            if t > 1.38 and estrella(x * 6.6, (t - 1.50) * 5.2, .30): return vi
            return ma if abs(x) > .20 + .05 * sen(t * 3) and (int(i * 170) + int(j * 190)) % 3 == 0 else li if abs(x) < .20 else ba
        M.rejilla(p, 40, 46, pe, c, (.56, 0), alto=2, rel=lambda i, j: tejido(i, j, 120, 130) * .6)
    p = tubo_hueso(Cu, 'neck_01', 'head', -.12, .56, ('piel', 'kit'), 32, 10, .0016); J = Cu[0][1]
    def pn(q): t = S1(J['neck_01'].z, J['head'].z, q.z); return {'neck_01': 1 - .55 * t, 'head': .55 * t} if t > 0 else {'neck_01': 1.}
    M.rejilla(lambda i, j: p(i, j, .0012 * borde(j, .08) + .0007 * (j > .86) - .003 * (j in (0, 1))), 48, 14, pn, lambda i, j: co if abs(j - .86) < .015 else vi if estrella(dif(i, FR_) * 7, (j - .60) * 2.1, .17) else ba, (.60, 0), rel=lambda i, j: .8 * sen(i * PI2 * 128)) if (FR_ := lado(p, (0, -1, 0))) is not None else 0
    return dict(ojo=(-.35, -1.6, .15), foto=foto_ropa)
def licra(Cu, M):          # pantalón de compresión: por debajo del short y de la media
    ba, li, ma, vi, co = NE; pe = pesos_de('piel'); J = Cu[0][1]
    for s in 'lr':
        t0, t1 = .36, 1.17          # la piel no llega más arriba ni más abajo que la ropa: el radio se mide donde sí la hay
        hi = limbo(Cu, f'thigh_{s}', f'calf_{s}', f'foot_{s}', .52, 1.09, ('piel',), 32, 20, .0022, (.15, .11), 2.2); a, b, c_ = (J[f'{h}_{s}'] for h in ('thigh', 'calf', 'foot'))
        def p(i, j, e=0., hi=hi, a=a, b=b, c_=c_):
            t = .36 + .81 * j; return hi(i, 0, e) + (a - b) * (.52 - t) if t < .52 else hi(i, 1, e) + (c_ - b) * (t - 1.09) if t > 1.09 else hi(i, (t - .52) / .57, e)
        ex = lado(p, (1 if s == 'l' else -1, -.25, 0)); fr = lado(p, (0, -1, 0)); T = lambda j: t0 + (t1 - t0) * j
        def c(i, j, ex=ex, fr=fr, s=s):
            t = T(j); x = dif(i, ex); y = dif(i, fr)
            if abs(abs(x) - .055) < .005: return co
            if abs(x) < .055: return ma if (int(i * 200) + int(j * 170)) % 3 == 0 else ba
            r = math.hypot(y / .17, (t - 1.0) / .17)
            if abs(r - 1) < .035: return co
            if s == 'l' and estrella(dif(i, fr + .04) * 9, -(t - .74) * 4.2, .24): return vi
            return li if r < 1 else ba
        M.rejilla(p, 44, 44, pe, c, (.50, 0), alto=2, rel=lambda i, j: tejido(i, j, 140, 130) * .5)
    return dict(ojo=(-.45, -1.6, .12), foto=foto_ropa)
def deportivas(Cu, M):          # mangas deportivas negras: del bíceps a la muñeca, con franja de malla y puño de silicona
    ba, li, ma, vi, co = NE; pe = pesos_de('kit')
    for s in 'lr':
        p = limbo(Cu, f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}', .80, 1.76, ('kit',), 26, 24, .0022); fr = lado(p, (1 if s == 'l' else -1, -.5, 1)); 
        def c(i, j, fr=fr):
            x = dif(i, fr); w = .13 + .05 * sen(j * 6)
            if j < .055 or j > .965: return co if .040 < j < .055 or .965 < j < .975 else ma
            if abs(abs(x) - w) < .008: return vi
            if abs(x) < w: return vi if estrella(x * 6.2, (j - .70) * 6.2, .26) else ma if math.hypot((i * 46 + .5 * (int(j * 60) % 2)) % 1 - .5, (j * 60) % 1 - .5) < .26 else ba
            return li if (j * 9 + abs(x) * 6) % 1 < .5 else ba
        def h(i, j, fr=fr):
            x = dif(i, fr); w = .13 + .05 * sen(j * 6); return p(i, j, .0012 * borde(j, .04) + .0011 * (j < .055) * (.6 + .4 * sen(i * PI2 * 24)) + .0009 * S1(.02, .008, abs(abs(x) - w)) - .0022 * (j in (0, 1)))
        M.rejilla(h, 64, 56, pe, c, (.52, 0), alto=2, rel=lambda i, j, fr=fr: -1.6 * (abs(dif(i, fr)) < .13) * (math.hypot((i * 46 + .5 * (int(j * 60) % 2)) % 1 - .5, (j * 60) % 1 - .5) < .26) + tejido(i, j, 130, 120) * .4)
    return dict(ojo=(-.3, -1.6, .30))
ACC = dict(banda=banda, orejera=orejera, panuelo=panuelo, gorro=gorro, visera=visera, mascara=mascara, gafas=gafas, laurel=laurel, sensor=sensor, munequeras=munequeras, pulseras=pulseras, vendas=vendas, mangas=mangas, coderas=coderas, bufanda=bufanda, aros=aros, rombos=rombos, espinilleras=espinilleras, calentadores=calentadores, muslera=muslera, camiseta=camiseta, licra=licra, deportivas=deportivas)
if __name__ == '__main__': lee_pesos(); corre(ACC)
