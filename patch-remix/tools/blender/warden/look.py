"""look.py in.blend out_prefix views size : quick stills (Eevee), neutral studio. A view: name of VIEWS."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
a = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a[0])); sc = bpy.context.scene
VIEWS = {'front': (0, 0, .95, 2.05), 'three': (35, 4, .95, 2.05), 'side': (90, 0, .95, 2.05), 'back': (180, 2, .95, 2.05), 'back3': (215, 6, .95, 2.05), 'right': (-40, 4, .95, 2.05), 'face': (0, 0, 1.69, .34), 'face3': (32, 2, 1.69, .34), 'faces': (90, 0, 1.69, .34), 'bust': (15, 2, 1.58, .75), 'bustb': (200, 8, 1.5, .85), 'belt': (0, 3, 1.02, .6), 'belt2': (-50, 5, 1.0, .6), 'belt3': (50, 5, 1.0, .6), 'boots': (25, 10, .25, .65), 'handR': (-60, 5, .9, .4), 'handL': (60, 5, .9, .4), 'chest': (0, 4, 1.35, .55), 'eye': (0, 0, 1.675, .13), 'eye3': (35, 0, 1.675, .13), 'hoodb': (200, 12, 1.62, .6), 'hoods': (90, 2, 1.62, .6)}
sc.render.engine = 'BLENDER_EEVEE'; W_, H_ = int(a[3]), int(int(a[3]) * 1.0); sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = False
sc.eevee.taa_render_samples = 24
try: sc.eevee.use_raytracing = False
except Exception: pass
w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.42, .47, .55, 1); bg.inputs[1].default_value = .45
for nm, (az, el, e, col, size) in {'key': (35, 40, 60, (1, .95, .88), 1.5), 'rim': (205, 35, 70, (.75, .8, 1), 1), 'fill': (-70, 15, 14, (.8, .85, 1), 2)}.items():
    l = bpy.data.lights.new(nm, 'AREA'); l.energy = e; l.color = col; l.size = size; o = link(bpy.data.objects.new(nm, l)); r = 3.6; o.location = (math.sin(math.radians(az)) * r * math.cos(math.radians(el)), -math.cos(math.radians(az)) * r * math.cos(math.radians(el)), 1.1 + r * math.sin(math.radians(el))); o.rotation_euler = (V((0, 0, 1.1)) - o.location).to_track_quat('-Z', 'Y').to_euler()
cam = link(bpy.data.objects.new('look', bpy.data.cameras.new('look'))); sc.camera = cam; cam.data.lens = 85; cam.data.sensor_width = 36; cam.data.clip_start = .02
for v in a[2].split(','):
    az, el, h, span = VIEWS[v]; tall = span > 1.5; sc.render.resolution_x = int(W_ * (.62 if tall else 1)); sc.render.resolution_y = H_; d = span / 2 / math.tan(math.atan(18 / 85)); cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36
    e, z = math.radians(el), math.radians(az); cam.location = (math.sin(z) * d * math.cos(e), -math.cos(z) * d * math.cos(e), h + d * math.sin(e)); cam.rotation_euler = (V((0, 0, h)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.abspath(f'{a[1]}_{v}.png'); bpy.ops.render.render(write_still=True)
say('looked')
