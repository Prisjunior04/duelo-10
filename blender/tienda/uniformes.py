"""Uniformes de la tienda: seis diseños sobre la camiseta del juego, con su mapa de material (hilo metálico, tela mate, tejido que alumbra).
   python blender/tienda/uniformes.py [magma cosmos real glaciar clasico voltio]"""
from comun import *
import importlib.util
from mathutils import Vector
from pinturas import kit_texture
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
_s = importlib.util.spec_from_file_location('equipo', os.path.join(AQUI, 'equipo.py')); Eq = importlib.util.module_from_spec(_s); _s.loader.exec_module(Eq)
C = lambda h: tuple(int(v) for v in rgb(h))
def celdas(x, z, n, s, caja=(-.95, .95, 0, 1.7)):
    r = np.random.default_rng(s); P = np.stack([r.uniform(*caja[:2], n), r.uniform(*caja[2:], n)], 1); d, i = cKDTree(P).query(np.stack([x, z], -1).astype(np.float32), 2, workers=2); return i[..., 0], d[..., 0], d[..., 1]
def P3(x, z, k, f): return np.stack([x * k, z * k, f * 3.7], -1)
def magma(mix, x, z, front, torso, hip, sh):          # roca que se agrieta desde la cintura
    a = x + .02 * np.sin(z * 31) + front * 3; i, d1, d2 = celdas(x + .012 * np.sin(z * 60), z + .012 * np.sin(x * 55), 1500, 4); e = d2 - d1; lv = ss(hip + .50, hip + .02, z); n = fbm3(P3(x, z, 9, front), 4, 2)
    mix(torso, C('#38302c'), .55 * n); w = .0005 + .0085 * lv ** 1.3; mix(torso * ss(w * 2.4, 0, e) * (lv > .02), C('#c42a04'), .9 * np.minimum(1, lv * 3)); mix(torso * ss(w * 1.2, w * .5, e) * (lv > .04), C('#ff6a12')); mix(torso * ss(w * .45, 0, e) * (lv > .3), C('#ffc83a'))
def cosmos(mix, x, z, front, torso, hip, sh):          # nebulosa, estrellas y un planeta con anillos en el pecho
    n1, n2 = fbm3(P3(x, z, 5, front), 6, 3), fbm3(P3(x, z, 6.5, front) + 9, 6, 12); mix(torso, C('#5a2bd8'), ss(.42, .7, n1)); mix(torso, C('#e23aa8'), ss(.55, .74, n1) * .9); mix(torso, C('#2fa8ff'), ss(.55, .74, n2) * .85)
    i, d1, _ = celdas(x, z, 5200, 8); r = ((i * 7919) % 97) / 97; mix(torso * ss(1, .5, d1 / (.0007 + .0022 * r ** 6)), (255, 255, 255))
    cx, cz = x - .066, z - (sh.z - .17); f = front; d = np.hypot(cx, cz); q = np.hypot((cx * .94 + cz * .34) / 1, (cz * .94 - cx * .34) / .26); de = (cz * .94 - cx * .34) < 0
    for k in (.060, .068, .075): mix(f * ss(.0022, .0012, np.abs(q - k)) * ((d > .040) | de), C('#62e6ff'))
    mix(f * ss(.0405, .0395, d) * ~((np.abs(q - .068) < .010) & de), C('#ff9ad8')); mix(f * ss(.0405, .0395, d) * ss(-.01, .03, cx + cz * .6) * ~((np.abs(q - .068) < .010) & de), C('#8a4bff'), .8)
