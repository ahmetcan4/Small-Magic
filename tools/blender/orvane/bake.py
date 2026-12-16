"""Orvane v4: the fine model -> the game's. blender -b regent_v4.blend -P bake.py -- outdir [--res 2048] [--budget 39000]
Each part gets a low mesh (the body and right hand: their MakeHuman cages; the halo: its own; the rest: hidden faces culled, then
collapsed), one atlas, and what the fine part has baked onto it: albedo, tangent normals, occlusion (all parts together), fissures.
Writes outdir/orvane_model.glb, outdir/maps.npz (uint8, top row first: pack_maps.py makes the WebPs), outdir/low.blend."""
import bpy, bmesh, sys, os, json, math, time
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
T0 = time.time(); a = sys.argv[sys.argv.index('--') + 1:]; OUT = os.path.abspath(a[0]); os.makedirs(OUT, exist_ok=True)
def arg(n, d): return a[a.index(n) + 1] if n in a else d
RES, BUDGET = int(arg('--res', 2048)), int(arg('--budget', 39600))
def say(*x): print('[bake]', f'{time.time() - T0:6.1f}s', *x, flush=True)
GAME = ['Hips', 'Spine', 'Chest', 'Upper', 'Neck', 'Head', 'HeadEnd', 'LClav', 'LArm', 'LFore', 'LHand', 'LHandEnd', 'RClav', 'RArm', 'RFore', 'RHand', 'RHandEnd', 'LClav2', 'LArm2', 'LFore2', 'LHand2', 'LHandEnd2', 'RClav2', 'RArm2', 'RFore2', 'RHand2', 'RHandEnd2', 'LUpLeg', 'LLeg', 'LFoot', 'LToe', 'LToeEnd', 'RUpLeg', 'RLeg', 'RFoot', 'RToe', 'RToeEnd', 'Jaw', 'JawEnd', 'Maw', 'MawEnd', 'Brow', 'BrowEnd']
#            triangles, texels to a metre (1 = the cloth's), how far out the rays start (m)
PARTS = {'Body': (0, 1.6, .016), 'HandR': (0, 1.8, .010), 'Halo': (0, .8, .010), 'Mask': (3300, 3.0, .008), 'Casque': (900, 1.5, .010), 'Horns': (0, 1.3, .010), 'Breast': (2600, 1.9, .012), 'Belly': (2100, 1.8, .010), 'Throat': (420, 2.0, .008), 'Carapace': (1500, 1.3, .012), 'Belt': (900, 1.6, .010), 'Cuisses': (1500, 1.3, .012),
         'WingArmL': (0, 1.0, .010), 'WingArmR': (0, 1.0, .010), 'Pauldron': (1300, 1.4, .010), 'VambraceL': (950, 1.3, .010), 'ArmPlateR': (800, 1.6, .010), 'SpursR': (0, 1.2, .006), 'HandL': (1500, 1.3, .006), 'Tabard': (1000, 1.5, .010), 'HipBlades': (0, 1.2, .010), 'Skirt': (1300, .9, .014), 'Mantle': (1600, .9, .014),
         'GreaveL': (950, 1.3, .010), 'GreaveR': (950, 1.3, .010), 'SabatonL': (700, 1.2, .008), 'SabatonR': (700, 1.2, .008), 'Leggings': (1500, 1.1, .010), 'Feather0': (0, 1.7, .030), 'Feather1': (0, 1.7, .030), 'Feather2': (0, 1.7, .030), 'Feather3': (0, 2.2, .020), 'Feather4': (0, 2.6, .012)}
WITH = {}                                                 # (baked onto a part, not kept as a mesh)
sc = bpy.context.scene; rig = bpy.data.objects['Orvane']; rig.data.pose_position = 'REST'; bpy.context.view_layer.update()
names = [b.name for b in rig.data.bones]; extra = [n for n in names if n not in GAME and n != 'Root']; tails = {n: [round(x, 4) for x in rig.matrix_world @ rig.data.bones[n].tail_local] for n in extra}
def tris(me): return sum(len(p.vertices) - 2 for p in me.polygons)
def xyz(me): b = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', b); return b.reshape(-1, 3)
def attr(me, k):
    c = me.color_attributes.get(k)
    if not c: return np.zeros((len(me.vertices), 3))
    b = np.empty(len(me.vertices) * 4, np.float32); c.data.foreach_get('color', b); return b.reshape(-1, 4)[:, :3]
