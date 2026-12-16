"""Erebus to the game: public/erebus/erebus.glb (two meshes, `Erebus` and the lighter `ErebusLight`, on the Warden's own
bones) and his three pictures. Here, in numpy, for nothing:

    python ship.py <repo>/public/erebus <baked>          (<baked>: bake.py's /work/out: mesh.npz, nrm.npy)

Every texel of his picture is found on him (his UVs rasterised: the place on him it is, and which way he faces there),
and painted by shape.py's own distances, so what is painted lies exactly where the sculpt cut it: black char over all
of him, his cracks white-hot at their hearts and red at their lips with a red breath about them, his eyes white fire.
The night paints him again in his fight (src/night.js nightPaint): what is pale goes pale and lit, what is strongly red
goes to its burning red, the rest to black; so his cracks are painted pale at their hearts and red at their lips, and
his alpha (1 - what light he has of his own) is what makes them burn.

His bones: each point of him belongs to a part of his sculpt (shape.REGION), each part may follow only its own few bones
(by how near it is to each), and the weights are then smoothed over his surface, so that where parts meet he bends as
one thing. His crown and head follow his head alone.

The bake's object-space normals are turned into the game's own tangent frame here: the figure's shader
(src/wizard.js `painted`) takes T and B as the ways his UVs' u and v run on him, so each texel is solved in exactly
those. His occlusion is measured here too, from the sculpt's own distances at each of his points (how near the rest of
him is along his normal and six ways about it), and carried across each triangle."""
import json, os, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage, sparse
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import shape

OUT = sys.argv[1]; BAKED = sys.argv[2]; SIZE = 2048
os.makedirs(OUT, exist_ok=True)
R = json.load(open(os.path.join(HERE, 'rest.json')))
REST = {k: np.array(v, float) for k, v in R['rest'].items()}; TAIL = R['tail']
BONES = [b for b in R['wardenBones'] if b in REST]; IX = {b: i for i, b in enumerate(BONES)}
SEG = {b: (REST[b], REST[TAIL[b]] if b in TAIL else REST[b]) for b in BONES}

# ---------------------------------------------------------------- his bones
def seg_dist(X, a, b):
    ab = b - a; L = ab @ ab
    t = np.clip(((X - a) @ ab) / L, 0, 1) if L > 1e-12 else np.zeros(len(X))
    return np.linalg.norm(X - (a + t[:, None] * ab), axis=1)

def by_nearness(X, bones, power=4, keep=3):
    D = np.stack([seg_dist(X, *SEG[b]) for b in bones], 1); W = 1 / (D ** power + 1e-12)
    if keep < len(bones):
        cut = -np.sort(-W, axis=1)[:, keep - 1:keep]; W = np.where(W >= cut, W, 0)
    W /= W.sum(1, keepdims=True); out = np.zeros((len(X), len(BONES))); out[:, [IX[b] for b in bones]] = W; return out

def chain(S, f): return [b for b in (f'{S}Hand{f}1', f'{S}Hand{f}2', f'{S}Hand{f}3') if b in IX]
def allowed(region):
    S = {'L': 'Left', 'R': 'Right'}.get(region[-1]); base = region[:-1]
    if region == 'trunk': return ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftUpLeg', 'RightUpLeg']
    if region == 'neck': return ['Spine2', 'Neck', 'Head']
    if region in ('head', 'eye', 'crown'): return ['Head']
    if base == 'shoulder': return ['Spine2', f'{S}Shoulder', f'{S}Arm']
    if base == 'arm': return [f'{S}Shoulder', f'{S}Arm', f'{S}ForeArm']
    if base == 'elbow': return [f'{S}Arm', f'{S}ForeArm']
    if base == 'fore': return [f'{S}Arm', f'{S}ForeArm', f'{S}Hand']
    if base == 'hand': return [f'{S}ForeArm', f'{S}Hand']
    if base.startswith('finger'): return [f'{S}Hand'] + chain(S, base[6:])
    if base == 'thumb': return [f'{S}Hand'] + chain(S, 'Thumb')
    if base == 'thigh': return ['Hips', f'{S}UpLeg', f'{S}Leg']
    if base == 'knee': return [f'{S}UpLeg', f'{S}Leg']
    if base == 'shin': return [f'{S}Leg', f'{S}Foot']
    if base == 'foot': return [f'{S}Leg', f'{S}Foot', f'{S}ToeBase']
    raise KeyError(region)

def regions_of(V):
    """the part of him each point is of: the nearest, of the body's own and each finger's"""
    best = np.full(len(V), 9.0); who = np.array(['trunk'] * len(V), dtype=object)
    for name in shape.PIECES:
        _, reg = shape.evaluate(name, V.astype(np.float32), regions=True)
        for r, d in reg.items():
            d = np.broadcast_to(d, (len(V),)); m = d < best; best[m] = d[m]; who[m] = r
    return who

