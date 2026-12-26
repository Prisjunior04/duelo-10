"""Cancha, arcos (mismas medidas de tubos, postes traseros y cables del arco de TIROS LIBRES, escalado a 5,0 x 2,1 m),
   vallas LED, gradas, torres de luz, balón y público. Exporta estadio.glb, arco.glb, balon.glb y publico.glb"""
import bpy, bmesh, sys, os, json, math, random
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhbase import HERE
from pinturas2 import pitch_texture, grass_tile, led_texture, ball_texture
OUT = os.path.join(HERE, '..', 'assets'); MD = os.path.join(OUT, 'models'); TX = os.path.join(OUT, 'textures'); random.seed(4); rng = np.random.default_rng(4)
GX, GY, GD, HALF, SX, SZ = 2.56, 2.16, 1.30, 5.0, 5.7, 8.0     # eje de postes, travesaño, fondo de red, línea de gol, vallas laterales y de fondo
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
    clear(); K = Kit(); X, Y, R, D = GX, GY, .06, GD; XR, YR, RB = X - .16, Y + .12, .035; PX, PZ, YP = .40, .70, Y + .42
    si, s2, ca = (.93, .945, .96), (.80, .82, .85), (.62, .65, .69)
    for x in (-X, X): K.tube('metal', (x, 0, 0), (x, Y, 0), R, si, 28); K.ball('metal', (x, Y, 0), R, si)
    K.tube('metal', (-X, Y, 0), (X, Y, 0), R * .999, si, 28)
    q = [(-X, .035, 0), (-XR, .035, -D + .16), (-XR + .16, .035, -D), (XR - .16, .035, -D), (XR, .035, -D + .16), (X, .035, 0)]
    for a, b in zip(q, q[1:]): K.tube('metal', a, b, RB, s2, 12); K.ball('metal', b, RB, s2)
    for sx in (-1, 1):
        b = (sx * (XR + PX), 0, -(D + PZ)); t = (b[0], YP, b[2]); c = (sx * XR, YR, -D)
        K.tube('metal', b, t, .03, s2, 12); K.ball('metal', t, .036, s2); K.tube('metal', t, c, .008, ca, 6); K.tube('metal', (sx * X, Y, 0), c, .008, ca, 6); K.ball('metal', c, .016, ca)
        K.tube('metal', (b[0], .0, b[2]), (b[0], .03, b[2]), .09, (.12, .13, .15), 14)          # base de los postes traseros
    K.tube('metal', (-XR, YR, -D), (XR, YR, -D), .008, ca, 6); K.out(os.path.join(MD, 'arco.glb'))