def applied(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = me
def new(name, src):
    o = bpy.data.objects.new(name, src.data.copy()); sc.collection.objects.link(o)
    if o.data.shape_keys and not name.endswith('HandR'): o.shape_key_clear()
    for g in src.vertex_groups:
        if g.name not in o.vertex_groups: o.vertex_groups.new(name=g.name)
    return o
def collapse(o, n):
    t = tris(o.data)
    if n and t > n: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n / t; m.use_collapse_triangulate = True; applied(o)

HP = {o.name: o for o in sc.objects if o.type == 'MESH' and not o.name.startswith('_') and (not o.hide_render or o.name.startswith('Feather'))}; HP = {n: o for n, o in HP.items() if n not in ('WingL', 'WingR')}; [setattr(o, 'hide_render', False) for o in HP.values()]   # (the wings' feathers are read from five, laid flat by themselves)
unk = [n for n in HP if n not in PARTS and not any(n in w for w in WITH.values())]; assert not unk, unk
for o in HP.values():
    for m in list(o.modifiers): o.modifiers.remove(m) if m.type == 'ARMATURE' else None
for n in ('Halo', '_LP_Halo', 'Horns', 'SpursR', 'HipBlades', 'WingArmL', 'WingArmR'):
    me = bpy.data.objects[n].data; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
for o in HP.values(): o.data.name = 'fine_' + o.name
say('fine', sum(tris(o.data) for o in HP.values()), 'triangles in', len(HP))
LPS = {}; fixed = 0; CAGED = {n for n in PARTS if bpy.data.objects.get('_LP_' + n)}
for n, (want, dens, ext) in PARTS.items():
    src = bpy.data.objects.get('_LP_' + n) or HP[n]; o = new('L_' + n, src); LPS[n] = o; o.hide_render = False
    if src is not HP[n]:
        if n == 'Body':
            hp = HP[n].data; bv = BVHTree.FromPolygons([v.co for v in hp.vertices], [p.vertices[:] for p in hp.polygons]); P = [bv.find_nearest(v.co) for v in o.data.vertices]
            for v, h in zip(o.data.vertices, P):
                if h[0] is not None and h[3] < 0.03: v.co = h[0]
            del bv
        if n in ('Body', 'HandR'):                                               # (what burns on him is thinner than the cage is fine: the most of it near each vertex, for his aura)
            H = xyz(HP[n].data); F = attr(HP[n].data, 'fissure'); C = attr(HP[n].data, 'char'); hot = np.nonzero(F.max(1) > 0.05)[0]; kd = KDTree(len(hot)); [kd.insert(H[i], int(i)) for i in hot]; kd.balance(); ka = KDTree(len(H)); [ka.insert(p, i) for i, p in enumerate(H)]; ka.balance()
            f2 = []; c2 = []
            for v in o.data.vertices: r = [F[i] for _, i, _ in kd.find_range(v.co, 0.011)]; f2.append(np.max(r, 0) if r else np.zeros(3)); c2.append(np.mean([C[i] for _, i, _ in ka.find_n(v.co, 6)], 0))
            for k, x in (('fissure', f2), ('char', c2)):
                ca = o.data.color_attributes.get(k) or o.data.color_attributes.new(k, 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.hstack([np.array(x), np.ones((len(x), 1))]).astype(np.float32).ravel())
        if want: collapse(o, want)
        fixed += tris(o.data); say('cage', n, tris(o.data))
    else:
        rim = [i for i, m in enumerate(o.data.materials) if m.name.startswith('metal_rim')]
        if rim: bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in rim], context='FACES'); bm.to_mesh(o.data); bm.free()
        collapse(o, want * 4)
