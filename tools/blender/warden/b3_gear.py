"""Leather and brass: belts, buttons, bracers, boots, the strap on his thigh."""
ONWAIST = bvh(['Vest', 'CoatBody', 'CoatL', 'CoatR'])
def beltring(yf, n=96, grow=.002, half_w=.02, B=ONWAIST):
    A = np.linspace(0, 360, n, endpoint=False); R = taut([max([hull(a, yf(a) + e, B) or .15 for e in (-half_w, 0, half_w)]) for a in A], 3) + grow; d = np.array([[math.sin(math.radians(a)), -math.cos(math.radians(a)), 0] for a in A]); return d * R[:, None] + np.array([[0, 0, yf(a)] for a in A]), d
def wbelt(Vv): h = smooth(Vv[:, 2], 1.14, 1.03) * .7 + .3; return {'Hips': h, 'Spine': 1 - h}
whips = {'Hips': 1.}
BP, BN_ = beltring(lambda a: 1.090); strap('Belt', BP, BN_, .046, .006, wbelt, low=3); HULL['Belt'] = (np.concatenate([BP + BN_ * .006 + [0, 0, e] for e in (.023, -.023)]), [(i, i + 96, (i + 1) % 96 + 96, (i + 1) % 96) for i in range(96)])
ya = lambda a: 1.018 + .042 * math.sin(math.radians(a + 8)) - .012 * math.cos(math.radians(a)); yb = lambda a: 1.018 - .046 * math.sin(math.radians(a - 8)) - .010 * math.cos(math.radians(a))
P1, N1 = beltring(ya, half_w=.014, grow=.0015); strap('BeltA', P1, N1, .027, .0045, whips, low=3); P2, N2 = beltring(yb, half_w=.014, grow=.0055); strap('BeltB', P2, N2, .027, .0045, whips, low=3)
buckle('BuckleMain', frame_at(BP[0] + BN_[0] * .0065, BN_[0]), .062, .054, wbelt, dens=1.5)
for nm, i in (('L', 9), ('R', 87), ('BL', 42), ('BR', 54)): prop('BeltLoop' + nm, 'leather', *boxvf((0, 0, .003), (.013, .056, .0105)), frame_at(BP[i], BN_[i]), wbelt, bevel=.002, dens=.8)
buckle('BuckleA', frame_at(P1[7] + N1[7] * .005, N1[7], (.1, 0, 1)), .034, .034, whips)
# === buttons: domes of old brass
VB, CB = bvh(['Vest']), bvh(['CoatBody'])
def stud(name, x, y, B, r=.0085, h=.005, wt=wtrunk): h_ = B.ray_cast(V((x, -.6, y)), V((0, 1, 0)), 1.); fr = frame_at(np.array(h_[0]) + np.array(h_[1]) * .0005, h_[1]); v, f = dome(r, h); hv, hf = dome(r, h, 24); add(name, 'button', place(v, fr), f, wt, v / r, hi=(place(hv, fr), hf), dens=1.3, uv='smart')
for i, y in enumerate((1.262, 1.200, 1.140)):
    for s, x in (('L', .040 - i * .002), ('R', -.030 + i * .002)): stud(f'Button{i}{s}', x, y, VB)
for i, y in enumerate((1.196, 1.140)):
    for s, x in (('L', .086), ('R', -.086)): stud(f'CoatButton{i}{s}', x, y, CB, .0078)
# === bracers: leather, flared to a point behind the elbow
side = np.cross(ax, dors); wfore = {'LeftForeArm': 1.}
def bracer(U, Vv):
    th = U * 2 * np.pi; pk = np.clip(np.cos(th), 0, 1) ** 3; t = lerp(.20 - .22 * pk, .99, Vv); r = BRAC(t) + .007 * pk * (1 - Vv) ** 1.6 + .004 * (1 - Vv) ** 8
    return E_ + (t * LF)[..., None] * ax + (np.cos(th) * r)[..., None] * dors + (np.sin(th) * r * .96)[..., None] * side
