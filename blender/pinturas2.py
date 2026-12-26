"""Texturas del estadio: césped, líneas, vallas y balón (diseños originales)."""
import math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pinturas import ss, fbm, font
def pitch_texture(path, GX, HALF, LX, SX, SZ, W=2048, H=2816):
    """Mapa grande de la cancha (x ±9,2 m, z ±12,65 m): tono del césped, corte en franjas, desgaste, tierra y líneas pintadas.
       El detalle de briznas lo pone la baldosa renderizada en Blender."""
    A, B = 9.2, 12.65; X, Z = np.meshgrid((np.arange(W) + .5) / W * 2 * A - A, (np.arange(H) + .5) / H * 2 * B - B); X, Z = X.astype(np.float32), Z.astype(np.float32); lin = lambda c: np.array(c, np.float32)
    n, n2, n3, n4 = fbm(H, W, 5, 11), fbm(H, W, 300, 12, 3), fbm(H, W, 34, 13, 4), fbm(H, W, 12, 14, 4); s = ss(-.05, .05, np.sin(Z * math.pi / 2)); inn = ss(LX + .12, LX - .02, np.abs(X)) * ss(HALF + .7, HALF + .5, np.abs(Z)); s = s * inn + .45 * (1 - inn)
    im = lin((92, 128, 50)) * s[..., None] + lin((74, 110, 42)) * (1 - s[..., None]); im *= (.80 + .40 * n4 + .16 * (n3 - .5))[..., None]; m = ss(.52, .70, n)[..., None] * .35; im = im * (1 - m) + lin((122, 134, 62)) * m
    d = np.zeros((H, W), np.float32)
    for sg in (-1, 1):
        d += 1.05 * np.exp(-((X / 1.9) ** 2 + ((Z - sg * (HALF - .75)) / .75) ** 2)) + .55 * np.exp(-(((X - .4 * sg) / 2.3) ** 2 + ((Z - sg * (HALF - 2.1)) / 1.15) ** 2)) + .22 * np.exp(-((X / 1.6) ** 2 + ((Z - sg * 3.4) / 1.4) ** 2))
    d += .22 * np.exp(-(X ** 2 + Z ** 2) / 1.2); d = d * (.35 + 1.25 * n3) * (.6 + .8 * n4); dry = ss(.16, .50, d); dirt = ss(.50, .92, d + .22 * (n2 - .5))
    im += (lin((139, 128, 70)) - im) * (dry * .62)[..., None]; im += (lin((134, 100, 66)) * (.80 + .4 * n2)[..., None] - im) * (dirt * .80)[..., None]
    L = np.zeros((H, W), np.float32); lw = .055; e = .012
    def seg(cx, cz, hx, hz): L[:] = np.maximum(L, ss(e, -e, np.maximum(np.abs(X - cx) - hx, np.abs(Z - cz) - hz)))
    ax_, az_ = 4.3, 3.3
    for sg in (-1, 1):
        seg(0, sg * HALF, LX + lw, lw); seg(sg * LX, 0, lw, HALF + lw); seg(0, sg * (HALF - az_), ax_, lw)
        for x in (-ax_, ax_): seg(x, sg * (HALF - az_ / 2), lw, az_ / 2 + lw)
        r = np.hypot(X, Z - sg * (HALF - az_)); L[:] = np.maximum(L, ss(lw + e, lw - e, np.abs(r - .9)) * (sg * (Z - sg * (HALF - az_)) < 0)); L[:] = np.maximum(L, ss(.11, .09, np.hypot(X, Z - sg * (HALF - 2.4))))
        for sx in (-1, 1): L[:] = np.maximum(L, ss(lw + e, lw - e, np.abs(np.hypot(X - sx * LX, Z - sg * HALF) - .5)) * (np.abs(X) < LX) * (np.abs(Z) < HALF))
    seg(0, 0, LX, lw); L[:] = np.maximum(L, ss(lw + e, lw - e, np.abs(np.hypot(X, Z) - 1.7))); L[:] = np.maximum(L, ss(.12, .10, np.hypot(X, Z)))
    L *= np.clip(.95 + .7 * (n2 - .5) - .45 * dirt - .15 * dry, 0, 1); im += (lin((232, 236, 226)) - im) * (L * .92)[..., None]
    ed = ss(8.6, 9.1, np.abs(X)) + ss(12.0, 12.5, np.abs(Z)); im += (lin((92, 122, 52)) - im) * np.clip(ed, 0, 1)[..., None]          # los bordes acaban en césped liso: fuera del mapa se repite
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(path, quality=84)
def led_texture(path, W=4096, H=256):
    """lonas publicitarias de marcas inventadas; u 0..1 = seis lonas; cada valla empieza y termina en una lona entera"""
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); ads = [('DUELO 10', (18, 22, 34), (244, 246, 248)), ('GUANTE DE ORO', (18, 22, 34), (236, 190, 72)), ('MANOTAZO', (186, 28, 24), (250, 250, 250)), ('NIDO SPORT', (236, 238, 240), (22, 28, 46)), ('LIGA DE PORTEROS', (18, 22, 34), (244, 246, 248)), ('RED VIVA', (14, 92, 84), (244, 248, 246))]
    w = W / len(ads)
    for i, (t, bg, fg) in enumerate(ads):
        x0 = int(i * w); d.rectangle([x0, 0, int(x0 + w), H], fill=bg)
        for k in range(5): q = tuple(int(b + (f - b) * .05) for b, f in zip(bg, fg)); d.polygon([(x0 + k * 150, H), (x0 + k * 150 + 60, H), (x0 + k * 150 + 170, 0), (x0 + k * 150 + 110, 0)], fill=q)
        f = font(112); 
        while f.getlength(t) > w - 70: f = font(f.size - 4)
        d.text((x0 + w / 2, H / 2), t, font=f, fill=fg, anchor='mm')
    im.save(path, quality=88)