def weigh(V, F):
    reg = regions_of(V); W = np.zeros((len(V), len(BONES)))
    for r in np.unique(reg):
        m = reg == r; W[m] = by_nearness(V[m], allowed(r))
    # (smoothed over him: each point toward the mean of its neighbours, a few times; his head and crown kept rigid after)
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    A = sparse.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V), len(V))); A.data[:] = 1
    deg = np.asarray(A.sum(1)).ravel(); Dinv = sparse.diags(1 / np.maximum(deg, 1))
    for _ in range(10): W = .5 * W + .5 * (Dinv @ (A @ W))
    rigid = np.isin(reg, ['crown', 'eye']) | ((reg == 'head') & (V[:, 1] > 1.6))
    W[rigid] = 0; W[rigid, IX['Head']] = 1
    W /= W.sum(1, keepdims=True); return W, reg

def pack4(W):
    ix = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, ix, 1); w = w / w.sum(1, keepdims=True)
    q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); ix[q == 0] = 0; return ix.astype(np.uint8), q.astype(np.uint8)

def vnormals(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)

# ---------------------------------------------------------------- his mesh, from the bake
M = np.load(os.path.join(BAKED, 'mesh.npz'))
V0, F0, UVb = M['Erebus_V'].astype(float), M['Erebus_F'].astype(int), M['Erebus_UV'].astype(float)
UV = UVb.copy(); UV[..., 1] = 1 - UV[..., 1]                                       # (the game's v runs down the picture)
N0 = vnormals(V0, F0)
# (a point for each corner that differs in its UV from the others of its point)
key = np.round(np.concatenate([F0.reshape(-1, 1), UV.reshape(-1, 2) * 65535], 1)).astype(np.int64)
_, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
src = F0.reshape(-1)[first]; Vf, Nf, UVf = V0[src], N0[src], UV.reshape(-1, 2)[first]; Ff = inv.reshape(-1, 3)

# ---------------------------------------------------------------- his picture's texels, found on him
def raster(UV, n):
    """for each texel's middle: the triangle it is in (-1: none) and where in it"""
    tri = -np.ones((n, n), np.int32); bary = np.zeros((n, n, 3), np.float32)
    P = UV * n - .5
    for t in range(len(P)):
        a, b, c = P[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, n - 1), min(y1, n - 1)
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-12: continue
        w0 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / d; w1 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / d; w2 = 1 - w0 - w1
        m = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        tri[gy[m], gx[m]] = t; bary[gy[m], gx[m]] = np.stack([w0[m], w1[m], w2[m]], 1)
    return tri, bary

def paint_chunk(P):
    """colour (sRGB, 0..255), light of its own (0..1), roughness, nap: by what of him is here"""
    P = P.astype(np.float32)
    d, per = shape.evaluate('body', P, stuffs=True)
    big = np.float32(9); fl = np.broadcast_to(per.get('flesh', big), (len(P),)); cr = np.broadcast_to(per.get('crown', big), (len(P),)); ey = np.broadcast_to(per.get('eye', big), (len(P),))
    g, hot, swell, h = shape.crack_field(P)
    # (char: near black, a little lighter on the crust's swell, warmer near the fire)
    n1 = shape.fbm(P * 38, 81, 3); n2 = shape.fbm(P * 140, 83, 2)
    base = 22 + 10 * n1 + 6 * n2 + 10 * swell
    col = np.stack([base * 1.08 + 6 * h, base * .95, base * .95], 1); glow = np.zeros(len(P)); rough = .84 - .1 * swell; nap = np.full(len(P), .22)
    # (the cracks: in them, red at the lips to white at the heart; about them, a red breath)
    inside = np.clip(-g / .0022, 0, 1); heart = np.clip(inside * (.55 + .6 * hot), 0, 1) ** 1.2
    red = np.array([216, 40, 16.]); white = np.array([255, 240, 214.])
    cc = red[None] * (1 - heart[:, None]) + white[None] * heart[:, None]
    breath = np.exp(-np.maximum(g, 0) / .0016) * (g > 0) * np.clip(hot * 1.1, 0, 1)
    isc = g <= 0; isb = (~isc) & (breath > .12)
    col[isc] = cc[isc]; glow[isc] = .72 + .26 * heart[isc]; rough[isc] = .5; nap[isc] = 0
    col[isb] = np.array([150, 24, 10.]); glow[isb] = .55 * breath[isb]; nap[isb] = .1
    # (his crown is shadow; his eyes white fire, a red ring of it about them)
    crown = (cr < fl) & (cr < ey); col[crown] = np.stack([14 + 6 * n1[crown], 11 + 4 * n1[crown], 13 + 5 * n1[crown]], 1); glow[crown] = 0; rough[crown] = .7; nap[crown] = .3
    eye = ey < .0015; ring = (~eye) & (ey < .009) & (cr >= fl)
    col[ring] = np.array([190, 30, 14.]); glow[ring] = .75 * np.clip(1 - (ey[ring] - .0015) / .0075, 0, 1); nap[ring] = 0
    col[eye] = np.array([255, 252, 244.]); glow[eye] = .97; nap[eye] = 0; rough[eye] = .4
    return np.clip(col, 0, 255), glow, rough, nap, d

