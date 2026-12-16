---
name: spell-forge
description: Build, rebuild or polish a spell in Small Magic Eclipse (this repo) as a studio-grade signature ultimate - choreographed beat by beat, custom shaders and layered VFX, cinema-grade layered sound with a temporary theme-music hijack, strictly delta-time independent at 60-240 Hz, proven from captured film/audio/frame-time evidence and driven through the council until it scores 9/10. Use whenever the user says "spell-forge", "forge a spell", asks for a new spell, ultimate, domain or great spell, or asks to make an existing spell look, sound or feel more impressive.
---

# Spell Forge

Every spell forged here should land like a $100M studio's signature ultimate, played at normal gameplay zoom, in a
browser, at 180+ FPS. The engine can do it: this game already has a full HDR post pass, a feel director with hit-stop,
duck lanes, a master limiter, an offline sound renderer and a stepped clock. The job is to use all of it with intent,
then prove the result with evidence instead of describing the code.

## Non-negotiables

1. **Original only.** References (Fate, Bleach, Jujutsu Kaisen, Elden Ring, Wuthering Waves...) set the *bar for
   craft*, never the content. Never use their names, incantations, characters, silhouettes, signature shapes or music.
   This public repo already had to pull a copied boss once. Every motif, word and shape here is ours.
2. **Blueprint before code.** No spell code until `BLUEPRINT.md` exists, with the engine audit, the beat sheet, the
   shader/VFX layer plan, the sound and music score, the budgets and the parity probe
   ([templates/blueprint.md](templates/blueprint.md)).
3. **`dt` discipline.** Never cap the frame rate. Every animation, shader clock, emitter, envelope, camera move and
   timer is a pure function of accumulated `dt` (or the audio clock), so the cast is identical at 60, 144, 240 Hz and
   with uneven frames. Everything is pooled, warmed and torn down on finish, on R and on interruption
   ([references/dt-discipline.md](references/dt-discipline.md)).
4. **Proof, never code-only review.** Every claim about how the spell looks, sounds or performs comes from
   `tools/spell-forge.mjs` output: film with sound, keyframes, impact frames, sound report, parity, real-time frame
   times, cleanup and console ([references/proof.md](references/proof.md)). Look at every frame yourself.
5. **Council to 9.0.** Captured evidence goes to the `council` skill with the ruthless rubric. Iterate on concrete
   visual, timing and audio upgrades until it earns **>= 9.0**, three rounds at most. Never round up, never invent a
   score ([references/council.md](references/council.md)).
6. **This repo's rules.** The repo is public: commit only when asked; never push, `pch publish` or touch `patch.json`
   without an explicit yes. Never commit `public/audio/*.ogg`, `sonniss/` or `public/people/`. Edit `src/main.js` with
   the Edit tool (mixed CRLF/LF). Browser tools go through `tools/with-chrome-lock.mjs` with `CHROME` set.

## Workflow

Track these phases as a checklist. Do not skip a gate.

### 0. Intake (minutes)
Get the fantasy in the user's words, the key (new or existing in `ALL_SPELLS`, `src/spells.js`), its tier (a great
spell or ultimate is tier 4, per `AUDIOVISUAL-LANGUAGE.md` §3), how it is cast (tap, hold, stages), and what it acts on
(the meadow, a boss, a friend's page). Ask only what the request and the code cannot settle.

### 1. Audit
- Read [references/engine-map.md](references/engine-map.md), then the two or three existing spells nearest in shape
  (the map lists them by archetype). Reuse what they have before writing anything new.
- If the spell exists, run a **baseline proof** now (`tools/spell-forge.mjs`) so later rounds are compared against it.
- Read `C:\Users\Oddava\Projects\wizard-game-design\combat-brief\AUDIOVISUAL-LANGUAGE.md` (§2 shape language, §3 the
  ladder of ceremony, §5 sound grammar, §6 the clarity guard). They are the house style and they bind.

### 2. Blueprint (gate)
Write `C:\Users\Oddava\Projects\wizard-game-design\spells\<key>\BLUEPRINT.md` from
[templates/blueprint.md](templates/blueprint.md), using
[references/cinema-grammar.md](references/cinema-grammar.md) and [references/audio-score.md](references/audio-score.md).
- A beat sheet with absolute times: anticipation, the world taken over, the hush, release, impact frames, payoff, a
  lingering aftermath, the world given back. For every beat, set picture, camera, post channels, world reaction,
  sound layers and music state.
- Every visual layer named with its technique: shader, geometry, particles, post. No flat primitives, default bursts or
  unshaded sprites.
- The theme hijack: what it is, on which bus, how it ducks the world and any boss theme, and how it crossfades back.
- Budgets (CPU and GPU ms, draw calls, particles, voices) and the `?q=low` plan.
- The parity probe: which getters the spell exposes for `tools/spell-forge.mjs` to sample.
- Before building, check the blueprint against the rubric in [references/council.md](references/council.md) yourself.
  Any criterion that would score under 9 on paper gets fixed on paper first.

### 3. Build
Follow the wiring checklist in [references/engine-map.md](references/engine-map.md): the module, the registry, the
`main.js` hooks (pace, fov, post, camera, sound, music), `lab.<key>`, `warm()`, the `?q=low` tier, `reset`, the friend
plug-in in `src/far/`, the book entry, and cue names that pass `tools/cue-check.mjs`. Write the sound and music in the
same pass as the picture. They share one beat sheet.

### 4. Prove (gate)
`npm run build`, then run `tools/spell-forge.mjs` with marks at the blueprint's beats ([references/proof.md](references/proof.md)).
Open and look at every keyframe, impact frame and the strip; read the spectrum and the sound report; read parity, perf
and cleanup. **Fix every capped gate before anyone reviews it**: a council round spent on a clipping limiter or a
leaked mesh is a wasted round. The report's `ceiling` is the highest score the evidence allows.

### 5. Council loop (max 3 rounds)
Assemble `wizard-game-design\spells\<key>\council-rN\` (brief from [templates/council-brief.md](templates/council-brief.md),
frames, film, report, code) and invoke the `council` skill with it. Apply the caps, synthesize, pick the highest-impact
concrete upgrades, rebuild, re-prove and run the next round. Stop at >= 9.0 or after round 3. If round 3 misses, report
the honest score and the remaining gap list instead of inflating anything ([references/council.md](references/council.md)).

### 6. Finish
Run `npm run test:fast`, `npm run build`, `node tools/with-chrome-lock.mjs node tools/smoke.mjs`, and
`tools/spells-audit.mjs` if the spell touches the shared casting paths. Report what was built, the council table, the
final proof folder, and anything not done. Commit only if asked.

## Output locations
- Evidence: `shots/forge/<key>/<label>/` (git-ignored).
- Design: `C:\Users\Oddava\Projects\wizard-game-design\spells\<key>\` (`BLUEPRINT.md`, `council-r1..3\`, `SYNTHESIS.md`).
