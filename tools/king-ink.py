# Orvane's book art, from his own model as the game draws it (tools/boss-stills.mjs, his head and the whole of him, cut out):
#   public/book/study-king.webp   his study, in the wizard's ink: the whole of him on his wings, his mask drawn again larger,
#                                 and the eclipse he brings worked out beside it
#   public/ui/15.webp             his medallion: the mask, horns and burning ring, in the ring every medallion has
#   node tools/boss-stills.mjs --only orvane-face,orvane-medal,orvane-body --out shots/work/king-art      (npm run build first), then
#   python tools/king-ink.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
work = os.path.join(here, 'shots', 'work', 'king-art')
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
    """A square of it, at another size (in parts of its width)."""
    n = t.shape[0]; b = (int(x0 * n), int(y0 * n), int((x0 + side) * n), int((y0 + side) * n))
    f = lambda a: np.asarray(Image.fromarray(a).crop(b).resize((size, size), Image.LANCZOS))
    return f(t) if t.ndim == 2 else np.dstack([f(t[..., i]) for i in range(t.shape[2])])


def ink(col, nrm, a, scale=1.0, dark=0.42):
    """Line where his form turns or ends, two ways of hatching where he is in shade; what burns is left as paper. -> 0..1"""
    lum = (np.clip(col, 0, 1) @ np.array([0.3, 0.55, 0.15], np.float32)) ** (1 / 2.2)
    burns = np.clip((col[..., 0] - 1.6 * col[..., 2] - 0.15) / 0.3, 0, 1)
    n = np.dstack([blur(nrm[..., i] * 0.5 + 0.5, 0.9 * scale) for i in range(3)])
    turn = sum(np.hypot(*np.gradient(n[..., i])) for i in range(3)) * scale
    edge = np.hypot(*np.gradient(blur(a, 0.8 * scale))) * scale
    line = np.maximum(step(turn, 0.06, 0.17) * 0.95, step(edge, 0.08, 0.25))
    # (what is only painted on him, his feathers and what burns, is told by its colour)
    soft, broad = blur(lum, 0.9 * scale), blur(lum, 4 * scale); line = np.maximum(line, step((broad - soft) / (broad + 0.06), 0.06, 0.2) * 0.8)
    line = np.maximum(line, step(np.hypot(*np.gradient(blur(burns, scale))) * scale, 0.08, 0.25))
    # (lit by the wizard's candle, over the left shoulder, and not by the game's dusk: he is black, and would be all ink)
    lit = np.clip(nrm @ np.array([-0.55, 0.6, 0.58], np.float32), 0, 1) * 0.75 + 0.5 * np.clip(lum, 0, 1); shade = 1 - blur(lit, 1.5 * scale)
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32); p = 6.5 * scale
    wob = 1.4 * scale * np.sin(x / (31 * scale)) + 1.1 * scale * np.sin(y / (23 * scale))
    def hatch(u, t): # (heavier the deeper the shade)
        d = np.abs(((u + wob) / p) % 1 - 0.5) * 2; w = np.clip(t, 0, 1) * 0.75
        return step(w - d, -0.12, 0.14) * (t > 0)
    h = np.maximum(hatch((x + y) * 0.7071, (shade - dark) / 0.5), hatch((x - y) * 0.7071, (shade - dark - 0.2) / 0.45))
    return np.maximum(line * (1 - 0.5 * burns), h * 0.85 * (1 - burns)) * step(a, 0.2, 0.6)


def bounds(a):
    ys, xs = np.where(a > 0.3); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


face, coin, body = load('orvane-face'), load('orvane-medal'), load('orvane-body')

# ---- the study ----
Q, W, H = 2, 1000, 747
sheet = np.zeros((H * Q, W * Q), np.float32)


def lay(v, x, y):
    h, w = v.shape; s = sheet[y:y + h, x:x + w]; s[:] = np.maximum(s, v[:s.shape[0], :s.shape[1]])


x0, y0, x1, y1 = bounds(body[2]); n = body[2].shape[0]; k = (H - 30) * Q / (y1 - y0)
side = max(x1 - x0, y1 - y0); sz = int(side * k); fig = [cut(t, x0 / n, y0 / n, side / n, sz) for t in body]
lay(ink(*fig, scale=1.35, dark=0.42), 12 * Q, 15 * Q)
pen = Image.new('L', (W * Q, H * Q), 0); d = ImageDraw.Draw(pen); ring = lambda x, y, r, w, f=235: d.ellipse([(x - r) * Q, (y - r) * Q, (x + r) * Q, (y + r) * Q], outline=f, width=int(w * Q)); seg = lambda a, b, c, e, w, f=220: d.line([a * Q, b * Q, c * Q, e * Q], fill=f, width=max(1, int(w * Q)))
# (his mask again, in a ring of its own)
cx, cy, r = 862, 452, 126
m = 2 * r * Q; mask = [cut(t, 0.21, 0.36, 0.52, m) for t in face]; yy, xx = np.mgrid[0:m, 0:m]
lay(ink(*mask, scale=1.5, dark=0.42) * (np.hypot(xx - m / 2, yy - m / 2) < m / 2 - 2), (cx - r) * Q, (cy - r) * Q)
ring(cx, cy, r, 1.8); ring(cx, cy, r + 5, 0.7, 150)
# (and the eclipse, worked out: the sun, what is put before it, and where its shadow falls)
sx, sy, sr = 902, 128, 46
ring(sx, sy, sr, 1.3); ring(sx, sy, sr + 22, 0.7, 120)
d.ellipse([(sx - 37) * Q, (sy - 37) * Q, (sx + 37) * Q, (sy + 37) * Q], fill=225)
for i in range(32):
    t = i / 32 * 2 * np.pi; l = 18 if i % 2 else 32; seg(sx + np.cos(t) * (sr + 5), sy + np.sin(t) * (sr + 5), sx + np.cos(t) * (sr + l), sy + np.sin(t) * (sr + l), 0.9, 200)
