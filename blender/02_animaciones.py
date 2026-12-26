"""Anima el rig en Blender y exporta assets/models/animaciones.glb + animaciones.json (tiempos de contacto).
   python 02_animaciones.py         -> movimiento, atajadas y festejos (30 fps)
   python 02_animaciones.py tiros   -> solo los lanzamientos y patadas, a 60 fps, en tiros.glb: las atajadas no se tocan
   python 02_animaciones.py ceremonia -> presentación y trofeo, en ceremonia.glb: tampoco toca las demás
   Cada clip son poses clave con objetivos de pies y manos; un IK coloca las articulaciones y se hornea a 30 fps.
   Ejes de las poses: x = izquierda del arquero, f = adelante, z = arriba (metros y grados)."""
import bpy, sys, os, json, math
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
from mathutils import Matrix, Vector, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhbase import HERE
TIROS = 'tiros' in sys.argv; CEREMONIA = 'ceremonia' in sys.argv; NOM = 'tiros' if TIROS else 'ceremonia' if CEREMONIA else 'animaciones'; FPS = 60 if TIROS else 30; OUT = os.path.join(HERE, '..', 'assets', 'models')
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'blend', 'arquero_a.blend'))
rig = bpy.data.objects['RigArquero']; B = rig.data.bones
R0 = {b.name: b.matrix_local.to_3x3() for b in B}; P0 = {b.name: b.head_local.copy() for b in B}; PAR = {b.name: (b.parent.name if b.parent else None) for b in B}; ORDER = [b.name for b in B]
def W(v): return Vector((v[0], -v[1], v[2]))          # (x,f,z) -> Blender
def rot(p, r, y): return Matrix.Rotation(math.radians(y), 3, 'Z') @ Matrix.Rotation(math.radians(r), 3, 'Y') @ Matrix.Rotation(math.radians(p), 3, 'X')
def frame(d, p):
    d = d.normalized(); p = (p - d * p.dot(d)).normalized(); return Matrix((d, p, d.cross(p))).transposed()
def aim(d0, p0, d1, p1): return frame(d1, p1) @ frame(d0, p0).transposed()
CH0 = (P0['upperarm_l'] + P0['upperarm_r']) / 2
REST = {}
for s in 'lr':
    h, m, i, k = P0[f'hand_{s}'], P0[f'middle_01_{s}'], P0[f'index_01_{s}'], P0[f'pinky_01_{s}']; pn = (i - h).cross(k - h).normalized()
    if pn.dot(P0[f'thumb_02_{s}'] - (i + h) / 2) < 0: pn = -pn
    e, sh = P0[f'lowerarm_{s}'], P0[f'upperarm_{s}']; REST[s] = dict(fd=(m - h).normalized(), pn=pn, pole=e - (sh + h) / 2)

# ---------- definición de pose ----------
STAND = dict(rt=(0, 0), pel=(0, 0, .86), pr=(14, 0, 0), sp=(16, 0, 0), nk=(-22, 0, 0),
    flw=(.23, .02, .078), frw=(-.23, .02, .078), far=(0, 14), fbr=(0, -14), flp=(.12, .05, -.72), frp=(-.12, .05, -.72), lp=(0, 0), rp=(0, 0), wl=0, wr=0, kl=(.35, 1, 0), kr=(-.35, 1, 0),
    hl=(.36, .34, -.24), hr=(-.36, .34, -.24), el=(.5, -.5, -.8), er=(-.5, -.5, -.8), fl=(-.05, .75, .55), fr=(.05, .75, .55), pl=(-.35, .8, -.55), pr2=(.35, .8, -.55), cl=.22, cr=.22, tw=1.)
KEYS = list(STAND)
def mir(d):
    """espejo izquierda <-> derecha"""
    sw = {'flw': 'frw', 'far': 'fbr', 'flp': 'frp', 'lp': 'rp', 'wl': 'wr', 'kl': 'kr', 'hl': 'hr', 'el': 'er', 'fl': 'fr', 'pl': 'pr2', 'cl': 'cr'}; sw.update({v: k for k, v in list(sw.items())}); o = {}
    for k, v in d.items():
        t = tuple(v) if isinstance(v, (tuple, list)) else v
        if k in ('rt', 'pel', 'flw', 'frw', 'flp', 'frp', 'kl', 'kr', 'hl', 'hr', 'el', 'er', 'fl', 'fr', 'pl', 'pr2'): t = (-t[0],) + t[1:]
        elif k in ('pr', 'sp', 'nk'): t = (t[0], -t[1], -t[2])
        elif k in ('far', 'fbr'): t = (t[0], -t[1])
        o[sw.get(k, k)] = t
    return o

