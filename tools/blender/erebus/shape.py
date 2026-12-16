"""Erebus, the Night That Follows: his shape, as distances (numpy, no Blender). sculpt.py meshes it; ship.py paints and
weighs the game's mesh by it.

blendi's card for him (git show 47d20f0:public/ui/boss-night.webp) is the reference, and what this is made to read as: a
hulking, broad-shouldered, muscular shape of pitch black floating in the air; his small head sunk between great traps and
rising into a tall, jagged crown of flame-shaped shadow; two white-hot eyes; molten white-red fissures across his chest,
arms and legs; big fists; legs that taper to ragged points. No mask, no coat, no armour, no horns. (In blendi's game his
body was a Mixamo figure; this one is our own, made from nothing but these distances.)

He stands on the Warden's own bones (rest.json, from src/warden.js), as the Warden stands to be skinned: arms out, facing
+Z, his left toward +X, y up (the game's axes, metres). Every primitive is a signed distance (approximate where it says
so; good enough to mesh and to blend), tagged with the stuff it is (flesh, crown, eye) and the part of him it belongs to
(REGION, which ship.py reads to choose the bones a point may follow). PIECES names the closed surfaces: `body` (one
surface) and his fingers and thumbs, each their own (as one surface they would be webbed). `detail(P, d)` is what only
the fine surface has (the crust between his cracks, char, the cracks cut in): the bake's high mesh."""
import json, math, os
import numpy as np

F = np.float32
HERE = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(os.path.join(HERE, 'rest.json')))
REST = {k: np.array(v, F) for k, v in R['rest'].items()}

# ---------------------------------------------------------------- little things
def V(*a): return np.array(a, F)
def unit(a): a = np.asarray(a, F); return a / np.linalg.norm(a)
def rot(axis, deg):
    """turned about an axis (degrees): its columns are the turned x, y, z"""
    a = unit(axis); t = math.radians(deg); c, s = math.cos(t), math.sin(t); x, y, z = a
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
                     [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
                     [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]], F)
def RZ(d): return rot((0, 0, 1), d)
def RX(d): return rot((1, 0, 0), d)
def RY(d): return rot((0, 1, 0), d)
def smoothstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * 0.25
def smax(a, b, k): return -smin(-a, -b, k)

class Prim:
    """a distance, and the box it is within (padded by what it is blended with)"""
    def __init__(self, f, lo, hi): self.f, self.lo, self.hi = f, np.asarray(lo, F), np.asarray(hi, F)
    def __call__(self, P): return self.f(P)

def mirror(p):
    M = V(-1, 1, 1); lo, hi = p.lo * M, p.hi * M
    return Prim(lambda P, f=p.f: f(P * M), np.minimum(lo, hi), np.maximum(lo, hi))

def ellipsoid(c, r, Rm=None):
    """(IQ's bound: exact on the surface, near it close)"""
    c, r = V(*c), V(*r); Rm = np.eye(3, dtype=F) if Rm is None else np.asarray(Rm, F)
    def f(P):
        q = (P - c) @ Rm; k0 = np.sqrt(((q / r) ** 2).sum(-1)); k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    e = np.abs(Rm) @ r; return Prim(f, c - e, c + e)

def sphere(c, r):
    c = V(*c); return Prim(lambda P: np.sqrt(((P - c) ** 2).sum(-1)) - r, c - r, c + r)

def rcone(a, b, ra, rb):
    """a round cone (IQ): spheres ra at a and rb at b, and the cone that joins them"""
    a, b = V(*a), V(*b); ba = b - a; l2 = float(ba @ ba); rr = ra - rb; a2 = l2 - rr * rr; il2 = 1 / l2
    def f(P):
        pa = P - a; y = pa @ ba; z = y - l2; x = pa * l2 - y[:, None] * ba; x2 = (x * x).sum(-1); y2 = y * y * l2; z2 = z * z * l2
        k = math.copysign(1, rr) * rr * rr * x2
        return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il2 - rb,
                        np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il2 - ra, (np.sqrt(np.maximum(x2 * a2 * il2, 0)) + y * rr) * il2 - ra)).astype(F)
    m = max(ra, rb); return Prim(f, np.minimum(a, b) - m, np.maximum(a, b) + m)

def rbox(c, h, r, Rm=None):
    c, h = V(*c), V(*h); Rm = np.eye(3, dtype=F) if Rm is None else np.asarray(Rm, F)
    def f(P):
        q = np.abs((P - c) @ Rm) - h; return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - r
    e = np.abs(Rm) @ (h + r); return Prim(f, c - e, c + e)

