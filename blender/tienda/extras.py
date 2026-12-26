"""Destellos de atajada (hojas de 4 sprites), marcos de tarjeta, estadios y fotos de celebraciones y paquetes.
   python blender/tienda/extras.py  destellos | tarjetas | estadios | festejos | paquetes  [nombre ...]"""
from comun import *
import bmesh
from mathutils import Vector, Matrix
from PIL import ImageFilter
def emisor(nombre, col, fuerza=1.):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); e = n.nodes.new('ShaderNodeEmission'); o = n.nodes.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value = (*lin(col), 1); e.inputs[1].default_value = fuerza; n.links.new(e.outputs[0], o.inputs[0]); return m
def lin(h): v = rgb(h) / 255; return tuple(np.where(v < .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4))
def mat(nombre, col, ru=.5, me=0., luz=0., tr=0., relieve=0., esc=8., col2=None):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lin(col), 1); b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = me; b.inputs['Transmission Weight'].default_value = tr; b.inputs['IOR'].default_value = 1.31; b.inputs['Emission Color'].default_value = (*lin(col), 1); b.inputs['Emission Strength'].default_value = luz
    if relieve or col2:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = esc; t.inputs['Detail'].default_value = 6
        if relieve: q = n.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = relieve; n.links.new(t.outputs[0], q.inputs['Height']); n.links.new(q.outputs[0], b.inputs['Normal'])
        if col2: r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .4; r.color_ramp.elements[1].position = .62; r.color_ramp.elements[0].color = (*lin(col), 1); r.color_ramp.elements[1].color = (*lin(col2), 1); n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs['Base Color'])
    return m
def obj(nombre, bm, m, suave=False):
    me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = suave
    return o
def prisma(pol, h, bisel=.01, z=0.):
    """polígono (x, z) extruido hacia la cámara (-y) con canto biselado"""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, z, y)) for x, y in pol]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); vs = [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.translate(bm, verts=vs, vec=(0, -h, 0)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bisel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if all(v in vs for v in e.verts)], offset=bisel, segments=3, affect='EDGES', profile=.6)
    return bm
def tubo(pts, r, m, nombre='t', cierra=False):
    c = bpy.data.curves.new(nombre, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = cierra
    for i, p in enumerate(pts): q = p if len(p) > 3 else (*p, 1.); s.points[i].co = (*q[:3], 1); s.points[i].radius = q[3]
    o = bpy.data.objects.new(nombre, c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def bola(p, r, m, u=24, v=14, esc=None): bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r); o = obj('b', bm, m, True); o.location = p; o.scale = esc or (1, 1, 1); return o
def plana(W, H, alto, muestras=24):
    """cámara ortográfica de frente"""
    estudio((0, -10, 0), (0, 0, 0), 50, W=W, H=H, muestras=muestras, esc=2.4); c = bpy.context.scene.camera.data; c.type = 'ORTHO'; c.ortho_scale = alto * max(1, W / H) if W >= H else alto; c.clip_end = 100
def rinde(ruta): bpy.context.scene.render.filepath = ruta; bpy.ops.render.render(write_still=True); return Image.open(ruta).convert('RGBA')

# ---------- destellos ----------
def resplandor(im, r, k): g = np.asarray(im.filter(ImageFilter.GaussianBlur(r)), np.float32); a = np.asarray(im, np.float32); return a, g, k
def halo(im, col, r=12, k=.8):
    """suma un halo de color alrededor de la forma"""
    a = np.asarray(im, np.float32) / 255; al = np.asarray(im.getchannel('A').filter(ImageFilter.GaussianBlur(r)), np.float32) / 255 * k; c = rgb(col) / 255; o = a[..., 3] + al * (1 - a[..., 3]); q = (a[..., :3] * a[..., 3:] + c * (al * (1 - a[..., 3]))[..., None]) / np.maximum(o, 1e-4)[..., None]; return Image.fromarray(np.uint8(np.clip(np.dstack([q, o]), 0, 1) * 255))
def llama(s, k=1.):
    """lengua de fuego: gota retorcida con tres capas de color"""
    for e, c, f in ((1., '#e03208', 1.), (.72, '#ff8a14', 1.2), (.44, '#ffe07a', 1.4)):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=36, radius=1)
        for v in bm.verts: t = (v.co.z + 1) / 2; w = (math.sin(math.pi * min(1, t ** .62)) ** .8) * (1 - .3 * t); a = math.atan2(v.co.y, v.co.x); q = .42 * e * w * (1 + .22 * math.sin(a * 3 + s + t * 7)); v.co = Vector((q * math.cos(a) + .20 * math.sin(t * 5 + s) * t * k, q * math.sin(a) - (1 - e), -.85 + 1.75 * t * (.55 + .45 * e)))
        obj('l', bm, emisor('l', c, f), True)
def copo(rm=.8, m=None):
    for i in range(6):
        t = math.pi / 3 * i; d = Vector((math.sin(t), 0, math.cos(t))); tubo([d * .06, d * rm], .035, m)
        for q, l in ((.35, .22), (.58, .18), (.75, .10)):
            for s in (-1, 1): e = Matrix.Rotation(s * math.pi / 3, 3, 'Y') @ d; tubo([d * rm * q / .8 * .95, d * rm * q / .8 * .95 + e * l], .026, m)