# ---- what can never be seen is not kept: faces no ray gets out from, but for the ring next to what can
VV, FF, off = [], [], 0
for o in LPS.values(): VV += [tuple(v.co) for v in o.data.vertices]; FF += [[i + off for i in p.vertices] for p in o.data.polygons]; off = len(VV)
B = BVHTree.FromPolygons(VV, FF); rng = np.random.RandomState(1); D = rng.normal(size=(44, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = [V(d) for d in D]
for n, o in LPS.items():
    if n in CAGED and n != 'Body': continue
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); seen = set()
    for f in bm.faces:
        c = f.calc_center_median() + f.normal * 0.0012
        if any(d.dot(f.normal) > 0.08 and B.ray_cast(c, d, 4.0)[0] is None for d in D): seen.add(f)
    keep = {g for f in seen for v in f.verts for g in v.link_faces}; n0 = len(bm.faces); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES'); say('culled', n, n0, '->', len(bm.faces)); bm.to_mesh(o.data); bm.free()
fixed = sum(tris(o.data) for n, o in LPS.items() if n in CAGED)
WING = {n: new('L_' + n, bpy.data.objects['_LP_' + n]) for n in ('WingL', 'WingR')}; wt_ = sum(tris(o.data) for o in WING.values()); fixed += wt_ - sum(tris(LPS[n].data) for n in LPS if n.startswith('Feather'))
k = min(1.6, (BUDGET - fixed) / sum(min(PARTS[n][0], tris(o.data)) for n, o in LPS.items() if n not in CAGED))
for n, o in LPS.items():
    if n not in CAGED: collapse(o, int(PARTS[n][0] * k))
    if not o.data.shape_keys and not n.startswith('Feather'): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
say('low', {n: tris(o.data) for n, o in LPS.items()}, 'all', sum(tris(o.data) for n, o in LPS.items() if not n.startswith('Feather')) + wt_, 'scale', round(k, 3))
# ---- one atlas: each part cut up, every piece to its part's share of texels, packed by shape
def pick(os_):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    for x in os_: x.hide_set(False); x.hide_viewport = False; x.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
sys.path.insert(0, '/work/py'); import xatlas
def atlas(tpu):
    at = xatlas.Atlas(); c = xatlas.ChartOptions(); c.max_cost = 14.0; c.normal_deviation_weight = 0.9; c.normal_seam_weight = 0.4; c.roundness_weight = 0.01; c.straightness_weight = 1.5; c.max_iterations = 3; p = xatlas.PackOptions(); p.resolution = 0; p.padding = 4; p.texels_per_unit = tpu; p.bruteForce = True; p.bilinear = True; p.rotate_charts = True
    for n, o in LPS.items():
        P = xyz(o.data).copy() * PARTS[n][1]
        if n.startswith('Feather'): P[:, 1] *= 0.05                               # (each in one piece)
        if n == 'Mask': P[:, 1] *= 0.22                                           # (pressed nearly flat: his face comes out as one piece, seen from the front)
        F = np.empty(len(o.data.polygons) * 3, np.int32); o.data.polygons.foreach_get('vertices', F); at.add_mesh(P.astype(np.float32), F.reshape(-1, 3).astype(np.uint32))
    at.generate(c, p, False); return at
for o in LPS.values():
    if any(len(p.vertices) != 3 for p in o.data.polygons):
        m = o.modifiers.new('t', 'TRIANGULATE'); kb = o.data.shape_keys
        if not kb: applied(o)
        else:
            X = {k.name: np.array([d.co[:] for d in k.data]) for k in kb.key_blocks}; o.shape_key_clear(); applied(o); o.shape_key_add(name='Basis')
            for k, x in X.items():
                if k != 'Basis': o.shape_key_add(name=k, from_mix=False).data.foreach_set('co', x.astype(np.float32).ravel())
tb = 300.0
for _ in range(3): best = atlas(tb); side = max(best.width, best.height); tl = tb; tb *= RES / side
tb = tl * RES / side
say('atlas: charts', best.chart_count, 'texels a metre', round(tb), 'use', [round(x, 3) for x in best.utilization] if hasattr(best.utilization, '__iter__') else best.utilization, best.width, best.height)
for i, (n, o) in enumerate(LPS.items()):
    vm, F, uv = best[i]; me = o.data
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', (uv[F.ravel()] / np.maximum(1, 1)).astype(np.float32).ravel())
# (each feather on the wings takes its place in the atlas from the one it was drawn from)
FU = {}
for i, n in enumerate(LPS):
    if n.startswith('Feather'): vm, F, uv = best[i]; assert len(vm) == len(LPS[n].data.vertices), (n, len(vm), len(LPS[n].data.vertices)); x = np.zeros((len(vm), 2)); x[vm] = uv; FU[int(n[-1])] = x
for n, o in WING.items():
    me = o.data; t = np.empty(len(me.polygons), np.int32); me.attributes['tpl'].data.foreach_get('value', t); U = []; f = 0
    while f < len(t): k_ = abs(int(t[f])) - 1; U.append(FU[k_]); f += (len(FU[k_]) // 3 - 1) * 2
    U = np.concatenate(U); assert len(U) == len(me.vertices) and f == len(t), (n, len(U), len(me.vertices)); L_ = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', L_)
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', U[L_].astype(np.float32).ravel()); me.attributes.remove(me.attributes['tpl']); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); m = o.modifiers.new('t', 'TRIANGULATE'); applied(o)
fill = 0; hi = 0; lo = 1
for n, o in LPS.items():
    me = o.data; u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); hi = max(hi, u.max()); lo = min(lo, u.min()); bm = bmesh.new(); bm.from_mesh(me); ul = bm.loops.layers.uv[0]
    # (a hard edge only where the atlas is cut anyway)
    for e in bm.edges:
        e.smooth = True
        if n == 'Halo' and len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(14): e.smooth = False; continue
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(38):
            f, g = e.link_faces; cut = any((next(l for l in f.loops if l.vert == v)[ul].uv - next(l for l in g.loops if l.vert == v)[ul].uv).length > 1e-5 for v in e.verts); e.smooth = not cut
    for f in bm.faces:
        f.smooth = True; q = [l[ul].uv for l in f.loops]; fill += sum(abs((q[i] - q[0]).cross(q[i + 1] - q[0])) / 2 for i in range(1, len(q) - 1))
    bm.to_mesh(me); bm.free()
say('atlas', f'{lo:.4f}..{hi:.4f}', 'filled', round(fill, 3))
if '--uv' in a: sys.exit()
# ---- bake
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 1; sc.render.use_persistent_data = True; bk = sc.render.bake; bk.use_selected_to_active = True; bk.margin = 8; bk.margin_type = 'ADJACENT_FACES'; bk.use_clear = False; bk.normal_space = 'TANGENT'
if not sc.world: sc.world = bpy.data.worlds.new('w')
sc.world.light_settings.distance = 0.30
def image(n, c): im = bpy.data.images.new(n, RES, RES, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.tile(np.array(c, np.float32), RES * RES)); return im
IM = dict(alb=image('alb', (.03, .03, .035, 1)), nrm=image('nrm', (.5, .5, 1, 1)), ao=image('ao', (1, 1, 1, 1)), fis=image('fis', (0, 0, 0, 1)))
bmt = bpy.data.materials.new('_bake'); bmt.use_nodes = True; tex = bmt.node_tree.nodes.new('ShaderNodeTexImage'); bmt.node_tree.nodes.active = tex; mats = {n: list(o.data.materials) for n, o in LPS.items()}; mi = {}
for n, o in LPS.items():
    x = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('material_index', x); mi[n] = x; o.data.materials.clear(); o.data.materials.append(bmt)
hm = {m for o in HP.values() for m in o.data.materials if m}; keep = {m: next(n for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0].links[0].from_socket for m in hm}
def wire(mode):
    for m, s in keep.items():
        N, L = m.node_tree.nodes, m.node_tree.links; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
        if mode is None: L.new(s, out.inputs[0]); continue
        e = N.get('_em') or N.new('ShaderNodeEmission'); e.name = '_em'; [L.remove(l) for l in list(e.inputs[0].links)]; e.inputs[1].default_value = 1; b = next((n for n in N if n.type == 'BSDF_PRINCIPLED'), None); e.inputs[0].default_value = (.012, .012, .015, 1) if mode == 'alb' else (0, 0, 0, 1); L.new(e.outputs[0], out.inputs[0])
        if mode == 'alb' and b: L.new(b.inputs['Base Color'].links[0].from_socket, e.inputs[0]) if b.inputs['Base Color'].links else None
        if mode == 'fis' and b: f = N.get('_fa') or N.new('ShaderNodeAttribute'); f.name = '_fa'; f.attribute_name = 'fissure'; L.new(f.outputs['Color'], e.inputs[0])
for o in sc.objects:
    if o.type == 'MESH' and o not in LPS.values() and o not in HP.values(): o.hide_render = True
def run(mode, typ, spp, everyone=False):
    wire(mode if typ == 'EMIT' else None); tex.image = IM[mode]; sc.cycles.samples = spp
    for n, o in LPS.items():
        src = [HP[x] for x in [n] + WITH.get(n, [])]
        for h in HP.values(): h.hide_render = h not in src
        for l in LPS.values(): l.hide_render = l is not o and not everyone          # (the rest of him, to shade it: their low meshes will do)
        pick(src + [o]); bpy.context.view_layer.objects.active = o; bk.cage_extrusion = PARTS[n][2]; bk.max_ray_distance = PARTS[n][2] * 2.6; bpy.ops.object.bake(type=typ)
    say('baked', mode)
run('alb', 'EMIT', 8); run('fis', 'EMIT', 8); run('nrm', 'NORMAL', 8); run('ao', 'AO', 40, True); wire(None)
def px(k): b = np.empty(RES * RES * 4, np.float32); IM[k].pixels.foreach_get(b); return np.flipud(b.reshape(RES, RES, 4)[..., :3])
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-8) ** (1 / 2.4) - .055); u8 = lambda x: np.round(np.clip(x, 0, 1) * 255).astype(np.uint8)
np.savez_compressed(os.path.join(OUT, 'maps.npz'), alb=u8(srgb(np.clip(px('alb'), 0, 1))), nrm=u8(px('nrm')), ao=u8(px('ao')[..., 0]), fis=u8(px('fis')))
# ---- the file: weights (four at most), what is painted on vertices, shape keys, the report
for n in [n for n in LPS if n.startswith('Feather')]: bpy.data.objects.remove(LPS.pop(n))
for n, o in WING.items(): LPS[n] = o; mats[n] = list(o.data.materials); mi[n] = np.zeros(len(o.data.polygons), np.int32); PARTS[n] = (0, 1, .01)
# (six materials: what the maps tell apart needs none of its own)
AS = {'lining': 'cloth', 'metal': 'obsidian', 'metal_rim': 'obsidian'}; one = {}
for n in LPS:
    ms = [AS.get(m.name.split('.')[0], m.name.split('.')[0]) for m in mats[n]]; u = sorted(set(ms)); mi[n] = np.array([u.index(x) for x in ms])[mi[n]]; mats[n] = [one.setdefault(x, bpy.data.materials[x]) for x in u]
