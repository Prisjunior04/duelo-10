"""Diez guayos profesionales: misma horma anatómica de guayos_pro.py, pero cada uno con su construcción (lengüeta plegada, correa, jaula, aletas, nervios de golpeo...),
   su planta de tacos y su cuello. python blender/tienda/guayos_elite.py [maestro halcon titan zarpa telar colmena barrio jaula serpiente tropico]"""
from guayos_pro import *
import guayos_pro as Gp
def par(P, *r): return [(P, *r), ([(x, -w) for x, w in P], *r)]          # la misma pieza por los dos costados
def costura(c, d, on=1., k='#ffffff', paso=3.4): m = np.exp(-(d / .75) ** 2) * on; c.h -= m * 1.0 * c.emp; pu = c.b(np.abs(d) - .55) * on * (np.sin((c.x + c.z) * 2 * math.pi / paso) > -.25); c.pon(pu, q(k, .6), .9); c.h += pu * .9 * c.emp
def cuero(c, k=.5): n = Bal.ruido(c.P * 620, 5); g = Bal.fbm3(c.P * 70, 4, 9); c.h += c.emp * (n * .45 + g * .5) * k * 2; c.C *= (1 + c.emp * (g - .5) * .22)[..., None]
def talonera(c, x0, inc=.45): return c.x + (c.z - 40) * inc - x0
# ---------- dibujos de la capellada ----------
def maestro(c):          # cuero acolchado: pespuntes en la puntera, talonera granate y pala cosida
    cuero(c); d = talonera(c, 66, .30); c.pon(c.b(d), q('#7a1022', .42)); costura(c, d + 2.4, 1., '#e9d9b8')
    for x0 in (188, 203, 218, 233, 248): e = c.x - x0 - .010 * c.lomo ** 2; on = ss(16, 19, c.lomo) if x0 < 210 else 1.; costura(c, e, on * (c.alto > 5), '#b9a98a', 3.); c.h += c.emp * .9 * np.cos(np.clip(e / 15, -.5, .5) * 2 * math.pi) * (c.x > 180) * on
    e = c.poli([(96, 8), (170, 8), (158, 34), (122, 66), (100, 60)]); costura(c, e, c.emp * 1., '#b9a98a'); c.pon(c.b(np.abs(c.alto - 3.2) - .8), q('#7a1022', .5))
def halcon(c):          # plumaje: hileras de plumas que se alargan hacia el talón
    r = 11.; u = (c.x + 200) / (r * 1.5); f = np.floor(u); v = (c.alto + (f % 2) * r * .5) / r; x = u - f; y = v - np.floor(v) - .5; e = np.hypot(y * 1.0, (x - .45) * .62); on = ss(228, 160, c.x); g = np.clip(e * 1.9, 0, 1); col = rgb('#6b4a2c') + (rgb('#c79a63') - rgb('#6b4a2c')) * (((f * 3) % 4) / 3)[..., None]; m = c.emp * on; c.C[:] = mezcla(c.C, m * .95, col * (1.12 - .45 * g[..., None])); c.surco((np.abs(y) - .47) * r, .6, .8 ); c.h += m * (1 - g) * 1.4; c.pon(m * (np.abs(y) < .035) * (x > .1), q('#f0dcb8', .5), .8); c.pon(c.b(272 - c.x - c.alto * .3), q('#f2b01e', .26))
def titan(c):          # nobuk grueso y tejido balístico
    w = np.sin(c.x * 2 * math.pi / 2.6) * np.sin(c.z * 2 * math.pi / 2.6); m = c.emp * (c.x > 60) * (c.x < 236); c.h += m * w * .7; c.C *= (1 + .16 * m * w)[..., None]; d = c.poli([(240, 0), (330, 0), (330, 80), (224, 80)]); c.pon(c.b(d), q('#2b2f36', .72)); costura(c, d + 2.2, 1., '#ff7a1a'); d = talonera(c, 60, .2); c.pon(c.b(d), q('#2b2f36', .72)); costura(c, d + 2.2, 1., '#ff7a1a')