def astilla(s, m):
    r = np.random.default_rng(s); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=6, radius1=.26, radius2=.16, depth=.8, cap_ends=True)
    for v in bm.verts: v.co += Vector(r.uniform(-.05, .05, 3))
    q = bmesh.ops.extrude_discrete_faces(bm, faces=[f for f in bm.faces if len(f.verts) == 6]); [bmesh.ops.translate(bm, verts=f.verts[:], vec=f.normal * .38) or bmesh.ops.scale(bm, verts=f.verts[:], vec=(.06, .06, 1), space=Matrix.Translation(-f.calc_center_median())) for f in q['faces']]; o = obj('a', bm, m); o.rotation_euler = (.4, .5, .3)
def descarga(s, m, m2):
    r = np.random.default_rng(s); p = [np.array((-.05, 0, .92))]
    while p[-1][2] > -.85: p.append(p[-1] + np.array((r.uniform(-.24, .24) - .35 * p[-1][0], 0, -r.uniform(.12, .24))))
    tubo([(*q, 1 - .55 * i / len(p)) for i, q in enumerate(p)], .050, m)
    for i in range(1, len(p) - 1, 2):
        q = [p[i]]; g = r.choice((-1, 1))
        for _ in range(4): q.append(q[-1] + np.array((g * r.uniform(.06, .17), 0, -r.uniform(.02, .15))))
        tubo([(*a, 1 - .22 * j) for j, a in enumerate(q)], .026, m2)
def estrella(n, r0, r1, m, h=.18):
    bm = bmesh.new(); L = [bm.verts.new((math.sin(math.pi * i / n) * (r0 if i % 2 == 0 else r1), 0, math.cos(math.pi * i / n) * (r0 if i % 2 == 0 else r1))) for i in range(2 * n)]; a = bm.verts.new((0, -h, 0))
    for i in range(2 * n): bm.faces.new([L[i], L[(i + 1) % (2 * n)], a])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return obj('e', bm, m)
def moneda(g):
    m = mat('oro', '#ffb42a', .22, 1); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=64, radius1=.78, radius2=.78, depth=.16, cap_ends=True, matrix=Matrix.Rotation(math.pi / 2, 4, 'X')); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and any(len(f.verts) > 10 for f in e.link_faces)], offset=.035, segments=3, affect='EDGES'); o = obj('m', bm, m); e = estrella(5, .48, .20, mat('oro2', '#ffd878', .16, 1), .10); e.location = (0, -.08, 0); e2 = estrella(5, .48, .20, e.data.materials[0], .10); e2.location = (0, .08, 0); e2.rotation_euler = (0, 0, math.pi)
    t = tubo([(.66 * math.cos(a), -.085, .66 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 48)[:-1]], .028, m, cierra=True); c = bpy.data.objects.new('c', None); bpy.context.collection.objects.link(c)
    for x in (o, e, e2, t): x.parent = c
    c.rotation_euler = (.15, .1, g)
def papel(s): bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=20, y_segments=5, size=1); [setattr(v, 'co', Vector((v.co.x * .75, .28 * math.sin(v.co.x * 5 + s), v.co.y * .22 + .20 * math.sin(v.co.x * 2.4 + s)))) for v in bm.verts]; m = mat('p', '#ffc84a', .25, 1); obj('p', bm, m, True)
DEST = dict(
 llamas=[lambda: llama(0.), lambda: llama(2.1, 1.4), lambda: llama(4., .5), lambda: [bola((a, 0, b), r, emisor('x', c, 1.2)) for a, b, r, c in ((0, 0, .16, '#ffd25a'), (.42, .3, .10, '#ff8a14'), (-.38, .42, .09, '#ff6a10'), (-.30, -.42, .12, '#ff8a14'), (.36, -.36, .07, '#ffd25a'), (.05, .66, .06, '#ff6a10'))]],
 escarcha=[lambda: copo(.86, mat('n', '#dff5ff', .15, .1, .55)), lambda: astilla(1, mat('h', '#a9e0ff', .08, .1, .25, .35)), lambda: astilla(5, mat('h', '#e6f8ff', .10, .1, .25, .35)), lambda: copo(.55, mat('n', '#9adcff', .15, .1, .6))],
 voltaje=[lambda: descarga(2, emisor('v', '#fff8c0', 1.3), emisor('w', '#ffe63c', 1.1)), lambda: descarga(7, emisor('v', '#ffffff', 1.3), emisor('w', '#8fd8ff', 1.1)), lambda: descarga(11, emisor('v', '#fff8c0', 1.3), emisor('w', '#ffe63c', 1.1)), lambda: estrella(9, .85, .24, emisor('v', '#ffe63c', 1.2), 0)],
 estelar=[lambda: estrella(4, .92, .13, emisor('v', '#ffffff', 1.2), 0), lambda: estrella(5, .85, .36, mat('e', '#ff7ad8', .2, .2, .6), .3), lambda: (bola((0, 0, 0), .42, mat('pl', '#8a5bff', .4, 0, .35, col2='#ff8ad8', esc=3)), tubo([(.88 * math.cos(a), .55 * math.sin(a), .24 * math.sin(a) + .22 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 60)[:-1]], .045, mat('an', '#62e6ff', .3, 0, .8), cierra=True)), lambda: estrella(8, .80, .12, emisor('v', '#8ff0ff', 1.2), 0)],
 oro=[lambda: moneda(.25), lambda: moneda(.95), lambda: moneda(-.6), lambda: papel(.4)])
