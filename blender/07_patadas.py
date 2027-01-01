"""Patadas con captura de movimiento (blender/captura, ver ORIGEN.md) sobre el esqueleto de los arqueros.
   python 07_patadas.py   -> assets/models/patada.glb (la de siempre) y assets/tienda/modelos/patada_corta.glb (la de la tienda)
   Cada familia trae: NOMBRE (suave) y NOMBRE_f (fuerte): deja el balón en el césped, retrocede, espera en `carga` y corre a pegarle en `contacto` ·
   NOMBRE_abajo, _arriba, _int y _ext: la misma, según dónde se toca el balón · NOMBRE_penal: la carrera entera, con el balón ya en su punto.
   Todas las familias tienen los mismos tiempos y ponen el pie en el mismo sitio: cambiar de patada solo cambia el gesto."""
import sys, os, json, math
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.argv = [sys.argv[0], 'tiros']; sys.path.insert(0, AQUI)
exec(open(os.path.join(AQUI, '02_animaciones.py'), encoding='utf8').read().split('# ================= CLIPS')[0])
from scipy.ndimage import gaussian_filter1d, minimum_filter1d
from scipy.spatial.transform import Rotation as RR, Slerp
MODELOS = os.path.join(AQUI, '..', 'assets')
CARGA, CONTACTO, FIN = 1.30, 2.25, 1.0          # segundos: pose de espera, golpe y lo que sigue después
PEN = 1.75                                      # el golpe en la carrera de penalti
MC = (-.080, .665)                              # dónde queda la punta del pie al golpear (x, adelante), respecto al arquero
# archivo · espera: segundos antes del golpe en que está quieto y listo · tramo: hasta cuándo (antes del golpe) van acelerados los primeros pasos · penal: desde cuándo se usa la carrera completa · sigue: lo que dura el gesto después (si falta, FIN) · zurda: le pega con la izquierda · planta: endereza cada apoyo · giro: grados que se gira la grabación, para llegar en diagonal y no tapar el balón · apoyo: (x, adelante, giro[, cuándo llega, pisa, suelta y se va]) donde pisa firme el pie de apoyo mientras golpea, si en la grabación patina o cruza las piernas · alza: (segundos, metros hacia arriba, metros hacia fuera, metros hacia atrás) lo que se aparta el pie que golpea, si en la grabación se hunde en el césped, roza la otra pierna al armarla o toca el balón antes de tiempo · viva: (carrera, golpe, después) cuántas veces más rápido que en la grabación va cada parte, para quien se grabó despacio · golpe: segundo de la grabación en que el pie llega al balón (si falta, el de mayor velocidad)
FAMILIAS = {
    'patada': dict(f='11_01.bvh', espera=1.10, tramo=.60, penal=1.75, sale=('models', 'patada')),
    'corta': dict(f='10_02.bvh', espera=1.25, tramo=.55, penal=1.55, sale=('tienda/modelos', 'patada_corta')),
}

# ---------- lectura del BVH ----------
def lee(f):
    L = open(f).read().split('\n'); nom, par, off, ch, pila, i = [], [], [], [], [], 0
    while True:
        s = L[i].split(); i += 1
        if not s: continue
        if s[0] in ('ROOT', 'JOINT', 'End'):
            nom.append(s[1] if s[0] != 'End' else nom[pila[-1]] + '_fin'); par.append(pila[-1] if pila else -1); off.append(None); ch.append([])
        elif s[0] == '{': pila.append(len(nom) - 1)
        elif s[0] == '}': pila.pop()
        elif s[0] == 'OFFSET': off[-1] = [float(x) for x in s[1:4]]
        elif s[0] == 'CHANNELS': ch[-1] = s[2:]
        elif s[0] == 'MOTION': break
    n = int(L[i].split()[1]); dt = float(L[i + 1].split()[2]); D = np.array([[float(x) for x in l.split()] for l in L[i + 2:i + 2 + n]]); G, X, k = np.zeros((n, len(nom), 3, 3)), np.zeros((n, len(nom), 3)), 0
    for j, c in enumerate(ch):
        v = D[:, k:k + len(c)]; k += len(c); p = np.tile(np.array(off[j]), (n, 1)); r = np.tile(np.eye(3), (n, 1, 1)); ri = [a for a, q in enumerate(c) if 'rotation' in q]
        if par[j] < 0: p = p + v[:, [a for a, q in enumerate(c) if 'position' in q]]
        if ri: r = RR.from_euler(''.join(c[a][0] for a in ri), v[:, ri], degrees=True).as_matrix()
        if par[j] < 0: G[:, j], X[:, j] = r, p
        else: G[:, j] = G[:, par[j]] @ r; X[:, j] = X[:, par[j]] + np.einsum('nij,nj->ni', G[:, par[j]], p)
    M = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float); return {a: i for i, a in enumerate(nom)}, np.einsum('ij,ntjk,lk->ntil', M, G, M), np.einsum('ij,ntj->nti', M, X), dt          # mira a -y, z arriba

