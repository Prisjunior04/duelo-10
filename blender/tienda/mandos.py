"""Marcos de los mandos premium. Cada diseño tiene su silueta, su material y sus adornos; iconos y textos los pone el juego encima.
   python blender/tienda/mandos.py [espectral] [lava] [tormenta] [oro] [hielo] [def] [atq] [borrador]
Por diseño salen cuatro tiras de tres casillas con fondo transparente en assets/tienda/mandos/:
   X_def.webp  marcos de Izquierda, Atajar y Derecha        X_def_luz.webp  la energía que se enciende al pulsar
   X_atq.webp  marcos de Mano, Volea y A los pies           X_atq_luz.webp  lo mismo
Una casilla mide 1,5 veces el botón: 1 unidad de Blender = el ancho del botón."""
import tempfile
from comun import *
from mathutils import Vector
from scipy.ndimage import distance_transform_edt, gaussian_filter
from shapely.geometry import Polygon
CELDA, PX, PXL = 1.5, 336, 224; BORRADOR = 'borrador' in sys.argv          # borrador: pocas muestras, para revisar formas
SAL = os.path.join(A, 'mandos'); os.makedirs(SAL, exist_ok=True); TMP = os.path.join(tempfile.mkdtemp(), 'r.png')
rnd = np.random.default_rng(1); az = lambda a, b: float(rnd.uniform(a, b))
lin = lambda h: tuple(((c / 255) / 12.92 if c <= 10 else ((c / 255 + .055) / 1.055) ** 2.4) for c in rgb(h)) + (1,)

# ---------- siluetas ----------
def espejo(L): return L + [(-x, y) for x, y in L[::-1] if abs(x) > 1e-6]
def voltea(P): return [(-x, y) for x, y in P[::-1]]
def aro(rx, ry=None, n=72, e=2., cx=0, cy=0): ry = ry or rx; t = np.linspace(0, 2 * np.pi, n, endpoint=False); f = lambda c: np.sign(c) * np.abs(c) ** (2 / e); return [(cx + rx * f(np.cos(a)), cy + ry * f(np.sin(a))) for a in t]
def dentro(P, d): q = Polygon(P).buffer(-d, join_style=2, mitre_limit=3); q = max(q.geoms, key=lambda g: g.area) if hasattr(q, 'geoms') else q; return list(q.exterior.coords)[:-1]
def inclina(P, k=.12, g=0): c, s = math.cos(g), math.sin(g); return [((x + k * y) * c - y * s, (x + k * y) * s + y * c) for x, y in P]
def borde(P, n):
    """n puntos repartidos por el contorno, con su normal hacia fuera"""
    g = Polygon(P).exterior; c = Polygon(P).centroid; L = g.length; o = []
    for i in range(n):
        s = (i + az(.2, .8)) / n * L; a, b = g.interpolate(s), g.interpolate((s + .01) % L); t = np.array([b.x - a.x, b.y - a.y]); t /= np.linalg.norm(t) + 1e-9; m = np.array([t[1], -t[0]]); p = np.array([a.x, a.y])
        if m @ (p - (c.x, c.y)) < 0: m = -m
        o.append((p, m))
    return o
F = {
    'espectral': dict(sj=aro(.45, .45), dl=aro(.47, .40, e=2.7), v=[aro(.46)] * 3),
    'lava': dict(sj=[(0, .50), (.27, .42), (.47, .22), (.49, -.16), (.33, -.42), (.02, -.55), (-.34, -.41), (-.48, -.14), (-.46, .24), (-.25, .41)], dl=[(-.52, .05), (-.44, .30), (-.22, .43), (.28, .40), (.50, .30), (.47, -.10), (.50, -.38), (.10, -.46), (-.32, -.42), (-.49, -.22)],
                 v=[inclina([(-.42, .43), (.30, .47), (.50, .30), (.46, -.32), (.30, -.50), (-.38, -.47), (-.52, -.28), (-.48, .26)], .10, .03), inclina([(-.44, .40), (-.18, .46), (.44, .49), (.50, .16), (.45, -.40), (.18, -.50), (-.36, -.50), (-.50, -.30)], .08, -.02), inclina([(-.46, .36), (.10, .43), (.42, .50), (.51, .34), (.47, -.34), (.26, -.49), (-.40, -.44), (-.51, -.20)], .09, .04)]),
    'tormenta': dict(sj=espejo([(0, .56), (.36, .42), (.50, .30), (.43, .06), (.48, -.18), (.30, -.42), (0, -.58)]), dl=[(-.56, .02), (-.36, .40), (.20, .47), (.47, .34), (.40, .06), (.50, -.12), (.44, -.38), (-.34, -.42)], v=[inclina([(-.38, .47), (.46, .47), (.46, -.28), (.34, -.47), (-.46, -.47), (-.46, .30)], .15)] * 3),
    'oro': dict(sj=espejo([(0, .44), (.16, .38), (.42, .40), (.45, .10), (.41, -.16), (.30, -.36), (.14, -.49), (0, -.57)]), dl=[(-.50, .02), (-.34, .39), (.40, .39), (.49, .28), (.49, -.30), (.40, -.41), (-.34, -.41)], v=[inclina([(-.36, .44), (.36, .44), (.47, .32), (.47, -.34), (.36, -.47), (-.36, -.47), (-.47, -.34), (-.47, .32)], .12)] * 3),
    'hielo': dict(sj=espejo([(0, .54), (.24, .43), (.45, .29), (.41, .04), (.46, -.22), (.24, -.42), (0, -.56)]), dl=[(-.52, -.04), (-.38, .30), (-.12, .43), (.40, .38), (.49, .10), (.45, -.34), (.10, -.44), (-.36, -.38)], v=[inclina(aro(.475, .465, 40, 6), .07, g) for g in (.02, -.015, .025)])}

