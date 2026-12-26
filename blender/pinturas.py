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
                m = (a > -.03) & (b > -.03) & (c > -.03) & (r > best[sl]); pos[sl][m] = q[m]; best[sl][m] = r[m]; has[sl] |= m
    col = np.ones((N, N, 3), np.float32) * np.array(C['skin'], np.float32); hair = np.array(C['hair'], np.float32)
    n1, n2 = fbm(N, N, 24, 1), fbm(N, N, 200, 2, 3); col *= (1 + (n1 - .5) * .13 + (n2 - .5) * .10)[..., None]
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    eye = {s: H.V[np.unique([i for f, _ in H.F[f'helper-{s}-eye'] for i in f])].mean(0) for s in 'lr'}; ez = (eye['l'][2] + eye['r'][2]) / 2; ex = abs(eye['l'][0]); ey = eye['l'][1]
    VG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'base_cc0', 'basemesh_vertex_groups.json')))
    mouth = H.V[H.cubes['mouth']].mean(0); face = ss(ey + .05, ey + .03, y) * (z > J['neck_01'].z)
    # la punta de los labios: vértice más adelantado cerca de la boca
    B = H.V[np.unique([i for f, _ in H.F['body'] for i in f])]; ml = B[(np.abs(B[:, 0]) < .004) & (B[:, 2] < ez - .045) & (B[:, 2] > ez - .095)]; mz = ml[np.argsort(ml[:, 1])][:6, 2].mean(); my = ml[:, 1].min()
    top = B[:, 2].max(); hc = (J['head'].y + T['head'].y) / 2
    def mixc(m, c, k=1): col[:] = col + (np.array(c, np.float32) - col) * (np.clip(m, 0, 1) * k)[..., None]
    S = np.array(C['skin'], np.float32)
    # mejillas, nariz y orejas más rojas; cuencas algo más oscuras
    for sg in (-1, 1):
        mixc(np.exp(-(((x - sg * .042) / .026) ** 2 + ((z - ez + .036) / .024) ** 2)) * face, S * (1.04, .84, .80), .55)
        mixc(np.exp(-(((x - sg * ex) / .021) ** 2 + ((z - ez) / .013) ** 2)) * face, S * (.74, .66, .64), .5)
    mixc(np.exp(-((x / .016) ** 2 + ((z - ez + .034) / .02) ** 2)) * face, S * (1.05, .82, .77), .5); mixc(ss(.073, .083, np.abs(x)) * ss(J['head'].z, J['head'].z + .02, z) * ss(top - .06, top - .085, z), S * (1.03, .82, .77), .4)
    # labios
    lw = .026; q = np.abs(x) / lw; hl = .0095 * np.sqrt(np.clip(1 - q ** 2, 0, 1)); m = ss(hl + .0015, hl - .0015, np.abs(z - mz + .0005)) * (q < 1) * (y < my + .022) * face
    mixc(m, S * (.86, .60, .58), .85); mixc(ss(.0016, .0004, np.abs(z - mz)) * (q < 1.02) * (y < my + .024) * face, S * .35, .8)
    # cejas con pelitos
    for sg in (-1, 1):
        t = (x * sg - .012) / .038; cz = ez + .0195 + .006 * np.sin(np.clip(t, 0, 1) * 2.3) - .004 * np.clip(t - .7, 0, 1) * 3; wd = .0052 * (1 - .55 * np.clip(t, 0, 1))
        m = ss(wd + .002, wd - .002, np.abs(z - cz)) * ss(-.06, .06, t) * ss(1.06, .9, t) * (y < ey + .03) * face; mixc(m * (.72 + .5 * n2), hair * .8, .88)
    # línea de pestañas
    for sg in (-1, 1):
        r = np.hypot((x - sg * ex) / .0165, (z - ez) / .0085); mixc(ss(.35, .0, np.abs(r - 1)) * (z > ez) * face * (y < ey + .01), hair * .4, .55)
    # barba corta sombreada
    jaw = ss(mz + .012 + np.abs(x) * .42, mz - .012 + np.abs(x) * .42, z) * ss(J['neck_01'].z + .035, J['neck_01'].z + .085, z) * ss(hc + .03, hc - .005, y) + ss(.013, .004, np.abs(z - mz - .0165)) * ss(.034, .02, np.abs(x)) * face
    side = ss(.054, .064, np.abs(x)) * ss(ez + .03, ez - .02, z) * ss(mz - .02, mz + .02, z) * ss(hc + .02, hc - .002, y) * ss(ey + .02, ey + .055, y); lip = ss(.013, .008, np.abs(z - mz)) * ss(.032, .026, np.abs(x))
    g = np.random.default_rng(5).random((N, N)); mixc(np.clip(jaw + side, 0, 1) * (1 - lip) * (.55 + .8 * g), S * .45 + hair * .35, .40)
    # cuero cabelludo bajo el pelo (degradado en la nuca y patillas)
    fr = y - hc; front = ss(.05, -.07, fr); line = (1 - front) * (J['head'].z + .022 + .05 * ss(.09, 0, fr)) + front * (top - .062 - .02 * (np.abs(x) / .07) ** 2)
    m = ss(line - .022, line + .012, z) * (z > J['head'].z - .03) * ~((np.abs(x) > .074) & (z < top - .085)); mixc(m * (.75 + .35 * g), hair, .93)
    # rodillas
    leg = z < hz; kz = J['calf_l'].z; mixc(leg * np.exp(-((z - kz) / .035) ** 2) * (y < J['calf_l'].y), S * (1.0, .82, .77), .5)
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
    """Diseño original del uniforme: franjas diagonales degradadas en mangas y costados, número y nombre en la espalda."""
    PX = W / 2 / (2 * KX); PZ = Hh / KZ; im = np.zeros((Hh, W, 3), np.float32); base, dark, acc = (np.array(K[k], np.float32) for k in ('base', 'dark', 'acc'))
    U, Zp = np.meshgrid(np.arange(W), np.arange(Hh)); z = (Hh - Zp) / PZ; u = U / W; front = u < .5; x = np.where(front, u * 2, (1 - u) * 2) * 2 * KX - KX; ax = np.abs(x)
    hip = J['thigh_l'].z; sh = J['upperarm_l']; el = J['lowerarm_l']; ha = J['hand_l']; knee = J['calf_l'].z
    im[:] = base * (0.86 + .16 * ss(hip, hip + .5, z))[..., None]
    def mix(m, c, k=1): im[:] = im + (np.asarray(c, np.float32) - im) * (np.clip(m, 0, 1) * k)[..., None]
    n = fbm(Hh, W, 5, 7)
    # zarpazo diagonal en el torso
    d = (z - hip) - ax * .55; saw = np.abs(((d * 9 + n * 1.4) % 1) - .5) * 2; fade = ss(.42, .02, z - hip)
    mix(ss(.62, .54, saw) * fade * (z > hip - .1), dark, .9)
    armu = ((x * np.sign(x) - sh.x) * (ha.x - sh.x) + (z - sh.z) * (ha.z - sh.z)) / math.hypot(ha.x - sh.x, ha.z - sh.z) ** 2
    arm = (ax > sh.x + .02) & (z > hip + .16) & (armu > .12); mix(arm * ss(.12, .24, armu), dark, 1.)
    mix(arm * ss(.018, .012, np.abs(armu - .20)), acc); mix(arm * ss(.012, .008, np.abs(armu - .235)), acc); mix(arm * ss(.955, .965, armu), acc)
    s2 = np.abs(((armu * 9 + n) % 1) - .5) * 2; mix(arm * ss(.62, .5, s2) * ss(.45, .9, armu), base, .8)
    # pantaloneta
    sh_ = (z < hip + .1) & (z > knee + .02) & (ax < .42); shorts = np.zeros_like(im) + dark * .92
    # la camiseta termina en la cadera: debajo, todo es pantaloneta y medias
    low = z < hip - .055; im[low] = (dark * .95); mix(low * (z > knee) * ss(.012, .006, np.abs(ax - .205 - (hip - z) * .10)), acc)
    sock = z < knee - .02; im[sock] = base * .97; mix(sock * ((z > knee - .105)), dark); mix(sock * ss(.006, .004, np.abs(z - knee + .08)), acc)
    # cuello
    ck = J['neck_01'].z; mix((z > ck - .012) & (ax < .12), dark)
    img = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); dr = ImageDraw.Draw(img); ac = tuple(int(v) for v in acc); wh = (250, 252, 252); dk = tuple(int(v * .6) for v in dark)
    def X(xm, back): u = (xm + KX) / (2 * KX) * .5; return int((1 - u if back else u) * W)
    Z = lambda zz: int(Hh - zz * PZ)
    def text(s, xm, zm, hm, back, fill, stroke=0, sf=None):
        # escala distinta en x y z: se dibuja cuadrado y se ajusta
        f = font(200); b = f.getbbox(s, stroke_width=stroke); w, h = b[2] - b[0], b[3] - b[1]; t = Image.new('RGBA', (w + 4, h + 4)); ImageDraw.Draw(t).text((2 - b[0], 2 - b[1]), s, font=f, fill=fill, stroke_width=stroke, stroke_fill=sf)
        t = t.resize((max(1, int(hm * w / h * PX)), max(1, int(hm * PZ))), Image.LANCZOS); img.paste(t, (X(xm, back) - t.width // 2, Z(zm) - t.height // 2), t)
    ch = sh.z - .12
    text(K['num'], 0, ch - .10, .23, True, wh, 14, dk); text(K['name'], 0, ch + .055, .042, True, wh)
    text(K['num'], -.085, ch - .01, .062, False, wh, 10, dk); text('DUELO 10', 0, ch - .13, .045, False, wh)
    # escudo
    cx, cz = X(.085, False), Z(ch - .005); r = int(.03 * PZ); dr.polygon([(cx - r, cz - r), (cx + r, cz - r), (cx + r, cz + r // 3), (cx, cz + int(r * 1.2)), (cx - r, cz + r // 3)], fill=ac, outline=dk); dr.line([(cx - r, cz + r // 3), (cx + r, cz - r)], fill=dk, width=5)
    text(K['num'], .13, hip - .17, .05, False, wh)
    img.save(path, quality=90)

def fold_normal(path, N=512):
    """Mapa normal repetible: pliegues suaves + tejido fino."""
    r = np.random.default_rng(9); h = np.zeros((N, N)); X, Y = np.meshgrid(np.arange(N) / N, np.arange(N) / N); tp = 2 * math.pi
    for k in range(26):
        a, b = r.integers(-3, 4), r.integers(1, 6); p, q = r.random(2) * tp; w = np.sin(tp * (a * X + b * Y) + p + 1.6 * np.sin(tp * (r.integers(1, 3) * X + r.integers(0, 2) * Y) + q)); h += (1 - np.abs(w)) ** 2 / (abs(a) + b) * 1.1
    h = h * 1.8 + .012 * np.sin(tp * X * 128) * np.sin(tp * Y * 128); k = N / 60
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx ** 2 + dy ** 2 + 1)
    Image.fromarray((np.stack([-dx / l, dy / l, 1 / l], -1) * 127.5 + 127.5).astype(np.uint8)).save(path, quality=92)
