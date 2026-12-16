# Release Recollection's book art and medallion, drawn from the game's own renders in the manner of the others:
#   public/ui/rose.webp           the great rose on the painted indigo ground, in the ring every medallion has
#   public/book/study-rose.webp   his study: the great rose and the briars it stands on, in sepia line and hatching; and
#                                 the land from over it, which is drawn from the same lines it is planted by (rose.js)
# Each is drawn with nothing else in the world, so it needs no cutting out:
#   node tools/rose.mjs --name ink-face --foe none --alone --cam "g:0.12,0.35,2.9" --r 5.9
#   node tools/rose.mjs --name ink-body --foe none --alone --size 1280x960 --cam "g:0.75,-1.2,6.2" --r 5.2
# Pillow only.   python tools/rose-ink.py
import math
import os
import random
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
work, ui = os.path.join(here, 'shots', 'work'), os.path.join(here, 'public', 'ui')
INK = (0x35, 0x26, 0x1a)
clamp = lambda v: max(0, min(255, int(v)))
load = lambda name: Image.open(os.path.join(work, name)).convert('RGB')


# (what is drawn, on black)
def mask_of(rgb): r, g, b = rgb.split(); return ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: clamp((v - 10) * 8))


# ---- the medallion ----
a = load('ink-face-01-r5.90-alone.png')
RING = Image.open(os.path.join(ui, '14.webp')).convert('RGBA')
R, S = RING.width, RING.width * 3
rnd = random.Random(21)
g = Image.new('RGB', (S, S), (30, 22, 62))
for size, k in ((6, 26), (14, 14), (32, 7)):
    n = Image.new('L', (size, size)); n.putdata([rnd.randint(0, 255) for _ in range(size * size)])
    n = n.resize((S, S), Image.BICUBIC).filter(ImageFilter.GaussianBlur(S / size / 2.5))
    g = Image.composite(Image.new('RGB', (S, S), (62, 46, 112)), g, n.point(lambda v: clamp(v * k / 100)))
