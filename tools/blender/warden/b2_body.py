"""What is seen of him: face, eyes, hair, hands."""
def region(keep): ix = -np.ones(len(BX), int); fs = [f for f in BF if all(keep[i] for i in f)]; used = np.unique(np.concatenate([np.array(f) for f in fs])); ix[used] = np.arange(len(used)); return used, [tuple(ix[i] for i in f) for f in fs]
E_, H_ = P['LeftForeArm'], P['LeftHand']; ax = unit(H_ - E_); LF = np.linalg.norm(H_ - E_)
# === his hands, gloved to the first joints of the fingers
handw = sum(BW[:, i] for i, b in enumerate(BN) if b.startswith('LeftHand')); use, hf = region(((handw > .25) & (along(BX, E_, H_) > .9)) | ((handw + BW[:, BN.index('LeftForeArm')] > .6) & (along(BX, E_, H_) > .78))); HV = BX[use].copy(); HVn = weld_normals(HV, hf); bare = np.full(len(HV), -.02)
for f in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'):
    js_ = [f'LeftHand{f}{i}' for i in (1, 2, 3)]; mine = sum(BW[use, BN.index(b)] for b in js_ if b in BN); a_, b_ = (P[js_[0]], P[js_[1]]) if f != 'Thumb' else (P[js_[1]], P[js_[2]]); t = (along(HV, a_, b_) - (.62 if f != 'Thumb' else .55)) * np.linalg.norm(b_ - a_)      # (m past the glove's edge)
    bare = np.where(mine > .5, np.maximum(bare, t), np.where(mine > .05, np.maximum(bare, np.minimum(t, -.001)), bare))
HV2 = HV + HVn * (.0017 * smooth(bare, .0015, -.0005))[:, None]; nail = Z['is_fingernails'][use].astype(float); back = HVn @ unit(W['LeftHand'] @ g(0, 1, 0)); tw = along(HV, P['LeftHand'], P['LeftHandMiddle1'])
wh = {b: BW[use, i] for i, b in enumerate(BN) if (b.startswith('LeftHand') or b == 'LeftForeArm') and BW[use, i].max() > .001}; tot_ = sum(wh.values()); wh = {b: x / tot_ for b, x in wh.items()}
hX, hF, hc = lighter(HV2, hf, .36)
add('Hand', 'hand', hX, hF, {b: hc(x) for b, x in wh.items()}, hc(np.stack([bare, nail, back, tw], 1)), hi=(HV2, hf), sub=2, dens=1.25, mirror=True, uv='hand')
# === his face (s1b_anime.py)
AN = np.load(os.path.join(WORK, 'anime.npz')); FV = AN['SKIN_v']; tri_ = lambda F: [tuple(f[:3]) if f[2] == f[3] else tuple(f) for f in F.tolist()]; ff = tri_(AN['SKIN_f']); ir, irr, chin = AN['iris'], AN['irisr'], AN['chin']
keep_ = FV[:, 2] < 1.792; ff = [f for f in ff if all(keep_[i] for i in f)]; us = np.unique([i for f in ff for i in f]); ix = -np.ones(len(FV), int); ix[us] = np.arange(len(us)); FV = FV[us]; ff = [tuple(int(ix[i]) for i in f) for f in ff]
add('Face', 'skin', FV, ff, {'Head': 1.}, None, sub=2, dens=3.0)
def throat(U, Vv): a = U * 2 * np.pi; z = lerp(1.612, 1.468, Vv); k = 1 + .10 * smooth(Vv, .55, 1); return np.stack([np.sin(a) * .0400 * k, lerp(.022, .004, Vv) - np.cos(a) * .043 * k, z], -1)
cloth('Neck', 'skin', surf(throat, 49, 17)[:, :-1], pick(49, 17)[:-1], pick(17, 5), lambda Vv: {'Head': smooth(Vv[:, 2], 1.51, 1.59), 'Neck': 1 - smooth(Vv[:, 2], 1.51, 1.59)}, closed=True, dens=.7)
# (his eyes: the white, with the iris painted on it; and the heavy line of his upper lashes, in the round)
WV, wf = AN['White_v'], tri_(AN['White_f']); LN, LD, (bx0, bz0, bs) = AN['b_Eyeline'].astype(float), AN['d_Eyeline'], AN['board']; cols = np.nonzero((LN > .5).any(0))[0]
tops, bots, deps, xs_ = [], [], [], []
for c in cols:
    z_ = np.nonzero(LN[:, c] > .5)[0]; z_ = z_[z_ > (ir[2] - .004 - bz0) * bs]
    if len(z_) < 3: continue
    runs = np.split(z_, np.nonzero(np.diff(z_) > 3)[0] + 1); r_ = max(runs, key=len); tops.append(r_[-1]); bots.append(r_[0]); deps.append(LD[r_, c].mean()); xs_.append(c)