Pg = facing(surf(bracer, 65, 40), E_ + ax * LF * .5); A_ = grid_att(Pg); A_[..., 0] = np.linspace(0, 1, 65); cloth('Bracer', 'bracer', Pg, np.r_[pick(65, 17), 2, 62], pick(40, 7), wfore, thick=.0045, lining='bracerin', att=A_, mirror=True, dens=1.15, ldens=.3)
for i, t in enumerate((.44, .74)):
    th = np.linspace(0, 2 * np.pi, 36, endpoint=False); r = BRAC(t) + .0012; nn = [dors * math.cos(x) + side * math.sin(x) * .96 for x in th]; pts = [E_ + ax * t * LF + n_ * r for n_ in nn]; strap(f'BracerStrap{i}', pts, nn, .017, .0035, wfore, mirror=True, low=3, dens=1.)
    out_ = [n_ @ unit([1, -.5, 0]) for n_ in nn]; k = int(np.argmax(out_)); buckle(f'BracerBuckle{i}', frame_at(pts[k] + unit(nn[k]) * .0035, nn[k], -ax), .020, .021, wfore, mirror=True)
# === boots
BY = [.415, .35, .28, .21, .155, .125, .105, .090, .076, .062, .047, .032]; BZF = [.061, .060, .055, .051, .051, .059, .074, .100, .131, .158, .180, .193]; BZB = [-.058, -.062, -.061, -.056, -.055, -.060, -.067, -.072, -.076, -.079, -.081, -.082]; BWd = [.0555, .0570, .0530, .0475, .0450, .0460, .0470, .0480, .0490, .0495, .0500, .0500]
def bring(th, y, grow=0.):
    """the boot at angle th (radians, from ahead toward his left) and height y"""
    th, y, grow = np.broadcast_arrays(np.asarray(th, float), np.asarray(y, float), np.asarray(grow, float)); I = lambda c: np.interp(y, BY[::-1], c[::-1]); zf, zb, w_ = I(BZF), I(BZB), I(BWd); foot = smooth(y, .135, .07); n = 2.2 + .5 * foot; s, c = np.sin(th), np.cos(th); rr = (np.abs(s) ** n + np.abs(c) ** n) ** (-1 / n); z = (zf + zb) / 2 + c * rr * ((zf - zb) / 2 + grow); u = np.clip((z - zb) / np.maximum(zf - zb, 1e-6), 0, 1)
    last = lerp(1, np.interp(u, [0, .12, .35, .68, .88, 1], [.78, .86, .84, 1.06, .90, .62]), foot); return np.stack([.09 + s * rr * (w_ * last + grow) + .006 * foot * smooth(u, .3, .8), -z, y], -1)
bootrows = np.array([.415, .39, .35, .30, .25, .20, .165, .14, .122, .108, .097, .087, .077, .066, .054, .042, .031])
def wrink(th, Y): return 0.0019 * np.sin((Y - .1) * 190 + 2.2 * np.sin(th + 1)) * smooth(Y, .10, .13) * smooth(Y, .24, .17) + .0012 * np.sin((Y - .1) * 90 + 3 * np.sin(th)) * smooth(Y, .2, .26)
yh = np.interp(np.linspace(0, 1, 97), np.linspace(0, 1, 17), bootrows); U, Y = np.meshgrid(np.linspace(0, 2 * np.pi, 73), yh); Pg = bring(U, Y, wrink(U, Y)); Pg = blur(Pg[:, :-1], 1, True); Pg = np.concatenate([Pg, Pg[:, :1]], 1); A_ = grid_att(Pg); A_[..., 0] = np.linspace(0, 1, 73)
cloth('Boot', 'boot', Pg, pick(73, 21), np.round(np.linspace(0, 96, 17)), wleg, att=A_, mirror=True, dens=1.0)
def sole(U, Vv):
    rows = np.array([[.034, .000], [.034, .0036], [.013, .0036], [.010, .0025], [.000, .0015]]); k = Vv * 4; p = bring(U * 2 * np.pi, np.full_like(U, .034), np.interp(k, range(5), rows[:, 1])); p[..., 2] = np.interp(k, range(5), rows[:, 0]); z = -p[..., 1]; p[..., 2] = np.maximum(p[..., 2], .012 * smooth(z, -.022, -.012) * smooth(z, .052, .022) * (Vv > .6)); return p
