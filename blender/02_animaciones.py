"""Anima el rig en Blender y exporta assets/models/animaciones.glb + animaciones.json (tiempos de contacto).
   python 02_animaciones.py         -> movimiento, atajadas y festejos (30 fps)
   python 02_animaciones.py tiros   -> solo los lanzamientos y patadas, a 60 fps, en tiros.glb: las atajadas no se tocan
   python 02_animaciones.py ceremonia -> presentación y trofeo, en ceremonia.glb: tampoco toca las demás
   python 02_animaciones.py atajadas -> pies, puños, estiradas y recuperaciones nuevas, en atajadas.glb
   python 02_animaciones.py especiales -> las cuatro atajadas especiales de la tienda, a 60 fps, en assets/tienda/modelos/especiales.glb
   python 02_animaciones.py tienda  -> celebraciones de la tienda, en assets/tienda/modelos/celebraciones.glb
   python 02_animaciones.py publico -> espectadores, en blender/blend/publico_clips.glb: es solo material para 06_publico.py
   Cada clip son poses clave con objetivos de pies y manos; un IK coloca las articulaciones y se hornea a 30 fps.
   Ejes de las poses: x = izquierda del arquero, f = adelante, z = arriba (metros y grados)."""
import bpy, sys, os, json, math
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
from mathutils import Matrix, Vector, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mhbase import HERE
TIROS = 'tiros' in sys.argv; CEREMONIA = 'ceremonia' in sys.argv; TIENDA = 'tienda' in sys.argv; PUBLICO = 'publico' in sys.argv; ATAJADAS = 'atajadas' in sys.argv; ESPECIALES = 'especiales' in sys.argv; NOM = 'especiales' if ESPECIALES else 'publico_clips' if PUBLICO else 'tiros' if TIROS else 'ceremonia' if CEREMONIA else 'celebraciones' if TIENDA else 'atajadas' if ATAJADAS else 'animaciones'; FPS = 60 if TIROS or ESPECIALES else 30; OUT = os.path.join(HERE, 'blend') if PUBLICO else os.path.join(HERE, '..', 'assets', *(('tienda', 'modelos') if TIENDA or ESPECIALES else ('models',)))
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
STAND = dict(rt=(0, 0), pel=(0, 0, .86), pr=(14, 0, 0), gi=0., sp=(16, 0, 0), nk=(-22, 0, 0),
    flw=(.23, .02, .078), frw=(-.23, .02, .078), far=(0, 14), fbr=(0, -14), flp=(.12, .05, -.72), frp=(-.12, .05, -.72), lp=(0, 0), rp=(0, 0), wl=0, wr=0, kl=(.35, 1, 0), kr=(-.35, 1, 0),
    hl=(.36, .34, -.24), hr=(-.36, .34, -.24), el=(.5, -.5, -.8), er=(-.5, -.5, -.8), fl=(-.05, .75, .55), fr=(.05, .75, .55), pl=(-.35, .8, -.55), pr2=(.35, .8, -.55), cl=.22, cr=.22, tw=1.,
    kfl=0., kfr=0., tkl=(12, 0), tkr=(12, 0), nml=0., nmr=0., gml=0., gmr=0.,
    ml=0., mr=0., gwl=(.4, .4, .05), gwr=(-.4, .4, .05), gdl=(.3, 1, 0), gdr=(-.3, 1, 0))          # gi: giro del cuerpo sobre su propio eje (+ = el pecho hacia su izquierda; tumbado de ese lado, boca abajo) · kf: el pie sigue a la pantorrilla (tk = punta abajo, giro) · nm: muñeca recta con giro gm · m: mano apoyada en el césped en gw con los dedos hacia gd
