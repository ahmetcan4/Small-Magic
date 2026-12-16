"""Review stills of v4 (same cameras each pass): blender -b regent_v4.blend -P shots.py -- outdir view,view [px] [samples]"""
import bpy, sys, math, os
from mathutils import Vector as V
a = sys.argv[sys.argv.index('--')+1:]; out = a[0]; want = a[1].split(','); px = int(a[2]) if len(a) > 2 else 640
os.makedirs(out, exist_ok=True); sc = bpy.context.scene; rig = bpy.data.objects['Orvane']
sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = int(a[3]) if len(a) > 3 else 10; sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[1].default_value = 1.0
N, L = w.node_tree.nodes, w.node_tree.links; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0]); cr = N.new('ShaderNodeValToRGB'); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; L.new(sp.outputs[2], mr.inputs[0]); L.new(mr.outputs[0], cr.inputs[0])
E = cr.color_ramp.elements; E[0].position = .0; E[0].color = (.010,.012,.018,1); E[1].position = 1.0; E[1].color = (.10,.14,.22,1)
for p_, c_ in ((.47,(.020,.024,.034,1)),(.505,(.34,.40,.50,1)),(.60,(.16,.20,.28,1)),(.78,(.05,.065,.10,1)),(.86,(.42,.50,.62,1)),(.92,(.10,.13,.20,1))): x = E.new(p_); x.color = c_
lp = N.new('ShaderNodeLightPath'); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); L.new(cr.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.105,.125,.165,1); L.new(mx.outputs[2], b.inputs[0])
for nm, en, loc, size, c in (('key', 420, (-3.5, -5.0, 5.5), 4.0, (0.92, 0.95, 1)), ('rl', 430, (-4.2, 3.6, 4.2), 2.2, (0.62, 0.78, 1)), ('rr', 430, (4.2, 3.4, 3.6), 2.2, (0.62, 0.78, 1)), ('low', 60, (2.5, -4.0, 0.6), 2.0, (1, 0.62, 0.42))):
    d = bpy.data.lights.new(nm, 'AREA'); d.energy = en; d.color = c; d.size = size; o = bpy.data.objects.new(nm, d); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (V((0, 0, 1.9)) - V(loc)).to_track_quat('-Z', 'Y').to_euler()
su = bpy.data.lights.new('sun', 'SUN'); su.energy = 1.3; su.color = (.80,.88,1); su.angle = .4; so = bpy.data.objects.new('sun', su); sc.collection.objects.link(so); so.rotation_euler = (math.radians(52), 0, math.radians(-38))
me = bpy.data.meshes.new('Floor'); me.from_pydata([(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)], [], [(0,1,2,3)]); fm = bpy.data.materials.new('fl'); fm.use_nodes = True; p = fm.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.04,.048,.06,1); p.inputs['Roughness'].default_value = .9; me.materials.append(fm); sc.collection.objects.link(bpy.data.objects.new('Floor', me))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'
S = {'face':('Idle',(-.42,-2.2,2.36),(0,0,2.50),18,1),'bust':('Idle',(-.95,-4.6,1.95),(0,0,2.34),23,1),'full':('Idle',(-2.2,-8.2,1.5),(0,0,1.60),26,.75),'front':('Idle',(0,-8.4,1.5),(0,0,1.60),26,.75),'back':('Idle',(1.6,8.2,1.9),(0,0,1.60),26,.75),'side':('Idle',(8.4,0,1.6),(0,0.1,1.60),26,.75),'sideh':('Idle',(-3.0,-.2,2.45),(0,0,2.50),20,1),
     'torso':('Idle',(-.9,-3.6,2.05),(0,0,1.92),17,1),'legs':('Idle',(-1.4,-5.0,.9),(0,0,.85),22,.75),'fight':('Idle',(-2.6,-12.6,2.3),(0,0,1.75),20,1),'ascend':('Ascend',(-1.2,-9.0,1.3),(0,0,2.35),30,1),'ascb':('Ascend',(2.4,8.6,2.6),(0,0,2.30),30,1),
     'lunge':('Lunge',(-5.2,-6.0,1.5),(0,-.1,1.45),27,1),'kick':('Kick',(-6.4,-4.6,1.6),(0,-.3,1.70),28,1),'axe':('Axe',(-6.6,-4.0,1.8),(0,-.2,2.10),32,1),'slam':('Slam',(-6.0,-5.0,1.8),(0,-.4,1.25),27,1),'twist':('Twist',(-3.6,-7.0,1.6),(0,0,1.45),26,1),'coil':('Coil',(-3.6,-7.0,1.7),(0,-.3,1.55),27,1),'apex':('Apex',(-2.4,-8.8,2.0),(0,0,2.75),31,1)}
for k in want:
    act, loc, tgt, fov, asp = S[k]; rig.animation_data.action = bpy.data.actions[act]; sc.frame_set(1); bpy.context.view_layer.update()
    sc.render.resolution_x, sc.render.resolution_y = int(px*asp), px
    cam.location = V(loc); cam.data.angle_y = math.radians(fov); cam.rotation_euler = (V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler(); sc.render.filepath = f'{out}/{k}.png'; bpy.ops.render.render(write_still=True)