mat = lambda a: Matrix([list(map(float, r)) for r in a]); vec = lambda a: Vector(list(map(float, a))); N0 = {b: np.array(P0[b]) for b in P0}
def mini(a, b): return np.array(vec(a).rotation_difference(vec(b)).to_matrix())
HUESO = {'pelvis': 'Hips', 'spine_01': 'LowerBack', 'spine_02': 'Spine', 'spine_03': 'Spine1', 'neck_01': 'Neck', 'head': 'Head'}; SIGUE = {}
for s, L in (('l', 'Left'), ('r', 'Right')):
    HUESO.update({f'clavicle_{s}': L + 'Shoulder', f'upperarm_{s}': L + 'Arm', f'lowerarm_{s}': L + 'ForeArm', f'hand_{s}': L + 'Hand', f'thigh_{s}': L + 'UpLeg', f'calf_{s}': L + 'Leg', f'foot_{s}': L + 'Foot'})
    SIGUE.update({f'upperarm_{s}': (f'lowerarm_{s}', L + 'ForeArm'), f'lowerarm_{s}': (f'hand_{s}', L + 'Hand'), f'thigh_{s}': (f'calf_{s}', L + 'Leg'), f'calf_{s}': (f'foot_{s}', L + 'Foot')})
SUELAS = {s: (Vector((0, .045, -P0[f'foot_{s}'].z)), P0[f'ball_{s}'] - P0[f'foot_{s}'] + Vector((0, 0, -P0[f'ball_{s}'].z)), P0[f'ball_{s}'] - P0[f'foot_{s}'] + Vector((0, -.07, .012 - P0[f'ball_{s}'].z))) for s in 'lr'}
suela = lambda Dm, P, s: min((P[f'foot_{s}'] + Dm[f'foot_{s}'] @ q).z for q in SUELAS[s])

def marco(d, p): p = (p - d * p.dot(d)).normalized(); c = d.cross(p); return Matrix((d, p, c)).transposed()
def bisagra(Dm, P, A, B, C, pole):
    """codo o rodilla: gira los dos huesos sobre su eje para que la articulación doble solo hacia su lado, sin mover ningún extremo"""
    d1, d2 = (P0[B] - P0[A]).normalized(), (P0[C] - P0[B]).normalized(); d, f = (P[B] - P[A]).normalized(), (P[C] - P[B]).normalized(); ya = Dm[A] @ pole; ya = (ya - d * ya.dot(d)).normalized(); p = d * f.dot(d) - f; u = float(np.clip((math.degrees(math.asin(min(1, p.length))) - 4) / 10, 0, 1))
    if f.dot(d) < 0: u = 1
    if p.length > 1e-4: p = ya.lerp(p.normalized(), u * u * (3 - 2 * u))
    else: p = ya
    Dm[A] = marco(d, p) @ marco(d1, pole).transposed(); c = d.cross((p - d * p.dot(d)).normalized()); Dm[B] = marco(f, c.cross(f)) @ marco(d2, pole).transposed()

def espejo(Dm, P):
    """la misma pose vista en un espejo: lo que hacía la izquierda lo hace la derecha"""
    S = Matrix.Diagonal((-1, 1, 1)); o = lambda b: b[:-1] + ('r' if b[-1] == 'l' else 'l') if b[-2:] in ('_l', '_r') else b; return {b: S @ Dm[o(b)] @ S for b in Dm}, {b: S @ P[o(b)] for b in P}
