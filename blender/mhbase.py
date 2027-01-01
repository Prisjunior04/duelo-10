"""Carga la malla anatómica CC0 (MakeHuman hm08), sus morfos, su rig y sus pesos."""
import json, gzip, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, 'base_cc0')
ALTURA = 1.88   # metros

def load_obj():
    V, VT, F, cur = [], [], {}, ''
    for l in open(os.path.join(D, 'base.obj')):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): cur = l[2:].strip()
        elif l.startswith('f '):
            t = [q.split('/') for q in l.split()[1:]]
            F.setdefault(cur, []).append(([int(a[0]) - 1 for a in t], [int(a[1]) - 1 for a in t]))
    return np.array(V), np.array(VT), F

def add_target(V, name, w):
    if not w: return
    for l in gzip.open(os.path.join(D, 'targets', name + '.target.gz'), 'rt'):
        if l[0] == '#' or not l.strip(): continue
        i, x, y, z = l.split()[:4]; V[int(i)] += np.array([float(x), float(y), float(z)]) * w

class Human:
    def __init__(s, african=0.0, muscle=0.45, extra=(), asian=0.0, edad=0.0):
        """edad: 0 joven, 1 anciano"""
        V, s.VT, s.F = load_obj()
        for raza, w in (('caucasian', 1 - african - asian), ('african', african), ('asian', asian)):
            add_target(V, raza + '-male-young', w * (1 - edad)); add_target(V, raza + '-male-old', w * edad)
        for k, w in (('averagemuscle', 1 - muscle), ('maxmuscle', muscle)):
            add_target(V, f'universal-male-young-{k}-averageweight', w)
            add_target(V, f'male-young-{k}-averageweight-maxheight', w * .35)
            add_target(V, f'male-young-{k}-averageweight-idealproportions', w * .55)
        for n, w in extra: add_target(V, n, w)
        body = np.unique([i for f, _ in s.F['body'] for i in f])
        lo, hi = V[body, 1].min(), V[body, 1].max(); k = ALTURA / (hi - lo)
        s.V = np.stack([V[:, 0] * k, -V[:, 2] * k, (V[:, 1] - lo) * k], 1)   # Blender: Z arriba, mira hacia -Y
        s.k = k
        s.cubes = {g[6:]: np.unique([i for f, _ in fs for i in f]) for g, fs in s.F.items() if g.startswith('joint-')}
        rig = json.load(open(os.path.join(D, 'rig.game_engine.json')))
        def pt(e):
            if e['strategy'] == 'CUBE': return s.V[s.cubes[e['cube_name'][6:]]].mean(0)
            if e['strategy'] == 'MEAN': return s.V[e['vertex_indices']].mean(0)
            return s.V[e['vertex_index']]
        s.bones = {b: dict(head=pt(e['head']), tail=pt(e['tail']), roll=e['roll'], parent=e['parent']) for b, e in rig.items()}
        w = json.load(open(os.path.join(D, 'weights.game_engine.json')))['weights']
        s.names = list(s.bones); s.W = np.zeros((len(V), len(s.names)), np.float32)
        for b, l in w.items():
            for i, x in l: s.W[i, s.names.index(b)] = x
        s.W /= np.maximum(s.W.sum(1, keepdims=True), 1e-6)
    def j(s, b, end='head'): return s.bones[b][end]
    def wsum(s, *prefix): return s.W[:, [i for i, n in enumerate(s.names) if n.startswith(prefix)]].sum(1)
