"""Diez uniformes más sobre el mismo patrón de uniformes.py.
   python blender/tienda/uniformes_pro.py [monzon cebra vector aurora cobre arena retro90 delta eclipse arlequin]"""
import uniformes as Un
from uniformes import *
b_ = lambda d, w=.0022: ss(w, -w, d)          # borde nítido: d < 0 dentro
tri = lambda t: np.abs((t % 1) * 2 - 1)
esp = lambda x, front: np.where(front, x, -x)          # la espalda continúa el dibujo del frente
def monzon(mix, x, z, front, torso, hip, sh):          # la camiseta partida en diagonal y una cortina de lluvia en el corte
    d = (z - hip - .30) * .72 + esp(x, front) * .69; mix(torso * b_(d), C('#1450c8'))
    for o, w, c in ((-.030, .012, '#ffffff'), (.026, .011, '#1450c8'), (.053, .006, '#3fa9ff'), (-.062, .006, '#3fa9ff'), (-.150, .004, '#3fa9ff'), (.120, .003, '#9fd0ff')): mix(torso * b_(np.abs(d - o) - w), C(c))
    l = (z - hip - .30) * -.69 + esp(x, front) * .72; g = d / .0135; k = np.floor(g); f = np.abs(g - k - .5); la = (l / .16 + ((k * 7919) % 97) / 97) % 1; mix(torso * (d > .065) * ss(.20, .10, f) * (la < .42) * ss(.34, .10, d), C('#3fa9ff'), .75); mix(torso * (d < -.07) * ss(.20, .10, f) * (la < .42) * ss(-.36, -.10, d), C('#8ec4ff'), .55)
def cebra(mix, x, z, front, torso, hip, sh):          # franjas verticales que se ensanchan, se parten y se juntan
    n = fbm3(P3(x, z, 7, front), 3, 4); n2 = fbm3(np.stack([x * 13, z * 3.2, front * 5.], -1), 3, 9); t = x / .058 + (n - .5) * 2.6 + .35 * np.sin(z * 9 + x * 5); w = tri(t) + (n2 - .5) * 1.1; mix(torso * ss(.03, -.03, .5 - w), C('#101014')); mix(torso * ss(.035, .015, np.abs(w - .5)) * (n2 > .56), C('#ff2e7e'), .9)
def vector(mix, x, z, front, torso, hip, sh):          # galones que bajan del pecho a la cintura, cada vez más gruesos
    d = (sh.z - .10) - z + np.abs(x) * .80; cs = ('#ffffff', '#10265e', '#ff5a4a', '#10265e', '#ffffff', '#10265e', '#ff5a4a')
    for k in range(7): mix(torso * b_(np.abs(d - .035 - k * .074) - (.006 + .0036 * k)), C(cs[k])); mix(torso * b_(np.abs(d - .035 - k * .074 - .022 - .0036 * k) - .0016), C('#10265e'), .8)
def aurora(mix, x, z, front, torso, hip, sh):          # cielo polar: degradado frío y cintas onduladas
    t = np.clip((z - hip + .08) / .62, 0, 1); g = np.stack([np.interp(t, [0, .35, .7, 1], [rgb(h)[i] for h in ('#2de0b0', '#1896c8', '#2b4fc4', '#1a2470')]) for i in range(3)], -1); mix(torso, g)
    for k in range(6): y = z - hip - .02 - k * .092 - .026 * np.sin(x * 10 + k * 1.4 + front * 1.) - .010 * np.sin(x * 25 + k * 2.1); mix(torso * ss(-.002, .001, y) * ss(.055, .0, y), C(('#a8ffe0', '#7df0ff', '#b9a8ff')[k % 3]), .60); mix(torso * b_(np.abs(y) - .0016), C('#f0fffb'), .9)
