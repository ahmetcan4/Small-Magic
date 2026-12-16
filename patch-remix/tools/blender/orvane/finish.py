"""finish.py: the last pass over the packed model, on the PC (no Blender): what the low model got wrong is taken off and
built again as clean plates, each with its own piece of the maps, and the shadows are traced again.
  python finish.py <out dir>      low/packed.glb + low/packed_*.webp -> <out>/orvane_model.glb, _alb, _nrm, _fis .webp
Units: the file's own (he is 2.74 to the top of the helmet), y up, +z the way he faces."""
import sys, os, numpy as np, trimesh, glb
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
OUT = sys.argv[1]; HS = float(sys.argv[2]) if len(sys.argv) > 2 else .09; os.makedirs(OUT, exist_ok=True); S = 2048; rad = np.radians; rng = np.random.RandomState(5)
doc, ps = glb.parts('low/packed.glb'); JN = ps[0].joints; D = {(p.name, p.mat): p for p in ps}; part = lambda n, m='obsidian': D[(n, m)]
old = {k: (p.P.copy(), p.J.copy(), p.W.copy()) for k, p in D.items()}
alb, nrm, fis = (np.asarray(Image.open(f'low/packed_{k}.webp').convert('RGB')).astype(np.float32) / 255 for k in ('alb', 'nrm', 'fis')); alb, nrm, fis = alb.copy(), nrm.copy(), fis.copy()
def comps(p):
    v, inv = np.unique(p.P.round(5), axis=0, return_inverse=True); inv = inv.ravel(); t = inv[p.I]; e = np.concatenate([t[:, :2], t[:, 1:]])
    n, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v),) * 2), directed=False); return n, l[inv]
def keep(p, tri):
    """Only these triangles, and the points they use."""
    p.I = p.I[tri]; u, i = np.unique(p.I, return_inverse=True); p.I = i.reshape(-1, 3)
    for k in ('P', 'N', 'UV', 'C', 'J', 'W'): setattr(p, k, getattr(p, k)[u])
    if p.ch is not None: p.ch = p.ch[u]
    p.morph = [m[u] for m in p.morph]
ip = lambda x, xs, ys: np.interp(x, xs, ys)
def sm(x, xs, ys):
    """Through the points, smoothly."""
    from scipy.interpolate import PchipInterpolator
    o = np.argsort(xs); return PchipInterpolator(np.array(xs)[o], np.array(ys)[o], extrapolate=True)(np.clip(x, min(xs), max(xs)))
peak = lambda x, w: np.exp(-(x / w) ** 2)
tent = lambda x, w: np.sqrt(np.maximum(1 - np.abs(x) / w, 0) ** 2 + 1e-4)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ------------------------------------------------------------------ plates
plates = []
def plate(to, F, nu, nv, weights, detail=None, thick=.007, edges='lrtb', us=None, vs=None, mirror=None, mat='obsidian', dens=1.0, sym=True, out=None, share=None):
    """F(u, v) -> points, u and v 0..1. `edges`: which sides get a thickness (l: u=0, r: u=1, t: v=0, b: v=1)."""
    plates.append(dict(to=to, F=F, u=np.linspace(0, 1, nu + 1) if us is None else np.array(us), v=np.linspace(0, 1, nv + 1) if vs is None else np.array(vs), w=weights, detail=detail, thick=thick, edges=edges, mirror=mirror, mat=mat, dens=dens, sym=sym, out=out, share=share, lead=next((q for q in plates if share and q['share'] == share), None)))
def frame(F, u, v, e=2e-3):
    u0, u1, v0, v1 = np.clip(u - e, 0, 1), np.clip(u + e, 0, 1), np.clip(v - e, 0, 1), np.clip(v + e, 0, 1)
    du = (F(u1, v) - F(u0, v)) / (u1 - u0)[..., None]; dv = (F(u, v1) - F(u, v0)) / (v1 - v0)[..., None]; n = np.cross(du, dv); l = np.linalg.norm(n, axis=-1, keepdims=True)
    return du, dv, n / np.maximum(l, 1e-9)
def bones(*a):
    """bones('Head', 1) or a function of the point -> {bone: weight}"""
    d = dict(zip(a[::2], a[1::2])); return lambda P: {k: np.full(len(P), v, float) for k, v in d.items()}
def ramp(names, axis, stops, vals):
    return lambda P: {n: np.interp(P[:, axis], stops, [row[i] for row in vals]) for i, n in enumerate(names)}
def like(key):
    """The weights of the part that stood there before."""
    P0, J0, W0 = old[key]; t = cKDTree(P0)
    def f(P):
        d, i = t.query(P, k=6); w = 1 / (d + 1e-3); w /= w.sum(1, keepdims=True); m = np.zeros((len(P), len(JN)))
        for k in range(6):
            for q in range(4): np.add.at(m, (np.arange(len(P)), J0[i[:, k], q].astype(int)), w[:, k] * W0[i[:, k], q])
        return {JN[b]: m[:, b] for b in np.where(m.max(0) > 1e-3)[0]}
    return f
# raised rims, flutes: heights in units, over u, v and the plate's own size
def rim(u, v, su, sv, w=.010, h=.0030, sides='lrtb'):
    d = np.full(u.shape, 9.)
    if 'l' in sides: d = np.minimum(d, u * su)
    if 'r' in sides: d = np.minimum(d, (1 - u) * su)
    if 't' in sides: d = np.minimum(d, v * sv)
    if 'b' in sides: d = np.minimum(d, (1 - v) * sv)
    return h * (1 - smooth(w * .75, w, d)) - .0030 * (1 - smooth(0, w * .3, d)) ** 2 - .0012 * peak(d - w * 1.25, w * .2)

# ---- helmet: a clean skull, a lobster tail of plates over the nape
YE = [2.752, 2.742, 2.72, 2.68, 2.64, 2.60, 2.56, 2.52, 2.48, 2.44, 2.40, 2.34, 2.28, 2.22]
XE = [.002, .048, .099, .129, .143, .150, .153, .152, .149, .145, .141, .139, .142, .150]
ZE = [-.050, -.050, -.044, -.024, -.006, .010, .016, .024, .038, .056, .070, .066, .040, .016]
ZB = [-.055, -.090, -.130, -.165, -.186, -.197, -.199, -.192, -.178, -.160, -.146, -.140, -.150, -.178]
def skull_at(y, a, lift=0.):
    x, z, b = sm(y, YE, XE) + lift, sm(y, YE, ZE), sm(y, YE, ZB) - lift; s = np.sin(a); c = np.cos(a); r = .013 * tent(a - np.pi / 2, .42) * smooth(2.750, 2.70, y)
    return x * np.sign(c) * np.abs(c) ** .92, z + (b - z) * s ** .92 - r
def skull(u, v):
    a = rad(2) + u * rad(176); y = 2.752 - .252 * v ** 1.25; X, Z = skull_at(y, a); return np.stack([X, y - .052 * np.sin(a) ** 2 * v - .0, Z], -1)
def d_skull(u, v, su, sv):
    a = u - .5; h = rim(u, v, su, sv, .012, .0035, 'lrb');
    for k in (.17, .31): h = h - .0022 * peak(np.abs(a) - k * (.35 + .65 * v), .010) * smooth(.12, .3, v)     # two cut lines sweeping back each side
    return h + .0030 * tent(a, .022) * smooth(.04, .15, v)
plate('Casque', skull, 18, 9, bones('Head', 1), d_skull, vs=np.linspace(0, 1, 10) ** .9, edges='lrb')
def lame(k):
    y0, y1 = [(2.510, 2.440), (2.460, 2.385), (2.405, 2.325), (2.345, 2.255)][k]
    def F(u, v):
        a = rad(3 + 2 * k) + u * rad(174 - 4 * k); y = y0 + (y1 - y0) * v; s = np.sin(a); X, Z = skull_at(y, a, -.009 + .015 * v)
        return np.stack([X, y - .050 * s ** 2 - .016 * tent(a - np.pi / 2, .5) * v, Z], -1)
    return F
for k in range(4):
    h = [1, .85, .5, .15][k]; up = [0, 0, .1, .35][k]
    plate('Casque', lame(k), 14, 2, bones('Head', h, 'Neck', 1 - h - up, 'Upper', up), lambda u, v, su, sv: rim(u, v, su, sv, .009, .0032, 'lrb'), edges='lrb')
# the neck: a ribbed sleeve from inside his collar up into the helmet
def neck(u, v):
    a = -u * 2 * np.pi; y = 2.262 + .235 * v; rx = sm(v, [0, .3, 1], [.142, .128, .122]); rz = sm(v, [0, .3, 1], [.122, .112, .100]); X, Z = rx * np.sin(a), rz * np.cos(a); t = np.abs(np.abs(a + np.pi) - rad(140))
    return np.stack([X, y, Z - .010 + .018 * v + .005 * peak(t, .22) * np.cos(a)], -1)
def d_neck(u, v, su, sv):
    x = (v * 9 - .55 * np.abs(np.cos(u * 2 * np.pi)) ** 2) % 1; return .0042 * np.sin(np.pi * x) ** .6
plate('Body', neck, 18, 5, ramp(('Upper', 'Neck', 'Head'), 1, [2.26, 2.32, 2.40, 2.48], [(.45, .55, 0), (0, 1, 0), (0, .45, .55), (0, 0, 1)]), d_neck, edges='', mat='skin', sym=False)

# ---- shins, knees and feet (left; the right is its mirror and shares its maps)
CX = lambda y: sm(y, [.12, .4, .7, .9], [.176, .181, .170, .160]); CZ = lambda y: sm(y, [.12, .3, .5, .7, .9], [-.026, -.030, -.028, -.005, .018])
HW = ([.10, .17, .26, .36, .46, .55, .64, .72], [.076, .064, .063, .073, .088, .093, .087, .090]); HF = ([.10, .17, .26, .36, .46, .55, .64, .72], [.098, .082, .078, .083, .092, .100, .110, .132]); HB = ([.15, .2, .28, .38, .48, .58, .66, .72], [.078, .074, .078, .104, .122, .118, .098, .092])
def leg_at(y, th, lift=0., keel=.016, kw=.55):
    s, c = np.sin(th), np.cos(th); a = sm(y, *HW); f = sm(y, *HF); b = sm(y, *HB); d = np.where(c > 0, f, b); e = 2.25
    r = (np.abs(s / a) ** e + np.abs(c / d) ** e) ** (-1 / e) + lift + keel * tent(th, kw)
    return np.stack([CX(y) + r * s, y, CZ(y) + r * c], -1)
W_shin = like(('GreaveL', 'obsidian')); SH = bones('LLeg', 1)
def shin_low(u, v):
    t = (u - .5) * rad(228); y0 = .575; y1 = .172 - .060 * peak(t, .55) + .015 * np.abs(t) / 2; y = y0 + (y1 - y0) * v; return leg_at(y, t, .001 + .010 * smooth(.80, 1, v), .015)
def flutes(u, v, su, sv, n=3, spread=.30, w=.012, h=.0026, a=.06, b=.94, top=False):
    """Cut lines fanning from one end, beside the keel."""
    z = np.zeros(u.shape); q = (1 - v) if top else v
    for k in range(1, n + 1): z = z - h * peak(np.abs(u - .5) - k * spread / n * (.30 + .70 * q), w) * smooth(a, a + .12, v) * smooth(b, b - .12, v)
    return z
plate('GreaveL', shin_low, 12, 5, SH, lambda u, v, su, sv: rim(u, v, su, sv, .011, .0035, 'lrb') + .003 * tent(u - .5, .02) + flutes(u, v, su, sv, 2, .26, .010, .0024, .25, .9), edges='lrb', mirror='R')
def shield(u, v):
    t = (u - .5) * rad(196); q = np.abs(t) / rad(98); y0 = .648 + .052 * peak(t, .45) + .012 * q ** 2; y1 = .345 + .175 * q ** .8; y = y0 + (y1 - y0) * v; return leg_at(y, t, .009 + .011 * smooth(.16, 0, v), .019, .45)
plate('GreaveL', shield, 14, 6, SH, lambda u, v, su, sv: rim(u, v, su, sv, .012, .0042) + .0035 * tent(u - .5, .018) + flutes(u, v, su, sv, 3, .34, .010, .0028, .10, .80, True), mirror='R', dens=1.15)
def calf(u, v):
    t = np.pi + (u - .5) * rad(168); q = np.abs(u - .5) * 2; y0 = .655 - .050 * (1 - q ** 2); y1 = .175 + .055 * (1 - q ** 2); y = y0 + (y1 - y0) * v; return leg_at(y, t, -.003 + .006 * smooth(.88, 1, v), 0)
def d_calf(u, v, su, sv): return rim(u, v, su, sv, .010, .0032, 'tb') - .0026 * peak(u - .5, .012) - .0022 * (peak(v - .40 - .18 * np.abs(u - .5), .012) + peak(v - .70 - .18 * np.abs(u - .5), .012))
plate('GreaveL', calf, 10, 6, SH, d_calf, edges='tb', mirror='R')
KN = ramp(('LLeg', 'LUpLeg'), 1, [.64, .74, .88], [(.85, .15), (.62, .38), (.30, .70)])
def cop(u, v, grow=1., lift=0., yc=.752, h=.112, pt=1.):
    t = (u - .5) * rad(210); q = np.abs(t) / rad(105); hh = h * ((1 - q) ** .75 * .80 + .20); p = (v - .5) * 2; y = yc + hh * p * 1. + .020 * q; dome = np.sqrt(np.maximum(1 - (p * .93) ** 2, 0))
    s, c = np.sin(t), np.cos(t); R = .060 + .040 * dome + lift; X = CX(yc) - .002 + (R * 1.10) * s * (1 + .10 * q ** 3); Z = .012 + (R * 1.24 + .020 * tent(t, .5) * dome ** .5 + .010 * tent(p, .35) * tent(t, 1.2)) * c
    return np.stack([X, y, Z], -1)