def zarpa(c):          # negro mate con destello que nace en la zona de golpeo
    t = ss(120, 262, c.x + c.z * .9); c.C[:] = mezcla(c.C, c.emp * t, rgb('#12309c')); k = Bal.fbm3(c.P * (60, 140, 140), 3, 8); c.C[:] = mezcla(c.C, c.emp * ss(.56, .62, k) * t * ss(275, 230, c.x), rgb('#2c63ff'), .7); d = c.poli([(18, 6), (92, 6), (60, 32), (30, 30)]); c.pon(c.b(d), q('#c7ff2e', .3)); c.pon(c.b(np.abs(d - 3.4) - .7), q('#c7ff2e', .3))
def telar(c):          # punto jacquard: cada puntada es una V de color, con grecas que rodean el pie
    s = 3.1; i = np.floor(c.x / s); y = c.alto + np.abs((c.x / s) % 1 - .5) * 2.0; j = np.floor(y / 2.4); f = (y / 2.4) % 1; w = (i % 8); tri_ = np.abs(w - 4); fila = j.astype(int) % 20; col = np.stack([rgb(h) for h in ('#1d2b5e', '#f4ead6', '#e8553d', '#f2b63c', '#2a8c82')]); k = np.zeros(c.x.shape, int); k = np.where((fila < 5) & (tri_ <= fila), 2, k); k = np.where(fila == 5, 1, k); k = np.where((fila > 6) & (fila < 12) & ((np.abs(fila - 9) + tri_) <= 2), 3, k); k = np.where(fila == 13, 1, k); k = np.where((fila > 13) & (fila < 18) & ((i + j) % 4 < 2), 4, k)
    c.C[:] = np.where(c.emp[..., None], col[k] * (.72 + .36 * np.sin(np.clip(f, 0, 1) * math.pi))[..., None], c.C); c.M[..., 0] = np.where(c.emp, .86, c.M[..., 0]); c.h += c.emp * (np.sin(f * math.pi) * 1.5 - 1.2 * ss(.12, .0, (c.x / s) % 1)); d = c.b(c.alto - 6.5); c.pon(d, q('#f4ead6', .4)); c.pon(c.b(262 - c.x - c.alto * .2), q('#f4ead6', .45))
def colmena(c):          # celdas de resina con la miel más oscura hacia el talón
    s = 13.; a, b = c.x / s, (c.alto + 30) / s; r3 = 3 ** .5; A = np.stack([a % 1 - .5, b % r3 - r3 / 2], -1); B = np.stack([(a - .5) % 1 - .5, (b - r3 / 2) % r3 - r3 / 2], -1); o = (A ** 2).sum(-1) < (B ** 2).sum(-1); g = np.where(o[..., None], A, B); e = .5 - np.maximum(np.abs(g[..., 0]), np.abs(g[..., 0]) * .5 + np.abs(g[..., 1]) * r3 / 2); ide = np.round((a - g[..., 0]) * 2) * 7 + np.round((b - g[..., 1]) / (r3 / 2)) * 13; rr = np.abs(np.sin(ide * 12.9898) * 43758.5453) % 1
    t = np.clip((c.x - 20) / 260 + (rr - .5) * .35, 0, 1); col = rgb('#b45309') + (rgb('#ffd35a') - rgb('#b45309')) * t[..., None]; m = ss(.05, .09, e) * c.emp * (c.lomo > 14); c.C[:] = mezcla(c.C, m, col); c.M[..., 0] = np.where(m > .5, .14, c.M[..., 0]); c.h += m * ss(.05, .20, e) * 2.2
