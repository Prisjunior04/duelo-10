"""Siluetas de Volea y A los pies para los mandos premium: se sacan de las animaciones del juego (blender/blend/tiros.blend) y se trazan como SVG.
   python blender/tienda/mandos_iconos.py   ->  escribe los `d` que usa js/mandos.js"""
import bpy, os, math, tempfile
import numpy as np
from mathutils import Vector
from PIL import Image
from skimage import measure
AQUI = os.path.dirname(os.path.abspath(__file__)); N = 512
bpy.ops.wm.open_mainfile(filepath=os.path.join(AQUI, '..', 'blend', 'tiros.blend'))
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = N
for x in bpy.data.objects:
    if x.name.endswith('_lod'): x.hide_render = True
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.6; cam = bpy.data.objects.new('c', c); sc.collection.objects.link(cam); sc.camera = cam
rig = bpy.data.objects['RigArquero']; rig.animation_data_create(); tmp = os.path.join(tempfile.mkdtemp(), 's.png')
# acción, fotograma, giro del cuerpo (la volea va tumbada en el aire), balón (x, y, radio) en las unidades finales
for nombre, accion, fr, giro, balon in [('volea', 'volea', 45, 52, (29.6, 6.2, 3.4)), ('suelo', 'tiro_suelo', 74, 0, (28.2, 28.2, 3.8))]:
    a = bpy.data.actions[accion]; rig.animation_data.action = a
    if a.slots: rig.animation_data.action_slot = a.slots[0]
    sc.frame_set(fr); h = rig.matrix_world @ rig.pose.bones['pelvis'].head; d = Vector((1, 0, .05)); cam.location = Vector((h.x, h.y, 1)) + d * 6; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    m = Image.open(tmp).convert('RGBA').getchannel('A').transpose(Image.FLIP_LEFT_RIGHT).rotate(giro, Image.BICUBIC); q = np.pad(np.asarray(m) / 255., 4)
    from scipy.ndimage import gaussian_filter; q = gaussian_filter(q, 1.6)
    C = max(measure.find_contours(q, .5), key=len)[:, ::-1]; lo, hi = C.min(0), C.max(0)
    alto, x0, y0 = (25, 1.5, 7.) if nombre == 'volea' else (30, 5., 2.); ancho = 29 if nombre == 'volea' else 23
    k = min(ancho / (hi - lo)[0], alto / (hi - lo)[1]); P = (C - lo) * k + (x0, y0); P = measure.approximate_polygon(P, .16)[:-1]
    # curva suave por los puntos medios
    M = (P + np.roll(P, -1, 0)) / 2; f = lambda p: '%g %g' % (round(p[0], 1), round(p[1], 1)); s = 'M' + f(M[-1]) + ''.join('Q' + f(P[i]) + ' ' + f(M[i]) for i in range(len(P))) + 'Z'
    print('SVG', nombre, balon, s)