seg(sx - 96, sy, sx + 92, sy, 0.6, 130); seg(sx, sy - 92, sx, sy + 96, 0.6, 130)
sheet = np.maximum(sheet, arr(pen))
al = img(sheet).resize((W, H), Image.LANCZOS); out = Image.new('RGBA', (W, H), INK + (0,)); out.putalpha(al.point(lambda v: int(255 * (v / 255) ** 0.8 * 0.96)))
out.save(os.path.join(here, 'public', 'book', 'study-king.webp'), 'WEBP', quality=88, method=6)

# ---- the medallion: painted four times as large, and set in the ring the medallions share (14's) ----
rim = Image.open(os.path.join(here, 'public', 'ui', '14.webp')).convert('RGBA'); R = rim.width; S = R * 4
IN = 0.338  # (the hole in the ring, in parts of its width)
DIA = 0.6; view = DIA / (2 * IN)  # (what of the picture fills it)
col, nrm, a = (cut(t, 0.492 - view / 2, 0.53 - view / 2, view, S) for t in coin); a = np.clip(a, 0, 1)
y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S - 0.5; rad = np.hypot(x, y)
# (behind him: the violet dark the others have, and the light of the eclipse standing in the middle of it)
hx, hy = x - 0.026, y - 0.002; hr = np.hypot(hx, hy) / (IN * 2); ang = np.arctan2(hy, hx)
rays = 0.72 + 0.28 * np.sin(ang * 11 + 1.3 * np.sin(ang * 3)) * np.sin(ang * 7 + 2)
glow = np.exp(-np.abs(hr - 0.45) / np.where(hr > 0.45, 0.075 * rays, 0.045)) * 0.85
bg = np.array([0.075, 0.045, 0.15]) + glow[..., None] * np.array([0.95, 0.33, 0.06]) + (np.exp(-((hr / 0.3) ** 2)) * 0.2)[..., None] * np.array([0.55, 0.32, 1.0])
# (and him: his own colours, brought up, and an edge of light from each side, or at the size of a coin he is a black shape on black)
burns = np.clip((col[..., 0] - 1.6 * col[..., 2] - 0.12) / 0.2, 0, 1)
slit = blur(arr(img(burns * a * (np.hypot((x + 0.015) / 0.16, (y + 0.0) / 0.10) < 1) * step(col[..., 1], 0.5, 1.0)).filter(ImageFilter.MaxFilter(9))), 1.5)  # (his eyes: a little wider than they are, or they close at the size of a coin)
base = np.clip(col, 0, 1) ** (1 / 2.2); base = np.clip((base - 0.10) * 1.5, 0, 1) * np.array([0.92, 0.9, 1.08])
edge = np.clip(1 - nrm[..., 2], 0, 1) ** 1.6
right, left = np.clip(nrm[..., 0] * 0.9 + nrm[..., 1] * 0.3, 0, 1), np.clip(-nrm[..., 0] * 0.9 + nrm[..., 1] * 0.45, 0, 1)
him = base + (edge * right)[..., None] * np.array([1.15, 0.42, 0.10]) + (edge * left)[..., None] * np.array([0.42, 0.40, 0.85])
him = him * (1 - burns[..., None]) + burns[..., None] * np.clip(np.clip(col, 0, 1) ** (1 / 2.2) * np.array([1.4, 1.3, 1.0]) + np.array([0.12, 0.08, 0.0]), 0, 1)
pic = bg * (1 - a[..., None]) + him * a[..., None]
pic = pic * (1 - slit[..., None]) + slit[..., None] * np.array([1.0, 0.86, 0.5])
fire = np.maximum(burns * a, slit); pic = pic + blur(fire, 9)[..., None] * np.array([0.8, 0.32, 0.06]) + blur(fire, 26)[..., None] * np.array([0.6, 0.18, 0.03])
pic *= (1 - 0.55 * step(rad, IN * 0.72, IN))[..., None]  # (darker under the ring, as the others are)
face_ = img(pic).filter(ImageFilter.MedianFilter(5)).convert('RGBA'); face_.putalpha(img(1 - step(rad, IN - 0.004, IN + 0.004)))
face_ = face_.resize((R, R), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 60, 0)); medal = rim.copy(); medal.alpha_composite(face_)
medal.save(os.path.join(here, 'public', 'ui', '15.webp'), 'WEBP', quality=90, method=6)
print('public/book/study-king.webp, public/ui/15.webp written')
