"""Diez guantes más, con la misma mano y los mismos moldes de equipo.py: aquí solo cambian las placas en relieve y el dibujo del dorso.
   python blender/tienda/guantes_pro.py [selva boreal circuito marea oxido prisma eclipse duna pulso titanio]"""
from comun import *
import equipo as Eq, balones as Bal
from equipo import CEN, capsula, rombo, dedo
Q = lambda c, r=.5, m=0, l=0: (c, r, m, l)
CX, CY = CEN
def circ(x, y, r, n=14): return [(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n + 1)[:-1]]
def nudillos(S, dy=0.): return [(S[i][0][0], S[i][0][1] + dy) for i in range(1, 5)]
def caps(S, tr, w0, w1, h, g='d', pul=(.5, .82)): return [(capsula(*dedo(S, i, a, b), w0, w1), h, g) for i in range(1, 5) for a, b in tr] + ([(capsula(*dedo(S, 0, *pul), w0, w1), h, g)] if pul else [])
def linea(d, w): return ss(w + .0005, w - .0003, np.abs(d))
def tri(t): return np.abs((t % 1) * 2 - 1)
P3 = lambda a, b, k: np.stack([a * k, b * k, 0 * a], -1)
def nivel(f, n): t = f * n; return np.abs(t - np.round(t)) / np.maximum(np.hypot(np.gradient(t, axis=1) / (.5 / 1024 * 1), np.gradient(t, axis=0) / (.32 / 512)), 1e-3), np.round(t)          # distancia en metros a la curva de nivel
# ---------- placas ----------
def hoja(x, y, l, w, an): return [(x + math.cos(an) * u * l - math.sin(an) * v * w, y + math.sin(an) * u * l + math.cos(an) * v * w) for u, v in ((0, 0), (.25, -.42), (.55, -.5), (.82, -.28), (1, 0), (.82, .28), (.55, .5), (.25, .42))]
def g_selva(S): return [(hoja(CX, .012, .062, .020, 1.57), 3.6, 'p'), (hoja(CX + .004, .016, .050, .017, .85), 2.8, 'p2'), (hoja(CX - .004, .016, .050, .017, 2.29), 2.8, 'p2')] + [(hoja(*dedo(S, i, a, a)[0], .021, .0125, 1.57 + (.25 if i % 2 else -.25)), 2.2, 'd') for i in range(1, 5) for a in (.06, .38, .68)]
def g_boreal(S): return [([(CX - .036 + .012 * i, y + .0065 * math.sin(i * 1.25 + k)) for i in range(7)] + [(CX - .036 + .012 * i, y - w + .0065 * math.sin(i * 1.25 + k)) for i in range(6, -1, -1)], 2.0, g) for k, (y, w, g) in enumerate(((.072, .0055, 'p'), (.052, .0050, 'p2'), (.032, .0045, 'p')))] + caps(S, ((.10, .30), (.40, .60), (.70, .86)), .0052, .0046, 1.8)
def g_circuito(S): return [(circ(x, y, .0072, 6), 4.0, 'p') for x, y in nudillos(S, .001)] + [([(CX - .013, .036), (CX + .013, .036), (CX + .013, .058), (CX - .013, .058)], 2.6, 'p2')] + [(circ(*dedo(S, i, a, a)[0], .0044, 6), 2.6, 'd') for i in range(1, 5) for a in (.42, .72)]
def g_marea(S): return [([(CX + r * math.cos(t) - .010, .010 + r * 1.05 * math.sin(t)) for t in T] + [(CX + (r - .0065) * math.cos(t) - .010, .010 + (r - .0065) * 1.05 * math.sin(t)) for t in T[::-1]], 2.3, g) for r, g in ((.066, 'p'), (.050, 'p2'), (.034, 'p')) for T in [np.linspace(.35, 2.25, 8)]] + caps(S, ((.12, .82),), .0040, .0030, 1.7, pul=(.4, .85))
def losa(S, tr, w, h, gr): return [([(p[0] - w, p[1] + .0015), (p[0] - w + .0015, p[1]), (p[0] + w - .0015, p[1]), (p[0] + w, p[1] + .0015), (q[0] + w * .94, q[1]), (q[0] - w * .94, q[1])], h, gr[(i + k) % len(gr)]) for i in range(1, 5) for k, (a, b) in enumerate(tr) for p, q in [dedo(S, i, a, b)]] + [([(p[0] - w, p[1]), (p[0] + w * .5, p[1] - .004), (q[0] + w * .7, q[1]), (q[0] - w * .5, q[1] + .003)], h, gr[0]) for p, q in [dedo(S, 0, .45, .82)]]
OX = ((-.050, -.022, .044, .088, 'p'), (-.019, .012, .062, .092, 'p2'), (.015, .042, .046, .088, 'p'), (-.046, -.019, .008, .041, 'p2'), (-.016, .015, .006, .059, 'p'), (.018, .038, .010, .043, 'p2'))
def g_oxido(S): return [([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 3.6 if g == 'p' else 2.6, g) for x0, x1, y0, y1, g in OX] + losa(S, ((.04, .30), (.35, .61), (.66, .90)), .0078, 2.4, ('d', 'd2'))
T_ = .0205          # lado de los triángulos de Prisma
def trian(i, j, up): h = T_ * .866; x = (i + j * .5) * T_ - .060; y = j * h - .004; return [(x, y), (x + T_, y), (x + T_ / 2, y + h)] if up else [(x + T_ / 2, y + h), (x + T_, y), (x + T_ * 1.5, y + h)]
def g_prisma(S):
    L = []
    for i in range(-3, 6):
        for j in range(0, 5):
            for u in (1, 0):
                P = trian(i, j, u); c = np.mean(P, 0)
                if abs(c[0] - CX) < .034 and .014 < c[1] < .080 and (i * 3 + j * 5 + u) % 3 == 0: L.append(([tuple(c + (np.array(p) - c) * .86) for p in P], 3.4, 'p' + str((i + 2 * j + u) % 4)))
    return L + [([(p[0] - .0066, p[1]), (p[0] + .0066, p[1]), q], 2.6, 'p' + str((i + k) % 4)) for i in range(1, 5) for k, (a, b) in enumerate(((.05, .32), (.38, .62), (.68, .90))) for p, q in [dedo(S, i, a, b)]]
def g_eclipse(S): return [(circ(CX, CY - .004, .0205, 18), 4.4, 'p')] + [(rombo(*dedo(S, i, .08, .80), .0046), 2.0, 'd') for i in range(1, 5)] + [(rombo(*dedo(S, 0, .45, .85), .0046), 2.0, 'd')]
def g_duna(S): return [([(CX - .036, y), (CX - .012, y + .0075), (CX + .012, y + .002), (CX + .034, y + .009), (CX + .034, y + .0135), (CX + .012, y + .0085), (CX - .012, y + .0135), (CX - .036, y + .0055)], 2.0, g) for y, g in ((.060, 'p'), (.036, 'p2'))] + caps(S, ((.10, .22), (.36, .46), (.60, .70)), .0066, .0060, 1.9)
def g_pulso(S): W_ = ((-.040, .046), (-.022, .046), (-.014, .066), (-.004, .020), (.006, .060), (.012, .046), (.032, .046)); w = .0032; return [([(p[0], p[1] - w), (q[0], q[1] - w), (q[0], q[1] + w), (p[0], p[1] + w)], 2.4, 'p') for p, q in zip(W_, W_[1:])] + [([(p[0] - .0064, p[1]), (p[0] + .0064, p[1] + .005), (p[0] + .0064, p[1] + .0105), (p[0] - .0064, p[1] + .0055)], 2.0, 'd') for i in range(1, 5) for a in (.14, .44, .74) for p in [dedo(S, i, a, a)[0]]]
def g_titanio(S): return [([(CX + x - w, y - l), (CX + x + w, y - l), (CX + x + w * 1.15, y + l * .4), (CX + x + w * .5, y + l), (CX + x - w * .5, y + l), (CX + x - w * 1.15, y + l * .4)], h, g) for x, y, w, l, h, g in ((-.001, .030, .0165, .024, 4.2, 'p'), (-.036, .036, .0125, .022, 3.2, 'p2'), (.034, .037, .0115, .021, 3.2, 'p2'), (-.018, .076, .0140, .017, 3.4, 'p2'), (.017, .076, .0140, .017, 3.4, 'p2'))] + losa(S, ((.04, .27), (.33, .58), (.64, .88)), .0080, 2.8, ('d',))
# ---------- dibujos del dorso ----------
def d_selva(pon, dor, ded, a, b, C, M, h, near):          # hojas de monte, unas sobre otras
    r = np.random.default_rng(8)
    for k in range(170):
        x, y, an, l = r.uniform(-.07, .09), r.uniform(-.02, .20), r.uniform(0, 6.28), r.uniform(.022, .038); u = ((a - x) * math.cos(an) + (b - y) * math.sin(an)) / l; v = (-(a - x) * math.sin(an) + (b - y) * math.cos(an)) / l; f = np.abs(v) - .24 * np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)) * (1.15 - .5 * u); m = dor * ss(.03, -.01, f) * (u > 0) * (u < 1)
        pon(m, Q(('#0c3a22', '#16603a', '#2a8a4a', '#6fbf3f', '#0f4a2c')[k % 5], .55)); pon(m * linea(v * l, .0005), Q('#0a2c1a', .6)); h += m * .25 - m * linea(v * l, .0006) * .8