# ---------- materiales ----------
class Nodos:
    """atajos para escribir materiales por nodos"""
    def __init__(s, nombre): s.m = bpy.data.materials.new(nombre); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
    def n(s, tipo, *ent, **kw):
        q = s.t.nodes.new('ShaderNode' + tipo)
        for k, v in kw.items():
            if hasattr(q, k): setattr(q, k, v)
            else: s.pon(q.inputs[k.replace('_', ' ')], v)
        for i, v in enumerate(ent):
            if v is not None: s.pon(q.inputs[i], v)
        return q
    def pon(s, e, v):
        if isinstance(v, bpy.types.Node): v = v.outputs[0]
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, e)
        else: e.default_value = v
    def mate(s, op, a, b=0., c=0.): return s.n('Math', a, b, c, operation=op)
    def rampa(s, x, a, b, y0=0., y1=1.): return s.n('MapRange', x, a, b, y0, y1, interpolation_type='SMOOTHSTEP')
    def mezcla(s, f, a, b): q = s.n('MixRGB'); s.pon(q.inputs[0], f); s.pon(q.inputs[1], a); s.pon(q.inputs[2], b); return q
    def colores(s, f, *p):
        q = s.n('ValToRGB', f); e = q.color_ramp.elements
        while len(e) < len(p): e.new(.5)
        for i, (x, c) in enumerate(p): e[i].position = x; e[i].color = c
        return q
    @property
    def pos(s): return s.n('NewGeometry').outputs['Position']
    def dist(s, img):
        """distancia al borde de la silueta, de 0 (borde) hacia dentro"""
        v = s.n('VectorMath', s.pos, operation='MULTIPLY_ADD'); v.inputs[1].default_value = (1 / CELDA,) * 3; v.inputs[2].default_value = (.5,) * 3; q = s.n('TexImage', v, extension='EXTEND'); q.image = img; return q.outputs[0]
    def fin(s, bsdf): s.n('OutputMaterial', bsdf); return s.m
def distancia(P, n=512):
    from PIL import ImageDraw
    im = Image.new('L', (n, n)); ImageDraw.Draw(im).polygon([((x / CELDA + .5) * n, (.5 - y / CELDA) * n) for x, y in P], fill=255); d = distance_transform_edt(np.asarray(im) > 127) * CELDA / n
    i = bpy.data.images.new('dist', n, n, float_buffer=True, is_data=True); q = np.ones((n, n, 4), np.float32); q[..., :3] = d[::-1, :, None]; i.pixels.foreach_set(q.ravel()); i.pack(); return i
def emisor(nombre, c0, c1, luz, alfa=1.):
    """energía: núcleo claro y borde de color"""
    s = Nodos(nombre); f = s.n('LayerWeight', .35).outputs['Facing']; c = s.mezcla(s.rampa(f, .25, .8), lin(c0), lin(c1)); e = s.n('Emission', c, luz); a = s.mate('MULTIPLY', s.rampa(f, .98, .35), alfa); return s.fin(s.n('MixShader', a, s.n('BsdfTransparent'), e))
def m_oro():
    s = Nodos('oro'); r = s.n('TexNoise', s.pos, Scale=9., Detail=4.); f = s.n('TexNoise', s.pos, Scale=70., Detail=2.); b = s.n('Bump', .10, .02, Height=f); return s.fin(s.n('BsdfPrincipled', Base_Color=s.mezcla(s.rampa(r, .35, .7), lin('#ffc24a'), lin('#ffe9a0')), Metallic=1., Roughness=s.rampa(r, .3, .75, .13, .30), Normal=b))
def m_roca(calor=0.):
    s = Nodos('roca'); g = s.n('TexNoise', s.pos, Scale=14., Detail=8., Roughness=.7); v = s.n('TexVoronoi', s.n('VectorMath', s.pos, s.n('VectorMath', s.n('TexNoise', s.pos, Scale=8.).outputs[1], (.10, .10, .10), operation='MULTIPLY'), operation='ADD'), Scale=6., feature='DISTANCE_TO_EDGE'); gr = s.rampa(v.outputs[0], .0, .045, 1., 0.)
    h = s.mate('SUBTRACT', g, s.mate('MULTIPLY', gr, .8)); q = s.n('BsdfPrincipled', Base_Color=s.mezcla(s.rampa(g, .35, .7), lin('#2e2420'), lin('#8a6f61')), Roughness=.62, Normal=s.n('Bump', .75, .035, Height=h)); z = s.rampa(s.n('TexNoise', s.pos, Scale=3.3), .50, .64)
    s.pon(q.inputs['Emission Color'], s.colores(gr, (0, lin('#d81800')), (.6, lin('#ff5a08')), (1, lin('#ffc03a')))); s.pon(q.inputs['Emission Strength'], s.mate('MULTIPLY', s.mate('MULTIPLY', gr, z), 1.6 + calor)); return s.fin(q)
