"""Campo abierto de 25 m entre arcos, porterías profesionales (7,32 x 2,44 m) y balón. La oclusión ambiental se hornea en el canal alfa de los
   vértices. Exporta campo.glb, campo.json, arco.glb y balon.glb"""
import bpy, bmesh, sys, os, json, math, random
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhbase import HERE
from pinturas2 import ball_texture
OUT = os.path.join(HERE, '..', 'assets'); MD = os.path.join(OUT, 'models'); TX = os.path.join(OUT, 'textures'); random.seed(4); rng = np.random.default_rng(4)
GX, GY, GD, HALF, LX = 3.72, 2.50, 2.00, 12.5, 13.0     # eje de postes, travesaño, fondo de red, línea de gol y banda
from mathutils.bvhtree import BVHTree
V = lambda x, y, z: Vector((x, -z, y))                            # coordenadas del juego (Y arriba) -> Blender
def clear(): bpy.ops.wm.read_factory_settings(use_empty=True)

class Kit:
    """acumula piezas con color por vértice en una sola malla por material"""
    def __init__(s): s.b = {}
    def bm(s, m):
        if m not in s.b: b = bmesh.new(); s.b[m] = (b, b.loops.layers.float_color.new('Color'), b.loops.layers.uv.new('UV'))
        return s.b[m]
    def add(s, m, verts, col, smooth=False, grad=None):
        b, cl, ul = s.bm(m); fs = {f for v in verts for f in v.link_faces}
        for f in fs:
            f.smooth = smooth
            for l in f.loops: k = grad(l.vert.co) if grad else 1; l[cl] = (*[c * k for c in col], 1)
        return fs
    def box(s, m, c, size, col, ry=0, rx=0, bevel=0, grad=None):
        b, _, _ = s.bm(m); M = Matrix.Translation(V(*c)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((size[0], size[2], size[1], 1))
        r = bmesh.ops.create_cube(b, size=1, matrix=M); vs = r['verts']
        if bevel: vs = list({v for f in bmesh.ops.bevel(b, geom=list({e for v in vs for e in v.link_edges}), offset=bevel, segments=2, affect='EDGES', profile=.6)['faces'] for v in f.verts} | {v for v in vs if v.is_valid})
        return s.add(m, vs, col, False, grad)
    def tube(s, m, a, c, r, col, seg=12, r2=None):
        b, _, _ = s.bm(m); a, c = V(*a), V(*c); d = c - a
        q = bmesh.ops.create_cone(b, cap_ends=True, segments=seg, radius1=r, radius2=r2 or r, depth=d.length, matrix=Matrix.Translation((a + c) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); s.add(m, q['verts'], col, True)
    def ball(s, m, c, r, col): b, _, _ = s.bm(m); s.add(m, bmesh.ops.create_uvsphere(b, u_segments=14, v_segments=8, radius=r, matrix=Matrix.Translation(V(*c)))['verts'], col, True)
    def quad(s, m, pts, col, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
        b, cl, ul = s.bm(m); f = b.faces.new([b.verts.new(V(*p)) for p in pts])
        for l, t in zip(f.loops, uv): l[cl] = (*col, 1); l[ul].uv = t
    def ao(s, dist=2.2, n=28):
        """oclusión ambiental por rayos contra toda la escena (alfa del color)"""
        dirs = rng.normal(size=(n, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; dirs = [Vector(d) for d in dirs]; vs, fs = [], []
        for m, (b, cl, _) in s.b.items():
            if m in ('cesped', 'arbol'): continue
            b.verts.ensure_lookup_table(); b.verts.index_update(); o = len(vs); vs += [v.co.copy() for v in b.verts]; fs += [[v.index + o for v in f.verts] for f in b.faces]
        vs += [Vector((-80, -80, 0)), Vector((80, -80, 0)), Vector((80, 80, 0)), Vector((-80, 80, 0))]; k = len(vs); fs.append([k - 4, k - 3, k - 2, k - 1]); T = BVHTree.FromPolygons(vs, fs); memo = {}
        for m, (b, cl, _) in s.b.items():
            if m in ('cesped', 'arbol', 'luz', 'marcador'): continue
            b.normal_update()
            for f in b.faces:
                for l in f.loops:
                    N = l.vert.normal if f.smooth else f.normal; c = f.calc_center_median(); p = l.vert.co.lerp(c, min(.12, .03 / max((l.vert.co - c).length, 1e-4))) + N * .012; key = (round(p.x, 2), round(p.y, 2), round(p.z, 2), round(N.x, 1), round(N.y, 1), round(N.z, 1))
                    if key not in memo:
                        h = t = 0
                        for d in dirs:
                            q = d.dot(N)
                            if q < .05: continue
                            t += q; hit = T.ray_cast(p, d, dist)
                            if hit[0] is not None: h += q * (1 - (hit[3] / dist) ** .7 * .8)
                        memo[key] = 1 - .85 * h / max(t, 1e-5)
                    q = l[cl]; l[cl] = (q[0], q[1], q[2], memo[key])
    def out(s, path, extras=()):
        for m, (b, _, _) in s.b.items():
            me = bpy.data.meshes.new(m); bmesh.ops.triangulate(b, faces=b.faces[:]); b.to_mesh(me); b.free(); mat = bpy.data.materials.new(m); mat.use_nodes = True; me.materials.append(mat)
            me.color_attributes.active_color = me.color_attributes['Color']; me.color_attributes.render_color_index = me.color_attributes.find('Color'); o = bpy.data.objects.new(m, me); bpy.context.collection.objects.link(o)
            if m == 'metal': me.shade_auto_smooth() if hasattr(me, 'shade_auto_smooth') else None
        print(os.path.basename(path), {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', os.path.basename(path).replace('.glb', '.blend')), compress=True)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_normals=True, export_texcoords=True)

# ================= ARCO =================
def arco():
    """portería de estadio: tubo blanco satinado con esquinas a inglete y dos postes finos detrás que tensan las esquinas de la malla"""
    clear(); K = Kit(); X, Y, R, D = GX, GY, .06, GD; PX, PZ, YP = .85, 1.40, Y + .12
    bl, gr, os_, ca = (.93, .94, .95), (.36, .38, .39), (.055, .06, .062), (.50, .52, .53)
    def tubo(p, r, col, seg=32):
        """tubo continuo por una poligonal, con las secciones de las esquinas a inglete"""
        b, _, _ = K.bm('metal'); P = [V(*q) for q in p]; an = []
        for i, c in enumerate(P):
            d0 = (P[i] - P[i - 1]).normalized() if i else (P[1] - P[0]).normalized(); d1 = (P[i + 1] - P[i]).normalized() if i < len(P) - 1 else d0; n = Vector((0, 1, 0)); m = (d0 + d1).normalized(); u = n.cross(m).normalized() / max(.2, m.dot(d0))
            an.append([b.verts.new(c + n * r * math.sin(2 * math.pi * k / seg) + u * r * math.cos(2 * math.pi * k / seg)) for k in range(seg)])
        for A, B in zip(an, an[1:]):
            for k in range(seg): b.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
        for A in (an[0], an[-1]): b.faces.new(A)
        vs = [v for A in an for v in A]; K.add('metal', vs, col, True); bmesh.ops.recalc_face_normals(b, faces=list({f for v in vs for f in v.link_faces}))
    c = .035          # radio corto en las esquinas del marco
    tubo([(-X, 0, 0), (-X, Y * .5, 0), (-X, Y - c, 0), (-X + c * .29, Y - c * .29, 0), (-X + c, Y, 0), (0, Y, 0), (X - c, Y, 0), (X - c * .29, Y - c * .29, 0), (X, Y - c, 0), (X, Y * .5, 0), (X, 0, 0)], R, bl)
    # barra oscura a ras del suelo que sujeta la malla
    q = [(-X, .016, -.05), (-X, .016, -D), (X, .016, -D), (X, .016, -.05)]
    for a, b in zip(q, q[1:]): K.tube('metal', a, b, .016, os_, 10); K.ball('metal', b, .016, os_)
    for sx in (-1, 1):
        x, z = sx * (X + PX), -(D + PZ); K.tube('metal', (x, 0, z), (x, YP, z), .032, gr, 18); K.tube('metal', (x, YP, z), (x, YP + .07, z), .032, os_, 18, .018); K.tube('metal', (x, 0, z), (x, .012, z), .062, os_, 18)
        e, t = (sx * X, Y + .05, -D), (x, YP - .03, z); K.tube('metal', t, e, .0055, ca, 6); K.ball('metal', e, .014, ca); K.tube('metal', (x, YP - .06, z), (x, YP, z), .037, os_, 18)
    K.ao(.5, 20); K.out(os.path.join(MD, 'arco.glb'))

# ================= CAMPO =================
def campo():
    """pradera abierta de 25 m entre arcos: suelo, banderines y arboleda lejana. Las líneas, las franjas de corte y el tono los pinta el sombreador del césped"""
    clear(); K = Kit(); Pi = math.pi; g = 330
    K.quad('cesped', [(-g, 0, g), (g, 0, g), (g, 0, -g), (-g, 0, -g)], (1, 1, 1))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * LX, sz * HALF; K.tube('banderin', (x, 0, z), (x, 1.5, z), .015, (.90, .90, .86), 10); K.ball('banderin', (x, 1.5, z), .018, (.90, .90, .86)); K.tube('banderin', (x, 0, z), (x, .10, z), .026, (.05, .05, .055), 10); n = 6
            f = lambda t, y: (x - sx * .40 * t, y, z + .05 * math.sin(t * 5.2) * t)
            for i in range(n): a, b = i / n, (i + 1) / n; K.quad('banderin', [f(a, 1.17 + .02 * a), f(b, 1.17 + .02 * b), f(b, 1.47 - .03 * b), f(a, 1.47 - .03 * a)], (.78, .17, .02))
    # árboles: tarjetas con los sprites renderizados (x, z, tamaño, especie), en grupos sueltos y siempre lejos de la cancha
    tr = []; rr = random.Random(21)
    for i in range(46):
        a = 2 * Pi * (i + rr.random() * .9) / 46; R0 = rr.uniform(88, 150); k0 = rr.choices((0, 1, 2, 3), (4, 3, 2, 2))[0]
        for j in range(rr.randint(2, 8)): b = a + rr.gauss(0, .045); R = R0 + rr.gauss(0, 7); tr.append([round(math.sin(b) * R, 1), round(math.cos(b) * R, 1), round(rr.uniform(.85, 1.6), 2), k0 if rr.random() < .6 else rr.randrange(4)])
    K.ao(.4, 16); K.out(os.path.join(MD, 'campo.glb')); json.dump(dict(arboles=tr, arco=dict(X=GX, Y=GY, D=GD), linea=HALF, banda=LX, area=[7.0, 6.0]), open(os.path.join(MD, 'campo.json'), 'w'), separators=(',', ':')); print('arboles', len(tr))

# ================= TROFEO Y FOCOS =================
def torno(K, m, perfil, col, seg=48, facetas=0):
    """revoluciona un perfil [(radio, altura)]"""
    b, _, _ = K.bm(m); an = []
    for r_, y in perfil: an.append([b.verts.new(V(r_ * math.sin(2 * math.pi * k / seg) * (1 + (.035 * math.cos(facetas * 2 * math.pi * k / seg) if facetas else 0)), y, r_ * math.cos(2 * math.pi * k / seg) * (1 + (.035 * math.cos(facetas * 2 * math.pi * k / seg) if facetas else 0)))) for k in range(seg)])
    for A, B in zip(an, an[1:]):
        for k in range(seg): b.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    for A in (an[0], an[-1]): b.faces.new(A)
    vs = [v for A in an for v in A]; K.add(m, vs, col, True); bmesh.ops.recalc_face_normals(b, faces=list({f for v in vs for f in v.link_faces}))
def barrido(K, m, P, r, col, seg=12):
    """tubo suave por una curva; r puede variar con el tramo"""
    b, _, _ = K.bm(m); P = [V(*p) for p in P]; an = []
    for i, c in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); n = Vector((0, 1, 0)); u = n.cross(d).normalized(); q = r(i / (len(P) - 1)) if callable(r) else r; an.append([b.verts.new(c + (n * math.sin(2 * math.pi * k / seg) + u * math.cos(2 * math.pi * k / seg)) * q) for k in range(seg)])
    for A, B in zip(an, an[1:]):
        for k in range(seg): b.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    for A in (an[0], an[-1]): b.faces.new(A)
    vs = [v for A in an for v in A]; K.add(m, vs, col, True); bmesh.ops.recalc_face_normals(b, faces=list({f for v in vs for f in v.link_faces}))

def trofeo():
    """copa de campeón: 52 cm, asas a los lados (ahí van los guantes), balón arriba y base de mármol; y su pedestal"""
    clear(); K = Kit(); oro, osc, mar = (1.0, .66, .20), (.80, .46, .11), (.030, .032, .040)
    torno(K, 'marmol', [(.082, 0), (.086, .004), (.086, .040), (.080, .046), (.074, .048), (.070, .078), (.064, .082)], mar); torno(K, 'oro', [(.0875, .012), (.0890, .014), (.0890, .030), (.0875, .032)], oro)
    torno(K, 'oro', [(.060, .082), (.058, .090), (.034, .104), (.020, .130), (.0165, .158), (.026, .170), (.027, .178), (.0175, .190), (.020, .204), (.044, .222)], oro)
    torno(K, 'oro', [(.040, .220), (.066, .236), (.086, .262), (.098, .296), (.104, .332), (.107, .366)], oro, 72, 12); torno(K, 'oro', [(.106, .362), (.1125, .368), (.1150, .376), (.1125, .384), (.104, .384), (.100, .374), (.092, .330), (.060, .262), (.010, .246)], osc, 72)
    for sx in (-1, 1):
        P = []
        for i in range(25):
            t = i / 24; a = math.pi * (1.02 - 1.12 * t); P.append((sx * (.100 + .072 * math.sin(math.pi * t) ** .8 + .004 * math.cos(a)), .238 + .124 * t + .018 * math.sin(math.pi * t), 0))
        P[0] = (sx * .070, .240, 0); P[-1] = (sx * .103, .356, 0); barrido(K, 'oro', P, lambda t: .0062 + .0036 * math.sin(math.pi * t), oro)
    torno(K, 'oro', [(.012, .250), (.012, .372), (.030, .384), (.034, .392)], oro, 32)          # vástago que sostiene el balón
    b, _, _ = K.bm('oro'); q = bmesh.ops.create_icosphere(b, subdivisions=3, radius=.064, matrix=Matrix.Translation(V(0, .452, 0))); f_ = (1 + 5 ** .5) / 2; ico = [Vector(q_).normalized() for a_ in (-1, 1) for e_ in (-f_, f_) for q_ in ((0, a_, e_), (a_, e_, 0), (e_, 0, a_))]
    c = V(0, .452, 0)
    for v in q['verts']:
        d = (v.co - c).normalized(); h = max(d.dot(i) for i in ico); v.co = c + d * (.064 - .0030 * math.exp(-((h - .938) / .010) ** 2))          # surcos de los pentágonos
    K.add('oro', q['verts'], oro, True)
    # pedestal de 0,92 m, aparte: origen en el suelo
    torno(K, 'pedestal', [(.30, 0), (.30, .05), (.27, .058), (.20, .10), (.185, .16), (.185, .78), (.20, .84), (.235, .868), (.24, .874), (.24, .92), (0.001, .92)], (.90, .91, .92), 64); torno(K, 'pedestal', [(.1865, .44), (.1875, .442), (.1875, .498), (.1865, .50)], (.90, .50, .03), 64)
    K.ao(.35, 24); K.out(os.path.join(MD, 'trofeo.glb'))

def foco():
    """mástil portátil de iluminación deportiva (9 m) para la final: base con lastres, tubo telescópico y panel de ocho proyectores mirando a +z"""
    clear(); K = Kit(); g, o = (.42, .44, .46), (.05, .055, .06)
    K.box('mastil', (0, .22, 0), (1.3, .34, 1.0), (.80, .42, .03), bevel=.05)
    for sx in (-1, 1):
        for sz in (-1, 1): K.tube('mastil', (sx * .55, .20, sz * .4), (sx * 1.25, .03, sz * 1.0), .04, o, 8); K.tube('mastil', (sx * 1.25, 0, sz * 1.0), (sx * 1.25, .05, sz * 1.0), .14, o, 14)
    for a, b, r_ in ((.3, 3.4, .085), (3.2, 6.2, .066), (6.0, 8.9, .050)): K.tube('mastil', (0, a, 0), (0, b, 0), r_, g, 14)
    for y in (8.15, 8.85): K.tube('mastil', (-1.15, y, .05), (1.15, y, .05), .035, g, 10)
    for i in range(4):
        for y in (8.15, 8.85):
            x = -.87 + .58 * i; M = .32; K.box('mastil', (x, y, .17), (.50, .46, .16), o, rx=M, bevel=.03)
            n = Vector((0, -math.cos(M), -math.sin(M))); c_ = V(x, y, .17) + n * .086; u = Vector((1, 0, 0)); w = n.cross(u); b_, cl, ul = K.bm('lampara'); f = b_.faces.new([b_.verts.new(c_ + u * a * .21 + w * b * .19) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); f.normal_update()
            if f.normal.dot(n) < 0: f.normal_flip()
            for l in f.loops: l[cl] = (1, 1, 1, 1)
    K.ao(.6, 14); K.out(os.path.join(MD, 'foco.glb'))

# ================= BALÓN =================
def balon():
    clear(); bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=28, radius=.11); o = bpy.context.object; o.name = 'balon'; bpy.ops.object.shade_smooth(); m = bpy.data.materials.new('balon'); o.data.materials.append(m)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', 'balon.blend'), compress=True); bpy.ops.export_scene.gltf(filepath=os.path.join(MD, 'balon.glb'), export_format='GLB', export_animations=False, export_image_format='NONE')

if len(sys.argv) < 2 or 'texturas' in sys.argv: ball_texture(os.path.join(TX, 'balon.webp'), os.path.join(TX, 'balon_normal.webp'))
Q = sys.argv[1:]
for n, f in (('arco', arco), ('campo', campo), ('balon', balon), ('trofeo', trofeo), ('foco', foco)):
    if not Q or n in Q: f()