def d_boreal(pon, dor, ded, a, b, C, M, h, near):          # cortinas de luz
    for k in range(9):
        y0 = -.004 + k * .0225; y = b - y0 - .0075 * np.sin(a * 62 + k * 1.1) - .004 * np.sin(a * 135 + k * 2.3); t = k / 8; c = '#%02x%02x%02x' % tuple(int(v) for v in rgb('#19e6c8') * (1 - t) + rgb('#9a4bff') * t); pon(dor * ss(-.0015, .0, y) * ss(.018, .001, y), Q(c, .4, 0, .30)); pon(dor * linea(y, .0008), Q('#d6fff4', .35, 0, .55))
def d_circuito(pon, dor, ded, a, b, C, M, h, near):          # pistas a 45 y 90 grados que salen del chip hacia cada nudillo
    for k in range(-5, 6):
        x = CX + k * .0062; s = np.sign(k) or 1; yq = .010 + abs(k) * .0045; d = np.where(b > yq + .030, a - x - s * .010, np.where(b > yq + .020, (a - x - s * (b - yq - .020)) * .707, a - x)); pon(dor * linea(d, .00095) * (b > -.006), Q('#3dffb8', .3, .2, .45)); h += dor * linea(d, .001) * .8
        for y in (.004 + abs(k) * .006, .098 + (k % 3) * .012): xx = x + (s * .010 if y > yq + .030 else 0); r = np.hypot(a - xx, b - y); pon(dor * ss(.0027, .0022, r), Q('#e8fff6', .3, .3, .35)); pon(dor * ss(.0013, .0009, r), Q('#0b1a2c', .5))
    g = np.minimum(tri(a / .0125), tri(b / .0125)); C[:] = mezcla(C, dor * ss(.10, .04, g), rgb('#1d3c5c'), .55)
