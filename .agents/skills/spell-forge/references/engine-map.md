# Engine map: what Small Magic gives a spell, and where it plugs in

Verified against `main` on 2026-12-09 (v2.18.x). Line numbers drift, so `grep` the quoted text rather than trusting a
number. The repo's README "How it is made" table is the wider map.

## Stack
- three.js 0.186 (WebGL2, `ShaderMaterial` with GLSL; `THREE.GLSL3` in the post pass). Vite build to `dist/`. No
  runtime frameworks: AUDIOVISUAL-LANGUAGE §7 forbids pmndrs/postprocessing, three.quarks and Tone.js. Build on what
  is here.
- Destruction: `src/ruin.js` plus vendored three-avbd on its own WebGPU device (`?noruin` turns it off). The ground is
  editable (`world.dig`, `gash`, `cap`, `bore`, `scoop`), and destruction runs through `ruin.hollow`, `ruin.slash`,
  `ruin.blast` and `ruin.heave`.
- One clock: `air.uniforms.uNow` (`src/air.js`). It is slowed, stopped and run backwards by time magic, so shader
  motion should read `uNow`, or a uniform the spell accumulates from `dt` itself.
- Shared GLSL: `AIR` (from `air.js`) gives `uNow`, the sun and sky colours, `aHash`, `aNoise`, `aNoise3`, `aRime3`, etc.
  `GROUND` is for ground shading. Prepend `AIR` to a shader instead of writing new noise.

## Nearest spells by archetype (read these first)
| Shape of the new spell | Read |
| --- | --- |
| Held, grown, thrown, lands with a blow | `zenith.js` (sun, rise, aim, landing frames `FR`/`BEATS`, shock, music `createAnthem`), `smite.js`, `purple.js` |
| Gathered over a place, then a detonation | `blast.js` (`FALL`, `HEIGHTS`, ink, white, shock), `atomic.js` (dome, pillar, `view`), `gather.js` (`createHymn`, lens) |
| Domain or environment takeover | `domain.js` + `void-sky.js`, `shrine.js` (+ `createChant`), `rose.js` + `rose-air.js` + `rose-plants.js` + `rose-sound.js` (the best model of a self-contained spell sound module), `doom.js` (black, iris, `createDirge`, the camera carried) |
| Sustained and pointed | `gaze.js` (`createGazeBeats`, a beat per pulse), `twister.js`, `hole.js` (lens via `post.hole`) |
| Summon or terrain | `earth.js` (+ `earth-seal.js`, `earth-skin.js`), `giant.js`, `mahoraga.js` |
| Time | `time.js`, `stand.js`, `web.js`, `page.js` `za` |
Prior council work on a spell (brief, frames, three rounds of synthesis):
`C:\Users\Oddava\Projects\wizard-game-design\rose\council-r1..r3`.

## The spell module (the contract main.js reads)
`createX(spellScene)`, where `spellScene = { air, world, fx, ruin, scene, fire, camera, heard: spellCue }` (main.js).
Great spells add `entities`, `player`, `thrift` and so on. The object returned exposes getters that main.js reads
every frame. Use the existing names so the wiring below works unchanged:

| Getter | Meaning | Read by |
| --- | --- | --- |
| `phase` | the beat it is in: a short string, `'idle'` at rest | spells.js gathering/fizzle, HUD, parity probe |
| `charge` | 0..1 rim of the spell bar while gathering | `spellsBar.charge(...)` |
| `pace` | world time multiplier (hit-stop, slow-mo); 1 at rest | `const pace = dirPace * ...` in `tickFrame` |
| `fov` | degrees added to the field of view | `const fovNow = ...` |
| `dark`, `tint` / `doomTint(...)` | the world darkened toward a tint | the `post.doom` chain |
| `white`, `blaze` | flash to white, burning glare | `post.white = director.gateWhite(Math.max(...))`, `post.blaze` |
| `ink` | frames of ink (value inversion; gated: at most 3 per second) | `post.ink = director.gateInk(...)` |
| `shockAt`, `shockR`, `shockP` | screen-space ring of bent air | the `post.shock(...)` chain |
| `centre`, `radius`, `lens`, `power` | gravitational lens or refraction | the `post.hole(...)` chain |
| `dust`, `nova`, `sear` | dust wall, nova frames, scorch | `post.dust`, `post.nova`, `post.sear` |
| `view` = `{ k, eye, target }` | a camera takeover blended in by `k` (0..1) | `const wideView = [...]`; also `locked` stops the look |
| `cues` (array) | words written over the view (`cry.say`) | `standUpdate` drains `domain/rose/shrine/clash.cues` |
| `warm(at)` | draws every material once, small and off-screen, so no shader links mid-cast | `warmMagic()` |
| `reset()` / `clear()` | everything off, pooled objects hidden, lanes ended | `resetMeadow()` (R) |
| `update(dt, realDt, ...)` | its frame; `dt` is world time (paced), `realDt` the page's | `spells.update` or its own line in `tickFrame` |

