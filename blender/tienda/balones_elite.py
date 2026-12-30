"""Diez balones de competición, con la construcción de los de verdad: cada uno parte la esfera de otra manera, con su costura, su microtextura,
   su marca impresa y su válvula. Devuelven lo mismo que los de balones.py.
   python blender/tienda/balones_elite.py [clasico alas brisa nevada nocturno sala potrero copa tricolor playa]"""
import balones as B
from balones import *
from PIL import ImageDraw, ImageFont
Z = lambda D: 0 * D[..., 0]
lis = lambda D, h: np.ones(D.shape) * rgb(h)
FUENTE = os.path.join(RAIZ, 'assets', 'fuentes')
CUB = uni([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]); OCT = uni([(a, b, c) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]); TET = uni([(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)])
C24 = uni([p for a in (-1, 1) for b in (-1, 1) for c in (-1, 1) for p in ((a, b, c * 2.05), (a, b * 2.05, c), (a * 2.05, b, c))])
def medios(S, lim):
    """punto medio de cada par de paneles vecinos"""
    return uni([S[i] + S[j] for i in range(len(S)) for j in range(i) if S[i] @ S[j] > lim])
R30 = medios(ICO, .4)
def curva(D, M, ang, r):
    """dobla la costura en S: gira la esfera alrededor de cada punto medio, y el giro se apaga con la distancia. r no puede pasar de la mitad de lo que separa dos puntos: si se pisan, la costura se corta"""
    d, i = cKDTree(M).query(D); m = M[i]; a = ang * (1 - ss(0, r, d)); c, s = np.cos(a)[..., None], np.sin(a)[..., None]; return D * c + np.cross(m, D) * s + m * (m * D).sum(-1)[..., None] * (1 - c)
def eje(n, giro=0.):
    n = np.array(n, float); n /= np.linalg.norm(n); u = np.cross((0, 0, 1) if abs(n[2]) < .95 else (0, 1, 0), n); u /= np.linalg.norm(u); v = np.cross(n, u); c, s = math.cos(giro), math.sin(giro); return u * c + v * s, v * c - u * s, n
def fuente(t):
    from fontTools.ttLib import TTFont; import tempfile
    f = os.path.join(FUENTE, 'archivo.woff2'); d = os.path.join(tempfile.gettempdir(), 'kr_archivo_%d.ttf' % os.getpid())
    if not os.path.exists(d): q = TTFont(f); q.flavor = None; q.save(d)
    F = ImageFont.truetype(d, t)
    try: F.set_variation_by_axes([900 if a['name'] in (b'Weight', 'Weight') else a['maximum'] for a in F.get_variation_axes()])
    except Exception: pass
    return F
def letrero(txt, sub='', esc=1.):
    """marca impresa: un balón con estela, el nombre y la línea de medidas"""
    im = Image.new('L', (900, 300)); d = ImageDraw.Draw(im); F = fuente(118); F = fuente(int(118 * min(1, 850 / d.textlength(txt, F)))); w = d.textlength(txt, F); d.text((450 - w / 2, 64), txt, 255, F)
    if sub: f = fuente(40); f = fuente(int(40 * min(1, 850 / d.textlength(sub, f)))); w = d.textlength(sub, f); d.text((450 - w / 2, 206), sub, 255, f)
    return np.asarray(im, np.float32) / 255
def sello(D, n, giro, ancho, im):
    """proyecta una impresión sobre la esfera, centrada en n; devuelve su máscara"""
    u, v, w = eje(n, giro); z = D @ w; x, y = D @ u / np.maximum(z, .2), D @ v / np.maximum(z, .2); H_, W_ = im.shape; px, py = (x / ancho + .5) * W_, (.5 - y / ancho * W_ / H_) * H_; ok = (z > .5) & (px >= 0) & (px < W_ - 1) & (py >= 0) & (py < H_ - 1); px, py = np.clip(px, 0, W_ - 2), np.clip(py, 0, H_ - 2); i, j = px.astype(int), py.astype(int); f, g = px - i, py - j
    return ok * ((im[j, i] * (1 - f) + im[j, i + 1] * f) * (1 - g) + (im[j + 1, i] * (1 - f) + im[j + 1, i + 1] * f) * g)
def valvula(D, n, h, c, tono):
    d = np.arccos(np.clip(D @ (np.array(n) / np.linalg.norm(n)), -1, 1)); h = h - ss(.022, .018, d) * .25 - ss(.0105, .007, d) * 1.0; c = mezcla(c, ss(.026, .023, d) * ss(.018, .021, d), rgb(tono), .8); return h, mezcla(c, ss(.011, .008, d), rgb('#15161a'))
