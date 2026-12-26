"""Cancha de 16 m entre arcos, porterías (5,0 x 2,1 m), vallas, tribuna, gradas, carpas, bancos, torres de luz,
   árboles, balón y público. La oclusión ambiental se hornea en el canal alfa de los vértices. Exporta estadio.glb, arco.glb, balon.glb y publico.glb"""
import bpy, bmesh, sys, os, json, math, random
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhbase import HERE
from pinturas2 import pitch_texture, led_texture, ball_texture
OUT = os.path.join(HERE, '..', 'assets'); MD = os.path.join(OUT, 'models'); TX = os.path.join(OUT, 'textures'); random.seed(4); rng = np.random.default_rng(4)
GX, GY, GD, HALF, LX, SX, SZ = 2.56, 2.16, 1.30, 8.0, 6.4, 8.2, 11.4     # eje de postes, travesaño, fondo de red, línea de gol, banda, vallas laterales y de fondo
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
    clear(); K = Kit(); X, Y, R, D = GX, GY, .06, GD; XR, YR, RB = X - .16, Y + .12, .035; PX, PZ, YP = .40, .70, Y + .42
    si, s2, ca = (.90, .90, .885), (.80, .80, .79), (.46, .48, .50); dkp = (.10, .105, .115); bolt = (.38, .39, .41)
    for x in (-X, X): K.tube('metal', (x, 0, 0), (x, Y, 0), R, si, 28); K.ball('metal', (x, Y, 0), R, si)
    K.tube('metal', (-X, Y, 0), (X, Y, 0), R * .999, si, 28)
    q = [(-X, .035, 0), (-XR, .035, -D + .16), (-XR + .16, .035, -D), (XR - .16, .035, -D), (XR, .035, -D + .16), (X, .035, 0)]
    for a, b in zip(q, q[1:]): K.tube('metal', a, b, RB, s2, 12); K.ball('metal', b, RB, s2)
    for sx in (-1, 1):
        b = (sx * (XR + PX), 0, -(D + PZ)); t = (b[0], YP, b[2]); c = (sx * XR, YR, -D)
        K.tube('metal', b, t, .03, s2, 12); K.ball('metal', t, .036, s2); K.tube('metal', t, c, .008, ca, 6); K.tube('metal', (sx * X, Y, 0), c, .008, ca, 6); K.ball('metal', c, .016, ca)
        K.tube('metal', (b[0], .0, b[2]), (b[0], .03, b[2]), .09, (.12, .13, .15), 14)          # base de los postes traseros
    K.tube('metal', (-XR, YR, -D), (XR, YR, -D), .008, ca, 6)
    # uniones: manguito de esquina con pernos, placa de base, abrazaderas y ganchos para la red
    for sx in (-1, 1):
        x = sx * X
        K.tube('metal', (x, Y - .19, 0), (x, Y - .075, 0), R + .007, s2, 28); K.tube('metal', (x - sx * .19, Y, 0), (x - sx * .075, Y, 0), R + .007, s2, 28)
        for q in (.105, .16):
            K.tube('metal', (x, Y - q, R + .001), (x, Y - q, R + .018), .010, bolt, 6); K.tube('metal', (x - sx * q, Y, R + .001), (x - sx * q, Y, R + .018), .010, bolt, 6)
        K.tube('metal', (x, 0, 0), (x, .020, 0), R + .045, dkp, 24); K.tube('metal', (x, .02, 0), (x, .11, 0), R + .008, s2, 28)
        for i in range(4): t = math.pi / 4 + i * math.pi / 2; K.tube('metal', (x + .083 * math.cos(t), .018, .083 * math.sin(t)), (x + .083 * math.cos(t), .032, .083 * math.sin(t)), .009, bolt, 6)
        for i in range(1, 11): y = i * Y / 11; K.tube('metal', (x, y, -R + .004), (x, y, -R - .020), .005, dkp, 6)
        K.tube('metal', (sx * (XR + PX), YP * .55, -(D + PZ)), (sx * (XR + PX), YP * .55 + .05, -(D + PZ)), .038, dkp, 12)
        # contrapeso de goma sobre la barra de base y rueda de transporte
        K.box('metal', (sx * (XR - .50), .085, -D), (.46, .13, .17), dkp, bevel=.025); K.box('metal', (sx * (XR - .50), .155, -D), (.12, .02, .175), (.85, .72, .10), bevel=.006)
        K.tube('metal', (sx * (XR + .01), .075, -D * .62), (sx * (XR + .06), .075, -D * .62), .075, dkp, 16); K.tube('metal', (sx * (XR + .06), .075, -D * .62), (sx * (XR + .068), .075, -D * .62), .035, bolt, 10)
    for i in range(1, 24): x = -X + 2 * X * i / 24; K.tube('metal', (x, Y, -R + .004), (x, Y, -R - .020), .005, dkp, 6)
    K.ao(.5, 20); K.out(os.path.join(MD, 'arco.glb'))