def d_marea(pon, dor, ded, a, b, C, M, h, near):          # franjas curvas concéntricas con cresta de espuma
    r = np.hypot(a - CX + .034, (b + .004) * .92) + .0022 * np.sin(np.arctan2(b, a + .03) * 9); t = r / .0165; f = t - np.floor(t); k = np.floor(t).astype(int) % 3; col = np.stack([rgb(x) for x in ('#061c4a', '#0f479e', '#2478d6')])[k]; C[:] = mezcla(C, dor, col); pon(dor * ss(.16, .11, f) * (k == 2), Q('#e6f6ff', .4)); pon(dor * ss(.05, .02, np.abs(f - .55)) * (k == 1), Q('#5db4ff', .4)); h += dor * np.sin(f * math.pi) * 1.4
def d_oxido(pon, dor, ded, a, b, C, M, h, near):          # chapa oxidada: óxido, pátina y remaches
    n = Bal.fbm3(P3(a, b, 34), 5, 3); C[:] = mezcla(C, dor * ss(.42, .60, n), rgb('#6a3218'), .75); C[:] = mezcla(C, dor * ss(.60, .72, n), rgb('#b9602a'), .8); C[:] = mezcla(C, dor * ss(.66, .76, Bal.fbm3(P3(a, b, 50) + 4, 4, 6)), rgb('#3f9a86'), .55); h += dor * n * 1.6