def captura(F, tau, suave=0.):
    """tau: instantes respecto al golpe, uno por fotograma. suave: 0 = como se grabó; más = el pie sigue menos arriba. Devuelve [(rotación mundial, posición) de cada hueso]"""
    ix, G, X, dt = lee(os.path.join(AQUI, 'captura', F['f'])); T0, X0, G, X = G[0], X[0], G[1:], X[1:]; gz = RR.from_euler('z', F.get('giro', 0), degrees=True).as_matrix(); G, X = gz @ G, X @ gz.T; largo = lambda Q, a, b, c: np.linalg.norm(Q[a] - Q[b]) + np.linalg.norm(Q[b] - Q[c])
    e = largo(N0, 'thigh_r', 'calf_r', 'foot_r') / largo(X0, ix['RightUpLeg'], ix['RightLeg'], ix['RightFoot']); X, X0 = X * e, X0 * e; ic = int(np.linalg.norm(np.gradient(X[:, ix['RightToeBase']], dt, axis=0), axis=1).argmax()) if not F.get('golpe') else int(round(F['golpe'] / dt)); tt = np.clip(ic * dt + tau, 0, (len(X) - 1) * dt); n = len(tau); reloj = np.arange(len(X)) * dt
    def gira(j, sig):          # quita el temblor de los marcadores; la pierna que golpea se toca lo menos posible
        q = RR.from_matrix(G[:, j] @ T0[j].T).as_quat(); q *= np.cumprod(np.r_[1, np.where((q[1:] * q[:-1]).sum(1) < 0, -1, 1)])[:, None]; q = gaussian_filter1d(q, sig, axis=0, mode='nearest'); return Slerp(reloj, RR.from_quat(q))(tt).as_matrix()
    R = {}
    for b, j in HUESO.items():
        R[b] = gira(ix[j], 1. if b in ('thigh_r', 'calf_r', 'foot_r') else 4 if b[:4] in ('hand', 'lowe') else 2.5)
        if b in SIGUE: h, k = SIGUE[b]; R[b] = R[b] @ mini(N0[h] - N0[b], X0[ix[k]] - X0[ix[j]])
    if suave:          # golpe flojo: la pierna y el tronco se quedan cerca de como estaban al pegarle
        w = suave * np.clip(tau / .10, 0, 1) * np.clip((.75 - tau) / .4, 0, 1); k = int(np.abs(tau).argmin())
        for b in ('thigh_r', 'calf_r', 'foot_r', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'upperarm_l', 'lowerarm_l'):
            a = RR.from_matrix(R[b]); R[b] = (a * RR.from_rotvec((a.inv() * a[k]).as_rotvec() * w[:, None] * (1 if b[-2:] == '_r' else .6))).as_matrix()
    pos = lambda j, sig: np.stack([np.interp(tt, reloj, gaussian_filter1d(X[:, ix[j], k], sig, mode='nearest')) for k in range(3)], 1); hip = (pos('LeftUpLeg', 2.5) + pos('RightUpLeg', 2.5)) / 2; hc = vec((N0['thigh_l'] + N0['thigh_r']) / 2); AP = {}
    for s, L in (('l', 'Left'), ('r', 'Right')):          # apoyos y planta horizontal en los apoyos quietos
        t = pos(L + 'ToeBase', 2); d = np.gradient(tt) + 1e-9; v = np.linalg.norm(np.gradient(t, axis=0), axis=1) / d; va = np.linalg.norm(np.gradient(pos(L + 'Foot', 2), axis=0), axis=1) / d; AP[s] = (v < .55) & (t[:, 2] < np.percentile(X[:, ix[L + 'ToeBase'], 2], 3) + .05)
        q = np.where((va < .25) & AP[s])[0]; pit = np.degrees(np.arcsin(np.clip(-R[f'foot_{s}'][:, 2, 1], -1, 1))); R[f'foot_{s}'] = R[f'foot_{s}'] @ np.array(Matrix.Rotation(math.radians(np.median(pit[q]) if len(q) > 5 else 0), 3, 'X'))
        if F.get('planta') and len(q) > 5:          # la grabación deja unos apoyos de puntillas y otros de talón: cada uno se endereza por separado y en el aire se pasa de uno a otro
            c = [g for g in np.split(q, np.where(np.diff(q) > 3)[0] + 1) if len(g) > 2]; d = pit - np.median(pit[q]); R[f'foot_{s}'] = R[f'foot_{s}'] @ RR.from_euler('x', gaussian_filter1d(np.interp(np.arange(n), [k for g in c for k in (g[0], g[-1])], [v for g in c for v in [np.median(d[g])] * 2]), 3, mode='nearest')[:, None], degrees=True).as_matrix()
    fr = []
    for i in range(n):
        Dm, P = {'Root': Matrix.Identity(3)}, {'Root': P0['Root'].copy()}; Dm['pelvis'] = mat(R['pelvis'][i]); P['pelvis'] = vec(hip[i]) + Dm['pelvis'] @ (P0['pelvis'] - hc)
        for b in ORDER:
            if b not in P: a = PAR[b]; P[b] = P[a] + Dm[a] @ (P0[b] - P0[a]); Dm[b] = mat(R[b][i]) if b in R else Dm[a]
        fr.append((Dm, P))
    if F.get('planta'):          # y el cuerpo baja o sube lo que quede entre la suela y el césped
        k = [i for i in range(n) if AP['l'][i] or AP['r'][i]]; g = gaussian_filter1d(np.interp(np.arange(n), k, [min(suela(*fr[i], s) for s in 'lr' if AP[s][i]) for i in k]), 4, mode='nearest')
        for (_, P), z in zip(fr, g):
            for b in P: P[b] = P[b] - Vector((0, 0, float(z)))
    base = float(np.median([suela(*fr[i], s) for s in 'lr' for i in np.where(AP[s])[0]])); punta = np.array(fr[int(np.abs(tau).argmin())][1]['ball_r']); org = Vector((punta[0] - MC[0], punta[1] + MC[1], base)) if not F.get('centro') else Vector((*fr[0][1]['pelvis'][:2], base)); PB = {s: np.array([f[1][f'ball_{s}'][:] for f in fr]) for s in 'lr'}; COR = {}
    for s in 'lr':          # cada apoyo se queda en un solo sitio
        co, w, i = np.zeros((n, 3)), np.zeros(n), 0
        while i < n:
            if not AP[s][i]: i += 1; continue
            j = i
            while j < n - 1 and AP[s][j + 1]: j += 1
            if j - i >= 3:
                m = np.median(PB[s][i:j + 1], axis=0)
                for k in range(max(0, i - 7), min(n - 1, j + 7) + 1):
                    u = 1 if i <= k <= j else 1 - (i - k if k < i else k - j) / 8; u = u * u * (3 - 2 * u) * (0 if s == 'r' and abs(tau[k]) < .10 else 1)
                    if u > w[k]: w[k] = u; co[k] = (m - PB[s][min(max(k, i), j)]) * u * np.array([1, 1, 0])
            i = j + 1
        COR[s] = co
    for i, (Dm, P) in enumerate(fr):
        for b in P: P[b] = P[b] - org
        P['Root'] = P0['Root'].copy()
        for s in 'lr':
          tb, cb, fb, bb = (f'{q}_{s}' for q in ('thigh', 'calf', 'foot', 'ball')); T = P[fb] + vec(COR[s][i]); bajo = suela(Dm, P, s)
          if s == 'r' and F.get('alza'): z, x, y = (float(np.interp(tau[i], F['alza'][0], q)) for q in F['alza'][1:]); T.z += z; T.x -= x; T.y += y; bajo += z
          if bajo < 0 or AP[s][i] and bajo < .03: T.z -= bajo
          fuera = 0          # la rodilla de apoyo mira al frente y no se mete en el camino de la otra
          if s == 'l' and F.get('apoyo'):          # llega en el aire, pisa plano y quieto durante el golpe y sale hacia el paso siguiente
              ax_, ay_, gi, *cu = F['apoyo']; w = float(np.interp(tau[i], cu[0] if cu else [-.32, -.12, .16, .38], [0, 1, 1, 0])); w = w * w * (3 - 2 * w); fuera = w; pl = Matrix.Rotation(math.radians(gi), 3, 'Z'); Dm[fb] = Dm[fb].to_quaternion().slerp(pl.to_quaternion(), w).to_matrix(); T = T.lerp(Vector((ax_, -ay_, P0[bb].z)) - pl @ (P0[bb] - P0[fb]), w) + Vector((0, 0, .05 * 4 * w * (1 - w)))
          for _ in (0, 1):          # la segunda vuelta corrige lo que el tope del tobillo baja la punta
            la, lc = (P0[cb] - P0[tb]).length, (P0[fb] - P0[cb]).length; d = T - P[tb]; L = min(d.length, (la + lc) * .997); d.normalize(); k0 = P[cb] - P[tb]; k0 -= d * k0.dot(d); po = k0 if k0.length > .02 else Dm['pelvis'] @ Vector((0, -1, 0)); po = po.normalized().lerp(Vector((.25, -1, 0)).normalized(), fuera); po = (po - d * po.dot(d)).normalized(); ca = (la * la + L * L - lc * lc) / (2 * la * L); kj = P[tb] + d * (la * ca) + po * (la * math.sqrt(max(0, 1 - ca * ca))); fj = P[tb] + d * L
            for b, h, v in ((tb, cb, kj - P[tb]), (cb, fb, fj - kj)): Dm[b] = (Dm[b] @ (P0[h] - P0[b])).rotation_difference(v).to_matrix() @ Dm[b]
            P[cb], P[fb] = kj, fj; bisagra(Dm, P, tb, cb, fb, Vector((0, -1, 0))); Dm[fb] = tobillo(Dm[cb], Dm[fb], 1 if s == 'l' else -1); P[bb] = fj + Dm[fb] @ (P0[bb] - P0[fb]); pit = math.degrees(-math.asin(max(-1, min(1, (Dm[fb] @ Vector((0, -1, 0))).z)))); Dm[bb] = Dm[fb] @ rot(-min(48, max(0, pit)) * float(np.clip((.10 - P[bb].z) / .06, 0, 1)), 0, 0)
            bajo = suela(Dm, P, s)
            if bajo > -.002: break
            T = fj - Vector((0, 0, bajo))
          if True:
            hb, lb = f'hand_{s}', f'lowerarm_{s}'; bisagra(Dm, P, f'upperarm_{s}', lb, hb, REST[s]['pole']); Dm[hb], _ = muneca(Dm[lb], Dm[lb].to_quaternion().slerp(Dm[hb].to_quaternion(), .5).to_matrix(), s); r = REST[s]; ax = r['fd'].cross(r['pn']).normalized()
            for fi in ('index', 'middle', 'ring', 'pinky'):
                acc = 0
                for k in (1, 2, 3): acc += .34 * (58, 70, 45)[k - 1] - (10, 9, 6)[k - 1] * .5; Dm[f'{fi}_0{k}_{s}'] = Dm[hb] @ Matrix.Rotation(math.radians(acc), 3, ax)
            for k in (1, 2, 3): Dm[f'thumb_0{k}_{s}'] = Dm[hb]
    return fr

