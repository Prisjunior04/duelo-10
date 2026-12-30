"""Destellos de atajada (hojas de 4 sprites), fotos de celebraciones y paquetes.
   python blender/tienda/extras.py  destellos | festejos | paquetes  [nombre ...]"""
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
    F, D = dict(destellos=(destello, DEST), festejos=(festejo, FEST), paquetes=(paquete, PACK))[q]
    for n in N or D: F(n)
