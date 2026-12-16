"""The game's model file, read and written as arrays (what finish.py edits it with), and a quick ray-traced look at it.
  parts(path) -> (doc, [Part]); save(doc, parts, path). Part: name, mat, P, N, UV, C (rgba 0..1), J, W, I, morph {name: dP}"""
import json, struct, numpy as np
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
class Part: pass
def read(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); return j, d[20 + n + 8:]
def acc(j, B, i):
    a = j['accessors'][i]; t = np.dtype(CT[a['componentType']]); c = NC[a['type']]; n = a['count']
    if 'bufferView' in a:
        v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', 0) or t.itemsize * c
        raw = np.frombuffer(B, np.uint8, (n - 1) * s + t.itemsize * c, o); x = np.lib.stride_tricks.as_strided(raw, (n, t.itemsize * c), (s, 1)).copy().view(t).reshape(n, c)
    else: x = np.zeros((n, c), t)
    if 'sparse' in a:
        sp = a['sparse']; m = sp['count']; iv = j['bufferViews'][sp['indices']['bufferView']]; vv = j['bufferViews'][sp['values']['bufferView']]
        ii = np.frombuffer(B, CT[sp['indices']['componentType']], m, iv.get('byteOffset', 0) + sp['indices'].get('byteOffset', 0)); x = x.copy(); x[ii] = np.frombuffer(B, t, m * c, vv.get('byteOffset', 0) + sp['values'].get('byteOffset', 0)).reshape(m, c)
    if a.get('normalized'): return np.maximum(x.astype(np.float64) / np.iinfo(t).max, -1)
    return x.astype(np.float64) if t.kind == 'f' else x
def parts(path):
    j, B = read(path); out = []
    for mi, m in enumerate(j['meshes']):
        node = next(n for n in j['nodes'] if n.get('mesh') == mi)
        for pi, q in enumerate(m['primitives']):
            a = q['attributes']; p = Part(); p.mesh, p.prim, p.skin = mi, pi, node.get('skin'); p.name = node.get('name', m.get('name')).split('.')[0].removesuffix('_x'); p.mat = j['materials'][q['material']]['name']
            p.P, p.N, p.UV = acc(j, B, a['POSITION']), acc(j, B, a['NORMAL'])[:, :3], acc(j, B, a['TEXCOORD_0']); p.C = acc(j, B, a['COLOR_0']); p.J, p.W = acc(j, B, a['JOINTS_0']), acc(j, B, a['WEIGHTS_0']); p.ch = acc(j, B, a['_CHAR'])[:, :1] if '_CHAR' in a else None
            p.I = acc(j, B, q['indices']).reshape(-1, 3).astype(np.int64); p.morph = [acc(j, B, t['POSITION']) for t in q.get('targets', [])]; p.joints = [j['nodes'][k]['name'] for k in j['skins'][p.skin]['joints']]
            out.append(p)
    return (j, B), out
def save(doc, ps, path):
    """Written anew: the accessors of each part; everything else (skins' matrices) copied."""
    j, B = doc; j = json.loads(json.dumps(j)); out = bytearray(); views = []; accs = []
    def put(x, ct, ty, target=None, norm=False, stride=None, mm=False):
        while len(out) % 4: out.append(0)
        x = np.ascontiguousarray(x); v = dict(buffer=0, byteOffset=len(out), byteLength=x.nbytes); out.extend(x.tobytes())
        if stride: v['byteStride'] = stride
        if target: v['target'] = target
        views.append(v); a = dict(bufferView=len(views) - 1, componentType=ct, count=len(x), type=ty)
        if norm: a['normalized'] = True
        if mm: a['min'], a['max'] = x.min(0).astype(float).tolist(), x.max(0).astype(float).tolist()
        accs.append(a); return len(accs) - 1
    for s in j['skins']:
        if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = put(acc((doc[0]), B, s['inverseBindMatrices']).astype(np.float32), 5126, 'MAT4')
    for p in ps:
        q = j['meshes'][p.mesh]['primitives'][p.prim]; n = len(p.P); nq = np.zeros((n, 4), np.int8); nq[:, :3] = np.round(np.clip(p.N, -1, 1) * 127); c = np.zeros((n, 4), np.uint8); c[:] = np.round(np.clip(p.C, 0, 1) * 255)
        w = p.W / np.maximum(p.W.sum(1, keepdims=True), 1e-9); wq = np.round(w * 255).astype(int); wq[np.arange(n), wq.argmax(1)] += 255 - wq.sum(1)
        a = dict(POSITION=put(p.P.astype(np.float32), 5126, 'VEC3', 34962, mm=True), NORMAL=put(nq, 5120, 'VEC3', 34962, True, 4), TEXCOORD_0=put(np.round(np.clip(p.UV, 0, 1) * 65535).astype(np.uint16), 5123, 'VEC2', 34962, True), COLOR_0=put(c, 5121, 'VEC4', 34962, True),
                 JOINTS_0=put(p.J.astype(np.uint8), 5121, 'VEC4', 34962), WEIGHTS_0=put(wq.astype(np.uint8), 5121, 'VEC4', 34962, True))
        if p.ch is not None: x = np.zeros((n, 4), np.uint8); x[:, 0] = np.round(np.clip(p.ch[:, 0], 0, 1) * 255); a['_CHAR'] = put(x, 5121, 'SCALAR', 34962, True, 4)
        q['attributes'] = a; q['indices'] = put(p.I.reshape(-1, 1).astype(np.uint16 if n < 65536 else np.uint32), 5123 if n < 65536 else 5125, 'SCALAR', 34963)
        if p.morph: q['targets'] = [dict(POSITION=put(t.astype(np.float32), 5126, 'VEC3', 34962, mm=True)) for t in p.morph]
    while len(out) % 4: out.append(0)
    j['bufferViews'], j['accessors'], j['buffers'] = views, accs, [dict(byteLength=len(out))]
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)); return 28 + len(js) + len(out)
def look(ps, out, views, px=700, colour=None):
    """views: [(eye direction, centre, height)]: flat, lit from the eye, each part its own tint"""
    import trimesh; from PIL import Image
    P = np.concatenate([p.P for p in ps]); o = np.cumsum([0] + [len(p.P) for p in ps]); I = np.concatenate([p.I + o[k] for k, p in enumerate(ps)]); who = np.concatenate([[k] * len(p.I) for k, p in enumerate(ps)]); M = trimesh.Trimesh(P, I, process=False)
    R = trimesh.ray.ray_pyembree.RayMeshIntersector(M); rng = np.random.RandomState(3); T = rng.rand(len(ps), 3) * .6 + .4; ims = []
    if colour: T = np.array([colour(p) for p in ps])
    for e, c, h in views:
        e = np.array(e, float); e /= np.linalg.norm(e); r = np.cross([0, 1, 0], e); r /= np.linalg.norm(r); u = np.cross(e, r); y, x = np.mgrid[0:px, 0:px]; X = (x / px - .5) * h; Y = (.5 - y / px) * h
        O = np.array(c) + e * 6 + X[..., None] * r + Y[..., None] * u; t = R.intersects_first(O.reshape(-1, 3), np.tile(-e, (px * px, 1))); im = np.full((px * px, 3), .12); k = t >= 0; n = M.face_normals[t[k]]; im[k] = T[who[t[k]]] * (.15 + .85 * np.abs(n @ e))[:, None] * np.where((n @ e) > 0, 1, .45)[:, None]; ims.append(im.reshape(px, px, 3))
    Image.fromarray((np.clip(np.concatenate(ims, 1), 0, 1) * 255).astype(np.uint8)).save(out)
