"""Volea de lado, a partir de la animación que trajo el dueño del juego (blender/captura/volea.json, ver ORIGEN.md).
   python 09_volea.py   -> assets/models/volea.glb y volea.json, con un clip: `volea_lado`
   Hasta `suelta` las palmas sujetan el balón, que en la grabación no se ve; en `contacto` el empeine le pega a media altura, a la derecha del cuerpo."""
import os
AQUI = os.path.dirname(os.path.abspath(__file__)); SOLO_LEE = True; exec(open(os.path.join(AQUI, '08_patadas_kinemiq.py'), encoding='utf8').read())
_bake = bake; bake = lambda name, *a, **k: META.setdefault(name, {}); exec(open(os.path.join(AQUI, 'poses.py'), encoding='utf8').read()); bake = _bake
GOLPE = 1.59          # segundo de la grabación en que el pie llega al balón
# del reloj del clip al de la grabación: el armado va más ligero y desde que apoya el pie va a su velocidad
RELOJ = [(0, .45), (.20, .67), (.61, 1.25), (.95, GOLPE), (1.70, 2.34)]; CARGA_V, SUELTA, TOCA, DUR = .20, .39, .95, 1.70

u = np.arange(int(round(DUR * 60)) + 1) / 60; tau = np.interp(u, *zip(*RELOJ)); tau = gaussian_filter1d(np.r_[np.full(12, tau[0]), tau, tau[-1] + np.arange(1, 13) / 60], 2)[12:-12]; tau += GOLPE - np.interp(TOCA, u, tau)
FR = captura(dict(f='volea.json', golpe=GOLPE, centro=True), tau - GOLPE)

# ---------- el balón entre las manos: las de siempre, llevadas al sitio y a la dirección en que las tiene la grabación ----------
D0, X0_ = solve({**STAND, **_hold}); medio = lambda P, a: (P[a + '_l'] + P[a + '_r']) / 2; dedos = lambda P: sum((((P[f'hand_{s}'] - P[f'lowerarm_{s}']).normalized()) for s in 'lr'), Vector()); eje = lambda P: P['hand_l'] - P['hand_r']
BOLA = sum((X0_[f'hand_{s}'] + D0[f'hand_{s}'] @ (REST[s]['fd'] * .088 + REST[s]['pn'] * .026) for s in 'lr'), Vector()) / 2
print('manos', eje(X0_).length, 'grabadas', eje(FR[0][1]).length)
for i, (Dm, P) in enumerate(FR):
    w = float(np.clip((SUELTA + .10 - u[i]) / .10, 0, 1)); w = w * w * (3 - 2 * w)
    if w <= 0: break
    g = frame(eje(P), dedos(P)) @ frame(eje(X0_), dedos(X0_)).transposed(); c = medio(P, 'hand') + g @ (BOLA - medio(X0_, 'hand'))
    for s in 'lr':
        ub, lb, hb = f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}'; H = P[hb].lerp(c + g @ (X0_[hb] - BOLA), w); la, lc = (P0[lb] - P0[ub]).length, (P0[hb] - P0[lb]).length; d = H - P[ub]; L = min(d.length, (la + lc) * .985); d.normalize(); po = P[lb] - P[ub]; po = (po - d * po.dot(d)).normalized(); ca = (la * la + L * L - lc * lc) / (2 * la * L)
        antes = Dm[hb]; P[lb] = P[ub] + d * (la * ca) + po * (la * math.sqrt(max(0, 1 - ca * ca))); P[hb] = P[ub] + d * L; Dm[ub] = (Dm[ub] @ (P0[lb] - P0[ub])).rotation_difference(P[lb] - P[ub]).to_matrix() @ Dm[ub]; Dm[lb] = (Dm[lb] @ (P0[hb] - P0[lb])).rotation_difference(P[hb] - P[lb]).to_matrix() @ Dm[lb]; bisagra(Dm, P, ub, lb, hb, REST[s]['pole'])
        Dm[hb], _ = muneca(Dm[lb], antes.to_quaternion().slerp((g @ D0[hb]).to_quaternion(), w).to_matrix(), s)
        for b in ORDER:
            if b[-2:] == '_' + s and b.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb'): Dm[b] = Dm[hb] @ (antes.transposed() @ Dm[b]).to_quaternion().slerp((D0[hb].transposed() @ D0[b]).to_quaternion(), w).to_matrix()

HECHOS = {}; rig.animation_data_create()
for tr in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(tr)
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
escribe('volea_lado', [local(*q) for q in FR], carga=CARGA_V, suelta=SUELTA, contacto=TOCA, base='volea'); json.dump(HECHOS, open(os.path.join(MODELOS, 'models', 'volea.json'), 'w'), indent=1)
for ob in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(ob)
bpy.context.scene.render.fps = 60; bpy.ops.export_scene.gltf(filepath=os.path.join(MODELOS, 'models', 'volea.glb'), export_format='GLB', export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_skins=True); print(HECHOS)
