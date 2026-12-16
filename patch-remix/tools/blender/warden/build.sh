#!/bin/bash
# build.sh tag views [size]: every part again, then looked at (nothing to look at if it failed)
cd "$(dirname "$0")"; rm -f ../work/build.blend; blender -b --factory-startup -P s3_build.py 2>&1 | grep -E "Error|Trace|File|assert|\[w\] .*(triang|atlas|points)"; [ -f ../work/build.blend ] || { echo BUILD FAILED; exit 1; }; [ -z "$2" ] || bash sheet.sh work/build.blend "$1" "$2" "${3:-900}"