def barrio(c):          # gamuza, puntera en T y dos galones cosidos
    n = Bal.ruido(c.P * 900, 3); g = Bal.fbm3(c.P * 40, 4, 2); c.C *= (1 + c.emp * ((n - .5) * .16 + (g - .5) * .25))[..., None]; c.h += c.emp * n * .5
    for x0, h in ((104, '#f6efdf'), (128, '#c58a4e')): d = c.poli([(x0, 10), (x0 + 13, 10), (x0 + 30, 44), (x0 + 4, 84), (x0 - 9, 84), (x0 + 15, 44)]); c.pon(c.b(d), q(h, .5)); costura(c, d + 1.6, 1., '#c9bda2' if h[1] == 'f' else '#8a5a2c', 2.8)          # dos galones de cuero
    d = np.minimum(238 + .012 * c.lomo ** 2 - c.x, np.maximum(c.lomo - 11, 205 - c.x)); c.pon(c.b(d), q('#d8c8a6', .8)); costura(c, d + 2.0, 1., '#8a7a58'); d = talonera(c, 40, .15); c.pon(c.b(d), q('#f6efdf', .5)); costura(c, d + 2.0, 1., '#c9bda2')
def jaula(c):          # botín interior de malla que se ve entre los tirantes
    a, b = c.x / 4.2, c.alto / 4.2; e = np.hypot((a + .5 * (np.floor(b) % 2)) % 1 - .5, b % 1 - .5); m = ss(.30, .22, e) * c.emp; c.C *= (1 - .55 * m)[..., None]; c.h -= m * 1.6; t = ss(40, 280, c.x); c.C[:] = mezcla(c.C, c.emp * t * (1 - m), rgb('#6a2bd9'), .85)
def serpiente(c):          # piel de víbora: rombos de escamas y mancha en zigzag por el lomo
    s = 6.2; a = c.x / (s * 1.5); b = c.lomo / s; u, v = a + b * .5, a - b * .5; fu, fv = u % 1, v % 1; e = np.minimum(np.minimum(fu, 1 - fu), np.minimum(fv, 1 - fv)); i, j = np.floor(u), np.floor(v); rr = np.abs(np.sin(i * 91.7 + j * 47.3) * 9301.13) % 1; z = np.abs(((i + j) / 2 * s * 1.5 / 44) % 1 - .5) * 2 * 26 + 8; b0 = np.abs(i - j) * s; k = np.where(b0 < z, 2, np.where(b0 < z + 8, 1, 0)); col = np.stack([rgb('#c9b98a'), rgb('#f3e8c4'), rgb('#3c3a22')])[k] * (.86 + .28 * rr)[..., None]; c.C[:] = np.where(c.emp[..., None], col, c.C); c.M[..., 0] = np.where(c.emp, .34, c.M[..., 0]); g = ss(.0, .16, e); c.C *= np.where(c.emp, .45 + .55 * g, 1)[..., None]; c.h += c.emp * g * 1.7
def tropico(c):          # estampado: hojas de monstera y flores de hibisco sobre blanco
    r = np.random.default_rng(21)
    def en(x, z, lado, an, l): dx, dz = c.x - x, (c.z - z); u = (dx * math.cos(an) + dz * math.sin(an)) / l; v = (-dx * math.sin(an) + dz * math.cos(an)) / l; return u, v, (c.lat == lado)
    for k in range(46):
        lado = k % 2 == 0; u, v, on = en(r.uniform(-5, 290), r.uniform(8, 100), lado, r.uniform(0, 6.28), r.uniform(26, 44)); w = .30 * np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)) * (1.2 - .5 * u); cr = (np.abs((u * 6 + np.abs(v) * 5) % 1 - .5) < .10) & (np.abs(v) > .07); m = on * ss(.02, -.01, np.abs(v) - w) * (u > 0) * (u < 1) * ~cr; h = ('#0f7a5a', '#1fa36e', '#0b5a55', '#7cc64a')[k % 4]; c.pon(m, q(h, .4)); c.pon(m * (np.abs(v) < .018), q('#e8ffd8', .4), .7)
    for k in range(15):
        lado = k % 2 == 0; x, z, l = (r.uniform(20, 280), r.uniform(16, 86), r.uniform(12, 18)); u, v, on = en(x, z, lado, r.uniform(0, 6.28), l); t = np.arctan2(v, u); rr = np.hypot(u, v); f = rr - (.62 + .38 * np.abs(np.cos(t * 2.5))); a = (('#ff4f7b', '#ffd1dc'), ('#ff8a2b', '#ffe1a8'), ('#ffce2e', '#fff3b8'))[k % 3]; m = on * ss(.06, -.02, f); c.pon(m, q(a[0], .4)); c.pon(m * ss(.55, .15, rr), q(a[1], .4), .9); c.pon(m * (np.abs(np.sin(t * 2.5)) < .08) * (rr > .2), q(a[1], .4), .5); c.pon(on * ss(.17, .12, rr), q('#ffd23a', .4))