plate('GreaveL', cop, 14, 8, KN, lambda u, v, su, sv: rim(u, v, su, sv, .010, .0040) + .0035 * tent(u - .5, .016) + flutes(u, np.abs(v - .5) * 2, su, sv, 3, .36, .012, .0030, .16, .88), mirror='R', dens=1.2)
def cop2(yc, h, lift, zadd):
    def F(u, v):
        t = (u - .5) * rad(170); q = np.abs(u - .5) * 2; y = yc + h * (v - .5) * -2 * (1 - .45 * q ** 2) - .012 * q; R = .088 + lift; return np.stack([CX(yc) + R * 1.0 * np.sin(t), y, .008 + zadd + (R * 1.10 + .012 * tent(t, .5)) * np.cos(t)], -1)
    return F
plate('GreaveL', cop2(.842, .030, 0, .012), 10, 2, ramp(('LLeg', 'LUpLeg'), 1, [.8, .88], [(.4, .6), (.15, .85)]), lambda u, v, su, sv: rim(u, v, su, sv, .008, .003, 'tb'), edges='t', mirror='R')
# an outer wing to the knee: swept back
def kwing(u, v):
    up = (v - .5) * 2; l = np.sqrt(np.maximum(1 - (up * .9) ** 2, 0)); w = .058 * (1 - u ** 1.6) + .002; y = .748 + w * up + .085 * u ** 1.5
    return np.stack([CX(.75) + .094 + .026 * l * (1 - u) ** .7 + .010 * np.sin(u * np.pi), y, .062 - .200 * u], -1)
plate('GreaveL', kwing, 6, 6, KN, lambda u, v, su, sv: rim(u, v, su, sv, .008, .0035) - .0024 * (peak(v - .33, .02) + peak(v - .67, .02)), mirror='R', dens=1.1, sym=False)
# the foot
FW = ([-.12, -.05, .03, .10, .18, .25, .31, .36, .41], [.046, .060, .064, .070, .078, .075, .058, .034, .004]); FH = ([-.12, -.05, .03, .08, .14, .20, .27, .33, .38, .41], [.150, .172, .172, .150, .126, .104, .078, .054, .030, .009])
FX = lambda z: .177 + .004 * np.sin(np.clip((z + .1) / .5, 0, 1) * np.pi); FT = like(('SabatonL', 'obsidian'))
def foot_at(z, t, lift=0.):
    w, h = sm(z, *FW) + lift, sm(z, *FH) + lift; s, c = np.sin(t), np.cos(t); e = 2.4; r = (np.abs(s) ** e + np.abs(c) ** e) ** (-1 / e); k = .014 * tent(t, .6) * smooth(.02, .10, z)
    return np.stack([FX(z) + w * r * s, .006 + (h + k - .006) * np.maximum(r * c, 0), z], -1)
LZ = [(.385, .300), (.318, .238), (.256, .180), (.198, .124), (.142, .066), (.084, -.030)]
for k, (z1, z0) in enumerate(LZ):
    def F(u, v, z0=z0, z1=z1, k=k):
        t = (u - .5) * np.pi; c = np.cos(t); z = z0 + (z1 - z0) * v + (.030 if k else .026) * tent(t, .9) * (.35 + .65 * v) * c - .012 * (1 - c) ; return foot_at(z, t, .001 + .0095 * v ** 1.5 * (1 if k else 0) + (.004 if k else 0))
    plate('SabatonL', F, 12, 2 if k else 4, FT, lambda u, v, su, sv: rim(u, v, su, sv, .008, .0032, 'b') + .003 * tent(u - .5, .02), edges='b', mirror='R', dens=1.0 if k else 1.1)
def heel(u, v):
    t = rad(80) + u * rad(200); s, c = np.sin(t), np.cos(t); y = .008 + .170 * v - .020 * v * np.cos((u - .5) * np.pi); w = sm(v, [0, .35, .7, 1], [.066, .066, .060, .066]); b = sm(v, [0, .3, .7, 1], [.088, .094, .078, .084]); return np.stack([.177 + w * s * 1.02, y, -.020 + np.where(c > 0, .10, b) * c + .020 * smooth(0, .12, np.minimum(u, 1 - u)) * 0], -1)
plate('SabatonL', heel, 12, 4, bones('LFoot', 1), lambda u, v, su, sv: rim(u, v, su, sv, .009, .0032, 'lrb') - .002 * peak(v - .45 - .1 * np.abs(u - .5), .02), edges='b', mirror='R')
def instep(u, v):
    t = (u - .5) * rad(230); y = .205 - .085 * v - .020 * tent(t, .8) * v; R = sm(v, [0, .5, 1], [.058, .064, .078]); return np.stack([.177 + R * 1.02 * np.sin(t), y, -.022 + (R * 1.18 + .012 * tent(t, .5) * v + .030 * v * np.cos(t)) * np.cos(t)], -1)
plate('SabatonL', instep, 10, 3, ramp(('LLeg', 'LFoot'), 1, [.14, .20], [(0, 1), (.5, .5)]), lambda u, v, su, sv: rim(u, v, su, sv, .008, .003, 'b'), edges='b', mirror='R')
def sole(u, v):
    z = -.105 + .485 * v; w = sm(z, *FW) * .97; return np.stack([FX(z) - w * (u - .5) * 2 * -1, .007 + 0 * u, z], -1)
plate('SabatonL', sole, 2, 8, FT, lambda u, v, su, sv: 0 * u, edges='', mirror='R', dens=.4, sym=False)

# ---- the small of his back: three plates over where the cloak hangs from
for k in range(3):
    def F(u, v, k=k):
        t = np.pi + (u - .5) * rad(168 - 14 * k); y0 = 1.650 - .046 * k; s, c = np.sin(t), np.cos(t); q = np.abs(u - .5) * 2; d = .074 + .030 * (1 - q ** 1.5) * (1 if k == 2 else .45) + .020 * tent(u - .5, .12)
        y = y0 - d * v * (1 - .72 * q ** 2.5) - .020 * q ** 2; R = .004 + .010 * v * (1 - .6 * q ** 3) + .010 * k * (1 - .5 * q ** 2); return np.stack([(.186 + R) * s, y, .000 + (.104 + R * 1.6) * c], -1)
    plate('Belt', F, 14, 3, ramp(('Hips', 'Spine'), 1, [1.48, 1.56, 1.66], [(1, 0), (.75, .25), (.2, .8)]), lambda u, v, su, sv: rim(u, v, su, sv, .010, .0036, 'lrb') + .0035 * tent(u - .5, .02) + flutes(u, v, su, sv, 3, .40, .008, .0022, .1, .8), edges='lrb')

# ---- where the wings grow from his back: a raised socket on the back plate, and the wing arm's own armour
A1, A2 = np.array([.12, 2.12, -.225]), np.array([.40, 2.43, -.345]); AX = (A2 - A1) / np.linalg.norm(A2 - A1); AU = np.cross(AX, [0, 0, 1.]); AU /= np.linalg.norm(AU); AV = np.cross(AX, AU); LEN = np.linalg.norm(A2 - A1)
cp = part('Carapace').P; m = (np.abs(cp[:, 0]) > .02) & (np.abs(cp[:, 0]) < .26) & (cp[:, 1] > 1.86); X0, Y0 = np.abs(cp[m, 0]) - .13, cp[m, 1] - 2.07; BS = lambda x, y: np.stack([1 + 0 * x, x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3], -1); w = np.ones(m.sum())
for _ in range(8): K = np.linalg.lstsq(BS(X0, Y0) * w[:, None], cp[m, 2] * w, rcond=None)[0]; e = cp[m, 2] - BS(X0, Y0) @ K; w = np.where(e > 0, .25, 1.)     # the outside of the back plate, smoothed over its holes
def blade(u, v):
    q = (u - .5) * 2; l = (1 - np.abs(v * 2 - .62).clip(0, 1.38) ** 1.7 / 1.38 ** 1.7); wd = .016 + .078 * l; c = np.stack([.118 + .060 * (1 - v) - .030 * np.sin(v * np.pi), 2.205 - .335 * v], -1); x = c[..., 0] + wd * q; y = c[..., 1] + .030 * q * (1 - v)
    return np.stack([x, y, BS(x - .13, y - 2.07) @ K - .006 - .020 * (1 - np.abs(q) ** 2) * l - .010 * tent(q, .30) * l], -1)
SN = np.array([0, 0, -1.])
plate('Carapace', blade, 8, 9, like(('Carapace', 'obsidian')), lambda u, v, su, sv: rim(u, v, su, sv, .010, .0042) + .0035 * tent(u - .5, .03) + flutes(u, v, su, sv, 2, .34, .014, .0028, .12, .86), thick=.012, mirror='self', sym=False, dens=1.1)
for k in range(1):
    def F(u, v, k=k):
        a = u * 2 * np.pi; t0 = [-.030, .085, .185, .285][k]; t = t0 + .150 * v + .018 * np.cos(a) * v; r = ip(t, [-.05, .05, .2, .4], [.070, .066, .056, .050]) + .013 * v - .004
        return A1 + t[..., None] * AX + (r * 1.02 * np.cos(a))[..., None] * AU + (r * np.sin(a))[..., None] * AV
    plate('WingArmL', F, 12, 2, bones('WingL1', .55 if k == 0 else 1, 'Upper', .45 if k == 0 else 0), lambda u, v, su, sv: rim(u, v, su, sv, .009, .0035, 'b'), edges='b', mirror='R')

# ------------------------------------------------------------------ what follows his own shape: how far out he is, round a line
def radius_map(tris_P, tris_I, centre, ys, ths, sgy=1.5, sgt=2.5):
    """r(y, th): the surface round the line centre(y) -> (x, z), th 0 in front, smoothed."""
    M = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(tris_P, tris_I, process=False)); Y, T = np.meshgrid(ys, ths, indexing='ij'); c = centre(Y.ravel()); O = np.stack([c[0], Y.ravel(), c[1]], 1); d = np.stack([np.sin(T.ravel()), 0 * Y.ravel(), np.cos(T.ravel())], 1)
    loc, ri, _ = M.intersects_location(O, d, multiple_hits=True); L = np.linalg.norm(loc - O[ri], axis=1); R = np.full(len(O), np.nan); o = np.argsort(L); R[ri[o]] = L[o]; R = R.reshape(Y.shape); bad = np.isnan(R)
    if bad.any(): i = nd.distance_transform_edt(bad, return_distances=False, return_indices=True); R = R[tuple(i)]
    from scipy.interpolate import RegularGridInterpolator
    f = RegularGridInterpolator((ys, ths), nd.gaussian_filter(R, (sgy, sgt)), bounds_error=False, fill_value=None); return lambda y, t: f(np.stack([np.clip(y, ys[0], ys[-1]), np.clip(t, ths[0], ths[-1])], -1))
def away(x, z): return lambda P: np.stack([P[..., 0] - (x(P[..., 1]) if callable(x) else x), 0 * P[..., 1], P[..., 2] - (z(P[..., 1]) if callable(z) else z)], -1)
bez = lambda p, t: (1 - t)[..., None] ** 2 * p[0] + 2 * (t * (1 - t))[..., None] * p[1] + t[..., None] ** 2 * p[2]
def tube(p, w, h, up, e=2.6, turn=0., close=False):
    """Round a bent line p (3 points): half-widths w(v) across, h(v) up."""
    p = np.array(p, float); up = np.array(up, float)
    def F(u, v):
        c = bez(p, v); d = 2 * (1 - v)[..., None] * (p[1] - p[0]) + 2 * v[..., None] * (p[2] - p[1]); d /= np.linalg.norm(d, axis=-1, keepdims=True); s = np.cross(d, up); s /= np.linalg.norm(s, axis=-1, keepdims=True); n = np.cross(s, d); a = u * 2 * np.pi + turn; ca, sa = np.cos(a), np.sin(a); r = (np.abs(ca) ** e + np.abs(sa) ** e) ** (-1 / e)
        return c + (w(v) * r * sa)[..., None] * s + (h(v) * r * ca)[..., None] * n
    F.axis = p; return F
def from_line(p):
    p = np.array(p, float); q = bez(p, np.linspace(0, 1, 33)); t = cKDTree(q); return lambda P: P - q[t.query(P.reshape(-1, 3))[1]].reshape(P.shape)

# ---- thighs: plates that go round them, held by bands behind
lg = part('Leggings', 'skin'); TX, TZ = (lambda y: sm(y, [.80, .95, 1.10, 1.30], [.158, .150, .142, .135])), (lambda y: sm(y, [.80, .95, 1.10, 1.30], [.030, .042, .048, .030]))
side = (lg.P[lg.I][:, :, 0] > .012).all(1); TH = radius_map(lg.P, lg.I[side], lambda y: (TX(y), TZ(y)), np.linspace(.80, 1.36, 40), np.linspace(-np.pi, np.pi, 73)); WTH = like(('Cuisses', 'obsidian'))
def thigh_at(y, t, lift): r = TH(y, (t + np.pi) % (2 * np.pi) - np.pi) + lift; return np.stack([TX(y) + r * np.sin(t), y, TZ(y) + r * np.cos(t)], -1)
TOUT = away(TX, TZ)
def shell(f, ys, order=2, deg=3):
    """The same, as a few round waves and a low curve up it: nothing in it that a plate would not have."""
    Y, T = np.meshgrid(ys, np.linspace(-np.pi, np.pi, 72, endpoint=False), indexing='ij'); R0 = f(Y, T); y0, yd = ys.mean(), np.ptp(ys) / 2; w = np.ones(R0.size)
    B = lambda y, t: np.stack([((y - y0) / yd) ** d * g for d in range(deg + 1) for g in [1 + 0 * t] + [h(m * t) for m in range(1, order + 1) for h in (np.cos, np.sin)]], -1)
    X = B(Y, T).reshape(R0.size, -1)
    for _ in range(12): K = np.linalg.lstsq(X * w[:, None], R0.ravel() * w, rcond=None)[0]; e = R0.ravel() - X @ K; w = np.where(e > 0, 2.2, 1.)
    print('thigh shell: out by', np.percentile(e, [1, 50, 99]).round(4)); up = max(0, np.percentile(e, 97)); return lambda y, t: B(np.clip(y, ys[0], ys[-1]), t) @ K + up * .6
