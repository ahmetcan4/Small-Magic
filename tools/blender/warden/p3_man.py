"""The man, drawn as anime draws one: clean skin with a few shapes of shade, a line for each feature; eyes, hair, gloved hands."""
AN = np.load(os.path.join(WORK, 'anime.npz')); ex, ez0, ey = AN['iris']; rx_, _, rz_ = AN['irisr']; bx0, bz0, bs = AN['board']
SKIN, WARM, SHADE, LIT = rgb('#F6CFB1'), rgb('#E5957C'), rgb('#C08578'), rgb('#FFE8D4'); INK = rgb('#15101A')
def skin(i, seed, ao=.5): n1 = fbm(P[i] * 30, seed, 2); c = np.broadcast_to(SKIN, (len(i), 3)) * (1 + .018 * n1[:, None]); c = lerp(c, SHADE, (np.clip(1 - AO[i], 0, 1) ** 1.3 * ao)[:, None]); Cc[i] = c; Ro[i] = .62; Sh[i] = .25
def drawn(k, x, z):
    """how much of one of his drawn lines lies here (both sides alike)"""
    b = AN['b_' + k].astype(np.float32); u, v = (np.abs(x) - bx0) * bs, (z - bz0) * bs; i0, j0 = np.floor(v).astype(int), np.floor(u).astype(int); ok = (i0 >= 0) & (j0 >= 0) & (i0 < b.shape[0] - 1) & (j0 < b.shape[1] - 1); i0, j0 = np.where(ok, i0, 0), np.where(ok, j0, 0); f, g_ = v - i0, u - j0; return np.where(ok, (b[i0, j0] * (1 - g_) + b[i0, j0 + 1] * g_) * (1 - f) + (b[i0 + 1, j0] * (1 - g_) + b[i0 + 1, j0 + 1] * g_) * f, 0)
