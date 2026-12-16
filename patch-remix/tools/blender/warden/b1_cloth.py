"""His clothes: coat, cape, trousers, sleeves, vest, shirt, lapels, collar, hood, scarf."""
# === the skirts of his coat: three chains of joints a side (front, side, back)
CHQ = {'F': .13, 'S': .48, 'B': .86}; CHY = [1.02, .80, .58, .36]
def wskirt(Vv, q, left):
    """q: 0 the front edge .. 1 the slit; left: +1 his left half"""
    y = Vv[:, 2]; hq = hats(q, [CHQ['F'], CHQ['S'], CHQ['B']]); hy = hats(y, [1.045, .90, .69, .47]); out = {'Hips': hy[0]}; share = np.clip((q - .86) / .14, 0, 1) * smooth(y, .74, .86) * .5      # (above the slit the two halves' back chains share the middle)
    thigh = .22 * smooth(y, .98, .85) * smooth(y, .40, .62) * (1 - .8 * smooth(q, .35, .75))
    for L, k in (('L', 1), ('R', -1)):
        m = 1 - share if left == k else share
        for c, hh in zip('FSB', hq):
            for i in range(3): out[f'Tail{L}{c}{i + 1}'] = hy[i + 1] * hh * m
    out = {b: x * (1 - thigh) for b, x in out.items()}; out[('Left' if left > 0 else 'Right') + 'UpLeg'] = thigh; return out
d = np.load(os.path.join(WORK, 'sim_skirt.npz')); SK = d['P']; js, mid = int(d['js']), int(d['mid'])
L_, R_ = blur(SK[:, :mid + 1]), blur(SK[:, mid + 1:]); c_ = (L_[:js + 1, -1] + R_[:js + 1, 0]) / 2; L_[:js + 1, -1] = c_; R_[:js + 1, 0] = c_
for nm, Pg, k in (('CoatL', L_, 1), ('CoatR', R_, -1)):
    nv, nu = Pg.shape[:2]; U, Vm = lens(Pg); q = np.broadcast_to(np.linspace(0, 1, nu)[None], (nv, nu)); q = q if k > 0 else q[:, ::-1]; df = U if k > 0 else U[:, -1:] - U; ds = (U[:, -1:] - U) if k > 0 else U
    ds = np.hypot(ds, np.maximum(0, (js - np.arange(nv))[:, None] * .01)); at = np.stack([df, ds, Vm, Vm[-1:] - Vm, q, np.broadcast_to(np.linspace(0, 1, nv)[:, None], (nv, nu))], -1)
    iu = pick(nu, 25); iv = np.unique(np.r_[0, 3, pick(nv - 8, 13) + 7, nv - 1]); Q = q[np.ix_(iv, iu)].ravel()
    cloth(nm, 'coat', Pg, iu, iv, (lambda Vv, Q=Q, k=k: wskirt(Vv, Q, k)), thick=.0045, lining='coatin', att=at, dens=1.0, ldens=.6)
    s = 'L' if k > 0 else 'R'
    for c in 'FSB':
        col = Pg[:, int(round((CHQ[c] if k > 0 else 1 - CHQ[c]) * (nu - 1)))]; pts = [np.array([np.interp(-y_, -col[:, 2], col[:, a_]) for a_ in range(2)] + [max(y_, col[:, 2].min())]) for y_ in CHY]
        for j in range(3): EXTRA.append((f'Tail{s}{c}{j + 1}', 'Hips' if j == 0 else f'Tail{s}{c}{j}', pts[j], pts[j + 1]))
# === the cape
def wcape(Vv, v):
    x = Vv[:, 0]; ax = np.abs(x); back = smooth(Vv[:, 1], .02, .11) * smooth(ax, .235, .15); d_ = smooth(v, .2, 1); cb = back * d_ * .85; armk = smooth(ax, .13, .25) * smooth(v, .2, .85) * .60 * (1 - cb); sh = smooth(ax, .06, .16) * .62 * (1 - cb) * (1 - armk)
    lf = smooth(x, -.03, .03); rest = 1 - cb - armk - sh; n = smooth(Vv[:, 2], 1.48, 1.53) * .3
    return {'CapeL': cb * lf, 'CapeR': cb * (1 - lf), 'LeftArm': armk * (x > 0), 'RightArm': armk * (x <= 0), 'LeftShoulder': sh * (x > 0), 'RightShoulder': sh * (x <= 0), 'Spine2': rest * (1 - n), 'Neck': rest * n}
