"""Trofeos del museo: uno para cada copa de la carrera, tres del modo Torneo y los cuatro premios individuales. Solo se exporta la foto.
    python blender/tienda/trofeos.py [nombre ...]      nombres: 0..19, t0..t2, mejor, atajadas, efectividad, revelacion"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
import bmesh
from mathutils import Vector
SAL = os.path.join(RAIZ, 'assets', 'museo'); BLT = os.path.join(BL, 'blend', 'museo'); os.makedirs(SAL, exist_ok=True); os.makedirs(BLT, exist_ok=True)
pi, sen, cos = math.pi, math.sin, math.cos

# ---------- materiales ----------
def mat(n, col, ru=.3, me=1., em=0.):
    if n in bpy.data.materials: return bpy.data.materials[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = tuple((x / 255) ** 2.2 for x in rgb(col)) + (1,)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = me; b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = em; return m
M = {'hojalata': ('#b9c0bd', .42), 'bronce': ('#c9824a', .3), 'cobre': ('#d9703f', .26), 'plata': ('#dfe6ec', .2), 'oro': ('#ffc23a', .2), 'oro2': ('#c98a10', .32), 'acero': ('#76838f', .34), 'mate': ('#8a5a2a', .45)}
def metal(n): return mat(n, *M[n])
NEGRO = lambda: mat('marmol', '#14231b', .22, 0.); AZUL = lambda: mat('azul', '#1565e8', .3, .35); BLANCO = lambda: mat('blanco', '#f4f7f5', .35, 0.); TINTA = lambda: mat('tinta', '#0c1511', .4, .1); MADERA = lambda: mat('madera', '#5a3419', .45, 0.)

# ---------- piezas ----------
def pon(me, n, m, suave=True):
    o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if suave:
        for p in me.polygons: p.use_smooth = True
    return o
def bisel(o, w=.012, s=3): b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = s; b.limit_method = 'ANGLE'; b.angle_limit = .7; o.modifiers.new('w', 'WEIGHTED_NORMAL'); return o
def torno(P, m, n=72, pos=(0, 0, 0), lados=None):
    """perfil [(radio, altura), ...] girado alrededor del eje. `lados`: pocos lados dan una pieza facetada"""
    n = lados or n; v, f = [], []
    for r, z in P: v += [(r * cos(2 * pi * (k + .5) / n), r * sen(2 * pi * (k + .5) / n), z) for k in range(n)]
    for i in range(len(P) - 1): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    f += [tuple(range(n))[::-1], tuple((len(P) - 1) * n + k for k in range(n))]; me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); me.update(); o = pon(me, 'torno', m, not lados); o.location = pos
    if lados: bisel(o, .008)
    else: e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .9
    return o
def curva(P, k=8):
    """suaviza un perfil de pocos puntos (Catmull-Rom)"""
    P = [np.array(p, float) for p in P]; Q = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]; o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for t in np.linspace(0, 1, k, endpoint=False): o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return o + [tuple(P[-1])]
def bola(r, m, pos=(0, 0, 0), esc=(1, 1, 1), rot=(0, 0, 0)):
    me = bpy.data.meshes.new('b'); b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=48, v_segments=28, radius=r); b.to_mesh(me); b.free(); o = pon(me, 'bola', m); o.location = pos; o.scale = esc; o.rotation_euler = rot; return o
def caja(x, y, z, m, pos=(0, 0, 0), rot=(0, 0, 0), w=.012):
    me = bpy.data.meshes.new('c'); b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(x, y, z), verts=b.verts); b.to_mesh(me); b.free(); o = pon(me, 'caja', m); o.location = pos; o.rotation_euler = rot; return bisel(o, w)
def placa(P, m, g=.05, pos=(0, 0, 0), rot=(0, 0, 0), w=.012, hueco=()):
    """silueta (x, z) con grosor y canto redondeado, de frente a la cámara"""
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = g / 2 - w; c.bevel_depth = w; c.bevel_resolution = 3; c.offset = -w
    for L in (P, *hueco):
        s = c.splines.new('POLY'); s.points.add(len(L) - 1); s.use_cyclic_u = True
        for q, (x, z) in zip(s.points, L): q.co = (x, z, 0, 1)
    c.materials.append(m); o = bpy.data.objects.new('placa', c); bpy.context.collection.objects.link(o); o.location = pos; o.rotation_euler = (pi / 2 + rot[0], rot[1], rot[2]); return o
def tubo(P, r, m, cierra=False, radios=None):
    c = bpy.data.curves.new('u', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = cierra
    for i, (q, p) in enumerate(zip(s.points, P)): q.co = (*p, 1); q.radius = radios[i] if radios else 1
    s.use_smooth = True; c.materials.append(m); o = bpy.data.objects.new('tubo', c); bpy.context.collection.objects.link(o); return o
def aro(R_, r, m, pos=(0, 0, 0), rot=(0, 0, 0), n=72): o = tubo([(R_ * cos(2 * pi * k / n), R_ * sen(2 * pi * k / n), 0) for k in range(n)], r, m, True); o.location = pos; o.rotation_euler = rot; return o
def base(m, r=.2, h=.13, lados=None, anillo=None):
    """peana de mármol o madera con una franja de metal. Devuelve la altura donde empieza el trofeo"""
    torno([(r, 0), (r, h * .72), (r * .93, h * .8), (r * .93, h)], m, lados=lados); 
    if anillo: torno([(r * 1.015, h * .26), (r * 1.015, h * .46)], anillo, lados=lados)
    return h
def asas(z0, z1, x0, sal, r, m, sube=.0):
    for s in (-1, 1): tubo(curva([(s * x0, 0, z0), (s * (x0 + sal * .8), 0, z0 + (z1 - z0) * .18 + sube), (s * (x0 + sal), 0, z0 + (z1 - z0) * .62 + sube), (s * (x0 + sal * .6), 0, z1 + sube), (s * x0, 0, z1 - .02)], 10), r, m)
def estrella(R_, r, n=5, g=pi / 2): return [((R_ if k % 2 == 0 else r) * cos(g + pi * k / n), (R_ if k % 2 == 0 else r) * sen(g + pi * k / n)) for k in range(2 * n)]
def balon(r, pos, m=None, q=None):
    """balón de fútbol: gajos marcados con surcos y pentágonos oscuros"""
    m = m or BLANCO(); q = q or TINTA(); bola(r, m, pos); f = (1 + 5 ** .5) / 2
    for v in [(0, a, b * f) for a in (-1, 1) for b in (-1, 1)] + [(a, b * f, 0) for a in (-1, 1) for b in (-1, 1)] + [(b * f, 0, a) for a in (-1, 1) for b in (-1, 1)]:
        d = Vector(v).normalized(); d.rotate(__import__('mathutils').Euler((.35, .2, .3))); me = bpy.data.meshes.new('g'); b = bmesh.new(); bmesh.ops.create_circle(b, cap_ends=True, segments=5, radius=r * .36); bmesh.ops.subdivide_edges(b, edges=b.edges, cuts=3, use_grid_fill=True); b.to_mesh(me); b.free()
        for w in me.vertices: p = d.to_track_quat('Z', 'Y') @ w.co + d * r * .93; w.co = p.normalized() * r * 1.006
        o = pon(me, 'gajo', q); o.location = pos

# ---------- copas de la carrera ----------
def c0():          # Copa de Hojalata: jarro abollado con remaches
    m = metal('hojalata'); z = base(MADERA(), .19, .11); torno([(.15, z), (.16, z + .02), (.165, z + .1), (.19, z + .5), (.21, z + .53), (.21, z + .56), (.185, z + .56), (.17, z + .5), (.14, z + .06), (.0, z + .05)], m); tubo(curva([(.18, 0, z + .44), (.33, 0, z + .43), (.34, 0, z + .24), (.17, 0, z + .13)], 10), .022, metal('acero'))
    for h in (.15, .42): aro(.172 + h * .055, .008, metal('acero'), (0, 0, z + h))
    placa(estrella(.085, .038), metal('mate'), .03, (0, -.185, z + .29), (-.06, 0, 0), .006)
def c1():          # Farol de Bronce
    m = metal('bronce'); z = base(NEGRO(), .19, .11, 6); torno([(.17, z), (.17, z + .03), (.13, z + .06)], m, lados=6); torno([(.105, z + .07), (.12, z + .46)], mat('llama', '#ffb038', .2, 0, 2.2), lados=6)
    for k in range(6): a = 2 * pi * (k + .5) / 6; tubo([(.125 * cos(a), .125 * sen(a), z + .05), (.145 * cos(a), .145 * sen(a), z + .47)], .014, m)
    torno([(.19, z + .46), (.19, z + .49), (.05, z + .62), (.035, z + .66)], m, lados=6); aro(.055, .014, m, (0, 0, z + .71), (pi / 2, 0, 0))
def c2():          # Hoja de Cobre
    m = metal('cobre'); z = base(MADERA(), .19, .12, None, metal('cobre')); L = [(0, .0), (.1, .06), (.19, .1), (.15, .16), (.27, .26), (.2, .3), (.25, .42), (.15, .43), (.12, .56), (.06, .54), (0, .68)]; placa(L + [(-x, y) for x, y in L[-2:0:-1]], m, .05, (0, 0, z + .08), w=.014)
    tubo(curva([(0, 0, z - .01), (.015, 0, z + .12), (0, -.03, z + .7)]), .014, metal('mate'))
    for h, x in ((.24, .15), (.36, .17), (.5, .1)):
        for s in (-1, 1): tubo([(0, -.032, z + h), (s * x * .96, -.03, z + h + .09)], .008, metal('mate'))
def c3():          # Silbato de Bronce
    m = metal('bronce'); z = base(NEGRO(), .2, .12, None, m); o = torno([(.0, -.1), (.17, -.1), (.185, -.085), (.185, .085), (.17, .1), (0, .1)], m); o.rotation_euler = (pi / 2, 0, 0); o.location = (-.06, 0, z + .3); caja(.3, .17, .1, m, (.16, 0, z + .435), w=.02); caja(.07, .175, .05, TINTA(), (.08, 0, z + .47), w=.004); bola(.055, metal('mate'), (-.06, -.09, z + .3)); aro(.09, .012, metal('mate'), (-.06, -.1, z + .3), (pi / 2, 0, 0)); aro(.05, .012, metal('acero'), (-.28, 0, z + .33), (pi / 2, 0, 0)); torno([(.05, z), (.04, z + .12)], m, pos=(-.06, 0, 0)); tubo(curva([(-.32, 0, z + .32), (-.36, -.05, z + .1), (-.2, -.2, .02), (.1, -.24, .02), (.26, -.12, .02)], 10), .011, AZUL())
def c4():          # Escudo de Plata
    m = metal('plata'); z = base(NEGRO(), .2, .12, None, m); L = curva([(0, .0), (.13, .1), (.21, .24), (.22, .42), (.215, .56)], 6); P = L + [(.11, .6), (0, .565), (-.11, .6)] + [(-x, y) for x, y in L[::-1][:-1]]
    placa(P, m, .07, (0, 0, z + .02), w=.018); placa([(x * .8, .075 + y * .8) for x, y in P], AZUL(), .03, (0, -.035, z + .01), w=.006); placa([(-.028, .1), (.028, .1), (.028, .52), (-.028, .52)], m, .04, (0, -.045, z + .02), w=.008); placa([(-.17, .32), (.17, .32), (.17, .376), (-.17, .376)], m, .046, (0, -.045, z + .02), w=.008)
def c5():          # Ancla de Plata
    m = metal('plata'); z = base(MADERA(), .2, .12, None, m); tubo([(0, 0, z + .1), (0, 0, z + .58)], .03, m); aro(.06, .019, m, (0, 0, z + .65), (pi / 2, 0, 0)); tubo([(-.15, 0, z + .49), (.15, 0, z + .49)], .02, m); bola(.03, m, (-.16, 0, z + .49)); bola(.03, m, (.16, 0, z + .49)); tubo(curva([(-.24, 0, z + .3), (-.17, 0, z + .14), (0, 0, z + .07), (.17, 0, z + .14), (.24, 0, z + .3)], 10), .028, m)
    for s in (-1, 1): placa([(s * .24, .38), (s * .165, .25), (s * .3, .27)][::s], m, .06, (0, 0, z), w=.01)
    tubo([(.07 * cos(a) , -.05 * sen(a), z + .02 + a * .034) for a in np.linspace(0, 5 * pi, 90)], .011, AZUL())
def c6():          # Espiga de Plata
    m = metal('plata'); z = base(MADERA(), .19, .12, None, m)
    for x, g, h in ((-.1, -.24, .5), (.1, .24, .5), (0, 0, .62)):
        P = lambda t: (x * .3 + sen(g) * t, 0 if x == 0 else .03, z + cos(g) * t); tubo([P(0), P(h)], .011, metal('acero')); 
        for k in range(6):
            t = h - .27 + k * .05
            for s in (-1, 1): p = P(t); bola(.04, m, (p[0] + s * .032 * cos(g), p[1], p[2] - s * .032 * sen(g)), (.55, .55, 1.05), (0, g + s * .45, 0))
        p = P(h + .05); bola(.035, m, p, (.6, .6, 1.3), (0, g, 0))
    aro(.035, .014, AZUL(), (0, 0, z + .16))
def c7():          # Puente de Plata
    m = metal('plata'); z = base(NEGRO(), .24, .1, None, m); a_ = metal('acero')
    for s in (-1, 1): caja(.06, .1, .5, m, (s * .13, 0, z + .25)); caja(.085, .125, .04, a_, (s * .13, 0, z + .51)); torno([(.03, 0), (0, .09)], AZUL(), pos=(s * .13, 0, z + .53), lados=4)
    caja(.56, .12, .035, a_, (0, 0, z + .2), w=.006)
    for y in (-.055, .055):
        f = lambda x: z + .25 + (x / .13) ** 2 * .22 if abs(x) < .13 else z + .47 - (abs(x) - .13) * 1.6; tubo([(x, y, f(x)) for x in np.linspace(-.28, .28, 41)], .009, m)
        for x in np.linspace(-.26, .26, 13): tubo([(x, y, z + .21), (x, y, f(x))], .004, m)
def c8(): corona(metal('plata'), AZUL(), 6, .0)
def corona(m, g, n, extra):
    z = base(NEGRO(), .2, .11, None, m); q = bola(.15, mat('cojin', '#0a3d91', .85, 0), (0, 0, z + .08), (1.15, 1.15, .55)); z += .13 + extra; torno([(.185, z), (.2, z + .015), (.2, z + .075), (.185, z + .09), (.17, z + .09), (.165, z), (.185, z)], m)
    for k in range(n):
        a = 2 * pi * k / n - pi / 2; c, s = cos(a), sen(a); H = .3 if k % 2 == 0 else .24; w = .055; me = bpy.data.meshes.new('pico'); V_ = [(.19, -w * 1.5, .07), (.19, w * 1.5, .07), (.235, 0, H)]; v = [(r * c - t * s, r * s + t * c, z + h) for d in (0, -.02) for r, t, h in ((r + d, t, h) for r, t, h in V_)]; me.from_pydata(v, [], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]); bisel(pon(me, 'pico', m, False), .006); bola(.026, g if k % 2 else m, (.236 * c, .236 * s, z + H + .015)); bola(.02, g, (.203 * c, .203 * s, z + .045), (1, 1, 1.15))
    return z
def c9():          # Cumbre de Plata
    z = base(NEGRO(), .24, .1, None, metal('plata')); r = np.random.RandomState(4)
    def pico(x, y, R_, H, m, corte=0):
        n = 9; k0 = r.rand(n) * .22 + .9; P = [(1, 0), (.72, .28), (.44, .56), (.2, .82), (0, 1)]; v, f = [], []
        for q, h in P: v += [(x + R_ * q * k0[(k + int(h * 3)) % n] * cos(2 * pi * k / n), y + R_ * q * k0[(k * 2 + int(h * 7)) % n] * sen(2 * pi * k / n), z + H * h * (1 if q else 1)) for k in range(n)]
        for i in range(4): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
        me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); o = pon(me, 'pico', m, False); me.materials.append(mat('nieve', '#ffffff', .5, .1)); 
        for p in me.polygons:
            if p.center[2] > z + H * .6: p.material_index = 1
    pico(-.02, .02, .2, .62, metal('plata')); pico(.13, -.04, .12, .34, metal('acero')); pico(-.14, -.05, .11, .28, metal('acero')); tubo([(-.02, .02, z + .6), (-.02, .02, z + .76)], .006, metal('acero')); placa([(0, 0), (.1, .03), (0, .065)], AZUL(), .012, (-.018, .02, z + .69), w=.002)
def c10():          # Aurora de Plata
    z = base(NEGRO(), .21, .11, None, metal('plata'))
    for k, (col, y, h) in enumerate((('#dfe6ec', -.07, .5), ('#2fd6a2', .0, .62), ('#3d84ff', .07, .7))):
        m = metal('plata') if k == 0 else mat('aur%d' % k, col, .25, .3, .5); n = 40; v = []
        for d in (-.008, .008):
            for i in range(n): x = (i / (n - 1) - .5) * .42; q = y + .045 * sen(i * .32 + k * 1.3) + d; b = h * (.42 + .16 * sen(i * .15 + k * 1.1 + .4) + .42 * sen(pi * i / (n - 1)) ** .7); v += [(x, q, z), (x, q + .02, z + b)]
        f = [];
        for i in range(n - 1):
            a, b = 2 * i, 2 * i + 2 * n; f += [(a, a + 2, a + 3, a + 1), (b + 1, b + 3, b + 2, b), (a + 1, a + 3, b + 3, b + 1), (a, b, b + 2, a + 2)]
        f += [(0, 1, 2 * n + 1, 2 * n), (2 * n - 2, 4 * n - 2, 4 * n - 1, 2 * n - 1)]; me = bpy.data.meshes.new('a'); me.from_pydata(v, [], f); o = pon(me, 'cinta', m); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = .7
    placa(estrella(.055, .024, 4), metal('oro'), .02, (.13, -.1, z + .56), w=.004)
def c11():          # Torre de Oro
    m = metal('oro'); z = base(NEGRO(), .21, .12, 8, m); torno([(.17, z), (.17, z + .05), (.13, z + .07), (.105, z + .38)], m, lados=8); torno([(.14, z + .38), (.14, z + .42), (.09, z + .44), (.08, z + .56)], m, lados=8); torno([(.11, z + .56), (.11, z + .59), (.06, z + .61), (0, z + .78)], AZUL(), lados=8); bola(.022, m, (0, 0, z + .79))
    for k in range(8): a = 2 * pi * k / 8 - pi / 2; caja(.03, .02, .09, TINTA(), (.108 * cos(a), .108 * sen(a), z + .27), (0, 0, a + pi / 2), .004); caja(.022, .02, .05, mat('luz_t', '#ffe9a8', .3, 0, 2.), (.081 * cos(a), .081 * sen(a), z + .5), (0, 0, a + pi / 2), .003)
def copa(m, R_=.19, H=.36, cuello=.16, z=None, pie=None):
    """cáliz clásico"""
    z = base(NEGRO(), .19, .13, None, m) if z is None else z; P = curva([(.13, z), (.12, z + .02), (.04, z + .07), (.03, z + cuello * .7), (.06, z + cuello), (R_ * .72, z + cuello + H * .2), (R_ * .96, z + cuello + H * .6), (R_, z + cuello + H)], 7); torno(P + [(R_ * 1.06, z + cuello + H + .012), (R_ * 1.06, z + cuello + H + .03), (R_ * .95, z + cuello + H + .03), (R_ * .9, z + cuello + H * .6), (0, z + cuello + H * .2)], m); return z
def c12():          # Copa Nacional
    m = metal('oro'); z = copa(m); asas(z + .24, z + .52, .14, .13, .018, m); placa(estrella(.07, .032), metal('plata'), .03, (0, -.175, z + .36), (-.12, 0, 0), .006); aro(.045, .014, AZUL(), (0, 0, z + .1))
def c13():          # Esfera Continental
    m = metal('oro'); z = base(NEGRO(), .2, .12, None, m); bola(.17, AZUL(), (0, 0, z + .46))
    for k in range(3): a = 2 * pi * k / 3 + pi / 6; tubo(curva([(.13 * cos(a), .13 * sen(a), z), (.05 * cos(a), .05 * sen(a), z + .14), (.13 * cos(a), .13 * sen(a), z + .3), (.2 * cos(a), .2 * sen(a), z + .46), (.17 * cos(a), .17 * sen(a), z + .6)], 10), .02, m)
    for g in (0, .6, -.6): aro(.174 * cos(g), .008, m, (0, 0, z + .46 + .174 * sen(g)))
    for k in range(4): aro(.174, .006, m, (0, 0, z + .46), (pi / 2, 0, k * pi / 4)); 
    aro(.05, .012, m, (0, 0, z + .13)); placa(estrella(.05, .021), m, .02, (0, 0, z + .7), w=.004)
def c14():          # Supercopa de Oro: con tapa
    m = metal('oro'); z = copa(m, .17, .3, .17); asas(z + .2, z + .46, .13, .17, .016, metal('oro2'), .05); h = z + .5; torno(curva([(.185, h), (.17, h + .03), (.09, h + .08), (.03, h + .11), (.02, h + .13)], 7) + [(0, h + .13)], m); balon(.055, (0, 0, h + .18), m, metal('oro2')); 
    for k in range(12): a = 2 * pi * k / 12; tubo(curva([(.06 * cos(a), .06 * sen(a), z + .175), (.127 * cos(a), .127 * sen(a), z + .235), (.158 * cos(a), .158 * sen(a), z + .33)], 6), .008, metal('oro2'))
def c15():          # Globo de Oro: jaula de meridianos
    m = metal('oro'); z = base(MADERA(), .2, .12, None, m); torno(curva([(.12, z), (.04, z + .05), (.025, z + .16)], 6), m); tubo([(.225 * cos(a), 0, z + .4 + .225 * sen(a)) for a in np.linspace(-2.2, 1.25, 50)], .017, m); c = (0, 0, z + .4); bola(.085, mat('nucleo', '#35d06d', .3, .3, .4), c)
    for k in range(6): aro(.185, .009, m, c, (pi / 2, 0, k * pi / 6 + .1))
    for g in (-.9, -.45, 0, .45, .9): aro(.185 * cos(g), .009, m, (0, 0, c[2] + .185 * sen(g)))
def c16():          # Orejas de Oro
    m = metal('oro'); z = base(NEGRO(), .17, .1, None, m); P = curva([(.12, z), (.07, z + .04), (.05, z + .09), (.1, z + .2), (.16, z + .36), (.165, z + .5), (.115, z + .58), (.13, z + .66)], 8); torno(P + [(.14, z + .675), (.12, z + .675), (.1, z + .58), (0, z + .5)], m)
    for s in (-1, 1): tubo(curva([(s * .09, 0, z + .18), (s * .2, 0, z + .24), (s * .3, 0, z + .42), (s * .29, 0, z + .62), (s * .21, 0, z + .67), (s * .13, 0, z + .6)], 10), .026, m, radios=None)
    aro(.166, .01, metal('oro2'), (0, 0, z + .43)); aro(.12, .008, metal('oro2'), (0, 0, z + .58))
def c17():          # Alas de Oro
    m = metal('oro'); z = base(NEGRO(), .19, .12, None, m); torno(curva([(.1, z), (.035, z + .05), (.03, z + .2), (.07, z + .27)], 6), m); balon(.1, (0, 0, z + .37), m, metal('oro2'))
    for s in (-1, 1):
        for k, (g, l) in enumerate(((1.12, .46), (.86, .42), (.6, .36), (.34, .29), (.1, .2))):
            P = curva([(0, 0), (l * .45, .045), (l * .85, .035), (l, 0), (l * .8, -.03), (l * .4, -.035)], 5); placa([(s * (x * cos(g) - y * sen(g)), x * sen(g) + y * cos(g)) for x, y in P][::s], m if k % 2 == 0 else metal('oro2'), .032, (s * .075, .03 + k * .014, z + .3), w=.008)
def c18():          # Copa del Mundo: manos de arquero que sostienen el balón
    m = metal('oro'); z = base(mat('malaquita', '#0e5a3a', .2, 0), .18, .14, None, m); 
    for k in range(5): a0 = 2 * pi * k / 5; tubo([((.12 - .16 * t + .22 * t * t) * cos(a0 + t * 2.4), (.12 - .16 * t + .22 * t * t) * sen(a0 + t * 2.4), z + t * .42) for t in np.linspace(0, 1, 40)], .03, m, radios=[1.1 - .35 * t for t in np.linspace(0, 1, 40)])
    torno(curva([(.13, z), (.06, z + .1), (.05, z + .25), (.12, z + .4)], 7), metal('oro2')); balon(.17, (0, 0, z + .56), m, metal('oro2')); aro(.13, .02, m, (0, 0, z + .43))
def c19():          # Corona Eterna
    z = corona(metal('oro'), mat('rubi', '#e0243c', .12, .2, .3), 8, .06); m = metal('oro')
    for s in (-1, 1): # laurel que abraza la corona
        for k in range(9): a = -1.35 + k * .27; p = (s * .29 * cos(a), -.06, z + .1 + .27 * sen(a)); bola(.05, m if k % 2 else metal('oro2'), p, (.42, .28, 1), (0, s * (-a + (.55 if k % 2 else -.35)), 0))
    for a in range(0, 4): b = a * pi / 4; tubo([(.18 * cos(b) * cos(t), .18 * sen(b) * cos(t), z + .08 + .22 * sen(t)) for t in np.linspace(0, pi, 30)], .009, m)
    bola(.035, m, (0, 0, z + .33)); placa(estrella(.05, .02), m, .02, (0, 0, z + .4), w=.004)
# ---------- modo Torneo: ocho arqueros, ocho caras ----------
def t0():          # bandeja octogonal
    m = metal('bronce'); z = base(MADERA(), .2, .11, 8, m); caja(.04, .1, .1, m, (0, .02, z + .03)); g = pi / 8; P = lambda r: [(r * cos(g + k * pi / 4), r * sen(g + k * pi / 4)) for k in range(8)]; placa(P(.29), m, .035, (0, 0, z + .33), (-.1, 0, 0), .01); placa(P(.235), metal('mate'), .02, (0, -.022, z + .33), (-.1, 0, 0), .004); placa(P(.21), m, .02, (0, -.03, z + .33), (-.1, 0, 0), .005); balon(.1, (0, -.03, z + .33), m, metal('mate'))
def t1():          # copa facetada
    m = metal('plata'); z = base(NEGRO(), .19, .12, 8, m); torno([(.13, z), (.05, z + .06), (.035, z + .18), (.07, z + .22), (.17, z + .34), (.21, z + .56), (.225, z + .58), (.19, z + .58), (.15, z + .36), (0, z + .3)], m, lados=8); aro(.05, .014, AZUL(), (0, 0, z + .12))
    for k in range(8): a = 2 * pi * k / 8 - pi / 2; bola(.016, AZUL(), (.19 * cos(a) * .96, .19 * sen(a) * .96, z + .47))
def t2():          # ocho columnas de oro con el balón dentro
    m = metal('oro'); z = base(NEGRO(), .21, .12, 8, m); torno([(.18, z), (.18, z + .03)], m, lados=8); torno([(.19, z + .4), (.2, z + .43), (.13, z + .47), (.05, z + .56), (0, z + .57)], m, lados=8); balon(.1, (0, 0, z + .22)); torno([(.05, z + .03), (.06, z + .13)], m)
    for k in range(8): a = 2 * pi * (k + .5) / 8; tubo([(.155 * cos(a), .155 * sen(a), z + .03), (.155 * cos(a), .155 * sen(a), z + .4)], .014, m)
    placa(estrella(.1, .044), m, .04, (0, 0, z + .66), w=.01)
# ---------- premios individuales ----------
def silueta_guante():
    D = [(-.105, .0), (-.115, .12), (-.15, .2), (-.235, .3), (-.24, .345), (-.195, .36), (-.125, .285)]          # muñeca y pulgar
    for x, h, w in ((-.085, .5, .034), (-.012, .54, .034), (.06, .515, .033), (.126, .45, .03)): D += [(x - w, .31), (x - w, h - .03), (x - w * .55, h), (x + w * .55, h), (x + w, h - .03), (x + w, .31)]
    return D + [(.15, .2), (.105, .1), (.105, 0)]
def mejor():          # guante de oro
    m = metal('oro'); z = base(NEGRO(), .19, .13, None, m); P = silueta_guante(); placa(P, m, .1, (0, 0, z + .1), (0, 0, -.15), .024); placa([(x * .9, y) for x, y in ((-.13, 0), (.13, 0), (.13, .07), (-.13, .07))], metal('oro2'), .125, (0, 0, z + .08), (0, 0, -.15), .012); torno([(.07, z), (.05, z + .09)], m); balon(.075, (.2, -.12, z + .075), BLANCO())
def atajadas():          # muro de ladrillos y balón
    m = metal('acero'); z = base(NEGRO(), .24, .1, None, AZUL())
    for f in range(5):
        for k in range(4 if f % 2 else 3): x = (k - (1.5 if f % 2 else 1)) * .135; w = .125 if not (f % 2 and k in (0, 3)) else .058; x += 0 if w > .1 else (.034 if k == 0 else -.034); caja(w, .11, .082, AZUL() if (f * 3 + k) % 4 == 0 else metal('plata'), (x, .02, z + .045 + f * .09), w=.01)
    balon(.1, (.05, -.13, z + .33)); 
    for g in (0, .5, 1): tubo([(.05 + .15 * cos(a), -.045, z + .33 + .15 * sen(a)) for a in np.linspace(1.9 + g * 1.9, 2.4 + g * 1.9, 8)], .008, metal('oro'))
def efectividad():          # diana
    z = base(NEGRO(), .19, .12, None, metal('plata')); torno([(.05, z), (.03, z + .12)], metal('acero')); c = (0, 0, z + .36)
    for r, m, g in ((.27, metal('plata'), .05), (.215, AZUL(), .07), (.155, BLANCO(), .09), (.095, mat('verde', '#35d06d', .3, .2), .11)): o = torno([(r, -g / 2), (r, g / 2)], m, pos=c); o.rotation_euler = (pi / 2, 0, 0); bisel(o, .01)
    placa([(-.06, .0), (-.02, -.045), (.075, .06), (.05, .085), (-.02, .01), (-.035, .025)], BLANCO(), .03, (0, -.065, z + .35), w=.004); 
    for a in range(4): b = a * pi / 2; tubo([(.25 * cos(b), 0, c[2] + .25 * sen(b)), (.32 * cos(b), 0, c[2] + .32 * sen(b))], .013, metal('oro'))
def revelacion():          # estrella que despega
    m = metal('oro'); z = base(NEGRO(), .2, .12, None, metal('plata')); placa(estrella(.21, .092, g=pi / 2 - .2), m, .08, (.08, 0, z + .5), (0, 0, .12), .02)
    for k, (col, x, w) in enumerate((('#1565e8', -.03, .05), ('#8fc4ff', -.075, .04), ('#35d06d', .02, .035))): tubo(curva([(-.12 + x * .5, .03 * k, z - .01), (-.17 + x * .4, .03 * k, z + .14), (-.08 + x, .03 * k, z + .32), (.05 + x * .7, .02 * k, z + .46)], 10), w * .6, mat('est%d' % k, col, .3, .3, .15), radios=list(np.linspace(.25, 1, 31)))
TODO = {**{str(i): globals()['c%d' % i] for i in range(20)}, 't0': t0, 't1': t1, 't2': t2, 'mejor': mejor, 'atajadas': atajadas, 'efectividad': efectividad, 'revelacion': revelacion}
if __name__ == '__main__':
    for n in sys.argv[1:] or TODO:
        limpia(); TODO[n](); bpy.context.view_layer.update(); estudio((.5, -2.9, .95), (0, 0, .425), 100, 330, 396, 56, .8, mundo=.6); bpy.context.preferences.filepaths.save_version = 0; foto(os.path.join(SAL, n + '.webp'), 88); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLT, n + '.blend'), compress=True)
