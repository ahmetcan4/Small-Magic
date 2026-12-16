"""His face: the CC0 head of VRoid's HairSample_Male (pixiv, CC0), made stern with its own shapes and drawn toward the character sheet (a longer, firmer lower face, eyes nearer one another, skull to fit the hood).
Writes work/anime.npz: skin / white (points, faces), the middle and half sizes of the iris, the opening of the lids, the line of the upper lashes as a strip, all in the modelling pose's axes."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(HERE), 'ref', 'HairSample_Male.glb')); o = next(q for q in bpy.data.objects if q.type == 'MESH' and q.name.startswith('Face')); me = o.data
kb = me.shape_keys.key_blocks; n = len(me.vertices)
def key(i): b = np.empty(n * 3, np.float32); kb[i].data.foreach_get('co', b); return b.reshape(-1, 3).astype(float)
X0 = key(0); X = X0.copy()
for t, a in ((7, 1.0), (16, .82), (22, .10)): X += a * (key(t + 1) - X0)         # (BRW_Angry, EYE_Angry, MTH_Down)
M = np.array(o.matrix_world); X = X @ M[:3, :3].T + M[:3, 3]; X = X * [-1, -1, 1]                  # (it looks the other way)
mats = [m.name for m in me.materials]; uvl = me.uv_layers[0].data; F = {}
for p in me.polygons: F.setdefault(next(k for k in ('Brow', 'Mouth', 'Iris', 'Highlight', 'White', 'SKIN', 'Eyelash', 'Eyeline', 'Extra') if k in mats[p.material_index]), []).append(p.index)
def verts(k): return np.unique([v for i in F[k] for v in me.polygons[i].vertices])
ir = X[verts('Iris')]; ir = ir[ir[:, 0] > 0]; ic = (ir.min(0) + ir.max(0)) / 2; ih = (ir.max(0) - ir.min(0)) / 2
sk = verts('SKIN'); chin = X[sk][(np.abs(X[sk][:, 0]) < .012)]; chin_z = None
# (the point of his chin: lowest of the middle line that still looks ahead)
front = chin[chin[:, 1] < chin[:, 1].min() + .045]; chin_z = front[:, 2].min(); tip = chin[np.argmin(chin[:, 1])]
say('iris', ic.round(4), ih.round(4), 'chin', chin_z.round(4), 'nose', tip.round(4), 'skin', X[sk].min(0).round(3), X[sk].max(0).round(3), {k: len(v) for k, v in F.items()})
KX, KZ, KU, KY, EYEZ = .94, .97, .94, .94, 1.672     # (as it was drawn, only smaller: stretched, it stops being one)
fz0 = front[:, 1].min()
def place(Q):
    """to his head: narrower, the lower face longer, the skull to fit the hood"""
    dz = Q[:, 2] - ic[2]; z = EYEZ + np.where(dz < 0, dz * KZ, dz * KU); low = smooth(-dz, .045, .100); x = Q[:, 0] * KX * (1 + .075 * low); return np.stack([x, (Q[:, 1] - fz0) * KY - .118, z], 1)
Y = place(X); sx = np.array([1, 1, 1])
def part(k):
    ix = {}; fs = []
    for i in F[k]:
        f = [ix.setdefault(v, len(ix)) for v in me.polygons[i].vertices]; fs.append(f)
    V = Y[list(ix)]; key_ = np.round(V * 2e5).astype(np.int64); _, a, b = np.unique(key_, axis=0, return_index=True, return_inverse=True); b = b.reshape(-1); fs = [tuple(b[i] for i in f) for f in fs]; fs = [f for f in fs if len(set(f)) == len(f)]; return V[a], fs
out = {}
for k in ('SKIN', 'White', 'Iris', 'Mouth'): V_, f_ = part(k); out[k + '_v'] = V_; out[k + '_f'] = np.array([q + (q[-1],) * (4 - len(q)) for q in f_]); say(k, len(V_), len(f_), V_.min(0).round(3), V_.max(0).round(3))
# === the drawn lines: each plane's picture laid on a board before his face (x, z), 8 to the millimetre, with how far ahead it lies
S = 8000; BX0, BZ0, NX, NZ = 0., 1.60, 720, 1120
def board(k):
    al = np.zeros((NZ, NX), np.float32); dep = np.zeros((NZ, NX), np.float32); im = next(nd.image for nd in me.materials[next(i for i, m in enumerate(mats) if k in m)].node_tree.nodes if nd.type == 'TEX_IMAGE'); w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)
    for i in F[k]:
        p = me.polygons[i]; L = list(p.loop_indices)
        for a, b, c in [(L[0], L[j], L[j + 1]) for j in range(1, len(L) - 1)]:
            q = np.array([Y[me.loops[l].vertex_index] for l in (a, b, c)]); uv = np.array([uvl[l].uv for l in (a, b, c)])
            if q[:, 0].max() < 0: continue
            s = np.stack([(q[:, 0] - BX0) * S, (q[:, 2] - BZ0) * S], 1); lo = np.maximum(np.floor(s.min(0)).astype(int), 0); hi = np.minimum(np.ceil(s.max(0)).astype(int), [NX - 1, NZ - 1])
            if (hi < lo).any(): continue
            gx, gy = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (s[1, 0] - s[0, 0]) * (s[2, 1] - s[0, 1]) - (s[2, 0] - s[0, 0]) * (s[1, 1] - s[0, 1])
            if abs(d) < 1e-9: continue
            w1 = ((gx - s[0, 0]) * (s[2, 1] - s[0, 1]) - (s[2, 0] - s[0, 0]) * (gy - s[0, 1])) / d; w2 = ((s[1, 0] - s[0, 0]) * (gy - s[0, 1]) - (gx - s[0, 0]) * (s[1, 1] - s[0, 1])) / d; m = (w1 >= 0) & (w2 >= 0) & (w1 + w2 <= 1)
            if not m.any(): continue
            w0 = 1 - w1 - w2; u = w0 * uv[0, 0] + w1 * uv[1, 0] + w2 * uv[2, 0]; v = w0 * uv[0, 1] + w1 * uv[1, 1] + w2 * uv[2, 1]; A = px[np.clip((v[m] % 1 * h).astype(int), 0, h - 1), np.clip((u[m] % 1 * w).astype(int), 0, w - 1), 3]; yy, xx = gy[m], gx[m]; best = A > al[yy, xx]; al[yy[best], xx[best]] = A[best]; dep[yy[best], xx[best]] = (w0 * q[0, 1] + w1 * q[1, 1] + w2 * q[2, 1])[m][best]
    return al, dep
for k in ('Brow', 'Eyeline', 'Eyelash'): a, d = board(k); out['b_' + k], out['d_' + k] = a.astype(np.float16), d; say(k, 'covers', int((a > .5).sum()), 'x', np.nonzero((a > .5).any(0))[0][[0, -1]] / S if (a > .5).any() else None, 'z', BZ0 + np.nonzero((a > .5).any(1))[0][[0, -1]] / S if (a > .5).any() else None)
icn = place(ic[None])[0]; out.update(iris=icn, irisr=ih * [KX, KY, (KZ + KU) / 2], chin=place(np.array([[0, front[np.argmin(front[:, 2]), 1], chin_z]]))[0], nose=place(tip[None])[0], board=np.array([BX0, BZ0, S]))
np.savez(os.path.join(WORK, 'anime.npz'), **out); say('iris', icn.round(4), out['irisr'].round(4), 'chin', out['chin'].round(4), 'nose', out['nose'].round(4))