Pg = blur(np.load(os.path.join(WORK, 'sim_cape.npz'))['P'], 4); nv, nu = Pg.shape[:2]; v_ = np.linspace(0, 1, nv)[:, None]; Pg[..., 0] *= 1 + .07 * smooth(v_, .25, 1); Pg[..., 1] += .012 * smooth(v_, .35, 1) * smooth(Pg[..., 1], .02, .08); U, Vm = lens(Pg); q = np.abs(np.linspace(-1, 1, nu)); at = np.stack([np.minimum(U, U[:, -1:] - U), np.broadcast_to(q, (nv, nu)), Vm, Vm[-1:] - Vm, np.broadcast_to(np.linspace(0, 1, nu), (nv, nu)), np.broadcast_to(np.linspace(0, 1, nv)[:, None], (nv, nu))], -1)
c = nu // 2; nk = int(round(.105 * c)); e_ = pick(c - nk + 1, 18); iu = np.unique(np.r_[e_, c - nk // 2, c, c + nk // 2, nu - 1 - e_]); iv = pick(nv, 10); vq = np.repeat(np.linspace(0, 1, nv)[iv], len(iu))
cloth('Cape', 'cape', Pg, iu, iv, (lambda Vv, vq=vq: wcape(Vv, vq)), thick=.0045, lining='capein', att=at, dens=1.1, ldens=.45)
for k, s in ((1, 'L'), (-1, 'R')): i = int(c - k * c * .28); EXTRA.append((f'Cape{s}', 'Spine2', Pg[int(nv * .25), i], Pg[-1, i]))
# === trousers and sleeves (his left; the right is its mirror)
d = np.load(os.path.join(WORK, 'sim_trouser.npz')); k_ = smooth(d['P'][..., 2], .80, .87)[..., None] * smooth(d['P'][..., 0], .075, .04)[..., None]; Pg = blur(lerp(d['P'], d['P0'], k_), 3, True); nv, nu = Pg.shape[:2]      # (no sag between his legs)
Pg[..., 0] = np.where((Pg[..., 2] > .80) & (Pg[..., 0] < .022), np.maximum(0, (Pg[..., 0] - .005) * 1.3), Pg[..., 0])      # (his legs meet)
c_ = np.array([.09, 0]); r_ = Pg[..., :2] - c_; l_ = np.linalg.norm(r_, axis=2); Pg[..., :2] = c_ + r_ * lerp(1, np.minimum(l_, .058) / l_, smooth(Pg[..., 2], .462, .438))[..., None]      # (inside the boot's cuff)
cloth('Trouser', 'trouser', Pg, pick(nu + 1, 17)[:-1], np.unique(np.r_[0, pick(nv - 6, 13) + 3, nv - 1]), wleg, closed=True, mirror=True, dens=.8)
Pg = blur(np.load(os.path.join(WORK, 'sim_sleeve.npz'))['P'], 1, True); nv, nu = Pg.shape[:2]
E_, H_ = P['LeftForeArm'], P['LeftHand']; ax = unit(H_ - E_); LF = np.linalg.norm(H_ - E_); dors = W['LeftForeArm'] @ g(0, 1, 0); dors = unit(dors - ax * dors.dot(ax))
BRAC = lambda t: np.interp(t, [-.12, .1, .2, .45, .75, .93, .99], [.0585, .0575, .0550, .0485, .0415, .0385, .0390])
q_ = Pg - E_; t_ = q_ @ ax / LF; rad = q_ - (q_ @ ax)[..., None] * ax; rl = np.linalg.norm(rad, axis=2); pk = np.clip(rad @ dors / rl, 0, 1) ** 3; lim = BRAC(t_) - .0065; inb = smooth(t_ - (.20 - .22 * pk), -.05, .03); Pg = Pg + rad * ((np.minimum(rl, lim) / rl * lerp(1, .72, smooth(t_, .80, .90)) - 1) * inb)[..., None]      # (held in where the bracer goes over it)
A_ = P['LeftArm']; h_ = smooth(Pg[..., 2], 1.405, 1.450) * smooth(Pg[..., 0], .13, .16); Pg = Pg + (np.array([A_[0] - .02, A_[1], A_[2] - .03]) - Pg) * (.13 * h_)[..., None]      # (under the cape: well under it)
cloth('Sleeve', 'sleeve', Pg, pick(nu + 1, 15)[:-1], pick(nv, 14), warm, closed=True, mirror=True, dens=.9)
# === the trunk: coat, vest, shirt
def creases(a, y, k=1.): return k * .0025 * noise3(np.stack([np.ravel(a) / 26., np.ravel(y) * 14, np.ravel(y) * 0 + 3], -1), 5).reshape(np.shape(a))
def coat_fn(U, Vv): a = lerp(22, 338, U); y = lerp(1.50, 1.075, Vv); return ring(a, y, .013 - .010 * smooth(y, 1.425, 1.465) * smooth(np.abs(((a + 180) % 360) - 180), 58, 80) + creases(a, y, 1.6) + .0035 * smooth(y, 1.15, 1.10))
cloth('CoatBody', 'coatbody', surf(coat_fn, 121, 50), pick(121, 33), pick(50, 8), wtrunk, dens=.8)
def vest_fn(U, Vv):
    a = lerp(-82, 82, U); x = np.abs(a) / 82; y0 = 1.378 + .10 * np.clip(x / .45, 0, 1) ** .85; bot = np.interp(np.abs(a), [0, 4, 17, 34, 60, 82], [1.0, .992, .935, .985, 1.02, 1.03]); y = lerp(y0, bot, Vv); ac = 20 - 3 * Vv; return ring(a, y, .006 + creases(a, y, .8) + .012 * smooth(y, 1.06, .96) + .0024 * smooth(a, ac + .9, ac - .9))