HAL = dict(llamas=('#ff5a10', 13, .75), escarcha=('#8fd8ff', 9, .55), voltaje=('#5cc0ff', 13, .9), estelar=('#b07aff', 13, .8), oro=('#ffcf5a', 7, .35))
def destello(n):
    A_ = Image.new('RGBA', (512, 512)); L = []
    for i, f in enumerate(DEST[n]): limpia(); f(); plana(256, 256, 2.3, 32 if n in ('escarcha', 'oro') else 12); im = halo(rinde(f'/tmp/d_{n}.png'), *HAL[n]); L.append(im); A_.paste(im, (i % 2 * 256, i // 2 * 256))
    A_.save(os.path.join(TEX, f'destello_{n}.webp'), quality=88, method=6); r = np.random.default_rng(3); T = Image.new('RGBA', (480, 360))          # miniatura: el mismo estallido que se ve en la atajada
    for k in range(26):
        q = k / 26; an = k * 2.399963; d = 28 + 150 * q ** .6; z = int((105 if k < 9 else 78) * (1 - .45 * q)); im = L[k % 4 if n != 'llamas' else (k % 3 if k < 17 else 3)].resize((z, z), Image.LANCZOS).rotate(-math.degrees(math.atan2(math.sin(an), math.cos(an))) - 90 if n in ('llamas', 'voltaje', 'escarcha') else r.uniform(0, 360) * (n == 'oro'), expand=True, resample=Image.BICUBIC); T.alpha_composite(im, (int(max(0, min(480 - im.width, 240 + d * 1.12 * math.cos(an) - im.width / 2))), int(max(0, min(360 - im.height, 180 + d * .84 * math.sin(an) - im.height / 2)))))
    b = Image.open(os.path.join(RAIZ, 'assets', 'tienda', 'mini', 'balon_retro.webp')).convert('RGBA').resize((150, 112), Image.LANCZOS); T.alpha_composite(b, (165, 124)); T.save(os.path.join(MINI, f'efecto_{n}.webp'), quality=86, method=6); print('destello', n, os.path.getsize(os.path.join(TEX, f'destello_{n}.webp')))

# ---------- tarjetas ----------
def marco(w, h, g, r=.10, corte=0): """anillo rectangular: contorno de fuera y de dentro"""; return w, h, g
def anillo(w, h, g, z, m, bisel=.02, ch=.14):
    """marco achaflanado de grosor g"""
    def c(a, b, k): return [(-a + k, -b), (a - k, -b), (a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k)]
    O, I = c(w, h, ch), c(w - g, h - g, ch * .7); bm = bmesh.new(); P = [[bm.verts.new((x, y, zz)) for x, zz in L] for L, y in ((O, 0), (O, -z), (I, -z), (I, 0))]
    for a, b in zip(P, P[1:] + P[:1]):
        for i in range(8): bm.faces.new([a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if all(v.co.y < -z * .9 for v in e.verts)], offset=bisel, segments=3, affect='EDGES'); return obj('marco', bm, m)
def borde_pts(w, h, n): s = np.linspace(0, 4, n, endpoint=False); return [((-w + 2 * w * (t % 1), h) if t < 1 else (w, h - 2 * h * (t % 1)) if t < 2 else (w - 2 * w * (t % 1), -h) if t < 3 else (-w, -h + 2 * h * (t % 1))) for t in s]
def placa_nombre(m, mb): obj('pl', prisma([(-.86, -1.30), (.86, -1.30), (.94, -1.12), (.86, -.94), (-.86, -.94), (-.94, -1.12)], .20, .03), m); tubo([(x, -.21, z) for x, z in ((-.80, -1.255), (.80, -1.255), (.875, -1.12), (.80, -.985), (-.80, -.985), (-.875, -1.12))], .012, mb, cierra=True)
def t_lava():
    ro = mat('roca', '#2a2320', .9, 0, 0, relieve=.9, esc=14); lu = mat('lava', '#ff5a0a', .5, 0, 2.2); r = np.random.default_rng(4); anillo(.97, 1.37, .15, .06, lu, .01)
    for i, (x, z) in enumerate(borde_pts(.92, 1.32, 46)):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.115 * r.uniform(.75, 1.25)); [setattr(v, 'co', v.co * (1 + .30 * (r.random() - .5))) for v in bm.verts]; o = obj('r', bm, ro); o.location = (x + r.uniform(-.02, .02), -.10, z + r.uniform(-.02, .02)); o.rotation_euler = r.uniform(0, 6, 3); o.scale = (1, .8, 1)
    placa_nombre(ro, lu)
    for x in (-.55, -.18, .22, .60): astil = prisma([(x - .13, 1.28), (x + .13, 1.28), (x + .03 * math.copysign(1, x), 1.28 + .30 - abs(x) * .25)], .16, .02); obj('p', astil, ro)
def t_cosmos():
    ch = mat('ch', '#2a1a6a', .25, .8); cy = mat('cy', '#4fe0ff', .3, 0, 2.2); ma = mat('ma', '#ff5fd0', .3, 0, 2.0); anillo(1.0, 1.40, .13, .14, ch, .03, .26); tubo([(x, -.15, z) for x, z in ((-.70, -1.33), (.70, -1.33), (.935, -1.10), (.935, 1.10), (.70, 1.33), (-.70, 1.33), (-.935, 1.10), (-.935, -1.10))], .014, cy, cierra=True)
    for g, m in ((.35, ma), (-.35, cy)): tubo([(1.02 * math.cos(a) * math.cos(g) - .30 * math.sin(a) * math.sin(g), -.18 - .25 * math.sin(a), 1.20 + 1.02 * math.cos(a) * math.sin(g) * .35 + .16 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 80)[:-1]], .011, m, cierra=True)
    bola((0, -.22, 1.24), .17, mat('pl', '#ff7ad8', .35, 0, .25, col2='#7a4bff', esc=4)); placa_nombre(ch, ma)
    for x, z in ((-.98, .5), (.98, .5), (-.98, -.4), (.98, -.4)): o = estrella(4, .16, .05, cy, .06); o.location = (x, -.16, z)
def t_real():
    o = mat('oro', '#ffb42a', .20, 1, relieve=.08, esc=30); gr = mat('granate', '#6a1028', .35, .1); an = anillo(1.0, 1.40, .17, .12, o, .035, .10); anillo(.955, 1.355, .075, .145, gr, .01, .08)
    for x, z in borde_pts(.915, 1.315, 60): bola((x, -.155, z), .021, o, 12, 8)
    for sx in (-1, 1):
        for sz in (-1, 1): 
            for k in range(3): a0 = math.radians(20 + 35 * k); tubo([(sx * (.90 - .30 * t * math.cos(a0) + .06 * math.sin(t * 5)), -.17, sz * (1.30 - .30 * t * math.sin(a0) + .05 * math.sin(t * 6)), 1.2 - t) for t in np.linspace(0, 1, 14)], .026, o)
    obj('cor', prisma([(-.34, 1.24), (.34, 1.24), (.42, 1.56), (.20, 1.40), (0, 1.62), (-.20, 1.40), (-.42, 1.56)], .16, .025), o); [bola((x, -.12, z), .045, mat('g', c, .08, 0, .2, .3)) for x, z, c in ((-.42, 1.59, '#ff3050'), (0, 1.65, '#ff3050'), (.42, 1.59, '#ff3050'))]; [bola((x, -.17, 1.30), .034, mat('g', '#4fb4ff', .08, 0, .2, .3)) for x in (-.2, 0, .2)]; placa_nombre(gr, o)
def t_hielo():
    h = mat('h', '#9fdcff', .07, .1, .12, .25, relieve=.15, esc=5); n = mat('n', '#f2fbff', .7, relieve=.5, esc=20); az = mat('az', '#1257b0', .15, .3, .15); anillo(.98, 1.38, .13, .10, az, .02, .12); r = np.random.default_rng(9)
    for i, (x, z) in enumerate(borde_pts(.94, 1.34, 52)):
        l = r.uniform(.14, .30); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=6, radius1=.055, radius2=.0, depth=l, cap_ends=True); o = obj('c', bm, h if i % 4 else n); o.location = (x * 1.0, -.15, z); d = Vector((x * .9, -.35 + r.uniform(-.2, .2), z * .7 + r.uniform(-.3, .3))).normalized(); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    for x, l in ((-.45, .34), (-.22, .46), (0, .62), (.24, .44), (.46, .32)): obj('p', prisma([(x - .085, 1.22), (x + .085, 1.22), (x + .07, 1.22 + l * .7), (x, 1.22 + l), (x - .07, 1.22 + l * .7)], .20, .035), h)
    placa_nombre(az, h)