def d_prisma(pon, dor, ded, a, b, C, M, h, near):          # teselado de triángulos
    hh = T_ * .866; v = (b + .004) / hh; u = (a + .060) / T_ - v * .5; i, j = np.floor(u), np.floor(v); fu, fv = u - i, v - j; up = fu + fv < 1; e = np.minimum(np.minimum(np.where(up, fu, 1 - fu), np.where(up, fv, 1 - fv)), np.abs(1 - fu - fv)); k = ((i * 5 + j * 3 + up * 2 + np.floor(i * j * .5)) % 7).astype(int); col = np.stack([rgb(x) for x in ('#ff4f6d', '#ffb02e', '#ffe45c', '#37d67a', '#22b8f0', '#4c5bff', '#b04cff')])[k]; C[:] = mezcla(C, dor, col * (.80 + .35 * fv)[..., None]); M[..., 0] = np.where(dor, .30, M[..., 0]); pon(dor * ss(.05, .03, e), Q('#fbfbff', .4)); h += dor * ss(0, .12, e) * 1.6
def d_eclipse(pon, dor, ded, a, b, C, M, h, near):          # corona solar alrededor del disco
    x, y = a - CX, b - CY + .004; r = np.hypot(x, y); t = np.arctan2(y, x); ray = .5 + .5 * np.sin(t * 9 + 1.2 * np.sin(t * 4)); pon(dor * np.exp(-np.maximum(r - .0215, 0) / (.0042 + .0085 * ray ** 2)), Q('#ff9a2a', .45, 0, .75)); pon(dor * ss(.0262, .0245, r), Q('#fff3cf', .4, 0, 1.)); pon(dor * ss(.0008, .0003, np.abs(r - .046)) * (np.sin(t * 40) > 0), Q('#8a6a3a', .5)); pon(dor * ss(.0008, .0003, np.abs(r - .062)), Q('#5a4526', .5))
def d_duna(pon, dor, ded, a, b, C, M, h, near):          # curvas de nivel sobre arena
    f = Bal.fbm3(P3(a, b * .8, 17) + 2, 2, 15); C[:] = mezcla(C, dor, rgb('#d9b27a') + (rgb('#f1dcae') - rgb('#d9b27a')) * ss(.3, .7, f)[..., None]); d, k = nivel(f, 17); gr = np.where(k % 4 == 0, .00115, .00055); m = dor * ss(gr + .0004, gr - .0002, d); pon(m, Q('#6b4226', .7)); h -= m * 1.1; h += dor * Bal.ruido(P3(a, b, 900), 3) * .35
def d_pulso(pon, dor, ded, a, b, C, M, h, near):          # bandas quebradas de lado a lado
    z = lambda t: (tri(t) - .5) * 1.
    for y0, w, c in ((-.002, .0026, '#e0162b'), (.020, .0012, '#ff7a86'), (.078, .0050, '#e0162b'), (.094, .0014, '#1c1c22'), (.112, .0042, '#e0162b'), (.134, .0016, '#ff7a86'), (.152, .0046, '#e0162b')): pon(dor * linea(b - y0 - .016 * z(a / .034 + y0 * 9) - .006 * z(a / .0125), w), Q(c, .42))
def d_titanio(pon, dor, ded, a, b, C, M, h, near):          # titanio cepillado y pespuntes negros en cruz
    n = Bal.ruido(P3(a * .06, b * 4, 300), 2); C *= np.where(dor[..., None], (.86 + .28 * n)[..., None], 1); 
    for d, l in ((a - CX - .0200, b), (a - CX + .0205, b), (b - .0565, a), (b - .002, a)): on = dor * (~ded) * (b > -.004) * (np.abs(a - CX) < .052); pon(on * linea(d, .0007), Q('#0c0d10', .7)); h -= on * linea(d, .001) * 1.4; pu = on * linea(np.abs(d) - .0024 * tri(l / .0062) , .00055) * (np.abs(d) < .0028); pon(pu, Q('#0c0d10', .7)); h += pu * .8
