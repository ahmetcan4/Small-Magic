# Small Magic: credits

The game's code is under the Patch licence (`LICENSE`, LicenseRef-Patch: https://patch.gg/terms); versions up to
2.2.1 were published under MIT. Work by others inside it keeps its own licence, as said below. The world and
everything in it is made in code by Patch.

- The meadow, its buildings and trees, the staff, the spells and their rune circles: made in code by Patch.
- The Warden, the figure every player is seen as (`warden/`): his clothes, hair, gear and painting made for this game in
  Blender, his staff and every move in code. His body and hands start from a MakeHuman figure (makehumancommunity.org),
  CC0 1.0, and his face from the VRoid sample HairSample_Male by pixiv, CC0 1.0, changed and painted again.
- Thousand Cuts is pmar's spell (patch.gg/@pmar): the idea of it, a dome that closes over everything near and cuts
  all that stands in it with the Cleave, in a slow kind and a fast one, and the first making of it, in his remix of
  this game. Made over by Patch from his, in blendi/small-magic, and brought over here.
- The spell medallions on screen (`ui/1.webp` to `ui/8.webp`, the Cleave's `ui/9.webp`, and the duel's lightning,
  ward, wall and dash), the
  frame of a life (`ui/life-bar.webp`, `ui/life-sockets.webp`), the name's lettering (`ui/logo.webp`)
  and the cover: painted with image models
  (Nano Banana 2.1) from Patch's direction and the game's own frames.
- The Abyss's medallion (`ui/13.webp`) and its page in the book (`book/study-domain.webp`): made for this game
  with an image model from Patch's direction.
- Thousand Cuts' medallion (`ui/14.webp`) and its page in the book (`book/study-shrine.webp`): made with image models
  (GPT Image 2.6 and Nano Banana 2.1) from Patch's direction, in blendi/small-magic.
- Orvane, the Ashen King (`src/king*.js`): this game's own character, made in code by this fork (his body sculpted
  from distances, his Court's stones and throne, his edges, his fire and every sound of them). His medallion
  (`ui/15.webp`, its ring the Thousand Cuts medallion's) and his page in the book (`book/study-king.webp`): drawn in ink by
  `tools/king-ink.py` from renders of his in-game model (`tools/boss-stills.mjs`).
- The book of spells (`book/`): the book, the wizard's drawing of each spell and his doodles are drawn with an image
  model; what he wrote in it is by Patch and this fork. His hand is "Dr Sugiyama" by
  Alejandro Paul (Sudtipos), SIL Open Font License 1.1: licence text in `book/DrSugiyama-OFL.txt`.
- Destruction: three-avbd by Steven Bobyn (MIT), with parts after Chris Giles and Erin Catto (MIT); see
  `LICENSE-three-avbd.txt` and `THIRD_PARTY_NOTICES.md`. The way things are built to break is from Patch's
  destruction block (MIT).
- three.js 0.186.1 (MIT), see `THIRD-PARTY-NOTICES.md`.
- The title's music (`music/`), from Patch's library, licence text in `LICENSES/CC-BY-4.0.txt`:
  - "Achaidh Cheide" by Kevin MacLeod (incompetech.com, https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100340), licensed Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/). Changed by Patch: converted from MP3 to Ogg Vorbis, credit added to the Ogg comments.
  - "Enchanted Valley" by Kevin MacLeod (incompetech.com, https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200093), licensed Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/). Changed by Patch: converted from MP3 to Ogg Vorbis, credit added to the Ogg comments.
  - "Evening Fall (Harp)" by Kevin MacLeod (incompetech.com, https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100236), licensed Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/). Changed by Patch: converted from MP3 to Ogg Vorbis, credit added to the Ogg comments.
- Thousand Cuts' music (`music/shrine.ogg`): made for this game with a music model (ElevenLabs Music) from Patch's
  direction, in blendi/small-magic.
- The old wizard and his recorded moves, seen only with `?wizard` in the address: Mixamo (Adobe), under its terms:
  free to use in a game, not to pass on as files. They are not under this game's licence, and are not in its repo.
  His staff is made in code by Patch.