_px = {}
def poros(D, n, r, s=3):
    """microtextura: n hoyuelos o granos repartidos por igual; 1 en el centro de cada uno"""
    k = (D.shape, n, s)
    if k not in _px: _px[k] = cKDTree(fib(n, .0015, s)).query(D)[0]
    return np.clip(1 - _px[k] / r, 0, 1)
cos_ = lambda e, a=.09, p=.9, s=1.4, w=.012: -p * (1 - lleno(e, 1, a)) - s * ss(w, .0, e)          # panel acolchado y costura
def sucio(D, c, k=.06, s=70): return c * (1 - k * ss(.45, .75, fbm3(D * 5, 4, s)))[..., None]          # blanco usado, no de plástico

def clasico(D):
    """treinta y dos paneles de cuero cosidos a mano: pentágonos negros, hexágonos blancos y la puntada hundida a los dos lados"""
    S = np.concatenate([ICO, DOD]); w = np.array([0.] * 12 + [.0235] * 20); k, e = paneles(D, S, w); pe = k < 12; u, v = local(D, S, k); gr = paneles(D, fib(6400, .010, 13))[1]; g = np.clip(gr / .012, 0, 1); n = fbm3(D * 7, 4, 61); h = cos_(e, .125, 1.25, 1.5, .013) + (g - .5) * .13 + (n - .5) * .3
    pu = ss(.0055, .0025, np.abs(e - .0165)) * (np.sin((u * .9 + v * 1.4) * 330) > -.35); h -= ss(.010, .004, np.abs(e - .0165)) * .35; h += pu * .45; c = np.where(pe[..., None], rgb('#1b1c20'), rgb('#f1efe8')); c = c * (.90 + .10 * g + .10 * (n - .5))[..., None]; c = mezcla(c, ss(.5, .8, fbm3(D * 11, 4, 9)) * ~pe, rgb('#cfc9ba'), .35); c = mezcla(c, pu, np.where(pe[..., None], rgb('#8b8b8f'), rgb('#d8d3c6'))); c = mezcla(c, ss(.011, .002, e), rgb('#0c0c0f'), .85)
    p = DOD[np.argmin(np.abs(DOD @ np.array([.3, -.9, .3]) - .97))]; m = sello(D, p, .12, .50, letrero('KEEPER RUSH', 'COSIDO A MANO · TALLA 5')); c = mezcla(c, m * ~pe, rgb('#24262c'), .9); h, c = valvula(D, DOD[(np.argmax(DOD @ p) + 7) % 20], h, c, '#8a877d'); return h, c, .50 + .12 * n - .10 * pe, Z(D), Z(D)
def alas(D):
    """cuatro alas curvas unidas en caliente: casi sin costuras, con hoyuelos y dos cintas impresas que se persiguen"""
    M = medios(TET, -.9); Q = curva(D, M, 1.25, .78); k, e = paneles(Q, TET); u, v = local(Q, TET, k); h = -1.0 * ss(.016, .0, e) - .35 * (1 - lleno(e, 1, .05)); po = poros(D, 7000, .013); lib = ss(.03, .06, e); h -= po ** .7 * .24 * lib; c = lis(D, '#f4f6f7'); r = np.hypot(u, v); a = np.arctan2(v, u); f = ((a * 3 + 4.2 * r + k) / (2 * math.pi)) % 1; an = ss(.10, .30, e)
    ci = ss(.0, .03, f) * ss(.36, .33, f) * ss(.075, .083, e) * ss(.46, .44, e); c = mezcla(c, ci, np.where((f < .24)[..., None], rgb('#d2122e'), rgb('#14161c'))); fi = ss(.010, .006, np.abs(f - .42)) * ss(.075, .083, e) * ss(.46, .44, e); c = mezcla(c, fi, rgb('#d2122e')); tr = ss(.40, .60, f) * ss(.95, .70, f) * ss(.10, .14, e); pt = poros(D, 7000, .013) > (1 - tr * .75); c = mezcla(c, pt * tr, rgb('#8d99a6'), .75)
    c = mezcla(c, ss(.40, .52, e) * ss(.60, .55, e) * 0, 0); c = mezcla(c, ss(.010, .002, e), rgb('#8b929a')); m = sello(D, TET[1], .5, .62, letrero('KEEPER RUSH', 'MATCH PRO · FUSIÓN TÉRMICA')); c = mezcla(c, ss(.27, .25, r) * (k == 1), rgb('#f4f6f7')); c = mezcla(c, m, rgb('#14161c')); h, c = valvula(D, TET[2], h, c, '#d2122e'); return h, sucio(D, c, .03), .40 + .10 * po, Z(D), Z(D)