TH = shell(TH, np.linspace(.84, 1.34, 40))
def cu_main(u, v):
    t = rad(-92 + 218 * u); q = (t - rad(8)) / rad(110); y0 = 1.185 + .085 * smooth(-.1, 1, q) - .030 * smooth(0, -1, q); y1 = .905 + .100 * np.abs(q) ** 1.4; y = y0 + (y1 - y0) * v; return thigh_at(y, t, .010 + .022 * tent(t - rad(8), .62) * smooth(0, .12, v) + .010 * smooth(.16, 0, v) + .006 * np.sin(v * np.pi))
def d_cu(u, v, su, sv): 
    c = u - .459; h = rim(u, v, su, sv, .011, .0042) + .0035 * tent(c, .014)
    for k in (.17, .29): h = h - .0026 * peak(np.abs(c) - k * (1.05 - .62 * v), .008) * smooth(.10, .22, v) * smooth(.90, .74, v)
    return h
plate('Cuisses', cu_main, 16, 7, WTH, d_cu, mirror='self', sym=False, out=TOUT, dens=1.15)
def cu_top(u, v):
    t = rad(-70 + 205 * u); q = (t - rad(20)) / rad(105); y0 = 1.262 + .080 * smooth(-.2, 1, q) - .030 * smooth(0, -1, q); y = y0 - (.100 + .022 * tent(t - rad(8), .6)) * v; return thigh_at(y, t, .008 + .022 * v)
plate('Cuisses', cu_top, 14, 3, WTH, lambda u, v, su, sv: rim(u, v, su, sv, .009, .0036), mirror='self', sym=False, out=TOUT)
def cu_low(u, v):
    t = rad(-84 + 176 * u); q = np.abs(t - rad(4)) / rad(88); y0 = .985 + .02 * q; y1 = .868 + .050 * q ** 1.5; y = y0 + (y1 - y0) * v; return thigh_at(y, t, .008 + .010 * v + .010 * tent(t - rad(6), .5) * v)
plate('Cuisses', cu_low, 12, 3, WTH, lambda u, v, su, sv: rim(u, v, su, sv, .009, .0034, 'lrb'), edges='lrb', mirror='self', sym=False, out=TOUT)
for yb in (1.135, .985):
    def band(u, v, yb=yb): t = rad(112 + 172 * u); return thigh_at(yb + .018 * np.cos((u - .5) * np.pi) * -1 + .024 - .038 * v, t, .006 + .003 * np.sin(v * np.pi))
    plate('Cuisses', band, 8, 2, WTH, lambda u, v, su, sv: rim(u, v, su, sv, .006, .002, 'tb'), edges='tb', thick=.006, mirror='self', out=TOUT, share='band')

# ---- blades behind his calves
for p0, w in (([(.178, .185, -.095), (.180, .270, -.235), (.188, .610, -.232)], .021), ([(.178, .460, -.125), (.182, .545, -.232), (.192, .810, -.196)], .017)):
    plate('GreaveL', tube(p0, lambda v, w=w: .0085 * (1 - v ** 2.2) + .0003, lambda v, w=w: w * (1 - v ** 1.7) + .0004, (0, 0, -1), e=1.15), 8, 6, SH, lambda u, v, su, sv: 0 * u, edges='', mirror='R', sym=False, out=from_line(p0), share='spur')

# ---- the mask: a brow over the slit, and a cheek and jaw of their own each side, on the face that was there
mk = D[('Mask', 'mask')]; MC = lambda y: (0 * y, sm(y, [2.23, 2.35, 2.5, 2.72], [.118, .070, .020, -.020])); MR = radius_map(mk.P, mk.I, MC, np.linspace(2.245, 2.735, 60), np.linspace(-1.75, 1.75, 91), .8, .8)
def mask_at(y, t, lift): c = MC(y); r = MR(y, t) + lift; return np.stack([c[0] + r * np.sin(t), y, c[1] + r * np.cos(t)], -1)
MOUT = lambda P: np.stack([P[..., 0], 0 * P[..., 1], P[..., 2] - MC(P[..., 1])[1]], -1)
t = texel_where = None
def slit_line():
    """Where his slit is: y over the angle, from the map of what burns."""
    X = []
    for k in range(len(mk.I)):
        tri = mk.I[k]; uv = mk.UV[tri] * S
        for b in ((1 / 3, 1 / 3, 1 / 3), (.6, .2, .2), (.2, .6, .2), (.2, .2, .6), (.45, .45, .1), (.1, .45, .45), (.45, .1, .45)):
            q = np.array(b) @ uv; x, y = np.clip(q.astype(int), 0, S - 1)
            if fis[y, x, 0] > .35: X.append(np.array(b) @ mk.P[tri])
    X = np.array(X); th = np.arctan2(np.abs(X[:, 0]), X[:, 2] - MC(X[:, 1])[1]); return th, X[:, 1]
th, yy = slit_line(); SB = [(a, yy[(th >= a - .08) & (th < a + .08)]) for a in np.arange(0, 1.2, .08)]; SB = [(a, y.min(), y.max()) for a, y in SB if len(y) > 2]; print('slit', [tuple(np.round(x, 3)) for x in SB]); sa, slo, shi = np.array(SB).T; ylo, yhi = (lambda t: np.interp(np.abs(t), sa, slo)), (lambda t: np.interp(np.abs(t), sa, shi)); SE = sa.max()
def brow(u, v):
    t = (u - .5) * 2 * 1.28; a = np.abs(t); low = yhi(t) + .004 + .050 * smooth(SE, 1.28, a); top = low + .052 + .034 * tent(t, .55) - .030 * smooth(.75, 1.28, a); y = top + (low - top) * v; return mask_at(y, t, .003 + .0210 * v ** 1.4 * (1 - .7 * smooth(.8, 1.28, a)))
plate('Mask', brow, 16, 3, bones('Head', 1), lambda u, v, su, sv: rim(u, v, su, sv, .007, .0030, 'tb') + .003 * tent(u - .5, .018), mat='mask', out=MOUT, thick=.011, dens=1.5)
# (three lines down his face: the ridge in its middle, the crease beside it, and the edge of his jaw: between them, two planes each side, all drawn in to the chin)
FY = [2.252, 2.300, 2.350, 2.400, 2.450, 2.490, 2.540]
RIDGE, CREASE, JAW = ((0, 0), ([0] * 7, [.172, .181, .187, .188, .186, .183, .181])), ([.030, .042, .055, .066, .076, .083, .090], [.160, .168, .172, .172, .168, .163, .155]), ([.064, .086, .111, .130, .141, .147, .149], [.112, .090, .064, .042, .024, .011, .000])
RIDGE = RIDGE[1]; L3 = lambda q, y: np.stack([sm(y, FY, q[0]), y, sm(y, FY, q[1])], -1)
def face(u, v):
    t = u * .50; top = ylo(t) - .002; y = top + (FY[0] + .012 * u - top) * v; A, B = L3(RIDGE, y), L3(CREASE, y); P = A + (B - A) * (u * 1.10)[..., None]; P[..., 2] += .004 * np.sin(np.clip(u, 0, 1) * np.pi) * (1 - v) - .004 * u ** 3; return P
plate('Mask', face, 4, 8, bones('Head', 1), lambda u, v, su, sv: .0020 * tent(u, .07) + rim(u, v, su, sv, .008, .0026, 'tb'), mat='mask', out=MOUT, thick=.012, edges='tb', mirror='self', sym=False, dens=1.6)
def cheek(u, v):
    t = .50 + u * .90; top = ylo(t) - .004 + .040 * smooth(1.12, 1.36, t); y = top + (FY[0] + .012 + .052 * u ** 1.15 - top) * v; A, B = L3(CREASE, y), L3(JAW, y); P = A + (B - A) * u[..., None]; n = np.stack([.86 + 0 * y, -.12 + 0 * y, .50 + 0 * y], -1); return P + (.0045 + .0125 * np.sin(np.clip(u, 0, 1) * np.pi) ** .9 * (1 - v ** 2.5))[..., None] * n
plate('Mask', cheek, 6, 9, bones('Head', 1), lambda u, v, su, sv: rim(u, v, su, sv, .006, .0028) - .0026 * peak(u - .72 + .10 * v, .022) * smooth(.10, .18, v) * (1 - smooth(.62, .72, v)), mat='mask', out=MOUT, thick=.010, mirror='self', sym=False, dens=1.5)
# (the old face under these drawn in, so that it does not come through them)
c_ = MC(mk.P[:, 1])[1]; t_ = np.arctan2(mk.P[:, 0], mk.P[:, 2] - c_); k_ = smooth(.004, .020, ylo(t_) - mk.P[:, 1]) * (1 - smooth(1.20, 1.40, np.abs(t_))); mk.P = mk.P.copy(); mk.P[:, 0] *= 1 - .20 * k_; mk.P[:, 2] = c_ + (mk.P[:, 2] - c_) * (1 - .20 * k_); mk.P[:, 1] += .030 * k_ * (1 - smooth(2.24, 2.34, mk.P[:, 1]))

# ---- the horns: round, drawn out thin, rings cut round their roots; and a crest, one blade along the top of his helmet
from scipy.interpolate import CubicSpline
def horn(p, r0, pw, flat=1., up=(0, .35, 1.), back=0.):
    p = np.array(p, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); f = CubicSpline(L / L[-1], p)
    def F(u, v):
        c = f(v); d = f(v, 1); d /= np.linalg.norm(d, axis=-1, keepdims=True); side = np.cross(d, np.array(up)); side /= np.linalg.norm(side, axis=-1, keepdims=True); fr = np.cross(side, d); a = u * 2 * np.pi; r = r0 * (1 - v) ** pw * (1 + back * np.sin(np.clip(v, 0, 1) * np.pi)) + .0004
        return c + (r * flat * np.sin(a))[..., None] * side + (r * (1 + .25 * np.maximum(-np.cos(a), 0) ** 4) * np.cos(a))[..., None] * fr
    q = f(np.linspace(0, 1, 60)); tr = cKDTree(q); return F, (lambda P: P - q[tr.query(P.reshape(-1, 3))[1]].reshape(P.shape))
def d_horn(u, v, su, sv): return -.0024 * sum(peak(v - k + .010 * np.cos(u * 2 * np.pi), .0055) for k in (.17, .215, .255, .29, .32)) + .0016 * smooth(.34, .36, v) * (1 - smooth(.36, .5, v))
for pts, r0, pw, nu, nv, sh in (
    ([(.080, 2.580, -.030), (.150, 2.640, -.042), (.208, 2.715, -.066), (.240, 2.810, -.112), (.242, 2.915, -.170), (.224, 3.020, -.226), (.190, 3.090, -.262)], .066, .72, 12, 15, None),
    ([(.092, 2.528, -.052), (.150, 2.580, -.084), (.184, 2.640, -.128), (.197, 2.710, -.176), (.192, 2.800, -.222)], .031, .85, 8, 8, 'horn'),
    ([(.094, 2.425, .015), (.120, 2.474, -.036), (.138, 2.522, -.084), (.146, 2.576, -.124), (.145, 2.645, -.164)], .017, .85, 8, 8, 'horn')):
    F, o = horn(pts, r0, pw, .86); plate('Horns', F, nu, nv, bones('Head', 1), d_horn if not sh else (lambda u, v, su, sv: 0 * u), edges='', mirror='self', sym=False, out=o, share=sh, dens=1.3)
def crest(u, v):
    # a blade: u 0 and 1 its foot on each side (in the helmet), .5 its edge
    y = sm(v, [0, .2, .45, .7, 1], [2.628, 2.700, 2.758, 2.798, 2.826]); z = sm(v, [0, .2, .45, .7, 1], [.128, .084, .014, -.070, -.200]); low = np.where(v < .62, .060, .060 * (1 - v) / .38) + .001; q = np.abs(u - .5) * 2; return np.stack([np.sign(u - .5) * .0125 * q ** .8 * (1 - smooth(.6, 1, v)), y - low * q, z - .35 * low * q * (1 - v)], -1)
plate('Horns', crest, 4, 10, bones('Head', 1), lambda u, v, su, sv: .0012 * tent(u - .5, .10), edges='', sym=False, out=lambda P: np.stack([P[..., 0] * 40, 0 * P[..., 0] + .2, 0 * P[..., 0]], -1), dens=1.2)

# ---- the left gauntlet: a back of the hand, a knuckle plate, and three plates to each finger
LH = bones('LHand', 1); UP = np.array([0, 1., 0])
def palm(u, v):
    a = u * 2 * np.pi; x = 1.005 + .170 * v; w = sm(v, [0, .3, .7, 1], [.040, .060, .078, .076]); h = sm(v, [0, .4, 1], [.034, .036, .032]); e = 2.8; r = (np.abs(np.cos(a)) ** e + np.abs(np.sin(a)) ** e) ** (-1 / e); return np.stack([x, 2.128 + h * r * np.cos(a), -.026 + w * r * np.sin(a)], -1)
plate('HandL', palm, 12, 4, LH, lambda u, v, su, sv: 0 * u, edges='', sym=False, out=lambda P: P - np.stack([P[..., 0], 0 * P[..., 0] + 2.128, 0 * P[..., 0] - .026], -1), dens=.7)
def back(u, v):
    q = (u - .5) * 2; x = 1.010 + .168 * v - .030 * np.abs(q) ** 2 * v + .012 * np.cos(q * np.pi * 2 * 1.0) * v ** 3; w = sm(v, [0, .35, 1], [.046, .070, .086]); return np.stack([x, 2.170 - .030 * np.abs(q) ** 2.4 + .010 * np.sin(v * np.pi) + .006 * np.cos(q * np.pi * 3.5) * v ** 2, -.026 + w * q], -1)
