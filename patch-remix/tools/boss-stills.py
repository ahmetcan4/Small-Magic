"""The Bosses page's figures, from tools/boss-stills.mjs's passes: public/ui/stage-<id>.webp (what he looks like, cut out)
and public/ui/stage-<id>-n.webp (three grey pictures side by side: which way he faces, across, then up;
then what of him burns by itself, or, of Varuun, is gold. Side by side, not as one picture's red, green and blue: WebP keeps
colour coarsely, which showed as a grid on his skin).
    python tools/boss-stills.py [--size 1280] [--in shots/work/stage] [--only hyperion,orvane,mahoraga,erebus]"""
import argparse, os
import numpy as np
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser(); ap.add_argument('--size', type=int, default=1280); ap.add_argument('--in', dest='src', default='shots/work/stage')
ap.add_argument('--only', default='hyperion,orvane,mahoraga,erebus')
a = ap.parse_args()
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

def load(path):
    v = np.fromfile(path, np.float16); n = int((v.size / 4) ** 0.5)
    return np.nan_to_num(v.reshape(n, n, 4)[::-1].astype(np.float32))

def small(x):
    """Made smaller, each channel as floats (the colours still carry their cover, so no edge takes the dark behind it)."""
    return np.stack([np.asarray(Image.fromarray(x[..., k]).resize((a.size, a.size), Image.LANCZOS)) for k in range(x.shape[-1])], -1)

for name in a.only.split(','):
    c, n = small(load(f'{a.src}/{name}.rgba')), small(load(f'{a.src}/{name}.nrm'))
    # (his cover is the second pass's: in the first, what of Orvane burns is drawn over him with none of its own)
    cover = np.clip(n[..., 3:], 0, 1); safe = np.maximum(cover, 1e-3)
    col, nrm = np.clip(c[..., :3] / safe, 0, 8), np.clip(n[..., :3] / safe, 0, 1)
    # (what burns by itself: far redder than it is blue, and bright)
    burns = np.clip((col[..., 0] - 1.6 * col[..., 2] - 0.22) / 0.4, 0, 1)
    if name == 'mahoraga':  # (nothing of him burns: here it is his wheel, which is gold; a horn's tip comes up beside it, and is not)
        burns = (np.mgrid[0:a.size, 0:a.size][0] < a.size * 0.25) * np.clip((col[..., 0] / np.maximum(col[..., 2], 1e-3) - 1.2) / 0.4, 0, 1)
    if name == 'erebus':  # (his cracks burn white at their hearts, and his eyes: what is brighter than paint is lit, whatever its colour)
        lum = col @ np.array([0.3, 0.6, 0.1], np.float32)
        burns = np.maximum(burns, np.clip((lum - 0.55) / 0.5, 0, 1))
    if name == 'hyperion':  # (all of the sun burns, its white-hot parts too)
        y, x = np.mgrid[0:a.size, 0:a.size] / a.size
        burns = np.maximum(burns, (np.hypot(x - 0.513, y - 0.292) < 0.168) * np.clip((col[..., 0] - 0.35) / 0.2, 0, 1))
    srgb = np.clip(col, 0, 1) ** (1 / 2.2)
    # (what is past his edge takes the colour of the nearest of him, so that the lossy blocks do not bleed black into it)
    def spread(v, flat):
        im = Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)); m = Image.fromarray((cover[..., 0] > 0.6).astype(np.uint8) * 255)
        bg = Image.new('RGB', im.size, flat)
        for r in (24, 12, 6, 3):
            k = np.asarray(m.filter(ImageFilter.GaussianBlur(r)), np.float32)[..., None] / 255
            x = Image.new('RGB', im.size); x.paste(im, mask=m)
            bl = np.asarray(x.filter(ImageFilter.GaussianBlur(r)), np.float32) / np.maximum(k, 1e-3)
            bg = Image.composite(Image.fromarray(np.clip(bl, 0, 255).astype(np.uint8)), bg, Image.fromarray(((k[..., 0] > 0.02) * 255).astype(np.uint8)))
        bg.paste(im, mask=m); return bg
    rgb = spread(srgb, (20, 18, 24)); rgb.putalpha(Image.fromarray((cover[..., 0] * 255).round().astype(np.uint8)))
    # (but nothing burns past his edge: the page blurs this one for the glow about him)
    nb = np.asarray(spread(np.dstack([nrm[..., 0], nrm[..., 1], burns]), (128, 128, 0))).copy()
    nb[..., 2] = (burns * cover[..., 0] * 255).astype(np.uint8); nb = Image.fromarray(np.hstack([nb[..., k] for k in range(3)])).convert('RGB')
    for im, f, q in ((rgb, f'stage-{name}.webp', 84), (nb, f'stage-{name}-n.webp', 80)):
        p = os.path.join(here, 'public/ui', f); im.save(p, quality=q, method=6, exact=True, use_sharp_yuv=True); print(f, os.path.getsize(p) // 1024, 'KB')