## Sound

- The sound of every spell, of fire, of footsteps and of the place is built in code (`src/sound.js`, the Patch
  licence, as the rest of the code).
- Footsteps on grass, `sfx/step1.ogg` to `step5.ogg`: Kenney's Impact Sounds (kenney.nl), CC0 1.0.
- The published game also plays recordings from the Sonniss GDC Game Audio Bundles (sonniss.com), under their
  licence: free to use in a game, not to pass on as files. They are not under this game's licence, and are not in
  its repo: `MISSING_ASSETS.md` there names each one.

## Spells from blendi/Small Magic

- Gather, Zenith, Doom, Gaze, Zeus’s Spear, Ward, Constellation, Earth and Vermilion come from the Small Magic Patch repository. Ward, Constellation, Earth and Vermilion build on spells by pmar.
- Gather, Zenith and Doom use their original spellbook studies and medallions. Earth shares Gather’s medallion, as in the original.
- Nadir is blendi’s spell, from blendi/small-magic (`src/nadir.js`), with its medallion (`ui/nadir.webp`), its spellbook study (`book/study-nadir.webp`) and its music.
- Blue (`src/lodestar.js`) is blendi’s Lodestar spell from blendi/small-magic, with its medallion (`ui/lodestar.webp`) and spellbook study (`book/study-lodestar.webp`).
- The Gaze's medallion (`ui/gaze.webp`) and Zeus's Spear's (`ui/smite.webp`): painted with an image model (Nano Banana Pro) from three of the others.
- Constellation's medallion (`ui/constellation.webp`) and Vermilion's (`ui/vermilion.webp`): painted with an image model (GPT Image 2.6) from three of the others.

- "Agnus Dei X" by Kevin MacLeod (incompetech.com, https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100679), licensed Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/). Changed by Patch: converted from MP3 to Ogg Vorbis, credit added to the Ogg comments. (Gather's music.)
- The Gaze's beats: made for this game with ElevenLabs Music v2.5 (through fal.ai). Generated by a music model, not played or recorded by a person.
- 'Fate and Fortune' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au (https://www.scottbuckley.com.au/library/fate-and-fortune/), licensed Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/). Changed by Patch: cut to its closing passage, levelled, converted from MP3 to Ogg Vorbis, credit added to the Ogg comments. (Zenith's music.)
- Doom’s score and voices were made for Small Magic with ElevenLabs Music and ElevenLabs v3.
- Nadir’s music (`music/nadir.ogg`): made for Small Magic with a music model (ElevenLabs Music) from Patch’s direction.


## Hyperion

- The encounter, Hyperion’s model and boss card come from blendi’s Small Magic on Patch. The model was made for the game with Meshy and the card with an image model.
- Hyperion’s idle, walk and sprint come from the root-motion edition of Quaternius’s Universal Animation Library (CC0 1.0). The boss attacks use clips made for Small Magic.
  https://quaternius.com/packs/universalanimationlibrary.html
- “The Last Warder” was made for Small Magic by blendi using Suno.

## Erebus

- Erebus, the Night That Follows (`src/night-boss.js`, `src/erebus.js`), his sky textures (`boss/night/`), his Chains and shield medallions (`ui/chains.webp`, `ui/shield.webp`), and his roars (`audio/nr*.ogg`) come from blendi’s Small Magic on Patch.
- Erebus’s body (`erebus/`, `tools/blender/erebus/`) and Bosses page portrait (`ui/stage-erebus*.webp`) were made for this game in Blender on the Warden’s rig.
- Erebus’s seal in the sandbox (`src/erebus-meadow.js`) is blendi’s fight brought into the meadow. His medallion (`ui/erebus.webp`, its ring the Thousand Cuts medallion’s) and his page in the book (`book/study-erebus.webp`) were drawn in ink by `tools/erebus-ink.py` from renders of his in-game body (`tools/boss-stills.mjs`).
- “Cathedral of Ash” (`music/erebus-ash.ogg`) was made for Small Magic by blendi using Suno.
