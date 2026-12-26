"""Genera los dos arqueros (malla, ropa, guantes, botas, rig y texturas) y guarda .blend y .glb
   Uso:  python 01_arqueros.py      (con el módulo bpy)   o   blender -b -P 01_arqueros.py"""
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils import noise as mn
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhbase import Human, HERE
from pinturas import eye_texture, skin_texture, kit_texture, fold_normal, KX, KZ
OUT = os.path.join(HERE, '..', 'assets'); os.makedirs(os.path.join(HERE, 'blend'), exist_ok=True)

KEEPERS = {
 'arquero_a': dict(african=0.0, extra=[('head-oval', .4), ('chin-width-incr', .25)], skin=(203, 150, 118), hair=(52, 34, 22), pelo='corto',
     kit=dict(base=(20, 196, 156), dark=(6, 74, 82), acc=(238, 255, 90), num='1', name='CÓNDOR'), glove=((.93, .95, .95), (.02, .45, .36)), boot=((.88, .95, .12), (.03, .05, .06))),
 'arquero_b': dict(african=0.75, extra=[('head-rectangular', .35), ('chin-bones-incr', .4)], skin=(122, 78, 54), hair=(17, 13, 12), pelo='rapado',
     kit=dict(base=(250, 104, 36), dark=(96, 16, 44), acc=(255, 226, 120), num='12', name='JAGUAR'), glove=((.95, .93, .9), (.75, .1, .06)), boot=((.95, .95, .97), (.85, .12, .1))),
}

def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def sub_bm(H, faces, uvs=False):
    """BMesh con un subconjunto de caras; conserva los pesos del rig en la capa de deformación"""
    bm = bmesh.new(); dl = bm.verts.layers.deform.new(); ul = bm.loops.layers.uv.new('UV'); vm = {}
    for f, t in faces:
        for i in f:
            if i not in vm:
                v = bm.verts.new(H.V[i]); vm[i] = v
                for b in np.nonzero(H.W[i] > .004)[0]: v[dl][int(b)] = float(H.W[i, b])
        try: fc = bm.faces.new([vm[i] for i in f])
        except ValueError: continue
        fc.smooth = True
        for l, k in zip(fc.loops, t): l[ul].uv = H.VT[k]
    return bm, dl, ul

def wt(v, dl, idx): return sum(v[dl].get(i, 0) for i in idx)
def cut(bm, co, no, sel=None):
    """corta con un plano y borra el lado al que apunta la normal"""
    fs = [f for f in bm.faces if sel is None or sel(f)]; geom = set(fs)
    for f in fs: geom.update(f.edges); geom.update(f.verts)
    bmesh.ops.bisect_plane(bm, geom=list(geom), plane_co=co, plane_no=no, dist=1e-5)
    n = Vector(no); kill = [f for f in bm.faces if (sel is None or sel(f)) and (f.calc_center_median() - Vector(co)).dot(n) > 0]
    bmesh.ops.delete(bm, geom=kill, context='FACES')
def subdivide(bm, n=1):
    for _ in range(n): bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True, smooth=.6)
def lap(bm, n, f=.5, pin_border=True):
    vs = [v for v in bm.verts if not (pin_border and v.is_boundary)]
    for _ in range(n): bmesh.ops.smooth_vert(bm, verts=vs, factor=f, use_axis_x=True, use_axis_y=True, use_axis_z=True)
def hem(bm, dirf, depth=.012):
    """dobladillo: los bordes abiertos giran hacia adentro para que la tela tenga grosor"""
    r = bmesh.ops.extrude_edge_only(bm, edges=[e for e in bm.edges if e.is_boundary])
    for v in [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]: v.co += dirf(v) * depth
    for f in bm.faces: f.smooth = True
def closest_axis(p, a, b):
    a, b = Vector(a), Vector(b); d = b - a; t = max(-.3, min(1.3, (p - a).dot(d) / d.length_squared)); return a + d * t, t

def kit_uv(bm, ul):
    bm.normal_update()
    for f in bm.faces:
        back = f.normal.y > 0; c = f.calc_center_median()
        for l in f.loops:
            p = l.vert.co; u = (p.x + KX) / (2 * KX) * .5
            l[ul].uv = ((1 - u) if back else u, p.z / KZ)

def finish(bm, name, mat, H):
    """BMesh -> objeto con grupos de vértices"""
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    for n in H.names: ob.vertex_groups.new(name=n)
    bm.to_mesh(me); bm.free(); me.materials.append(mat); return ob