def real(mix, x, z, front, torso, hip, sh):          # brocado de lises en oro con tapeta central
    s = .062; fz = (z - hip) / s; ro = np.floor(fz); fx = (x / s + (ro % 2) * .5 + .5) % 1 - .5; fy = fz - ro - .5; ax = np.abs(fx)
    pet = np.minimum(np.hypot(fx / .085, (fy - .08) / .30), np.hypot((ax - .13 + (fy - .1) * .22) / .070, (fy - .04) / .19)); mix(torso * ss(1.06, .94, pet), C('#ffb42a'), .92); mix(torso * ss(.035, .025, np.abs(fy + .13)) * (ax < .17), C('#ffb42a')); b = np.hypot(ax - .5, fy); mix(torso * ss(.060, .045, b), C('#ffb42a'), .9); mix(torso * ss(.018, .010, np.abs(np.hypot(fx, fy * .9) - .46)), C('#e0a53a'), .55)
    cen = front * torso; mix(cen * ss(.030, .029, np.abs(x)), C('#5a0f22')); mix(cen * ss(.0035, .0022, np.abs(np.abs(x) - .031)), C('#ffb42a')); mix(cen * ss(.0085, .0075, np.hypot(x, ((z - hip) % .07) - .035)), C('#ffb42a'))
def glaciar(mix, x, z, front, torso, hip, sh):          # astillas de hielo que suben por el cuerpo
    x2, z2 = x * 2.3, z * .75; i, d1, d2 = celdas(x2, z2, 700, 6, (-2.1, 2.1, 0, 1.35)); lv = ss(hip + .56, hip - .02, z); t = ((i * 7919) % 101) / 101; on = lv * 1.25 > t; c = np.stack([rgb(h) for h in ('#0f4fa8', '#2f86d8', '#7cc8f4', '#dff5ff')])[(i * 31) % 4]
    mix(torso * on, c, .96); e = (d2 - d1); mix(torso * on * ss(.010, .004, e), (255, 255, 255), .9); n = fbm3(P3(x, z, 14, front), 5, 5); mix(torso * on, (255, 255, 255), .35 * ss(.5, .75, n))
def clasico(mix, x, z, front, torso, hip, sh):          # lana acanalada con bandas y hombreras acolchadas
    ch = sh.z - .15
    for a, b, c in ((-.060, .060, '#efe0bd'), (-.050, .050, '#b8452c')): mix(torso * ss(a - .002, a, z - ch) * ss(b + .002, b, z - ch), C(c))
    r = np.abs(np.sin(x * 2 * math.pi / .012)); mix(torso, (12, 30, 20), .30 * (1 - r) ** .7); q = np.minimum(np.abs(((x + z) / .03) % 1 - .5), np.abs(((x - z) / .03) % 1 - .5)); mix((z > sh.z - .055) * torso, C('#0f3324'), .85); mix((z > sh.z - .055) * torso * ss(.06, .02, q), C('#efe0bd'), .6)
def voltio(mix, x, z, front, torso, hip, sh):          # descargas que cruzan el pecho sobre carbono
    te = ((np.floor(x / .006) + np.floor(z / .006)) % 2); mix(torso, (52, 58, 72), .55 * te); tri = lambda t: np.abs((t % 1) * 2 - 1)
    for k, (o, g, w) in enumerate(((-.10, 1, .020), (.055, 1, .013), (.17, 1, .007), (-.22, 1, .009))):
        y = (z - hip - .28) - o; yy = y + x * np.where(front, .85, -.85) + .10 * (tri(x / .14 + .37 * k) - .5) + .03 * (tri(x / .047) - .5); mix(torso * ss(w + .016, w, np.abs(yy)), C('#1d63d8'), .75); mix(torso * ss(w + .0025, w, np.abs(yy)), C('#ffe81c')); mix(torso * ss(w * .25, w * .15, np.abs(yy)), (255, 255, 255), .8)