# ---------- pose local: {hueso: cuaternión} y lugar de la pelvis ----------
def local(Dm, P):
    q = {}
    for b in ORDER: a = PAR[b]; w = Dm[b] @ R0[b]; q[b] = (R0[b].transposed() @ (R0[a] @ (Dm[a] @ R0[a]).transposed() @ w if a else w)).to_quaternion()
    a = PAR['pelvis']; return q, R0['pelvis'].transposed() @ (Dm[a].transposed() @ (P['pelvis'] - P[a]) - (P0['pelvis'] - P0[a]))
def mezcla(A, B, u): return {b: A[0][b].slerp(B[0][b], u) for b in ORDER}, A[1].lerp(B[1], u)
def escribe(name, L, **meta):
    act = bpy.data.actions.new(name); rig.animation_data_create(); rig.animation_data.action = act; prev = {}
    for i, (q, p) in enumerate(L):
        for b in ORDER:
            pb = rig.pose.bones[b]; pb.rotation_mode = 'QUATERNION'; v = q[b].copy()
            if b in prev and prev[b].dot(v) < 0: v.negate()
            prev[b] = v; pb.rotation_quaternion = v; pb.keyframe_insert('rotation_quaternion', frame=i)
        rig.pose.bones['Root'].location = (0, 0, 0); rig.pose.bones['Root'].keyframe_insert('location', frame=i); rig.pose.bones['pelvis'].location = p; rig.pose.bones['pelvis'].keyframe_insert('location', frame=i)
    act.use_fake_user = True; tr = rig.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act); tr.mute = True; rig.animation_data.action = None; HECHOS[name] = dict(dur=round((len(L) - 1) / 60, 4), loop=False, fps=60, **meta)