TARJ = dict(lava=(t_lava, ('#5a1a08', '#160b08')), cosmos=(t_cosmos, ('#3a1c8a', '#0c0626')), real=(t_real, ('#7a1430', '#24060f')), hielo=(t_hielo, ('#1c5fb0', '#071c3a')))
def tarjeta(n):
    f, (c1, c2) = TARJ[n]; limpia(); f(); plana(480, 640, 3.55, 40); bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .6; im = rinde(f'/tmp/t_{n}.png'); im.save(os.path.join(TEX, f'tarjeta_{n}.webp'), quality=88, method=6)
    Y, X = np.mgrid[0:360, 0:270]; k = np.hypot((X - 135) / 150, (Y - 130) / 230).clip(0, 1)[..., None]; B = Image.fromarray(np.uint8(rgb(c1) * (1.25 - .25 * k) * (1 - k) + rgb(c2) * k)).convert('RGBA'); ma_ = Image.new('L', (270, 360)); from PIL import ImageDraw; ImageDraw.Draw(ma_).rounded_rectangle((38, 48, 232, 318), 14, fill=255); T = Image.new('RGBA', (270, 360)); T.paste(B, (0, 0), ma_)
    r = os.path.join('/tmp', 'busto.png')
    if os.path.exists(r): b = Image.open(r).convert('RGBA'); b = b.resize((230, int(230 * b.height / b.width)), Image.LANCZOS); q = Image.new('RGBA', (270, 360)); q.alpha_composite(b, (20, 84)); q.putalpha(Image.fromarray(np.minimum(np.asarray(q.getchannel('A')), np.asarray(ma_)))); T.alpha_composite(q)
    T.alpha_composite(im.resize((270, 360), Image.LANCZOS)); S_ = Image.new('RGBA', (480, 360)); S_.alpha_composite(T, (105, 0)); S_.save(os.path.join(MINI, f'tarjeta_{n}.webp'), quality=88, method=6); print('tarjeta', n, os.path.getsize(os.path.join(TEX, f'tarjeta_{n}.webp')))
def busto():
    import uniformes as U; U.arquero('arquero_a', None); U.posa(30); estudio((-.35, -3, 1.72), (0, 0, 1.50), 118, W=460, H=520, esc=1.1); bpy.context.scene.render.filepath = '/tmp/busto.png'; bpy.ops.render.render(write_still=True)