# ================= ESTADIO =================
def estadio():
    clear(); K = Kit(); seats = []; dk, con, st = (.035, .042, .06), (.17, .185, .21), (.42, .45, .5)
    # zócalo oscuro bajo las vallas + marco
    def boards(x0, z0, x1, z1, u0):
        """valla LED inclinada hacia la cancha, con marco, soportes y borde acolchado"""
        a, b = Vector((x0, z0)), Vector((x1, z1)); d = (b - a); L = d.length; d /= L; n = Vector((-d.y, d.x)); h = .92; t = .10
        p = lambda q, y, o: (q.x + n.x * o, y, q.y + n.y * o); K.quad('led', [p(a, .07, 0), p(b, .07, 0), p(b, h, -t), p(a, h, -t)], (1, 1, 1), ((u0, 0), (u0 + L / 9, 0), (u0 + L / 9, 1), (u0, 1)))
        mid = (a + b) / 2; ry = math.atan2(-d.y, d.x) ; 
        for y, hh, o in ((.035, .07, -.02), (h + .025, .055, -t - .03)): K.box('estadio', (mid.x + n.x * o, y, mid.y + n.y * o), (L, hh, .12), dk, ry=ry, bevel=.015)
        k = int(L / 1.25)
        for i in range(k + 1): q = a + d * (L * i / k); K.tube('estadio', p(q, 0, -.5), p(q, h * .8, -t - .05), .018, st, 6)
        K.quad('estadio', [p(b, .0, -.12), p(a, .0, -.12), p(a, h, -t - .08), p(b, h, -t - .08)], (.05, .06, .08)); return u0 + L / 9
    c = .9; u = 0; pts = [(-SX + c, -SZ), (SX - c, -SZ), (SX, -SZ + c), (SX, SZ - c), (SX - c, SZ), (-SX + c, SZ), (-SX, SZ - c), (-SX, -SZ + c)]
    for i in range(8): u = boards(*pts[i], *pts[(i + 1) % 8], u)
    # ---- gradas ----
    def stand(cx, cz, L, rows, face, fans=True):
        """face: ángulo hacia donde mira el público (0 = +z)"""
        co, si = math.cos(face), math.sin(face); w = lambda x, y, z: (cx + x * co + z * si, y, cz - x * si + z * co); y0, dr, dh = 1.0, .82, .42; ry = face
        K.box('estadio', w(0, y0 / 2, .08), (L, y0, .16), con, ry=ry, bevel=.02); K.box('estadio', w(0, .62, .175), (L * .995, .07, .02), (.02, .55, .45), ry=ry)
        for r in range(rows):
            z = -r * dr - dr / 2; y = y0 + r * dh; f = .95 - .45 * r / rows; K.box('estadio', w(0, y - .3, z), (L, .6, dr), tuple(v * f for v in con), ry=ry); K.box('estadio', w(0, y - .02, z + dr / 2 - .02), (L, .05, .05), tuple(v * f for v in (.55, .57, .6)), ry=ry)
            n = int((L - 1.0) / .56)
            for i in range(n):
                x = (i - (n - 1) / 2) * .56
                if abs(abs(x) - L * .25) < .42: continue                                  # escaleras
                a, b_ = ((.02, .30, .27), (.03, .42, .36)) if (i // 5 + r // 2) % 2 else ((.045, .06, .10), (.07, .09, .15)); a = tuple(v * f for v in a); b_ = tuple(v * f for v in b_)
                K.box('estadio', w(x, y + .40, z - .10), (.44, .05, .40), a, ry=ry); K.box('estadio', w(x, y + .62, z - .31), (.44, .42, .05), b_, ry=ry, rx=-.12); K.box('estadio', w(x, y + .2, z - .12), (.05, .38, .08), dk, ry=ry)
                if fans and random.random() < .86: p = w(x + random.uniform(-.04, .04), y, z - .08); seats.append([round(p[0], 3), round(y, 3), round(p[2], 3), round(face + random.uniform(-.22, .22), 3), round(f, 2)])
        H = y0 + rows * dh; Z = -rows * dr
        for sx in (-1, 1):     # laterales macizos
            K.box('estadio', w(sx * (L / 2 + .06), H * .55, Z / 2), (.12, H * 1.1, -Z + .2), (.06, .07, .10), ry=ry)
        K.box('estadio', w(0, H * .5 + 1.4, Z - .12), (L + .24, H + 2.8, .24), (.055, .065, .09), ry=ry)
        for i in range(int(L / 1.5)):   # palcos con luz cálida
            x = (i - (int(L / 1.5) - 1) / 2) * 1.5; K.box('luz_calida', w(x, H + 1.35, Z + .02), (1.25, .8, .05), (1, .74, .42) if random.random() > .25 else (.25, .2, .16), ry=ry)
            K.box('estadio', w(x, H + 1.35, Z + .06), (.05, .8, .05), dk, ry=ry)
        # techo volado, cerchas y tira de luz
        K.box('estadio', w(0, H + 2.72, Z * .42), (L + .6, .14, -Z * 1.18), (.05, .058, .08), ry=ry, rx=.10); K.box('luz', w(0, H + 2.34, Z * .42 - Z * .585), (L * .96, .07, .16), (1, .97, .9), ry=ry)
        k = int(L / 2.4)
        for i in range(k + 1):
            x = (i / k - .5) * L; A = w(x, H + 2.45, Z * .42 - Z * .56); B_ = w(x, H + 2.75, Z); C_ = w(x, H + 1.6, Z + .1)
            K.tube('estadio', A, B_, .035, st, 6); K.tube('estadio', w(x, H + 2.6, Z * .5), C_, .03, st, 6)
        for sx in np.linspace(-L / 2 + .2, L / 2 - .2, max(2, int(L / 1.6))): K.tube('estadio', w(sx, y0, .04), w(sx, y0 + .34, .04), .018, st, 6)
        K.tube('estadio', w(-L / 2, y0 + .34, .04), w(L / 2, y0 + .34, .04), .022, st, 6)
    q = math.pi / 2; stand(-SX - 1.5, 0, 17.5, 6, q); stand(SX + 1.5, 0, 17.5, 6, -q); stand(0, -SZ - 1.7, 13, 7, 0); stand(0, SZ + 3.4, 13, 5, 2 * q)
    # ---- torres de luz en las esquinas ----
    lamps = []
    for sx in (-1, 1):
        for sz in (-1, 1):
            b = Vector((sx * 11.6, 0, sz * 14.0)); h = 10.5
            for ox, oz in ((-.35, -.35), (.35, -.35), (.35, .35), (-.35, .35)): K.tube('estadio', (b.x + ox, 0, b.z + oz), (b.x + ox * .5, h, b.z + oz * .5), .05, st, 6)
            for i in range(9):
                y = h * i / 9; y2 = h * (i + 1) / 9; k0, k1 = .35 * (1 - .5 * i / 9), .35 * (1 - .5 * (i + 1) / 9); s_ = 1 if i % 2 else -1
                K.tube('estadio', (b.x - k0 * s_, y, b.z + k0), (b.x + k1 * s_, y2, b.z + k1), .02, st, 5); K.tube('estadio', (b.x + k0, y, b.z - k0 * s_), (b.x + k1, y2, b.z + k1 * s_), .02, st, 5)
            f = math.atan2(-b.x, -b.z); co, si = math.cos(f), math.sin(f); K.box('estadio', (b.x, h + .75, b.z), (3.0, 1.9, .16), dk, ry=f, rx=-.35, bevel=.03); lamps.append([b.x, h + .8, b.z])
            for r in range(3):
                for k in range(5):
                    x = (k - 2) * .56; y = (r - 1) * .56; p = (b.x + x * co + (.12 - y * -.34) * si, h + .75 + y, b.z - x * si + (.12 - y * -.34) * co); m = Matrix.Translation(V(*p)) @ Matrix.Rotation(f, 4, 'Z') @ Matrix.Rotation(q - .35, 4, 'X')
                    bmL = K.bm('luz')[0]; K.add('luz', bmesh.ops.create_cone(bmL, cap_ends=True, segments=12, radius1=.21, radius2=.21, depth=.06, matrix=m)['verts'], (1, .97, .9))
    # ---- marcador ----
    K.box('estadio', (0, 7.35, -SZ - 6.6), (4.6, 1.7, .3), dk, bevel=.04); K.quad('marcador', [(-2.15, 6.62, -SZ - 6.42), (2.15, 6.62, -SZ - 6.42), (2.15, 8.08, -SZ - 6.42), (-2.15, 8.08, -SZ - 6.42)], (1, 1, 1))
    # ---- césped (UV en metros) y pista alrededor ----
    K.quad('cesped', [(-7, 0, 9.4), (7, 0, 9.4), (7, 0, -9.4), (-7, 0, -9.4)], (1, 1, 1)); K.quad('estadio', [(-40, -.03, 40), (40, -.03, 40), (40, -.03, -40), (-40, -.03, -40)], (.03, .035, .045))
    # banderines de córner
    for sx in (-1, 1):
        for sz in (-1, 1): K.tube('estadio', (sx * 5.0, 0, sz * HALF), (sx * 5.0, 1.15, sz * HALF), .014, (.9, .92, .95), 8); K.quad('estadio', [(sx * 5.0, .92, sz * HALF), (sx * 4.68, 1.0, sz * HALF + .04), (sx * 4.68, 1.04, sz * HALF + .04), (sx * 5.0, 1.14, sz * HALF)], (.93, 1, .2))
    K.out(os.path.join(MD, 'estadio.glb')); json.dump(dict(asientos=seats, torres=lamps, arco=dict(X=GX, Y=GY, D=GD), linea=HALF, vallaX=SX, vallaZ=SZ), open(os.path.join(MD, 'estadio.json'), 'w'), separators=(',', ':')); print('asientos', len(seats))

# ================= BALÓN =================
def balon():
    clear(); bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=.11); o = bpy.context.object; o.name = 'balon'; bpy.ops.object.shade_smooth(); m = bpy.data.materials.new('balon'); o.data.materials.append(m)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', 'balon.blend'), compress=True); bpy.ops.export_scene.gltf(filepath=os.path.join(MD, 'balon.glb'), export_format='GLB', export_animations=False, export_image_format='NONE')

