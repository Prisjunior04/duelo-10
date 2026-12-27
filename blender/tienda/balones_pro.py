"""Diez balones más. Cada función devuelve lo mismo que las de balones.py: relieve en mm, color, rugosidad, metal y luz.
   python blender/tienda/balones_pro.py [orbita cuarzo trenza mosaico jaguar mareas radar ribetes prisma cometa]"""
import balones as B
from balones import *
Z = lambda D: 0 * D[..., 0]
lis = lambda D, h: np.ones(D.shape) * rgb(h)
cos_ = lambda e, a=.09, p=.9, s=1.4: -p * (1 - lleno(e, 1, a)) - s * ss(.012, .0, e)          # panel acolchado y costura
def eje(n):
    """base ortonormal con el tercer eje en n"""
    n = np.array(n, float); n /= np.linalg.norm(n); u = np.cross((0, 0, 1) if abs(n[2]) < .9 else (1, 0, 0), n); u /= np.linalg.norm(u); return u, np.cross(n, u), n
def orbita(D):
    """doce paneles claros y cinco anillos inclinados, cada uno con su planeta"""
    k, e = paneles(D, ICO); h = cos_(e, .08, .7, 1.2); c = lis(D, '#f3f5fa'); c = mezcla(c, ss(.012, .003, e), rgb('#9aa6bd')); em = Z(D); ru = .30 + Z(D)
    for i, (n, w, q, col, f) in enumerate((((.25, .15, 1), .105, .10, '#1b2f8f', .4), ((.9, .35, .45), .075, .28, '#ff7a1f', 2.2), ((-.55, .8, .35), .075, -.24, '#12a7a0', 4.), ((.3, -.95, .5), .040, .42, '#1b2f8f', 5.2), ((-.9, -.2, .55), .040, -.46, '#ff7a1f', 1.2))):
        u, v, n_ = eje(n); s = D @ n_ - q; t = np.arctan2(D @ v, D @ u); m = ss(w * .5 + .004, w * .5 - .001, np.abs(s)); c = mezcla(c, m, rgb(col)); h += m * .35; c = mezcla(c, ss(.004, .001, np.abs(np.abs(s) - w * .5 - .016)), rgb(col))
        r0 = math.sqrt(1 - q * q); p = n_ * q + r0 * (u * math.cos(f) + v * math.sin(f)); d = np.arccos(np.clip(D @ p, -1, 1)); R_ = w * .5 + .070; c = mezcla(c, ss(R_ + .018, R_ + .012, d), rgb('#f3f5fa')); a = ss(R_ + .003, R_ - .003, d); c = mezcla(c, a, rgb(col)); c = mezcla(c, a * ss(.0, .05, (D - p) @ (v * .5 + n_)), 255, .45); h += a * .5
    return h, c, ru, Z(D), em
def cuarzo(D):
    """cristales alargados de cuarzo rosa y ahumado, engastados en plomo oscuro"""
    Q = D * np.array([1.35, 1.35, .62]); S = uni(fib(64, .10, 21) * np.array([1.35, 1.35, .62])); k, e = paneles(uni(Q.reshape(-1, 3)).reshape(D.shape), S); u, v = local(uni(Q.reshape(-1, 3)).reshape(D.shape), S, k); a = np.arctan2(v, u) + az(k) * 6.28; n = 5; sec = np.floor(a / (2 * math.pi) * n); f = a / (2 * math.pi) * n - sec; cor = np.hypot(u, v) * np.cos((f - .5) * 2 * math.pi / n); mesa = cor < .055
    h = -np.maximum(cor - .055, 0) * 14 - 1.6 * ss(.020, .008, e); br = np.where(mesa, 1., .62 + .38 * (.5 + .5 * np.sin(sec * 2.4 + k))); base_ = np.stack([rgb(x) for x in ('#ffe3ea', '#fff8f4', '#e9dcff', '#ffd0dc')])[k % 4]; c = base_ * (.70 + .30 * br)[..., None]; n1 = fbm3(D * 5, 4, 3); c = mezcla(c, ss(.55, .75, n1), 255, .6); ar = ss(.05, .02, np.minimum(f, 1 - f)) * ~mesa + ss(.006, .002, np.abs(cor - .055)); c = mezcla(c, ar * ss(.02, .05, e), 255, .8); b = ss(.024, .017, e); c = mezcla(c, b, rgb('#2a2030')); return h, c, .10 + .35 * b, .6 * b, .05 * (1 - b)
