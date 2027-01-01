"""Celebraciones de la tienda a partir de la animación que trajo el dueño del juego (blender/captura/festejos.json, ver ORIGEN.md).
   python 10_celebraciones_kinemiq.py   -> assets/tienda/modelos/celebraciones_kinemiq.glb y .json; después, 05_comprimir.py --archivo con el .glb
   Las dos vienen en la misma grabación: `desde` y `hasta` dicen qué segundos usa cada una. `quieta`: segundos en que se reparte lo que avanza, para que festeje en el sitio.
   KinemIQ no distingue los dedos ni a qué distancia de la cara quedan las manos: en `fest_silencio` el índice se lleva a los labios y la otra mano a la oreja."""
import os
AQUI = os.path.dirname(os.path.abspath(__file__)); SOLO_LEE = True; exec(open(os.path.join(AQUI, '08_patadas_kinemiq.py'), encoding='utf8').read())
LEJOS = 20.          # `captura` cuenta el tiempo desde un golpe, que aquí no hay: se le da uno que nunca llega
FESTEJOS = {
    'fest_baile': dict(desde=.35, hasta=4.62, quieta=(0, 4.7)),
    'fest_silencio': dict(desde=5.02, hasta=7.72, quieta=(5.02, 5.95), cara=(.22, .62)),
}
_lee = lee; TRAMO = None
def lee(f, fps=120):
    ix, G, X, dt = _lee(f, fps); t = np.arange(len(X) - 1) * dt; c = X[1:, ix['Hips']]; a, b = TRAMO; pa, pb = (np.array([np.interp(s, t, c[:, k]) for k in (0, 1)]) for s in (a, b)); d = np.interp(t, [a, b], [0, 1])[:, None] * (pb - pa)
    X = X.copy(); X[1:, :, :2] -= d[:, None]; return ix, G, X, dt

suave = lambda x: (lambda w: w * w * (3 - 2 * w))(float(np.clip(x, 0, 1)))
def dedos(Dm, s, curva, pulgar):
    """curva: cuánto se cierra cada dedo, de 0 (recto) a 1 (puño)"""
    r = REST[s]; ax = r['fd'].cross(r['pn']).normalized(); H = Dm[f'hand_{s}']; o = {}
    for fi, c in curva.items():
        a = 0
        for k in (1, 2, 3): a += c * (58, 70, 45)[k - 1] - (10, 9, 6)[k - 1]; o[f'{fi}_0{k}_{s}'] = H @ Matrix.Rotation(math.radians(a), 3, ax)
    for k in (1, 2, 3): o[f'thumb_0{k}_{s}'] = H @ Matrix.Rotation(math.radians(pulgar * 14 * k), 3, (r['fd'] * .8 + ax * .3).normalized() * (1 if s == 'l' else -1))
    return o
def lleva(Dm, P, s, w, punto, hueso, fd, pn, codo, curva, pulgar):
    """acerca la mano, con peso w, a la postura en que `hueso` toca `punto`. Todo en ejes de la cabeza (x izquierda, adelante, arriba)"""
    C = Dm['head']; ub, lb, hb = f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}'; r = REST[s]; antes = {b: Dm[b].copy() for b in ORDER if b[-2:] == '_' + s and b.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb')}; h0 = Dm[hb].copy()
    H1 = C @ frame(W(fd), W(pn)) @ frame(r['fd'], r['pn']).transposed(); meta = P['head'] + C @ W(punto); la, lc = (P0[lb] - P0[ub]).length, (P0[hb] - P0[lb]).length; mano, origen = H1, P[hb].copy(); codo0 = P[lb] - P[ub]
    for _ in range(4):          # la muñeca tiene tope: si no llega al giro pedido, la mano se recoloca para que el dedo siga en su punto
        D2 = {**Dm, hb: mano}; D2.update(dedos(D2, s, curva, pulgar)); p = Vector()
        if hueso != hb:
            cad = [hb] + [f'{hueso}_0{k}_{s}' for k in (1, 2, 3)]
            for a, b in zip(cad, cad[1:]): p = p + D2[a] @ (P0[b] - P0[a])
        fin = meta - p; T = origen.lerp(fin, w); d = T - P[ub]; L = min(d.length, (la + lc) * .985); d.normalize(); po = codo0.normalized().lerp((C @ W(codo)).normalized(), w); po = (po - d * po.dot(d)).normalized(); ca = (la * la + L * L - lc * lc) / (2 * la * L); E_ = P[ub] + d * (la * ca) + po * (la * math.sqrt(max(0, 1 - ca * ca))); F_ = P[ub] + d * L
        Da, Db = aim(P0[lb] - P0[ub], r['pole'], E_ - P[ub], po), aim(P0[hb] - P0[lb], r['pole'], F_ - E_, po); mano, tw = muneca(Db, H1, s)
    Dm[ub] = Dm[ub].to_quaternion().slerp(Da.to_quaternion(), w).to_matrix() if w < 1 else Da; Dm[ub] = (Dm[ub] @ (P0[lb] - P0[ub])).rotation_difference(E_ - P[ub]).to_matrix() @ Dm[ub]; Dm[lb] = Dm[lb].to_quaternion().slerp(Db.to_quaternion(), w).to_matrix(); Dm[lb] = (Dm[lb] @ (P0[hb] - P0[lb])).rotation_difference(F_ - E_).to_matrix() @ Dm[lb]
    P[lb], P[hb] = E_, F_; Dm[hb] = h0.to_quaternion().slerp(mano.to_quaternion(), w).to_matrix(); nuevos = dedos({**Dm, hb: mano}, s, curva, pulgar)
    for b in antes: Dm[b] = Dm[hb] @ (h0.transposed() @ antes[b]).to_quaternion().slerp((mano.transposed() @ nuevos[b]).to_quaternion(), w).to_matrix()
    return [round(math.degrees(v)) for v in tw]

LABIOS = (0, .150, -.040); OREJA = (.128, .035, -.055)
HECHOS = {}; rig.animation_data_create()
for tr in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(tr)
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
for n, F in FESTEJOS.items():
    TRAMO = F['quieta']; u = np.arange(int(round((F['hasta'] - F['desde']) * 60)) + 1) / 60; FR = captura(dict(f='festejos.json', golpe=LEJOS, centro=True, planta=True), u + F['desde'] - LEJOS)
    if 'cara' in F:
        a, b = F['cara']
        for t, (Dm, P) in zip(u, FR):
            w = suave((t - a) / (b - a)); v = suave((t - a - .05) / (b - a))
            tw = lleva(Dm, P, 'r', w, LABIOS, 'index', (.10, -.06, 1), (.75, -.65, 0), (-.55, .10, -.85), dict(index=.10, middle=.95, ring=1., pinky=1.), 1.6), lleva(Dm, P, 'l', v, OREJA, 'hand_l', (-.10, -.22, 1), (-.75, .65, .05), (.85, -.15, -.85), dict(index=.28, middle=.30, ring=.32, pinky=.34), .3)
        print('muñecas', tw)
    escribe(n, [local(*q) for q in FR])
json.dump(HECHOS, open(os.path.join(MODELOS, 'tienda/modelos', 'celebraciones_kinemiq.json'), 'w'), indent=1)
for ob in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(ob)
bpy.context.scene.render.fps = 60; bpy.ops.export_scene.gltf(filepath=os.path.join(MODELOS, 'tienda/modelos', 'celebraciones_kinemiq.glb'), export_format='GLB', export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_skins=True); print(HECHOS)