plate('HandL', back, 12, 4, LH, lambda u, v, su, sv: rim(u, v, su, sv, .008, .0034) + .0026 * sum(tent(u - c, .022) for c in (.16, .39, .62, .85)) * smooth(.15, .5, v), sym=False, out=lambda P: np.broadcast_to(UP, P.shape), dens=1.3)
def cuff(u, v):
    a = rad(-150) + u * rad(300); x = 1.060 - .062 * v; r = .052 + .022 * v; return np.stack([x - .016 * np.cos(a) * v, 2.140 + r * .92 * np.cos(a), -.026 + r * 1.10 * np.sin(a)], -1)
plate('HandL', cuff, 12, 2, LH, lambda u, v, su, sv: rim(u, v, su, sv, .007, .003, 'b'), edges='b', out=lambda P: P - np.stack([P[..., 0], 0 * P[..., 0] + 2.140, 0 * P[..., 0] - .026], -1))
for k, (z, s, c) in enumerate(((.040, 1.0, .0), (.0005, 1.08, .25), (-.039, 1.02, .45), (-.077, .86, .6))):     # (first finger to last; c: how far it is closed)
    K0 = np.array([1.160, 2.158, z]); D1, D2, D3 = (np.radians(a) for a in (-10 - 24 * c, -52 - 30 * c, -92 - 34 * c)); L = np.array([.066, .048, .052]) * s; SH = np.cumsum([K0] + [l * np.array([np.cos(a), np.sin(a), 0]) for l, a in zip(L, np.radians((-80, -174, -258)))], axis=0); P1 = K0 + L[0] * np.array([np.cos(D1), np.sin(D1), 0]); P2 = P1 + L[1] * np.array([np.cos(D2), np.sin(D2), 0]); P3 = P2 + L[2] * np.array([np.cos(D3), np.sin(D3), 0]); w0 = .0195 * s
    for j, (a, b, tip) in enumerate(((K0, P1, 0), (P1, P2, 0), (P2, P3, 1))):
        d = (b - a) / np.linalg.norm(b - a); n = np.array([-d[1], d[0], 0.]); a0, b0 = a - d * .010, b + d * (.006 if not tip else .020); m = (a0 + b0) / 2 + n * .004; q = [a0, m, b0 - n * (.010 if tip else 0)]
        wf = (lambda v, w0=w0, j=j: w0 * (1.06 - .14 * j - .20 * v + .10 * np.exp(-(v / .16) ** 2))) if not tip else (lambda v, w0=w0: w0 * .80 * (1 - v ** 1.7) + .0005)
        plate('HandL', tube(q, wf, lambda v, wf=wf: wf(v) * 1.0 + .003 * tent(v - .12, .2), n, e=2.15), 8, 2 if not tip else 3, LH, lambda u, v, su, sv: rim(u, v, su, sv, .005, .0024, 't') , edges='t', thick=.006, sym=False, out=from_line(q), share='phalanx' if not tip else 'claw', dens=1.6); plates[-1]['shut'] = (a, b, SH[j], SH[j + 1])
    q = [K0 + (-.016, .012, 0), K0 + (.004, .030, 0), K0 + (.030, .006, 0)]; plate('HandL', tube(q, lambda v: .0165 * np.sin(np.clip(v, .02, .98) * np.pi) ** .6, lambda v: .011 * np.sin(np.clip(v, .02, .98) * np.pi) ** .6, UP, e=1.4), 6, 3, LH, lambda u, v, su, sv: 0 * u, edges='', sym=False, out=from_line(q), share='knuckle')
TH0 = np.array([1.085, 2.112, .040]); T1, T2, T3 = TH0 + (.030, -.030, .022), TH0 + (.068, -.052, .012), TH0 + (.098, -.044, -.016); TS = np.cumsum([TH0, (.034, -.036, .010), (.032, -.018, -.030), (.006, -.004, -.044)], axis=0)
for j, (a, b, tip) in enumerate(((TH0, T1, 0), (T1, T2, 0), (T2, T3, 1))):
    d = (b - a) / np.linalg.norm(b - a); n = np.cross(d, np.cross([0, 0, 1.], d)); n /= np.linalg.norm(n); q = [a - d * .010, (a + b) / 2 + n * .003, b + d * (.005 if not tip else .020)]; wf = (lambda v, j=j: .0235 * (1.06 - .16 * j - .20 * v)) if not tip else (lambda v: .0185 * (1 - v ** 2.4) + .0006); plate('HandL', tube(q, wf, wf, n, e=2.15), 8, 2 if not tip else 3, LH, None, edges='t', thick=.006, sym=False, out=from_line(q), share='phalanx' if not tip else 'claw', dens=1.6); plates[-1]['shut'] = (a, b, TS[j], TS[j + 1])
def shut(P, a, b, a2, b2):
    """A finger's bone and what is on it, carried from a-b to a2-b2 (his left hand's `Fist`: the same name as his right's, so one cue shuts both)."""
    d, e = (b - a) / np.linalg.norm(b - a), (b2 - a2) / np.linalg.norm(b2 - a2); ax = np.cross(d, e); sn, cs = np.linalg.norm(ax), d @ e; ax = ax / max(sn, 1e-9); X = P - a; return a2 + X * cs + np.cross(ax, X) * sn + ax * (X @ ax)[:, None] * (1 - cs) - P

# ---- feathers: the wing's own layout, each made again: a quill with a narrow and a broad side to it, hollow under, turned a
# little on its quill so that it lies over the next, bent back towards its tip
ARM = np.array([[.12, 2.12, -.225], [.4, 2.43, -.345], [.85, 2.8, -.365], [1.12, 2.87, -.395]])
def to_arm(p): return min(np.linalg.norm(p - (x + (y - x) * np.clip((p - x) @ (y - x) / ((y - x) @ (y - x)), 0, 1))) for x, y in zip(ARM, ARM[1:]))
w = part('WingL', 'metal_feather'); n, l = comps(w); size = np.bincount(l[w.I[:, 0]], minlength=n); REC = []
for c in range(n):
    s = np.where(l == c)[0]; q = w.P[s]; m = q.mean(0); _, E = np.linalg.eigh(np.cov((q - m).T)); h = (q - m) @ E[:, 2]; a, b = q[h.argmin()], q[h.argmax()]
    if to_arm(a) > to_arm(b): a, b = b, a
    i = s[0]; REC.append(dict(n=size[c], a=a, d=b - a, L=np.linalg.norm(b - a), W=np.ptp((q - m) @ E[:, 1]), face=np.sign(w.N[s][:, 2].mean()), fire=w.C[s][:, 2].max() > .3, wt={w.joints[int(w.J[i, k])]: float(w.W[i, k]) for k in range(4) if w.W[i, k] > .004}))
along = lambda r: r['a'][0] + .3 * r['a'][1] + .002 * np.degrees(np.arctan2(r['d'][1], r['d'][0]))
rows = dict(prim=[r for r in REC if r['fire']], sec=[r for r in REC if r['n'] == 20 and r['W'] > .16 and not r['fire']])
for f, nm in ((1, 'f'), (-1, 'b')):
    g0 = [r for r in REC if r['face'] == f]; rows['great_' + nm] = [r for r in g0 if r['n'] == 20 and r['W'] < .16]; rows['med_' + nm] = [r for r in g0 if r['n'] == 12 and r['W'] > .112]; rows['less_' + nm] = [r for r in g0 if r['n'] == 12 and r['W'] <= .112]; rows['marg_' + nm] = [r for r in g0 if r['n'] == 8]
SPEC = dict(prim=(1, 1.00, 1.04, 8, 'fire', 15, .10), sec=(2, 1.02, 1.28, 7, 'plain', 12, .05), great=(1.5, 1.0, 1.34, 5, 'plain', 11, .05), med=(1.6, 1.04, 1.40, 4, 'covert', 11, .03), less=(1.8, 1.08, 1.45, 3, 'covert', 10, .02), marg=(2, 1.15, 1.55, 2, 'covert', 9, .01)); rf = np.random.RandomState(21); nf = {}
def feather(a, d, nrm_, L, W, kind, pitch, sweep, jit, blunt):
    d = d / np.linalg.norm(d); nrm_ = nrm_ - d * (nrm_ @ d); nrm_ /= np.linalg.norm(nrm_); sd = np.cross(d, [0, 0, 1.]); sd = sd - d * (sd @ d); sd /= np.linalg.norm(sd); sd = -sd if sd @ np.array([-.5, -1, 0]) > 0 else sd     # (sd: towards the wing's front edge)
    nz = rf.rand(6) * 6.3
    def F(u, v):
        t = (u - .5) * 2; full = smooth(-.02, .10, v) * (1 - smooth(.55 if not blunt else .66, 1.0, v) ** (1.15 if not blunt else 1.9)); rag = 1 + jit * (np.sin(v * 17 + nz[0]) * .5 + np.sin(v * 31 + nz[1]) * .5) * smooth(.25, .6, v); ww = np.where(t > 0, .40, .60) * W * full * rag + .0012 * W / .15
        x = t * ww; ph = rad(pitch) * (.55 + .75 * v); ac = np.cos(ph)[..., None] * sd + np.sin(ph)[..., None] * nrm_; up = np.cos(ph)[..., None] * nrm_ - np.sin(ph)[..., None] * sd
        return a + (L * v)[..., None] * d - (sweep * L * v ** 2)[..., None] * sd + ((.045 * np.sin(v * np.pi * .9) - .060 * v ** 2.5) * L)[..., None] * nrm_ + x[..., None] * ac - (.16 * np.abs(t) ** 1.6 * ww)[..., None] * up
    return F
