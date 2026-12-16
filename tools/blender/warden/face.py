"""His face, fitted to the character sheet: marks are found on the MakeHuman head, and each is moved to where the sheet's own head (front detail and side view) has it; all between follows smoothly.
Measures are in U, the way from the middle of his eyes down to his chin. x his left, d ahead of the bridge of his nose (as the side view has it), z up from his eyes."""
import numpy as np
U = .1185; EYE = np.array([.0372, 0, 1.6785])
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
#  mark: x, d, z
GOAL = {'nasion': (0, 0, .03), 'bridge': (0, .075, -.18), 'tip': (0, .165, -.385), 'under': (0, .012, -.475), 'wing': (.118, .000, -.425),
        'lipu': (0, .012, -.565), 'mouth': (0, -.010, -.620), 'lipl': (0, -.016, -.668), 'dent': (0, -.058, -.752), 'chin': (0, -.040, -.885), 'menton': (0, -.17, -1.0), 'corner': (.205, -.105, -.612),
        'inner': (.178, -.215, -.030), 'outer': (.452, -.330, .022), 'lidu': (.325, -.180, .072), 'lidl': (.315, -.205, -.072), 'browi': (.13, -.035, .115), 'browm': (.32, -.085, .165), 'browo': (.50, -.215, .165),
        'cheek': (.40, -.215, -.235), 'face': (.600, -.66, 0), 'mid': (.585, -.70, -.28), 'jawm': (.520, -.66, -.60), 'jawl': (.385, -.36, -.82), 'chins': (.170, -.090, -.945), 'gonion': (.535, -.98, -.50), 'fore': (0, -.02, .42)}
def marks(Y, hd, lips, ears, eb, r):
    """where the marks are on the head as it stands"""
    x, f, z = Y[:, 0], -Y[:, 1], Y[:, 2]; ok = hd & ~ears; M = {}; e = eb
    def mid(a, b, best, w=.0035): s = np.nonzero(ok & (np.abs(x) < w) & (z > a) & (z < b) & (f > .02))[0]; return s[np.argmax(best(s))]
    tip = mid(e[2] - .065, e[2] - .015, lambda s: f[s]); zt = z[tip]; lz = z[lips]; L = np.nonzero(lips)[0]; c = L[np.argmax(x[L])]; zm = z[c]
    M['tip'] = tip; M['nasion'] = mid(e[2] - .004, e[2] + .014, lambda s: -f[s]); M['bridge'] = mid(e[2] - .030, e[2] - .012, lambda s: -np.abs(z[s] - (.5 * e[2] + .5 * zt))); M['under'] = mid(zm + .008, zt - .003, lambda s: -f[s]); M['corner'] = c
    M['lipu'] = mid(zm, zm + .014, lambda s: f[s]); M['lipl'] = mid(zm - .016, zm - .001, lambda s: f[s]); fr = np.nonzero(ok & (np.abs(x) < .0035) & (f > .03) & (z < zm + .003) & (z > zm - .003))[0]; M['mouth'] = fr[np.argmax(f[fr])]
    M['dent'] = mid(zm - .026, zm - .010, lambda s: -f[s]); M['chin'] = mid(zm - .050, zm - .022, lambda s: f[s]); fm = f[M['chin']]; s = np.nonzero(hd & (np.abs(x) < .004) & (f > fm - .030) & (f < fm - .006) & (z < zm - .02))[0]; M['menton'] = s[np.argmin(z[s])]
    def near(p, w=(1, 1, 1), sel=ok): s = np.nonzero(sel)[0]; q = np.stack([x[s], f[s], z[s]], 1) - p; return s[np.argmin((q * q * w).sum(1))]
    d = np.linalg.norm(Y - e, axis=1); rim = np.nonzero(ok & (d < r * 1.16) & (f > -e[1] + r * .25))[0]; M['inner'] = rim[np.argmin(x[rim])]; M['outer'] = rim[np.argmax(x[rim])]; c2 = rim[np.abs(x[rim] - e[0]) < .004]; hi = c2[z[c2] > e[2]]; lo = c2[z[c2] < e[2]]; M['lidu'] = hi[np.argmin(z[hi])]; M['lidl'] = lo[np.argmax(z[lo])]
    fe = -e[1] + r; M['browi'] = near((.014, fe + .010, e[2] + .018), (1, .05, 1)); M['browm'] = near((e[0], fe + .006, e[2] + .021), (1, .05, 1)); M['browo'] = near((e[0] + .021, fe - .01, e[2] + .018), (1, .05, 1)); M['fore'] = near((0, fe + .01, e[2] + .05), (1, .05, 1)); M['cheek'] = near((e[0] + .009, fe - .006, e[2] - .030), (1, .05, 1))
    w = np.nonzero(ok & (z > zt - .012) & (z < zt + .004) & (x < .026) & (x > .009) & (f > f[tip] - .030))[0]; M['wing'] = w[np.argmax(x[w] + f[w] * .5)]
    def side(h, lo, hi_): s = np.nonzero(ok & (np.abs(z - h) < .005) & (f > lo) & (f < hi_))[0]; return s[np.argmax(x[s])]
    fn = f[M['nasion']]; M['face'] = side(e[2], fn - .085, fn - .03); M['mid'] = side(.55 * e[2] + .45 * zm, fn - .09, fn - .03); M['jawm'] = side(zm, fn - .095, fn - .04); ch = z[M['menton']]; M['jawl'] = side(.5 * (zm + ch), fn - .065, fn - .02); M['chins'] = near((.020, f[M['chin']] - .006, ch + .006)); M['gonion'] = side(zm + .010, fn - .125, fn - .095)
    return M