# === his throat, in the shade of his jaw
i = named('Neck'); skin(i, 39); mix(i, rgb('#A9716C'), smooth(Y[i], 1.520, 1.565) * .75)
# === his face
i = named('Face'); skin(i, 40, .30); x, y, z = X[i], Y[i], Zf[i]; ax = np.abs(x); q = np.stack([ax, y], 1); fr = smooth(z, .030, .060); ball = lambda cx, cy, rx, ry: np.hypot((ax - cx) / rx, (y - cy) / ry); MZ = 1.6046
mix(i, WARM, (1 - smooth(ball(.044, ey - .026, .024, .012), .1, 1.1)) * .26 * fr); mix(i, LIT, (1 - smooth(ball(0, ey - .030, .0045, .030), .2, 1.2)) * .5 * fr)
mix(i, SHADE, smooth(y, ey + .030, ey + .066) * .75)                                                                                  # (the shade of his hair and hood on his brow)
mix(i, SHADE, smooth(ax, .062, .088) * .35); mix(i, SHADE, smooth(y, 1.584, 1.567) * .28 * fr)
mix(i, rgb('#C58478'), (1 - smooth(ball(.0155, ey + .006, .0085, .0155), .3, 1.1)) * .55 * fr)                                         # (the hollow between his brow and the bridge of his nose)
mix(i, rgb('#CF8F7E'), (1 - smooth(ball(ex, ey + .0135, .024, .0065), .3, 1.1)) * .45 * fr); mix(i, rgb('#D98A78'), (1 - smooth(ball(ex + .003, ey - .0145, .0190, .0042), .3, 1.15)) * .50 * fr)
# (his nose: one plane in shade, a dark touch under the tip)
NZ_ = float(AN['nose'][2]); nl = smooth(x, .0012, .0040) * (1 - smooth(x, .0065, .0125)) * smooth(y, NZ_ - .010, NZ_ - .004) * (1 - smooth(y, NZ_ + .004, NZ_ + .040)); mix(i, rgb('#CF917E'), nl * .78 * fr); mix(i, rgb('#A55E54'), (1 - smooth(np.hypot((x - .0010) / .0062, (y - (NZ_ - .0105)) / .0026), .35, 1.1)) * .80 * fr)
# (his mouth: a line, set hard, its corners a little down; the shade under the lower lip)
ml = MZ + .0009 * np.exp(-(ax / .004) ** 2) * -1 + .0006 - .0010 * np.clip(ax / .018, 0, 1) ** 2.2; mw = np.interp(ax, [0, .008, .0145, .0180], [.00098, .00080, .00104, .0001]); mix(i, rgb('#E0A08C'), (1 - smooth(ball(0, MZ - .0028, .012, .0030), .4, 1.1)) * .55 * fr); mix(i, rgb('#5E2A30'), (1 - smooth(np.abs(y - ml) - mw, -.0003, .0007)) * (1 - smooth(ax, .0165, .0180)) * .95 * fr); mix(i, rgb('#B87464'), (1 - smooth(ball(0, MZ - .0095, .0070, .0016), .3, 1.1)) * .85 * fr)
# (his brows: heavy, drawn down to the middle)
bt = np.linspace(0, 1, 18); bx = lerp(.0130, .0630, bt); by = ey + .0168 + .0132 * bt ** .85 - .0040 * np.clip(bt - .72, 0, 1) / .28; bw = np.interp(bt, [0, .06, .30, .62, .88, 1], [.0014, .0031, .0037, .0030, .0015, .0001]); d_ = segs(q, np.stack([bx, by], 1), bw); hb = noise3(np.stack([(ax * .45 + y) * 1400, (ax - y * .4) * 200, y * 0], 1), 41); mix(i, INK, (1 - smooth(d_ + .00045 * hb, -.0004, .0007)) * .97 * fr, .8)
# (the lines of his lids, from the drawing)
mix(i, INK, smooth(drawn('Eyeline', x, y), .25, .6) * smooth(ax, .0200, .0245) * .97 * fr, .7); cr = np.abs(y - (ey + .0158 - .22 * (ax - ex - .002) ** 2 / .02)); mix(i, rgb('#8E4F4C'), (1 - smooth(cr, .0003, .0010)) * (1 - smooth(np.abs(ax - ex - .002), .010, .017)) * .75 * fr)
mix(i, rgb('#0E0C15'), smooth(y, 1.736, 1.744) * .98, .6)      # (no bare scalp over his fringe: his hair grows there)
Cc[i] = np.clip(Cc[i], 0, 1)
# === his eyes: violet, dark above, alight below
i = of('eye'); e1, e2, sd_ = A[i, 0], A[i, 1], A[i, 2]; IS = .90; u_, v_ = (e1 + .04) / IS, (e2 + .02) / IS; r_ = np.hypot(u_, v_); an = np.arctan2(u_, v_); Cc[i] = lerp(rgb('#F1ECF2'), rgb('#A99AB8'), np.clip(smooth(e2, .05, .72) + .35 * smooth(np.abs(e1), .9, 1.5), 0, 1)[:, None] * .85)
fib = noise3(np.stack([an * 9, r_ * 2.5, an * 0], 1), 42); iris = lerp(rgb('#22103C'), rgb('#7F58B4'), np.clip(smooth(v_, .55, -.75) + .10 * fib, 0, 1)[:, None]); iris = lerp(iris, rgb('#C4A4E4'), ((1 - smooth(np.hypot(u_ / .62, (v_ + .52) / .34), .3, 1.05)) * .6)[:, None]); k = 1 - smooth(r_, .95, 1.03); mix(i, iris, k, glow=np.clip(.05 + .22 * smooth(v_, .3, -.6), 0, 1)); mix(i, rgb('#170826'), band(r_, .84, 1.03, .05) * .92, glow=0.); mix(i, rgb('#0E0519'), 1 - smooth(np.hypot(u_, (v_ - .02) / 1.12), .30, .38), glow=0.); mix(i, rgb('#1B0B2C'), smooth(e2, .38, .74) * .80, glow=0.); Ro[i] = .35
mix(i, rgb('#FFFFFF'), 1 - smooth(np.hypot((u_ + .36) / .20, (v_ - .30) / .25), .75, 1.1), glow=.80); mix(i, rgb('#E9D4FF'), (1 - smooth(np.hypot((u_ - .40) / .10, (v_ + .42) / .12), .7, 1.15)) * .9, glow=.5)
i = of('lash'); Cc[i] = INK; Ro[i] = .75
# === his hair: black with violet in its light
i = of('hair'); ac, al, rn, w_ = A[i, :4].T; st = noise3(np.stack([ac * 3.2 + rn * 40, al * 1.1, rn * 90], 1), 43); st2 = noise3(np.stack([ac * 15 + rn * 40, al * 2.5, rn * 90], 1), 44); Cc[i] = rgb('#16131F') * (1 + .34 * st[:, None] + .16 * st2[:, None]); shine = np.clip(1 - np.abs(al - .42 - .06 * st) / .13, 0, 1) ** 1.6 * np.clip(.55 + .7 * st2, 0, 1); mix(i, rgb('#3B2C5E'), smooth(al, .45, 1) * .55); mix(i, rgb('#7C6CB2'), shine * .75); mix(i, rgb('#06050A'), (1 - AO[i]) * .7 + smooth(al, .2, 0) * .4); Ro[i] = .42 + .12 * st2; Sh[i] = .4; Hh[i] += .0006 * st + .0004 * st2; Hh[i] *= 1
# === his hands: skin where the gloves stop; leather, seamed, a plate of stitching on the back
i = of('hand'); bare, nail, back, tw = A[i, 0], A[i, 1], A[i, 2], A[i, 3]; skin(i, 45); kn = fbm(P[i] * 130, 46, 2); mix(i, WARM, np.clip(.15 + .25 * kn, 0, 1) * .4); mix(i, rgb('#F2CDB8'), smooth(nail, .4, .8) * .6, .3); mix(i, rgb('#8A5048'), band(nail, .25, .55, .08) * .5)
keepC, keepR, keepS = Cc[i].copy(), Ro[i].copy(), Sh[i].copy(); hide(i, rgb('#3A2A26'), rgb('#110B0A'), rgb('#7A5A44'), np.maximum(-bare, 0), 47, .6); g = 1 - smooth(bare, -.0004, .0006); Cc[i] = lerp(keepC, Cc[i], g[:, None]); Ro[i] = lerp(keepR, Ro[i], g); Sh[i] = lerp(keepS, Sh[i], g); Hh[i] += g * .0010; mix(i, rgb('#B99566'), stitch(X[i] + Y[i], -bare, .0035, .0045, .0007) * .55 * g); mix(i, rgb('#0C0707'), band(-bare, .0052, .0062, .0006) * .5 * g)