cloth('Vest', 'vest', surf(vest_fn, 97, 70), np.unique(np.r_[pick(97, 23), 48, 58, 38]), pick(70, 14), wtrunk, thick=.004, lining='vestin', dens=1.15, ldens=.2)
cloth('Shirt', 'shirt', surf(lambda U, Vv: ring(lerp(-60, 60, U), lerp(1.525, 1.36, Vv), .002 + .003 * smooth(Vv, 0, .2) - .010 * smooth(Vv, .62, .86) - .008 * smooth(Vv, .42, .62) * smooth(np.abs(lerp(-60, 60, U)), 14, 24)), 41, 30), pick(41, 11), pick(30, 6), wtrunk, dens=.8)
# === lapels: faced in violet, edged in gold, over the coat's front
def lapel_fn(U, Vv):
    y = lerp(1.515, 1.135, Vv); xi = np.interp(-y, [-1.515, -1.47, -1.40, -1.30, -1.20, -1.135], [.060, .074, .088, .080, .064, .056]); xo = np.interp(-y, [-1.515, -1.482, -1.450, -1.43, -1.38, -1.30, -1.20, -1.135], [.118, .140, .166, .158, .153, .128, .086, .062]); x = lerp(xi, xo, U)
    rx = ring(np.full(np.shape(y), 90.), y)[..., 0]; return ring(np.degrees(np.arcsin(np.clip(x / (rx + .03), -1, 1))), y, .016 + .010 * np.sin(np.pi * np.clip(U * .9 + .1, 0, 1)) + .006 * U)
cloth('Lapel', 'lapel', surf(lapel_fn, 25, 70), pick(25, 5), np.unique(np.r_[pick(70, 12), 5, 9, 12, 15]), wtrunk, thick=.005, lining='lapelin', mirror=True, dens=1.2, ldens=.3)
# === the collar: stands high round his hood, its points thrown out (rows from its foot up; columns from the front back)
COL = G([[(.055, 1.497, .108), (.088, 1.497, .088), (.112, 1.500, .030), (.108, 1.503, -.055), (.060, 1.500, -.100), (0, 1.500, -.108)],
         [(.094, 1.520, .122), (.124, 1.520, .094), (.140, 1.520, .025), (.128, 1.518, -.070), (.068, 1.514, -.118), (0, 1.512, -.126)],
         [(.136, 1.540, .126), (.154, 1.537, .088), (.158, 1.532, .014), (.134, 1.526, -.084), (.076, 1.526, -.134), (0, 1.523, -.140)],
         [(.170, 1.562, .116), (.178, 1.554, .074), (.172, 1.544, .000), (.142, 1.535, -.092), (.082, 1.538, -.146), (0, 1.533, -.150)]])