for nm, rs in rows.items():
    key = nm.split('_')[0]; step, kl, kw, seg, tex, pitch, sweep = SPEC[key]; rs = sorted(rs, key=along); pick = np.unique(np.round(np.arange(0, len(rs) - .01, step)).astype(int)); pick = pick[pick < len(rs)]; nf[nm] = len(pick)
    for j in pick:
        r = rs[j]; face = 1 if key in ('prim', 'sec') else r['face']; d = r['d'] / r['L']; grp = {'prim': (3.0, -1.6, -3.2, 2.4, .2, -2.6, 3.0, .6, -2.2, 2.6, 0, -2.2, .8)[j % 13], 'sec': (2.4, -1.2, -2.6)[j // 2 % 3]}.get(key, 0); an = rad(grp + rf.uniform(-2.0, 2.0)); d = np.array([d[0] * np.cos(an) - d[1] * np.sin(an), d[0] * np.sin(an) + d[1] * np.cos(an), d[2]]); lift = {'prim': 0, 'sec': 0, 'great': .010, 'med': .016, 'less': .020, 'marg': .022}[key]; a = r['a'] + np.array([0, 0, lift * face]) + d * -.01
        F = feather(a, d, np.array([0, 0, 1. * face]), r['L'] * kl * rf.uniform(.92, 1.06), r['W'] * kw * rf.uniform(.88, 1.14), tex, pitch * (1 if face > 0 else 1) * rf.uniform(.85, 1.2), sweep, .012 if key in ('prim', 'sec', 'great') else .03, tex == 'covert'); wt = r['wt']; tx = dict(prim=('fire', 'fire2', 'plain', 'fire3', 'fire', 'fire3', 'fire2')[j % 7], sec=('plain', 'plain2')[j % 2], great=('plain2', 'plain')[j % 2]).get(key, ('covert', 'covert2')[j % 2])
        vs = np.linspace(0, 1, seg + 1); vs = vs ** .95; plate('WingL', F, 2, seg, (lambda P, wt=wt: {k: np.full(len(P), x) for k, x in wt.items()}), None, edges='', vs=vs, mirror='R', mat='metal_feather', sym=False, out=(lambda P, f=face: np.broadcast_to(np.array([0, 0, 1. * f]), P.shape)), share='f_' + tx, dens=1.3); plates[-1]['tier'] = dict(prim=1.10, sec=.96, great=.66, med=.88, less=.60, marg=.50)[key]
# (and over the arm at its root, hung as they fall when the wing is shut)
down = np.array([.80, -.60, 0.]); down /= np.linalg.norm(down); over = np.cross([0, 0, 1.], down)
for j in range(11):
    for face in (1, -1):
        t = -.035 + .043 * j + (.021 if face < 0 else 0); z = np.array([0, 0, 1.]) * face; a = A1 + AX * t + over * .060 + z * .030; L = (.36 - .010 * j) * rf.uniform(.92, 1.08); g0 = max(0, .45 - .3 * j); an = rad(rf.uniform(-6, 6)); d = down * np.cos(an) + over * np.sin(an); F0 = feather(a, d, z, L, .125, 'covert', 12, .02, .08, True); F = (lambda u, v, F0=F0, z=z: F0(u, v) + (.048 * smooth(0, .28, v))[..., None] * z)
        plate('WingL', F, 2, 4, bones('WingL1', 1 - g0, 'Upper', g0), None, edges='', mirror='R', mat='metal_feather', sym=False, out=(lambda P, f=face: np.broadcast_to(np.array([0, 0, 1. * f]), P.shape)), share='f_covert')
print('feathers a wing', nf)
def paint_feather(tex, u, v, Lw):
    """colour (1 = the feathers' own), height, fire: over one feather, u across (.5 its quill), v from its root."""
    t = (u - .5) * 2; a = np.abs(t); L, W = Lw; k3 = {'2': 1, '3': 2}.get(tex[-1], 0); lng = not tex.startswith('covert'); x = v * L - a * W * .9; barb = np.sin(x * 2 * np.pi / (.0125 if lng else .0090)); clump = nd.gaussian_filter(np.random.RandomState(3 + k3).randn(*u.shape), (9, 1.5) if u.shape[0] > u.shape[1] else (1.5, 9)); clump /= clump.std(); r3 = np.random.RandomState(8 + 5 * k3); split = 0 * u
    for _ in range((3, 2, 2)[k3] if lng else 0): s0, sd, dp = r3.uniform(.25, .95), r3.choice([-1, 1]), r3.uniform(.25, .7); split = np.maximum(split, peak(v - s0 + (1 - a) * W / L * .9 * -1, .0035 if lng else .010) * (t * sd > 0) * smooth(1 - dp, 1 - dp + .15, a))
    qw = .060 * (1 - .75 * v) + .012; quill = np.exp(-(t / qw) ** 4); h = .0030 * quill + (.00022 if lng else .00012) * barb * (1 - quill) + .0012 * (1 - a ** 2) - .0022 * split; edge = smooth(.72, .97, a) * smooth(.12, .3, v) + smooth(.90, .99, v)
    col = .62 + (.07 if lng else .03) * barb * .5 + .07 * clump + (.50 if lng else .30) * np.clip(edge, 0, 1) + (.55 if lng else .25) * quill - .16 * split + .22 * smooth(.2, .9, v); hot, tip = ((1.0, .97), (.78, .99), (.60, .90))[k3]; run = smooth(.02, .16, v) * (1 - smooth(tip - .16, tip, v)); fire = hot * run * (.50 + .50 * smooth(.1, .75, v)) * np.exp(-(t / (.030 * (1 - .45 * v) + .012)) ** 2) + .30 * hot * run * smooth(.35, .85, v) * np.exp(-(a / .34) ** 2) * np.clip(barb, 0, 1) ** 3;      # (his quills alight from root to tip, thin, and the barbs catching off them towards the tip)
    return np.clip(col, .12, 2), h, np.clip(fire, 0, 1) * tex.startswith('fire')

# ---- the ring behind his head: a channel cut round it between two thin bevels, and rays cut across it; eight pieces, all alike
HC, HA = np.array([0, 2.612, -.641]), np.array([0, .087, .996]); HU = np.cross(HA, [1., 0, 0]); HU /= np.linalg.norm(HU); HX = np.array([1., 0, 0])
PR = np.array([(.540, 0), (.551, .014), (.566, .017), (.590, .017), (.602, .012), (.613, 0), (.602, -.012), (.590, -.017), (.566, -.017), (.551, -.014), (.540, 0)])
for k in range(8):
    def F(u, v, k=k):
        a = (k + u) * np.pi / 4; s = np.clip(v, 0, 1) * (len(PR) - 1); rr, z = np.interp(s, range(len(PR)), PR[:, 0]), np.interp(s, range(len(PR)), PR[:, 1]); return HC + (rr * np.cos(a))[..., None] * HX + (rr * np.sin(a))[..., None] * HU + z[..., None] * HA
    def d_ring(u, v, su, sv):
        q = np.abs(v * 2 - 1); c = .5 - np.abs(q - .5) ; ray = sum(peak(u - (j + .5) / 6, .010 if j % 2 else .018) * (q > .18) * (q < .92) for j in range(6)); return -.0045 * smooth(.30, .36, q) * (1 - smooth(.60, .66, q)) - .0030 * ray
    plate('Halo', F, 6, 10, bones('Halo', 1), d_ring, edges='', sym=False, out=lambda P: P - (HC + .577 * ((P - HC) - ((P - HC) @ HA)[..., None] * HA) / np.linalg.norm((P - HC) - ((P - HC) @ HA)[..., None] * HA, axis=-1, keepdims=True)), share='ring', dens=1.1)

# ---- his front, made again: a suit under it, split and molten; a breastplate cut in planes, broken in two along the split; plates over his belly and ribs
from scipy.interpolate import RectBivariateSpline
VY = np.array([1.56, 1.60, 1.64, 1.68, 1.72, 1.76, 1.80, 1.84, 1.88, 1.92, 1.96, 2.00, 2.04, 2.08, 2.12, 2.16, 2.20, 2.24]); VT = rad(np.array([-30, 0, 30, 50, 70, 90, 110.]))
VR = np.array([[.180, .184, .206, .200, .172, .140], [.180, .183, .205, .202, .171, .140], [.184, .188, .205, .199, .169, .145], [.190, .197, .208, .199, .170, .151], [.196, .205, .211, .206, .179, .164], [.200, .209, .213, .214, .194, .176], [.205, .213, .217, .221, .213, .193], [.209, .220, .225, .230, .240, .215], [.212, .228, .235, .247, .277, .240],
    [.214, .238, .250, .270, .310, .263], [.214, .242, .266, .292, .330, .282], [.207, .238, .274, .310, .341, .308], [.190, .224, .262, .312, .345, .330], [.163, .202, .235, .290, .320, .320], [.130, .163, .190, .240, .280, .290], [.098, .120, .142, .180, .230, .240], [.070, .078, .092, .115, .170, .190], [.056, .060, .068, .084, .120, .150]])
VS = RectBivariateSpline(VY, VT, np.concatenate([VR[:, 1:2], VR], 1), s=.0004); vest_r = lambda y, t: VS.ev(y, np.abs(t)); FRONT = lambda P: np.stack([P[..., 0], 0 * P[..., 1], P[..., 2]], -1); rnd = lambda y, t, r: np.stack([r * np.sin(t), y, r * np.cos(t)], -1)
# (the split: down from his throat and across to his right side, in steps; how wide it stands open)
BK = np.array([(2.235, 22), (2.180, 24), (2.150, 11), (2.112, 15), (2.066, -4), (2.046, 0), (2.012, -21), (1.988, -24), (1.958, -38), (1.915, -43), (1.880, -50), (1.845, -51), (1.80, -60)]); BT = lambda y: rad(np.interp(y, BK[::-1, 0], BK[::-1, 1])); BW = lambda y: np.interp(y, [1.82, 1.88, 1.94, 2.00, 2.06, 2.14, 2.22], [.002, .014, .030, .027, .020, .014, .009])
bl = np.array([(np.interp(y, BK[::-1, 0], BK[::-1, 1]), y) for y in np.linspace(1.80, 2.235, 500)]); bl3 = rnd(bl[:, 1], rad(bl[:, 0]), vest_r(bl[:, 1], rad(bl[:, 0]))); BTREE = cKDTree(bl3)
def vest(u, v):
    y = 2.232 - .590 * v; tm = rad(np.interp(y, [1.6, 1.9, 2.0, 2.1, 2.2, 2.24], [84, 84, 78, 62, 56, 56])); t = (u - .5) * 2 * tm; q = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v) * .9); sink = BW(y) * 0; p = rnd(y, t, vest_r(y, t) - .010 * (1 - smooth(0, .07, q)))
    return p
def lava(u, v):
    P = vest(u, v); d, i = BTREE.query(P.reshape(-1, 3)); y = bl[i, 1].reshape(u.shape); d = d.reshape(u.shape); w = BW(y) * 1.12; n1 = np.sin(P[..., 0] * 310 + 3 * np.sin(P[..., 1] * 170)) * np.sin(P[..., 1] * 260 + 2 * np.sin(P[..., 0] * 210)); n2 = np.sin(P[..., 0] * 95 + 1.7) * np.sin(P[..., 1] * 120 + P[..., 0] * 60)
    x = d / np.maximum(w, 1e-4) + .22 * n2 + .10 * n1; return x, n1, n2
def vest_fis(u, v): x, n1, n2 = lava(u, v); crust = smooth(.42, .62, n1 * .6 + n2 * .5 + .15) * smooth(.15, .5, x); return np.clip((1 - smooth(.35, 1.10, x)) * (1 - .80 * crust), 0, 1)
def d_vest(u, v, su, sv): x, n1, n2 = lava(u, v); P = vest(u, v); rib = np.sin((P[..., 1] + .10 * np.abs(P[..., 0])) * 2 * np.pi / .0155); return -.0060 * (1 - smooth(.5, 1.25, x)) + .0012 * n1 * (x < 1.2) + .0007 * rib * smooth(1.2, 1.6, x)
plate('Body', vest, 22, 18, like(('Body', 'skin')), d_vest, edges='', mat='skin', sym=False, out=FRONT, dens=1.15); plates[-1].update(bake=True, fis=vest_fis)
# the breastplate: planes, and where they meet; `cut` of them taken together: as glass is struck
PL = [((.47, .86, 1), (.100, 2.130, .162)), ((.36, .20, 1), (.150, 2.000, .226)), ((1.55, .10, 1), (.262, 1.985, .156)), ((.13, .30, 1), (.050, 2.000, .238)), ((.30, -.75, 1), (.130, 1.955, .240)), ((.10, 1.05, 1), (.030, 2.165, .134)), ((1.1, 1.0, 1), (.205, 2.110, .125))]
PN = [np.array(n, float) / np.linalg.norm(n) for n, _ in PL]; PD = [n @ np.array(p) for n, (_, p) in zip(PN, PL)]
def gem(y, t, soft=46.):
    s, c = np.abs(np.sin(t)), np.cos(t); k = sum((np.maximum(n[0] * s + n[2] * c, 1e-4) / np.maximum(d - n[1] * y, 1e-3)) ** soft for n, d in zip(PN, PD)) + sum((np.maximum(-n[0] * s + n[2] * c, 1e-4) / np.maximum(d - n[1] * y, 1e-3)) ** soft for n, d in zip(PN, PD)); return k ** (-1 / soft) * 1.012
btop = lambda t: 2.196 + .012 * smooth(0, rad(48), np.abs(t)) - .050 * smooth(rad(46), rad(64), np.abs(t)); bbot = lambda t: 1.902 + .050 * np.clip(np.abs(t) / rad(40), 0, 1) ** .85 + .012 * smooth(rad(40), rad(74), np.abs(t)); tmax = lambda y: rad(np.interp(y, [1.92, 1.95, 1.99, 2.03, 2.08, 2.12, 2.16, 2.20], [75, 73, 63, 58, 59, 62, 60, 50]))
def breast(side):
    def F(u, v):
        yr = 2.205 - .275 * v; r0 = .24; b = BT(yr); w = BW(yr) / np.maximum(vest_r(yr, b), .08); t = (b + w) + (tmax(yr) - b - w) * u if side > 0 else -tmax(yr) + (np.maximum(b - w, -tmax(yr) + rad(1.2)) + tmax(yr)) * u
        y = btop(t) + (bbot(t) - btop(t)) * v; return rnd(y, t, np.maximum(gem(y, t), vest_r(y, t) + .004))
    F.__name__ = 'breastA' if side > 0 else 'breastB'; return F
def gap_to(side):
    """Over a half of it: how far from the broken edge, and from the made ones (units)."""
    F = breast(side); g_ = np.linspace(0, 1, 160); brk = F(0 * g_ if side > 0 else 0 * g_ + 1, g_); out_ = np.concatenate([F(0 * g_ + 1 if side > 0 else 0 * g_, g_), F(g_, 0 * g_), F(g_, 0 * g_ + 1)]); a, b = cKDTree(brk), cKDTree(out_); return lambda u, v: (lambda P: (a.query(P.reshape(-1, 3))[0].reshape(u.shape), b.query(P.reshape(-1, 3))[0].reshape(u.shape), P))(F(u, v))
# (hairs run from the split into the plates)
HAIR = {1: [[(.030, 2.112), (.060, 2.098), (.078, 2.070), (.112, 2.062)], [(-.030, 2.010), (-.006, 1.990), (.004, 1.966), (.030, 1.955)], [(.078, 2.070), (.084, 2.046)]], -1: [[(-.030, 2.050), (-.060, 2.072), (-.074, 2.100), (-.104, 2.112)], [(-.145, 1.985), (-.176, 2.006), (-.190, 2.034)]]}
def hair(side):
    S_ = []
    for l in HAIR[side]:
        l = np.array(l); q = np.concatenate([a + (b - a) * np.linspace(0, 1, 40)[:, None] for a, b in zip(l, l[1:])]); S_.append(np.column_stack([q, np.linspace(1, .15, len(q)) * (1 if l is not HAIR[side][-1] else .6)]))
    S_ = np.concatenate(S_); t = cKDTree(S_[:, :2])
    def f(P): d, i = t.query(P[..., :2].reshape(-1, 2)); k = S_[i, 2]; return (np.exp(-(d / (.0016 * k + .0006)) ** 2) * (.35 + .65 * k)).reshape(P.shape[:-1])
    return f
for side in (1, -1):
    G_, HR = gap_to(side), hair(side)
    def d_b(u, v, su, sv, G_=G_, HR=HR, side=side):
        db, de, P = G_(u, v); w = .0105; chip = .011 + .005 * np.sin(P[..., 1] * 150 + side) + .003 * np.sin(P[..., 1] * 390 + P[..., 0] * 200); m = smooth(.012, .030, db)
        made = .0042 * (1 - smooth(w * .75, w, de)) - .0030 * (1 - smooth(0, w * .3, de)) ** 2 - .0014 * peak(de - w * 1.25, w * .2) - .0020 * peak(de - w * 2.5, w * .13)
        return made * m - .0075 * np.clip(1 - db / chip, 0, 1) ** 1.25 - .0034 * HR(P)
    def f_b(u, v, G_=G_, HR=HR): db, de, P = G_(u, v); return np.clip(.62 * (1 - smooth(.0005, .0045, db)) + .50 * HR(P), 0, 1)
    plate('Breast', breast(side), 16 if side > 0 else 13, 13, like(('Breast', 'obsidian')), d_b, sym=False, out=FRONT, thick=.016, dens=1.45, us=None); plates[-1].update(bake=True, fis=f_b)