# brillo: color que lo lleva -> rugosidad, metal, luz. Lo demás usa `tela`
UNIF = dict(
 magma=dict(f=magma, tela=.88, base='#241e1c', dark='#120f0e', acc='#ff6a12', num='7', name='MAGMA', br={'#ff6a12': (.5, 0, .75), '#ffc83a': (.5, 0, 1.), '#c42a04': (.6, 0, .35)}),
 cosmos=dict(f=cosmos, tela=.42, base='#1d0f58', dark='#0e0730', acc='#62e6ff', num='42', name='COSMOS', br={'#62e6ff': (.3, .2, .45), '#ffffff': (.4, 0, .8), '#ff9ad8': (.3, .1, .25)}),
 real=dict(f=real, tela=.62, base='#f6eed9', dark='#5a0f22', acc='#ffb42a', tinta='#5a0f22', num='1', name='REAL', br={'#ffb42a': (.27, .95, 0), '#e0a53a': (.3, .7, 0)}),
 glaciar=dict(f=glaciar, tela=.55, base='#eaf6fd', dark='#0b2c5a', acc='#7fd4ff', tinta='#0b2c5a', num='0', name='GLACIAR', br={'#7cc8f4': (.18, .15, .05), '#2f86d8': (.24, .2, 0), '#dff5ff': (.15, .1, .06)}),
 clasico=dict(f=clasico, tela=.96, base='#1f5a40', dark='#0f3324', acc='#efe0bd', num='1', name='CLÁSICO', br={}),
 voltio=dict(f=voltio, tela=.60, base='#1a1d26', dark='#0b0d13', acc='#ffe81c', num='21', name='VOLTIO', br={'#ffe81c': (.35, 0, .55), '#1d63d8': (.35, .2, .3)}))
def hace(n, J):
    U = UNIF[n]; r = os.path.join(TEX, f'kit_{n}_c.webp'); kit_texture(r, dict(base=C(U['base']), dark=C(U['dark']), acc=C(U['acc']), num=U['num'], name=U['name'], patron=U['f'], **(dict(tinta=C(U['tinta'])) if 'tinta' in U else {})), J); im = Image.open(r).convert('RGB'); im.save(r, quality=84, method=6)
    a = np.asarray(im.resize((512, 256), Image.BOX), np.float32); M = np.zeros((256, 512, 3), np.float32); M[..., 0] = U['tela']
    for h, q in U['br'].items(): k = ss(74, 30, np.linalg.norm(a - rgb(h), axis=-1)); M = M + (np.array(q) - M) * k[..., None]
    Image.fromarray(np.clip(M * 255, 0, 255).astype(np.uint8)).save(os.path.join(TEX, f'kit_{n}_m.webp'), quality=90, method=6); print(n, os.path.getsize(r))
def arquero(quien='arquero_a', kit=None, oculta=()):
    """arquero de la escena base, con el uniforme de la tienda si se pide"""
    bpy.ops.wm.open_mainfile(filepath=os.path.join(BL, 'blend', quien + '.blend'))
    for o in list(bpy.data.objects):
        if o.name.endswith('_lod') or o.name in oculta: bpy.data.objects.remove(o)
    if kit: Image.new('RGB', (4, 4), (128, 128, 255)).save('/tmp/plano.webp', quality=95); m = mat_mapas('u', os.path.join(TEX, 'kit_' + kit), normal=False, luz=1.1); o = bpy.data.objects['kit']; o.data.materials.clear(); o.data.materials.append(m)
def posa(q):
    """brazos a los lados desde la pose de reposo"""
    rig = bpy.data.objects['RigArquero']
    from mathutils import Matrix
    for s, g in (('l', 1), ('r', -1)):
        for b, a in (('upperarm', q), ('lowerarm', 6)):
            p = rig.pose.bones[f'{b}_{s}']; M_ = p.matrix.copy(); R = Matrix.Translation(M_.translation) @ Matrix.Rotation(math.radians(a * g), 4, 'Y') @ Matrix.Translation(-M_.translation); p.matrix = R @ M_; bpy.context.view_layer.update()
def foto_kit(n): arquero('arquero_a', n, ('guantes', 'botas', 'pelo', 'ojos')); posa(28); estudio((-.55, -3.2, 1.45), (0, 0, 1.25), 104, esc=1.25); foto(os.path.join(MINI, f'kit_{n}.webp'))
if __name__ == '__main__':
    H = Eq.G.Human(0., .5, Eq.G.KEEPERS['arquero_a']['extra']); J = {b: Vector(H.j(b)) for b in H.names}
    for n in [n for n in UNIF if n in sys.argv[1:] or not sys.argv[1:]]: hace(n, J); foto_kit(n)