s = np.linspace(0, 1, 101); Pg = catmull(COL, 1 - np.abs(s - .5) * 2 if False else 1 - np.abs(1 - 2 * s), np.linspace(1, 0, 22)); Pg[:, s > .5, 0] *= -1
cloth('Collar', 'collarout', Pg, pick(101, 25), pick(22, 6), lambda Vv: {'Neck': np.full(len(Vv), .35), 'Spine2': np.full(len(Vv), .65)}, thick=.005, lining='collarin', dens=.9, ldens=1.2)
# === the hood (rows from its rim back; columns from its foot up to the seam over his crown)
HN = G([[(0.078, 1.500, 0.050), (0.106, 1.562, 0.010), (0.107, 1.628, 0.016), (0.098, 1.695, 0.058), (0.072, 1.749, 0.116), (0.000, 1.780, 0.148)],
        [(0.096, 1.500, 0.030), (0.121, 1.564, -0.010), (0.120, 1.636, -0.004), (0.108, 1.714, 0.038), (0.077, 1.772, 0.092), (0.000, 1.804, 0.116)],
        [(0.108, 1.505, -0.004), (0.123, 1.570, -0.032), (0.120, 1.650, -0.026), (0.108, 1.740, 0.000), (0.074, 1.801, 0.036), (0.000, 1.835, 0.050)],
        [(0.112, 1.512, -0.048), (0.122, 1.578, -0.055), (0.115, 1.660, -0.055), (0.100, 1.750, -0.043), (0.065, 1.809, -0.029), (0.000, 1.847, -0.021)],
        [(0.102, 1.514, -0.096), (0.107, 1.580, -0.108), (0.098, 1.660, -0.108), (0.081, 1.732, -0.095), (0.051, 1.775, -0.090), (0.000, 1.801, -0.087)],
        [(0.061, 1.510, -0.130), (0.071, 1.574, -0.147), (0.063, 1.656, -0.146), (0.051, 1.716, -0.130), (0.028, 1.753, -0.123), (0.000, 1.768, -0.119)],
        [(0.000, 1.503, -0.141), (0.000, 1.568, -0.162), (0.000, 1.652, -0.157), (0.000, 1.708, -0.148), (0.000, 1.738, -0.141), (0.000, 1.750, -0.136)]])
