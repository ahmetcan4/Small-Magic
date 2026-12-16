# Erebus's book art, from his own model as the game draws it (tools/boss-stills.mjs, his head and the whole of him, cut
# out, in the night's paint): made as Orvane's is (tools/king-ink.py, whose ink this uses).
#   public/book/study-erebus.webp   his study, in the wizard's ink: the whole of him in his float, his head drawn again
#                                   larger, and his blood moon worked out beside it
#   public/ui/erebus.webp           his medallion: his head, the flame crown and the white-hot eyes, in the ring every
#                                   medallion has (14's), over the red of his moon
#   node tools/boss-stills.mjs --only erebus-face,erebus-medal,erebus-body --out shots/work/erebus-art   (npm run build first), then
#   python tools/erebus-ink.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
work = os.path.join(here, 'shots', 'work', 'erebus-art')
INK = (0x35, 0x26, 0x1a)
img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8))
arr = lambda im: np.asarray(im, np.float32) / 255
blur = lambda a, r: arr(img(a).filter(ImageFilter.GaussianBlur(r)))
step = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def load(name):
    """-> (his colour, as it is seen; which way he faces, -1..1; how much of each place he covers)"""
    def raw(ext):
        v = np.fromfile(os.path.join(work, f'{name}.{ext}'), np.float16); n = int((v.size / 4) ** 0.5)
        return np.nan_to_num(v.reshape(n, n, 4)[::-1].astype(np.float32))
    c, m = raw('rgba'), raw('nrm'); a = np.clip(m[..., 3], 0, 1); k = np.maximum(a, 1e-3)[..., None]
    return np.clip(c[..., :3] / k, 0, 8), np.clip(m[..., :3] / k, 0, 1) * 2 - 1, a


def cut(t, x0, y0, side, size):
    n = t.shape[0]; b = (int(x0 * n), int(y0 * n), int((x0 + side) * n), int((y0 + side) * n))
    f = lambda a: np.asarray(Image.fromarray(a).crop(b).resize((size, size), Image.LANCZOS))
    return f(t) if t.ndim == 2 else np.dstack([f(t[..., i]) for i in range(t.shape[2])])


def ink(col, nrm, a, scale=1.0, dark=0.42):
    """As king-ink.py's: line where his form turns or ends, hatching where he is in shade; what burns is left as paper."""
    lum = (np.clip(col, 0, 1) @ np.array([0.3, 0.55, 0.15], np.float32)) ** (1 / 2.2)
    burns = np.clip((col[..., 0] - 1.6 * col[..., 2] - 0.15) / 0.3, 0, 1)
    n = np.dstack([blur(nrm[..., i] * 0.5 + 0.5, 0.9 * scale) for i in range(3)])
    turn = sum(np.hypot(*np.gradient(n[..., i])) for i in range(3)) * scale
    edge = np.hypot(*np.gradient(blur(a, 0.8 * scale))) * scale
    line = np.maximum(step(turn, 0.06, 0.17) * 0.95, step(edge, 0.08, 0.25))
    soft, broad = blur(lum, 0.9 * scale), blur(lum, 4 * scale); line = np.maximum(line, step((broad - soft) / (broad + 0.06), 0.06, 0.2) * 0.8)
    line = np.maximum(line, step(np.hypot(*np.gradient(blur(burns, scale))) * scale, 0.08, 0.25))
    lit = np.clip(nrm @ np.array([-0.55, 0.6, 0.58], np.float32), 0, 1) * 0.75 + 0.5 * np.clip(lum, 0, 1); shade = 1 - blur(lit, 1.5 * scale)
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32); p = 6.5 * scale
    wob = 1.4 * scale * np.sin(x / (31 * scale)) + 1.1 * scale * np.sin(y / (23 * scale))
    def hatch(u, t):
        d = np.abs(((u + wob) / p) % 1 - 0.5) * 2; w = np.clip(t, 0, 1) * 0.75
        return step(w - d, -0.12, 0.14) * (t > 0)
    h = np.maximum(hatch((x + y) * 0.7071, (shade - dark) / 0.5), hatch((x - y) * 0.7071, (shade - dark - 0.2) / 0.45))
    return np.maximum(line * (1 - 0.5 * burns), h * 0.85 * (1 - burns)) * step(a, 0.2, 0.6)


