"""What the parts are made with: collecting them, weights, sheets of cloth, straps, buckles, studs."""
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, 'body.blend')); sc = bpy.context.scene
Z = np.load(os.path.join(WORK, 'body.npz'), allow_pickle=True); BN = [str(x) for x in Z['names']]; BW = Z['W']; BODY = bpy.data.objects['Body']; BX = coords(BODY); BF = [tuple(p.vertices) for p in BODY.data.polygons]
LASH = {s: (coords(bpy.data.objects['Lash' + s + '2']), [tuple(p.vertices) for p in bpy.data.objects['Lash' + s + '2'].data.polygons]) for s in 'LR'}
eyeL = Z['eyeL']
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
PARTS, HULL, EXTRA = [], {}, []      # EXTRA: the bones he has beyond Mixamo's: (name, parent, head, tail)
def weld_normals(Vv, F):
    """vertex normals of plain geometry"""
    N = np.zeros_like(Vv)
    for f in F:
        n = np.zeros(3)
        for k in range(1, len(f) - 1): n += np.cross(Vv[f[k]] - Vv[f[0]], Vv[f[k + 1]] - Vv[f[0]])
        for i in f: N[i] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def add(name, kind, Vv, F, w, att=None, hi=None, sub=0, bevel=0., dens=1., mirror=False, sharp=None, uv='angle'):
    """att: up to six numbers a vertex; hi: (V, F) of the fine one (else the low one is refined); w: {bone: share} or f(V)"""
    Vv = np.asarray(Vv, float); w = w(Vv) if callable(w) else w; w = {b: np.broadcast_to(np.asarray(x, float), (len(Vv),)).copy() for b, x in w.items()}
    A = np.zeros((len(Vv), 6)) if att is None else np.asarray(att, float)
    if A.shape[1] < 6: A = np.hstack([A, np.zeros((len(A), 6 - A.shape[1]))])
    assert len(A) == len(Vv), (name, A.shape, Vv.shape); assert np.isfinite(Vv).all() and np.isfinite(A).all(), name
    PARTS.append(dict(name=name, kind=kind, V=Vv, F=[tuple(map(int, f)) for f in F], w=w, att=A, hi=hi, sub=sub, bevel=bevel, dens=dens, mirror=mirror, sharp=sharp, uv=uv))
# ---------------------------------------------------------------- who moves what
def hats(x, cs):
    """shares of a chain of centres (falling or rising) at x"""
    cs = np.array(cs, float); s = -1 if cs[0] > cs[-1] else 1; c = cs * s; x = np.clip(np.asarray(x, float) * s, c[0], c[-1]); out = np.zeros((len(c), len(x)))
    i = np.clip(np.searchsorted(c, x, side='right') - 1, 0, len(c) - 2); t = (x - c[i]) / (c[i + 1] - c[i]); t = t * t * (3 - 2 * t); out[i, np.arange(len(x))] = 1 - t; out[i + 1, np.arange(len(x))] += t; return out
def wtrunk(Vv): return dict(zip(('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck'), hats(Vv[:, 2], [1.02, 1.145, 1.26, 1.39, 1.56])))
def wmix(*pairs):
    out = {}
    for k, w in pairs:
        for b, x in w.items(): out[b] = out.get(b, 0) + k * x
    return out
def along(Vv, A_, B_): d = B_ - A_; return (Vv - A_) @ d / d.dot(d)
def warm(Vv, S='Left'):
    L2 = np.linalg.norm(P[S + 'Hand'] - P[S + 'ForeArm']); L1 = np.linalg.norm(P[S + 'ForeArm'] - P[S + 'Arm']); t1 = along(Vv, P[S + 'Arm'], P[S + 'ForeArm']) * L1; t2 = along(Vv, P[S + 'ForeArm'], P[S + 'Hand']) * L2
    e = smooth(t2, -.045, .045); s = smooth(t1, -.05, .05); h = smooth(t2, L2 - .03, L2 + .03); return {S + 'Shoulder': (1 - s) * (1 - e), S + 'Arm': s * (1 - e), S + 'ForeArm': e * (1 - h), S + 'Hand': e * h}
