"""Piezas comunes de la tienda: ruido y paneles sobre la esfera, mapas de relieve y material, exportación y estudio de fotos."""
import bpy, os, sys, math
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); BL = os.path.dirname(AQUI); RAIZ = os.path.dirname(BL)
sys.path[:0] = [AQUI, BL]
A = os.path.join(RAIZ, 'assets', 'tienda'); MOD, TEX, MINI = (os.path.join(A, d) for d in ('modelos', 'texturas', 'mini')); BLEND = os.path.join(BL, 'blend', 'tienda')
for d in (MOD, TEX, MINI, BLEND): os.makedirs(d, exist_ok=True)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mezcla(c, m, k, f=1): return c + (np.asarray(k, np.float32) - c) * (np.clip(m, 0, 1) * f)[..., None]
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
def limpia(): bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------- ruido 3D ----------
def _h(i, j, k, s): n = (i * 374761393 + j * 668265263 + k * 1274126177 + s * 951274213) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.
def ruido(P, s=0):
    I = np.floor(P).astype(np.int64); f = P - I; f = f * f * (3 - 2 * f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + _h(I[..., 0] + a, I[..., 1] + b, I[..., 2] + c, s) * np.abs(1 - a - f[..., 0]) * np.abs(1 - b - f[..., 1]) * np.abs(1 - c - f[..., 2])
    return o
def fbm3(P, n=5, s=0):
    o, a, t = 0, 1, 0
    for k in range(n): o = o + a * ruido(P * 2 ** k + 17.3 * k, s + k); t += a; a *= .5
    return o / t

# ---------- imágenes ----------
def guarda(a, ruta, q=88): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(ruta, quality=q, method=6)
def normal(h, k=1., sx=1.):
    """relieve -> mapa normal. x hacia la derecha, y hacia abajo de la imagen, como lo lee `bump` en js/render.js"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k * sx; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; q = np.sqrt(dx * dx + dy * dy + 1); return np.stack([-dx / q, -dy / q, 1 / q], -1) * 127.5 + 127.5
def mapas(nombre, col, nor, ru, me, em, lado=2):
    """guarda color, relieve y material (R = rugosidad, G = metal, B = luz propia); el de material va a la mitad"""
    guarda(col, os.path.join(TEX, nombre + '_c.webp'), 86); guarda(nor, os.path.join(TEX, nombre + '_n.webp'), 86)
    m = np.stack([np.broadcast_to(x, col.shape[:2]) for x in (ru, me, em)], -1) * 255; im = Image.fromarray(np.clip(m, 0, 255).astype(np.uint8)); im.resize((im.width // lado, im.height // lado), Image.BOX).save(os.path.join(TEX, nombre + '_m.webp'), quality=88, method=6)

# ---------- exportar ----------
def exporta(ruta, **kw):
    bpy.ops.export_scene.gltf(filepath=ruta, export_format='GLB', export_yup=True, export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_normals=True, export_texcoords=True, export_all_influences=False, **kw); aprieta(ruta)
def aprieta(ruta):
    """la misma cuantización de 05_comprimir.py, para un solo archivo"""
    import subprocess; subprocess.run([sys.executable, os.path.join(BL, '05_comprimir.py'), '--archivo', ruta], check=True)

# ---------- estudio ----------
def imagen(ruta, datos=False):
    i = bpy.data.images.load(ruta, check_existing=True); i.colorspace_settings.name = 'Non-Color' if datos else 'sRGB'; return i
def mat_mapas(nombre, base, relieve=None, fuerza=.0, normal=True, luz=3.):
    """material de Cycles con los mismos mapas que usa el juego"""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; T = lambda s, d: n.nodes.new('ShaderNodeTexImage')
    c = n.nodes.new('ShaderNodeTexImage'); c.image = imagen(base + '_c.webp'); n.links.new(c.outputs[0], b.inputs['Base Color'])
    r = n.nodes.new('ShaderNodeTexImage'); r.image = imagen(base + '_m.webp', True); s = n.nodes.new('ShaderNodeSeparateColor'); n.links.new(r.outputs[0], s.inputs[0]); n.links.new(s.outputs[0], b.inputs['Roughness']); n.links.new(s.outputs[1], b.inputs['Metallic'])
    k = n.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = luz; n.links.new(s.outputs[2], k.inputs[0]); n.links.new(k.outputs[0], b.inputs['Emission Strength']); n.links.new(c.outputs[0], b.inputs['Emission Color'])
    if normal:
        t = n.nodes.new('ShaderNodeTexImage'); t.image = imagen(base + '_n.webp', True); q = n.nodes.new('ShaderNodeSeparateColor'); w = n.nodes.new('ShaderNodeCombineColor'); inv = n.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; nm = n.nodes.new('ShaderNodeNormalMap')
        n.links.new(t.outputs[0], q.inputs[0]); n.links.new(q.outputs[0], w.inputs[0]); n.links.new(q.outputs[1], inv.inputs[1]); n.links.new(inv.outputs[0], w.inputs[1]); n.links.new(q.outputs[2], w.inputs[2]); n.links.new(w.outputs[0], nm.inputs['Color']); n.links.new(nm.outputs[0], b.inputs['Normal'])
    return m
def mira(o, a): from mathutils import Vector; o.rotation_euler = (Vector(a) - o.location).to_track_quat('-Z', 'Y').to_euler()
def luz(nombre, pos, a, w, tam, color=(1, 1, 1)):
    l = bpy.data.lights.new(nombre, 'AREA'); l.energy = w; l.size = tam; l.color = color; o = bpy.data.objects.new(nombre, l); bpy.context.collection.objects.link(o); o.location = pos; mira(o, a); return o
def estudio(ojo, a, lente=70, W=480, H=360, muestras=40, esc=1., tinte=(.6, .75, 1), mundo=.35):
    """luz de producto: principal, relleno, contra y un suelo que recoge la sombra. Fondo transparente"""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = .35; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('m'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.72, .78, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = mundo
    c = bpy.data.cameras.new('c'); c.lens = lente; c.clip_start = .001; c.clip_end = 2000; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = ojo; mira(o, a); sc.camera = o; e = esc; ax, ay, az = a
    luz('principal', (ax - 1.1 * e, ay - 1.3 * e, az + 1.5 * e), a, 42 * e * e, .7 * e); luz('contra', (ax + 1.2 * e, ay + 1.1 * e, az + .9 * e), a, 60 * e * e, .5 * e, tinte); luz('relleno', (ax + 1.5 * e, ay - 1.2 * e, az + .1 * e), a, 12 * e * e, 1.2 * e); return o
def foto(ruta, q=86, fondo=None):
    t = os.path.join('/tmp', 'foto_%d.png' % os.getpid()); bpy.context.scene.render.filepath = t; bpy.ops.render.render(write_still=True); im = Image.open(t).convert('RGBA')
    if fondo: b = Image.new('RGBA', im.size, fondo); b.alpha_composite(im); im = b.convert('RGB')
    im.save(ruta, quality=q, method=6); print('foto', os.path.basename(ruta), os.path.getsize(ruta))
