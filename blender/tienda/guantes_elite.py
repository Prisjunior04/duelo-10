"""Diez guantes profesionales: cada uno con sus propias piezas en relieve en el dorso, su cierre y su palma (corte, estampado y agarre del látex).
   python blender/tienda/guantes_elite.py [centinela felino bastion flash telarana vendaval acorazado origami dragon samurai]"""
from comun import *
import equipo as Eq, balones as Bal
from equipo import CEN, capsula, rombo, dedo
from guantes_pro import Q, CX, CY, circ, nudillos, caps, linea, tri, P3, base, losa
B_ = lambda p, q, w0, w1=None: rombo(p, q, w0) if w1 is None else (lambda d: (lambda n: [tuple(np.array(p) - n * w0), tuple(np.array(q) - n * w1), tuple(np.array(q) + n * w1), tuple(np.array(p) + n * w0)])(np.array([-d[1], d[0]]) / np.linalg.norm(d)))(np.subtract(q, p))          # barra de p a q con dos anchos
# ---------- piezas en relieve ----------
def g_centinela(S):          # zona de puño: cuatro láminas que siguen los metacarpos y tres refuerzos por dedo
    return [(B_((CX + (x - CX) * .62, .018 + .003 * (i % 2)), (x, y - .006), .0050, .0068), 3.4, 'p' if i % 2 else 'p2') for i, (x, y) in enumerate(nudillos(S))] + losa(S, ((.06, .24), (.34, .54), (.64, .82)), .0070, 2.2, ('d', 'd', 'd2'))
def g_felino(S):          # tres zarpazos largos y uñas en la punta de cada dedo
    L = [(rombo((CX - .034 + i * .021, .070 + .006 * i - .004 * i * i), (CX - .016 + i * .019, .008 + .003 * i), .0062), 3.8, 'p') for i in range(3)]
    return L + [([(p[0] - .0068, p[1]), (p[0] + .0068, p[1]), (q[0] + .0022, q[1]), (q[0], q[1] + .004), (q[0] - .0022, q[1])], 3.6, 'd') for i in range(1, 5) for p, q in [dedo(S, i, .66, .93)]] + [(rombo(*dedo(S, i, .08, .56), .0050), 2.2, 'p2') for i in range(1, 5)] + [(rombo(*dedo(S, 0, .45, .9), .0062), 3.0, 'd')]
def g_bastion(S):          # muro de ladrillos a rompejuntas
    L = []
    for f in range(5):
        y = .006 + f * .0158
        for x0, x1 in (((-.043, -.020), (-.0175, .0095), (.012, .037)) if f % 2 == 0 else ((-.043, -.0315), (-.029, -.0045), (-.002, .0225), (.025, .037))):
            if f == 4 and (x0 < -.036): continue
            L.append(([(x0, y), (x1, y), (x1, y + .0128), (x0, y + .0128)], 3.0 + .9 * ((f * 3 + int(x0 * 1e3)) % 3) / 2, 'p' if (f * 2 + int((x0 + .05) * 60)) % 4 else 'p2'))
    return L + losa(S, ((.03, .20), (.25, .42), (.47, .64), (.69, .86)), .0074, 2.3, ('d', 'd2'))
def g_flash(S):          # flechas de silicona que crecen hacia los nudillos
    V_ = lambda x, y, w, g, a: [(x - w, y), (x, y + a), (x + w, y), (x + w, y + g), (x, y + a + g), (x - w, y + g)]
    return [(V_(CX, .004 + .0175 * k, .016 + .0055 * k, .0068 + .0008 * k, .011), 2.4 + .4 * k, 'p' if k % 2 == 0 else 'p2') for k in range(4)] + [(V_(*p, .0066, .0046, .0055), 2.0, 'd' if k % 2 else 'd2') for i in range(1, 5) for k, t in enumerate((.10, .32, .54, .76)) for p in [dedo(S, i, t, t)[0]]] + [(V_(*dedo(S, 0, .55, .55)[0], .0066, .0050, .0055), 2.0, 'd')]
