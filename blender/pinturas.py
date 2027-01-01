"""Texturas pintadas por código (NumPy/Pillow): piel, uniformes y pliegues de tela."""
import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
KX, KZ = .74, 1.72          # el uniforme se pinta en metros: x en [-KX,KX], z en [0,KZ]; mitad izquierda = frente, derecha = espalda
def font(sz):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default(sz)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fbm(h, w, base, seed, oct=5):
    r = np.random.default_rng(seed); o = np.zeros((h, w), np.float32); a = 1; s = 0
    for k in range(oct):
        n = max(2, int(base * 2 ** k)); im = Image.fromarray((r.random((n, n)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); o += a * np.asarray(im, np.float32) / 255; s += a; a *= .55
    return o / s

def skin_texture(path, H, faces, C, J, T, N=1024):
    """Pinta la piel en espacio 3D: a cada texel se le calcula su posición sobre la cabeza y ahí se pintan cejas, labios, barba y nacimiento del pelo."""
    import json
    # Cabeza: proyección cilíndrica propia (toda la textura para la cara). Piernas: franja inferior.
    hz = J['neck_01'].z - .2; B0 = H.V[np.unique([i for f, _ in faces for i in f])]; hy = (J['head'].y + T['head'].y) / 2 - .012; zt = B0[:, 2].max() + .002; zb = J['neck_01'].z - .08
    def uv(p, c):
        """p: vértice, c: centro de su cara (evita que una cara cruce la costura de la nuca)"""
        if c[2] <= hz: return (.05 + .9 * (p[0] / .5 + .5), .005 + .14 * (p[2] - .3) / .7)
        an = math.atan2(p[0], -(p[1] - hy)); ac = math.atan2(c[0], -(c[1] - hy))
        if an - ac > math.pi: an -= 2 * math.pi
        elif ac - an > math.pi: an += 2 * math.pi
        return (.5 + an / (2 * math.pi), .165 + .83 * (p[2] - zb) / (zt - zb))
    foto = C.get('foto'); muv = np.zeros((N, N, 2), np.float32)          # `foto`: piel CC0 de MakeHuman (base_cc0/pieles), leída con las UV originales de la malla
    pos = np.zeros((N, N, 3), np.float32); has = np.zeros((N, N), bool); best = np.full((N, N), -1., np.float32)
    for f, t in faces:
        P = H.V[f]; ce = P.mean(0); U0 = np.array([uv(p, ce) for p in P]) * N
        for sh in (-N, 0, N):
            U = U0 + (sh, 0)
            for tri in ((0, 1, 2), (0, 2, 3)):
                u = U[list(tri)]; p = P[list(tri)]
                if u[:, 0].max() < 0 or u[:, 0].min() > N: continue
                x0, y0 = np.floor(u.min(0) - 1).astype(int).clip(0); x1, y1 = np.ceil(u.max(0) + 1).astype(int).clip(0, N - 1)
                if x1 <= x0 or y1 <= y0: continue
                X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
                d = (u[1, 0] - u[0, 0]) * (u[2, 1] - u[0, 1]) - (u[2, 0] - u[0, 0]) * (u[1, 1] - u[0, 1])
                if abs(d) < 1e-9: continue
                b = ((X - u[0, 0]) * (u[2, 1] - u[0, 1]) - (u[2, 0] - u[0, 0]) * (Y - u[0, 1])) / d; c = ((u[1, 0] - u[0, 0]) * (Y - u[0, 1]) - (X - u[0, 0]) * (u[1, 1] - u[0, 1])) / d; a = 1 - b - c
                q = a[..., None] * p[0] + b[..., None] * p[1] + c[..., None] * p[2]; r = np.hypot(q[..., 0], q[..., 1] - hy); sl = (slice(y0, y1 + 1), slice(x0, x1 + 1))
                m = (a > -.03) & (b > -.03) & (c > -.03) & (r > best[sl]); pos[sl][m] = q[m]; w_ = H.VT[[t[k] for k in tri]]; muv[sl][m] = (a[..., None] * w_[0] + b[..., None] * w_[1] + c[..., None] * w_[2])[m]; best[sl][m] = r[m]; has[sl] |= m
    col = np.ones((N, N, 3), np.float32) * np.array(C['skin'], np.float32); hair = np.array(C['hair'], np.float32)
    n1, n2 = fbm(N, N, 24, 1), fbm(N, N, 200, 2, 3); col *= (1 + (n1 - .5) * .13 + (n2 - .5) * .10)[..., None]
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    if foto:
        from scipy.ndimage import map_coordinates
        im_ = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'base_cc0', 'pieles', foto + '.webp')).convert('RGB'), np.float32); n_ = len(im_); P_ = [(1 - muv[..., 1]) * n_ - .5, muv[..., 0] * n_ - .5]
        col = np.stack([map_coordinates(im_[..., k], P_, order=1, mode='nearest') for k in range(3)], -1); col *= np.array(C.get('tinte', (1, 1, 1)), np.float32)
    eye = {s: H.V[np.unique([i for f, _ in H.F[f'helper-{s}-eye'] for i in f])].mean(0) for s in 'lr'}; ez = (eye['l'][2] + eye['r'][2]) / 2; ex = abs(eye['l'][0]); ey = eye['l'][1]
    VG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'base_cc0', 'basemesh_vertex_groups.json')))
    mouth = H.V[H.cubes['mouth']].mean(0); face = ss(ey + .05, ey + .03, y) * (z > J['neck_01'].z)
    # la punta de los labios: vértice más adelantado cerca de la boca
    B = H.V[np.unique([i for f, _ in H.F['body'] for i in f])]; ml = B[(np.abs(B[:, 0]) < .004) & (B[:, 2] < ez - .055) & (B[:, 2] > ez - .085)]; zu = ml[ml[:, 2] > ez - .072]; zu = zu[zu[:, 1].argmin()]; my = zu[1]; ln = ml[(ml[:, 1] < my + .014) & (ml[:, 2] < zu[2] - .003) & (ml[:, 2] > zu[2] - .012)]; mz = ln[np.argsort(-ln[:, 1])][:3, 2].mean(); print('boca', mz)          # la línea de la boca es el surco bajo el labio superior
    top = B[:, 2].max(); hc = (J['head'].y + T['head'].y) / 2
    pinta = 0 if foto else 1
    def mixc(m, c, k=1): col[:] = col + (np.array(c, np.float32) - col) * (np.clip(m, 0, 1) * k)[..., None]
    S = np.array(C['skin'], np.float32)
    # mejillas, nariz y orejas más rojas; cuencas algo más oscuras
    for sg in (-1, 1):
        mixc(np.exp(-(((x - sg * .042) / .026) ** 2 + ((z - ez + .036) / .024) ** 2)) * face, S * (1.03, .88, .84), .40 * pinta)
        mixc(np.exp(-(((x - sg * ex) / .021) ** 2 + ((z - ez) / .013) ** 2)) * face, S * (.74, .66, .64), .5 * pinta)
    mixc(np.exp(-((x / .016) ** 2 + ((z - ez + .034) / .02) ** 2)) * face, S * (1.03, .88, .84), .3 * pinta); mixc(ss(.073, .083, np.abs(x)) * ss(J['head'].z, J['head'].z + .02, z) * ss(top - .06, top - .085, z), S * (1.03, .82, .77), .4 * pinta)
    # labios
    lw = .026; q = np.abs(x) / lw; hl = .0095 * np.sqrt(np.clip(1 - q ** 2, 0, 1)); m = ss(hl + .0015, hl - .0015, np.abs(z - mz + .0005)) * (q < 1) * (y < my + .022) * face
    mixc(m, S * (.86, .60, .58), .85 * pinta); mixc(ss(.0016, .0004, np.abs(z - mz)) * (q < 1.02) * (y < my + .024) * face, S * .35, .8 * pinta)
    # cejas con pelitos
    for sg in (-1, 1):
        t = (x * sg - .012) / .038; cz = ez + .0195 + .006 * np.sin(np.clip(t, 0, 1) * 2.3) - .004 * np.clip(t - .7, 0, 1) * 3; wd = .0052 * (1 - .55 * np.clip(t, 0, 1))
        m = ss(wd + .002, wd - .002, np.abs(z - cz)) * ss(-.06, .06, t) * ss(1.06, .9, t) * (y < ey + .03) * face; mixc(m * (.72 + .5 * n2), hair * .8, .88 * (pinta or C.get('ceja', .5)))
    # línea de pestañas
    for sg in (-1, 1):
        r = np.hypot((x - sg * ex) / .0165, (z - ez) / .0085); mixc(ss(.35, .0, np.abs(r - 1)) * (z > ez) * face * (y < ey + .01), hair * .4, .55 * (pinta or .6))
    # barba corta sombreada
    jaw = ss(mz + .012 + np.abs(x) * .42, mz - .012 + np.abs(x) * .42, z) * ss(J['neck_01'].z + .035, J['neck_01'].z + .085, z) * ss(hc + .03, hc - .005, y) + ss(.013, .004, np.abs(z - mz - .0165)) * ss(.034, .02, np.abs(x)) * face
    side = ss(.054, .064, np.abs(x)) * ss(ez + .03, ez - .02, z) * ss(mz - .02, mz + .02, z) * ss(hc + .02, hc - .002, y) * ss(ey + .02, ey + .055, y); lip = ss(.013, .008, np.abs(z - mz)) * ss(.032, .026, np.abs(x))
    g = np.random.default_rng(5).random((N, N)); mixc(np.clip(jaw + side, 0, 1) * (1 - lip) * (.55 + .8 * g), S * .45 + hair * .35, C.get('barba', .40))
    # cuero cabelludo bajo el pelo (degradado en la nuca y patillas)
    fr = y - hc; front = ss(.05, -.07, fr); line = (1 - front) * (J['head'].z + .022 + .05 * ss(.09, 0, fr)) + front * (top - .062 - .02 * (np.abs(x) / .07) ** 2)
    m = ss(line - .022, line + .012, z) * (z > J['head'].z - .03) * (1 - ss(.066, .078, np.abs(x)) * ss(top - .070, top - .100, z) if foto else ~((np.abs(x) > .074) & (z < top - .085))); mixc(m * (.75 + .35 * g), hair, .93 if C['pelo'] != 'calvo' else .10)
    # rodillas
    leg = z < hz; kz = J['calf_l'].z; mixc(leg * np.exp(-((z - kz) / .035) ** 2) * (y < J['calf_l'].y), S * (1.0, .82, .77), .5 * pinta)
    col[~has] = S; im = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)[::-1])
    # dilata los bordes para que no aparezcan costuras
    bl = np.asarray(im.filter(ImageFilter.GaussianBlur(3))); a = np.asarray(im).copy(); a[~has[::-1]] = bl[~has[::-1]]; Image.fromarray(a).save(path, quality=90)
    return uv

