"""Diez guayos de velocidad: horma baja y afilada, placa fina con tacos de hoja, cuello de punto y cordones finos (o ninguno).
   A diferencia de los de equipo.py, el dibujo se pinta en milímetros reales sobre el costado (largo, alto y lado), así ninguna franja se deforma.
   python blender/tienda/guayos_pro.py [vertice vapor obsidiana coral turbo atlas cromo pixel fenix citrico]"""
from comun import *
import bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from scipy.interpolate import PchipInterpolator, RegularGridInterpolator
from scipy.ndimage import gaussian_filter
import equipo as Eq, balones as Bal
G = Eq.G; W, HH = 1024, 512
L0, LL = -.076, .300          # talón y largo, medidos desde el tobillo
_c = lambda *p: PchipInterpolator([q[0] for q in p], [q[1] / 1000 for q in p])
# horma en mm según el largo (0 talón, 1 punta): borde medial, borde lateral, base de la placa, lomo del empeine y altura del cuello
MED = _c((0, 3), (.05, -20), (.12, -27), (.25, -27), (.40, -26), (.54, -33), (.66, -42), (.75, -44.5), (.84, -43), (.91, -40.5), (.95, -37), (.975, -32.5), (.99, -27), (1, -19))
LAT = _c((0, 5), (.05, 25), (.12, 33), (.25, 35), (.40, 37), (.54, 45), (.66, 48.5), (.75, 45), (.84, 36), (.91, 24.5), (.95, 14.5), (.975, 5), (.99, -4), (1, -17))
BASE = _c((0, 16), (.08, 14), (.22, 14.5), (.40, 19), (.56, 15.5), (.70, 13.5), (.82, 15), (.92, 18.5), (1, 22.5))
LOMO = _c((0, 80), (.30, 112), (.42, 108), (.48, 97), (.56, 80), (.64, 66), (.72, 55), (.80, 46.5), (.88, 41.5), (.94, 38.5), (.975, 34.5), (1, 28))
CUELLO = _c((0, 88), (.04, 87), (.10, 77), (.20, 66), (.28, 67), (.36, 82), (.42, 101), (1, 101))
NS, NU, PL = 42, 13, .0052
VH = np.r_[0, .035, .075, .105, .112, .128, np.linspace(.134, .5, NU)]          # reparto de la textura en medio contorno: suela, canto y empeine
ANILLO = np.r_[VH, 1 - VH[-2:0:-1]]; NR = len(ANILLO); ALTO = .80          # la franja de arriba de la textura guarda cuello, cordones, tacos y forro
Z_ = {'cordon': (.60, .88), 'taco': (.70, .88), 'filo': (.80, .88), 'forro': (.92, .88), 'r1': (.60, .974), 'r2': (.73, .974), 'r3': (.88, .974)}
def estaciones():
    """más cortes en la punta, el talón y la boca del guayo"""
    t = np.linspace(0, 1, 400); d = 1 + 2.4 * np.exp(-(t / .06) ** 2) + 2.6 * np.exp(-((t - 1) / .06) ** 2) + 1.1 * np.exp(-((t - .38) / .10) ** 2); c = np.r_[0, np.cumsum((d[1:] + d[:-1]) / 2)]; return np.interp(np.linspace(0, 1, NS), c / c[-1], t)
def medio(u, lado):
    """media sección en metros: (largo, ancho, alto, forro)"""
    m, q, zb, zt, zr = (float(f(u)) for f in (MED, LAT, BASE, LOMO, CUELLO)); c, hw = (m + q) / 2, (q - m) / 2; l = L0 + LL * u; P = [(l, c + lado * hw * k, zb + .0012 * (1 - k), 0) for k in (0, .4, .78, .96)] + [(l, c + lado * (hw + .0008), zb + .0010, 0), (l, c + lado * (hw + .0010), zb + PL, 0)]; z0 = zb + PL
    boca = 1 - float(ss(.33, .47, np.float64(u))); cima = c * .55 - .002 * (1 - boca); cap = min(1, u / .10); cap = math.sqrt(max(0, 1 - (1 - cap) ** 2)); nf = NU - 4; ct = .006
    for i in range(NU):
        t = i / (NU - 1); f = t * math.pi / 2; pl = 1.0 - .25 * float(ss(.55, .85, np.float64(u))); x1 = c + lado * hw * math.cos(f) ** pl * .985; k = math.sin(f) ** (1.05 if u > .7 else 1.12); x1 = x1 + (cima - c) * k; z1 = z0 + (zt - z0) * k          # empeine cerrado
        if i < nf: g = i / (nf - 1); z2 = z0 + (zr - z0) * g; an = np.interp(z2 * 1000, [14, 32, 50, 66, 80, 100], [.985, 1.03, 1.0, .985, 1.0, 1.02]); w0 = hw * an; w1 = max(hw, .036 * cap) * an; w = w0 + (w1 - w0) * g; x2 = c + (ct - c) * g * .5 + lado * w; fo = 0          # pared hasta el cuello
        else: j = i - nf; w = max(hw, .036 * cap); x2 = c + (ct - c) * .5 + lado * w * (.94, .86, .80, 0)[j]; z2 = zr + (.0012, -.004, -.016, -.022)[j]; fo = 1 if j else .4
        P.append((l + (.0045 * fo * (1 - ss(0, .12, np.float64(u))) if boca > .5 else 0), x1 + (x2 - x1) * boca, z1 + (z2 - z1) * boca, fo * (boca > .5)))
    o = []
    for l_, x, z, fo in P: h = float(1 - ss(0, .22, np.float64(u))); o.append((l_ + h * (.0065 * math.exp(-((z - .070) / .020) ** 2) - .0025 * math.exp(-((z - .034) / .016) ** 2) + .004 * float(ss(.030, .014, np.float64(z)))), x, z, fo))          # talón anatómico
    return o