def g_telarana(S):          # tela en relieve: ocho radios y tres vueltas de hilo que cuelgan entre ellos
    o = np.array((CX, .040)); A = np.linspace(0, 2 * math.pi, 11)[:-1] + .16; e = lambda t, r: tuple(o + (math.cos(t) * r * .92, math.sin(t) * r * 1.10)); L = [(B_(e(t, .0055), e(t, .0385), .0011, .0008), 1.9, 'p') for t in A]
    for r in (.013, .0225, .0325):
        for t, u in zip(A, np.r_[A[1:], A[0] + 2 * math.pi]): m = np.array(e((t + u) / 2, r * .88)); L += [(B_(e(t, r), tuple(m), .0009, .0009), 1.6, 'p'), (B_(tuple(m), e(u, r), .0009, .0009), 1.6, 'p')]
    return L + [(circ(*o, .0062, 8), 3.6, 'p2')] + [(B_(*dedo(S, i, .04, .88), .0011, .0007), 1.8, 'p') for i in range(1, 5)] + [(B_((p[0] - .0066, p[1] + .0020), (p[0] + .0066, p[1] + .0020), .0009, .0009), 1.6, 'p') for i in range(1, 5) for t in (.18, .42, .66) for p in [dedo(S, i, t, t)[0]]]
def g_vendaval(S):          # aletas curvas, altas y finas, como las de un alerón
    L = []
    for k, (x, y0, y1, c, h) in enumerate(((-.030, .010, .066, .010, 3.6), (-.015, .006, .076, .012, 4.6), (.001, .004, .080, .012, 5.2), (.017, .008, .076, .010, 4.6), (.031, .014, .064, .007, 3.6))): T = np.linspace(0, 1, 6); cv = [(x + c * math.sin(t * math.pi) - .004, y0 + (y1 - y0) * t) for t in T]; w = [.0004 + .0036 * math.sin(math.pi * min(1, t * .85 + .12)) for t in T]; L.append(([(a - q, b) for (a, b), q in zip(cv, w)] + [(a + q, b) for (a, b), q in list(zip(cv, w))[::-1]], h, 'p' if k % 2 == 0 else 'p2'))
    return L + [(rombo(*dedo(S, i, .06, .52), .0042), 2.6, 'd') for i in range(1, 5)] + [(rombo(*dedo(S, i, .56, .92), .0036), 2.2, 'd2') for i in range(1, 5)] + [(rombo(*dedo(S, 0, .42, .88), .0048), 2.4, 'd')]
