"""Erebus's surfaces, from shape.py's distances (numpy + scikit-image, no Blender):

    python sculpt.py <out.npz> [--h 0.002] [--fine] [--only body,IndexL] [--jobs 15]

Every piece of PIECES is meshed (marching cubes, in blocks, by as many processes as there are jobs). Without --fine it is
the shape as it is (the game's mesh is made from this, lessened); with --fine, it has what only the fine surface has
(shape.detail: the cracks, the crust between them, the char), for the bake. Writes <name>_V (float32, the game's axes)
and <name>_F (int32, outward) for each piece."""
import argparse, os, sys, time
from concurrent.futures import ProcessPoolExecutor
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shape
from skimage.measure import marching_cubes

F = np.float32
BLOCK = 56

def block(args):
    name, org, n, h, fine = args
    ax = [org[i] + h * np.arange(n[i], dtype=F) for i in range(3)]
    # (nothing to do where the surface is far: looked at coarsely first)
    st = max(1, BLOCK // 7); cx = [a[::st] for a in ax]; G = np.stack(np.meshgrid(*cx, indexing='ij'), -1).reshape(-1, 3)
    dc = shape.evaluate(name, G)
    if np.all(np.abs(dc) > st * h * 1.5 + .004): return None
    P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    if fine:
        d, per = shape.evaluate(name, P, stuffs=True)
        near = np.nonzero(np.abs(d) < .012)[0]
        if len(near):
            big = 9.0; fl = per.get('flesh', np.full(len(P), big, F))[near]
            other = np.minimum(per.get('crown', big), per.get('eye', big)); other = other[near] if np.ndim(other) else np.full(len(near), big, F)
            wf = np.clip((other - fl) / .004 * .5 + .5, 0, 1).astype(F)
            d[near] = shape.detail(P[near], d[near], wf)
    else:
        d = shape.evaluate(name, P)
    vol = d.reshape(n)
    if vol.min() > 0 or vol.max() < 0: return None
    V, Fc, _, _ = marching_cubes(vol, level=0.0, spacing=(h, h, h), allow_degenerate=False)
    return (V + org).astype(np.float64), Fc.astype(np.int64)

def mesh_piece(ex, name, h, fine):
    lo, hi = shape.bounds(name); lo = lo - .012; hi = hi + .012
    N = np.ceil((hi - lo) / h).astype(int) + 1; jobs = []
    for i in range(0, N[0] - 1, BLOCK):
        for j in range(0, N[1] - 1, BLOCK):
            for k in range(0, N[2] - 1, BLOCK):
                n = (min(BLOCK + 1, N[0] - i), min(BLOCK + 1, N[1] - j), min(BLOCK + 1, N[2] - k))
                if min(n) < 2: continue
                jobs.append((name, (lo + h * np.array([i, j, k])).astype(F), n, h, fine))
    Vs, Fs, off = [], [], 0
    for r in ex.map(block, jobs, chunksize=1):
        if r is None: continue
        Vs.append(r[0]); Fs.append(r[1] + off); off += len(r[0])
    V = np.concatenate(Vs); Fc = np.concatenate(Fs)
    # (the blocks' shared faces: their points are the same, made one)
    key = np.round(V / (h * 1e-3)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    V = V[first]; Fc = inv[Fc]; Fc = Fc[(Fc[:, 0] != Fc[:, 1]) & (Fc[:, 1] != Fc[:, 2]) & (Fc[:, 0] != Fc[:, 2])]
    # (outward: what it holds is more than nothing)
    a, b, c = V[Fc[:, 0]], V[Fc[:, 1]], V[Fc[:, 2]]; vol = np.einsum('ij,ij->i', a, np.cross(b, c)).sum() / 6
    if vol < 0: Fc = Fc[:, ::-1]
    return V.astype(F), Fc.astype(np.int32)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--h', type=float, default=.003); ap.add_argument('--fine', action='store_true')
    ap.add_argument('--only', default=''); ap.add_argument('--jobs', type=int, default=15); a = ap.parse_args()
    names = [n for n in shape.PIECES if not a.only or n in a.only.split(',')]
    T0 = time.time(); out = {}
    with ProcessPoolExecutor(a.jobs) as ex:
        for n in names:
            V, Fc = mesh_piece(ex, n, a.h, a.fine); out[f'{n}_V'] = V; out[f'{n}_F'] = Fc
            print(f'{time.time() - T0:6.1f}s', n, len(V), 'points', len(Fc), 'triangles', flush=True)
    np.savez_compressed(a.out, **out); print('->', a.out, f'{time.time() - T0:.1f}s')
