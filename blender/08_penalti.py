"""Patada de los penaltis, a partir de la animación que trajo el dueño del juego (blender/captura/penalti.json, ver ORIGEN.md).
   python 08_penalti.py   -> assets/models/penalti.glb y penalti.json, con un solo clip: `penalti`
   Usa el mismo paso al esqueleto que 07_patadas.py: el golpe cae en el mismo instante y el pie en el mismo sitio que en las otras patadas."""
import sys, os, json
AQUI = os.path.dirname(os.path.abspath(__file__)); exec(open(os.path.join(AQUI, '07_patadas.py'), encoding='utf8').read().split('# ---------- las variantes del remate')[0])
NOMBRES = {j: b for b, j in HUESO.items()}; NOMBRES.update(LeftToeBase='ball_l', RightToeBase='ball_r', Head='Head'); SIGUE_TRAS = .80          # lo que dura el gesto después del golpe

def lee(f, fps=120):
    """lo mismo que devuelve el lector de BVH: el primer fotograma es la pose de reposo"""
    H = json.load(open(f)); ix = {h['n']: i for i, h in enumerate(H)}; fin = max(v[0][-1] for h in H for v in h['anim'].values()); t = np.arange(int(fin * fps) + 1) / fps; G, X = {}, {}
    def de(h):
        if h['n'] in G: return
        if h['p']: de(H[ix[h['p']]])
        r = h['anim'].get('rotation'); p = h['anim'].get('translation'); L = Slerp(r[0], RR.from_quat(r[1]))(np.clip(t, r[0][0], r[0][-1])).as_matrix() if r else np.tile(RR.from_quat(h['r']).as_matrix(), (len(t), 1, 1))
        T = np.stack([np.interp(t, p[0], np.array(p[1])[:, k]) for k in range(3)], 1) if p else np.tile(np.array(h['t'], float), (len(t), 1)); a = h['p']; G[h['n']] = G[a] @ L if a else L; X[h['n']] = X[a] + np.einsum('nij,nj->ni', G[a], T) if a else T
    for h in H: de(h)
    # la grabación empieza unos 9 cm por encima del suelo y baja al apoyar: se resta la altura del pie más bajo en cada momento
    hueso = lambda b: np.linalg.inv(np.array(H[ix[b]]['ibm']).reshape(4, 4).T)[1, 3]; piso = np.minimum(X['ball_l'][:, 1], X['ball_r'][:, 1]) - hueso('ball_l'); piso = gaussian_filter1d(minimum_filter1d(piso, int(.24 * fps) | 1, mode='nearest'), .05 * fps, mode='nearest')
    for b in X: X[b] = X[b] - np.stack([0 * piso, piso, 0 * piso], 1)
    M = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float); g, x = [], []
    for j, b in NOMBRES.items():
        r = np.linalg.inv(np.array(H[ix[b]]['ibm']).reshape(4, 4).T); g.append(np.concatenate([(r[:3, :3] / np.linalg.norm(r[:3, :3], axis=0))[None], G[b]])); x.append(np.concatenate([r[None, :3, 3], X[b]]))
    return {j: i for i, j in enumerate(NOMBRES)}, np.einsum('ij,ntjk,lk->ntil', M, np.stack(g, 1), M), np.einsum('ij,ntj->nti', M, np.stack(x, 1)), 1 / fps

if __name__ == '__main__':
    HECHOS = {}; tau = np.arange(int(round((PEN + SIGUE_TRAS) * 60)) + 1) / 60 - PEN; escribe('penalti', [local(*q) for q in captura(dict(f='penalti.json'), tau)], carga=.05, contacto=PEN, base='patada')
    json.dump(HECHOS, open(os.path.join(MODELOS, 'models', 'penalti.json'), 'w'), indent=1)
    for ob in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(ob)
    bpy.context.scene.render.fps = 60; bpy.ops.export_scene.gltf(filepath=os.path.join(MODELOS, 'models', 'penalti.glb'), export_format='GLB', export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_skins=True); print(HECHOS)