# ================= PÚBLICO: el mismo cuerpo humano, posado y reducido =================
def publico():
    import importlib.util, io, contextlib
    clear(); from mhbase import Human
    H = Human(.3, .3); me = bpy.data.meshes.new('fan'); idx = {}; vs = []; fs = []
    for f, _ in H.F['helper-tights'] + [q for q in H.F['body'] if H.V[q[0][0]][2] > H.j('neck_01')[2] - .02 or H.wsum('hand', 'thumb', 'index', 'middle', 'ring', 'pinky')[q[0][0]] > .6]:
        fs.append([idx.setdefault(i, len(idx)) for i in f])
    inv = list(idx); base = H.V[inv].copy(); W = H.W[inv]
    def pose(kind):
        """deformación lineal simple con las mismas articulaciones del rig"""
        M = {b: np.eye(4) for b in H.names}
        def R(ax, deg): return np.array(Matrix.Rotation(math.radians(deg), 4, ax))
        loc = {}
        for s, k in (('l', 1), ('r', -1)):
            if kind == 'sentado': loc[f'thigh_{s}'] = R('X', -86); loc[f'calf_{s}'] = R('X', 88); loc[f'upperarm_{s}'] = R('Y', k * 32) @ R('X', -28); loc[f'lowerarm_{s}'] = R('X', -48) @ R('Z', -k * 30)
            else: loc[f'upperarm_{s}'] = R('Y', -k * 95) @ R('Z', k * 12); loc[f'lowerarm_{s}'] = R('Y', -k * 20); loc[f'thigh_{s}'] = R('X', -6); loc[f'calf_{s}'] = R('X', 10)
        if kind == 'sentado': loc['spine_02'] = R('X', 10)
        for b in H.names:
            p = H.bones[b]['parent']; T = np.eye(4); T[:3, 3] = H.j(b); Ti = np.eye(4); Ti[:3, 3] = -np.array(H.j(b)); M[b] = (M[p] if p else np.eye(4)) @ T @ loc.get(b, np.eye(4)) @ Ti
        A = np.stack([M[b] for b in H.names]); v4 = np.c_[base, np.ones(len(base))]; P = np.einsum('vb,bij,vj->vi', W, A, v4)[:, :3]
        if kind == 'sentado': P[:, 2] -= H.j('thigh_l')[2] - .52
        return P
    hw = W[:, [H.names.index('head'), H.names.index('neck_01')]].sum(1); ha = W[:, [i for i, n in enumerate(H.names) if n.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]].sum(1); lg = W[:, [i for i, n in enumerate(H.names) if n.startswith(('thigh', 'calf', 'foot', 'ball', 'pelvis'))]].sum(1)
    top = base[:, 2].max()
    def cl(i):
        if hw[i] > .6: return (0, 0, 1, 1) if base[i, 2] > top - .07 or (base[i, 1] > -.02 and base[i, 2] > top - .16) else (0, 1, 0, 1)
        return (0, 1, 0, 1) if ha[i] > .5 else ((0, 0, 0, 1) if lg[i] > .5 else (1, 0, 0, 1))
    for kind, nt in (('sentado', 330), ('festejo', 330)):
        me = bpy.data.meshes.new(kind); me.from_pydata(pose(kind).tolist(), [], fs); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        for i in range(len(inv)): ca.data[i].color = cl(i)
        o = bpy.data.objects.new(kind, me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(bpy.data.materials.new(kind)); me.color_attributes.active_color = ca
        m = o.modifiers.new('d', 'DECIMATE'); n = sum(len(f) - 2 for f in fs); m.ratio = nt / n; bpy.ops.object.modifier_apply(modifier='d'); print(kind, len(o.data.polygons))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', 'publico.blend'), compress=True); bpy.ops.export_scene.gltf(filepath=os.path.join(MD, 'publico.glb'), export_format='GLB', export_animations=False, export_vertex_color='ACTIVE', export_image_format='NONE')

if len(sys.argv) < 2 or 'texturas' in sys.argv: pitch_texture(os.path.join(TX, 'cancha.webp'), GX, HALF); grass_tile(os.path.join(TX, 'cesped_detalle.webp')); led_texture(os.path.join(TX, 'vallas.webp')); ball_texture(os.path.join(TX, 'balon.webp'))
Q = sys.argv[1:]
for n, f in (('arco', arco), ('estadio', estadio), ('balon', balon), ('publico', publico)):
    if not Q or n in Q: f()
