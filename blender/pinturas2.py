"""Texturas del estadio: césped, líneas, vallas y balón (diseños originales)."""
import math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pinturas import ss, fbm, font
def pitch_texture(path, GX, HALF, N=2048):
    # cubre x[-7,7], z[-9.4,9.4]; fila 0 = z -9.4
    X, Z = np.meshgrid((np.arange(N) + .5) / N * 14 - 7, (np.arange(N) + .5) / N * 18.8 - 9.4); a, b = np.array((58, 116, 40), np.float32), np.array((41, 92, 31), np.float32)
    s = ss(-.06, .06, np.sin(Z * math.pi / 1.25)); im = a * s[..., None] + b * (1 - s[..., None]); im *= (1 + .035 * np.sign(np.sin(X * math.pi / 1.4)))[..., None]
    n, n2, n3 = fbm(N, N, 7, 11), fbm(N, N, 300, 12, 3), fbm(N, N, 40, 13, 3); im *= (.84 + .32 * n + .26 * (n2 - .5) + .14 * (n3 - .5))[..., None]
    dry = np.zeros((N, N), np.float32)
    for sg in (-1, 1): dry += .75 * np.exp(-((X / 1.5) ** 2 + ((Z - sg * 4.35) / .62) ** 2)) + .35 * np.exp(-((X / 2.3) ** 2 + ((Z - sg * 3.4) / .9) ** 2))
    dry = np.clip(dry * (.25 + 1.2 * n3), 0, 1); im += (np.array((112, 104, 56), np.float32) - im) * (dry * .5)[..., None]
    L = np.zeros((N, N), np.float32); lw = .05
    def ln(d): L[:] = np.maximum(L, ss(lw + .008, lw - .008, np.abs(d)))
    def seg(cx, cz, hx, hz): L[:] = np.maximum(L, ss(.008, -.008, np.maximum(np.abs(X - cx) - hx, np.abs(Z - cz) - hz)))
    for sg in (-1, 1):
        seg(0, sg * HALF, 5.05, lw); seg(sg * 5.0, 0, lw, HALF + .05); seg(0, sg * (HALF - 2.4), 3.3, lw); seg(3.3, sg * (HALF - 1.2), lw, 1.25); seg(-3.3, sg * (HALF - 1.2), lw, 1.25)
        r = np.hypot(X, Z - sg * (HALF - 2.4)); m = (np.sign(sg) * (Z - sg * (HALF - 2.4)) < 0); L[:] = np.maximum(L, ss(lw + .008, lw - .008, np.abs(r - .8)) * m)
    seg(0, 0, 5.0, lw); ln(np.hypot(X, Z) - 1.15); L[:] = np.maximum(L, ss(.11, .095, np.hypot(X, Z)))
    L *= np.clip(.72 + .55 * (n2 - .35) + .3 * (n3 - .5), 0, 1); im += (np.array((236, 242, 236), np.float32) - im) * (L * .93)[..., None]
    # pista sintética fuera de las vallas
    out = ss(5.62, 5.72, np.abs(X)) + ss(7.95, 8.05, np.abs(Z)); im += (np.array((22, 34, 44), np.float32) - im) * np.clip(out, 0, 1)[..., None]
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(path, quality=86)
def grass_tile(path, N=512):
    """detalle repetible: RGB = normal, alfa se guarda en B (altura/brillo)"""
    r = np.random.default_rng(3); im = Image.new('L', (N * 2, N * 2), 90); d = ImageDraw.Draw(im)
    for i in range(24000):
        x, y = r.random(2) * N * 2; l = 10 + r.random() * 20; a = r.normal(0, .9); c = int(np.clip(70 + i / 24000 * 130 + r.normal(0, 22), 0, 255))
        for ox in (-2 * N, 0, 2 * N):
            for oy in (-2 * N, 0, 2 * N):
                if -40 < x + ox < 2 * N + 40 and -40 < y + oy < 2 * N + 40: d.line([(x + ox, y + oy), (x + ox + math.sin(a) * l, y + oy - math.cos(a) * l)], fill=c, width=3)
    h = np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.2; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2.2
    Image.fromarray(np.clip(np.stack([128 - dx * 127, 128 - dy * 127, h * 255], -1), 0, 255).astype(np.uint8)).save(path, quality=88)
def led_texture(path, W=4096, H=256):
    """vallas de marcas inventadas; u 0..1 = 9 m de valla"""
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); ads = [('DUELO 10', (6, 34, 40), (238, 255, 90)), ('GUANTE DE ORO', (238, 255, 90), (8, 30, 34)), ('MANOTAZO', (250, 104, 36), (255, 255, 255)), ('NIDO SPORT', (240, 246, 248), (8, 90, 84)), ('LIGA DE PORTEROS', (12, 24, 70), (120, 236, 255)), ('RED VIVA', (14, 150, 118), (255, 255, 255))]
    w = W / len(ads)
    for i, (t, bg, fg) in enumerate(ads):
        x0 = int(i * w); d.rectangle([x0, 0, int(x0 + w), H], fill=bg)
        for k in range(5): q = tuple(int(b + (f - b) * .10) for b, f in zip(bg, fg)); d.polygon([(x0 + k * 150, H), (x0 + k * 150 + 60, H), (x0 + k * 150 + 170, 0), (x0 + k * 150 + 110, 0)], fill=q)
        f = font(112); 
        while f.getlength(t) > w - 70: f = font(f.size - 4)
        d.text((x0 + w / 2, H / 2), t, font=f, fill=fg, anchor='mm')
    im.save(path, quality=88)
def ball_texture(path, W=1024, H=512):
    """12 estrellas pentagonales sobre blanco, costuras y aro de color"""
    p = (1 + 5 ** .5) / 2; ic = np.array([(0, s1, s2 * p) for s1 in (-1, 1) for s2 in (-1, 1)] + [(s1, s2 * p, 0) for s1 in (-1, 1) for s2 in (-1, 1)] + [(s2 * p, 0, s1) for s1 in (-1, 1) for s2 in (-1, 1)], float); ic /= np.linalg.norm(ic[0])
    th, ph = np.meshgrid((np.arange(W) + .5) / W * 2 * math.pi, (np.arange(H) + .5) / H * math.pi); D = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], -1); dots = D @ ic.T; k = dots.argmax(-1); r = np.arccos(np.clip(dots.max(-1), -1, 1)); s2 = np.sort(dots, -1); col = np.ones((H, W, 3), np.float32) * (244, 245, 242); an = np.zeros((H, W))
    for i, c in enumerate(ic):
        nb = ic[np.argsort(-(ic @ c))[1]]; u = nb - c * (nb @ c); u /= np.linalg.norm(u); v = np.cross(c, u); m = k == i; an[m] = np.arctan2(D[m] @ v, D[m] @ u)
    star = .30 + .085 * np.cos(5 * an); A = np.array([(8, 74, 82), (250, 104, 36)], np.float32)[(np.arange(12) % 3 == 0).astype(int)][k]
    m = ss(star + .008, star - .008, r)[..., None]; col = col * (1 - m) + A * m; ring = (ss(star + .055, star + .045, r) * ss(star + .022, star + .032, r))[..., None]; col = col * (1 - ring) + np.array((190, 210, 60)) * ring
    seam = np.exp(-((s2[..., -1] - s2[..., -2]) / .008) ** 2)[..., None]; col = col * (1 - seam * .55); seam2 = np.exp(-((r - star) / .006) ** 2)[..., None]; col *= 1 - seam2 * .35
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(path, quality=92)