def eye_texture(path, N=256):
    X, Y = np.meshgrid((np.arange(N) + .5) / N * 2 - 1, (np.arange(N) + .5) / N * 2 - 1); r = np.hypot(X, Y); an = np.arctan2(Y, X); c = np.ones((N, N, 3), np.float32) * (226, 220, 214)
    c -= (ss(.6, 1, r) * 1)[..., None] * (20, 50, 52); f = .5 + .5 * np.sin(an * 37 + 3 * np.sin(an * 11)); ir = np.stack([92 + 46 * f, 56 + 30 * f, 30 + 14 * f], -1) * (1 - .55 * ss(.34, .43, r))[..., None]
    m = ss(.45, .42, r)[..., None]; c = c * (1 - m) + ir * m; m = ss(.19, .16, r)[..., None]; c = c * (1 - m) + 8 * m; m = ss(.09, .05, np.hypot(X + .15, Y + .17))[..., None]; c = c * (1 - m) + 250 * m
    Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(path, quality=90)

def kit_texture(path, K, J, W=2048, Hh=1024):
    """Diseño original del uniforme: torso liso con degradado geométrico, paneles laterales, costuras, cuello, número y nombre."""
    PX = W / 2 / (2 * KX); PZ = Hh / KZ; im = np.zeros((Hh, W, 3), np.float32); base, dark, acc = (np.array(K[k], np.float32) for k in ('base', 'dark', 'acc'))
    U, Zp = np.meshgrid(np.arange(W), np.arange(Hh)); z = (Hh - Zp) / PZ; u = U / W; front = u < .5; x = np.where(front, u * 2, (1 - u) * 2) * 2 * KX - KX; ax = np.abs(x)
    hip = J['thigh_l'].z; sh = J['upperarm_l']; el = J['lowerarm_l']; ha = J['hand_l']; knee = J['calf_l'].z
    im[:] = base
    def mix(m, c, k=1): im[:] = im + (np.asarray(c, np.float32) - im) * (np.clip(m, 0, 1) * k)[..., None]
    def seam(d, w=.0016, k=.45):
        """costura: surco oscuro con hilo claro a cada lado"""
        im[:] *= (1 - k * np.exp(-(d / w) ** 2))[..., None]; im[:] *= (1 + .10 * np.exp(-((np.abs(d) - w * 2.6) / w) ** 2))[..., None]
    # rombos que se deshacen de abajo hacia arriba
    patron = K.get('patron', 'rombos'); torso = z > hip - .1; e_ = .004
    if callable(patron): patron(mix, x, z, front, torso, hip, sh)          # diseños de la tienda (blender/tienda/uniformes.py)
    elif patron == 'rombos':
        s1 = .034; gx = np.abs(((x / s1 + z / s1 * .8) % 1) - .5) * 2; gz = np.abs(((x / s1 - z / s1 * .8) % 1) - .5) * 2; dg = np.maximum(gx, gz); lvl = ss(hip + .36, hip - .06, z); mix(ss(.03, -.03, dg - lvl * 1.02) * (z > hip - .1), base * .45 + dark * .55, .85)
        mix(ss(.03, -.03, dg - (lvl - .42) * 1.1) * (z > hip - .1), dark, .75)
    elif patron == 'aros':          # aros anchos con filete
        q = ((z - hip) / .118) % 1; mix(torso * ss(.46, .47, q) * ss(.96, .95, q), dark, .92); mix(torso * ss(.030, .018, np.minimum(np.abs(q - .455), np.abs(q - .965))), acc, .9)
    elif patron == 'zarpa':          # tres zarpazos en diagonal
        for k, c in enumerate((-.085, 0, .085)):
            d = x * .80 + (z - hip - .30) * .42 - c; l_ = (z - hip - .30) - x * .5; wd = .024 * np.clip(1 - (l_ / (.30 - .03 * abs(k - 1))) ** 2, 0, 1); mix(torso * ss(e_ * .6, -e_ * .6, np.abs(d) - wd) * (wd > .002), dark, .95)
        mix(torso * ss(hip + .10, hip - .05, z), dark, .9)
    elif patron == 'escamas':          # escamas que crecen hacia los hombros
        s1 = .040; fy = (z / (s1 * .5)); ro = np.floor(fy); fx = (x / s1 + (ro % 2) * .5) % 1 - .5; fz = fy - ro; d = np.hypot(fx, (fz - 1.0) * .62); lv = ss(hip + .0, hip + .52, z); mix(torso * ss(.075, .045, np.abs(d - .47)), dark, .25 + .65 * lv); mix(torso * ss(.47, .1, d), base * .55 + 255 * .30, .28 * (1 - lv))
    elif patron == 'banda':          # banda cruzada
        d = (x * np.where(front, 1, -1)) * .72 + (z - hip - .30) * .69; mix(torso * ss(e_, -e_, np.abs(d) - .062), dark); mix(torso * ss(.0045, .003, np.abs(np.abs(d) - .076)), acc)
    elif patron == 'olas':          # espiral de ondas
        d = ((z - hip) / .070 + .55 * np.sin(x * 17 + (z - hip) * 6)) % 1; lv = ss(hip + .50, hip - .02, z); mix(torso * ss(.06, -.06, np.abs(d - .5) * 2 - lv * .95), dark, .85); mix(torso * ss(.05, .02, np.abs(np.abs(d - .5) * 2 - lv * .95)) * (lv > .1), acc, .45)
    elif patron == 'colmillos':          # dientes afilados que suben desde la cintura
        d = np.abs(((x / .085) % 1) - .5) * 2; h = hip + .11 + .11 * d * (.75 + .5 * ((np.floor(x / .085) % 2) == 0)); mix(ss(h + e_, h - e_, z) * torso, dark, .92); mix(ss(.006, .003, np.abs(z - h - .014)) * torso, acc, .9)
    elif patron == 'rayo':          # relámpago cruzado
        t = (z - hip) / .13; d = x * np.where(front, 1, -1) + .03 - .26 * (z - hip - .25) + .055 * (np.abs((t % 1) - .5) * 4 - 1); w_ = .030; mix(torso * ss(e_, -e_, np.abs(d) - w_), dark, .95); mix(torso * ss(.005, .003, np.abs(np.abs(d) - w_ - .011)), dark, .6)
    elif patron == 'llamas':          # lenguas de fuego desde la cintura
        for k, (al, co_, op) in enumerate(((.27, dark, .55), (.17, dark, .95))): h = hip + al * (.55 + .30 * np.sin(x * 46 + k * 2 + (z - hip) * 9) + .22 * np.sin(x * 97 + k * 3.1 - (z - hip) * 7)); mix(ss(h + e_, h - e_, z) * torso, co_, op)
        mix(ss(.005, .003, np.abs(z - h - .010)) * torso, acc, .9)
    elif patron == 'mitades':          # media camiseta de cada color con filo
        d = x * np.where(front, 1, -1) + .05 * (z - hip - .3); mix(torso * ss(-e_, e_, d), dark, .93); mix(torso * ss(.007, .005, np.abs(d)), acc)
    elif patron == 'cuernos':          # cornamenta que abraza el pecho
        for k, c in enumerate((.02, .075)): d = z - (hip + c + 9.5 * ax ** 2); mix(torso * ss(e_, -e_, np.abs(d) - (.020 - .007 * k) * np.clip(1.25 - ax / .22, .1, 1)), dark, .95)
        mix(torso * ss(hip + .02, hip - .04, z), dark, .9)
    elif patron == 'alas':          # plumas que se abren desde el centro
        r_ = np.hypot(ax - .0, (z - hip + .05) * .9); an = np.arctan2(z - hip + .05, ax + 1e-4); q = (an / .17) % 1; fl = r_ - .30 - .05 * np.sin(q * np.pi); mix(torso * ss(e_, -e_, fl), dark, .55 + .35 * ss(.30, .10, r_)); mix(torso * ss(e_, -e_, fl) * ss(.10, .04, np.minimum(q, 1 - q)), acc, .55)
    elif patron == 'puntos':          # trama de puntos que crece hacia abajo
        s1 = .026; ro = np.floor(z / s1); d = np.hypot((x / s1 + (ro % 2) * .5) % 1 - .5, z / s1 - ro - .5); mix(torso * ss(.05, -.05, d - .62 * ss(hip + .30, hip - .04, z)), acc, .92)
    elif patron == 'chevron':          # galones en el pecho
        d = z - (hip + .27) - ax * .75
        for k in range(4): mix(torso * ss(e_, -e_, np.abs(d - k * .058) - .017 + .003 * k), acc if k == 1 else dark, .95)
    armu = ((x * np.sign(x) - sh.x) * (ha.x - sh.x) + (z - sh.z) * (ha.z - sh.z)) / math.hypot(ha.x - sh.x, ha.z - sh.z) ** 2
    arm = (ax > sh.x + .02) & (z > hip + .16) & (armu > .10)
    side_ = (~arm) & (z > hip - .1) & (z < sh.z - .10); pe = .138 + .060 * ss(hip + .16, sh.z - .10, z) ** 1.5; mix(side_ * ss(-.002, .002, ax - pe), dark, 1); seam(np.where(side_, ax - pe, 9)); mix(side_ * ss(.004, .0025, np.abs(ax - pe - .006)), acc, .8)
    mix(arm * ss(.44, .46, armu), dark); mix(arm * ss(.012, .008, np.abs(armu - .475)), acc); mix(arm * ss(.935, .94, armu), dark * .7); mix(arm * ss(.007, .004, np.abs(armu - .93)), acc)
    ra = np.where(arm, armu, 9); seam((ra - .10) * .55); seam((ra - .925) * .55)
    # hombros: vivo de color y costura del canesú
    yk = np.where((~arm) & (ax < sh.x + .05), z - (sh.z - .015 + ax * .10), 9); mix(ss(.0045, .003, np.abs(yk)) * (ax > .055), acc); seam(yk + .008)
    low = z < hip - .055; im[low] = dark * .92; mix(low * (z > knee) * ss(.190, .196, ax - (hip - z) * .10), acc * .15 + dark * .85); mix(low * (z > knee) * ss(.0045, .003, np.abs(ax - .193 - (hip - z) * .10)), acc)
    seam(np.where(low & (z > knee), ax - .186 - (hip - z) * .10, 9)); seam(np.where(low & (z > knee + .05), ax - .004, 9), .0014, .3)
    sock = z < knee - .02; im[sock] = base * .95; mix(sock * (z > knee - .115), dark); mix(sock * ss(.005, .0035, np.abs(z - knee + .083)), acc); mix(sock * ss(.005, .0035, np.abs(z - knee + .097)), acc)
    rib = .5 + .5 * np.sin(x * 1500); im[:] *= (1 - .10 * rib * sock * (z > knee - .115))[..., None]; im[:] *= (1 - .10 * rib * (sock & (z < knee - .30)))[..., None]
    ck = J['neck_01'].z; col = (ax < .12) * ss(ck - .020, ck - .016, z - .28 * (ax ** 2) / .12 * 3); mix(col, dark); mix(col * ss(.004, .0025, np.abs(z - ck + .017 - .28 * (ax ** 2) / .12 * 3)), acc)
    im[:] *= (1 - .05 * (((U // 2 + Zp // 2) % 2)))[..., None]                                          # punto fino de la malla deportiva
    img = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); dr = ImageDraw.Draw(img); ac = tuple(int(v) for v in acc); wh = K.get('tinta', (246, 249, 248)); dk = tuple(int(v * .6) for v in dark)
    def X(xm, back): u = (xm + KX) / (2 * KX) * .5; return int((1 - u if back else u) * W)
    Z = lambda zz: int(Hh - zz * PZ)
    def text(s, xm, zm, hm, back, fill, stroke=0, sf=None):
        f = font(200); b = f.getbbox(s, stroke_width=stroke); w, h = b[2] - b[0], b[3] - b[1]; t = Image.new('RGBA', (w + 4, h + 4)); ImageDraw.Draw(t).text((2 - b[0], 2 - b[1]), s, font=f, fill=fill, stroke_width=stroke, stroke_fill=sf)
        t = t.resize((max(1, int(hm * w / h * PX)), max(1, int(hm * PZ))), Image.LANCZOS); img.paste(t, (X(xm, back) - t.width // 2, Z(zm) - t.height // 2), t)
    ch = sh.z - .12
    text(K['num'], 0, ch - .10, .22, True, wh, 9, dk); text(K['name'], 0, ch + .055, .040, True, wh)
    bo = K.get('borde'); q = (24, bo) if bo else (0, None)          # contorno de las letras del frente, para dibujos muy contrastados
    text(K['num'], -.080, ch + .005, .050 if not bo else .058, False, wh, *q); text('KEEPER RUSH', 0, ch - .10, .030 if not bo else .037, False, wh, *q)
    cx, cz = X(.080, False), Z(ch + .005); r = int(.026 * PZ); dr.polygon([(cx - r, cz - r), (cx, cz - int(r * 1.25)), (cx + r, cz - r), (cx + r, cz + r // 3), (cx, cz + int(r * 1.3)), (cx - r, cz + r // 3)], fill=ac, outline=dk, width=3); dr.line([(cx, cz - r), (cx, cz + r)], fill=dk, width=4); dr.line([(cx - r + 3, cz - r // 4), (cx + r - 3, cz - r // 4)], fill=dk, width=4)
    text(K['num'], .13, hip - .17, .045, False, wh)
    img.save(path, quality=92)

def gear_texture(path, npath, segs, C, normal=True, N=1024):
    """Guantes (arriba: palma | dorso) y botines (abajo: largo x contorno). Color por arquero y un mapa normal común con las costuras."""
    col = np.zeros((N, N, 3), np.float32); hgt = np.zeros((N, N), np.float32); gw, gc = (np.array(c, np.float32) * 255 for c in C['glove']); bc, bd = (np.array(c, np.float32) * 255 for c in C['boot']); acc = np.array(C['kit']['acc'], np.float32); r = np.random.default_rng(6)
    U, Vv = np.meshgrid((np.arange(N) + .5) / N, 1 - (np.arange(N) + .5) / N); fine = fbm(N, N, 256, 31, 2)
    def mix(m, c, k=1): col[:] = col + (np.asarray(c, np.float32) - col) * (np.clip(m, 0, 1) * k)[..., None]
    G = Vv > .5; back = U > .5; a = ((U % .5) * 2) * .25 - .115; b = (Vv - .5) * 2 * .32 - .09
    D = []
    for sg in segs:
        dm = np.full((N, N), 9., np.float32)
        for (x0, y0), (x1, y1) in zip(sg, sg[1:]): t = np.clip(((a - x0) * (x1 - x0) + (b - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); dm = np.minimum(dm, np.hypot(a - x0 - t * (x1 - x0), b - y0 - t * (y1 - y0)))
        D.append(dm)
    D = np.stack(D); near = D.min(0); d2 = np.sort(D, 0)[1] - near; kn = np.mean([s[0][1] for s in segs[1:]]); fingers = b > kn + .012
    pal = G & ~back; dor = G & back
    mix(pal, gw * .97); hgt += pal * .10 * fine; mix(pal * ss(.55, .75, fbm(N, N, 60, 8, 3)), gw * .86, .5)         # látex con poro
    line = np.zeros((N, N), np.float32)
    for y in (kn - .006, kn - .045): line = np.maximum(line, np.exp(-((b - y - .010 * np.sin(a * 26)) / .0016) ** 2))
    mix(pal * line * (b > 0), gc, .55); hgt -= pal * line * .5
    mix(pal * fingers * ss(.0095, .0115, near), gc, .85)                                                         # refuerzo lateral de los dedos
    mix(dor, gc); body = dor & (b > .0) & ~fingers; mix(body, gc * .82); hgt += dor * .08 * fine
    roll = .5 + .5 * np.cos(b * 2 * math.pi / .0135); mix(dor * fingers * ss(.0105, .0085, near), gw, .95); hgt += dor * fingers * roll * .55; col *= (1 - .16 * dor * fingers * (1 - roll))[..., None]
    chev = np.abs(((b - np.abs(a - .008) * .55) / .021) % 1 - .5) * 2; mix(body * ss(.42, .34, chev) * ss(.048, .044, np.abs(a - .008)) * (b > .015), gw, .95); hgt += body * ss(.5, .3, chev) * .6
    sm = G * np.exp(-(d2 / .0014) ** 2) * fingers; col *= (1 - .45 * sm)[..., None]; hgt -= sm * .7
    wr = G & (b < -.010); mix(wr, (24, 26, 30)); st = ss(-.013, -.016, b) * ss(-.060, -.057, b) * G; mix(st, gc * .55); mix(st * ss(.0022, .0012, np.abs(b + .020)), gw); mix(st * ss(.0022, .0012, np.abs(b + .053)), gw); hgt += st * .5; hgt += wr * (1 - st) * .25 * np.sin(a * 2600)
    # botín: v 0 = centro de la suela, .25 y .75 = costados, .5 = empeine
    B = ~G; l = np.clip((U - .005) / .99, 0, 1); v = np.clip((Vv - .005) / .485, 0, 1); e = np.abs(v - .5); sole = e > .345
    mix(B, bc); hgt += B * .05 * fine; mix(B * ss(.30, .42, l + (.5 - e) * .10) * ss(.02, -.02, e - .30), bc, 1)
    sw = np.abs(((l * 7.5 + e * 5.2) % 1) - .5) * 2; mix(B * ss(.52, .44, sw) * ss(.26, .30, l) * ss(.60, .54, l) * (e > .13) * (e < .315), bd, .95)              # trazos laterales
    mix(B * ss(.185, .175, l + e * .10), bd, .92); mix(B * ss(.006, .003, np.abs(l + e * .10 - .192)), acc)                                                        # talonera
    tng = B * ss(.052, .046, e) * ss(.28, .30, l) * ss(.60, .58, l); mix(tng, bd * .8 + 12); lc = np.abs(((l * 34) % 1) - .5) * 2; lace = tng * ss(.55, .42, np.abs(lc - .1 + 4 * e)); mix(lace, (240, 242, 240)); hgt += lace * 1.0
    eye = B * np.exp(-((e - .062) / .0035) ** 2) * ss(.28, .30, l) * ss(.60, .58, l); col *= (1 - .4 * eye)[..., None]; hgt -= eye * .6
    grip = np.sin(l * 330) * np.sin(v * 160); hgt += B * (l > .62) * (e < .30) * ss(.1, .5, grip) * .55; col *= (1 - .07 * B * (l > .62) * (e < .30) * (grip > .3))[..., None]                 # relieve de golpeo
    mix(B * sole, bd * .85 + 8); mix(B * ss(.008, .004, np.abs(e - .345)), (235, 236, 234)); hgt += B * ss(.02, .0, np.abs(e - .352)) * .7
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(path, quality=92)
    if not normal: return
    from scipy.ndimage import gaussian_filter; hs = gaussian_filter(hgt, .9); dx = (np.roll(hs, -1, 1) - np.roll(hs, 1, 1)) * 2.0; dy = (np.roll(hs, -1, 0) - np.roll(hs, 1, 0)) * 2.0; q = np.sqrt(dx ** 2 + dy ** 2 + 1)
    Image.fromarray((np.stack([-dx / q, dy / q, 1 / q], -1) * 127.5 + 127.5).astype(np.uint8)).save(npath, quality=92)

def fold_normal(path, N=512):
    """Mapa normal repetible de tela deportiva: malla fina con arrugas suaves y largas (las grandes ya están en la geometría simulada)."""
    r = np.random.default_rng(9); h = np.zeros((N, N)); X, Y = np.meshgrid(np.arange(N) / N, np.arange(N) / N); tp = 2 * math.pi
    for k in range(14):
        a, b = r.integers(-2, 3), r.integers(1, 4); p, q = r.random(2) * tp; w = np.sin(tp * (a * X + b * Y) + p + 1.2 * np.sin(tp * (X + r.integers(0, 2) * Y) + q)); h += w / (abs(a) + b) * .5
    h = h * .9 + .010 * np.sin(tp * X * 64) * np.sin(tp * Y * 64) + .005 * np.sin(tp * (X + Y) * 128); k = N / 60
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx ** 2 + dy ** 2 + 1)
    Image.fromarray((np.stack([-dx / l, dy / l, 1 / l], -1) * 127.5 + 127.5).astype(np.uint8)).save(path, quality=92)