def cobre(mix, x, z, front, torso, hip, sh):          # chapas de cobre atornilladas sobre verde botella
    ax = np.abs(x); y = z - hip; L = ((np.maximum(np.abs(ax - .072) - .050, np.abs(y - .385 - (ax - .07) * .35) - .052)), (np.maximum(np.abs(ax - .058) - .036, np.abs(y - .170 - (ax - .06) * .35) - .060)), (np.maximum(np.abs(ax - .058) - .036, np.abs(y - .035 - (ax - .06) * .35) - .048)), (np.maximum(np.abs(ax - .245) - .038, np.abs(z - sh.z + .055 + (ax - .245) * .9) - .085)))
    n = fbm3(np.stack([x * 6, z * 160, front * 3.], -1), 2, 3)
    for d in L: mix(torso * b_(d), C('#c8713a')); mix(torso * b_(d) * ss(.45, .8, n), C('#dd8a50'), .5); mix(torso * b_(np.abs(d) - .0016), C('#5a2c12')); mix(torso * b_(np.abs(d + .007) - .0008), C('#f0b080'))
    mix(torso * b_(np.abs(x) - .0035) * front, C('#c8713a')); q = np.minimum(tri((x + z) / .022), tri((x - z) / .022)); mix(torso * ss(.12, .05, q) * np.minimum.reduce([ss(.0, .004, d) for d in L]), C('#1c5a42'), .6)
def arena(mix, x, z, front, torso, hip, sh):          # bloques grandes desplazados
    X, y = esp(x, front), z - hip
    for x0, x1, y0, y1, c in ((-.9, -.045, .305, .9, '#f0dfb8'), (-.045, .9, .15, .305, '#c9a56b'), (-.9, .045, -.2, .06, '#2b2d32'), (-.045, .9, .305, .9, '#2b2d32'), (-.9, -.045, .15, .305, '#e2c791'), (-.045, .09, .06, .15, '#e2692c')): mix(torso * b_(np.maximum(np.abs(X - (x0 + x1) / 2) - (x1 - x0) / 2, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2)), C(c))
    mix(torso, (90, 70, 40), .16 * (fbm3(P3(x, z, 150, front), 2, 3) > .56))
def retro90(mix, x, z, front, torso, hip, sh):          # hombros en pico, confeti geométrico y raya fina: portero de los noventa
    ax = np.abs(x); y = z - hip; s = sh.z - z; zz = lambda k: .028 + k + .085 * tri(ax / .155); g = np.floor(x / .062), np.floor(z / .062); r = (np.sin(g[0] * 127.1 + g[1] * 311.7 + front * 9) * 43758.5) % 1; cx, cz = (g[0] + .5) * .062 + (r - .5) * .02, (g[1] + .5) * .062; u, v = x - cx, z - cz; a = r * 6.28; u, v = u * np.cos(a) - v * np.sin(a), u * np.sin(a) + v * np.cos(a)
    T = np.maximum(np.abs(u) * 1.7 + v, -v) - .011; B_ = np.maximum(np.abs(u) - .016, np.abs(v) - .0032); mix(torso * b_(np.where(r < .5, T, B_)) * (r < .82), np.stack([rgb(h) for h in ('#e0195e', '#12a5a5', '#ffb51e', '#2a2478')])[(r * 40).astype(int) % 4]); mix(torso * ss(.30, .24, np.abs((x / .0165) % 1 - .5)) , (222, 214, 198), .20)
    mix(torso * b_(s - zz(.046)), C('#ffb51e')); mix(torso * b_(s - zz(.034)), C('#2a2478')); mix(torso * b_(s - zz(0)), C('#e0195e')); mix(torso * b_(s - zz(-.060)), C('#12a5a5'))
def delta(mix, x, z, front, torso, hip, sh):          # triángulo grande en el centro y costados de otro color
    ax = np.abs(x); y = z - hip; mix(torso * ss(.098, .102, ax + .10 * np.clip(y - .10, -.2, .5) * -.35), C('#ff3d2e'))
    for w, c in ((.0, '#ffffff'), (.018, '#141a52'), (.031, '#ffc928'), (.066, '#141a52')): d = np.maximum((ax - (.405 - y) * .335) * .948, -(y - .035)) + w; mix(torso * b_(d), C(c))