# ---------- las variantes del remate de siempre (tiros.blend): lo que cada una le suma al gesto ----------
def viejas():
    with bpy.data.libraries.load(os.path.join(AQUI, 'blend', 'tiros.blend')) as (de, a): a.actions = [n for n in de.actions if n.startswith('tiro_suelo')]
    O = {}
    for act in a.actions:
        rig.animation_data_create(); rig.animation_data.action = act
        if act.slots: rig.animation_data.action_slot = act.slots[0]
        L = []
        for i in range(int(round(act.frame_range[1])) + 1): bpy.context.scene.frame_set(i); L.append(({b: rig.pose.bones[b].rotation_quaternion.copy() for b in ORDER}, rig.pose.bones['pelvis'].location.copy()))
        O[act.name] = L
    rig.animation_data.action = None; return O
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
VIEJAS = viejas(); print({k: len(v) for k, v in VIEJAS.items()})

def topa(pose):
    """la suma de una variante puede pasarse: la rodilla no dobla al revés y el tobillo se queda en su recorrido"""
    q, p = pose; q = dict(q)
    for s, sg in (('l', 1), ('r', -1)):
        c, f = f'calf_{s}', f'foot_{s}'; rel = lambda b: R0[b] @ q[b].to_matrix() @ R0[b].transposed(); pon = lambda b, D: q.__setitem__(b, (R0[b].transposed() @ D @ R0[b]).to_quaternion())
        D = rel(c); d1, d2 = (P0[c] - P0[f'thigh_{s}']).normalized(), (P0[f] - P0[c]).normalized(); po = Vector((0, -1, 0)); po = (po - d1 * po.dot(d1)).normalized(); v = D @ d2; a = math.atan2(-v.dot(po), v.dot(d1))
        if a < math.radians(2): pon(c, Matrix.Rotation(-(math.radians(2) - a), 3, d1.cross(po)) @ D)
        pon(f, tobillo(Matrix.Identity(3), rel(f), sg))
    return q, p