def m_metal():
    s = Nodos('metal'); g = s.n('TexNoise', s.pos, Scale=22., Detail=4.); return s.fin(s.n('BsdfPrincipled', Base_Color=s.mezcla(g, lin('#3a30b0'), lin('#8f7dff')), Metallic=.8, Roughness=.24, Normal=s.n('Bump', .12, .02, Height=g)))
def m_hielo(claro=1.):
    s = Nodos('hielo'); v = s.n('TexVoronoi', s.pos, Scale=13., feature='F1'); bn = s.n('VectorMath', s.n('NewGeometry').outputs['Normal'], s.n('VectorMath', v.outputs['Color'], (.5, .5, .5), operation='SUBTRACT'), operation='MULTIPLY_ADD'); bn.inputs[0].default_value = (0, 0, 0)
    w = s.n('VectorMath', s.n('VectorMath', v.outputs['Color'], (-.5, -.5, -.5), operation='ADD'), (.55, .55, .3), operation='MULTIPLY'); nn = s.n('VectorMath', s.n('VectorMath', s.n('NewGeometry').outputs['Normal'], w, operation='ADD'), operation='NORMALIZE'); f = s.n('LayerWeight', .4, nn).outputs['Facing']; r = s.n('SeparateColor', v.outputs['Color'])
    c = s.mezcla(s.rampa(f, .1, .85), s.mezcla(r, lin('#2f86e6'), lin('#a9e2ff')), lin('#f2fcff')); q = s.n('BsdfPrincipled', Base_Color=c, Roughness=.10, Normal=nn, Alpha=.93); s.pon(q.inputs['Coat Weight'], .6); s.pon(q.inputs['Emission Color'], s.mezcla(r, lin('#1b62d8'), lin('#7fd0ff'))); s.pon(q.inputs['Emission Strength'], .28 * claro); return s.fin(q)
def m_nieve(): s = Nodos('nieve'); g = s.n('TexNoise', s.pos, Scale=60., Detail=4.); q = s.n('BsdfPrincipled', Base_Color=lin('#eef8ff'), Roughness=.8, Normal=s.n('Bump', .5, .02, Height=g)); s.pon(q.inputs['Emission Color'], lin('#9fd2ff')); s.pon(q.inputs['Emission Strength'], .22); return s.fin(q)
def m_placa(k, img):
    """fondo del botón: oscuro y tranquilo en el centro, con la textura del diseño hacia el borde"""
    s = Nodos('placa'); d = s.dist(img); q = s.n('BsdfPrincipled', Roughness=.45, Alpha=.9); E = lambda c, f: (s.pon(q.inputs['Emission Color'], c), s.pon(q.inputs['Emission Strength'], f)); n = s.n('TexNoise', s.pos, Scale=7., Detail=5., Distortion=1.2)
    if k == 'espectral':
        x = s.mate('MULTIPLY', s.rampa(d, .30, .05), s.rampa(n, .42, .72)); s.pon(q.inputs['Base Color'], lin('#0b0320')); E(lin('#8a3cff'), s.mate('ADD', s.mate('MULTIPLY', x, .95), s.rampa(d, .16, .05, 0., .25))); s.pon(q.inputs['Alpha'], s.rampa(d, .05, .24, .70, .88)); q.inputs['Roughness'].default_value = 1
    if k == 'lava':
        p = s.n('VectorMath', s.pos, s.n('VectorMath', n.outputs[1], (.09, .09, .09), operation='MULTIPLY'), operation='ADD'); v = s.n('TexVoronoi', p, Scale=5.6, feature='DISTANCE_TO_EDGE').outputs[0]; g = s.rampa(v, 0, .035, 1, 0); h = s.mate('SUBTRACT', s.mate('MULTIPLY', n, .5), g); s.pon(q.inputs['Base Color'], s.mezcla(s.rampa(n, .3, .7), lin('#0d0a09'), lin('#33271f'))); s.pon(q.inputs['Normal'], s.n('Bump', .7, .03, Height=h)); w = s.rampa(d, .23, .07); halo = s.mate('MULTIPLY', s.rampa(v, 0, .14, 1, 0), .16); E(s.colores(g, (0, lin('#c81400')), (.55, lin('#ff5a06')), (1, lin('#ffb52c'))), s.mate('MULTIPLY', w, s.mate('MULTIPLY', s.mate('ADD', g, halo), 1.7))); q.inputs['Alpha'].default_value = .95
    if k == 'tormenta':
        r = s.mate('ABSOLUTE', s.mate('SUBTRACT', s.n('TexNoise', s.pos, Scale=4.2, Detail=6., Roughness=.62), .5)); g = s.rampa(r, 0, .012, 1, 0); s.pon(q.inputs['Base Color'], lin('#07052a')); E(lin('#6a4cff'), s.mate('ADD', s.mate('MULTIPLY', g, s.rampa(d, .24, .06, .06, 1.0)), s.rampa(d, .13, .04, 0, .45))); q.inputs['Roughness'].default_value = .2
    if k == 'oro':
        v = s.n('TexVoronoi', s.pos, Scale=3.4, distance='MANHATTAN'); c = s.n('SeparateColor', v.outputs['Color']); s.pon(q.inputs['Base Color'], s.mezcla(c, lin('#070605'), lin('#1f1a12'))); q.inputs['Roughness'].default_value = .25; E(lin('#ffae2a'), s.rampa(d, .10, .04, 0, .07)); q.inputs['Alpha'].default_value = .94
    if k == 'hielo':
        t = s.n('TexNoise', s.pos, Scale=26., Detail=8., Roughness=.75, Distortion=.8); fr = s.rampa(s.mate('ADD', s.mate('MULTIPLY', d, -8.5), s.mate('MULTIPLY', t, 1.7)), .15, .75); r = s.mate('ABSOLUTE', s.mate('SUBTRACT', s.n('TexNoise', s.pos, Scale=5.5, Detail=4.), .5)); g = s.mate('MULTIPLY', s.rampa(r, 0, .010, 1, 0), s.rampa(d, .30, .08)); s.pon(q.inputs['Base Color'], s.mezcla(fr, lin('#04122f'), lin('#cfeeff'))); q.inputs['Roughness'].default_value = .35; E(lin('#6cc3ff'), s.mate('ADD', s.mate('MULTIPLY', fr, .35), s.mate('MULTIPLY', g, .7))); s.pon(q.inputs['Alpha'], s.mate('MAXIMUM', .86, fr))
    return s.fin(q)