xs_, tops, bots, deps = (np.array(q, float) for q in (xs_, tops, bots, deps)); q_ = np.ones(25) / 25; sm = lambda a: np.convolve(np.pad(a, 12, 'edge'), q_, 'valid'); pk = np.linspace(len(xs_) * .13, len(xs_) - 1, 15).round().astype(int); Lx = bx0 + xs_[pk] / bs; Lt, Lb, Ld = bz0 + sm(tops)[pk] / bs, bz0 + sm(bots)[pk] / bs, sm(deps)[pk]
mid_ = (Lt + Lb) / 2; w_ = np.maximum(Lt - Lb, .0004) / 2 * smooth(np.linspace(0, 1, 15), -.04, .22); wing = smooth(np.linspace(0, 1, 15), .6, 1); Lz = np.stack([mid_ - w_ * .95, mid_, mid_ + w_ * 1.0 + .0012 * wing]); Ly = np.stack([Ld - .0006, Ld - .0022 - .0012 * wing, Ld - .0004]); LX = np.stack([Lx, Lx + .0006 * wing, Lx + .0016 * wing])
for s, k in (('L', 1), ('R', -1)):
    iy = np.nonzero(WV[:, 0] * k > 0)[0]; ix = {v: j for j, v in enumerate(iy)}; f_ = [tuple(ix[i] for i in f) for f in wf if all(i in ix for i in f)]; Q = WV[iy]; at = np.zeros((len(Q), 6)); at[:, 0] = (Q[:, 0] - ir[0] * k) / irr[0]; at[:, 1] = (Q[:, 2] - ir[2]) / irr[2]; at[:, 2] = k; add('Eye' + s, 'eye', Q, f_, {'Head': 1.}, at, sub=1, dens=2.6)
    LV = np.stack([LX * k, Ly, Lz], -1); lf = gridfaces(15, 3); nrm_ = weld_normals(LV.reshape(-1, 3), lf)[22]
    if nrm_[1] > 0: lf = [q[::-1] for q in lf]
    add('Lash' + s, 'lash', LV.reshape(-1, 3), lf, {'Head': 1.}, dens=.5)
# === his hair: a few heavy locks from under the hood, fallen over his brow and beside his eyes
def lock(i, pts, wid, th, tw=0.):
    n = 18; s = np.linspace(0, 1, n); C = curve([g(*p) for p in pts], s); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); out = C - g(0, 1.700, .0); out -= T * (out * T).sum(1, keepdims=True); out /= np.linalg.norm(out, axis=1, keepdims=True)
    S_ = np.cross(T, out); pr = np.interp(s, [0, .22, .55, .82, 1], [.80, 1, .84, .42, .015]); ang = tw * s; S2 = S_ * np.cos(ang)[:, None] + out * np.sin(ang)[:, None]; O2 = np.cross(S2, T)
    def sec(q): return np.stack([C + S2 * (x * wid / 2 * pr)[:, None] + O2 * (o * th * pr ** .6)[:, None] for x, o in q], 1)     # (across -1..1, out)
    lo = sec([(-1, 0), (-.50, .80), (.30, 1), (1, 0), (0, -.45), (-1, 0)]); hi = sec([(-1, 0), (-.84, .34), (-.68, .62), (-.55, .72), (-.4, .86), (-.2, .93), (0, .98), (.2, 1.0), (.36, .98), (.55, .74), (.72, .54), (.88, .25), (1, 0), (.5, -.35), (0, -.45), (-.5, -.35), (-1, 0)]); iv = [0, 3, 7, 11, 14, 17]
    at = np.zeros((n, 6, 6)); at[..., 0] = np.array([-1, -.5, .3, 1, 0, -1]); at[..., 1] = s[:, None]; at[..., 2] = (i * .381966) % 1; at[..., 3] = wid
    lw = lo[iv]; fl, fh = gridfaces(6, 6), gridfaces(17, n); m = weld_normals(lw.reshape(-1, 3), fl)
    if (m.reshape(6, 6, 3)[2, 2] @ O2[7]) < 0: fl = [q_[::-1] for q_ in fl]; fh = [q_[::-1] for q_ in fh]
    add(f'Lock{i:02d}', 'hair', lw.reshape(-1, 3), fl, {'Head': 1.}, at[iv].reshape(-1, 6), hi=(hi.reshape(-1, 3), fh), dens=1.1)
for i, l in enumerate(json.load(open(os.path.join(HERE, 'hair.json')))): lock(i, *l)
# (and the hair behind them, close to his skull, so that no scalp is seen under the hood)
def cap(U, Vv): a = np.radians(lerp(-118, 118, U)); b = np.radians(lerp(88, np.interp(np.abs(U - .5), [0, .2, .33, .5], [40, 34, 4, -22]), Vv)); n = np.stack([np.sin(a) * np.cos(b), -np.cos(a) * np.cos(b), np.sin(b)], -1); return g(0, 1.692, .002) + n * np.array([(.0935), .120, .121])
Pg = surf(cap, 41, 21); at = np.zeros((21, 41, 6)); at[..., 0] = np.linspace(-8, 8, 41); at[..., 1] = np.linspace(0, .6, 21)[:, None]; at[..., 2] = .5; at[..., 3] = .03; cloth('HairCap', 'hair', Pg, pick(41, 15), pick(21, 6), {'Head': 1.}, att=at, dens=.5)