def g_acorazado(S):          # panal de caucho: hexágonos grandes en el puño que se hacen pequeños hacia la muñeca
    L = []
    for f in range(6):
        for c in range(-3, 4):
            r = .0052 + .0010 * f; x = CX + (c + .5 * (f % 2)) * .0136; y = .006 + f * .0128
            if -.043 < x < .036: L.append(([(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(math.pi / 6, 2 * math.pi + math.pi / 6, 7)[:-1]], 1.8 + .55 * f, 'p2' if (c + f * 2) % 5 == 0 else 'p'))
    return L + losa(S, ((.05, .28), (.36, .58), (.66, .86)), .0076, 3.0, ('d',))
def g_origami(S):          # cuatro pliegues grandes de papel, con las aristas vivas y asimétricos
    P = dict(a=(-.044, .014), b=(.006, .002), c=(.036, .020), d=(-.042, .038), e=(-.019, .050), f=(.038, .058), g=(-.030, .082), h=(.010, .086), i=(.031, .078)); c_ = lambda T: [tuple(np.mean([P[k] for k in T], 0) + (np.array(P[k]) - np.mean([P[k] for k in T], 0)) * .93) for k in T]
    return [(c_(t), h, g) for t, h, g in (('abe', 3.0, 'p'), ('aed', 4.4, 'p2'), ('bce', 3.6, 'p2'), ('cfe', 4.6, 'p'), ('deg', 3.4, 'p'), ('ehg', 5.2, 'p2'), ('efh', 3.8, 'p3'), ('fih', 3.0, 'p'))] + [([(p[0] - .0070, p[1]), (p[0] + .0070, p[1] + .003 * (-1) ** k), (q[0] + .0010 * (-1) ** k, q[1])], 2.8, 'p2' if (i + k) % 2 else 'p') for i in range(1, 5) for k, (a, b) in enumerate(((.04, .34), (.36, .64), (.66, .92))) for p, q in [dedo(S, i, a, b)]]
def g_dragon(S):          # escamas montadas: cada fila tapa el arranque de la siguiente
    es = lambda x, y, r: [(x - r, y + r * .9), (x - r * .95, y), (x - r * .55, y - r * .8), (x, y - r * 1.25), (x + r * .55, y - r * .8), (x + r * .95, y), (x + r, y + r * .9)]; L = []
    for f in range(6):
        for c in range(-3, 4):
            x, y = CX + (c + .5 * (f % 2)) * .0140, .012 + f * .0126
            if -.044 < x < .037 and not (f == 5 and x < -.034): L.append((es(x, y, .0072), 2.0 + (.8 if (f + c) % 3 == 0 else 0) + .25 * f, 'p2' if (f + c * 2) % 7 == 0 else 'p'))
    return L + [(es(*p, .0066 - .0006 * k), 2.4, 'd' if k % 2 else 'p') for i in range(1, 5) for k, t in enumerate((.16, .36, .56, .76)) for p in [dedo(S, i, t, t)[0]]] + [(es(*dedo(S, 0, t, t)[0], .0066), 2.4, 'd') for t in (.52, .74)]
def g_samurai(S):          # armadura de láminas lacadas, unidas por cordón de seda, con el blasón encima
    L = []
    for f in range(5): y = .002 + f * .0170; w = .036 - .0012 * abs(f - 2); L.append(([(CX - w, y + .002), (CX - w + .004, y), (CX + w - .004, y), (CX + w, y + .002), (CX + w, y + .0135), (CX - w, y + .0135)], 2.8 + .5 * (f % 2), 'p'))
    for f in range(4): L += [(B_((CX + x, .0135 + f * .0170), (CX + x, .0215 + f * .0170), .0013, .0013), 4.6, 'v2') for x in (-.026, -.020, .020, .026)]
    return L + [(circ(CX, .0445, .0125, 14), 5.0, 'p2')] + [([(p[0] - .0076, p[1]), (p[0] + .0076, p[1]), (p[0] + .0070, q[1]), (p[0] - .0070, q[1])], 2.6, 'p' if k % 2 == 0 else 'd') for i in range(1, 5) for k, (a, b) in enumerate(((.03, .22), (.27, .46), (.51, .70), (.75, .92))) for p, q in [dedo(S, i, a, b)]]
# ---------- palmas: corte y agarre del látex ----------
def tono(C, m, c, k=1.): C[:] = mezcla(C, m, rgb(c), k)
def corte(pal, ded, near, h, C, c, w=.0074):          # corte negativo: la tela asoma entre los dedos y se ve la costura por dentro
    m = pal * ded * ss(w, w + .0012, near); tono(C, m, c); h -= m * 1.4; s = pal * ded * linea(near - w, .0006); C *= (1 - .45 * s)[..., None]
def yema(pal, near, S, a, b, C, c, t0=.62):          # yemas de otro color
    for i in range(5): (x, y), (x2, y2) = dedo(S, i, t0, 1.); l = math.hypot(x2 - x, y2 - y); t = ((a - x) * (x2 - x) + (b - y) * (y2 - y)) / l; d = np.abs((a - x) * (y2 - y) - (b - y) * (x2 - x)) / l; tono(C, pal * ss(-.0006, .0006, t) * ss(.0118, .0110, d), c)
class Dib:
    """dorso y palma juntos; necesita los huesos de la mano, que llegan por `S`"""
    S = None
def con(f, p):
    def g(pon, dor, ded, a, b, C, M, h, near): f(pon, dor, ded, a, b, C, M, h, near); p(pon, ~dor & (b > -.012), ded, a, b, C, M, h, near)
    return g
def malla_(dor, a, b, h, C, p=.0021, k=.9, os=.16): m = np.cos(a * 2 * math.pi / p) * np.cos(b * 2 * math.pi / p); h += dor * m * k; C *= (1 - os * dor * (m < -.25))[..., None]          # tejido técnico calado
def d_centinela(pon, dor, ded, a, b, C, M, h, near):
    malla_(dor, a, b, h, C); d = a - CX - .042 + (b - .02) * .28; pon(dor * ss(-.0006, .0006, d) * ~ded, Q('#d5142b', .5)); pon(dor * linea(d + .003, .0008) * ~ded, Q('#15171c', .5)); d2 = -(a - CX) - .036 + (b - .02) * .16; pon(dor * ss(-.0006, .0006, d2) * ~ded, Q('#15171c', .5))
def p_centinela(pon, pal, ded, a, b, C, M, h, near): corte(pal, ded, near, h, C, '#15171c'); yema(pal, near, Dib.S, a, b, C, '#d5142b', .70); m = pal * (np.abs(((b - a * .3) / .0105) % 1 - .5) < .07) * (b > .012) * (b < .078) * ~ded; h -= m * 1.0; tono(C, m, '#c9ccd2', .7)
def d_felino(pon, dor, ded, a, b, C, M, h, near):          # rayas de tigre que se afinan
    n = Bal.fbm3(P3(a, b, 20), 3, 4) - .5; y = b + .030 * np.abs(a - CX) ** 1. * 1.2 + n * .012; t = y / .0172; f = np.abs(t - np.round(t)); w = .24 * np.clip(np.abs(a - CX) / .030, .05, 1) ** .8 + .10 * n; m = dor * ss(.02, -.02, f - w); pon(m, Q('#1a1210', .62)); C *= (.90 + .22 * Bal.ruido(P3(a * 2.2, b * .5, 700), 3))[..., None] * dor[..., None] + ~dor[..., None]; h += dor * Bal.ruido(P3(a * 2.2, b * .5, 700), 3) * .5
def p_felino(pon, pal, ded, a, b, C, M, h, near):          # huella impresa
    for x, y, rx, ry in ((.002, .040, .019, .015), (-.021, .066, .0068, .0088), (-.007, .073, .0068, .0092), (.009, .073, .0068, .0092), (.023, .065, .0066, .0086)): tono(C, pal * ss(1.04, .98, np.hypot((a - x) / rx, (b - y) / ry)), '#f07a1c')
def d_bastion(pon, dor, ded, a, b, C, M, h, near): malla_(dor, a, b, h, C, .0030, .7, .12); pon(dor * ss(.0010, .0005, np.abs(np.abs(a - CX) - .0465)) * ~ded, Q('#e2b33c', .4, .5))
def p_bastion(pon, pal, ded, a, b, C, M, h, near):          # rollo: el látex envuelve el dedo, y ladrillos grabados
    f = np.floor(b / .0105); x = ((a + (f % 2) * .010) / .020) % 1; m = pal * ~ded * (b > .010) * np.maximum(ss(.07, .03, np.minimum(x, 1 - x)), ss(.10, .05, np.minimum((b / .0105) % 1, 1 - (b / .0105) % 1))); h -= m * 1.2; tono(C, m, '#b9bfcc', .75); yema(pal, near, Dib.S, a, b, C, '#e2b33c', .84)
def d_flash(pon, dor, ded, a, b, C, M, h, near): malla_(dor, a, b, h, C, .0026, .8, .10); t = ss(.02, .15, b); C[:] = mezcla(C, dor * t, rgb('#ff2f8e'), 1.); x = (a - CX) / .0075; pon(dor * (np.abs(((np.abs(a - CX) - b * .9) / .0085) % 1 - .5) < .05) * (np.abs(a - CX) > .034), Q('#15161c', .4))
def p_flash(pon, pal, ded, a, b, C, M, h, near): t = ss(-.01, .10, b); tono(C, pal * t, '#e9ff3a', .9); m = pal * (np.abs(((np.abs(a - .002) * .9 - b) / .0115) % 1 - .5) < .10) * (b > .008) * ~ded; h -= m * 1.0; tono(C, m, '#ff2f8e', .85); corte(pal, ded, near, h, C, '#ff2f8e', .0084)
def d_telarana(pon, dor, ded, a, b, C, M, h, near): x = Bal.fbm3(P3(a, b, 12), 3, 7); C[:] = mezcla(C, dor * ss(.030, .075, np.hypot(a - CX, (b - .040) * .9) + (x - .5) * .012), rgb('#17171c')); g = np.minimum(tri(a / .0052 + b / .0090), tri(a / .0052 - b / .0090)); h -= dor * ss(.22, .10, g) * .9; C *= (1 - .20 * dor * ss(.22, .10, g))[..., None]
def p_telarana(pon, pal, ded, a, b, C, M, h, near): hx = np.maximum.reduce([np.abs(np.sin((a * math.cos(t) + b * math.sin(t)) * 2 * math.pi / .0150)) for t in (0, math.pi / 3, 2 * math.pi / 3)]); m = pal * ss(.985, .998, hx) * (b > .006); h -= m * 1.2; tono(C, m, '#c4182c', .9); yema(pal, near, Dib.S, a, b, C, '#c4182c', .72)
def d_vendaval(pon, dor, ded, a, b, C, M, h, near):
    malla_(dor, a, b, h, C, .0024, .6, .08)
    for k in range(7): d = a - CX - (k - 3) * .0165 - .010 * np.sin(b * 26 + k * .5); pon(dor * linea(d, .0010 + .0010 * ss(.0, .12, b)) * ~ded, Q('#0c7f8f' if k % 2 else '#9ff0e6', .4))
def p_vendaval(pon, pal, ded, a, b, C, M, h, near): t = (a + .012 * np.sin(b * 38)) / .0098; m = pal * (np.abs(t % 1 - .5) < .09) * (b > .006) * ~ded; h -= m * 1.1; tono(C, m, '#0c7f8f', .75); yema(pal, near, Dib.S, a, b, C, '#13c4c0', .5)
def d_acorazado(pon, dor, ded, a, b, C, M, h, near):          # cordura: trama gruesa, y manchas de camuflaje
    n = Bal.fbm3(P3(a, b, 26), 3, 5); n2 = Bal.fbm3(P3(a, b, 30) + 7, 3, 8); C[:] = mezcla(C, dor * ss(.50, .53, n), rgb('#8b8a5c')); C[:] = mezcla(C, dor * ss(.55, .58, n2), rgb('#26301f')); w = ((np.floor(a / .0016) + np.floor(b / .0016)) % 2) * 2 - 1; h += dor * w * .7; C *= (1 + .09 * dor * w)[..., None]
def p_acorazado(pon, pal, ded, a, b, C, M, h, near): corte(pal, ded, near, h, C, '#26301f', .0080); q = np.hypot((a / .0062) % 1 - .5, (b / .0062) % 1 - .5); m = pal * ss(.30, .22, q) * (b > .004) * ~ded; h += m * 1.6; tono(C, m, '#55603a', .8)
def d_origami(pon, dor, ded, a, b, C, M, h, near): d = np.abs(((a * .8 + b) / .024) % 1 - .5); C *= (1 - .07 * dor * ss(0, .5, d))[..., None]; pon(dor * linea((d - .5) * .024, .0005), Q('#c8bfe6', .6)); h += dor * d * 1.6
def p_origami(pon, pal, ded, a, b, C, M, h, near):
    for i, (n_, k, c) in enumerate(((.7, .034, '#d9c8ff'), (-.5, .050, '#b79bf2'))): d = b - k - (a) * n_; tono(C, pal * ~ded * ss(-.0004, .0004, d) * ss(.016, .0152, d), c); h -= pal * ~ded * (linea(d, .0007) + linea(d - .0155, .0007)) * 1.0
    yema(pal, near, Dib.S, a, b, C, '#ff7fae', .78)
def d_dragon(pon, dor, ded, a, b, C, M, h, near): r = .0036; y = b / r; f = np.floor(y); x = (a / (r * 1.7) + .5 * (f % 2)) % 1 - .5; e = np.hypot(x, y - f - 1); h += dor * ss(1.0, .5, e) * 1.0; C *= (1 - .32 * dor * ss(.10, .03, np.abs(e - .78)))[..., None]
def p_dragon(pon, pal, ded, a, b, C, M, h, near): r = .0088; y = b / r; f = np.floor(y); x = (a / (r * 1.6) + .5 * (f % 2)) % 1 - .5; e = np.abs(np.hypot(x * 1.25, y - f - 1) - .70); m = pal * ss(.09, .04, e) * (b > .005) * ~ded; h -= m * 1.1; tono(C, m, '#b98a2e', .8); yema(pal, near, Dib.S, a, b, C, '#b98a2e', .80)
def d_samurai(pon, dor, ded, a, b, C, M, h, near): r = .0105; u = (a / r) % 1 - .5; v = (b / r) % 1 - .5; e = np.minimum.reduce([np.abs(np.hypot(u - i * .5, v - j * .5) - .5) for i in (-1, 1) for j in (-1, 1)]); pon(dor * ss(.055, .025, e), Q('#a88a4a', .5, .3)); h += dor * ss(.055, .025, e) * .7
def p_samurai(pon, pal, ded, a, b, C, M, h, near):
    r = np.hypot(a - .002, b - .046); tono(C, pal * ss(.0212, .0205, r), '#9c1420'); 
    for x, c in ((.014, 1), (-.012, 1)): pass
    m = pal * (np.abs((b / .0088) % 1 - .5) < .08) * (r > .024) * ~ded * (b > .008); h -= m * 1.1; tono(C, m, '#8f8672', .6); corte(pal, ded, near, h, C, '#1a1416', .0086)
e_ = lambda f, dib, pal, *r, **k: base(f, con(dib, pal), *r, **k)
GUANTES = dict(
 centinela=e_(g_centinela, d_centinela, p_centinela, Q('#f7f7f5', .80), Q('#eef0f2', .55), Q('#eef0f2', .55), Q('#15171c', .6), Q('#d5142b', .5), '#d5142b', p=Q('#15171c', .34), p2=Q('#d5142b', .32), d=Q('#15171c', .38), d2=Q('#d5142b', .36), cierre='ancho'),
 felino=e_(g_felino, d_felino, p_felino, Q('#1d1a1a', .84), Q('#ee7d1e', .72), Q('#ee7d1e', .72), Q('#1a1210', .66), Q('#f3e6cf', .6), '#f3e6cf', p=Q('#f3e6cf', .42), p2=Q('#fbf2df', .5), d=Q('#f3e6cf', .34), cierre='punto'),
 bastion=e_(g_bastion, d_bastion, p_bastion, Q('#e6e9ef', .80), Q('#0f1d40', .60), Q('#0f1d40', .60), Q('#0a142c', .6), Q('#e2b33c', .4, .4), '#e2b33c', True, p=Q('#24438c', .42), p2=Q('#e2b33c', .32, .55), d=Q('#24438c', .42), d2=Q('#3a5cb0', .42), cierre='doble'),
 flash=e_(g_flash, d_flash, p_flash, Q('#ffffff', .78), Q('#e4ff2b', .55), Q('#ff2f8e', .55), Q('#15161c', .7), Q('#e4ff2b', .5), '#ff2f8e', p=Q('#15161c', .30), p2=Q('#ffffff', .34), d=Q('#15161c', .32), d2=Q('#e4ff2b', .34), cierre='punto'),
 telarana=e_(g_telarana, d_telarana, p_telarana, Q('#23232a', .84), Q('#c4182c', .58), Q('#17171c', .60), Q('#17171c', .6), Q('#c4182c', .45), '#eceef2', p=Q('#eceef2', .30, .15), p2=Q('#17171c', .22, .3), cierre='cruzado'),
 vendaval=e_(g_vendaval, d_vendaval, p_vendaval, Q('#eefaf8', .80), Q('#f4fbfa', .55), Q('#13c4c0', .52), Q('#0a5560', .55), Q('#13c4c0', .4), '#ff8a3c', p=Q('#13c4c0', .28), p2=Q('#0c7f8f', .28), d=Q('#f4fbfa', .34), d2=Q('#ff8a3c', .34), cierre='clasico'),
 acorazado=e_(g_acorazado, d_acorazado, p_acorazado, Q('#6d6a4c', .86), Q('#4c5a35', .82), Q('#3b4729', .82), Q('#1d2417', .78), Q('#c9a14a', .6), '#c9a14a', True, p=Q('#1b1f18', .62), p2=Q('#c9a14a', .50), d=Q('#1b1f18', .62), cierre='cruzado'),
 origami=e_(g_origami, d_origami, p_origami, Q('#fbf9ff', .78), Q('#e6def8', .66), Q('#e6def8', .66), Q('#5b4a8a', .6), Q('#ff7fae', .5), '#ff7fae', True, p=Q('#ffffff', .52), p2=Q('#cdbcf5', .50), p3=Q('#ff7fae', .46), d=Q('#ffffff', .5), cierre='ancho'),
 dragon=e_(g_dragon, d_dragon, p_dragon, Q('#16332b', .84), Q('#0d3a30', .55), Q('#0d3a30', .55), Q('#0a221d', .6), Q('#c99a35', .35, .6), '#c99a35', True, p=Q('#17735a', .26, .25), p2=Q('#d0a23c', .26, .8), d=Q('#1e8f6e', .28, .25), cierre='doble'),
 samurai=e_(g_samurai, d_samurai, p_samurai, Q('#efe6d2', .82), Q('#2a1c1e', .66), Q('#2a1c1e', .66), Q('#17100f', .6), Q('#a88a4a', .4, .4), '#a88a4a', p=Q('#9c1420', .16, .1), p2=Q('#d2ac54', .24, .85), d=Q('#2b1416', .20, .1), v2=Q('#e6c777', .5, .2), cierre='cruzado'))
_pg = Eq.pinta_guante
def pinta(n, E, S): Dib.S = S; _pg(n, E, S)
Eq.pinta_guante = pinta; Eq.GUANTES.update(GUANTES)
if __name__ == '__main__':
    for n in [n for n in GUANTES if n in sys.argv[1:] or not sys.argv[1:]]: Eq.hace_guante(n); Eq.foto_equipo(n)