# ---------- piezas ----------
LUZ = []
def mete(o, m, luz=False):
    if m: o.data.materials.append(m)
    if luz: LUZ.append(o)
    return o
def plano(Ps, m, alto=.03, bisel=0., z=0., luz=False):
    """polígonos (el segundo es un hueco) con grosor y bisel"""
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH' if alto or bisel else 'FRONT'; c.extrude = alto; c.bevel_depth = bisel; c.bevel_resolution = 1; c.offset = -bisel
    for P in Ps:
        s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = True
        for i, (x, y) in enumerate(P): s.points[i].co = (x, y, 0, 1)
    o = bpy.data.objects.new('p', c); bpy.context.collection.objects.link(o); o.location.z = z; return mete(o, m, luz)
def tubo(P, r, m, z=0., cierra=False, luz=False, suave=True):
    """hilo de grosor variable: `r` es un número o una lista"""
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 3; s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = cierra; s.use_smooth = suave
    for i, p in enumerate(P): s.points[i].co = (p[0], p[1], p[2] if len(p) > 2 else 0, 1); s.points[i].radius = r[i] if hasattr(r, '__len__') else r
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); o.location.z = z; return mete(o, m, luz)
def malla(V, C, m, luz=False, z=0.): q = bpy.data.meshes.new('m'); q.from_pydata([tuple(v) for v in V], [], C); q.update(); o = bpy.data.objects.new('m', q); bpy.context.collection.objects.link(o); o.location.z = z; return mete(o, m, luz)
def cristal(p, d, largo, ancho, m, z=0., lados=5, punta=.62, luz=False):
    """prisma apuntado de caras planas"""
    d = np.array(d, float); d /= np.linalg.norm(d); t = np.array([-d[1], d[0]]); g = az(0, 1); V = []
    for a, w in ((-.12, .7), (punta, 1.)):
        for i in range(lados): h = (i + g) / lados * 2 * math.pi; q = np.array(p) + d * largo * a + t * math.cos(h) * ancho * w; V.append((q[0], q[1], math.sin(h) * ancho * w))
    q = np.array(p) + d * largo; V.append((q[0], q[1], .0)); n = lados; C = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)] + [tuple(range(n))[::-1]]; return malla(V, C, m, luz, z)
def pedrusco(p, r, m, z=0., estira=(1, 1)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); o = bpy.context.object; V = np.array([v.co for v in o.data.vertices])
    for _ in range(13): n = rnd.normal(size=3); n /= np.linalg.norm(n); k = az(.55, .82); e = V @ n; V -= np.outer(np.maximum(e - k, 0), n)
    V *= r; V[:, 0] *= estira[0]; V[:, 1] *= estira[1]; g = az(0, 6.28); c, s = math.cos(g), math.sin(g); V[:, :2] = V[:, :2] @ np.array([[c, s], [-s, c]])
    for v, q in zip(o.data.vertices, V): v.co = q
    o.location = (p[0], p[1], z); return mete(o, m)
def llama(p, d, largo, ancho, m, z=0., luz=False, giro=0., hilo=None):
    """lengua de fuego: plana, curvada y terminada en punta"""
    d = np.array(d, float); d /= np.linalg.norm(d); t = np.array([-d[1], d[0]]); k = az(-.2, .2) + giro; f = az(0, 6); L, R = [], []
    for i in range(15): u = i / 14; w = ancho * (math.sin(math.pi * min(1, u * .8 + .22)) ** 1.1) * (1 - u ** 2.2); c = np.array(p) + d * largo * u + t * (k * largo * u * u + math.sin(u * 5 + f) * ancho * .35 * u); L.append((c[0] + t[0] * w, c[1] + t[1] * w, 0)); R.append((c[0] - t[0] * w, c[1] - t[1] * w, 0))
    if hilo:
        for Q in (L, R): tubo(Q[1:], [.0052 * (1 - i / 14) + .0008 for i in range(14)], hilo, z + .005, luz=luz)
    n = 15; o = malla(L + R, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], m, luz, z); a = o.data.color_attributes.new('u', 'FLOAT_COLOR', 'POINT')
    for i in range(2 * n): a.data[i].color = (i % n / 14, 0, 0, 1)
    return o