# ---------- estadios ----------
class Esc:
    """malla de colores por vértice; el alfa del color es la luz propia"""
    def __init__(s): s.V, s.F, s.C = [], [], []
    def cara(s, P, c, luz=0.): o = len(s.V); s.V += [tuple(p) for p in P]; s.F.append(tuple(range(o, o + len(P)))); s.C += [(*c, luz)] * len(P)
    def torno(s, x, y, perfil, n, col, giro=0., esc=(1, 1), ruido_=0., r=None):
        """superficie de revolución: perfil [(radio, alto, color, luz)]"""
        R_ = [[(x + p[0] * esc[0] * math.cos(t) * (1 + (r.uniform(-ruido_, ruido_) if r is not None else 0)), y + p[0] * esc[1] * math.sin(t) * (1 + (r.uniform(-ruido_, ruido_) if r is not None else 0)), p[1] + (r.uniform(-ruido_, ruido_) * p[0] * .4 if r is not None and p[1] > .5 else 0)) for t in giro + np.linspace(0, 2 * math.pi, n + 1)[:-1]] for p in perfil]
        for a, b, q in zip(R_, R_[1:], perfil):
            for i in range(n):
                k = [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]; c, l = (q[2] if q[2] is not None else col), q[3]; c = np.array(c) * (1 + (r.uniform(-.12, .12) if r is not None else 0)); s.cara(k, np.clip(c, 0, 1), l)
    def caja(s, c, d, col, giro=0., luz=0.):
        q = Matrix.Rotation(giro, 3, 'Z'); v = [Vector(c) + q @ Vector((d[0] * a, d[1] * b, d[2] * e)) for a in (-.5, .5) for b in (-.5, .5) for e in (0, 1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3)): s.cara([v[i] for i in f], col, luz)
    def obj(s, nombre='escenario'):
        me = bpy.data.meshes.new(nombre); me.from_pydata(s.V, [], s.F); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); k = 0
        for p in me.polygons:
            for l, v in zip(p.loop_indices, p.vertices): ca.data[l].color = s.C[v]
        me.color_attributes.active_color = ca; o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; v = n.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'; n.links.new(v.outputs[0], b.inputs['Base Color']); n.links.new(v.outputs[0], b.inputs['Emission Color']); q = n.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = 1.6; n.links.new(v.outputs[1], q.inputs[0]); n.links.new(q.outputs[0], b.inputs['Emission Strength']); b.inputs['Roughness'].default_value = .8; me.materials.append(m); return o
def L_(h): return np.array(lin(h))
def cordillera(E, r0, r1, alto, n, col, nieve, s, luz=None):
    """anillo de montañas de baja poligonización"""
    r = np.random.default_rng(s); A_ = np.linspace(0, 2 * math.pi, n + 1)[:-1]; z = alto * (.35 + .65 * np.abs(np.sin(A_ * 2.5 + s) * np.cos(A_ * 3.7 + s * 2)) ** .7) * r.uniform(.7, 1.15, n); z[::2] *= .55; P = [[(r_ * math.cos(a), r_ * math.sin(a), zz) for a, zz in zip(A_, h)] for r_, h in ((r0, np.zeros(n) - .5), ((r0 * .6 + r1 * .4), z * .45), (r1, z))]
    for a, b, k in zip(P, P[1:], (0, 1)):
        for i in range(n):
            j = (i + 1) % n
            for t in (((a[i], a[j], b[i])), ((a[j], b[j], b[i]))): zz = max(q[2] for q in t) / alto; c = nieve if nieve is not None and zz > .55 else col; g = luz is not None and k == 1 and r.random() < .10; E.cara(t, luz if g else np.clip(c * r.uniform(.8, 1.2), 0, 1), .8 if g else 0)
def e_volcan(E):
    ro, os_, la, am = (L_(h) for h in ('#4a3a36', '#241c1b', '#ff4a08', '#ffb030')); r = np.random.default_rng(1); cordillera(E, 62, 92, 17, 64, ro, None, 3, la)
    for y, x, k in ((118, 26, 1.), (-124, -30, .92), (20, -135, .7)):
        N = 28; H = [(52, -1), (38, 9), (27, 20), (18, 33), (11, 44), (7.5, 47)]; A_ = np.linspace(0, 2 * math.pi, N + 1)[:-1]; co = r.uniform(0, 1, N); P = [[(x + k * R_ * math.cos(a) * r.uniform(.94, 1.06), y + k * R_ * math.sin(a) * r.uniform(.94, 1.06), k * h) for a in A_] for R_, h in H]
        for q, (a, b) in enumerate(zip(P, P[1:])):
            for i in range(N): c = co[i] > .74 and q >= (co[i] * 97 % 3) // 1.2; E.cara([a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]], la if c else np.clip((ro if q % 2 else os_ * 1.6) * r.uniform(.8, 1.2), 0, 1), .95 if c else 0)
        E.cara(P[-1], am, 1.)
    for a in np.linspace(0, 2 * math.pi, 27)[:-1]:          # columnas de basalto junto al campo
        R_ = r.uniform(43, 50); x, y = R_ * math.cos(a), R_ * math.sin(a)
        for _ in range(4): dx, dy = r.uniform(-2.4, 2.4, 2); h = r.uniform(1.4, 6.5); E.torno(x + dx, y + dy, [(1.25, -.3, os_ * 1.9, 0), (1.2, h, ro * 1.35, 0), (0, h + .05, ro, 0)], 6, ro, r.uniform(0, 1))
        if r.random() < .6: E.torno(x * 1.05, y * 1.05, [(3.4, .03, la, .95), (0, .06, am, 1.)], 9, la, 0, (1, .7), .12, r)
