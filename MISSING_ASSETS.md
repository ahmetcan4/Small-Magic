# What is not in this repo

**In one line:** two things are left out because their licences do not let anyone pass them on as files: the old
Mixamo **wizard** (optional: the Warden, whose files are in the repo, is every player's figure, so the duel and the sandbox both work
without him) and the **recordings** (without them the game still sounds, more plainly). Both can be got again, free.
Ask the person before either.

| | Without it | To get it |
| --- | --- | --- |
| The old wizard and his moves (`public/people/`) | Nothing is missing: the Warden (`src/warden.js`) is built in and is the figure by default. Only `?wizard` asks for the old wizard, and only that address needs his files (without them it has no figure). The duel's life bar draws a plain head and shoulders where his portrait would be | The person signs in to Mixamo and downloads 17 files; then one Blender command. [The wizard](#the-wizard), below |
| 138 recordings (`public/audio/`), cut into 194 files | The first spells, footsteps and the meadow are only their part made in code; the Shrine's water, Doom's dread, Earth's dragons, Blue, and Erebus's blows on you, beam's burn and scream are silent or plainer, and his Chains sound only from the game's other steel | `node tools/sounds.mjs fetch` (about 1.3 GB down, under 20 MB kept). [The recordings](#the-recordings), below |

Rules for both: they are **not in this repo** and `.gitignore` keeps them out; **never commit them** to a repo other
people can read, and never upload them anywhere as files of their own; a game you publish **may** contain them.

## The wizard

**Optional.** Every player is seen as the Warden, who comes with the repo (`src/warden.js`, `public/warden/`), unless the address has `?wizard`:
then as this one, a wizard from Mixamo (Adobe), with 16 of Mixamo's recorded moves. The
game puts the staff in his hand, closes his fingers on it, lights him as the meadow is lit and mixes his moves
itself (`src/wizard.js`); only the figure and the recordings of the moves come from Mixamo. Mixamo's terms let anyone
use them in a game, free, and do not let anyone pass them on as files.

### Getting him

1. **Ask the person.** Mixamo (https://www.mixamo.com) is free but needs an Adobe account, and only the person can
   sign in to it. An agent cannot do this step for them; it can do everything after it.
2. In Mixamo, under Characters, choose **Ch39_nonPBR** (an old wizard: bald with a topknot, white beard, dark clothes). Download
   him as he stands, arms out: format FBX, with skin. Save it as `mixamo/raw/Ch39_nonPBR.fbx`.
3. With him still chosen, download these 16 moves, each as FBX at 30 frames a second, into `mixamo/raw/`, named as
   here (capitals do not matter). All are in Mixamo's "Pro Magic Pack", which downloads as one zip of more moves
   than these; the extra ones are ignored.

   | File in `mixamo/raw` | What the game makes of it |
   | --- | --- |
   | `Standing Idle.fbx` | standing |
   | `Standing Walk Forward.fbx`, `... Back.fbx`, `... Left.fbx`, `... Right.fbx` | walking, each way |
   | `Standing Run Forward.fbx`, `... Back.fbx`, `... Left.fbx`, `... Right.fbx` | running, each way |
   | `Standing Sprint Forward.fbx` | a dash |
   | `Standing Jump Running.fbx` | off the ground |
   | `Standing 1H Magic Attack 01.fbx` | a spell thrown at once: fire, lightning |
   | `Standing 2H Magic Attack 01.fbx` | a spell gathered: the explosion, a wall raised |
   | `Standing Block Idle.fbx` | the ward held up |
   | `Standing React Small From Front.fbx` | struck |
   | `Standing React Death Backward.fbx` | fallen |

4. Make the game's file from them with Blender, run without its window (made with Blender 5.2):

   ```sh
   blender -b --factory-startup -P tools/wizard.py -- mixamo/raw public/people
   ```

   It writes `public/people/wizard.glb` (about 4 MB) and `wizard.json`, and prints `MISSING moves the game plays`
   if a file is not there or is named differently.
5. `npm run build`, then `npm run serve`, then `node tools/portrait.mjs`: it takes his portrait for the duel's life
   bar from the game itself, into `public/people/portrait.webp`. Build once more.

Then `?wizard` shows him in place of the Warden. `node tools/duel-check.mjs` plays a round to check the duel.

### Another figure

Any figure rigged by Mixamo, with the same 16 moves downloaded for it, should do: name it in `FIGURE` at the top of
`tools/wizard.py`. Nobody has tried one. The staff's place in his hand and the fit of his fingers are worked out
from his skin, so look at his grip afterwards (`node tools/wizard-look.mjs --views hand1,hand2`). A figure of your
own with other moves needs its moves named in `MOVES` in `src/wizard.js`, and the moments of each cast set beside it.

## The recordings

Every sound in the game is built in layers (`src/sound.js`). Each has a part made in code, which is in this repo, and
five footsteps on grass that are CC0 are in `public/sfx`. So a copy of this repo sounds, with nothing added.

The published game also lays **138 recordings** over those parts, cut into the 194 small files listed below. They come
from the Sonniss GDC Game Audio Bundles. Their licence (https://sonniss.com/gdc-bundle-license/) lets anyone use them in
a game, free, with no credit needed, but does not let anyone pass the recordings on as files. Say in your game's
credits that its sound uses Sonniss recordings, and don't call its sound CC0 or CC BY.

The title's music is not one of them: its three pieces are CC BY 4.0, are in this repo (`public/music`), and are
credited in `public/CREDITS.md`.

### Getting them

1. **Ask the person first.** It downloads 138 files, about 1.3 GB, from `ftpmirror.your.org`, Sonniss's official mirror.
2. Run `node tools/sounds.mjs fetch`. It needs Node 20 or later, and ffmpeg with libvorbis on the path. It puts the
   recordings in `sonniss/`, skips any already there, and cuts them into `public/audio` (under 20 MB). One file, `lsnote.ogg`
   (the note under Blue's burst), is made by `tools/sound-note.py`, which needs Python with numpy and scipy; without them it
   is skipped, and Blue bursts without its note.
3. Run `node tools/sounds.mjs check`. It names every file and says `ok` or `MISSING`; it exits 0 when all are there.
4. Build (`npm run build`). The build lists what is in `public/audio`, and the game asks only for what is listed.

To hear the game as it is without them, open it with `?bare` on its address.

If the bundles are already on the PC, point at them instead of downloading: `SONNISS_DIR=<folder> node tools/sounds.mjs`,
where `<folder>` holds `<year>/<library>/<file>` as named below (several folders: joined as PATH is).

### Erebus's recordings

38 of them are Erebus's: the Chains (`nc*.ogg`), his blows on you (`nh*.ogg`: the first five are played, the rest only
with `&hit=<name>` on the address, to try one in place of the torn one), the burn of his beam (`nbburn.ogg`) and his
scream in the dark (`scare1.ogg`; `scare2` to `scare8` only with `&scream=`). `tools/sounds.mjs` fetches and cuts them
with the rest. Two of them (`scare4`, `scare6`) are from the GDC 2015 bundle, which the mirror keeps under
`pub/misc/sonniss/`, and two (`nhrip`, `nhstabpunch`) from SoundBits' "Just Gore | Add On", kept here under
`2016/SoundBits -  Just Gore/Add On/` (a folder name can't hold `|` on Windows). His roars (`nr*.ogg`) are his own, not
Sonniss's, and are in the repo (`SOURCES.md`).

**Without them** the Chains sound from the game's other recordings of steel and light (`clang`, `thump`, `shing`,
`glint`, `wardup`), his beam from its older fire and dark, and his blows on you and his scream are silent.

### Using other recordings

Any recording of the same kind of thing will do. Put it at `public/audio/<name>.ogg` under the name in the first
column, and build. Each row says what the sound is for, so that a replacement can be chosen to fit.

### Every recording

| Files in `public/audio` | What it is | Bundle | Library | Recording | Part used |
| --- | --- | --- | --- | --- | --- |
| `boom.ogg` | A large explosion, close: the body of the blast | GDC 2017 | Gamemaster Audio -  Explosion Sound Pack | explosion_large_08.wav | all of it |
| `deep.ogg` | A deep explosion: the weight under the blast | GDC 2020 | Stefano Cremona - Explosions | DeepExplosion02.wav | all of it |
| `gale.ogg` | A hurricane wind over open grass, blasting: the pull of Doom | GDC 2018 | Ivo Vicic - Bora wind - European local wind | 03 Wind_grass_ strong_hurricane blast 3.wav | a 33 s loop from 10 s in |
| `riser.ogg` | A designed riser, climbing to a peak: the dread before Doom opens | GDC 2020 | Federico Soler Fernandez - Effective Trailer Risers | Riser 078.wav | all of it |
| `braam.ogg` | A low brass blast, as in a trailer: the weight of Doom opening | GDC 2020 | Federico Soler Fernandez - Effective Trailer Braams | Braam 004 (D).wav | all of it |
| `downer.ogg` | A designed fall in pitch, long and low: the day going out as Doom opens | GDC 2020 | Federico Soler Fernandez - Effective Trailer Downers | Downer 013.wav | all of it |
| `impact.ogg` | A big designed impact: the blow of Doom opening | GDC 2019 | 3maze - IMPACTUS | mixed_impact_013.wav | all of it |
| `tail.ogg` | A big explosion with a long tail: what rolls on after the blast | GDC 2020 | Stefano Cremona - Explosions | BigExplosion02.wav | 13 s from its first sound |
| `far.ogg` | A distant blast: the blast come back from the hills | GDC 2018 | Lukas Tvrdon - Distant Blast | Distant Blast 38.wav | all of it |
| `fireball.ogg` | A large fire taking: the ball of fire | GDC 2018 | Gregor Quendel - Designed Fire | Designed Fire - Impacts - Large, ignition 03.wav | 10 s from its first sound |
| `rubble.ogg` | A slide of crumbling rock: a wall coming down | GDC 2017 | Mechanical Wave - Rock,Brick and Dirt - Part 02 | Crumbling Rock Slide_RBDII 07.wav | all of it |
| `bricks.ogg` | Brick, rock and gravel struck hard: masonry broken | GDC 2020 | PMSFX - Shattering Bricks | PM_SB_DESIGNED_IMPACT_116 Impact brick rock dirt gravel designed multi LFE.wav | all of it |
| `dust.ogg` | Rock and dust falling: what comes down afterwards | GDC 2020 | Bluezone - Tank - Explosion Sound Effects | Bluezone_BC0271_debris_falling_rock_dust_002.wav | all of it |
| `quake.ogg` | The ground shaking, steady and heavy: under the gathering and under the blast | GDC 2018 | Olivier Girardot - Guns & Explosions | Earthquake 3 - Big.wav | 10 s from 14 s in |
| `slam.ogg` | Something huge struck once: the weight of each circle, and of the blast | GDC 2016 | Game Audio Factory - GAFSFX01 - Dark Materials | GAF SFX01 - HORROR - Hammer Impact, huge.wav | 1.4 s from its first sound |
| `dark.ogg` | A dark designed impact with a low tail: more weight under the blast | GDC 2016 | 3maze - High Impact | med_dark_001.wav | all of it |
| `swoosh.ogg` | A burst of fire rushing past: power running into a circle | GDC 2018 | Gregor Quendel - Designed Fire | Designed Fire - Swooshes - Burst, evolving 34.wav | 2.4 s from 2.2 s in |
| `stress.ogg` | Timber and iron under great strain, groaning: a building being pulled apart | GDC 2019 | Rock The Speakerbox - Broken | BROKEN - DESIGNED - MINE SHAFT Wood Metal Stress Very Long 06.wav | a 17 s loop from 1 s in |
| `grind.ogg` | Rock grinding on rock, without end: stone carried round | GDC 2018 | Gregor Quendel - Designed Rocks | Designed Rocks - EVO19 - Texture - Filtered 4.wav | a 19 s loop from 1.5 s in |
| `gusts.ogg` | Hard gusts of wind on a mountain top: the body of a whirlwind | GDC 2018 | Discover Oregon - Wind and Storms | Wind Gusts 2016 Lookout Snow - Biggest Gusts Long.wav | a 33 s loop from 118 s in |
| `whistle.ogg` | Wind whistling softly through a gap: the voice of a whirlwind | GDC 2020 | Coll Anderson - Gentle Wind | EFX SD Wind Soft Whistling Gusts 04.wav | a 33 s loop from 20 s in |
| `firetex.ogg` | Fire rumbling, a steady texture: a whirlwind that has taken fire | GDC 2018 | Gregor Quendel - Designed Fire | Designed Fire - Textures - Rumbling, glitch.wav | a 27 s loop from 2 s in |
| `firewind.ogg` | Fire rushing in waves: the same, nearer | GDC 2018 | Gregor Quendel - Designed Fire | Designed Fire - Winds - Binaural, swoosh, waves 02.wav | a 11 s loop from 1 s in |
| `rush.ogg` | A fast stream: a whirlwind over water | GDC 2018 | Discover Oregon - Ocean and Stream | Streams 2014 McKenzie 1.wav | a 20 s loop from 3 s in |
| `ice.ogg` | Broken ice falling: a whirlwind that has taken frost | GDC 2016 | 3maze -  ICE BLOCK | debris_ice_001.wav | all of it |
| `stove.ogg` | A fire crackling in a stove: fire near at hand | GDC 2020 | Coll Anderson - Gentle Wind | EFX SD Fire in Metal Stove 03.wav | a 33 s loop from 10 s in |
| `iceburn.ogg` | Ice hissing and ticking as it is burnt: cold pouring | GDC 2016 | 3maze -  ICE BLOCK | burn_ice_001.wav | a 4 s loop from 0.1 s in |
| `ice2.ogg` | A weight smashed down on ice, and what falls: ice breaking | GDC 2018 | FLYSOUND - Ice Fury | IC0318 KETTLEBELL SMASH DEBRIS 02.wav | all of it |
| `ice3.ogg` | Ice struck with a big chisel | GDC 2018 | FLYSOUND - Ice Fury | IC0151 BIG CHISEL HIT DEBRIS 06.wav | all of it |
| `ice4.ogg` | Ice struck with a crowbar | GDC 2018 | FLYSOUND - Ice Fury | IC0271 CROWBAR HIT DEBRIS 12.wav | all of it |
| `icescrape.ogg` | A chisel scraped along ice | GDC 2018 | FLYSOUND - Ice Fury | IC0120 CHISEL SCRAPE DEBRIS 09.wav | all of it |
| `leaves.ogg` | A pile of leaves gathered up: leaves torn loose, things sprouting | GDC 2018 | Soundrangers - Foley Elements Foliage | leaves_pile_pick_up_04.wav | all of it |
| `creaks.ogg` | A tree creaking gently: wood growing | GDC 2018 | Discover Oregon - Wind and Storms | Creaks and Snaps 2017.03.20 - Gentle Tree Creaks.WAV | a 33 s loop from 60 s in |
| `grassy.ogg` | A breeze in tall grass: the meadow coming back | GDC 2017 | Hzandbits - Wind In Trees | Wind,Ext,Breeze,Grass,Tall,Rustle,Buffeting.wav | a 33 s loop from 20 s in |
| `treetops.ogg` | Wind in tree tops, with birds | GDC 2018 | Alexander Kopeikin - Quad ambience of Crimea in summer | 28 lake, high wind in tree tops, birds, daytime - QUAD XY LR.wav | a 33 s loop from 60 s in |
| `birds.ogg` | A summer evening on a hill: birds, insects, quiet air | GDC 2018 | Alexander Kopeikin - Quad ambience of Crimea in summer | 09 vineyard evening ambience, hill, very quiet, birds, crickets, take 2, ortf offset 5 m, front - ORTF.wav | a 33 s loop from 40 s in |
| `grassstep1.ogg` to `grassstep8.ogg` | Single steps on grass | GDC 2017 | Tovusound - Edward - Foleyart Collection Add-On Extended Footsteps | 169_Foley_Footsteps_Grass_Sneaker_Walk_Fast_Run_Jog_Close.wav | 8 single steps cut out of it |
| `stonestep1.ogg` to `stonestep8.ogg` | Single steps on a hard road: paving | GDC 2017 | Tovusound - Edward - Foleyart Collection Add-On Extended Footsteps | 015_Foley_Footsteps_Asphalt_Boot_Walk_Fast_Run_Jog_Close.wav | 8 single steps cut out of it |
| `dirtstep1.ogg` to `dirtstep8.ogg` | Single steps on dirt and gravel: the path | GDC 2019 | PMSFX - STEPS Dirt & Gravel | PM_SDNG_Stereo_Walk_Seamless_Loop_1.wav | 8 single steps cut out of it |
| `snowstep1.ogg` to `snowstep8.ogg` | Single steps in snow: ground that has been frozen | GDC 2019 | Studio 23 - Ultimate Footstep Collection | S23_SFX_Footsteps_Snow_Singles_Sequence.wav | 8 single steps cut out of it |
| `ashstep1.ogg` to `ashstep8.ogg` | Single steps on dry leaves: ground that has been burnt | GDC 2018 | Sounds Visual - Footsteps on Leaves | FX3280 Walking Faster Leaves Foley Foosteps.wav | 8 single steps cut out of it |
| `landstep1.ogg` to `landstep3.ogg` | Landing on two feet after a jump | GDC 2017 | Tovusound - Edward - Foleyart Collection Add-On Extended Footsteps | 289_Foley_Footsteps_Rocks_Sneaker_Jump_Land_On_Two_Feet_Close.wav | 3 single steps cut out of it |
| `lake.ogg` | Small waves at the bank of a lake | GDC 2019 | BlueZone - Lake Wave Sound Effects | Bluezone_BC0252_lake_wave_ambience_04.wav | a 33 s loop from 8 s in |
| `wind.ogg` | Wind in swells over open ground | GDC 2020 | Coll Anderson - Gentle Wind | EFX SD Design Wind Swells 03.wav | a 33 s loop from 20 s in |
| `hit.ogg` | A spell landing on the other wizard: the bright body of it | GDC 2020 | David Dumais Audio - Spells Magic 1 | Magic_Spells_Impact_Creation20.wav | all of it |
| `snap.ogg` | The instant of a spell landing: a short, dry blow | GDC 2020 | Shapeforms - Hit & Punch | PUNCH_DESIGNED_LIGHT_78.wav | all of it |
| `thump.ogg` | The weight under a heavy hit | GDC 2020 | Shapeforms - Hit & Punch | IMPACT_LOW_THUD_10.wav | all of it |
| `slain.ogg` | The hit that wins a round: a short burst of magic | GDC 2020 | David Dumais Audio - Magic Sound FX Pack 1 | Magic_Explosion_Short19.wav | all of it |
| `struck.ogg` | A spell landing on you: a heavy, dull blow | GDC 2020 | Shapeforms - Hit & Punch | PUNCH_PERCUSSIVE_HEAVY_06.wav | all of it |
| `frostbite.ogg` | Cold biting the other wizard: a held shimmer of ice | GDC 2020 | David Dumais Audio - Ice & Frost Magic 1 | Magic_Ambience_Ice05.wav | a 6 s loop from 7.6 s in |
| `wardhum.ogg` | A ward held up: a crystal glass singing | GDC 2017 | Raconteur Sound - Crystal Glasses- Tones and Drones | Crystal, Glass, Tall Narrow, Tone, Rubbing, Musical_01.wav | a 4 s loop from 5.9 s in |
| `wardup.ogg` | A ward going up: a short rush of air | GDC 2020 | David Dumais Audio - Air Magic 1 | Magic_Spells_Impact_Air24.wav | 0.9 s from its first sound |
| `wardhit.ogg` | A spell stopped by a ward: a blow of energy on it | GDC 2020 | David Dumais Audio - Electricity Magic 1 | Magic_Spells_Impact_Electricity25.wav | 1.3 s from its first sound |
| `wardzap.ogg` | A spell sent back by a ward: a crack of it | GDC 2020 | David Dumais Audio - Electricity Magic 1 | Magic_Spells_CastShort_Electricity_General08.wav | 1 s from its first sound |
| `zap.ogg` | Lightning let go: a surge of it | GDC 2018 | Gamemaster Audio - Magic and Spell Sounds | electric_surge_blast_04.wav | 0.95 s from 0.24 s in |
| `slash.ogg` | The Cleave let go: a short ringing swoosh, like a blade drawn through the air | GDC 2016 | 3maze -  Cinematic Swoosh | pang_short_R_to_L_003.wav | all of it |
| `glint.ogg` | The Cleave being drawn: a soft glowing swoosh | GDC 2016 | 3maze -  Cinematic Swoosh | glow_med_L_to_R_002.wav | all of it |
| `cuthit.ogg` | The Cleave cutting: a deep, heavy cinematic hit | GDC 2016 | SoundBits -  Cinematic Hits & Transitions 2 | CHT2_Cinematic_Hit_096.wav | 4 s from its first sound |
| `shing.ogg` | The Cleave cutting: a blade drawn hard across metal, high and piercing | GDC 2020 | 344 Audio - Medieval Battle | Sword Scrapes Multiple, Battle, Metal, Slash, Draw.wav | 0.42 s from 0.15 s in |
| `bladering.ogg` | The Cleave cutting: the blade ringing on after it, one high clear note | GDC 2019 | L.A. Sounds - Transition Movement Pack 002 | Sword Ring Scrape Gleam 02.wav | 1.1 s from 1.5 s in |
| `clang.ogg` | The Cleave cutting: steel struck once, short and bright | GDC 2020 | SmartSoundFX - Medieval | SWORD Hit Metal 02.wav | 0.5 s from its first sound |
| `crack.ogg` | Lightning: the snap of a high-voltage arc | GDC 2018 | Hear and Now Sound - High Voltage Electricity - The Essential Collection | High Voltage Electric Arcs 2.wav | 0.24 s from 5.79 s in |
| `shock.ogg` | Lightning crawling over whoever it struck: a buzzing shock | GDC 2018 | Hear and Now Sound - High Voltage Electricity - The Essential Collection | Damp Electric Shock 8.wav | 0.6 s from 8.4 s in |
| `thunder.ogg` | Lightning: the crack of thunder under it | GDC 2018 | Soundrangers - Thunder | thunder_strike_03.wav | 0.9 s from 0.58 s in |
| `rockup.ogg` | A wall of stone thrown up out of the ground: a great blow of rock | GDC 2020 | PMSFX - Rocky Impacts | PM_RI_Designed_19 Rocks Impact Hit Big LFE Heavy Designed.wav | 1.2 s from its first sound |
| `rockbreak.ogg` | A wall of stone knocked down: rock struck hard, three times over | GDC 2020 | PMSFX - Rocky Impacts | PM_RI_Designed_7 Rocks Impact Hit Big LFE Heavy Designed.wav | 1.4 s from its first sound |
| `rockhit.ogg` | A spell striking a wall of stone: one stone struck | GDC 2020 | PMSFX - Rocky Impacts | PM_RI_Source_53 Rocks Impact Hit Single Stone.wav | 0.6 s from its first sound |
| `page.ogg` | A menu (paper): a sheet of paper slid over another | GDC 2020 | SpillAudio - Paper | a4_sheet_page_sliding_001.wav | 0.4 s from 0.45 s in |
| `leaf.ogg` | A menu (paper), a game gone into: a newspaper opened | GDC 2020 | SpillAudio - Paper | newspaper_opening_009.wav | 0.55 s from 0.15 s in |
| `click.ogg` | A menu (soft clicks): one very small click | GDC 2018 | Glitchedtones - User Interface | User Interface Click Button 25.wav | 0.08 s from its first sound |
| `bubbles.ogg` | A menu (soft clicks), a game gone into: a few bubbles | GDC 2018 | Glitchedtones - User Interface | User Interface Notification Bubbles 04.wav | 0.72 s from its first sound |
| `balafon.ogg` | A menu (balafon): two notes on a balafon, the second an octave up | GDC 2020 | Scoba Sounds - Scoba Ui Essentials | BALAFON - NOTIF OCT UP.wav | 0.8 s from 0.22 s in |
| `knock.ogg` | A spell stopped by a ward: a dull knock of metal | GDC 2015 | Timothy McHugh - Gorification [HD] | gore - large metal knife muted ring - 34.wav | all of it |
| `wadestep1.ogg` | A single step in shallow water | GDC 2020 | Wav Junction Sound Effects - Footsteps | 0014_Footsteps_water_puddle_single_splashes.wav | 0.7 s from 3.82 s in |
| `wadestep2.ogg` | A single step in shallow water | GDC 2020 | Wav Junction Sound Effects - Footsteps | 0014_Footsteps_water_puddle_single_splashes.wav | 0.7 s from 5.27 s in |
| `wadestep3.ogg` | A single step in shallow water | GDC 2020 | Wav Junction Sound Effects - Footsteps | 0014_Footsteps_water_puddle_single_splashes.wav | 0.7 s from 7.15 s in |
| `wadestep4.ogg` | A single step in shallow water | GDC 2020 | Wav Junction Sound Effects - Footsteps | 0014_Footsteps_water_puddle_single_splashes.wav | 0.7 s from 8.87 s in |
| `wadestep5.ogg` | A single step in shallow water | GDC 2020 | Wav Junction Sound Effects - Footsteps | 0014_Footsteps_water_puddle_single_splashes.wav | 0.7 s from 10.62 s in |
| `wadestep6.ogg` | A single step in shallow water | GDC 2020 | Wav Junction Sound Effects - Footsteps | 0014_Footsteps_water_puddle_single_splashes.wav | 0.7 s from 13.84 s in |
| `wadestep7.ogg` | A single step in shallow water | GDC 2020 | Wav Junction Sound Effects - Footsteps | 0014_Footsteps_water_puddle_single_splashes.wav | 0.7 s from 15.06 s in |
| `wadestep8.ogg` | A single step in shallow water | GDC 2020 | Wav Junction Sound Effects - Footsteps | 0014_Footsteps_water_puddle_single_splashes.wav | 0.7 s from 16.75 s in |
| `plash1.ogg` | A small splash: a cut run through the water | GDC 2020 | Wav Junction Sound Effects - Water | 0002_Water_Splashes_2.wav | 0.8 s from 0.08 s in |
| `plash2.ogg` | A small splash: a cut run through the water | GDC 2020 | Wav Junction Sound Effects - Water | 0002_Water_Splashes_2.wav | 0.8 s from 2.45 s in |
| `plash3.ogg` | A small splash: a cut run through the water | GDC 2020 | Wav Junction Sound Effects - Water | 0002_Water_Splashes_2.wav | 0.6 s from 4.05 s in |
| `plash4.ogg` | A small splash: a cut run through the water | GDC 2020 | Wav Junction Sound Effects - Water | 0002_Water_Splashes_2.wav | 0.9 s from 5.02 s in |
| `splash.ogg` | A big splash, close: a great Cleave across the water | GDC 2020 | Bluezone - Splash | Bluezone_BC0256_water_splash_008.wav | 3.6 s from its first sound |
| `splashsmall.ogg` | A small splash | GDC 2020 | Bluezone - Splash | Bluezone_BC0256_water_splash_small_008.wav | all of it |
| `splashdrop.ogg` | Something dropped into water | GDC 2020 | Bluezone - Splash | Bluezone_BC0256_water_splash_drop_006.wav | all of it |
| `splashfar.ogg` | A splash a way off | GDC 2020 | Bluezone - Splash | Bluezone_BC0256_water_splash_distant_007.wav | all of it |
| `drips.ogg` | Water dripping in a cave: the room the Shrine is | GDC 2018 | Soundrangers - Hydrology Bubbles and Splashes | cave_drips_05_30_loop.wav | a 24 s loop from 1 s in |
| `surge.ogg` | A designed rush of water: the floor of it running out | GDC 2020 | David Dumais Audio - Water Magic 1 | Magic_Spells_CastLong_Water_General05.wav | all of it |
| `waterhit.ogg` | A designed blow in water, low: the last Cleave across it | GDC 2020 | David Dumais Audio - Water Magic 1 | Magic_Spells_Impact_Water_Low23.wav | all of it |
| `rocksplash.ogg` | A large rock thrown into a lake: the pieces of the dome coming down into it | GDC 2016 | Mattia Cellotto - Rocks Momentum | Glacial Lake - Large Size Rock Splashes - 5 Meters. Water,Splash,Large,Rock,Impact,Various_06.wav | 3.5 s from 0.15 s in |
| `dgroar.ogg` | Earth's dragons loosed: one long roar for the whole volley | GDC 2017 | MatiasMacSD - CREATURES ZONE | Creature_Dragon_Roar_01.wav | all of it |
| `dgcrack.ogg` | A dragon breaking out of the ground: heavy wood cracking, with a rumble under it | GDC 2020 | Bluezone - Forest Creature Sound Effects | Bluezone_BC0269_creature_wood_texture_crack_heavy_rumble_006.wav | 2.2 s from 0.8 s in |
| `dgcreak.ogg` | A dragon gathering itself before a burst: a tree creaking up to its snap | GDC 2019 | BlueZone - Wood Sound Effects | Bluezone_BC0254_wood_creaking_tree_005.wav | 0.9 s from 2.2 s in |
| `dgpunch.ogg` | A dragon's burst: the blow of it, low and at once | GDC 2017 | Gamemaster Audio -  Punch Sound Pack | punch_heavy_huge_distorted_01.wav | all of it |
| `dgrush.ogg` | A dragon's burst: the air thrown out of its way | GDC 2019 | Airborne Sound - Airy Whooshes | Whoosh,Sound Design,Airy,Full,Forceful,Soft.wav | the rest from 0.22 s in |
| `dgclap.ogg` | A dragon's burst: the clap of its ring of air | GDC 2018 | Soundrangers - Thunder | thunder_clap_04.wav | 1.7 s from 0.42 s in |
| `dgbark.ogg` | A dragon's burst: its short roar | GDC 2020 | SmartSoundFX - Monsters | BEAST 01 Attack 08.wav | all of it |
| `dgsub.ogg` | A dragon's burst: the depth under its roar | GDC 2018 | Fox Audio Post-Production - Dino - Roars & Growls | DRY_T-Rex_roar_03.wav | all of it |
| `dgwhoosh.ogg` | A dragon's last burst, into its dive: it tearing away | GDC 2017 | Glitchedtones - Whooshes & Transitions | Whoosh Transition Doppler FX 002.wav | 1.8 s from 0.25 s in |
| `dgsmash.ogg` | A dragon striking: wood driven into something, and the dust of it | GDC 2020 | Bluezone - Forest Creature Sound Effects | Bluezone_BC0269_creature_wood_attack_impact_dust_006.wav | 1.4 s from its first sound |
| `dgdebris.ogg` | A dragon striking: wood thrown off the blow | GDC 2019 | Matt Script - You Me & Debris | impact_wood_debris_fall_hit_02.wav | all of it |
| `dgcrush.ogg` | A dragon breaking up: branches crushed | GDC 2019 | BlueZone - Wood Sound Effects | Bluezone_BC0254_wood_crushing_branches_001_001.wav | all of it |
| `dgtear.ogg` | A dragon breaking up: wood torn along its grain | GDC 2017 | Double Trouble Audio - Tools and Wood | Wooden Tearing 09.wav | all of it |
| `dgland1.ogg` | A dragon's timbers coming down: one heavy piece landing | GDC 2016 | Mattia Cellotto - Rocks Momentum | Woodshed - Rock and Wood Large Impacts - 1 Meter. Rock,Wood,Large,Impact,Roll,Various_02.wav | 1.1 s from 1.9 s in |
| `dgland2.ogg` | A dragon's timbers coming down: another | GDC 2016 | Mattia Cellotto - Rocks Momentum | Woodshed - Rock and Wood Large Impacts - 1 Meter. Rock,Wood,Large,Impact,Roll,Various_02.wav | 1.2 s from 3.1 s in |
| `dgland3.ogg` | A dragon's timbers coming down: another | GDC 2016 | Mattia Cellotto - Rocks Momentum | Woodshed - Rock and Wood Large Impacts - 1 Meter. Rock,Wood,Large,Impact,Roll,Various_02.wav | 1.5 s from 4.4 s in |
| `dgland4.ogg` | A dragon's timbers coming down: the heaviest | GDC 2016 | Mattia Cellotto - Rocks Momentum | Woodshed - Rock and Wood Large Impacts - 1 Meter. Rock,Wood,Large,Impact,Roll,Various_02.wav | 1.5 s from 6.1 s in |
| `dgclatter.ogg` | A dragon's timbers coming down: lighter wood clattering among them | GDC 2019 | InspectorJ - Wooden Fence Destruction | Dropping_WoodPile_79.wav | all of it |
| `dgscreech.ogg` | A dragon's voice: the screech over its roar | GDC 2020 | Olivier Girardot - Monster Sounds & Atmospheres | Screeching Monster 2-1.wav | all of it |
| `dgshout.ogg` | A dragon's voice: the shout in its short roar, at a burst | GDC 2020 | Phase 4 Libraries - Monster Roars | MR - Orc Attack VO 04.wav | all of it |
| `lsbass.ogg` | Blue: the orb's body, a deep electric bass without end | GDC 2020 | Sound Spark LLC - Electric Arcs and Energy | Electric_Arc_Deep_Bass_Seamless_Loop_02.wav | a 7 s loop from 0 s in |
| `lstone.ogg` | Blue: a note under the orb, a low metal drone | GDC 2017 | Raconteur Sound - Subtext Drone Library Vol. 1 | Drone, Meditative, Metallic_02.wav | a 20 s loop from 30 s in |
| `lsgrowl.ogg` | Blue: the orb's voice, a growl of energy | GDC 2018 | Alexander Kopeikin - 3D Moving Drones | 05 black soul growl energy entity drone - quad LR.wav | a 20 s loop from 20 s in |
| `lsrumble.ogg` | Blue led: the ground shaking under the orb, steady and heavy, without end | GDC 2018 | Olivier Girardot - Guns & Explosions | Earthquake 3 - Big.wav | a 14 s loop from 12 s in |
| `lscharge.ogg` | Blue wound up: energy gathering, warbling | GDC 2020 | Sound Spark LLC - Electric Arcs and Energy | Electric_Energy_Ambient_Warble_Powerup_03.wav | all of it |
| `lsnote.ogg` | Blue burst: one low note, which the game plays falling (a horn's low D alone) | GDC 2020 | Federico Soler Fernandez - Effective Trailer Braams | Braam 004 (D).wav | its low note alone, from 3.4 s of it 0.9 s in, made level and pressed (`tools/sound-note.py`) |
| `ncheavy.ogg` | A heavy chain dragged on wood: the Chains thrown | GDC 2020 | Conor Bradley - Metal Chains | Heavy_Chain-Foley_On_Wood.wav | 0.95 s from 0.25 s in |
| `ncjingle1.ogg` | A chain jingling: the Chains thrown | GDC 2020 | Conor Bradley - Metal Chains | Jingle_Chain-Sustained_Foley.wav | 0.7 s from 4.62 s in |
| `ncjingle2.ogg` | The same, another moment | GDC 2020 | Conor Bradley - Metal Chains | Jingle_Chain-Sustained_Foley.wav | 0.65 s from 7.36 s in |
| `ncrattle.ogg` | A ferry chain rattling, close: the Chains running out | GDC 2017 | Detunized - Chain Ferry | MKH3040_chain rattle close 1.wav | 2.4 s from 11 s in |
| `ncbite.ogg` | A chain struck on an anvil: a chain biting into him | GDC 2017 | SoundBits - The Blacksmith | Metal_Chain_Hit_10.wav | its first 0.9 s |
| `nchaul1.ogg` | A chain moved over metal: a haul on the Chains | GDC 2017 | Soundopolis - Heavy Metal! | Chain Movement_On Metal_Variety_Fienup_001.wav | 0.7 s from 8.02 s in |
| `nchaul2.ogg` | The same, another haul | GDC 2017 | Soundopolis - Heavy Metal! | Chain Movement_On Metal_Variety_Fienup_001.wav | 0.6 s from 1.98 s in |
| `nchaul3.ogg` | The same, another haul | GDC 2017 | Soundopolis - Heavy Metal! | Chain Movement_On Metal_Variety_Fienup_001.wav | 0.8 s from 3.68 s in |
| `ncsnap.ogg` | An old chain clinking in a barn: a chain snapping | GDC 2019 | Articulated Sounds - Ghosts Return | METAL CHAIN Old Barn, Manipulation, Clinking 04.wav | 0.87 s from 1.05 s in |
| `ncfree.ogg` | An axe and chains banged together: he breaks free | GDC 2017 | Soundopolis - Heavy Metal! | Metal Bang_Collins Axe + Chains_MK4_Fienup_002.wav | 1.9 s from 2.48 s in |
| `nhchop25.ogg` | A designed chop into flesh: his claws on you | GDC 2019 | PMSFX - BLOODBATH | PM_BB_DESIGNED_CINEMATIC_CHOPS_25.wav | 2.4 s from its first sound |
| `nhbodypunch.ogg` | A punch to the body: his other blows on you | GDC 2017 | Gamemaster Audio -  Punch Sound Pack | punch_general_body_impact_03.wav | 2.4 s from its first sound |
| `nhhugepunch.ogg` | A huge distorted punch: the weight under every blow of his | GDC 2017 | Gamemaster Audio -  Punch Sound Pack | punch_heavy_huge_distorted_01.wav | 2.4 s from its first sound |
| `nhbodyslam.ogg` | A body slammed to the floor: his smash | GDC 2018 | The Chris Alan - Hand-to-Hand Combat - Body Hits & Vocal Excursions | Hand-to-Hand Combat - Body Hits - Body Slam Floor 08.wav | 2.4 s from its first sound |
| `nhbonesnap.ogg` | A sharp snap, as of bone: his smash | GDC 2020 | Submerged Tapes - Polystyrene Destruction | PD39,Polystyrene,Snap,Bone,Break,Gore,Quick,Fast,Sharp.wav | 2.4 s from its first sound |
| `nhchop19.ogg` | A designed chop: a blow to try in place of the torn one (`&hit=`) | GDC 2019 | PMSFX - BLOODBATH | PM_BB_DESIGNED_CINEMATIC_CHOPS_19.wav | 2.4 s from its first sound |
| `nhcleanstab.ogg` | A clean stab: a blow to try in place of the torn one (`&hit=`) | GDC 2019 | PMSFX - BLOODBATH | PM_BB_CLEAN_STABS_20.wav | 2.4 s from its first sound |
| `nhrip.ogg` | A crunch and a rip: a blow to try in place of the torn one (`&hit=`) | GDC 2016 | SoundBits -  Just Gore | Add On/Crunch_Rip_024.wav | 2.4 s from its first sound |
| `nhstabpunch.ogg` | A stab and a punch: a blow to try in place of the torn one (`&hit=`) | GDC 2016 | SoundBits -  Just Gore | Add On/Stab_Punch_Hit_136.wav | 2.4 s from its first sound |
| `nhshovel.ogg` | A shovel swung into flesh: a blow to try in place of the torn one (`&hit=`) | GDC 2018 | SoundMorph - Gore | GORE - WEAP - Shovel_Whoosh_Impact_Gore_1.wav | 2.4 s from its first sound |
| `nhdisembowel.ogg` | A tearing open: a blow to try in place of the torn one (`&hit=`) | GDC 2018 | SoundMorph - Gore | GORE - WEAP - Disembowel_Gore_5.wav | 2.4 s from its first sound |
| `nhheadexplode.ogg` | A wet burst: a blow to try in place of the torn one (`&hit=`) | GDC 2018 | SoundMorph - Gore | GORE - Head_Explode_6.wav | 2.4 s from its first sound |
| `nhbonecrack.ogg` | Bones crushed and broken: a blow to try in place of the torn one (`&hit=`) | GDC 2018 | Articulated Sounds - Bones & Blood - Gore Elements | GORE Crack bones crush and break with tension.wav | 2.4 s from its first sound |
| `nhdagger.ogg` | A dagger into flesh: a blow to try in place of the torn one (`&hit=`) | GDC 2018 | Articulated Sounds - Bones & Blood - Gore Elements | GORE Impact stab dagger in bodyparts flesh.wav | 2.4 s from its first sound |
| `nhhorrorstab.ogg` | A designed stab: a blow to try in place of the torn one (`&hit=`) | GDC 2016 | Game Audio Factory - GAFSFX01 - Dark Materials | GAF SFX01 - HORROR - DESIGNED - stab_medium_10.wav | 2.4 s from its first sound |
| `nhdeeppunch.ogg` | A deep punch: a blow to try in place of the torn one (`&hit=`) | GDC 2018 | The Chris Alan - Hand-to-Hand Combat - Body Hits & Vocal Excursions | Hand-to-Hand Combat - Body Hits - Deep Punch 02.wav | 2.4 s from its first sound |
| `nhdistimpact.ogg` | A distorted impact: a blow to try in place of the torn one (`&hit=`) | GDC 2016 | MatiasMacSD - MENTAL STRAIN | Impact_Distortion_010.wav | 2.4 s from its first sound |
| `nhdistboom.ogg` | A distorted boom: a blow to try in place of the torn one (`&hit=`) | GDC 2016 | Bottle Rocket Fx - Impact Collection | Impact_Boom_Distorted_02.wav | 2.4 s from its first sound |
| `nhscrewdriver.ogg` | A stab with a screwdriver: a blow to try in place of the torn one (`&hit=`) | GDC 2020 | DsoundE - House of Horrors - Complete Pack | Body flesh stabbed with a screwdriver.wav | 2.4 s from its first sound |
| `nbburn.ogg` | A force field's hum, deep: the burn of his beam | GDC 2017 | SoundMorph - ENERGY | Energy - force_field_5_loop.wav | its first 9.5 s |
| `scare1.ogg` | A monster's attack cry: his scream in the dark | GDC 2017 | MatiasMacSD - CREATURES ZONE | Creature_Monster_Attack_09.wav | the scream, levelled |
| `scare2.ogg` | A monster's roar: a scream to try in its place (`&scream=`) | GDC 2016 | SoundBits -  Screams & Shouts 2 - Monsters | Monster_Roar_Growl_164.wav | the scream, levelled |
| `scare3.ogg` | A monster's death cry: a scream to try in its place (`&scream=`) | GDC 2016 | SoundBits -  Screams & Shouts 2 - Monsters | Monster_Pain_Death_121.wav | the scream, levelled |
| `scare4.ogg` | A monster's cry: a scream to try in its place (`&scream=`) | GDC 2015 | Membrans - Monster Pack 01 | Monster 20.wav | the scream, levelled |
| `scare5.ogg` | A woman's scream: a scream to try in its place (`&scream=`) | GDC 2016 | SoundBits -  Screams & Shouts 2 - Humans | Female_Scream_005.wav | the scream, levelled |
| `scare6.ogg` | A monster's rage: a scream to try in its place (`&scream=`) | GDC 2015 | Coll Anderson - Monster Zombie Vocal | EFX SD Rage Monster 13 B.wav | the scream, levelled |
| `scare7.ogg` | A monster's cry of pain: a scream to try in its place (`&scream=`) | GDC 2017 | MatiasMacSD - CREATURES ZONE | Creature_Monster_Pain_01.wav | the scream, levelled |
| `scare8.ogg` | A troll's cry of pain: a scream to try in its place (`&scream=`) | GDC 2017 | Gamemaster Audio - Troll Monster Vocalizations | troll_monster_hurt_pain_01.wav | the scream, levelled |