def m_llama(c, luz=2.4, alfa=.95): s = Nodos('llama'); u = s.n('SeparateColor', s.n('VertexColor', layer_name='u')).outputs[0]; e = s.n('Emission', s.colores(u, *[(x, lin(h)) for x, h in c]), luz); return s.fin(s.n('MixShader', s.rampa(u, 1.02, .35, 0, alfa), s.n('BsdfTransparent'), e))
def rayo(a, b, m, z=.1, g=.007, ramas=2, luz=False, quiebre=.17):
    """relámpago por división del segmento, con ramas"""
    a, b = np.array(a, float), np.array(b, float); P = [a, b]
    for k in range(4): Q = [P[0]]; [Q.extend([(p + q) / 2 + np.array([-(q - p)[1], (q - p)[0]]) * az(-quiebre, quiebre) * 1.5, q]) for p, q in zip(P, P[1:])]; P = Q
    n = len(P); tubo(P, [g * (1 - .75 * i / n) for i in range(n)], m, z, luz=luz, suave=False)
    for _ in range(ramas): i = int(az(.2, .8) * n); d = (b - a); w = az(.4, .9) * (1 if az(-1, 1) > 0 else -1); c, s = math.cos(w), math.sin(w); d = np.array([d[0] * c - d[1] * s, d[0] * s + d[1] * c]) * az(.3, .5); rayo(P[i], P[i] + d, m, z, g * .6, 0, luz, quiebre)
def hoja(p, ang, largo, ancho, m, z=0.):
    """hoja de laurel o pluma de oro con nervio en relieve"""
    V, C = [], []; n = 11; d = np.array([math.cos(ang), math.sin(ang)]); t = np.array([-d[1], d[0]])
    for i in range(n): u = i / (n - 1); w = ancho * math.sin(math.pi * u ** .75) ** .85; c = np.array(p) + d * largo * u + t * largo * .20 * u * u; V += [(c[0] + t[0] * w, c[1] + t[1] * w, 0), (c[0], c[1], ancho * .62 * math.sin(math.pi * min(1, u * .9 + .1)) + .002), (c[0] - t[0] * w, c[1] - t[1] * w, 0)]
    for i in range(n - 1): k = i * 3; C += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
    return malla(V, C, m, z=z)
def corona(x, y, w, m, z=.09, gema=None):
    P = [(-.5, 0), (.5, 0), (.62, .52), (.30, .27), (.0, .72), (-.30, .27), (-.62, .52)] if w < .3 else [(-.5, 0), (.5, 0), (.64, .50), (.40, .25), (.30, .62), (.13, .28), (0, .76), (-.13, .28), (-.30, .62), (-.40, .25), (-.64, .50)]; Q = [(x + a * w, y + b * w) for a, b in P]; plano([Q], m, .018, w * .035, z); tubo([(x - .54 * w, y), (x + .54 * w, y)], w * .062, m, z + .03)
    for a, b in P[2::2]: bpy.ops.mesh.primitive_uv_sphere_add(radius=w * (.075 if a else .095), location=(x + a * w, y + b * w, z + .015)); bpy.ops.object.shade_smooth(); mete(bpy.context.object, m)
    if gema: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=w * .085, location=(x, y + .2 * w, z + .04)); mete(bpy.context.object, gema)
def estrella(x, y, r, m, z=.2): plano([[(x + (r if i % 2 == 0 else r * .13) * math.cos(i * math.pi / 4), y + (r if i % 2 == 0 else r * .13) * math.sin(i * math.pi / 4)) for i in range(8)]], m, 0, 0, z, True)
def copo(x, y, r, m, z=.2, g=.006):
    for i in range(6):
        a = i * math.pi / 3 + .2; f = lambda k, b=0, l=0: (x + r * k * math.cos(a) + l * math.cos(a + b), y + r * k * math.sin(a) + l * math.sin(a + b)); tubo([(x, y), f(1)], g, m, z, luz=True)
        for b in (-1, 1): tubo([f(.55), f(.55, b, r * .34)], g * .8, m, z, luz=True)

