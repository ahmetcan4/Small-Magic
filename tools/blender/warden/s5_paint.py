"""His picture. Each stuff (cloth, leather, brass, skin ..) is painted by what the parts know of themselves: how far from an edge, how far along a strap, where on his face.
work/albedo.png (alpha: 255 - its own light), work/normal.png (xy, sky in blue), work/stuff.png (roughness, metal, sheen)."""
from raster import *
from PIL import Image
import time, sys
T0 = time.time(); say = lambda *a: print('[p]', f'{time.time() - T0:5.1f}s', *a, flush=True)
D = dict(np.load(os.path.join(WORK, 'parts.npz'), allow_pickle=True)); NAMES = [str(x) for x in D['names']]; KINDS = [str(x) for x in D['kinds']]; cf = os.path.join(WORK, 'raster.npz')
if os.path.exists(cf) and os.path.getmtime(cf) > os.path.getmtime(os.path.join(WORK, 'parts.npz')): R = dict(np.load(cf))
else: R = raster(D); np.savez(cf, **R)
I, PART, P, A, NR, GU, GV = (R[k] for k in ('I', 'part', 'P', 'A', 'n', 'gu', 'gv')); M = len(I); say('texels', M, 'of', N * N)
if '--nobake' in sys.argv: bn, ba = np.concatenate([NR * .5 + .5, np.ones((M, 1), np.float32)], 1), np.ones((M, 4), np.float32)      # (to try the painting before the bake is done)
else: bn, ba = (np.load(os.path.join(WORK, f'bake_{k}.npy')).reshape(-1, 4)[I].astype(np.float32) for k in ('n', 'ao'))
NB = bn[:, :3] * 2 - 1; ln = np.linalg.norm(NB, axis=1); bad = (ln < .5) | (NB * NR).sum(1).__lt__(.15); NB[bad] = NR[bad]; NB /= np.linalg.norm(NB, axis=1, keepdims=True); AO = np.clip(ba[:, 0], 0, 1); AO[bad] = np.maximum(AO[bad], .6); say('not baked', round(bad.mean(), 4))
Cc, Ro, Me, Sh, Gl, Hh = np.zeros((M, 3), np.float32), np.full(M, .85, np.float32), np.zeros(M, np.float32), np.zeros(M, np.float32), np.zeros(M, np.float32), np.zeros(M, np.float32)
X, Y, Zf = P[:, 0], P[:, 2], -P[:, 1]                     # (x his left, height, ahead: the game's axes)
kindof = np.array(KINDS)[PART]; nameof = lambda n: PART == NAMES.index(n)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
GOLD, GOLDD, GOLDL = rgb('#A98536'), rgb('#5C421B'), rgb('#E9CC82')
AA = .0011
def band(d, a, b, s=AA): return smooth(d, a - s, a + s) * (1 - smooth(d, b - s, b + s))
def mix(i, col, k, rough=None, metal=None, sheen=None, glow=None, high=None):
    """lay a colour over what is there (i: which texels; k: how much)"""
    k = np.broadcast_to(np.asarray(k, np.float32), (len(i),)); Cc[i] = lerp(Cc[i], col, k[:, None])
    for arr, v in ((Ro, rough), (Me, metal), (Sh, sheen), (Gl, glow)):
        if v is not None: arr[i] = lerp(arr[i], v, k)
    if high is not None: Hh[i] += high * k
def segs(p, line, r=None):
    """how far points (n, 2) are from a polyline (and, r: less the line's own half-width at each of its points)"""
    line = np.asarray(line, np.float32); out = np.full(len(p), 9., np.float32); r = np.zeros(len(line), np.float32) if r is None else np.broadcast_to(np.asarray(r, np.float32), (len(line),))
    for a, b, ra, rb in zip(line[:-1], line[1:], r[:-1], r[1:]): d = b - a; t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0, 1); out = np.minimum(out, np.linalg.norm(p - a - t[:, None] * d, axis=1) - lerp(ra, rb, t))
    return out
def stitch(along, d, at, gap=.0085, w=.0013): return band(np.abs(d - at), -1, w, .0007) * smooth(np.abs((along / gap) % 1 - .5), .36, .28)
def trim(i, d, a, b, worn=0.):
    """gold cord or braid along an edge"""
    if not len(i): return
    k = band(d, a, b); n = fbm(P[i] * 300, 5, 2); c = (d - (a + b) / 2) / ((b - a) / 2); col = lerp(GOLD, GOLDL, np.clip(.25 - c * .5 + n * .35, 0, 1)[:, None]); col = lerp(col, GOLDD, np.clip(c * .9 - .1, 0, 1)[:, None] * .75)
    mix(i, rgb('#0A0810'), band(d, b - .001, b + .0035, .0016) * .55); mix(i, col, k * (1 - worn), .38, .85, 0, 0); Hh[i] += k * .0014 * np.sqrt(np.clip(1 - c * c, 0, 1))
