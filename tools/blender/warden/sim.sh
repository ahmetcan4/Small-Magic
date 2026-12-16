#!/bin/bash
cd "$(dirname "$0")"; for n in ${1:-trouser sleeve cape skirt}; do blender -b --factory-startup -P s2_sim.py -- $n 2>&1 | grep -E "Error|Trace|line |\[w\]" & done; wait
blender -b --factory-startup -P s2_sim.py -- show 2>&1 | grep -E "Error|Trace|line "; bash sheet.sh work/sim.blend sim7 front,three,side,back,back3 900
