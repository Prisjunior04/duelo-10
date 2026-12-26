"""Texturas del campo: césped y balón (diseños originales)."""
import math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pinturas import ss, fbm, font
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