def wleg(Vv, S='Left'):
    y = Vv[:, 2]; h = smooth(y, .86, .985); k = smooth(y, .555, .445); a = smooth(y, .125, .055); fwd = smooth(-Vv[:, 1], .085, .145)
    return {'Hips': h, S + 'UpLeg': (1 - h) * (1 - k), S + 'Leg': (1 - h) * k * (1 - a), S + 'Foot': (1 - h) * k * a * (1 - fwd), S + 'ToeBase': (1 - h) * k * a * fwd}
one = lambda b: (lambda Vv: {b: np.ones(len(Vv))})
# ---------------------------------------------------------------- cloth and surfaces
def lens(Pg):
    """along each row and down each column, how far (m) from the start"""
    du = np.linalg.norm(np.diff(Pg, axis=1), axis=2); dv = np.linalg.norm(np.diff(Pg, axis=0), axis=2); z = np.zeros; return np.concatenate([z((len(Pg), 1)), np.cumsum(du, 1)], 1), np.concatenate([z((1, Pg.shape[1])), np.cumsum(dv, 0)], 0)
def blur(Pg, n=1, closed=False):
    for _ in range(n):
        Q = np.concatenate([2 * Pg[:1] - Pg[1:2], Pg, 2 * Pg[-1:] - Pg[-2:-1]], 0); Pg = .25 * Q[:-2] + .5 * Q[1:-1] + .25 * Q[2:]
        Q = np.concatenate([Pg[:, -1:], Pg, Pg[:, :1]], 1) if closed else np.concatenate([2 * Pg[:, :1] - Pg[:, 1:2], Pg, 2 * Pg[:, -1:] - Pg[:, -2:-1]], 1); Pg = .25 * Q[:, :-2] + .5 * Q[:, 1:-1] + .25 * Q[:, 2:]
    return Pg
def grid_att(Pg):
    """how far from: the row's start, its end, the column's start, its end; then u, v (0..1)"""
    U, Vm = lens(Pg); nv, nu = U.shape; return np.stack([U, U[:, -1:] - U, Vm, Vm[-1:] - Vm, np.broadcast_to(np.linspace(0, 1, nu), (nv, nu)), np.broadcast_to(np.linspace(0, 1, nv)[:, None], (nv, nu))], -1)
def cloth(name, kind, Pg, iu, iv, w, closed=False, thick=0., lining=None, att=None, dens=1., ldens=.55, mirror=False, sub=1, lw=None):
    """A grid of cloth (rows down, columns to his left: its outside faces out): that side, and (thick) its inside with the edge between.
    iu, iv: the columns and rows the game's own mesh keeps."""
    if closed: Pg = np.concatenate([Pg, Pg[:, :1]], 1); iu = [*iu, Pg.shape[1] - 1]
    nv, nu = Pg.shape[:2]; At = grid_att(Pg) if att is None else att; iu, iv = np.unique(np.array(iu, int)), np.unique(np.array(iv, int))
    HF = gridfaces(nu, nv); L = Pg[np.ix_(iv, iu)]; lnu, lnv = len(iu), len(iv); LF = gridfaces(lnu, lnv); LV = L.reshape(-1, 3); LA = At[np.ix_(iv, iu)].reshape(-1, 6)
    add(name, kind, LV, LF, w, LA, hi=(Pg.reshape(-1, 3), HF), sub=sub, dens=dens, mirror=mirror); HULL[name] = (Pg.reshape(-1, 3), HF)
    if not thick: return
    N = weld_normals(LV, LF)
    if closed: M = N.reshape(lnv, lnu, 3).copy(); s_ = M[:, 0] + M[:, -1]; M[:, 0] = M[:, -1] = s_; N = (M / np.linalg.norm(M, axis=2, keepdims=True)).reshape(-1, 3)
    bd = []; r = lambda j, i: j * lnu + i                                    # its edge, going round with the cloth on the left
    bd += [(r(0, i + 1), r(0, i)) for i in range(lnu - 1)] + [(r(lnv - 1, i), r(lnv - 1, i + 1)) for i in range(lnu - 1)]
    if not closed: bd += [(r(j, 0), r(j + 1, 0)) for j in range(lnv - 1)] + [(r(j + 1, lnu - 1), r(j, lnu - 1)) for j in range(lnv - 1)]
    n0 = len(LV); rk = sorted({i for e in bd for i in e}); rim = {i: n0 + k for k, i in enumerate(rk)}
    V2 = np.concatenate([LV - N * thick, LV[rk]]); A2 = np.concatenate([LA, LA[rk]]); F2 = [f[::-1] for f in LF] + [(a_, b_, rim[b_], rim[a_]) for a_, b_ in bd]
    lw = lw or w; base = lw(LV) if callable(lw) else lw; base = {b: np.broadcast_to(np.asarray(x, float), (n0,)) for b, x in base.items()}
    add(name + '_in', lining or kind, V2, F2, {b: np.concatenate([x, x[rk]]) for b, x in base.items()}, A2, dens=ldens, mirror=mirror, sharp=60)
