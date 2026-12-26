"""Ambiente de día renderizado con Cycles: baldosa de césped con briznas modeladas, árboles (sprites con transparencia)
   y cielo con nubes volumétricas.   python 04_ambiente.py [cesped] [arboles] [cielo]"""
import bpy, sys, os, math, tempfile
import numpy as np
from mathutils import Vector, Matrix
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.dirname(os.path.abspath(__file__)); TX = os.path.join(HERE, '..', 'assets', 'textures'); TMP = tempfile.mkdtemp()
SUN = Vector((.50, -.42, .70)).normalized()          # hacia el sol, en ejes de Blender (en el juego: .50, .70, .42)
Q = sys.argv[1:]
def scene(w, h, size, spp=24, alpha=False, view='Standard'):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.film_transparent = alpha
    sc.view_settings.view_transform = view; sc.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'; c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = size
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; return sc, c, wd.node_tree.nodes['Background']
def shot(sc, n): p = os.path.join(TMP, n + '.png'); sc.render.filepath = p; bpy.ops.render.render(write_still=True); return np.asarray(Image.open(p), np.float32)
def mesh(name, V, F, col=None, mat=None):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if col is not None: a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel())
    if mat: me.materials.append(mat)
    return o
def vmat(name, emit=False, trans=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; a = n.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; out = n.nodes['Material Output']
    if emit: e = n.nodes.new('ShaderNodeEmission'); g = n.nodes.new('ShaderNodeNewGeometry'); mp = n.nodes.new('ShaderNodeVectorMath'); mp.operation = 'MULTIPLY_ADD'; mp.inputs[1].default_value = (.5, .5, .5); mp.inputs[2].default_value = (.5, .5, .5); n.links.new(g.outputs['Normal'], mp.inputs[0]); n.links.new(mp.outputs[0], e.inputs[0]); n.links.new(e.outputs[0], out.inputs[0]); return m
    d = n.nodes.new('ShaderNodeBsdfDiffuse'); n.links.new(a.outputs[0], d.inputs[0])
    if trans: t = n.nodes.new('ShaderNodeBsdfTranslucent'); n.links.new(a.outputs[0], t.inputs[0]); x = n.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = trans; n.links.new(d.outputs[0], x.inputs[1]); n.links.new(t.outputs[0], x.inputs[2]); n.links.new(x.outputs[0], out.inputs[0])
    else: n.links.new(d.outputs[0], out.inputs[0])
    return m

def cesped(N=1024, S=1.0):
    """1 m² de césped real, repetible: color (con oclusión) + normal. Se guarda en una sola imagen: arriba color, abajo normal."""
    r = np.random.default_rng(2); n = 30000; sc, cam, bg = scene(N, N, S, 20); cam.location = (0, 0, 2); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.15
    V, F, C = [], [], []; pal = np.array([(.115, .235, .040), (.150, .290, .050), (.085, .180, .030), (.230, .290, .080), (.330, .290, .130)])
    px, py = r.random(n) * S - S / 2, r.random(n) * S - S / 2; clump = r.random((9, 9))
    for i in range(n):
        cl = clump[int((px[i] / S + .5) * 9) % 9, int((py[i] / S + .5) * 9) % 9]; k = r.choice(5, p=(.36, .32, .2, .08, .04)); c = pal[k] * r.uniform(.75, 1.25); L = r.uniform(.022, .05) * (.8 + .4 * cl); w = r.uniform(.0011, .0021); a = r.uniform(0, 6.283) + cl * 2; bend = r.uniform(.35, 1.25); d = np.array((math.cos(a), math.sin(a))); s = np.array((-d[1], d[0]))
        for ox in ((0,) + ((S,) if px[i] < -S / 2 + .06 else ()) + ((-S,) if px[i] > S / 2 - .06 else ())):
            for oy in ((0,) + ((S,) if py[i] < -S / 2 + .06 else ()) + ((-S,) if py[i] > S / 2 - .06 else ())):
                b = len(V); o = np.array((px[i] + ox, py[i] + oy))
                for j, (t, ww) in enumerate(((0, 1), (.4, .95), (.75, .7), (1, .05))):
                    p = o + d * L * t * math.sin(bend * t); z = L * t * math.cos(bend * t); tw = s * w * ww
                    V += [(p[0] - tw[0], p[1] - tw[1], z), (p[0] + tw[0], p[1] + tw[1], z)]; cc = c * (.45 + .65 * t); C += [cc, cc]
                F += [(b + 2 * j, b + 2 * j + 1, b + 2 * j + 3, b + 2 * j + 2) for j in range(3)]
    o = mesh('briznas', V, F, np.array(C), vmat('g')); q = .7 * S; g = mesh('tierra', [(-q, -q, 0), (q, -q, 0), (q, q, 0), (-q, q, 0)], [(0, 1, 2, 3)], np.array([(.10, .11, .035)] * 4), o.data.materials[0])
    a = shot(sc, 'cesped'); m = vmat('n', True)
    for ob in (o, g): ob.data.materials[0] = m
    sc.view_settings.view_transform = 'Raw'; sc.cycles.samples = 8; b = shot(sc, 'normal')
    lum = a.mean(-1, keepdims=True); Image.fromarray(a.astype(np.uint8)).save(os.path.join(TX, 'cesped_color.webp'), quality=88)
    nz = np.clip(b, 0, 255); nz[..., 2] = np.clip(lum[..., 0] * 1.5, 0, 255); Image.fromarray(nz.astype(np.uint8)).save(os.path.join(TX, 'cesped_detalle.webp'), quality=86); print('cesped medio', a.reshape(-1, 3).mean(0))

def arbol(kind, seed, r):
    """tronco y ramas por recursión, hojas como láminas pequeñas"""
    V, F, C = [], [], []; tips = []
    def limb(a, b, r0, r1):
        d = (b - a); z = d.normalized(); x = z.orthogonal().normalized(); y = z.cross(x); n = len(V); br = np.array((.13, .10, .075)) * r.uniform(.8, 1.2)
        for p, rr in ((a, r0), (b, r1)):
            for k in range(7): t = 2 * math.pi * k / 7; V.append(tuple(p + (x * math.cos(t) + y * math.sin(t)) * rr)); C.append(br)
        for k in range(7): F.append((n + k, n + (k + 1) % 7, n + 7 + (k + 1) % 7, n + 7 + k))
    def grow(a, d, L, rad, lv):
        b = a + d * L; limb(a, b, rad, rad * .68)
        if lv == 0: tips.append(b); return
        if lv <= 2: tips.append(a.lerp(b, .7))
        for k in range(r.integers(3, 5)): q = Vector(r.normal(size=3)); e = (d * (1.0 if kind != 'alamo' else 2.2) + q * (.62 if kind != 'alamo' else .30) + Vector((0, 0, .18))).normalized(); grow(b, e, L * r.uniform(.62, .84), rad * .62, lv - 1)
    if kind == 'pino':
        limb(Vector((0, 0, 0)), Vector((0, 0, 9.4)), .17, .03)
        for i in range(230): h = r.uniform(1.0, 9.4); R = 2.3 * (1 - h / 9.9) ** .85 * r.uniform(.75, 1.05); t = r.uniform(0, 6.28); d = Vector((math.cos(t), math.sin(t), -.18)); limb(Vector((0, 0, h)), Vector((0, 0, h)) + d * R, .022, .006); tips += [Vector((0, 0, h)) + d * R * f for f in (.35, .55, .75, .95)]
        nl, spread, sz = 46, .20, .060; pal = [(.030, .075, .030), (.045, .10, .038), (.022, .055, .026)]
    else:
        # copa: racimos redondeados sobre un elipsoide; las hojas cubren la superficie de cada racimo
        hz, rx, rz, nb = dict(roble=(4.6, 2.9, 2.3, 60), ancho=(3.5, 2.7, 1.8, 54), alamo=(5.4, 1.35, 3.9, 60))[kind]; th = hz - rz * .55
        limb(Vector((0, 0, 0)), Vector((.05, 0, th * .55)), .19, .14); limb(Vector((.05, 0, th * .55)), Vector((0, .05, hz)), .14, .06)
        for i in range(nb):
            q = Vector(r.normal(size=3)).normalized() * r.uniform(.45, 1.) ** .5; c = Vector((q.x * rx, q.y * rx, hz + q.z * rz)); R = r.uniform(.42, .80) * (rx / 2.9) ** .5 * (1 - .35 * max(0, q.z))
            if i % 4 == 0: limb(Vector((.02, 0, th * r.uniform(.55, 1.))), c, .05, .015)
            for k in range(230): d = Vector(r.normal(size=3)).normalized(); tips.append(c + Vector((d.x, d.y, d.z * .8)) * R * r.uniform(.72, 1.02))
        nl, spread, sz = 5, .13, .062; pal = dict(roble=[(.085, .165, .030), (.115, .205, .040), (.060, .125, .026)], ancho=[(.12, .19, .038), (.15, .225, .05), (.085, .145, .032)], alamo=[(.10, .19, .05), (.13, .225, .06), (.07, .135, .036)])[kind]
    wood = mesh('tronco', V, F, np.array(C), vmat('w')); V, F, C = [], [], []; 
    for tp in tips[::1]:
        cc = np.array(pal[r.integers(3)]) * r.uniform(.8, 1.25)
        for k in range(nl):
            p = tp + Vector(r.normal(size=3)) * spread * .55; x = Vector(r.normal(size=3)).normalized(); y = x.orthogonal().normalized(); s = sz * r.uniform(.6, 1.2); n = len(V); V += [tuple(p - x * s), tuple(p + y * s * .5), tuple(p + x * s), tuple(p - y * s * .5)]; F.append((n, n + 1, n + 2, n + 3)); C += [cc * r.uniform(.85, 1.15)] * 4
    leaf = mesh('hojas', V, F, np.array(C), vmat('l', trans=.35)); return wood, leaf
def arboles(W=512, H=640):
    atlas = np.zeros((H, W * 4, 4), np.uint8); info = []
    for i, (k, sd) in enumerate((('roble', 5), ('ancho', 11), ('alamo', 23), ('pino', 3))):
        r = np.random.default_rng(sd); sc, cam, bg = scene(W, H, 10, 28, True); bg.inputs[0].default_value = (.55, .72, 1, 1); bg.inputs[1].default_value = .75; obs = arbol(k, sd, r); P = np.array([v.co for o in obs for v in o.data.vertices]); z1 = P[:, 2].max(); w = np.abs(P[:, 0]).max() * 2; sz = max(z1 * 1.03, w * H / W * 1.03)
        cam.data.ortho_scale = sz; cam.location = (0, -40, sz / 2 - .05); cam.rotation_euler = (math.pi / 2, 0, 0); l = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); l.data.energy = 4.2; l.data.angle = .02; l.data.color = (1, .95, .86); l.rotation_euler = Vector((.55, -.55, .7)).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(l)
        a = shot(sc, k); atlas[:, i * W:(i + 1) * W] = a.astype(np.uint8); info.append(round(sz, 2)); print(k, sz, len(obs[1].data.polygons))
    # el color se extiende bajo la transparencia para que no salgan bordes negros al reducir
    from scipy.ndimage import distance_transform_edt
    idx = distance_transform_edt(atlas[..., 3] < 90, return_distances=False, return_indices=True); atlas[..., :3] = atlas[..., :3][idx[0], idx[1]]
    Image.fromarray(atlas).save(os.path.join(TX, 'arboles.webp'), quality=86, exact=True)