KEYS = list(STAND)
def mir(d):
    """espejo izquierda <-> derecha"""
    sw = {'flw': 'frw', 'far': 'fbr', 'flp': 'frp', 'lp': 'rp', 'wl': 'wr', 'kl': 'kr', 'hl': 'hr', 'el': 'er', 'fl': 'fr', 'pl': 'pr2', 'cl': 'cr', 'kfl': 'kfr', 'tkl': 'tkr', 'nml': 'nmr', 'gml': 'gmr', 'ml': 'mr', 'gwl': 'gwr', 'gdl': 'gdr'}; sw.update({v: k for k, v in list(sw.items())}); o = {}
    for k, v in d.items():
        t = tuple(v) if isinstance(v, (tuple, list)) else v
        if k in ('rt', 'pel', 'flw', 'frw', 'flp', 'frp', 'kl', 'kr', 'hl', 'hr', 'el', 'er', 'fl', 'fr', 'pl', 'pr2', 'gwl', 'gwr', 'gdl', 'gdr'): t = (-t[0],) + t[1:]
        elif k in ('pr', 'sp', 'nk'): t = (t[0], -t[1], -t[2])
        elif k in ('far', 'fbr', 'tkl', 'tkr'): t = (t[0], -t[1])
        elif k in ('gml', 'gmr', 'gi'): t = -t
        o[sw.get(k, k)] = t
    return o

# ---------- anatomía: los mismos topes que js/anatomia.js ----------
CADERA = (90, .36)          # flexión máxima de cadera con la rodilla recta, y cuánto gana por cada grado que se dobla la rodilla
LIM = dict(prono=(-95, 95), muneca=(-70, 72), desvio=(-38, 26), planta=(-30, 58), giro=(-28, 28), lado=(-24, 24)); EJ = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
def tope(x, l, sg=1):
    """blando: los últimos 12 grados frenan poco a poco"""
    a, b = (math.radians(v) for v in (l if sg > 0 else (-l[1], -l[0]))); m = min(.21, (b - a) * .2)
    if x > b - m: return b - m * math.exp(-(x - b + m) / m)
    if x < a + m: return a + m * math.exp((x - a - m) / m)
    return x
def giro_en(M, e): q = M.to_quaternion(); a = 2 * math.atan2(Vector((q.x, q.y, q.z)).dot(e), q.w); return (a + math.pi) % (2 * math.pi) - math.pi
def tobillo(Dc, F, sg):
    R = EJ.transposed() @ (Dc.transposed() @ F) @ EJ; f = R.col[2]; gi = math.atan2(f[0], f[2]); pl = -math.asin(max(-1, min(1, f[1])))
    if abs(gi) > math.pi / 2: gi -= math.copysign(math.pi, gi); pl = (-math.pi if pl < 0 else math.pi) - pl
    base = lambda g, q: Matrix.Rotation(g, 3, 'Y') @ Matrix.Rotation(q, 3, 'X'); la = giro_en(base(gi, pl).transposed() @ R, Vector((0, 0, 1)))
    return Dc @ EJ @ base(tope(gi, LIM['giro'], sg), tope(pl, LIM['planta'])) @ Matrix.Rotation(tope(la, LIM['lado'], sg), 3, 'Z') @ EJ.transposed()
MU = {}
for s in 'lr':
    d2 = (P0[f'hand_{s}'] - P0[f'lowerarm_{s}']).normalized(); n = REST[s]['pn']; n = (n - d2 * n.dot(d2)).normalized(); l = d2.cross(n); l = l if l.dot(P0[f'thumb_01_{s}'] - P0[f'hand_{s}']) > 0 else -l; MU[s] = (d2, n, l)
def muneca(Dl, H, s, a=None, m=9):
    """a: ángulos del fotograma anterior (giro, flexión, desvío); m: cuánto pueden cambiar. Si el gesto pide pasar de un tope al otro no da la vuelta por detrás"""
    d2, n, l = MU[s]; R = Dl.transposed() @ H; pr = giro_en(R, d2); g = Matrix.Rotation(pr, 3, d2); v = (R @ g.transposed()) @ d2; fl = math.atan2(v.dot(g @ n), v.dot(d2)); de = math.asin(max(-1, min(1, v.dot(g @ l))))
    if a: pr = a[0] + (pr - a[0] + math.pi) % (2 * math.pi) - math.pi
    pr, fl, de = tope(pr, LIM['prono']), tope(fl, LIM['muneca']), tope(de, LIM['desvio'])
    if a: pr, fl, de = (y + max(-m, min(m, x - y)) for x, y in zip((pr, fl, de), a))
    g = Matrix.Rotation(pr, 3, d2); c = math.cos(de); w = (d2 * c * math.cos(fl) + (g @ n) * c * math.sin(fl) + (g @ l) * math.sin(de)).normalized()
    return Dl @ d2.rotation_difference(w).to_matrix() @ g, (pr, fl, de)