def horma(): U = estaciones(); return U, np.array([(lambda a, b: a + b[-2:0:-1])(medio(u, 1), medio(u, -1)) for u in U])          # [corte, punto, (largo, ancho, alto, forro)]
HOJAS = ((.075, -14, -.30, 1), (.075, 19, .30, 1), (.205, -17, .30, 1), (.205, 25, -.30, 1), (.585, -26, .45, .95), (.580, 37, -.45, .95), (.690, -33, .30, 1), (.690, 36, -.30, 1), (.655, 4, 0, .8), (.800, -32, .15, .95), (.800, 23, -.35, .95), (.885, -20, 0, .85))
SEIS = ((.090, -14, 0, 1), (.090, 20, 0, 1), (.590, -24, 0, 1), (.590, 34, 0, 1), (.780, -30, 0, .95), (.770, 26, 0, .95))
# huella: (largo, ancho en mm, giro, tamaño) · taco: (estirado, estrechado, lados, radio de la punta, radio de la base)
HUELLA = dict(hoja=HOJAS, seis=SEIS, triangulo=HOJAS, hexa=((.080, -15, 0, 1), (.080, 20, 0, 1), (.215, -18, 0, .9), (.215, 26, 0, .9), (.575, -24, 0, 1), (.575, 35, 0, 1), (.690, -32, 0, 1), (.690, 35, 0, 1), (.800, -30, 0, .95), (.800, 20, 0, .95)),
              cancha=tuple((u, x + (4 if i % 2 else -4), 0, 1) for i, u in enumerate((.055, .115, .175, .235, .54, .60, .66, .72, .78, .84, .90)) for x in ((-14, 3, 20) if u < .3 else (-28, -9, 10, 29) if u < .75 else (-29, -11, 8))))