def cielo(W=3072, H=768):
    """nubes por marcha de rayos en un ruido 3D repetible; v = raíz de la elevación (más detalle cerca del horizonte)"""
    r = np.random.default_rng(12); M = 96
    def tile(f):
        g = r.random((f, f, f)).astype(np.float32); x = np.arange(M) / M * f; i = x.astype(int); t = x - i; t = t * t * (3 - 2 * t); a = i % f; b = (i + 1) % f; o = g
        for ax in range(3):
            sh = [1, 1, 1]; sh[ax] = M; tt = t.reshape(sh); o = np.take(o, a, ax) * (1 - tt) + np.take(o, b, ax) * tt
        return o.astype(np.float32)
    n3 = tile(4) * .50 + tile(8) * .25 + tile(16) * .13 + tile(32) * .08 + tile(48) * .04
    from scipy.ndimage import map_coordinates
    samp = lambda x, y, z: map_coordinates(n3, [np.broadcast_to(q * M, x.shape) for q in (x, y, z)], order=1, mode='grid-wrap')
    w, h = W // 2, H // 2; az = (np.arange(w) + .5) / w * 2 * math.pi; el = ((np.arange(h) + .5) / h) ** 2 * math.pi / 2; A, E = np.meshgrid(az, el); d = np.stack([np.sin(A) * np.cos(E), np.sin(E), np.cos(A) * np.cos(E)], -1).astype(np.float32); sun = np.array((.50, .70, .42)); sun /= np.linalg.norm(sun)
    y = np.maximum(d[..., 1], .012); T = np.ones((h, w), np.float32); L = np.zeros((h, w), np.float32); ST = 14; B0, TH = 1.0, .42; sc = .17
    def dens(x, yy, z):
        k = (yy - B0) / TH; cov = samp(x * sc * .5 + .1, z * sc * .5 + .3, np.zeros_like(x) + .2); s = samp(x * sc * 1.6, z * sc * 1.6, yy * sc * 2.4) * .62 + samp(x * sc * 5.1 + .4, z * sc * 5.1, yy * sc * 6.) * .38
        return np.clip((s * .55 + cov * .75) - .715 - .16 * k ** 2 - .10 * (1 - k) ** 6, 0, 1) * 9
    for i in range(ST):
        yy = B0 + TH * (i + .5) / ST; t = yy / y; m = t < 40; x, z = d[..., 0] * t, d[..., 2] * t; D = np.where(m, dens(x, yy, z), 0); s = 0
        for q in (.05, .14, .28): s = s + np.where(m, dens(x + sun[0] * q, yy + sun[1] * q, z + sun[2] * q), 0)
        lt = np.exp(-s * .55) * .85 + .15 * np.exp(-s * .1); a = 1 - np.exp(-D * TH / ST * 14); L += T * a * lt; T *= 1 - a
    mu = (d * sun).sum(-1); e = np.sin(E); base = np.stack([.13 + .42 * np.exp(-e * 5.5), .32 + .38 * np.exp(-e * 4.6), .72 + .20 * np.exp(-e * 4)], -1); base += (np.clip(mu, 0, 1) ** 24 * .16)[..., None] * np.array((1, .92, .75)); haze = np.exp(-e * 9)[..., None]
    cl = np.array((.60, .68, .80)) * .72 * (1 - T)[..., None] + L[..., None] * np.array((1.0, .97, .92)) * .72; c = base * T[..., None] + cl; c = c * (1 - .55 * haze) + np.array((.70, .80, .90)) * .55 * haze
    im = Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[::-1]).resize((W, H), Image.BICUBIC); im.save(os.path.join(TX, 'cielo.webp'), quality=88)

for n, f in (('cesped', cesped), ('arboles', arboles), ('cielo', cielo)):
    if not Q or n in Q: f()