def cubo(D):
    a = np.abs(D); k0 = a.argmax(-1); s = np.take_along_axis(D, k0[..., None], -1)[..., 0]; P = [np.arctan(np.take_along_axis(D, ((k0 + i) % 3)[..., None], -1)[..., 0] / np.abs(s)) / (math.pi / 4) for i in (1, 2)]; return k0, s > 0, *P
def trenza(D):
    """cintas anchas entretejidas: una pasa por encima y la siguiente por debajo"""
    k0, s, u, v = cubo(D); n = 5; U, V_ = (u * .5 + .5) * n, (v * .5 + .5) * n; i, j = np.clip(np.floor(U), 0, n - 1), np.clip(np.floor(V_), 0, n - 1); fu, fv = U - i, V_ - j; arr = (i + j) % 2 == 0; lar, an = np.where(arr, fv, fu), np.where(arr, fu, fv); bo = np.minimum(an, 1 - an); pt = np.minimum(lar, 1 - lar); h = -1.7 * (1 - np.sin(lar * math.pi) ** .55) - 1.3 * ss(.10, .02, bo); fib_ = np.cos(an * 2 * math.pi * 9); h += fib_ * .07
    w = np.where(arr, i, j).astype(int); c = np.where(arr[..., None], np.stack([rgb(x) for x in ('#ff8a1f', '#ffa63d')])[w % 2], np.stack([rgb(x) for x in ('#16245c', '#fff0d6')])[w % 2]); c = c * (.80 + .20 * np.sin(lar * math.pi) ** .5 + .05 * fib_)[..., None]; hi = ss(.012, .0, np.abs(bo - .17)) * ss(.02, .06, pt); c = mezcla(c, hi, np.where(arr[..., None], rgb('#b8480a'), rgb('#8fa3d8')), .7); c = mezcla(c, ss(.055, .02, bo), rgb('#120d1c'), .9); return h, c, .44 + Z(D), Z(D), Z(D)
def mosaico(D):
    """teselas pequeñas en tres tonos con junta clara"""
    k, e = paneles(D, fib(560, .022, 31)); t = az(k, 4); z = np.sin(np.arcsin(np.clip(D[..., 2], -1, 1)) * 5 + 1.6 * np.sin(np.arctan2(D[..., 1], D[..., 0]) * 3)); g = z + (t - .5) * .8; col = np.where((g > .42)[..., None], rgb('#f4b63c'), np.where((g < -.42)[..., None], rgb('#0d5f6e'), rgb('#22a79c'))); c = col * (.86 + .24 * az(k, 9))[..., None]; b = ss(.0125, .0085, e); c = mezcla(c, b, rgb('#f6efe0')); h = -1.0 * b + (1 - b) * (az(k, 7) - 1) * .25; return h, c, .16 + .60 * b + .12 * az(k, 2), Z(D), Z(D)
def jaguar(D):
    """manchas en roseta sobre pelaje arena"""
    Q = D + (np.stack([fbm3(D * 4 + i * 9, 3, i + 60) for i in range(3)], -1) - .5) * .20; Q = uni(Q.reshape(-1, 3)).reshape(D.shape); S = fib(120, .045, 5); k, e = paneles(Q, S); u, v = local(Q, S, k); r = np.hypot(u, v); a = np.arctan2(v, u); R_ = .078 + .018 * az(k) + .012 * np.sin(a * 3 + k); an = ss(.021, .014, np.abs(r - R_)) * ss(-.72, -.45, np.sin(a * (3 + k % 3) + az(k, 3) * 6)); pu = ss(.020, .013, np.hypot(u - .02, v + .01)) * (az(k, 5) > .45); n = fbm3(D * np.array([30, 30, 12]), 3, 8)
    c = lis(D, '#f0b45a'); c = mezcla(c, ss(.35, .7, fbm3(D * 3, 3, 2)), rgb('#fbdc9c'), .8); c = mezcla(c, ss(R_ + .01, R_ - .03, r), rgb('#c97a2b'), .75); m = np.clip(an + pu, 0, 1); c = mezcla(c, m, rgb('#24140c')); c *= (.92 + .16 * n)[..., None]; pk, pe = paneles(D, DOD); se = ss(.010, .003, pe); c = mezcla(c, se, rgb('#7a4a1e'), .8); return cos_(pe, .06, .6, 1.2) + m * .22 + (n - .5) * .25, c, .50 - .12 * m, Z(D), Z(D)