TACO = dict(hoja=(1.55, .58, 8, .0050, .0092), seis=(1, 1, 12, .0052, .0098), triangulo=(1.25, .92, 3, .0062, .0112), hexa=(1.05, 1.05, 6, .0058, .0096), cancha=(1, 1, 6, .0034, .0050))
def bota(H, J, s, E):
    a, b = np.array(J[f'foot_{s}']), np.array(J[f'ball_{s}']); ax = b - a; ax[2] = 0; ax /= np.linalg.norm(ax); sd = np.array([-ax[1], ax[0], 0]); mi = 1 if s == 'l' else -1; ankle = a[2]; gi = {n: i for i, n in enumerate(H.names)}; lb = float(np.dot(b - a, ax)); smooth = lambda p, q, x: float(ss(p, q, np.float64(x)))
    U, S = horma(); bm = bmesh.new(); dl = bm.verts.layers.deform.new(); ul = bm.loops.layers.uv.new('UV')
    def en(l, x, z): p = a + ax * l + sd * x * mi; return Vector((p[0], p[1], z))
    def pesos(v, l, z): bw = smooth(lb - .02, lb + .03, l); cw = max(.55 * smooth(ankle - .01, ankle + .05, z), smooth(ankle + .04, ankle + .09, z)); v[dl][gi[f'ball_{s}']] = bw * (1 - cw); v[dl][gi[f'foot_{s}']] = (1 - bw) * (1 - cw); v[dl][gi[f'calf_{s}']] = cw
    R_ = []
    for k in range(NS):
        r_ = []
        for l, x, z, _ in S[k]: v = bm.verts.new(en(l, x, z)); pesos(v, l, z); r_.append(v)
        R_.append(r_)
    uv = lambda k, r: (.004 + .992 * U[k], ALTO * (.004 + .992 * (ANILLO[r] if r < NR else 1)))
    for k in range(NS - 1):
        for r in range(NR):
            f = bm.faces.new([R_[k][r], R_[k][(r + 1) % NR], R_[k + 1][(r + 1) % NR], R_[k + 1][r]])
            for c, (i, j) in zip(f.loops, ((k, r), (k, r + 1), (k + 1, r + 1), (k + 1, r))): c[ul].uv = uv(i, j)
    for f, k in ((bm.faces.new(R_[0][::-1]), 0), (bm.faces.new(R_[-1]), NS - 1)):
        for c in f.loops: c[ul].uv = uv(k, 4)
    for r in (4, 5, NR - 4, NR - 5):          # canto vivo de la placa
        for k in range(NS - 1): e = bm.edges.get((R_[k][r], R_[k + 1][r])); e.smooth = False
    casco = [v for q in R_ for v in q]; bm.normal_update(); bm.faces.ensure_lookup_table(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bvh = BVHTree.FromBMesh(bm); kd = KDTree(len(casco)); src = [dict(v[dl].items()) for v in casco]
    for i, v in enumerate(casco): kd.insert(v.co, i)
    kd.balance()
    def pinta(vs, q, hueso=None):
        for v in vs:
            if hueso: v[dl][gi[hueso]] = 1
            for c in v.link_loops: c[ul].uv = q
    # cuello de punto: ajustado al tobillo, con el borde doblado hacia dentro
    N, top = 20, E.get('cana', .112); an = None; gr = .0035 if E.get('acolchado') else 0
    an2 = float(top > .125); an_ = 0; aro_ = lambda rx, ry, k: (rx + (.0100 + .0 * rx) * an2 * k, ry + .0135 * an2 * k)          # caña alta: envuelve la media del uniforme
    for j, (z, rx, ry, dz) in enumerate(((.052, .0325, .0540, .0), (.080, *aro_(.0350, .0570, 1.05), .7 if an2 else .3), (top - gr, *aro_(.0335 + gr, .0475 + gr, 1), 1), (top + .0012, *aro_(.0310, .0450, 1), 1), (top - .014, *aro_(.0295, .0435, 1), 1), (.066, .0290, .0460, 0))):
        q = []
        for r in range(N): t = 2 * math.pi * r / N; l = -.0105 + (.0045 + .0030 * an2) * dz + ry * math.cos(t); x = .0060 - .0035 * an2 * dz + rx * math.sin(t); zz = z + dz * (.006 * math.cos(t) + .004 * math.cos(2 * t)); v = bm.verts.new(en(l, x, zz)); pesos(v, l, zz); q.append(v)
        if an:
            for r in range(N):
                f = bm.faces.new([an[r], an[(r + 1) % N], q[(r + 1) % N], q[r]])
                for c, (jj, rr) in zip(f.loops, ((j - 1, r), (j - 1, r + 1), (j, r + 1), (j, r))): c[ul].uv = (.01 + .48 * rr / N, (.83, .92, .975, .985)[min(jj, 3)]) if j < 4 else Z_['forro']
        an = q
    pinta([], None); f = bm.faces.new(an)
    for c in f.loops: c[ul].uv = Z_['forro']
    # tacos de hoja: dos pares en el talón y ocho delante, orientados para frenar y girar
    for u, x, g, k in HUELLA[E.get('tacos', 'hoja')]:
        l = L0 + LL * u; zb = float(BASE(u)) + .0016; h = f'ball_{s}' if u > .55 else f'foot_{s}'; tp, (sx, sy, seg, r1, r2) = E.get('tacos', 'hoja'), TACO[E.get('tacos', 'hoja')]; p = en(l, x / 1000, zb / 2); M_ = Matrix.Translation(p) @ Matrix.Rotation(math.atan2(ax[1], ax[0]) + g * mi, 4, 'Z') @ Matrix.Diagonal((sx * k, sy * k, 1, 1))
        v = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=zb, matrix=M_)['verts']; pinta(v, Z_['taco'], h)
        for w in v:
            if w.co.z < zb * .5:
                for c in w.link_loops: c[ul].uv = Z_['filo']
    def sobre(l, x, h):
        p = en(l, x, .2); r = bvh.ray_cast(p, Vector((0, 0, -1)), .3); return r[0] + r[1] * h * (1 if r[1].z > 0 else -1) if r[0] else en(l, x, .05)
    def tubo(P, r, nr=5, pl=.6):
        ant = None; T = []
        for j, p in enumerate(P):
            d = (P[min(j + 1, len(P) - 1)] - P[max(j - 1, 0)]).normalized(); q = d.cross(Vector((0, 0, 1))).normalized(); w = q.cross(d); an_ = [bm.verts.new(p + q * math.cos(t) * r + w * math.sin(t) * r * pl) for t in np.linspace(0, 2 * math.pi, nr + 1)[:-1]]; i = kd.find(p)[1]
            for v in an_:
                for g, x in src[i].items(): v[dl][g] = x
            T += an_
            if ant: [bm.faces.new([ant[t], ant[(t + 1) % nr], an_[(t + 1) % nr], an_[t]]) for t in range(nr)]
            ant = an_
        pinta(T, Z_['cordon'])
    n = E.get('cordon', 0)
    for i in range(n):          # cordones planos y finos, en paralelo y muy pegados al empeine
        u = .475 + .165 * i / (n - 1); l = L0 + LL * u; cx = float(MED(u) + LAT(u)) / 2 * .55 - .002; tubo([sobre(l + .003 * q, cx + .0155 * q, .0008 + .0006 * (1 - q * q)) for q in np.linspace(-1, 1, 5)], .0027, 5, .42)
    if n and not E.get('sinlazo'):
        u = .475; l = L0 + LL * u; c0 = sobre(l, float(MED(u) + LAT(u)) / 2 * .55 - .002, .003)
        for g in (-1, 1): tubo([c0 + Vector(ax * (.008 * math.sin(t)) + sd * g * .0125 * (1 - math.cos(t)) + np.array((0, 0, -.0075 * math.sin(t / 2) ** 2))) for t in np.linspace(0, 2 * math.pi * .94, 8)], .0014, 4)
    # piezas de goma o cuero sobre la capellada. cada una es una banda: puntos (mm desde el talón, vuelta) con vuelta -1 = suela por fuera, 0 = empeine y 1 = suela por dentro
    piel_ = RegularGridInterpolator((U, np.r_[ANILLO, 1]), np.concatenate([S, S[:, :1]], 1)[..., :3])
    def banda(P, an, al, color, puntas=True, sub=5):
        P = np.array(P, float); t = np.r_[0, np.cumsum(np.hypot(np.diff(P[:, 0]) / 50, np.diff(P[:, 1])))]; m = (len(P) - 1) * sub + 1 if len(P) > 2 else 6; T = np.linspace(0, t[-1], m); I = PchipInterpolator(t, P)(T); an = np.interp(T, np.linspace(0, t[-1], len(np.atleast_1d(an))), np.atleast_1d(an)) / 1000; al = np.interp(T, np.linspace(0, t[-1], len(np.atleast_1d(al))), np.atleast_1d(al)) / 1000; F = []
        for x, w in I: q = bvh.find_nearest(en(*piel_((np.clip(x / (LL * 1000), 0, 1), .5 + .366 * np.clip(w, -1, 1)))[:3])); F.append((q[0], q[1]))
        ant = None; vs = []
        for i, (p, n_) in enumerate(F):
            d = (F[min(i + 1, m - 1)][0] - F[max(i - 1, 0)][0]).normalized(); sd_ = n_.cross(d).normalized(); fila = []; pt_ = .35 if puntas and i in (0, m - 1) else 1
            for k, h_ in ((-1, -.35), (-.98, .6), (-.72, 1), (0, 1.12), (.72, 1), (.98, .6), (1, -.35)):
                q = bvh.find_nearest(p + sd_ * k * an[i] * pt_ / 2); v = bm.verts.new(q[0] + q[1] * (al[i] * h_ * pt_ if h_ > 0 else -.0006)); j = kd.find(q[0])[1]
                for g, x in src[j].items(): v[dl][g] = x
                fila.append(v)
            vs += fila
            if ant: [bm.faces.new([ant[k], ant[k + 1], fila[k + 1], fila[k]]) for k in range(6)]
            else: bm.faces.new(fila)
            ant = fila
        bm.faces.new(ant[::-1]); pinta(vs, Z_[color])
    for b_ in E.get('piezas', ()): banda(*b_)
    for f in bm.faces: f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return G.finish(bm, f'bota_{s}', bpy.data.materials['botas'], H)