ANTES = {}          # de qué lado estaban codos y rodillas en el fotograma anterior
def frena(k, pole, d, M, vel):
    """codo y rodilla tienen inercia: giran alrededor del miembro a `vel` rad/s como mucho, aunque la postura los haga cambiar de lado"""
    a = ANTES.get(k)
    if a is None: return pole
    a = M @ a; a = a - d * a.dot(d)
    if a.length < .05: return pole
    a.normalize(); g = a.angle(pole, 0); m = vel / FPS
    if g <= m: return pole
    return (Matrix.Rotation(m if a.cross(pole).dot(d) > 0 else -m, 3, d) @ a).normalized()
def apoya(pole, d, z, r, suelo=.06):
    """la rodilla que quedaría bajo el césped se apoya en él girando lo justo y por el lado en que ya estaba: `z` es la altura del centro de su giro y `r` el radio"""
    if r < .02 or z + pole.z * r >= suelo: return pole
    u = Vector((0, 0, 1)); u = u - d * u.dot(d)
    if u.length < .05: return pole
    u.normalize(); v = d.cross(u); c = max(-1, min(1, (suelo - z) / r / u.z)); return u * c + v * math.copysign(math.sqrt(1 - c * c), pole.dot(v) or 1)
def solve(p):
    """parámetros -> rotación mundial (delta sobre reposo) y posición de cada hueso"""
    D, X, POLO = {}, {}, {}; rt = Vector((p['rt'][0], -p['rt'][1], 0)); D['Root'] = Matrix.Identity(3); X['Root'] = P0['Root'] + rt
    I = Matrix.Identity(3); D['pelvis'] = rot(*p['pr']) @ Matrix.Rotation(math.radians(p['gi']), 3, 'Z'); X['pelvis'] = rt + W(p['pel']) + (P0['pelvis'] - Vector((0, P0['pelvis'].y, P0['pelvis'].z)))
    # el giro de la pelvis se hace sobre el centro de las caderas
    hipc = (P0['thigh_l'] + P0['thigh_r']) / 2; X['pelvis'] = rt + W(p['pel']) + D['pelvis'] @ (P0['pelvis'] - hipc)
    def child(b, d):
        a = PAR[b]; X[b] = X[a] + D[a] @ (P0[b] - P0[a]); D[b] = d
    for k, n in enumerate(('spine_01', 'spine_02', 'spine_03')):
        a = PAR[n]; child(n, D[a] @ rot(*[v * (.3, .33, .37)[k] for v in p['sp']]))
    child('neck_01', D['spine_03'] @ rot(*[v * .45 for v in p['nk']])); child('head', D['neck_01'] @ rot(*[v * .55 for v in p['nk']]))
    C = D['spine_03']; ch = X['spine_03'] + C @ (CH0 - P0['spine_03']); LOW = {}
    for s, h, e, f, pn, c in (('l', 'hl', 'el', 'fl', 'pl', 'cl'), ('r', 'hr', 'er', 'fr', 'pr2', 'cr')):
        T = ch + C @ W(p[h]); r = REST[s]; mg = min(1, max(0, p['m' + s])); T = T.lerp(rt + W(p['gw' + s]), mg); cb, ub, lb, hb = (f'{n}_{s}' for n in ('clavicle', 'upperarm', 'lowerarm', 'hand'))
        child(cb, C); sh = X[cb] + C @ (P0[ub] - P0[cb]); want = C.transposed() @ (T - sh); up = max(0, want.z) / .56; fw = max(0, -want.y) / .56; sg = 1 if s == 'l' else -1
        D[cb] = C @ Matrix.Rotation(-sg * math.radians(24) * min(1, up), 3, 'Y') @ Matrix.Rotation(-sg * math.radians(14) * min(1, fw), 3, 'Z')
        X[ub] = X[cb] + D[cb] @ (P0[ub] - P0[cb]); la, lb_ = (P0[lb] - P0[ub]).length, (P0[hb] - P0[lb]).length
        T.z = max(T.z, .055); pole0 = C @ W(p[e]); nm, gm = min(1, max(0, p['nml' if s == 'l' else 'nmr'])), p['gml' if s == 'l' else 'gmr']
        for it in range(3):
            d = T - X[ub]; L = min(max(d.length, .16), (la + lb_) * .992); d.normalize(); pole = frena('a' + s, (pole0 - d * pole0.dot(d)).normalized(), d, C, 13)
            ca = (la * la + L * L - lb_ * lb_) / (2 * la * L); el = X[ub] + d * (la * ca) + pole * (la * math.sqrt(max(0, 1 - ca * ca))); ha = X[ub] + d * L
            D[ub] = aim(P0[lb] - P0[ub], r['pole'], el - X[ub], pole); X[lb] = el; D[lb] = aim(P0[hb] - P0[lb], r['pole'], ha - el, pole); X[hb] = ha
            HD = C @ frame(W(p[f]), W(p[pn])) @ frame(r['fd'], r['pn']).transposed()
            if nm > 0: HD = HD.to_quaternion().slerp((D[lb] @ Matrix.Rotation(math.radians(gm), 3, MU[s][0])).to_quaternion(), nm).to_matrix()
            if mg > 0: HD = HD.to_quaternion().slerp((frame(W(p['gd' + s]), Vector((0, 0, -1))) @ frame(r['fd'], r['pn']).transposed()).to_quaternion(), mg).to_matrix()
            HD, tw = muneca(D[lb], HD, s, ANTES.get('m' + s), 17 / FPS); D[hb] = HD; bajo = .02 - (ha + HD @ (r['fd'] * .17)).z          # ni los dedos ni el codo entran en el césped
            if el.z < .055: pole0 = pole0 + Vector((0, 0, 1.5))
            if bajo > 0: T = T + Vector((0, 0, bajo))
            elif el.z >= .055: break
        POLO['m' + s] = tw; POLO['a' + s] = C.transposed() @ pole; cu = p[c]; axc = r['fd'].cross(r['pn']).normalized()
        for fi, sp in (('index', -5), ('middle', 0), ('ring', 4), ('pinky', 9)):
            acc = 0
            for k in (1, 2, 3):
                b = f'{fi}_0{k}_{s}'; acc += (cu * (58, 70, 45)[k - 1]) - (10, 9, 6)[k - 1]
                M = Matrix.Rotation(math.radians(acc), 3, axc) @ Matrix.Rotation(math.radians(sp * (1 - cu) * sg * 1.0), 3, r['pn']); child(b, HD @ M)
        for k in (1, 2, 3): child(f'thumb_0{k}_{s}', HD @ Matrix.Rotation(math.radians(cu * 14 * k), 3, (r['fd'] * .8 + axc * .3).normalized() * (1 if s == 'l' else -1)))
    for s, fw, fp, fa, lo, w, kn in (('l', 'flw', 'flp', 'far', 'lp', 'wl', 'kl'), ('r', 'frw', 'frp', 'fbr', 'rp', 'wr', 'kr')):
        tb, cb, fb, bb = (f'{n}_{s}' for n in ('thigh', 'calf', 'foot', 'ball')); X[tb] = X['pelvis'] + D['pelvis'] @ (P0[tb] - P0['pelvis']); w_ = min(1, max(0, p[w]))
        a = W(p[fw]); b = X['pelvis'] + D['pelvis'] @ (hipc - P0['pelvis'] + W(p[fp])); T = a.lerp(b, w_)
        qa = rot(p[fa][0], 0, p[fa][1]).to_quaternion(); qb = (D['pelvis'] @ rot(p[lo][0], 0, p[lo][1])).to_quaternion(); FR = qa.slerp(qb, w_).to_matrix(); sg = 1 if s == 'l' else -1; kf = min(1, max(0, p['kf' + s])); bo = P0[bb] - P0[fb]
        la, lc = (P0[cb] - P0[tb]).length, (P0[fb] - P0[cb]).length; fwd = Vector((0, -1, 0)); kp = (rot(0, 0, p['pr'][2]) @ W(p[kn])).lerp(D['pelvis'] @ W(p[kn]), w_); punta = T + FR @ bo; punta.z = max(punta.z, P0[bb].z)
        for it in range(3):          # con la rodilla estirada los isquiotibiales frenan la cadera antes: la pierna entera baja
            v = T - X[tb]; L = min(max(v.length, .22), (la + lc) * .996); u = v.normalized(); po = kp - u * kp.dot(u)
            if T.z < .25 or po.length < .05: break
            ca = max(-1, min(1, (la * la + L * L - lc * lc) / (2 * la * L))); t = D['pelvis'].transposed() @ (u * ca + po.normalized() * math.sqrt(1 - ca * ca)); rod = math.pi - math.acos(max(-1, min(1, (la * la + lc * lc - L * L) / (2 * la * lc))))
            ex = math.atan2(-t.y, -t.z) - math.radians(CADERA[0] + CADERA[1] * math.degrees(rod))
            if abs(t.x) > .85 or ex < .002: break
            Rb = Matrix.Rotation(ex * min(1, (T.z - .25) / .2), 3, D['pelvis'].col[0]); T = X[tb] + Rb @ v; FR = Rb @ FR; kp = Rb @ kp; punta = T + FR @ bo
        for it in range(4):
            d = T - X[tb]; L = min(max(d.length, .22), (la + lc) * .996); d.normalize(); pole = frena('p' + s, (kp - d * kp.dot(d)).normalized(), d, D['pelvis'], 11); ca = (la * la + L * L - lc * lc) / (2 * la * L); pole = apoya(pole, d, X[tb].z + d.z * la * ca, la * math.sqrt(max(0, 1 - ca * ca))); kj = X[tb] + d * la * ca + pole * la * math.sqrt(max(0, 1 - ca * ca)); fj = X[tb] + d * L
            D[tb] = aim(P0[cb] - P0[tb], fwd, kj - X[tb], pole); X[cb] = kj; D[cb] = aim(P0[fb] - P0[cb], fwd, fj - kj, pole); X[fb] = fj; F2 = FR
            if kf > 0: F2 = FR.to_quaternion().slerp((D[cb] @ rot(p['tk' + s][0], 0, p['tk' + s][1])).to_quaternion(), kf).to_matrix()
            D[fb] = tobillo(D[cb], F2, sg); m = min((fj + D[fb] @ q).z for q in (bo + Vector((0, 0, -P0[bb].z)), Vector((0, .045, -P0[fb].z)), bo + Vector((0, -.07, .012 - P0[bb].z))))
            if w_ < .5 and kf < .5: N = punta - D[fb] @ bo          # con el pie en el suelo manda la punta: si el tobillo no da más, sube el talón
            else: N = T.copy()
            m += (N - fj).z; N.z += max(0, -m)
            if (N - T).length < .001: break
            T = N
        POLO['p' + s] = D['pelvis'].transposed() @ pole; z_ = (X[fb] + D[fb] @ bo).z; pit = math.degrees(-math.asin(max(-1, min(1, (D[fb] @ fwd).z)))); child(bb, D[fb] @ rot(-min(48, max(0, pit)) * float(np.clip((.10 - z_) / .06, 0, 1)), 0, 0))          # los dedos se doblan al despegar el talón
    ANTES.update(POLO); return D, X