# his belly: plates one over the next, each flat to the front and turned at its sides; pointed
TF = rad(np.array([15, 49, 83.]))
def facet(y, t, lift, soft=9.):
    k = 0
    for a in (*TF, *-TF): k = k + (np.maximum(np.cos(t - a), 1e-4) / (vest_r(y, np.full(np.shape(y), abs(a))) + lift)) ** soft
    return k ** (-1 / soft) * 1.045
for k in range(4):
    yb, tm, hg = [1.812, 1.735, 1.664, 1.600][k], rad([66, 63, 57, 47][k]), [.128, .104, .096, .088][k]
    def lame_(u, v, yb=yb, tm=tm, hg=hg, k=k):
        q = np.abs(u - .5) * 2; t = (u - .5) * 2 * tm; bend = (.092 - .010 * k) * q ** .92 - .020 * q ** 3; low = yb + bend; top = yb + hg + bend * .80 - .030 * smooth(.72, 1, q); y = top + (low - top) * v; return rnd(y, t, facet(y, t, .003 + .0190 * v ** 1.5) + .010 * tent(u - .5, .13) * (.3 + .7 * v))
    lame_.__name__ = 'belly'; plate('Belly', lame_, 16, 4, like(('Belly', 'obsidian')), lambda u, v, su, sv: rim(u, v, su, sv, .0095, .0040, 'lrb') + .0022 * tent(u - .5, .012) - .0020 * peak((1 - v) * sv - .0215, .0016) * smooth(.04, .10, np.minimum(u, 1 - u)), edges='lrb', out=FRONT, thick=.010, dens=1.25); plates[-1].update(bake=True)
for k in range(3):
    def rib_(u, v, k=k):
        t = rad(60 + 2 * k + (47 - 4 * k) * u); w = .0245 * np.sqrt(np.clip(np.minimum(u / .16, (1 - u) / .30), 0, 1) * .85 + .15); y = [1.902, 1.838, 1.776][k] + .070 * u - .020 * u ** 2 + (.5 - v) * 2 * w - .018 * (v - .5) * (1 - u); return rnd(y, t, vest_r(y, t) + .006 + .009 * (1 - np.abs(v - .42) * 1.6).clip(0, 1) + .003 * v)
    rib_.__name__ = 'ribs'; plate('Belly', rib_, 8, 3, like(('Belly', 'obsidian')), lambda u, v, su, sv: rim(u, v, su, sv, .007, .0032), mirror=None if k == 0 else 'self', sym=False, out=FRONT, thick=.009, dens=1.1); plates[-1].update(bake=True)

# ------------------------------------------------------------------ off with the old
def uvmask(qs, pad=3):
    im = Image.new('L', (S, S)); d = ImageDraw.Draw(im)
    for p in qs:
        for t in p.UV[p.I[p.UV[p.I[:, 0], 0] < 5]] * S: d.polygon([tuple(x) for x in t], fill=255, outline=255)
    return nd.binary_dilation(np.asarray(im) > 0, iterations=pad)
b = part('Breast'); a3 = np.linalg.norm(np.cross(b.P[b.I[:, 1]] - b.P[b.I[:, 0]], b.P[b.I[:, 2]] - b.P[b.I[:, 0]]), axis=1).sum() / 2; uvt = b.UV[b.I]; q = uvt[:, 1:] - uvt[:, :1]; a2 = np.abs(q[:, 0, 0] * q[:, 1, 1] - q[:, 0, 1] * q[:, 1, 0]).sum() / 2 * S * S; DEN = (a2 / a3) ** .5; tone = np.median(alb[uvmask([b], 0)], 0); suit = np.median(alb[uvmask([part('Body', 'skin')], 0)], 0); print('texels a unit', round(DEN), 'glass', tone, 'suit', suit)
drop = {'Casque', 'Throat'}; ps = [p for p in ps if p.name not in ('Throat',)]
for n in ('Casque', 'SabatonL', 'SabatonR', 'GreaveL', 'GreaveR', 'Cuisses', 'HandL', 'Horns', 'Halo', 'Breast', 'Belly'): keep(part(n), np.zeros(len(part(n).I), bool))
for n in ('WingL', 'WingR'): p = part(n, 'metal_feather'); plume = np.median(alb[np.clip((p.UV[:, 1] * S).astype(int), 0, S - 1), np.clip((p.UV[:, 0] * S).astype(int), 0, S - 1)], 0); keep(p, np.zeros(len(p.I), bool))
p = part('Body', 'skin'); c = p.P[p.I].mean(1); keep(p, ~((c[:, 1] > 2.335) | ((c[:, 1] > 2.29) & (c[:, 2] > .085))))      # the ragged top of his neck, and what was left of it at his chin
c = p.P[p.I].mean(1); ct = np.abs(np.arctan2(c[:, 0], c[:, 2])); cr = np.hypot(c[:, 0], c[:, 2]); keep(p, ~((c[:, 1] > 1.69) & (c[:, 1] < 2.215) & (ct < rad(np.interp(c[:, 1], [1.6, 1.9, 2.0, 2.1, 2.2], [76, 76, 70, 55, 48]))) & (cr < .36)))      # (under his new front, the suit is new too)
# the cloak, brought in to his back
for n in ('Mantle', 'Skirt'):
    p = part(n, 'cloth'); y = p.P[:, 1]; k = smooth(1.02, 1.56, y); back = smooth(.02, -.12, p.P[:, 2]); p.P[:, 2] += (.078 if n == 'Mantle' else .070) * k * back; p.P[:, 0] *= 1 - .10 * k
    if n == 'Mantle':
        x = p.P[:, 0]; low = smooth(1.35, .25, y); p.P[:, 2] -= low * (.030 * np.sin(x * 17 + 1.1) + .018 * np.sin(x * 31 - y * 2.2)); hem = smooth(.42, .08, y); p.P[:, 1] += hem * (.085 * np.sin(x * 9.3 + .6) + .055 * np.sin(x * 23.7 + 2.)) ; p.P[:, 1] = np.maximum(p.P[:, 1], .045)
        tot = np.zeros((len(p.P), len(JN)))
        for q in range(4): np.add.at(tot, (np.arange(len(p.P)), p.J[:, q].astype(int)), p.W[:, q])
        for q in '123': a, b = JN.index('MantleL' + q), JN.index('MantleR' + q); t = tot[:, a] + tot[:, b]; f = smooth(-.17, .17, x); tot[:, a], tot[:, b] = t * f, t * (1 - f)     # (it was cut down its middle: one side's, then the other's)
        o = np.argsort(-tot, 1)[:, :4]; w4 = np.take_along_axis(tot, o, 1); p.J, p.W = o.astype(p.J.dtype), (w4 / w4.sum(1, keepdims=True)).astype(p.W.dtype)
    tri = p.P[p.I]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); _, inv = np.unique(np.concatenate([p.P.round(4), np.sign(p.N[:, 2:]).round()], 1), axis=0, return_inverse=True); inv = inv.ravel(); acc = np.zeros((inv.max() + 1, 3))
    for q in range(3): np.add.at(acc, inv[p.I[:, q]], fn)
    n = acc[inv]; l = np.linalg.norm(n, axis=1, keepdims=True); n = np.where(l > 1e-12, n / np.maximum(l, 1e-12), p.N); p.N = np.where((n * p.N).sum(1, keepdims=True) > 0, n, p.N)

h = part('HandL'); h.morph = [np.zeros((0, 3))]; doc[0]['meshes'][h.mesh].update(weights=[0], extras={**doc[0]['meshes'][h.mesh].get('extras', {}), 'targetNames': ['Fist']})
# ------------------------------------------------------------------ the plates as geometry
def add(p, P, N, UV, J, W, I, ch=None):
    o = len(p.P); n = len(P); C = np.zeros((n, p.C.shape[1])); C[:, -1] = 1
    p.P, p.N, p.UV, p.J, p.W, p.C = np.concatenate([p.P, P]), np.concatenate([p.N, N]), np.concatenate([p.UV, UV]), np.concatenate([p.J, J]), np.concatenate([p.W, W]), np.concatenate([p.C, C])
    if p.ch is not None: p.ch = np.concatenate([p.ch, np.zeros((n, 1))])
    p.I = np.concatenate([p.I, I + o]); p.morph = [np.concatenate([m, np.zeros((n, 3))]) for m in p.morph]
def four(w, flip=False):
    n = len(next(iter(w.values()))); m = np.zeros((n, len(JN)))
    for k, v in w.items():
        if flip: k = 'WingR' + k[5:] if k.startswith('WingL') else 'R' + k[1:] if k.startswith('L') else k
        m[:, JN.index(k)] += v
    o = np.argsort(-m, 1)[:, :4]; W = np.take_along_axis(m, o, 1); return o, W / W.sum(1, keepdims=True)
def code(q, u, v): return np.stack([10. * (plates.index(q) + 1) + u, v + 0. * u], -1)      # (which plate and where on it: the maps are laid out once what is hidden is off)
def uv_of(q, u, v):
    q = q['lead'] or q; r, y, x, W, H = q['rect']; u = np.abs(u - .5) * 2 if q['sym'] else u; s, t = (u, v) if not r else (v, 1 - u); return np.stack([(x + 4 + s * (W - 8)) / S, (y + 4 + t * (H - 8)) / S], -1)
count = {}
g = np.linspace(0, 1, 60); GU, GV = np.meshgrid(g, g); where = []
for q in plates:
    U, Vv = np.meshgrid(q['u'], q['v']); P = q['F'](U, Vv); du, dv, N = frame(q['F'], np.clip(U, 1e-3, 1 - 1e-3), np.clip(Vv, 1e-3, 1 - 1e-3)); h, w = U.shape
    # which way is out: away from the line the plate goes round
    mid = P.reshape(-1, 3).mean(0); axis = dict(Casque=(0, 0, -.02), Body=(0, 0, -.01), Belt=(0, 0, 0)).get(q['to'])
    ref = np.array([0, mid[1], axis[2]]) if axis else np.array([.177, mid[1], mid[2] if q['to'] == 'SabatonL' and mid[2] > .02 else -.02]) if q['to'] in ('GreaveL', 'SabatonL') else None
    if q['out'] is not None: out = q['out'](P)
    elif q['to'] == 'SabatonL' and q['F'] is not heel and q['F'] is not instep: out = P - np.stack([np.full(U.shape, .177), np.full(U.shape, .03), P[..., 2]], -1)
    elif q['to'] == 'WingArmL': out = P - (A1 + ((P - A1) @ AX)[..., None] * AX)
    elif q['to'] == 'Carapace': out = np.broadcast_to(SN, P.shape)
    else: out = P - ref; out[..., 1] = 0
    sg = np.sign((N * out).sum(-1).sum()); N = N * sg; q['sg'] = sg; q['NG'] = N
    i = np.arange(w * h).reshape(h, w); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); T = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    X = P.reshape(-1, 3); fn = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = T[np.linalg.norm(fn, axis=1) > 1e-9]
    if ((np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]) * N.reshape(-1, 3)[T[:, 0]]).sum(1) < 0).mean() > .5: T = T[:, [0, 2, 1]]
    Pn, Nn, Un = [X], [N.reshape(-1, 3)], [code(q, U, Vv).reshape(-1, 2)]; Tn = [T]; o = w * h
    for e in q['edges']:
        line = dict(l=i[:, 0], r=i[:, -1], t=i[0], b=i[-1])[e]; inn = X[line] - N.reshape(-1, 3)[line] * q['thick']; m = len(line); side = dict(l=-du[:, 0], r=du[:, -1], t=-dv[0], b=dv[-1])[e]; side = side / np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-9)
        uu = code(q, U, Vv).reshape(-1, 2)[line]; Pn += [X[line], inn]; Nn += [side, side]; Un += [uu, uu + (code(q, np.array(.5), np.array(.5)) - uu) * .01]; k = np.arange(m - 1); t = np.concatenate([np.stack([k, k + 1, k + m + 1], 1), np.stack([k, k + m + 1, k + m], 1)]) + o
        Z = np.concatenate(Pn); f = np.cross(Z[t[:, 1]] - Z[t[:, 0]], Z[t[:, 2]] - Z[t[:, 0]]); t = t if (f * np.concatenate(Nn)[t[:, 0]]).sum() > 0 else t[:, [0, 2, 1]]; Tn.append(t); o += 2 * m
    Pn, Nn, Un, Tn = map(np.concatenate, (Pn, Nn, Un, Tn)); wt = q['w'](Pn); J, W = four(wt); add(part(q['to'], q['mat']), Pn, Nn, Un, J, W, Tn)
    if 'shut' in q: part(q['to'], q['mat']).morph[0][-len(Pn):] = shut(Pn, *q['shut'])
    count[q['to']] = count.get(q['to'], 0) + len(Tn)
    if q['mirror']:
        J, W = four(wt, True); f = np.array([-1, 1, 1]); to = q['to'] if q['mirror'] == 'self' else q['to'][:-1] + 'R'; add(part(to, q['mat']), Pn * f, Nn * f, Un, J, W, Tn[:, [0, 2, 1]])
print(count)

GILT = {q['F'].__name__ if hasattr(q['F'], '__name__') else '' for q in plates} & {'shield', 'cop', 'cu_main', 'brow'}      # (not his breast: an edge of bronze all round it made a bib of it)
BRONZE = np.array([.46, .335, .215])
# ------------------------------------------------------------------ what nothing can see
def scene(qs):
    o = np.cumsum([0] + [len(p.P) for p in qs]); M = trimesh.Trimesh(np.concatenate([p.P for p in qs]), np.concatenate([p.I + o[k] for k, p in enumerate(qs)]), process=False); return trimesh.ray.ray_pyembree.RayMeshIntersector(M)
def cone(n):
    i = np.arange(n) + .5; r = np.sqrt(i / n); t = np.pi * (1 + 5 ** .5) * i; return np.stack([r * np.cos(t), r * np.sin(t), np.sqrt(1 - r * r)], 1)