def mareas(D):
    """olas que dan la vuelta al balón, de azul noche a turquesa, con cresta de espuma"""
    lat = np.arcsin(np.clip(D[..., 2], -1, 1)); th = np.arctan2(D[..., 1], D[..., 0]); q = lat / .36 + .30 * np.sin(th * 5 + lat * 3) + .10 * np.sin(th * 11 - lat * 4) + 5; f = q - np.floor(q); k = np.clip(np.floor(q), 0, 9).astype(int); P = np.stack([rgb(x) for x in ('#07205c', '#0b3f9c', '#1569d2', '#1ea0e8', '#5fd2ef')]); c = P[(k * 2) % 5] * (.80 + .35 * f)[..., None]; es = ss(.80, .88, f + .05 * (fbm3(D * 22, 3, 5) - .5) * 2); c = mezcla(c, es, rgb('#f4fcff')); c = mezcla(c, ss(.035, .015, np.abs(f - .55)), rgb('#bfeeff'), .8); e = np.minimum(f, 1 - f) * .36; return -1.3 * ss(.02, 0, e) + .7 * np.sin(f * math.pi * .8) - .7, c, .22 + .3 * es, Z(D), Z(D)
def radar(D):
    """círculos concéntricos, retícula y barrido en tres pares de paneles opuestos"""
    k, e = paneles(D, ICO); op = np.array([int(np.argmin(ICO @ -p)) for p in ICO]); op = np.array([int(np.argmax(ICO @ -p)) for p in ICO]); par = np.minimum(np.arange(12), op); P_ = sorted(set(par)); on = np.isin(par[k], P_[:3]); u, v = local(D, ICO, k); r = np.hypot(u, v); a = np.arctan2(v, u); h = cos_(e, .08, .8, 1.4); c = np.where(on[..., None], rgb('#06281f'), rgb('#e9eee9')); em = Z(D)
    g = np.zeros(r.shape)
    for q in (.10, .20, .30, .40): g = np.maximum(g, ss(.0085, .005, np.abs(r - q)))
    ba = ((a + k * 1.3) / (2 * math.pi)) % 1; c = mezcla(c, on * (r < .40) * ba ** 3, rgb('#1fd67a'), .75); em = em + on * (r < .40) * ba ** 3 * .35; g = np.maximum(g, ss(.0045, .002, np.minimum(np.abs(u), np.abs(v))) * (r < .40)); c = mezcla(c, on * g, rgb('#3dff9a')); em = np.maximum(em, on * g * .7)
    for i in range(3): x, y = .27 * math.cos(i * 2.2 + 1) * (.5 + .22 * i), .27 * math.sin(i * 2.2 + 1) * (.5 + .22 * i); b = on * ss(.020, .014, np.hypot(u - x, v - y)); c = mezcla(c, b, rgb('#ffe35a')); em = np.maximum(em, b * .9)
    of = ~on; m = of * (ss(.014, .010, np.abs(r - .30))); c = mezcla(c, m, rgb('#0b6b48')); c = mezcla(c, of * ss(.055, .049, r), rgb('#0b6b48')); c = mezcla(c, ss(.012, .004, e), rgb('#04130e')); return h, c, .30 + Z(D), .1 * on, np.clip(em, 0, 1)
def ribetes(D):
    """treinta y dos paneles clásicos en crema y azul marino, con ribete rojo cosido en cada unión"""
    S = np.concatenate([ICO, DOD]); w = np.array([0.] * 12 + [.0235] * 20); k, e = paneles(D, S, w); pe = k < 12; ri = ss(.0155, .0125, e); h = -1.0 * (1 - lleno(np.maximum(e - .014, 0), 1, .09)) * (1 - ri) + ri * (.25 - (e / .0155) ** 2 * .9); u, v = local(D, S, k); pu = ss(.0035, .0018, np.abs(e - .026)) * (np.sin((u * .8 + v * 1.3) * 300) > -.2); h += pu * .3; n = fbm3(D * 24, 3, 9); h += (n - .5) * .22
    c = np.where(pe[..., None], rgb('#16285e'), rgb('#f7eed8')); c = c * (.93 + .12 * n)[..., None]; c = mezcla(c, pu, np.where(pe[..., None], rgb('#f7eed8'), rgb('#c9b68e'))); es = pe * ss(.075, .068, np.hypot(u, v)); c = mezcla(c, es, rgb('#d3202f')); c = mezcla(c, pe * ss(.045, .038, np.hypot(u, v)), rgb('#f7eed8')); c = mezcla(c, ri, rgb('#d3202f')); return h, c, .46 - .14 * ri, Z(D), Z(D)
