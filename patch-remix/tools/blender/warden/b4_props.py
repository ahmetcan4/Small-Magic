"""What he carries: the grimoire, the flask, the eclipse amulet, the scroll; and the two torn streamers behind him."""
ALLW = bvh(['Vest', 'CoatBody', 'CoatL', 'CoatR', 'Belt'])
def outat(a, y): return max(hull(a, y + e, ALLW) or .15 for e in (-.05, 0, .05))
way = lambda a: np.array([math.sin(math.radians(a)), -math.cos(math.radians(a)), 0.])
# === the grimoire, flat against his right hip, its face turned out
bw, bh, bt_, cov = .122, .162, .046, .0055; d_ = way(-54); fr = frame_at(d_ * (outat(-54, .972) + .006) + [0, 0, .962], d_ + [0, 0, .10], (.16, .05, 1)); fr = (fr[0], fr[1] * 1.14, fr[2] * 1.14, fr[3] * 1.08); wbook = {'Book': 1.}; EXTRA.append(('Book', 'Hips', fr[0] + fr[2] * .10, fr[0] - fr[2] * .08))
prop('BookCover', 'book', *joinvf(boxvf((0, 0, cov / 2), (bw, bh, cov)), boxvf((0, 0, bt_ - cov / 2), (bw, bh, cov)), boxvf((bw / 2 - .0035, 0, bt_ / 2), (.007, bh, bt_ - 2 * cov))), fr, wbook, bevel=.0022, dens=1.45)
prop('BookPages', 'page', *boxvf((-.003, 0, bt_ / 2), (bw - .012, bh - .012, bt_ - 2 * cov)), fr, wbook, dens=1.1)
cs = []
for sx in (-1, 1):
    for sy in (-1, 1):
        c_ = np.array([(0, 0), (-.034, 0), (-.034, -.008), (-.020, -.014), (-.014, -.020), (-.008, -.034), (0, -.034)]) * [sx, sy] + [sx * (bw / 2 + .0012), sy * (bh / 2 + .0012)]; n_ = len(c_); cs.append(([(x, y, z) for z in (bt_ - .004, bt_ + .0016) for x, y in c_], [tuple(range(n_))[::-1], tuple(range(n_, 2 * n_)), *[(i, (i + 1) % n_, n_ + (i + 1) % n_, n_ + i) for i in range(n_)]]))
prop('BookCorners', 'brass', *joinvf(*cs), fr, wbook, bevel=.0008, dens=1.4)
n_ = 16; t = np.linspace(0, 2 * np.pi, n_, endpoint=False); rs = np.where(np.arange(n_) % 4 == 0, .040, np.where(np.arange(n_) % 2 == 0, .030, .0225)); sv = [(-math.sin(x) * r, math.cos(x) * r, z) for z in (bt_ - .001, bt_ + .0016) for x, r in zip(t, rs)] + [(0, 0, bt_ + .004)]
prop('BookStar', 'brass', sv, [(i, (i + 1) % n_, n_ + (i + 1) % n_, n_ + i) for i in range(n_)] + [(n_ + i, n_ + (i + 1) % n_, 2 * n_) for i in range(n_)], fr, wbook, dens=1.5, sharp=20)
prop('BookRing', 'brass', *disc(.0225, bt_, bt_ + .0062, 20, .0165), fr, wbook, dens=1.4); v, f = dome(.0155, .006, 14); prop('BookEye', 'gem', v + [0, 0, bt_ + .0015], f, fr, wbook, dens=1.5)
prop('BookBand', 'leather', *joinvf(boxvf((0, .048, bt_ / 2), (bw + .005, .017, bt_ + .005)), boxvf((0, -.048, bt_ / 2), (bw + .005, .017, bt_ + .005))), fr, wbook, bevel=.0015, dens=1.0)
prop('BookHang', 'leather', *joinvf(boxvf((.036, .088, .006), (.016, .062, .005)), boxvf((-.036, .088, .006), (.016, .062, .005))), fr, {'Book': .5, 'Hips': .5}, bevel=.0012, dens=.8)
# === a round flask at his left hip, half full of what glows
fl = way(50) * (outat(50, .955) + .041) + [0, 0, .955]; wpot = {'Potion': 1.}; EXTRA.append(('Potion', 'Hips', fl + [0, 0, .080], fl - [0, 0, .03]))
lathe([(.0145, .071), (.0165, .068), (.0165, .064), (.0115, .060), (.0105, .046), (.013, .036), (.0285, .024), (.0385, .004), (.0375, -.014), (.0245, -.0325), (.0004, -.0385)], 16, fl, 'glass', 'Flask', wpot, 1.5); lathe([(.0004, .089), (.0095, .0885), (.0112, .084), (.0102, .068)], 10, fl, 'cork', 'Cork', wpot, 1.2)
th = np.linspace(0, 2 * np.pi, 16, endpoint=False); ds_ = np.stack([np.sin(th), -np.cos(th), th * 0], 1); strap('FlaskTie', fl + ds_ * .0118 + [0, 0, .054], ds_, .010, .003, wpot, low=2, dens=.8)
k_ = int(round(50 / 360 * 96)); bo = P1[k_] + N1[k_] * .0045; inn = lambda out_, z_, x_: way(50) * (np.hypot(*bo[:2]) + out_) + way(140) * x_ + [0, 0, z_]      # (round the belt: up before it, over its top, down behind)
cord('FlaskCord', [fl + [.012, 0, .056], lerp(fl + [.012, 0, .07], inn(.005, bo[2] - .016, -.006), .6), inn(.0045, bo[2] - .002, -.005), inn(.002, bo[2] + .0165, -.002), inn(-.006, bo[2] + .0165, .002), inn(.0045, bo[2] + .002, .006), lerp(fl + [-.012, 0, .07], inn(.005, bo[2] - .016, .007), .6), fl + [-.012, 0, .056]], .0025, lambda Vv: {'Potion': smooth(Vv[:, 2], bo[2] - .010, fl[2] + .055), 'Hips': 1 - smooth(Vv[:, 2], bo[2] - .010, fl[2] + .055)})
# === the amulet: an eclipse in a ring of gold, hung from his belt
am = way(25) * (max(outat(25, 1.0), outat(25, .918)) + .010) + [0, 0, .918]; fa = frame_at(am, way(14) + [0, 0, .05]); EXTRA.append(('Amulet', 'Hips', am + [0, 0, .145], am - [0, 0, .02])); wam = {'Amulet': 1.}
prop('AmuletRing', 'brass', *disc(.0265, -.0025, .0045, 24, .0205), fa, wam, dens=1.6); prop('AmuletFace', 'eclipse', *disc(.0215, -.001, .0018, 24), fa, wam, dens=2.2); prop('AmuletBail', 'brass', *boxvf((0, .030, .001), (.009, .010, .005)), fa, wam, bevel=.001, dens=1.2)
cord('AmuletCord', [am + [0, 0, .034], am + [.007, .003, .075], am + [.011, .010, .115], am + [.004, .016, .150], am + [-.008, .012, .118], am + [-.006, .003, .075], am + [-.001, 0, .034]], .0018, wam, n=4)
# === a scroll in its case, thrust through the straps at the back of his left hip
w_ = way(148); sc_ = w_ * (outat(148, 1.012) + .024) + [0, 0, 1.012]; axs = unit(unit(np.cross([0, 0, 1], w_)) * .93 + [0, 0, .36]); u1 = unit(np.cross(axs, w_)); u2 = np.cross(axs, u1)
def scroll(name, kind, prof, n, dens):
    prof = np.array(prof, float); t = np.linspace(0, 2 * np.pi, n + 1); Pg = np.stack([sc_ + axs * y + r * (np.cos(t)[:, None] * u1 + np.sin(t)[:, None] * u2) for r, y in prof]); i, j = len(prof) // 2 - 1, n // 4; m = np.cross(Pg[i + 1, j] - Pg[i, j], Pg[i, j + 1] - Pg[i, j]); Pg = Pg if m @ (Pg[i, j] - sc_ - axs * prof[i, 1]) > 0 else Pg[:, ::-1]
    At = grid_att(Pg); At[..., 1] = prof[:, 1][:, None]; At[..., 2] = prof[:, 0][:, None]; cloth(name, kind, Pg, range(n + 1), range(len(prof)), {'Hips': 1.}, att=At, dens=dens, sub=0)