# ---------- los cinco diseños. `b`: cuál de los botones; `lado`: hacia dónde mira (-1, 0, 1) ----------
def espectral(P, b, lado, A_):
    v0, v1 = emisor('hilo', '#f3e6ff', '#7a2cf0', 1.9, .85), emisor('halo', '#cfa4ff', '#5a16c8', 1.1, .5); plano([P], m_placa('espectral', distancia(P)), 0, 0, -.02)
    tubo(P, .011, v0, .06, True); tubo(dentro(P, .035), .005, v1, .07, True); fl = m_llama([(0, '#ead6ff'), (.35, '#a45cff'), (1, '#5a12e0')], 1.25, .72); f2 = m_llama([(0, '#ffffff'), (.4, '#c48dff'), (1, '#7a2cff')], 2.2, .9)
    for luz in (False, True):
        for p, m in borde(P, 20 if not luz else 13):
            alto = max(0, p[1] + .2) / .6; fuera = max(0, p[0] * lado) * 1.1 if lado else abs(p[0]) * .6; k = .10 + .15 * alto + .22 * fuera * (p[1] > -.3); d = m * .8 + np.array([(lado or np.sign(p[0])) * .3 * fuera, .55]); g = -np.sign(p[0] + 1e-6) * az(.25, .7) * (1 if p[0] < 0 else 1); l = k * az(.7, 1.45); llama(p - m * .025, d, l, .036 + .034 * alto, f2 if luz else fl, -.03 + az(0, .02), luz, -g, v0)
        # hebras que giran sueltas alrededor del aro
        for i in range(7 if not luz else 6):
            q = Polygon(P).exterior; s0, l = az(0, 1), az(.14, .32); H = [q.interpolate((s0 + l * u) % 1, normalized=True) for u in np.linspace(0, 1, 26)]; w, h0 = az(4, 8), az(-.01, .025); o = [h0 + .022 * math.sin(u * w + i) + .06 * u ** 3 for u in np.linspace(0, 1, 26)]; tubo([(h.x * (1 + e * 2), h.y * (1 + e * 2) + max(0, e), 0) for h, e in zip(H, o)], [.0075 * math.sin(math.pi * u) + .0006 for u in np.linspace(0, 1, 26)], v0, .08, luz=luz)
def lava(P, b, lado, A_):
    ro, ca = m_roca(), Nodos('brasa'); n = ca.n('TexNoise', ca.pos, Scale=10., Detail=3.); ca = ca.fin(ca.n('Emission', ca.colores(ca.rampa(n, .3, .7), (0, lin('#ff4a00')), (.55, lin('#ff8a10')), (1, lin('#ffd84a'))), 1.25)); I = dentro(P, .075); plano([I], m_placa('lava', distancia(I)), 0, 0, -.01)
    # marco de roca: se subdivide y se le da relieve de verdad
    o = plano([P, dentro(P, .062)], ro, .045, .012, .02); bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH'); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .009; bpy.ops.object.modifier_apply(modifier='r'); V = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', V); V = V.reshape(-1, 3); q = V + (b * 3.1, 0, 0); dz = np.stack([fbm3(q * 9 + i * 20, 3, 4) - .5 for i in range(3)], -1); V = V + dz * (.055, .055, .10); o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); o.data.update()
    for pol in o.data.polygons: pol.use_smooth = False
    tubo(dentro(P, .070), .0125, ca, .035, True); tubo(dentro(P, .070), .015, ca, .035, True, luz=True)
    # rocas partidas en las esquinas; en Atajar, púas de basalto arriba
    for x, y in P[::1 if A_ else 2]: k = .97; pedrusco((x * k, y * k), az(.045, .07), ro, .0, (az(.9, 1.5), az(.7, 1.1)))
    if b == 1 and A_:
        for x, y, a, l in ((-.30, .40, 2.1, .25), (-.13, .46, 1.8, .22), (.30, .40, 1.04, .25), (.13, .46, 1.34, .22), (-.42, -.32, 3.9, .15), (.42, -.32, -.76, .15)): cristal((x, y), (math.cos(a), math.sin(a)), l, .062, ro, .0, 4, .5)
    elif A_:
        for y, a, l in ((.34, .55, .22), (.12, .2, .15), (-.34, -.5, .18)): cristal((lado * .44, y), (lado * math.cos(a), math.sin(a)), l, .055, ro, 0, 4, .5)
    fu, f2 = m_llama([(0, '#ffe07a'), (.3, '#ff9a1c'), (.7, '#ff4a06'), (1, '#c01000')], 1.15), m_llama([(0, '#fff3b0'), (.35, '#ffb52a'), (1, '#ff4a06')], 1.5)
    for luz in (False, True):
        for p, m in borde(P, 26):
            if p[1] > .12 or (lado and A_ and p[0] * lado > .3): llama(p - m * .03, m * .35 + np.array([0, 1]), az(.07, .17), az(.022, .04), f2 if luz else fu, -.06, luz)
