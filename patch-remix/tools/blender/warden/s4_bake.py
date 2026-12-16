"""From the fine meshes to the game's: the way each point of the picture faces (object space, in the modelling pose) and how much sky it sees. work/bake_n.npy, work/bake_ao.npy"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, 'build.blend')); sc = bpy.context.scene; N = 2048
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'; sc.cycles.use_denoising = False; sc.render.use_persistent_data = True
bpy.data.collections['LOW'].hide_render = False; w = sc.world or bpy.data.worlds.new('w'); sc.world = w
low = [o for o in bpy.data.objects if o.name.startswith('L_')]; hi = {o.name[2:]: o for o in bpy.data.objects if o.name.startswith('H_')}
for o in bpy.data.objects:
    if o.name.startswith(('M_',)): o.hide_render = True
imgs = {}
for k, c in (('n', (.5, .5, .5, 1)), ('ao', (1, 1, 1, 1))): im = bpy.data.images.new(k, N, N, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = c; imgs[k] = im
mat = bpy.data.materials.new('bake'); mat.use_nodes = True; tn = mat.node_tree.nodes.new('ShaderNodeTexImage'); mat.node_tree.nodes.active = tn
for o in low: o.data.materials.clear(); o.data.materials.append(mat); o.hide_render = True
if sc.world: sc.world.light_settings.distance = .10
CAGE = {'Hand': .004, 'Face': .003, 'Vest': .006, 'CoatBody': .006}
def cage(n): return CAGE.get(n, .0035 if n.startswith(('Lock', 'Book', 'Amulet', 'Button', 'Eye', 'Lash', 'Sash')) else .004 if n.startswith(('B', 'S', 'F')) else .009)
def bake(o, kind, samples):
    tn.image = imgs[kind]; sc.cycles.samples = samples; bpy.ops.object.select_all(action='DESELECT'); h = hi[o.name[2:]]; h.select_set(True); o.hide_render = False; o.select_set(True); bpy.context.view_layer.objects.active = o; c = cage(o.name[2:])
    bpy.ops.object.bake(type={'n': 'NORMAL', 'ao': 'AO'}[kind], use_selected_to_active=True, cage_extrusion=c, max_ray_distance=c * 2.2, margin=0, use_clear=False, normal_space='OBJECT', target='IMAGE_TEXTURES'); o.hide_render = True
def save(k): b = np.empty(N * N * 4, np.float32); imgs[k].pixels.foreach_get(b); np.save(os.path.join(WORK, f'bake_{k}.npy'), b.reshape(N, N, 4).astype(np.float16))
for i, o in enumerate(low): bake(o, 'n', 4)
save('n'); say('normals')
for i, o in enumerate(low): bake(o, 'ao', 48)
save('ao'); say('sky')