base = lambda f, dib, palma, dorso, dedos, correa, v, hebilla, plano=False, grosor=.0004, **k: dict(f=f, fondo=dib, plano=plano, grosor=grosor, palma=palma, dorso=dorso, dedos=dedos, correa=correa, v=v, hebilla=hebilla, **k)
GUANTES = dict(
 selva=base(g_selva, d_selva, Q('#e9e4b8', .8), Q('#0f4a2c', .6), Q('#16603a', .6), Q('#3a2616', .65), Q('#c6e84a', .6), '#c6e84a', p=Q('#8fd63f', .42), p2=Q('#3fa552', .45), d=Q('#58b848', .48)),
 boreal=base(g_boreal, d_boreal, Q('#cfeff0', .72), Q('#0b1440', .4), Q('#141a5a', .4), Q('#0a0f30', .45), Q('#19e6c8', .3, 0, .4), '#9a4bff', p=Q('#25f0d0', .22, .1, .45), p2=Q('#a65cff', .22, .1, .45), d=Q('#5cc9ff', .25, .1, .25)),
 circuito=base(g_circuito, d_circuito, Q('#8a97a8', .78), Q('#0b1a2c', .42), Q('#10243a', .42), Q('#08111e', .5), Q('#3dffb8', .3, 0, .5), '#3dffb8', True, p=Q('#3dffb8', .22, .1, .75), p2=Q('#1b2f47', .25, .6), d=Q('#d8e4f0', .22, .85)),
 marea=base(g_marea, d_marea, Q('#e8f2fb', .76), Q('#0a2a66', .42), Q('#0a2a66', .42), Q('#04122f', .5), Q('#5db4ff', .4), '#e6f6ff', p=Q('#2f8ff0', .22, .1), p2=Q('#dff2ff', .3), d=Q('#5db4ff', .3)),
 oxido=base(g_oxido, d_oxido, Q('#4a4d54', .82), Q('#34373d', .7, .2), Q('#2a2c31', .7, .2), Q('#17181b', .6), Q('#d9793a', .4, .5), '#d9793a', True, .0008, p=Q('#d9793a', .30, .92), p2=Q('#3d4149', .42, .6), d=Q('#c8682c', .32, .9), d2=Q('#4a4f58', .40, .6)),
 prisma=base(g_prisma, d_prisma, Q('#ffffff', .76), Q('#ffffff', .4), Q('#ffffff', .4), Q('#26233f', .5), Q('#ff4f6d', .4), '#22b8f0', True, p0=Q('#ff4f6d', .12, .1), p1=Q('#22b8f0', .12, .1), p2=Q('#ffcf3a', .12, .1), p3=Q('#8a4cff', .12, .1), p=Q('#ff4f6d', .2), d=Q('#22b8f0', .2)),
 eclipse=base(g_eclipse, d_eclipse, Q('#3a3640', .82), Q('#15131a', .5), Q('#0f0e13', .55), Q('#08080b', .55), Q('#ffb84a', .35, 0, .5), '#ffb84a', p=Q('#050507', .10, .3), d=Q('#c98a35', .25, .8)),
 duna=base(g_duna, d_duna, Q('#f6ead0', .84), Q('#e3c28c', .74), Q('#e3c28c', .74), Q('#5a3820', .7), Q('#8a5a34', .7), '#c9935a', p=Q('#8a5a34', .58), p2=Q('#a97442', .58), d=Q('#8a5a34', .6)),
 pulso=base(g_pulso, d_pulso, Q('#d81528', .80), Q('#f7f7f9', .46), Q('#f7f7f9', .46), Q('#1c1c22', .55), Q('#e0162b', .4), '#e0162b', True, p=Q('#f0182f', .22, 0, .18), d=Q('#1c1c22', .4)),
 titanio=base(g_titanio, d_titanio, Q('#25272c', .82), Q('#4b5058', .40, .5), Q('#4b5058', .42, .5), Q('#121316', .55), Q('#0c0d10', .6), '#c9cfd7', True, .0008, p=Q('#f4f7fb', .24, .82), p2=Q('#cdd4de', .30, .82), d=Q('#dfe5ed', .28, .82)))
Eq.GUANTES.update(GUANTES)
if __name__ == '__main__':
    for n in [n for n in GUANTES if n in sys.argv[1:] or not sys.argv[1:]]: Eq.hace_guante(n); Eq.foto_equipo(n)
