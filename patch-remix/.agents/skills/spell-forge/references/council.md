# The council loop: ruthless review to 9.0

Uses the `council` skill (load it). Its members are the ones the user's instructions name. The global CLAUDE.md
currently says: **Claude Opus 5.5 (high reasoning), GPT 6.1 Sol (high reasoning), Gemini 4 Neon (high thought level)**.
In T3 Code: `orchestrator_capabilities`, then one `delegate_task` per member in parallel. If a member can't be reached,
report it and don't substitute (council skill).

## Round folder
`C:\Users\Oddava\Projects\wizard-game-design\spells\<key>\council-rN\`:
- `BRIEF.md`, from `templates/council-brief.md`: the goal in the owner's words, the blueprint's beat sheet, what changed
  since the last round, known issues, the rubric below verbatim, and what to return.
- `frames/`: a copy of the proof folder's PNGs and JPGs (keyframes, impact frames, strip, spectrum, wave).
- `film.mp4`, `report.md`, `report.json`: copied from `shots/forge/<key>/<label>/` (shots/ is git-ignored and gets
  overwritten).
- `code/`: the spell's own files, its sound module, and `shared.diff` (`git diff main -- src/main.js src/spells.js
  src/sound.js src/page.js ...`).
Reviews are **read-only**: delegates read only this folder and never edit the checkout. They return their report
inline; save each one as `council-rN/<member>.md` yourself.

## The rubric (paste it into the brief verbatim)
Score each criterion 0-10, then give an overall score that is **not higher than your lowest criterion + 1.5** and
**not higher than any auto-cap**. Judge from the frames, film and report, at gameplay distance. Code alone proves
nothing.

| # | Criterion | 9-10 looks like |
| --- | --- | --- |
| 1 | **Choreography & pacing** | readable arc: tell, anticipation, takeover, hush, impact frames, payoff, lingering aftermath, return; snap-in and ease-out; holds that land; contrast before every peak |
| 2 | **Environmental takeover** | the world's light, sky, colour and air obviously belong to the spell for its duration, and are given back smoothly |
| 3 | **VFX craft & density** | 6+ purposeful layers (form, orbiting geometry, flow, distortion, volumetric, material debris, scar); custom shaders; HDR cores that keep their hue; zero flat primitives, default bursts or soft rings |
| 4 | **Impact moment** | the blow's frames (impact-*.png) are striking: ink or white value flip within the flash budget, aberration, shock ring, FOV punch, sub on the same frame |
| 5 | **Gameplay-camera readability** | at 1280x720 from the follow camera you can tell what happened, where, and how big in one glance; no HUD clash; telegraphs readable |
| 6 | **Sound design** | layered transient, body, sub and tail; a rising build; a true vacuum before the blow; a lingering tail; no beeps, no clipping (report: vacuum depth, sub share, tail, true peak) |
| 7 | **Theme hijack** | an original motif that ducks and replaces the ambience in sync with the beats (downbeat on the blow), then crossfades back with no cut |
| 8 | **Originality** | its own identity; no borrowed names, shapes, chants or music from any franchise |
| 9 | **Technical discipline** | parity across 60/144/240/uneven frames; no spikes; no mid-cast shader links; clean teardown on finish, R and switch; no console errors |

**Auto-caps (the overall score may not exceed these):**
- any console or page error → 5
- no or near-silent audio → 4; audible clipping or true peak > -0.3 dBTP → 7
- frame-rate-dependent timing (parity FAIL) → 6; numeric drift with the rate → 7.5
- a frame-time spike, a shader linked mid-cast, or slower frames after the cast → 7; 1% low under 180 (or 75% of idle) → 7.5
- anything left behind after finish, R or switch → 6.5
- flat or unshaded primitive geometry visible at gameplay zoom → 6
- generic particles (a uniform random burst, identical sprites, a soft glow ring) as a main layer → 6.5
- weak or missing audio layer (no sub on the blow, no vacuum, no tail, beep-like synthesis) → 7.5
- no theme hijack on an ultimate → 8
- unreadable at gameplay distance → 7
- more than 3 luminance inversions in a second → 7

The report's `ceiling` already applies the measurable caps. Reviewers apply the visual ones from the frames.

## What each member returns (inline, ≤ 1600 words)
1. Per-criterion scores, the overall score with one sentence why, and which auto-caps applied.
2. **Defects**: broken or wrong, as opposed to taste (frame or file, and the code responsible where they can tell).
3. **The 6 highest-impact upgrades**, ranked by impact for the effort. Each names: what is weak (cite frames or report
   lines), what it should look or sound like, and a concrete change in *this* code (file, function, shader term,
   `BEAT` entry, cue layer).
4. What to leave alone.
5. Timing: any beat in the sheet to move, lengthen or cut.
Be harsh and specific. Praise is not useful.

## Scoring and the stop rule
- A member's **effective score** = min(their overall, the report's `ceiling`). A missing score is written `no score`,
  never invented.
- **Pass**: the mean of the effective scores ≥ 9.0, no member under 8.5, and `ceiling` ≥ 9.0. Then stop.
- Otherwise synthesise (`council-rN/SYNTHESIS.md`):
  - the score table (rounds × members);
  - what all three said, and what two of three said;
  - the defects;
  - the chosen upgrades;
  - what was rejected and why.
- Apply the upgrades, re-prove with the full tool run, and start a fresh round. **Three rounds at most.**
- Between rounds, fix every capped gate before review (council skill: no known fixes deferred).
- Fight scope creep: an upgrade must raise a criterion that is below 9. New features that aren't in the blueprint need
  the user's yes.
- If round 3 ends under 9.0, stop. Report the real scores, the ceiling and the remaining gap list, then ask the owner
  whether to continue. Never round up, and never relax the rubric between rounds.

## Results table (for the final reply, or the PR description if there is one)
```markdown
## Council review
Rounds: 2  ·  Proof: shots/forge/<key>/r2 (ceiling 10)

| Delegate | Round 1 | Round 2 |
| --- | --- | --- |
| Claude Opus 5.5 | 7.0/10 | 9.0/10 |
| GPT 6.1 Sol | 6.5/10 | 9.0/10 |
| Gemini 4 Neon | 7.5/10 | 9.5/10 |
```
