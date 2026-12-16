#!/bin/bash
# sheet.sh in.blend tag views [size]: stills, side by side, in wip/<tag>.jpg
cd "$(dirname "$0")/.."; mkdir -p wip/_s; rm -f wip/_s/*; blender -b --factory-startup -P src/look.py -- "$1" wip/_s/s "$3" "${4:-700}" 2>&1 | grep -E "Error|Trace|line |\[w\]" ; IN=""; N=0; for v in ${3//,/ }; do IN="$IN -i wip/_s/s_$v.png"; N=$((N+1)); done
if [ $N = 1 ]; then ffmpeg -y -v error $IN -q:v 3 wip/$2.jpg; else ffmpeg -y -v error $IN -filter_complex hstack=inputs=$N -q:v 3 wip/$2.jpg; fi; echo wip/$2.jpg
