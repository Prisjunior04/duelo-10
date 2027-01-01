"""Genera los ocho arqueros (malla, ropa, guantes, botas, rig y texturas) y guarda .blend y .glb
   Uso:  python 01_arqueros.py [arquero_a arquero_bufalo ...]      (con el módulo bpy)   o   blender -b -P 01_arqueros.py"""
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils import noise as mn
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhbase import Human, HERE
from pinturas import eye_texture, skin_texture, kit_texture, fold_normal, gear_texture, KX, KZ
OUT = os.path.join(HERE, '..', 'assets'); os.makedirs(os.path.join(HERE, 'blend'), exist_ok=True)

KEEPERS = {
 'arquero_a': dict(african=0.0, extra=[('head-oval', .4), ('chin-width-incr', .25)], skin=(203, 150, 118), hair=(52, 34, 22), pelo='corto',
     kit=dict(base=(20, 196, 156), dark=(6, 74, 82), acc=(238, 255, 90), num='1', name='CÓNDOR'), glove=((.93, .95, .95), (.02, .45, .36)), boot=((.88, .95, .12), (.03, .05, .06))),
 'arquero_b': dict(african=0.75, extra=[('head-rectangular', .35), ('chin-bones-incr', .4)], skin=(122, 78, 54), hair=(17, 13, 12), pelo='rapado',
     kit=dict(base=(250, 104, 36), dark=(96, 16, 44), acc=(255, 226, 120), num='12', name='JAGUAR'), glove=((.95, .93, .9), (.75, .1, .06)), boot=((.95, .95, .97), (.85, .12, .1))),
 # rivales del torneo: mismo esqueleto, otra cara, otro pelo y otro diseño de uniforme (`patron`)
 'arquero_bufalo': dict(african=.15, extra=[('head-square', .7), ('chin-width-incr', .6), ('chin-prominent-incr', .4)], skin=(196, 142, 112), hair=(38, 24, 17), pelo='rapado', barba=.85,
     kit=dict(base=(112, 54, 186), dark=(34, 18, 66), acc=(255, 198, 60), num='22', name='BÚFALO', patron='aros'), glove=((.94, .92, .97), (.30, .12, .55)), boot=((.10, .09, .13), (1., .76, .22))),
 'arquero_lince': dict(african=.30, extra=[('head-oval', .7), ('chin-prominent-incr', .3)], skin=(176, 122, 88), hair=(22, 16, 13), pelo='cresta', barba=.18,
     kit=dict(base=(252, 212, 28), dark=(28, 28, 34), acc=(250, 250, 246), num='13', name='LINCE', patron='zarpa'), glove=((.12, .12, .14), (.95, .78, .06)), boot=((.98, .80, .08), (.07, .07, .08))),
 'arquero_cobra': dict(african=.05, extra=[('head-oval', .3), ('chin-bones-incr', .7), ('head-rectangular', .3)], skin=(212, 160, 130), hair=(74, 44, 24), pelo='rizado', barba=.12,
     kit=dict(base=(236, 40, 122), dark=(58, 10, 58), acc=(120, 240, 230), num='31', name='COBRA', patron='escamas'), glove=((.96, .95, .96), (.80, .08, .38)), boot=((.20, .88, .84), (.22, .04, .22))),
 'arquero_halcon': dict(african=0., extra=[('head-rectangular', .8), ('chin-prominent-incr', .5)], skin=(222, 174, 146), hair=(148, 104, 56), pelo='corto', barba=.30,
     kit=dict(base=(238, 240, 244), dark=(176, 20, 34), acc=(24, 34, 74), num='99', name='HALCÓN', patron='banda'), glove=((.95, .95, .96), (.70, .06, .10)), boot=((.93, .94, .96), (.68, .07, .12))),
 'arquero_ciclon': dict(african=.45, extra=[('head-oval', .5), ('chin-width-incr', .15)], skin=(150, 100, 70), hair=(16, 12, 11), pelo='rizado', barba=.45,
     kit=dict(base=(24, 104, 242), dark=(8, 24, 82), acc=(255, 255, 255), num='77', name='CICLÓN', patron='olas'), glove=((.94, .96, .98), (.05, .22, .75)), boot=((.95, .97, 1.), (.06, .30, .90))),
 'arquero_titan': dict(african=.95, extra=[('head-square', .5), ('chin-bones-incr', .5), ('chin-width-incr', .4)], skin=(92, 58, 42), hair=(12, 10, 10), pelo='calvo', barba=.75,
     kit=dict(base=(30, 31, 37), dark=(150, 14, 22), acc=(226, 178, 74), num='1', name='TITÁN', patron='chevron'), glove=((.10, .10, .11), (.72, .56, .20)), boot=((.80, .62, .24), (.06, .06, .07))),
 # con piel fotográfica CC0 de MakeHuman (`foto`, en base_cc0/pieles); `skin` es su color medio
 'arquero_lobo': dict(african=0., extra=[('head-oval', .8), ('chin-bones-incr', .7), ('chin-prominent-incr', .5)], skin=(206, 158, 134), hair=(44, 30, 22), pelo='rapado', barba=.62, ceja=.85, foto='joven_clara', tinte=(.90, .87, .85),
     kit=dict(base=(120, 204, 240), dark=(14, 30, 60), acc=(255, 255, 255), num='16', name='LOBO', patron='colmillos'), glove=((.95, .97, .98), (.10, .42, .66)), boot=((.94, .96, .98), (.08, .34, .60))),
 'arquero_guepardo': dict(african=1., extra=[('head-oval', .6), ('chin-bones-incr', .3)], skin=(90, 57, 41), hair=(14, 11, 10), pelo='rizado', barba=.25, ceja=.8, foto='joven_oscura', tinte=(1.15, 1.12, 1.10),
     kit=dict(base=(104, 184, 24), dark=(16, 44, 34), acc=(250, 255, 236), num='23', name='GUEPARDO', patron='rayo'), glove=((.94, .97, .92), (.24, .52, .06)), boot=((.62, .92, .18), (.05, .10, .08))),
 'arquero_dragon': dict(african=0., asian=1., extra=[('head-oval', .5), ('chin-prominent-incr', .3)], skin=(208, 167, 141), hair=(16, 14, 14), pelo='corto', barba=.06, ceja=.85, foto='joven_asiatica', tinte=(.93, .90, .87),
     kit=dict(base=(206, 28, 40), dark=(66, 6, 18), acc=(255, 206, 92), num='8', name='DRAGÓN', patron='llamas'), glove=((.97, .95, .92), (.66, .05, .09)), boot=((.80, .08, .12), (.95, .72, .26))),
 'arquero_alce': dict(african=0., edad=.42, extra=[('head-square', .6), ('chin-width-incr', .5)], skin=(215, 173, 144), hair=(104, 96, 90), pelo='rapado', barba=.95, ceja=.75, foto='madura_clara', tinte=(.89, .86, .84),
     kit=dict(base=(118, 128, 146), dark=(38, 43, 54), acc=(255, 128, 40), num='40', name='ALCE', patron='mitades'), glove=((.16, .17, .20), (.92, .42, .08)), boot=((.16, .17, .20), (.95, .45, .10))),
 'arquero_bisonte': dict(african=1., edad=.40, extra=[('head-square', .7), ('chin-width-incr', .5), ('chin-prominent-incr', .3)], skin=(103, 65, 44), hair=(30, 27, 26), pelo='calvo', barba=.70, ceja=.8, foto='madura_oscura', tinte=(1.08, 1.05, 1.03),
     kit=dict(base=(222, 158, 36), dark=(62, 32, 14), acc=(255, 244, 220), num='5', name='BISONTE', patron='cuernos'), glove=((.96, .93, .86), (.55, .30, .06)), boot=((.24, .13, .06), (.90, .66, .18))),
 'arquero_grulla': dict(african=0., asian=1., edad=.38, extra=[('head-rectangular', .6), ('chin-bones-incr', .3)], skin=(218, 175, 145), hair=(62, 58, 56), pelo='corto', barba=.35, ceja=.8, foto='madura_asiatica', tinte=(.88, .84, .80),
     kit=dict(base=(10, 132, 92), dark=(4, 44, 40), acc=(255, 216, 120), num='3', name='GRULLA', patron='alas'), glove=((.95, .96, .92), (.03, .40, .28)), boot=((.95, .82, .42), (.02, .22, .18))),
 'arquero_buho': dict(african=0., extra=[('head-rectangular', .6), ('chin-width-incr', .3)], skin=(208, 167, 139), hair=(150, 78, 36), pelo='corto', barba=.55, ceja=.8, foto='joven_clara2', tinte=(.97, .93, .90),
     kit=dict(base=(44, 48, 122), dark=(14, 14, 46), acc=(255, 156, 126), num='21', name='BÚHO', patron='puntos'), glove=((.96, .93, .93), (.95, .42, .32)), boot=((.98, .56, .45), (.08, .08, .22))),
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
def ribete(bm, c, n, r=.13):
    """escote limpio: el borde vuelve a su plano y se suaviza a lo largo de la costura; los dos anillos vecinos lo acompañan"""
    lazo = [v for v in bm.verts if v.is_boundary and abs((v.co - c).dot(n)) < .06 and (v.co - c).length < r]; en = set(lazo); vec = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary and e.other_vert(v) in en] for v in lazo}
    for v in lazo: v.co -= n * (v.co - c).dot(n)
    for _ in range(14):
        nuevo = {v: v.co * .5 + sum((q.co for q in vec[v]), Vector()) * (.5 / len(vec[v])) for v in lazo if vec[v]}
        for v, p in nuevo.items(): v.co = p - n * (p - c).dot(n)
    eje = sum((v.co for v in lazo), Vector()) / len(lazo)
    for v in lazo: v.co += (v.co - eje).normalized() * .004          # compensa lo que encoge el suavizado
    ring = {e.other_vert(v) for v in lazo for e in v.link_edges} - en; ring2 = {e.other_vert(v) for v in ring for e in v.link_edges} - en
    for _ in range(4): bmesh.ops.smooth_vert(bm, verts=list(ring | ring2), factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    print('escote', len(lazo))
def pasa_peso(bm, dl, H, reglas):
    """cada prenda cuelga solo de los huesos que la mueven. reglas: [(prefijo de origen, destino, fracción)]; el destino sin lado hereda el del vértice"""
    for v in bm.verts:
        lado_ = 'l' if v.co.x > 0 else 'r'; w = v[dl]
        for de, a, k in reglas:
            t = 0
            for i, n in enumerate(H.names):
                if n.startswith(de) and i in w: q = w[i] * k; w[i] -= q; t += q
            if t > 0: j = H.names.index(a if a in H.names else f'{a}_{lado_}'); w[j] = w.get(j, 0) + t
def solo_muslo(bm, dl, H, J, rodilla=True):
    """de medio muslo hacia abajo, piel y pantaloneta siguen al fémur por igual: si una se quedara con parte de la pelvis, el muslo asomaría a través de la tela al levantar la pierna"""
    for v in bm.verts:
        s = 'l' if v.co.x > 0 else 'r'; c, t = closest_axis(v.co, J[f'thigh_{s}'], J[f'calf_{s}']); k = float(smooth(.16, .38, t)) * (float(smooth(.0, .07, abs(v.co.x))) if rodilla else 1)          # en la entrepierna la tela se reparte entre los dos lados
        if t < 0 or k <= 0 or (v.co - c).length > .2: continue
        w = v[dl]; j = H.names.index(f'thigh_{s}'); q = 0
        for i, x in list(w.items()):
            if i != j and (rodilla or not H.names[i].startswith(('calf', 'foot'))): q += x * k; w[i] = x * (1 - k)
        if q: w[j] = w.get(j, 0) + q
def suaviza_peso(bm, dl, n=3):
    """reparte los pesos entre vecinos: la tela se dobla en una zona ancha, no en una arista"""
    for _ in range(n):
        nue = {}
        for v in bm.verts:
            o = {}; vs = [v] + [e.other_vert(v) for e in v.link_edges]
            for q in vs:
                k = .5 if q is v else .5 / (len(vs) - 1)
                for i, x in q[dl].items(): o[i] = o.get(i, 0) + x * k
            nue[v] = o
        for v, o in nue.items():
            v[dl].clear()
            for i, x in o.items(): v[dl][i] = x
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

def drape(bm, H, faces, pin, grow=.05, frames=36, gap=.004):
    """Simulación de tela de Blender: la prenda cae sobre el cuerpo y se arruga de verdad.
       Devuelve con los mismos vértices (y pesos) la forma ya asentada."""
    bm.verts.ensure_lookup_table(); me = bpy.data.meshes.new('_tela'); bm.to_mesh(me); ob = bpy.data.objects.new('_tela', me); bpy.context.collection.objects.link(ob)
    idx = {}; fs = [[idx.setdefault(i, len(idx)) for i in f] for f, _ in faces]; cm = bpy.data.meshes.new('_cuerpo'); cm.from_pydata([tuple(H.V[i]) for i in idx], [], fs); co = bpy.data.objects.new('_cuerpo', cm); bpy.context.collection.objects.link(co)
    m = co.modifiers.new('c', 'COLLISION'); co.collision.thickness_outer = gap; co.collision.cloth_friction = 12
    g = ob.vertex_groups.new(name='pin')
    for v in bm.verts:
        w = pin(v)
        if w > 0: g.add([v.index], w, 'REPLACE')
    c = ob.modifiers.new('tela', 'CLOTH'); q = c.settings; q.quality = 7; q.mass = .18; q.tension_stiffness = q.compression_stiffness = 22; q.shear_stiffness = 6; q.bending_stiffness = .02; q.air_damping = 2.5; q.vertex_group_mass = 'pin'; q.pin_stiffness = 1.; q.shrink_min = -grow
    c.collision_settings.collision_quality = 4; c.collision_settings.distance_min = gap; c.collision_settings.use_self_collision = True; c.collision_settings.self_distance_min = .003; c.point_cache.frame_end = frames
    sc = bpy.context.scene; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = [v.co.copy() for v in ev.vertices]; sc.frame_set(1)
    for v, p in zip(bm.verts, P): v.co = p
    bpy.data.objects.remove(ob); bpy.data.objects.remove(co)

def make(name, C):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    H = Human(C['african'], .5, C['extra'], C.get('asian', 0), C.get('edad', 0)); J = {b: Vector(H.j(b)) for b in H.names}; T = {b: Vector(H.j(b, 'tail')) for b in H.names}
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
    nrm = {v: v.normal.copy() for v in bm.verts}; cuff = {}
    for v in bm.verts:
        p = v.co; arm = wt(v, dl, ARM); dd = min((p - J[f'hand_{s}']).length for s in 'lr'); k = float(smooth(.07, .13, dd)); up_ = float(smooth(collar.z - .05, collar.z + .01, p.z)) * (1 - arm)
        waist = float(smooth(hemz + .34, hemz + .02, p.z)) * (1 - arm); cuff[v] = max(1 - k if arm > .5 else 0, up_)
        v.co = p + nrm[v] * ((.007 + .004 * k * min(1, arm) + .006 * (1 - arm) + .017 * waist) * (1 - up_) + .006 * up_)
    drape(bm, H, tights, lambda v: cuff[v] ** .5 if cuff[v] > .02 else 0, .065)
    for v in bm.verts: v.co.z = max(v.co.z, hemz - .03)
    lap(bm, 1, .4); ribete(bm, collar + Vector((0, 0, .030)), up)
    kit_uv(bm, ul)
    cen = Vector((0, .02, 0))
    def inward(v):
        if v.co.z < hemz + .05 and wt(v, dl, ARM) < .5: return Vector((-v.co.x, -(v.co.y - .02), 0)).normalized() + Vector((0, 0, .2))
        for s in 'lr':
            if (v.co - J[f'hand_{s}']).length < .1: return (J[f'hand_{s}'] - v.co).normalized()
        return Vector((-v.co.x, -(v.co.y - .02), -.4)).normalized()
    pasa_peso(bm, dl, H, [('calf', 'thigh', 1), ('thigh', 'pelvis', .62)]); suaviza_peso(bm, dl, 3); hem(bm, inward); jersey = finish(bm, 'camiseta', Mk, H); objs.append(jersey)

    # ---------- pantaloneta ----------
    hl = .60
    fs = [f for f in tights if knee < V[f[0]].mean(0)[2] < hip + .1 and H.W[f[0]][:, ARM].sum(1).mean() < .1]
    bm, dl, ul = sub_bm(H, fs); cut(bm, (0, 0, hip + .085), (0, 0, 1))
    for s in 'lr':
        a, b = J[f'thigh_{s}'], J[f'calf_{s}']; d = (b - a).normalized(); sg = 1 if s == 'l' else -1
        cut(bm, a + d * (b - a).length * hl, d, lambda f: f.calc_center_median().x * sg > 0)
    subdivide(bm); lap(bm, 5, .5)
    zc = min(v.co.z for v in bm.verts if abs(v.co.x) < .008)          # altura de la entrepierna
    bm.normal_update(); belt = {}
    for v in bm.verts:
        p = v.co; s = 'l' if p.x > 0 else 'r'; c, t = closest_axis(p, J[f'thigh_{s}'], J[f'calf_{s}'])
        n = v.normal.copy(); rad = (p - c); rad.z *= .2; rad.normalize()
        g = float(smooth(hip + .06, zc - .02, p.z)); inner = max(0, -(p.x - c.x) * (1 if s == 'l' else -1)) / .09
        belt[v] = float(smooth(hip + .0, hip + .06, p.z)); v.co = p + n.lerp(rad, g).normalized() * (.007 + g * .026 * (1 - .72 * min(1, inner)))
    drape(bm, H, tights, lambda v: belt[v], .08, 30)
    lap(bm, 1, .4); kit_uv(bm, ul)
    def inw(v):
        if v.co.z > hip: return Vector((-v.co.x, -v.co.y, 0)).normalized()
        s = 'l' if v.co.x > 0 else 'r'; return (closest_axis(v.co, J[f'thigh_{s}'], J[f'calf_{s}'])[0] - v.co).normalized() + Vector((0, 0, .5))
    pasa_peso(bm, dl, H, [(('calf', 'foot'), 'thigh', 1), ('spine', 'pelvis', 1)]); suaviza_peso(bm, dl, 4); solo_muslo(bm, dl, H, J); suaviza_peso(bm, dl, 2); hem(bm, inw, .014); objs.append(finish(bm, 'pantaloneta', Mk, H))

    # ---------- medias ----------
    fs = [f for f in tights if ankle - .03 < V[f[0]].mean(0)[2] < knee + .02 and H.W[f[0]][:, ARM].sum(1).mean() < .1]
    bm, dl, ul = sub_bm(H, fs); cut(bm, (0, 0, knee - .055), (0, 0, 1)); cut(bm, (0, 0, ankle + .012), (0, 0, -1)); subdivide(bm); lap(bm, 2, .5); bm.normal_update()
    for v in bm.verts:
        p = v.co; s = 'l' if p.x > 0 else 'r'; c, t = closest_axis(p, J[f'calf_{s}'], J[f'foot_{s}'])
        shin = max(0, -v.normal.y) * float(smooth(ankle + .06, ankle + .12, p.z) * smooth(knee - .09, knee - .14, p.z))
        band = float(smooth(knee - .105, knee - .1, p.z)); v.co = p + v.normal * (.0045 + .006 * shin + .0035 * band + .0012 * math.sin(p.z * 420) * float(smooth(ankle + .05, ankle, p.z)))
    pasa_peso(bm, dl, H, [('thigh', 'calf', 1)]); kit_uv(bm, ul); hem(bm, lambda v: (closest_axis(v.co, J['calf_l' if v.co.x > 0 else 'calf_r'], J['foot_l' if v.co.x > 0 else 'foot_r'])[0] - v.co).normalized(), .01)
    objs.append(finish(bm, 'medias', Mk, H))

    # ---------- piel: cabeza, cuello y piernas visibles ----------
    skf = []
    for f in body:
        c = V[f[0]].mean(0); w = H.W[f[0]].mean(0)
        if w[ARM].sum() > .15: continue
        if c[2] > collar.z - .075 or (knee - .085 < c[2] < hip - .12 and w[LEG].sum() > .6): skf.append(f)
    bm, dl, ul = sub_bm(H, skf); solo_muslo(bm, dl, H, J, False); bm.normal_update()
    for v in bm.verts:          # bajo la pantaloneta la piel se mete unos milímetros: la tela siempre queda por fuera
        s = 'l' if v.co.x > 0 else 'r'; c, t = closest_axis(v.co, J[f'thigh_{s}'], J[f'calf_{s}'])
        if t > -.2 and v.co.z < hip + .05: v.co = v.co - v.normal * .014 * float(smooth(hl + .02, hl - .07, t))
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
    estilo = C['pelo']; corto = estilo == 'corto'; hc = {}
    for v in bm.verts:
        p = v.co.copy(); s = scalp(p); tp = float(smooth(top - .11, top - .02, p.z)); fr = p.y - head_c.y; fringe = float(smooth(-.03, -.085, fr)) * tp
        L = (.0045 + .016 * tp + .010 * fringe) if corto else .0042          # largo del pelo: degradado en los lados, más arriba
        alza = .004 * tp if corto else 0
        if estilo == 'cresta': cen_ = math.exp(-(p.x / .026) ** 2) * float(smooth(top - .10, top - .03, p.z)); L = .0040 + .026 * cen_; alza = .010 * cen_
        elif estilo == 'rizado': L = .010 + .020 * tp + .004 * fringe; alza = (.004 + .013 * tp) * (1 + .35 * mn.noise(p * 70))
        elif estilo == 'calvo': s = 0
        v.co = p + v.normal * (.0012 + alza) * s
        hc[v.index] = (.80 + .4 * mn.noise(p * 30), min(1, L / .032), s); an = math.atan2(p.x, -(p.y - .02))
        for l in v.link_loops: l[ul].uv = (p.x * 9 + .5, (p.y + p.z * .7) * 5)
    bm.verts.index_update(); HC = [hc[v.index] for v in bm.verts]
    ob = finish(bm, 'pelo', material('pelo', tuple((c / 255) ** 2.2 for c in C['hair']), .62), H)
    paint(ob, lambda v: HC[v.index])          # R = tono, G = largo, B = densidad: el juego dibuja las hebras por capas
    objs.append(ob)

    # ---------- guantes ----------
    HAND = {s: ix(*[f'{b}_{q}_{s}' if b != 'hand' else f'hand_{s}' for b in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky') for q in ('01', '02', '03')]) for s in 'lr'}
    g_w, g_c = C['glove']; gear = os.path.join(tx, name + '_equipo.webp'); Mg = material('guantes', rough=.6); GINFO = None
    for s in 'lr':
        w, e = J[f'hand_{s}'], J[f'lowerarm_{s}']; d = (w - e).normalized()
        arm_i = HAND[s] + ix(f'lowerarm_{s}')
        fs = [f for f in body if H.W[f[0]][:, arm_i].sum(1).mean() > .9 and (Vector(V[f[0]].mean(0)) - w).dot(d) > -.10]
        bm, dl, ul = sub_bm(H, fs); cut(bm, w - d * .082, -d); lap(bm, 3, .45); bm.normal_update()
        k1, k5, m1 = J[f'index_01_{s}'], J[f'pinky_01_{s}'], J[f'middle_01_{s}']
        pn = (k1 - w).cross(k5 - w).normalized()
        thumb = J[f'thumb_02_{s}']
        if pn.dot(thumb - (k1 + w) / 2) < 0: pn = -pn                                  # apunta hacia la palma
        fd = (m1 - w); fd = (fd - pn * fd.dot(pn)).normalized(); sdv = fd.cross(pn) * (1 if s == 'l' else -1)       # hacia el pulgar en ambas manos
        fing = [i for i in HAND[s] if '_0' in H.names[i]]; segs = []
        for fi in ('thumb', 'index', 'middle', 'ring', 'pinky'):
            pts = [J[f'{fi}_0{k}_{s}'] for k in (1, 2, 3)] + [T[f'{fi}_03_{s}']]; segs.append([((q - w).dot(sdv), (q - w).dot(fd)) for q in pts])
        if GINFO is None: GINFO = segs
        for v in bm.verts:
            t = (v.co - w).dot(d); finger = min(1, wt(v, dl, fing)); pal = v.normal.dot(pn); hand = float(smooth(-.012, .012, t))
            strap = float(smooth(-.012, -.018, t) * smooth(-.062, -.054, t)); cu_ = float(smooth(-.058, -.075, t))
            off = .0055 + hand * (.0030 + .0030 * max(0, pal) + .0026 * max(0, -pal) * (1 - finger) + .0012 * finger) + .0062 * strap + .0050 * cu_
            v.co += v.normal * off
        lap(bm, 1, .3); subdivide(bm); bm.normal_update()
        # acolchado: rollos en los dedos por el dorso y costuras hundidas entre palma y dorso
        for v in bm.verts:
            t = (v.co - w).dot(d); pal = v.normal.dot(pn); q = v.co - w; a_, b_ = q.dot(sdv), q.dot(fd); finger = min(1, wt(v, dl, fing))
            if t > .0: v.co -= v.normal * .0016 * math.exp(-(pal / .16) ** 2)
            if pal < -.2 and finger > .4: v.co += v.normal * .0013 * math.cos(b_ * 2 * math.pi / .0135)
        for f in bm.faces:
            back = f.normal.dot(pn) < 0
            for l in f.loops:
                q = l.vert.co - w; uu = (q.dot(sdv) + .115) / .25; vv = (q.dot(fd) + .09) / .32; l[ul].uv = ((.5 if back else 0) + .5 * min(.995, max(.005, uu)), .5 + .5 * min(.995, max(.005, vv)))
        hem(bm, lambda v: (closest_axis(v.co, e, w)[0] - v.co).normalized(), .009)
        ob = finish(bm, f'guante_{s}', Mg, H); decimate(ob, .22); paint(ob, lambda v: (1, 1, 1)); objs.append(ob)
    gear_texture(gear, os.path.join(tx, 'equipo_normal.webp'), GINFO, C, name == 'arquero_a')

    # ---------- botines: secciones convexas alrededor del pie real, empeine, lengüeta, suela y tacos ----------
    Mb = material('botas', rough=.34, tex=gear); t_ = Mg.node_tree.nodes.new('ShaderNodeTexImage'); t_.image = bpy.data.images.load(os.path.abspath(gear)); Mg.node_tree.links.new(t_.outputs[0], Mg.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    for s in 'lr':
        fi = ix(f'foot_{s}', f'ball_{s}', f'calf_{s}'); P = np.array([V[i] for i in np.unique([i for f, _ in body for i in f]) if H.W[i, fi].sum() > .6 and V[i][2] < ankle + .05])
        a = np.array(J[f'foot_{s}']); b = np.array(J[f'ball_{s}']); ax = b - a; ax[2] = 0; ax /= np.linalg.norm(ax); sd = np.array([-ax[1], ax[0], 0]); sg = 1 if s == 'l' else -1
        L = (P - a) @ ax; l0, l1 = L.min() - .009, L.max() + .013; S = (P - a) @ sd; Z = P[:, 2]; LL = l1 - l0
        bm = bmesh.new(); dl = bm.verts.layers.deform.new(); ul = bm.loops.layers.uv.new('UV'); NS, NR = 34, 28; prof = []
        for k in range(NS):
            u = k / (NS - 1); u2 = .5 - .5 * math.cos(math.pi * u); l = l0 + LL * u2; m = np.abs(L - np.clip(l, l0 + .02, l1 - .028)) < .017; lim = ankle + .045 if l < .04 else 9; m &= Z < lim
            prof.append([l, S[m].min(), S[m].max(), Z[m].max()])
        prof = np.array(prof)
        for _ in range(3): prof[1:-1, 1:] = .25 * prof[:-2, 1:] + .5 * prof[1:-1, 1:] + .25 * prof[2:, 1:]
        rings = []
        for k in range(NS):
            l, q0, q1, zt = prof[k]; hc_ = min(1, (l - l0) / .042); tc = min(1, (l1 - l) / .092)
            cap = math.sqrt(max(0, 1 - (1 - hc_) ** 2)) * max(0, 1 - (1 - tc) ** 2.3) ** (1 / 2.0)
            c, hw = (q0 + q1) / 2, ((q1 - q0) / 2 + .0035); toe = float(smooth(l1 - .085, l1, l)); waist = 1 - .10 * math.exp(-((l - (l0 + .42 * LL)) / .035) ** 2)
            c += -sg * .006 * toe * (1 if sd[0] > 0 else -1); hw *= (.10 + .90 * cap) * waist * .95
            z0 = .013 + .013 * toe ** 2 + .006 * math.exp(-((l - (l0 + .40 * LL)) / .03) ** 2); ht = .016 + (zt - .010) * (.42 + .58 * min(1, cap * 1.15))
            if l < .05: ht = max(ht, ankle + .030 * float(smooth(l0, l0 + .03, l)))
            ring = []
            for r in range(NR):
                t = 2 * math.pi * r / NR - math.pi / 2; cx, cz = math.cos(t), math.sin(t)
                e_ = .58 if cz < 0 else .92; x = math.copysign(abs(cx) ** e_, cx); zz = math.copysign(abs(cz) ** (.42 if cz < 0 else 1.0), cz)
                mid = z0 + (ht - z0) * .30; z = mid + zz * ((ht - mid) if zz > 0 else (mid - z0)); taper = 1 - .34 * max(0, zz) ** 1.4 * (1 - .4 * toe); wel = 1 + .035 * math.exp(-((z - z0 - .008) / .005) ** 2)
                pos = a + ax * l + sd * (c + hw * x * taper * wel); v = bm.verts.new((pos[0], pos[1], z)); ring.append(v)
                bw = float(smooth(np.dot(b - a, ax) - .02, np.dot(b - a, ax) + .03, l)); cw = .55 * float(smooth(ankle - .01, ankle + .05, z))
                v[dl][H.names.index(f'ball_{s}')] = bw * (1 - cw); v[dl][H.names.index(f'foot_{s}')] = (1 - bw) * (1 - cw); v[dl][H.names.index(f'calf_{s}')] = cw
            rings.append(ring)
        def uvb(k, r): return (.005 + .99 * (prof[k, 0] - l0) / LL, .005 + .485 * (r / NR if sg * sd[0] > 0 else 1 - r / NR))
        for k in range(NS - 1):
            for r in range(NR):
                f = bm.faces.new([rings[k][r], rings[k][(r + 1) % NR], rings[k + 1][(r + 1) % NR], rings[k + 1][r]])
                for l_, (kk, rr) in zip(f.loops, ((k, r), (k, r + 1), (k + 1, r + 1), (k + 1, r))): l_[ul].uv = uvb(kk, rr)
        for f, kk in ((bm.faces.new(rings[0][::-1]), 0), (bm.faces.new(rings[-1]), NS - 1)):
            for l_ in f.loops: l_[ul].uv = uvb(kk, NR * .25)
        for l, x in ((l0 + .03, -.020), (l0 + .03, .020), (l0 + .055, -.022), (l0 + .055, .022), (l0 + .62 * LL, -.032), (l0 + .62 * LL, .030), (l0 + .76 * LL, -.030), (l0 + .76 * LL, .026), (l0 + .88 * LL, 0)):    # tacos
            k = int(np.abs(prof[:, 0] - l).argmin()); pos = a + ax * l + sd * (x + (prof[k, 1] + prof[k, 2]) / 2)
            r = bmesh.ops.create_cone(bm, cap_ends=True, segments=7, radius1=.0048, radius2=.0078, depth=.015, matrix=Matrix.Translation((pos[0], pos[1], .0080)))
            for v in r['verts']:
                v[dl][H.names.index((f'ball_{s}' if l > l0 + .6 * LL else f'foot_{s}'))] = 1
                for l_ in v.link_loops: l_[ul].uv = (.5, .012)
        for f in bm.faces: f.smooth = True
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); ob = finish(bm, f'bota_{s}', Mb, H); paint(ob, lambda v: (1, 1, 1)); objs.append(ob)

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
            if ob.name in ('camiseta', 'pantaloneta'):          # R = cuánto puede ondear la tela en ese punto
                p = v.co; arm_ = sum(g.weight for g in v.groups if g.group in ARM); s_ = 'l' if p.x > 0 else 'r'
                fl = (float(smooth(hemz + .30, hemz, p.z)) * (1 - arm_) + .45 * arm_ * float(smooth(.10, .2, (p - J[f'hand_{s_}']).length))) if ob.name == 'camiseta' else float(smooth(hip, zc - .06, p.z))
                c = (fl, 1, 1)
            elif ob.name == 'medias': c = (0, 1, 1)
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
    # niveles de detalle: copia ligera para la sombra y para el arquero lejano
    for m, k in (('kit', .26), ('piel', .30), ('guantes', .30), ('botas', .34)):
        o = bpy.data.objects[m]; q = o.copy(); q.data = o.data.copy(); q.name = m + '_lod'; bpy.context.collection.objects.link(q); arm_m = q.modifiers['rig']; q.modifiers.remove(arm_m); decimate(q, k); q.modifiers.new('rig', 'ARMATURE').object = rig
    tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'); print('TRIS', name, tris, {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', name + '.blend'), compress=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'models', name + '.glb'), export_format='GLB', export_yup=True, export_apply=False, export_skins=True,
        export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_influences=False, export_normals=True, export_tangents=False, export_texcoords=True)

if __name__ == '__main__':
    eye_texture(os.path.join(OUT, 'textures', 'ojos.webp'))
    fold_normal(os.path.join(OUT, 'textures', 'tela_normal.webp'))
    for n, c in KEEPERS.items():
        if n in sys.argv or not any(k in sys.argv for k in KEEPERS): make(n, c)
