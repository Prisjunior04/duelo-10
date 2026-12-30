"""Los siete estadios de la tienda.   python blender/tienda/estadios_obras.py [nombre ...]"""
from estadios import *
OSC = L_('#15171c')
def ciudad(E, x, y, w, d, h, col, r, luz=.0, m=VIDRIO): E.caja((x, y, -.2), (w, d, h), col, m, 0, luz); E.caja((x + r.uniform(-.2, .2) * w, y, h - .2), (w * .4, d * .4, h * .06 + 1), col * .7, HORM)
# ---------- La Catedral: cuatro tribunas inglesas de ladrillo, techos a dos aguas y torres de luz ----------
def casa(E, x, y, w, d, h, giro, r, frente):
    la = L_(r.choice(('#8a4632', '#9a5238', '#7a3c2e', '#a8674a', '#b9a58a'))); te = L_(r.choice(('#3b3f48', '#4a4550', '#5a3a30'))); q = Matrix.Rotation(giro, 3, 'Z'); P = lambda a, b, c: tuple(Vector((x, y, 0)) + q @ Vector((a, b, c))); E.caja((x, y, -.3), (w, d, h + .3), la, LADRI, giro); t = h + d * .42
    for s in (-1, 1): E.cara([P(-w / 2 - .2, s * (d / 2 + .35), h - .25), P(w / 2 + .2, s * (d / 2 + .35), h - .25), P(w / 2 + .2, 0, t), P(-w / 2 - .2, 0, t)], te, MADERA); E.cara([P(s * w / 2, -d / 2, h), P(s * w / 2, d / 2, h), P(s * w / 2, 0, t)], la, LADRI)
    E.caja(P(w * .32, d * .12, t - 1.2), (.9, .7, 2.2), la * .8, LADRI, giro)
    for i in (-1, 1):
        for k in range(int(h // 2.7)): E.caja(P(i * w * .24, frente * (d / 2 + .02), 1.0 + 2.8 * k), (1.15, .10, 1.45), L_('#e8e4da'), LISO, giro); E.caja(P(i * w * .24, frente * (d / 2 + .06), 1.1 + 2.8 * k), (.95, .08, 1.25), L_('#ffd9a0') if r.random() < .3 else L_('#26323f'), LISO, giro, .45 if r.random() < .25 else 0)
def catedral(E):
    r = E.r; la, ho, ve, bl, az, ro = (L_(h) for h in ('#8c4630', '#8f8c86', '#24463a', '#e4e1d8', '#1c3f8a', '#a8202a'))
    def tribuna(C, filas, seg, bu, alto2, nombre):
        K, d, z = grada(E, C, 1.05, 0, filas, ho, bu, borde=la, pasillo=9.2, alza=(.34, .46)); tapas(E, C, 0, 1.05, filas, .82, (.34, .46), 0, la, LADRI)
        if seg:          # segundo piso volado sobre un palco de cristal
            muro(E, C, K, d, z, z + 2.6, L_('#2b3946'), VIDRIO, .18); franja(E, C, K, d - 2.6, z + 2.6, d + .1, z + 2.6, ho * .8, HORM); K, d, z = grada(E, C, z + 3.2, d - 2.6, seg, ho, bu, borde=bl, frente=.7, pasillo=9.2, alza=(.50, .60), K=K)
        muro(E, C, K, d, z, z + 4.6, la, LADRI); zt = z + 4.7
        for i in range(int(C.L // 6) + 1):          # pilares de hierro y cerchas
            t = min(C.L, i * C.L / int(C.L // 6)); a, b = pt(C, t, d, zt), pt(C, t, 1.4, zt + 1.0); cercha(E, b, a, -1.5 if False else 1.35, ve, 6, .07, False); E.tubo(pt(C, t, d * .52, 1.05), pt(C, t, d * .52, zt + .9), .12, ve, 6)
        n = [(t0, t1, 0) for t0, t1, _ in cortes(C, 3, 1e9)]; E_ = 2.4; franja(E, C, n, .8, zt + 1.0, d * .55, zt + 1.0 + E_ + 1.0, L_('#53606c'), CHAPA, 0, True); franja(E, C, n, d * .55, zt + 2.0 + E_, d + .8, zt + .3, L_('#46525e'), CHAPA, 0, True); franja(E, C, n, .8, zt + .35, .8, zt + 1.35, bl, MADERA)
        for q in (0, 1): t = C.L * q; E.cara([pt(C, t, .8, zt + 1.0), pt(C, t, d + .8, zt + .3), pt(C, t, d * .55, zt + 2.0 + E_)], bl, MADERA, 0, 0, True)
        t = C.L / 2; g = [pt(C, t + a, 1.0, zt + b) for a, b in ((-4.2, 1.35), (4.2, 1.35), (0, 4.3))]; E.cara(g, bl, MADERA, 0, 0, True); E.cara([pt(C, t + a, .92, zt + b) for a, b in ((-3.3, 1.55), (3.3, 1.55), (0, 3.85))], ve, MADERA, 0, 0, True); E.torno(*pt(C, t, .84, 0)[:2], [(.0, 0, bl)], 3) if False else None; c = pt(C, t, .84, zt + 2.35); C2 = [(c[0] + C.en(t)[1][1] * -.62 * cos(a), c[1] + C.en(t)[1][0] * .62 * cos(a), c[2] + .62 * sen(a)) for a in np.linspace(0, PI2, 15)[:-1]]; E.cara(C2, bl, LISO, .25, 0, True); return d, zt
    fr = lambda a, b, tx=None: (lambda u, v: a if (abs(u - .5) < .10 or v > .86) else b)
    tribuna(Recta((20, 30), (-20, 30)), 16, 0, fr(bl, ro), 0, 'kop'); tribuna(Recta((23, -24), (23, 24)), 12, 9, fr(bl, az), 0, 'este'); tribuna(Recta((-23, 24), (-23, -24)), 12, 9, fr(bl, az), 0, 'oeste'); tribuna(Recta((-20, -30), (20, -30)), 16, 0, fr(bl, ro), 0, 'sur')
    for x in (-1, 1):
        for y in (-1, 1): torre_luz(E, x * 29, y * 36, 27, L_('#6c747c'), math.atan2(x * 29, -y * 36) + (0 if y > 0 else 0), 5, 6)
    vallas_led(E, Ovalo(22, 29, 3), L_('#1f6fff'), -1.0)
    # barrio: calles de casas de ladrillo, árboles e iglesia
    for a in np.linspace(0, PI2, 47)[:-1]:
        for k, R in ((0, 66), (1, 84)): x, y = R * cos(a + k * .06) * .92, R * sen(a + k * .06) * 1.05; casa(E, x, y, r.uniform(7.5, 9), 8, r.uniform(5.6, 8.6) + 2.5 * k, a + math.pi / 2, r, 1)
    for a in np.linspace(0, PI2, 40)[:-1]: R = r.uniform(56, 61); arbol(E, R * cos(a), R * sen(a) * 1.08, r.uniform(6.5, 11), L_('#3c6a2c'), L_('#4a3828'), r)
    pi_ = L_('#a89c86'); E.caja((-34, 92, 0), (9, 9, 30), pi_, LADRI); E.caja((-34, 108, 0), (13, 26, 15), pi_, LADRI); E.torno(-34, 92, [(6.6, 30, L_('#4a525a')), (0, 54, L_('#4a525a'))], 4, MADERA, math.pi / 4, suave=False); [E.caja((-34 + s * 2.1, 87.4, 20), (1.6, .3, 6), OSC) for s in (-1, 1)]
    terreno(E, 100, 230, 7, 60, lambda x, y, k: 16 * k * fb(x, y, .011, 3, 4) + 3 * k, lambda x, y, z, s: L_('#4c7038') * (.7 + .6 * fb(x, y, .04, 3, 7))[..., None], HOJA)
# ---------- Arena Nova: un óvalo de dos pisos, techo de cables, anillo de luz y ciudad de noche ----------
def nova(E):
    r = E.r; ho, bl, os_, cy, ma = (L_(h) for h in ('#7d8390', '#dfe6f2', '#1a1f2b', '#19c8ff', '#ff2f8e')); C = Ovalo(23, 30, 11); bu = lambda u, v: (L_('#1550d8') if (int(u * 34) % 5) else L_('#e8eefc')) if v < .8 else L_('#0f2f86')
    K, d, z = grada(E, C, 1.05, 0, 11, ho, bu, borde=os_, pasillo=10.2, alza=(.32, .44), lleno=.84); muro(E, C, K, d, z, z + 2.5, L_('#243040'), VIDRIO, .35); franja(E, C, K, d - 3.2, z + 2.5, d, z + 2.5, os_, HORM); f = z + 2.5
    franja(E, C, K, d - 3.2, f - .1, d - 3.2, f + 1.0, cy, LED, 1.); K, d, z = grada(E, C, f + .95, d - 3.0, 13, ho * .9, bu, frente=0, pasillo=10.2, alza=(.52, .66), K=K, lleno=.80)
    muro(E, C, K, d, z, z + 5.5, os_ * 1.4, CHAPA); zt = z + 5.6; N = 36; q = [(C.L * i / N, C.L * (i + 1) / N, 0) for i in range(N)]
    # techo tensado: membrana entre anillo de compresión y anillo interior, con cables radiales
    franja(E, C, q, 3.4, zt + 1.4, d * .55, zt + 2.7, L_('#cdd6e4'), LONA, .10, True); franja(E, C, q, d * .55, zt + 2.7, d + 1.2, zt + .4, L_('#aeb8c8'), LONA, .06, True); franja(E, C, q, d + .9, zt - .4, d + 1.4, zt + .9, os_ * 2, CHAPA, 0, True); franja(E, C, q, 3.35, zt + .8, 3.35, zt + 1.55, cy, LED, 1.)
    for i in range(N):
        t = C.L * i / N; a, b, c = pt(C, t, 3.4, zt + 1.4), pt(C, t, d + 1.2, zt + .4), pt(C, t, d + 1.2, zt + 6.4); E.tubo(c, a, .06, bl, 4); E.tubo(b, c, .22, bl, 6, CHAPA, .12); E.tubo(pt(C, t, d + 1.2, 0), b, .28, os_ * 2.2, 6, CHAPA); E.tubo(a, pt(C, t, d * .55, zt + 2.7), .06, bl, 4)
        if i % 2 == 0:
            for k in (-.55, 0, .55): p = pt(C, t + k, 3.75, zt + .82); E.caja(p, (.42, .42, .42), L_('#ffffff'), LISO, 0, 1.)
    for s in (-1, 1): pantalla(E, 0, s * 40.2, 13.6, 17, 7.2, 0 if s > 0 else math.pi, os_, L_('#2a7dff'))
    for a, b in ((-19.5, 37.5), (19.5, 37.5), (-19.5, -37.5), (19.5, -37.5)): pantalla(E, a, b, 14.6, 6.4, 4.2, -math.atan2(a, b), os_, ma)
    vallas_led(E, Ovalo(22, 29, 9), L_('#7a2cff'), -1.0)
    for i in range(74): a = r.uniform(0, PI2); R = r.uniform(95, 190); h = 24 + 74 * r.random() ** 2.0 + 18 * (R > 140); ciudad(E, R * cos(a), R * sen(a), r.uniform(11, 21), r.uniform(11, 21), h, L_(r.choice(('#27324a', '#1f2636', '#323a52', '#2a2a3e'))), r, .8)
    for x, y, h in ((58, 158, 128), (-84, 146, 104), (20, 190, 150)): E.torno(x, y, [(11, 0, os_ * 2, .7), (10, h * .6, os_ * 2, .7), (6, h * .86, os_ * 2, .7), (1.0, h, cy, .9), (.2, h + 16, cy, 1)], 14, VIDRIO)
# ---------- Puerto Caribe: herradura abierta al mar, velas de lona, casas de colores y palmeras ----------
def barca(E, x, y, l, giro, col, r, vela=True):
    q = Matrix.Rotation(giro, 3, 'Z'); P = lambda a, b, c: tuple(Vector((x, y, .15)) + q @ Vector((a, b, c))); S = [(-.5, .30), (-.2, .38), (.15, .34), (.38, .20), (.54, .0)]
    for s in (-1, 1):
        for (a, w), (b, v) in zip(S, S[1:]): E.cara([P(a * l, s * w * l * .55, 0), P(b * l, s * v * l * .55, 0), P(b * l * 1.06, s * v * l * .72, l * .17), P(a * l * 1.03, s * w * l * .72, l * .15)], col, MADERA, 0, 0, True)
    E.cara([P(-.5 * l, -.17 * l, 0), P(-.5 * l, .17 * l, 0), P(-.515 * l, .22 * l, l * .15), P(-.515 * l, -.22 * l, l * .15)], col * .8, MADERA, 0, 0, True); E.cara([P(a * l, w * l * .6, l * .12) for a, w in S] + [P(a * l, -w * l * .6, l * .12) for a, w in S[::-1][1:]], L_('#b98a55'), MADERA)
    if vela: E.tubo(P(.05 * l, 0, 0), P(.05 * l, 0, l * 1.35), l * .012, L_('#e8dcc0'), 5); bl = L_('#f6f2e6'); E.cara([P(.02 * l, 0, l * .28), P(-.48 * l, l * .06, l * .30), P(.03 * l, 0, l * 1.28)], bl, LONA, 0, 0, True); E.cara([P(.08 * l, 0, l * .26), P(.52 * l, -l * .05, l * .22), P(.06 * l, 0, l * 1.12)], bl * .92, LONA, 0, 0, True)
    else: E.caja(P(-.12 * l, 0, l * .12), (l * .34, l * .28, l * .20), L_('#f3efe4'), LISO, giro)
def puerto(E):
    r = E.r; ar, ho, bl, ma, tu, co = (L_(h) for h in ('#d9bd8a', '#c9b48e', '#f4efe2', '#8a5a34', '#12a7a0', '#ff6a4a')); O = Ovalo(23, 30, 13); C = Tramo(O, 41, O.L - 41 + 41 + 0)          # abierta hacia el arco rival
    a0 = 17 + 13 * math.pi / 2 * .55; C = Tramo(O, -a0 + 0, 0); C = Tramo(O, O.L / 2 - 17 + 0, 0)
    # de la esquina izquierda del fondo, por la banda izquierda y mi fondo, hasta la esquina derecha
    q = 13 * math.pi / 2; ini = 17 + q + 20 + q * .35; C = Tramo(O, ini, 2 * O.L)          # se recorta abajo
    C.L = O.L - ini + 17 + q * .65; bu = lambda u, v: (tu, bl, co, L_('#ffc23a'))[int(u * 26) % 4] if v < .92 else ma
    K, d, z = grada(E, C, 1.05, 0, 13, ho, bu, borde=ma, m=HORM, pasillo=9.4, alza=(.36, .50), lleno=.86); tapas(E, C, 0, 1.05, 13, .82, (.36, .50), 0, ma, MADERA); muro(E, C, K, d, z, z + 1.2, ma, MADERA)
    N = 15          # velas entre mástiles inclinados
    for i in range(N + 1):
        t = C.L * i / N; E.tubo(pt(C, t, d + 1.4, 0), pt(C, t, d - .6, z + 8.6), .20, bl, 7, LISO, .10); E.tubo(pt(C, t, d - .6, z + 8.5), pt(C, t, d + 5.4, .2), .035, bl * .8, 3); E.tubo(pt(C, t, 4.2, 1.05 + 1.9), pt(C, t, 3.6, z + 3.4), .09, bl, 5)
    for i in range(N):
        t0, t1 = C.L * i / N, C.L * (i + 1) / N; G = []
        for v in np.linspace(0, 1, 6):
            f = []
            for u in np.linspace(0, 1, 7): e = abs(u * 2 - 1); zz = (z + 3.4) * (1 - v) + (z + 8.3) * v - 1.5 * (1 - e ** 2) * (1 - .3 * v) - 1.0 * sen(math.pi * v) * .8; f.append(pt(C, t0 + (t1 - t0) * u, 3.6 + (d - 4.2) * v - 1.3 * (1 - e ** 2) * (1 - v), zz))
            G.append(f)
        E.rejilla(G, (bl, bl * .97, bl)[i % 3] if i % 4 else np.clip(L_('#ffd9b0'), 0, 1), LONA, True, False, True, lambda a, b: .06)
    vallas_led(E, Ovalo(22, 29, 11), L_('#ff7a2a'), -1.0)
    # malecón, playa y mar detrás del arco rival
    E.caja((0, 37, -.2), (150, 12, .75), L_('#b98a55'), MADERA)
    for x in np.arange(-60, 60.1, 3.0): E.tubo((x, 42.6, .5), (x, 42.6, 1.6), .07, bl, 5)
    for z_ in (1.05, 1.6): E.tubo((-60, 42.6, z_), (60, 42.6, z_), .05, bl, 4)
    E.rejilla([[(x, y, -.05 + .35 * 0 - .0 + (.30 if y < 44 else .12)) for x in np.linspace(-260, 260, 14)] for y in (43, 50, 60, 80, 120, 180, 260, 380)], L_('#0d6f8c'), AGUA)
    for x, y, l, g, c in ((-26, 74, 9, .4, '#e8402a'), (12, 96, 12, 2.7, '#1c5fae'), (40, 66, 8, -.6, '#f2b01e'), (-58, 104, 14, .2, '#f4efe2'), (66, 118, 15, 3.0, '#2a8a5a'), (-6, 60, 6, 1.2, '#f2f0e6'), (24, 140, 16, .1, '#c03050')): barca(E, x, y, l, g, L_(c), r, l != 8 and l != 6)
    # espigón con faro
    for i in range(46): t = i / 45; x, y = 46 + 14 * t, 46 + 62 * t; esfera(E, x + r.uniform(-1.6, 1.6), y, .3, r.uniform(1.2, 2.2), L_('#8d8475') * r.uniform(.7, 1.15), 7, 5, ROCA, 0, .5, i)
    x, y = 61, 111; ro = L_('#d8342a'); pf = [(3.0 - .11 * k * 1.0, 1 + 2.6 * k, (bl, ro)[k % 2]) for k in range(8)]; E.torno(x, y, [p for k, (a, h, c) in enumerate(pf) for p in ((a, h, c), (a - .1, h + 2.6, c))][:-1] + [(2.1, 21.6, bl)], 18, LISO); E.torno(x, y, [(2.9, 21.4, bl), (2.9, 21.9, bl), (1.3, 21.9, OSC)], 16); E.torno(x, y, [(1.3, 21.9, L_('#ffe9a8'), .9), (1.3, 24.0, L_('#ffe9a8'), .9)], 12); E.cupula(x, y, 24, 1.7, 1.6, ro, 14, 4)
    # ladera de casas a los lados y al fondo de la herradura
    def alt(x, y, k): a = np.arctan2(y, x); m = np.clip((np.sin(a) * -1 + .62) * 1.5, 0, 1); return (4 + 40 * k ** .9 * (.55 + .75 * fb(x, y, .010, 4, 3))) * m - 3 * (1 - m)
    X, Y, Z = terreno(E, 50, 170, 13, 84, alt, lambda x, y, z, s: np.where((z > .5)[..., None], L_('#4d7f36') * (.6 + .7 * fb(x, y, .06, 3, 2))[..., None], ar), HOJA)
    PAL = ('#f2c14e', '#ef6f5a', '#4fb3bf', '#f4efe2', '#8fc46a', '#e88fb0', '#5a86d0', '#f29a4a')
    for i in range(170):
        j, k = int(r.integers(1, 9)), int(r.integers(0, X.shape[1])); x, y, h = X[j, k], Y[j, k], Z[j, k]
        if h < 2.5 or y > 34: continue
        a = math.atan2(y, x); w, d_, hh = r.uniform(4.5, 7), r.uniform(4.5, 6.5), r.uniform(3.4, 7.2); c = L_(r.choice(PAL)); E.caja((x, y, h - 3), (w, d_, hh + 3), c, LISO, a); E.caja((x, y, h + hh), (w + .7, d_ + .7, .35), L_('#a8583a'), MADERA, a)
        for s in (-1, 1):
            for v in range(int(hh // 3.0)): q_ = Matrix.Rotation(a, 3, 'Z') @ Vector((-w / 2 - .03, s * d_ * .24, .9 + 3.0 * v)); E.caja((x + q_.x, y + q_.y, h + q_.z), (.12, 1.0, 1.35), bl if r.random() < .5 else L_('#2a4a5a'), LISO, a)
    for x, y in [(-14 + 0 * i, 0) for i in range(0)] + [(s * (28 + 5.5 * i + r.uniform(-1, 1)), 36.5 + r.uniform(-3, 3)) for s in (-1, 1) for i in range(7)] + [(r.uniform(-13, 13) + 8 * s, 38.5) for s in (-2, 2)]: palmera(E, x, y, r.uniform(8, 12.5), L_('#3f8a34'), L_('#8a6a48'), r)
# ---------- Cráter: gradas talladas en basalto, volcanes con surcos de lava y puentes de roca ----------
def volcan(E):
    r = E.r; ro, os_, gr, la, ce = (L_(h) for h in ('#5a4a45', '#2c2423', '#77655c', '#ff5a10', '#8a5a48')); C = Ovalo(23, 30, 8); K, d, z = grada(E, C, 1.05, 0, 9, gr, lambda u, v: L_('#7a2016') if int(u * 40) % 3 else L_('#e0641c'), borde=os_ * 1.5, m=ROCA, pasillo=10.5, alza=(.42, .56), fondo=.92, lleno=.80)
    muro(E, C, K, d, z, z + 1.3, os_ * 1.8, ROCA); N = 46
    for i in range(N):          # corona de columnas hexagonales de basalto
        t = C.L * i / N
        for k in range(4): p = pt(C, t + r.uniform(-1.6, 1.6), d + r.uniform(.5, 4.2), 0); h = z + r.uniform(1.0, 7.0) * (.55 + .45 * sen(i * 1.7)) + 1; E.torno(p[0], p[1], [(1.05, 0, os_ * r.uniform(1.4, 2.2)), (1.0, h, ro * r.uniform(.9, 1.3)), (0, h + .12, gr)], 6, ROCA, r.uniform(0, 1), suave=False)
        if i % 4 == 0:          # braseros
            p = pt(C, t, d - .1, z + 1.2); E.torno(p[0], p[1], [(.32, z + .2, os_), (.26, z + 2.6, os_), (.85, z + 3.3, os_ * 1.6), (.8, z + 3.45, os_)], 10, LISO); E.torno(p[0], p[1], [(.70, z + 3.4, la, 1.), (.5, z + 4.0, L_('#ff9a30'), 1.), (0, z + 4.9, L_('#ffd070'), 1.)], 8, LAVA)
    vallas_led(E, Ovalo(22, 29, 6), L_('#ff4a10'), -1.0)
    for x0, y0, w, h, g in ((0, 41, 15, 15, 0), (0, -41, 15, 13, 0)):          # arco natural de roca detrás de cada portería
        G = []
        for j in range(9):
            b = PI2 * j / 8; f = []
            for i in range(19): a = math.pi * i / 18; q = 3.0 + 1.1 * sen(a * 2 + 1); R = (w + q * .55 * cos(b), h + q * .55 * cos(b)); n = 1 + .10 * (fb(np.array([i * 1.1]), np.array([cos(b) * 2 + y0]), .8, 3, 5)[0] * 2 - 1); f.append((x0 + R[0] * cos(a) * n, y0 + q * .8 * sen(b) + 1.2 * sen(a * 3), R[1] * sen(a) * n + z * .3))
            G.append(f)
        E.macizo = True; E.rejilla(G[::-1], lambda i, j: ro * (1.0 + .25 * sen(i * 2.1 + j)), ROCA); E.macizo = False
    P0 = ((26, 128, 62, 58), (-92, 96, 46, 40), (110, -60, 52, 44), (-60, -130, 60, 50)); cono = lambda x, y: np.max([np.where(np.hypot(x - a, y - b) < R * .16, h * .86, h * np.clip(1.10 - np.hypot(x - a, y - b) / R, 0, 1) ** 1.7 * 1.0) for a, b, R, h in P0], 0)
    def alto(x, y, k): c = cono(x, y); s = fb(x, y, .035, 5, 2, True); return 2.4 * k ** .3 + c * (.86 + .22 * s) + (5 + 15 * k) * fb(x, y, .024, 5, 8, True) ** 2 * np.clip(k * 5, 0, 1)
    surco = lambda x, y, z: np.max([ss(.055, .0, np.abs(((np.arctan2(y - b, x - a) + .22 * np.sin(np.hypot(x - a, y - b) * .16 + i * 2) + i * .7) % (PI2 / 3)) - PI2 / 6)) * ss(R * 1.05, R * .2, np.hypot(x - a, y - b)) for i, (a, b, R, h) in enumerate(P0)] + [ss(.17, .10, np.hypot(x - a, y - b) / R) for a, b, R, h in P0], 0)
    terreno(E, 40, 235, 30, 150, alto, lambda x, y, z, s: (ro * .8 + (gr - ro) * .5 * ss(.2, .8, fb(x, y, .05, 4, 6))[..., None]) * (.8 + .5 * fb(x, y, .12, 3, 1))[..., None], ROCA); X, Y, Z = None, None, None
    for a, b, R, h in P0:          # ríos de lava pegados a la ladera
        for i in range(5):
            t0 = PI2 * i / 5 + a; G = []
            for q in np.linspace(.05, .98, 16): t = t0 + .28 * sen(q * 5 + i) ; w = (.045 + .05 * q) / (q + .12) * .35; f = []
            G = [[(a + R * q * cos(t0 + .28 * sen(q * 5 + i) + e * w_), b + R * q * sen(t0 + .28 * sen(q * 5 + i) + e * w_), 0) for e in (-1, 0, 1)] for q in np.linspace(.05, .98, 18) for w_ in ((.05 + .010 / (q + .05)),)]
            H = np.array(G); zz = alto(H[..., 0], H[..., 1], np.clip((np.hypot(H[..., 0], H[..., 1]) - 40) / 195, 0, 1) ** .8) + .9 + np.array((-.8, .5, -.8)); E.rejilla([[(H[j, i_, 0], H[j, i_, 1], zz[j, i_]) for i_ in range(3)] for j in range(len(H))], la, LAVA, luz=lambda i_, j: 1. if i_ == 1 else .45)
        for k in range(7): esfera(E, a + r.uniform(-7, 7) + k * 3.2, b + r.uniform(-4, 4), h * .95 + 7 + 6.5 * k, 6 + 2.6 * k, L_('#4a3a3a') * (1.0 + .10 * k), 12, 7, NIEVE if False else LISO, 0, .5, k)
# ---------- Bahía Glaciar: tribunas nórdicas de madera, techos nevados, arco de hielo y fiordo ----------
def glaciar(E):
    r = E.r; ma, ni, hi, az, ho = (L_(h) for h in ('#8a5c38', '#eef5fb', '#9fd4ee', '#3f8fc8', '#a9b4bd')); LL = (Recta((21, 30), (-21, 30)), Recta((23, -25), (23, 25)), Recta((-23, 25), (-23, -25)), Recta((-21, -30), (21, -30)))
    for q, C in enumerate(LL):
        K, d, z = grada(E, C, 1.05, 0, 12, ho, lambda u, v: L_('#1f6fb0') if v < .5 else L_('#d8e8f4'), borde=ma, pasillo=9.6, alza=(.36, .52), lleno=.84); tapas(E, C, 0, 1.05, 12, .82, (.36, .52), 0, ma, MADERA); muro(E, C, K, d, z, z + 4.2, ma, MADERA); n = [(C.L * i / 12, C.L * (i + 1) / 12, 0) for i in range(12)]; zt = z + 4.4; techo(E, C, n, 1.6, zt + 3.4, d + .8, zt, L_('#6e4a2e'), MADERA, .4, ma)
        franja(E, C, n, 1.35, zt + 3.55, d + 1.1, zt + .15, ni, NIEVE)          # cubierta de nieve con su cornisa y carámbanos
        franja(E, C, n, 1.35, zt + 3.55, 1.35, zt + 4.15, ni, NIEVE); franja(E, C, n, 1.35, zt + 4.15, d + 1.1, zt + .75, ni, NIEVE)
        for i in range(int(C.L * 1.1)): t = r.uniform(.2, C.L - .2); l = r.uniform(.3, 1.25); p = pt(C, t, 1.42, zt + 3.55); E.tubo(p, (p[0], p[1], p[2] - l), .075, hi, 4, NIEVE, .008)
        for i in range(9):          # pórticos de madera laminada
            t = C.L * i / 8; g = [pt(C, t, d + .4, 0), pt(C, t, d + .4, zt - .4), pt(C, t, d * .55, zt + 1.6), pt(C, t, 1.8, zt + 3.2)]
            for a, b in zip(g, g[1:]): E.tubo(a, b, .20, ma * 1.15, 4, MADERA)
            E.tubo(pt(C, t, d + .4, zt - 2.6), pt(C, t, d * .55, zt + 1.6), .11, ma, 4, MADERA)
    vallas_led(E, Ovalo(22, 29, 3), L_('#1aa8ff'), -1.0)
    G = []          # arco de hielo
    for j in range(13):
        b = PI2 * j / 12; f = []
        for i in range(31): a = math.pi * i / 30; q = 5.2 - 2.0 * sen(a) ** 2; n = 1 + .16 * (fb(np.array([i * .9 + cos(b) * 1.4]), np.array([sen(b) * 1.4]), .7, 4, 3)[0] * 2 - 1); f.append(((40 + q * cos(b)) * cos(a) * n, 74 + q * 1.3 * sen(b), (33 + q * cos(b)) * sen(a) * n - 1))
        G.append(f)
    E.macizo = True; E.rejilla(G[::-1], lambda i, j: hi * (1 - .35 * (j % 3 == 0)) if j % 2 else ni, NIEVE); E.macizo = False
    E.rejilla([[(x, y, .10) for x in np.linspace(-150, 150, 12)] for y in (50, 62, 80, 105, 140, 180)], L_('#0c4a6e'), AGUA)
    for i in range(16):          # témpanos
        x, y = r.uniform(-75, 75), r.uniform(58, 125); q = r.uniform(2, 6.5); esfera(E, x, y, .2, q, ni * .97 if i % 3 else hi, 9, 6, NIEVE, 0, .75, i)
    def alto(x, y, k): a = np.arctan2(y, x); val = np.clip(np.abs(((a - math.pi / 2 + math.pi) % PI2) - math.pi) / .55 - .55, 0, 1); val = val * val * (3 - 2 * val); c = fb(x, y, .014, 6, 11, True); return (3 * k ** .4 + (12 + 88 * k ** .85) * c ** 1.7) * np.maximum(val, np.clip((k - .62) * 2.6, 0, 1) * .8) - 1.2 * (1 - val)
    terreno(E, 48, 250, 30, 144, alto, lambda x, y, z, s: np.where((s > .95 + .5 * fb(x, y, .06, 3, 3))[..., None], L_('#5c6a78') * (.7 + .6 * fb(x, y, .09, 3, 5))[..., None], ni * (.92 + .08 * fb(x, y, .2, 2, 5))[..., None]), NIEVE)
    for i in range(120):          # abetos nevados
        a = r.uniform(0, PI2); R = r.uniform(49, 74); x, y = R * cos(a), R * sen(a)
        if abs(x) < 42 and y > 30: continue
        h = r.uniform(5, 11); k = np.clip((R - 48) / 202, 0, 1) ** .8; z0 = float(alto(np.array([x]), np.array([y]), np.array([k]))[0]) - .4; E.tubo((x, y, z0), (x, y, z0 + h * .3), .18, ma, 4, MADERA)
        for q in range(3): c = L_('#2d5a48'); w = h * (.24 - .055 * q); b0 = z0 + h * (.16 + .26 * q); E.torno(x, y, [(w, b0, ni if q % 2 else c), (w * .55, b0 + h * .20, c), (0, b0 + h * .40, ni)], 7, HOJA)
# ---------- Palacio Real: patio de mármol con arcadas, balcones con público, jardines y cúpula ----------
def palacio(E):
    r = E.r; pi_, so, oro, ro, te, ve = (L_(h) for h in ('#efe3c8', '#cdb48a', '#e8a628', '#8a1230', '#3f6f86', '#2c6a35')); som = L_('#5a4634')
    for q, C in enumerate((Recta((20, 30), (-20, 30)), Recta((23, -26), (23, 26)), Recta((-23, 26), (-23, -26)), Recta((-20, -30), (20, -30)))):
        K, d, z = grada(E, C, 1.05, 0, 8, pi_ * .92, lambda u, v: ro if int(u * 30) % 2 else L_('#a81a3c'), borde=pi_, m=MARMOL, pasillo=8.6, alza=(.36, .44), lleno=.84); tapas(E, C, 0, 1.05, 8, .82, (.36, .44), 0, pi_, MARMOL); P = lambda t, dd: pt(C, t, dd, 0)[:2]; n = round(C.L / 4.3)
        zb = z + 5.2; arcos(E, P(-3.0, d + 1.6), P(C.L + 3.0, d + 1.6), 0, zb, n, pi_, som, 2.4, .62, .84, clave=oro); franja(E, C, K, d, z, d + 1.7, z, so, MARMOL)
        W = Recta(P(-3.0, d + 1.6), P(C.L + 3.0, d + 1.6)); k = [(W.L * i / 14, W.L * (i + 1) / 14, 0) for i in range(14)]
        # balcón corrido con balaustrada y gente
        franja(E, W, k, -1.1, zb, 2.6, zb, so, MARMOL); franja(E, W, k, -1.1, zb - .45, -1.1, zb + .12, oro, LISO); franja(E, W, k, -1.1, zb - .45, 0, zb - .45, pi_ * .8, MARMOL, 0, True); franja(E, W, k, -1.05, zb + .95, -.8, zb + .95, pi_, MARMOL); franja(E, W, k, -1.07, zb + .82, -1.07, zb + 1.0, pi_, MARMOL)
        for i in range(int(W.L / .55)): p = pt(W, (i + .5) * .55, -.93, 0); E.tubo((p[0], p[1], zb + .1), (p[0], p[1], zb + .84), .085, pi_, 4, LISO)
        for i in range(int(W.L / .75)):
            if r.random() < .78: E.gente.append(pt(W, (i + .5) * .75 + r.uniform(-.15, .15), -.45, zb))
        # segunda planta: ventanas altas entre pilastras, cornisa dorada y tejado
        z2 = zb + 7.0; franja(E, W, k, 2.6, zb, 2.6, z2, pi_, MARMOL); w = W.L / n
        for i in range(n): t = (i + .5) * w; a = math.atan2(W.u[1], W.u[0]); g = lambda dd, zz: pt(W, t, dd, zz); E.caja(g(2.55, zb + .3), (1.7, .22, 4.3), so, LISO, a); E.caja(g(2.45, zb + .5), (1.3, .20, 3.9), te, VIDRIO if False else LISO, a, .22); E.caja(g(2.42, zb + 2.6), (1.4, .22, .10), pi_, LISO, a); E.caja(g(2.40, zb + 4.6), (2.1, .5, .28), oro, LISO, a); E.caja(pt(W, i * w, 2.5, zb), (.62, .34, 7.0), pi_ * 1.04, MARMOL, a)
        franja(E, W, k, 1.9, z2, 1.9, z2 + .7, oro, LISO); franja(E, W, k, 1.9, z2, 2.7, z2, oro * .8, LISO, 0, True); franja(E, W, k, 1.95, z2 + .7, 8.5, z2 + 4.0, te, MADERA)
        for i in range(0, n + 1, 2):          # estandartes
            c = pt(W, i * w, 1.95, 0); u = W.u; h0, h1 = zb - 1.0, zb - 4.6; dn = -W.n * 2.15; b = [(c[0] + dn[0] + u[0] * a, c[1] + dn[1] + u[1] * a, h) for a, h in ((-.62, h0), (.62, h0), (.62, h1), (0, h1 - .6), (-.62, h1))]; E.cara(b, ro, LONA, 0, 0, True); b2 = [(c[0] + dn[0] * 1.02 + u[0] * .34 * cos(a), c[1] + dn[1] * 1.02 + u[1] * .34 * cos(a), (h0 + h1) / 2 + .34 * sen(a)) for a in np.linspace(0, PI2, 9)[:-1]]; E.cara(b2, oro, LISO, .2, 0, True)
    vallas_led(E, Ovalo(22, 29, 3), L_('#c8901c'), -1.0)
    for sx in (-1, 1):          # torres de esquina
        for sy in (-1, 1): x, y = sx * 33.5, sy * 40.5; E.torno(x, y, [(5.2, 0, pi_), (5.0, 24, pi_)], 20, MARMOL); E.torno(x, y, [(5.6, 24, oro), (5.6, 24.8, oro)], 20); E.torno(x, y, [(4.2, 24.8, te, .12), (4.2, 28, te, .12)], 16); [E.tubo((x + 4.6 * cos(a), y + 4.6 * sen(a), 24.8), (x + 4.6 * cos(a), y + 4.6 * sen(a), 28), .28, pi_, 6) for a in np.linspace(0, PI2, 11)[:-1]]; E.torno(x, y, [(5.4, 28, oro), (5.4, 28.7, oro)], 20); E.cupula(x, y, 28.7, 5.0, 6.4, te, 24, 6, LISO, oro); E.tubo((x, y, 35), (x, y, 39), .16, oro, 6, LISO, .03)
    for s, y0 in ((1, 74), (-1, -74)):          # cuerpo central con la gran cúpula
        E.caja((0, y0, 0), (64, 22, 25), pi_, MARMOL); arcos(E, (31, y0 - s * 11.1) if s > 0 else (-31, y0 - s * 11.1), (-31, y0 - s * 11.1) if s > 0 else (31, y0 - s * 11.1), 13.5, 23.5, 13, pi_, te, .8, .56, .88, clave=oro, luz=.15); E.caja((0, y0, 25), (66, 24, 1.1), oro); [E.caja((-31 + 62 * i / 12, y0 - s * 11.4, 26.1), (.9, .9, 2.6), pi_, MARMOL) for i in range(13)]
        E.cara([(-12, y0 - s * 12, 26.1), (12, y0 - s * 12, 26.1), (0, y0 - s * 12, 32)], pi_, MARMOL); E.torno(0, y0, [(13.5, 26, pi_), (13.5, 29, pi_)], 32, MARMOL); E.torno(0, y0, [(11.4, 29, te, .15), (11.4, 36, te, .15)], 32); [E.tubo((12.6 * cos(a), y0 + 12.6 * sen(a), 29), (12.6 * cos(a), y0 + 12.6 * sen(a), 36), .55, pi_, 7) for a in np.linspace(0, PI2, 25)[:-1]]; E.torno(0, y0, [(13.8, 36, oro), (13.8, 37.2, oro), (12.8, 37.2, pi_), (12.8, 38.4, pi_)], 32); E.cupula(0, y0, 38.4, 12.6, 14.5, L_('#d99a22'), 32, 9, LISO, L_('#ffd15c')); E.torno(0, y0, [(2.0, 52.3, pi_), (2.0, 55.4, pi_), (2.4, 55.4, oro), (0, 59.5, oro)], 12)
    for s in (-1, 1):
        for y in np.linspace(-22, 22, 6): pass
        for a in np.linspace(-1.1, 1.1, 9): cipres(E, s * (47 + r.uniform(-1, 1)), 52 * a, r.uniform(15, 20), ve, r)
    for x, y in [(sx * (22.4 + .4), sy * 28.6) for sx in (-1, 1) for sy in (-1, 1)]: E.torno(x, y, [(.75, 0, so), (.55, .3, so), (.6, 1.0, pi_), (.95, 1.35, pi_)], 14, MARMOL); esfera(E, x, y, 2.1, 1.05, ve, 10, 7, HOJA, 0, .12)
    terreno(E, 100, 230, 6, 60, lambda x, y, k: 14 * k * fb(x, y, .013, 3, 6) + 2, lambda x, y, z, s: L_('#6f8a48') * (.7 + .6 * fb(x, y, .04, 3, 7))[..., None], HOJA)
# ---------- Estación Orbital: anfiteatro metálico bajo una cúpula geodésica, entre planetas y asteroides ----------
def orbital(E):
    r = E.r; me, os_, cy, ma, bl, na = (L_(h) for h in ('#8b93a6', '#2a3044', '#30d8ff', '#ff46c0', '#dfe5f2', '#ff8a2a')); C = Ovalo(23, 30, 14); K, d, z = grada(E, C, 1.05, 0, 9, me * .7, lambda u, v: L_('#5a2fd0') if int(u * 24) % 4 else L_('#22c8e8'), borde=os_, m=CHAPA, pasillo=10.4, alza=(.36, .48), lleno=.80); franja(E, C, K, d, z, d, z + .35, cy, LED, 1.); muro(E, C, K, d, z + .35, z + 3.2, os_ * 1.6, VIDRIO, .45); franja(E, C, K, d, z + 3.2, d - 2.6, z + 3.2, os_, CHAPA, 0, True); franja(E, C, K, d - 2.6, z + 3.1, d - 2.6, z + 3.5, ma, LED, 1.)
    K, d2, z2 = grada(E, C, z + 4.2, d - 2.4, 6, me * .7, lambda u, v: L_('#22c8e8') if int(u * 24) % 4 else L_('#5a2fd0'), borde=bl * .8, m=CHAPA, frente=.7, pasillo=10.4, alza=(.55, .64), lleno=.78, K=K); muro(E, C, K, d2, z2, z2 + 1.2, bl * .7, CHAPA); franja(E, C, K, d2, z2 + 1.2, d2, z2 + 1.55, cy, LED, 1.)
    vallas_led(E, Ovalo(22, 29, 12), L_('#18b8ff'), -1.0); N = 20
    for i in range(N):          # costillas de la cúpula
        t = C.L * i / N; p, n = C.en(t); b = np.array(pt(C, t, d2 + 1.6, 0)[:2]); ant = None
        for a in np.linspace(0, 1, 11):
            q = b * cos(a * math.pi / 2 * .80) ** .75; h = 2 + 36 * sen(a * math.pi / 2 * .80); x = (q[0], q[1], h)
            if ant: E.tubo(ant, x, .34, bl * .85, 5, CHAPA, .32)
            ant = x
    for h_, e in ((.28, .0), (.52, .0), (.76, .0), (1., 1)):          # anillos
        R = []; 
        for i in range(N): b = np.array(pt(C, C.L * i / N, d2 + 1.6, 0)[:2]); q = b * cos(h_ * math.pi / 2 * .80) ** .75; R.append((q[0], q[1], 2 + 36 * sen(h_ * math.pi / 2 * .80)))
        for i in range(N): E.tubo(R[i], R[(i + 1) % N], .24 if not e else .5, cy if e else bl * .8, 5, LISO, None, .9 if e else 0)
    for i in range(N // 2): t = C.L * (2 * i + 1) / N; torre_luz(E, *pt(C, t, d2 + .6, 0)[:2], z2 + 4.2, bl * .5, math.atan2(-(-C.en(t)[1][0]), -C.en(t)[1][1]) if False else math.atan2(C.en(t)[1][0], -C.en(t)[1][1]) + math.pi, 2, 5, False)
    # plataforma exterior: módulos, antenas y paneles
    for i in range(22):
        a = PI2 * i / 22 + .1; R = 52 + 4 * (i % 2); x, y = R * cos(a), R * 1.05 * sen(a); E.torno(x, y, [(4.2, 0, me * .8), (4.2, 4.5, me * .8), (3.4, 6.0, me * .9), (0, 6.6, me)], 12, CHAPA); E.torno(x, y, [(4.25, 2.4, cy if i % 3 else na, 1.), (4.25, 2.8, cy if i % 3 else na, 1.)], 12)
        if i % 3 == 0: E.tubo((x, y, 6), (x, y, 17), .16, bl, 5); E.torno(x, y, [(.0, 14.2, bl), (2.6, 15.8, bl)], 12)
        if i % 3 == 1:
            q = Matrix.Rotation(a + math.pi / 2, 3, 'Z'); E.tubo((x, y, 6), (x, y, 11), .2, bl, 5)
            for s in (-1, 1): E.cara([tuple(Vector((x, y, 11)) + q @ Vector(v)) for v in ((s * .8, 0, -1.6), (s * 9, 0, -1.6), (s * 9, .9, 1.6), (s * .8, .9, 1.6))], L_('#1b3a8a'), VIDRIO, .0, 0, True)
    for x, y, h, R, c, l, an in ((95, 215, 78, 52, '#c07ae0', .22, True), (-170, 120, 60, 24, '#4a9ae0', .22, False), (-90, -230, 95, 34, '#e0a860', .20, False), (190, -90, 46, 15, '#e07a5a', .2, False)):
        esfera(E, x, y, h, R, L_(c), 40, 24, GAS, l)
        if an:
            u, v = Vector((1, .25, .18)).normalized(), Vector((-.10, .55, -.42)).normalized(); M_ = 72
            for k0, k1, c2, lz in ((1.35, 1.56, '#e8d8f0', .30), (1.60, 1.74, '#b89ad0', .22), (1.80, 2.10, '#d8c0e8', .26)):
                for i in range(M_): a, b = PI2 * i / M_, PI2 * (i + 1) / M_; f = lambda t, k: tuple(Vector((x, y, h)) + (u * cos(t) + v * sen(t)) * R * k); E.cara([f(a, k0), f(b, k0), f(b, k1), f(a, k1)], L_(c2), LISO, lz, 0, True)
    for i in range(34): a = r.uniform(0, PI2); R = r.uniform(85, 165); esfera(E, R * cos(a), R * sen(a), r.uniform(8, 80), r.uniform(1.6, 6.5), L_(r.choice(('#6a6470', '#7a6a60', '#5a5e70'))), 10, 7, ROCA, .05, .8, i)
OBRAS = dict(catedral=catedral, nova=nova, puerto=puerto, volcan=volcan, glaciar=glaciar, palacio=palacio, orbital=orbital)
if __name__ == '__main__':
    for n in sys.argv[1:] or OBRAS: limpia(); E = Obra(sum(map(ord, n))); OBRAS[n](E); termina(E, n)