def basis(N):
    a = np.where(np.abs(N[:, :1]) < .7, [[1., 0, 0]], [[0, 1., 0]]); T = np.cross(a, N); T /= np.linalg.norm(T, axis=1, keepdims=True); return T, np.cross(N, T)
def sight(R, P, N, n=48, far=.4, off=.002, near=False):
    """How much of the sky over each point is open: 1 all of it. What is further than `far` does not count."""
    K = cone(n); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); T, B = basis(N); out = np.zeros(len(P))
    for a in range(0, len(P), 40000):
        s = slice(a, a + 40000); d = (K[:, 0, None, None] * T[s] + K[:, 1, None, None] * B[s] + K[:, 2, None, None] * N[s]); O = np.broadcast_to(P[s] + N[s] * off, d.shape); hit = np.ones(d.shape[:2]).ravel()
        loc, ri, ti = R.intersects_location(O.reshape(-1, 3), d.reshape(-1, 3), multiple_hits=False); L = np.linalg.norm(loc - O.reshape(-1, 3)[ri], axis=1); hit[ri] = (L > far) if near else np.clip(L / far, 0, 1) ** .8; out[s] = hit.reshape(d.shape[:2]).mean(0)
    return out
HEAD = [p for p in ps if p.name in ('Casque', 'Mask', 'Horns')]
def hidden(p, R, far, need, n=40):
    tri = p.P[p.I]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9); c = tri.mean(1); out = np.ones(len(tri), bool)
    for q in (c, *(tri[:, k] * .9 + c * .1 for k in range(3))): out &= sight(R, q, fn, n, far, .0008, near=True) <= 1 - need
    return out
def cull(qs, R, far, need):
    for p in qs:
        if p.morph: continue
        h = hidden(p, R, far, need); print(p.name, 'hidden', h.sum(), 'of', len(h)); keep(p, ~h)
cull([p for p in ps if p.name in ('Mask', 'Casque', 'Horns')], scene(HEAD + [part('Body', 'skin')]), .40, 1.)
R = scene([p for p in ps if p.mat in ('obsidian',) and 'Wing' not in p.name and p.name != 'Halo']); cull([part('Body', 'skin'), part('Leggings', 'skin')], R, .07, .80)
R = scene([p for p in ps if 'Wing' not in p.name and p.name not in ('Halo', 'Mantle', 'Skirt', 'Tabard')]); cull([part(n) for n in ('Breast', 'Belly', 'Carapace', 'Belt', 'Cuisses')], R, .10, 1.)
ps = [p for p in ps if len(p.I)]; print('triangles', sum(len(p.I) for p in ps))

# ------------------------------------------------------------------ room in the maps
# the texels a unit of the plates already there get
lead = [q for q in plates if q['lead'] is None]
occ = uvmask([p for p in ps if len(p.I)]); g = np.linspace(0, 1, 60); GU, GV = np.meshgrid(g, g)
for q in plates:
    du, dv, n = frame(q['F'], GU, GV); q['su'], q['sv'] = np.linalg.norm(du, axis=-1).mean(), np.linalg.norm(dv, axis=-1).mean()
def place(dens):
    o = occ.copy(); order = sorted(lead, key=lambda q: -(q['su'] * q['sv'] * q['dens'] ** 2))
    for q in order:
        w, h = [max(int(q[k] * dens * q['dens'] * (.5 if k == 'su' and q['sym'] else 1)) + 8, 16) for k in ('su', 'sv')]; best = None
        for rot in (0, 1):
            W, H = (w, h) if not rot else (h, w); I = np.pad(np.cumsum(np.cumsum(o, 0), 1), ((1, 0), (1, 0))); f = I[H:, W:] - I[:-H, W:] - I[H:, :-W] + I[:-H, :-W]; yx = np.argwhere(f == 0)
            if len(yx): best = (rot, *yx[0], W, H); break
        if best is None: return False
        q['rect'] = best; r, y, x, W, H = best; o[y:y + H, x:x + W] = True
    return True
dens = DEN * 1.0
while not place(dens): dens *= .93
# then each is given what room is left, the ones seen most first
o = occ.copy()
for q in lead: rr, y, x, W, H = q['rect']; o[y:y + H, x:x + W] = True; q['k'] = dens
for _ in range(4):
    for q in sorted(lead, key=lambda q: -q['dens'] * q['su'] * q['sv']):
        rr, y, x, W, H = q['rect']; o[y:y + H, x:x + W] = False
        for g2 in (1.35, 1.2, 1.1):
            k = q['k'] * g2
            if k > DEN * 1.1: continue
            w, h = [max(int(q[z] * k * q['dens'] * (.5 if z == 'su' and q['sym'] else 1)) + 8, 16) for z in ('su', 'sv')]; I = np.pad(np.cumsum(np.cumsum(o, 0), 1), ((1, 0), (1, 0))); done = False
            for rot in (0, 1):
                W2, H2 = (w, h) if not rot else (h, w); f = I[H2:, W2:] - I[:-H2, W2:] - I[H2:, :-W2] + I[:-H2, :-W2]; yx = np.argwhere(f == 0)
                if len(yx): q['rect'] = (rot, *yx[0], W2, H2); q['k'] = k; done = True; break
            if done: break
        rr, y, x, W, H = q['rect']; o[y:y + H, x:x + W] = True
print('plates', len(plates), 'texels a unit, from', round(dens), [(q['share'] or q['to'], int(q['k'] * q['dens'])) for q in lead])