def surf(fn, nu, nv): U, Vv = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); return fn(U, Vv)
def pick(n, k): return np.unique(np.round(np.linspace(0, n - 1, k)).astype(int))
def catmull(net, su, sv):
    """a smooth surface through a net of points (rows v, columns u)"""
    def one_(C, s):
        n = len(C); s = np.clip(s, 0, 1) * (n - 1); i = np.clip(np.floor(s).astype(int), 0, n - 2); t = (s - i).reshape((-1,) + (1,) * (C.ndim - 1)); C = np.concatenate([2 * C[:1] - C[1:2], C, 2 * C[-1:] - C[-2:-1]]); p0, p1, p2, p3 = C[i], C[i + 1], C[i + 2], C[i + 3]
        return .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
    a_ = one_(np.asarray(net, float), np.asarray(sv, float)); return np.swapaxes(one_(np.swapaxes(a_, 0, 1), np.asarray(su, float)), 0, 1)
def curve(pts, s): """a smooth line through points"""; pts = np.asarray(pts, float); return catmull(np.stack([pts, pts], 1), [0.], s)[:, 0]
def G(net): n = np.asarray(net, float); return np.stack([n[..., 0], -n[..., 2], n[..., 1]], -1)
def facing(Pg, c):
    """(turned so that its outside is the side away from c)"""
    i, j = Pg.shape[0] // 2, Pg.shape[1] // 4; n = np.cross(Pg[i + 1, j] - Pg[i, j], Pg[i, j + 1] - Pg[i, j]); return Pg if n.dot(Pg[i, j] - c) > 0 else Pg[:, ::-1]
# ---------------------------------------------------------------- what lies on what
def bvh(names):
    VV, FF, o = [], [], 0
    for n in names: v, f = HULL[n]; VV.append(v); FF += [tuple(i + o for i in x) for x in f]; o += len(v)
    return BVHTree.FromPolygons(np.concatenate(VV).tolist(), FF)
def hull(a, y, B, far=.6):
    """how far out he goes at angle a (deg), height y"""
    d = V((math.sin(math.radians(a)), -math.cos(math.radians(a)), 0)); h = B.ray_cast(V((0, 0, y)) + d * far, -d, far); return far - h[3] if h[0] is not None else None
def outwards(f, v, c=None):
    """faces of a shut shape, turned outward"""
    v = np.asarray(v); vol = sum(np.dot(v[q[0]], np.cross(v[q[k]], v[q[k + 1]])) for q in f for k in range(1, len(q) - 1)); return f if vol > 0 else [q[::-1] for q in f]