def tormenta(P, b, lado, A_):
    me, ne, bl = m_metal(), emisor('neon', '#d9c8ff', '#6a2cff', 2.6), emisor('rayo', '#ffffff', '#8c7bff', 4.2); plano([dentro(P, .05)], m_placa('tormenta', distancia(dentro(P, .05))), 0, 0, -.01); plano([P, dentro(P, .058)], me, .03, .014, .02); tubo(dentro(P, .066), .0065, ne, .05, True, suave=False); tubo(dentro(P, .004), .0045, ne, .055, True, suave=False)
    # esquirlas afiladas detrás del marco: grandes en las esquinas de fuera
    es = Nodos('esquirla'); f = es.n('LayerWeight', .5).outputs['Facing']; q = es.n('BsdfPrincipled', Base_Color=es.mezcla(f, lin('#3a2fd0'), lin('#a9b4ff')), Metallic=.4, Roughness=.15, Alpha=.92); es.pon(q.inputs['Emission Color'], lin('#5a4cff')); es.pon(q.inputs['Emission Strength'], .55); es = es.fin(q)
    G = [(.42, .36, .75, .27), (.32, .40, 1.1, .17), (.48, -.24, -.5, .16)] if b == 1 and A_ else [(.40, .33, .8, .30), (.30, .40, 1.15, .20), (.50, .08, .2, .17), (.40, -.36, -.7, .17)] if A_ else [(.44, .40, .9, .15), (.46, -.34, -.6, .11)]
    for x, y, a, l in G:
        for s in ((-1, 1) if not lado or not A_ else (lado,)): cristal((s * x + (0 if A_ else .13 * y), y), (s * math.cos(a), math.sin(a)), l, .045 if A_ else .028, es, -.05, 3, .25)
    # remates con luz en las esquinas
    for x, y in P[::2]: plano([[(x, y + .035), (x + .024, y), (x, y - .035), (x - .024, y)]], ne, .02, .003, .06)
    V = [np.array(p) for p in P]; k = len(V)
    for i in range(0, k, 2): rayo(V[i], V[(i + 1) % k] * 1.03, bl, .09, .0045, 1)
    for i in range(k):
        p, q = V[i], V[(i + 1) % k]; rayo(p, q * 1.02, bl, .12, .0085, 1, True, .22)
        if i % 2 == 0: u = p / np.linalg.norm(p); rayo(p * .98, p + u * az(.13, .19), bl, .12, .008, 1, True, .2)
def oro(P, b, lado, A_):
    m, ge, br = m_oro(), Nodos('gema'), emisor('brillo', '#fffbe8', '#ffc23a', 3.2); ge = ge.fin(ge.n('BsdfPrincipled', Base_Color=lin('#ff8a00'), Roughness=.05, Metallic=.3)); I = dentro(P, .055); plano([I], m_placa('oro', distancia(I)), 0, 0, -.01); plano([P, dentro(P, .064)], m, .022, .021, .02); tubo(dentro(P, .088), .0065, m, .015, True, suave=False); tubo(dentro(P, .028), .009, m, .062, True, suave=False)
    if A_:
        if b == 1:
            corona(0, .425, .37, m, .10, ge)
            for s in (-1, 1):
                for i in range(6): u = i / 5; p = (s * (.12 + .31 * math.sin(u * 1.62)), -.53 + .50 * u); a = .30 + .75 * u; hoja(p, a if s > 0 else math.pi - a, .25 - .03 * u, .046 * s, m, .055 + .012 * i)
        else:
            for i in range(7): u = i / 6; a = -.35 + 1.45 * u; hoja((lado * (.36 + .06 * math.sin(math.pi * u)), -.36 + .54 * u), a if lado > 0 else math.pi - a, .24 + .07 * math.sin(math.pi * u), .054 * lado, m, .0 + .012 * i)
    else:
        corona(.055, .455, .23, m, .08); L, R = (-.47 - .055, -.38), (.47 - .055, -.38); plano([[(L[0], L[1]), (R[0], R[1]), (R[0] - .10, -.545), (L[0] + .10, -.545)]], m, .03, .02, .035)
        for x in (-.16, -.05, .06): plano([[(x, -.43), (x + .04, -.465), (x, -.50), (x - .04, -.465)]], ge, .01, .004, .09)
    tubo(dentro(P, .028), .011, br, .07, True, luz=True, suave=False)
    for i, (p, _) in enumerate(borde(P, 5)): estrella(p[0], p[1], az(.07, .13), br)
def hielo(P, b, lado, A_):
    hi, ni, br = m_hielo(), m_nieve(), emisor('frio', '#ffffff', '#7fd0ff', 2.8); I = dentro(P, .05); plano([I], m_placa('hielo', distancia(I)), 0, 0, -.01); plano([P, dentro(P, .066)], hi, .03, .022, .02); tubo(dentro(P, .012), .005, br, .06, True, suave=False)
    for p, m in borde(P, 44 if A_ else 30):
        # cristales de cuarzo alrededor: largos hacia fuera y hacia arriba en el grupo del arquero; costra corta en el del pateador
        s = max(0, p[0] * lado) * .42 if lado else abs(p[0]) * .16; k = (.07 + max(0, p[1]) * .20 + s) if A_ else .05 + max(0, p[1]) * .05
        if p[1] < -.33: cristal(p, (az(-.08, .08), -1), az(.07, .16) if A_ else az(.05, .10), az(.012, .02), hi, .0, 5, .2)
        else: cristal(p - m * .03, m + rnd.normal(size=2) * .28 + np.array([0, .35]), k * az(.75, 1.45), az(.022, .045) * (1 if A_ else .8), hi, az(-.05, .03))
    for i in range(9 if A_ else 16):
        x = az(-.40, .40); y = max([q for q in [Polygon(P).exterior.interpolate(u, normalized=True) for u in np.linspace(0, 1, 200)] if abs(q.x - x) < .02], key=lambda q: q.y if A_ or i % 2 else -q.y, default=None)
        if y is not None: bpy.ops.mesh.primitive_uv_sphere_add(radius=az(.022, .042), location=(x, y.y - (.0 if y.y > 0 else -.012), .055)); q = bpy.context.object; q.scale = (1.6, .62, .7); bpy.ops.object.shade_smooth(); mete(q, ni)
    # escarcha en ramas que entra desde el borde al pulsar
    for p, m in borde(dentro(P, .05), 15):
        d = -m; l = az(.09, .17); tubo([p, p + d * l], [.0065, .001], br, .1, luz=True)
        for u in (.3, .5, .7):
            for s in (-1, 1): w = np.array([d[0] * .5 - s * d[1] * .86, d[1] * .5 + s * d[0] * .86]); tubo([p + d * l * u, p + d * l * u + w * l * .42 * (1 - u * .8)], [.0045, .0008], br, .1, luz=True)
    for p, m in borde(P, 4): q = p + m * .10; copo(q[0], q[1], az(.045, .065), br)