# ---------- piezas en relieve ----------
PLIEGUE = [([(164, 0), (150, 0), (134, 0), (121, 0)], (32, 38, 37, 33), (2.6, 4.6, 5.4, 4.4), 'r1', False)]
FLECO = [([(166, w), (156, w)], (4.2, 4.2), (2.4, 3.8), 'r2', False) for w in (-.17, -.085, 0, .085, .17)]
ALAS = [p for i in range(4) for p in par([(84 - i * 3, .82 - i * .15), (44 - i * 6, .86 - i * .14), (6 + i * 1.5, .74 - i * .12)], (3, 8, 4), (1.2, 3.4 + .3 * i, 1.6), 'r1' if i % 2 == 0 else 'r2')]
CORREA = [([(134, -.93), (146, -.45), (151, 0), (146, .45), (134, .93)], (22, 21, 20, 21, 22), 3.6, 'r1', False), ([(143, -.30), (138, -.66)], 13, 5.6, 'r2', False)]
TALON = par([(76, .93), (40, .92), (6, .84)], (13, 15, 13), 3.6, 'r2') + par([(70, .72), (40, .70), (5, .60)], (7, 8, 7), 2.6, 'r3')
PUNTERA = [([(262, -.86), (272, -.5), (276, 0), (274, .5), (266, .86)], (9, 12, 13, 12, 9), 2.4, 'r2')]
NERVIOS = [([(186 + i * 13.5, .02 - .02 * i), (190 + i * 13.5, .26), (182 + i * 13.0, .56), (170 + i * 12.5, .80)], (3.2, 6.2, 6.2, 3.0), (1.4, 4.0, 3.6, 1.2), 'r1' if i % 2 == 0 else 'r2') for i in range(6)] + [([(204 + i * 15, -.16), (204 + i * 14, -.42), (194 + i * 13, -.66)], (3, 5.4, 3), (1.2, 3.0, 1.2), 'r2' if i % 2 else 'r1') for i in range(4)]
TIRANTES = [p for x, y in ((146, 108), (161, 138), (176, 170), (190, 204)) for p in par([(x, .24), ((x + y) / 2 - 3, .55), (y, .97)], (5.5, 5.5, 8.5), 2.6, 'r1')] + [p for x, y in ((146, 150), (168, 186), (190, 226)) for p in par([(x, .24), ((x + y) / 2, .58), (y, .97)], (4, 4, 6), 2.1, 'r2')] + par([(144, .22), (168, .24), (194, .24)], 5, 3.0, 'r1') + par([(96, .60), (50, .74), (4, .55)], (6, 9, 7), 2.8, 'r1')
ESCUDO = par([(98, .56), (62, .70), (30, .66), (3, .52)], (5, 9, 9, 6), 2.6, 'r1') + [([(60, -.90), (92, -.60), (140, -.36)], (10, 7, 3), (2.8, 2.6, 1.4), 'r2')]
MARCO = par([(150, .30), (176, .32), (200, .30)], (6, 8, 5), 2.0, 'r1') + [([(203, -.28), (207, 0), (203, .28)], 7, 2.0, 'r1')]
LAZO = par([(94, .60), (58, .52), (22, .60), (2, .50)], (4, 6, 6, 5), 2.2, 'r1') + par([(250, .92), (276, .60), (286, .22)], (3, 6, 4), 1.8, 'r2')
GUAYOS = dict(
 maestro=P_(maestro, q('#f3ead6', .46), q('#7a1022', .30), q('#7a1022', .45), '#7a1022', '#7a1022', '#5a3a22', '#c9ced6', cordon=6, sinlazo=True, tacos='seis', cana=.098, acolchado=True, piezas=PLIEGUE + FLECO, r1=q('#f3ead6', .46), r2=q('#7a1022', .45)),
 halcon=P_(halcon, q('#f4ecdc', .34), q('#f2b01e', .26), q('#4a3220', .4), '#4a3220', filo='#3a2617', cana=.104, piezas=ALAS, r1=q('#8a5d35', .36), r2=q('#f4ecdc', .36)),
 titan=P_(titan, q('#7b8794', .74), q('#23262c', .5), q('#ff7a1a', .5), '#2b2f36', '#ff7a1a', '#17181d', '#ff7a1a', cordon=4, sinlazo=True, tacos='hexa', cana=.134, acolchado=True, piezas=CORREA + TALON + PUNTERA, r1=q('#2b2f36', .66), r2=q('#ff7a1a', .42), r3=q('#3c424b', .5)),
 zarpa=P_(zarpa, q('#11131a', .46), q('#c7ff2e', .25), q('#c7ff2e', .3), '#11131a', '#c7ff2e', filo='#12309c', tacos='triangulo', cana=.112, piezas=NERVIOS, r1=q('#c7ff2e', .40), r2=q('#f2f5ff', .42)),
 telar=P_(telar, q('#1d2b5e', .85), q('#e8553d', .3), q('#f4ead6', .8), '#1d2b5e', '#f4ead6', '#e8553d', '#f4ead6', cana=.138),
 colmena=P_(colmena, q('#1c1712', .42), q('#ffb81f', .18), q('#ffb81f', .3), '#1c1712', '#ffd35a', filo='#1c1712', cordon=5, tacos='hexa', cana=.112, piezas=ESCUDO, r1=q('#ffb81f', .22), r2=q('#1c1712', .30)),
 barrio=P_(barrio, q('#1f5a46', .88), q('#c58a4e', .58), q('#f6efdf', .5), '#1f5a46', '#f6efdf', '#e9dcc0', '#a9713a', cordon=6, tacos='cancha', cana=.096, acolchado=True),
 jaula=P_(jaula, q('#ff5fa2', .60), q('#14121c', .26), q('#14121c', .4), '#14121c', '#ffffff', '#14121c', '#ff5fa2', cordon=5, cana=.104, piezas=TIRANTES, r1=q('#14121c', .24), r2=q('#ffffff', .30)),
 serpiente=P_(serpiente, q('#c9b98a', .34), q('#3c3a22', .30), q('#a3272a', .4), '#3c3a22', '#a3272a', '#2a2917', '#a3272a', cordon=5, tacos='triangulo', cana=.110, piezas=MARCO, r1=q('#3c3a22', .30)),
 tropico=P_(tropico, q('#fbfaf5', .34), q('#ff4f7b', .24), q('#0f7a5a', .35), '#0f7a5a', '#ff4f7b', '#0b5a55', '#ffce2e', cordon=5, tacos='seis', cana=.108, piezas=LAZO, r1=q('#ff4f7b', .30), r2=q('#ffce2e', .3)))
Gp.GUAYOS.update(GUAYOS)
if __name__ == '__main__':
    for n in [n for n in GUAYOS if n in sys.argv[1:] or not sys.argv[1:]]: Gp.hace(n); Eq.foto_equipo('b_' + n)
