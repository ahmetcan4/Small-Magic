"""His geometry laid into the picture: at every texel, which triangle, where on him, and all that the parts know there. Plain numpy. Rows run upward (v = 0 is row 0)."""
import numpy as np, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.join(os.path.dirname(HERE), 'work'); N = 2048
def smooth(x, a, b): t = np.clip((np.asarray(x, np.float32) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t
def noise3(p, seed=0):
    """value noise at points (n, 3), about -1..1"""
    p = np.asarray(p, np.float32) + seed * 17.31; i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); out = 0
    def h(x, y, z): n = ((i[:, 0] + x) * 374761393 + (i[:, 1] + y) * 668265263 + (i[:, 2] + z) * 2147483647 + seed * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff).astype(np.float32) / 32767.5 - 1
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): out = out + h(x, y, z) * (f[:, 0] if x else 1 - f[:, 0]) * (f[:, 1] if y else 1 - f[:, 1]) * (f[:, 2] if z else 1 - f[:, 2])
    return out
def fbm(p, seed=0, oct_=3): return sum(noise3(p * 2 ** o, seed + o) * .5 ** o for o in range(oct_)) / sum(.5 ** o for o in range(oct_))
def raster(D):
    T = D['tris']; lv, uv = D['l_vert'], D['l_uv'].copy(); tv = lv[T]; keep = np.nonzero(D['side'][tv[:, 0]] == 1)[0]
    tid = -np.ones((N, N), np.int32); ba = np.zeros((N, N, 3), np.float32); px = uv * N - .5
    for grow in (0., .75):                                   # (the second pass takes the texels an edge only brushes)
        for t in keep:
            a, b, c = px[T[t]]; det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(det) < 1e-9: continue
            x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c) - grow).astype(int), 0); x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c) + grow).astype(int), N - 1); X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / det; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / det; w0 = 1 - w1 - w2; ad = abs(det)
            h0, h1, h2 = (grow * np.linalg.norm(q) / ad for q in (c - b, c - a, b - a)); m = (w0 >= -h0 - 1e-6) & (w1 >= -h1 - 1e-6) & (w2 >= -h2 - 1e-6) & (tid[y0:y1 + 1, x0:x1 + 1] < 0)
            if m.any(): yy, xx = Y[m], X[m]; tid[yy, xx] = t; ba[yy, xx] = np.stack([w0[m], w1[m], w2[m]], 1)
    I = np.nonzero(tid.ravel() >= 0)[0]; t = tid.ravel()[I]; w = np.clip(ba.reshape(-1, 3)[I], 0, 1); w /= w.sum(1, keepdims=True); get = lambda A: np.einsum('nk,nk...->n...', w, A[tv[t]].astype(np.float32))
    nr = np.einsum('nk,nkj->nj', w, D['l_nrm'][T[t]].astype(np.float32)); nr /= np.linalg.norm(nr, axis=1, keepdims=True)
    # how the picture lies on him: the ways u and v grow (a metre^-1), per triangle
    V = D['V']; a, b, c = (V[tv[:, k]] for k in range(3)); e1, e2 = b - a, c - a; n = np.cross(e1, e2); n2 = np.maximum((n * n).sum(1), 1e-18); d1, d2 = np.cross(e2, n) / n2[:, None], np.cross(n, e1) / n2[:, None]; u = uv[T]; gu = d1 * (u[:, 1, :1] - u[:, 0, :1]) + d2 * (u[:, 2, :1] - u[:, 0, :1]); gv = d1 * (u[:, 1, 1:] - u[:, 0, 1:]) + d2 * (u[:, 2, 1:] - u[:, 0, 1:])
    return dict(I=I, part=D['tpart'][t], P=get(V), A=get(D['att']), n=nr, gu=gu[t].astype(np.float32), gv=gv[t].astype(np.float32))
def spread(img, mask, k=6):
    """what is painted, run out past its edges"""
    img = img.copy(); m = mask.copy()
    for _ in range(k):
        s = np.zeros_like(img); c = np.zeros(m.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            r = np.roll(m, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1)) * (r[..., None] if img.ndim == 3 else r); c += r
        new = ~m & (c > 0); img[new] = s[new] / (c[new][:, None] if img.ndim == 3 else c[new]); m |= new
    return img