def strap(name, pts, nrm, w, t, wt, kind='leather', dens=1.1, closed=True, mirror=False, low=1):
    """a strap laid along points with the way out at each: its face and two sides"""
    pts, nrm = np.array(pts, float), np.array(nrm, float); n = len(pts); T = (np.roll(pts, -1, 0) - np.roll(pts, 1, 0)) if closed else np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); nrm = nrm - T * (nrm * T).sum(1, keepdims=True); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True); S_ = np.cross(nrm, T)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; tot = L[-1] + (np.linalg.norm(pts[0] - pts[-1]) if closed else 0)
    def prof(P_): G_ = np.stack([pts + S_ * x * w / 2 + nrm * t * o for x, o in P_], 1); return np.concatenate([G_, G_[:1]]) if closed else G_      # (x across -1..1, out 0..1)
    lo = prof([(-1, -.6), (-1, .82), (-.8, 1), (.8, 1), (1, .82), (1, -.6)]); hi = prof([(-1, -.6), (-1, .6), (-.97, .86), (-.88, 1), (-.6, 1.06), (0, 1.1), (.6, 1.06), (.88, 1), (.97, .86), (1, .6), (1, -.6)])
    m = len(lo); s = np.r_[L, tot][:m]; ac = np.array([-1.3, -1, -.8, .8, 1, 1.3]); at = np.stack([np.repeat(s[:, None], 6, 1), np.repeat(ac[None], m, 0) * w / 2, np.full((m, 6), w), tot - np.repeat(s[:, None], 6, 1), np.zeros((m, 6)), np.zeros((m, 6))], -1)
    ix = np.unique(np.r_[np.arange(0, m, low), m - 1]); lo, at = lo[ix], at[ix]; fl = gridfaces(6, len(ix)); fh = gridfaces(11, m); q = fl[2]; c = np.cross(lo.reshape(-1, 3)[q[1]] - lo.reshape(-1, 3)[q[0]], lo.reshape(-1, 3)[q[3]] - lo.reshape(-1, 3)[q[0]])
    if c.dot(nrm[0]) < 0: fl = [x[::-1] for x in fl]; fh = [x[::-1] for x in fh]
    add(name, kind, lo.reshape(-1, 3), fl, wt, at.reshape(-1, 6), hi=(hi.reshape(-1, 3), fh), dens=dens, mirror=mirror, sharp=80)
def taut(r, k=2):
    """(a belt spans hollows)"""
    r = np.array(r, float)
    for _ in range(k): r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2)
    return r
def frame_at(p, n, up=(0, 0, 1)): n = unit(n); r = unit(np.cross(up, n)); u = np.cross(n, r); return np.array(p, float), r, u, n
def place(Vv, fr): p, r, u, n = fr; Vv = np.asarray(Vv, float); return p + Vv[:, :1] * r + Vv[:, 1:2] * u + Vv[:, 2:3] * n
def joinvf(*vf):
    VV, FF, o = [], [], 0
    for v, f in vf: v = np.asarray(v, float); VV.append(v); FF += [tuple(i + o for i in x) for x in outwards(f, v - v.mean(0))]; o += len(v)
    return np.concatenate(VV), FF
def boxvf(c, s): c, s = np.array(c, float), np.array(s, float) / 2; return np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * s + c, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
def ringframe(w, h, b, t, z0=0.):
    """a square ring (a buckle's frame), its corners cut: w by h outside, its bar b wide and t thick"""
    def oct_(w, h, c): return [(-w / 2 + c, -h / 2), (w / 2 - c, -h / 2), (w / 2, -h / 2 + c), (w / 2, h / 2 - c), (w / 2 - c, h / 2), (-w / 2 + c, h / 2), (-w / 2, h / 2 - c), (-w / 2, -h / 2 + c)]
    c = min(w, h) * .18; o, i = oct_(w, h, c), oct_(w - 2 * b, h - 2 * b, c * .5); v = [(*p, z0) for p in o] + [(*p, z0 + t) for p in o] + [(*p, z0 + t) for p in i] + [(*p, z0) for p in i]; n = 8; f = []
    for k in range(n): k2 = (k + 1) % n; f += [(k, k2, n + k2, n + k), (n + k, n + k2, 2 * n + k2, 2 * n + k), (2 * n + k, 2 * n + k2, 3 * n + k2, 3 * n + k)]
    return np.array(v), f
def buckle(name, fr, w, h, wt, mirror=False, dens=1.2):
    r, rf = ringframe(w, h, w * .15, .005, .001); b, bf = joinvf(boxvf((w * .18, 0, .0055), (w * .62, h * .10, .003))); v = np.concatenate([r, b]); f = rf + [tuple(i + len(r) for i in q) for q in bf]; add(name, 'brass', place(v, fr), f, wt, v, bevel=.0012, dens=dens, mirror=mirror, sharp=35, uv='smart')