def solve(p):
    """parámetros -> rotación mundial (delta sobre reposo) y posición de cada hueso"""
    D, X = {}, {}; rt = Vector((p['rt'][0], -p['rt'][1], 0)); D['Root'] = Matrix.Identity(3); X['Root'] = P0['Root'] + rt
    I = Matrix.Identity(3); D['pelvis'] = rot(*p['pr']); X['pelvis'] = rt + W(p['pel']) + (P0['pelvis'] - Vector((0, P0['pelvis'].y, P0['pelvis'].z)))
    # el giro de la pelvis se hace sobre el centro de las caderas
    hipc = (P0['thigh_l'] + P0['thigh_r']) / 2; X['pelvis'] = rt + W(p['pel']) + D['pelvis'] @ (P0['pelvis'] - hipc)
    def child(b, d):
        a = PAR[b]; X[b] = X[a] + D[a] @ (P0[b] - P0[a]); D[b] = d
    for k, n in enumerate(('spine_01', 'spine_02', 'spine_03')):
        a = PAR[n]; child(n, D[a] @ rot(*[v * (.3, .33, .37)[k] for v in p['sp']]))
    child('neck_01', D['spine_03'] @ rot(*[v * .45 for v in p['nk']])); child('head', D['neck_01'] @ rot(*[v * .55 for v in p['nk']]))
    C = D['spine_03']; ch = X['spine_03'] + C @ (CH0 - P0['spine_03']); LOW = {}
    for s, h, e, f, pn, c in (('l', 'hl', 'el', 'fl', 'pl', 'cl'), ('r', 'hr', 'er', 'fr', 'pr2', 'cr')):
        T = ch + C @ W(p[h]); r = REST[s]; cb, ub, lb, hb = (f'{n}_{s}' for n in ('clavicle', 'upperarm', 'lowerarm', 'hand'))
        child(cb, C); sh = X[cb] + C @ (P0[ub] - P0[cb]); want = C.transposed() @ (T - sh); up = max(0, want.z) / .56; fw = max(0, -want.y) / .56; sg = 1 if s == 'l' else -1
        D[cb] = C @ Matrix.Rotation(-sg * math.radians(24) * min(1, up), 3, 'Y') @ Matrix.Rotation(-sg * math.radians(14) * min(1, fw), 3, 'Z')
        X[ub] = X[cb] + D[cb] @ (P0[ub] - P0[cb]); la, lb_ = (P0[lb] - P0[ub]).length, (P0[hb] - P0[lb]).length
        d = T - X[ub]; L = min(max(d.length, .16), (la + lb_) * .992); d.normalize(); pole = C @ W(p[e]); pole = (pole - d * pole.dot(d)).normalized()
        ca = (la * la + L * L - lb_ * lb_) / (2 * la * L); el = X[ub] + d * (la * ca) + pole * (la * math.sqrt(max(0, 1 - ca * ca))); ha = X[ub] + d * L
        D[ub] = aim(P0[lb] - P0[ub], r['pole'], el - X[ub], pole); X[lb] = el; D[lb] = aim(P0[hb] - P0[lb], r['pole'], ha - el, pole); X[hb] = ha
        HD = C @ frame(W(p[f]), W(p[pn])) @ frame(r['fd'], r['pn']).transposed()
        ax = (ha - el).normalized(); q = (HD @ D[lb].transposed()).to_quaternion(); tw = 2 * math.atan2(Vector((q.x, q.y, q.z)).dot(ax), q.w); tw = (tw + math.pi) % (2 * math.pi) - math.pi
        D[lb] = Matrix.Rotation(tw * .55, 3, ax) @ D[lb]; D[hb] = HD
        cu = p[c]; axc = r['fd'].cross(r['pn']).normalized()
        for fi, sp in (('index', -5), ('middle', 0), ('ring', 4), ('pinky', 9)):
            acc = 0
            for k in (1, 2, 3):
                b = f'{fi}_0{k}_{s}'; acc += (cu * (58, 70, 45)[k - 1]) - (10, 9, 6)[k - 1]
                M = Matrix.Rotation(math.radians(acc), 3, axc) @ Matrix.Rotation(math.radians(sp * (1 - cu) * sg * 1.0), 3, r['pn']); child(b, HD @ M)
        for k in (1, 2, 3): child(f'thumb_0{k}_{s}', HD @ Matrix.Rotation(math.radians(cu * 14 * k), 3, (r['fd'] * .8 + axc * .3).normalized() * (1 if s == 'l' else -1)))
    for s, fw, fp, fa, lo, w, kn in (('l', 'flw', 'flp', 'far', 'lp', 'wl', 'kl'), ('r', 'frw', 'frp', 'fbr', 'rp', 'wr', 'kr')):
        tb, cb, fb, bb = (f'{n}_{s}' for n in ('thigh', 'calf', 'foot', 'ball')); X[tb] = X['pelvis'] + D['pelvis'] @ (P0[tb] - P0['pelvis']); w_ = min(1, max(0, p[w]))
        a = W(p[fw]); b = X['pelvis'] + D['pelvis'] @ (hipc - P0['pelvis'] + W(p[fp])); T = a.lerp(b, w_)
        qa = rot(p[fa][0], 0, p[fa][1]).to_quaternion(); qb = (D['pelvis'] @ rot(p[lo][0], 0, p[lo][1])).to_quaternion(); FR = qa.slerp(qb, w_).to_matrix()
        # el talón nunca se hunde en el césped
        la, lc = (P0[cb] - P0[tb]).length, (P0[fb] - P0[cb]).length; d = T - X[tb]; L = min(max(d.length, .22), (la + lc) * .996); d.normalize()
        kp = (rot(0, 0, p['pr'][2]) @ W(p[kn])).lerp(D['pelvis'] @ W(p[kn]), w_); pole = (kp - d * kp.dot(d)).normalized(); ca = (la * la + L * L - lc * lc) / (2 * la * L)
        kj = X[tb] + d * la * ca + pole * la * math.sqrt(max(0, 1 - ca * ca)); fj = X[tb] + d * L; fwd = Vector((0, -1, 0))
        D[tb] = aim(P0[cb] - P0[tb], fwd, kj - X[tb], pole); X[cb] = kj; D[cb] = aim(P0[fb] - P0[cb], fwd, fj - kj, pole); X[fb] = fj; D[fb] = FR
        pit = p[fa][0] * (1 - w_); child(bb, FR @ rot(-max(0, pit) * .8, 0, 0))          # los dedos se doblan al despegar el talón
    return D, X

