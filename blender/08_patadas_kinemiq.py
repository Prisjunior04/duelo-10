"""Patadas de la tienda a partir de las animaciones que trajo el dueño del juego (blender/captura/*.json, ver ORIGEN.md).
   python 08_patadas_kinemiq.py [patada_zurda ...]   -> assets/tienda/modelos: patada_salto.glb («Salto y remate»), patada_firme.glb («Paso firme»), patada_zurda.glb («Zurdazo»), patada_pausa.glb («Con pausa»), patada_latigo.glb («Latigazo») y patada_zancada.glb («Zurda a la carrera»)
   Usa el mismo paso al esqueleto que 07_patadas.py y da los mismos clips: sirven en el partido y en los penaltis, con el golpe en el mismo instante y el pie en el mismo sitio."""
import sys, os, json
SOLO = sys.argv[1:]; AQUI = os.path.dirname(os.path.abspath(__file__)); _A, _B = open(os.path.join(AQUI, '07_patadas.py'), encoding='utf8').read().split('# ---------- las variantes del remate'); exec(_A)
NOMBRES = {j: b for b, j in HUESO.items()}; NOMBRES.update(LeftToeBase='ball_l', RightToeBase='ball_r', Head='Head');

PISO = None; lee_bvh = lee; CMU = dict(FAMILIAS)
def lee(f, fps=120):
    """lo mismo que devuelve el lector de BVH: el primer fotograma es la pose de reposo"""
    H = json.load(open(f)); ix = {h['n']: i for i, h in enumerate(H)}; fin = max(v[0][-1] for h in H for v in h['anim'].values()); t = np.arange(int(fin * fps) + 1) / fps; G, X = {}, {}
    def de(h):
        if h['n'] in G: return
        if h['p']: de(H[ix[h['p']]])
        r = h['anim'].get('rotation'); p = h['anim'].get('translation'); L = Slerp(r[0], RR.from_quat(r[1]))(np.clip(t, r[0][0], r[0][-1])).as_matrix() if r else np.tile(RR.from_quat(h['r']).as_matrix(), (len(t), 1, 1))
        T = np.stack([np.interp(t, p[0], np.array(p[1])[:, k]) for k in range(3)], 1) if p else np.tile(np.array(h['t'], float), (len(t), 1)); a = h['p']; G[h['n']] = G[a] @ L if a else L; X[h['n']] = X[a] + np.einsum('nij,nj->ni', G[a], T) if a else T
    for h in H: de(h)
    # el suelo de la grabación sube o baja hasta 25 cm mientras avanza: se mide con el pie que está quieto y se resta
    alto = np.linalg.inv(np.array(H[ix['ball_l']]['ibm']).reshape(4, 4).T)[1, 3]; V = np.stack([np.linalg.norm(np.gradient(X[b], 1 / fps, axis=0), axis=1) for b in ('ball_l', 'ball_r')]); Y = np.where(V < .6, np.stack([X['ball_l'][:, 1], X['ball_r'][:, 1]]), 9).min(0); k = np.where(Y < 9)[0]; piso = gaussian_filter1d(np.interp(np.arange(len(t)), k, Y[k]), .05 * fps, mode='nearest') - alto
    if PISO: piso = gaussian_filter1d(np.interp(t, *zip(*PISO)), .05 * fps, mode='nearest') - alto
    for b in X: X[b] = X[b] - np.stack([0 * piso, piso, 0 * piso], 1)
    M = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float); g, x = [], []
    for j, b in NOMBRES.items():
        r = np.linalg.inv(np.array(H[ix[b]]['ibm']).reshape(4, 4).T); g.append(np.concatenate([(r[:3, :3] / np.linalg.norm(r[:3, :3], axis=0))[None], G[b]])); x.append(np.concatenate([r[None, :3, 3], X[b]]))
    G_, X_ = np.einsum('ij,ntjk,lk->ntil', M, np.stack(g, 1), M), np.einsum('ij,ntj->nti', M, np.stack(x, 1)); K = list(NOMBRES)
    if ZURDA: S = np.array([-1., 1, 1]); o = [K.index(j.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')) for j in K]; G_, X_ = G_[:, o] * S[:, None] * S, X_[:, o] * S
    return {j: i for i, j in enumerate(K)}, G_, X_, 1 / fps

# todo el paso al esqueleto está hecho para una pierna derecha: la grabación de un zurdo entra vista en un espejo y el resultado se vuelve a girar
# Cuando una grabación trae más de una patada, `parte` dice qué segundos son de esta. `piso`: (segundo, altura de la punta apoyada), a mano, cuando los dos pies se apoyan a alturas distintas y no se puede medir solo. `salta`: (desde, hasta) segundos en que la grabación se enreda: se pasa de una pose a la otra sin lo de en medio.
ZURDA = False; _captura, _entera = captura, lee; PARTE = ALZA = SALTA = None
def lee(f, fps=120):
    if f.endswith('.bvh'): return lee_bvh(f)
    ix, G, X, dt = _entera(f, fps)
    if SALTA:
        i, j = (int(round(s * fps)) + 1 for s in SALTA); w = np.linspace(0, 1, j - i + 1); w = w * w * (3 - 2 * w); X[i:j + 1] = X[i] + (X[j] - X[i]) * w[:, None, None]
        for k in range(G.shape[1]): G[i:j + 1, k] = Slerp([0, 1], RR.from_matrix(G[[i, j], k]))(w).as_matrix()
    if PARTE:
        a, b = (int(round(s * fps)) + 1 for s in PARTE[:2]); G, X = (np.concatenate([q[:1], q[a:b + 1]]) for q in (G, X))
        if ALZA: t = np.arange(len(X) - 1) * dt - PARTE[2]; z = np.interp(t, *ALZA[:2]); X[1:, ix['RightFoot'], 2] += z; X[1:, ix['RightToeBase'], 2] += z
    return ix, G, X, dt
def captura(F, tau, suave=0.):
    global ZURDA, PARTE, PISO, ALZA, SALTA
    PISO, ALZA, SALTA, PARTE = F.get('piso'), F.get('alza'), F.get('salta'), None
    if F.get('parte'): F = dict(F, golpe=F['golpe'] - F['parte'][0]); PARTE = (*F['parte'], F['golpe'])
    ZURDA = F.get('zurda', False); fr = _captura(F, tau, suave); fr = [espejo(*q) for q in fr] if ZURDA else fr; ZURDA = False; return fr

def une(A, B, w):
    """de la pose A a la B. Los pies van por su propio camino, de donde los tiene una a donde los tiene la otra, y las piernas los siguen: así no patinan ni se hunden"""
    if w <= 0: return A
    if w >= 1: return B
    Dm, P = mundo(mezcla(local(*A), local(*B), w))
    return piernas(Dm, P, A, B, w)
def piernas(Dm, P, A, B, w):
    for s in 'lr':
        tb, cb, fb, bb = (f'{q}_{s}' for q in ('thigh', 'calf', 'foot', 'ball')); T = A[1][fb].lerp(B[1][fb], w); Dm[fb] = A[0][fb].to_quaternion().slerp(B[0][fb].to_quaternion(), w).to_matrix(); Dm[bb] = A[0][bb].to_quaternion().slerp(B[0][bb].to_quaternion(), w).to_matrix()
        z = suela(Dm, {**P, fb: T}, s); T = T - Vector((0, 0, min(z, 0))); la, lc = (P0[cb] - P0[tb]).length, (P0[fb] - P0[cb]).length; d = T - P[tb]; L = min(d.length, (la + lc) * .997); d.normalize(); k = P[cb] - P[tb]; k -= d * k.dot(d); po = (k if k.length > .02 else Dm['pelvis'] @ Vector((0, -1, 0))); po = (po - d * po.dot(d)).normalized(); ca = (la * la + L * L - lc * lc) / (2 * la * L); kj = P[tb] + d * (la * ca) + po * (la * math.sqrt(max(0, 1 - ca * ca))); fj = P[tb] + d * L
        for b, h, v in ((tb, cb, kj - P[tb]), (cb, fb, fj - kj)): Dm[b] = (Dm[b] @ (P0[h] - P0[b])).rotation_difference(v).to_matrix() @ Dm[b]
        P[cb], P[fb] = kj, fj; bisagra(Dm, P, tb, cb, fb, Vector((0, -1, 0))); Dm[fb] = tobillo(Dm[cb], Dm[fb], 1 if s == 'l' else -1); P[bb] = fj + Dm[fb] @ (P0[bb] - P0[fb])
    return Dm, P
def sube(A, z): return piernas(dict(A[0]), {b: p + Vector((0, 0, z if b != 'Root' else 0)) for b, p in A[1].items()}, A, A, 0) if abs(z) > 1e-4 else A
# `alto`: (segundos, metros) lo que sube o baja la cadera sin mover los pies, para que no se agache y rebote al pegarle
PUNTAS = ('foot_l', 'foot_r')
def mueve_(f, cuerpo, pies=None):
    """traslada el cuerpo y, si se dice, cada pie por su cuenta; las piernas se ajustan solas"""
    D, P = f; T = {b: P[b] + (pies[b[-1]] if pies else cuerpo) for b in PUNTAS}; Q = {b: p + (cuerpo if b != 'Root' else 0 * cuerpo) for b, p in P.items()}; return piernas(dict(D), Q, (D, {**P, **T}), (D, {**P, **T}), 0) if pies else (dict(D), Q)
SUPERIOR = [b for b in ORDER if b.split('_')[0] not in ('Root', 'pelvis', 'thigh', 'calf', 'foot', 'ball')]
def corredor(f, w, echa=8., amplitud=48., dobla=88.):
    """brazos de velocista, con peso w: codos doblados y cada brazo adelante cuando lo está el pie contrario; el tronco se echa hacia delante"""
    if w <= 0: return f
    D, P = dict(f[0]), dict(f[1]); a = D['pelvis'] @ Vector((0, -1, 0)); a.z = 0; a.normalize(); iz = Vector((0, 0, 1)).cross(a); up = Vector((0, 0, 1)); q = Matrix.Rotation(math.radians(echa * w), 3, iz)
    for b in SUPERIOR: D[b] = q @ D[b]; P[b] = P[PAR[b]] + D[PAR[b]] @ (P0[b] - P0[PAR[b]])
    for s, o, sg in (('l', 'r', 1), ('r', 'l', -1)):
        x = float(np.tanh((P[f'foot_{o}'] - P['pelvis']).dot(a) / .42)); g = math.radians(amplitud * x - 8); h = g + math.radians(dobla + 12 * x); ub, lb, hb = f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}'; r = REST[s]; viejo = D[hb].copy()
        d = (a * math.sin(g) - up * math.cos(g) + iz * sg * .20).normalized(); e = (a * math.sin(h) - up * math.cos(h) - iz * sg * .16).normalized(); perp = lambda v: (e - v * e.dot(v)).normalized() * -1; U = aim(P0[lb] - P0[ub], r['pole'], d, perp(d)); k = d - e * d.dot(e); L = aim(P0[hb] - P0[lb], r['pole'], e, k.normalized())
        D[ub] = D[ub].to_quaternion().slerp(U.to_quaternion(), w).to_matrix(); D[lb] = D[lb].to_quaternion().slerp(L.to_quaternion(), w).to_matrix(); P[lb] = P[ub] + D[ub] @ (P0[lb] - P0[ub]); P[hb] = P[lb] + D[lb] @ (P0[hb] - P0[lb])
        D[hb] = viejo.to_quaternion().slerp(D[lb].to_quaternion(), w).to_matrix()
        for b in SUPERIOR:
            if b[-2:] == '_' + s and b.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb'): D[b] = D[hb] @ viejo.transposed() @ D[b]; P[b] = P[PAR[b]] + D[PAR[b]] @ (P0[b] - P0[PAR[b]])
    return D, P
onda = lambda u, a, b: (lambda w: w * w * (3 - 2 * w))(float(np.clip((u - a) / (b - a), 0, 1)))
from scipy.interpolate import CubicHermiteSpline
def esprinta(fr, u, suave, O, largo, adelanta, mezcla_):
    """Carrera para una grabación hecha de parado: llega corriendo con la patada O, las zancadas `largo` veces más largas, planta `adelanta` segundos antes y pasa a la grabación en `mezcla_`, frenando seguido y no de golpe. Desde ahí la grabación no se toca."""
    x = u + adelanta; toma = lambda x: _sola(O, compas(O)[0](x), suave); xy = lambda v: Vector((v.x, v.y, 0)); A = toma(x); c = int(np.abs(x).argmin()); pie = xy(fr[c][1]['ball_l']); d = pie - xy(A[c][1]['ball_l']); A = [mueve_(f, d) for f in A]
    e = xy(toma(np.array([-.9, -.8]))[0][1]['pelvis']) + d; e = (pie - e).normalized(); est = lambda p: e * ((xy(p) - pie).dot(e) * (largo - 1)); R = []
    for f, b, t, r in zip(A, fr, u, x):
        if t >= mezcla_[1]: R.append(b); continue
        P = f[1]; baja = Vector((0, 0, -.045 * onda(r, -1.25, -.8) * (1 - onda(r, -.25, -.05)))); f = mueve_(f, est(P['pelvis']) + baja, {s: est(P[f'ball_{s}']) for s in 'lr'}); f = corredor(f, .9 * onda(r, -1.3, -.95) * (1 - onda(r, -.30, -.04)), 9); R.append(une(f, b, onda(t, *mezcla_)))
    X = np.array([f[1]['pelvis'][:2] for f in R]); i, j = (int(np.abs(u - t).argmin()) for t in mezcla_)
    if i > 4 and j + 4 < len(u):
        H = CubicHermiteSpline([u[i], u[j]], [X[i], X[j]], [(X[i] - X[i - 4]) / (u[i] - u[i - 4]), (X[j + 4] - X[j]) / (u[j + 4] - u[j])])
        for k in range(i, j): d = H(u[k]) - X[k]; R[k] = mueve_(R[k], Vector((float(d[0]), float(d[1]), 0)), {'l': Vector(), 'r': Vector()})
    return R
# `carrera` y `remate`: (patada de la que se toman, desde, hasta[, segundos que se adelanta]) lo que a la grabación le falta antes o después del golpe. Los segundos son de juego y dicen cuándo se pasa de una a otra
_sola = captura
def captura(F, tau, suave=0.):
    fr = _sola(F, tau, suave)
    if not any(k in F for k in ('carrera', 'remate', 'alto', 'esprint')): return fr
    R = compas(F)[0]; x = np.linspace(-4, 3, 7001); u = np.interp(tau, R(x), x)
    for k in ('carrera', 'remate'):
        if k not in F: continue
        O, a, b, *antes = F[k]; otra = _sola(O, compas(O)[0](u + (antes[0] if antes else 0)), suave); w = np.clip((u - a) / (b - a), 0, 1); w = w * w * (3 - 2 * w)
        if k == 'carrera': m = int(np.abs(u - (a + b) / 2).argmin()); d = fr[m][1]['pelvis'] - otra[m][1]['pelvis']; d.z = 0; otra = [(D, {h: p + (d if h != 'Root' else 0 * d) for h, p in P.items()}) for D, P in otra]          # la carrera se corre entera para que el cuerpo llegue justo donde está al pegarle
        fr = [une(o, f, v) if k == 'carrera' else une(f, o, v) for o, f, v in zip(otra, fr, w)]
    if 'esprint' in F: fr = esprinta(fr, u, suave, *F['esprint'])
    if 'alto' in F: fr = [sube(f, float(z)) for f, z in zip(fr, PchipInterpolator(*F['alto'])(np.clip(u, F['alto'][0][0], F['alto'][0][-1])))]
    return fr

ZURDAZO = dict(f='zurda.json', zurda=True, giro=-20, apoyo=(.22, .62, 8), golpe=2.53, espera=1.05, tramo=.60, penal=1.75, sigue=.53, sale=('tienda/modelos', 'patada_zurda'))
FAMILIAS = {
    'patada_salto': dict(f='salto.json', golpe=3.965, espera=1.05, tramo=.60, penal=1.95, sigue=.55, viva=(1.15, 1.5, 1.1), sale=('tienda/modelos', 'patada_salto')),
    'patada_firme': dict(f='firme.json', espera=.80, tramo=.60, penal=2.0, sigue=.66, viva=(1.25, 2.0, 1.35), sale=('tienda/modelos', 'patada_firme')),
    'patada_zurda': ZURDAZO,
    'patada_pausa': dict(f='pausa.json', planta=True, golpe=5.80, espera=1.30, tramo=.60, penal=2.55, sigue=.72, viva=(1.45, 1.95, 1.4), sale=('tienda/modelos', 'patada_pausa')),
    'patada_latigo': dict(f='dobles.json', parte=(0, 2.9), salta=(.15, 1.20), piso=[(0, .215), (1, .19), (1.4, .25), (1.7, .22), (1.95, .245), (2.2, .27), (2.5, .36), (2.7, .375)], alza=([-.55, -.38, -.25, -.12, 0, .1, .35, .6], [0, .10, .27, .20, .08, 0, 0, 0], [0, .09, .14, .08, 0, .06, .05, 0], [0, 0, 0, 0, 0, 0, 0, 0]), giro=82, apoyo=(.18, .60, 6, [-9, -8, .30, .62]), golpe=1.645, esprint=(dict(CMU['patada'], giro=-10, viva=(1.35, 1., 1.)), 1.25, .12, (-.32, -.10)), alto=([-.35, -.18, -.05, .05, .15, .30, .50, .62], [0, .07, .06, .13, .04, -.03, -.07, -.09]), espera=1.10, tramo=.60, penal=1.87, sigue=.62, viva=(1., 1.5, 1.2), sale=('tienda/modelos', 'patada_latigo')),
    'patada_zancada': dict(f='dobles.json', parte=(3.3, 6.5), piso=[(5, .37), (5.42, .32), (5.67, .37), (5.85, .33), (6.1, .21)], zurda=True, apoyo=(.20, .62, 6, [-.30, -.12, .20, .42]), golpe=5.79, remate=(ZURDAZO, .02, .22), alto=([-.15, 0, .10, .25, .45, .53], [0, .04, .05, .01, -.05, -.07]), espera=1.35, tramo=.60, penal=1.75, sigue=.53, sale=('tienda/modelos', 'patada_zancada')),
}
if SOLO: FAMILIAS = {k: v for k, v in FAMILIAS.items() if k in SOLO}
if __name__ == '__main__' and not globals().get('SOLO_LEE'): exec('#' + _B)