def brisa(D):
    """seis paneles en aspa con costura en S profunda y trazos de pincel en azul, turquesa y naranja"""
    M = medios(CUB, -.5); Q = curva(D, M, 1.25, .52); k, e = paneles(Q, CUB); u, v = local(Q, CUB, k); r = np.hypot(u, v); a = np.arctan2(v, u); h = cos_(e, .07, .7, 1.5, .014); po = poros(D, 5200, .015, 5); h += po ** 1.4 * .20 * ss(.03, .05, e); c = lis(D, '#f7f8f5'); br = fbm3(np.stack([r * 6, a * .8 + k, e * 40], -1), 4, 12); P = np.stack([rgb(x) for x in ('#123a8c', '#0fa3a3', '#f07d1a')])[k // 2]; P2 = np.stack([rgb(x) for x in ('#0fa3a3', '#f07d1a', '#123a8c')])[k // 2]
    bo = e + (br - .5) * .05; b1 = ss(.030, .040, bo) * ss(.155, .135, bo); s4 = ss(-.25, .10, np.cos(2 * a + 1.2 * r + k)); c = mezcla(c, b1 * s4, P); b2 = ss(.170, .180, bo) * ss(.225, .210, bo) * ss(.1, .45, np.cos(2 * a + 1.8 * r + k)); c = mezcla(c, b2, P2); se = ss(.30, .55, br) * b1 * s4; c = mezcla(c, se * ss(.6, .7, fbm3(np.stack([r * 40, a * 2, e * 90], -1), 2, 3)), rgb('#f7f8f5'), .55)
    c = mezcla(c, ss(.012, .003, e), rgb('#59636e')); m = sello(D, CUB[3], .25, .60, letrero('KEEPER RUSH', 'BRISA · SEIS PANELES')); c = mezcla(c, m, rgb('#123a8c')); h, c = valvula(D, CUB[0], h, c, '#0fa3a3'); return h, sucio(D, c, .03), .43 + .06 * br, Z(D), Z(D)
def nevada(D):
    """alta visibilidad para la nieve: amarillo flúor en veinticuatro cometas, galones violeta que giran en cada esquina y grano grueso para que no resbale"""
    k, e = paneles(D, C24); q = poros(D, 2600, .024, 8); gr = ss(.028, .045, e); h = cos_(e, .075, .85, 1.5, .014) + q ** .8 * .42 * gr; c = lis(D, '#e3ef1f'); i = np.argmax(D @ OCT.T, -1); u, v = local(D, OCT, i); r, a = np.hypot(u, v), np.arctan2(v, u); f = ((a / (2 * math.pi) * 3 + r * 1.15) % 1); la = np.abs(f - .5) * 2; g = (la * .10 + r - .06); vi = ss(.0, .012, g - .10) * ss(.30, .288, g) * ss(.80, .76, la); c = mezcla(c, vi, rgb('#4b1c94')); n1 = ss(.0, .010, g - .325) * ss(.365, .355, g) * ss(.80, .76, la); c = mezcla(c, n1, rgb('#ff5a1f'))
    tr = vi * ss(.18, .30, g) * (q > .45); c = mezcla(c, tr, rgb('#e3ef1f'), .85); c = c * (.86 + .16 * (1 - q * .7))[..., None]; fr = fbm3(D * 34, 3, 12); c = mezcla(c, ss(.62, .80, fr) * ss(.5, .7, fbm3(D * 4, 3, 3)), rgb('#ffffff'), .45)
    c = mezcla(c, ss(.013, .003, e), rgb('#4a4f10')); m = sello(D, CUB[3], 0, .52, letrero('KEEPER RUSH', 'NIEVE · ALTA VISIBILIDAD')); c = mezcla(c, m, rgb('#2a0f55')); h, c = valvula(D, CUB[1], h, c, '#4b1c94'); return h, c, .52 - .08 * q, Z(D), Z(D)
def cubo_(D): return np.abs(D).max(-1)
def nocturno(D):
    """doce pentágonos con surcos aerodinámicos que siguen el vuelo; grafito mate con vivos lima para jugar de noche"""
    M = medios(ICO, .4); Q = curva(D, M, .75, .312); k, e = paneles(Q, ICO); u, v = local(Q, ICO, k); r = np.hypot(u, v); a = np.arctan2(v, u) + az(k) * 6.28; h = cos_(e, .07, .7, 1.3, .013); w = a + 1.9 * r; f = (w / (2 * math.pi) * 5) % 1; su = ss(.075, .02, np.abs(f - .5) * r / .25) * ss(.10, .14, r) * ss(.035, .060, e); h -= su * 1.0; t = poros(D, 8200, .012, 4); h -= t * .10; c = lis(D, '#2a2e35'); c = mezcla(c, ss(.30, .10, r), rgb('#3c424c'), .8); c = mezcla(c, su, rgb('#b8f21a')); pa = ss(.018, .012, np.abs(e - .045)) * (f > .62) * (f < .92); c = mezcla(c, pa, rgb('#eef2ee')); pun = (t > .55) * ss(.12, .26, r) * ss(.06, .1, np.abs(f - .5)); c = mezcla(c, pun, rgb('#5a626e'), .7)
    c = mezcla(c, ss(.011, .003, e), rgb('#0b0c0f')); m = sello(D, ICO[np.argmin(ICO @ np.array([-.1, .95, -.1]))], .1, .50, letrero('KEEPER RUSH', 'NOCTURNO · 12 PANELES')); c = mezcla(c, ss(.02, .4, m), rgb('#eef2ee')); h, c = valvula(D, ICO[4], h, c, '#b8f21a'); return h, c, .56 - .16 * su - .06 * t, Z(D), .16 * su
def sala(D):
    """balón de sala: treinta rombos de piel sintética afelpada, poco bote y tres colores que forman estrellas"""
    k, e = paneles(D, R30); i = np.argmax(D @ ICO.T, -1); di = np.arccos(np.clip((D * ICO[i]).sum(-1), -1, 1)); u, v = local(D, ICO, i); a = np.arctan2(v, u); n = fbm3(D * 46, 2, 5); n2 = fbm3(D * 14, 3, 6); h = cos_(e, .11, 1.1, 1.5, .013) + (n - .5) * .32; c = lis(D, '#f3ecdf'); kk = i % 3; col = np.stack([rgb(x) for x in ('#c8102e', '#0b4fa8', '#c8102e')])[kk]; c = mezcla(c, ss(.40, .385, di) * ss(.014, .018, e), col); c = mezcla(c, ss(.150, .140, di), rgb('#f3ecdf')); c = mezcla(c, ss(.095, .085, di), rgb('#0e1b36')); dd = np.arccos(np.clip((D @ DOD.T).max(-1), -1, 1)); c = mezcla(c, ss(.10, .092, dd) * ss(.014, .018, e), rgb('#f2b51d')); c = c * (.88 + .24 * (n - .5) + .08 * n2)[..., None]
    c = mezcla(c, ss(.012, .003, e), rgb('#3a3026')); j = np.argmin(np.abs(R30 @ np.array([.05, -.99, .05]) - 1)); m = sello(D, R30[j], .0, .36, letrero('KEEPER RUSH', 'SALA · BOTE BAJO')); c = mezcla(c, m, rgb('#0e1b36')); h, c = valvula(D, R30[(j + 9) % 30], h, c, '#c8102e'); return h, c, .74 + .14 * n, Z(D), Z(D)
def potrero(D):
    """balón de barrio: catorce paneles de caucho, pintura comida por el cemento y puntada gruesa por fuera"""
    S = np.concatenate([OCT, CUB]); w = np.array([.0] * 8 + [-.115] * 6); k, e = paneles(D, S, w); cu = k > 7; u, v = local(D, S, k); r = np.hypot(u, v); n, n2, n3 = fbm3(D * 6, 5, 40), fbm3(D * 24, 4, 41), fbm3(D * 60, 2, 42); q = poros(D, 3800, .019, 2); h = cos_(e, .10, 1.0, 1.9, .016) + q * .28 + (n2 - .5) * .35; pu = ss(.009, .005, np.abs(e - .026)) * (np.sin((u + v * 1.35) * 190) > -.1); h += pu * .75
    c = np.where(cu[..., None], rgb('#1f6b4a'), rgb('#e4d3a8')); c = mezcla(c, ~cu * ss(.012, .006, np.abs(r - .27)), rgb('#1f6b4a')); c = mezcla(c, ~cu * (r < .10) * ss(.10, .092, r), rgb('#c4501e')); c = mezcla(c, cu * ss(.095, .088, np.abs(u) + np.abs(v)), rgb('#e4d3a8')); ra = ss(.60, .72, n * .55 + n2 * .45 + .10 * (h > -.3)); goma = rgb('#6a635a'); c = mezcla(c, ra, goma, .85); c = mezcla(c, ss(.68, .74, n3) * ss(.42, .6, n), goma, .7); c = c * (.84 + .28 * n2)[..., None]; c = mezcla(c, pu, rgb('#f4ead2'), .95); c = mezcla(c, ss(.034, .012, e) * (1 - pu), rgb('#4a4032'), .55); c = mezcla(c, ss(.012, .003, e), rgb('#1d1913'))
    m = sello(D, OCT[1], .3, .44, letrero('KEEPER RUSH', 'POTRERO · TODO TERRENO')) * (1 - ra); c = mezcla(c, m * ~cu, rgb('#1f3d2f'), .9); h, c = valvula(D, OCT[4], h, c, '#1f3d2f'); h -= ra * .22; return h, c, .72 + .12 * ra, Z(D), Z(D)
def copa(D):
    """balón de final: ocho paneles triangulares con costura ondulada, blanco satinado, laureles champán y azul noche"""
    M = medios(OCT, .2); Q = curva(D, M, -.85, .52); k, e = paneles(Q, OCT); u, v = local(Q, OCT, k); r = np.hypot(u, v); a = np.arctan2(v, u); h = cos_(e, .065, .6, 1.3, .013); po = poros(D, 6400, .0135, 6); h -= po ** .8 * .16; c = lis(D, '#f6f4ee'); o = lis(D, '#c9a55a') * (.86 + .22 * fbm3(D * 9, 3, 4))[..., None]; me = Z(D)
    az_ = CUB[np.argmax(D @ CUB.T, -1)]; dz = np.arccos(np.clip((D * az_).sum(-1), -1, 1)); kc = np.argmax(D @ CUB.T, -1); x, y = local(D, CUB, kc); b = np.arctan2(y, x); rr = np.hypot(x, y)
    N = 26; q = b / (2 * math.pi) * N; j = np.floor(q); f = q - j - .5; la = np.maximum(np.abs(f) * 2 * math.pi / N * rr / .034, 0); ho = ss(1.0, .86, np.hypot((rr - .335 + .10 * f) / .050, la * 1.35)); an = ss(.0075, .005, np.abs(rr - .262)); az2 = ss(.250, .243, rr); es = np.abs(((b / (2 * math.pi) * 8) % 1) - .5) * 2; st = ss(.0, -.012, rr - (.075 + .125 * (es ** 1.6))); mo = np.clip(ho + an, 0, 1); c = mezcla(c, az2, rgb('#13224a')); c = mezcla(c, mo, o); c = mezcla(c, st, o); c = mezcla(c, ss(.052, .046, rr), rgb('#f6f4ee')); fi = ss(.006, .003, np.abs(e - .034)) * (rr > .40); c = mezcla(c, fi, o); me = np.clip(mo + st * (rr > .05) + fi, 0, 1) * .75; h += np.clip(mo + st, 0, 1) * .22
    c = mezcla(c, ss(.011, .003, e), rgb('#8d8676')); m = sello(D, uni([(1, -1, 1)])[0], .2, .56, letrero('KEEPER RUSH', 'FINAL · EDICIÓN OFICIAL')); c = mezcla(c, m, rgb('#13224a')); h, c = valvula(D, uni([(-1, -1, 1)])[0], h, c, '#c9a55a'); return h, c, .40 - .08 * me, me, Z(D)
def tricolor(D):
    """veinte triángulos de costura curva: cada vértice reúne cinco puntas de color, como un molino"""
    M = medios(DOD, .7); Q = curva(D, M, .85, .30); k, e = paneles(Q, DOD); i = np.argmax(D @ ICO.T, -1); u, v = local(D, ICO, i); r = np.hypot(u, v); a = np.arctan2(v, u); h = cos_(e, .075, .85, 1.4, .012); te = np.sin((D @ np.array([1, .3, .2])) * 330) * np.sin((D @ np.array([-.2, 1, .4])) * 330) * np.sin((D @ np.array([.1, -.3, 1])) * 330 + 1.2); h += te * .10; c = lis(D, '#f5f5f2'); f = ((a + 1.7 * r) / (2 * math.pi) * 5) % 1; an = .50 * np.clip(1 - (r / .50) ** 1.5, 0, 1); m = ss(.02, -.02, np.abs(f - .5) - an) * ss(.07, .085, r); col = np.stack([rgb(x) for x in ('#0a8f4e', '#e8b714', '#1746a2')])[i % 3]; c = mezcla(c, m, col); m2 = ss(.02, -.02, np.abs(f - .5) - an * .42) * ss(.17, .19, r); c = mezcla(c, m2, rgb('#f5f5f2')); c = mezcla(c, ss(.060, .052, r), col); c = mezcla(c, ss(.010, .003, e), rgb('#70757a'))
    p = DOD[np.argmin(DOD @ np.array([-.2, .95, -.1]))]; se = sello(D, p, .15, .42, letrero('KEEPER RUSH', 'MOLINO · 20 PANELES')); c = mezcla(c, se, rgb('#1746a2')); h, c = valvula(D, DOD[3], h, c, '#e8b714'); return h, sucio(D, c, .035), .45 + .05 * te, Z(D), Z(D)
def playa(D):
    """fútbol playa: diez gajos blandos con dos casquetes, coral, turquesa y arena, con salpicaduras y el poro lleno de sal"""
    lat = np.arcsin(np.clip(D[..., 2], -1, 1)); th = np.arctan2(D[..., 1], D[..., 0]) + .30 * np.sin(lat * 2); N = 10; q = th / (2 * math.pi) * N; f = q - np.floor(q); k = np.floor(q).astype(int) % N; cu = np.minimum(f, 1 - f) * 2 * math.pi / N * np.cos(lat); cas = np.abs(np.abs(lat) - 1.08); pol = np.abs(lat) > 1.08; e = np.where(pol, cas, np.minimum(cu, cas)); n = fbm3(D * 30, 3, 8); h = cos_(e, .15, 1.5, 1.5, .015) + (n - .5) * .34; co = np.stack([rgb(x) for x in ('#ff6b57', '#fff4de', '#16b5b0', '#fff4de', '#ffc13d')])[k % 5]; c = np.where(pol[..., None], rgb('#0d4f63'), co); ola = np.abs(lat + .16 * np.sin(th * 5)) ; c = mezcla(c, ~pol * ss(.115, .108, ola), rgb('#0d4f63')); c = mezcla(c, ~pol * ss(.060, .054, ola), rgb('#fff4de')); g = poros(D, 420, .05, 14); gi = cKDTree(fib(420, .06, 14)).query(D); gg = ss(.0, -.008, gi[0] - .006 - .020 * az(gi[1]) ** 3); c = mezcla(c, gg * ~pol * (ola > .13), rgb('#0d4f63'), .8); c = mezcla(c, ss(.60, .78, n) * ss(.4, .6, fbm3(D * 4, 3, 2)), rgb('#fffaf0'), .5)
    pu = ss(.0055, .003, np.abs(e - .022)) * (np.sin(np.where(pol, th * 60, lat * 170)) > -.2); h += pu * .4; c = mezcla(c, pu, rgb('#fffaf0'), .8); c = mezcla(c, ss(.013, .003, e), rgb('#0a3340'), .9); a0 = (np.floor(-math.pi / 2 / (2 * math.pi) * N) + .5) / N * 2 * math.pi; m = sello(D, (math.cos(a0), math.sin(a0), 0), 0, .62, letrero('KEEPER RUSH')); c = mezcla(c, m * (ola < .075) * 0, 0); d2 = np.arccos(np.clip(D[..., 2], -1, 1)); c = mezcla(c, ss(.30, .29, d2) * ss(.25, .26, d2), rgb('#ffc13d')); m = sello(D, (0, 0, 1), 0, .40, letrero('KR', 'PLAYA')); c = mezcla(c, m * (d2 < .25), rgb('#fff4de')); h, c = valvula(D, (0, 0, -1), h, c, '#ffc13d'); return h, c, .66 + .14 * n, Z(D), Z(D)
DISENOS = dict(clasico=clasico, alas=alas, brisa=brisa, nevada=nevada, nocturno=nocturno, sala=sala, potrero=potrero, copa=copa, tricolor=tricolor, playa=playa); B.DISENOS.update(DISENOS)
if __name__ == '__main__':
    for n in [n for n in DISENOS if n in sys.argv[1:] or not sys.argv[1:]]: B.hace(n); B.foto_balon(n)