def material(name, color=(1, 1, 1), rough=.7, tex=None, normal=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(tex)); nt.links.new(t.outputs[0], b.inputs['Base Color'])
    return m

def decimate(ob, ratio):
    m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='dec')

def paint(ob, fn):
    ca = ob.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for v in ob.data.vertices: ca.data[v.index].color = (*fn(v), 1)

def make(name, C):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    H = Human(C['african'], .5, C['extra']); J = {b: Vector(H.j(b)) for b in H.names}; T = {b: Vector(H.j(b, 'tail')) for b in H.names}
    ix = lambda *p: [i for i, n in enumerate(H.names) if n.startswith(p)]
    body, tights = H.F['body'], H.F['helper-tights']; V = H.V
    ARM = ix('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'); LEG = ix('thigh', 'calf', 'foot', 'ball')
    side = lambda s: ix(*[f'{b}_{s}' for b in ('upperarm', 'lowerarm', 'hand')])
    objs = []; tx = os.path.join(OUT, 'textures')
    kit_png = os.path.join(tx, name + '_kit.webp'); skin_png = os.path.join(tx, name + '_piel.webp')
    kit_texture(kit_png, C['kit'], J)
    Mk = material('kit', rough=.78, tex=kit_png)
    hip, knee, ankle = J['thigh_l'].z, J['calf_l'].z, J['foot_l'].z
    hemz = hip - .035; collar = J['neck_01'].copy()

    # ---------- camiseta (manga larga de arquero) ----------
    fs = [f for f in tights if V[f[0]].mean(0)[2] > hemz - .12 and H.W[f[0]][:, LEG].sum(1).mean() < .97]
    bm, dl, ul = sub_bm(H, fs)
    isarm = lambda f: sum(wt(v, dl, ARM) for v in f.verts) / len(f.verts) > .5
    cut(bm, (0, 0, hemz), (0, 0, -1), lambda f: not isarm(f))
    up = Vector((0, -.42, 1)).normalized(); cut(bm, collar + Vector((0, 0, .028)), up, lambda f: not isarm(f))
    for s in 'lr':
        a, w = J[f'lowerarm_{s}'], J[f'hand_{s}']; d = (w - a).normalized(); S = side(s)
        cut(bm, w - d * .015, d, lambda f: sum(wt(v, dl, S) for v in f.verts) / len(f.verts) > .5)
    subdivide(bm); lap(bm, 6, .5); bm.normal_update()
    nrm = {v: v.normal.copy() for v in bm.verts}
    for v in bm.verts:
        p = v.co; arm = wt(v, dl, ARM); n = nrm[v]
        off = .011 + .012 * float(smooth(hemz + .35, hemz, p.z)) * (1 - arm)
        # pliegues: ruido estirado a lo largo de la tela, más fuerte en codos, axilas y cintura
        q = Vector((p.x * 9, p.y * 9, p.z * 22)) if arm < .5 else Vector((p.x * 30, p.y * 12, p.z * 12))
        k = .35 + .65 * float(smooth(hemz + .3, hemz + .05, p.z)) if arm < .5 else .6
        if arm >= .5:
            for s in 'lr': k += .8 * math.exp(-((p - J[f'lowerarm_{s}']).length / .07) ** 2)
            off += .006
        f = 1 - abs(mn.noise(q)) * 2
        v.co = p + n * (off + .0105 * k * f + .005 * k * mn.noise(q * 2.3))
        if arm > .5:   # puño ajustado
            for s in 'lr':
                dd = (p - J[f'hand_{s}']).length
                if dd < .09: v.co = v.co.lerp(p + n * .006, 1 - dd / .09)
        if p.z > collar.z - .03 and arm < .3: v.co = v.co.lerp(p + n * .005, float(smooth(collar.z - .03, collar.z + .03, p.z)))
    lap(bm, 1, .4); kit_uv(bm, ul)
    cen = Vector((0, .02, 0))
    def inward(v):
        if v.co.z < hemz + .05 and wt(v, dl, ARM) < .5: return Vector((-v.co.x, -(v.co.y - .02), 0)).normalized() + Vector((0, 0, .2))
        for s in 'lr':
            if (v.co - J[f'hand_{s}']).length < .1: return (J[f'hand_{s}'] - v.co).normalized()
        return Vector((-v.co.x, -(v.co.y - .02), -.4)).normalized()
    hem(bm, inward); jersey = finish(bm, 'camiseta', Mk, H); objs.append(jersey)

    # ---------- pantaloneta ----------
    hl = .60
    fs = [f for f in tights if knee < V[f[0]].mean(0)[2] < hip + .1 and H.W[f[0]][:, ARM].sum(1).mean() < .1]
    bm, dl, ul = sub_bm(H, fs); cut(bm, (0, 0, hip + .085), (0, 0, 1))
    for s in 'lr':
        a, b = J[f'thigh_{s}'], J[f'calf_{s}']; d = (b - a).normalized(); sg = 1 if s == 'l' else -1
        cut(bm, a + d * (b - a).length * hl, d, lambda f: f.calc_center_median().x * sg > 0)
    subdivide(bm); lap(bm, 5, .5)
    zc = min(v.co.z for v in bm.verts if abs(v.co.x) < .008)          # altura de la entrepierna
    for v in bm.verts:
        p = v.co; s = 'l' if p.x > 0 else 'r'; c, t = closest_axis(p, J[f'thigh_{s}'], J[f'calf_{s}'])
        n = v.normal.copy(); rad = (p - c); rad.z *= .2; rad.normalize()
        g = float(smooth(hip + .06, zc - .02, p.z)); inner = max(0, -(p.x - c.x) * (1 if s == 'l' else -1)) / .09
        off = .008 + g * .028 * (1 - .72 * min(1, inner))
        dr = n.lerp(rad, g).normalized(); ang = math.atan2(p.y - c.y, p.x - c.x)
        fold = math.sin(ang * 5 + 2.2 * mn.noise(Vector((p.x * 4, p.y * 4, p.z * 3)))) * .0055 * g
        v.co = p + dr * (off + fold + .003 * mn.noise(p * 26))
    lap(bm, 1, .4); kit_uv(bm, ul)
    def inw(v):
        if v.co.z > hip: return Vector((-v.co.x, -v.co.y, 0)).normalized()
        s = 'l' if v.co.x > 0 else 'r'; return (closest_axis(v.co, J[f'thigh_{s}'], J[f'calf_{s}'])[0] - v.co).normalized() + Vector((0, 0, .5))
    hem(bm, inw, .014); objs.append(finish(bm, 'pantaloneta', Mk, H))

    # ---------- medias ----------
    fs = [f for f in tights if ankle - .03 < V[f[0]].mean(0)[2] < knee + .02 and H.W[f[0]][:, ARM].sum(1).mean() < .1]
    bm, dl, ul = sub_bm(H, fs); cut(bm, (0, 0, knee - .055), (0, 0, 1)); cut(bm, (0, 0, ankle + .012), (0, 0, -1)); subdivide(bm); lap(bm, 2, .5); bm.normal_update()
    for v in bm.verts:
        p = v.co; s = 'l' if p.x > 0 else 'r'; c, t = closest_axis(p, J[f'calf_{s}'], J[f'foot_{s}'])
        shin = max(0, -v.normal.y) * float(smooth(ankle + .06, ankle + .12, p.z) * smooth(knee - .09, knee - .14, p.z))
        band = float(smooth(knee - .105, knee - .1, p.z)); v.co = p + v.normal * (.0045 + .006 * shin + .0035 * band + .0012 * math.sin(p.z * 420) * float(smooth(ankle + .05, ankle, p.z)))
    kit_uv(bm, ul); hem(bm, lambda v: (closest_axis(v.co, J['calf_l' if v.co.x > 0 else 'calf_r'], J['foot_l' if v.co.x > 0 else 'foot_r'])[0] - v.co).normalized(), .01)
    objs.append(finish(bm, 'medias', Mk, H))

    # ---------- piel: cabeza, cuello y piernas visibles ----------
    skf = []
    for f in body:
        c = V[f[0]].mean(0); w = H.W[f[0]].mean(0)
        if w[ARM].sum() > .15: continue
        if c[2] > collar.z - .075 or (knee - .085 < c[2] < hip - .12 and w[LEG].sum() > .6): skf.append(f)
    bm, dl, ul = sub_bm(H, skf)
    # borra el interior de la boca y las cuencas (no se ven)
    bm.normal_update()
    head_c = (J['head'] + T['head']) / 2
    uvh = skin_texture(skin_png, H, skf, C, J, T)
    for f in bm.faces:
        c = f.calc_center_median()
        for l in f.loops: l[ul].uv = uvh(l.vert.co, c)
    Ms = material('piel', rough=.52, tex=skin_png); skin = finish(bm, 'piel', Ms, H); decimate(skin, .52); objs.append(skin)

    # ---------- ojos ----------
    bm, dl, ul = sub_bm(H, H.F['helper-l-eye'] + H.F['helper-r-eye'])
    for sg in (1, -1):
        vs = [v for v in bm.verts if v.co.x * sg > 0]; c = sum((v.co for v in vs), Vector()) / len(vs); r = max((v.co - c).length for v in vs)
        for v in vs:
            for l in v.link_loops: l[ul].uv = (.5 + (v.co.x - c.x) / r / 2, .5 + (v.co.z - c.z) / r / 2) if v.co.y < c.y else (.02, .5)
    objs.append(finish(bm, 'ojos', material('ojos', rough=.12, tex=os.path.join(tx, 'ojos.webp')), H))

    # ---------- pelo ----------
    hz = J['head'].z; top = V[[i for f, _ in body for i in f], 2].max()
    def scalp(p):
        """1 dentro del cuero cabelludo, 0 en la cara y la nuca"""
        y = p[1]; z = p[2]; fr = (y - head_c.y); front = float(smooth(.05, -.07, fr))
        line = (1 - front) * (hz + .022 + .05 * float(smooth(.09, .0, fr))) + front * (top - .062 + .02 * (abs(p[0]) / .07) ** 2 * -1)
        return float(smooth(line - .004, line + .022, z))
    fs = [f for f in body if V[f[0]].mean(0)[2] > hz and max(scalp(V[i]) for i in f[0]) > .02]
    ears = lambda p: abs(p[0]) > .071 and p[2] < top - .085
    fs = [f for f in fs if not any(ears(V[i]) for i in f[0])]
    bm, dl, ul = sub_bm(H, fs); subdivide(bm, 1); lap(bm, 3, .5); bm.normal_update()
    corto = C['pelo'] == 'corto'
    for v in bm.verts:
        p = v.co.copy(); s = scalp(p); tp = float(smooth(top - .1, top - .015, p.z)); fr = p.y - head_c.y
        L = (.004 + .012 * tp + .005 * float(smooth(-.01, -.08, fr)) * tp) if corto else .0045
        str_ = mn.noise(Vector((p.x * 120, p.y * 30, p.z * 60))) * .35 + mn.noise(Vector((p.x * 40, p.y * 14, p.z * 20))) * .45
        v.co = p + v.normal * (-.004 + (L + .004) * s) * 1 + (v.normal * str_ * (.013 if corto else .0012) + Vector((0, -.004, .003)) * tp * (1 if corto else 0)) * s
        for l in v.link_loops: l[ul].uv = (p.x * 9 + .5, (p.y + p.z * .7) * 5)
    ob = finish(bm, 'pelo', material('pelo', tuple((c / 255) ** 2.2 for c in C['hair']), .62), H)
    paint(ob, lambda v: (lambda k: (k, k, k))(.62 + .75 * (mn.noise(Vector((v.co.x * 110, v.co.y * 22, v.co.z * 36))) * .5 + .5)))
    objs.append(ob)

    # ---------- guantes ----------
    HAND = {s: ix(*[f'{b}_{q}_{s}' if b != 'hand' else f'hand_{s}' for b in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky') for q in ('01', '02', '03')]) for s in 'lr'}
    g_w, g_c = C['glove']; Mg = material('guantes', rough=.6)
    for s in 'lr':
        w, e = J[f'hand_{s}'], J[f'lowerarm_{s}']; d = (w - e).normalized()
        arm_i = HAND[s] + ix(f'lowerarm_{s}')
        fs = [f for f in body if H.W[f[0]][:, arm_i].sum(1).mean() > .9 and (Vector(V[f[0]].mean(0)) - w).dot(d) > -.085]
        bm, dl, ul = sub_bm(H, fs); cut(bm, w - d * .065, -d); lap(bm, 2, .4); bm.normal_update()
        k1, k5, m1 = J[f'index_01_{s}'], J[f'pinky_01_{s}'], J[f'middle_01_{s}']
        pn = (k1 - w).cross(k5 - w).normalized() * (1 if s == 'l' else -1)            # normal del dorso/palma
        thumb = J[f'thumb_02_{s}'];
        if pn.dot(thumb - (k1 + w) / 2) < 0: pn = -pn                                  # apunta hacia la palma
        palm = {}
        for v in bm.verts:
            t = (v.co - w).dot(d); finger = wt(v, dl, [i for i in HAND[s] if '_0' in H.names[i]]); pal = v.normal.dot(pn)
            off = .0046 + .0022 * finger + .003 * max(0, pal) + (.0045 if t < -.004 else 0)
            v.co += v.normal * off; palm[v] = (t, pal, finger)
        lap(bm, 1, .35); hem(bm, lambda v: (closest_axis(v.co, e, w)[0] - v.co).normalized(), .009)
        ob = finish(bm, f'guante_{s}', Mg, H); decimate(ob, .42)
        def col(v, w=w, d=d, pn=pn):
            t = (v.co - w).dot(d); pal = v.normal.dot(pn)
            if t < -.006: return (.03, .035, .04) if -.05 < t < -.02 else g_c           # correa de la muñeca
            if pal > .15: return g_w                                                    # látex de la palma
            return g_c if (.03 < t < .085) else tuple(.35 * a + .65 * b for a, b in zip(g_c, g_w))
        paint(ob, col); objs.append(ob)

    # ---------- botas: secciones convexas alrededor del pie real, suela y tacos ----------
    b_c, b_d = C['boot']; Mb = material('botas', rough=.34)
    for s in 'lr':
        fi = ix(f'foot_{s}', f'ball_{s}', f'calf_{s}'); P = np.array([V[i] for i in np.unique([i for f, _ in body for i in f]) if H.W[i, fi].sum() > .6 and V[i][2] < ankle + .05])
        a = np.array(J[f'foot_{s}']); b = np.array(J[f'ball_{s}']); ax = b - a; ax[2] = 0; ax /= np.linalg.norm(ax); sd = np.array([-ax[1], ax[0], 0])
        L = (P - a) @ ax; l0, l1 = L.min() - .008, L.max() + .012; S = (P - a) @ sd; Z = P[:, 2]
        bm = bmesh.new(); dl = bm.verts.layers.deform.new(); ul = bm.loops.layers.uv.new('UV'); NS, NR = 26, 24; rings = []
        for k in range(NS):
            u = k / (NS - 1); u2 = .5 - .5 * math.cos(math.pi * u); l = l0 + (l1 - l0) * u2
            m = np.abs(L - np.clip(l, l0 + .02, l1 - .024)) < .017; lim = ankle + .045 if l < .04 else 9; m &= Z < lim
            q0, q1, zt = S[m].min(), S[m].max(), Z[m].max(); cap = math.sqrt(max(0, 1 - (max(0, l0 + .035 - l) / .035) ** 2)) if l < l0 + .035 else math.sqrt(max(.0, 1 - (max(0, l - l1 + .055) / .055) ** 2))
            c, hw = (q0 + q1) / 2, ((q1 - q0) / 2 + .0055) * (.35 + .65 * cap); toe = float(smooth(l1 - .07, l1, l))
            z0 = .012 + .016 * toe ** 2; ht = (zt + .006 - .012) * (.55 + .45 * cap) + .012
            if l < .052: ht = max(ht, ankle + .034 * float(smooth(l0, l0 + .03, l)))
            ring = []
            for r in range(NR):
                t = 2 * math.pi * r / NR; cx, cz = math.cos(t), math.sin(t)
                e = .62 if cz < 0 else .86; x = math.copysign(abs(cx) ** e, cx); zz = math.copysign(abs(cz) ** (.5 if cz < 0 else 1.0), cz)
                mid = z0 + (ht - z0) * .34; z = mid + zz * ((ht - mid) if zz > 0 else (mid - z0)); taper = 1 - .30 * max(0, zz) ** 1.5
                pos = a + ax * l + sd * (c + hw * x * taper); v = bm.verts.new((pos[0], pos[1], z)); ring.append(v)
                bw = float(smooth(np.dot(b - a, ax) - .02, np.dot(b - a, ax) + .03, l)); cw = .55 * float(smooth(ankle - .01, ankle + .05, z))
                v[dl][H.names.index(f'ball_{s}')] = bw * (1 - cw); v[dl][H.names.index(f'foot_{s}')] = (1 - bw) * (1 - cw); v[dl][H.names.index(f'calf_{s}')] = cw
            rings.append(ring)
        for k in range(NS - 1):
            for r in range(NR): bm.faces.new([rings[k][r], rings[k][(r + 1) % NR], rings[k + 1][(r + 1) % NR], rings[k + 1][r]])
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
        for l, x in ((-.035, -.02), (-.035, .02), (.10, -.03), (.10, .028), (.145, -.028), (.145, .024), (.18, 0)):    # tacos
            pos = a + ax * l + sd * (x + (S[np.abs(L - l) < .03].mean() if (np.abs(L - l) < .03).any() else 0))
            r = bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.0045, radius2=.007, depth=.013, matrix=Matrix.Translation((pos[0], pos[1], .0075)))
            for v in r['verts']: v[dl][H.names.index((f'ball_{s}' if l > .13 else f'foot_{s}'))] = 1
        for f in bm.faces: f.smooth = True
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); ob = finish(bm, f'bota_{s}', Mb, H)
        def bc(v, a=a, ax=ax, sd=sd):
            q = np.array(v.co) - a; l, x, z = q @ ax, q @ sd, v.co.z
            if z < .017: return b_d
            if abs(((l * 1.0 + z * .8) * 26) % 1.6 - .5) < .22 and abs(x) > .018 and .0 < l < .1: return b_d
            if abs(x) < .012 and .04 < l < .13 and z > .05: return tuple(.6 * c for c in b_c)
            return b_c
        paint(ob, bc); objs.append(ob)

    # ---------- oclusión ambiental horneada por vértice (canal alfa del color) ----------
    allv, allf, o = [], [], 0
    for ob in objs:
        allv += [v.co.copy() for v in ob.data.vertices]; allf += [[i + o for i in p.vertices] for p in ob.data.polygons]; o += len(ob.data.vertices)
    bvh = BVHTree.FromPolygons(allv, allf); rng = np.random.default_rng(3); dirs = rng.normal(size=(40, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; dirs = [Vector(d) for d in dirs]
    for ob in objs:
        ca = ob.data.color_attributes.get('Color') or ob.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); new = 'pelo' not in ob.name and not ob.name.startswith(('guante', 'bota'))
        for v in ob.data.vertices:
            n = v.normal; h = t = 0
            for d in dirs:
                k = d.dot(n)
                if k < .05: continue
                t += k; hit = bvh.ray_cast(v.co + n * .004, d, .30)
                if hit[0] is not None: h += k * (1 - hit[3] / .30) ** .5
            ao = 1 - .8 * h / max(t, 1e-6); c = (1, 1, 1) if new else ca.data[v.index].color[:3]
            ca.data[v.index].color = (*c, ao)
        ob.data.color_attributes.active_color = ca

    # ---------- rig ----------
    ar = bpy.data.armatures.new('RigArquero'); rig = bpy.data.objects.new('RigArquero', ar); bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
    for b in H.names:
        eb = ar.edit_bones.new(b); eb.head = J[b]; eb.tail = T[b]; eb.roll = H.bones[b]['roll']
        if b == 'Root': eb.head = (0, 0, 0); eb.tail = (0, 0, .2); eb.roll = 0; eb.use_deform = True
    for b in H.names:
        if H.bones[b]['parent']: ar.edit_bones[b].parent = ar.edit_bones[H.bones[b]['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    for ob in objs:
        ob.parent = rig; ob.modifiers.new('rig', 'ARMATURE').object = rig
        bpy.context.view_layer.objects.active = ob
        for x in bpy.context.selected_objects: x.select_set(False)
        ob.select_set(True); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
    # une por material: menos llamadas de dibujo en el celular
    groups = {}
    for ob in objs: groups.setdefault(ob.data.materials[0].name, []).append(ob)
    for m, l in groups.items():
        for x in bpy.context.selected_objects: x.select_set(False)
        for ob in l: ob.select_set(True)
        bpy.context.view_layer.objects.active = l[0]
        if len(l) > 1: bpy.ops.object.join()
        l[0].name = m
    tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'); print('TRIS', name, tris, {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', name + '.blend'), compress=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'models', name + '.glb'), export_format='GLB', export_yup=True, export_apply=False, export_skins=True,
        export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_influences=False, export_normals=True, export_tangents=False, export_texcoords=True)

eye_texture(os.path.join(OUT, 'textures', 'ojos.webp'))
fold_normal(os.path.join(OUT, 'textures', 'tela_normal.webp'))
for n, c in KEEPERS.items():
    if n in sys.argv or not any(k in sys.argv for k in KEEPERS): make(n, c)
