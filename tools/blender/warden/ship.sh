#!/bin/bash
# ship.sh <public/warden>: his file and his pictures
cd "$(dirname "$0")"; blender -b --factory-startup -P s7_export.py -- "$1" 2>&1 | grep -E "\[w\]|Error|Trace|line"; python s8_maps.py "$1"
