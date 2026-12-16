"""What bake.py wrote (low/), made small and put in the game: python pack.py low <repo>/public/king
  maps.npz -> orvane_model_alb / _nrm / _fis.webp (the normal's z dropped for the occlusion); the GLB's attributes to the
  fewest bits that hold them (KHR_mesh_quantization, which three's GLTFLoader reads as it is; positions stay float)."""
import sys, os, json, struct, numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; m = np.load(os.path.join(src, 'maps.npz'))
nrm = m['nrm'].copy(); miss = nrm[..., 2] < 60                                    # (no ray found the fine model there: flat)
nrm[miss] = (128, 128, 255); n2 = np.dstack([nrm[..., 0], nrm[..., 1], m['ao']])
def save(a, name, **k):
    p = os.path.join(dst, f'orvane_model_{name}.webp'); Image.fromarray(a).save(p, 'WEBP', method=6, **k); b = np.asarray(Image.open(p).convert('RGB')).astype(float); print(name, os.path.getsize(p) // 1024, 'KB', 'rms', np.round(np.sqrt(((b - a) ** 2).mean((0, 1))), 2))
save(m['alb'], 'alb', quality=86, use_sharp_yuv=True)
save(n2, 'nrm', quality=90, use_sharp_yuv=True)
save(m['fis'], 'fis', quality=88, use_sharp_yuv=True)

d = open(os.path.join(src, 'orvane_model.glb'), 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); B = d[20 + n + 8:]
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
def read(i):
    a = j['accessors'][i]; c = NC[a['type']]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); t = CT[a['componentType']]
    assert 'byteStride' not in v or v['byteStride'] == c * np.dtype(t).itemsize; return np.frombuffer(B, t, a['count'] * c, o).reshape(-1, c), a
role = {}; FIS = {}
for me in j['meshes']:
    for p in me['primitives']:
        # (Blender writes COLOR_0 white for all but a mesh's first material: the true one is in _FIS)
        FIS[p['attributes']['COLOR_0']] = p['attributes'].pop('_FIS')
        for k, i in p['attributes'].items(): role[i] = k
gone = set(FIS.values()); out = bytearray(); views = []
def put(arr, stride=None, target=None):
    while len(out) % 4: out.append(0)
    v = dict(buffer=0, byteOffset=len(out), byteLength=arr.nbytes); out.extend(arr.tobytes())
    if stride: v['byteStride'] = stride
    if target: v['target'] = target
    views.append(v); return len(views) - 1
for i, a in enumerate(j['accessors']):
    if 'bufferView' not in a or i in gone: continue
    x, a = read(i); k = role.get(i); f = x.astype(np.float64) / (65535 if a['componentType'] == 5123 and a.get('normalized') else 1); a.pop('byteOffset', None)
    if k == 'NORMAL': q = np.zeros((len(x), 4), np.int8); q[:, :3] = np.round(np.clip(f, -1, 1) * 127); a.update(componentType=5120, normalized=True, bufferView=put(q, 4, 34962))
    elif k == 'TEXCOORD_0': a.update(componentType=5123, normalized=True, bufferView=put(np.round(np.clip(f, 0, 1) * 65535).astype(np.uint16), None, 34962))
    elif k == 'COLOR_0': q = np.zeros((len(x), 4), np.uint8); q[:, :3] = np.round(np.clip(read(FIS[i])[0], 0, 1) * 255); q[:, 3] = 255; a.update(componentType=5121, normalized=True, bufferView=put(q, None, 34962))
    elif k == '_CHAR': q = np.zeros((len(x), 4), np.uint8); q[:, 0] = np.round(np.clip(f[:, 0], 0, 1) * 255); a.update(componentType=5121, normalized=True, bufferView=put(q, 4, 34962))
    elif k == 'WEIGHTS_0':
        q = np.floor(f * 255).astype(int); q[np.arange(len(q)), f.argmax(1)] += 255 - q.sum(1); a.update(componentType=5121, normalized=True, bufferView=put(q.astype(np.uint8), None, 34962))
    else: a['bufferView'] = put(x, None, 34962 if k else None); continue
    a.pop('min', None); a.pop('max', None)
j['bufferViews'] = views
# (what nothing uses any more is not kept)
at = [i for i in range(len(j['accessors'])) if i not in gone]; new = {o: i for i, o in enumerate(at)}; j['accessors'] = [j['accessors'][i] for i in at]
for me in j['meshes']:
    for p in me['primitives']:
        p['attributes'] = {k: new[v] for k, v in p['attributes'].items()}; p['indices'] = new[p['indices']]; p['targets'] = [{k: new[v] for k, v in t.items()} for t in p['targets']] if 'targets' in p else []
        if not p['targets']: del p['targets']
for m_ in j['materials']:                                                          # (his feathers take light as his dull metal does)
    if m_['name'].startswith('obsidian_feather'): m_['name'] = 'metal_feather'; m_.setdefault('extras', {})['role'] = 'metal'
for s in j['skins']: s['inverseBindMatrices'] = new[s['inverseBindMatrices']]
for k in ('extensionsUsed', 'extensionsRequired'): j[k] = sorted(set(j.get(k, [])) | {'KHR_mesh_quantization'})
while len(out) % 4: out.append(0)
j['buffers'] = [dict(byteLength=len(out))]; J = json.dumps(j, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
g = struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(out)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
open(os.path.join(dst, 'orvane_model.glb'), 'wb').write(g); print('glb', len(d) // 1024, '->', len(g) // 1024, 'KB')
