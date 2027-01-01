"""Patadas de la tienda a partir de las animaciones que trajo el dueño del juego (blender/captura/*.json, ver ORIGEN.md).
   python 08_patadas_kinemiq.py [patada_zurda ...]   -> assets/tienda/modelos: patada_salto.glb («Salto y remate»), patada_firme.glb («Paso firme»), patada_zurda.glb («Zurdazo»), patada_pausa.glb («Con pausa»), patada_latigo.glb («Latigazo») y patada_zancada.glb («Zurda a la carrera»)
   Usa el mismo paso al esqueleto que 07_patadas.py y da los mismos clips: sirven en el partido y en los penaltis, con el golpe en el mismo instante y el pie en el mismo sitio."""
import sys, os, json
SOLO = sys.argv[1:]; AQUI = os.path.dirname(os.path.abspath(__file__)); _A, _B = open(os.path.join(AQUI, '07_patadas.py'), encoding='utf8').read().split('# ---------- las variantes del remate'); exec(_A)
NOMBRES = {j: b for b, j in HUESO.items()}; NOMBRES.update(LeftToeBase='ball_l', RightToeBase='ball_r', Head='Head');

PISO = None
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

FAMILIAS = {
    'patada_salto': dict(f='salto.json', golpe=3.965, espera=1.05, tramo=.60, penal=1.95, sigue=.55, viva=(1.15, 1.5, 1.1), sale=('tienda/modelos', 'patada_salto')),
    'patada_firme': dict(f='firme.json', espera=.80, tramo=.60, penal=2.0, sigue=.66, viva=(1.25, 2.0, 1.35), sale=('tienda/modelos', 'patada_firme')),
    'patada_zurda': dict(f='zurda.json', zurda=True, giro=-20, apoyo=(.22, .62, 8), golpe=2.53, espera=1.05, tramo=.60, penal=1.75, sigue=.53, sale=('tienda/modelos', 'patada_zurda')),
    'patada_pausa': dict(f='pausa.json', planta=True, golpe=5.80, espera=1.30, tramo=.60, penal=2.55, sigue=.72, viva=(1.45, 1.95, 1.4), sale=('tienda/modelos', 'patada_pausa')),
    'patada_latigo': dict(f='dobles.json', parte=(0, 2.9), salta=(.15, 1.20), piso=[(0, .215), (1, .19), (1.4, .25), (1.7, .22), (1.95, .245), (2.2, .27), (2.5, .36), (2.7, .375)], alza=([-9, -.55, -.38, -.25, -.12, 0, .1], [0, 0, .10, .27, .20, .08, 0], [0, 0, .09, .14, .08, 0, 0], [.13, .13, .10, 0, 0, 0, 0]), giro=82, apoyo=(.15, .60, 6, [-9, -8, .30, .62]), golpe=1.645, espera=1.30, tramo=.45, penal=1.62, sigue=.62, viva=(1., 1.5, 1.2), sale=('tienda/modelos', 'patada_latigo')),
    'patada_zancada': dict(f='dobles.json', parte=(3.3, 6.5), piso=[(5, .37), (5.42, .32), (5.67, .43), (5.85, .38), (6.1, .21)], zurda=True, apoyo=(.20, .62, 6, [-.30, -.12, .20, .42]), golpe=5.79, espera=1.35, tramo=.60, penal=1.75, sigue=.45, sale=('tienda/modelos', 'patada_zancada')),
}
if SOLO: FAMILIAS = {k: v for k, v in FAMILIAS.items() if k in SOLO}
if __name__ == '__main__' and not globals().get('SOLO_LEE'): exec('#' + _B)
