# Cinema grammar: choreography and VFX for a signature ultimate

The bar is the best signature ultimates in games and anime: a release that takes over the world for a few seconds,
reads instantly from gameplay distance, and leaves a mark. Match the *craft*, never the content (SKILL.md rule 1).
House style binds: `wizard-game-design\combat-brief\AUDIOVISUAL-LANGUAGE.md` (shape language §2, the ladder of
ceremony §3, the clarity guard §6).

## The arc (every ultimate has these beats; the blueprint gives each an absolute time)
| Beat | Typical length | Job | Typical tools here |
| --- | --- | --- | --- |
| **1. Tell** | 0-0.3 s | The press is answered within 2 frames, so the player knows it took | staff light, a sigil stroke, a dry transient, `charge` on the bar |
| **2. Anticipation / gathering** | 0.8-3 s | Pressure builds. The world *starts* to notice | orbiting geometry assembling stroke by stroke, the world dimming (`dark` rising), air bending (`shock` at low P, `heatHaze`, `hole` lens), dust lifting, rising harmonic tension, ambience sinking (`still`) |
| **3. Takeover** | 0.3-1 s | The environment is hijacked: light, sky, colour, sound | the sky tinted (`doomTint`), the sun dimmed (`sunDim`), grade drained (`gloom`), a lighting rig of the spell's own, the theme comes in, the world ducked |
| **4. Hush / vacuum** | 60-250 ms | The breath before the blow. Stillness reads as power | `pace` → ~0.05, all motion held, audio dropped 20-40 dB (duck lane to 0.02-0.05), a single high glint, one black or ink frame allowed here |
| **5. Release and impact frames** | 2-6 frames | The money shot, at its own frame rhythm | 1 black frame → 1-2 white or ink frames → full colour (`ink`, `white`, gated ≤3 inversions/s), `aberr` spike, `shock` ring, FOV punch (+5..8°), camera kick along the force, the sub and transient on the same frame |
| **6. Payoff** | 0.5-2 s | The consequence plays out *larger than the cause* | the shockwave travelling over the ground, destruction (`ruin.*`, `world.dig/scoop`), debris of the spell's own material, the column, the bloom |
| **7. Aftermath** | 1.5-4 s | Haunting, near-silent, wide. Let it be seen | held pose, slow embers or ash drifting, smoke curling with `uNow`, the theme's last note ringing, a scar in the world |
| **8. Return** | 1-3 s | The world given back without a cut | every channel eased to rest (`1 - exp(-k dt)`), music crossfaded back, birds return (`still(0)`), the scar may stay |

Timing rules:
- A state **switches in on one frame and eases out over 450-850 ms** (AUDIOVISUAL-LANGUAGE §1). Snap in, ease out.
- **Contrast makes scale.** Quiet before loud, dark before bright, still before fast, small before huge. Every
  peak needs a trough right before it.
- **Hold the key poses.** Restraint reads as power: hold the gathered pose and the impact pose 3-10x longer than feels
  safe, and let the spell do the acting, not the body.
- **Nonlinear everything.** Ease-in-expo into the hush, a hard cut to the blow, ease-out-quint for the shockwave, a
  slight overshoot (`backOut`) on geometry snapping into place. Never linear for anything the eye follows.
- **Show the cut, then the consequence**: the instant of the blow first, the destruction it causes a beat after.
- Tier 4 only. Lower tiers never borrow time and colour (AUDIOVISUAL-LANGUAGE §3), so the ultimate is the only thing
  that ever looks like this.

## Visual density without noise
Density comes from **layers that each have one job**, read from far to near and slow to fast, not from more
particles. A tier-4 spell typically has 6-10 layers:

| Layer | Job | Technique in this engine |
| --- | --- | --- |
| Sky / world grade | own the frame | `doom` + `doomTint`, `gloom`, `sunDim`; a sky dome of its own with a shader if needed (`void-sky.js`) |
| Light | the spell lights the world | its own lamps (`air.uniforms.uLamp*`; see spells.js lamps), emissive HDR > 1.0 so the mip glow catches it, `blaze` |
| Primary form | the readable silhouette | custom `ShaderMaterial` geometry: fresnel rim, flow noise (`aNoise3` over `uNow`), HDR core, depth-faded edges |
| Orbiting geometry | ceremony and scale | instanced rune or blade or ring segments assembling stroke by stroke (`sigil.js` atlas), on easing curves, never spinning at a constant rate |
| Energy flow | motion inside the form | scrolling noise bands or tendrils along the form; one direction of flow per beat |
| Distortion | air under pressure | `shock` rings, `hole` lens, `heatHaze`, `impulses` (up to 4) |
| Volumetric | depth and awe | light shafts (march `tDepth` in `print`, or additive cone/sheet geometry with soft depth fade) |
| Debris of the material | weight | instanced shards, ash, glass, cubes of earth, petals, *of the spell's own material*, lit and shadowed |
| Secondary particles | life | `fx` embers and dust, sparing, pooled |
| Scar | memory | decal or ground state that stays (`world.*`, `air` ground uniforms) |

Rules:
- **Read at gameplay zoom first.** At 1280x720 from the third-person camera, the silhouette, the value contrast and the
  colour must say what happened in one glance. Detail that only shows close up is a bonus, never the idea.
- **One hero colour plus value.** Pick the spell's hue (`colour` in `ALL_SPELLS`) and get contrast from brightness and
  saturation, not a rainbow. Teal belongs to the player and amber to world fire (§2 colour ownership).
- **HDR, not white.** Cores go above 1.0 so the glow blooms, and the hue stays in the falloff. Additive layers clamp
  their sum so the core never flattens to a white blob (check the impact frames for that).
- **Every primitive is dressed.** No bare sphere, plane or cylinder: break the silhouette with noise in the vertex
  shader, fresnel and rim, animated alpha erosion (`smoothstep` on noise vs a dissolve threshold), soft
  depth-intersection fade against `tDepth`.
- **Particles are shaped, not sprayed.** They follow curves (spirals, the shockwave's front, the form's flow), are
  emitted at beats, and have size and alpha over life. Never a uniform random sphere burst.
- **Chromatic aberration, ink and white are punctuation**, used for a few frames at the blow, gated by the clarity
  guard. Wallpapered, they are noise.
- **Respect the clarity guard**: a boss's telegraph stays visible through the spell's darkness (`protect`), and the
  flash budget holds (≤3 luminance inversions per rolling second; `reduceFlashing` turns them into a grey pulse).

## Camera at gameplay distance
- The proof film is the **gameplay camera** (`lab.third = true`, default follow pitch). Design for it first.
- Allowed camera language: FOV punch, a sprung kick along the force, a short pull back to frame the payoff (`view` with
  `k` eased in and out on `realDt`), a slow push in during the hush. Every move eases and returns, and the player's aim
  is never taken for more than a beat unless the spell is a takeover by design (`locked`).
- A full camera takeover is reserved for the greatest spells (Doom, Rose, Nova Within). Even then the first and last
  frames hand back to the gameplay camera smoothly.

## Anti-slop list (each item is a council auto-cap)
- Flat-shaded or unlit primitives; a visible polygon edge on a "round" form.
- A default burst: uniform random velocity, identical sprites, no shaping over life.
- A glow that is a soft ring or disc (§2 bans it), and a white-blown core with no hue.
- Everything moving at once at constant speed; linear tweens; no anticipation; no hold.
- Particles or shake whose density or frequency changes with the frame rate.
- An effect that pops off at the end instead of dissolving.
- Unreadable at gameplay distance: you need the close-up to tell what happened.
- Screen-filling flashes that hide the boss's telegraph, or more than 3 inversions in a second.