def fit(Y, hd, body, lips, ears, eyes, r, lids=1., say=print):
    """Y (all points) with his head fitted; eyes: {'l': middle, 'r': middle}. Returns Y, the eye's new middle (left) and size."""
    Y = Y.copy(); e = np.asarray(eyes, float); M = marks(Y, hd & body, lips, ears, e, r); fn0 = -Y[M['nasion'], 1]; fn = fn0 - .002; src, dst = [], []
    for k, i in M.items():
        gx, gd, gz = GOAL[k]; p = Y[i]; t = np.array([gx * U, -(fn + gd * U), EYE[2] + gz * U]); say(f"  {k:7s} {np.round([p[0] / U, (-p[1] - fn0) / U, (p[2] - e[2]) / U], 3)} -> {GOAL[k]}")
        for s in ((1, -1) if gx > .01 else (1,)): src.append(p * [s, 1, 1] * ([1, 1, 1] if gx > .01 else [0, 1, 1])); dst.append(t * [s, 1, 1])
    for a in np.radians(np.arange(0, 360, 45)):                   # (his skull and neck stay, but for the eyes' own rise)
        for b in (-35, 5, 45, 80):
            b = np.radians(b); n = np.array([np.sin(a) * np.cos(b), np.cos(a) * np.cos(b), np.sin(b)])
            if n[1] < -.2 and b < .9: continue
            p = np.array([0, .012, e[2] + .012]) + n * [.072, .098, .112]; src.append(p); dst.append(p + [0, 0, .5 * (EYE[2] - e[2])])
    for p in ((.045, .02, e[2] - .17), (-.045, .02, e[2] - .17), (0, -.04, e[2] - .18), (0, .07, e[2] - .16)): src.append(np.array(p)); dst.append(np.array(p))
    S, D = np.array(src), np.array(dst); n = len(S); K = np.linalg.norm(S[:, None] - S[None], axis=2); Pm = np.c_[np.ones(n), S]; A = np.block([[K + np.eye(n) * -2e-4, Pm], [Pm.T, np.zeros((4, 4))]]); c = np.linalg.solve(A, np.r_[D - S, np.zeros((4, 3))])
    def warp(Q): return Q + np.linalg.norm(Q[:, None] - S[None], axis=2) @ c[:n] + np.c_[np.ones(len(Q)), Q] @ c[n:]
    use = np.nonzero(hd)[0]; W = warp(Y[use]); k = smooth(Y[use, 2], e[2] - .165, e[2] - .120)[:, None]; Y[use] = Y[use] * (1 - k) + W * k; return Y, warp(e[None])[0], M
def soften(Y, faces, k, n):
    """planes, not flesh: each point drawn toward its neighbours (k: how much, per point)"""
    e = np.unique(np.sort(np.concatenate([np.stack([np.array(f), np.roll(f, -1)], 1) for f in faces]), axis=1), axis=0); cnt = np.zeros(len(Y)); np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1); cnt = np.maximum(cnt, 1)
    for i in range(n):
        for lam in (.6, -.48): s = np.zeros_like(Y); np.add.at(s, e[:, 0], Y[e[:, 1]]); np.add.at(s, e[:, 1], Y[e[:, 0]]); Y = Y + (s / cnt[:, None] - Y) * (k * lam)[:, None]
    return Y