# ================= ESTADIO =================
def estadio():
    clear(); K = Kit(); seats = []; people = []; dk, con, st = (.030, .033, .040), (.30, .295, .28), (.36, .37, .385); Pi = math.pi; q = Pi / 2
    def boards(x0, z0, x1, z1, u0):
        """valla publicitaria inclinada con marco de aluminio, soportes en A y lastre"""
        a, b = Vector((x0, z0)), Vector((x1, z1)); d = (b - a); L = d.length; d /= L; n = Vector((-d.y, d.x)); nl = round(L / 1.95); h = .92; t = .10
        p = lambda q, y, o: (q.x + n.x * o, y, q.y + n.y * o); K.quad('led', [p(a, .07, 0), p(b, .07, 0), p(b, h, -t), p(a, h, -t)], (1, 1, 1), ((u0, 0), (u0 + nl / 6, 0), (u0 + nl / 6, 1), (u0, 1)))
        mid = (a + b) / 2; ry = math.atan2(-d.y, d.x)
        for y, hh, o in ((.035, .07, -.02), (h + .02, .04, -t - .02)): K.box('estadio', (mid.x + n.x * o, y, mid.y + n.y * o), (L, hh, .07), st, ry=ry, bevel=.012)
        k = max(1, int(L / 1.5))
        for i in range(k + 1):
            q_ = a + d * (.02 + (L - .04) * i / k); K.tube('estadio', p(q_, 0, -.55), p(q_, h * .85, -t - .05), .016, st, 6); K.tube('estadio', p(q_, .02, -.04), p(q_, .02, -.6), .016, st, 6); w_ = p(q_, .07, -.5)
            if i < k: w2 = q_ + d * (L / k / 2); K.box('estadio', p(w2, .06, -.45), (.4, .12, .2), (.09, .09, .085), ry=ry, bevel=.03)
        K.quad('estadio', [p(b, .0, -.12), p(a, .0, -.12), p(a, h, -t - .06), p(b, h, -t - .06)], (.10, .105, .11)); return u0 + (nl + 1) / 6
    # vallas separadas, con pasos en las esquinas como en un torneo real
    u = 0
    for (x0, z0, x1, z1) in ((-SX + 1.1, -SZ, -.02, -SZ), (.02, -SZ, SX - 1.1, -SZ), (SX, -SZ + 1.1, SX, -3.9), (SX, -3.7, SX, 3.7), (SX, 3.9, SX, SZ - 1.1), (SX - 1.1, SZ, .02, SZ), (-.02, SZ, -SX + 1.1, SZ), (-SX, SZ - 1.1, -SX, 3.9), (-SX, 3.7, -SX, -3.7), (-SX, -3.9, -SX, -SZ + 1.1)): u = boards(x0, z0, x1, z1, u)
    cols = [((.040, .050, .075), (.055, .070, .105)), ((.42, .045, .030), (.50, .06, .04)), ((.55, .56, .57), (.62, .63, .64))]
    def stand(cx, cz, L, rows, face, roof=True, y0=1.1, dens=.86):
        """grada de hormigón con asientos, escaleras, barandas y (opcional) cubierta. face: hacia dónde mira el público (0 = +z)"""
        co, si = math.cos(face), math.sin(face); w = lambda x, y, z: (cx + x * co + z * si, y, cz - x * si + z * co); dr, dh = .84, .44; ry = face; H = y0 + rows * dh; Z = -rows * dr
        K.box('estadio', w(0, y0 / 2, .08), (L, y0, .16), con, ry=ry, bevel=.02); n_ = int(L / 2.6)
        for i in range(n_ + 1): K.box('estadio', w((i / n_ - .5) * (L - .3), y0 / 2, .19), (.26, y0, .10), tuple(v * .8 for v in con), ry=ry, bevel=.015)
        K.box('estadio', w(0, y0 - .06, .12), (L + .1, .12, .30), tuple(v * 1.15 for v in con), ry=ry, bevel=.02)
        ai = [-.27, .27] if L > 12 else [0]
        for r in range(rows):
            z = -r * dr - dr / 2; y = y0 + r * dh; K.box('estadio', w(0, y - .35, z), (L, .7, dr), con, ry=ry)
            n = int((L - .8) / .54)
            for i in range(n):
                x = (i - (n - 1) / 2) * .54
                if any(abs(x - f * L) < .55 for f in ai): continue
                sec = 0 if abs(x) < .27 * L else 1; c1, c2 = cols[2 if (sec == 0 and abs(((x * 1.2 + (rows / 2 - r) * .55) + 40) % 5.2 - 2.6) < .35) else sec]
                K.box('estadio', w(x, y + .40, z - .08), (.44, .045, .40), c1, ry=ry); K.box('estadio', w(x, y + .62, z - .29), (.44, .40, .045), c2, ry=ry, rx=-.14); K.box('estadio', w(x, y + .2, z - .12), (.05, .38, .07), dk, ry=ry)
                if random.random() < dens: p = w(x + random.uniform(-.04, .04), y, z - .06); seats.append([round(p[0], 3), round(y, 3), round(p[2], 3), round(face + random.uniform(-.3, .3), 3), 1])
            for f in ai:
                K.box('estadio', w(f * L, y - .11, z + dr / 2 + .02), (.95, .22, .42), tuple(v * 1.1 for v in con), ry=ry); K.box('estadio', w(f * L, y + .005, z + dr / 2 + .20), (.95, .012, .06), (.75, .62, .06), ry=ry)
        for sx in (-1, 1):
            for r in range(rows): K.box('estadio', w(sx * (L / 2 + .07), (y0 + r * dh + .5) / 2, -r * dr - dr / 2), (.14, y0 + r * dh + .5, dr + .01), tuple(v * .92 for v in con), ry=ry)
            K.tube('estadio', w(sx * (L / 2 + .07), y0 + 1.0, 0), w(sx * (L / 2 + .07), H + 1.0, Z), .022, st, 6)
        for yy in (.45, .95): K.tube('estadio', w(-L / 2, y0 + yy, .10), w(L / 2, y0 + yy, .10), .020, st, 6)
        for sx in np.linspace(-L / 2 + .06, L / 2 - .06, max(2, int(L / 1.5))): K.tube('estadio', w(sx, y0, .10), w(sx, y0 + .95, .10), .018, st, 6)
        if not roof:
            for yy in (.5, 1.0): K.tube('estadio', w(-L / 2, H + yy, Z), w(L / 2, H + yy, Z), .02, st, 6)
            for sx in np.linspace(-L / 2, L / 2, int(L / 1.8)): K.tube('estadio', w(sx, 0, Z), w(sx, H + 1.0, Z), .028, st, 6)
            K.box('estadio', w(0, H * .5, Z - .03), (L, H, .05), tuple(v * .6 for v in con), ry=ry); return
        # fondo con palcos de vidrio, cabina y cubierta metálica volada con cerchas
        K.box('estadio', w(0, (H + 2.9) / 2, Z - .12), (L + .28, H + 2.9, .24), (.085, .09, .10), ry=ry); K.box('estadio', w(0, H + .55, Z + .05), (L, 1.1, .12), (.11, .115, .125), ry=ry)
        m = int(L / 1.7)
        for i in range(m):
            x = (i - (m - 1) / 2) * 1.7; K.box('vidrio', w(x, H + 1.75, Z + .04), (1.56, 1.15, .05), (.05, .075, .095), ry=ry); K.box('estadio', w(x + .85, H + 1.75, Z + .07), (.07, 1.2, .10), (.34, .35, .36), ry=ry)
        for yy in (1.13, 2.36): K.box('estadio', w(0, H + yy, Z + .08), (L, .08, .14), (.34, .35, .36), ry=ry)
        W_ = -Z * 1.08; K.box('estadio', w(0, H + 3.15, Z + W_ / 2 - .1), (L + 1.0, .09, W_), (.20, .21, .225), ry=ry, rx=-.09); K.box('estadio', w(0, H + 3.15 + W_ / 2 * .09, Z + W_ - .08), (L + 1.05, .30, .10), (.70, .06, .035), ry=ry, bevel=.02)
        k = int(L / 3.2)
        for i in range(k + 1):
            x = (i / k - .5) * L; A = w(x, H + 3.0 + W_ * .045 * 1.9, Z + W_ - .25); B_ = w(x, H + 2.95, Z); C_ = w(x, H + 1.9, Z + .1); K.tube('estadio', A, B_, .045, st, 8); K.tube('estadio', w(x, H + 3.0, Z + W_ * .55), C_, .035, st, 6)
            for j in range(5): f0 = j / 5; K.tube('estadio', w(x, H + 2.95 + .085 * W_ * f0, Z + W_ * f0), w(x, H + 2.72 + .085 * W_ * (f0 + .1), Z + W_ * min(1, f0 + .1)), .014, st, 5)
        for i in range(int(L / 2.4)): x = (i - (int(L / 2.4) - 1) / 2) * 2.4; K.box('luz', w(x, H + 2.86, Z + W_ * .6), (.9, .03, .12), (1, .97, .9), ry=ry)
    stand(-SX - 2.3, 0, 25.5, 8, q); stand(0, -SZ - 3.0, 14.5, 6, 0, False, .9); stand(0, SZ + 4.4, 14.5, 5, 2 * q, False, .9); stand(SX + 6.2, 0, 7.6, 5, -q, False, .7)
    # ---- carpas del torneo, con lona tensada, faldón y patas ----
    def tent(cx, cz, sz, col, trim, ry=0):
        co, si = math.cos(ry), math.sin(ry); w = lambda x, y, z: (cx + x * co + z * si, y, cz - x * si + z * co); h, top = 2.25, 3.35; hs = sz / 2; N = 8
        prof = lambda t: h + .02 + (top - h) * (t ** 1.55)          # curva de la lona
        for side in range(4):
            a = side * q; ca, sa = math.cos(a), math.sin(a); f = lambda x, y, z: w(x * ca + z * sa, y, -x * sa + z * ca)
            for i in range(N):
                t0, t1 = i / N, (i + 1) / N; r0, r1 = hs * (1 - t0), hs * (1 - t1); K.quad('tela', [f(-r0, prof(t0), r0), f(r0, prof(t0), r0), f(r1, prof(t1), r1), f(-r1, prof(t1), r1)], tuple(v * (1 + .10 * (side % 2)) for v in col))
            for i in range(10): x0, x1 = -hs + sz * i / 10, -hs + sz * (i + 1) / 10; d_ = .03 * math.sin(i * 2.1); K.quad('tela', [f(x0, h - .30 - .02 * (i % 2), hs + d_), f(x1, h - .30 - .02 * ((i + 1) % 2), hs + .03 * math.sin((i + 1) * 2.1)), f(x1, h + .03, hs), f(x0, h + .03, hs)], trim if side % 2 == 0 else col)
            K.tube('estadio', f(hs - .05, 0, hs - .05), f(hs - .05, h, hs - .05), .025, st, 8); K.tube('estadio', f(-hs + .05, h - .02, hs - .05), f(hs - .05, h - .02, hs - .05), .018, st, 6); K.box('estadio', f(hs - .05, .06, hs - .05), (.34, .12, .34), dk, bevel=.02)
    nv, ro, bl = (.030, .035, .055), (.42, .035, .025), (.60, .61, .62)
    for i, (z, c1, c2) in enumerate(((-9.4, nv, ro), (-5.9, nv, bl), (5.9, nv, ro), (9.4, ro, bl))): tent(SX + 3.3, z, 3.1, c1, c2, 0)
    for sx in (-1, 1): tent(sx * (SX + 1.6), -SZ - 3.4, 3.0, nv if sx > 0 else ro, bl)
    # ---- bancos, mesas, neveras, conos y gente alrededor ----
    def bench(cx, cz, L, ry):
        co, si = math.cos(ry), math.sin(ry); w = lambda x, y, z: (cx + x * co + z * si, y, cz - x * si + z * co)
        for z in (-.09, .09): K.box('estadio', w(0, .45, z), (L, .035, .15), (.46, .045, .03), ry=ry, bevel=.01)
        K.box('estadio', w(0, .72, -.22), (L, .20, .03), (.46, .045, .03), ry=ry, bevel=.01)
        for x in (-L * .4, 0, L * .4): K.box('estadio', w(x, .22, 0), (.05, .44, .34), dk, ry=ry); K.box('estadio', w(x, .58, -.20), (.05, .40, .04), dk, ry=ry)
    for z in (-6.0, 6.0, -9.3, 9.3): bench(SX + 2.7, z, 2.3, -q)
    for z in (-9.0, 0, 9.0): bench(-SX - 1.0, z, 3.0, q)
    def person(x, z, f, kind=2): people.append([round(x, 3), 0, round(z, 3), round(f, 3), kind])
    for z in np.arange(-10.2, 10.3, .62):
        if random.random() < .74: person(SX + 1.15 + random.uniform(-.15, .5), z + random.uniform(-.15, .15), -q + random.uniform(-.5, .5), 2)
    for z in np.arange(-10, 10.1, 1.7):
        if random.random() < .55: person(-SX - .9 + random.uniform(-.2, .2), z, q + random.uniform(-.6, .6), 2)
    for x in np.arange(-6.6, 6.7, 1.15):
        if random.random() < .55: person(x, -SZ - 1.1 - random.uniform(0, .6), random.uniform(-.5, .5), 2)
        if random.random() < .5: person(x, SZ + 1.2 + random.uniform(0, .8), Pi + random.uniform(-.5, .5), 2)
    for i in range(14): person(SX + 3.3 + random.uniform(-1.2, 1.4), random.choice((-9.4, -5.9, 5.9, 9.4)) + random.uniform(-1.3, 1.3), random.uniform(-3, 3), 2)
    for (x, z, c) in ((SX + 2.6, -4.2, (.75, .75, .76)), (SX + 2.6, 7.7, (.05, .16, .42)), (-SX - 1.0, 5.4, (.05, .16, .42)), (SX + 1.0, SZ - .4, (.75, .75, .76))): K.box('estadio', (x, .19, z), (.62, .34, .38), c, bevel=.03); K.box('estadio', (x, .38, z), (.64, .06, .40), (.85, .85, .85), bevel=.02)
    for (x, z) in ((SX - .75, SZ - .75), (-SX + .75, SZ - .75), (SX - .75, -SZ + .75), (-SX + .75, -SZ + .75)):
        for k in range(3): xx, zz = x + (k % 2) * .28, z + (k // 2) * .3; K.tube('estadio', (xx, .015, zz), (xx, .30, zz), .085, (.85, .20, .02), 14, .018); K.box('estadio', (xx, .012, zz), (.24, .024, .24), (.85, .20, .02), bevel=.008)
    # ---- torres de luz ----
    lamps = []
    for sx in (-1, 1):
        for sz in (-1, 1):
            b = Vector((sx * (SX + (9.0 if sx < 0 else 7.6)), 0, sz * (SZ + 3.6))); h = 13.5; K.box('estadio', (b.x, .25, b.z), (1.5, .5, 1.5), con, bevel=.04)
            for ox, oz in ((-.4, -.4), (.4, -.4), (.4, .4), (-.4, .4)): K.tube('estadio', (b.x + ox, .4, b.z + oz), (b.x + ox * .5, h, b.z + oz * .5), .05, st, 6)
            for i in range(11):
                y, y2 = .4 + (h - .4) * i / 11, .4 + (h - .4) * (i + 1) / 11; k0, k1 = .4 * (1 - .5 * i / 11), .4 * (1 - .5 * (i + 1) / 11); s_ = 1 if i % 2 else -1
                for e in (-1, 1): K.tube('estadio', (b.x - k0 * s_, y, b.z + e * k0), (b.x + k1 * s_, y2, b.z + e * k1), .02, st, 5); K.tube('estadio', (b.x + e * k0, y, b.z - k0 * s_), (b.x + e * k1, y2, b.z + k1 * s_), .02, st, 5)
            f = math.atan2(-b.x, -b.z); co, si = math.cos(f), math.sin(f); lamps.append([b.x, h + .8, b.z])
            for r in range(3): yr = h - .1 + r * .78; K.box('estadio', (b.x, yr, b.z), (3.3, .09, .12), st, ry=f)
            for r in range(3):
                for k in range(5):
                    x = (k - 2) * .66; yr = h + .28 + (r - .0) * .78 - .1; p = (b.x + x * co + .12 * si, yr, b.z - x * si + .12 * co); K.box('estadio', p, (.52, .50, .16), dk, ry=f, rx=.45, bevel=.02); p2 = (p[0] + .09 * si, yr - .045, p[2] + .09 * co); K.box('luz', p2, (.44, .42, .02), (.92, .93, .92), ry=f, rx=.45)
    # ---- marcador sobre la grada del fondo ----
    Zm = -SZ - 9.3
    for sx in (-2.0, 2.0): K.tube('estadio', (sx, 0, Zm - .2), (sx, 5.6, Zm - .2), .11, st, 10)
    K.box('estadio', (0, 6.4, Zm), (5.4, 2.0, .3), dk, bevel=.04); K.box('estadio', (0, 7.55, Zm), (5.4, .34, .22), (.70, .06, .035), bevel=.03); K.quad('marcador', [(-2.55, 5.52, Zm + .17), (2.55, 5.52, Zm + .17), (2.55, 7.27, Zm + .17), (-2.55, 7.27, Zm + .17)], (1, 1, 1))
    # ---- césped (también fuera de las vallas), andenes ----
    K.quad('cesped', [(-70, 0, 70), (70, 0, 70), (70, 0, -70), (-70, 0, -70)], (1, 1, 1)); K.box('estadio', (-SX - 1.55, .02, 0), (1.7, .04, 26), tuple(v * 1.05 for v in con), bevel=.01)
    for sx in (-1, 1):
        for sz in (-1, 1): K.tube('estadio', (sx * LX, 0, sz * HALF), (sx * LX, 1.2, sz * HALF), .013, (.88, .88, .85), 8); K.quad('tela', [(sx * LX, .95, sz * HALF), (sx * LX - sx * .32, 1.02, sz * HALF + .05), (sx * LX - sx * .32, 1.08, sz * HALF + .05), (sx * LX, 1.19, sz * HALF)], (.72, .06, .03))
    # ---- árboles: tarjetas con los sprites renderizados (x, z, tamaño, especie) ----
    tr = []; rr = random.Random(8); clear_ = lambda x, z: not (-SX - 12 < x < SX + 10.5 and -SZ - 10.5 < z < SZ + 10)
    for i in range(130):
        a = 2 * Pi * (i + rr.random() * .8) / 130; R = rr.uniform(27, 46); x, z = math.sin(a) * R, math.cos(a) * R * 1.1
        if clear_(x, z): tr.append([round(x, 2), round(z, 2), round(rr.uniform(.85, 1.45), 2), rr.choices((0, 1, 2, 3), (4, 3, 2, 2))[0]])
    for (x, z, s_, k) in ((SX + 12, -7, 1.15, 0), (SX + 13, 1.5, 1.35, 3), (SX + 12.5, 9, 1.1, 1), (4.8, -SZ - 12, 1.3, 0), (-6.5, -SZ - 12.5, 1.2, 1), (9.5, -SZ - 11.5, 1.25, 3), (-1.5, SZ + 12, 1.2, 0)): tr.append([x, z, s_, k])
    K.ao(); K.out(os.path.join(MD, 'estadio.glb')); json.dump(dict(asientos=seats, gente=people, arboles=tr, torres=lamps, arco=dict(X=GX, Y=GY, D=GD), linea=HALF, banda=LX, vallaX=SX, vallaZ=SZ), open(os.path.join(MD, 'estadio.json'), 'w'), separators=(',', ':')); print('asientos', len(seats), 'gente', len(people), 'arboles', len(tr))

# ================= BALÓN =================
def balon():
    clear(); bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=28, radius=.11); o = bpy.context.object; o.name = 'balon'; bpy.ops.object.shade_smooth(); m = bpy.data.materials.new('balon'); o.data.materials.append(m)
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
            elif kind == 'de_pie': loc[f'upperarm_{s}'] = R('Y', k * 40) @ R('X', -6 - 10 * (k > 0)); loc[f'lowerarm_{s}'] = R('X', -22 - 40 * (k > 0)) @ R('Z', -k * 16); loc[f'thigh_{s}'] = R('X', -4 * k); loc[f'calf_{s}'] = R('X', 5)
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
        if hw[i] > .6: return (0, 0, 1) if base[i, 2] > top - .07 or (base[i, 1] > -.02 and base[i, 2] > top - .16) else (0, 1, 0)
        return (0, 1, 0) if ha[i] > .5 or (aw[i] > .55 and SL[i] > .35) else ((0, 0, 0) if lg[i] > .5 else (1, 0, 0))
    aw = W[:, [i for i, n in enumerate(H.names) if n.startswith(('upperarm', 'lowerarm'))]].sum(1); el_ = H.j('lowerarm_l'); SL = np.clip((np.abs(base[:, 0]) - el_[0]) / .10 + .4, 0, 1)
    from mathutils.kdtree import KDTree
    for kind, nt in (('sentado', 560), ('festejo', 560), ('de_pie', 660)):
        P = pose(kind); me = bpy.data.meshes.new(kind); me.from_pydata(P.tolist(), [], fs); kd = KDTree(len(P)); [kd.insert(p, i) for i, p in enumerate(P)]; kd.balance()
        o = bpy.data.objects.new(kind, me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; me.materials.append(bpy.data.materials.new(kind))
        m = o.modifiers.new('d', 'DECIMATE'); n = sum(len(f) - 2 for f in fs); m.ratio = nt / n; bpy.ops.object.modifier_apply(modifier='d'); me = o.data
        if kind != 'sentado': # corte recto en el borde de la camiseta
            import bmesh; bm = bmesh.new(); bm.from_mesh(me); hz = H.j('thigh_l')[2] - .03; br = [f for f in bm.faces if abs(f.calc_center_median().x) < .24]; bmesh.ops.bisect_plane(bm, geom=br + list({e for f in br for e in f.edges}) + list({v for f in br for v in f.verts}), plane_co=(0, 0, hz), plane_no=(0, 0, 1)); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')          # color por cara: límites nítidos entre camiseta, piel y pelo
        for f in me.polygons:
            c = cl(kd.find(f.center)[1])
            if kind != 'sentado' and c[1] == 0 and c[2] == 0 and abs(f.center.x) < .24: c = (1, 0, 0) if f.center.z > H.j('thigh_l')[2] - .03 else (0, 0, 0)
            for l in f.loop_indices: ca.data[l].color = (*c, 1)
        me.color_attributes.active_color = ca; print(kind, len(me.polygons))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', 'publico.blend'), compress=True); bpy.ops.export_scene.gltf(filepath=os.path.join(MD, 'publico.glb'), export_format='GLB', export_animations=False, export_vertex_color='ACTIVE', export_image_format='NONE')

if len(sys.argv) < 2 or 'texturas' in sys.argv: pitch_texture(os.path.join(TX, 'cancha.webp'), GX, HALF, LX, SX, SZ); led_texture(os.path.join(TX, 'vallas.webp')); ball_texture(os.path.join(TX, 'balon.webp'), os.path.join(TX, 'balon_normal.webp'))
Q = sys.argv[1:]
for n, f in (('arco', arco), ('estadio', estadio), ('balon', balon), ('publico', publico)):
    if not Q or n in Q: f()