def thread(i, d, w=.0016, col=None, glow=0., high=.0009, k=1.):
    """an embroidered line (d: how far from its middle)"""
    m = (1 - smooth(d, w - .0006, w + .0009)) * k; n = fbm(P[i] * 420, 8, 2); c = GOLD if col is None else col; mix(i, lerp(c, np.clip(c * 1.55 + .05, 0, 1), np.clip(.35 + n * .6, 0, 1)[:, None]), m, .42, .75 if col is None else 0., 0, glow, high)
def arc(cx, cy, r0, r1, a0, a1, n=30): t = np.linspace(0, 1, n); a = np.radians(lerp(a0, a1, t)); r = lerp(r0, r1, t); return np.stack([cx + np.cos(a) * r, cy + np.sin(a) * r], 1)
def knot(q, tall, wide):
    """the knotwork in a corner of the coat: q (n, 2): m in from the edge, m up from the hem. A braid that climbs the edge to a point, a scroll that runs along the hem."""
    t = np.linspace(0, 1, 60); e = (1 - t) ** .8; d = 9.
    for ph in (0, np.pi): d = np.minimum(d, segs(q, np.stack([.030 + .011 * e + .0165 * e * np.sin(t * np.pi * 4.5 + ph), .022 + t * tall], 1)))
    d = np.minimum(d, segs(q, arc(wide * .52, .052, .031, .006, -100, 420, 60))); d = np.minimum(d, segs(q, np.concatenate([arc(wide * .52, .052, .031, .031, -100, -60, 8), [[wide * .78, .030], [wide, .019]]])))
    d = np.minimum(d, segs(q, [[wide * .52 + .012, .083], [wide * .66, .105], [wide * .60, .135]], [.0004, .0016, 0])); d = np.minimum(d, segs(q, [[wide * .74, .034], [wide * .80, .052], [wide * .92, .058]], [0, .0014, 0])); return d
# ---------------------------------------------------------------- stuffs
def fabric(i, base, deep, light, grain=.10, rough=.86, sheen=.6, seed=0):
    """cloth: broad soft patches, worn nap where it stands out, weave"""
    p = P[i]; n1 = fbm(p * 9, seed, 3); n2 = fbm(p * np.array([60, 60, 34]), seed + 5, 2); n3 = noise3(p * 520, seed + 9); up = NB[i, 2]; base, deep, light = (np.asarray(c, np.float32) for c in (base, deep, light)); c = np.broadcast_to(base, (len(i), 3)) * (1 + .16 * n1[:, None] + .08 * n2[:, None] + grain * n3[:, None] * .7)
    c = lerp(c, np.broadcast_to(light, c.shape), (np.clip(.12 + .20 * up + .22 * n1, 0, .45))[:, None]); c = lerp(c, np.broadcast_to(deep, c.shape), ((1 - AO[i]) * .55)[:, None]); Cc[i] = c; Ro[i] = rough + .06 * n2; Sh[i] = sheen; Hh[i] += n3 * .00016 + n2 * .00025
def seam(i, d, w=.0016, k=1.): mix(i, rgb('#07060B'), (1 - smooth(np.abs(d), w * .4, w * 1.5)) * .75 * k); Hh[i] -= (1 - smooth(np.abs(d), w * .5, w * 2.2)) * .0012 * k; Hh[i] += band(np.abs(d), w * 1.6, w * 4.2, .002) * .0005 * k
def hide(i, base, dark, lit, edge=None, seed=0, rough=.46):
    """leather: mottled, creased, lighter where it is rubbed"""
    p = P[i]; n1 = fbm(p * 16, seed, 4); n2 = fbm(p * 90, seed + 3, 3); cr = 1 - np.abs(fbm(p * np.array([46, 46, 70]), seed + 7, 3)) * 5; cr = np.clip(cr, 0, 1) ** 2; c = np.broadcast_to(np.asarray(base, np.float32), (len(i), 3)) * (1 + .22 * n1[:, None] + .14 * n2[:, None]); c = lerp(c, np.broadcast_to(dark, c.shape), np.clip((1 - AO[i]) * .7 + cr * .22, 0, 1)[:, None])
    if edge is not None: c = lerp(c, np.broadcast_to(lit, c.shape), (np.clip(1 - edge / .005, 0, 1) * np.clip(.55 + n1 * .9 + n2 * .5, 0, 1) * .8)[:, None])
    sc = np.clip(fbm(p * np.array([30, 30, 170]), seed + 11, 2) - .42, 0, 1) * 3; c = lerp(c, np.broadcast_to(lit, c.shape), np.clip(sc, 0, 1)[:, None] * .4); Cc[i] = c; Ro[i] = np.clip(rough + .10 * n2 - .10 * n1, .3, .95); Sh[i] = .08; Hh[i] += n2 * .00035 - cr * .0005