Sound goes out through `heard(what, o)` → `spellCue` in main.js (damage and friend sync are done there too) →
`sound.cue(what, o)`. sound.js routes by name prefix (`if (what.startsWith('doom')) doomCue(...)`). Give a new spell
its own prefix and its own module, as `rose-sound.js` does.

## Wiring checklist for a new spell
1. `src/<key>.js` (+ `<key>-sound.js`, + `<key>-fx.js` or `-air.js` if large). The whole beat sheet lives in one
   `BEAT` table of absolute times (see `rose.js`).
2. `src/spells.js`: an entry in `ALL_SPELLS` (`key`, `name`, `colour`, `sides`, `says`, `cast`, `tip`, `fizzle`,
   `sandbox: true`, `art`), the press/hold/release handling in `createSpells`, `gathering`/`fizzled` if it can
   fizzle, and `loose(k)` when it is let go (Boss Mode limits).
3. `src/main.js`: create it with `spellScene`; add it to `pace`, `fovNow`, `wideView`, the post chains it uses,
   `sound.update(...)`'s argument object if sound.js reads its state, the music `drive` line, `warmMagic()`,
   `resetMeadow()`, and the `lab` object (`lab.<key>`, which the proof tool samples).
4. `src/sound.js`: a prefix in `cue()` that routes to your module; recordings only through `play(name)` with names
   from its table (`tools/cue-check.mjs` fails on an unknown name, because an unknown name is silent).
5. Music: see audio-score.md. Register the piece like `hymn`/`anthem`/`dirge` (`spellScore`), set it `ready()` on
   select (`onSelect` in the `createSpells` call), and drive it every frame.
6. The friend's page: `src/far/<key>.js` plug-in (`export default { name, spells: [key], create(ctx) }`), as
   `src/far/earth.js` does, plus `tools/far-check-*.mjs`.
7. The book: `notes.js` margin notes, `public/book/study-<key>.webp`, a medallion (`public/ui`, `art`).
8. Quality: honour `thrift()` / `grade.name.startsWith('low')` with fewer particles, cheaper shaders and fewer
   layers, without changing timing. Low is never allowed to change *when* anything happens.

## The post pass (`src/page.js`, `createPage`)
An HDR half-float scene target with MSAA and mip glow, then one full-screen `print` shader for sun shafts, glow, tone
mapping and the grade. Its channels, set every frame from main.js:
`doom` + `doomTint(r,g,b,keep)` + `doomWarm` (darken toward a colour), `gloom` (desaturate), `white`, `blaze`, `heat`,
`ink` + `inkTint` + `inkLine` (frames of ink), `aberr` (chromatic split, owned by the director), `shock(camera, at, R, P)`,
`hole(camera, at, r, power, pull, front, tint)` (lens), `impulses(camera, list)` (up to 4 rings or zoom blurs:
`uImpA/uImpB`), `dust`, `nova`, `sear`, `heatHaze`, `aura`, `swelter`, `ash`, `za` (time stop), `shrine`, `cleave`,
`sunDim`, `sunTint`, `roseGrade`, `protect` (keep marked things out of the grade).
- **Additive light is drawn with alpha left alone** (`keepAlpha` in main.js turns `AdditiveBlending` into a custom
  blend), so stopped time and the protect mask still work. Use `THREE.AdditiveBlending` and let `keepAlpha` handle it.
  Objects added after load must be run through `keepAlpha` too.
- A new full-screen effect should be a new uniform in `print`, not a new pass. Budget for tier-3/4 post is at most
  0.8 ms GPU at 1080p (AUDIOVISUAL-LANGUAGE §7).
- Volumetric shafts already exist (the sun's). For a spell's own god rays, march its light in `print` using the
  `tDepth` depth texture, or use additive cone or sheet geometry with depth-faded edges. Don't add another pass.

## Particles (`src/fx.js`)
`fx.spawn({ kind, x, y, z, vx, vy, vz, life, size, alpha, ... })`: kinds 0 flame, 1 spark/ember, 2 puff, 3 mote, 4 leaf or
petal, 5 streak, 6 glow, 7 rune. Pooled, camera-facing, drawn in three batches. `fx.attract` pulls them. For a
signature look, write the spell's own instanced mesh or Points with its own shader and pool (as `rose-plants.js`,
`king-fx.js`, `feel/vfx.js` do), and keep `fx` for secondary dust and embers. AUDIOVISUAL-LANGUAGE §2 forbids generic
sparks and soft glowing rings: debris is made of the spell's own material.