def hood_half(nu, nv):
    H = catmull(HN, np.linspace(0, 1, nu), np.linspace(0, 1, nv)); U, Vv = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); N = np.cross(np.gradient(H, axis=1), np.gradient(H, axis=0)); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    if N[nv // 2, nu // 2, 0] < 0: N = -N
    # (it falls in folds from behind his jaw to the nape, deep at the foot and gone at the top; a softer roll over the crown)
    env = smooth(U, .62, .15) * smooth(Vv, .12, .3) * smooth(Vv, 1.0, .85); y = H[..., 2]; f = .0040 * np.sin((y - 1.5) * 70 + Vv * 5.2) * env + .0022 * np.sin((y - 1.5) * 105 - Vv * 6.5 + 1) * env * smooth(U, .45, .2)
    f += .003 * np.sin(Vv * 14 + U * 4) * smooth(U, .5, .75) * smooth(U, 1, .85) * smooth(Vv, .15, .35) * smooth(Vv, .95, .7); return H + N * f[..., None]
nu, nv = 61, 73; HL = hood_half(nu, nv); full = np.concatenate([HL, (HL * [-1, 1, 1])[:, ::-1][:, 1:]], 1); n2 = full.shape[1]
cN = full - np.array([0, .01, 1.69]); cN /= np.linalg.norm(cN, axis=2, keepdims=True); full = full + cN * (noise3(full.reshape(-1, 3) * 9, 3).reshape(nv, n2) * .0035 * smooth(np.arange(nv)[:, None] / (nv - 1), .05, .3))[..., None]       # (no two sides of a cloth alike)
full = facing(full, np.array([0, 0, 1.69])); sd = np.abs(np.linspace(-1, 1, n2)); U, Vm = lens(full)
at = np.stack([np.abs(U - U[:, n2 // 2:n2 // 2 + 1]), np.minimum(U, U[:, -1:] - U), Vm, Vm[-1:] - Vm, np.broadcast_to(1 - sd, (nv, n2)), np.broadcast_to(np.linspace(0, 1, nv)[:, None], (nv, n2))], -1)
def whood(Vv): h = smooth(Vv[:, 2], 1.505, 1.630); h = np.clip(h + .25 * smooth(-Vv[:, 1], -.02, .09) * h * (1 - h), 0, 1); return {'Head': h, 'Neck': (1 - h) * .6, 'Spine2': (1 - h) * .4}
cloth('Hood', 'hood', full, pick(n2, 33), np.unique(np.r_[0, 4, pick(nv - 10, 12) + 8, nv - 1]), whood, thick=.0055, lining='hoodin', att=at, dens=1.25, ldens=.8)
# === the scarf at his throat: wound once, knotted, its tail tucked into the vest; the points of his shirt's collar over it
def band(U, Vv): a = U * 360 + 180; y = lerp(1.556, 1.486, Vv) + .006 * np.cos(np.radians(a)) - .012 * smooth(np.cos(np.radians(a)), .3, 1) * Vv; r = .0735 + .010 * np.sin(np.pi * Vv) + .0035 * np.sin(Vv * 15 + a * .035) + .006 * Vv; s, c = np.sin(np.radians(a)), np.cos(np.radians(a)); return np.stack([s * r * .98, .012 - c * r * 1.12 - .010 * (c > 0) * c, y], -1)
cloth('Neckcloth', 'cravat', surf(band, 73, 25)[:, :-1], pick(73, 21)[:-1], pick(25, 5), lambda Vv: {'Neck': np.full(len(Vv), .75), 'Spine2': np.full(len(Vv), .25)}, closed=True, dens=.9)
def blob(c, r, nu, nv, fn=None):
    def f(U, Vv): a = U * 2 * np.pi; b = np.pi * lerp(.02, .98, Vv); n = np.stack([np.sin(b) * np.sin(a), -np.sin(b) * np.cos(a), np.cos(b)], -1); k = 1 if fn is None else fn(U, Vv)[..., None]; return np.asarray(c) + n * np.asarray(r) * k
    return surf(f, nu, nv)
wchest = lambda Vv: {'Spine2': np.full(len(Vv), .8), 'Neck': np.full(len(Vv), .2)}
cloth('Knot', 'cravat', blob(g(0, 1.494, .112), (.0215, .0145, .0205), 41, 25, lambda U, Vv: 1 + .035 * np.sin(U * 2 * np.pi * 3 + Vv * 3.5) * np.sin(np.pi * Vv))[:, :-1], pick(41, 13)[:-1], pick(25, 8), wchest, closed=True, dens=1.2)
def ctail(U, Vv):
    y = lerp(1.488, 1.362, Vv); x = (U - .5) * 2 * np.interp(Vv, [0, .12, .5, .8, 1], [.012, .019, .029, .030, .003]); d_ = ring(np.degrees(np.arcsin(np.clip(x / .18, -1, 1))), y, 0)[..., 1]
    d_ = d_ - np.interp(Vv, [0, .15, .5, 1], [.004, .016, .014, .004]) - .006 * np.cos(U * np.pi * 3 + .4) * smooth(Vv, 0, .3) - .008 * (1 - ((U - .5) * 2) ** 2); return np.stack([x, np.minimum(d_, lerp(-.108, -.135, Vv)), y], -1)
cloth('CravatTail', 'cravat', surf(ctail, 31, 40), pick(31, 8), pick(40, 8), wchest, dens=1.2)
def wing(U, Vv):
    a = np.radians(lerp(12, 118, U)); y = 1.500 + .012 * U + np.interp(U, [0, .10, .5, .8, 1], [.034, .042, .038, .026, .002]) * (1 - Vv); o = .0815 + .008 * Vv + .009 * (1 - Vv) * smooth(U, .6, 0); s, c = np.sin(a), np.cos(a); return np.stack([s * o + .010 * (1 - Vv) * smooth(U, .5, 0), .012 - c * o * 1.14 - .012 * c, y], -1)
cloth('CollarWing', 'shirt', surf(wing, 45, 15), pick(45, 11), pick(15, 4), wchest, thick=.002, lining='shirt', mirror=True, dens=1.1, ldens=.6)