def baja_de(pose):
    """altura de la suela más baja de una pose local"""
    q, p = pose; D, X = {'Root': Matrix.Identity(3)}, {'Root': P0['Root'].copy()}
    for b in ORDER:
        a = PAR[b]
        if not a: D[b] = Matrix.Identity(3); X[b] = P0[b].copy(); continue
        D[b] = D[a] @ R0[b] @ q[b].to_matrix() @ R0[b].transposed(); X[b] = X[a] + D[a] @ (P0[b] - P0[a]) + (R0[b] @ p if b == 'pelvis' else Vector())
    return min(suela(D, X, s) for s in 'lr')

# ---------- poner el balón en el césped y retroceder ----------
_bake = bake; bake = lambda name, *a, **k: META.setdefault(name, {}); exec(open(os.path.join(AQUI, 'poses.py'), encoding='utf8').read()); bake = _bake
def retrocede(meta):
    """claves del gesto de siempre hasta que se levanta y, desde ahí, cuatro pasos hasta la pose de espera `meta` = (rotación, posición)"""
    # `ro`: yendo hacia la derecha las piernas se cruzan; cada pie rodea al que está apoyado en vez de atravesarlo
    Dm, P = meta; pie = lambda s: np.array([P[f'foot_{s}'].x, -P[f'foot_{s}'].y]); giro = lambda s: math.degrees(math.atan2((Dm[f'foot_{s}'] @ Vector((0, -1, 0))).x, -(Dm[f'foot_{s}'] @ Vector((0, -1, 0))).y)); hc = (P0['thigh_l'] + P0['thigh_r']) / 2; c = (P['thigh_l'] + P['thigh_r']) / 2; C = np.array([c.x, -c.y])
    yaw = math.degrees(math.atan2((Dm['pelvis'] @ Vector((0, -1, 0))).x, -(Dm['pelvis'] @ Vector((0, -1, 0))).y)); L0, D0 = np.array([.18, -.02]), np.array([-.13, -.52]); L1, D1 = pie('l'), pie('r'); a, b = L0 + (L1 - L0) * .52, D0 + (D1 - D0) * .55; ro = L1 - L0; ro = np.array([-ro[1], ro[0]]) / np.linalg.norm(ro) * (.24 if L1[0] < D0[0] else 0); z = lambda v, h=.078: (float(v[0]), float(v[1]), h); med = lambda u, v, h=.17: z((u + v) / 2, h); cuerpo = lambda u, h: z(np.array([.04, -.22]) + (C - np.array([.04, -.22])) * u, h); g = lambda u: (13, 0, yaw * u)
    br = dict(hl=(.36, .20, -.32), hr=(-.36, .22, -.32), fl=(.05, .75, -.4), fr=(-.05, .75, -.4), pl=(-.6, .3, -.7), pr2=(.6, .3, -.7), cl=.3, cr=.3)
    K = [k for k in _suelo(lambda u, v: v) if k[0] < .47] + [
        (.50, dict(pel=(.04, -.24, .78), pr=(22, 0, 0), sp=(22, 0, 0), nk=(-4, 0, 0), flw=z(L0, .10), far=(20, 8), frw=z(D0), fbr=(0, -14), **br)),
        (.60, dict(pel=cuerpo(.18, .85), pr=g(.2), sp=(15, 0, 0), nk=(2, 0, 0), flw=med(L0 + ro, a + ro), far=(22, 8))),
        (.70, dict(pel=cuerpo(.36, .87), pr=g(.4), flw=z(a), far=(0, 10), frw=z(D0, .10), fbr=(24, -12), hl=(.37, .26, -.30), hr=(-.37, .14, -.32))),
        (.80, dict(pel=cuerpo(.54, .87), pr=g(.6), frw=med(D0 - ro, b - ro), fbr=(20, -8))),
        (.90, dict(pel=cuerpo(.70, .87), pr=g(.8), frw=z(b), fbr=(0, giro('r') * .6), flw=z(a, .10), far=(24, giro('l') * .6), hl=(.37, .12, -.32), hr=(-.37, .26, -.30))),
        (.99, dict(pel=cuerpo(.84, .875), pr=g(.9), flw=med(a + ro, L1 + ro), far=(18, giro('l')))),
        (1.08, dict(pel=cuerpo(.94, .88), pr=g(1), flw=z(L1), far=(0, giro('l')), frw=z(b, .10), fbr=(22, giro('r')))),
        (1.17, dict(pel=cuerpo(.99, c.z), frw=med(b, D1, .15), fbr=(16, giro('r')))),
        (1.25, dict(pel=cuerpo(1, c.z), frw=z(D1, float(P['foot_r'].z)), fbr=(4, giro('r')))), (CARGA, {})]
    cur, T, V = dict(STAND), [], []
    for t, d in K: cur = {**cur, **d}; T.append(t); V.append(np.concatenate([np.atleast_1d(np.array(cur[q], float)) for q in KEYS]))
    f = PchipInterpolator(T, np.array(V)); ANTES.clear(); S = []
    for i in range(int(round(CARGA * 60)) + 1):
        v, p, o = f(i / 60), {}, 0
        for q in KEYS: m = np.size(STAND[q]); p[q] = v[o] if m == 1 else tuple(v[o:o + m]); o += m
        S.append(local(*solve(p)))
    return S

