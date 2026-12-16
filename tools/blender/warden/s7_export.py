"""To the game: warden.glb (two meshes: the whole of him, and a lighter one for his afterimages and the giant), and his three pictures. Run in Blender (the lighter mesh is made there).
The points are turned from the pose he was modelled in to the one the game skins from (arms out)."""
import sys, os, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
D = np.load(os.path.join(WORK, 'parts.npz'), allow_pickle=True); BONES = [str(b) for b in D['bones']]; Vm, Wm = D['V'].astype(float), D['W'].astype(float)
Vm = Vm.copy(); Vr, Am = to_rest(Vm, Wm, BONES); back = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)            # (Blender's axes -> the game's)
say('turned to rest', np.abs(Vr).max(0).round(3), 'finite', np.isfinite(Vr).all())
def pack4(W):
    ix = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, ix, 1); lost = 1 - w.sum(1); w = w / w.sum(1, keepdims=True); q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); ix[q == 0] = 0; return ix.astype(np.uint8), q.astype(np.uint8), lost
def mesh(V_, N_, UV, W_, T, name):
    """corner data -> what is drawn: points that differ in place, way or picture are apart"""
    key = np.concatenate([np.round(V_ * 2e5), np.round(N_ * 300), np.round(UV * 65535)], 1).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); f = inv[T]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; order = -np.ones(len(first), int); seen = np.unique(f.ravel(), return_index=True); sq = f.ravel()[np.sort(seen[1])]; order[sq] = np.arange(len(sq)); first = first[sq]; f = order[f]; j, w, lost = pack4(W_[first]); say(name, 'points', len(first), 'triangles', len(f), 'most weight left out', lost.max().round(3))
    n = N_[first]; n = n / np.linalg.norm(n, axis=1, keepdims=True); uv = np.clip(UV[first], 0, 1); uv[:, 1] = 1 - uv[:, 1]; n8 = np.zeros((len(n), 4), np.int8); n8[:, :3] = np.round(n * 127)
    return dict(name=name, POSITION=back(V_[first]).astype(np.float32), NORMAL=np.concatenate([np.round(back(n) * 127), np.zeros((len(n), 1))], 1).astype(np.int8), TEXCOORD_0=np.round(uv * 65535).astype(np.uint16), JOINTS_0=j, WEIGHTS_0=w, idx=f.astype(np.uint16 if len(first) < 65536 else np.uint32).ravel())
lv = D['l_vert']; NR = D['l_nrm'].astype(float); nrest = np.einsum('nji,nj->ni', Am[lv], NR); nrest /= np.linalg.norm(nrest, axis=1, keepdims=True); L0 = mesh(Vr[lv], nrest, D['l_uv'].astype(float), Wm[lv], D['tris'], 'Warden')
# === the lighter one: no linings, no small things, the rest with a third of its triangles
bpy.ops.wm.read_factory_settings(use_empty=True); names = [str(x) for x in D['names']]; small = [i for i, n in enumerate(names) if n.startswith(('Button', 'CoatButton', 'Lash', 'BookCorner', 'BookStar', 'BookRing', 'BookEye', 'BeltLoop', 'BootBuckle', 'BracerBuckle', 'Buckle', 'ThighBuckle', 'FlaskCord', 'AmuletCord', 'AmuletBail', 'Trouser_', 'Vest_', 'Lapel_', 'Cuff_', 'Bracer_', 'HairCap', 'CollarWing', 'Shirt', 'SoleBottom'))]; T = D['tris'][~np.isin(D['tpart'], small)]
me = bpy.data.meshes.new('lo'); me.from_pydata(Vr.tolist(), [], lv[T].tolist()); uvl = me.uv_layers.new(name='uv'); uvl.data.foreach_set('uv', D['l_uv'][T].astype(np.float32).ravel()); o = link(bpy.data.objects.new('lo', me)); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); keepix = bm.verts.layers.int.new('ix')
bm.verts.ensure_lookup_table(); bm.free(); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .36; m.use_collapse_triangulate = True; applied(o); me = o.data; me.calc_loop_triangles(); Vl = coords(o); used = np.unique([i for p in me.polygons for i in p.vertices])
from mathutils.kdtree import KDTree
src = np.unique(lv[T]); kd = KDTree(len(src)); [kd.insert(Vr[i], int(i)) for i in src]; kd.balance(); Wl = np.zeros((len(Vl), len(BONES)))
for i in used:
    for _, k, d_ in kd.find_n(Vl[i], 3): Wl[i] += Wm[k] / (d_ + 1e-4)
Wl[used] /= Wl[used].sum(1, keepdims=True); me.shade_smooth(); cv = np.array([l.vertex_index for l in me.loops]); cu = np.empty(len(cv) * 2, np.float32); me.uv_layers['uv'].data.foreach_get('uv', cu); cn = np.array([tuple(x.vector) for x in me.corner_normals]); Tl = np.array([tuple(t.loops) for t in me.loop_triangles]); L1 = mesh(Vl[cv], cn, cu.reshape(-1, 2) * 0, Wl[cv], Tl, 'WardenLight')
# === written
buf, views, accs, meshes, nodes = bytearray(), [], [], [], []
def put(a, kind, ctype, norm=False, target=34962, mm=False):
    while len(buf) % 4: buf.append(0)
    a = np.ascontiguousarray(a); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=target, **({'byteStride': a.strides[0]} if a.ndim == 2 else {}))); buf.extend(a.tobytes()); ac = dict(bufferView=len(views) - 1, componentType=ctype, count=len(a), type=kind)
    if norm: ac['normalized'] = True
    if mm: ac['min'], ac['max'] = a.min(0).tolist(), a.max(0).tolist()
    accs.append(ac); return len(accs) - 1
for M in (L0, L1):
    at = dict(POSITION=put(M['POSITION'], 'VEC3', 5126, mm=True)); n4 = M['NORMAL']; views_n = put(n4, 'VEC3', 5120, True); at['NORMAL'] = views_n
    if M is L0: at['TEXCOORD_0'] = put(M['TEXCOORD_0'], 'VEC2', 5123, True)
    at['JOINTS_0'] = put(M['JOINTS_0'], 'VEC4', 5121); at['WEIGHTS_0'] = put(M['WEIGHTS_0'], 'VEC4', 5121, True); ix = put(M['idx'], 'SCALAR', 5123 if M['idx'].dtype == np.uint16 else 5125, target=34963); meshes.append(dict(name=M['name'], primitives=[dict(attributes=at, indices=ix)])); nodes.append(dict(name=M['name'], mesh=len(meshes) - 1))
ex = [dict(name=str(n), parent=str(p), head=back(h[None])[0].round(5).tolist(), tail=back(t[None])[0].round(5).tolist()) for n, p, h, t in zip(D['extra_name'], D['extra_parent'], D['extra_head'], D['extra_tail'])]
js = dict(asset=dict(version='2.0', generator='warden'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[0, 1], extras=dict(bones=BONES, extra=ex))], nodes=nodes, meshes=meshes, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(buf))]); t = json.dumps(js, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); buf.extend(b'\0' * (-len(buf) % 4))
open(os.path.join(OUT, 'warden.glb'), 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(buf)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)); say('written', os.path.getsize(os.path.join(OUT, 'warden.glb')))
