"""Erebus's game mesh and its bakes, in Blender (Patch's cloud Blender): low.npz and high.npz (sculpt.py) in, /work/out out.

Run in a session with low.npz (sculpt.py without --fine) and high.npz (with --fine) in /work, as run_blender_code of this
file's text, one step at a time (args {'step': 'mesh' | 'uv' | 'bake'}), looking at the scene between them:
  mesh  every piece of low.npz joined, lessened twice: `Erebus` (FULL triangles) and `ErebusLight` (LIGHT)
  uv    `Erebus` unwrapped (Smart UV Project) and packed
  bake  (high.npz loaded) onto `Erebus`'s UVs: its normals, in object space (ship.py turns them into the game's own tangent frame),
        written as half-float .npy to /work/out, with the two meshes as out/mesh.npz. (His occlusion is not baked here: ship.py
        measures it from shape.py's own distances, which nothing else in the scene can darken.)
In Blender he stands z up (game x, y, z -> Blender x, -z, y)."""
import bpy, math, os, numpy as np

WORK = '/work'; OUT = f'{WORK}/out'; os.makedirs(OUT, exist_ok=True)
FULL, LIGHT, SIZE = 30000, 12000, 2048
step = args.get('step', 'mesh')

def to_b(V): return np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)
def to_g(V): return np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1)
def mesh_object(name, V, F):
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist()); me.validate(); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
def joined(path, name):
    Q = np.load(path); Vs, Fs, n = [], [], 0
    for k in Q.files:
        if k.endswith('_V'): V = Q[k].astype(float); Vs.append(V); Fs.append(Q[k[:-2] + '_F'].astype(int) + n); n += len(V)
    return mesh_object(name, to_b(np.concatenate(Vs)), np.concatenate(Fs))
def apply(ob):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data; ob.modifiers.clear(); ob.data = me; bpy.data.meshes.remove(old); return ob
def tris_of(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)
def active(ob):
    for o in bpy.context.scene.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob

result = {}
if step == 'mesh':
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
    src = joined(f'{WORK}/low.npz', 'ErebusSource')
    for name, target in (('Erebus', FULL), ('ErebusLight', LIGHT)):
        ob = src.copy(); ob.data = src.data.copy(); ob.name = name; bpy.context.scene.collection.objects.link(ob)
        m = ob.modifiers.new('less', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = min(1, target / tris_of(src)); m.use_collapse_triangulate = True
        apply(ob); ob.data.shade_smooth(); result[name] = tris_of(ob)
    src.hide_viewport = src.hide_render = True
    bpy.data.objects['ErebusLight'].location.x = 1.9
elif step == 'uv':
    ob = bpy.data.objects['Erebus']; active(ob)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0025, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=0.0025)
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(ob.data.loops) * 2, np.float32); ob.data.uv_layers.active.data.foreach_get('uv', uv)
    result = {'islands_uv_min': uv.reshape(-1, 2).min(0).tolist(), 'max': uv.reshape(-1, 2).max(0).tolist()}
elif step == 'bake':
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    ob = bpy.data.objects['Erebus']
    high = bpy.data.objects.get('ErebusHigh') or joined(f'{WORK}/high.npz', 'ErebusHigh'); high.data.shade_smooth(); high.hide_viewport = False; high.hide_render = False
    def target(name, float_=True):
        if name in bpy.data.images: bpy.data.images.remove(bpy.data.images[name])
        im = bpy.data.images.new(name, SIZE, SIZE, alpha=False, float_buffer=float_); im.colorspace_settings.name = 'Non-Color'
        mat = bpy.data.materials.get('ErebusBake') or bpy.data.materials.new('ErebusBake'); mat.use_nodes = True
        nt = mat.node_tree; [nt.nodes.remove(n) for n in list(nt.nodes) if n.type == 'TEX_IMAGE']
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = im; nt.nodes.active = tn
        ob.data.materials.clear(); ob.data.materials.append(mat)
        return im
    def save(im, name):
        # (half floats, linear, as baked; bottom row first, as Blender keeps them)
        px = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(px); np.save(f'{OUT}/{name}.npy', px.reshape(SIZE, SIZE, 4)[..., :3].astype(np.float16))
    # (his normals, from the fine surface, onto his UVs: object space)
    im = target('nrm'); high.select_set(True); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    for o in sc.objects:
        if o not in (ob, high): o.select_set(False)
    sc.cycles.samples = 4; bk = sc.render.bake; bk.margin = 16; bk.use_selected_to_active = True; bk.cage_extrusion = 0.012; bk.max_ray_distance = 0.03; bk.normal_space = 'OBJECT'
    bpy.ops.object.bake(type='NORMAL', normal_space='OBJECT', use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.03, margin=16)
    save(im, 'nrm')
    # (the two meshes, for ship.py: game axes; Erebus with a UV for each corner)
    out = {}
    for name in ('Erebus', 'ErebusLight'):
        o = bpy.data.objects[name]; me = o.data; me.calc_loop_triangles()
        V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
        T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T)
        out[f'{name}_V'] = to_g(V).astype(np.float32); out[f'{name}_F'] = T.reshape(-1, 3).astype(np.int32)
        if name == 'Erebus':
            L = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', L)
            uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv)
            out['Erebus_UV'] = uv.reshape(-1, 2)[L].reshape(-1, 3, 2)
    np.savez_compressed(f'{OUT}/mesh.npz', **out)
    result = {k: list(v.shape) for k, v in out.items()}
print(result)
