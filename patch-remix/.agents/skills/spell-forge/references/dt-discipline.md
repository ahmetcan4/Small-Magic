# dt discipline: the same spell at 60, 144, 240 Hz and on a stuttering laptop

The game never caps the frame rate (`renderer.setAnimationLoop` runs at the display's rate). The spell has to look,
sound and *time* the same at every rate. `tools/spell-forge.mjs` proves it: the parity pass steps the identical cast at
60/144/240 Hz and with uneven frames, then compares state changes, every exposed number, and the sound's blow.

## The clocks
- `dt` (world, already multiplied by `pace`) is for everything that belongs to the world: the spell's own body, its
  debris, its shaders.
- `realDt` (the page) is for the caster, the camera and the UI, and for anything that must keep moving through the
  spell's own hit-stop. Pass both, as `zenith.update(dt * pace, dt)` does.
- `uNow` (shader time) already follows world time, including stop and rewind. Read it in GLSL, or keep your own
  `uniform float uT` that you add `dt` to. Never use `performance.now()` or `Date.now()` in spell logic or shaders.
- Sound runs on `ctx.currentTime`. Schedule every layer at `at = t() + offset` on the audio clock, never with
  `setTimeout`. The world's beat sheet and the sound's must come from the same table, so they cannot drift apart.
- `tickFrame` clamps `dt` to 0.05 s. Treat any frame that long as a bug to remove, not a case to handle.

## Rules, with the code
1. **The beat sheet is driven by accumulated time, and every edge is crossed exactly once.**
   ```js
   t += dt;                                     // never t = frames / 60
   if (was < BEAT.blow && t >= BEAT.blow) blow(); // a crossing, not `if (t === ...)` or `if (frame === 90)`
   was = t;
   ```
   If several beats can be crossed in one long frame, fire all of them in order (a `while` over a sorted list).
2. **Easing toward a target is exponential in `dt`, not a fraction per frame.**
   ```js
   v += (to - v) * (1 - Math.exp(-k * dt));     // the same curve at any rate
   // NOT: v += (to - v) * Math.min(1, dt * k)   (drifts with the rate: older music.js/doom.js code does this; don't copy it)
   // NOT: v = v * 0.9 + to * 0.1                (pure per-frame: 3x faster at 180 Hz)
   // NOT: vec.lerp(target, 0.1)  ->  vec.lerp(target, 1 - Math.exp(-k * dt))
   ```
   Use a half-life where it reads better: `k = Math.LN2 / halfLife`.
3. **Shapes over time are evaluated, not integrated.** For anything with a designed curve (scale-up, flash, ring
   radius, camera dolly), compute `f(t)` from the beat's own clock: `ease(clamp01((t - BEAT.a) / (BEAT.b - BEAT.a)))`.
   Integrate only real physics.
4. **Physics and springs use a fixed substep with an accumulator**, or an exact closed form:
   ```js
   acc += dt; while (acc >= H) { stepSpring(H); acc -= H; }  // H = 1/240; cap the substeps at 8
   ```
   Explicit Euler with a variable `dt` makes a spring's overshoot depend on the rate.
5. **Emitters accumulate.** `emit += rate * dt; while (emit >= 1) { spawn(); emit -= 1; }`. Never "spawn 3 per frame".
   A burst is a count at a beat crossing, not per frame.
6. **Chance is per second, not per frame.** `if (rnd() < 1 - Math.exp(-ratePerSecond * dt))`. A per-frame
   `Math.random() < 0.1` happens 3x as often at 180 Hz.
7. **Damping and drag are `Math.exp(-c * dt)` (or `Math.pow(d, dt * 60)`)**, never `v *= 0.98`.
8. **Shake and noise are sampled from time, not stepped.** Use `aNoise(t * f)` or a sum of sines of `t`, so a
   camera shake has the same frequency content at any rate. Random per-frame jitter is white noise whose
   spectrum changes with the frame rate.
9. **Hit-stop is time, not frames.** Hold `pace` for `0.08 s`, not "5 frames". The director already does this.
10. **No `setTimeout`, `setInterval` or Promise-sleeps inside the spell.** Wall-clock timers keep running while the
    game is paused, in stopped time and in the stepped capture. (music.js's title player is the one exception, and
    it isn't spell logic.)

## Zero spikes
- Allocate nothing per frame in `update`: no `new THREE.Vector3()`, no array literals, no closures, no `.clone()`.
  Keep scratch vectors at module scope (see `const V = ...`, `tmp` in spells.js). The proof's perf pass reports
  `alloc MB/s` and GC counts.
- Build geometry, materials and render targets **at create time**, and `warm()` them through `warmMagic()` so every
  program is linked before the first cast. The proof flags any shader linked after the first press, in both stepped
  and real-time passes.
- Decode recordings on select (`sound.need([...])`, as `onSelect` does for the music), never at the blow.
- Heavy one-off work (baking a mesh, a big texture) goes in a worker (`king-worker.js`, `mahoraga-worker.js`) or at load.
- Instance it: one `InstancedMesh` per layer, with count changes only. Use `instanceMatrix.setUsage(DynamicDrawUsage)`
  and update only the range that changed (`addUpdateRange`).

## Cleanup (finish, R, interruption)
Every spell has exactly one `clear()` that the finish, `reset()` (R), a fizzle, a switch to another spell, a death and
a scene change all call. It must:
- hide or return to the pool every mesh, and set `count = 0` on instanced layers (the proof's leak pass diffs what is
  drawn before and after);
- put every getter main.js reads back to rest: `pace 1, fov 0, dark 0, white 0, ink 0, shockP 0, view.k 0, phase 'idle'`;
- end its duck lanes (`laneEnd(tag)`), stop its oscillators and sources (`stop(at + 0.05)` after a short fade, never a
  hard cut), disconnect its per-cast bus (as `rose-sound.js` `shut()` does), and send the music back (crossfade, not a cut);
- release `sound.still(0, ...)`, and put any `world` or `air.uniforms` it changed back the way they were;
- leave nothing NaN in `air.uniforms` (the leak pass checks this).
`dispose()` geometries and materials only for things made per cast. Pooled ones live for the page.
