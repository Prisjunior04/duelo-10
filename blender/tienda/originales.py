"""Miniaturas del balón y del uniforme originales del juego, los dos diseños gratuitos. No crea modelos nuevos."""
import bpy, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
from uniformes import arquero, posa
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
def original(n, color):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; c = t.nodes.new('ShaderNodeTexImage'); c.image = imagen(os.path.abspath(os.path.join(RAIZ, 'textures', color))); t.links.new(c.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5; return m
def balon():
    limpia(); bpy.ops.import_scene.gltf(filepath=os.path.join(RAIZ, 'models', 'balon.glb')); o = [o for o in bpy.data.objects if o.type == 'MESH'][0]; o.data.materials.clear(); o.data.materials.append(original('balon', 'balon.webp')); o.rotation_mode = 'XYZ'; o.rotation_euler = (.35, .2, .6)
    estudio((0, -1, .22), (0, 0, 0), 122, esc=.5); foto(os.path.join(MINI, 'balon_original.webp'))
def kit():
    arquero('arquero_a', None, ('guantes', 'botas', 'pelo', 'ojos')); posa(28)
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('kit'): o.data.materials.clear(); o.data.materials.append(original('kit', 'arquero_a_kit.webp'))
    estudio((-.55, -3.2, 1.45), (0, 0, 1.25), 104, esc=1.25); foto(os.path.join(MINI, 'kit_original.webp'))
if __name__ == '__main__': balon(); kit()
