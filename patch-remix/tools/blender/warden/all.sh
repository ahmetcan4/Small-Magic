#!/bin/bash
# all.sh tag [views] [size]: built, baked, painted, shown
cd "$(dirname "$0")"; ./build.sh x "" || exit 1; [ -n "$QUICK" ] || blender -b --factory-startup -P s4_bake.py 2>&1 | grep -E "Error|Trace|\[w\]"; python s5_paint.py $QUICK 2>&1 | grep -E "Error|line|painted|not baked|^ValueError|^NameError"; blender -b --factory-startup -P s6_show.py 2>&1 | grep -E "Error|Trace"; ./sheet.sh work/show.blend "$1" "${2:-face,face3,faces}" "${3:-800}"