def cut(p, planes, k=0.0):
    """what of p is behind every plane (n, a point on it): n points out of what is kept"""
    pl = [(unit(n), V(*o)) for n, o in planes]
    def f(P):
        d = p(P)
        for n, o in pl: d = smax(d, (P - o) @ n, k) if k else np.maximum(d, (P - o) @ n)
        return d
    return Prim(f, p.lo, p.hi)

def bez(a, b, c, n):
    s = np.linspace(0, 1, n, dtype=F)[:, None]; a, b, c = V(*a), V(*b), V(*c); return (1 - s) ** 2 * a + 2 * (1 - s) * s * b + s * s * c

def sweep(pts, rw, rt, thin, rwr=None):
    """a blade or a tube along points: its section an ellipse, half-widths rw (across, in the blade's plane) and rt (its
    thickness, along `thin`, a way or one per point). rwr: the right edge's half-width where it is not the left's (ragged
    edges): the middle is moved over by half the difference. Each piece of it is (IQ's ellipse bound, in its section)."""
    P0 = np.asarray(pts, F); n = len(P0); rw = np.broadcast_to(np.asarray(rw, F), (n,)).copy(); rt = np.broadcast_to(np.asarray(rt, F), (n,)).copy()
    thin = np.broadcast_to(np.asarray(thin, F), (n, 3)).copy()
    T = np.gradient(P0, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    Th = thin - T * (thin * T).sum(1, keepdims=True); Th /= np.maximum(np.linalg.norm(Th, axis=1, keepdims=True), 1e-9); W = np.cross(Th, T)
    if rwr is not None:
        rwr = np.broadcast_to(np.asarray(rwr, F), (n,)); P0 = P0 + W * ((rw - rwr) / 2)[:, None]; rw = (rw + rwr) / 2
    A, B = P0[:-1], P0[1:]; D = B - A; L2 = np.maximum((D * D).sum(1), 1e-12)
    def f(P):
        out = np.full(len(P), 9.0, F)
        for i in range(n - 1):
            pa = P - A[i]; t = np.clip((pa @ D[i]) / L2[i], 0, 1); o = pa - t[:, None] * D[i]
            w_ = rw[i] + (rw[i + 1] - rw[i]) * t; h_ = rt[i] + (rt[i + 1] - rt[i]) * t
            Wv = W[i] + (W[i + 1] - W[i]) * t[:, None]; Hv = Th[i] + (Th[i + 1] - Th[i]) * t[:, None]
            ou = (o * Wv).sum(1); ov = (o * Hv).sum(1); ot = o - ou[:, None] * Wv - ov[:, None] * Hv; ot = np.sqrt((ot * ot).sum(1))
            w_ = np.maximum(w_, 2e-4); h_ = np.maximum(h_, 2e-4)
            m_ = np.maximum(w_, h_)                                                   # (its ends rounded: an ellipsoid's cap)
            k0 = np.sqrt((ou / w_) ** 2 + (ov / h_) ** 2 + (ot / m_) ** 2); k1 = np.sqrt((ou / w_ ** 2) ** 2 + (ov / h_ ** 2) ** 2 + (ot / m_ ** 2) ** 2)
            d = k0 * (k0 - 1) / np.maximum(k1, 1e-9)
            out = np.minimum(out, d)
        return out
    m = float(max(rw.max(), rt.max())) + 0.002; return Prim(f, P0.min(0) - m, P0.max(0) + m)

def tube(pts, r):
    """round cones along points (radii per point)"""
    pts = np.asarray(pts, F); r = np.broadcast_to(np.asarray(r, F), (len(pts),))
    ps = [rcone(pts[i], pts[i + 1], float(r[i]), float(r[i + 1])) for i in range(len(pts) - 1)]
    def f(P):
        d = ps[0](P)
        for p in ps[1:]: d = np.minimum(d, p(P))
        return d
    return Prim(f, np.min([p.lo for p in ps], 0), np.max([p.hi for p in ps], 0))

def arc(base, d0, d1, length, n=10, bend=1.3):
    """points from base along a way that turns from d0 to d1 (a claw, a talon, a spike)"""
    d0, d1 = unit(d0), unit(d1); pts = [V(*base)]; step = length / (n - 1)
    for i in range(1, n):
        s = (i - 0.5) / (n - 1); d = unit(d0 * (1 - s ** bend) + d1 * s ** bend); pts.append(pts[-1] + d * step)
    return np.array(pts, F)

# ---------------------------------------------------------------- noise (the same in the fine mesh and the paint)
def _h(ix, iy, iz, seed):
    n = (ix * 374761393 + iy * 668265263 + iz * 1440662683 + seed * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return (n ^ (n >> 16)) & 0xffffffff
def vnoise(P, seed=0):
    """value noise, about -1..1"""
    P = np.asarray(P, F); i = np.floor(P).astype(np.int64); f = P - i; f = f * f * (3 - 2 * f); out = np.zeros(len(P), F)
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                h = (_h(i[:, 0] + x, i[:, 1] + y, i[:, 2] + z, seed) & 0xffff).astype(F) / 32767.5 - 1
                out += h * (f[:, 0] if x else 1 - f[:, 0]) * (f[:, 1] if y else 1 - f[:, 1]) * (f[:, 2] if z else 1 - f[:, 2])
    return out
def fbm(P, seed=0, octaves=3, lac=2.03):
    s, a, t = np.zeros(len(P), F), 1.0, 0.0
    for o in range(octaves): s += vnoise(P * lac ** o, seed + 7 * o) * a; t += a; a *= 0.5
    return s / t
def warp(P, f, amp, seed=0):
    return P + amp * np.stack([vnoise(P * f, seed), vnoise(P * f, seed + 31), vnoise(P * f, seed + 57)], 1)

def voronoi(P, cell, seed, jitter=0.9):
    """distance to the nearest wall between cells (m), and the cell's own number"""
    q = P / cell; ip = np.floor(q).astype(np.int64); fp = (q - ip).astype(F); n = len(P)
    md = np.full(n, 9.0, F); mr = np.zeros((n, 3), F); mg = np.zeros((n, 3), np.int64)
    offs = [(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1)]
    def pt(c):
        h1 = _h(c[:, 0], c[:, 1], c[:, 2], seed); h2 = _h(c[:, 0], c[:, 1], c[:, 2], seed + 1); h3 = _h(c[:, 0], c[:, 1], c[:, 2], seed + 2)
        return (np.stack([h1, h2, h3], 1) & 0xffff).astype(F) / 65535 * jitter + (1 - jitter) / 2
    for g in offs:
        g = np.array(g, np.int64); r = g + pt(ip + g) - fp; d = (r * r).sum(1); b = d < md
        md[b] = d[b]; mr[b] = r[b]; mg[b] = g
    md2 = np.full(n, 9.0, F)
    for g in offs:
        g2 = mg + np.array(g, np.int64); r = g2 + pt(ip + g2) - fp; e = r - mr; el = np.sqrt((e * e).sum(1))
        ok = el > 1e-5; d = ((0.5 * (mr + r)) * e).sum(1) / np.maximum(el, 1e-5); md2 = np.where(ok, np.minimum(md2, d), md2)
    cid = _h((ip + mg)[:, 0], (ip + mg)[:, 1], (ip + mg)[:, 2], seed + 9) & 0xffff
    return md2 * cell, cid

def polyline_dist(P, pts):
    pts = np.asarray(pts, F); out = np.full(len(P), 9.0, F); t_out = np.zeros(len(P), F); L = 0.0; acc = [0.0]
    for a, b in zip(pts[:-1], pts[1:]): acc.append(acc[-1] + float(np.linalg.norm(b - a)))
    for i, (a, b) in enumerate(zip(pts[:-1], pts[1:])):
        d = b - a; t = np.clip(((P - a) @ d) / max(float(d @ d), 1e-12), 0, 1); x = np.sqrt((((P - a) - t[:, None] * d) ** 2).sum(1))
        m = x < out; out = np.where(m, x, out); t_out = np.where(m, (acc[i] + t * (acc[i + 1] - acc[i])) / acc[-1], t_out)
    return out, t_out


# ---------------------------------------------------------------- his shape
PIECES = {}      # name -> list of (op, prim, k, stuff, region): op 'add' (smooth union) or 'sub' (smooth cut)
REGION = ['trunk']
def piece(name): PIECES.setdefault(name, []); return PIECES[name]
def add(name, p, k, stuff='flesh', both=False):
    piece(name).append(('add', p, k, stuff, REGION[0]))
    if both: piece(name).append(('add', mirror(p), k, stuff, side_swap(REGION[0])))
def sub(name, p, k, both=False):
    piece(name).append(('sub', p, k, 'void', REGION[0]))
    if both: piece(name).append(('sub', mirror(p), k, 'void', side_swap(REGION[0])))
def side_swap(r): return r[:-1] + {'L': 'R', 'R': 'L'}[r[-1]] if r[-1:] in ('L', 'R') else r

B = 'body'
# -- the trunk: a great wedge, the chest broad and deep, the traps a mountain his head sits low in, the waist drawn in
REGION[0] = 'trunk'
add(B, ellipsoid((0, .97, -.012), (.152, .092, .112)), .03)                                    # (pelvis)
add(B, ellipsoid((0, 1.085, -.004), (.148, .1, .112)), .05)                                   # (waist)
add(B, ellipsoid((0, 1.17, .036), (.122, .092, .082)), .04)                                   # (belly)
add(B, ellipsoid((0, 1.31, -.008), (.19, .17, .14)), .06)                                 # (ribs)
add(B, ellipsoid((0, 1.435, -.026), (.27, .09, .132)), .05)                                  # (the yoke of the shoulders)
add(B, ellipsoid((.102, 1.378, .082), (.118, .082, .066), RZ(-14) @ RX(-10)), .03, both=True)  # (pectorals: slabs)
add(B, ellipsoid((.072, 1.333, .098), (.07, .03, .036), RZ(-8)), .02, both=True)               # (their lower edge, heavy)
add(B, ellipsoid((.14, 1.32, -.048), (.072, .16, .082), RZ(-22)), .05, both=True)            # (lats: the flare of the V)
add(B, ellipsoid((.1, 1.53, -.03), (.15, .08, .092), RZ(-27)), .045, both=True)              # (traps, rising to his ears)
add(B, ellipsoid((.055, 1.575, -.04), (.075, .065, .068), RZ(-20)), .04, both=True)
add(B, ellipsoid((.105, 1.35, -.105), (.07, .13, .04), RZ(-10)), .03, both=True)              # (the back's slabs)
add(B, ellipsoid((.04, 1.15, -.084), (.036, .14, .034)), .035, both=True)                     # (the ropes either side of his spine)
for i, y in enumerate((1.11, 1.168, 1.226)):                                                   # (the belly's plates)
    add(B, ellipsoid((.037, y, .09 - .004 * i), (.034, .027, .024), RZ(-4)), .026, both=True)
add(B, ellipsoid((.112, 1.07, .02), (.066, .078, .072)), .03, both=True)                      # (obliques)
add(B, ellipsoid((.082, .955, -.064), (.088, .084, .074)), .03, both=True)                    # (glutes)
REGION[0] = 'neck'
add(B, rcone((0, 1.46, -.016), (0, 1.62, .006), .088, .066), .035)                            # (a bull's neck)
add(B, rcone((.04, 1.48, .045), (.03, 1.6, .03), .026, .02), .02, both=True)                  # (its cords)
# -- arms, out to his sides: great caps of shoulder, upper arms like a thigh, forearms heavier toward the wrist
for S, k in (('L', 1), ('R', -1)):
    m = (lambda p: p) if k > 0 else mirror
    REGION[0] = 'shoulder' + S
    add(B, m(ellipsoid((.235, 1.47, -.006), (.135, .118, .122))), .045)                       # (deltoid)
    add(B, m(ellipsoid((.255, 1.475, .05), (.088, .076, .064), RZ(-10))), .03)                # (its front head)
    add(B, m(ellipsoid((.25, 1.475, -.062), (.088, .076, .06), RZ(-10))), .03)                # (its back head)
    REGION[0] = 'arm' + S
    add(B, m(rcone((.2, 1.445, -.005), (.455, 1.445, -.006), .084, .062)), .03)
    add(B, m(ellipsoid((.335, 1.442, .03), (.118, .072, .068))), .025)                        # (biceps)
    add(B, m(ellipsoid((.31, 1.458, -.036), (.13, .072, .068))), .025)                        # (triceps)
    add(B, m(ellipsoid((.275, 1.47, -.05), (.07, .05, .05))), .02)
    REGION[0] = 'elbow' + S
    add(B, m(sphere((.458, 1.447, -.016), .06)), .025)
    REGION[0] = 'fore' + S
    add(B, m(rcone((.455, 1.445, -.006), (.705, 1.443, 0), .068, .05)), .025)
    add(B, m(ellipsoid((.545, 1.462, .012), (.115, .074, .074), RZ(-3))), .035)               # (forearm: brachioradialis)
    add(B, m(ellipsoid((.56, 1.43, -.03), (.11, .06, .058))), .03)                            # (its flexors)
    add(B, m(ellipsoid((.7, 1.443, .0), (.03, .047, .058))), .02)                             # (wrist)
    REGION[0] = 'hand' + S
    add(B, m(rbox((.763, 1.441, .0), (.04, .012, .04), .032, RY(-3))), .03)                  # (the back of his fist, broad, rounded)
    add(B, m(ellipsoid((.8, 1.448, .0), (.022, .03, .056))), .02)                             # (the ridge of his knuckles)
    add(B, m(ellipsoid((.742, 1.428, .034), (.046, .03, .032))), .02)                         # (the thumb's root)
    # (a few shards of shadow along the back of the forearm and off the shoulder: the card's outline is ragged)
    REGION[0] = 'fore' + S
    for i, (x, h) in enumerate(((.52, .05), (.6, .04))):
        s = np.linspace(0, 1, 9, dtype=F); pts = arc((x, 1.5, -.035), (-.5, 1, -.5), (-1, .4, -.6), h, 9, 1.4)
        add(B, m(sweep(pts, .02 * (1 - s) ** 1.1 + .0005, .008 * (1 - s) ** .7 + .0005, (0, 0, 1))), .008)
    REGION[0] = 'shoulder' + S
    for base, d0, d1, Ln, w in (((.21, 1.56, -.04), (-.1, 1, -.3), (-.35, 1, -.6), .075, .024), ((.27, 1.55, -.02), (.2, 1, -.2), (-.1, 1, -.6), .06, .02)):
        pts = arc(base, d0, d1, Ln, 10, 1.2); s = np.linspace(0, 1, 10, dtype=F)
        add(B, m(sweep(pts, w * (1 - s) ** .9 + .0006, w * .45 * (1 - s) ** .8 + .0005, (0, 0, 1))), .012)

# -- legs: heavy thighs, the shins narrowing, the feet drawn out to ragged points
for S, k in (('L', 1), ('R', -1)):
    m = (lambda p: p) if k > 0 else mirror
    REGION[0] = 'thigh' + S
    add(B, m(rcone((.098, .94, 0), (.09, .52, .01), .092, .06)), .035)
    add(B, m(ellipsoid((.105, .77, .038), (.074, .18, .068), RZ(3))), .03)                    # (quadriceps)
    add(B, m(ellipsoid((.148, .8, 0), (.052, .155, .066))), .025)                             # (their outer head)
    add(B, m(ellipsoid((.08, .62, .045), (.05, .07, .045))), .02)                             # (the teardrop over the knee)
    add(B, m(ellipsoid((.095, .76, -.042), (.064, .16, .058))), .03)                          # (hamstrings)
    add(B, m(ellipsoid((.058, .86, 0), (.048, .1, .062))), .022)                              # (adductors)
    REGION[0] = 'knee' + S
    add(B, m(sphere((.09, .505, .016), .056)), .022)
    REGION[0] = 'shin' + S
    add(B, m(rcone((.09, .5, .01), (.09, .1, -.012), .054, .03)), .025)
    add(B, m(ellipsoid((.094, .375, -.036), (.062, .125, .056))), .03)                        # (calf)
    add(B, m(ellipsoid((.072, .36, -.026), (.045, .1, .046))), .02)
    # (ragged shards down the outside of the shin and behind it, as if the shadow were torn there)
    for i, (y, h) in enumerate(((.24, .055), (.15, .05))):
        s = np.linspace(0, 1, 9, dtype=F); pts = arc((.128 - .006 * i, y, -.035), (.7, -.4, -.6), (.3, -.9, -.4), h, 9)
        add(B, m(sweep(pts, .02 * (1 - s) ** 1.1 + .0005, .006 * (1 - s) ** .7 + .0005, (.65, 0, .75))), .008)
    REGION[0] = 'foot' + S
    # (no foot as a man has one: the leg goes on, narrowing, forward and down to a point, a spur behind, two jags beside)
    s = np.linspace(0, 1, 14, dtype=F); pts = bez((.09, .1, -.01), (.09, .035, .07), (.09, .012, .215), 14)
    add(B, m(sweep(pts, .04 * (1 - s) ** .75 + .0008, .03 * (1 - s) ** .8 + .0008, (0, 1, 0))), .02)
    s = np.linspace(0, 1, 9, dtype=F)
    add(B, m(sweep(arc((.09, .07, -.04), (0, -.4, -1), (0, -1, -.5), .075, 9), .018 * (1 - s) + .0005, .012 * (1 - s) + .0005, (1, 0, 0))), .01)
    for x, z, a in ((.122, .06, .7), (.058, .07, -.6)):
        add(B, m(sweep(arc((x, .05, z), (a, -.3, .7), (a * .6, -.6, 1), .07, 9), .014 * (1 - s) + .0005, .007 * (1 - s) + .0005, (0, 1, 0))), .01)

# -- his head: small for the rest of him, sunk between his traps; a heavy brow over two sockets of white fire, a jaw like
# a block; and from its crown, flames of shadow rising high
REGION[0] = 'head'
add(B, ellipsoid((0, 1.66, -.004), (.074, .084, .086)), .035)                                 # (skull)
add(B, ellipsoid((0, 1.612, .036), (.066, .048, .06)), .03)                                   # (jaw)
add(B, ellipsoid((0, 1.592, .062), (.042, .03, .028)), .03)                                  # (chin, heavy)
add(B, ellipsoid((0, 1.69, .066), (.07, .02, .03), RX(-8)), .02)                              # (brow, a shelf)
add(B, ellipsoid((.05, 1.646, .056), (.028, .022, .03)), .015, both=True)                      # (cheekbones)
sub(B, ellipsoid((.032, 1.667, .088), (.024, .014, .026), RZ(16) @ RY(16)), .008, both=True)   # (sockets, deep, slanting)
REGION[0] = 'eye'
add(B, ellipsoid((.032, 1.666, .075), (.016, .011, .012), RZ(16) @ RY(16)), .003, 'eye', both=True)
def flame(base, ctrl, tip, w0, t0, n=24, jags=4, jag=.4, wave=.0, thin=(0, 0, 1), phase=0.):
    pts = bez(base, ctrl, tip, n); s = np.linspace(0, 1, n, dtype=F)
    T = np.gradient(pts, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); side = np.cross(T, unit(thin)); side /= np.linalg.norm(side, axis=1, keepdims=True)
    pts = pts + side * (wave * np.sin(math.pi * (1.6 * s + phase)) * s)[:, None]
    saw = (s * jags + phase) % 1; barb = jag * np.clip(saw * 1.25, 0, 1) ** 2 * (saw < .8) * smoothstep(.08, .25, s)
    wl = w0 * (1 - s) ** .8 * (1 + barb) + .0006; wr = w0 * (1 - s) ** .8 * (1 + .5 * barb * (((s * jags * 1.3 + .4) % 1) < .6)) + .0006
    return sweep(pts, wl, t0 * (1 - s) ** .7 + .0006, thin, rwr=wr)
REGION[0] = 'crown'
CROWN = [   # base, control, tip, width, thickness, jags, wave, thin, phase: one great plume, up and a little back, and its flames
    ((0, 1.7, -.015), (.015, 1.97, -.03), (-.03, 2.3, -.11), .095, .06, 6, .04, (0, 0, 1), .1),
    ((.03, 1.72, .01), (.075, 1.9, .0), (.07, 2.12, -.06), .055, .036, 5, .03, (.4, 0, .9), .3),
    ((-.035, 1.72, .005), (-.085, 1.87, -.01), (-.12, 2.06, -.09), .05, .034, 4, .025, (-.4, 0, .9), .65),
    ((.05, 1.69, -.035), (.11, 1.8, -.05), (.15, 1.95, -.12), .04, .026, 3, .018, (.7, 0, .7), .5),
    ((-.05, 1.69, -.035), (-.11, 1.81, -.06), (-.165, 1.92, -.12), .038, .025, 3, .018, (-.7, 0, .7), .9),
    ((.0, 1.69, -.06), (.03, 1.85, -.11), (.015, 2.05, -.17), .055, .034, 4, .025, (0, 0, 1), .55),
    ((.02, 1.71, .04), (.03, 1.79, .055), (.045, 1.87, .025), .032, .02, 3, .012, (.2, 0, 1), .2),
    ((-.022, 1.71, .04), (-.035, 1.78, .055), (-.06, 1.85, .025), .03, .02, 3, .012, (-.2, 0, 1), .7),
]
for base, ctrl, tip, w, t, j, wv, th, ph in CROWN: add(B, flame(base, ctrl, tip, w, t, jags=j, wave=wv, thin=th, phase=ph), .03, 'crown')

# -- his fingers, each its own piece, thick as a big man's, blunt
FING = {'Index': (.032, .036), 'Middle': (.01, .011), 'Ring': (-.012, -.014), 'Pinky': (-.032, -.038)}   # z at the knuckle, at the tip
for S, k in (('Left', 1), ('Right', -1)):
    for f, (z0, z1) in FING.items():
        REGION[0] = f'finger{f}{S[0]}'
        J = [REST[f'{S}Hand{f}{i}'] * V(k, 1, 1) for i in range(1, 5)]; J = [V(j[0], j[1], z0 + (z1 - z0) * (j[0] - J[0][0]) / (J[3][0] - J[0][0] + 1e-9)) for j in J]
        knuck = J[0] - V(.026, -.002, 0); pts = [knuck] + J; sc = .82 if f == 'Pinky' else 1.0; r = [x * sc for x in (.0175, .019, .018, .0168, .015)]
        p = piece(f'{f}{S[0]}')
        p.append(('add', tube(pts, r), 0, 'flesh', REGION[0]))
        for j_, rr in zip(J[:3], (.0198, .0186, .0172)): p.append(('add', sphere(j_ + V(0, .003, 0), rr * sc), .006, 'flesh', REGION[0]))   # (knuckles)
        if k < 0:
            for i, it in enumerate(p): p[i] = (it[0], mirror(it[1]), it[2], it[3], it[4])
    REGION[0] = f'thumb{S[0]}'
    T_ = [REST[f'{S}HandThumb{i}'] * V(k, 1, 1) for i in range(1, 5)]; pts = [T_[0] - V(.014, .0, -.012)] + T_
    p = piece(f'Thumb{S[0]}'); p.append(('add', tube(pts, [.023, .022, .0205, .0185, .016]), 0, 'flesh', REGION[0]))
    p.append(('add', sphere(T_[1] + V(0, .002, 0), .021), .006, 'flesh', REGION[0]))
    if k < 0:
        for i, it in enumerate(p): p[i] = (it[0], mirror(it[1]), it[2], it[3], it[4])

# ---------------------------------------------------------------- reading it
def evaluate(name, P, pad=.03, stuffs=False, regions=False):
    """the distance to a piece at points P (n, 3); with stuffs (or regions), also the nearest of each (dicts)"""
    P = np.asarray(P, F); lo, hi = P.min(0) - pad, P.max(0) + pad; d = np.full(len(P), 1.0, F); per, reg = {}, {}
    for op, p, k, st, rg in PIECES[name]:
        if np.any(p.lo - k > hi) or np.any(p.hi + k < lo): continue
        x = p(P).astype(F)
        if op == 'add':
            d = smin(d, x, k)
            if stuffs: per[st] = np.minimum(per.get(st, 9.0), x)
            if regions: reg[rg] = np.minimum(reg.get(rg, 9.0), x)
        else:
            d = smax(d, -x, k)
            if stuffs: per['void'] = np.minimum(per.get('void', 9.0), x)
    out = (d,) + ((per,) if stuffs else ()) + ((reg,) if regions else ())
    return out if len(out) > 1 else d

def bounds(name):
    lo = np.min([it[1].lo for it in PIECES[name] if it[0] == 'add'], 0); hi = np.max([it[1].hi for it in PIECES[name] if it[0] == 'add'], 0)
    return lo, hi

# ---------------------------------------------------------------- what the fine surface has: magma cracks, crust, char
# (the great rifts: one across his chest from his left shoulder down to his right hip, as the card has it, and the long
# fissures down his arms and legs, along their fronts)
RIFTS = [np.array([(.2, 1.47, .06), (.15, 1.43, .09), (.11, 1.4, .11), (.075, 1.36, .13), (.045, 1.32, .126), (.015, 1.27, .116), (-.02, 1.225, .112),
                   (-.045, 1.18, .114), (-.07, 1.13, .104), (-.095, 1.08, .09), (-.12, 1.035, .07)], F)]
for k in (1, -1):
    RIFTS.append(np.array([(.27 * k, 1.5, .03), (.34 * k, 1.495, .045), (.42 * k, 1.485, .04), (.5 * k, 1.5, .03), (.58 * k, 1.495, .045), (.66 * k, 1.48, .035)], F))
    RIFTS.append(np.array([(.13 * k, .9, .08), (.125 * k, .8, .102), (.115 * k, .7, .1), (.1 * k, .6, .08), (.095 * k, .48, .06), (.09 * k, .38, .05), (.092 * k, .25, .04), (.09 * k, .15, .03)], F))
def heat_of(P):
    """how much fire is near the skin here (0..1): his chest and belly most, his arms, the fronts of his legs"""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; ax = np.abs(x)
    h = .1 + .55 * fbm(P * 5.5, 11, 2)
    h += .5 * np.exp(-((y - 1.3) / .15) ** 2) * (z > -.03) * (ax < .25)             # (chest and belly)
    h += .42 * np.exp(-((ax - .58) / .13) ** 2) * (y > 1.3)                          # (forearms)
    h += .44 * np.exp(-((ax - .33) / .1) ** 2) * (y > 1.3)                           # (upper arms)
    h += (.3 * np.exp(-((y - .75) / .16) ** 2) + .25 * np.exp(-((y - .3) / .14) ** 2)) * (y < 1.0) * (z > -.04)   # (thighs, shins: their fronts)
    h -= .3 * (z < -.07) * (y > .95) * (ax < .22)                                    # (his back is cooler)
    h -= .7 * (y > 1.6)                                                              # (his head has only its eyes; his crown is shadow)
    h -= .5 * (ax > .79) * (y > 1.3)                                                 # (his fists are black)
    rd = np.min([polyline_dist(P, Rf)[0] for Rf in RIFTS], 0); h += .6 * np.exp(-(rd / .05) ** 2)
    return np.clip(h, 0, 1)

def crack_field(P):
    """the cracks: how far each point is inside one (m, < 0: in it), how hot that crack is (0..1), the crust's swell, the heat"""
    Pw = warp(warp(P, 9, .012, 2), 22, .006, 3); h = heat_of(P)
    b1, c1 = voronoi(Pw, .055, 21); b2, c2 = voronoi(warp(P, 40, .003, 5), .022, 33)
    big = (c1 % 7 > 1) * 1.0                                                          # (not every wall between the big plates is open)
    o1 = smoothstep(.42, .8, h) * big * smoothstep(-.2, .2, vnoise(Pw * 24, 45) + .5 * (h - .6));   # (walls open in broken runs, not whole cells)
    w1 = .0046 * o1 * (0.5 + 0.65 * np.abs(vnoise(P * 14, 41))) - .005 * (1 - o1)   # (a shut wall: far from open)
    near = np.exp(-np.maximum(b1 - w1, 0) / .012)
    o2 = smoothstep(.55, .95, h) * near; w2 = .0019 * o2 * (.5 + .5 * vnoise(P * 30, 43)) - .005 * (1 - o2)
    g = np.minimum(b1 - w1, b2 - w2); hot = np.where(b1 - w1 < b2 - w2, .65 + .35 * h, .35 + .35 * h)
    for i, Rf in enumerate(RIFTS):
        rd, rt = polyline_dist(warp(P, 60, .005, 7 + i), Rf); wr = (.0085 if i == 0 else .0055) * np.maximum(np.sin(np.pi * np.clip(rt, 0, 1)), 0) ** .6 + .0008
        wr = wr * (.55 + .45 * smoothstep(-.4, .4, vnoise(P * 18, 70 + i)))
        gr = rd - wr; hot = np.where(gr < g, 1.0, hot); g = np.minimum(g, gr)
    swell = smoothstep(0, .02, b1) * smoothstep(.2, .6, h)
    return g, hot, swell, h

def detail(P, d, flesh):
    """the fine surface at points P (near it): d its distance; flesh how much each point is of his skin (not his crown or eyes)"""
    g, hot, swell, h = crack_field(P)
    out = d - .0024 * swell * flesh                                                   # (the crust between cracks swells)
    out = out + .0009 * fbm(P * 160, 51, 2) * flesh + .0004 * fbm(P * 420, 53, 1)      # (char)
    carve = np.maximum(g, -(d + .0045 * flesh))                                        # (cut in, as deep as the crack is wide, no deeper)
    out = smax(out, -carve * (flesh > .5) - (flesh <= .5) * 9, .0009)
    return out

if __name__ == '__main__':
    tot = {n: len(v) for n, v in PIECES.items()}; print(len(PIECES), 'pieces', tot)
    for n in ('body', 'IndexL', 'ThumbR'): print(n, bounds(n))
