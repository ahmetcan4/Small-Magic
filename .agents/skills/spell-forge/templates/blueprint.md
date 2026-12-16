# <Spell name> (`<key>`): blueprint

_Spell Forge blueprint. Written before any code. Lives at `wizard-game-design\spells\<key>\BLUEPRINT.md`._

## 1. The fantasy
- In the owner's words (quote them):
- In one line, what a player should feel at the blow:
- Tier: 4 (ultimate) / 3 / 2. How it is cast (tap, hold, stages; what fizzles):
- What it acts on (the meadow, a boss, a friend's page) and what it does to them (damage via `entities.harm`, status,
  destruction):
- Originality check: what this is **not** (the references it must not resemble, and how it differs):

## 2. Engine audit
- Nearest existing spells read, and what is reused from each (file:function):
- Post channels it uses (`doom/doomTint`, `gloom`, `white`, `ink`, `aberr`, `shock`, `hole`, `impulses`, `dust`, `nova`,
  new uniform?):
- Camera: `fov` punch, `view` takeover (k curve), or none:
- Sound: module name, cue prefix, buses (`head`/`mix`/feel), lanes (tags), recordings used (all optional):
- Music: procedural or asset (file, licence), how it reaches `sound.ctx` (never `<audio>`), what it ducks:
- Baseline proof (if the spell exists): `shots/forge/<key>/<label>/`, ceiling, the three weakest things seen:

## 3. Beat sheet (the `BEAT` table in code mirrors this, in seconds from the press)
| # | Beat | t start | t end | Picture (layers) | Camera | Post channels | World reacts | Sound layers | Music | `phase` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Tell | 0.00 | 0.15 | | | | | transient + note | | `gather` |
| 2 | Anticipation | | | | | `dark` ↑ ease-in | `still(k)` | riser, sub creep | theme enters | |
| 3 | Takeover | | | | | | sky, sun, light | world ducked | theme full | |
| 4 | Hush | | | everything held | slow push | `pace` 0.05 | | lane to 0.03, glint | muted | `hush` |
| 5 | Blow (impact frames) | | | frame by frame: black, white/ink, colour | kick, FOV +6 | `ink`, `white`, `aberr`, `shock` | | transient / body / **sub on this frame** / crack | downbeat | `blow` |
| 6 | Payoff | | | | | | destruction, scar | debris, far boom | | |
| 7 | Aftermath | | | | held wide | | embers, smoke | hall tail, ringing | last note | `after` |
| 8 | Return | | | | handed back | all channels → rest | birds back | lanes released | crossfade back | `idle` |
Impact frames (frame numbers at 60 Hz from the blow): `+0 black · +1..2 white/ink · +3 colour over-saturated · ...`

## 4. Visual layers (6-10; each with one job)
| Layer | Job | Technique (geometry, shader terms, blending, depth fade) | Count / cost | Low-quality version |
| --- | --- | --- | --- | --- |
| | | | | |

## 5. Sound and score
- Layers per beat (transient, body, sub, tail), with frequencies, envelopes and which are `vital`:
- The vacuum: depth, length, what (if anything) sounds through it:
- Theme: the motif (notes or intervals in the spell's key, rhythm), instrumentation (oscillators, noise, buffer), the
  duck lane (to, attack, hold, release, tag), the crossfade back, behaviour on pause, stopped time, R and mute:
- Targets: true peak ≤ -1 dBTP, vacuum ≥ 12 dB, sub ≥ -12 dB, tail ≥ 2 s, ≤ 12 voices.

## 6. dt, budgets and teardown
- Clocks: what runs on `dt` (paced), on `realDt`, on `uNow`, on the audio clock:
- Every easing, emitter, spring and chance written as in dt-discipline.md (list the risky ones):
- Budgets: CPU ms per frame, GPU ms (≤ 0.8 ms for post), draw calls, instances, particles, voices; what `thrift()` cuts:
- Warm: every material in `warm()`; every recording `need()`ed on select:
- `clear()`: everything it resets (list, matching the getters main.js reads); finish, R, switch, fizzle, death:

## 7. Proof plan
- Command: `node tools/with-chrome-lock.mjs node tools/spell-forge.mjs --spell <key> --hold <s> --seconds <s> --marks "<t:beat,...>" [--casts ...] [--query ...] [--probe ...]`
- Probe fields beyond the defaults, and any `--ignore` with the reason:
- What a 9/10 frame looks like at each mark (one line each), to check the captures against:

## 8. Self-check against the rubric (references/council.md), on paper
| Criterion | Expected score | Why, or the fix made here before building |
| --- | --- | --- |
| Choreography & pacing | | |
| Environmental takeover | | |
| VFX craft & density | | |
| Impact moment | | |
| Gameplay-camera readability | | |
| Sound design | | |
| Theme hijack | | |
| Originality | | |
| Technical discipline | | |
