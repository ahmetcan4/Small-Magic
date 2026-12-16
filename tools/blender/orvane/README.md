# Orvane's model, from the fine one to the game's

The fine model (about 6 million triangles) is built by the scripts in the design repo, `presence/redesign/a-regent/v4`.
These make the game's files from it:

1. `blender -b regent_v4.blend -P bake.py -- low` writes `low/orvane_model.glb` and `low/maps.npz`
   (needs the Python package `xatlas` in `/work/py`).
2. `python pack.py low <repo>/public/king` writes `orvane_model.glb` and the maps `_alb` (colour), `_nrm` (fine
   normals, occlusion in blue) and `_fis` (what burns: R at rest, G the forearm's warning, B the change of phase).
3. `python finish.py <out dir>` is the last pass, with no Blender: run from a folder that has `glb.py` and step 2's files
   as `low/packed.glb` and `low/packed_{alb,nrm,fis}.webp`. It takes off what the packing got wrong and builds it again as
   clean plates, each with its own piece of the maps (helmet, mask, horns, neck, left gauntlet, thighs, shins, feet, the
   back of his waist, every feather), chars his bare hand, traces the shadows again and removes what is never seen.
   About 2.5 minutes; needs `numpy scipy pillow trimesh embreex`. Its output is what is in `public/king`.
4. `node tools/model-check.mjs` checks the result against what the game needs.

`shots.py` takes the review stills of the fine model, `lowshots.py` the same ones of the baked one.
