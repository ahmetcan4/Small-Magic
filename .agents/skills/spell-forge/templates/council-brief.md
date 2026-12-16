# Council round <N>: <Spell name> (`<key>`)

You are reviewing a spell for **Small Magic: Eclipse**, a browser game (three.js, WebGL2, custom GLSL, Web Audio,
everything procedural). **This review is read-only.** Read only this folder; do not edit anything in the game's
checkout. Return your report inline as your final message.

## The goal (the owner's words, condensed)
<the fantasy, quoted from BLUEPRINT.md §1>. The bar: a $100M studio's signature ultimate, with sakuga-level choreography,
AAA VFX and cinema-grade sound with a temporary theme hijack, running butter-smooth at 180+ FPS in a browser, and
jaw-dropping from the **normal gameplay camera**, not a close-up. It must be original: no franchise's names, shapes,
chants or music.

## What it does (the beat sheet)
<BLUEPRINT.md §3, condensed: each beat with its time range>

## Since the last round
<round 1: "first review". Otherwise: each upgrade applied, and each suggestion rejected and why>

## Evidence (all captured from the built game, at gameplay distance)
- `film.mp4`: the cast from the gameplay camera, every frame stepped at 60 Hz, with the sound worked out offline.
  Recordings present: <yes/no>.
- `frames/key-NN.png` (legend: <n = t s, beat>), `frames/keyframes.jpg`, `frames/strip.jpg` (4 frames a second),
  `frames/impact-*.png` (6 and 2 frames before the blow, the hit, 2, 6 and 15 after).
- `frames/sound-spectrum.png`, `frames/sound-wave.png`.
- `report.md`: sound (LUFS, true peak, vacuum depth, sub share, tail), frame-rate parity (60/144/240/uneven), real-time
  frame times, cleanup after finish, R and switch, console. **Ceiling this round: <x>/10** (the highest score the
  measurable gates allow).
- `code/`: <the spell's files>, `shared.diff`.
Look at every frame yourself.

## Known issues (already seen, not yet fixed)
<list, or "none">

## Rubric (score each 0-10)
<paste the rubric table and the auto-caps from references/council.md verbatim>

Your overall score may not exceed your lowest criterion + 1.5, any auto-cap that applies, or the ceiling above.

## What to return (inline, ≤ 1600 words)
1. Per-criterion scores; the overall score with one sentence why; which auto-caps applied.
2. **Defects** (broken or wrong, not taste): frame or file, and the code responsible where you can tell.
3. **The 6 highest-impact upgrades**, ranked by impact for the effort. For each: what is weak (cite frames or report
   lines), what it should look or sound like, and a concrete change in *this* code (file, function, shader term,
   `BEAT` entry, cue layer).
4. What to leave alone.
5. Timing: any beat to move, lengthen or cut.

Be harsh and specific. Praise is not useful.
