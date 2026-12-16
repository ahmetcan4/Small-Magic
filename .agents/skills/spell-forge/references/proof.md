# Proof: `tools/spell-forge.mjs`

One command films, records, measures and checks a cast in the **built** page. Its folder is the only evidence a
review may use. The full option list is in the header of `tools/spell-forge.mjs`.

## Run it
```sh
npm run build                                   # always: the tool warns if src/ is newer than dist/
export CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe"   # (PowerShell: $env:CHROME = "...")
node tools/with-chrome-lock.mjs node tools/spell-forge.mjs --spell <key> --hold 3.4 --seconds 10 \
  --marks "0.3:tell,1.5:gathering,3.2:hush,3.45:blow,4.2:payoff,7:aftermath,9.5:return" --label r1
```
- Run it in the background (it takes about 5-10 minutes for 10 s of spell; the parity pass loads the page once per
  rate) and wait on the task; don't poll. Never run two browser tools at once: `with-chrome-lock` serialises them,
  and `dist/` must not be rebuilt while one runs.
- `--marks` come from the blueprint's beat sheet. The tool adds impact frames (6 and 2 frames before, the hit, 2, 6
  and 15 after) at the loudest blow it finds in the sound.
- Stages: `--casts "rose,2.2,0;rose,1.5,6"` (key, hold, start). A target: `--query "boss=orvane"`, or
  `--setup "await L.kings?.summon?.()"`. Stand and aim with `--at "x,z,fx,fz" --pitch 0.25`.
- Spell state the default probe can't see: `--probe "({ ring: L.<key>.ring.scale.x, theme: L.<key>.themeGain })"`.
  Deliberately random fields (a flicker seed) go in `--ignore`.
- Quick iteration: `--passes film` (about 2 min). The full set runs before every council round.
- Perf on the real monitor: `--passes perf --headed` (vsync on, at the display's own rate: 144/180/240 Hz).

## What it writes: `shots/forge/<key>/<label>/`
| File | Use |
| --- | --- |
| `film.mp4` | the cast from the gameplay camera, stepped at 60 Hz (every frame whole), with the sound worked out offline |
| `key-NN.png`, `keyframes.jpg` | stills at the marks, and a contact sheet |
| `impact-*.png` | the frames round the blow, for checking impact frames and blown-out cores |
| `strip.jpg` | four frames a second of the whole cast: pacing and contrast at a glance |
| `sound.wav`, `sound-spectrum.png`, `sound-wave.png` | the mix as heard, and pictures of it |
| `report.md` / `report.json` | every gate, every number, and the **ceiling** |

## The passes and their gates (each failed gate caps the score)
| Pass | Measures | Caps |
| --- | --- | --- |
| film | stepped CPU per frame; shaders linked after the first press; what every exposed state did, when (the 60 Hz timeline) | shader linked mid-cast → 7 |
| sound | R128 integrated loudness and LRA, true peak, clipped samples, mix peak, onsets, **the blow**, **vacuum depth**, **sub share**, **tail**, silence share, loudness by second | silent → 4; clipping or true peak > -0.3 dBTP → 7; vacuum < 6 dB → 8.5; sub < -20 dB → 8.5; tail < 1.2 s → 8.5 |
| parity | the cast stepped at 60 (reference), 144, 240 Hz and uneven frames: state order and change times (tolerance one 60 Hz frame plus one frame at that rate), every number's drift as a share of its range, the blow's time in the sound, envelope correlation | states or blow off → 6; numbers drift (p90 > 8% of range) → 7.5 |
| perf | real time at 1920x1080, `q=high&sharp=1`, 3 s idle, the cast, 3 s after: fps, 1% low, p50/p95/p99/max, CPU and GPU per frame, spikes, long tasks, shaders linked, alloc MB/s, GCs | any spike (over 2x idle median or 1.5x idle p99) → 7; shader linked → 7; 1% low < min(180, 75% of idle) → 7.5; fps down > 20% → 8; slower after than before → 7 |
| leak | cast and let finish twice (growth between the two), R while gathering, R just after release, another spell taken up mid-cast: extra drawn objects, post channels, states, FOV, voices, busy, NaN | anything left → 6.5 |
| all | page errors, console errors, failed requests | any error → 5 |

`ceiling` = the lowest cap. It is a hard limit on every council score that round.

## Reading it honestly
- **Look at every PNG yourself**, with the Read tool. A report full of numbers can still hide an ugly frame.
- Headless perf compares windows on *this* machine. It does not measure a player's frame rate. Say so, and use
  `--headed` for the real-display claim (180+ FPS means 1% low ≥ 180 on the owner's monitor).
- Parity false alarms: a number driven by intentional randomness (shake seeded per frame, flicker) can drift. Before
  ignoring it, check the code: if it is chance per frame, it is a real dt bug (dt-discipline.md rule 6). `--ignore` only
  what is random by design and rate-independent in distribution.
- The sound analysis finds *the loudest onset*. If the spell's real blow is not the loudest moment, the vacuum and impact
  frames are measured at the wrong place: fix the mix, or say so.
- The proof is made with the recordings in `dist/audio` if present (`node tools/sounds.mjs check`). Note in the brief
  whether they were.