# ---------- render ----------
FONDO = {'espectral': '#2c1458', 'lava': '#4a2a1a', 'tormenta': '#8f86ff', 'oro': '#d9b47c', 'hielo': '#7ab0ea'}; HALO = {'espectral': (15, .75), 'lava': (13, .55), 'tormenta': (12, .7), 'oro': (10, .35), 'hielo': (12, .5)}
def escena(k):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 8 if BORRADOR else 48; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.cycles.transparent_max_bounces = 24; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']
    # cielo de estudio: bandas claras y oscuras para que el metal y el hielo tengan qué reflejar
    g = t.nodes.new('ShaderNodeTexCoord'); s = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; t.links.new(g.outputs['Generated'], s.inputs[0]); t.links.new(s.outputs[1], mr.inputs[0]); t.links.new(mr.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements; c = lin(FONDO[k]); f = lambda q: tuple(min(1, x * q) for x in c[:3]) + (1,)
    e[0].color = f(.12); e[1].color = f(1.2)
    for p, q in ((.40, .25), (.52, 1.6), (.60, .4), (.78, 2.6), (.86, .7)): x = e.new(p); x.color = f(q)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = CELDA; o = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(o); o.location = (0, 0, 5); sc.camera = o
    L = [luz('a', (-1.6, 2.2, 2.6), (0, 0, 0), 60, 1.), luz('b', (1.9, 1.2, 1.4), (0, 0, 0), 24, .5, tuple(c[:3]) if k != 'oro' else (1, .9, .7)), luz('c', (.3, -2.4, 1.6), (0, 0, 0), 14, 1.2)]; return sc, bg, L
def toma(px): sc = bpy.context.scene; sc.render.resolution_x = sc.render.resolution_y = px; sc.render.filepath = TMP; bpy.ops.render.render(write_still=True); return np.asarray(Image.open(TMP).convert('RGBA')).astype(np.float32) / 255
def pinta(k, grupo, b):
    global rnd
    limpia(); LUZ.clear(); rnd = np.random.default_rng({'espectral': 3, 'lava': 5, 'tormenta': 8, 'oro': 2, 'hielo': 11}[k] * 10 + b + (5 if grupo == 'atq' else 0)); sc, bg, L = escena(k); A_ = grupo == 'def'; P = F[k]['v'][b] if not A_ else F[k]['sj'] if b == 1 else F[k]['dl'] if b == 0 else voltea(F[k]['dl']); globals()[k](P, b, b - 1 if A_ else 0, A_)
    base = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and o not in LUZ]
    for o in LUZ: o.hide_render = True
    I = toma(PX)
    # solo lo que emite: sirve para el resplandor de alrededor
    for l in L: l.hide_render = True
    bg.inputs[1].default_value = 0; E = toma(PX)
    for o in base: o.hide_render = True
    for o in LUZ: o.hide_render = False
    Z = toma(PXL); s, q = HALO[k]
    def con_halo(I, E, s, q):
        """el resplandor va detrás del marco. Se desvanece antes del borde de la casilla"""
        p = E[..., :3] * E[..., 3:]; h = sum(np.stack([gaussian_filter(p[..., i], s * f) for i in range(3)], -1) * w for f, w in ((.35, .8), (1, 1.3))) * q; n = len(I); y, x = np.mgrid[:n, :n] / (n - 1) * 2 - 1; h *= ss(1., .78, np.maximum(abs(x), abs(y)))[..., None]; ah = np.clip(h.max(-1), 0, 1); c = h / np.maximum(h.max(-1, keepdims=True), 1e-4); a = I[..., 3]; t = a + ah * (1 - a); rg = (I[..., :3] * a[..., None] + c * (ah * (1 - a))[..., None]) / np.maximum(t, 1e-4)[..., None]; return np.concatenate([rg, t[..., None]], -1) * 255
    return con_halo(I, E, s * PX / 336, q), con_halo(Z, Z, s * PXL / 336, q * 1.5)
if __name__ == '__main__':
    for k in [a for a in sys.argv[1:] if a in F] or list(F):
        for g in [a for a in sys.argv[1:] if a in ('def', 'atq')] or ('def', 'atq'):
            T = [pinta(k, g, b) for b in range(3)]
            for i, suf in ((0, ''), (1, '_luz')): r = os.path.join(SAL, f'{k}_{g}{suf}.webp'); Image.fromarray(np.clip(np.concatenate([t[i] for t in T], 1), 0, 255).astype(np.uint8)).save(r, quality=84, method=6, alpha_quality=90); print('TIRA', os.path.basename(r), os.path.getsize(r))