def e_orbital(E):
    me, os_, cy, ma, bl = (L_(h) for h in ('#8d95b8', '#20264a', '#3fe0ff', '#ff4fc8', '#e8ecff')); r = np.random.default_rng(2); N = 24
    for i in range(N):          # anillo de la plataforma con arcos de luz
        a = 2 * math.pi * i / N; x, y = 46 * math.cos(a), 46 * math.sin(a); E.caja((x, y, -.2), (3.0, 11.6, 1.7), os_ * 1.7, a); E.caja((x * .965, y * .965, .6), (.25, 11.4, .35), cy if i % 2 else ma, a, 1.)
        if i % 2 == 0:
            pr = None
            for t in np.linspace(0, 1, 8):
                R_ = 47 + 5 * math.sin(t * 2.2); h = 15 * t; w = 1.5 * (1 - .7 * t); q = [(R_ * math.cos(a) - g * w * math.sin(a) + e * .8 * math.cos(a), R_ * math.sin(a) + g * w * math.cos(a) + e * .8 * math.sin(a), h) for g, e in ((-1, 0), (1, 0), (1, 1), (-1, 1))]
                if pr: [E.cara([pr[k], pr[(k + 1) % 4], q[(k + 1) % 4], q[k]], cy if k == 3 and t > .5 else me, .9 if k == 3 and t > .5 else 0) for k in range(4)]
                pr = q
            E.torno(R_ * math.cos(a), R_ * math.sin(a), [(0, 14.6, bl, 1), (.9, 15.4, bl, 1), (0, 16.3, bl, 1)], 6, bl)
    for x, y, z, R_, c1, c2, an in ((70, 190, 62, 34, '#ff8ac8', '#7a3fd8', True), (-120, -170, 70, 24, '#5fd0ff', '#1f58c8', False), (-160, 90, 48, 12, '#ffd27a', '#c8602a', False)):
        U_, V_ = 22, 12; c1, c2 = L_(c1), L_(c2); G_ = [[(x + R_ * math.sin(math.pi * j / V_) * math.cos(2 * math.pi * i / U_), y + R_ * math.sin(math.pi * j / V_) * math.sin(2 * math.pi * i / U_), z + R_ * math.cos(math.pi * j / V_)) for i in range(U_)] for j in range(V_ + 1)]
        for j in range(V_):
            t = .5 + .5 * math.sin(j * 1.9)
            for i in range(U_): q = [G_[j][i], G_[j][(i + 1) % U_], G_[j + 1][(i + 1) % U_], G_[j + 1][i]]; E.cara(q[::-1], c1 * t + c2 * (1 - t), .28)
        if an:
            for i in range(48):
                a, b = 2 * math.pi * i / 48, 2 * math.pi * (i + 1) / 48; f = lambda t, k: (x + k * R_ * math.cos(t), y + k * R_ * .9 * math.sin(t), z + k * R_ * .42 * math.cos(t + .6))
                for k0, k1, c in ((1.4, 1.62, bl), (1.68, 1.95, L_('#ffb8e8'))): q = [f(a, k0), f(b, k0), f(b, k1), f(a, k1)]; E.cara(q, c, .35); E.cara(q[::-1], c, .35)
    for i in range(26): a = r.uniform(0, 2 * math.pi); R_ = r.uniform(75, 110); k = r.uniform(1.2, 4); E.torno(R_ * math.cos(a), R_ * math.sin(a), [(0, 6 * k, me * .5, 0), (k, 7 * k, me * .6, 0), (k * .9, 7.8 * k, me * .7, 0), (0, 8.6 * k, me * .5, 0)], 6, me, 0, (1, 1), .25, r)
def e_palacio(E):
    pi_, so, oro, ve, te = (L_(h) for h in ('#efe0c0', '#c9ab78', '#ffb42a', '#8a1230', '#2a5a78')); r = np.random.default_rng(3); X, Y = 46, 58
    def col(x, y, h=9.): E.caja((x, y, -.1), (2.0, 2.0, .8), so); E.torno(x, y, [(.75, .6, pi_, 0), (.62, h, pi_, 0)], 10, pi_); E.caja((x, y, h), (1.9, 1.9, .7), oro)
    for s in (-1, 1):
        for i in range(17): col(s * X, -Y + 2 * Y * i / 16)
        for i in range(1, 13): col(-X + 2 * X * i / 13, s * Y)
        E.caja((s * X, 0, 9.7), (2.8, 2 * Y + 3, 1.6), pi_); E.caja((s * X, 0, 11.3), (3.3, 2 * Y + 3.4, .4), oro); E.caja((0, s * Y, 9.7), (2 * X + 3, 2.8, 1.6), pi_); E.caja((0, s * Y, 11.3), (2 * X + 3.4, 3.3, .4), oro); E.caja((s * (X + 5), 0, 0), (1, 2 * Y + 12, 9.6), so); E.caja((0, s * (Y + 5), 0), (2 * X + 12, 1, 9.6), so)
        for i in range(8): y = -Y + 2 * Y * (i + .5) / 8 * 1.0; E.caja((s * (X - .2), y, 3.2), (.16, 2.4, 6.0), ve); E.caja((s * (X - .3), y, 6.2), (.14, 1.0, 1.0), oro)
        # palacio con cúpula en cada fondo
        y0 = s * (Y + 34); E.caja((0, y0, 0), (70, 22, 20), pi_); E.caja((0, y0, 20), (72, 24, 1.2), oro)
        for i in range(11): E.caja((-30 + 6 * i, y0 - s * 11.1, 4), (2.4, .3, 9), te, 0, .25); E.caja((-30 + 6 * i, y0 - s * 11.1, 15), (1.8, .3, 2.6), te, 0, .25)
        E.torno(0, y0, [(13, 20, pi_, 0), (13, 28, pi_, 0), (14, 28.2, oro, 0), (13.2, 31, oro, 0), (11, 36, oro, 0), (7.5, 40.5, oro, 0), (2.2, 43.5, oro, 0), (1.4, 47, pi_, 0), (0, 53, oro, 0)], 24, oro)
        for q in (-1, 1): E.torno(q * 40, y0, [(6.5, -.5, pi_, 0), (6, 30, pi_, 0), (7.4, 30.5, oro, 0), (7, 32, ve, 0), (0, 46, oro, 0)], 14, pi_); E.torno(q * 40, y0 - s * 0, [(6.6, 22, te, .2), (6.6, 25, te, .2)], 14, te)
    for q in range(26): a = 2 * math.pi * q / 26; x, y = 41 * math.cos(a) * 1.0, 52 * math.sin(a); E.torno(x, y, [(1.3, 0, L_('#1f5a34'), 0), (1.5, 1.6, L_('#2a7342'), 0), (.9, 4.2, L_('#2f8049'), 0), (0, 6.6, L_('#38945a'), 0)], 8, pi_, 0, (1, 1), .06, r)