def bounds(a):
    ys, xs = np.where(a > 0.3); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


face, coin, body = load('erebus-face'), load('erebus-medal'), load('erebus-body')

# ---- the study ----
Q, W, H = 2, 1000, 747
sheet = np.zeros((H * Q, W * Q), np.float32)


def lay(v, x, y):
    h, w = v.shape; s = sheet[y:y + h, x:x + w]; s[:] = np.maximum(s, v[:s.shape[0], :s.shape[1]])


x0, y0, x1, y1 = bounds(body[2]); n = body[2].shape[0]; k = (H - 30) * Q / (y1 - y0)
side = max(x1 - x0, y1 - y0); sz = int(side * k); cx0 = (x0 + x1) / 2 - side / 2
fig = [cut(t, max(0, cx0) / n, y0 / n, side / n, sz) for t in body]
lay(ink(*fig, scale=1.35, dark=0.32), 40 * Q, 15 * Q)
pen = Image.new('L', (W * Q, H * Q), 0); d = ImageDraw.Draw(pen)
ring = lambda x, y, r, w, f=235: d.ellipse([(x - r) * Q, (y - r) * Q, (x + r) * Q, (y + r) * Q], outline=f, width=max(1, int(w * Q)))
seg = lambda a, b, c, e, w, f=220: d.line([a * Q, b * Q, c * Q, e * Q], fill=f, width=max(1, int(w * Q)))
# (his head again, in a ring of its own: cut about where his head is in the face still)
cx, cy, r = 830, 470, 128
m = 2 * r * Q; head = [cut(t, 0.06, 0.02, 0.88, m) for t in face]; yy, xx = np.mgrid[0:m, 0:m]
lay(ink(*head, scale=1.5, dark=0.34) * (np.hypot(xx - m / 2, yy - m / 2) < m / 2 - 2), (cx - r) * Q, (cy - r) * Q)
ring(cx, cy, r, 1.8); ring(cx, cy, r + 5, 0.7, 150)
# (and his moon, worked out: the day's sun, the moon gone over it red, and how much bigger it grows as he does)
sx, sy, sr = 880, 132, 40
d.ellipse([(sx - sr) * Q, (sy - sr) * Q, (sx + sr) * Q, (sy + sr) * Q], fill=70)
for i in range(46):  # (hatched across: it is red, not black)
    t = -sr + i * (2 * sr / 46); w = (sr * sr - t * t) ** 0.5; seg(sx - w, sy + t - w * 0.25, sx + w, sy + t + w * 0.25, 0.55, 200)
ring(sx, sy, sr, 1.4); ring(sx, sy, sr + 16, 0.6, 120, ); ring(sx, sy, sr + 34, 0.6, 90)
for k_ in range(3):  # (and the three sizes of it, one for each part of him)
    rr = 12 + 7 * k_; ox = 760 + k_ * 0; oy = 70 + 52 * k_
    ring(ox - 10 * k_, oy, rr, 0.9, 200)
seg(sx - 92, sy, sx + 92, sy, 0.6, 130); seg(sx, sy - 86, sx, sy + 86, 0.6, 130)
sheet = np.maximum(sheet, arr(pen))
al = img(sheet).resize((W, H), Image.LANCZOS); out = Image.new('RGBA', (W, H), INK + (0,)); out.putalpha(al.point(lambda v: int(255 * (v / 255) ** 0.8 * 0.96)))
out.save(os.path.join(here, 'public', 'book', 'study-erebus.webp'), 'WEBP', quality=88, method=6)

