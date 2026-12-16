# Blue Rose

Forbidden magic: no sword, no staff-work. The caster kneels, puts a bare palm to the ground, and the ground remembers.

## The story it tells

An ice stood alone on a northern peak, and never melted. The wind left a seed in it. The ice gave itself up a drop at
a time to keep the seed alive, and one blue rose opened; and before it withered the rose asked to be kept. *Freeze.*
Stage one is the ice's loneliness: it takes hold, and will not let go. Stage two is the rose's: it opens, once,
because something is dying to feed it, and then it has to end.

So the spell is **not** an explosion. Nothing in it is thrown. It is held, it is quiet, and it is over too soon.

## The two casts

1. **Frostbriar.** Hold, let go. Palm to the ground. Ice runs out through the grass in fingers, and briars of it
   come up and bind whatever is against you: they surge, stall, and draw tight. Whoever is held strains and breaks a
   strand, and is bound again. It holds for twelve seconds, and gives back a little of what it takes.
2. **Blue Rose.** Hold again while the garden stands. The whole land freezes; everything stops. Then it blooms.

## The beats of the second

| s | beat | picture | sound |
|---|---|---|---|
| 0 | breath | low and close on the kneeling caster; a frost flower under the palm | the day's sound drains out: first silence |
| 0.9 | the ice's memory | the eye goes up and back with the front as it races out over land, trees, walls, water | chirps of lake ice, ticks, the groan of plates |
| 2.7 | lock | the one held: still. Motes stop in the air | one low stroke, then nothing |
| 3.5 | bloom | one bud over them opens, outer petals first | one glass note, one voice |
| 4.4 | the garden | the eye climbs: hundreds open in a wave out from it; life runs up the briars into them as pale light | the chord fills |
| 7.0 | second silence | back behind the caster, who stands; a hand closes | cut |
| 7.6 | the end | light runs through every crack; all of it breaks; petals go up | sub, glass |
| 8.2 | after | petals come down over a thawing land; the last roses go out one at a time | wind, a last note |

## Rules of the look

- **Nothing warm in it (the source is all blue and white).** Ice is blue-white and roses are blue; what is drunk is pale white light, the brightest thing on screen, and blue once a rose has it.
- Ice is drawn by what it absorbs, what it reflects and what is behind it. It does not glow.
- Petals turn on a hinge and unroll. Nothing is scaled up out of nothing, and no two open together.
- One arrival time drives everything at a place: frost, grass, briar, rose, sound, thaw.
- Crack first, then break along the cracks. Slabs drop, petals float.
- The frozen land does not sway. Stillness is the effect.

## How it is made

- `air.js` `uRime`: where the cold has got to. It is folded into `stateAt()`, so land, grass, flowers and water all have
  it, and trees and masonry read the same front at their own height. No ground is written to, so nothing needs undoing.
- `rose-plants.js`: briars (one instanced tube, each one's path in a row of a picture, with the time the growth reaches
  each point of it), roses (petals bent on the card by how open they are), crystals.
- `rose-air.js`: mist on the ground, diamond dust, life drawn out of the roses to the caster, the day's light.
- `rose.js`: the spell: phases, who is held, what it takes and gives, the eye's path.
- `rose-sound.js`: what is heard.
- The light of the day is laid on last, just before the frame is drawn, and taken off before anything else runs, so the
  eclipse, the Abyss and the rest never see it.