def mundo(pose):
    """lo contrario de `local`"""
    q, p = pose; D, X = {'Root': Matrix.Identity(3)}, {'Root': P0['Root'].copy()}
    for b in ORDER:
        a = PAR[b]
        if not a: D[b] = Matrix.Identity(3); X[b] = P0[b].copy(); continue
        D[b] = D[a] @ R0[b] @ q[b].to_matrix() @ R0[b].transposed(); X[b] = X[a] + D[a] @ (P0[b] - P0[a]) + (R0[b] @ p if b == 'pelvis' else Vector())
    return D, X
def compas(F):
    """de segundos de juego a segundos de la grabación, los dos contados desde el golpe, y al revés"""
    a, b, c = F.get('viva', (1, 1, 1)); x = np.linspace(-4, 3, 7001); v = PchipInterpolator([-4, -.55, -.20, .06, .40, 3], [a, a, b, b, c, c])(x); y = np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2 * np.diff(x))]); y -= np.interp(0, x, y)
    return (lambda t: np.interp(t, x, y)), (lambda t: float(np.interp(t, y, x)))
ESPEJADAS = {}
def vieja(n, zurda):
    if not zurda: return VIEJAS[n]
    if n not in ESPEJADAS: ESPEJADAS[n] = [local(*espejo(*mundo(p))) for p in VIEJAS[n]]
    return ESPEJADAS[n]