scroll('Scroll', 'scroll', [(.0004, .098), (.0065, .100), (.0075, .094), (.0165, .094), (.0185, .097), (.0185, .08), (.0178, 0), (.0185, -.08), (.0185, -.097), (.0165, -.094), (.0075, -.094), (.0065, -.100), (.0004, -.098)], 14, 1.1)
scroll('ScrollBand', 'leather', [(.0180, .026), (.0208, .025), (.0208, -.025), (.0180, -.026)], 14, 1.)
# === the streamers: two torn lengths of violet from under his belt behind, longer than his coat
for s, k in (('L', 1), ('R', -1)):
    ln = 41; sv_ = np.linspace(0, 1, ln); C = curve(G([(.104 * k, 1.085, -.112), (.140 * k, .965, -.172), (.196 * k, .82, -.240), (.222 * k, .67, -.318), (.280 * k, .54, -.350), (.292 * k, .41, -.410)]), sv_); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); out = unit([.55 * k, 1, 0]); out = out - T * (T @ out)[:, None]; out /= np.linalg.norm(out, axis=1, keepdims=True); Sd = np.cross(out, T); wd = np.interp(sv_, [0, .08, .4, .8, 1], [.022, .032, .046, .054, .056])
    U = np.linspace(-1, 1, 17); tw_ = .55 * np.sin(sv_ * 5.2 + k) * smooth(sv_, .1, .5); S2 = Sd * np.cos(tw_)[:, None] + out * np.sin(tw_)[:, None]; O2 = np.cross(S2, T); Pg = C[:, None] + S2[:, None] * (U[None, :, None] * wd[:, None, None] / 2) + O2[:, None] * (.011 * np.sin(U * 2.4 + sv_[:, None] * 9) * smooth(sv_, .05, .4)[:, None])[..., None]
    jag = np.array([0, .03, .075, .02, -.02, .04, .105, .05, -.01, -.06, -.02, .035, .06, .01, -.035, -.01, .02])[::k]; Pg = Pg + T[:, None] * ((smooth(sv_, .72, 1) ** 1.5)[:, None] * jag[None])[..., None]
    m = np.cross(Pg[21, 8] - Pg[20, 8], Pg[20, 9] - Pg[20, 8]); Pg = Pg if m[1] > 0 else Pg[:, ::-1]; iv = pick(41, 13)
    def wrib(Vv, iv=iv, s=s): h = hats(np.repeat(sv_[iv], 9), [.0, .16, .42, .68, .92]); return {'Hips': h[0], **{f'Sash{s}{i + 1}': h[i + 1] for i in range(4)}}
    cloth('Sash' + s, 'sash', Pg, range(0, 17, 2), iv, wrib, thick=.0022, lining='sash', dens=.9, ldens=.6); J_ = [C[int(round(x * (ln - 1)))] for x in (.03, .28, .54, .78, 1.)]
    for i in range(4): EXTRA.append((f'Sash{s}{i + 1}', 'Hips' if i == 0 else f'Sash{s}{i}', J_[i], J_[i + 1]))