def ao_chunk(PN):
    """how open each point of him is (1 open .. 0 shut in): his sculpt's distances along his normal and six ways about it"""
    P, N = PN[:, :3], PN[:, 3:].copy(); N[np.linalg.norm(N, axis=1) < .5] = (0, 1, 0)        # (a point with no way of its own: up)
    a = np.cross(N, np.where(np.abs(N[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]])); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(N, a)
    ways = [N] + [N * .7 + .714 * (np.cos(t) * a + np.sin(t) * b) for t in np.arange(6) * np.pi / 3]
    shut = np.zeros(len(P)); total = 0
    for w in ways:
        w = w / np.linalg.norm(w, axis=1, keepdims=True); up = (w * N).sum(1)          # (how far out a flat, open place would be)
        for i, s in enumerate((.012, .025, .045, .075, .12)):
            d = shape.evaluate('body', P + w * s); k = .75 ** i
            shut += k * np.clip((s * up - d) / s, 0, 1); total += k
    return np.clip(1 - 2.2 * shut / total, 0, 1)

def chunks(X, n=20000): return [X[i:i + n] for i in range(0, len(X), n)]

if __name__ == '__main__':
    tri, bary = raster(UVf[Ff], SIZE); on = tri >= 0; ti = tri[on]; bw = bary[on].astype(float)
    print('texels on him', on.sum(), f'{on.mean():.2f}')
    P = np.einsum('nk,nkj->nj', bw, Vf[Ff[ti]]); Nn = np.einsum('nk,nkj->nj', bw, Nf[Ff[ti]]); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True)
    # (the ways u and v run on each triangle: the shader's own T and B)
    A_ = Vf[Ff]; U_ = UVf[Ff]; e1, e2 = A_[:, 1] - A_[:, 0], A_[:, 2] - A_[:, 0]; d1, d2 = U_[:, 1] - U_[:, 0], U_[:, 2] - U_[:, 0]
    det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; det = np.where(np.abs(det) < 1e-14, 1e-14, det)
    Tt = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / det[:, None]; Bt = (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / det[:, None]
    T = Tt[ti]; Bv = Bt[ti]
    T = T - Nn * (T * Nn).sum(1, keepdims=True); Bv = Bv - Nn * (Bv * Nn).sum(1, keepdims=True)
    k = 1 / np.sqrt(np.maximum((T * T).sum(1), (Bv * Bv).sum(1))); T *= k[:, None]; Bv *= k[:, None]
    # (the bake's normals: object space, Blender's axes, its rows bottom first)
    nb = np.load(os.path.join(BAKED, 'nrm.npy')).astype(float)[::-1][on] * 2 - 1
    n = np.stack([nb[:, 0], nb[:, 2], -nb[:, 1]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    bad = (n * Nn).sum(1) < .2; n[bad] = Nn[bad]                                    # (where the bake missed: his own)
    Mx = np.stack([T, Bv, Nn], 2); tb = np.linalg.solve(Mx, n[..., None])[..., 0][:, :2]
    r = np.linalg.norm(tb, axis=1); tb *= (np.minimum(r, .97) / np.maximum(r, 1e-9))[:, None]
    # (his occlusion: at each of his points, from the sculpt itself, then across each triangle)
    with ProcessPoolExecutor(15) as ex: aov = np.concatenate(list(ex.map(ao_chunk, chunks(np.concatenate([Vf, Nf], 1), 1500))))
    ao = np.einsum('nk,nk->n', bw, aov[Ff[ti]]); print('occlusion', np.percentile(aov, [5, 50, 95]).round(2))
    # (his paint, by his sculpt's own distances)
    with ProcessPoolExecutor(15) as ex: parts = list(ex.map(paint_chunk, chunks(P)))
    col, glow, rough, nap, dist = (np.concatenate([p[i] for p in parts]) for i in range(5))
    # (in the cracks it is darker: they are deep; but what burns is not shaded)
    g_shade = (.3 + .7 * np.clip(ao, 0, 1)) * (1 - .35 * np.clip(-dist / .004, 0, 1))
    def img(vals, ch, fill):
        out = np.zeros((SIZE, SIZE, ch), np.float32); out[on] = vals.reshape(len(vals), ch) if ch > 1 else vals[:, None]
        # (past his islands' edges: the nearest of him, so nothing dark bleeds in as it is made smaller)
        idx = ndimage.distance_transform_edt(~on, return_distances=False, return_indices=True)
        return out[idx[0], idx[1]]
    alb = img(np.concatenate([col, (1 - glow)[:, None] * 255], 1), 4, 0)
    nrm = img(np.concatenate([(tb * .5 + .5) * 255, (g_shade * 255)[:, None]], 1), 3, 0)
    orm = img(np.stack([rough * 255, np.zeros_like(rough), nap * 255], 1), 3, 0)
    Image.fromarray(np.round(alb).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'erebus_alb.webp'), quality=92, method=6, exact=True)
    Image.fromarray(np.round(nrm).astype(np.uint8), 'RGB').save(os.path.join(OUT, 'erebus_nrm.webp'), quality=93, method=6)
    Image.fromarray(np.round(orm).astype(np.uint8), 'RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, 'erebus_orm.webp'), quality=90, method=6)

    # ---------------------------------------------------------------- the glb
    meshes_ = []
    for name, V, N, UVm, F, light in (('Erebus', Vf, Nf, UVf, Ff, False), ('ErebusLight', M['ErebusLight_V'].astype(float), None, None, M['ErebusLight_F'].astype(int), True)):
        if N is None: N = vnormals(V, F)
        W, reg = weigh(V, F); j, w = pack4(W)
        n8 = np.round(N * 127).astype(np.int8)
        meshes_.append(dict(name=name, POSITION=V.astype(np.float32), NORMAL=n8, TEXCOORD_0=None if light else np.round(np.clip(UVm, 0, 1) * 65535).astype(np.uint16),
                            JOINTS_0=j, WEIGHTS_0=w, idx=F.astype(np.uint16 if len(V) < 65536 else np.uint32).ravel(), light=light))
        print(name, 'points', len(V), 'triangles', len(F), 'parts', len(np.unique(reg)))
    buf, views, accs, meshes, nodes = bytearray(), [], [], [], []
    def put(a, kind, ctype, norm=False, target=34962, mm=False):
        while len(buf) % 4: buf.append(0)
        a = np.ascontiguousarray(a); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=target)); buf.extend(a.tobytes())
        ac = dict(bufferView=len(views) - 1, componentType=ctype, count=len(a), type=kind)
        if norm: ac['normalized'] = True
        if mm: ac['min'], ac['max'] = a.min(0).tolist(), a.max(0).tolist()
        accs.append(ac); return len(accs) - 1
    for Mm in meshes_:
        at = dict(POSITION=put(Mm['POSITION'], 'VEC3', 5126, mm=True))
        n4 = np.zeros((len(Mm['NORMAL']), 4), np.int8); n4[:, :3] = Mm['NORMAL']; at['NORMAL'] = len(accs)
        while len(buf) % 4: buf.append(0)
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=n4.nbytes, byteStride=4, target=34962)); buf.extend(n4.tobytes())
        accs.append(dict(bufferView=len(views) - 1, componentType=5120, count=len(n4), type='VEC3', normalized=True))
        if not Mm['light']: at['TEXCOORD_0'] = put(Mm['TEXCOORD_0'], 'VEC2', 5123, True)
        at['JOINTS_0'] = put(Mm['JOINTS_0'], 'VEC4', 5121); at['WEIGHTS_0'] = put(Mm['WEIGHTS_0'], 'VEC4', 5121, True)
        ix = put(Mm['idx'], 'SCALAR', 5123 if Mm['idx'].dtype == np.uint16 else 5125, target=34963)
        meshes.append(dict(name=Mm['name'], primitives=[dict(attributes=at, indices=ix)])); nodes.append(dict(name=Mm['name'], mesh=len(meshes) - 1))
    js = dict(asset=dict(version='2.0', generator='erebus'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0,
              scenes=[dict(nodes=[0, 1], extras=dict(bones=BONES, extra=[]))], nodes=nodes, meshes=meshes, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    t = json.dumps(js, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    while len(buf) % 4: buf.append(0)
    open(os.path.join(OUT, 'erebus.glb'), 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(buf)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
    for f in ('erebus.glb', 'erebus_alb.webp', 'erebus_nrm.webp', 'erebus_orm.webp'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