# ---- the medallion: painted four times as large, and set in the ring the medallions share (14's) ----
rim = Image.open(os.path.join(here, 'public', 'ui', '14.webp')).convert('RGBA'); R = rim.width; S = R * 4
IN = 0.338
DIA = 0.6; view = DIA / (2 * IN)
mcx, mcy = 0.5, 0.5  # (the still is framed on his head and crown: boss-stills.mjs `erebus-medal`)
col, nrm, a = (cut(t, mcx - view / 2, mcy - view / 2, view, S) for t in coin); a = np.clip(a, 0, 1)
y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S - 0.5; rad = np.hypot(x, y)
# (behind him: the night, and his blood moon risen in it, a little up and to one side)
mxm, mym = x - 0.07, y + 0.08; mr = np.hypot(mxm, mym) / (IN * 2)
moonD = step(0.36 - mr, -0.006, 0.006)
grain = blur(np.random.default_rng(7).random((S, S)).astype(np.float32), 6)
bg = np.array([0.03, 0.012, 0.02]) + (np.exp(-((rad / (IN * 0.9)) ** 2)) * 0.12)[..., None] * np.array([0.5, 0.06, 0.06])
moon = (np.array([0.62, 0.07, 0.06]) * (0.75 + 0.5 * grain[..., None])) * moonD[..., None]
glow = np.exp(-np.maximum(0, mr - 0.36) / 0.07)[..., None] * np.array([0.55, 0.05, 0.03]) * (1 - moonD[..., None])
bg = bg + moon + glow
# (and him: black, lit at his edges from his moon behind; what burns on him, his crown and cracks, as bright as it is)
burns = np.clip((col[..., 0] - 1.4 * col[..., 2] - 0.1) / 0.25, 0, 1)
white = step(col.min(axis=-1), 0.85, 1.4)  # (his eyes: white-hot)
base = np.clip(col, 0, 1) ** (1 / 2.2); base = np.clip((base - 0.06) * 0.75, 0, 1) * np.array([0.8, 0.72, 0.8])  # (black, as he is: blendi's card)
edge = np.clip(1 - nrm[..., 2], 0, 1) ** 1.5
right, left = np.clip(nrm[..., 0] * 0.9 + nrm[..., 1] * 0.4, 0, 1), np.clip(-nrm[..., 0] * 0.9 + nrm[..., 1] * 0.45, 0, 1)
him = base + (edge * right)[..., None] * np.array([1.2, 0.16, 0.08]) + (edge * left)[..., None] * np.array([0.35, 0.22, 0.32])
him = him * (1 - burns[..., None]) + burns[..., None] * np.clip(np.clip(col, 0, 1) ** (1 / 2.2) * np.array([1.4, 1.0, 0.8]) + np.array([0.15, 0.03, 0.0]), 0, 1)
eyes = blur(arr(img(white * a).filter(ImageFilter.MaxFilter(7))), 1.2)
pic = bg * (1 - a[..., None]) + him * a[..., None]
pic = pic * (1 - eyes[..., None]) + eyes[..., None] * np.array([1.0, 0.97, 0.9])
fire = np.maximum(burns * a, eyes); pic = pic + blur(fire, 9)[..., None] * np.array([0.85, 0.22, 0.06]) + blur(fire, 26)[..., None] * np.array([0.55, 0.1, 0.03])
pic *= (1 - 0.55 * step(rad, IN * 0.72, IN))[..., None]
face_ = img(pic).filter(ImageFilter.MedianFilter(5)).convert('RGBA'); face_.putalpha(img(1 - step(rad, IN - 0.004, IN + 0.004)))
face_ = face_.resize((R, R), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 60, 0)); medal = rim.copy(); medal.alpha_composite(face_)
medal.save(os.path.join(here, 'public', 'ui', 'erebus.webp'), 'WEBP', quality=90, method=6)
print('public/book/study-erebus.webp, public/ui/erebus.webp written')
