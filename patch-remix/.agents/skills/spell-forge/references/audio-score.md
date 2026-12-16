# Audio score: sound design and the theme hijack

The sound is written from the same beat sheet as the picture, in the same pass. No agent on the team can hear, so
every sound decision is checked two ways: by numbers and pictures from `tools/spell-forge.mjs` (spectrum, loudness,
vacuum depth, sub share, tail, clipping), and by the owner's ears. Say plainly which sound choices still need them.

## Where it lives
A per-spell module like `src/rose-sound.js`: `create<Key>Sound({ ctx, play, thud, lane, laneEnd, still, hear, noise, O,
G, F, P, chain, env, shaper, head, hillsIn })`, routed from `cue()` in `src/sound.js` by the spell's name prefix. It
opens a per-cast bus (its own soft-knee compressor and a trim, into `head` for the caster's own spell), uses one
persistent `ConvolverNode` for its hall (never made mid-fight: building one stalls the audio thread), and `shut()`s
the whole bus on clear, so anything scheduled for later dies with it. Recordings are optional sweetening. Every layer
also has a code-made part, so `?bare` and a fresh clone still sound right.

## The layers of a tier-4 cast
| Beat | Layers |
| --- | --- |
| Tell | a dry transient (filtered noise click plus a tonal ping in the spell's note from `CHOSEN`), < 10 ms attack |
| Gathering | **rising harmonic tension**: a stack of detuned partials rising in pitch and filter cutoff (or a Shepard-style riser, endless rise), a slow-pulse tremolo that speeds up toward the release, air (band-passed noise) swelling, sub pressure creeping in (30-50 Hz sine or triangle, slow attack). The ambience sinks: `still(k)` and a light lane |
| Takeover | the theme comes in (below); the world ducked to about 0.3-0.5 for the cast |
| **Hush / vacuum** | 60-250 ms before the blow: a duck lane to 0.02-0.05 on the world **and** the spell's own bus cut, leaving at most a single high glint or a reversed swell rising *into* the blow. This is the "split-second audio vacuum" |
| **Blow** | the transient (0 ms), the body (+10-30 ms), the **sub on the visual impact frame** (a 40-60 Hz pitch-dropping sine with a short click, `vital: true`), and the crack and debris tail. Mark it `vital` so voice stealing never takes it |
| Payoff | debris, the shockwave's travel (a delayed, low-passed boom from the hills: `hillsIn`), destruction from `ruin` |
| Aftermath | near silence: a long hall tail, one sustained note of the theme, ringing ears (a quiet 3-4 kHz sine fading over 3 s, `ears` low-pass sweeping back open), sparse ember ticks |
| Return | lanes released over 1-2 s, `still(0)`, the theme crossfaded back to the world |

Grammar (AUDIOVISUAL-LANGUAGE §5): transient, then body, then sub, then tail. The sub lands on the frame the picture
hits. Never put a speed-of-sound delay on cues centred on the player. Silence never hides a telegraph's sound (`tells`
bypasses every hush).

## Mix and loudness targets (the proof measures each)
- **No clipping**: zero full-scale samples, true peak ≤ -1.0 dBTP, and the mix peak before the WAV ≤ 1.0. The master
  limiter catches the world's sum, but a module that goes straight to `ctx.destination` bypasses it. Route everything
  through `head`, `mix` or `sound.feel.bus`, never `destination`.
- **A real vacuum**: the quietest 60 ms in the half second before the blow sits ≥ 12 dB under the build-up (gate: ≥ 6).
- **Weight**: sub under 90 Hz within -12 dB of the whole in the 400 ms after the blow (gate: ≥ -20 dB).
- **A lingering tail**: ≥ 2 s from the blow to 30 dB down (gate: ≥ 1.2 s).
- **Integrated loudness** of the cast is about -16 to -12 LUFS on this game's mix. A louder ultimate gets its size from
  contrast with the vacuum, not from level.
- Voices: ≤ 12 live voices for tier 4 (AUDIOVISUAL-LANGUAGE §7). Reverb sends are the first to step back when
  `busy()`.
- No 8-bit-sounding beeps: no bare square or saw waves without filtering, envelopes and detuning. Every oscillator
  goes through an envelope, so it never clicks on or off (use a ramp of at least 5 ms; never `stop()` at full gain).

## The theme hijack (ultimates)
An original motif that takes the soundtrack for the length of the cast, then hands it back.

**Must be audible in the proof.** The offline capture (`OfflineAudioContext`) only records nodes on `sound.ctx`.
`createMediaElementSource` and plain `<audio>` (the pattern in `music.js`: Hymn, Anthem, Dirge, Chant) are **not
captured** and also skip the master limiter. So a forged theme is one of these:
1. **Procedural**: built from oscillators, noise and envelopes on `sound.ctx`, scheduled on the audio clock from the beat
   sheet (a motif of 3-7 notes in the spell's key from `CHOSEN`, a pad, a sub drone, a percussion hit on the blow).
2. **Asset-backed**: an original file in `public/music/<key>-theme.ogg` (the owner's own, CC0, or generated, with its
   licence and source recorded in `public/CREDITS.md` and `SOURCES.md` like the existing pieces). It is fetched and `decodeAudioData`-decoded on select (`ready()`),
   then played as an `AudioBufferSourceNode` on `sound.ctx`, so the capture hears it too.

Then the hijack:
- **Duck, don't stop.** Use a tagged lane (`lane(at, 0.35, { a: 0.4, h, r: 1.5, tag: '<key>-theme' })`) for the
  world's ambience and a gain on any boss theme (`createBossTheme`) eased toward 0.15. The theme's own gain rises
  over the same 0.4 s. It is an equal-power crossfade, so the total never dips or bumps.
- **Sync to the beat sheet.** The motif's downbeat falls on the blow, so the theme is *scheduled backwards* from
  `BEAT.blow`. The vacuum mutes the theme too, and the blow brings it back with the full stem.
- **Hand back.** At the return beat, `laneEnd('<key>-theme', at, 1.5)`, the theme fades over 1.5-3 s with its last
  note ringing in the hall, and the boss theme comes back up. Never cut it.
- **Interruption.** `clear()` fades the theme over 0.15 s and ends its lane, and nothing is left playing.
  `pause` and stopped time hold it where it is (as `createChant` does), and `setQuiet` and the music volume setting
  (`off`, `master`) apply.
- **Originality.** The motif is ours: no quotation of any franchise's theme, leitmotif or chant.

## Checking it without ears
In the proof folder:
- `sound-spectrum.png`: the vacuum is a dark vertical band right before the blow. The sub shows as a bright floor
  under the blow. The riser climbs. The theme's motif is a set of horizontal lines. Nothing should hit the top of
  the scale.
- `report.md` → Sound: LUFS, true peak, clipped samples, vacuum depth, sub share, tail, onsets, loudness by second.
- Parity: the blow lands at the same time at every rate (the audio is on the audio clock, so a drift here means a
  beat was driven by frame counts).
- Then ask the owner to listen to `film.mp4`, and say which choices are unverified by ear.
