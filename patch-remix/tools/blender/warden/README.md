# The Warden's model, from his scripts to the game's files

He is built, dressed, baked and painted by these scripts, with no hand work in between: Blender 5.3 run in the background,
and Python with `numpy pillow scipy`. Put this folder's files in `<work>/src`; they read and write `<work>/base`, `work`,
`ref` and `wip` beside it.

What they start from, both CC0 1.0 (so free to use, change and pass on):

- **His body, hands and neck**: a MakeHuman figure, made by MPFB (`make_human.py`, with the MPFB extension on). It writes
  `base/human0.blend`; the shape targets `s1_body.py` names are copied from MPFB to `base/targets`.
- **His face**: the face of pixiv's VRoid sample `HairSample_Male` (its licence is written in the file: CC0), saved as
  `ref/HairSample_Male.glb`. https://opengameart.org/content/vroid-studio-cc0-models

Then, once for the body and whenever its shape changes:

1. `blender -b --factory-startup -P s1_body.py`, then `s1b_anime.py` the same way (the face: its scale is the same all
   ways but for a few hundredths, because an anime face that is stretched stops looking like one).
2. `./sim.sh` lets the trousers, sleeves, cape and skirts fall on him.

And for every change after that:

3. `./all.sh <name> [views] [size]` builds him (`b0`..`b4`, `s3`), bakes his normals and his shade from the fine mesh
   (`s4`, about 15 minutes), paints him (`s5`, `p1`..`p3`) and takes stills into `wip/<name>.jpg`. The views are in
   `look.py`. `QUICK=--nobake ./all.sh ...` leaves out the bake, about 2 minutes: for looking at shapes and colours.
4. `./ship.sh <repo>/public/warden` writes `warden.glb` and the three pictures.
5. In the repo: `npm run build`, then `node tools/warden-look.mjs` takes stills of him in the game.

## What is in the files

- `warden.glb`: two meshes on one set of bones. `Warden`, 27,012 triangles, is him; `WardenLight`, 8,046, is for his
  afterimages and the giant. The bones are the game's own (`REST` in `src/warden.js`, and `common.py`: keep the two
  alike) and, after them, those his clothes hang by (`src/warden-cloth.js` moves them).
- `warden_alb.webp`: colour; its alpha is 1 less his own light (eyes, runes, eclipse, flask).
- `warden_nrm.webp`: fine normals in red and green, shade in blue.
- `warden_orm.webp`: roughness, metal, and the nap of cloth.

The shader that reads them is in `src/wizard.js` (`painted`, `STUFFS`).