_ca = [(i, j, l) for i in range(12) for j in range(i) for l in range(j) if min(ICO[i] @ ICO[j], ICO[j] @ ICO[l], ICO[i] @ ICO[l]) > .4]
def prisma(D):
    """icosaedro partido en ciento ochenta triángulos, claros los de pie y oscuros los invertidos"""
    F = np.array([np.linalg.inv(np.stack([ICO[i] for i in t], 1)) for t in _ca]); cen = uni([ICO[list(t)].sum(0) for t in _ca]); f = np.argmax(D @ cen.T, -1); b = np.einsum('...ij,...j->...i', F[f], D); b = np.clip(b / b.sum(-1, keepdims=True), 0, 1); n = 3; q = b * n; i = np.floor(q - 1e-7); fr = q - i; up = np.round(fr.sum(-1)) == 1; e = np.where(up[..., None], fr, 1 - fr).min(-1) * .30; idx = (f * 7 + (i @ np.array([1, 3, 9])).astype(int) * 5); cl = np.stack([rgb(x) for x in ('#ffffff', '#dfe6f5', '#c9f3ff', '#ffd9ec')])[idx % 4]; os_ = np.stack([rgb(x) for x in ('#1a1740', '#2d2470', '#14385f', '#4a1c5c')])[idx % 4]; c = np.where(up[..., None], cl, os_); l = ss(.013, .008, e); c = mezcla(c, l, rgb('#8f7bff')); c = c * (.88 + .16 * ss(0, .09, e))[..., None]; return -.9 * ss(.016, .002, e) + np.where(up, 0, -.35), c, np.where(up, .20, .14), np.where(up, 0, .25), l * .18
def cometa(D):
    """estelas curvas que nacen en un lado y se cierran sobre el núcleo del otro"""
    u, v, n = eje((.35, -.80, .48)); d = np.arccos(np.clip(D @ n, -1, 1)); a = np.arctan2(D @ v, D @ u) + 1.5 * (d / math.pi) ** 1.2 * 1.6; c = lis(D, '#fbf7f0'); h = Z(D); em = Z(D); N = 9; t = a / (2 * math.pi) * N; k = np.floor(t).astype(int) % N; f = t - np.floor(t); lar = np.array([1., .62, .86, .5, .95, .7, .9, .55, .78])[k] * 2.75; w = .40 * np.clip(1 - (d / lar) ** 2.2, 0, 1); m = ss(.02, -.02, np.abs(f - .5) - w) * (w > .01); g = np.clip(d / 2.2, 0, 1)[..., None]; col = np.where(g < .45, rgb('#ffd23a') + (rgb('#ff6a1a') - rgb('#ffd23a')) * (g / .45), rgb('#ff6a1a') + (rgb('#c4123f') - rgb('#ff6a1a')) * ((g - .45) / .55)); c = c + (col - c) * m[..., None]; h += m * .35; c = mezcla(c, ss(.05, .02, np.abs(np.abs(f - .5) - w * .45)) * m * (d > .5), rgb('#fff1c9'), .85)
    c = mezcla(c, ss(.30, .27, d), rgb('#c4123f')); c = mezcla(c, ss(.235, .215, d), rgb('#ffd23a')); c = mezcla(c, ss(.13, .10, d), 255); em = ss(.235, .20, d) * .35; pk, e = paneles(D, ICO); h += cos_(e, .06, .5, 1.1); c = mezcla(c, ss(.008, .002, e), rgb('#6e2036'), .55); return h, c, .24 + Z(D), Z(D), em
DISENOS = dict(orbita=orbita, cuarzo=cuarzo, trenza=trenza, mosaico=mosaico, jaguar=jaguar, mareas=mareas, radar=radar, ribetes=ribetes, prisma=prisma, cometa=cometa); B.DISENOS.update(DISENOS)
if __name__ == '__main__':
    for n in [n for n in DISENOS if n in sys.argv[1:] or not sys.argv[1:]]: B.hace(n); B.foto_balon(n)
