"""The licensed foundation: an MPFB/MakeHuman young man (CC0), twice: plain, and with MPFB's Mixamo rig's weights."""
import bpy, sys, json, traceback
bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils
addon_utils.enable('bl_ext.blender_org.mpfb', default_set=False)
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
d = TargetService.get_default_macro_info_dict()
d.update(gender=1.0, age=0.5, muscle=0.72, weight=0.42, proportions=0.95, height=0.6)
d['race'] = dict(asian=0.42, caucasian=0.58, african=0.0)
b = HumanService.create_human(macro_detail_dict=d)
try:
    r = HumanService.add_builtin_rig(b, 'mixamo')
    print('RIG', r.name, [x.name for x in r.data.bones])
except Exception: traceback.print_exc()
b = bpy.data.objects[b.name]
print('KEYS', b.data.shape_keys and [k.name for k in b.data.shape_keys.key_blocks])
print('GROUPS', [g.name for g in b.vertex_groups])
import os
from bl_ext.blender_org.mpfb.services.locationservice import LocationService
t = LocationService.get_mpfb_data('targets')
out = []
for root, _, fs in os.walk(t):
    for f in fs: out.append(os.path.relpath(os.path.join(root, f), t))
print('TARGETS', len(out)); open('/work/targets.txt', 'w').write('\n'.join(sorted(out)))
bpy.ops.wm.save_as_mainfile(filepath='/work/human0.blend')