def eclipse(mix, x, z, front, torso, hip, sh):          # arco de fuego sobre un cielo casi negro
    cx, cz = x - .0, z - hip - .045; r = np.hypot(cx, cz); a = np.arctan2(cz, cx); up = ss(-.35, .35, np.sin(a)); R_ = .158; mix(torso * np.exp(-np.maximum(r - R_, 0) / .050) * (r > R_ - .01) * up, C('#b8400a'), .85); mix(torso * np.exp(-np.maximum(r - R_, 0) / .016) * (r > R_ - .01) * up, C('#ff8a1a')); w = .0125 * up + .0005; mix(torso * b_(np.abs(r - R_) - w) * (up > .02), C('#ff8a1a')); mix(torso * b_(np.abs(r - R_ + .001) - w * .38) * (up > .25), C('#ffe2a0')); mix(torso * b_(r - R_ + .012), C('#08080d'))
    for k in range(1, 6): mix(torso * b_(np.abs(r - R_ - .035 - k * .038) - .0011) * (tri(a * 9 + k * .37) > .35), C('#5a2a12'), .9)
def arlequin(mix, x, z, front, torso, hip, sh):          # rombos grandes en granate, rosa y crema con filete dorado
    s, t = .104, .150; p, q = x / s + (z - hip) / t, x / s - (z - hip) / t; i, j = np.floor(p), np.floor(q); k = ((i + j) % 2 + 2 * ((i - j) % 4 == 0)).astype(int); mix(torso, np.stack([rgb(h) for h in ('#7a1234', '#f2a0b8', '#fbeedd', '#f2a0b8')])[k]); e = np.minimum(np.minimum(p - i, i + 1 - p), np.minimum(q - j, j + 1 - q)); mix(torso * ss(.030, .020, np.abs(e - .115)), C('#d9a441'), .95); mix(torso * ss(.035, .02, e), C('#4a0a20'))
UNIF = dict(
 monzon=dict(f=monzon, tela=.62, base='#f5f9ff', dark='#0b2f8a', acc='#3fa9ff', tinta='#ffffff', borde='#0b2f8a', num='8', name='MONZÓN', br={'#3fa9ff': (.35, .1, 0)}),
 cebra=dict(f=cebra, tela=.70, base='#f7f6f2', dark='#101014', acc='#ff2e7e', tinta='#ffffff', borde='#e0186a', num='23', name='CEBRA', br={'#ff2e7e': (.4, 0, .15)}),
 vector=dict(f=vector, tela=.58, base='#7fd3f7', dark='#10265e', acc='#ff5a4a', tinta='#ffffff', borde='#10265e', num='5', name='VECTOR', br={}),
 aurora=dict(f=aurora, tela=.45, base='#1896c8', dark='#141a52', acc='#a8ffe0', num='14', name='AURORA', br={'#f0fffb': (.35, 0, .30), '#a8ffe0': (.38, 0, .10)}),
 cobre=dict(f=cobre, tela=.72, base='#0e3a2b', dark='#08241b', acc='#c8713a', num='29', name='COBRE', br={'#c8713a': (.30, .9, 0), '#dd8a50': (.26, .9, 0), '#f0b080': (.22, .9, 0)}),
 arena=dict(f=arena, tela=.86, base='#e2c791', dark='#2b2d32', acc='#e2692c', num='16', tinta='#16171a', name='ARENA', br={}),
 retro90=dict(f=retro90, tela=.50, base='#f6f0e2', dark='#2a2478', acc='#ffb51e', tinta='#2a2478', num='90', name='RETRO', br={}),
 delta=dict(f=delta, tela=.56, base='#2038c4', dark='#141a52', acc='#ffc928', borde='#141a52', num='3', name='DELTA', br={'#ffc928': (.35, .1, 0)}),
 eclipse=dict(f=eclipse, tela=.60, base='#12121a', dark='#08080d', acc='#ff8a1a', num='12', name='ECLIPSE', br={'#ff8a1a': (.45, 0, .55), '#ffe2a0': (.4, 0, .9), '#b8400a': (.55, 0, .25)}),
 arlequin=dict(f=arlequin, tela=.64, base='#f2a0b8', dark='#4a0a20', acc='#d9a441', tinta='#fff4e6', borde='#4a0a20', num='11', name='ARLEQUÍN', br={'#d9a441': (.30, .85, 0)}))
Un.UNIF.update(UNIF)
if __name__ == '__main__':
    H = Eq.G.Human(0., .5, Eq.G.KEEPERS['arquero_a']['extra']); J = {b: Vector(H.j(b)) for b in H.names}
    for n in [n for n in UNIF if n in sys.argv[1:] or not sys.argv[1:]]: Un.hace(n, J); Un.foto_kit(n)