# ---------- pintura ----------
class Lienzo:
    """x: mm desde el talón · z: mm desde el suelo · y: ancho en mm · lat: costado de fuera · u, v: textura"""
    def __init__(s, E):
        Uu, Vv = np.meshgrid((np.arange(W) + .5) / W, 1 - (np.arange(HH) + .5) / HH); s.u = np.clip((Uu - .004) / .992, 0, 1); t = Vv / ALTO; s.casco = t <= 1; s.v = np.clip((t - .004) / .992, 0, 1); U, S = horma(); S = np.concatenate([S, S[:, :1]], 1); q = np.stack([s.u, s.v], -1); f = lambda i: RegularGridInterpolator((U, np.r_[ANILLO, 1]), S[..., i])(q).astype(np.float32) * (1000 if i < 3 else 1)
        s.x, s.y, s.z, s.forro = f(0) - L0 * 1000, f(1), f(2), f(3); s.e = .5 - np.abs(s.v - .5); s.lat = s.v < .5; s.suela = s.casco & (s.e < .1335); s.placa = s.casco & (s.e < .108); s.emp = s.casco & (s.e >= .1335) & (s.forro < .5); s.Uu, s.Vv = Uu, Vv
        s.cu = CUELLO(s.u) * 1000; s.eje = (MED(s.u) + LAT(s.u)) / 2 * 550 - 2; s.lomo = np.abs(s.y - s.eje); s.C = np.zeros((HH, W, 3), np.float32); s.M = np.zeros((HH, W, 3), np.float32); s.h = np.zeros((HH, W), np.float32); s.E = E; s.P = np.stack([s.x, s.y, s.z], -1) / 1000.; s.alto = s.z - BASE(s.u) * 1000 - PL * 1000
        gx = np.maximum(np.abs(np.gradient(s.x, axis=1)), .2); gz = np.hypot(np.gradient(s.z, axis=0), np.gradient(s.y, axis=0)); s.px = np.maximum(gx, np.minimum(gz, .9))          # mm por punto, para bordes sin dientes
    def pon(s, m, q, k=1.): m = np.where(s.emp, m, 0); s.C[:] = mezcla(s.C, m, rgb(q[0]), k); s.M[:] = mezcla(s.M, m, q[1:], k)
    def pinta(s, m, q, k=1.): s.C[:] = mezcla(s.C, m, rgb(q[0]), k); s.M[:] = mezcla(s.M, m, q[1:], k)
    def b(s, d): return np.clip(.5 - d / (1.6 * s.px), 0, 1)          # borde nítido de una distancia en mm (negativa = dentro)
    def surco(s, d, w=.8, k=1.3): g = np.exp(-(d / w) ** 2) * s.emp; s.h -= g * k; s.C *= (1 - .35 * g)[..., None]
    def poli(s, P, lado=0):
        """distancia con signo a un polígono dibujado sobre el costado (x, z)"""
        P = np.array(P, float); d = np.full(s.x.shape, 1e9, np.float32); si = np.zeros(s.x.shape, bool)
        for p, q in zip(P, np.roll(P, -1, 0)):
            e = q - p; wx, wz = s.x - p[0], s.z - p[1]; t = np.clip((wx * e[0] + wz * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(wx - e[0] * t, wz - e[1] * t)); c = (p[1] > s.z) != (q[1] > s.z); si ^= c & (s.x < (q[0] - p[0]) * (s.z - p[1]) / (q[1] - p[1] + 1e-9) + p[0])
        d = np.where(si, -d, d); return d if not lado else np.where(s.lat == (lado > 0), d, 9.)
def q(c, r=.4, m=0, l=0): return (c, r, m, l)
def vertice(c):          # dos galones finos que salen de la suela y se clavan en los cordones apuntando hacia delante
    A = q('#1746e0', .25), q('#ff2d3f', .25)
    for i, (x0, an, k) in enumerate(((104, 15, 0), (130, 9, 1))): c.pon(c.b(c.poli([(x0 - 34, 14), (x0 - 34 + an * 1.5, 14), (x0 + 38 + an * .4, 60), (x0 + 6, 104), (x0 - 6, 104), (x0 + 24, 60)])), A[k])
    c.pon(c.b(c.poli([(-9, 10), (40, 10), (22, 50), (-9, 74)])), A[0]); c.pon(c.b(np.abs(c.x - 262 - c.alto * .7) - 2.2), A[1])
def vapor(c):          # estelas inclinadas que se afinan hacia la punta y talón de otro color
    d = c.x + c.z * 1.5; t = d / 15.5; f = np.abs(t - np.round(t)) * 15.5; gr = np.interp(c.x, [60, 130, 235, 300], [3.4, 2.5, .9, 0]); c.pon(c.b((f - gr) * .55) * (c.x > 55), q('#0b2a6b', .3)); d2 = np.abs(t + .5 - np.round(t + .5)) * 15.5; c.pon(c.b((d2 - gr * .28) * .55) * (c.x > 90), q('#ffffff', .3)); tl = c.x + (c.z - 40) * .55 - 62; c.pon(c.b(tl), q('#ff2f86', .24)); c.pon(c.b(np.abs(tl - 4) - 1.4), q('#ffffff', .3)); c.surco(tl, .9)
def obsidiana(c):          # lascas de cristal volcánico: cada cara con su gris y su brillo
    P = np.random.default_rng(12).uniform((0, -80, 0), (300, 80, 100), (150, 3)) / 1000; from scipy.spatial import cKDTree
    d, i = cKDTree(P * (.72, 1, 1)).query(c.P * (.72, 1, 1), 2); g = np.array([.0, .22, .55, 1.])[(i[..., 0] * 7) % 4]; on = c.x > 40; e = (d[..., 1] - d[..., 0]) * 1000; col = rgb('#17181d') + (rgb('#7d8490') - rgb('#17181d')) * g[..., None]; m = (on & c.emp)[..., None]; c.C[:] = np.where(m, col, c.C); c.M[..., 0] = np.where(m[..., 0], .10 + .22 * (1 - g), c.M[..., 0]); c.M[..., 1] = np.where(m[..., 0], .25 + .45 * g, c.M[..., 1]); c.pon(ss(1.5, .6, e) * on, q('#050507', .5)); c.h -= ss(2.2, 0, e) * on * 1.2; c.surco(c.x - 40, 1.)
def coral(c):          # bloques grandes en coral y crema, con un filete entre ellos
    a = q('#ff6a5c', .34), q('#f0463f', .30), q('#ffb3a1', .4)
    for P, k in (([(-9, 8), (92, 8), (58, 110), (-9, 110)], 0), ([(120, 8), (196, 8), (150, 110), (92, 110)], 1), ([(226, 8), (320, 8), (320, 60), (206, 60)], 0), ([(92, 8), (120, 8), (75, 110), (58, 110)], 2)): d = c.poli(P); c.pon(c.b(d), a[k]); c.surco(d, .9, 1.)
def turbo(c):          # bandas que recorren todo el largo y se juntan en la punta
    k = c.alto / np.maximum(LOMO(c.u) * 1000 - BASE(c.u) * 1000 - 5, 6); k = np.where(c.x < 115, c.alto / np.interp(c.x, [0, 60, 115], [64, 58, 84]), k); on = np.interp(c.x, [0, 300], [0, .10])
    for a, b, h in ((.10, .24, '#ff4a12'), (.30, .41, '#ff9a12'), (.47, .55, '#ffe23a'), (.61, .65, '#ffffff')): w = np.interp(c.x, [0, 70, 290], [.25, 1, .75]); m = (a + b) / 2 + on; c.pon(c.b((np.abs(k - m) - (b - a) / 2 * w) * np.maximum(c.px * 0 + 45, 1) * .8), q(h, .28, 0, .12))
def curvas(c, f, n): t = f * n; g = np.hypot(np.gradient(t, axis=1) / np.maximum(np.abs(np.gradient(c.x, axis=1)), .25), np.gradient(t, axis=0) / np.maximum(np.hypot(np.gradient(c.z, axis=0), np.gradient(c.y, axis=0)), .25)); return np.abs(t - np.round(t)) / np.maximum(g, 1e-4), np.round(t)          # distancia en mm a la curva de nivel
def atlas(c):          # curvas de nivel
    f = Bal.fbm3(c.P * (15, 19, 19) + 3, 2, 21); d, k = curvas(c, f, 15); c.C[:] = np.where(c.emp[..., None], rgb('#0c3b2a') + (rgb('#1f7a50') - rgb('#0c3b2a')) * ss(.35, .72, f)[..., None], c.C); gr = np.where(k % 4 == 0, 1.25, .60); c.pon(c.b(d - gr), q('#7dffb0', .35, 0, .10)); c.h += c.b(d - gr) * .8 * c.emp
def cromo(c):          # chapas de metal: espejo, cepillado y acero oscuro, con junta azul entre ellas
    L = [([(-9, 8), (58, 8), (40, 110), (-9, 110)], .30, '#5d6673'), ([(62, 8), (142, 8), (106, 110), (44, 110)], .12, '#eef2f7'), ([(146, 8), (170, 8), (133, 110), (110, 110)], .30, '#5d6673'), ([(174, 8), (240, 8), (204, 80), (147, 80)], .14, '#eef2f7'), ([(244, 8), (320, 8), (320, 60), (218, 60)], .32, '#99a3b0')]; n = gaussian_filter(np.random.default_rng(3).random((HH, W)), (.6, 14))
    c.pon(np.ones(c.x.shape), q('#1557ff', .25, .2))
    for P, r, h in L: d = c.poli(P); m = c.b(d); c.pon(m, q(h, r, .92)); c.h += m * 1.1 * c.emp; c.C *= (1 + m * (r > .2) * (n - .5) * 1.6 * c.emp)[..., None]
def pixel(c):          # cuadros que se sueltan del talón
    s = 9.6; i, j, k = np.floor(c.x / s), np.floor((c.z - 14) / s), c.lat * 57; r = np.abs(np.sin(i * 127.1 + j * 311.7 + k) * 43758.5453) % 1; r2 = np.abs(np.sin(i * 269.5 + j * 183.3 + k) * 24634.6345) % 1; p = np.interp(i * s, [0, 45, 215], [1.3, 1.02, 0]); on = (r < p) & (c.lomo > 14); cols = ['#5b2bff', '#16d5ff', '#ff3fa8', '#1b1140']
    for t, h in enumerate(cols): m = on & (np.floor(r2 * 5.5).clip(0, 4) % 4 == t); c.pon(m.astype(np.float32), q(h, .28, 0, .08 if t in (1, 2) else 0)); 
    bx = np.minimum(c.x % s, s - c.x % s); bz = np.minimum((c.z - 14) % s, s - (c.z - 14) % s); c.h += on * ss(0, 1.2, np.minimum(bx, bz)) * 1.3 * c.emp
def fenix(c):          # plumas angulares que nacen en la puntera y se abren hacia el talón
    for i, (x, z, l, an, h) in enumerate(((214, 16, 150, .30, '#8f0a16'), (222, 16, 128, .46, '#ff7a12'), (228, 15, 100, .66, '#ffc12a'), (178, 12, 150, .12, '#ff7a12'), (150, 11, 120, .02, '#ffc12a'))): dx, dz = -math.cos(an), math.sin(an); n = (-dz, dx); w = (15, 12, 9, 8, 5)[i]; T = lambda t, o: (x + dx * l * t + n[0] * o, z + dz * l * t + n[1] * o); c.pon(c.b(c.poli([T(0, 0), T(.55, -w), T(1, -w * .1), T(.80, w * .1), T(.90, w * .55), T(.62, w * .35), T(.30, w * .4)])), q(h, .24, 0, .10 if i in (1, 2, 4) else 0))
def citrico(c):          # trama de puntos que crece hacia el talón negro
    s = 7.4; a = (c.x + c.z) / s / 1.0; b = (c.x - c.z) / s; f = np.hypot(a - np.round(a), b - np.round(b)); r = np.interp(c.x, [30, 70, 190, 250], [.80, .56, .16, 0]); m = np.clip(.5 - (f - r) * s / 2 / (1.3 * c.px), 0, 1); c.pon(m * (c.lomo > 13), q('#10131a', .3)); c.pon(c.b(c.poli([(182, 10), (196, 10), (228, 48), (216, 48)])), q('#ff3b6b', .28)); c.pon(c.b(c.poli([(202, 10), (209, 10), (239, 46), (232, 46)])), q('#10131a', .28))
P_ = lambda f, piel, suela, vivo, punto, hilo='#ffffff', forro='#17181d', filo=None, **k: dict(f=f, piel=piel, suela=suela, vivo=vivo, punto=punto, hilo=hilo, forro=forro, filo=filo or vivo[0], **k)
GUAYOS = dict(
 vertice=P_(vertice, q('#f6f8fc', .26), q('#ff2d3f', .22), q('#1746e0', .3), '#1746e0', '#ffffff', filo='#ffffff', cordon=5),
 vapor=P_(vapor, q('#19d3d6', .24), q('#ff2f86', .22), q('#ffffff', .3), '#0b2a6b', filo='#0b2a6b', cana=.118),
 obsidiana=P_(obsidiana, q('#15161b', .16), q('#8b93a1', .2, .7), q('#5c6472', .3, .5), '#101115', '#3b4049', filo='#d5dae2', cana=.116),
 coral=P_(coral, q('#fff1dd', .36), q('#ff6a5c', .26), q('#fff1dd', .3), '#fff1dd', '#ff6a5c', '#7a2a26', '#fff1dd', cordon=5),
 turbo=P_(turbo, q('#101a4a', .24), q('#ffe23a', .22), q('#ff4a12', .3), '#101a4a', '#ffe23a', filo='#ff4a12', cana=.114),
 atlas=P_(atlas, q('#0f4a34', .36), q('#7dffb0', .26), q('#7dffb0', .3), '#0a2f22', '#d9ffe6', '#062016', '#0f4a34', cordon=5),
 cromo=P_(cromo, q('#8e97a4', .22, .9), q('#1557ff', .2, .1), q('#1557ff', .25), '#23262d', '#1557ff', filo='#cfd5de', cordon=5),
 pixel=P_(pixel, q('#f3f1fb', .30), q('#5b2bff', .24), q('#16d5ff', .3, 0, .1), '#1b1140', '#16d5ff', '#1b1140', '#ff3fa8', cana=.116),
 fenix=P_(fenix, q('#e3141f', .24), q('#ffc12a', .2, .3), q('#ffc12a', .25), '#8f0a16', '#ffc12a', '#3d0509', '#e3141f', cordon=5),
 citrico=P_(citrico, q('#c8ff1f', .28), q('#10131a', .26), q('#ff3b6b', .3), '#10131a', '#10131a', filo='#c8ff1f', cana=.114))
def pinta(n, E):
    c = Lienzo(E); c.pinta(np.ones(c.x.shape), E['piel']); E['f'](c); fino = Bal.fbm3(c.P * 260, 2, 4); c.h += c.emp * (fino - .5) * .22
    # piel técnica: nervios finos de golpeo en la zona de contacto y línea de la talonera
    ner = (c.x > 175) & (c.x < 285) & (c.lomo > 12) & ~c.suela; c.h += ner * (.5 + .5 * np.cos((c.x + c.z * .8) * 2 * math.pi / 5.2)) * .42 * ss(175, 190, c.x) * ss(285, 265, c.x)
    if E.get('cordon'):          # lengüeta hundida y ojales
        lg = ss(12.5, 11.7, c.lomo) * (c.u > .445) * (c.u < .665); c.pon(lg, q(E['punto'], .8)); c.surco(np.where((c.u > .44) & (c.u < .67), c.lomo - 12.4, 9), .7, 1.6); n_ = E['cordon']; x0, dx = .475 * LL * 1000, .165 * LL * 1000 / (n_ - 1); oj = np.hypot((c.x - x0 + dx / 2) % dx - dx / 2, c.lomo - 15.5); c.pon(ss(2.3, 1.7, oj) * (c.u > .455) * (c.u < .66), E['vivo'])
    else:          # sin cordones: empeine de punto con nervaduras
        lg = ss(17, 12, c.lomo) * ss(.66, .58, c.u) * (c.u > .40); c.h += lg * np.cos(c.x * 2 * math.pi / 3.4) * .9; c.C *= (1 - .12 * lg * (np.cos(c.x * 2 * math.pi / 3.4) < 0) * c.emp)[..., None]
    c.pon(c.b(c.cu - c.z - 2.6) * (c.u < .42), E['vivo']); c.surco(np.where(c.u < .42, c.cu - c.z - 3.4, 9), .6)          # ribete del cuello
    fo = c.casco & (c.forro >= .5); c.pinta(fo, q(E['forro'], .85))
    # placa: nervadura en V, brillo de resina y canto de color
    s = c.suela; c.pinta(s, E['suela']); nv = np.abs((np.abs(c.y - 3) * .8 + c.x) % 16 - 8); c.h += (c.placa & (c.u > .10)) * ss(3.4, 2.2, nv) * 1.6; c.C *= np.where(c.placa, .74 + .26 * ss(3.4, 2.2, nv), 1.)[..., None]; ce = c.placa & (np.abs(c.y - 3) < 7) & (c.u > .26) & (c.u < .62); c.pinta(ce, q(E['filo'], .3))
    # franja de piezas: cuello de punto, cordones, tacos y forro
    fr = ~c.casco; U, V = c.Uu, c.Vv; k = fr & (U < .5); pu = np.sin(U * 2 * math.pi * 150) * .5 + .5; c.pinta(k, q(E['punto'], .92)); c.C *= np.where(k, .86 + .22 * pu, 1.)[..., None]; c.h += k * pu * 1.3; c.pinta(k & (V > .955), E['vivo'])
    for a, b_, t in ((.55, .65, q(E['hilo'], .7)), (.65, .75, E['suela']), (.75, .86, q(E['filo'], .25)), (.86, 1, q(E['forro'], .9))): c.pinta(fr & (U >= a) & (U < b_), t)
    for i, k in enumerate(('r1', 'r2', 'r3')):          # muestras de color de las piezas en relieve
        if k in E: a, b_ = ((.5, .665), (.665, .80), (.80, 1))[i]; m = fr & (U >= a) & (U < b_) & (V > .945); c.pinta(m, E[k]); c.h *= ~m
    mapas('bota_' + n, c.C, normal(gaussian_filter(c.h, .55), 1.), c.M[..., 0], c.M[..., 1], c.M[..., 2])
def hace(n):
    E = GUAYOS[n]; pinta(n, E); rig, H, J = Eq.esqueleto(); bpy.data.materials.new('botas'); L = [bota(H, J, s, E) for s in 'lr']
    for o in L: Eq.blanco(o)
    Eq.sombra(L); Eq.cierra(rig, L, 'botas', 'bota_' + n, .34)
if __name__ == '__main__':
    for n in [n for n in GUAYOS if n in sys.argv[1:] or not sys.argv[1:]]: hace(n); Eq.foto_equipo('b_' + n)