def brass(i, seed=0, rough=.34):
    p = P[i]; n1 = fbm(p * 70, seed, 3); n2 = fbm(p * 260, seed + 4, 2); cav = np.clip((1 - AO[i]) * 1.5 + np.clip(-n1, 0, 1) * .5, 0, 1); c = lerp(np.broadcast_to(rgb('#C4A038'), (len(i), 3)), rgb('#5A3F1A'), cav[:, None] * .85); c = lerp(c, rgb('#F2DA92'), (np.clip(n1 * .8 + NB[i, 2] * .35, 0, 1) * .5)[:, None]); Cc[i] = c; Ro[i] = np.clip(rough + .18 * cav + .10 * n2, .2, .8); Me[i] = 1; Hh[i] += n2 * .0002
def of(*k): return np.nonzero(np.isin(kindof, k))[0]
def named(*n): return np.nonzero(np.isin(PART, [NAMES.index(x) for x in n if x in NAMES]))[0]
for f in ('p1_cloth', 'p2_gear', 'p3_man'): exec(compile(open(os.path.join(HERE, f + '.py'), encoding='utf8').read(), f + '.py', 'exec')); say(f)
# ---------------------------------------------------------------- laid down
mask = np.zeros(N * N, bool); mask[I] = True; mask = mask.reshape(N, N)
def grid(a): g_ = np.zeros((N * N,) + a.shape[1:], np.float32); g_[I] = a; return spread(g_.reshape((N, N) + a.shape[1:]), mask, 6)
h = grid(Hh); hx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * N; hy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * N; hx, hy = hx.ravel()[I], hy.ravel()[I]        # (a unit of u, of v)
# (his face is lit as a simple round thing, as anime faces are: no small hollows of shade on it)
fi = named('Face'); ce = P[fi] - np.array([0, .035, 1.655], np.float32); ce = ce / np.array([.9, 1., 1.25], np.float32) ** 2; ce /= np.linalg.norm(ce, axis=1, keepdims=True); kf = .72 * (1 - .75 * np.exp(-((X[fi] / .011) ** 2 + ((Y[fi] - AN['nose'][2]) / .016) ** 2)))[:, None]; nf = NB[fi] * (1 - kf) + ce * kf; NB[fi] = nf / np.linalg.norm(nf, axis=1, keepdims=True)
G_ = GU * hx[:, None] + GV * hy[:, None]; gl = np.linalg.norm(G_, axis=1, keepdims=True); G_ *= np.minimum(1, 1.1 / np.maximum(gl, 1e-9)); n = NB - (G_ - NB * (G_ * NB).sum(1, keepdims=True)); n /= np.linalg.norm(n, axis=1, keepdims=True)
# (as the game's shader will read it: along the ways u and the picture's rows, downward, grow)
T_ = GU - NR * (GU * NR).sum(1, keepdims=True); B_ = -(GV - NR * (GV * NR).sum(1, keepdims=True)); s = 1 / np.sqrt(np.maximum((T_ * T_).sum(1), (B_ * B_).sum(1)))[:, None]; T_ *= s; B_ *= s
nz = np.clip((n * NR).sum(1), .12, 1); r = n - NR * (n * NR).sum(1, keepdims=True); tt, tb, bb = (T_ * T_).sum(1), (T_ * B_).sum(1), (B_ * B_).sum(1); rt, rb = (r * T_).sum(1), (r * B_).sum(1); det = np.maximum(tt * bb - tb * tb, 1e-6); tn = np.stack([(rt * bb - rb * tb) / det, (rb * tt - rt * tb) / det], 1); tn /= np.maximum(np.sqrt((tn ** 2).sum(1) + nz ** 2), 1e-6)[:, None]; tn = np.clip(tn, -.96, .96)
cav = np.clip(h - sum(np.roll(h, q, (0, 1)) for q in ((0, 2), (0, -2), (2, 0), (-2, 0))) / 4, -1, 1).ravel()[I]; Cc *= (1 + np.clip(cav * 260, -.28, .20))[:, None]        # (hollows of the fine detail a little darker, its ridges lighter)
def out(name, *ch): im = np.stack([np.clip(grid(c), 0, 1) for c in ch], -1)[::-1]; Image.fromarray((im * 255 + .5).astype(np.uint8)).save(os.path.join(WORK, name))
out('albedo.png', *Cc.T, 1 - np.clip(Gl, 0, .95)); out('normal.png', tn[:, 0] * .5 + .5, tn[:, 1] * .5 + .5, AO); out('stuff.png', Ro, Me, Sh); say('painted')