halo = Image.new('L', (S, S), 0); ImageDraw.Draw(halo).ellipse((S * 0.12, S * 0.12, S * 0.88, S * 0.88), fill=255)
g = Image.composite(Image.new('RGB', (S, S), (120, 170, 255)), g, halo.filter(ImageFilter.GaussianBlur(S * 0.1)).point(lambda v: clamp(v * 0.42)))
cx, cy, w = 648, 378, 300
box = (cx - w, cy - w, cx + w, cy + w)
oval = Image.new('L', a.size, 0); ImageDraw.Draw(oval).ellipse((cx - 262, cy - 285, cx + 268, cy + 268), fill=255)
m = ImageChops.multiply(mask_of(a), oval.filter(ImageFilter.GaussianBlur(2)))
fig = ImageEnhance.Contrast(ImageEnhance.Color(a).enhance(1.2)).enhance(1.45).crop(box).resize((S, S), Image.LANCZOS)
g.paste(fig, (0, 0), m.crop(box).resize((S, S), Image.LANCZOS))
g = ImageEnhance.Color(g.filter(ImageFilter.ModeFilter(5)).filter(ImageFilter.SMOOTH_MORE)).enhance(1.12)
D = int(0.33 * R * 2) + 4
art = g.resize((D, D), Image.LANCZOS).convert('RGBA')
disc = Image.new('L', (D, D), 0); ImageDraw.Draw(disc).ellipse((2, 2, D - 2, D - 2), fill=255); art.putalpha(disc.filter(ImageFilter.GaussianBlur(1.0)))
medal = RING.copy(); medal.alpha_composite(art, ((R - D) // 2, (R - D) // 2))
medal.save(os.path.join(ui, 'rose.webp'), 'WEBP', quality=90, method=6)


# ---- the study ----
def hatching(size, period, way):
    img = Image.new('L', size, 0); d = ImageDraw.Draw(img); w, h = size
    for k in range(-h, w + h, period): d.line([(k, 0), (k + h, h)] if way > 0 else [(k + h, 0), (k, h)], fill=255, width=1)
    return img


def ink(rgb, m, scale=1.0):
    lum = ImageOps.autocontrast(rgb.convert('L'), cutoff=1)
    soft, broad = lum.filter(ImageFilter.GaussianBlur(0.9 * scale)), lum.filter(ImageFilter.GaussianBlur(3.2 * scale))
    line = ImageChops.subtract(broad, soft, scale=1 / 11.0)
    edge = m.filter(ImageFilter.FIND_EDGES).point(lambda v: clamp(v * 1.3))
    shade, p = ImageOps.invert(soft), max(4, int(6 * scale))
    h1 = ImageChops.multiply(hatching(rgb.size, p, 1), shade.point(lambda v: clamp((v / 255 - 0.5) * 3.4 * 255)))
    h2 = ImageChops.multiply(hatching(rgb.size, p, -1), shade.point(lambda v: clamp((v / 255 - 0.7) * 4 * 255)))
    al = ImageChops.multiply(ImageChops.lighter(ImageChops.lighter(line, edge), ImageChops.lighter(h1, h2).point(lambda v: clamp(v * 0.7))), m)
    out = Image.new('RGBA', rgb.size, INK + (0,)); out.putalpha(al)
    return out


a = load('ink-body-01-r5.20-alone.png')
# (the rose and what carries it, let go of toward the ground and to either side, as a drawing is)
W0, H0 = a.size
fade = Image.new('L', a.size, 0); d = ImageDraw.Draw(fade)
d.ellipse((450, 290, 800, 640), fill=255); d.polygon([(690, 480), (820, 530), (960, 640), (1120, 860), (1080, 930), (540, 930), (660, 700)], fill=255)
m = ImageChops.multiply(mask_of(a), fade.filter(ImageFilter.GaussianBlur(26)))
body = ink(a, m, 1.1)
W, H = 1000, 747
sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
k = H / H0 * 1.3
body = body.resize((int(W0 * k), int(H0 * k)), Image.LANCZOS)
x1, y1 = int(465 * k), int(275 * k)
sheet.alpha_composite(body.crop((x1, y1, x1 + 690, y1 + H - 40)), (10, 20))
# the land, from over it: eight rings of petals, each out from under the last
big = Image.new('RGBA', (900, 900), INK + (0,)); d = ImageDraw.Draw(big); C = 450; u = 430 / 35.5
lip = lambda i, t: (2.6 + i * (3.1 + 0.2 * i)) * (0.8 + 0.24 * abs(math.cos(t * (3 + i) * 0.5 + i * 2.4)))
rnd = random.Random(4); seen = lambda i, t: max([lip(j, t) for j in range(i)] or [0])
for i in range(8):
    last = None
    for q in range(1441):
        t = q / 1440 * math.tau; r = lip(i, t) + 0.1 * math.sin(t * 31 + i) ; p = (C + math.sin(t) * r * u, C + math.cos(t) * r * u)
        if last and lip(i, t) > seen(i, t): d.line((last, p), fill=INK + (235,), width=3)
        last = p
    for q in range(90 + 26 * i):
        t = rnd.random() * math.tau; r1 = seen(i, t); r2 = r1 + (lip(i, t) - r1) * rnd.uniform(0.25, 0.62)
        if r2 > r1 + 0.1: d.line((C + math.sin(t) * r1 * u, C + math.cos(t) * r1 * u, C + math.sin(t + 0.01) * r2 * u, C + math.cos(t + 0.01) * r2 * u), fill=INK + (120,), width=2)
# (and the one who cast it, a dot at the edge of the heart, with a ring round it)
d.ellipse((C - 9, C + 98, C + 9, C + 116), fill=INK + (255,)); d.ellipse((C - 24, C + 83, C + 24, C + 131), outline=INK + (220,), width=3)
big = big.resize((300, 300), Image.LANCZOS)
sheet.alpha_composite(big, (690, 60))
twig = Image.new('RGBA', (900, 600), INK + (0,)); d = ImageDraw.Draw(twig)
# one hand's breadth of briar, its thorns raked back
x0, y0 = 60, 400
pts = [(x0 + s * 7.6, y0 - 190 * math.sin(s / 100 * math.pi) + 30 * math.sin(s / 9)) for s in range(0, 101, 2)]
for o in (-20, 20): d.line([(x, y + o * (1 - 0.5 * i / 50)) for i, (x, y) in enumerate(pts)], fill=INK + (235,), width=6, joint='curve')
for i in range(4, 48, 6):
    x, y = pts[i]; s = -1 if (i // 6) % 2 else 1; w = 20 * (1 - 0.5 * i / 50)
    d.line([(x - 18, y + s * w), (x - 46, y + s * (w + 56)), (x + 18, y + s * w)], fill=INK + (235,), width=6, joint='curve')
sheet.alpha_composite(twig.resize((300, 200), Image.LANCZOS), (690, 470))
sheet.save(os.path.join(here, 'public', 'book', 'study-rose.webp'), 'WEBP', quality=88, method=6)
print('public/ui/rose.webp, public/book/study-rose.webp written')