# lo que tarda cada parte en seguir a la cadera (s): primero mira la cabeza, luego gira el tronco y al final llegan brazos y dedos
RETRASO = dict(nk=-.030, sp=.022, hl=.045, hr=.055, el=.040, er=.050, fl=.060, fr=.070, pl=.060, pr2=.070, cl=.075, cr=.085, flw=.0, frw=.012)
def bake(name, keys, loop=False, dur=None, si=False, desde=0, lag=0):
    """keys: [(t, {parámetros})]; los que no se nombran heredan la pose anterior. desde: el clip se guarda a partir de ese instante"""
    if TIROS and not si: META[name] = {}; return
    cur = dict(STAND); T, K = [], []
    for t, d in keys: cur = {**cur, **d}; T.append(t); K.append(cur)
    if loop and T[-1] < dur - 1e-6: T.append(dur); K.append(K[0])
    arr = np.array([np.concatenate([np.atleast_1d(np.array(k[q], float)) for q in KEYS]) for k in K]); f = CubicSpline(T, arr, bc_type='periodic') if loop and len(T) > 3 else PchipInterpolator(T, arr)
    sl, o = {}, 0
    for q in KEYS: n = np.size(STAND[q]); sl[q] = (o, n); o += n
    n = int(round((T[-1] - desde) * FPS)); act = bpy.data.actions.new(name); rig.animation_data_create(); rig.animation_data.action = act; prev = {}
    ANTES.clear()
    for fr in range(n + 1):
        t_ = min(T[-1], desde + fr / FPS); v = f(t_)
        if lag:
            e_ = math.sin(math.pi * t_ / T[-1]) ** .5 if 0 < t_ < T[-1] else 0
            for q, dl in RETRASO.items(): a, m = sl[q]; v[a:a + m] = f(min(T[-1], max(0, t_ - dl * lag * e_)))[a:a + m]
        p = {q: (v[a] if m == 1 else tuple(v[a:a + m])) for q, (a, m) in sl.items()}; D, X = solve(p)
        for b in ORDER:
            pb = rig.pose.bones[b]; pb.rotation_mode = 'QUATERNION'; a = PAR[b]; w = D[b] @ R0[b]
            l = R0[b].transposed() @ (R0[a] @ (D[a] @ R0[a]).transposed() @ w if a else w); q = l.to_quaternion()
            if b in prev and prev[b].dot(q) < 0: q.negate()
            prev[b] = q; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=fr)
            if b in ('Root', 'pelvis'):
                rel = X[b] - P0[b] if not a else D[a].transposed() @ (X[b] - X[a]) - (P0[b] - P0[a]); pb.location = R0[b].transposed() @ rel; pb.keyframe_insert('location', frame=fr)
    act.use_fake_user = True; tr = rig.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act); tr.mute = True; rig.animation_data.action = None
    META[name] = dict(dur=round(T[-1] - desde, 4), loop=loop, **(dict(fps=FPS) if TIROS or ESPECIALES else {}))
META = {}
def both(base, keys, **kw): bake(base + '_izq', keys, **kw); bake(base + '_der', [(t, mir({**d})) for t, d in keys], **kw)

# ================= CLIPS =================
exec(open(os.path.join(HERE, 'poses_publico.py' if PUBLICO else 'poses_ceremonia.py' if CEREMONIA else 'poses_tienda.py' if TIENDA else 'poses_atajadas.py' if ATAJADAS else 'poses_especiales.py' if ESPECIALES else 'poses.py'), encoding='utf8').read())

if __name__ == '__main__':
    bpy.context.scene.render.fps = FPS
    json.dump(META, open(os.path.join(OUT, NOM + '.json'), 'w'), indent=1, ensure_ascii=False)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'blend', NOM + '.blend'), compress=True)
    for ob in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(ob)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, NOM + '.glb'), export_format='GLB', export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_skins=True)
    print('CLIPS', len(META), {k: v['dur'] for k, v in META.items()})