def prop(name, kind, v, f, fr, w, **k): v = np.asarray(v, float); add(name, kind, place(v, fr), f, w, v, uv=k.pop('uv', 'smart'), sharp=k.pop('sharp', 35), **k)
def dome(r, h, n=8): t = np.linspace(0, 2 * np.pi, n, endpoint=False); v = [(-math.sin(x) * r, math.cos(x) * r, 0) for x in t] + [(-math.sin(x) * r * .78, math.cos(x) * r * .78, h * .8) for x in t] + [(0, 0, h)]; return np.array(v), [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)]
def disc(r, z0, z1, n=20, inner=0.):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); c = np.stack([-np.sin(t), np.cos(t)], 1); v = [(*(p * r), z0) for p in c] + [(*(p * r), z1) for p in c]; f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if inner: v += [(*(p * inner), z1) for p in c] + [(*(p * inner), z0) for p in c]; f += [(n + i, n + (i + 1) % n, 2 * n + (i + 1) % n, 2 * n + i) for i in range(n)] + [(2 * n + i, 2 * n + (i + 1) % n, 3 * n + (i + 1) % n, 3 * n + i) for i in range(n)]
    else: v.append((0, 0, z1)); f += [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)]
    return np.array(v), f
def cord(name, pts, r, w, kind='leather', n=5):
    pts = np.array(pts, float); T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); A1 = np.cross(T, [0.3, 1, .1]); A1 /= np.linalg.norm(A1, axis=1, keepdims=True); A2 = np.cross(T, A1); t = np.linspace(0, 2 * np.pi, n + 1); Pg = pts[:, None] + r * (np.cos(t)[None, :, None] * A1[:, None] + np.sin(t)[None, :, None] * A2[:, None]); F = gridfaces(n + 1, len(pts)); Vv = Pg.reshape(-1, 3); m = weld_normals(Vv, F)
    if (m * (Vv - np.repeat(pts, n + 1, 0))).sum() < 0: F = [q_[::-1] for q_ in F]
    add(name, kind, Vv, F, w, np.stack([np.repeat(np.linspace(0, 1, len(pts)), n + 1), np.zeros(len(Vv)), np.full(len(Vv), .01)], 1), dens=.6)
def lathe(prof, n, c, kind, name, w, dens=1.):
    """turned about the upright line through c: (radius, height), top first"""
    prof = np.array(prof, float); fine = curve(prof, np.linspace(0, 1, (len(prof) - 1) * 4 + 1)); fine[:, 0] = np.maximum(fine[:, 0], .0002); t = np.linspace(0, 2 * np.pi, n * 2 + 1); Pg = np.stack([np.stack([c[0] + np.sin(t) * r, c[1] - np.cos(t) * r, np.full(n * 2 + 1, c[2] + y)], -1) for r, y in fine])
    At = grid_att(Pg); At[..., 1] = fine[:, 1][:, None]; At[..., 2] = fine[:, 0][:, None]; cloth(name, kind, Pg, np.arange(0, n * 2 + 1, 2), np.arange(0, len(fine), 4), w, att=At, dens=dens, sub=0)
def lighter(Vv, F, ratio, keep=None, sym=False):
    """a mesh with fewer triangles (keep: 0..1 a vertex, where it must not lose them), and how to carry what its points knew: f(array)"""
    o = mk('dec', Vv, F); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio
    if sym: m.use_symmetry = True; m.symmetry_axis = 'X'
    if keep is not None:
        gr = o.vertex_groups.new(name='k'); [gr.add([i], float(1 - x), 'REPLACE') for i, x in enumerate(keep)]; m.vertex_group = 'k'; m.vertex_group_factor = 1.
    applied(o); X = coords(o); f2 = [tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o); tri = [(f[0], f[j], f[j + 1]) for f in F for j in range(1, len(f) - 1)]; B = BVHTree.FromPolygons(np.asarray(Vv).tolist(), tri); T_, C_ = [], []
    for x in X:
        h = B.find_nearest(V(x)); t = tri[h[2]]; a, b, c = (Vv[i] for i in t); M = np.stack([b - a, c - a], 1); uv = np.clip(np.linalg.lstsq(M, np.array(h[0]) - a, rcond=None)[0], 0, 1); w = np.array([max(0, 1 - uv.sum()), *uv]); T_.append(t); C_.append(w / w.sum())
    T_, C_ = np.array(T_), np.array(C_); return X, f2, lambda A: np.einsum('nk,nk...->n...', C_, np.asarray(A, float)[T_])