cloth('Sole', 'sole', surf(sole, 49, 5), pick(49, 25), [0, 1, 2, 4], wleg, mirror=True, dens=.7, sub=0)
bt = bring(np.linspace(0, 2 * np.pi, 24, endpoint=False), .034, .0015) * [1, 1, 0]; add('SoleBottom', 'sole', bt, [tuple(range(23, -1, -1))], wleg, mirror=True, dens=.3)
def cuff(U, Vv): th = U * 2 * np.pi; a = np.degrees(th); y = lerp(.432, .338 - .016 * np.maximum(0, np.cos(np.radians(a - 60))) ** 2 + .020 * np.exp(-(np.minimum(a, 360 - a) / 9.) ** 2), Vv); r = .0628 + .0045 * np.sin(np.pi * np.clip(Vv * 1.1, 0, 1)) ** .8 + .0055 * Vv + .002 * np.sin(th * 5 + 1); return np.stack([.09 + np.sin(th) * r * .97, -.003 - np.cos(th) * r * 1.02, y], -1)
Pg = surf(cuff, 73, 24); A_ = grid_att(Pg); A_[..., 0] = np.linspace(0, 1, 73); cloth('Cuff', 'cuff', Pg, np.r_[pick(73, 25), 1, 71], pick(24, 6), {'LeftLeg': 1.}, att=A_, thick=.005, lining='cuffin', mirror=True, dens=1., ldens=.35)
for i, y in enumerate((.296, .196, .112)):
    th = np.linspace(0, 2 * np.pi, 48, endpoint=False); ys = np.full(48, y) if i < 2 else y + np.interp(np.cos(th), [-1, 0, 1], [-.040, -.006, .022]); pts = bring(th, ys, .0035 + wrink(th, ys)); nn = bring(th, ys, .02) - bring(th, ys, 0.); strap(f'BootStrap{i}', pts, nn, .020 if i < 2 else .022, .0038, wleg, mirror=True, low=3, dens=1.); k = 7 if i < 2 else 6
    buckle(f'BootBuckle{i}', frame_at(pts[k] + unit(nn[k]) * .004, nn[k]), .026, .026, wleg, mirror=True)
# === the strap on his right thigh
TB = BVHTree.FromPolygons((HULL['Trouser'][0] * [-1, 1, 1]).tolist(), [f[::-1] for f in HULL['Trouser'][1]]); th = np.linspace(0, 2 * np.pi, 48, endpoint=False); R, ys = [], []
for x in th: y = .735 + .012 * math.cos(x); dd = V((math.sin(x), -math.cos(x), 0)); hs_ = [TB.ray_cast(V((-.0905, 0, y + e)) + dd * .3, -dd, .3)[3] for e in (-.015, 0, .015)]; R.append(max(.3 - h_ if h_ is not None else .08 for h_ in hs_)); ys.append(y)
R = taut(R, 3) + .001; pts = np.array([[min(-.0905 + math.sin(x) * r, -.006), -math.cos(x) * r, y] for x, r, y in zip(th, R, ys)]); nn = np.array([[math.sin(x), -math.cos(x), 0] for x in th]); strap('ThighStrap', pts, nn, .032, .0045, {'RightUpLeg': 1.}, low=3); buckle('ThighBuckle', frame_at(pts[44] + nn[44] * .0045, nn[44]), .038, .042, {'RightUpLeg': 1.})