def e_glaciar(E):
    hi, bl, az, cy = (L_(h) for h in ('#a8dcf6', '#f3fbff', '#2f7fd0', '#6fe6ff')); r = np.random.default_rng(4); cordillera(E, 66, 104, 40, 72, L_('#7fb4dc'), bl, 5); cordillera(E, 58, 74, 9, 90, bl * .92, bl, 8)
    for a in np.linspace(0, 2 * math.pi, 33)[:-1]:          # cristales
        R_ = r.uniform(43, 52)
        for _ in range(3): x, y = R_ * math.cos(a) + r.uniform(-3, 3), R_ * math.sin(a) + r.uniform(-3, 3); h = r.uniform(3, 13); w = h * .13; q = len(E.V); E.torno(0, 0, [(w, -.5, az, .10), (w * 1.05, h * .72, hi, .16), (0, h, bl, .22)], 6, hi, r.uniform(0, 1), (1, 1), .05, r); T = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(r.uniform(-.35, .35), 4, 'X') @ Matrix.Rotation(r.uniform(-.35, .35), 4, 'Y'); E.V[q:] = [tuple(T @ Vector(v)) for v in E.V[q:]]
    for s in (-1, 1):          # arco de hielo tras cada portería
        P = [[(R_ * math.cos(t) + r.uniform(-.8, .8), s * (62 + d) + r.uniform(-.8, .8), 1.05 * R_ * math.sin(t) - 1) for t in np.linspace(0, math.pi, 15)] for R_, d in ((22, 0), (30, -2), (31, 7), (23, 6))]
        for k in range(4):
            for i in range(14): q = [P[k][i], P[k][i + 1], P[(k + 1) % 4][i + 1], P[(k + 1) % 4][i]]; q = q if s > 0 else q[::-1]; E.cara(q, np.clip((bl, hi, az, hi)[k] * r.uniform(.85, 1.1), 0, 1), .10)
    for i in range(20): a = r.uniform(0, 6.28); R_ = r.uniform(40, 44); E.torno(R_ * math.cos(a), R_ * math.sin(a), [(2.8, -.2, bl, 0), (1.9, .8, bl, 0), (0, 1.3, bl, 0)], 9, bl, 0, (1, .8), .15, r)
ESTA = dict(volcan=(e_volcan, ('#ff8a4a', '#2a0f1c'), 1.5), orbital=(e_orbital, ('#3a2a90', '#05061c'), 2.2), palacio=(e_palacio, ('#ffd9a0', '#5a8fd0'), 3.2), glaciar=(e_glaciar, ('#c8f0ff', '#2a68b8'), 3.0))
def estadio(n):
    f, (h0, c0), sol = ESTA[n]; limpia(); E = Esc(); f(E); o = E.obj(); tr = sum(len(p.vertices) - 2 for p in o.data.polygons); exporta(os.path.join(MOD, f'estadio_{n}.glb')); print('ESTADIO', n, tr)
    # foto: campo sencillo, porterías y cielo del estadio
    ve = [mat('v1', '#2f8a34', .9), mat('v2', '#287a2e', .9)]; bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=400); g = obj('suelo', bm, mat('s', dict(volcan='#2a2220', orbital='#141a3a', palacio='#c9ab78', glaciar='#e6f4fc')[n], .8)); g.location.z = -.06
    for i in range(14): bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5); q = obj('f', bm, ve[i % 2]); q.scale = (42, 3.6, 1); q.location = (0, -23.4 + 3.6 * i, -.02 + .001 * i)
    bla = mat('b', '#ffffff', .6)
    for a, b in (((-13, -12.5), (13, -12.5)), ((13, -12.5), (13, 12.5)), ((13, 12.5), (-13, 12.5)), ((-13, 12.5), (-13, -12.5)), ((-13, 0), (13, 0))): tubo([(*a, .02), (*b, .02)], .07, bla)
    for s in (-1, 1): tubo([(-3.72, s * 12.5, 0), (-3.72, s * 12.5, 2.5), (3.72, s * 12.5, 2.5), (3.72, s * 12.5, 0)], .08, bla)
    estudio((9, -31, 6.5), (0, 20, 9.5), 27, muestras=28, esc=1); sc = bpy.context.scene; sc.camera.data.clip_end = 3000; sc.camera.data.clip_start = .1; [bpy.data.objects.remove(x) for x in list(bpy.data.objects) if x.type == 'LIGHT']; l = bpy.data.lights.new('sol', 'SUN'); l.energy = sol; l.angle = .03; l.color = dict(volcan=(1, .7, .5), orbital=(.75, .8, 1), palacio=(1, .9, .72), glaciar=(.9, .96, 1))[n]; s_ = bpy.data.objects.new('sol', l); bpy.context.collection.objects.link(s_); s_.rotation_euler = (.75, .35, .5)
    w = sc.world.node_tree; b = w.nodes['Background']; b.inputs[1].default_value = 1.; tc = w.nodes.new('ShaderNodeTexCoord'); se = w.nodes.new('ShaderNodeSeparateXYZ'); ra = w.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].color = (*lin(h0), 1); ra.color_ramp.elements[1].color = (*lin(c0), 1); ra.color_ramp.elements[1].position = .55; w.links.new(tc.outputs['Generated'], se.inputs[0]); w.links.new(se.outputs[2], ra.inputs[0]); w.links.new(ra.outputs[0], b.inputs[0]); sc.render.film_transparent = False; foto(os.path.join(MINI, f'estadio_{n}.webp'), 84)