## Time, camera, feel
- `pace` (world) vs `realDt` (the page): hit-stop and slow-motion multiply `pace`. Anything the *caster* does, or the
  camera, runs on `realDt` so it never freezes.
- The feel director (`src/feel/director.js`, recipes in `recipes.js`) gives tiered moments with time scopes, camera
  kicks, post, ink, sound and haptics, plus a clarity guard. It is on only in boss fights (`feelOn`). A great spell
  owns its own beats through its getters above. In a boss fight, `feelBus.emit('impact', {...})` is how big blows reach
  the director (king.js does this).
- Clarity guard: at most 3 luminance inversions per rolling second, from every source (`gateInk`/`gateWhite`).
  Respect `reduceFlashing` and `reduceMotion` (`director.settings`). Telegraphs stay readable under the spell's
  darkness.
- Camera takeover: `view.k` blends the eye to `view.eye`/`view.target`. Gameplay readability rules: the takeover is
  short, eased, and the caster plus the payoff are both in frame. The *proof* is filmed from the gameplay camera, so
  design the spell to read with `view.k = 0` too.

## Sound (`src/sound.js`, `createSound`)
- Everything is built at the moment it is wanted, from code layers plus recordings (`public/audio`, not in the repo;
  `?bare` is code layers only). Timing is on the audio clock (`ctx.currentTime`), never the page's.
- The bus: `mix → lanes (duck lanes) → thin → hush → voidHush → timeHush → dull → ears → pre → press → soft → out →
  master limiter (-0.5 dB, 20:1) → guard`. `head` (what is in the head: the caster's own spell) has its own
  compressor and bypasses world ducks. `tells` (warnings) bypass every hush.
- Ducks: `lane(at, to, {a, h, r, tag})` and `laneEnd(tag)`. The deepest lane wins, and lanes never overwrite each other.
  `duck(at, to, lasts)` is the short form. `still(k, over, who)` sinks the meadow's beds (birds, wind) while a spell holds the day.
- Voices: `track()` counts live sources; `limits.busy` (44) sheds reverb and partials; `limits.over` (64) drops
  non-vital sounds; `steal(prio)` takes the place of a lesser voice. Mark the blow `vital: true`.
- What a spell module receives (see `createRoseSound`): `ctx, play, thud, lane, laneEnd, still, hear, noise, O, G, F, P,
  chain, env, shaper, head, hillsIn`. `sound.feel` exposes `bus, tells, lane, laneEnd, play, buffer, noise, steal`.
- Offline: `?capture&sound=<s>` makes an `OfflineAudioContext`. `lab.stepSound(dt)`, or `lab.step` followed by
  `sound.advance(dt)`, renders it in step with the frames; `sound.finish()` returns the WAV. Only nodes on this
  context are captured (see audio-score.md on music).

## Music (`src/music.js`)
`createMusic` (title, `<audio>`), `createChant` (Shrine; plain `<audio>`, never wired), `createHymn` (Gather), `createAnthem`
(Zenith), `createDirge` (Doom), `createGazeBeats`, `createBossTheme`. Hymn, Anthem and Dirge wire an `<audio>` element
into the game's context with `createMediaElementSource → gain → compressor → destination`. Two consequences:
1. They skip the master limiter (they go straight to `destination`).
2. **`OfflineAudioContext` has no `createMediaElementSource`**, so these pieces are missing from every offline capture.
   A forged theme must be playable as an `AudioBuffer` (decoded) or built procedurally on `sound.ctx`, so the proof can
   hear it. audio-score.md has the pattern.

## Quality and budgets
- `src/quality.js`: `high`/`medium`/`low` (`?q=`), and `?qv=name:value` for single overrides. `src/budget.js`: `MOST = {
  frame: 18.5, page: 6, card: 8.5, physics: 5 }` ms. The game auto-steps quality down and scales resolution (`sharp`)
  under load, so measure with `?q=high&sharp=1` (the proof tool does) or the drop is hidden.
- `tickFrame(dt)` clamps `dt` to 1/20 s. A frame longer than 50 ms runs the world slower than real time, so a spike is
  also a timing bug.

## Checks that exist
`npm run test:fast` (node only; includes `cue-check`), `npm test` (+ build + `smoke.mjs`), `tools/spells-audit.mjs`
(leftovers, NaN, R mid-cast), `tools/stopped-cast-check.mjs` (cast in stopped time), `tools/cast.mjs` (stills and films),
`tools/hear.mjs` and `tools/feel-hear.mjs` (sound offline, R128), `tools/bench.mjs` and `tools/gpu-time.mjs` (perf), `tools/gaps.mjs`
(frames over 30 ms), `tools/far-check-*.mjs` (friend's page). The forge's own proof is `tools/spell-forge.mjs` (proof.md).
