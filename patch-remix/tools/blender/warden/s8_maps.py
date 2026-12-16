"""His three pictures, for the game: s8_maps.py <outdir>"""
import sys, os
from PIL import Image, features
HERE = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(os.path.dirname(HERE), 'work'); O = sys.argv[1]; os.makedirs(O, exist_ok=True)
Image.open(os.path.join(W, 'albedo.png')).save(os.path.join(O, 'warden_alb.webp'), quality=90, alpha_quality=92, method=6, exact=True)
Image.open(os.path.join(W, 'normal.png')).convert('RGB').save(os.path.join(O, 'warden_nrm.webp'), quality=93, method=6)
Image.open(os.path.join(W, 'stuff.png')).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(O, 'warden_orm.webp'), quality=84, method=6)
print({f: os.path.getsize(os.path.join(O, f)) // 1024 for f in os.listdir(O)}, 'KB')