def bake(name, keys, loop=False, dur=None, si=False, desde=0):
    """keys: [(t, {parámetros})]; los que no se nombran heredan la pose anterior. desde: el clip se guarda a partir de ese instante"""
    if TIROS and not si: META[name] = {}; return
    cur = dict(STAND); T, K = [], []
    for t, d in keys: cur = {**cur, **d}; T.append(t); K.append(cur)
    if loop: T.append(dur); K.append(K[0])
    arr = np.array([np.concatenate([np.atleast_1d(np.array(k[q], float)) for q in KEYS]) for k in K]); f = CubicSpline(T, arr, bc_type='periodic') if loop and len(T) > 3 else PchipInterpolator(T, arr)
    sl, o = {}, 0
    for q in KEYS: n = np.size(STAND[q]); sl[q] = (o, n); o += n
    n = int(round((T[-1] - desde) * FPS)); act = bpy.data.actions.new(name); rig.animation_data_create(); rig.animation_data.action = act; prev = {}
    for fr in range(n + 1):
        v = f(min(T[-1], desde + fr / FPS)); p = {q: (v[a] if m == 1 else tuple(v[a:a + m])) for q, (a, m) in sl.items()}; D, X = solve(p)
        for b in ORDER:
            pb = rig.pose.bones[b]; pb.rotation_mode = 'QUATERNION'; a = PAR[b]; w = D[b] @ R0[b]
            l = R0[b].transposed() @ (R0[a] @ (D[a] @ R0[a]).transposed() @ w if a else w); q = l.to_quaternion()
            if b in prev and prev[b].dot(q) < 0: q.negate()
            prev[b] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=fr)
            if b in ('Root', 'pelvis'):
                rel = X[b] - P0[b] if not a else D[a].transposed() @ (X[b] - X[a]) - (P0[b] - P0[a]); pb.location = R0[b].transposed() @ rel; pb.keyframe_insert('location', frame=fr)
    act.use_fake_user = True; tr = rig.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act); tr.mute = True; rig.animation_data.action = None
    META[name] = dict(dur=round(T[-1] - desde, 4), loop=loop, **(dict(fps=FPS) if TIROS else {}))
META = {}
def both(base, keys, **kw): bake(base + '_izq', keys, **kw); bake(base + '_der', [(t, mir({**d})) for t, d in keys], **kw)

# ================= CLIPS =================
exec(open(os.path.join(HERE, 'poses_ceremonia.py' if CEREMONIA else 'poses.py'), encoding='utf8').read())

if __name__ == '__main__':
    bpy.context.scene.render.fps = FPS
    json.dump(META, open(os.path.join(OUT, NOM + '.json'), 'w'), indent=1, ensure_ascii=False)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', NOM + '.blend'), compress=True)
    for ob in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(ob)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, NOM + '.glb'), export_format='GLB', export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_skins=True)
    print('CLIPS', len(META), {k: v['dur'] for k, v in META.items()})