def ball_texture(path, npath, W=2048, H=1024):
    """12 estrellas pentagonales sobre blanco, costuras y aro de color"""
    p = (1 + 5 ** .5) / 2; ic = np.array([(0, s1, s2 * p) for s1 in (-1, 1) for s2 in (-1, 1)] + [(s1, s2 * p, 0) for s1 in (-1, 1) for s2 in (-1, 1)] + [(s2 * p, 0, s1) for s1 in (-1, 1) for s2 in (-1, 1)], float); ic /= np.linalg.norm(ic[0])
    th, ph = np.meshgrid((np.arange(W) + .5) / W * 2 * math.pi, (np.arange(H) + .5) / H * math.pi); D = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], -1); dots = D @ ic.T; k = dots.argmax(-1); r = np.arccos(np.clip(dots.max(-1), -1, 1)); s2 = np.sort(dots, -1); col = np.ones((H, W, 3), np.float32) * (244, 245, 242); an = np.zeros((H, W))
    for i, c in enumerate(ic):
        nb = ic[np.argsort(-(ic @ c))[1]]; u = nb - c * (nb @ c); u /= np.linalg.norm(u); v = np.cross(c, u); m = k == i; an[m] = np.arctan2(D[m] @ v, D[m] @ u)
    star = .30 + .085 * np.cos(5 * an); A = np.array([(8, 74, 82), (250, 104, 36)], np.float32)[(np.arange(12) % 3 == 0).astype(int)][k]
    m = ss(star + .008, star - .008, r)[..., None]; col = col * (1 - m) + A * m; ring = (ss(star + .055, star + .045, r) * ss(star + .022, star + .032, r))[..., None]; col = col * (1 - ring) + np.array((190, 210, 60)) * ring
    seam = np.exp(-((s2[..., -1] - s2[..., -2]) / .008) ** 2)[..., None]; col = col * (1 - seam * .55); seam2 = np.exp(-((r - star) / .006) ** 2)[..., None]; col *= 1 - seam2 * .35
    # paneles: relieve acolchado, surco de costura y grano fino
    e1 = s2[..., -1] - s2[..., -2]; fb = fbm(H, W, 400, 3, 2); hg = -1.0 * np.exp(-(e1 / .010) ** 2) - .9 * np.exp(-((r - star) / .009) ** 2) + .10 * fb; hg = hg.astype(np.float32); sn = np.maximum(np.sin(ph), .08)
    dx = (np.roll(hg, -1, 1) - np.roll(hg, 1, 1)) * 1.1 / sn; dy = (np.roll(hg, -1, 0) - np.roll(hg, 1, 0)) * 1.1; q = np.sqrt(dx ** 2 + dy ** 2 + 1); Image.fromarray((np.stack([-dx / q, dy / q, 1 / q], -1) * 127.5 + 127.5).astype(np.uint8)).save(npath, quality=90)
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(path, quality=92)
