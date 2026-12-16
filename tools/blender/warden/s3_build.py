"""Every part of him: a low mesh for the game (with what the painter must know at each point), a fine one to bake from, and who moves it.
The parts are in b0..b4, run here one after another in one namespace; s3_pack.py lays them out and saves work/parts.npz and work/build.blend."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *; from torso import *
from mathutils.bvhtree import BVHTree
for part_ in ('b0_kit', 'b1_cloth', 'b2_body', 'b3_gear', 'b4_props', 's3_pack'):
    f_ = os.path.join(HERE, part_ + '.py'); exec(compile(open(f_, encoding='utf8').read(), f_, 'exec')); say(part_, len(PARTS))