for p in ps:
    p.new = p.UV[:, 0] > 5; p.id = np.where(p.new, p.UV[:, 0] // 10 - 1, -1).astype(int); p.v = p.UV[:, 1].copy()
    for k, q in enumerate(plates):
        m = p.new & (p.UV[:, 0] // 10 == k + 1)
        if m.any(): p.UV[m] = uv_of(q, p.UV[m, 0] % 10, p.UV[m, 1])

# ------------------------------------------------------------------ the maps
R = scene([p for p in ps if 'Wing' not in p.name and p.name != 'Halo']); base = None
noise = nd.gaussian_filter(rng.randn(S, S), 5); noise /= noise.std(); fine = nd.gaussian_filter(rng.randn(S, S), 1.2); fine /= fine.std()
for q in lead:
    r, y, x, W, H = q['rect']; yy, xx = np.mgrid[0:H, 0:W]; s, t = (xx + .5 - 4) / (W - 8), (yy + .5 - 4) / (H - 8); s, t = np.clip(s, 0, 1), np.clip(t, 0, 1); u, v = (s, t) if not r else (1 - t, s); half = .5 if q['sym'] else 1.; u = .5 + .5 * u if q['sym'] else u
    du, dv, N = frame(q['F'], np.clip(u, 1e-3, 1 - 1e-3), np.clip(v, 1e-3, 1 - 1e-3)); N = N * q['sg']; lu, lv = np.maximum(np.linalg.norm(du, axis=-1), .02), np.maximum(np.linalg.norm(dv, axis=-1), .02); det = q['detail'] or (lambda u, v, su, sv: 0 * u); hf = lambda a, b: det(np.clip(a, 0, 1), np.clip(b, 0, 1), q['su'], q['sv'])
    if (q['share'] or '').startswith('f_'):
        tex = q['share'][2:]; Lw = (q['sv'], q['su'] * .5); col, h, fire = paint_feather(tex, u, v, Lw); hu, hv = np.gradient(h, axis=1), np.gradient(h, axis=0); ps_, pt_ = (q['su'] / (W - 8), q['sv'] / (H - 8)) if not r else (q['sv'] / (W - 8), q['su'] / (H - 8)); ns, nt = -hu / ps_, -hv / pt_; l = np.sqrt(ns ** 2 + nt ** 2 + 1)
        nrm[y:y + H, x:x + W] = np.stack([.5 + .5 * ns / l, .5 - .5 * nt / l, np.ones_like(l)], -1); alb[y:y + H, x:x + W] = np.clip(plume * col[..., None] * np.array([.90, 1., 1.14]), 0, 1); fis[y:y + H, x:x + W] = 0; fis[y:y + H, x:x + W, 2] = fire * .9; continue
    e = .6 / max(W, H); h = hf(u, v); gu, gv = (hf(u + e, v) - hf(u - e, v)) / (2 * e) / lu, (hf(u, v + e) - hf(u, v - e)) / (2 * e) / lv
    ns, nt = (-gu, -gv) if not r else (-gv, gu); l = np.sqrt(ns ** 2 + nt ** 2 + 1); nrm[y:y + H, x:x + W, 0], nrm[y:y + H, x:x + W, 1] = .5 + .5 * ns / l, .5 - .5 * nt / l
    if q.get('bake'):      # (what the points' own normals are too few to say: the turn from one plane to the next)
        from scipy.interpolate import RegularGridInterpolator
        Nl = RegularGridInterpolator((q['v'], q['u']), q['NG'])(np.stack([v, u], -1)); Nl /= np.linalg.norm(Nl, axis=-1, keepdims=True); rec = lambda a, b: (lambda m: a - b * ((a * b).sum(-1) / np.maximum((b * b).sum(-1), 1e-12))[..., None])(0); gu3, gv3 = rec(du, dv), rec(dv, du); gu3, gv3 = gu3 / np.maximum((gu3 * gu3).sum(-1), 1e-8)[..., None], gv3 / np.maximum((gv3 * gv3).sum(-1), 1e-8)[..., None]
        Nt = N - (gu * lu)[..., None] * gu3 - (gv * lv)[..., None] * gv3; Nt /= np.linalg.norm(Nt, axis=-1, keepdims=True); Dn = Nt - (Nt * Nl).sum(-1, keepdims=True) * Nl
        Ps, Pt = (du / (W - 8), dv / (H - 8)) if not r else (dv / (W - 8), -du / (H - 8)); gs, gt = rec(Ps, Pt), rec(Pt, Ps); K_ = np.maximum(1 / np.maximum(np.linalg.norm(gs, axis=-1), 1e-7), 1 / np.maximum(np.linalg.norm(gt, axis=-1), 1e-7)); xs_, ys_ = (Dn * Ps).sum(-1) * K_, (Dn * Pt).sum(-1) * K_; m_ = np.maximum(1, np.hypot(xs_, ys_) / .96); nrm[y:y + H, x:x + W, 0], nrm[y:y + H, x:x + W, 1] = .5 + .5 * xs_ / m_, .5 - .5 * ys_ / m_
    P = q['F'](u, v); ao = np.ones((H, W)) if q['share'] else nd.gaussian_filter(sight(R, (P + N * .004).reshape(-1, 3), N.reshape(-1, 3), 48, .28).reshape(H, W), 1.2); cut = np.clip(-h / .003, 0, 1); ao = np.clip(ao * 1.08, 0, 1) * (1 - .45 * cut); nrm[y:y + H, x:x + W, 2] = ao
    col = (suit if q['mat'] == 'skin' else tone) * (1 + .05 * noise[y:y + H, x:x + W] + .02 * fine[y:y + H, x:x + W])[..., None]; edge = np.clip(h / .004, 0, 1)[..., None]; col = col * (1 + (.14 * edge if q['mat'] != 'skin' else 0)) * (1 - .3 * cut[..., None]); gl = smooth(.0022, .0034, h)[..., None] * (getattr(q['F'], '__name__', '') in GILT or (q['to'] == 'Belt')) if q['share'] != 'ring' else np.clip(-h / .0045, 0, 1)[..., None] * .9; alb[y:y + H, x:x + W] = np.clip(col + (BRONZE * (1 + .16 * noise[y:y + H, x:x + W] + .08 * fine[y:y + H, x:x + W])[..., None] - col) * gl, 0, 1); fis[y:y + H, x:x + W] = 0
    if q.get('fis'): fis[y:y + H, x:x + W, 0] = q['fis'](u, v)
    if q['share'] == 'ring': fis[y:y + H, x:x + W, 0] = (lambda c: smooth(.31, .39, c) * (1 - smooth(.57, .65, c)))(np.abs(v * 2 - 1)) * (.68 + .13 * np.clip(nd.gaussian_filter(noise, 8)[y:y + H, x:x + W] * 4, -1, 1))      # (coals in its channel)
def relax_normals(p, n=10, ang=.80):
    """Each point's normal drawn to its neighbours', but not over an edge."""
    _, inv = np.unique(np.concatenate([p.P.round(4), (p.N * 4).round()], 1), axis=0, return_inverse=True); inv = inv.ravel(); N = np.zeros((inv.max() + 1, 3)); np.add.at(N, inv, p.N); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); t = inv[p.I]; e = np.concatenate([t[:, :2], t[:, 1:], t[:, ::2]]); e = np.unique(np.sort(e, 1), axis=0)
    for _ in range(n): k = ((N[e[:, 0]] * N[e[:, 1]]).sum(1) > ang)[:, None]; A = N * 1.; np.add.at(A, e[:, 0], N[e[:, 1]] * k); np.add.at(A, e[:, 1], N[e[:, 0]] * k); N = A / np.linalg.norm(A, axis=1, keepdims=True)
    p.N = N[inv]
for nm, rel, flat in (('Carapace', 8, 0), ('HipBlades', 6, 0), ('Pauldron', 6, 0), ('VambraceL', 6, 0), ('ArmPlateR', 4, 0)):
    p = part(nm); old_ = ~p.new[p.I[:, 0]]; s_ = glb.Part(); s_.UV, s_.I = p.UV, p.I[old_]; im = Image.new('L', (S, S)); dr = ImageDraw.Draw(im)
    for t in s_.UV[s_.I] * S: dr.polygon([tuple(x) for x in t], fill=255, outline=255)
    m = np.asarray(im) > 0; f = m.astype(float); g_ = nd.gaussian_filter(f, 11) + 1e-6; xy = nrm[..., :2] * 2 - 1; burn = np.clip(nd.gaussian_filter(nd.grey_dilation(fis.max(-1) * m, 9), 4) * 3, 0, 1)
    for c in range(2): low = nd.gaussian_filter(xy[..., c] * f, 11) / g_; xy[..., c] = np.where(m, xy[..., c] - low * (.55 if nm == 'Belly' else .92) * (1 - burn), xy[..., c])
    quiet = np.hypot(xy[..., 0], xy[..., 1]); k = (smooth(*((.02, .09) if nm == 'Belly' else (.05, .20)), quiet) * (1 - burn) + burn)[..., None]; nrm[..., :2] = np.where(m[..., None], .5 + .5 * xy * k, nrm[..., :2])      # (what is faint is only unevenness; what is cut stays)
    Lm = alb.mean(-1); md = np.median(Lm[m]); ratio = Lm / md; trim = nm in ('Pauldron', 'VambraceL'); tgt = np.where(ratio > 1, 1 + (ratio - 1) * .25, ratio) * (min(1, .140 / md)); new = alb * (tgt / np.maximum(ratio, 1e-3))[..., None]
    if trim: e_ = smooth(1.30, 1.75, ratio)[..., None]; new = new + (BRONZE * (1 + .14 * noise)[..., None] - new) * e_
    alb = np.where(m[..., None], np.clip(new, 0, 1), alb); relax_normals(p, rel)
    if flat:      # (each side of his breast all but one plane, with a soft turn at its rim: a dome mirrors a round spot)
        for sd in (p.P[:, 0] > 0, p.P[:, 0] <= 0):
            mn = p.N[sd & (p.N[:, 2] > .35)].mean(0); mn /= np.linalg.norm(mn); d = (p.N @ mn); w_ = flat * smooth(.35, .80, d)[:, None] * sd[:, None]; N_ = p.N * (1 - w_) + mn * w_; p.N = N_ / np.linalg.norm(N_, axis=1, keepdims=True)
    print(nm, 'clean; alb', round(float(md), 3))
# his slit: a hotter heart, in a socket burnt dark
m = uvmask([D[('Mask', 'mask')]], 2); f = fis[..., 0] * m; wide = np.clip(nd.gaussian_filter(nd.grey_dilation(f, 5), 1.0) * 1.5, 0, 1); fis[..., 0] = np.where(m, np.maximum(f, wide), fis[..., 0]); soot = nd.gaussian_filter(nd.grey_dilation(f, 25), 5); alb *= (1 - .75 * np.clip(soot * 1.6, 0, 1) * m)[..., None]; nrm[..., 2] *= 1 - .55 * np.clip(soot * 1.6, 0, 1) * m * (wide < .4)
# the shadows of the old parts that came out black, or that stand somewhere else now
def texels(p):
    """Every texel of a part: where it is, its point and its normal."""
    out = []
    for t in p.I:
        a, b, c = p.UV[t] * S - .5; lo = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; hi = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1; xs, ys = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        w1 = ((xs - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (ys - a[1])) / d; w2 = ((b[0] - a[0]) * (ys - a[1]) - (xs - a[0]) * (b[1] - a[1])) / d; w0 = 1 - w1 - w2; m = (w0 > -.15) & (w1 > -.15) & (w2 > -.15)
        B = np.clip(np.stack([w0[m], w1[m], w2[m]], 1), 0, 1); B /= B.sum(1, keepdims=True); out.append(np.concatenate([xs[m][:, None], ys[m][:, None], B @ p.P[t], B @ p.N[t]], 1))
    return np.concatenate(out)
for p in ps:
    if (p.name, p.mat) in (('Belt', 'obsidian'), ('Tabard', 'obsidian'), ('GreaveL', 'obsidian'), ('GreaveR', 'obsidian')):
        old_only = ~p.new[p.I[:, 0]]
        if not old_only.any(): continue
        s = glb.Part(); s.P, s.N, s.UV, s.I = p.P, p.N, p.UV, p.I[old_only]
        t = texels(s); X, Y = np.clip(t[:, 0].astype(int), 0, S - 1), np.clip(t[:, 1].astype(int), 0, S - 1); before = nrm[Y, X, 2].mean(); nrm[Y, X, 2] = np.clip(sight(R, t[:, 2:5] + t[:, 5:] * .003, t[:, 5:], 48, .25) * 1.08, 0, 1); print(p.name, 'shadow', round(float(before), 2), '->', round(float(nrm[Y, X, 2].mean()), 2))
b = part('Body', 'skin'); t = texels(b); X, Y = np.clip(t[:, 0].astype(int), 0, S - 1), np.clip(t[:, 1].astype(int), 0, S - 1); k = (t[:, 2] < 0) * smooth(.45, .95, b.ch[cKDTree(b.P).query(t[:, 2:5])[1]].ravel() if b.ch is not None else 0 * t[:, 2]) * np.clip(1 - fis[Y, X].max(1) * 2, 0, 1); alb[Y, X] *= (1 + k * (3.0 + 1.1 * np.clip(noise[Y, X], -1.5, 1.5) + .5 * np.clip(fine[Y, X], -1.5, 1.5)))[:, None]     # (his bare arm, charred: pale with ash where it is not cracked)
# his bare hand: charred through, the char broken into plates, pale with ash where they stand out, embers in the cracks towards his fingers
h = part('HandR', 'skin'); t = texels(h); X, Y = np.clip(t[:, 0].astype(int), 0, S - 1), np.clip(t[:, 1].astype(int), 0, S - 1); Q = t[:, 2:5]; far = smooth(0, 1, (h.P[:, 0].max() - Q[:, 0]) / np.ptp(h.P[:, 0])); r5 = np.random.RandomState(12); lo, hi = h.P.min(0) - .02, h.P.max(0) + .02
def cells(Q, size, wob):
    G = np.stack(np.meshgrid(*[np.arange(a, b, size) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3); G = G + r5.uniform(-.42, .42, G.shape) * size; W_ = Q + wob * np.stack([np.sin(Q[:, (k + 1) % 3] * 190 + k) for k in range(3)], 1); d, i = cKDTree(G).query(W_, k=2); return d[:, 1] - d[:, 0], r5.uniform(0, 1, len(G))[i[:, 0]]
g, tone_ = cells(Q, .034, .0022); g2, t2 = cells(Q, .013, .0010); w0 = smooth(0, .10, far); crack = np.exp(-(g / .0028) ** 2) * w0; fine2 = np.exp(-(g2 / .0011) ** 2) * w0 * .45; hgt = np.zeros((S, S)); hgt[Y, X] = .0030 * np.clip(g / .008, 0, 1) ** .6 * w0 - .0010 * fine2 + .0010 * tone_ * w0; mk_ = np.zeros((S, S), bool); mk_[Y, X] = True; hgt = nd.gaussian_filter(hgt, .7)
a0 = np.linalg.norm(np.cross(h.P[h.I[:, 1]] - h.P[h.I[:, 0]], h.P[h.I[:, 2]] - h.P[h.I[:, 0]]), axis=1).sum(); uv_ = h.UV[h.I] * S; a1 = np.abs((uv_[:, 1, 0] - uv_[:, 0, 0]) * (uv_[:, 2, 1] - uv_[:, 0, 1]) - (uv_[:, 1, 1] - uv_[:, 0, 1]) * (uv_[:, 2, 0] - uv_[:, 0, 0])).sum(); px_ = np.sqrt(a0 / a1); inner = nd.binary_erosion(mk_, iterations=2); hx, hy = np.gradient(hgt, axis=1) / px_, np.gradient(hgt, axis=0) / px_; print('hand: texels a unit', round(1 / px_))
n0 = nrm[..., :2] * 2 - 1; n1 = np.stack([n0[..., 0] - hx, n0[..., 1] + hy], -1); n1 /= np.maximum(1, np.linalg.norm(n1, axis=-1, keepdims=True) / .9); nrm[..., :2] = np.where(inner[..., None], .5 + .5 * n1, nrm[..., :2])
ash = (1 + w0 * (4.4 + 4.2 * tone_ + 1.6 * t2)) * (1 - .75 * crack) * (1 - fine2 * .6); alb[Y, X] = np.clip(alb[Y, X] * ash[:, None] * np.array([.92, 1., 1.08]), 0, 1); nrm[Y, X, 2] *= 1 - .5 * crack; fis[Y, X, 0] = np.maximum(fis[Y, X, 0], np.clip(crack * (.10 + .62 * smooth(.25, .95, far)) * (.5 + .5 * tone_), 0, .8))
# what shares a piece of the maps has its shadows in its points (the colour's fourth number); feathers, dark at their roots and where others lie over them
for p in ps:
    if p.mat == 'metal_feather':
        R2 = scene([p, part('WingArm' + p.name[-1])]); occl = (sight(R2, p.P, p.N, 32, .10, .006) + sight(R2, p.P, -p.N, 32, .10, .006)) / 2; k = (.88 + .20 * np.random.RandomState(4).rand(len(plates)) )[p.id] * np.array([q.get('tier') or 1. for q in plates])[p.id]; p.C[:, 3] = np.clip((.36 + .64 * smooth(.02, .62, p.v)) * k * (.50 + .50 * np.clip(occl * 1.35, 0, 1)), .12, 1)
    else:
        m = np.array([i >= 0 and bool(plates[i]['share']) for i in p.id])
        if m.any(): p.C[m, 3] = np.clip(sight(R, p.P[m] + p.N[m] * .003, p.N[m], 64, .20) * 1.10, .1, 1)
# nothing pale between the pieces, to come in when he is far off
used = uvmask(ps, 0); i = nd.distance_transform_edt(~used, return_distances=False, return_indices=True); alb, nrm, fis = alb[tuple(i)], nrm[tuple(i)], fis[tuple(i)]
for k in sorted(set(range(len(doc[0]['meshes']))) - {p.mesh for p in ps}, reverse=True):      # (a part that is no more)
    doc[0]['meshes'].pop(k); bad = [i for i, n in enumerate(doc[0]['nodes']) if n.get('mesh') == k]
    for n in doc[0]['nodes']:
        if n.get('mesh') == k: del n['mesh']; n.pop('skin', None)
        elif n.get('mesh', -1) > k: n['mesh'] -= 1
    for p in ps: p.mesh -= p.mesh > k
HI = JN.index('Head')
for p in ps:
    if p.name == 'Halo': continue
    w = (p.W * (p.J == HI)).sum(1)[:, None]; w = w / max(p.W[0].sum(), 1e-9)
    if w.max() > 0: p.P = p.P + w * (p.P - np.array([0, 2.36, 0])) * np.array([HS, HS * .75, HS])
print('size', glb.save(doc, ps, OUT + '/orvane_model.glb'))
put = lambda a, n, **k: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/orvane_model_{n}.webp', method=6, use_sharp_yuv=True, **k)
put(alb, 'alb', quality=88); put(nrm, 'nrm', quality=94); put(nd.zoom(fis, (.5, .5, 1), order=1), 'fis', quality=90); print({k: os.path.getsize(f'{OUT}/orvane_model_{k}.webp') for k in ('alb', 'nrm', 'fis')})
W = [p for p in ps if 'Wing' not in p.name and p.name != 'Halo']
glb.look(W, OUT + '/head.png', [((-.6, .15, -1), (0, 2.45, 0), .8), ((1, 0, 0), (0, 2.45, 0), .8), ((.5, -.15, 1), (0, 2.45, 0), .8), ((0, .1, -1), (0, 2.3, 0), 1.0)])
h = part('HandL'); P_ = h.P; h.P = h.P + h.morph[0]; glb.look([h, part('VambraceL')], OUT + '/fist.png', [((0, 1, .4), P_.mean(0), .34), ((.3, .3, 1), P_.mean(0), .34), ((0, -1, .2), P_.mean(0), .34), ((1, .1, .3), P_.mean(0), .34)]); h.P = P_; hc = h.P.mean(0); glb.look([h, part('VambraceL')], OUT + '/hand.png', [((0, 1, .4), hc, .34), ((.3, .3, 1), hc, .34), ((0, -1, .2), hc, .34), ((1, .4, .5), hc, .34)]); glb.look([part('WingL', 'metal_feather'), part('WingArmL')], OUT + '/wing.png', [((0, 0, 1), (1.3, 2.5, -.3), 2.8), ((0, 0, -1), (1.3, 2.5, -.3), 2.8), ((.2, -1, .5), (1.3, 2.5, -.3), 2.8), ((0, 0, 1), (.8, 2.3, -.3), .9)], 900); glb.look([p for p in ps if p.name in ('Mask', 'Casque', 'Horns', 'Body')], OUT + '/mask.png', [((0, 0, 1), (0, 2.5, 0), .55), ((.6, 0, 1), (0, 2.5, 0), .55), ((1, -.1, .3), (0, 2.5, 0), .55), ((.2, -.6, 1), (0, 2.5, 0), .55)], 800)
glb.look(ps, OUT + '/legs.png', [((.5, .1, 1), (0, .5, 0), 1.2), ((1, 0, 0), (.1, .5, 0), 1.2), ((.5, .5, 1), (.17, .12, .1), .55), ((-.6, .1, -1), (0, .5, 0), 1.2)])
glb.look([p for p in ps if p.name != 'Halo'], OUT + '/back.png', [((-.5, .1, -1), (0, 1.6, 0), .9), ((1, .1, -.2), (0, 1.5, 0), .9), ((-.4, .2, -1), (.15, 2.2, 0), .9), ((.3, .1, 1), (.2, 2.2, 0), .9)])

glb.look([p for p in ps if 'Wing' not in p.name and p.name not in ('Halo', 'HandL', 'HandR', 'VambraceL', 'ArmPlateR')], OUT + '/chest.png', [((0, .1, 1), (0, 1.92, 0), .72), ((.8, .1, .8), (0, 1.92, 0), .72), ((-.8, .1, .8), (0, 1.92, 0), .72)], 1000)