# ---------- fotos de celebraciones y paquetes ----------
FEST = dict(erupcion=(1.06, 'magma', (-.5, 1.06)), orbita=(1.35, 'cosmos', (-.4, .92)), reverencia=(1.10, 'real', (-1.3, .78)), muralla=(1.30, 'glaciar', (-.5, .95)), latido=(1.55, 'clasico', (-.7, 1.05)))
def festejo(n):
    import uniformes as U; t, kit, (ox, cz) = FEST[n]; U.arquero.__globals__; bpy.ops.wm.open_mainfile(filepath=os.path.join(BL, 'blend', 'celebraciones.blend')); rig = bpy.data.objects['RigArquero']
    for o in list(bpy.data.objects):
        if o.name.endswith('_lod'): bpy.data.objects.remove(o)
    o = bpy.data.objects['kit']; o.data.materials.clear(); o.data.materials.append(mat_mapas('u', os.path.join(TEX, 'kit_' + kit), normal=False, luz=1.1)); a = bpy.data.actions['fest_' + n]; rig.animation_data.action = a; rig.animation_data.action_slot = a.slots[0]; bpy.context.scene.frame_set(int(t * 30)); D = bpy.context.evaluated_depsgraph_get(); P = np.concatenate([np.array([v.co for v in bpy.data.objects[k].evaluated_get(D).data.vertices]) for k in ('kit', 'guantes', 'botas', 'piel')]); c = (P.max(0) + P.min(0)) / 2; h = max(P[:, 2].max() - P[:, 2].min(), (P[:, 0].max() - P[:, 0].min()) * .8)
    estudio((ox * 3, -7, c[2] + .5), tuple(c), 7 * 27 / h * .94, esc=1.9); foto(os.path.join(MINI, f'fest_{n}.webp'))
# paquete -> piezas que salen en su foto (de atrás adelante)
PACK = dict(lava=(('kit_magma', 0, -10, .82), ('bota_lava', 150, 200, .46), ('guante_magma', -10, 185, .50), ('balon_lava', 225, 60, .50)), cosmos=(('kit_cosmos', 0, -10, .82), ('bota_cosmos', 150, 200, .46), ('guante_cosmos', -10, 185, .50), ('balon_galaxia', 225, 60, .50)), real=(('kit_real', 0, -10, .82), ('bota_real', 150, 200, .46), ('guante_real', -10, 185, .50), ('balon_oro', 225, 60, .50)), hielo=(('kit_glaciar', 0, -10, .82), ('bota_hielo', 150, 200, .46), ('guante_glaciar', -10, 185, .50), ('balon_hielo', 225, 60, .50)), leyenda=(('kit_clasico', 0, -10, .82), ('bota_retro', 150, 200, .46), ('guante_clasico', -10, 185, .50), ('balon_retro', 225, 60, .50)), tormenta=(('kit_voltio', 0, -10, .82), ('acc_capitan', 170, 205, .42), ('guante_voltio', -10, 185, .50), ('balon_rayo', 225, 60, .50)))
def paquete(n):
    T = Image.new('RGBA', (480, 360))
    for f, x, y, k in PACK[n]:
        im = Image.open(os.path.join(MINI, f + '.webp')).convert('RGBA').resize((int(480 * k), int(360 * k)), Image.LANCZOS); so = Image.new('RGBA', im.size, (0, 0, 0, 0)); so.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * .55))); q = Image.new('RGBA', T.size); q.paste(so, (x + 2, y + 6)); T.alpha_composite(q); q = Image.new('RGBA', T.size); q.paste(im, (x, y)); T.alpha_composite(q)
    T.save(os.path.join(MINI, f'pack_{n}.webp'), quality=88, method=6); print('pack', n)
if __name__ == '__main__':
    q, N = sys.argv[1], sys.argv[2:]
    if q == 'tarjetas' and not os.path.exists('/tmp/busto.png'): busto()
    F, D = dict(destellos=(destello, DEST), tarjetas=(tarjeta, TARJ), estadios=(estadio, ESTA), festejos=(festejo, FEST), paquetes=(paquete, PACK))[q]
    for n in N or D: F(n)