for fam, F in FAMILIAS.items():
    R, Ri = compas(F); F = dict(F, espera=-Ri(-F['espera']), penal=-Ri(-F['penal'])); fin = F.get('sigue', FIN); Z = F.get('zurda'); pie = dict(pie='l') if Z else {}; HECHOS = {}; rig.animation_data_create()
    for tr in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(tr)
    # de la espera al golpe: arranca parado, los primeros pasos van más ligeros y la zancada final a su velocidad
    u = np.arange(int(round((CONTACTO - CARGA + fin) * 60)) + 1) / 60; lleg = CONTACTO - CARGA; g = PchipInterpolator([0, .06, lleg - F['tramo'], lleg, lleg + fin], [-F['espera'], -F['espera'] + .035, -F['tramo'], 0, fin]); tau = R(np.where(u > lleg - F['tramo'], u - lleg, g(u)))
    fuerte = captura(F, tau); espera = local(*fuerte[0]); ini = retrocede(fuerte[0]); k0 = int(round((CARGA - .20) * 60))
    for i in range(k0, len(ini)): x = (i - k0) / (len(ini) - 1 - k0); ini[i] = mezcla(ini[i], espera, x * x * (3 - 2 * x))
    f_ = ini + [local(*q) for q in fuerte[1:]]; s_ = ini + [local(*q) for q in captura(F, tau, .45)[1:]]; tiempos = dict(carga=CARGA, suelta=.34, contacto=CONTACTO, **pie); escribe(fam, s_, **tiempos); escribe(fam + '_f', f_, **tiempos)
    for v in ('abajo', 'arriba', 'int', 'ext'):          # la diferencia de la variante antigua, con el golpe en el mismo instante
        A, B, L, PES = vieja('tiro_suelo_f', Z), vieja('tiro_suelo_' + ({'int': 'ext', 'ext': 'int'}.get(v, v) if Z else v), Z), [], []; k = int(round(CARGA * 60)); suma = lambda q, p, a, b, w: topa(({h: q[h] @ Quaternion().slerp(a[0][h].inverted() @ b[0][h], w) for h in ORDER}, p + (b[1] - a[1]) * w))
        for i in range(k, len(f_)):
            t = i / 60 - CONTACTO; j = int(np.clip(round((1.42 + t - .90) * 60), 0, len(B) - 1)); a, b = A[j + 54], B[j]; w = float(np.clip((t + .5) / .2, 0, 1)); q, p = f_[i]; piso = min(-.012, baja_de(f_[i]) - .004); L.append((q, p, a, b))
            while w > 0 and baja_de(suma(q, p, a, b, w)) < piso: w = max(0, w - .08)          # donde la suma metería la bota en el césped, se suma menos
            PES.append(w)
        PES = gaussian_filter1d(minimum_filter1d(np.array(PES), 7), 1.5); L = [suma(*x, float(w)) for x, w in zip(L, PES)]; print(fam, v, 'peso al golpear', round(float(PES[int(round((CONTACTO - CARGA) * 60))]), 2), 'mínimo', round(float(PES[30:].min()), 2))
        escribe(f'{fam}_{v}', L, de=fam, desde=CARGA, **pie)
    tau = np.arange(int(round((PEN + fin) * 60)) + 1) / 60 - PEN; esc = np.clip(tau, -F['penal'], None) if F['penal'] <= PEN else PchipInterpolator([-PEN, -F['tramo'], 0, fin], [-F['penal'], -F['tramo'], 0, fin])(tau);          # una carrera más larga que el hueco: los primeros pasos van más ligeros
    escribe(fam + '_penal', [local(*q) for q in captura(F, R(esc))], carga=.05, contacto=PEN, base=fam, **pie)
    d, a = F['sale']; json.dump(HECHOS, open(os.path.join(MODELOS, d, a + '.json'), 'w'), indent=1); ocultos = [o for o in bpy.data.objects if o.type == 'MESH']
    for ob in ocultos: bpy.data.objects.remove(ob)
    bpy.context.scene.render.fps = 60; bpy.ops.export_scene.gltf(filepath=os.path.join(MODELOS, d, a + '.glb'), export_format='GLB', export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_skins=True); print(fam, HECHOS)