over = 0; KN = set(GAME) | set(extra)
for n, o in LPS.items():
    me = o.data; me.materials.clear(); [me.materials.append(m) for m in mats[n]]; me.polygons.foreach_set('material_index', mi[n]); gn = {g.index: g.name for g in o.vertex_groups}
    W = []
    for v in me.vertices:
        w = {}
        for g in v.groups:
            b = 'Hips' if gn[g.group] == 'Root' else gn[g.group]
            if b in KN and g.weight > 1e-4: w[b] = w.get(b, 0) + g.weight
        over += len(w) > 4; t = sorted(w.items(), key=lambda x: -x[1])[:4]; s = sum(x[1] for x in t); assert s > 0, (n, v.index); W.append([(b, x / s) for b, x in t])
    o.vertex_groups.clear(); G = {}
    for i, t in enumerate(W):
        for b, x in t: G.setdefault(b, o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([i], x, 'REPLACE')
    ch = attr(me, 'char')[:, 0]; fi = attr(me, 'fissure'); [me.attributes.remove(me.attributes[k]) for k in [x.name for x in me.attributes if x.name in ('char', 'inlay', 'fissure', 'kw')]]
    at = me.attributes.new('_char', 'FLOAT', 'POINT'); at.data.foreach_set('value', ch.astype(np.float32)); fv = me.attributes.new('_fis', 'FLOAT_VECTOR', 'POINT'); fv.data.foreach_set('vector', fi.astype(np.float32).ravel()); c = me.color_attributes.new('fissure', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.hstack([fi, np.ones((len(fi), 1))]).astype(np.float32).ravel()); me.color_attributes.active_color = c
    for m in me.materials: m['role'] = m.name.split('_')[0].split('.')[0]
    o.name = n + '_x'; me.name = n; o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted(); o.modifiers.new('A', 'ARMATURE').object = rig; o.hide_render = False
tt = sum(tris(o.data) for o in LPS.values()); roles = sorted({m.name for n, o in LPS.items() for i, m in enumerate(o.data.materials) if (mi[n] == i).any()})
rep = dict(source=os.path.basename(bpy.data.filepath), bones=len(names), game_bones_missing=[b for b in GAME if b not in names], appended=extra, tails=tails, triangles=tt, triangles_designed=sum(tris(o.data) for o in HP.values()), budget=BUDGET, materials=len(roles), roles={r: [r] for r in roles}, unknown_materials=[], shape_keys=['Blade', 'Fist'], maps=dict(res=RES), weights=dict(over4_fixed=over, unweighted=0, foreign={}), problems=[])
sc['orvane_model'] = json.dumps(rep); pick(list(LPS.values())); rig.hide_viewport = False; rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'orvane_model.glb'), export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_skins=True, export_influence_nb=4, export_all_influences=False, export_def_bones=False, export_rest_position_armature=True, export_morph=True, export_morph_normal=False, export_animations=False,
                          export_vertex_color='NAME', export_vertex_color_name='fissure', export_all_vertex_colors=False, export_attributes=True, export_extras=True, export_materials='EXPORT', export_image_format='NONE', export_texcoords=True, export_tangents=False, export_normals=True)
for o in list(HP.values()): bpy.data.objects.remove(o)
for k, im in IM.items(): im.use_fake_user = True; im.pack()
rig.data.pose_position = 'POSE'; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'low.blend'))
say('DONE', tt, 'triangles', os.path.getsize(os.path.join(OUT, 'orvane_model.glb')) // 1024, 'KB'); print('REPORT', json.dumps(rep))
