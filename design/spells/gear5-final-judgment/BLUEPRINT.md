# GEAR5 Final Judgment (`gear5`): blueprint

## 1. The fantasy
- In the owner's words: “A cinematic ultimate attack with a dramatic energy charge, time dilation, enormous impact and environmental destruction.”
- At the blow: the player releases a charged emerald eclipse that tears a path through the arena and leaves a fractured crater.
- Tier 4 ultimate; held charge then release; release before the seal closes fizzles.
- Acts on the meadow and enemies; damage and destruction use the existing spell combat and ruin interfaces.
- Originality: an eclipse-shaped ring and angular emerald ribbons, not an anime character, named technique, copied silhouette, or borrowed music.

## 2. Engine audit
- Nearest spells: `src/purple.js` for held/released beam; `src/atomic.js` for charged area impact; `src/ruin.js` for destruction.
- Existing channels: `shock`, `ink`, `white`, `dust`, `nova`; no new post shader.
- Camera: brief field-of-view punch; no takeover that obscures aim.
- Sound: new `gear5` cue prefix through existing sound routing.
- Score: procedural tones and noise only; no external recording.

## 3. Beat sheet
| Beat | Time | Picture | World | Sound |
|---|---:|---|---|---|
| Gather | 0.00–1.30 | Emerald motes spiral into a dark ring at the staff | Small nearby debris lifts | rising filtered pulse |
| Hush | 1.30–1.55 | Ring contracts; edges darken | time briefly slows | low air draw |
| Release | 1.55–1.72 | Angular ribbon launches along aim | path scorches grass | sharp original crack |
| Impact | 1.72–2.15 | Ring blooms to a faceted eclipse | blast, damage, crater | layered body and sub |
| Aftermath | 2.15–3.30 | Green fragments fade to embers | smoke and debris settle | long glassy tail |

## 4. Visual layers
| Layer | Job | Technique | Budget |
|---|---|---|---|
| Eclipse ring | readable charge silhouette | pooled torus meshes with emissive material | 2 meshes |
| Spiral motes | charge direction | pooled particles, dt-stepped | 48 high / 16 low |
| Release ribbon | aim and travel | tapered mesh, camera readable | 1 mesh |
| Impact ring | scale cue | expanding torus, alpha fade | 1 mesh |
| Ground scar | persistent payoff | existing ruin and terrain APIs | existing pool |

## 5. Sound and score
- Four procedural layers: filtered rise, sub pull, transient crack, modulated glass tail.
- No theme hijack or external assets. Respect mute and stopped time.

## 6. dt, budgets and teardown
- Timers and easing use accumulated `dt`; no frame-rate caps.
- Reuse pooled meshes; keep per-frame cost below 0.5 ms and particles below 48.
- Reset charge, timers, visuals, and audio lane on release, fizzle, reset, and mode exit.

## 7. Proof plan
- Build, run fast tests, run browser smoke, and inspect the Patch preview for console errors and a successful cast.

## 8. Self-check
| Criterion | Expected | Why |
|---|---:|---|
| Readability | 9 | ring and ribbon show charge, direction, and impact |
| Originality | 9 | original geometry, palette, naming, and sound |
| Gameplay | 9 | aim, charge, damage, cooldown, and destruction stay integrated |
