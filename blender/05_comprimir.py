"""Cuantiza los .glb (normales a 8 bits, colores y pesos a 8 bits, índices a 16 bits) para que carguen rápido en el celular.
   Se puede ejecutar varias veces.   python 05_comprimir.py [campo arco ...]"""
import json, struct, glob, os, sys
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'models')
T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; N = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
UNO = sys.argv[1] == '--archivo' and sys.argv[2] if len(sys.argv) > 2 else None          # --archivo RUTA: solo ese .glb, esté donde esté (tienda)
for f in [UNO] if UNO else sorted(glob.glob(os.path.join(D, '*.glb'))):
    if not UNO and len(sys.argv) > 1 and os.path.basename(f)[:-4] not in sys.argv[1:]: continue
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]; A = J['accessors']; use = {}
    if os.path.basename(f) == 'animaciones.glb' and os.path.exists(os.path.join(D, 'tiros.json')): t_ = json.load(open(os.path.join(D, 'tiros.json'))); J['animations'] = [a for a in J['animations'] if a['name'] not in t_]          # los tiros viven en tiros.glb
    for m in J.get('meshes', []):
        for p in m['primitives']:
            at = p['attributes']
            for k in [k for k in at if k.startswith('COLOR_') and k != 'COLOR_0']: del at[k]
            if J['materials'][p['material']]['name'] in ('banderin', 'cesped', 'metal', 'oro', 'marmol', 'pedestal', 'mastil', 'lampara'): at.pop('TEXCOORD_0', None)
            for k, i in at.items(): use[i] = k
            use[p['indices']] = 'IDX'
    for a in J.get('animations', []):
        for s in a['samplers']: use.setdefault(s['input'], 'T'); use.setdefault(s['output'], 'V')
    for s in J.get('skins', []): use[s['inverseBindMatrices']] = 'IBM'
    out, views, acc, new = bytearray(), [], [], {}
    for i, a in enumerate(A):
        if i not in use: continue
        v = J['bufferViews'][a['bufferView']]; t = T[a['componentType']]; c = N[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0); sz = np.dtype(t).itemsize * c
        d = np.frombuffer(B, t, a['count'] * c, o).reshape(-1, c) if st in (0, sz) else np.stack([np.frombuffer(B, t, c, o + k * st) for k in range(a['count'])]); k = use[i]; a = dict(a); st = 0
        if k == 'NORMAL' and t == np.float32: d = np.c_[np.round(np.clip(d, -1, 1) * 127), np.zeros(len(d))].astype(np.int8); a.update(componentType=5120, normalized=True); st = 4; [a.pop(q, None) for q in ('min', 'max')]
        elif (k == 'COLOR_0' or k.startswith('WEIGHTS')) and t in (np.float32, np.uint16):
            d = d.astype(np.float32) / (65535 if t == np.uint16 else 1)
            if k == 'COLOR_0' and c == 3: d = np.c_[d, np.ones(len(d))]; a['type'] = 'VEC4'
            q = np.round(np.clip(d, 0, 1) * 255)
            if k.startswith('W'): q[np.arange(len(q)), d.argmax(1)] += 255 - q.sum(1)
            d = q.astype(np.uint8); a.update(componentType=5121, normalized=True); [a.pop(q, None) for q in ('min', 'max')]
        elif k == 'IDX' and t == np.uint32 and d.max() < 65535: d = d.astype(np.uint16); a['componentType'] = 5123
        while len(out) % 4: out.append(0)
        r = d.tobytes(); vw = dict(buffer=0, byteOffset=len(out), byteLength=len(r)); vw.update(byteStride=st) if st else None; views.append(vw); out += r; a['bufferView'] = len(views) - 1; a.pop('byteOffset', None); new[i] = len(acc); acc.append(a)
    for m in J.get('meshes', []):
        for p in m['primitives']: p['attributes'] = {k: new[i] for k, i in p['attributes'].items()}; p['indices'] = new[p['indices']]
    for a in J.get('animations', []):
        for s in a['samplers']: s['input'], s['output'] = new[s['input']], new[s['output']]
    for s in J.get('skins', []): s['inverseBindMatrices'] = new[s['inverseBindMatrices']]
    J['accessors'], J['bufferViews'] = acc, views; J['extensionsUsed'] = sorted(set(J.get('extensionsUsed', [])) | {'KHR_mesh_quantization'}); J['extensionsRequired'] = ['KHR_mesh_quantization']
    while len(out) % 4: out.append(0)
    J['buffers'] = [dict(byteLength=len(out))]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + out); print(os.path.basename(f), len(b), '->', 28 + len(j) + len(out))
