// The night wizard, as a boss (?sandbox&boss=night): the second of the boss fights, in the frame of the first
// (main.js: the boss's life across the foot of the view, your nine spells, the three levels, falling and winning).
//
// He is your size, and the night is his. He does not walk: he hangs a little over the ground and drifts round you,
// and what he does he does from there, one thing at a time, each with something to see before it and a moment after
// it in which he is yours:
//
//   - dark flicks: a hand of small unlit things, thrown one after another;
//   - black lightning: marks on the ground that follow you a little, hold, and are struck. A Spear of yours planted
//     near draws it off, as a rod does: and if he is by it, it is his;
//   - the crescent: a blade of the night that runs over the ground at you, as wide as a road. It is jumped;
//   - the reaping: he is gone, a sign burns on the ground beside you, he comes out of it and cuts all round himself.
//     It is what he does to whoever stands far off, or stands gathering;
//   - the moon: made over his staff, raised, grown, and thrown. Your sun raised against it is an eclipse: for a
//     breath the day is gone and a ring of fire stands in the sky, and whoever had gathered the less is thrown down;
//   - the collapse: a hole in the day opened over you, that draws you in while he holds it. Your Explosion gathered
//     by it is swallowed, and chokes it;
//   - moonfall, once, as his last third begins: he goes up, and the moon comes down out of the sky on the meadow.
//     It can be run from. Or your sun can be thrown at it: the great eclipse, and it is he who falls.
//
// What he gathers can be broken, as what you gather can: take enough from him while he holds it and it is lost, and
// he is thrown down for a while. His life is one, in three parts: dusk, night (from two thirds), midnight (from one).
// With each he is quicker, does more at once, and strings more of it together.
import * as THREE from 'three';
import { makeSun } from './zenith.js';
import { SUN } from './air.js';
import { makeMoons } from './moon.js';
import { nightPaint, nightPaintLater, makeBolt } from './night.js';
import { createStrokes } from './stroke.js';
import { createCleave } from './cleave.js';
import { createGreatShield } from './great-shield.js';
import { createChains } from './chains.js';
import { createTorrent } from './torrent.js';
import { createComets } from './comet.js';
import { createRake } from './rake.js';
import { createClawTrail } from './claw-trail.js';
import { chain as chainOn } from './chain.js'; // (as `chainOn`: `chain`, below, is the star figures' links)

/** Everything of his that is a number. (All first guesses: the balance is to be played.) */
export const NIGHT_BOSS = {
  id: 'night', name: 'Erebus', kicker: 'The Night That Follows', kept: 'small-magic.boss.night',
  // (how the fight's frame shows him: his life's colours, his jewel, what is said as he is ended, how his blows are written on you)
  look: { bar: '--hi: #ffb09a; --core: #f2362a; --mid: #b3121a; --deep: #5c060c; --dark: #1c0103; --hot: #ff7a5c;', gem: '#d81f1a', ended: 'Dawn', hurt: 'taken', parts: [0.66, 0.33, 0.08] },
  // his life; how much taller than you he is; how far from where you begin he comes down (m)
  health: 2200, tall: 1.5, far: 24,
  // (blendi, 2026-12-08: "the fight feels very fast now". His life was 900. `hits`: all his blows take so much of what is
  // listed for them. `gate`: in his last part his life does not go under so much of it until the black sun's ray has been.
  // And his second part does not end until his black hole has been.)
  hits: 0.67, gate: 0.12,
  // he grows: how many times his first size he is in each part of his life (so that there is more of him to hit, and more of him to fear); how fast he comes to it (1/s)
  grows: [1, 2.4, 4.2], grew: 0.9, wrong0: 0.4,
  // the scare: first after so long (s), then every so long; what it takes; how fast you must be going to be out of it (a dash); its instants: black by, his eyes at, he lunges at, gone at, the night back at
  scare: { first: 9, every: [20, 32], damage: 26, dash: 10.5, heat: [0.3, 0.14, 0.9], lasts: [0.42, 0.8] },   // heat: the first one's; more with each one; more by the end of his life (it is never over 1). lasts: at none and at all of it (s)
  // what your spells take from him: a Constellation's shot and its great one, a Vermilion, a Cleave and each of the
  // Shrine's, the Explosion (middle, edge, how wide), the sun (least, more by how far gathered, most), the Gaze (its
  // opening, each beat) and how much it slows him, the Spear's sky (small to great), his own lightning drawn to your
  // Spear, and how much of it all while the moon is falling
  take: { shot: 2, great: 40, dragon: 9 /* (a bite of one of Earth's dragons) */, vermilion: 4, cleave: 20, shrine: 14, blast: [90, 30, 14], sun: [70, 14, 220], gaze: [8, 14], gazeSlows: 0.4, spear: [16, 60], rod: 140, inFall: 0.5 },
  // what must be taken from him while he gathers for it to be broken, and how long he is down for (s)
  breaks: 90, broken: 2.2,
  // between two things of his (s); after one (s); how likely another follows at once, whole to nearly ended; after such a string (s)
  named: false,   // (whether what he does is named on the screen as he does it)
  every: 0.7, rests: 0.7, string: [0.55, 0.95], strung: 1.3,
  // what follows what when he goes straight on, in each part: the flicks that keep you moving, then the lightning
  // laid where you run; the lightning, then the blade across it; the blade you jump, then (at midnight) his sign where you land
  // (blendi 2026-12-09: his comets were only ever thrown at dusk and his Cleave hardly cut at midnight, so in a fight won in 100 s, "much more typical", they were
  // barely seen: "We should put it in every part but not make it too frequent". Where a part has several, they are taken in turn: after a hunt in the night comets,
  // then the lightning; at midnight comets, his Cleave, then two more hunts (a midnight won fast has only a hunt or two in it). It was hunt: ['flick', 'bolt', 'hunt'])
  follows: { flick: ['hunt', 'hunt', 'wave'], bolt: ['hunt', 'wave', 'hunt'], wave: ['hunt', 'flick', 'reap'], dive: ['flick', 'bolt', 'wave'], hunt: ['flick', ['flick', 'bolt'], ['flick', 'reap', 'hunt', 'hunt']] },
  // how much quicker he is, whole to nearly ended; his three parts end at so much of his life
  tempo: [1, 1.5], parts: [0.66, 0.33],
  // how far off he likes to be (m), in each part; and between two of his great things (s), whole to nearly ended
  range: [16, 14, 12], great: [7, 3],
  // he flies: how fast he goes round you between darts (m/s: you run at 6.6), in each part; how long between two
  // darts (s, least and most), in each part; how long a dart takes (s); how high he flies (m, least and most)
  fly: { speed: [5.5, 7.5, 9], every: [[1.6, 2.8], [1.1, 2.0], [0.8, 1.5]], dash: 0.26, high: [1.6, 5.2] },
  // his swoop: he goes up, a lane is laid through you, and he comes down it and through you. How long the lane
  // stands (s), how high he goes first (m), how fast he comes (m/s), how wide he cuts (m), what it takes, how far
  // he throws you, how far past you he goes (m), how often
  // the hunt (blendi, 2026-12-08: a beast). By part of his life where three are given. He drops and roars for `roars`
  // seconds (the roar's own moment at `drop`; whoever is within `push.near` metres of him, times his size, is thrown
  // back at `push.throw` m/s), then runs you down on all fours at `speed` m/s, turning no faster than `turns` rad/s (so a
  // dash across him loses him), for `long` seconds at most. Within `leapAt` metres he leaps: `leap.tell` seconds
  // gathered, `leap.air` in the air, `leap.high` metres up, landing where you are going (`leap.lead` seconds ahead of
  // you); within `leap.wide` of where he lands you are struck for `leap.damage` and thrown at `leap.throw`, and out to
  // `leap.shove` times that you are shoved. Or he runs on to `swipeAt` and swipes: `swipe.tell` drawn back, `swipe.swings`
  // through; his arm grows by `swipe.stretch` of itself and has whoever is within `swipe.reach` and `swipe.half` radians
  // of his front. After either he is yours for `rests` seconds. Not again for `every`.
  hunt: { every: [5, 4.2, 3.4], roars: 0.8, calls: 0.55, drop: 0.3, roar: [0.9, 2.3], push: { near: 7, throw: 8 }, speed: [30, 34, 38], gait: [3, 2.5, 2.1], turns: [3.6, 3.3, 3.0], long: 3,
    leapAt: [11, 13, 16], leap: { tell: 0.34, air: 0.46, pitch: 0.8, rears: 0.45, high: [2.6, 4, 6], lead: 0.2, wide: [3, 4.4, 6.2], shove: 2.4, damage: 28, throw: 15, rests: 0.8 },
    // (his run may go through you first: `pass.odds` of the time, `pass.n` times by part of his life. Each is a swipe as he goes by,
    // `pass.damage` and a throw of `pass.throw`; he holds his line for `pass.through` seconds past you, then turns back `pass.wheel` times as fast as he turns in a run.
    // And his swipe, when it has you: `up.damage`, and you are thrown up at `up.launch` m/s. He is over you in `up.rise` seconds, his arms up for `up.holds`,
    // and brings them down (he is `up.off` metres before you at least, his chest `up.over` over your feet): if you are still within `up.near` metres of where he has you, `up.smash` more and you go down at `up.down` m/s. Then he is yours for `up.rests`.)
    // (and his last run in may be a feint, `feint.odds` of the time when it ends in a swipe: `feint.at` times his swipe's distance short of you he cuts round you through `feint.sweep` radians, and comes in from there)
    feint: { odds: 0.5, at: 2.2, sweep: 1.9 },
    // (you, more than `air.over` metres off the ground: he gathers for `air.tell` seconds and is at you in `air.dash`; a blow of `air.hit` that holds you up
    // (`air.pop` m/s), through you to your other side in `air.cross` and a second, then over you and down as his swipe ends (`up`). Each has you only
    // if you are still within `air.near` metres of where he comes to; if one has not, he falls and is yours. Not again for `air.every`.)
    air: { over: 3, every: 2.5, tell: 0.14, dash: 0.22, cross: 0.16, off: 1.6, hit: 8, pop: 7, near: [3, 4, 5.5] },
    pass: { odds: 0.7, n: [1, 2, 2], damage: 12, throw: 7, through: 0.34, wheel: 2.2 },
    up: { damage: 10, launch: [20, 22, 24], rise: 0.26, holds: 0.1, off: 1.6, over: 2.8, near: [2.6, 3.6, 5], smash: 20, down: 42, rests: 1.0, floors: 0.6 },
    swipeAt: [4.4, 6.4, 9.5], swipe: { tell: 0.36, swings: 0.16, stretch: 1.5, reach: [6.5, 9.5, 14], half: 1.2, lunge: [2, 3, 4.5], damage: 22, throw: 13, rests: 0.7 } },
  dive: { tell: 0.55, high: 5.5, speed: 46, wide: 2.4, damage: 26, throw: 12, past: 10, every: 5 },
  // how far the day is gone, in each part
  sky: [0.84, 0.92, 0.99],
  // how big the moon stands in the sky, in each part: it comes nearer all night, before it comes down
  looms: [1, 1.4, 1.85],
  // his small moons: a Vermilion of yours that bursts on him breaks one of them for every so many shots, and it is
  // so long before it is back (s); with fewer of them he has fewer flicks to throw (never less than so much of them)
  lets: { shots: 2, back: 14, least: 0.4 },
  // his face (his and his shade's): where its middle is on his head, in the lengths of his head (up from the neck,
  // forward), and how large it is drawn
  face: { up: 0.34, fwd: 0, size: 1.2 },
  // (his painted face: a card before his head. How wide, in his own heights; how high his eyes sit above the joint of
  // his head and how far before it, the same; how much it turns to you rather than with his head, and how much it
  // stands upright rather than tilting with his head; its light; how much larger at his greatest)
  // (and: how much larger in fury; how many drawings a second; how long between blinks; how fast they come on, per second)
  // (how much of the swelling of his body he has at his greatest, 1: all; how far his flesh stands out in lumps, in his
  // heights; and how tall the strands that stand up from his head, against what is listed)
  mass: 0.5, lumps: 0.03, mane: [0.4, 1.3],
  // (how far his growth carries each of his limbs, at his greatest: the long arm's upper length, its forearm's length, how much thicker that forearm, its hand, its claws; how far his head is set off his neck, and his chest up his back; his legs' thickness and their two lengths)
  // his coming (blendi, 2026-12-08). The day's own moon, pale and `small` of its night size, stands ahead of where you
  // begin (`side` degrees to the right of it), `low` degrees up. From `bleeds[0]` to `bleeds[1]` seconds it runs red where
  // it stands; over `swells` it grows there to `looms` times its night size and the day goes down to `dusk` (0 day, 1 his
  // night); his eyes are open on it from `eyes[0]` to `eyes[1]` (`eyeWide` of its width, `eyeUp` of it above its middle).
  // His shadow creeps from `off` metres on the moon's side of you to your feet over `shadow`, following you at `creeps`
  // m/s, never shorter than `least`, its head lying `past` metres beyond you; over `stands` it runs back to its foot and stands up as him, at his greatest size,
  // and the rest of the day goes; from `folds[0]` to `folds[1]` he comes down to his first size, and over the `climbs`
  // seconds after that the moon climbs onto the sun, where it stays for the fight.
  arrive: { low: 22, side: 5, small: 0.5, bleeds: [0.4, 2.8], swells: [2.2, 4.6], looms: 1.8, dusk: 0.7, eyes: [4.6, 7.0], eyeWide: 1.7, eyeUp: 0.2, eyeGain: 1.5, shadow: [5.0, 7.0], off: 16, creeps: 9, least: 7, past: 2.5, stands: [7.4, 9.0], folds: [10.0, 10.45], climbs: 4 },
  limbs: { arm: 0.3, fore: 0.12, thick: 0.15, hand: 0.35, claws: 0.4, neck: 0.8, back: 0.25, legs: [0.12, 0.15, 0.22] },
  mask: { wide: 0.17, eyes: 0.045, fwd: 0.05, toYou: 0.5, upright: 0.45, gain: 1, grows: 0.2, fury: 1, redraws: 9, blinks: [4, 9], opens: 2.6 },
  // how much of a spell's light lies along your own edges while his night stands (0: none)
  youLit: 0.16,
  // his shade: from the night on a great shadow of him stands up behind him and does as he does (so what he is about
  // to do is read from across the meadow). How many times his height it is in each part (0: not there); how far
  // behind him it stands, in its own heights; how long it takes to stand up (s); how slowly it comes after him (1/s)
  // (and your sun burns it away: it is gone while your sun is up, and for so long after, s)
  shade: { tall: [0, 6.5, 9.5], behind: 0.34, rise: 2.6, after: 1.4, sunk: 0.1, burnt: 9,
    // (its eyes, in the length of his head: how far up it, how far forward, how far to each side, and how large)
    eye: [0.42, 0.42, 0.17, 0.55] },
  // the shade does as he does, a beat after him: in which parts it throws a blade of its own after his (wider, from
  // where it stands), and brings down one great lightning after his; how long after (s, in which its edge flares)
  // what follows him: at so little of his life left he burns away, and his shade fights on alone for that last of it
  // (0: he simply ends). It is harmed through the ember he leaves, where he hung; your sun, risen, ends it at once.
  // How often it does something (s); how much taller it stands; when it is said what to do (s)
  // (no one blow on the ember takes more than `blow` of his life: it is three blows at the least; the shade is torn
  // for `torn` s at each, and does nothing new in that time)
  // the false death: at nothing left he falls (over `falls` s) and lies as if dead for `lies` s in all, the world
  // quiet; he is up in `up` s with `last.at` of his life again, and then only hunts: `speed` times as fast, down
  // after a blow for `rests` of what he was, `between` s from one hunt to the next. When that is gone he comes to
  // your face in `rush` s, `near` metres (times his size) before your eyes, is there for `face` s, and is gone
  dead: { lies: 3, falls: 1.3, up: 0.7, speed: 1.2, rests: 0.35, between: 0.12, rush: 0.4,
    // (at your face: how near he is (metres, times his size); how long the dark takes to fill in, from when he starts for you (s); how long after he is there before his eyes begin to open; how long they take to open; how long they are open; how long they take to shut, on his scream; how long it stays black after)
    near: 0.62, fill: 1.5, shut: 1.2, opens: 0.9, open: 1.8, closes: 0.15, black: 1.0,
    // (the dark that fills in: its colour, and how much of what was there is kept)
    red: [0.6, 0.025, 0.02, 0.03] },
  last: { at: 0.08, every: 3.3, grow: 1.18, hint: [5, 16], blow: 24, torn: 0.9,
    // its own: lightning that walks from its feet over the meadow at you and on past you. How far apart the strokes
    // (m), how long between them (s), each one's warning (s) and width (m), how far past you it goes, how far from
    // its feet it begins (m)
    walk: { gap: 3.1, each: 0.11, tell: 1.05, wide: 1.5, past: 10, from: 5 } },
  echo: { wave: [0, 1, 1], bolt: [0, 0, 1], after: 0.95, wide: 1.8, tall: 1.3, boltWide: 1.9, boltTell: 1.15 },
  // (blendi 2026-12-09, of the comets: "can we also make it more dangerous, like we did for moonfall": more of them, closer together, faster (they were 7, 10, 13 of them,
  // 0.11 s apart, at 46 m/s), and of three sizes: [share of them, x size, x damage, x speed])
  flick: { tell: 0.35, n: [10, 14, 18], between: 0.085, speed: 54, damage: 7, near: 0.62, every: 2.4, fan: 0.085, sizes: [[0.6, 1, 1, 1], [0.28, 1.45, 1.5, 0.94], [0.12, 2.1, 2.2, 0.85]] },
  bolt: { tell: 0.85, follows: 0.7, wide: 3.8, damage: [36, 14], throw: 9, every: 3.6, rod: 40, n: [3, 5, 7] },
  wave: { cut: [34, 9], span: 0.62, locks: 0.16, thick: 0.3, pace: 2.5, tell: 0.6, wide: 16, bow: 2.6, speed: 34, high: 1.0, damage: 24, throw: 10, every: 3.4, n: [2, 3, 4], gap: 0.5, far: 75 },
  reap: { out: 0.5, tell: 0.45, wide: 6, damage: 30, throw: 13, every: 7, rest: 1.2, n: [0, 1, 2] },
  // (blendi, 2026-12-08: "WAY quicker". It was 0.6 + 0.9 + 2.6/2.0/1.5 s before it left his hand, grown over 3.2 s, thrown at 16 to 60 m/s. It is thrown as big as it was: only sooner.)
  // (your guard, on right click and on the pad's L2. The parry, a tap: for `parry.open` seconds what he does to you with his body or throws
  // small at you is stopped, and if it was his body he is down for `parry.stuns` and `parry.damage` is taken from him; not again for `parry.every`.
  // The great shield, held for `shield.hold`: `shield.layers` dials, each of which takes `shield.holds` of what is listed for his blows, for as long as
  // it is held and `shield.lasts` at most, against whatever comes from within `shield.half` radians of where you look. Let go with a dial standing and
  // something taken, `shield.returns` times what it took goes back at him (`shield.most` at most) if he is before you within `shield.reach` metres, and
  // he is down for `shield.stuns`. Not again for `shield.every` seconds.)
  guard: { parry: { open: 0.28, every: 0.9, stuns: 1.2, damage: 45, tell: 0.4 /* (how long before his body reaches you the glint is on him) */ }, shield: { hold: 0.14, layers: 7, holds: 12, lasts: 7, every: 16, half: 1.4, returns: 1, most: 260, reach: 45, stuns: 0.5, stunsFrom: 4 } },
  // (blendi, 2026-12-09: "im easily doing massive damage to erebus with this": it gave back three times what it took and had him down 1.5 s each time. Once what it
  // took, and he is down `stuns` only if it was raised with `stunsFrom` dials or more. And "16 second cooldown is quite long, during this can I still do like one
  // layer?": its dials come back one at a time, all of them in `every` seconds, and it is raised with as many as are back. Thrown or broken, none are left;
  // let go with nothing taken, it keeps what it had.)
  moon: { form: 0.4, rise: 0.5, holds: [1.3, 1.1, 0.9], full: 1.1, size: [1.0, 2.9], damage: [18, 52], edge: 0.3, wide: [5, 11], throw: 12, every: 16,
    // (blendi, 2026-12-09: "make him throw the moon slower", so that it can be cut: it flew at 40 to 110 m/s and was in the air 0.35 to 1.2 s. The wind-up is as quick as it was.)
    // (and then: "make the flight quicker than this new super slow one, just make the whole windup time + flight slower than what we just had". The wind-up was 0.3 + 0.4 + 0.9/0.7/0.55 s; the slow flight was 14 to 40 m/s, 1.0 to 2.4 s.)
    speed: [26, 70], flies: [0.6, 1.6] },
  eclipse: { waits: 2.6, cross: 0.7, stands: 1.5, size: 2.6, takes: [180, 440], damage: [14, 36], level: 0.12, both: [6, 50], throw: 10, stuns: 3.6 },
  // (blendi, 2026-12-08: "I don't really see his black hole much at all". It is his second part's own: it must have been
  // before that part ends. It opens `off` metres behind you as he sees you, `big` times the size of yours, and he hunts
  // you while it stands. It was held 3.4 to 4.4 s by him standing, drew from 40 m, and burst 16 m wide.)
  // Your black hole (the Singularity, carried against him in the Shrine's place): opened within `from` m of him it has him. He is drawn to it at `draws` m/s as he
  // claws away, and lifted `lifts` m under it; within tears[0] m it takes tears[1] from him every tears[2] s; after `holds` s it shuts on him of itself; as it
  // goes off it takes `burst`, throws him `throw` m/s and he is down `down` s. He roars every `roars` s. It cannot have him again for `again` s.
  // your Chains (chains.js): he is taken if he is within `from` metres and within `aim` of the middle of your look (a cosine). They bite `bites` seconds after the
  // cast and haul him `lifts` metres up in `hauls`; he hangs `holds` seconds in all, and over the last `gives` of them they give one by one. `bite`: what being taken
  // costs him. He roars every `roars`, and they are hauled on every `jerks`. Let go, he cannot be taken again (by them or by your hole) for pull.again seconds.
  bind: { from: 80, aim: 0.8, lifts: 2.3, bites: 0.5, hauls: 0.45, holds: 5, gives: 2.2, bite: 20, roars: 1.7, jerks: 0.7 },
  pull: { from: 34, draws: 17, lifts: 4, tears: [14, 10, 0.5], holds: 3.5 /* (blendi, 2026-12-09: "whole black hole flow done in 6s". Measured from Caught until he is his own again: 6.5 s with 4, 6.0 s with 3.5) */, burst: 80, throw: 14, down: 1.6, roars: 2.2, again: 10 },
  collapse: { holds: [5, 6], from: 55, draws: 16, wide: 22, damage: [70, 26], throw: 16, every: 16, near: 12, tears: [12, 7, 0.5], off: 13, big: 1.6 },
  // moonfall: how long he rises, how long the moon is coming; how wide it lands, what it takes at its middle and
  // edge; what falls ahead of it (how many a second, how wide, what each takes, how long its mark is there); how big
  // the moon is as it lands (m); what the great eclipse takes from him, small sun to great; how long he is down after
  // it; how long he is spent if it lands; how wide and deep the hollow it leaves; and how many pieces of it are left
  // lying in the meadow, and how big (m): they are rock, to be gone round, and his flicks break on them
  // The black sun's ray (midnight, once the moon is down and the black sun is what is left in the sky): how long its
  // thin warning stands on you (s); how long it burns; how fast it comes after you, first to last (m/s: you run at
  // 6.6), and how quickly it can change its way (the higher, the less it can be turned inside); how wide (m); what
  // it takes each time it bites, and how often (s); how often he calls it; how high he hangs while he does
  // Starfall (from the night on): how long before the first star is set (s), between one and the next, how long the
  // whole figure hangs before the first comes down, between one coming down and the next, how long each is in the
  // air; how wide each lands (m) and what it takes, middle and edge; how far apart the figure's stars are on the
  // ground (m to one of the figure's own units) and in the air over him (so much at `near` metres from him, more the
  // further off you are, to `most` times), and how far behind him it hangs (m); how
  // high he hangs; how often
  stars: { first: 0.25, between: 0.06, holds: 0.25, gap: 0.08, falls: 0.4, chase: { n: [6, 10], first: 0.15, between: 0.24, tell: 0.62, falls: 0.4, lead: 0.85, off: 1.2 }, wide: 2.5, damage: [22, 9], throw: 7, spread: [5.2, 5.6], air: 2.4, near: 11, most: 2.3, behind: 5, high: 2.2, every: 13, out: true /* (blendi, 2026-12-09: Starfall and Corona are cut from the fight: "not even sure what is supposed to be different". He no longer chooses them; all of it is still here) */ },
  // his thrown moon cut in two by your Cleave: what it takes from him, how long he is down (s), how fast its halves part (m/s)
  cut: { takes: 60, down: 1.5, parts: 7.5, again: 1.8 /* (how long after the first cut another line still cuts its pieces, s) */ },
  // Corona (midnight, once the black sun stands): its ring flares and burns the whole meadow, but for the round
  // shadow of a small moon he sends up before it. How long from the moon going up to the fire (s); how wide the
  // shadow (m), and how far from you it is laid (m); how big the moon, and how high over its shadow (m); what the
  // fire takes and how far it throws; how often; how high he hangs
  corona: { tell: 3.6, wide: 5, far: [9, 14], moon: 1.5, over: 9, damage: 34, throw: 7, every: 24, high: 5, out: true },
  // (blendi, 2026-12-09: "make the beam last like 7 seconds": it burned 4.5. A parry that throws him down still ends it: "ok keep it".)
  ray: { tell: 0.8, lasts: 7, speed: [10, 14], turns: 2.2, wide: 5, damage: 9, bites: 0.4, every: 15, high: 3.4 },
  fall: { rise: 2.2, falls: 8, wide: 30, damage: [70, 24], throw: 20, rocks: 11, rock: { wide: 3.4, damage: 22, throw: 11, tell: 0.42, onYou: 0.4, lead: 0.8, big: 8.5, sizes: [[0.55, 0.75, 0.7, 1], [0.33, 1.1, 1.1, 1.1], [0.12, 1.8, 1.9, 1.45]] /* (blendi, 2026-12-09: more of them (6 a second before), sooner (0.55 s before), and of three sizes: [how many of them, times as wide, times the damage, times the warning]) */ }, size: 38, takes: [260, 520], stuns: 5, rest: 2,
    // (blendi, 2026-12-08: he is in the moon while it falls, his eyes on it, and is not to be had. He is gone up by `into[0]` s,
    // his eyes open on it from `into[1]` to `into[2]`. Your Cleave through it as it comes cuts it: `cut` taken from him, and he is down for `stuns`.)
    into: [0.6, 0.8, 1.6], cut: 300, hollow: [11, 5], shards: 6, shard: [1.5, 2.9] },
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const R = Math.random, rnd = (a = 1) => (R() - 0.5) * 2 * a, between = (a, b) => a + (b - a) * R();
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
// (his colours: the red of a coal, the red of blood, and black)
const EMBER = [2.3, 0.34, 0.1], BLOOD = [1.7, 0.07, 0.05], DARK = [0.04, 0.008, 0.01], HOT = [2.8, 0.9, 0.4];

export function createNightBoss({ renderer, scene, camera, world, air, fx, walker, other, mine = null, hud, spells, zenith = null, blast = null, hole = null, smite = null, cleave = null, constellation = null, vermilion = null, earth = null, gaze = null, time = null, fire = null, ruin = null, shock = null, heard = null, begun = () => true, levelPace = 1, thrift = () => false, meadow = null }) {
  // (`meadow`: he is called into the sandbox's meadow (erebus-meadow.js), not fought in a load of his own. There he
  // hunts whoever is nearest, a boss as readily as you: `walker` and `f` are then whoever he hunts (`hunt`, below), and
  // `you` is always whoever plays. His blows land through `meadow.strike` (on whoever he hunts) and `meadow.splash` (on
  // everyone else in reach); what your spells do to him comes to him as to anyone in the meadow, and his own answers to
  // them are chained onto the meadow's hooks, not put in their place. Without `meadow` nothing of this is so.)
  const B = NIGHT_BOSS, you = walker; let f = walker.feet; let S = B.tall;
  // ---- drawn once before the fight. A card builds a thing the first time it is really drawn, and holds the frame
  // until it has: so everything of his that goes into the scene is kept here as it is made, and `warm` has it all
  // drawn for a few frames under the cover at loading, seen or not, wherever it lies. (Without it his coming down,
  // and each thing of his at its first showing, was a frame of a quarter of a second or worse.) ----
  // (`warm(n, [k, of])` draws only the k-th of `of` shares of it that frame, the rest kept from the eye for it: all of
  // it in one frame held the page for 1.4 s at loading, the card building some fifty things without a breath. `hid`.)
  const made = [], forced = [], hid = []; let warmN = 0, warmShare = null;
  { const add0 = scene.add; scene.add = function (...o) { made.push(...o); return add0.apply(this, o); }; }
  { const before0 = scene.onBeforeRender, after0 = scene.onAfterRender;
    scene.onBeforeRender = function (...a) { before0.apply(this, a); if (warmN <= 0 || forced.length) return;
      for (const root of made) root.traverse((o) => { const draws = o.isMesh || o.isPoints || o.isLine, none = draws && o.isInstancedMesh && o.count === 0, range = draws && o.geometry?.drawRange.count === 0;
        if (o.visible && (!draws || (!o.frustumCulled && !none && !range))) return;
        forced.push([o, o.visible, o.frustumCulled, none, range]); o.visible = true; if (draws) o.frustumCulled = false; if (none) o.count = 1; if (range) o.geometry.setDrawRange(0, 3); });
      // (a thing may be met twice here, once where it was first put and once in the picture it was moved to: counted
      // once. What draws a picture of its own (his flame, his shadow, himself) is in every share, or what is in its
      // picture would never be drawn in its own)
      if (warmShare && forced.length) { let i = 0; const [k, of] = warmShare, seen = new Set(); for (const root of made) root.traverse((o) => {
        if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || seen.has(o)) return; seen.add(o);
        if (o === flame.quad || o === shadow.mesh || o === sketch?.quad) return;
        if (i++ % of !== k) { hid.push([o, o.layers.mask]); o.layers.mask = 0; } }); } };
    scene.onAfterRender = function (...a) { if (forced.length) warmN--; for (const [o, v, c, none, range] of forced) { o.visible = v; o.frustumCulled = c; if (none) o.count = 0; if (range) o.geometry.setDrawRange(0, 0); } forced.length = 0; for (const [o, m] of hid) o.layers.mask = m; hid.length = 0; after0.apply(this, a); }; }
  // (he himself grows through the fight, and no shade stands behind him then but at his last stand: `&grow=0` on the link is the old way)
  const growOn = !/[?&]grow=0/.test(location.search), size = { k: 1, g: 0 };
  // (while he roars the music is pressed down under him: `roaring`. PACE: `&pace=N` on the page's address: how fast all of his goes, of how fast it was made (for blendi to find it by feel))
  let roarT = 0; const ROARS = { hunt: 1.3, hurt: 0.5, grow: 4.5, mid: 5.5, death: 5 }, PACE_URL = Number(new URLSearchParams(location.search).get('pace')) || 0;
  let PACE = PACE_URL || levelPace /* (the fight's level may slow him: main.js `NIGHT_LEVELS`; `setPace` when the level changes in place) */;
  const cue = (what, o = {}) => { if (what === 'roar') roarT = Math.max(roarT, ROARS[o.kind ?? 'hunt'] ?? 1); return heard?.('night', { what, ...o }); };
  const tmp = V(), tmp2 = V(), tmp3 = V();
  const groundAt = (x, z) => Math.max(world.ground(x, z), world.water ?? -1e9);
  const sprays = (p, colour, n, speed, kind = 3, life = 0.7, size = [0.16, 0.03]) => { for (let i = 0; i < n; i++) fx.spawn({ kind, x: p.x + rnd(0.2), y: p.y + rnd(0.2), z: p.z + rnd(0.2), vx: rnd(speed), vy: rnd(speed) * 0.7 + speed * 0.25, vz: rnd(speed), life: life * (0.6 + 0.8 * R()), size, colour, grav: -1.5, drag: 1.4 }); };
  const ring = (p, colour, n, speed, kind = 3, size = [0.3, 0.05]) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd(0.1); fx.spawn({ kind, x: p.x + Math.cos(a) * 0.6, y: p.y + 0.3 + rnd(0.2), z: p.z + Math.sin(a) * 0.6, vx: Math.cos(a) * speed, vy: 0.6 + R(), vz: Math.sin(a) * speed, life: 0.7 + 0.5 * R(), size, colour, drag: 1.1 }); } };
  const smoke = (p, n, wide, up = 1) => { for (let i = 0; i < n; i++) fx.spawn({ kind: 2, x: p.x + rnd(wide), y: p.y + rnd(wide * 0.5) + 0.3, z: p.z + rnd(wide), vx: rnd(1.5), vy: up * (0.6 + 1.6 * R()), vz: rnd(1.5), life: 1.2 + 1.2 * R(), size: [0.7, 2.2], colour: DARK, drag: 0.9 }); };

  // ---- where he is ----
  // (in the meadow, where he is called from and which way they looked: `come`)
  let s0 = world.start; const home = { x: s0.x + Math.sin(s0.yaw) * B.far, z: s0.z + Math.cos(s0.yaw) * B.far };
  const paleDir = () => { const el = B.arrive.low * Math.PI / 180, az = s0.yaw - B.arrive.side * Math.PI / 180; return [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]; };
  const me = { x: home.x, z: home.z, y: groundAt(home.x, home.z) + 30, yaw: s0.yaw + Math.PI, vx: 0, vz: 0, lift: 30, want: 0.6, side: 1, turn: 3, bob: 0, shown: false, grounded: false };
  const inMeadow = (p, room = 3) => { const hx = p.x - world.home[0], hz = p.z - world.home[1], hd = Math.hypot(hx, hz), most = world.edge - room; if (hd > most) { p.x = world.home[0] + (hx / hd) * most; p.z = world.home[1] + (hz / hd) * most; } return p; };
  const dist = () => Math.hypot(f.x - me.x, f.z - me.z);
  const chest = (out) => out.set(me.x, me.y + 1.15 * S, me.z);
  const tip = (out) => out.set(me.x + Math.sin(me.yaw) * 0.5 * S, me.y + 1.9 * S, me.z + Math.cos(me.yaw) * 0.5 * S);

  // ---- what is going on ----
  let state = 'away', t = 0, atk = null, rest = 0, wait = 0, part = 1, tempo = 1, ended = -1, met = false, entered = false, fallen = false, lastKind = '', chained = 0, great = B.great[0] * 0.6;
  // (his great things that go on by themselves once he has called them: he is at you again while they play)
  const bg = { stars: null, ray: null, corona: null, hole: null };
  // (what each part of his life must have shown before it can end; and how open his eyes are on the moon as it falls)
  const seen = { hole: false, ray: false }, fe = { k: 0 };
  // (you, struck, as it is felt: the world held for a moment, your head knocked the way of the blow, his claws across your eyes, and you on the ground)
  const felt = { stop: 0, jx: 0, jy: 0, jz: 0, low: 0, down: 0, claw: 9, n: 3, ang: 0 };
  // (his false death: where he is in it)
  const fd = { on: false, stage: '', t: 0, gone: false, from: new THREE.Vector3(), off: new THREE.Vector3(), d: new THREE.Vector3(), cyc: 0 }, frenzy = () => fd.stage === 'frenzy';
  // (how far into him the fight has come, for the game's numbers: his three sizes; fallen, as if dead; and his last
  // stand, up again in his frenzy)
  const STAGES = ['', 'size_1', 'size_2', 'size_3', 'fallen', 'last_stand'];
  let stageTop = 1;
  let shake = 0, zoom = 0, white = 0, dark = 0, inkN = 0, inkT = 0, struck = 0, kick = 0, circle = 0, reach = false, weight = 0, pressed = 0, awayT = 0, nearT = 0, farT = 0, gatherT = 0, again = null, active = true, spentKind = '', turning = false;
  const fly = { dart: 2, t: 0, vx: 0, vz: 0, h: 2.4 };
  // (the beast in him: which recorded move of a beast his whole body is in, and how far into it [name, seconds]; none: he is driven as a wizard is)
  const beast = { clip: null, was: false, dbg: null, arm: 0, pitch: 0, tilt: 0 };
  // (his coming: `&enter=old` on the link is the one before, down the moon's shaft)
  const arr = { old: /[?&]enter=old/.test(location.search), on: false, set: false, pale: 0, bleed: 0, move: 0, swell: 0, climb: 0, from: V(0, 0.3, -1).normalize(), eyes: 0, grow: 0, drain: 0, written: 1, giant: 0, stood: false, folded: false, P: V(), dir: V(0, 0, 1), side: V(1, 0, 0), len: 10, hx: 0, hz: 0, tick: -1, col: 0, bx: 0, by: 0 };
  const W = { hunt: 1.5, swipeNear: 0, rise: 0, dive: 3, flick: 1.2, bolt: 2.4, wave: 3.4, reap: 5, moon: 5, collapse: 8, blink: 0, ray: 5, stars: 4, corona: 9 };
  const sky = { k: 0, slide: 0, fire: 0, grow: 1, moonless: false, hollow: 0, black: false, ray: 0, flare: 0, starred: false, pin: null, dir: V().copy(SUN) };
  const told = { text: '', t: 0 };
  // (blendi, 2026-12-09: "why am i still seeing so many stages in the words": only the two turns of the night (Nightfall, Midnight) and the two things you are told to do
  // are written now. What he does is no longer named: with `named` in NIGHT_BOSS they all are again.)
  const UNNAMED = new Set(['Black Sun', 'Collapse', 'Corona', 'Eclipse', 'Moonfall', 'Starfall', 'What Follows']);
  const say = (text, secs = 2.4) => { if (!B.named && UNNAMED.has(text)) return; told.text = text; told.t = secs; };
  const word = (text, at) => hud.hud?.word?.(text, at);

  // ---- your guard: the parry, and the great shield ----
  const shield = createGreatShield({ scene, camera });
  const glowL = { x: 0, y: -999, z: 0, r: 9, c: [2.2, 0.95, 0.22], power: 0 }; if (spells && !meadow) spells.glow = glowL;
  // (his moon, cut by you, bleeds (blendi, 2026-12-09, of my "It opens and bleeds. The inside of the moon is a glowing red heart, not grey rock. Red light pours out of the cut
  // faces and floods the meadow.": "Even just along this, doesn't need to be complex"). `&bleed=0` on the link: as it was; `&bleed=N`: so much of it)
  const BLEED = Number(new URLSearchParams(location.search).get('bleed') ?? 1) || 0, bleedL = { x: 0, y: 0, z: 0, r: 60, c: [2.4, 0.07, 0.03], power: 0, beat: 0 }, GOLD_L = glowL.c;
  shield.onLayer = (i) => { cue('shieldLayer', { i, n: gd.with || B.guard.shield.layers }); rumble(50, 0.08 + 0.03 * i, 0.2 + 0.05 * i); };
  const PARRIES = new Set(['swipe', 'leap', 'smash', 'dive', 'wave', 'flick', 'reap']), BODY = new Set(['swipe', 'leap', 'smash', 'dive']), PALE = [3.0, 2.2, 1.0];
  const gd = { mouse: false, test: false, was: false, held: 0, win: 0, cd: 0, wait: 0, up: false, upT: 0, n: 0, dmg: 0, took: 0, keep: null, down: 0, says: '', back: null, have: B.guard.shield.layers, frac: 0, with: 0 };
  const padOn = !new URLSearchParams(location.search).has('nopad');
  addEventListener('mousedown', (e) => { if (e.button === 2) gd.mouse = true; }); addEventListener('mouseup', (e) => { if (e.button === 2) gd.mouse = false; }); addEventListener('blur', () => { gd.mouse = false; });
  // (whether the great shield can be raised: a small dial at the foot of the page, filling as it comes back)
  const readyEl = (() => { if (typeof document === 'undefined') return null; const el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;bottom:8.5%;width:30px;height:30px;margin-left:-15px;border-radius:50%;pointer-events:none;z-index:3;display:none;-webkit-mask:radial-gradient(circle,transparent 9px,#000 10px);mask:radial-gradient(circle,transparent 9px,#000 10px)';
    document.body.appendChild(el); return el; })();
  const rumble = (ms, strong, weak) => { try { [...(navigator.getGamepads?.() ?? [])].find((g) => g && g.connected)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch {} };
  // The moment to parry: a gold glint on him `parry.tell` seconds before his body reaches you, and, until you have parried him once, the word for it under it.
  const tellU = { uT: { value: 0 } };
  const tellMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: tellU, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; varying vec2 vU;
      void main() { float k = clamp(uT, 0.0, 1.0), a = 0.7854 * (1.0 - smoothstep(0.0, 0.35, k)), c = cos(a), s = sin(a); vec2 p = vec2(c * vU.x - s * vU.y, s * vU.x + c * vU.y); float r = length(p);
        float thin = mix(0.02, 0.004, smoothstep(0.3, 1.0, k)), star = thin / (abs(p.x * p.y) + thin) * (1.0 - smoothstep(0.15, 1.0, r)), core = exp(-r * r * 30.0) * 1.6;
        float q = (r - 0.75 * smoothstep(0.0, 0.6, k)) / 0.05, ring = exp(-q * q) * 0.5 * (1.0 - k), fade = 1.0 - smoothstep(0.55, 1.0, k);
        gl_FragColor = vec4(vec3(4.6, 3.6, 1.9) * (star + core + ring) * fade, 1.0); }` }));
  tellMesh.frustumCulled = false; tellMesh.renderOrder = 70; tellMesh.visible = false; scene.add(tellMesh);
  const tellEl = (() => { if (typeof document === 'undefined') return null; const el = document.createElement('div');
    el.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;z-index:3;display:none;white-space:nowrap;transform:translate(-50%,0);font:600 clamp(22px,4vh,44px)/1 'Palatino Linotype','Book Antiqua',Palatino,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#ffe2a0;text-shadow:0 2px 8px rgba(6,4,16,.9),0 0 18px rgba(255,170,60,.55)";
    el.innerHTML = '<svg class="m" viewBox="0 0 14 20" style="height:1.05em;vertical-align:-0.18em;margin-right:.45em"><rect x="1" y="1" width="12" height="18" rx="6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M7 1.2h.4a5.6 5.6 0 0 1 5.6 5.6v1.7H7z" fill="currentColor"/><path d="M7 1v7.5M1 8.5h12" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>'
      + '<span class="p" style="display:none;border:.09em solid currentColor;border-radius:.3em;padding:.08em .32em;margin-right:.45em;font-size:.72em;letter-spacing:.04em;vertical-align:.1em">L2</span><span>Parry</span>';
    document.body.appendChild(el); return el; })();
  const tell = { t: -1 };
  function parryTell() { if (meadow || !(hud.you > 0) || walker !== you) return; tell.t = 0; cue('parryTell', {}); }
  function tellRuns(dt) {
    if (tell.t < 0) { if (tellMesh.visible) tellMesh.visible = false; return; }
    tell.t += dt; const k = tell.t / 0.24; chest(tmp3);
    if (k < 1) { tellMesh.visible = true; tellMesh.position.copy(tmp3); tellMesh.quaternion.copy(camera.quaternion); tellMesh.scale.setScalar(Math.max(2.4, camera.position.distanceTo(tmp3) * 0.2) * (0.5 + 0.5 * Math.min(1, k * 5))); tellU.uT.value = k; }
    else tellMesh.visible = false;
    if (tellEl) { const on = !gd.parried && tell.t < 0.9;
      if (on) { tmp3.project(camera); const behind = tmp3.z > 1, x = behind ? 0.5 : clamp(tmp3.x * 0.5 + 0.5, 0.12, 0.88), y = behind ? 0.7 : clamp(-tmp3.y * 0.5 + 0.5 + 0.09, 0.14, 0.8);
        const pad = padOn && [...(navigator.getGamepads?.() ?? [])].some((g) => g && g.connected); tellEl.querySelector('.m').style.display = pad ? 'none' : ''; tellEl.querySelector('.p').style.display = pad ? '' : 'none';
        tellEl.style.display = 'block'; tellEl.style.left = (x * 100).toFixed(2) + '%'; tellEl.style.top = (y * 100).toFixed(2) + '%'; tellEl.style.opacity = Math.min(1, tell.t / 0.05, (0.9 - tell.t) / 0.25).toFixed(2); }
      else tellEl.style.display = 'none'; }
    if (tell.t >= 0.9) tell.t = -1;
  }
  /** Where before the eye something on the ground is, as the shield has it (-1 to 1 across it). */
  function across(x, z) { camera.getWorldDirection(feltV); const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz), l = Math.hypot(feltV.x, feltV.z) || 1; return d < 0.01 ? [0, 1] : [clamp((dx * -feltV.z + dz * feltV.x) / (d * l), -0.75, 0.75), d < 2.5 ? 1 : (dx * feltV.x + dz * feltV.z) / (d * l)]; }
  function sparksBefore(n, far = 1.6) { tmp3.set(f.x, f.y + 1.3, f.z).addScaledVector(shield.facing, far + 0.6); sprays(tmp3, PALE, n, 7, 1, 0.45, [0.05, 0.014]); }
  function parried(by, x, z) {
    const P = B.guard.parry, [hx] = across(x, z);
    gd.parried = true; shield.parried(hx * 0.5, 0); felt.stop = Math.max(felt.stop, 0.13); inkN = Math.max(inkN, 3); white = Math.max(white, 0.22); shake = Math.max(shake, 0.9); zoom = Math.max(zoom, 2.2);
    sparksBefore(34, 1.1); cue('parry', { body: BODY.has(by) }); rumble(140, 0.9, 0.6); word('Parried', tmp.set(f.x, f.y + 2.2, f.z));
    if (BODY.has(by)) { gd.down = P.stuns; gd.says = ''; harm(P.damage, 'cleave', chest(tmp3)); }
  }
  /** What of a blow of his is left to reach you (0: your guard has stopped all of it). */
  function guardTakes(amount, x, z, by) {
    if (gd.win > 0 && PARRIES.has(by)) { gd.win = 0; gd.cd = 0.3; parried(by, x, z); return 0; }
    if (!gd.up || gd.n <= 0 || by === 'scare') return amount;
    const G = B.guard.shield, [hx, cosA] = across(x, z);
    if (cosA < Math.cos(G.half)) return amount;
    const hy = by === 'moon' || by === 'moonfall' || by === 'star' || by === 'rock' || by === 'bolt' ? 0.45 : rnd(0.3), room = gd.n * G.holds - gd.dmg;
    gd.took += Math.min(amount, room);
    if (amount >= room) {   // (more than is left of it: it is gone, and the rest reaches you)
      shield.take(gd.n, hx, hy); gd.n = 0; gd.dmg = 0; gd.up = false; gd.have = 0; shield.lower(false);
      felt.stop = Math.max(felt.stop, 0.1); inkN = Math.max(inkN, 3); shake = Math.max(shake, 1.2); white = Math.max(white, 0.18); sparksBefore(60, 3.4); cue('shieldBreak', { n: 7, last: true }); rumble(260, 1, 0.8);
      word('Shattered', tmp.set(f.x, f.y + 2.2, f.z)); return amount - room;
    }
    gd.dmg += amount; let gone = 0; while (gd.dmg >= G.holds) { gd.dmg -= G.holds; gone++; }
    if (gone) { shield.take(gone, hx, hy); gd.n -= gone; felt.stop = Math.max(felt.stop, 0.04 + 0.025 * Math.min(3, gone)); if (gone >= 2 || !(gd.inkCd > 0)) { inkN = Math.max(inkN, 2); gd.inkCd = 0.5; } shake = Math.max(shake, 0.45 + 0.2 * gone); sparksBefore(14 + 12 * gone, 0.2 + 0.5 * gd.n); cue('shieldBreak', { n: gone }); rumble(90 + 50 * gone, 0.5 + 0.12 * gone, 0.5); }
    else { shake = Math.max(shake, 0.25); cue('shieldHit', {}); rumble(60, 0.25, 0.3); }
    shield.strain(gd.dmg / G.holds, hx, hy);
    return 0;
  }
  function shieldDown() {
    const G = B.guard.shield; gd.up = false;
    const thrown = gd.took > 0 && gd.n > 0; shield.lower(thrown); gd.have = thrown ? 0 : gd.n + gd.frac;
    if (!thrown) { cue('shieldOut', {}); return; }
    cue('shieldBack', { n: gd.n }); kickBack(); rumble(200, 0.8, 0.7);
    const d = dist(), [, cosA] = across(me.x, me.z);
    if (d < G.reach && cosA > 0.8 && hittable()) gd.back = { t: 0.16 + d / 110, amount: Math.min(G.most, Math.round(gd.took * G.returns)), stuns: gd.with >= G.stunsFrom ? G.stuns : 0 };
  }
  function kickBack() { shake = Math.max(shake, 0.8); zoom = Math.max(zoom, 1.6); }
  function guardRuns(dt, guardHeld = null) {
    const G = B.guard, can = entered && ended < 0 && hud.you > 0 && state !== 'away' && state !== 'enter';
    const pad = padOn ? [...(navigator.getGamepads?.() ?? [])].find((g) => g && g.connected) : null;
    // (the page says whether the guard is held: right button, L2 or the touch shield, Cleave's cancel already taken out. Alone, it reads them here)
    const held = guardHeld !== null ? can && (Boolean(guardHeld) || gd.test) : can && ((gd.mouse && Boolean(document.pointerLockElement)) || (pad?.buttons[6]?.value ?? 0) > 0.4 || gd.test);
    tellRuns(dt); gd.cd = Math.max(0, gd.cd - dt); gd.win = Math.max(0, gd.win - dt);
    // (its dials come back one at a time while it is down; `wait` is how long until all of them are)
    if (!gd.up) gd.have = Math.min(G.shield.layers, gd.have + dt * G.shield.layers / G.shield.every);
    gd.wait = gd.up ? 0 : (G.shield.layers - gd.have) * G.shield.every / G.shield.layers;
    if (held && !gd.was && gd.cd <= 0) { gd.win = G.parry.open; gd.cd = G.parry.every; shield.parry(); cue('parryTry', {}); }
    gd.held = held ? gd.held + dt : 0;
    if (!gd.up && gd.held >= G.shield.hold && gd.have >= 1) { gd.up = true; gd.upT = 0; gd.took = 0; gd.dmg = 0; gd.n = Math.floor(gd.have + 1e-6); gd.with = gd.n; gd.frac = Math.max(0, gd.have - gd.n); shield.raise(gd.n); cue('shieldUp', {}); rumble(120, 0.3, 0.5); }
    if (gd.up) { gd.upT += dt; if (!held || gd.upT > G.shield.lasts) shieldDown(); }
    if (gd.back) { gd.back.t -= dt; if (gd.back.t <= 0) { const b = gd.back; gd.back = null; if (hittable()) { chest(tmp3); sprays(tmp3, PALE, 50, 10, 1, 0.5, [0.06, 0.016]); inkN = Math.max(inkN, 3); shake = Math.max(shake, 1.1); white = Math.max(white, 0.15); cue('shieldLands', { p: tmp3 }); harm(b.amount, 'cleave', tmp3); if (b.stuns > 0) { gd.down = Math.max(gd.down, b.stuns); gd.says = 'Returned'; } } } }
    gd.was = held; gd.inkCd = Math.max(0, (gd.inkCd ?? 0) - dt); shield.update(dt, f, mine?.held?.heart ? mine.held.heart(tmp3) : null, groundAt(f.x, f.z));
    // (its light on the world: gold on the grass, the ground and the wizard; the grass about it leans away from it, and is thrown flat as it is struck)
    { const sg = shield.glow, fc = shield.facing, ps = air?.uniforms?.uPush?.value?.[0]; glowL.power = sg; glowL.x = f.x + fc.x * 1.4; glowL.y = f.y + 1.0; glowL.z = f.z + fc.z * 1.4; glowL.r = 9; glowL.c = GOLD_L;
      /* (the light of his cut moon on the meadow, when it is the more of the two) */ if (bleedL.power > glowL.power) { glowL.power = bleedL.power; glowL.x = bleedL.x; glowL.y = bleedL.y; glowL.z = bleedL.z; glowL.r = bleedL.r; glowL.c = bleedL.c; }
      if (ps) ps.set(f.x + fc.x * 0.5, f.z + fc.z * 0.5, 4.6, sg > 0.01 ? 0.35 * shield.stands + 0.9 * shield.struck : 0); }
    if (readyEl) readyEl.style.display = 'none';
  }
  /** After his frame: what your guard stopped has not moved you, and what it has done to him is done. */
  function guardAfter() {
    if (gd.keep) { walker.vel.x = gd.keep.x; walker.vel.y = gd.keep.y; walker.vel.z = gd.keep.z; walker.grounded = gd.keep.g; dark = Math.min(dark, gd.keep.dark); gd.keep = null; }
    if (gd.down > 0) { const secs = gd.down; gd.down = 0; if (hittable() && !ecl.on && state !== 'fall' && state !== 'turn' && state !== 'enter' && state !== 'down') thrownDown(secs, gd.says); }
  }

  // ---- you, struck ----
  function hurtYou(amount, x, z, throwN, up, by) {
    if (hud.you <= 0 || ended >= 0) return;
    // (in the meadow: on whoever he hunts, through what stands in the meadow (your shield, a dash); felt by you only if it is you, and it lands)
    if (meadow) { const d = Math.hypot(f.x - x, f.z - z) || 1, ux = (f.x - x) / d, uz = (f.z - z) / d; if (meadow.strike(amount * B.hits, ux, uz, throwN, up, by)) { mask.laugh = 1.2; if (walker === you) feelIt(amount, ux, uz, by); } return; }
    { const left = guardTakes(amount, x, z, by); if (left <= 0) { gd.keep = gd.keep ?? { x: walker.vel.x, y: walker.vel.y, z: walker.vel.z, g: walker.grounded, dark }; return; } amount = left; }
    mask.laugh = 1.2;
    const d = Math.hypot(f.x - x, f.z - z) || 1;
    feelIt(amount, (f.x - x) / d, (f.z - z) / d, by);
    hud.hurt(amount * B.hits, { x: f.x, y: f.y + 1.2, z: f.z }, by);
    walker.vel.x += ((f.x - x) / d) * throwN; walker.vel.z += ((f.z - z) / d) * throwN;
    if (up > 0) { walker.vel.y = Math.max(walker.vel.y, up); walker.grounded = false; }
  }
  // (his claws across your eyes: three strokes of his own dry brush, laid over everything: solid down their middle,
  // bristled at their edges and ends, drawn again some nine times a second, and worn away to their bristles as they go)
  const clawTex = new THREE.TextureLoader().load('boss/night/strokes.webp'); clawTex.colorSpace = THREE.NoColorSpace; clawTex.wrapS = clawTex.wrapT = THREE.RepeatWrapping;
  const clawU = { tS: { value: clawTex }, uAng: { value: 0 }, uAspect: { value: 1.6 }, uSeed: { value: 0 }, uN: { value: 3 }, uHot: { value: 0 }, uGone: { value: 0 } };
  const clawQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: clawU,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `uniform sampler2D tS; uniform float uAng, uAspect, uSeed, uN, uHot, uGone; varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0); float c = cos(uAng), s = sin(uAng); vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
        float al = 0.0, core = 0.0;
        for (int i = 0; i < 3; i++) {
          float fi = float(i) - 1.0; if (uN < 2.0 && i != 1) continue;
          float len = 0.66 - 0.09 * abs(fi), x = (q.x - fi * 0.045) / len, y = q.y - fi * 0.105 - 0.06 * (1.0 - x * x) + 0.03;
          // (how wide the stroke is here: nothing at its ends, most toward where the claw leaves)
          float wide = 0.034 * (1.0 - 0.22 * abs(fi)) * pow(max(0.0, 1.0 - x * x), 0.6) * (0.5 + 0.5 * smoothstep(-1.0, 0.6, x)), e = (abs(y) - wide) / 0.024;
          // (the brush's hairs, laid along it: fine ones at its edge, broader ones that skip inside it)
          float fine = texture2D(tS, vec2(y * 1.9 + fi * 0.37 + uSeed, q.x * 0.55 + uSeed * 1.7 + fi * 0.21)).r, broad = texture2D(tS, vec2(y * 0.8 - fi * 0.13 + uSeed * 0.6, q.x * 0.28 - uSeed)).r, h = max(fine, broad * 0.8);
          float a = smoothstep(0.0, 0.22, h * 1.6 - e - uGone * 2.6) * smoothstep(1.32, 1.0, abs(x));
          a *= 0.15 + 0.85 * smoothstep(0.0, 0.1, broad + 0.13 * (-e) - 0.02);
          al = max(al, a); core = max(core, a * smoothstep(0.3, -0.7, e));
        }
        if (al < 0.01) discard;
        vec3 col = mix(vec3(0.035, 0.0, 0.002), mix(vec3(1.9, 0.09, 0.05), vec3(5.6, 5.1, 4.5), uHot), smoothstep(0.1, 0.7, core));
        gl_FragColor = vec4(col, al); }` }));
  clawQuad.frustumCulled = false; clawQuad.renderOrder = 60; clawQuad.visible = false; scene.add(clawQuad);
  const feltV = new THREE.Vector3();
  /** A blow of his, as it is felt (amount: what is listed for it; ux, uz: the way it throws you). */
  function feelIt(amount, ux, uz, by) {
    const w = clamp(amount / 26, 0.2, 1.2), light = amount < 10 || by === 'ray' || by === 'collapse' || by === 'flick';
    // (your head goes the way of the blow)
    feltV.set(1, 0, 0).applyQuaternion(camera.quaternion); const side = ux * feltV.x + uz * feltV.z; camera.getWorldDirection(feltV); const fwd = ux * feltV.x + uz * feltV.z, k = light ? 0.35 : 1;
    if (by === 'smash') { felt.jx -= 0.24; felt.jz += (R() < 0.5 ? -1 : 1) * 0.16; felt.low = 1; felt.down = B.hunt.up.floors; }
    else { felt.jz -= side * 0.11 * w * k; felt.jy -= side * 0.05 * w * k; felt.jx -= fwd * 0.06 * w * k; }
    if (light) return;
    felt.stop = Math.max(felt.stop, 0.05 + 0.08 * Math.min(1, w)); inkN = Math.max(inkN, 2); shake = Math.max(shake, 0.5 + 0.5 * w);
    const cut = by === 'swipe' || by === 'leap' || by === 'smash' || by === 'dive' || by === 'scare' ? 3 : by === 'wave' ? 1 : 0;
    if (cut) { felt.claw = 0; felt.n = cut; felt.ang = by === 'smash' ? 78 + rnd(10) : by === 'wave' ? rnd(6) : (side >= 0 ? 1 : -1) * (18 + 26 * R()); clawU.uAng.value = -felt.ang * Math.PI / 180; clawU.uN.value = cut; clawU.uAspect.value = renderer.domElement.width / Math.max(1, renderer.domElement.height); }
    cue('youHit', { w: Math.min(1, w), cut: cut === 3, smash: by === 'smash' });
    try { [...(navigator.getGamepads?.() ?? [])].find((g) => g && g.connected)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 90 + 230 * Math.min(1, w), strongMagnitude: Math.min(1, 0.45 + 0.55 * w), weakMagnitude: Math.min(1, 0.3 + 0.5 * w) })?.catch?.(() => {}); } catch { /* no pad that shakes */ }
  }
  /** A frame of it. */
  function feltRuns(realDt) {
    felt.stop = Math.max(0, felt.stop - realDt); const k = Math.exp(-realDt * 7); felt.jx *= k; felt.jy *= k; felt.jz *= k;
    if (felt.down > 0) felt.down -= realDt; else felt.low = Math.max(0, felt.low - realDt * 3.2);
    if (felt.claw < 9) { if (felt.stop <= 0) felt.claw += realDt; const c = felt.claw, tick = Math.floor(performance.now() * 0.001 * B.mask.redraws);
      clawU.uHot.value = c < 0.035 ? 1 : 0; clawU.uGone.value = c < 0.08 ? 0 : (c - 0.08) / 0.34; clawU.uSeed.value = (tick * 0.6180339) % 1; if (c >= 0.42) felt.claw = 9; }
    clawQuad.visible = felt.claw < 9;
  }
  /** Something of his goes off at a place: you are struck if you are within r of it, less the further off (and not at all if you are so far over it). */
  function wideYou(G, r, most, least, throwN, by, high = 6) {
    // (in the meadow it reaches whoever else stands in it, too)
    if (meadow && ended < 0) meadow.splash(G, r, most * B.hits, least * B.hits, throwN, by, high);
    const d = Math.hypot(f.x - G.x, f.z - G.z);
    if (d >= r || f.y - G.y > high) return false;
    hurtYou(lerp(most, least, d / r), G.x, G.z, throwN * (1 - 0.5 * d / r), 4, by);
    return true;
  }

  // ---- how he looks: the night's paint on him, a red light along his edges, his own small eclipse at his back ----
  const lit = { floor: 0.2, you: 0 };
  other.body.traverse((o) => {
    const own_ = o.isMesh ? o.material?.own : null;
    if (!own_ || own_.night) return;
    own_.night = true;
    // (in the meadow, painted off the page, his seal just taken up: he wears his own paint until it is done, hidden)
    if (meadow) { const was = own_.tFigure.value; nightPaintLater(was, renderer).then((t) => { if (own_.tFigure.value === was) own_.tFigure.value = t; }); }
    else try { own_.tFigure.value = nightPaint(own_.tFigure.value); } catch (e) { console.warn('night paint', e); }
    own_.uChargeCol?.value.set(2.3, 0.1, 0.05);
    let v = own_.uCharge.value;
    Object.defineProperty(own_.uCharge, 'value', { get: () => Math.max(lit.floor, v), set: (x) => { v = x; } });
  });
  other.body.scale.setScalar(S); other.body.visible = false;
  // ---- as he grows he goes wrong: one arm far too long and its hand all claws, a neck drawn out, thin long legs, a
  // hunch, his head cocked over; and every so often, for a frame or three, his head and back are somewhere they
  // cannot be. (Laid over his pose each frame, after it is set.)
  const wrong = { burst: 0, next: 1.5, q: new THREE.Quaternion(), q2: new THREE.Quaternion(), e: new THREE.Euler(), t: 0 };
  // (he is wrong from the first: so far already when he is small (B.wrong0), and all the way at his greatest)
  const wrongNow = () => (growOn ? B.wrong0 + (1 - B.wrong0) * size.g : 0);
  function warp(dt) {
    const g = wrongNow(), b = other.bones; if (!b) return;
    const sc = (n, x, y, z) => { const o = b[n]; if (o) o.scale.set(x, y, z); };
    // (blendi, 2026-12-07, of his reference: the body itself swells. His chest and shoulders grow heavy and his arms thick, and what hangs from them with them: great forearms, great hands; over the long thin legs he had)
    const m = faceOn ? g * B.mass : 0;
    sc('Spine2', 1 + 0.2 * m, 1 + 0.2 * m, 1 + 0.2 * m); sc('Neck', 1 / (1 + 0.2 * m), 1 / (1 + 0.2 * m), 1 / (1 + 0.2 * m));
    // (blendi, 2026-12-08: "I do like the body distortion but it must not look cheap". On the heavy body his growth is weight: the long arm is long and thick with it, its forearm and hand heavier still; his legs thicken where they thinned; nothing of him is drawn out to a stick. `&face=0`: the lengths he had)
    const hv = faceOn ? 1 : 0, L = B.limbs;
    sc('LeftArm', 1 + 0.45 * m, 1 + (hv ? L.arm : 0.5) * g, 1 + 0.45 * m); sc('LeftForeArm', 1 + hv * L.thick * g, 1 + (hv ? L.fore : 0.25) * g, 1 + hv * L.thick * g); sc('LeftHand', 1 + (hv ? L.hand : 0.3) * g, 1 + (hv ? L.hand : 0.3) * g, 1 + (hv ? L.hand : 0.3) * g);
    for (const F of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) sc(`LeftHand${F}1`, 1, 1 + (hv ? L.claws : 0.7) * g, 1);
    sc('RightArm', 1 + 0.45 * m, 1 + 0.18 * g, 1 + 0.45 * m); sc('RightForeArm', 1 + hv * 0.1 * g, 1, 1 + hv * 0.1 * g); sc('RightHand', 1 + hv * 0.15 * g, 1 + hv * 0.15 * g, 1 + hv * 0.15 * g); sc('Head', 1 + 0.14 * g, 1 + 0.14 * g, 1 + 0.14 * g);
    if (beast.pitch) b.Hips?.rotateX(beast.pitch);
    if (beast.tilt) b.Head?.rotateZ(beast.tilt);
    if (fet.k > 0.002) fetterPose(b);
    if (beast.arm > 0.001) { const e = 1 + B.hunt.swipe.stretch * beast.arm; for (const sd of ['Left', 'Right']) { const up = b[sd + 'Arm'], fo = b[sd + 'ForeArm'], ha = b[sd + 'Hand']; if (up) up.scale.y *= 1 + 0.35 * (e - 1); if (fo) fo.scale.y *= e; if (ha) ha.scale.multiplyScalar(1 + 0.25 * (e - 1)); } }
    // (his neck and his back are drawn out by setting his head and his chest farther off, not by stretching what carries them: so nothing above is pulled askew)
    for (const [n, by] of [['Head', hv ? L.neck : 1.5], ['Spine2', hv ? L.back : 0.45]]) { const o = b[n]; if (!o) continue; o.userData.at0 ??= o.position.clone(); o.position.copy(o.userData.at0).multiplyScalar(1 + by * g); }
    { const w = hv ? 1 + L.legs[0] * g : 1 - 0.18 * g; sc('LeftUpLeg', w, 1 + (hv ? L.legs[1] : 0.3) * g, w); sc('RightUpLeg', w, 1 + (hv ? L.legs[2] : 0.42) * g, w); }
    if (g <= 0.001) return;
    wrong.t += dt; wrong.next -= dt; wrong.burst = Math.max(0, wrong.burst - dt);
    if (wrong.next <= 0) { wrong.next = (2.2 + 4 * R()) / (0.5 + g); wrong.burst = 0.35 + 0.55 * R(); }
    const turn = (n, x, y, z) => { const o = b[n]; if (o) o.quaternion.multiply(wrong.q2.clone().setFromEuler(wrong.e.set(x, y, z))); };
    turn('Spine2', 0.34 * g, 0, 0.1 * g); turn('Neck', 0.18 * g, 0, -0.16 * g); turn('Head', -0.2 * g, 0.12 * g * Math.sin(wrong.t * 0.8), 0.5 * g + 0.08 * g * Math.sin(wrong.t * 1.3)); turn('LeftShoulder', 0, 0, -0.25 * g);
    // (and in a burst of his static his pose is held with each drawing, some eleven a second: he moves as a drawn thing moves)
    if (wrong.burst > 0 && g > 0.05) { const tick = Math.floor(performance.now() * 0.011);
      if (tick !== wrong.tick || !wrong.fresh) { wrong.tick = tick; wrong.fresh = true; wrong.pose ??= new Map(); for (const n in b) { let q = wrong.pose.get(n); if (!q) wrong.pose.set(n, q = new THREE.Quaternion()); q.copy(b[n].quaternion); } }
      else for (const [n, q] of wrong.pose) b[n]?.quaternion.copy(q);
    } else wrong.fresh = false;
  }
  { const up = other.update; if (typeof up === 'function') { try { other.update = function (dt, ...rest) { const r = up.call(this, dt, ...rest); warp(dt ?? 0); return r; }; } catch (e) { console.warn('warp', e); } } }
  // (and you: a thin light along your own edges while his night stands, so that you are not lost in the dark)
  const youLit = Number(/[?&]youlit=([0-9.]+)/.exec(location.search)?.[1] ?? B.youLit);
  mine?.body?.traverse((o) => {
    const own_ = o.isMesh ? o.material?.own : null;
    if (!own_?.uCharge || own_.nightYou) return;
    own_.nightYou = true; let v = own_.uCharge.value;
    Object.defineProperty(own_.uCharge, 'value', { get: () => Math.max(lit.you, v), set: (x) => { v = x; } });
  });
  shock?.tint?.(1.5, 0.16, 0.08);
  // (in the meadow its ground is made a band a frame from when his seal is taken up (erebus-meadow.js `prep`), not all
  // in the one frame he is made in; whole before any moon of his is seen: `come`, `puppet`)
  const moons = makeMoons(renderer, 512, { progressive: Boolean(meadow) });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uOn: { value: 0 }, uNow: { value: 0 }, uBreak: { value: 0 } },
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uOn; uniform float uNow; uniform float uBreak; varying vec2 vC;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float d = length(vC) / 0.5, a = atan(vC.y, vC.x), out_ = max(d - 1.0, 0.0);
        float disc = 1.0 - smoothstep(0.97, 1.0, d);
        float lick = n(vec2(a * 3.0, uNow * 0.5)) * 0.6 + n(vec2(a * 9.0, uNow * 0.9 + 3.0)) * 0.4;
        // (as he is worn down the ring is broken: parts of it go dark)
        float whole = 1.0 - uBreak * (1.0 - smoothstep(0.35, 0.6, n(vec2(a * 2.2 + 7.0, uNow * 0.25))));
        float glow = (exp(-out_ * 26.0) * 1.5 + exp(-out_ / (0.05 + 0.3 * lick * lick)) * 0.5) * smoothstep(0.96, 1.0, d) * (1.0 - smoothstep(0.8, 1.0, length(vC))) * whole;
        gl_FragColor = vec4(vec3(2.4, 0.2, 0.08) * glow * uOn, disc * min(1.0, uOn) * 0.94); }` }));
  halo.frustumCulled = false; halo.renderOrder = 6; halo.visible = false; scene.add(halo);
  const headAt = V();

  // ---- his shade: a great shadow of him behind him, moving as he moves (the same bones, drawn again and many times
  // as large, black with the night's stars in it and a red light along its edge; smoke where it meets the ground) ----
  const shadeOn = !/[?&]shade=0/.test(location.search);
  // (the rough strokes he is drawn with: six patches of white paint dragged with a dry brush, painted, 3 by 2)
  const strokeTex = new THREE.TextureLoader().load('boss/night/strokes.webp'); strokeTex.colorSpace = THREE.NoColorSpace; strokeTex.wrapS = strokeTex.wrapT = THREE.ClampToEdgeWrapping;
  const darkU = () => ({ uOn: { value: 0 }, uInk: { value: 0 }, uFade: { value: 0 }, uNow: { value: 0 }, uFeet: { value: 0 }, uTall: { value: 1 }, uRim: { value: new THREE.Color(3.1, 0.2, 0.09) }, uHurt: { value: 0 }, uHead: { value: new THREE.Matrix4() }, uFace: { value: 0 }, uWrong: { value: 0 }, uStatic: { value: 0 }, tStrokes: { value: strokeTex }, uStroke: { value: 0 }, uBodyEyes: { value: 0 }, uBulge: { value: 0 }, uMid: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uFlat: { value: 0 }, uSmoke: { value: 0.34 }, uKind: { value: 0 } });
  const shadeU = darkU();
  const shadeVs = /* glsl */ `
    #include <common>
    #include <skinning_pars_vertex>
    uniform float uPush; uniform float uRag; uniform float uRise; uniform float uNow; uniform float uTall; uniform float uStatic; uniform vec3 uRight; uniform vec3 uMid; uniform float uBulge; varying vec3 vWorld; varying vec3 vN; varying float vLump;
    float vh3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float vn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(vh3(i), vh3(i + vec3(1, 0, 0)), f.x), mix(vh3(i + vec3(0, 1, 0)), vh3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(vh3(i + vec3(0, 0, 1)), vh3(i + vec3(1, 0, 1)), f.x), mix(vh3(i + vec3(0, 1, 1)), vh3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 wp = modelMatrix * vec4(transformed, 1.0);
      vN = normalize(mat3(modelMatrix) * objectNormal);
      // (its outline is torn into flames: they lick outward and up, and climb)
      float sc = 11.0 / uTall, lick = vn3(vec3(wp.xz * sc, wp.y * sc * 0.55 - uNow * 1.9));
      lick = lick * lick * (0.35 + 1.3 * vn3(vec3(wp.xz * sc * 2.3 + 5.0, wp.y * sc * 1.2 - uNow * 3.1)));
      wp.xyz += vN * (uPush + uRag * lick) + vec3(0.0, uRag * lick * 1.5 + uRise * (0.4 + 1.2 * lick), 0.0);
      // (his flesh stands out in lumps, as muscle forced to grow: they crawl up him, and swell and sink)
      vLump = 0.0;
      if (uBulge > 0.0) { vec3 bp = (wp.xyz - uMid) * (4.2 / uTall); float b1 = vn3(bp + vec3(0.0, -uNow * 0.3, 0.0)), b2 = vn3(bp * 2.3 + 7.0 + vec3(0.0, uNow * 0.5, 0.0));
        vLump = smoothstep(0.42, 0.8, b1) * (0.55 + 0.9 * b2); wp.xyz += vN * uTall * vLump * uBulge; }
      // (the static: he is drawn again rough some eleven times a second, each drawing held; his outline is all burrs, and
      // whole bands of him are thrown sideways out of their places and stay there until the next drawing)
      if (uStatic > 0.0) { float tq = floor(uNow * 11.0), wide = uTall * (0.03 + 0.05 * vh3(vec3(tq, 3.0, 1.0))), band = floor(wp.y / wide + tq * 0.37);
        float thrown = step(1.0 - 0.42 * uStatic, vh3(vec3(band * 0.31, tq, 9.2))) * (vh3(vec3(band, tq, 1.7)) - 0.5) * 2.0;
        float burr = vh3(vec3(floor(wp.y / (uTall * 0.006)), tq, 4.0)) - 0.5;
        // (and his outline is not kept from one drawing to the next: whole stretches of it swell or are bitten in, and spikes are thrown out of it)
        float bo = vn3(wp.xyz * (5.0 / uTall) + tq * 7.3) - 0.5, sp = vn3(wp.xyz * (15.0 / uTall) + tq * 3.9); sp = pow(max(0.0, sp - 0.6) / 0.4, 2.0);
        wp.xyz += (vN * (0.03 * bo + 0.1 * sp) + vec3(0.0, 0.05 * sp, 0.0)) * uTall * uStatic;
        wp.xyz += uRight * uTall * (0.03 * thrown * uStatic + 0.01 * burr * min(1.0, uStatic * 2.5)); }
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`;
  const shadeFs = (pre) => /* glsl */ `
    uniform float uGain;
    uniform float uOn; uniform float uInk; uniform float uFade; uniform float uNow; uniform float uFeet; uniform float uTall; uniform float uHurt; uniform vec3 uRim;
    uniform mat4 uHead; uniform float uFace; uniform float uWrong; uniform float uStatic; uniform vec3 uMid, uRight, uUp; uniform float uFlat; uniform float uSmoke; uniform float uKind; uniform float uCarve; uniform sampler2D tStrokes; uniform float uStroke, uBodyEyes, uBulge;
    varying vec3 vWorld; varying vec3 vN; varying float vLump;
    // (the face drawn by sums, for his shade and for face=0 on the link: two blank round eyes, their edge rough, and nothing else)
    float fh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    vec2 faceOf(vec3 hp) {
      float tq = floor(uNow * 9.0), ang = atan(hp.y - 0.1, abs(hp.x) - 0.2), rag = (fh(vec2(floor(ang * 5.0), tq + step(0.0, hp.x) * 7.0)) - 0.5) * 0.03;
      float e = length(vec2(abs(hp.x) - 0.2, hp.y - 0.1)) - (0.125 + 0.012 * step(0.0, hp.x)) - rag;
      return vec2(1.0 - smoothstep(-0.012, 0.004, e), exp(-max(e, 0.0) * 16.0)); }
    float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    void main() {
      float h = (vWorld.y - uFeet) / uTall;
      float n = n3(vec3(vWorld.xz * 0.5, vWorld.y * 0.32 - uNow * 0.5)) * 0.65 + n3(vec3(vWorld.xz * 1.3 + 9.0, vWorld.y * 0.9 - uNow * 0.9)) * 0.35;
      // (smoke where it meets the ground; and it is written upward as it stands up)
      // (once it stands whole nothing of it is cut off, however high it reaches: an arm thrown up over its head was cut away at the elbow, and the flame on its hand left hanging in the air)
      float wr = uOn * 1.7 + 4.0 * smoothstep(0.96, 1.0, uOn) - h + (n - 0.5) * 0.12;
      float body = smoothstep(0.02, uSmoke, h + (n - 0.5) * 0.3), written = smoothstep(0.0, mix(0.1, 0.02, uInk), wr);
      // (struck down with him: it is torn through)
      float torn = 1.0 - uHurt * smoothstep(0.35, 0.65, n3(vec3(vWorld.xz * 0.8, vWorld.y * 0.6 + uNow * 2.0)));
      float a = body * written * torn * uFade;
      // (a swollen shell of him, carved into tongues of flame: what of it is far from his outline goes first)
      float tongue = 1.0;
      if (uCarve > 0.0) { float fac = abs(dot(normalize(vN), normalize(cameraPosition - vWorld))), sc = 15.0 / uTall;
        float fl = n3(vec3(vWorld.xz * sc, vWorld.y * sc * 0.42 - uNow * 2.3)) * 0.62 + n3(vec3(vWorld.xz * sc * 2.7 + 3.0, vWorld.y * sc * 1.1 - uNow * 4.1)) * 0.38;
        tongue = smoothstep(0.0, 0.1, fl - (1.0 - fac * uCarve)); }
      ${pre === 'pre' ? 'if (a < 0.5) discard; gl_FragColor = vec4(0.0);' : pre === 'edge' ? 'if (a * tongue < 0.02) discard; float up = smoothstep(0.0, 0.7, h); float br = 1.0; if (uStroke > 0.0) { vec3 rl = (vWorld - uMid) / uTall; vec2 sq = vec2(dot(rl, uRight), dot(rl, uUp)); float tq = floor(uNow * 9.0), cn = floor(h1(vec2(tq, 5.5)) * 5.999); vec2 su = sq * vec2(1.9, 1.35) + vec2(h1(vec2(tq, 1.3)), h1(vec2(tq, 9.1))); float sv = texture2D(tStrokes, (vec2(mod(cn, 3.0), floor(cn / 3.0)) + clamp(fract(su), 0.02, 0.98)) / vec2(3.0, 2.0)).r; br = mix(1.0, 0.12 + 2.1 * smoothstep(0.08, 0.5, sv), uStroke * 0.9); } gl_FragColor = vec4(uRim * uGain * br * (0.3 + 0.9 * up) * (1.0 - 0.6 * uHurt) * a * tongue, 1.0);' : pre === 'dark' ? 'if (a * tongue < 0.02) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, a * tongue);' : `
      if (a < 0.02) discard;
      vec3 Vd = normalize(cameraPosition - vWorld), N = normalize(vN);
      float fres = pow(1.0 - abs(dot(N, Vd)), 3.2);
      // (the night's stars in it: they keep their places in the sky as it moves over them)
      vec3 d = -Vd; vec2 sp = vec2(atan(d.z, d.x) * 1.0, asin(clamp(d.y, -1.0, 1.0))) * 70.0, cell = floor(sp), fr = fract(sp) - 0.5;
      float hs = h1(cell), star = step(0.8, hs) * smoothstep(0.2, 0.0, length(fr - (vec2(h1(cell + 3.1), h1(cell + 7.7)) - 0.5) * 0.55)) * (0.45 + 0.55 * sin(uNow * (0.8 + 2.4 * hs) + hs * 40.0));
      // (its edge: brightest at its head and hands, going out toward the ground)
      float up = smoothstep(0.0, 0.7, h);
      vec3 c = vec3(0.006, 0.0, 0.003) * (1.0 - uFlat) + uRim * (fres * (0.05 + 0.2 * up) + star * 0.9 * up) * (1.0 - 0.6 * uHurt) * (1.0 - uFlat);
      // (his face, on the front of his head)
      vec3 hp = (uHead * vec4(vWorld, 1.0)).xyz;
      if (uFace > 0.0 && hp.z > -0.1 && hp.z < 1.4 && abs(hp.x) < 0.75 && abs(hp.y) < 0.75) { vec2 fc = faceOf(hp); c += (vec3(5.2, 4.6, 3.9) * fc.x + vec3(3.6, 0.22, 0.08) * fc.y * (1.0 - fc.x) * 0.55) * uFace; }
      // (as he grows, eyes open in the black of him, each its own size and its own way up, each blinking in its own time:
      // they do not keep to his skin, they crawl up him, and his limbs pass over them)
      if (uWrong * uBodyEyes > 0.0 && !(hp.z > -0.3 && hp.z < 1.4 && abs(hp.x) < 0.9 && abs(hp.y) < 0.95)) {
        vec3 rel = (vWorld - uMid) / uTall; vec2 q = vec2(dot(rel, uRight), dot(rel, uUp)) / 0.085; q.y -= uNow * 0.07;
        vec2 id = floor(q), fq = fract(q) - 0.5; float hh = h1(id + 17.0);
        if (hh < 0.5 * uWrong) { float ha = h1(id + 3.3), hb = h1(id + 8.8), ang = (ha - 0.5) * 2.6, ca = cos(ang), sa = sin(ang);
          vec2 pe = (fq - (vec2(ha, hb) - 0.5) * 0.3) / (0.2 + 0.16 * hb); pe = vec2(ca * pe.x + sa * pe.y, -sa * pe.x + ca * pe.y);
          float open = smoothstep(-0.9, -0.6, sin(uNow * (0.5 + 1.6 * ha) + hh * 50.0)) * smoothstep(0.0, 0.25, 0.5 * uWrong - hh + 0.05);
          float al = max(max(length(pe - vec2(0.0, 0.6)), length(pe + vec2(0.0, 0.6))) - 1.0, abs(pe.y) - 0.42 * open);
          float slit = abs(pe.x - 0.25 * sin(uNow * (0.7 + ha) + hb * 30.0)) - 0.07;
          float lit = (1.0 - smoothstep(-0.04, 0.03, al)) * smoothstep(-0.02, 0.05, slit) * step(0.02, open);
          c += (vec3(5.2, 3.9, 3.0) * lit + vec3(3.6, 0.22, 0.08) * exp(-max(al, 0.0) * 7.0) * 0.35 * open * (1.0 - lit)) * max(uFace, 0.4); } }
      // (and he is scratched over, as with a dry brush: long thin strokes of white heat, thickest along his outline,
      // laid again in other places at every drawing)
      if (uStroke > 0.0) { vec3 rl = (vWorld - uMid) / uTall; vec2 sq = vec2(dot(rl, uRight), dot(rl, uUp)); float tq = floor(uNow * 9.0);
        // (blendi, 2026-12-07: all black, and what shows his shape is rough strokes of a dry brush along his edges, where
        // a light from one side would catch him, laid again in other places at every drawing. The strokes are painted)
        float cellN = floor(h1(vec2(tq, 5.5)) * 5.999); vec2 cellv = vec2(mod(cellN, 3.0), floor(cellN / 3.0));
        vec2 su = sq * vec2(1.9, 1.35) + vec2(h1(vec2(tq, 1.3)), h1(vec2(tq, 9.1))), sf = fract(su), sid = floor(su);
        if (h1(sid + tq) > 0.5) sf.x = 1.0 - sf.x;
        float sv = texture2D(tStrokes, (cellv + clamp(sf, 0.02, 0.98)) / vec2(3.0, 2.0)).r;
        float edge = 1.0 - abs(dot(N, Vd)), side = dot(N, normalize(uRight * 0.8 + uUp * 0.45));
        float catches = smoothstep(0.1, 0.6, edge) * (0.3 + 0.7 * smoothstep(-0.3, 0.45, side)) + 0.5 * smoothstep(0.75, 0.97, edge);
        float st = smoothstep(0.14, 0.42, sv * min(1.0, catches * 1.8)) * min(1.0, catches * 1.8);
        c += (uRim * 1.5 + vec3(3.6, 3.2, 2.8) * smoothstep(0.4, 0.9, sv) * (0.5 + 0.5 * uWrong + uStatic)) * st * uStroke;
        // (and where his flesh stands out the light lies on it in patches, their edges the brush's)
        if (uBulge > 0.0) { float lam = dot(N, normalize(uRight * 0.55 + uUp * 0.6 + Vd * 0.45)), pt = vLump * 0.85 + lam * 0.55 + (sv - 0.5) * 0.4;
          // (never on his head: there his eyes are all the light there is)
          float off = smoothstep(0.9, 1.6, length(hp));
          c += (uRim * 1.2 * smoothstep(0.86, 0.94, pt) + vec3(2.6, 2.0, 1.7) * smoothstep(1.1, 1.22, pt)) * off * uStroke; } }
      // (and its edge where it is being written, or goes to smoke)
      c += uRim * 0.5 * (1.0 - smoothstep(0.0, 0.25, wr)) * step(uOn, 0.98) * (1.0 - 0.92 * uInk);
      gl_FragColor = vec4(c, min(1.0, a * (0.9 + 0.3 * fres) + uFlat * smoothstep(0.3, 0.6, a)));`}
    }`;
  const shadeMat = (kind, more, U = shadeU) => new THREE.ShaderMaterial({ uniforms: { ...U, uPush: { value: 0 }, uRag: { value: 0 }, uRise: { value: 0 }, uCarve: { value: 0 }, uGain: { value: 1 } }, vertexShader: shadeVs, fragmentShader: shadeFs(kind), transparent: true, depthWrite: false, ...more });
  // (its depth first, so that it is one shape; then its burning edge, a wide faint one and a thin bright one, which
  // are the same shape swollen and seen only where they stand out past it; then itself)
  const shadePre = shadeMat('pre', { colorWrite: false, depthWrite: true, side: THREE.DoubleSide }), shadeDraw = shadeMat('body', { depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide });
  const shadeWide = shadeMat('edge', { side: THREE.BackSide, blending: THREE.AdditiveBlending }), shadeThin = shadeMat('edge', { side: THREE.BackSide, blending: THREE.AdditiveBlending });
  shadeWide.uniforms.uGain.value = 0.16; shadeThin.uniforms.uGain.value = 1.25;
  // (its eyes)
  const eyeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 } },
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vC; uniform float uOn; void main() { float r = length(vC * vec2(0.7, 1.5)); gl_FragColor = vec4((vec3(4.2, 0.5, 0.2) * exp(-r * r * 22.0) + vec3(1.6, 0.07, 0.04) * exp(-r * 4.5) * (1.0 - smoothstep(0.7, 1.0, length(vC)))) * uOn, 1.0); }' });
  const eyes = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), eyeMat); m.visible = false; m.frustumCulled = false; m.renderOrder = -4; scene.add(m); return m; });
  const eyeA = V(), eyeUp = V(), eyeF = V(), eyeR = V();
  const shadeTall = () => (growOn ? (last.on ? B.shade.tall[2] / size.k : 0) : B.shade.tall[part - 1]);
  const shadeG = new THREE.Matrix4(), shadeT = new THREE.Matrix4(), umbra = { on: 0, k: 0, x: home.x, z: home.z, parts: [], hurt: 0, tall: 0, low: 0.5, away: 0 };
  if (shadeOn) other.body.traverse((o) => {
    if (!o.isMesh || o.userData.shade || !o.geometry?.attributes?.position || o.geometry.attributes.position.count < 60) return;
    for (const [mat, order] of [[shadePre, -6], [shadeWide, -5.6], [shadeThin, -5.4], [shadeDraw, -5]]) {
      const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mat) : new THREE.Mesh(o.geometry, mat);
      c.userData.shade = true; c.frustumCulled = false; c.renderOrder = order; c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; c.visible = false; c.castShadow = c.receiveShadow = false;
      if (o.isSkinnedMesh) { c.bindMode = THREE.DetachedBindMode; c.bind(o.skeleton, o.bindMatrix); c.onBeforeRender = () => c.matrixWorld.multiplyMatrices(shadeG, o.bindMatrix); }
      else c.onBeforeRender = () => c.matrixWorld.multiplyMatrices(shadeG, o.matrixWorld);
      scene.add(c); umbra.parts.push(c);
    }
  });
  // ---- himself (blendi's pick of the concept pictures, 2026-12-07: "void"): not our wizard painted red, but a hole
  // in the picture in his shape. Flat black, its outline torn into flames with a burning line along it, and in the
  // black only his eyes and his grin. The same bones drawn again in the shade's own stuff (`&evil=0`: as he was) ----
  const evilOn = !/[?&]evil=0/.test(location.search);
  const selfU = darkU(); selfU.uFlat.value = 1; selfU.uFace.value = 1; selfU.uSmoke.value = 0.14; selfU.uOn.value = 1; selfU.uFade.value = 1; selfU.uRim.value.setRGB(2.8, 0.1, 0.04);
  const selfPre = shadeMat('pre', { colorWrite: false, depthWrite: true, side: THREE.DoubleSide }, selfU), selfDraw = shadeMat('body', { depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide }, selfU);
  const selfWide = shadeMat('edge', { side: THREE.BackSide, blending: THREE.AdditiveBlending }, selfU), selfThin = shadeMat('edge', { side: THREE.BackSide, blending: THREE.AdditiveBlending }, selfU), selfBlack = shadeMat('dark', { side: THREE.BackSide }, selfU);
  const self = { parts: [], origs: [], px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0 };
  // (tongues of flame: each a card that stands on a point, turned to the eye, and is cut to a tongue's shape)
  // (blendi: not soft and blobby. Sharp, like a drawn character gone evil: straight-edged blades with hooks, that
  // hold a shape for a frame and snap to the next)
  const SPIKE = /* glsl */ `uniform float uNow; uniform vec3 uRim; uniform float uOn; uniform float uGain; varying vec2 vUv; varying float vSeed;
    float h(float p) { return fract(sin(p * 127.1) * 43758.5453); }
    void main() {
      float t = floor(uNow * 11.0 + vSeed * 7.0), s1 = h(vSeed * 31.0 + t), s2 = h(vSeed * 17.0 + t * 1.7);
      float y = vUv.y, x = (vUv.x - 0.5) * 2.0;
      float kink = 0.3 + 0.3 * s1, lean = (s2 - 0.5) * 0.8;
      x -= y < kink ? lean * y : lean * kink - lean * 0.9 * (y - kink);
      float segs = 1.0 + floor(s1 * 2.99), f = fract((y - abs(x) * 1.1) * segs + s2);
      float w = (1.0 - y) * (0.3 + 0.7 * f), wn = (1.0 - y) * 0.3;
      float d = w - abs(x); if (d < 0.0 || y > 0.99) discard;
      if (abs(x) > wn) d = min(d, (1.0 - f) / segs * 0.6);
      float line = 1.0 - smoothstep(0.05, 0.075, d);
      gl_FragColor = vec4(uRim * uGain * line * (0.75 + 0.75 * y), uOn); }`;
  const AURA = /* glsl */ `uniform float uNow; uniform vec3 uRim; uniform float uOn; uniform float uGain; varying vec2 vUv; varying float vSeed;
    float h(float p) { return fract(sin(p * 127.1) * 43758.5453); }
    float peaks(float x, float N, float t, float k) { float xs = x * N + k * 3.7 + h(k + t * 1.3) * 5.0, i = floor(xs), f = fract(xs);
      return (0.3 + 0.7 * h(i * 1.31 + k * 9.1 + t * 0.77)) * (1.0 - abs(2.0 * f - 1.0)); }
    float pk(float x, float N, float t, float k) { float xs = x * N + k * 3.7 + h(k + t * 1.3) * 5.0, i = floor(xs), f = fract(xs), r = h(i * 1.31 + k * 9.1 + t * 0.77), c = 0.3 + 0.4 * h(i * 2.7 + k + t);
      float u = f < c ? f / c : (1.0 - f) / (1.0 - c); return (0.25 + 0.75 * r) * pow(u, 1.5); }
    float env(float x) { return max(0.0, 1.0 - pow(abs(x) / 0.96, 1.3)); }
    float near(float x, float t) { return 0.62 * max(pk(x, 3.5, t, 0.0), 0.8 * pk(x, 6.5, t, 1.0)) * env(x); }
    float far(float x, float t) { return max(pk(x, 2.8, t + 3.0, 2.0), 0.85 * pk(x, 5.0, t, 3.0)) * env(x); }
    void main() {
      float t = floor(uNow * 10.0), y = vUv.y, x = (vUv.x - 0.5) * 2.0; x -= (h(t * 0.37) - 0.5) * 0.25 * y;
      float H1 = near(x, t), H2 = far(x, t), d1 = H1 - y, d2 = H2 - y; if (max(d1, d2) < 0.0) discard;
      float g1 = (near(x + 0.004, t) - H1) / 0.004 * 4.3, g2 = (far(x + 0.004, t) - H2) / 0.004 * 4.3;
      d1 /= sqrt(1.0 + g1 * g1); d2 /= sqrt(1.0 + g2 * g2);
      vec3 c = vec3(0.0); float a = 0.0;
      if (d2 > 0.0) { float line = 1.0 - smoothstep(0.0035, 0.0055, d2); c = uRim * (0.05 + 0.5 * line) * uGain; a = 0.42 + 0.5 * line; }
      if (d1 > 0.0) { float line = 1.0 - smoothstep(0.004, 0.006, d1); c = uRim * uGain * line; a = 0.95; }
      gl_FragColor = vec4(c, a * uOn * smoothstep(0.0, 0.1, y)); }`;
  const SOFT = /* glsl */ `uniform float uNow; uniform vec3 uRim; uniform float uOn; uniform float uGain; varying vec2 vUv; varying float vSeed;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      float y = vUv.y, x = (vUv.x - 0.5) * 2.0;
      float n1 = n(vec2(x * 1.5 + vSeed * 9.1, y * 2.4 - uNow * 2.1 + vSeed * 3.0)), n2 = n(vec2(x * 4.5 + vSeed * 4.7, y * 6.0 - uNow * 4.2));
      x += (n1 - 0.5) * 1.2 * y;
      float w = pow(max(0.0, 1.0 - y), 0.7) * (0.45 + 0.55 * n2);
      float d = w - abs(x) - (1.0 - n2) * 0.2 * y;
      float a = smoothstep(0.0, 0.03, d) * smoothstep(1.0, 0.92, y) * uOn; if (a < 0.02) discard;
      float line = 1.0 - smoothstep(0.02, 0.13, d);
      gl_FragColor = vec4(uRim * uGain * line * (0.55 + 0.9 * y), a); }`;
  function makeFlames(n, order, aura = false) {
    const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1, 1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    const A = new Float32Array(n * 3), D = new Float32Array(n * 3), Wd = new Float32Array(n * 2); for (let i = 0; i < n; i++) Wd[i * 2 + 1] = R();
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aDir', new THREE.InstancedBufferAttribute(D, 3)); g.setAttribute('aWs', new THREE.InstancedBufferAttribute(Wd, 2)); g.instanceCount = n;
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uNow: { value: 0 }, uRim: { value: new THREE.Color(2.8, 0.1, 0.04) }, uOn: { value: 1 }, uGain: { value: 1 } },
      vertexShader: /* glsl */ `attribute vec3 aAt; attribute vec3 aDir; attribute vec2 aWs; varying vec2 vUv; varying float vSeed;
        void main() { vUv = uv; vSeed = aWs.y; vec3 toCam = normalize(cameraPosition - aAt), side = normalize(cross(aDir, toCam));
          vec3 wp = aAt + aDir * uv.y + side * (uv.x - 0.5) * aWs.x; gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0); }`,
      fragmentShader: aura ? AURA : SOFT });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; m.visible = false; scene.add(m);
    return { mesh: m, A, D, Wd, g, mat };
  }
  // (where his flames stand: the bone, how tall and how wide in his own heights, whether it hangs down, and how far
  // from the bone, in his heights)
  const FLAMES = [
    ['HeadTop_End', 0.3, 0.2, 0, 0, -0.03, 0], ['HeadTop_End', 0.8, 0.075, 0, 0.012, -0.03, 0.01, 1], ['HeadTop_End', 0.62, 0.06, 0, -0.03, -0.04, 0, 1], ['HeadTop_End', 0.9, 0.085, 0, -0.01, -0.03, -0.02, 1], ['HeadTop_End', 0.5, 0.05, 0, 0.04, -0.04, -0.01, 1], ['HeadTop_End', 0.7, 0.065, 0, 0.025, -0.035, 0.025, 1], ['HeadTop_End', 0.2, 0.13, 0, 0.03, -0.04, 0.02], ['HeadTop_End', 0.17, 0.12, 0, -0.035, -0.04, -0.02], ['Head', 0.2, 0.16, 0, 0, 0.02, -0.03],
    ['LeftArm', 0.24, 0.15, 0, 0, 0, 0], ['RightArm', 0.24, 0.15, 0, 0, 0, 0], ['LeftShoulder', 0.19, 0.12, 0, 0, 0, 0], ['RightShoulder', 0.19, 0.12, 0, 0, 0, 0],
    ['LeftForeArm', 0.19, 0.11, 0, 0, 0, 0], ['RightForeArm', 0.19, 0.11, 0, 0, 0, 0], ['LeftHand', 0.16, 0.1, 0, 0, 0, 0], ['RightHand', 0.16, 0.1, 0, 0, 0, 0],
    ['Spine2', 0.3, 0.24, 0, 0, 0, 0], ['Spine1', 0.24, 0.26, 0, 0, 0, 0], ['Spine', 0.2, 0.24, 0, 0, 0, 0], ['Hips', 0.2, 0.24, 1, 0, 0, 0],
    ['LeftLeg', 0.2, 0.13, 1, 0, 0, 0], ['RightLeg', 0.2, 0.13, 1, 0, 0, 0], ['LeftFoot', 0.2, 0.12, 1, 0, 0, 0], ['RightFoot', 0.2, 0.12, 1, 0, 0, 0], ['LeftUpLeg', 0.22, 0.15, 1, 0, 0, 0], ['RightUpLeg', 0.22, 0.15, 1, 0, 0, 0],
  ];
  const selfFl = makeFlames(FLAMES.length, -3.4), selfAura = makeFlames(1, -3.95, true);
  // (the tongues, drawn white into the picture of him alone: each one clean, pointed, swaying from its root, the wave
  // climbing it)
  const tongueMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { uNow: { value: 0 } },
    vertexShader: /* glsl */ `attribute vec3 aAt; attribute vec3 aDir; attribute vec2 aWs; varying vec2 vUv; varying float vSeed;
      void main() { vUv = uv; vSeed = aWs.y; vec3 toCam = normalize(cameraPosition - aAt), side = normalize(cross(aDir, toCam));
        vec3 wp = aAt + aDir * uv.y + side * (uv.x - 0.5) * aWs.x; gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uNow; varying vec2 vUv; varying float vSeed;
      void main() {
        float x = (vUv.x - 0.5) * 2.0, ph = uNow * (1.5 + vSeed * 1.1) + vSeed * 40.0;
        float grow = 0.72 + 0.28 * sin(ph * 0.83 + vSeed * 9.0), yy = vUv.y / grow, in_ = 0.0;
        if (yy < 1.0) { float c = 0.42 * sin(yy * 3.4 - ph) * yy * (1.0 - 0.2 * yy) + (vSeed - 0.5) * 0.5 * yy * yy;
          float w = 0.44 * pow(1.0 - yy, 1.7) * (0.85 + 0.15 * sin(yy * 5.0 + ph * 0.7 + vSeed * 20.0)) + 0.035 * (1.0 - yy); if (abs(x - c) < w) in_ = 1.0; }
        // (two smaller tongues beside it, forking off its root)
        for (int i = 0; i < 2; i++) { float sd = i == 0 ? -1.0 : 1.0, g2 = (0.42 + 0.2 * sin(ph * 1.3 + sd * 2.0 + vSeed * 31.0)) * grow, y2 = vUv.y / g2;
          if (y2 < 1.0) { float c2 = sd * (0.26 + 0.34 * y2) + 0.28 * sin(y2 * 3.2 - ph * 1.2 + sd * 1.7) * y2; float w2 = 0.3 * pow(1.0 - y2, 1.7) + 0.03 * (1.0 - y2); if (abs(x - c2) < w2) in_ = 1.0; } }
        if (in_ < 0.5) discard;
        gl_FragColor = vec4(1.0); }` });
  const tongues = new THREE.Mesh(selfFl.g, tongueMat); tongues.frustumCulled = false;
  // (his flames, grown out of his own outline, as in the pictures blendi chose from: his figure is drawn alone to a
  // small picture, and round him one card reads it, climbing down from each point to find him below. Where it finds him
  // the black goes on up, as far as a field of tongues allows there, bending as it climbs; a thin burning line and a
  // glow follow that one clean edge. Nothing is stuck onto him, so nothing sits on him as a separate piece)
  const flame = { rt: new THREE.WebGLRenderTarget(64, 64, { depthBuffer: true, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), scene: new THREE.Scene(), busy: false, up: V(0, 1, 0), tall: 2, len: 1, hem: 0.4, P: V(), a: V(), b: V(), cam: V(), sz: new THREE.Vector2(), col: new THREE.Color() };
  flame.scene.add(tongues);
  const maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false, toneMapped: false });
  flame.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { uMask: { value: flame.rt.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uP0: { value: new THREE.Vector2() }, uUp: { value: new THREE.Vector2(0, 0.1) }, uSide: { value: new THREE.Vector2(0.1, 0) },
      uNow: { value: 0 }, uLen: { value: 1 }, uHem: { value: 0.4 }, uSway: { value: 0.6 }, uTall: { value: 2 }, uOn: { value: 1 }, uGain: { value: 1 }, uRim: { value: new THREE.Color(2.8, 0.1, 0.04) } },
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform sampler2D uMask; uniform vec2 uRes; uniform vec2 uPx; uniform float uOn; uniform float uGain; uniform vec3 uRim;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes, tx = 1.6 / uRes; float d = 0.0, d2 = 0.0;
        float m = (texture2D(uMask, uv).r * 2.0 + texture2D(uMask, uv + tx).r + texture2D(uMask, uv - tx).r + texture2D(uMask, uv + vec2(tx.x, -tx.y)).r + texture2D(uMask, uv + vec2(-tx.x, tx.y)).r) / 6.0;
        for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; vec2 o = vec2(cos(a), sin(a)) * uPx; d = max(d, texture2D(uMask, uv + o, 1.0).r); d2 = max(d2, texture2D(uMask, uv + o * 2.2, 2.6).r); }
        float g = texture2D(uMask, uv, 4.0).r * 0.5 + texture2D(uMask, uv, 5.5).r * 0.9 + texture2D(uMask, uv, 7.0).r * 0.7;
        float fill = smoothstep(0.4, 0.5, m), line = smoothstep(0.36, 0.5, d) * (1.0 - fill), soft = smoothstep(0.1, 0.7, d2) * (1.0 - fill), glow = min(1.0, g * 1.3);
        vec3 c = uRim * uGain * (line * 1.25 + soft * 0.4 + glow * 0.55) * (1.0 - fill);
        float al = max(fill, max(line, max(soft * 0.6, glow * 0.7))) * uOn; if (al < 0.01) discard;
        gl_FragColor = vec4(c, al); }` });
  flame.mat.uniforms.uPx = { value: new THREE.Vector2(0.002, 0.002) };
  flame.quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flame.mat); flame.quad.frustumCulled = false; flame.quad.renderOrder = -3.95; flame.quad.visible = false; scene.add(flame.quad);
  const fq = (out, P_, cam_) => { flame.a.copy(P_).project(cam_); return out.set(flame.a.x * 0.5 + 0.5, flame.a.y * 0.5 + 0.5); };
  const fq0 = new THREE.Vector2(), fq1 = new THREE.Vector2();
  flame.quad.onBeforeRender = (r_, sc_, cam_) => {
    if (flame.busy) return; flame.busy = true;
    const prev = r_.getRenderTarget(), xr = r_.xr.enabled, sh = r_.shadowMap.autoUpdate, bw = prev ? prev.width : r_.getDrawingBufferSize(flame.sz).x, bh = prev ? prev.height : r_.getDrawingBufferSize(flame.sz).y;
    const w = Math.max(64, bw), h = Math.max(64, bh); if (flame.rt.width !== w || flame.rt.height !== h) flame.rt.setSize(w, h);
    r_.getClearColor(flame.col); const a0 = r_.getClearAlpha();
    r_.xr.enabled = false; r_.shadowMap.autoUpdate = false; r_.setRenderTarget(flame.rt); r_.setClearColor(0x000000, 0); r_.clear(); r_.render(flame.scene, cam_);
    r_.setRenderTarget(prev); r_.setClearColor(flame.col, a0); r_.xr.enabled = xr; r_.shadowMap.autoUpdate = sh;
    const U = flame.mat.uniforms; U.uRes.value.set(bw, bh); fq(fq0, flame.P, cam_); U.uP0.value.copy(fq0);
    fq(fq1, flame.b.copy(flame.P).add(flame.up), cam_); U.uUp.value.copy(fq1).sub(fq0);
    { const px = Math.min(7, Math.max(1.6, 0.0085 * flame.tall * Math.hypot(U.uUp.value.x * bw, U.uUp.value.y * bh))); U.uPx.value.set(px / bw, px / bh); }
    flame.busy = false;
  };
  // ---- his shadow, before he is there: his own figure, where he will stand, is drawn from your side into a picture
  // (he is not shown), and a strip of ground from his feet to yours reads it: his feet at its foot, his head at you.
  // It lies on the land as the land lies, a little over it, so that it darkens the grass's feet and the blades stand
  // out of it, and your own hands and the trees are in front of it. ----
  const shadow = { rt: new THREE.WebGLRenderTarget(512, 512, { depthBuffer: true, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400), busy: false, col: new THREE.Color(), sz: new THREE.Vector2() };
  shadow.geo = new THREE.PlaneGeometry(1, 1, 16, 80);
  shadow.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tMask: { value: shadow.rt.texture }, uGrow: { value: 0 }, uDrain: { value: 0 }, uNow: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; vec4 p = projectionMatrix * viewMatrix * vec4(position, 1.0); p.z -= 0.0012 * p.w; gl_Position = p; }',
    fragmentShader: /* glsl */ `uniform sampler2D tMask; uniform float uGrow, uDrain, uNow; varying vec2 vUv;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float v = vUv.y, rag = (n1(vec2(vUv.x * 11.0, uNow * 0.7)) - 0.5) * 0.07;
        // (it creeps out from his feet; and when he stands it runs back to them, its head leaving you first)
        float out_ = uGrow * 1.1 - v + rag, back = 1.04 - uDrain * 1.12 - v + rag;
        float keep = smoothstep(0.0, 0.03, min(out_, back)); if (keep < 0.01) discard;
        // (sharp at his feet, soft where it has gone far)
        float m = texture2D(tMask, vec2(vUv.x, v), 0.3 + 2.0 * v).r, a = smoothstep(0.22, 0.6 - 0.2 * v, m) * keep;
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.0, 0.0, 0.0, a * 0.92); }` });
  shadow.mesh = new THREE.Mesh(shadow.geo, shadow.mat); shadow.mesh.frustumCulled = false; shadow.mesh.matrixAutoUpdate = false; shadow.mesh.renderOrder = 26.5; shadow.mesh.visible = false; scene.add(shadow.mesh);
  shadow.mesh.onBeforeRender = (r_) => {
    if (shadow.busy) return; shadow.busy = true;
    const prev = r_.getRenderTarget(), xr = r_.xr.enabled, sh = r_.shadowMap.autoUpdate; r_.getClearColor(shadow.col); const a0 = r_.getClearAlpha();
    r_.xr.enabled = false; r_.shadowMap.autoUpdate = false; r_.setRenderTarget(shadow.rt); r_.setClearColor(0x000000, 0); r_.clear(); r_.render(shadow.scene, shadow.cam);
    r_.setRenderTarget(prev); r_.setClearColor(shadow.col, a0); r_.xr.enabled = xr; r_.shadowMap.autoUpdate = sh; shadow.busy = false;
  };
  // (blendi, 2026-12-07: "can we try removing his staff". He holds none: his hands are his own. `&staff=1` on the link: he holds it, as before)
  const staffOn = new URLSearchParams(location.search).get('staff') === '1', inStaff = (o) => { for (let p_ = o; p_; p_ = p_.parent) if (p_ === other.held?.group) return true; return false; };
  if (!staffOn && other.held?.group) other.held.group.visible = false;
  if (evilOn) other.body.traverse((o) => {
    if (!o.isMesh || o.userData.shade || !o.geometry?.attributes?.position || o.geometry.attributes.position.count < 60) return;
    if (!staffOn && inStaff(o)) return;
    self.origs.push(o);
    for (const [mat, order] of [[selfThin, -3.88], [selfPre, -3.6], [selfDraw, -3.5]]) {
      const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mat) : new THREE.Mesh(o.geometry, mat);
      c.userData.shade = true; c.frustumCulled = false; c.renderOrder = order; c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; c.visible = false; c.castShadow = c.receiveShadow = false;
      if (o.isSkinnedMesh) { c.bindMode = THREE.DetachedBindMode; c.bind(o.skeleton, o.bindMatrix); c.onBeforeRender = () => c.matrixWorld.copy(o.bindMatrix); }
      else c.onBeforeRender = () => c.matrixWorld.copy(o.matrixWorld);
      scene.add(c); self.parts.push(c);
    }
    { const sm = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, maskMat) : new THREE.Mesh(o.geometry, maskMat); sm.frustumCulled = false; sm.matrixAutoUpdate = false; sm.matrixWorldAutoUpdate = false;
      if (o.isSkinnedMesh) { sm.bindMode = THREE.DetachedBindMode; sm.bind(o.skeleton, o.bindMatrix); sm.onBeforeRender = () => sm.matrixWorld.copy(o.bindMatrix); } else sm.onBeforeRender = () => sm.matrixWorld.copy(o.matrixWorld);
      shadow.scene.add(sm); }
    const mk = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, maskMat) : new THREE.Mesh(o.geometry, maskMat); mk.frustumCulled = false; mk.matrixAutoUpdate = false; mk.matrixWorldAutoUpdate = false;
    if (o.isSkinnedMesh) { mk.bindMode = THREE.DetachedBindMode; mk.bind(o.skeleton, o.bindMatrix); mk.onBeforeRender = () => mk.matrixWorld.copy(o.bindMatrix); } else mk.onBeforeRender = () => mk.matrixWorld.copy(o.matrixWorld);
    flame.scene.add(mk);
  });
  // ---- he is drawn to a picture of his own first, and that picture is drawn again by a rough hand: some eleven
  // drawings a second, each held; in each his black and his burning line are set down a little out of their places,
  // and not out of the same places, so that his line leaves him, the night bites into him, and bits of him lie
  // outside him. (`&sketch=0` on the link: he is drawn straight into the scene, as before.) ----
  const sketchOn = evilOn && !/[?&]sketch=0/.test(location.search);
  const sketch = sketchOn ? { rt: new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, depthBuffer: true, samples: 4 }), scene: new THREE.Scene(), busy: false, sz: new THREE.Vector2(), col: new THREE.Color(), P: V(), a: V(), b: V(), p0: new THREE.Vector2(), p1: new THREE.Vector2(), tall: 1, amt: 0, fray: 0, ghost: 0 } : null;
  if (sketch) made.push(sketch.scene);
  if (sketch) {
    sketch.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { tHim: { value: sketch.rt.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uP0: { value: new THREE.Vector2() }, uH: { value: 100 }, uNow: { value: 0 }, uAmt: { value: 0 }, uFray: { value: 0 }, uGhost: { value: 0 } },
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform sampler2D tHim; uniform vec2 uRes, uP0; uniform float uH, uNow, uAmt, uFray, uGhost;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
        void main() {
          vec2 px = gl_FragCoord.xy;
          if (uAmt + uFray < 0.01) { vec4 t = texture2D(tHim, px / uRes); if (t.a < 0.003 && t.r + t.g + t.b < 0.003) discard; gl_FragColor = t; return; }
          // (in his own lengths, from his middle: so that the hand's wavering keeps to him and does not swim over the screen)
          vec2 q = (px - uP0) / uH; float f = floor(uNow * 11.0), peak = 0.55 + 1.5 * h1(vec2(f, 3.3)) * h1(vec2(f, 8.1));
          vec2 n1 = vec2(n3(vec3(q * 3.2, f * 1.7)), n3(vec3(q * 3.2 + 11.0, f * 1.7 + 4.0))) * 2.0 - 1.0;
          vec2 n1b = vec2(n3(vec3(q * 9.0 + 3.0, f * 2.3)), n3(vec3(q * 9.0 + 17.0, f * 2.3))) * 2.0 - 1.0;
          vec2 blk = floor(px / 2.0), n2 = vec2(h1(blk + f), h1(blk + f + 31.7)) * 2.0 - 1.0;
          vec2 dF = (n1 * 0.7 + n1b * 0.3) * uAmt * peak + n2 * uFray;
          vec2 dL = (vec2(-n1.y, n1.x) * 0.8 + n1b.yx * 0.4) * uAmt * peak * 1.2 + n2.yx * uFray;
          vec4 A = texture2D(tHim, (px + dF) / uRes), B = texture2D(tHim, (px + dL) / uRes), C = texture2D(tHim, (px + dL * 2.3 + vec2(uAmt * 0.7, 0.0)) / uRes);
          vec3 col = B.rgb + C.rgb * 0.18 * uGhost; float a = A.a;
          if (a < 0.003 && col.r + col.g + col.b < 0.003) discard;
          gl_FragColor = vec4(col, a); }` });
    sketch.quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sketch.mat); sketch.quad.frustumCulled = false; sketch.quad.renderOrder = -3.5; sketch.quad.visible = false; scene.add(sketch.quad);
    for (const c of self.parts) sketch.scene.add(c); sketch.scene.add(selfFl.mesh);
    // (into his picture: what is laid over what is there must leave how much of the picture is covered right, and his burning line must not cover at all)
    for (const m of [selfDraw, selfFl.mat]) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; m.needsUpdate = true; }
    for (const m of [selfThin]) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.needsUpdate = true; }
    const sp = (out, P_, cam_, w, h) => { sketch.a.copy(P_).project(cam_); return out.set((sketch.a.x * 0.5 + 0.5) * w, (sketch.a.y * 0.5 + 0.5) * h); };
    sketch.quad.onBeforeRender = (r_, sc_, cam_) => {
      if (sketch.busy) return; sketch.busy = true;
      const prev = r_.getRenderTarget(), xr = r_.xr.enabled, sh = r_.shadowMap.autoUpdate, bw = prev ? prev.width : r_.getDrawingBufferSize(sketch.sz).x, bh = prev ? prev.height : r_.getDrawingBufferSize(sketch.sz).y;
      const w = Math.max(64, bw), h = Math.max(64, bh); if (sketch.rt.width !== w || sketch.rt.height !== h) sketch.rt.setSize(w, h);
      r_.getClearColor(sketch.col); const a0 = r_.getClearAlpha();
      r_.xr.enabled = false; r_.shadowMap.autoUpdate = false; r_.setRenderTarget(sketch.rt); r_.setClearColor(0x000000, 0); r_.clear(); r_.render(sketch.scene, cam_);
      r_.setRenderTarget(prev); r_.setClearColor(sketch.col, a0); r_.xr.enabled = xr; r_.shadowMap.autoUpdate = sh;
      const U = sketch.mat.uniforms; U.uRes.value.set(bw, bh); sp(sketch.p0, sketch.P, cam_, bw, bh); sp(sketch.p1, sketch.b.copy(sketch.P).addScaledVector(cam_.up, sketch.tall), cam_, bw, bh);
      const H = Math.max(8, sketch.p0.distanceTo(sketch.p1)); U.uP0.value.copy(sketch.p0); U.uH.value = H; U.uAmt.value = sketch.amt * H; U.uFray.value = sketch.fray * Math.min(1.5, H / 300); U.uGhost.value = sketch.ghost;
      sketch.busy = false;
    };
  }
  // (world to the lengths of his head, the middle of his face at nothing: for the face drawn on him, and on his shade)
  const headM = new THREE.Matrix4(), hR = V(), hU = V(), hF = V(), hA = V();
  function headInv(out, G) {
    const hb = other.bones?.Head, ht = other.bones?.HeadTop_End; if (!hb || !ht) return false;
    const e = hb.matrixWorld.elements, Fc = B.face; hA.set(e[12], e[13], e[14]); hU.setFromMatrixPosition(ht.matrixWorld).sub(hA); const Lh = hU.length() || 0.3; hU.divideScalar(Lh);
    hF.set(e[8], e[9], e[10]); hF.addScaledVector(hU, -hF.dot(hU)).normalize(); hR.crossVectors(hU, hF);
    hA.addScaledVector(hU, Lh * Fc.up).addScaledVector(hF, Lh * Fc.fwd); const k = Lh * Fc.size * (1 + 0.22 * size.g);
    headM.makeBasis(hR.multiplyScalar(k), hU.multiplyScalar(k), hF.multiplyScalar(k)).setPosition(hA); if (G) headM.premultiply(G);
    out.copy(headM).invert(); return true;
  }
  // ---- his face, painted (blendi, 2026-12-07: "he looks quite cheap, esp with how the eyes and mouth are"; and of a
  // first try with painted grins: "kind of like a halloween decoration, and less like an absolute demon"). So: no
  // mouth at all. In the black of him two blank round eyes and nothing else, dabbed on with a dry brush and drawn again
  // some nine times a second (rows of public/boss/night/eyes.webp, from the bottom: six drawings of them open; six
  // stages of them coming on in the dark; six drawings of them in fury). White paint on black: coloured here.
  // (`&face=0` on the link: none of this, the eyes drawn by sums on his head.) ----
  const faceOn = evilOn && new URLSearchParams(location.search).get('face') !== '0';
  // (blendi, 2026-12-07: "Remove them", of the tall strands on his head. `&mane=1` on the link: they rise again)
  const maneOn = new URLSearchParams(location.search).get('mane') === '1';
  const mask = { row: 0, col: 0, tick: -1, open: 0, blink: 4, shut: 0, laugh: 0, R: V(), U: V(), F: V(), P: V(), C: V(), bx: 0, by: 0, br: 0, bs: 1, force: null };
  const maskTex = faceOn ? new THREE.TextureLoader().load('boss/night/eyes.webp') : null; if (maskTex) { maskTex.colorSpace = THREE.NoColorSpace; maskTex.anisotropy = 8; }
  const maskU = { tFaces: { value: maskTex }, uCell: { value: new THREE.Vector2() }, uOn: { value: 0 }, uGain: { value: 1 }, uRim: { value: new THREE.Color(3.4, 0.16, 0.06) } };
  const maskCard = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: maskU,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform sampler2D tFaces; uniform vec2 uCell; uniform float uOn, uGain; uniform vec3 uRim; varying vec2 vUv;
      void main() {
        float t = texture2D(tFaces, (uCell + clamp(vUv, 0.004, 0.996)) / vec2(6.0, 3.0)).r; t = max(0.0, t - 0.03);
        // (white-hot where the paint is solid; where it thins, at its bristled edge and in its halo, his own red)
        vec3 c = (uRim * pow(t, 0.8) * 1.1 + vec3(5.6, 5.1, 4.5) * smoothstep(0.45, 0.9, t)) * uOn * uGain;
        if (c.r < 0.004) discard; gl_FragColor = vec4(c, 1.0); }` }));
  maskCard.frustumCulled = false; maskCard.matrixAutoUpdate = false; maskCard.matrixWorldAutoUpdate = false; maskCard.renderOrder = -3.3; maskCard.visible = false; if (faceOn) scene.add(maskCard);
  // (the same eyes, on the face of the moon, as he comes)
  const moonEyes = faceOn ? new THREE.Mesh(maskCard.geometry, maskCard.material.clone()) : null;
  if (moonEyes) { moonEyes.material.uniforms.tFaces.value = maskTex; moonEyes.frustumCulled = false; moonEyes.renderOrder = -4.9; moonEyes.visible = false; scene.add(moonEyes); }
  // (how open they are, 0 to 1: shut while he is away, small dim spots when he is struck down or spent, coming on by
  // stages when he comes, and after each blink; and which drawing, held, never blended)
  function maskRuns(realDt, show, now) {
    maskCard.visible = false; if (!faceOn || !show) { mask.open = 0; return; }
    const hb = other.bones?.Head; if (!hb) return;
    const M = B.mask, e = hb.matrixWorld.elements, T = 1.75 * S; mask.P.set(e[12], e[13], e[14]); mask.U.set(e[4], e[5], e[6]).normalize();
    mask.F.set(e[8], e[9], e[10]).normalize(); mask.U.lerp(hF.set(0, 1, 0), M.upright).normalize(); mask.F.addScaledVector(mask.U, -mask.F.dot(mask.U)).normalize();
    // (seen from behind there is no face; and it is turned part of the way to the eye, as a face is drawn)
    mask.C.copy(camera.position).sub(mask.P).normalize(); const on = smooth((mask.F.dot(mask.C) + 0.05) / 0.3);
    mask.P.addScaledVector(mask.F, T * M.fwd).addScaledVector(mask.U, T * M.eyes);
    mask.F.lerp(mask.C, M.toYou).normalize(); mask.R.crossVectors(mask.U, mask.F).normalize(); mask.U.crossVectors(mask.F, mask.R).normalize();
    mask.laugh = Math.max(0, mask.laugh - realDt); mask.blink -= realDt; mask.shut = Math.max(0, mask.shut - realDt);
    const stare = fd.stage === 'final', low = state === 'down' || state === 'spent', fury = !stare && (state === 'turn' || state === 'last' || state === 'fall' || state === 'held' || scare.t >= 0 || wrong.burst > 0 || mask.laugh > 0 || circle > 0.3
      || (state === 'cast' && atk && ['fall', 'moon', 'collapse', 'dive'].includes(atk.kind)) || bg.ray || bg.corona || bg.stars || (arr.on && arr.stood));
    if (mask.blink <= 0 && !fury && !low && !arr.on) { mask.blink = M.blinks[0] + (M.blinks[1] - M.blinks[0]) * R(); mask.shut = 0.13; mask.open = 0.2; }
    const want = ended >= 0 ? clamp(1 - ended / 1.4, 0, 1) : arr.on && !arr.stood ? 0 : mask.shut > 0 ? 0 : low ? 0.42 : 1;
    if (mask.hold != null) mask.open = mask.hold; else mask.open += clamp(want - mask.open, -realDt * 6, realDt * (low ? 2 : M.opens));
    let row = fury && mask.open > 0.95 ? 2 : mask.open > 0.95 ? 0 : 1, col = row === 1 ? Math.round(clamp(mask.open, 0, 1) * 4) : mask.col;
    // (each drawing is another of the six, set down a little out of the last one's place)
    const tick = Math.floor(now * M.redraws); if (tick !== mask.tick) { mask.tick = tick; if (row !== 1) { let c2 = Math.floor(R() * 6); if (c2 === mask.col) c2 = (c2 + 1) % 6; col = c2; }
      mask.bx = (R() - 0.5) * 0.03; mask.by = (R() - 0.5) * 0.03; mask.br = (R() - 0.5) * 0.06; mask.bs = 1 + (R() - 0.5) * 0.06; }
    if (mask.force) { row = mask.force[0]; col = mask.force[1]; }
    mask.row = row; mask.col = col; maskU.uCell.value.set(col, row);
    if (mask.open < 0.04 || on <= 0.001) return;
    const W = T * M.wide * (1 + M.grows * size.g) * (row === 2 ? M.fury : 1) * mask.bs, cr = Math.cos(mask.br), sr = Math.sin(mask.br);
    mask.P.addScaledVector(mask.U, mask.by * W).addScaledVector(mask.R, mask.bx * W);
    hR.copy(mask.R).multiplyScalar(cr).addScaledVector(mask.U, sr); hU.copy(mask.U).multiplyScalar(cr).addScaledVector(mask.R, -sr);
    maskCard.matrixWorld.makeBasis(hR.multiplyScalar(W), hU.multiplyScalar(W), mask.F).setPosition(mask.P);
    maskU.uOn.value = on * (low ? 0.6 : 1); maskU.uGain.value = M.gain * (1 + 0.35 * circle + (row === 2 ? 0.25 : 0));
    maskCard.visible = true;
  }
  function selfRuns(realDt) {
    if (!self.parts.length) return;
    for (const o of self.origs) o.visible = false;
    const show = me.shown && !fd.eyes; for (const c of self.parts) c.visible = show; selfFl.mesh.visible = show && !(arr.on && !arr.stood); if (sketch) sketch.quad.visible = show; selfAura.mesh.visible = false; flame.quad.visible = false;
    if (!show) { maskCard.visible = false; self.px = me.x; self.py = me.y; self.pz = me.z; if (fd.eyes && me.shown) maskRuns(realDt, true, performance.now() * 0.001); return; }
    let low = 1e9; for (const n of ['LeftToeBase', 'RightToeBase']) { const b_ = other.bones?.[n]; if (b_) low = Math.min(low, b_.matrixWorld.elements[13]); } if (low > 1e8) low = me.y;
    const tall = 1.75 * S, now = performance.now() * 0.001, hit = Math.min(1, struck), down = state === 'down';
    selfU.uNow.value = now; selfU.uFeet.value = low - 0.1 * S; selfU.uTall.value = tall; selfU.uInk.value = arr.on ? 1 : 0; selfU.uOn.value = ended >= 0 ? clamp(1 - ended / 1.8, 0, 1) : arr.on ? arr.written : 1;
    selfU.uHurt.value += ((down ? 0.5 : 0) - selfU.uHurt.value) * Math.min(1, realDt * 8);
    selfU.uFace.value = faceOn ? 0 : (down ? 0.4 : 1) * (0.92 + 0.08 * Math.sin(now * 7)) * (1 + 0.5 * circle);
    maskRuns(realDt, true, now);
    selfU.uStroke.value = faceOn && !(arr.on && !arr.folded) ? (down ? 0.5 : 1) * (ended >= 0 ? clamp(1 - ended / 1.2, 0, 1) : 1) : 0; selfU.uBodyEyes.value = faceOn ? 0 : 1;
    selfU.uWrong.value = wrongNow() * (ended >= 0 ? 0 : 1); selfU.uBulge.value = faceOn && !(arr.on && !arr.folded) ? B.lumps * B.mass * selfU.uWrong.value * (0.8 + 0.7 * Math.min(1, wrong.burst * 3)) : 0; selfU.uStatic.value = selfU.uWrong.value * Math.min(1, 0.14 + (wrong.burst > 0 ? 0.86 : 0) + 0.5 * hit); (other.bones?.Spine1 ?? other.bones?.Hips)?.getWorldPosition(selfU.uMid.value); selfU.uRight.value.set(1, 0, 0).applyQuaternion(camera.quaternion); selfU.uUp.value.set(0, 1, 0).applyQuaternion(camera.quaternion);
    if (sketch) { const g_ = selfU.uWrong.value, burst = Math.max(0, selfU.uStatic.value - 0.14 * g_); (other.bones?.Spine1 ?? other.bones?.Hips)?.getWorldPosition(sketch.P);
      sketch.tall = tall; sketch.amt = 0.004 * g_ + 0.034 * burst; sketch.fray = 0.3 * g_ + 1.3 * burst; sketch.ghost = burst; sketch.mat.uniforms.uNow.value = now;
      sketch.quad.position.copy(sketch.P); sketch.quad.quaternion.copy(camera.quaternion); sketch.quad.scale.setScalar(5 * tall); }
    const rag = tall * (0.01 + 0.012 * hit) * (1 + 0.4 * size.g), wild = 1 + 0.5 * circle + 0.8 * hit + 0.1 * size.g;
    for (const m of [selfPre, selfDraw, selfThin]) m.uniforms.uRag.value = rag;
    selfThin.uniforms.uPush.value = 0.0065 * tall; selfThin.uniforms.uGain.value = 1.5 * (1 + 1.5 * hit + 0.6 * circle);
    // (his flames: tongues of black with a burning edge, standing on his head, shoulders, arms and back and hanging
    // from his feet as a torn hem; they stream out behind him as he flies)
    { const k = Math.min(1, realDt * 9), ivx = (me.x - self.px) / Math.max(1e-3, realDt), ivy = (me.y - self.py) / Math.max(1e-3, realDt), ivz = (me.z - self.pz) / Math.max(1e-3, realDt);
      if (Math.hypot(ivx, ivz) < 200) { self.vx += (ivx - self.vx) * k; self.vy += (ivy - self.vy) * k; self.vz += (ivz - self.vz) * k; } self.px = me.x; self.py = me.y; self.pz = me.z;
      const A = selfFl.A, D = selfFl.D, Wd = selfFl.Wd, sp = Math.hypot(self.vx, self.vy, self.vz), lean = Math.min(1.6, sp * 0.06), longer = 1 + Math.min(2.2, sp * 0.05) / size.k;
      // (in his static his flames are held with the drawing, and at each new drawing they are other flames: longer, shorter, thrown aside)
      // (held by what is drawn of them, not where: they were held in the air while he flew on, and lay behind him as loose black pieces)
      const st = selfU.uStatic.value, rough = st > 0.3, tick = Math.floor(now * 11), hr = (a, k) => { const x = Math.sin(a * 127.1 + k * 311.7 + tick * 74.7) * 43758.5453; return x - Math.floor(x); }, heldNow = false;
      if (!heldNow) FLAMES.forEach((F_, i) => { const b_ = other.bones?.[F_[0]]; if (!b_) { Wd[i * 2] = 0; return; } const e = b_.matrixWorld.elements, h = F_[1] * (F_[7] ? (faceOn && maneOn ? lerp(B.mane[0], B.mane[1], size.g) : 0) : 1) * tall * wild * (0.85 + 0.15 * Math.sin(now * (2.1 + i * 0.37) + i)) * (rough ? 0.5 + 2.2 * hr(i, 1) * hr(i, 2) * st + 0.5 * hr(i, 3) : 1), up = F_[3] ? -1 : 1;
        A[i * 3] = e[12] + F_[4] * tall; A[i * 3 + 1] = e[13] + (F_[5] ?? 0) * tall; A[i * 3 + 2] = e[14] + F_[6] * tall;
        let dx = -self.vx * 0.06 * (sp > 1 ? lean / (sp * 0.06) : 0), dy = up - self.vy * 0.03, dz = -self.vz * 0.06 * (sp > 1 ? lean / (sp * 0.06) : 0); if (rough) { dx += (hr(i, 4) * 2 - 1) * 1.1 * st; dy += (hr(i, 5) * 2 - 1) * 0.5 * st; dz += (hr(i, 6) * 2 - 1) * 1.1 * st; } const dl = Math.hypot(dx, dy, dz) || 1, hh = h * (up > 0 ? longer : 1 + 0.4 * (longer - 1));
        D[i * 3] = dx / dl * hh; D[i * 3 + 1] = dy / dl * hh; D[i * 3 + 2] = dz / dl * hh; Wd[i * 2] = F_[2] * tall * wild * (rough ? 0.6 + 0.9 * hr(i, 7) : 1); });
      selfFl.g.attributes.aAt.needsUpdate = selfFl.g.attributes.aDir.needsUpdate = selfFl.g.attributes.aWs.needsUpdate = true;
      selfFl.mat.uniforms.uNow.value = now; selfFl.mat.uniforms.uOn.value = selfU.uOn.value < 1 ? selfU.uOn.value * selfU.uOn.value : 1; selfFl.mat.uniforms.uGain.value = 1 + 1.5 * hit + 0.5 * circle;
      { const hb_ = other.bones?.Hips?.matrixWorld.elements, hs_ = Math.hypot(self.vx, self.vz), cap_ = Math.min(1.1, hs_ * 0.06) / (hs_ || 1), U = flame.mat.uniforms;
        if (hb_) flame.P.set(hb_[12], hb_[13], hb_[14]); flame.up.set(-self.vx * cap_, 1 - Math.min(0.5, Math.max(0, self.vy) * 0.04), -self.vz * cap_).normalize();
        const L_ = 0.36 * tall * wild * (1 + Math.min(1.3, sp * 0.06)); flame.tall = tall; tongueMat.uniforms.uNow.value = now; U.uNow.value = now; U.uOn.value = selfU.uOn.value; U.uGain.value = 1 + 1.5 * hit + 0.5 * circle;
        flame.quad.position.copy(flame.P); flame.quad.quaternion.copy(camera.quaternion); flame.quad.scale.setScalar(5.5 * tall); }
      const he = other.bones?.Hips?.matrixWorld.elements; if (he) { const a_ = selfAura, hs_ = Math.hypot(self.vx, self.vz), cap_ = Math.min(0.9, hs_ * 0.05) / (hs_ || 1), dx = -self.vx * cap_, dz = -self.vz * cap_, dy = 1, dl = Math.hypot(dx, dy, dz) || 1, hh = 2.5 * tall * wild * (1 + Math.min(0.35, sp * 0.015));
        a_.A[0] = he[12] - dx / dl * 0.55 * tall; a_.A[1] = he[13] - 0.6 * tall; a_.A[2] = he[14] - dz / dl * 0.55 * tall; a_.D[0] = dx / dl * hh; a_.D[1] = dy / dl * hh; a_.D[2] = dz / dl * hh; a_.Wd[0] = 1.25 * tall * wild;
        a_.g.attributes.aAt.needsUpdate = a_.g.attributes.aDir.needsUpdate = a_.g.attributes.aWs.needsUpdate = true;
        a_.mat.uniforms.uNow.value = now; a_.mat.uniforms.uOn.value = selfFl.mat.uniforms.uOn.value; a_.mat.uniforms.uGain.value = selfFl.mat.uniforms.uGain.value; } }
    headInv(selfU.uHead.value, null);
  }
  /** His shade: where it stands, how tall, and how much of it is there. */
  function shadeRuns(dt, realDt) {
    if (!umbra.parts.length) return;
    const Sh = B.shade;
    // (your sun burns it away)
    if (sunOut() && !ecl.on) {
      if (umbra.away <= 0 && umbra.on > 0.4) {
        for (let i = 0; i < 90; i++) { const a_ = R() * 6.283, r = 0.14 * umbra.tall * Math.sqrt(R()), y = groundAt(umbra.x, umbra.z) + R() * umbra.tall; fx.spawn({ kind: i % 3 ? 3 : 1, x: umbra.x + Math.cos(a_) * r, y, z: umbra.z + Math.sin(a_) * r, vx: rnd(3), vy: 2 + 5 * R(), vz: rnd(3), life: 0.8 + 1.2 * R(), size: i % 3 ? [0.5, 0.06] : [0.09, 0.02], colour: i % 3 ? EMBER : HOT, grav: -2, drag: 1.2 }); }
        cue('shadeOut', { p: tmp.set(umbra.x, f.y + umbra.tall * 0.5, umbra.z) });
      }
      umbra.away = Sh.burnt;
    } else umbra.away = Math.max(0, umbra.away - realDt);
    const want = fd.stage === 'lies' || fd.stage === 'final' || umbra.away > 0 || ended >= 0 || (!me.shown && atk?.kind !== 'reap' && !last.on) || state === 'enter' || state === 'away' || hud.you <= 0 ? 0 : shadeTall() > 0 ? 1 : 0;
    const wasOn = umbra.on; umbra.on = clamp(umbra.on + (want ? realDt / Sh.rise : -realDt * (ended >= 0 ? 0.5 : umbra.away > 0 ? 0.9 : 2.2)), 0, 1);
    if (want && wasOn <= 0) { umbra.x = me.x; umbra.z = me.z; umbra.k = shadeTall(); cue('shade', { p: tmp.set(me.x, me.y, me.z) }); }
    if (want) umbra.k += (shadeTall() * (last.on ? B.last.grow : 1) - umbra.k) * Math.min(1, realDt * 0.7);
    last.torn = Math.max(0, last.torn - realDt); const downNow = state === 'down' || ended >= 0 || umbra.away > 0 || last.torn > 0; umbra.hurt += ((downNow ? 1 : 0) - umbra.hurt) * Math.min(1, realDt * (downNow ? 9 : 1.6));
    const show = umbra.on > 0.001 && umbra.k > 0.5;
    for (const c of umbra.parts) c.visible = show;
    for (const e of eyes) e.visible = show;
    if (!show) return;
    // (it stands behind him, away from you, and comes after him slowly)
    // (where his own feet are: he hangs over the place he is told to be)
    let low = 1e9; for (const n of ['LeftToeBase', 'RightToeBase']) { const b_ = other.bones?.[n]; if (b_) low = Math.min(low, b_.matrixWorld.elements[13]); } if (low > 1e8) low = me.y; umbra.low += (low - 0.1 * S - me.y - umbra.low) * Math.min(1, realDt * 5);
    const dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz) || 1, tall = 1.75 * S * umbra.k, off = Sh.behind * tall;
    const wx = me.x + (dx / d) * off, wz = me.z + (dz / d) * off, kk = 1 - Math.exp(-realDt * Sh.after);
    umbra.x += (wx - umbra.x) * kk; umbra.z += (wz - umbra.z) * kk;
    const gy = groundAt(umbra.x, umbra.z) - Sh.sunk * tall;
    umbra.tall = tall;
    shadeG.makeTranslation(umbra.x, gy, umbra.z).multiply(shadeT.makeScale(umbra.k, umbra.k, umbra.k)).multiply(shadeT.makeTranslation(-me.x, -(me.y + umbra.low), -me.z));
    shadeU.uOn.value = smooth(umbra.on); shadeU.uFade.value = Math.min(1, umbra.on * 3) * (ended >= 0 ? umbra.on : 1); shadeU.uNow.value = performance.now() * 0.001; shadeU.uFeet.value = gy; shadeU.uTall.value = tall; shadeU.uHurt.value = umbra.hurt;
    if (evilOn) { for (const m of [shadePre, shadeDraw, shadeWide, shadeThin]) m.uniforms.uRag.value = tall * (0.028 + 0.02 * echo.hot); headInv(shadeU.uHead.value, shadeG); shadeU.uFace.value = smooth((umbra.on - 0.75) / 0.25) * (1 - 0.7 * umbra.hurt) * (0.9 + 0.1 * Math.sin(performance.now() * 0.004)); for (const e of eyes) e.visible = false; }
    shadeWide.uniforms.uPush.value = 0.016 * tall * (1 + 0.5 * echo.hot); shadeThin.uniforms.uPush.value = 0.0045 * tall; shadeWide.uniforms.uGain.value = 0.16 * (1 + 3 * echo.hot); shadeThin.uniforms.uGain.value = 1.25 * (1 + 1.2 * echo.hot);
    // (its eyes: where his are, from his head's bones)
    const hb = other.bones?.Head, ht = other.bones?.HeadTop_End;
    if (hb && ht) {
      const e = hb.matrixWorld.elements; eyeA.set(e[12], e[13], e[14]); eyeUp.setFromMatrixPosition(ht.matrixWorld).sub(eyeA); const Lh = eyeUp.length() || 0.3; eyeUp.divideScalar(Lh);
      eyeF.set(e[8], e[9], e[10]); eyeF.addScaledVector(eyeUp, -eyeF.dot(eyeUp)).normalize(); eyeR.crossVectors(eyeUp, eyeF);
      eyes.forEach((m, i) => { m.position.copy(eyeA).addScaledVector(eyeUp, Lh * B.shade.eye[0]).addScaledVector(eyeF, Lh * B.shade.eye[1]).addScaledVector(eyeR, Lh * B.shade.eye[2] * (i ? 1 : -1)).applyMatrix4(shadeG); m.quaternion.copy(camera.quaternion); m.scale.setScalar(Lh * umbra.k * B.shade.eye[3]); });
      eyeMat.uniforms.uOn.value = smooth((umbra.on - 0.75) / 0.25) * (1 - 0.7 * umbra.hurt) * (0.85 + 0.15 * Math.sin(performance.now() * 0.004));
    }
    // (as he ends, and as your sun burns it: it goes up in embers, all its height)
    if ((ended >= 0 || umbra.away > 0) && umbra.on > 0.03) for (let i = 0; i < 4; i++) { const a_ = R() * 6.283, r = 0.13 * tall * Math.sqrt(R()), y = gy + (0.1 + 0.9 * R()) * tall; fx.spawn({ kind: i ? 3 : 1, x: umbra.x + Math.cos(a_) * r, y, z: umbra.z + Math.sin(a_) * r, vx: rnd(2), vy: 2 + 4 * R(), vz: rnd(2), life: 0.7 + R(), size: i ? [0.45, 0.05] : [0.08, 0.02], colour: i ? EMBER : HOT, grav: -2, drag: 1.1 }); }
    // (smoke at its feet, and as it stands up)
    if (R() < realDt * (umbra.on < 1 ? 40 : 7)) { const a = R() * 6.283, r = 0.16 * tall * Math.sqrt(R()); fx.spawn({ kind: 2, x: umbra.x + Math.cos(a) * r, y: gy + Sh.sunk * tall + 0.3 + R() * 0.12 * tall * umbra.on, z: umbra.z + Math.sin(a) * r, vx: rnd(1.2), vy: 0.8 + 2 * R(), vz: rnd(1.2), life: 1.6 + 1.4 * R(), size: [1.6, 4.5], colour: DARK, drag: 0.8 }); }
  }

  // ---- the meadow's water under his night: it holds the day's sky in it, which would stay pale; it is given his ----
  let waterU = null; scene.traverse((o) => { const u = o.material?.uniforms; if (!waterU && u?.uSkyLow && u?.uSkyHigh && u?.uDeep && u?.uShallow) waterU = u; });
  const waterDay = waterU ? ['uSkyLow', 'uSkyHigh', 'uDeep', 'uShallow'].map((k) => waterU[k].value.clone()) : null;
  const waterNight = [new THREE.Color(0.2, 0.022, 0.02), new THREE.Color(0.045, 0.006, 0.01), new THREE.Color(0.016, 0.003, 0.005), new THREE.Color(0.09, 0.014, 0.014)];
  function waterRuns() { if (!waterU) return; const k = smooth(sky.k / 0.8); ['uSkyLow', 'uSkyHigh', 'uDeep', 'uShallow'].forEach((n, i) => waterU[n].value.copy(waterDay[i]).lerp(waterNight[i], k)); }

  // ---- the moon in the sky, where the day's sun was; and the one that falls ----
  const skyMoon = moons.globe({ sky: true }), skyGlow = moons.corona(0.3), fallMoon = moons.globe(), fallGlow = moons.corona(0.42);
  // ---- his grin in the sky: the night's own red mist, and grinning faces of it. Both are painted (public/boss/night): the dome
  // round the eye lays the mist over the sky and sets the faces at places in it, drifting. A thin mist and one or two faces at
  // first; by the end the whole sky is thick with it and full of them. ----
  // (the faces are not counted out one by one: the sky is laid in three nets, fine, middling and coarse, and each mesh of a net
  // may hold one face, set a little off its middle, of its own size, turned and mirrored its own way: some two hundred of them,
  // most small and far, a few great. Each comes when the fight has gone as far as its own number.)
  const grin = { flare: 0, at: 0, faces: [] };
  const grinTex = (name) => { const t = new THREE.TextureLoader().load(`boss/night/${name}`); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; return t; };
  // (the night's sky is an aurora now (blendi, 2026-12-09, of the faces: "a bit much rn lol, especially considering erebus' face doesn't look like this anymore"; of
  // twelve pictures of other skies he chose the blood aurora, "but the aurora must hold up!"). Curtains of red light hang across the whole sky: a few long sheets that
  // wander and fold, each standing straight up from a ragged foot, white with heat at the foot and dying upward into dark red, in fine rays, burning along some reaches
  // and out along others. Drawn as what it is: the eye's line is followed up through the height the curtains stand in, and what light it passes is added up.
  // `&aurora=0` on the link: none; `&aurora=N`: so much; `&grins=1`: the faces as they were, as well.)
  const AURORA = Number(new URLSearchParams(location.search).get('aurora') ?? 1) || 0, GRINS = /[?&]grins=1/.test(location.search) ? 1 : /[?&]grins=0/.test(location.search) || !maskTex ? 0 : 2;
  // (the faces in the sky are his face as it is now (blendi, 2026-12-10: "fewer and fainter and also more in our new face style"): a few pairs of his own blank
  // eyes, the same drawings as on his head, great and faint, that come on in the dark as he is hurt, are drawn again now and then, blink, and late on burn.
  // `&grins=0`: none; `&grins=1`: the painted grins as they were.)
  // (what its wandering, its rays and its reaches are read from: four smooth fields that repeat, coarse (r, g), fine (b) and between (a))
  const aurTex = (() => { const N = 256, data = new Uint8Array(N * N * 4), per = [8, 8, 64, 16]; let sd = Number(new URLSearchParams(location.search).get('auroraseed') ?? 11) | 0;
    /* (the same sky every time: its fields come from a number, not from chance) */
    const rs = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let c = 0; c < 4; c++) { const P = per[c], g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = rs();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const ax = x / N * P, ay = y / N * P, x0 = Math.floor(ax), y0 = Math.floor(ay); let tx = ax - x0, ty = ay - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        const a = g[(y0 % P) * P + x0 % P], b = g[(y0 % P) * P + (x0 + 1) % P], c2 = g[((y0 + 1) % P) * P + x0 % P], d2 = g[((y0 + 1) % P) * P + (x0 + 1) % P];
        data[(y * N + x) * 4 + c] = Math.round(255 * (a + (b - a) * tx + (c2 - a) * ty + (a - b - c2 + d2) * tx * ty)); } }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const grinU = { tFaces: { value: grinTex('sky-faces.webp') }, tMist: { value: grinTex('sky-mist.webp') }, uT: { value: 0 }, uHeat: { value: 0 }, uGo: { value: 0 }, uAll: { value: 0 }, tAur: { value: aurTex }, uAur: { value: AURORA }, uGrins: { value: GRINS }, tEyes: { value: maskTex }, uSteps: { value: 48 } };
  grin.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.BackSide, uniforms: grinU,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tFaces, tMist, tAur, tEyes; uniform float uT, uHeat, uGo, uAll, uAur, uGrins, uSteps; varying vec3 vDir;
      // the aurora: the light the eye's line passes on its way up through the curtains
      vec3 aurora(vec3 d) {
        if (uAur <= 0.002 || d.y < 0.02) return vec3(0.0);
        int N = int(uSteps); vec3 sum = vec3(0.0); float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), flat_ = length(d.xz);
        // (how far apart on a level sheet two heights' crossings are: a curtain thinner than that would be stepped over, so it is taken as wide as that, and as much fainter)
        float gap = (2.3 / float(N)) / d.y * flat_, sg = max(0.05, 1.5 * gap), thin = sqrt(0.05 / sg);
        for (int i = 0; i < 48; i++) { if (i >= N) break;
          float s = (float(i) + jit) / float(N), h = 0.9 + 2.3 * s; vec2 p = d.xz * (h / d.y); float far = length(p); if (far > 30.0) continue;
          // (the curtains: a few long sheets across the sky that wander and fold)
          vec2 mw = texture2D(tAur, p * 0.031 + vec2(uT * 0.0017, 0.0)).rg - 0.5, fw = texture2D(tAur, p * 0.19 + vec2(0.31, uT * 0.004)).rg - 0.5;
          float v = p.y + mw.x * 2.6 + fw.x * 0.26, u = p.x + mw.y * 1.2 + fw.y * 0.15, k = v / 1.9, id = floor(k), dist = abs(fract(k) - 0.5) * 1.9;
          if (dist > sg * 3.2 + 0.7) continue;
          // (along it: reaches where it burns and reaches where it is out; its fine rays; and its foot, which is not level)
          float act = 0.3 + 0.7 * smoothstep(0.22, 0.5, texture2D(tAur, vec2(u * 0.011 + id * 0.37 + uT * 0.0012, id * 0.21 + 0.1)).a);
          float ray = texture2D(tAur, vec2(u * 0.3 + uT * 0.006, id * 0.13 + uT * 0.0015)).b, rays = 0.18 + 1.9 * ray * ray * ray * 1.6;
          float ss = s - 0.3 * texture2D(tAur, vec2(u * 0.05 + id * 0.5, 0.7 + uT * 0.001)).r - 0.1 * ray; if (ss < 0.0) continue;
          /* (its foot is never finer than the steps can show) */ float up = (exp(-ss * 3.0) + 2.6 * exp(-ss * min(20.0, 0.45 * float(N)))) * smoothstep(0.0, max(0.035, 1.3 / float(N)), ss), sheet = exp(-dist * dist / (2.0 * sg * sg)) * thin + 0.05 * exp(-dist * dist / 0.1);
          vec3 c = mix(vec3(1.0, 0.5, 0.4), vec3(1.0, 0.035, 0.03), smoothstep(0.0, 0.1, ss)); c = mix(c, vec3(0.42, 0.0, 0.07), smoothstep(0.2, 0.9, ss));
          sum += c * sheet * up * act * rays * exp(-far * 0.05); }
        sum *= uAur * 26.0 / float(N) * smoothstep(0.06, 0.2, d.y);
        // (brighter is whiter only at its foot: elsewhere it keeps its red)
        float lum = max(sum.r, 1e-4), soft = (1.0 - exp(-lum * 1.2)) / lum; vec3 o = sum * soft; o.gb += vec2(0.62, 0.5) * smoothstep(1.1, 3.2, lum) * 0.6;
        return o; }
      float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float h2(vec2 p) { return fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
      // one net of faces: cs, the width of its meshes; fill, how many of them hold a face; px, how much of the sky's map one dot of the screen is
      vec4 net(vec2 m, vec2 w, float cs, float seed, float fill, float px, float ml) {
        vec2 g = m / cs + seed * 13.7, id = floor(g), f = fract(g) - 0.5;
        float h = h2(id + seed), ha = h2(id + seed + 5.3), hb = h2(id + seed + 9.1), hc = h2(id + seed + 2.9), hd = h2(id + seed + 4.4);
        if (h > fill) return vec4(0.0);
        float on = smoothstep(0.0, 0.1, uGo + 0.07 - ha * 0.85); if (on < 0.004) return vec4(0.0);
        vec2 c = (vec2(hb, hc) - 0.5) * 0.2; float sz = 0.3 + 0.1 * hd;
        vec2 cm = (id - seed * 13.7 + 0.5 + c) * cs, up = -normalize(cm + vec2(1e-4)); float ja = (ha - 0.5) * 0.8, ca = cos(ja), sa = sin(ja); up = vec2(ca * up.x - sa * up.y, sa * up.x + ca * up.y);
        vec2 p = (f - c) / sz; p = vec2(dot(p, vec2(up.y, -up.x)), dot(p, up)); p += w * 0.2; p *= 1.0 + 0.05 * sin(uT * 0.7 + h * 40.0);
        float r = length(p); if (r > 1.0) return vec4(0.0);
        float ci = floor(hb * 15.99); vec2 uv = vec2(p.x * (hc < 0.5 ? -1.0 : 1.0), p.y) * 0.5 + 0.5;
        vec3 t = textureLod(tFaces, (vec2(mod(ci, 4.0), floor(ci / 4.0)) + clamp(uv, 0.004, 0.996)) / 4.0, clamp(log2(512.0 * px / (2.0 * sz * cs)), 0.0, 5.0)).rgb;
        float rim = 1.0 - smoothstep(0.5, 0.98, r), strong = smoothstep(0.12, 0.6, t.r);
        return vec4(t * on * rim * mix(0.35 + 1.6 * ml, 1.0, strong) * (0.75 + 0.25 * hd) * (0.9 + 0.2 * sin(uT * 1.1 + h * 60.0)), on * rim); }
      // one net of his eyes: a pair of them in some of its meshes (the drawings are public/boss/night/eyes.webp: six across; open, coming on, in fury)
      vec4 eyesNet(vec2 m, vec2 w, float cs, float seed, float fill, float px) {
        vec2 g = m / cs + seed * 13.7, id = floor(g), f = fract(g) - 0.5;
        float h = h2(id + seed), ha = h2(id + seed + 5.3), hb = h2(id + seed + 9.1), hc = h2(id + seed + 2.9), hd = h2(id + seed + 4.4);
        if (h > fill) return vec4(0.0);
        float on = smoothstep(0.0, 0.16, uGo + 0.1 - ha * 0.85); if (on < 0.004) return vec4(0.0);
        vec2 c = (vec2(hb, hc) - 0.5) * 0.3; float sz = 0.27 + 0.08 * hd;
        vec2 cm = (id - seed * 13.7 + 0.5 + c) * cs, up = -normalize(cm + vec2(1e-4)); float ja = (ha - 0.5) * 0.5, ca = cos(ja), sa = sin(ja); up = vec2(ca * up.x - sa * up.y, sa * up.x + ca * up.y);
        vec2 p = (f - c) / sz; p = vec2(dot(p, vec2(up.y, -up.x)), dot(p, up)); p += w * 0.06;
        float pr = length(p * vec2(0.8, 1.25)); if (pr > 1.0) return vec4(0.0);
        // (drawn again some three times a second, each in its own time; shut for a moment now and then; the ones that came first burn at the end)
        float tick = floor(uT * 3.0 + h * 9.0), col = floor(h2(id + tick * 0.37) * 5.99), row = 0.0;
        if (on < 0.97) { row = 1.0; col = floor(on * 5.99); } /* (never the drawings in fury: flames on them read as fireballs coming) */
        float shut = step(0.05, fract(uT * 0.13 + h * 7.0)), t = textureLod(tEyes, (vec2(col, row) + clamp(p * 0.5 + 0.5, 0.004, 0.996)) / vec2(6.0, 3.0), clamp(log2(384.0 * px / (2.0 * sz * cs)), 0.0, 5.0)).r; t = max(0.0, t - 0.03);
        vec3 e = vec3(3.4, 0.16, 0.06) * pow(t, 0.8) * 1.1 + vec3(5.6, 5.1, 4.5) * smoothstep(0.45, 0.9, t);
        // (and the black of him about them: a patch of the sky put out, in which they are)
        return vec4(e * shut * (row == 1.0 ? 1.0 : on) * (0.34 + 0.1 * hd), on * (1.0 - smoothstep(0.25, 1.0, pr))); }
      void main() {
        vec3 d = normalize(vDir); float hor = smoothstep(0.0, 0.1, d.y);
        vec2 m = d.xz / (d.y + 1.0) * 1.5; float px = length(dFdx(m)) + length(dFdy(m));
        if (hor <= 0.0 || uAll <= 0.002) { gl_FragColor = vec4(0.0); return; }
        // (a slow curl that carries the mist and bends the faces a little, so that they are of one air)
        vec3 q = d * 2.2 + vec3(uT * 0.02, -uT * 0.012, uT * 0.016); vec2 w = vec2(n3(q), n3(q + 7.7)) - 0.5;
        vec3 mist = texture2D(tMist, m * 0.8 + w * 0.09 + vec2(uT * 0.004, uT * 0.0025)).rgb * 0.75 + texture2D(tMist, vec2(m.y, -m.x) * 1.5 - w * 0.07 + vec2(-uT * 0.003, uT * 0.005) + 0.37).rgb * 0.55;
        mist += texture2D(tMist, m * 2.7 + w * 0.12 + vec2(uT * 0.006, -uT * 0.004) + 0.61).rgb * 0.4;
        float ml = max(mist.r, 0.0);
        // (the great ones first: where one is, the lesser ones behind it are all but put out, so that none is drawn through another)
vec3 faces = vec3(0.0); float gather = 0.0, hole = 0.0, less = uAur > 0.002 ? 0.4 : 1.0;
        if (uGrins > 1.5) { float high = smoothstep(0.2, 0.36, d.y); vec4 A = eyesNet(m, w, 0.5, 1.0, 0.24, px) * high, B = eyesNet(m + 0.11, w, 0.27, 2.0, 0.09, px) * high; faces = A.rgb + B.rgb; hole = max(A.a, B.a); }
        else if (uGrins > 0.5) { less = 1.0;
          vec4 A = net(m, w, 0.5, 1.0, 0.4, px, ml), B = net(m, w, 0.26, 2.0, 0.6, px, ml), C = net(m + 0.07, w, 0.14, 3.0, 0.68, px, ml), D = net(m + 0.031, w, 0.085, 4.0, 0.66, px, ml);
        float ab = max(A.a, B.a);
          faces = A.rgb + B.rgb * (1.0 - 0.85 * A.a) + C.rgb * (1.0 - 0.85 * ab) * 1.1 + D.rgb * (1.0 - 0.85 * max(ab, C.a)) * 1.15; gather = min(A.a + B.a + C.a + D.a, 1.5); }
        // (the mist is thick now: it lies over the stars and puts most of them out, and a low red hangs even in its gaps)
        float thick = smoothstep(0.0, 0.7, uHeat);
        vec3 col = mist * (0.14 + 2.3 * uHeat) * (0.7 + 0.9 * gather) + vec3(0.085, 0.006, 0.004) * thick * (0.6 + 0.8 * n3(q * 1.7 + 3.1)) + faces * 1.5;
        float veil = thick * (0.5 + 0.3 * min(ml * 2.0, 1.0)) * hor * uAll * less;
        vec3 back = ((col - faces * 1.5) * less * hor + aurora(d) * 1.25) * (1.0 - 0.9 * hole);
        gl_FragColor = vec4((back + faces * 1.5 * hor) * uAll, max(veil, 0.92 * hole * hor * uAll)); }` }));
  grin.mesh.frustumCulled = false; grin.mesh.renderOrder = -7; grin.mesh.visible = false; scene.add(grin.mesh);
  // ---- where he is: a glow behind him that is larger the further off he is, and a mark at the edge of the view when he is out of it ----
  const beacon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uOn; varying vec2 vUv; void main() { float r = length(vUv * 2.0 - 1.0), k = pow(max(0.0, 1.0 - r), 2.2); gl_FragColor = vec4(vec3(1.0, 0.07, 0.035) * k * uOn, 1.0); }' }));
  beacon.frustumCulled = false; beacon.renderOrder = -3.99; beacon.visible = false; scene.add(beacon);
  const where = document.createElement('div');
  where.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;border-left:11px solid transparent;border-right:11px solid transparent;border-bottom:26px solid #ff2a1a;filter:drop-shadow(0 0 10px #ff1a0a) drop-shadow(0 0 2px #000);pointer-events:none;z-index:3;display:none';
  document.body.appendChild(where);
  const chestV = new THREE.Vector3();
  function hideUi() { if (where) where.style.display = 'none'; if (tellEl) tellEl.style.display = 'none'; if (readyEl) readyEl.style.display = 'none'; }
  function whereRuns() {
    const live = me.shown && entered && ended < 0 && hud.you > 0 && scare.t < 0 && begun();
    beacon.visible = live; where.style.display = 'none'; if (!live) return;
    chest(tmp); const far_ = tmp.distanceTo(camera.position);
    beacon.position.copy(tmp).addScaledVector(tmp2.copy(tmp).sub(camera.position).normalize(), 0.6); beacon.quaternion.copy(camera.quaternion); beacon.scale.setScalar(S * (2.6 + 0.16 * far_)); beacon.material.uniforms.uOn.value = clamp((far_ - 6) / 26, 0.12, 0.75);
    tmp2.copy(tmp).applyMatrix4(camera.matrixWorldInverse); tmp.project(camera);
    if (tmp2.z < 0 && Math.abs(tmp.x) < 0.94 && Math.abs(tmp.y) < 0.92) return;
    let dx = tmp2.x, dy = tmp2.y; const l = Math.hypot(dx, dy); if (l < 1e-3) { dx = 0; dy = -1; } else { dx /= l; dy /= l; }
    const hw = innerWidth / 2, hh = innerHeight / 2, t_ = Math.min(hw * 0.93 / Math.max(1e-3, Math.abs(dx)), hh * 0.9 / Math.max(1e-3, Math.abs(dy)));
    where.style.display = 'block'; where.style.transform = `translate(${(hw + dx * t_ - 11).toFixed(1)}px, ${(hh - dy * t_ - 13).toFixed(1)}px) rotate(${Math.atan2(dx, dy).toFixed(3)}rad)`;
  }
  skyMoon.renderOrder = -5; skyGlow.renderOrder = -6; skyMoon.visible = skyGlow.visible = fallMoon.visible = fallGlow.visible = false; fallMoon.frustumCulled = fallGlow.frustumCulled = false; scene.add(skyMoon, skyGlow, fallMoon, fallGlow);
  skyMoon.rotation.set(0.4, 0.8, 0.15); fallMoon.rotation.set(0.4, 0.8, 0.15);   // (the face of it with no two great craters side by side: shots/work/night/moon-faces.mjs)
  for (const m of [skyMoon, fallMoon]) { m.userData.u.uKeyCol.value.set(11, 0.55, 0.3); m.userData.u.uRimCol.value.set(0.7, 0.04, 0.025); m.userData.u.uFillCol.value.set(0.12, 0.1, 0.1); m.userData.u.uDim.value = 0.42; }
  fallGlow.renderOrder = 7; fallGlow.userData.u.uCol.value.set(2.6, 0.16, 0.07);
  // (which way the moon slides on to the sun as he comes, and off it as he ends: across the sky, level)
  const slideWay = V(SUN.z, 0, -SUN.x).normalize();

  // ---- his moon, and the sun it crosses in an eclipse (the game's own sun, zenith.js `makeSun`) ----
  const E = makeSun(air), orb = moons.globe(), orbGlow = moons.corona(0.42);
  for (const o of [E.ball, E.crown, E.halo, orb, orbGlow]) { o.visible = false; o.frustumCulled = false; scene.add(o); }
  orbGlow.renderOrder = 7; orbGlow.userData.u.uCol.value.set(2.6, 0.16, 0.07);
  const keyDir = V(), toEye_ = V();
  // ---- what follows him: he burns away, and his shade fights on alone; what is left of him is an ember where he hung ----
  const ember = moons.globe(); ember.visible = false; ember.frustumCulled = false; ember.userData.u.uKeyCol.value.set(9, 0.6, 0.2); ember.userData.u.uRimCol.value.set(5, 0.4, 0.12); ember.userData.u.uFillCol.value.set(0.5, 0.03, 0.02); ember.userData.u.uDim.value = 0.3; scene.add(ember);
  // ---- the false death ----
  const LOWS = ['Hips', 'Head', 'Spine', 'Spine2', 'LeftFoot', 'RightFoot', 'LeftHand', 'RightHand', 'LeftToeBase', 'RightToeBase', 'LeftLeg', 'RightLeg'];
  function clearAll() {
    lose(); bgOut(); marksOut(true); for (const w of waves) { w.on = false; w.mesh.visible = false; } for (const fl of flicks) flickOff(fl); flicks.length = 0;
    lane.visible = fan.visible = false; sweep.visible = false; rayOut(); if (moon.phase !== 'idle') moonOut(); if (col.mine && hole?.phase === 'open') { col.choked = true; hole.release(); }
  }
  function beginFalse() {
    clearAll(); Object.assign(fd, { on: true, stage: 'lies', t: 0, gone: false }); fd.off.set(0, me.lift, 0); state = 'dead'; atk = null; chained = 0; again = null; me.want = 0; me.vx = me.vz = 0; reach = false; circle = 0; echo.kind = '';
    hud.life = 1; wrong.burst = 0;
    chest(tmp); sprays(tmp, HOT, 60, 12, 1, 0.6, [0.07, 0.018]); smoke(tmp, 10, 0.8 * S, 1.6);
    inkN = 6; white = Math.max(white, 0.5); shake = Math.max(shake, 1.3); zoom = Math.max(zoom, 3.5);
    cue('broken', { p: tmp }); cue('bedOff', {}); cue('roar', { p: tmp, kind: 'death' });
  }
  /** The last of him is gone: he comes to your face. */
  function finale() {
    clearAll(); fd.stage = 'final'; fd.t = 0; fd.cyc = 0; fd.snapped = false; fd.eyes = false; fd.fill = 0; mask.hold = null; fd.d.set(0, 0, 0); fd.off.set(0, 0, 0); fd.from.set(me.x, me.lift, me.z); state = 'final'; atk = null; me.vx = me.vz = 0;
    wrong.burst = 1; shake = Math.max(shake, 0.9); cue('roar', { p: chest(tmp), n: scare.n }); cue('bedOff', {});
  }
  function falseRuns(dt, realDt) {
    const D = B.dead; fd.t += realDt; circle = 0; reach = false;
    if (fd.stage === 'lies') {
      // (he goes over backward, and lies. Nothing moves but what still smoulders in him)
      still(dt);
      // (the lowest of him is brought to the ground: his recorded fall keeps his hips where they were)
      { const g = groundAt(me.x, me.z); let low = 1e9; for (const n of LOWS) { const e = other.bones?.[n]?.matrixWorld.elements; if (e) low = Math.min(low, e[13]); } if (low < 1e8 && fd.t > 0.1) fd.off.y = clamp(fd.off.y + (g + 0.07 * S - low) * Math.min(1, realDt * 12), -1.3 * S, 0.3); me.lift = me.want = fd.off.y; }
      beast.clip = ['standing react death backward', lerp(0.3, 3.55, smooth(clamp(fd.t / D.falls, 0, 1)))];
      if (fd.t > D.falls && R() < 5 * realDt) fx.spawn({ kind: 1, x: me.x + rnd(0.7 * S), y: groundAt(me.x, me.z) + 0.3, z: me.z + rnd(0.7 * S), vx: rnd(0.3), vy: 1 + 1.5 * R(), vz: rnd(0.3), life: 0.8 + 0.6 * R(), size: [0.05, 0.014], colour: EMBER, grav: -1 });
      if (fd.t >= D.lies) { fd.stage = 'up'; fd.t = 0; scareBeat(); cue('bedOn', {}); wrong.burst = 1.2; roar(true); inkN = Math.max(inkN, 3); dark = Math.max(dark, 0.9); }
    } else if (fd.stage === 'up') {
      // (and is up, all at once, and wrong: on all fours, with a little of his life his again)
      const u = clamp(fd.t / D.up, 0, 1); still(dt); face(dt, 12); me.lift = me.want = fd.off.y * (1 - smooth(u * 2)); wrong.burst = Math.max(wrong.burst, 0.5);
      beast.clip = ['beast roar', lerp(B.hunt.roar[0], B.hunt.roar[1], u)];
      hud.life = Math.max(1, B.last.at * B.health * smooth(u));
      if (u >= 1) { fd.stage = 'frenzy'; beast.clip = null; state = 'float'; wait = 0; }
    } else if (fd.stage === 'final') {
      // (he is at you, and all goes dark and red. In it his eyes open. They are there a moment, and shut on his scream; and there is no one)
      const u = clamp(fd.t / D.rush, 0, 1), e = u * u, h = fd.t - D.rush, far = D.near * size.k, T1 = D.shut + D.opens + D.open, shut = h >= T1;
      from_.set(0, 0, -1).applyQuaternion(camera.quaternion); from_.y = 0; if (from_.lengthSq() < 1e-4) from_.set(-Math.sin(walker.yaw), 0, -Math.cos(walker.yaw)); from_.normalize();
      at_.copy(camera.position).addScaledVector(from_, far);
      me.x = lerp(fd.from.x, at_.x, e) + fd.off.x; me.z = lerp(fd.from.z, at_.z, e) + fd.off.z; me.lift = me.want = lerp(fd.from.y, 0, e) + fd.off.y;
      me.yaw = Math.atan2(camera.position.x - me.x, camera.position.z - me.z); mask.blink = 9;
      if (shut) dark = Math.max(dark, 1.5);
      fd.eyes = h >= 0; fd.fill = smooth(clamp(fd.t / D.fill, 0, 1));
      // (his eyes: nothing while the dark fills in; then they open, slowly enough to be seen opening; they are there; and they shut)
      mask.hold = h < 0 ? null : shut ? clamp(1 - (h - T1) / D.closes, 0, 1) : clamp((h - D.shut) / D.opens, 0, 1);
      if (u < 0.3) {
        fd.cyc += realDt / 0.3; beast.clip = ['beast crawl', (fd.cyc % 1) * 0.66]; wrong.burst = Math.max(wrong.burst, 0.4);
        for (let i = 0; i < 3; i++) fx.spawn({ kind: 1, x: me.x + rnd(0.5 * S), y: me.y + R() * S, z: me.z + rnd(0.5 * S), vx: rnd(1), vy: rnd(1), vz: rnd(1), life: 0.2 + 0.2 * R(), size: [0.06, 0.016], colour: HOT });
      } else {
        beast.clip = ['beast roar', B.hunt.roar[0] + 0.35]; wrong.burst = 0;
        // (his eyes: shut as he comes to you and while it is only dark; open; and shut for good on the scream)
        if (u > 0.9 && h < 0) mask.shut = 0.2;
        if (shut && !fd.snapped) { fd.snapped = true; shake = Math.max(shake, 0.9); cue('scare', { n: scare.n, heat: 1 }); }
        if (h >= T1 + D.closes + 0.05) me.shown = false;
      }
      // (it is his face that is brought to where your eyes are: found while it is drawn, and held to while his eyes are shut)
      if (u > 0.3) { const hb = other.bones?.Head?.matrixWorld.elements, mc = maskCard?.visible ? maskCard.matrixWorld.elements : null;
        if (hb && mc) { fd.d.set(mc[12] - hb[12], mc[13] - hb[13], mc[14] - hb[14]); }
        if (hb) { const k = Math.min(1, realDt * 16); fd.off.x += (at_.x - hb[12] - fd.d.x) * k; fd.off.y += (camera.position.y - hb[13] - fd.d.y) * k; fd.off.z += (at_.z - hb[14] - fd.d.z) * k; } }
      if (h >= T1 + D.black) { fd.stage = 'gone'; fd.gone = true; fd.eyes = false; mask.hold = null; me.shown = false; beast.clip = null; ended = 0; state = 'ended'; wrong.burst = 0; dark = Math.max(dark, 1.2); }
    }
  }
  function beginLast() {
    lose(); bgOut(); marksOut(true); lane.visible = fan.visible = false; rayOut(); if (moon.phase !== 'idle') moonOut(); if (col.mine && hole?.phase === 'open') { col.choked = true; hole.release(); }
    last.on = true; last.t = 0; last.next = 2.6; last.n = 0; last.said = 0; last.torn = 0; state = 'last'; atk = null; chained = 0; again = null; me.want = 1.5; reach = false; circle = 0; me.vx = me.vz = 0;
    // (he goes as he will at his end: up in embers. But the night does not lift)
    chest(tmp); for (let i = 0; i < 200; i++) fx.spawn({ kind: i % 4 ? 3 : 1, x: tmp.x + rnd(0.4), y: me.y + 2 * R() * S, z: tmp.z + rnd(0.4), vx: rnd(3), vy: 3 + 12 * R(), vz: rnd(3), life: 1.5 + 2.5 * R(), size: i % 4 ? [0.2, 0.035] : [0.07, 0.02], colour: i % 2 ? EMBER : HOT, grav: 1.5, drag: 0.6 });
    smoke(tmp, 12, 0.6, 2); me.shown = false; dark = Math.max(dark, 1); white = Math.max(white, 0.2); shake = Math.max(shake, 1.2); inkN = 6; zoom = Math.max(zoom, 3);
    umbra.away = 0; echo.kind = '';
    for (const L of lets) if (L.on > 0.5) { sprays(L.g.position, EMBER, 26, 6, 3, 0.7); cue('letOut', { p: L.g.position }); }
    say('What Follows', 3.4); cue('ashes', { p: tmp }); cue('last', { p: tmp });
  }
  function lastRuns(dt, realDt) {
    const La = B.last; last.t += dt; drift(dt, 0.3); me.want = 1.5;
    // (your sun, risen: the shade burns, and the ember with it. It is day)
    if (sunOut() && !ecl.on) { chest(tmp); hud.hit(hud.boss * 6 + 1, 'sun', tmp); sprays(tmp, HOT, 60, 9); end(); return; }
    if (last.said < 1 && last.t > La.hint[0]) { last.said = 1; say('Break the ember', 3); }
    if (last.said < 2 && last.t > La.hint[1]) { last.said = 2; say('Or raise your sun', 4); }
    // (alone, it does what it did after him: its blade, then its lightning, and round again)
    if (umbra.on > 0.95 && !echo.kind) { last.next -= dt; if (last.next <= 0) { last.next = La.every; echo.kind = ['wave', 'walk', 'bolt'][last.n++ % 3]; echo.t = B.echo.after; kick = 1.6; cue('echoTell', { p: tmp.set(umbra.x, f.y + umbra.tall * 0.6, umbra.z) }); } }
    circle = echo.kind ? clamp(1 - echo.t / B.echo.after, 0.2, 1) : 0; reach = Boolean(echo.kind);
  }
  function emberRuns(realDt) {
    ember.visible = last.on && ended < 0; if (!ember.visible) return;
    const now = performance.now() * 0.001, beat = 0.5 + 0.5 * Math.sin(now * 5.2), u = ember.userData.u;
    chest(ember.position); ember.scale.setScalar(0.46 * S * (1 + 0.12 * beat) * (1 + 0.6 * Math.min(1, struck))); ember.rotation.y += realDt * 1.6; ember.rotation.x += realDt * 0.7;
    u.uKeyDir.value.set(0.55, 0.62, 0.2).applyQuaternion(camera.quaternion).normalize(); u.uFillDir.value.set(-0.5, 0.2, 0.84).applyQuaternion(camera.quaternion).normalize(); u.uRimCol.value.set(5 + 6 * beat, 0.4 + 0.5 * beat, 0.12 + 0.15 * beat);
    if (R() < realDt * 26) fx.spawn({ kind: 3, x: ember.position.x + rnd(0.25), y: ember.position.y + rnd(0.25), z: ember.position.z + rnd(0.25), vx: rnd(0.6), vy: 1 + 2.5 * R(), vz: rnd(0.6), life: 0.6 + 0.8 * R(), size: [0.12, 0.02], colour: R() < 0.5 ? EMBER : HOT });
  }
  // ---- the six small moons that go round him: two are lost with every part of the night he loses, the last with him ----
  const lets = [];
  for (let i = 0; i < 6; i++) {
    const g = moons.globe(); g.visible = false; g.userData.u.uKeyCol.value.set(5.5, 0.22, 0.1); g.userData.u.uRimCol.value.set(2.2, 0.1, 0.05); g.userData.u.uFillCol.value.set(0.05, 0.03, 0.03); g.userData.u.uDim.value = 0.3; scene.add(g);
    lets.push({ g, on: 0, gone: false, a: (i / 6) * 6.283, tilt: 0.25 + 0.2 * (i % 3), r: 1.05 + 0.3 * (i % 3), sp: (i % 2 ? 1 : -1) * (1.0 + 0.22 * i), size: 0.1 + 0.03 * (i % 3), y: 0.85 + 0.3 * (i % 3) });
  }
  function letsRun(dt) {
    const keep = ended >= 0 ? 0 : part === 1 ? 6 : part === 2 ? 4 : 2, fast = 1 + 0.5 * (part - 1) + 1.4 * circle, low = state === 'down' || state === 'spent';
    for (let i = 0; i < lets.length; i++) {
      const L = lets[i];
      if (!L.gone && i >= keep && L.on > 0.5) { L.gone = true; sprays(L.g.position, EMBER, 26, 6, 3, 0.7); sprays(L.g.position, HOT, 14, 8, 1, 0.5, [0.05, 0.014]); cue('letOut', { p: L.g.position }); }
      if (L.gone && i < keep) L.gone = false;
      L.out = Math.max(0, (L.out ?? 0) - dt);
      L.on += ((L.gone || L.out > 0 || i >= keep || !me.shown || (arr.on && !arr.folded) ? 0 : 1) - L.on) * Math.min(1, dt * (L.gone || L.out > 0 ? 14 : 4));
      L.a += dt * L.sp * fast * (low ? 0.25 : 1);
      const r = L.r * S * (low ? 1.2 : 1), ty = Math.sin(L.a * 0.5 + i) * L.tilt * r;
      L.g.visible = L.on > 0.02 && !fd.eyes && !fd.gone; if (!L.g.visible) continue;
      L.g.position.set(me.x + Math.cos(L.a) * r, me.y + (low ? 0.4 : L.y) * S + ty * (low ? 0.2 : 1), me.z + Math.sin(L.a) * r); L.flash = Math.max(0, (L.flash ?? 0) - dt * 5); L.g.scale.setScalar(L.size * S * L.on * (1 + 0.5 * L.flash)); L.g.rotation.y += dt * 0.7; L.g.userData.u.uRimCol.value.set(2.2 + 9 * L.flash, 0.1 + 1.2 * L.flash, 0.05 + 0.4 * L.flash);
      const u = L.g.userData.u; u.uKeyDir.value.set(0.55, 0.62, 0.2).applyQuaternion(camera.quaternion).normalize(); u.uFillDir.value.set(-0.5, 0.2, 0.84).applyQuaternion(camera.quaternion).normalize();
    }
  }
  /** His moon, drawn: where, how big, how lit (0 to 1), how much of the red fire is round it. */
  function showMoon(C, Rr, on, fire_ = 1) {
    orb.visible = on > 0; orbGlow.visible = on > 0 && fire_ > 0;
    if (on <= 0) return;
    orb.position.copy(C); orb.scale.setScalar(Rr); orb.rotation.set(0.35, performance.now() * 0.00012, 0.12);
    const u = orb.userData.u; keyDir.set(0.55, 0.62, 0).applyQuaternion(camera.quaternion).add(toEye_.copy(camera.position).sub(C).normalize().multiplyScalar(0.25)).normalize();
    u.uKeyDir.value.copy(keyDir); u.uFillDir.value.set(-0.5, 0.2, 0.84).applyQuaternion(camera.quaternion).normalize();
    orbGlow.position.copy(C); orbGlow.quaternion.copy(camera.quaternion); orbGlow.scale.setScalar(Rr / 0.42); orbGlow.userData.u.uOn.value = on * fire_; orbGlow.userData.u.uNow.value = performance.now() * 0.001;
  }
  function showSun(C, Rr, on, seed, bare = 0) {
    E.ball.visible = E.crown.visible = E.halo.visible = on > 0;
    if (on <= 0) return;
    E.ball.position.copy(C); E.ball.scale.setScalar(Rr); E.ball.rotation.y = performance.now() * 0.0003; E.ball.material.uniforms.uOn.value = 1;
    E.crown.position.copy(C); E.crown.scale.setScalar(Rr * 3); E.crown.quaternion.copy(camera.quaternion); E.crown.material.uniforms.uOn.value = on; E.crown.material.uniforms.uSeed.value = seed; E.crown.material.uniforms.uBare.value = bare;
    E.halo.position.copy(C); E.halo.scale.setScalar(Rr * 6); E.halo.quaternion.copy(camera.quaternion); E.halo.material.uniforms.uOn.value = on * 0.6;
  }
  const sunUp = () => Boolean(zenith && (zenith.phase === 'form' || zenith.phase === 'rise' || zenith.phase === 'aloft'));
  const sunOut = () => Boolean(zenith && (zenith.phase === 'rise' || zenith.phase === 'aloft' || zenith.phase === 'flight'));

  // ---- blows of yours on him ----
  const kept = []; let keptIn = 0;
  const hittable = () => ended < 0 && met && (me.shown || last.on) && state !== 'away' && state !== 'dead' && state !== 'final';
  const lastOn = B.last.at > 0 && !/[?&]last=0/.test(location.search), last = { on: false, t: 0, next: 0, n: 0, said: 0, torn: 0 };
  // (in the meadow his phases still play out — Nightfall at two thirds, Midnight and Moonfall at one third, then his false death —
  // so a single great spell or another boss cannot skip his best moves, without waiting on his black hole or black sun first)
  const floorNow = () => { if (ended >= 0 || fd.on) return 0; if (meadow) { if (part === 1) return B.parts[0] * B.health; if (part === 2) return B.parts[1] * B.health; return !fallen || lastOn ? 1 : 0; } if (part < 2) return 0; if (part === 2 && !seen.hole) return B.parts[1] * B.health + 1; if (part === 3 && !seen.ray) return B.gate * B.health; return lastOn ? 1 : 0; };
  const hitHim = (amount, kind, at) => hud.hit(amount, kind, at, floorNow());
  const at_ = V(), from_ = V(), seg = V(), near = V(), mid = V(), c_ = V(), aim = V(), where_ = V();
  /** The side of his chest that faces a place (where a blow from there is written). */
  const facing = (p) => { chest(at_); from_.copy(p).sub(at_).setY(0); if (from_.lengthSq() > 1e-6) at_.addScaledVector(from_.normalize(), 0.4 * S); return at_; };
  /** How far a place on the ground is from him, less how thick he is (m). */
  const off = (p) => Math.max(0, Math.hypot(p.x - me.x, p.z - me.z) - 0.45 * S);
  function harm(amount, kind, where) {
    if (!hittable() || amount <= 0) return;
    if (time && time.phase !== 'idle') { kept.push([amount, kind, where.clone()]); return; }
    take(amount, kind, where);
  }
  function take(amount, kind, where) {
    if (!hittable()) return;
    if (state === 'fall' && atk && !atk.met) amount = Math.max(1, Math.round(amount * B.take.inFall));
    if (last.on) { amount = Math.min(amount, B.last.blow); last.torn = B.last.torn; last.next = Math.max(last.next, 0.8); shake = Math.max(shake, 0.5); chest(tmp3); sprays(tmp3, HOT, 18, 7, 1, 0.5, [0.06, 0.016]); cue('emberHit', { p: tmp3 }); }
    struck = Math.min(2, struck + 1);
    for (let i = 0; i < 6; i++) fx.spawn({ kind: 1, x: where.x + rnd(0.2), y: where.y + rnd(0.2), z: where.z + rnd(0.2), vx: rnd(5), vy: 1 + 4 * R(), vz: rnd(5), life: 0.3 + 0.3 * R(), size: [0.05, 0.014], colour: HOT, grav: -8, drag: 1.2 });
    const slain = hitHim(amount, kind, where);
    if (slain) { if (frenzy()) finale(); else end(); return; }
    if (atk?.breaks) { atk.taken += amount; if (atk.taken >= B.breaks) broken(); }
  }
  if (spells && !meadow) spells.chains = (look) => fetter(look);
  // (in the meadow, Earth, the Constellation's aim and Vermilion are the meadow's: they go after whatever is nearest, him
  // among the rest, and what they do to him comes to him as to anyone there (erebus-meadow.js `takes`))
  if (earth && !meadow) {
    // (Earth's dragons go after his chest, wherever he is; a bite takes from him)
    const mid = { x: 0, y: 0, z: 0 };
    earth.rival = { get present() { if (!hittable() || !me.shown) return false; chest(aim); mid.x = aim.x; mid.y = aim.y - 1.1; mid.z = aim.z; return true; }, feet: mid, knock() {}, warded() {} };
    earth.impact = (p) => harm(B.take.dragon, 'earth', p);
  }
  if (constellation) {
    if (!meadow) {
    // (your shots go after him; or, while his figure of stars hangs, after whichever of its stars is nearer the middle of your look than he is)
    constellation.target = () => {
      chest(aim);
      if (bg.stars && fig.set > 0) {
        from_.set(0, 0, -1).applyQuaternion(camera.quaternion); let best = from_.dot(at_.copy(aim).sub(camera.position).normalize()), pick = -1;
        for (let i = 0; i < fig.set; i++) if (!fig.gone[i]) { const d = from_.dot(at_.copy(fig.pts[i]).sub(camera.position).normalize()); if (d > best) { best = d; pick = i; } }
        if (pick >= 0) aim.copy(fig.pts[pick]);
      }
      return aim;
    };
    }
    const passed = (a, b, great_, shot) => {
      // (your stars against his: a shot that goes through one of his figure's stars puts it out, and its place on
      // the ground with it; a third of them put out, and the figure is broken)
      if (bg.stars && !shot?.hit) {
        seg.copy(b).sub(a); const l2 = Math.max(1e-6, seg.lengthSq());
        const live = (i) => !fig.gone[i] && marks.some((m) => m.kind === 'star' && m.i === i && !m.locked);
        for (let i = 0; i < fig.set; i++) {
          const u = clamp(near.copy(fig.pts[i]).sub(a).dot(seg) / l2, 0, 1);
          if (near.copy(a).addScaledVector(seg, u).distanceTo(fig.pts[i]) > (great_ ? 1.2 : 0.6)) continue;
          // (a shot that comes where a star has just been put out by another goes on to the nearest that is left)
          let j = i; if (!live(j)) { if (great_) continue; j = -1; let best = 3.4; for (let q = 0; q < fig.set; q++) if (live(q)) { const d = fig.pts[q].distanceTo(fig.pts[i]); if (d < best) { best = d; j = q; } } if (j < 0) continue; }
          const k = marks.findIndex((m) => m.kind === 'star' && m.i === j && !m.locked);
          marks[k].mesh.visible = false; if (marks[k].star) marks[k].star.visible = false; marks.splice(k, 1);
          fig.gone[j] = 1; fig.out = (fig.out ?? 0) + 1; sprays(fig.pts[j], HOT, 16, 6, 1, 0.5, [0.05, 0.014]); sprays(fig.pts[j], EMBER, 10, 4, 3, 0.5); cue('starOut', { p: fig.pts[j] });
          if (shot && !great_) shot.hit = true;
          if (fig.out >= Math.ceil(fig.n / 3)) { harm(B.take.great, 'constellation', where_.copy(fig.pts[j])); if (bg.stars) broken(); return; }
          if (!great_) return;
        }
      }
      if (shot?.hit || !hittable()) return;
      chest(c_); seg.copy(b).sub(a); const u = clamp(near.copy(c_).sub(a).dot(seg) / Math.max(1e-6, seg.lengthSq()), 0, 1);
      if (near.copy(a).addScaledVector(seg, u).distanceTo(c_) >= (great_ ? 1.7 : 1.15) * S) return;
      if (shot) shot.hit = true;
      harm(great_ ? B.take.great : B.take.shot, 'constellation', where_.copy(near));
    };
    if (meadow) chainOn(constellation, 'passed', passed); else constellation.passed = passed;
  }
  if (vermilion && !meadow) {
    vermilion.target = () => chest(aim);
    vermilion.hits = (a, b) => {
      if (!hittable()) return null;
      chest(c_);
      for (const p of [mid.copy(a).lerp(b, 0.5), b]) if (p.distanceTo(c_) < 0.95 * S) return p;
      seg.copy(b).sub(a); const u = clamp(near.copy(c_).sub(a).dot(seg) / Math.max(1e-6, seg.lengthSq()), 0, 1);
      return near.copy(a).addScaledVector(seg, u).distanceTo(c_) < 0.95 * S ? near : null;
    };
    vermilion.wide = (o, v) => v.angleTo(seg.copy(chest(c_)).sub(o));
    let redN = 0;
    vermilion.impact = (p, onHim) => {
      if (!onHim) return; harm(B.take.vermilion, 'red', where_.copy(p));
      // (and his small moons are broken by it, the nearest first: they are back after a while)
      if (++redN % B.lets.shots) return;
      let best = null, bd = 1e9; for (const L of lets) if (L.on > 0.6 && !L.gone && !(L.out > 0)) { const d = L.g.position.distanceToSquared(p); if (d < bd) { bd = d; best = L; } }
      if (best) { best.out = B.lets.back; sprays(best.g.position, EMBER, 22, 6, 3, 0.7); sprays(best.g.position, HOT, 12, 8, 1, 0.5, [0.05, 0.014]); cue('letOut', { p: best.g.position }); }
    };
  }
  const hook = (o, name, fn) => { if (!o) return; if (meadow) chainOn(o, name, fn); else o[name] = fn; };
  hook(blast, 'onImpact', (c, might = 1) => { const d = off(c), [most, least, wide] = B.take.blast; if (d < wide) harm((most + (least - most) * d / wide) * (0.4 + 0.6 * might), 'blast', where_.copy(facing(c))); });
  hook(zenith, 'onLand', ({ at: g, might, reach: far }) => { const d = off(g), wide = far * 1.1, s = B.take.sun; if (d < wide) harm(Math.min(s[2], s[0] + s[1] * might) * (1 - 0.7 * d / wide), 'sun', where_.copy(facing(g))); });
  hook(cleave, 'onCut', (c) => {
    // (its pieces, still close: every further line cuts them again as it went. Seen and heard: it takes nothing more from him)
    if (cutM.on && cutM.t < B.cut.again && !c.shrine) {
      mid.copy(cutM.C).sub(c.eye); const away = mid.dot(c.n);
      if (Math.abs(away) < cutM.R * 0.8 && mid.length() < c.reach + cutM.R * 2 && cutAgain(c.n, -away / cutM.R)) {
        sprays(cutM.C, HOT, cutM.big ? 90 : 40, cutM.big ? 24 : 10, 1, 0.6, [0.08, 0.02]); white = Math.max(white, cutM.big ? 0.2 : 0.06); shake = Math.max(shake, cutM.big ? 1.4 : 0.5); inkN = Math.max(inkN, cutM.big ? 4 : 2); word('Cut', cutM.C); cue('moonCut', { p: cutM.C });
      }
    }
    // (his moon, on its way or still held over him: a line through it cuts it in two. Held, it is small and far: the line need only pass near it)
    if ((moon.phase === 'flight' || moonHeld()) && !c.shrine) {
      mid.copy(moon.C).sub(c.eye); const away = mid.dot(c.n), near = moon.phase === 'flight' ? moon.R * 0.85 : Math.max(moon.R, 1.5) * 1.1;
      if (Math.abs(away) < near && mid.length() < c.reach + moon.R) {
        seg.copy(mid).addScaledVector(c.n, -away); const ang = Math.atan2(seg.dot(c.e2), seg.dot(c.e1)), m = Math.max(moon.R, near) / Math.max(1, seg.length());
        if (ang > Math.min(0, c.theta) - 0.05 - m && ang < Math.max(0, c.theta) + 0.05 + m) cutMoon(c.n, clamp(-away / moon.R, -0.4, 0.4));
      }
    }
    // (his moon, falling: a line through it once it is near enough cuts it in two, and he is thrown out of it)
    if (state === 'fall' && atk?.kind === 'fall' && atk.stage === 'falls' && !c.shrine && fallMoon.visible) {
      mid.copy(atk.P).sub(c.eye); const away = mid.dot(c.n);
      if (Math.abs(away) < atk.R * 0.85 && mid.length() < c.reach + atk.R) {
        seg.copy(mid).addScaledVector(c.n, -away); const ang = Math.atan2(seg.dot(c.e2), seg.dot(c.e1)), m = atk.R / Math.max(1, seg.length());
        if (ang > Math.min(0, c.theta) - 0.05 - m && ang < Math.max(0, c.theta) + 0.05 + m) { cutFall(c.n, -away / atk.R); return; }
      }
    }
    if (!hittable()) return;
    const lo = Math.min(0, c.theta) - 0.05, hi = Math.max(0, c.theta) + 0.05, thick = 0.5 * S;
    for (let k = 1; k <= 9; k++) {
      const y = me.y + 1.9 * S * k / 10;
      mid.set(me.x, y, me.z).sub(c.eye);
      const away = mid.dot(c.n);
      if (Math.abs(away) > thick || mid.length() > c.reach + thick) continue;
      seg.copy(mid).addScaledVector(c.n, -away);
      const ang = Math.atan2(seg.dot(c.e2), seg.dot(c.e1)), m = thick / Math.max(1, seg.length());
      if (ang < lo - m || ang > hi + m) continue;
      harm(c.shrine ? B.take.shrine : B.take.cleave, 'cleave', where_.copy(facing(c.eye)).setY(y)); return;
    }
  });

  // ---- his thrown moon, cut in two by your Cleave: its halves part, laid open, and go by you on either side ----
  const halves = Array.from({ length: 8 }, () => moons.globe({ cut: true }));
  for (const h of halves) { h.visible = false; h.userData.u.uKeyCol.value.set(11, 0.55, 0.3); h.userData.u.uRimCol.value.set(0.7, 0.04, 0.025); h.userData.u.uFillCol.value.set(0.12, 0.1, 0.1); h.userData.u.uDim.value = 0.42; scene.add(h); }
  const cutM = { on: false, t: 0, R: 1, n: V(), v: V(), C: V(), ns: [], offs: [], pcs: [], landed: 0, t0: [] };
  // (the light out of the cut (blendi, 2026-12-09, of the first take of its bleeding, which was a face alight and drops of light: "it still just looks a bit cheap, I was
  // picturing light escaping from the small cracks better, like what would really happen if something bright was sliced like that, then turning to more diffuse as it
  // opens"). Something bright inside, and a hair's width cut through it: its light leaves by the cut alone, a blade of it far out to either side, white, as thin as the cut.
  // As the halves part the same light has a wider way out: the blade is broader, softer and red, and is gone into the glow of the open faces. One for each line through it.)
  const slits = Array.from({ length: 3 }, () => { const u = { uC: { value: V() }, uN: { value: V(0, 1, 0) }, uR: { value: 1 }, uOpen: { value: 0 }, uOn: { value: 0 }, uNow: { value: 0 }, uSeed: { value: R() * 50 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform vec3 uC; uniform vec3 uN; uniform float uR; uniform float uOpen; varying vec2 vU;
        void main() { vec3 toC = normalize(uC - cameraPosition), d = cross(uN, toC); float dl = length(d); d = dl > 0.02 ? d / dl : normalize(cross(toC, vec3(0.0, 1.0, 0.0)));
          vec3 e = normalize(cross(toC, d)); vU = position.xy;
          gl_Position = projectionMatrix * viewMatrix * vec4(uC + d * position.x * uR * 9.0 + e * position.y * uR * (0.5 + 2.2 * uOpen), 1.0); }`,
      fragmentShader: `uniform float uOpen; uniform float uOn; uniform float uNow; uniform float uSeed; varying vec2 vU;
        float h1(float x) { return fract(sin(x * 127.1 + uSeed) * 43758.5453); }
        float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
        void main() {
          // (in the moon's own radii: along the cut, and across it)
          float x = vU.x * 9.0, y = vU.y * (0.5 + 2.2 * uOpen), ax = abs(x), ay = abs(y);
          // (the way out: a hair's width, and wider as it opens; what leaves by it spreads the further it has gone)
          float w = 0.011 + 0.5 * uOpen * uOpen, spread = w * (1.0 + 0.55 * max(0.0, ax - 1.0));
          float line = exp(-(ay * ay) / (spread * spread)), along = (ax < 1.0 ? 1.0 : 1.0 / (1.0 + (ax - 1.0) * (ax - 1.0) * 0.8)) * (1.0 - smoothstep(6.0, 9.0, ax));
          // (it is not even along its length, and it is not still)
          float ray = 0.5 + 0.5 * n1(x * 2.6 + floor(uNow * 14.0) * 7.3) * (0.6 + 0.4 * n1(x * 9.0 - floor(uNow * 14.0) * 3.1));
          // (the same light by a wider way: softer)
          float power = 1.0 / (1.0 + 30.0 * uOpen * uOpen);
          vec3 hot = vec3(1.0, 0.9, 0.8), red = vec3(1.0, 0.085, 0.03);
          vec3 c = mix(hot, red, smoothstep(0.08, 0.6, uOpen)) * line * along * (0.35 + 0.65 * ray) * power * 10.0;
          c += red * exp(-(ay * ay) / (spread * spread * 12.0 + 0.0004)) * along * power * 1.3;
          c += red * exp(-(ay * ay) / (0.1 + 1.6 * uOpen)) * exp(-(ax * ax) / 3.2) * (0.3 + 0.5 * uOpen) * (0.4 + 0.6 * power);
          gl_FragColor = vec4(c * uOn * (1.0 - smoothstep(0.75, 1.0, abs(vU.y))), 1.0); }` }));
    m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m); return m; });
  // (what a piece is: which side of each cut it is on. Found by trying points through the ball: how much of it there is, and where its middle is, which is the way it goes)
  const BALL = []; while (BALL.length < 140) { const x = R() * 2 - 1, y = R() * 2 - 1, z = R() * 2 - 1; if (x * x + y * y + z * z <= 1) BALL.push([x, y, z]); }
  function piece(s, at) { const c = cutM, q = { s, P: V().copy(at), dir: V(), part: 0, down: false }; let n = 0;
    for (const [x, y, z] of BALL) { let inside = true; for (let k = 0; k < s.length && inside; k++) { const m = c.ns[k]; inside = s[k] * (m.x * x + m.y * y + m.z * z - c.offs[k]) >= 0; } if (inside) { n++; q.dir.x += x; q.dir.y += y; q.dir.z += z; } }
    q.part = n / BALL.length; if (n) q.dir.multiplyScalar(1 / n); const l = q.dir.length(); if (l > 0.05) q.dir.multiplyScalar(Math.min(1, l * 2.2) / l); else q.dir.set(0, 0, 0); return q; }
  function cutBegin(at, off = 0) { const c = cutM; c.t0 = [0]; bleedL.beat = 0; c.ns = [V().copy(c.n)]; c.offs = [clamp(off, -0.55, 0.55)]; c.C.copy(at); c.landed = 0; c.pcs = [piece([1], at), piece([-1], at)]; }
  /** Another line through it while its pieces are still close: every piece is cut again as the line went. */
  function cutAgain(n, off) {
    const c = cutM; if (!c.on || c.ns.length >= 3) return false; const nn = V().copy(n).normalize(), o = clamp(off, -0.55, 0.55);
    // (the same line twice leaves nothing to see)
    if (c.ns.some((m, k) => Math.abs(m.dot(nn)) > 0.97 && Math.abs(c.offs[k] * Math.sign(m.dot(nn)) - o) < 0.25)) return false;
    c.ns.push(nn); c.offs.push(o); const next = [];
    for (const q of c.pcs) for (const sg of [1, -1]) { const b = piece([...q.s, sg], q.P); b.down = q.down; if (b.part > 0.012) next.push(b); }
    if (next.length <= c.pcs.length) { c.ns.pop(); c.offs.pop(); return false; }
    c.pcs = next.slice(0, 8); c.t0.push(c.t); return true;
  }
  function cutOut() { cutM.on = false; for (const h of halves) h.visible = false; for (const m of slits) m.visible = false; }
  function cutMoon(n, off = 0) {
    const m = moon, C_ = B.cut, u = Math.min(1, m.t / m.flyT);
    cutM.on = true; cutM.t = 0; cutM.R = m.R; cutM.n.copy(n).normalize(); cutM.big = false;
    // (they go on the way it was going, a little slower, and apart)
    // (cut while he still holds it: its halves have nowhere they were going, and fall where they are)
    if (m.phase === 'flight') cutM.v.copy(m.G).sub(m.from).normalize().multiplyScalar(lerp(B.moon.speed[0], B.moon.speed[1], u) * 0.7); else cutM.v.set(0, 0, 0);
    cutBegin(m.C, off);
    sprays(m.C, HOT, 60, 12, 1, 0.6, [0.07, 0.018]); sprays(m.C, EMBER, 40, 7); white = Math.max(white, 0.1); dark = Math.max(dark, 0.6); shake = Math.max(shake, 0.7); inkN = Math.max(inkN, 4); zoom = Math.max(zoom, 2); if (BLEED > 0) felt.stop = Math.max(felt.stop, 0.14);
    word('Cut', m.C); cue('moonCut', { p: m.C });
    moon.phase = 'idle'; showMoon(m.C, 0, 0);
    // (and it is felt by the one who threw it)
    if (hittable()) { take(C_.takes, 'cleave', chest(tmp)); if (ended < 0 && state !== 'fall' && state !== 'turn') thrownDown(C_.down, ''); }
  }
  function cutFall(n, off = 0) {
    const a = atk, F = B.fall, at = V().copy(a.P);
    cutM.on = true; cutM.t = 0; cutM.R = a.R; cutM.n.copy(n).normalize(); cutM.big = true;
    cutM.v.copy(fallAt.set(a.C.x, a.C.y, a.C.z)).sub(a.P).normalize().multiplyScalar(26);
    cutBegin(a.P, off);
    sprays(at, HOT, 160, 30, 1, 1.0, [0.12, 0.03]); white = Math.max(white, 0.35); dark = Math.max(dark, 1); shake = Math.max(shake, 2.4); inkN = Math.max(inkN, 8); zoom = Math.max(zoom, 5); if (BLEED > 0) felt.stop = Math.max(felt.stop, 0.18);
    word('Cut', at); cue('moonCut', { p: at });
    // (and he is thrown out of it)
    me.x = a.C.x; me.z = a.C.z; inMeadow(me); me.vx = me.vz = 0; me.lift = 34; me.shown = true; fe.k = 0; sky.moonless = true;
    hitHim(F.cut, 'cleave', chest(tmp)); struck = 2;
    if (hud.boss <= 0) end(); else thrownDown(F.stuns, 'Cut');
    fallMoon.visible = fallGlow.visible = false;
  }
  function cutRuns(dt) {
    bleedL.power = Math.max(0, bleedL.power - dt * 1.5);
    if (!cutM.on) return;
    const c = cutM; c.t += dt; let left = 0;
    // (how much it bleeds: at once, and in beats, two close together and a rest, like a heart)
    bleedL.beat += dt * 1.25; const bt = bleedL.beat % 1, thump = Math.exp(-bt * 9) + 0.7 * Math.exp(-Math.max(0, bt - 0.22) * 9) * (bt > 0.22 ? 1 : 0), heart = BLEED * Math.min(1, c.t * 7) * (0.8 + 0.45 * thump); c.C.addScaledVector(c.v, dt); c.C.y -= 6 * c.t * dt;
    for (let i = c.pcs.length; i < halves.length; i++) halves[i].visible = false;
    for (let k = 0; k < slits.length; k++) { const m = slits[k], u = m.material.uniforms, t = c.t - (c.t0[k] ?? 0), on = k < c.ns.length && BLEED > 0 ? 1 - smooth((t - 1.0) / 0.7) : 0; m.visible = on > 0.003; if (!m.visible) continue;
      u.uC.value.copy(c.C).addScaledVector(c.ns[k], c.offs[k] * c.R); u.uN.value.copy(c.ns[k]); u.uR.value = c.R; u.uOpen.value = clamp((t - 0.04) / (c.big ? 1.3 : 0.85), 0, 1); u.uOn.value = on * Math.min(1.5, BLEED); u.uNow.value = performance.now() * 0.001; }
    for (let i = 0; i < c.pcs.length; i++) {
      const q = c.pcs[i], h = halves[i], P = q.P, sgn = q.s[0], share = Math.min(1, q.part * 2); if (q.down) { h.visible = false; continue; }
      P.addScaledVector(c.v, dt).addScaledVector(q.dir, B.cut.parts * (c.big ? 3.2 : 1) * dt * Math.min(1, c.t * 4)); P.y -= 6 * c.t * dt;
      const g = groundAt(P.x, P.z);
      if (c.big && (P.y < g + c.R * 0.3 || c.t > 5)) {
        // (a half of the fallen moon: it comes down to one side of where it was going, and takes nothing)
        q.down = true; h.visible = false; tmp.set(P.x, g + 0.4, P.z); const first = c.landed++ < 2; for (let q = 0, nq = Math.round(30 + 60 * share); q < nq; q++) { const an = R() * 6.283, r = Math.sqrt(R()) * c.R * 0.7, sp = 8 + 22 * R(); fx.spawn({ kind: q % 3 ? 2 : 1, x: P.x + Math.cos(an) * r, y: g + 0.5, z: P.z + Math.sin(an) * r, vx: Math.cos(an) * sp, vy: 5 + 16 * R(), vz: Math.sin(an) * sp, life: 1 + 1.6 * R(), size: q % 3 ? [2, 6] : [0.2, 0.05], colour: q % 3 ? DARK : HOT, grav: q % 3 ? -1 : -9, drag: 0.6 }); }
        fire?.scorch?.(P.x, P.z, c.R * 0.5 * Math.cbrt(share)); shake = Math.max(shake, first ? 2.2 : 1.1); dark = Math.max(dark, 0.7); if (first) cue('fallLands', { p: tmp }); else cue('rock', { p: tmp }); continue;
      }
      if (P.y < g + c.R * 0.3 || c.t > 3) {
        q.down = true; h.visible = false; tmp.set(P.x, g + 0.4, P.z); const cr = c.R * Math.cbrt(share), first = c.landed++ < 3;
        sprays(tmp, EMBER, Math.round(15 + 35 * share), 8); sprays(tmp, HOT, Math.round(10 + 20 * share), 10, 1, 0.6, [0.06, 0.016]); ring(tmp, EMBER, 24, 8 * Math.cbrt(share)); smoke(tmp, 6, cr); fire?.scorch?.(P.x, P.z, cr * 0.9); shake = Math.max(shake, 0.5 * share);
        if (world.digs && world.ground(P.x, P.z) > world.water + 0.2) { world.dig(P.x, P.z, Math.max(1.2, cr * 0.8), 0.5 + 0.25 * cr); ruin?.heave?.(P.x, P.z, cr, { sods: 6, clods: 12, power: 0.7 }); }
        if (first) cue('rock', { p: tmp }); continue;
      }
      left++;
      // (each half: the globe kept to its own side of the cut, which opens toward the other as they turn away)
      const tilt = Math.min(0.5, c.t * 0.9); lv2.copy(c.v).normalize();
      h.visible = true; h.position.copy(P); h.scale.setScalar(c.R); h.rotation.y += dt * 0.6 * sgn;
      const u = h.userData.u, us = [u.uCut, u.uCut2, u.uCut3]; u.uCutN.value = q.s.length; u.uCutC.value.set(P.x, P.y, P.z, c.R);
      // (kept to its own side of each cut, which opens toward the others as they turn away)
      for (let k = 0; k < q.s.length; k++) { const nx = lv1.copy(c.ns[k]).multiplyScalar(q.s[k]).addScaledVector(lv2, -tilt * (k ? 0.4 : 1)).normalize(); us[k].value.set(nx.x, nx.y, nx.z, nx.dot(P) + q.s[k] * c.offs[k] * c.R); }
      u.uKeyDir.value.copy(keyDir.set(0.5, 0.7, 0.3).normalize()); u.uFillDir.value.set(-0.4, 0.3, 0.6).normalize(); u.uHeart.value = heart;
      if (heart > 0) {
        // (its light, about it, and on the meadow: at its most as it is cut)
        if (R() < 14 * dt) fx.spawn({ kind: 6, x: P.x, y: P.y, z: P.z, life: 0.22, size: [c.R * 2.5 * Math.sqrt(share), c.R * 2.2 * Math.sqrt(share)], colour: [0.5 * heart, 0.028 * heart, 0.01 * heart] });
        if (left === 1) { bleedL.x = c.C.x; bleedL.y = Math.max(g + 3, P.y); bleedL.z = c.C.z; bleedL.r = c.big ? 110 : 60; bleedL.power = Math.max(bleedL.power, (c.big ? 1.0 : 0.7) * heart * (1 + 0.9 * Math.exp(-c.t * 5))); }
      }
      if (R() < 60 * dt) fx.spawn({ kind: 3, x: P.x + rnd(c.R * 0.6), y: P.y + rnd(c.R * 0.6), z: P.z + rnd(c.R * 0.6), vx: rnd(1), vy: 0.5 + R(), vz: rnd(1), life: 0.6 + 0.5 * R(), size: [0.3, 0.05], colour: EMBER });
    }
    if (!left) cutOut();
  }

  // ---- what is left of the moon that fell: its pieces, lying in the meadow. They are rock: you go round them, and his flicks break on them ----
  const shardPool = Array.from({ length: 7 }, () => { const g = moons.globe({ cut: true }); g.visible = false; g.userData.u.uKeyCol.value.set(5, 0.3, 0.16); g.userData.u.uRimCol.value.set(0.9, 0.05, 0.03); g.userData.u.uFillCol.value.set(0.1, 0.07, 0.07); g.userData.u.uDim.value = 0.4; scene.add(g); return g; });
  const shards = [], sv = V(), sn = V();
  function shardsOut() { for (const sh of shards) { sh.g.visible = false; const i = world.colliders?.indexOf(sh.solid) ?? -1; if (i >= 0) world.colliders.splice(i, 1); } shards.length = 0; }
  /** The moon breaks at `from` (R across): its pieces go out from there and come down round `C`, between `near` and `far` of it. */
  function shardsFall(C, from, near, far) {
    shardsOut(); const n = Math.min(B.fall.shards, shardPool.length), turn0 = R() * 6.283;
    for (let i = 0; i < n; i++) {
      const ang = turn0 + (i / n) * 6.283 + rnd(0.3), r = between(near, far), at = inMeadow({ x: C.x + Math.cos(ang) * r, z: C.z + Math.sin(ang) * r }, 5), Rr = between(B.fall.shard[0], B.fall.shard[1]);
      // (never on you, nor on him)
      if (Math.hypot(at.x - f.x, at.z - f.z) < Rr + 2.5) { at.x += Math.cos(ang) * (Rr + 3); at.z += Math.sin(ang) * (Rr + 3); }
      // (two kinds. Most lie on their round side, laid open: the face they broke at is up, and toward where the moon
      //  was. The rest lie on that face, and are a cratered hump.)
      const open = i % 3 !== 2, out_ = V(at.x - C.x, 0, at.z - C.z).normalize().applyAxisAngle(UPY, rnd(0.7));
      const nn = open ? out_.clone().multiplyScalar(0.55 + 0.25 * R()).setY(-0.8).normalize() : out_.clone().multiplyScalar(0.3).setY(0.95).normalize();
      shards.push({ g: shardPool[i], x: at.x, z: at.z, R: Rr, n: nn, open, off: open ? between(0.05, 0.3) : between(0.2, 0.45), sunk: 0.1 + 0.15 * R(), from: from.clone().add(V(rnd(3), rnd(3), rnd(3))), t: -0.05 * i - 0.1 * R(), secs: between(0.75, 1.25), down: false, spin: rnd(2.2), turn: R() * 6.283, tilt: rnd(0.4), solid: null });
    }
  }
  function shardsRun(dt) {
    for (const sh of shards) {
      const g = groundAt(sh.x, sh.z), rest = sh.open ? g + sh.R * (0.86 - sh.sunk) : g - sh.R * (sh.off * sh.n.y - 0.04); let px = sh.x, py = rest, pz = sh.z;
      if (!sh.down) {
        sh.t += dt; if (sh.t < 0) { sh.g.visible = false; continue; }
        const u = Math.min(1, sh.t / sh.secs), e = u * u * (0.5 + 0.5 * u); px = lerp(sh.from.x, sh.x, e); pz = lerp(sh.from.z, sh.z, e); py = lerp(sh.from.y, rest, e) + Math.sin(u * Math.PI) * 9 * (1 - e);
        sh.turn += dt * sh.spin * 3;
        for (let q = 0; q < 2; q++) if (R() < 70 * dt) fx.spawn({ kind: q ? 2 : 3, x: px + rnd(sh.R * 0.6), y: py + rnd(sh.R * 0.6), z: pz + rnd(sh.R * 0.6), vx: rnd(1), vy: 0.5 + R(), vz: rnd(1), life: q ? 1.4 : 0.7, size: q ? [0.8, 2.4] : [0.4, 0.06], colour: q ? DARK : EMBER });
        if (u >= 1) {
          sh.down = true; sv.set(sh.x, g + 0.4, sh.z);
          sprays(sv, EMBER, 46, 9, 3, 0.9, [0.3, 0.05]); sprays(sv, HOT, 26, 12, 1, 0.6, [0.06, 0.016]); ring(sv, EMBER, 26, 9); smoke(sv, 7, sh.R); fire?.scorch?.(sh.x, sh.z, sh.R * 1.1); ruin?.heave?.(sh.x, sh.z, sh.R, { sods: 6, clods: 14, power: 0.8 });
          shake = Math.max(shake, 0.7); dark = Math.max(dark, 0.3); cue('rock', { p: sv });
          // (it takes nothing from you: where it comes down on you, you are put out from under it, and thrown a little)
          { const dx = f.x - sh.x, dz = f.z - sh.z, d = Math.hypot(dx, dz) || 1; if (d < sh.R + 0.4 && hud.you > 0) { f.x = sh.x + (dx / d) * (sh.R + 0.5); f.z = sh.z + (dz / d) * (sh.R + 0.5); walker.vel.x += (dx / d) * 6; walker.vel.z += (dz / d) * 6; walker.vel.y = Math.max(walker.vel.y, 3.5); walker.grounded = false; } }
          sh.solid = { x: sh.x, z: sh.z, r: (sh.open ? 0.84 : 0.8 * Math.sqrt(1 - sh.off * sh.off)) * sh.R }; world.colliders?.push(sh.solid);
        }
      }
      const G = sh.g; G.visible = true; G.position.set(px, py, pz); G.scale.setScalar(sh.R); G.rotation.set(sh.tilt, sh.turn, 0);
      // (cut: all of it on one side of a plane a little off its middle is kept; the other side is the face it broke at)
      const u = G.userData.u; sn.copy(sh.n); if (!sh.down) sn.applyAxisAngle(UPY, sh.turn).applyAxisAngle(sv.set(1, 0, 0), sh.t * sh.spin * 2.4);
      const w = sn.x * px + sn.y * py + sn.z * pz + sh.off * sh.R; u.uCut.value.set(sn.x, sn.y, sn.z, w); u.uCutC.value.set(px + sn.x * sh.off * sh.R, py + sn.y * sh.off * sh.R, pz + sn.z * sh.off * sh.R, sh.R * Math.sqrt(1 - sh.off * sh.off));
      u.uKeyDir.value.copy(sky.dir); u.uFillDir.value.set(-0.4, 0.3, 0.6).normalize();
    }
  }
  /** Whether something going from one place to another runs into a piece of the moon. */
  function onShard(p) { for (const sh of shards) if (sh.down && Math.hypot(p.x - sh.solid.x, p.z - sh.solid.z) < sh.solid.r && p.y < groundAt(sh.x, sh.z) + sh.R * (sh.open ? 0.8 : 1 - sh.off)) return true; return false; }

  // ---- his moon ----
  const moon = { phase: 'idle', t: 0, R: 0, big: 0, C: V(), G: V(), from: V(), flyT: 1, answer: false, sunT: 0 };
  const moonHeld = () => moon.phase === 'form' || moon.phase === 'rise' || moon.phase === 'aloft';
  function moonThrow(at) {
    const M = B.moon; moon.G.copy(at); moon.from.copy(moon.C);
    moon.flyT = clamp((2 * moon.from.distanceTo(moon.G)) / (M.speed[0] + M.speed[1]), M.flies[0], M.flies[1]); moon.phase = 'flight'; moon.t = 0;
    kick = 1.7; cue('moonThrow', { p: moon.C, big: moon.big });
  }
  function moonOut(spray = true) { if (moon.phase === 'idle') return; if (spray) sprays(moon.C, EMBER, 40, 5); moon.phase = 'idle'; showMoon(moon.C, 0, 0); }
  function moonLand() {
    const M = B.moon, b = moon.big, G = moon.G, wide = lerp(M.wide[0], M.wide[1], b), most = lerp(M.damage[0], M.damage[1], b);
    wideYou(G, wide, most, most * M.edge, M.throw, 'moon');
    white = Math.max(white, 0.08 + 0.12 * b); dark = Math.max(dark, 0.55 + 0.4 * b); shake = Math.max(shake, 0.8 + 0.8 * b); inkN = 4; zoom = Math.max(zoom, 2 + 3 * b);
    sprays(tmp.set(G.x, G.y + 1, G.z), [2.6, 0.5, 0.14], 70 + 60 * b, 9 + 6 * b, 1, 0.8, [0.07, 0.02]);
    ring(G, EMBER, 46, 9 + 8 * b); smoke(G, 7 + 8 * b, wide * 0.6);
    fire?.scorch?.(G.x, G.z, wide * 0.55); if (ruin?.touches?.(tmp, wide * 0.7)) ruin.blast(tmp, wide * 0.8, 2.4);
    // (and the ground keeps where it struck)
    if (world.digs && world.ground(G.x, G.z) > world.water + 0.2) { const r = lerp(2.2, 4.6, b); world.dig(G.x, G.z, r, lerp(1.0, 2.3, b)); ruin?.heave?.(G.x, G.z, r, { sods: 12, clods: 26, power: 1 }); }
    cue('moonLand', { p: G, big: b });
    moonOut(false);
  }
  function moonRuns(dt) {
    if (moon.phase === 'idle') return;
    const m = moon, M = B.moon; m.t += dt;
    if (m.phase === 'form') { tip(m.C); m.R = lerp(0.15, 0.6, smooth(m.t / M.form)); m.C.y += 0.4 + m.R; if (m.t >= M.form) { m.phase = 'rise'; m.t = 0; m.from.copy(m.C); } }
    else if (m.phase === 'rise') { const u = smooth(m.t / M.rise); m.C.set(me.x, lerp(m.from.y, me.y + 8.5, u), me.z); m.R = lerp(0.6, M.size[0], u); if (m.t >= M.rise) { m.phase = 'aloft'; m.t = 0; } }
    else if (m.phase === 'aloft') { m.big = Math.min(1, m.big + dt / M.full); m.R = lerp(M.size[0], M.size[1], m.big); m.C.set(me.x, me.y + 8.5 + m.R * 0.6 + Math.sin(m.t * 1.3) * 0.15, me.z); }
    else if (m.phase === 'flight') { const u = Math.min(1, m.t / m.flyT), e = u * u * (0.55 + 0.45 * u); m.C.lerpVectors(m.from, tmp.set(m.G.x, m.G.y + m.R * 0.4, m.G.z), e); m.C.y += Math.sin(u * Math.PI) * 2.5; if (R() < 50 * dt) fx.spawn({ kind: 3, x: m.C.x + rnd(m.R), y: m.C.y + rnd(m.R), z: m.C.z + rnd(m.R), vx: 0, vy: 0.5, vz: 0, life: 0.7, size: [0.22, 0.04], colour: EMBER }); if (u >= 1) { moonLand(); return; } }
    else if (m.phase === 'meet') { const to = zenith.centre, d = m.C.distanceTo(to), step = 46 * dt; if (!sunOut()) moonThrow(tmp.set(f.x, groundAt(f.x, f.z), f.z)); else if (d <= step + zenith.radius * 0.5) { eclipse(); return; } else m.C.addScaledVector(tmp.copy(to).sub(m.C).normalize(), step); }
    // (your sun out while his moon is up: the moon goes to it. Not at once: it is a trial of who gathers the more.
    // When the sun is thrown, to meet it on its way; or when it has hung a while, or his moon is full)
    m.sunT = zenith?.phase === 'aloft' ? m.sunT + dt : 0;
    if (m.phase === 'aloft' && sunOut() && !ecl.on && (zenith.phase === 'flight' || m.sunT > B.eclipse.waits || m.big >= 1)) { m.phase = 'meet'; kick = 1.7; cue('moonThrow', { p: m.C, big: m.big }); }
    if (m.phase !== 'idle') showMoon(m.C, m.R, 1, 1);
  }

  // ---- the eclipse: your sun and his moon, or (great) the moon that falls ----
  const ecl = { on: false, t: 0, P: V(), Rs: 1, Rbig: 1, sun: 0, moon: 0, seed: 0, from: V(), Rm: 1, great: false };
  function eclipse() {
    const X = B.eclipse, big = zenith.grown[1] ?? 0;
    Object.assign(ecl, { on: true, great: false, t: 0, Rs: Math.max(1.2, zenith.radius), sun: 0.3 + 0.7 * clamp(big, 0, 1), moon: 0.3 + 0.7 * moon.big, seed: R() * 40, Rm: moon.R });
    ecl.P.copy(zenith.centre); ecl.from.copy(moon.C); ecl.Rbig = Math.max(X.size, ecl.Rs * 1.15);
    // (your sun is taken from you, and is this one now: it hangs where it was while the moon crosses it)
    if (zenith.phase === 'flight' || zenith.phase === 'after') zenith.clear(); else zenith.drop();
    spells.broken?.(X.cross + X.stands);
    moon.phase = 'idle'; showMoon(moon.C, 0, 0);
    if (state === 'cast' && atk?.kind === 'moon') { atk = null; state = 'held'; rest = X.cross + X.stands + 0.1; circle = 0; }
    say('Eclipse', X.cross + X.stands + 0.4); cue('eclipse', { p: ecl.P });
  }
  function eclipseEnds() {
    const X = B.eclipse, diff = ecl.sun - ecl.moon, P = ecl.P;
    if (ecl.great) {
      // (the moon that fell is broken on your sun: it is he who falls)
      const F = B.fall; me.x = fallAt.x; me.z = fallAt.z; inMeadow(me); me.vx = me.vz = 0; me.lift = 34; me.shown = true; fe.k = 0;
      hitHim(lerp(F.takes[0], F.takes[1], clamp((ecl.sun - 0.3) / 0.7, 0, 1)), 'sun', chest(tmp3)); struck = 2;
      if (hud.boss <= 0) end(); else thrownDown(F.stuns, 'Eclipsed');
      for (let i = 0; i < 260; i++) { const a = R() * 6.283, cz = 2 * R() - 1, sz = Math.sqrt(1 - cz * cz), sp = 12 + 40 * R(); fx.spawn({ kind: i % 3 ? 3 : 1, x: P.x + Math.cos(a) * sz * ecl.Rm * 0.8, y: P.y + cz * ecl.Rm * 0.8, z: P.z + Math.sin(a) * sz * ecl.Rm * 0.8, vx: Math.cos(a) * sz * sp, vy: cz * sp, vz: Math.sin(a) * sz * sp, life: 1.5 + 2.5 * R(), size: i % 3 ? [0.9, 0.12] : [0.3, 0.06], colour: i % 2 ? EMBER : HOT, grav: -3, drag: 0.5 }); }
      fallMoon.visible = fallGlow.visible = false; sky.moonless = true; inkN = 12; shake = Math.max(shake, 3); zoom = Math.max(zoom, 6); shock?.go(P.x, P.y, P.z, 0.7);
      // (its pieces come down round where it was going to land: it was met far up, and far off)
      shardsFall(tmp2.set(fallAt.x, groundAt(fallAt.x, fallAt.z), fallAt.z), P, 7, 24);
    } else if (Math.abs(diff) < X.level) { hurtYou(X.both[0], P.x, P.z, X.throw, 4, 'eclipse'); hitHim(X.both[1], 'sun', chest(tmp3)); if (hud.boss <= 0) end(); else thrownDown(1.6, ''); }
    else if (diff > 0) { hitHim(lerp(X.takes[0], X.takes[1], clamp((diff - X.level) / 0.6, 0, 1)), 'sun', chest(tmp3)); struck = 2; if (hud.boss <= 0) end(); else thrownDown(X.stuns, 'Eclipsed'); }
    else { hurtYou(lerp(X.damage[0], X.damage[1], clamp((-diff - X.level) / 0.6, 0, 1)), P.x, P.z, X.throw, 4, 'eclipse'); if (state === 'held') { state = 'float'; wait = 0.6; } }
    white = 1; shake = Math.max(shake, 1.6); inkN = Math.max(inkN, 4);
    sprays(P, [1.6, 1.3, 0.8], 120, 22, 1, 1.1, [0.09, 0.02]); sprays(P, EMBER, 120, 18, 3, 1.2);
    const right = tmp.set(1, 0, 0).applyQuaternion(camera.quaternion), up = tmp2.set(0, 1, 0).applyQuaternion(camera.quaternion);
    for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.283, c = Math.cos(a), s = Math.sin(a), wx = right.x * c + up.x * s, wy = right.y * c + up.y * s, wz = right.z * c + up.z * s; fx.spawn({ kind: 3, x: P.x + wx * ecl.Rbig, y: P.y + wy * ecl.Rbig, z: P.z + wz * ecl.Rbig, vx: wx * 26, vy: wy * 26, vz: wz * 26, life: 0.9, size: [0.5, 0.08], colour: i % 2 ? [1.7, 1.4, 0.8] : EMBER, drag: 1.2 }); }
    cue('eclipseBurst', { p: P });
    ecl.on = false; showSun(P, 0, 0, 0); showMoon(P, 0, 0);
    orb.userData.u.uKeyCol.value.set(9, 1.0, 0.7); orb.userData.u.uRimCol.value.set(0.5, 0.04, 0.03);
  }
  function eclipseRuns(realDt) {
    if (!ecl.on) return;
    const e = ecl, X = B.eclipse; e.t += realDt;
    const u = smooth(e.t / X.cross), toEye = tmp.copy(camera.position).sub(e.P).normalize();
    const Rnow = lerp(e.Rs, e.Rbig, smooth(e.t / (X.cross * 0.8)));
    showSun(e.P, Rnow, 1 + 1.6 * u, e.seed, 0);
    if (e.great) {
      // (the moon that fell hangs where the sun met it; the sun behind it, a ring of it left round the moon)
      fallMoon.userData.u.uKeyCol.value.set(lerp(11, 0.6, u), lerp(0.55, 0.25, u), lerp(0.3, 0.1, u)); fallMoon.userData.u.uRimCol.value.set(lerp(0.7, 3.2, u), lerp(0.04, 0.9, u), lerp(0.025, 0.14, u));
      E.ball.position.copy(e.P).addScaledVector(toEye, -e.Rm * 1.2); E.crown.position.copy(E.ball.position); E.halo.position.copy(E.ball.position);
    } else {
      const mp = tmp2.copy(e.from).lerp(e.P, u).addScaledVector(toEye, Rnow * 1.4 * u);
      showMoon(mp, lerp(e.Rm, Rnow * 0.9 * (camera.position.distanceTo(mp) / Math.max(1, camera.position.distanceTo(e.P))), u), 1, 1 - u);
      orb.userData.u.uKeyCol.value.set(lerp(9, 0.6, u), lerp(1.0, 0.25, u), lerp(0.7, 0.1, u)); orb.userData.u.uRimCol.value.set(lerp(0.5, 2.6, u), lerp(0.04, 0.7, u), lerp(0.03, 0.12, u));
    }
    dark = Math.max(dark, 0.95 * u);
    if (e.t > X.cross && R() < 40 * realDt) { const a = R() * 6.283, right = V(1, 0, 0).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion), c = Math.cos(a), s2 = Math.sin(a), rr = (e.great ? e.Rm : e.Rbig) * 1.05; fx.spawn({ kind: 3, x: e.P.x + (right.x * c + up.x * s2) * rr, y: e.P.y + (right.y * c + up.y * s2) * rr, z: e.P.z + (right.z * c + up.z * s2) * rr, vx: (right.x * c + up.x * s2) * 3, vy: (right.y * c + up.y * s2) * 3, vz: (right.z * c + up.z * s2) * 3, life: 0.6, size: [0.3, 0.05], colour: [1.7, 1.4, 0.8] }); }
    if (e.t >= X.cross + X.stands * (e.great ? 1.5 : 1)) eclipseEnds();
  }

  // ---- the collapse: the game's own hole in the day, his ----
  const col = { mine: false, was: 'idle', choked: false, swallow: 0, tear: 0 };
  // ---- your Chains: they have him (chains.js) ----
  // Seals open round him, across your look, and a chain from each takes a wrist, an ankle, his chest, his waist; he is hauled up and hangs spread, facing you, and roars.
  // Over the end of it they give one by one: the one under him, his legs, the one over him, and his arms last.
  let rocksDown = 0;   // (for a check: how many of the moonfall's meteorites have landed)
  const fetters = createChains({ scene, fx });
  const fet = { on: false, t: 0, k: 0, yaw: 0, hang: 0, from: 0, roar: 0, jerk: 0, n: 0, gone: 0, w: [0, 0, 0, 0, 0, 0], order: [5, 3, 2, 4, 1, 0], big: [1, 1, 1, 1, 1, 1],
    ports: Array.from({ length: 6 }, () => V()), faces: Array.from({ length: 6 }, () => V()), at: Array.from({ length: 6 }, () => ({ a: V(), b: V(), r: 0.1 })) };
  const FET = [['LeftHand', 'LeftForeArm', 0.7, 0.1], ['RightHand', 'RightForeArm', 0.7, 0.1], ['LeftFoot', 'LeftLeg', 0.6, 0.11], ['RightFoot', 'RightLeg', 0.6, 0.11], ['Neck', 'Spine2', 0.9, 0.2], ['Hips', 'Spine1', 0.5, 0.22]];
  const fQa = new THREE.Quaternion(), fQb = new THREE.Quaternion(), fVa = V(), fVb = V(), fEul = new THREE.Euler();
  fetters.bite = (i) => { shake = Math.max(shake, 0.25); if (i % 2 === 0) { chest(tmp3); cue('chain', { p: tmp3, kind: 'bite', n: i / 2 }); } if (i === 0) { chest(tmp3); harm(B.bind.bite, 'chains', tmp3); } };
  /* (blendi, 2026-12-09, of the 10 s after your hole lets go of him in which they would not take him, with nothing to show it: "Remove the wait". They wait for nothing but their own key now) */
  const fetterable = () => !fet.on && me.shown && !ecl.on && (!fd.on || fd.stage === 'frenzy') /* (blendi, 2026-12-09: they take him in his frenzy too, after he has got up from his death; your hole still does not) */ && hittable() && (state === 'float' || state === 'cast' || state === 'spent' || state === 'down') && atk?.kind !== 'fall';
  /** Your Chains are cast: whether they took him. `look`: the way you look. */
  function fetter(look) {
    if (!fetterable()) return false;
    chest(tmp); tmp2.subVectors(tmp, camera.position); const far = tmp2.length() || 1; if (far > B.bind.from || tmp2.dot(look) / far < B.bind.aim) return false;
    lose(); bgOut(); state = 'bound'; atk = null; chained = 0; again = null; reach = false; circle = 0;
    const P = B.bind, k = S / 1.5, yaw = Math.atan2(f.x - me.x, f.z - me.z), lx = Math.cos(yaw), lz = -Math.sin(yaw), fx_ = Math.sin(yaw), fz = Math.cos(yaw), g = groundAt(me.x, me.z);
    Object.assign(fet, { on: true, t: 0, yaw, from: me.lift, hang: Math.max(me.lift, P.lifts * k), roar: P.bites + 0.25, jerk: P.bites + P.hauls, n: 0, gone: 0 });
    const cy = g + fet.hang + 1.15 * S, put = (i, l, y, fw, big) => { fet.ports[i].set(me.x + lx * l * k + fx_ * fw * k, y, me.z + lz * l * k + fz * fw * k); fet.big[i] = big * k; fet.faces[i].set(me.x - fet.ports[i].x, cy - y, me.z - fet.ports[i].z).normalize(); };
    put(0, 5.2, cy + 3.1 * k, 0.9, 1.25); put(1, -5.2, cy + 3.1 * k, 0.9, 1.25); put(2, 4.1, g + 1.1 * k, -0.7, 1.15); put(3, -4.1, g + 1.1 * k, -0.7, 1.15); put(4, 0.7, cy + 5.4 * k, -2.6, 1.35);
    fet.ports[5].set(me.x, g + 0.45, me.z); fet.faces[5].set(0, 1, 0); fet.big[5] = 2.6 * k;
    fetterBones(); fetters.cast(fet.ports, fet.faces, fet.big); chest(tmp3); cue('chain', { p: tmp3, kind: 'throw' });
    word('Bound', tmp.set(me.x, me.y + 2.6 * S, me.z)); shake = Math.max(shake, 0.4);
    return true;
  }
  /** Where each chain holds him, from his bones as they are. */
  function fetterBones() {
    const b = other.bones, g = size.g; if (!b) return;
    FET.forEach(([n1, n2, part, r], i) => { const o1 = b[n1], o2 = b[n2] ?? b.Spine2 ?? b.Spine, A = fet.at[i]; if (!o1 || !o2) { chest(A.a); A.b.copy(A.a).y += 0.4; A.r = 0.3; return; }
      o1.getWorldPosition(A.a); o2.getWorldPosition(A.b); A.b.lerpVectors(A.a, A.b, part); A.r = r * S * (1 + (i < 2 ? 0.7 : 0.25) * g); });
  }
  /** His body in them: each limb that is held is drawn out toward its seal, and he arches and wrenches at them. */
  function fetterPose(b) {
    const limb = (n, child, to, w, bend) => { const o = b[n], c = b[child]; if (!o || !c || w < 0.002) return;
      o.parent.getWorldQuaternion(fQa).invert(); o.getWorldPosition(fVa); fVa.subVectors(to, fVa).normalize().applyQuaternion(fQa);
      o.quaternion.slerp(fQb.setFromUnitVectors(fVb.copy(c.position).normalize(), fVa), w); c.quaternion.slerp(fQb.setFromEuler(fEul.set(bend, 0, 0)), w); };
    const t = fet.t, wr = 0.5 + 0.5 * Math.sin(t * 9), jit = (i, to) => tmp3.copy(to).add(fVb.set(Math.sin(t * 11 + i * 2.1), Math.sin(t * 13 + i), Math.sin(t * 9.5 + i * 4)).multiplyScalar(0.5 * S));
    limb('LeftArm', 'LeftForeArm', jit(0, fet.ports[0]), fet.w[0], 0.25 * wr); limb('RightArm', 'RightForeArm', jit(1, fet.ports[1]), fet.w[1], 0.25 * (1 - wr));
    // (his legs: half toward their seals, half hanging)
    for (const [i, n, c] of [[2, 'LeftUpLeg', 'LeftLeg'], [3, 'RightUpLeg', 'RightLeg']]) { const o = b[n]; if (!o) continue; o.getWorldPosition(tmp); tmp.y -= 3 * S; tmp.lerp(jit(i, fet.ports[i]), 0.5); tmp2.copy(tmp); limb(n, c, tmp2, fet.w[i] * 0.85, 0.3 + 0.25 * Math.sin(t * 8 + i)); }
    // (his back arches, his head goes back, and he wrenches from side to side)
    const k = fet.k; b.Spine1?.rotateX(-0.22 * k); b.Spine2?.rotateX(-0.2 * k); b.Spine?.rotateY(0.22 * k * Math.sin(t * 7.3)); b.Head?.rotateX(-0.45 * k + 0.12 * k * Math.sin(t * 15)); b.Head?.rotateY(0.3 * k * Math.sin(t * 6.1));
  }
  function fetterRuns(dt) {
    const P = B.bind; fet.t += dt; me.vx = me.vz = 0; me.yaw = turnTo(me.yaw, fet.yaw, 1 - Math.exp(-dt * 9));
    // (hauled up once they have him)
    const u = clamp((fet.t - P.bites) / P.hauls, 0, 1); me.want = me.lift = lerp(fet.from, fet.hang, 1 - (1 - u) ** 3);
    beast.clip = null; beast.pitch = 0; wrong.burst = Math.max(wrong.burst, 0.2);
    fet.roar -= dt; if (fet.roar <= 0) { fet.roar = P.roars; chest(tmp); cue('roar', { p: tmp, kind: fet.n++ % 2 ? 'hunt' : 'hurt', k: size.g }); mask.laugh = 1; shake = Math.max(shake, 0.4); }
    fet.jerk -= dt; if (fet.jerk <= 0) { fet.jerk = P.jerks; fetters.jerk(1); shake = Math.max(shake, 0.2); chest(tmp); cue('chain', { p: tmp, kind: 'haul' }); sprays(tmp, HOT, 8, 5, 1, 0.4, [0.06, 0.016]); }
    // (they give one by one: each reddens, then parts)
    const first = P.holds - P.gives, each = P.gives / 5;
    for (let j = fet.gone; j < 6; j++) { const at = first + j * each, i = fet.order[j]; fetters.strain(i, clamp((fet.t - (at - 0.6)) / 0.6, 0, 1)); }
    while (fet.gone < 6 && fet.t >= first + fet.gone * each) { fetters.snap(fet.order[fet.gone++]); shake = Math.max(shake, fet.gone === 6 ? 0.7 : 0.3); chest(tmp3); cue('chain', { p: tmp3, kind: fet.gone === 6 ? 'free' : 'snap' }); }
    if (fet.gone >= 6) { fetterOff(false); state = 'float'; wait = 0.5; me.want = fly.h; chest(tmp); cue('roar', { p: tmp, kind: 'hunt', k: size.g }); mask.laugh = 1; sprays(tmp, HOT, 26, 9, 1, 0.6, [0.07, 0.018]); word('Free', tmp.set(me.x, me.y + 2.6 * S, me.z)); }
  }
  /** They let go of him: all at once, when he is taken out of them some other way (`all`). */
  function fetterOff(all) { if (!fet.on) return; fet.on = false; pl.rest = B.pull.again; if (all) { for (let i = 0; i < 6; i++) fetters.snap(i); chest(tmp3); cue('chain', { p: tmp3, kind: 'free' }); } }
  /** Each frame, held or not: what of them is still in the air, and how far each limb is given to them. */
  function fettersRun(dt, realDt) {
    if (fet.on && state !== 'bound') fetterOff(true);
    if (fetters.busy) fetterBones();
    let held = 0; for (let i = 0; i < 6; i++) { const on = fet.on && fetters.has(i) ? 1 : 0; held += on; fet.w[i] += (on - fet.w[i]) * (1 - Math.exp(-realDt * 12)); }
    fet.k += ((fet.on ? Math.min(1, held / 3) : 0) - fet.k) * (1 - Math.exp(-realDt * 8));
    fetters.update(dt, fet.at, camera);
  }
  // ---- your black hole: it has him ----
  const pl = { t: 0, roar: 0, tear: 0, cyc: 0, rest: 0, n: 0 };
  const pullable = () => hole && !col.mine && hole.phase === 'open' && hole.grip > 0.35 /* (blendi, 2026-12-09, of the 10 s after your Chains free him in which it would not catch him: "nah the black hole should catch him too") */ && me.shown && !ecl.on && !fd.on && (state === 'float' || state === 'cast' || state === 'spent' || state === 'down') && atk?.kind !== 'fall'
    && Math.hypot(hole.ground.x - me.x, hole.ground.z - me.z) < B.pull.from;
  function seized() {
    lose(); bgOut(); state = 'pulled'; atk = null; chained = 0; again = null; reach = false; circle = 0; Object.assign(pl, { t: 0, roar: 0, tear: 0, cyc: 0, n: 0 });
    word('Caught', tmp.set(me.x, me.y + 2.6 * S, me.z)); shake = Math.max(shake, 0.5);
  }
  function pulledRuns(dt) {
    const P = B.pull, ph = hole.phase, G = hole.ground, dx = G.x - me.x, dz = G.z - me.z, d = Math.hypot(dx, dz) || 1;
    if (ph !== 'open' && ph !== 'shut') {
      // (it has gone off: he is thrown out of it, and down)
      pl.rest = P.again; beast.clip = null; beast.pitch = 0;
      if (ph === 'burst' && !col.mine) { chest(tmp3); harm(P.burst, 'singularity', tmp3); if (state !== 'pulled') return; thrownDown(P.down, 'Torn'); me.vx = -(dx / d) * P.throw; me.vz = -(dz / d) * P.throw; }
      else { state = 'float'; wait = 0.4; }
      return;
    }
    pl.t += dt;
    // (drawn to it, the harder as it shuts; he faces away from it and claws at the ground, and under it he is lifted)
    const v = P.draws * hole.grip * (ph === 'shut' ? 1.4 : 1) * Math.min(1, d / 3), under = smooth(1 - d / 10);
    me.x += (dx / d) * v * dt; me.z += (dz / d) * v * dt; me.vx = me.vz = 0; inMeadow(me); me.want = P.lifts * under;
    me.yaw = turnTo(me.yaw, Math.atan2(-dx, -dz), 1 - Math.exp(-dt * 10));
    pl.cyc += dt * 3.6; beast.clip = ['beast crawl', (pl.cyc % 1) * 0.66]; beast.pitch = 0.3 * under; wrong.burst = Math.max(wrong.burst, 0.3);
    pl.roar -= dt; if (pl.roar <= 0) { pl.roar = P.roars; chest(tmp); cue('roar', { p: tmp, kind: pl.n++ % 2 ? 'hurt' : 'hunt', k: size.g }); mask.laugh = 1; shake = Math.max(shake, 0.5); }
    // (what is torn off him streams up into it)
    { const H = hole.centre, n = Math.round(90 * hole.grip * dt + R()); chest(tmp);
      for (let i = 0; i < n; i++) { const x = tmp.x + rnd(0.8 * S), y = tmp.y + rnd(0.8 * S), z = tmp.z + rnd(0.8 * S), ex = H.x - x, ey = H.y - y, ez = H.z - z, el = Math.hypot(ex, ey, ez) || 1, life = 0.4 + 0.4 * R(), sp = el / life;
        fx.spawn({ kind: i % 3 ? 1 : 2, x, y, z, vx: (ex / el) * sp, vy: (ey / el) * sp, vz: (ez / el) * sp, life, size: i % 3 ? [0.1, 0.02] : [0.7, 0.1], colour: i % 3 ? HOT : DARK, grav: 0, drag: 0.2 }); } }
    if (d < P.tears[0]) { pl.tear += dt; if (pl.tear >= P.tears[2]) { pl.tear = 0; chest(tmp3); harm(P.tears[1], 'singularity', tmp3); if (state !== 'pulled') return; } }
    // (held on him long enough: it shuts of itself)
    if (ph === 'open' && pl.t >= P.holds) hole.release();
  }
  function collapseRuns(dt) {
    if (!hole) return;
    const ph = hole.phase, C_ = B.collapse;
    if (!col.mine) { col.was = ph; return; }
    if (ph === 'open' || ph === 'shut') {
      // (it draws you: the harder the nearer, never so hard that a dash will not take you out of it)
      const dx = hole.ground.x - f.x, dz = hole.ground.z - f.z, d = Math.hypot(dx, dz) || 1;
      if (d < C_.from && hud.you > 0) { const k = (1 - d / C_.from) ** 0.8 * hole.grip * (ph === 'shut' ? 1.5 : 1) * Math.min(1, d / 1.5); walker.shove((dx / d) * C_.draws * k * dt, (dz / d) * C_.draws * k * dt); }
      // (so near it, it takes from you while you stay: the pull is not only a push)
      if (d < C_.tears[0] && hud.you > 0 && hole.grip > 0.5) { col.tear += dt; if (col.tear >= C_.tears[2]) { col.tear = 0; hurtYou(C_.tears[1], hole.ground.x, hole.ground.z, 0, 0, 'collapse'); shake = Math.max(shake, 0.35); } } else col.tear = 0;
      // (and the pull is seen: the meadow's embers and earth torn up all round it and from under you, streaming into it)
      { const g = hole.grip, H = hole.centre, n = Math.round(260 * g * dt + R());
        for (let i = 0; i < n; i++) {
          const near = i % 3 === 0 && d < C_.from, a_ = R() * 6.283, r = near ? 0.6 + 2.2 * R() : 6 + (C_.from - 8) * Math.sqrt(R());
          const x = (near ? f.x : hole.ground.x) + Math.cos(a_) * r, z = (near ? f.z : hole.ground.z) + Math.sin(a_) * r, y = groundAt(x, z) + 0.1 + 0.5 * R();
          const ex = H.x - x, ey = H.y - y, ez = H.z - z, el = Math.hypot(ex, ey, ez) || 1, life = 0.5 + 0.5 * R(), sp = el / life, sw = 0.35 * sp;
          fx.spawn({ kind: i % 4 ? 1 : 3, x, y, z, vx: (ex / el) * sp + (-ez / el) * sw, vy: (ey / el) * sp * 0.9, vz: (ez / el) * sp + (ex / el) * sw, life, size: i % 4 ? [0.11, 0.02] : [0.4, 0.05], colour: i % 5 === 0 ? HOT : EMBER, drag: 0.2 });
        } }
      // (your Explosion gathered by it, or come down in it: swallowed. Both come to nothing.)
      if (blast && (blast.phase === 'gather' || blast.phase === 'fall') && ph === 'open' && Math.hypot(blast.centre.x - hole.ground.x, blast.centre.z - hole.ground.z) < C_.near) {
        col.swallow += dt;
        if (R() < 30 * dt) { const c = blast.centre; fx.spawn({ kind: 1, x: c.x + rnd(4), y: c.y + 6 + rnd(8), z: c.z + rnd(4), vx: (hole.centre.x - c.x) * 0.8, vy: (hole.centre.y - c.y - 8) * 0.8, vz: (hole.centre.z - c.z) * 0.8, life: 0.6, size: [0.1, 0.02], colour: [1.6, 0.6, 0.3] }); }
        if (col.swallow > 0.45 || blast.phase === 'fall') {
          blast.cancel(); spells.broken?.(0.4); col.choked = true; hole.release();
          word('Swallowed', tmp.copy(hole.centre)); cue('swallow', { p: hole.centre });
          if (state === 'cast' && atk?.kind === 'collapse') thrownDown(1.4, '');
        }
      } else col.swallow = 0;
    }
    if (ph !== 'open' && col.was === 'open') seen.hole = true;
    if (ph === 'burst' && col.was !== 'burst') {
      dark = Math.max(dark, 0.9);
      if (!col.choked) { wideYou(hole.ground, C_.wide, C_.damage[0], C_.damage[1], C_.throw, 'collapse', 30); shake = Math.max(shake, 1.2); inkN = 4; }
      else white = Math.max(white, 0.5);
    }
    if (ph === 'idle') { col.mine = false; seen.hole = true; hole.big = 1; }
    col.was = ph;
  }

  // ---- marks on the ground: black lightning, what falls ahead of the moon, the sign he comes out of ----
  const bolts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => makeBolt(scene)), marks = [];
  // (blendi: his lightning is our Zeus's spear's, which is very good, in his colours. So it is drawn by the same hand
  // (stroke.js) to the same recipe as the sky's answer in smite.js: a crooked channel, white-hot with red about it,
  // struck again and again down the one path, each blow a little weaker, forks hanging off it, another channel near
  // it on some blows, and a fern of it running out over the ground and burnt in where it ran)
  const zs = createStrokes(scene, (x, z) => groundAt(x, z), { most: 60, segs: 20000 });
  const ZRED = [3.6, 0.2, 0.1], ZHOT = [3.9, 1.6, 1.2], zeusAll = [], za = V(), zb = V();
  function zflash(z, i) {
    const p = z.p, k = Math.max(0.35, 1 - 0.09 * i), first = i === 0, lasts = first ? 0.17 : 0.07 + 0.05 * R(), wide = (1.5 + 2.6 * p) * k * (first ? 1.9 : 1), C = z.C;
    zs.bolt(z.sky, C, ZRED, null, { wide: wide * 2.3, lasts, amp: 3.2, far: 9, forks: first ? 3 : 1.2, seed: z.seedA });
    zs.bolt(z.sky, C, ZHOT, null, { wide: wide * 0.9, lasts: lasts * 0.9, amp: 3.2, far: 9, forks: 0, seed: z.seedA });
    if (first || R() < 0.45) { zb.set(C.x + rnd(7), 0, C.z + rnd(7)); zb.y = groundAt(zb.x, zb.z); za.copy(z.sky); za.x += rnd(30); za.z += rnd(30);
      zs.bolt(za, zb, ZRED, null, { wide: wide * 0.9, lasts: lasts * 0.8, amp: 3, far: 7, forks: 1.5, seed: first ? z.seedB : 0 }); }
    zs.earth(C, ZRED, { far: (5 + 9 * p) * k, lasts: lasts + 0.06, many: Math.round(6 + 5 * p), wide: 1.6 + 2 * p });
    if (!first) { white = Math.max(white, 0.05 + 0.08 * k * R()); shake = Math.max(shake, 0.25 + 0.35 * k); }
  }
  function zfern(o, p) {
    const arm = (x, z, ang, long, wide, depth) => {
      let far = 0;
      while (far < long) {
        const step = 2.2 + 2.6 * R(); ang += (R() - 0.5) * 0.9;
        const nx = x + Math.cos(ang) * step, nz = z + Math.sin(ang) * step, fade = 1 - far / long;
        za.set(x, groundAt(x, z) + 0.55, z); zb.set(nx, groundAt(nx, nz) + 0.55, nz);
        zs.bolt(za, zb, !depth && far < long * 0.3 ? ZHOT : ZRED, null, { wide: wide * (0.45 + 0.55 * fade), lasts: 0.7 + 0.6 * R() + 0.3 * p, amp: 1.3, bow: 0.4, far: 1, forks: 0 });
        world.mark?.(nx, nz, 0.5 + 0.6 * wide * fade, 0, 0.8);
        if (depth < 2 && R() < 0.45) arm(nx, nz, ang + (R() < 0.5 ? -1 : 1) * (0.5 + 0.6 * R()), (long - far) * (0.45 + 0.25 * R()), wide * 0.62, depth + 1);
        x = nx; z = nz; far += step;
      }
    };
    const n = Math.round(4 + 3 * p), turn = R() * 6.283;
    for (let i = 0; i < n; i++) arm(o.x, o.z, turn + (i + 0.6 * R()) / n * 6.283, (9 + 24 * p) * (0.6 + 0.4 * R()), 1.2 + 1.3 * p, 0);
  }
  /** The sky comes down at a place, as it does down our spear: `p` is how great (0 to 1); `whole`: with the fern over the ground and the sparks. */
  function zeus(at, p = 0.35, whole = true) {
    const z = { C: at.clone(), sky: V(at.x, at.y + 170, at.z), p, seedA: 1 + Math.floor(R() * 1e6), seedB: 1 + Math.floor(R() * 1e6), times: [], n: 0, t: 0 };
    { let t_ = 0; const n = Math.round((whole ? 4 : 2) + 4 * p); for (let i = 0; i < n; i++) { z.times.push(t_); t_ += (0.08 + 0.11 * R()) * (1 + 0.6 * i / n); } }
    zflash(z, 0); zeusAll.push(z);
    if (!whole) return;
    zfern(z.C, p); world.mark?.(at.x, at.z, 3 + 10 * p, 0, 1);
    for (let i = 0, n = Math.round(60 + 240 * p); i < n; i++) { const ang = R() * 6.283, up = 0.15 + 0.85 * R(), sp = (14 + 40 * p) * (0.3 + 0.7 * R());
      fx.spawn({ kind: 5, x: at.x + rnd(1.5), y: at.y + 0.6, z: at.z + rnd(1.5), vx: Math.cos(ang) * sp * (1 - up * 0.6), vy: sp * up, vz: Math.sin(ang) * sp * (1 - up * 0.6), life: 0.35 + 0.6 * R(), size: [0.05, 0.05], colour: R() < 0.4 ? ZHOT : ZRED, alpha: 0.9, rot: 40 + 60 * R() }); }
  }
  function zeusRuns(dt) {
    for (let i = zeusAll.length - 1; i >= 0; i--) { const z = zeusAll[i]; z.t += dt; while (z.n + 1 < z.times.length && z.t >= z.times[z.n + 1]) zflash(z, ++z.n); if (z.n + 1 >= z.times.length) zeusAll.splice(i, 1); }
    zs.update(dt);
  }
  const markGeo = new THREE.PlaneGeometry(2, 2); markGeo.rotateX(-Math.PI / 2);
  const markMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uStar: { value: 0 } },
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uT; uniform float uOn; uniform float uStar; varying vec2 vC; void main() {
      float d = length(vC), a = atan(vC.y, vC.x);
      // (a dark place on the ground that closes in on its middle, a thin lit rim, and ticks round it that count down)
      float pool = (1.0 - smoothstep(0.2, 1.0, d)) * (0.3 + 0.5 * uT), rim = (1.0 - smoothstep(0.0, 0.045, abs(d - (1.0 - 0.55 * uT)))) + 0.6 * (1.0 - smoothstep(0.0, 0.03, abs(d - 0.97)));
      float tick = step(0.5, fract(a * 12.0 / 6.2832)) * (1.0 - smoothstep(0.0, 0.06, abs(d - 0.86))) * step(fract(a / 6.2832 + 0.5), 1.0 - uT);
      // (the sign he comes out of: a crescent in it, turning)
      float cres = uStar * (1.0 - smoothstep(0.0, 0.035, abs(d - 0.5))) * step(0.0, sin(a + uT * 9.0) + 0.35);
      vec3 lit = vec3(2.3, 0.16, 0.08) * (rim + tick + cres) * (0.7 + 0.9 * uT);
      float al = clamp(pool * 0.8 + rim + tick + cres, 0.0, 1.0) * uOn;
      gl_FragColor = vec4(lit, al); }` });
  const markPool = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(markGeo, markMat()); m.frustumCulled = false; m.visible = false; m.renderOrder = 28; scene.add(m); return m; });
  // (where he is over the ground: a dark place under him with a thin red rim, so that what lands on the ground can be laid under him)
  const under = new THREE.Mesh(markGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uOn: { value: 0 } },
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uOn; varying vec2 vC; void main() { float d = length(vC), pool = (1.0 - smoothstep(0.3, 0.95, d)) * 0.6, rim = (1.0 - smoothstep(0.0, 0.04, abs(d - 0.82))) * 0.45; gl_FragColor = vec4(vec3(1.9, 0.12, 0.06) * rim, clamp(pool + rim, 0.0, 1.0) * uOn); }' }));
  under.frustumCulled = false; under.visible = false; under.renderOrder = 27; scene.add(under);
  const pounce = new THREE.Mesh(markGeo, markMat()); pounce.frustumCulled = false; pounce.visible = false; pounce.renderOrder = 27; scene.add(pounce);
  // ---- the corona: the one place the black sun's fire does not reach ----
  // (its shadow on the ground: dark, a rim, and a ring that closes on it from outside as the fire comes)
  const shadeDisc = new THREE.Mesh(markGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uOn: { value: 0 }, uT: { value: 0 }, uNow: { value: 0 } },
    vertexShader: 'varying vec2 vC; void main() { vC = (uv * 2.0 - 1.0) * 3.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uOn; uniform float uT; uniform float uNow; varying vec2 vC; void main() {
      float d = length(vC), a = atan(vC.y, vC.x);
      float pool = (1.0 - smoothstep(0.93, 1.0, d)) * 0.72;
      float rim = 1.0 - smoothstep(0.0, 0.022, abs(d - 1.0));
      // (what comes in on it: one ring, from three times as wide, at its rim as the fire goes off)
      float at = 1.0 + 1.95 * (1.0 - uT), close = (1.0 - smoothstep(0.0, 0.03, abs(d - at))) * step(0.35, fract(a * 20.0 / 6.2832 + uNow * 0.3)) * uT;
      // (outside it the ground is lit, more and more: inside it is not)
      float lit = smoothstep(1.0, 1.08, d) * (1.0 - smoothstep(1.0, 2.9, d)) * (0.08 + 0.55 * uT * uT) * (0.8 + 0.2 * sin(uNow * 9.0 + d * 14.0));
      vec3 col = vec3(2.6, 0.2, 0.08) * (rim * (0.6 + 0.9 * uT) + close * 1.2) + vec3(1.6, 0.1, 0.04) * lit;
      gl_FragColor = vec4(col * uOn, pool * uOn); }` }));
  shadeDisc.frustumCulled = false; shadeDisc.visible = false; shadeDisc.renderOrder = 27; scene.add(shadeDisc);
  const shade = moons.globe(); shade.visible = false; shade.frustumCulled = false; shade.rotation.set(0.9, 2.1, 0.3); scene.add(shade);
  shade.userData.u.uKeyCol.value.set(0.5, 0.03, 0.02); shade.userData.u.uRimCol.value.set(3.2, 0.2, 0.08); shade.userData.u.uFillCol.value.set(0.04, 0.02, 0.02); shade.userData.u.uDim.value = 0.3;
  // (the dark that stands between them: seen most from outside it, along its edge)
  const shadeCol = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1, 1, 40, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uOn: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vH; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * vec3(position.x, 0.0, position.z); vV = cameraPosition - w.xyz; vH = position.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uOn; varying vec3 vN; varying vec3 vV; varying float vH; void main() { float e = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(0.0, 0.0, 0.0, (0.07 + 0.2 * pow(1.0 - clamp(e, 0.0, 1.0), 2.0)) * (1.0 - smoothstep(0.6, 1.0, vH)) * smoothstep(0.0, 0.05, vH) * uOn); }' }));
  shadeCol.frustumCulled = false; shadeCol.visible = false; shadeCol.renderOrder = 8; scene.add(shadeCol);
  const cor = { on: 0, P: V(), from: V(), top: V(), t: 0, spent: true, safe: 0 };
  function coronaOut() { cor.on = 0; cor.spent = true; shadeDisc.visible = shade.visible = shadeCol.visible = false; }
  /** The small moon that cast the shadow is gone (the fire took it, or he was broken). */
  function shadeBreaks() { if (cor.spent) return; cor.spent = true; sprays(shade.position, EMBER, 44, 9, 3, 0.8, [0.2, 0.04]); sprays(shade.position, HOT, 24, 12, 1, 0.5, [0.06, 0.016]); smoke(shade.position, 4, 1); cue('letOut', { p: shade.position }); }
  function coronaRuns(dt) {
    const Co = B.corona, a = bg.corona;
    cor.on += ((a ? 1 : 0) - cor.on) * Math.min(1, dt * (a ? 5 : 2.2));
    if (cor.on < 0.02) { if (shadeDisc.visible) coronaOut(); return; }
    shadeDisc.visible = true; shadeDisc.position.set(cor.P.x, cor.P.y + 0.14, cor.P.z); shadeDisc.scale.setScalar(Co.wide * 3);
    const U = shadeDisc.material.uniforms; U.uOn.value = cor.on; U.uT.value = cor.t; U.uNow.value = performance.now() * 0.001;
    // (the moon goes up from him to its place between the black sun and the ground)
    cor.top.copy(cor.P).addScaledVector(sky.dir, Co.over / Math.max(0.3, sky.dir.y));
    shade.visible = !cor.spent; shadeCol.visible = !cor.spent && cor.t > 0.1;
    if (!cor.spent) {
      const k = smooth((a ? a.t : 1) / 0.9); shade.position.lerpVectors(cor.from, cor.top, k); shade.position.y += Math.sin(k * Math.PI) * 3; shade.scale.setScalar(lerp(0.2, Co.moon, k)); shade.rotation.y += dt * 0.25;
      const u = shade.userData.u; u.uKeyDir.value.copy(sky.dir); u.uFillDir.value.set(-0.5, 0.2, 0.84).applyQuaternion(camera.quaternion).normalize(); u.uRimCol.value.set(3.2 + 8 * cor.t * cor.t, 0.2 + 0.9 * cor.t * cor.t, 0.08 + 0.3 * cor.t * cor.t);
      shadeCol.position.copy(cor.P); shadeCol.quaternion.setFromUnitVectors(UPY, sky.dir); shadeCol.scale.set(Co.wide, cor.top.distanceTo(cor.P), Co.wide); shadeCol.material.uniforms.uOn.value = cor.on * smooth((cor.t - 0.1) / 0.3);
    }
  }
  function beginCorona() {
    const Co = B.corona;
    // (where the shadow is laid: so far from you, to one side of your way to him, and never on him or off the meadow)
    // (nor where a house stands, or stands in the way: it must be a place that can be run to)
    const toHim = Math.atan2(me.x - f.x, me.z - f.z);
    for (let tries = 0; tries < 10; tries++) {
      const ang = toHim + (R() < 0.5 ? 1 : -1) * between(0.5, 1.3 + 0.12 * tries), far = between(Co.far[0], Co.far[1]);
      cor.P.set(f.x + Math.sin(ang) * far, 0, f.z + Math.cos(ang) * far); inMeadow(cor.P, Co.wide + 2); cor.P.y = groundAt(cor.P.x, cor.P.z);
      const built = ruin?.touches?.(tmp.set(cor.P.x, cor.P.y + 1, cor.P.z), Co.wide + 1.5) || ruin?.touches?.(tmp.set((cor.P.x + f.x) / 2, cor.P.y + 1, (cor.P.z + f.z) / 2), 2.5);
      const rocky = shards.some((sh) => Math.hypot(cor.P.x - sh.x, cor.P.z - sh.z) < Co.wide + sh.R);
      if (!built && !rocky && Math.hypot(cor.P.x - f.x, cor.P.z - f.z) > Co.far[0] * 0.7) break;
    }
    cor.spent = false; cor.t = 0; cor.safe = 0; tip(cor.from);
    bg.corona = { t: 0 }; W.corona = Co.every; great = Math.max(great, lerp(B.great[0], B.great[1], clamp((1 - hud.boss / B.health) / 0.8, 0, 1)));
    kick = 1; say('Corona', 2.8); cue('coronaTell', { p: cor.P, secs: Co.tell }); call();
  }
  /** The black sun's ring goes off: all the meadow but the shadow. */
  function coronaBurns() {
    const Co = B.corona, safe = Math.hypot(f.x - cor.P.x, f.z - cor.P.z) < Co.wide;
    if (!safe) hurtYou(Co.damage, f.x + sky.dir.x * 4, f.z + sky.dir.z * 4, Co.throw, 4, 'corona'); else word('Shaded', tmp.set(f.x, f.y + 2.3, f.z));
    white = Math.max(white, 0.32); dark = Math.max(dark, 0.9); shake = Math.max(shake, 1.3); inkN = Math.max(inkN, 3); zoom = Math.max(zoom, 2.5);
    // (the fire goes out from the shadow's edge over all the ground; what was grass is not)
    Object.assign(swept, { t: 0, x: cor.P.x, y: cor.P.y + 0.5, z: cor.P.z, wide: 80, secs: 0.75 });
    for (let i = 0; i < 40; i++) {
      const ang = R() * 6.283, r = 3 + 26 * Math.sqrt(R()), x = f.x + Math.sin(ang) * r, z = f.z + Math.cos(ang) * r; if (Math.hypot(x - cor.P.x, z - cor.P.z) < Co.wide + 0.6) continue;
      const at = tmp2.set(x, groundAt(x, z) + 0.2, z); sprays(at, EMBER, 7, 5, 3, 0.8, [0.34, 0.05]); sprays(at, HOT, 5, 8, 1, 0.6, [0.06, 0.016]);
      if (i < 12) { fire?.scorch?.(x, z, 1.4 + 1.6 * R()); smoke(at, 1, 1.2, 2); }
    }
    for (let i = 0; i < 56; i++) { const ang = (i / 56) * 6.283, x = cor.P.x + Math.cos(ang) * (Co.wide + 0.3), z = cor.P.z + Math.sin(ang) * (Co.wide + 0.3); fx.spawn({ kind: 3, x, y: groundAt(x, z) + 0.2, z, vx: Math.cos(ang) * 9, vy: 2 + 3 * R(), vz: Math.sin(ang) * 9, life: 0.7 + 0.4 * R(), size: [0.4, 0.06], colour: i % 3 ? EMBER : HOT, drag: 1.2 }); }
    for (let i = 0; i < 110; i++) {
      const ang = R() * 6.283, r = 2 + 30 * Math.sqrt(R()), x = f.x + Math.sin(ang) * r, z = f.z + Math.cos(ang) * r; if (Math.hypot(x - cor.P.x, z - cor.P.z) < Co.wide + 0.4) continue;
      fx.spawn({ kind: 3, x, y: groundAt(x, z) + 0.3, z, vx: rnd(1.2), vy: 4 + 7 * R(), vz: rnd(1.2), life: 0.45 + 0.5 * R(), size: [1.1 + 0.9 * R(), 0.15], colour: i % 4 ? EMBER : HOT, drag: 1.6 });
    }
    shock?.go(cor.P.x, cor.P.y + 1, cor.P.z, 0.55); sky.flare = 1;
    cue('corona', { p: cor.P, safe }); shadeBreaks();
  }
  const markFree = () => markPool.find((m) => !marks.some((k) => k.mesh === m)) ?? null;
  const rod = { at: V(), on: false, might: 0.5 };
  function marksBegin(n) {
    const sp = Math.hypot(walker.vel.x, walker.vel.z), ax = sp > 1 ? walker.vel.x / sp : rnd(1), az = sp > 1 ? walker.vel.z / sp : rnd(1);
    for (let i = 0; i < n; i++) {
      const mesh = markFree(); if (!mesh) break;
      // (the first on you; the rest along the way you are going, and round you)
      const o = i === 0 ? [0, 0] : n <= 3 ? [ax * i * 4.6 + rnd(2.2), az * i * 4.6 + rnd(2.2)] : [Math.cos(i * 1.571 + (i > 4 ? 1.39 : 0.6)) * (i > 4 ? 9.5 : 5.2), Math.sin(i * 1.571 + (i > 4 ? 1.39 : 0.6)) * (i > 4 ? 9.5 : 5.2)];
      marks.push({ kind: 'bolt', mesh, x: f.x + o[0], z: f.z + o[1], t: -i * 0.26, off: o, locked: false, wide: B.bolt.wide, tell: B.bolt.tell, follows: B.bolt.follows });
    }
    cue('boltMark', { p: tmp.set(f.x, f.y, f.z) });
  }
  function marksRun(dt) {
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i]; m.t += dt;
      if (m.t < 0) continue;
      const u = m.t / m.tell, Bo = B.bolt;
      if (u < m.follows && hud.you > 0) { const k = 1 - Math.exp(-dt * 5); m.x += (f.x + m.off[0] - m.x) * k; m.z += (f.z + m.off[1] - m.z) * k; }
      else if (!m.locked && m.kind !== 'star') {
        m.locked = true;
        // (a Spear of yours planted near: black lightning is drawn off to it)
        if (m.kind === 'bolt' && rod.on && Math.hypot(rod.at.x - m.x, rod.at.z - m.z) < Bo.rod) { m.x = rod.at.x; m.z = rod.at.z; m.rod = true; }
      }
      const y = groundAt(m.x, m.z) + 0.08, U = m.mesh.material.uniforms;
      m.mesh.visible = true; m.mesh.position.set(m.x, y, m.z); m.mesh.scale.setScalar(m.wide); U.uT.value = clamp(u, 0, 1); U.uOn.value = Math.min(1, m.t * 6); U.uStar.value = m.kind === 'sign' ? 1 : 0;
      if (R() < 30 * dt * u) fx.spawn({ kind: 3, x: m.x + rnd(m.wide * 0.7), y: y + 0.2, z: m.z + rnd(m.wide * 0.7), vx: 0, vy: 2 + 4 * R(), vz: 0, life: 0.5, size: [0.12, 0.02], colour: BLOOD });
      if (m.kind === 'rock' && m.rock) { const k = clamp((u - 0.12) / 0.88, 0, 1), rp = m.rock.position; m.rock.visible = k > 0; m.rock.scale.setScalar(m.big ?? B.fall.rock.big); rp.set(m.x + m.from[0] * (1 - k), y + m.from[1] * (1 - k), m.z + m.from[2] * (1 - k)); m.rock.userData.rim.quaternion.copy(camera.quaternion);
        if (k > 0) for (let q = 0; q < 4; q++) { const b = R(); fx.spawn(q < 3 ? { kind: 1, x: rp.x + m.from[0] * b * 0.06 + rnd(0.5), y: rp.y + m.from[1] * b * 0.06, z: rp.z + m.from[2] * b * 0.06 + rnd(0.5), vx: m.from[0] * 0.5, vy: m.from[1] * 0.5 - 20, vz: m.from[2] * 0.5, life: 0.16 + 0.14 * R(), size: [0.16, 0.03], colour: q ? HOT : EMBER } : { kind: 2, x: rp.x + rnd(0.6), y: rp.y + 1.5 + rnd(0.6), z: rp.z + rnd(0.6), vx: rnd(1), vy: 1 + R(), vz: rnd(1), life: 0.5 + 0.4 * R(), size: [1.2, 3.2], colour: DARK, grav: 0, drag: 1.5 }); } }
      if (m.kind === 'star') {
        // (it leaves its place in his figure for its place on the ground, over the last of its time)
        const k = clamp(1 - (m.tell - m.t) / m.drop, 0, 1);
        if (k > 0 && !m.locked) { m.locked = true; cue('starFall', { p: m.from }); }
        if (m.star) { const e = k * k * (0.4 + 0.6 * k); m.star.visible = k > 0 && k < 1; m.star.position.set(lerp(m.from.x, m.x, e), lerp(m.from.y, y, e) + Math.sin(e * Math.PI) * 3.5 * (1 - e), lerp(m.from.z, m.z, e)); m.star.userData.rim.quaternion.copy(camera.quaternion);
          if (m.star.visible) for (let q = 0; q < 2; q++) if (R() < 80 * dt) fx.spawn({ kind: q ? 1 : 3, x: m.star.position.x + rnd(0.25), y: m.star.position.y + rnd(0.25), z: m.star.position.z + rnd(0.25), vx: rnd(0.8), vy: rnd(0.8), vz: rnd(0.8), life: 0.35 + 0.35 * R(), size: q ? [0.06, 0.015] : [0.34, 0.05], colour: q ? HOT : EMBER }); }
      }
      if (u < 1 || m.kind === 'sign') continue;
      const at = V(m.x, y, m.z);
      if (m.kind === 'star') {
        const K = B.stars; wideYou(at, K.wide, K.damage[0], K.damage[1], K.throw, 'star');
        shake = Math.max(shake, 0.45); dark = Math.max(dark, 0.2); sprays(at, EMBER, 26, 8, 3, 0.6, [0.3, 0.05]); sprays(at, HOT, 22, 11, 1, 0.5, [0.06, 0.016]); ring(at, BLOOD, 18, 7); smoke(at, 3, 1);
        fire?.scorch?.(m.x, m.z, 0.9); if (m.star) m.star.visible = false;
        cue('star', { p: at });
      }
      if (m.kind === 'bolt') {
        zeus(at, m.walk ? 0.12 : m.great ? 0.8 : 0.34, !m.walk || Boolean(m.lastOf));
        if (m.rod) {
          // (drawn off to your Spear: it is his if he is by it)
          word('Grounded', tmp.set(m.x, y + 2.4, m.z));
          if (off(at) < Bo.wide * 1.6 && hittable()) { take(B.take.rod, 'spear', chest(tmp3)); if (ended < 0 && state !== 'fall') thrownDown(1.6, ''); }
        } else wideYou(at, m.wide ?? Bo.wide, Bo.damage[0], Bo.damage[1], Bo.throw, 'bolt');
        if (m.great) { for (let q = 0; q < 2; q++) zeus(tmp3.set(at.x + rnd(m.wide * 0.3), at.y, at.z + rnd(m.wide * 0.3)), 0.45, false); shake = Math.max(shake, 1.1); ring(at, EMBER, 40, 13, 3, [0.5, 0.06]); fire?.scorch?.(m.x, m.z, m.wide * 0.4); }
        if (m.walk && !m.lastOf) { dark = Math.max(dark, 0.3); shake = Math.max(shake, 0.4); sprays(at, BLOOD, 22, 8, 1, 0.5, [0.07, 0.016]); ring(at, BLOOD, 14, 6); smoke(at, 3, 1); cue('boltWalk', { p: at, i: m.walk }); }
        else {
        white = Math.max(white, 0.08); dark = Math.max(dark, 0.75); shake = Math.max(shake, 0.7); inkN = Math.max(inkN, 2);
        sprays(at, BLOOD, 46, 9, 1, 0.6, [0.07, 0.016]); ring(at, BLOOD, 22, 7); smoke(at, 8, 1.2);
        fire?.scorch?.(m.x, m.z, 1.4);
        cue('bolt', { p: at });
        }
      } else if (m.kind === 'rock') {
        // (while your sun is up they burn away over you: it is the one thing that can meet what is coming, and must be raisable)
        const K0 = B.fall.rock, sz = (m.wide ?? K0.wide) / K0.wide, K = { wide: m.wide ?? K0.wide, damage: m.dmg ?? K0.damage, throw: K0.throw * Math.sqrt(sz) }, dY = Math.hypot(f.x - m.x, f.z - m.z), felt = clamp(1.5 - dY / 16, 0.2, 1.3) * Math.min(1.5, Math.sqrt(sz)); if (!(sunUp() && off(at) < 9)) wideYou(at, K.wide, K.damage, K.damage * 0.5, K.throw, 'rock');
        shake = Math.max(shake, 0.95 * felt); zoom = Math.max(zoom, 1.6 * felt); if (dY < K.wide * 1.6) dark = Math.max(dark, 0.4);
        sprays(at, HOT, Math.round(26 * Math.min(1.6, sz)), 16, 1, 0.5, [0.08, 0.018]); sprays(at, EMBER, Math.round(12 * Math.min(1.6, sz)), 9, 1, 0.7, [0.1, 0.02]); smoke(at, Math.round(4 * Math.min(1.6, sz)), K.wide * 0.5, 2.2);
        for (let q = 0; q < 12; q++) { const ang = (q / 12) * 6.283 + rnd(0.3), v = 9 + 6 * R(); fx.spawn({ kind: 2, x: m.x + Math.cos(ang) * K.wide * 0.3, y: at.y + 0.3, z: m.z + Math.sin(ang) * K.wide * 0.3, vx: Math.cos(ang) * v, vy: 0.6 + 1.5 * R(), vz: Math.sin(ang) * v, life: 0.5 + 0.4 * R(), size: [0.9, 2.8], colour: DARK, grav: 0, drag: 2.2 }); }
        fire?.scorch?.(m.x, m.z, K.wide * 0.6); if (m.rock) m.rock.visible = false;
        cue('rock', { p: at }); rocksDown++;
      }
      m.mesh.visible = false; marks.splice(i, 1);
    }
  }
  function marksOut(all = true, kind = null) { for (let i = marks.length - 1; i >= 0; i--) if ((all || !marks[i].locked) && (!kind || marks[i].kind === kind)) { marks[i].mesh.visible = false; if (marks[i].rock) marks[i].rock.visible = false; if (marks[i].star) marks[i].star.visible = false; marks.splice(i, 1); } }

  // ---- dark flicks; and the same small black things, bigger, for what falls ahead of the moon ----
  const flicks = [], flickGeo = new THREE.SphereGeometry(0.13, 10, 8), flickMat = new THREE.MeshBasicMaterial({ color: 0x050102 });
  const rimMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vC; void main() { float d = length(vC); float a = (1.0 - smoothstep(0.3, 1.0, d)) * smoothstep(0.18, 0.34, d); gl_FragColor = vec4(vec3(2.4, 0.14, 0.07) * a * 1.4, 1.0); }' });
  const rimGeo = new THREE.PlaneGeometry(1, 1);
  const ball = (scale = 1) => { const g = new THREE.Group(), core = new THREE.Mesh(flickGeo, flickMat), rim = new THREE.Mesh(rimGeo, rimMat); rim.scale.setScalar(0.95); g.add(core, rim); g.scale.setScalar(scale); g.visible = false; g.userData.rim = rim; scene.add(g); return g; };
  // (his thrown shots as black-fire comets, blendi's pick of three concepts 2026-12-09; `&comets=0` on the link shows the plain balls they were, `&comet=N` sets how bright)
  const COMETS = !/[?&]comets=0/.test(location.search), comets = createComets({ scene, tex: clawTex, n: 26, pops: 14 }), TAIL = 4.6;
  { const m = /[?&]comet=([\d.]+)/.exec(location.search); if (m) comets.bright = Number(m[1]); }
  let flung = 0, reaps = 0; const turns = {};
  const flickOff = (fl) => { if (fl.g) fl.g.visible = false; fl.c?.free(); };
  const flickPool = Array.from({ length: 26 }, () => ball()), rockPool = Array.from({ length: 30 }, () => ball(5));
  // ---- starfall: a figure of red stars he sets in the air over himself, one by one. Each has its place on the
  // ground round you, as the figure has it; and they come down in the order he set them ----
  const starPool = Array.from({ length: 22 }, () => ball(2.4));
  const starMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vC; void main() { vC = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `varying vec2 vC; void main() { float d = length(vC), core = exp(-d * d * 70.0), halo = exp(-d * 5.5) * 0.3;
      float glint = (exp(-abs(vC.x) * 46.0) * exp(-abs(vC.y) * 4.5) + exp(-abs(vC.y) * 46.0) * exp(-abs(vC.x) * 4.5)) * 0.8;
      float a = (core * 1.6 + halo + glint) * (1.0 - smoothstep(0.75, 1.0, d)); gl_FragColor = vec4(vec3(3.0, 0.3, 0.12) * a + vec3(1.6, 1.1, 0.7) * core, 1.0); }` });
  const lineMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `varying vec2 vU; void main() { float y = vU.y * 2.0 - 1.0, a = exp(-y * y * 9.0) * 0.5 + exp(-y * y * 120.0); a *= smoothstep(0.0, 0.06, vU.x) * smoothstep(1.0, 0.94, vU.x); gl_FragColor = vec4(vec3(2.2, 0.17, 0.07) * a, 1.0); }` });
  const figMesh = (mat, order) => { const m = new THREE.Mesh(rimGeo, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); return m; };
  const figPts = Array.from({ length: 12 }, () => figMesh(starMat, 10)), figLines = Array.from({ length: 14 }, () => figMesh(lineMat, 9));
  const fig = { on: false, pts: Array.from({ length: 12 }, () => V()), k: new Float32Array(12), gone: new Uint8Array(12), n: 0, links: [], lk: new Float32Array(14), fade: 0 };
  const lv1 = V(), lv2 = V(), lv3 = V(), lv4 = V(), lm = new THREE.Matrix4();
  /** A line of light from one place to another, so wide, turned to the eye. */
  function layLine(m, A, Bp, wide) {
    lv1.copy(Bp).sub(A); const len = lv1.length(); if (len < 1e-3) { m.visible = false; return; }
    lv1.multiplyScalar(1 / len); lv4.copy(A).addScaledVector(lv1, len * 0.5); lv2.copy(camera.position).sub(lv4).normalize(); lv2.crossVectors(lv1, lv2).normalize(); lv3.crossVectors(lv1, lv2);
    lm.makeBasis(lv1, lv2, lv3); m.quaternion.setFromRotationMatrix(lm); m.position.copy(lv4); m.scale.set(len, wide, 1); m.visible = true;
  }
  // (the figures, in their own units: across, and toward him. In the order their stars are set; and which are joined)
  const chain = (n) => Array.from({ length: n - 1 }, (_, i) => [i, i + 1]);
  const FIGS = {
    crown: () => ({ at: [...Array.from({ length: 7 }, (_, i) => { const a = (200 - i * 220 / 6) * Math.PI / 180; return [Math.cos(a) * 1.5, Math.sin(a) * 1.5]; }), [0, 0]], links: chain(7) }),
    serpent: () => ({ at: Array.from({ length: 9 }, (_, i) => [(i - 4) * 0.75, i % 2 ? 0.55 : -0.55]), links: chain(9) }),
    cross: () => ({ at: [[0, 1.6], [0, 0.8], [0, -0.8], [0, -1.6], [-1.6, 0], [-0.8, 0], [0.8, 0], [1.6, 0], [0, 0]], links: [[0, 1], [2, 3], [4, 5], [6, 7], [1, 8], [8, 2], [5, 8], [8, 6]] }),
    wheel: () => ({ at: [...Array.from({ length: 10 }, (_, i) => { const a = i * 0.6283; return [Math.cos(a) * 1.7, Math.sin(a) * 1.7]; }), [0, 0]], links: [...chain(10), [9, 0]] }),
  };
  function figOut() { fig.on = false; fig.fade = 0; for (const m of figPts) m.visible = false; for (const m of figLines) m.visible = false; }
  /** A frame of the figure: where its stars hang (over his head, turned to you), each one's light, the lines between them. */
  function figRuns(dt) {
    if (!fig.on) return;
    const K = B.stars, a = bg.stars;
    if (!a) { fig.fade -= dt * 2.5; if (fig.fade <= 0) { figOut(); return; } } else fig.fade = 1;
    // (across is your right as you look at him; up in the figure is toward him on the ground)
    // (it hangs behind him and over him, so that it is all in your eye when you look at him)
    const fx_ = fig.F.x, fz_ = fig.F.z, air = K.air * fig.big, cx = fig.O.x + fx_ * K.behind, cz = fig.O.z + fz_ * K.behind, cy = groundAt(cx, cz) + 1.75 * air + 0.7;
    for (let i = 0; i < fig.n; i++) {
      const [u, v] = fig.at[i]; fig.pts[i].set(cx - fz_ * u * air, cy + v * air, cz + fx_ * u * air);
      const want = i < fig.set && !fig.gone[i] ? 1 : 0; fig.k[i] += (want - fig.k[i]) * Math.min(1, dt * (want ? 14 : 20));
      const m = figPts[i], on = fig.k[i] * fig.fade; m.visible = on > 0.02; if (!m.visible) continue;
      m.position.copy(fig.pts[i]); m.quaternion.copy(camera.quaternion); m.scale.setScalar((2.6 + 1.8 * (1 - Math.min(1, (fig.age[i] += dt) * 5))) * (0.6 + 0.4 * fig.big) * on * (1 + 0.08 * Math.sin(performance.now() * 0.012 + i * 2.1)));
    }
    for (let j = 0; j < figLines.length; j++) {
      const L = fig.links[j], m = figLines[j]; if (!L) { m.visible = false; continue; }
      const want = Math.max(L[0], L[1]) < fig.set && !fig.gone[L[0]] && !fig.gone[L[1]] ? 1 : 0; fig.lk[j] += (want - fig.lk[j]) * Math.min(1, dt * (want ? 9 : 16));
      if (fig.lk[j] * fig.fade < 0.03) { m.visible = false; continue; }
      // (drawn from the one set first toward the one set after)
      const A = fig.pts[Math.min(L[0], L[1])], Bp = fig.pts[Math.max(L[0], L[1])]; layLine(m, A, tmp2.copy(A).lerp(Bp, fig.lk[j]), 0.2 * (0.6 + 0.4 * fig.big) * fig.fade);
    }
  }
  function beginStars() {
    const K = B.stars, names = part >= 3 ? ['wheel', 'cross', 'serpent'] : ['crown', 'serpent', 'cross'], name = names[Math.floor(R() * names.length)], F = FIGS[name]();
    // (where it is laid: on you, a little ahead of where you are going; and which way is toward him)
    const cx = f.x + walker.vel.x * 0.35, cz = f.z + walker.vel.z * 0.35, d = Math.hypot(me.x - cx, me.z - cz) || 1;
    Object.assign(fig, { on: true, fade: 1, at: F.at, links: F.links, n: F.at.length, set: 0, F: { x: (me.x - cx) / d, z: (me.z - cz) / d }, C: { x: cx, z: cz }, O: { x: me.x, z: me.z }, age: new Float32Array(12), name, big: clamp(d / K.near, 1, K.most) });
    fig.k.fill(0); fig.gone.fill(0); fig.lk.fill(0); fig.out = 0;
    bg.stars = { t: 0, stage: 'set', more: K.chase.n[part >= 3 ? 1 : 0], next: 0 }; W.stars = K.every; great = Math.max(great, lerp(B.great[0], B.great[1], clamp((1 - hud.boss / B.health) / 0.8, 0, 1)));
    say('Starfall', 2.2); cue('starsBegin', { p: chest(tmp) }); call();
  }
  function flickFire(i, of) {
    const c = COMETS ? comets.take() : null, g = COMETS ? null : flickPool.find((x) => !x.visible); if (!c && !g) return;
    // (each is thrown by one of the small moons that go round him, in turn; by his staff when he has none left)
    const live = lets.filter((L) => L.on > 0.6 && !L.gone), by = live.length ? live[i % live.length] : null;
    const F = B.flick, from = by ? by.g.position.clone() : tip(V()), lead = from.distanceTo(tmp.set(f.x, f.y + 1.1, f.z)) / F.speed;
    if (by) { by.flash = 1; sprays(from, HOT, 5, 3, 1, 0.3, [0.04, 0.012]); }
    const to = V(f.x + walker.vel.x * lead * 0.95 + rnd(0.4), f.y + 1.1 + rnd(0.35), f.z + walker.vel.z * lead * 0.95 + rnd(0.4));
    const v = to.sub(from).normalize();
    // (from his second part they are thrown in a fan: to stand aside is not enough)
    if (part >= 2) v.applyAxisAngle(tmp.set(0, 1, 0), ((i % 3) - 1) * F.fan * (1 + Math.floor(i / 3) * 0.5));
    // (which size: the big ones are fewer, hit harder, are a little slower, and are never two together)
    let roll = R(), sz = F.sizes[0]; for (const S of F.sizes) { if (roll < S[0]) { sz = S; break; } roll -= S[0]; } if (sz[1] > 2 && flicks.at(-1)?.big > 2) sz = F.sizes[0];
    if (g) { g.position.copy(from); g.scale.setScalar(sz[1]); g.visible = true; }
    flicks.push({ g, c, p: from.clone(), dir: v.clone(), v: v.multiplyScalar(F.speed * sz[3]), life: 0, big: sz[1], dmg: F.damage * sz[2], speed: F.speed * sz[3] }); c?.put(from, flicks.at(-1).dir, 0, 0.32 * sz[1]);
    flung++; kick = Math.max(kick, 0.7); cue('flick', { p: from });
  }
  const segNear = (a, b) => { let best = 1e9; for (let k = 0; k <= 5; k++) { const u = k / 5, x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u), z = lerp(a.z, b.z, u), dy = y < f.y + 0.15 ? f.y + 0.15 - y : y > f.y + 1.85 ? y - f.y - 1.85 : 0; best = Math.min(best, Math.hypot(x - f.x, z - f.z, dy)); } return best; };
  function flicksRun(dt) {
    comets.run(dt, camera, performance.now() * 0.001);
    for (let i = flicks.length - 1; i >= 0; i--) {
      const fl = flicks[i], was = tmp.copy(fl.p); fl.life += dt; fl.p.addScaledVector(fl.v, dt);
      let dead = fl.life > 2.6 || fl.p.y < groundAt(fl.p.x, fl.p.z) || (shards.length > 0 && onShard(fl.p));
      if (!dead && hud.you > 0 && ended < 0 && segNear(was, fl.p) < B.flick.near + 0.2 * (fl.big - 1)) { hurtYou(fl.dmg, fl.p.x - fl.v.x, fl.p.z - fl.v.z, 2.5 * Math.sqrt(fl.big), 0, 'flick'); dark = Math.max(dark, 0.35); dead = true; cue('flickHit', { p: fl.p }); }
      if (fl.g) { fl.g.position.copy(fl.p); fl.g.userData.rim.quaternion.copy(camera.quaternion); }
      // (its tail is as long as it has had time to grow; what comes off it: embers, left behind where its tail ends)
      if (fl.c) { const len = Math.min(TAIL * fl.big, fl.life * fl.speed); fl.c.put(fl.p, fl.dir, len, 0.32 * fl.big); if (R() < 70 * dt) { const k = len * (0.5 + 0.5 * R()); fx.spawn({ kind: 3, x: fl.p.x - fl.dir.x * k + rnd(0.25), y: fl.p.y - fl.dir.y * k + rnd(0.25), z: fl.p.z - fl.dir.z * k + rnd(0.25), vx: fl.v.x * 0.12 + rnd(0.8), vy: fl.v.y * 0.12 + rnd(0.8) + 0.5, vz: fl.v.z * 0.12 + rnd(0.8), life: 0.5, size: [0.1, 0.015], colour: R() < 0.55 ? EMBER : BLOOD }); } }
      else if (R() < 60 * dt) fx.spawn({ kind: 3, x: fl.p.x, y: fl.p.y, z: fl.p.z, vx: rnd(0.4), vy: rnd(0.4), vz: rnd(0.4), life: 0.35, size: [0.1, 0.02], colour: BLOOD });
      if (dead) { if (fl.c) { comets.pop(tmp2.copy(fl.p).addScaledVector(fl.dir, -0.3), 1.7 * fl.big); if (fl.big > 2) shake = Math.max(shake, 0.5); sprays(fl.p, EMBER, 7, 5, 1, 0.3, [0.06, 0.012]); } sprays(fl.p, BLOOD, 8, 3, 1, 0.3, [0.05, 0.012]); flickOff(fl); flicks.splice(i, 1); }
    }
  }

  // ---- the crescent: a blade of the night that runs over the ground; and the lane it will take, shown before it ----
  const WN = 30;
  const bladeMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uOn: { value: 1 }, uNow: { value: 0 } },
    vertexShader: 'attribute vec2 aUV; varying vec2 vUV; void main() { vUV = aUV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uOn; uniform float uNow; varying vec2 vUV; void main() {
      // (black, with the red of a coal along its upper edge and at its foot; thin at its two ends)
      float s = abs(vUV.x), u = vUV.y;
      float body = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.93, 1.0, u)) * (1.0 - smoothstep(0.86, 1.0, s));
      float edge = (1.0 - smoothstep(0.0, 0.2, abs(u - 0.9))) + 0.5 * (1.0 - smoothstep(0.0, 0.12, u));
      float lick = 0.65 + 0.35 * sin(s * 34.0 - uNow * 26.0) * sin(u * 9.0 + uNow * 11.0);
      gl_FragColor = vec4(vec3(2.9, 0.26, 0.09) * edge * lick * body * uOn, body * 0.94 * uOn); }` });
  const strip = (mat, order) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((WN + 1) * 6), 3)); const uv = new Float32Array((WN + 1) * 4), idx = []; for (let i = 0; i <= WN; i++) { uv[i * 4] = uv[i * 4 + 2] = (i / WN) * 2 - 1; uv[i * 4 + 1] = 0; uv[i * 4 + 3] = 1; if (i < WN) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } geo.setAttribute('aUV', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); return m; };
  const waves = [0, 1, 2, 3, 4].map(() => ({ mesh: strip(bladeMat(), 26), on: false, x: 0, z: 0, dx: 0, dz: 1, s: 0, hit: false, wide: B.wave.wide, tall: 1 }));
  const laneMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'attribute vec2 aUV; varying vec2 vUV; void main() { vUV = aUV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uOn; uniform float uT; varying vec2 vUV; void main() {
      // (along it x runs -1 to 1 from him outward; across it y runs 0 to 1: lit at its two sides, and a front that runs out along it as it is about to go)
      float along = vUV.x * 0.5 + 0.5, side = abs(vUV.y * 2.0 - 1.0);
      float rails = 1.0 - smoothstep(0.0, 0.06, abs(side - 0.94)), fill = 0.045 * (1.0 - side * 0.5), front = 1.0 - smoothstep(0.0, 0.05, abs(along - uT));
      gl_FragColor = vec4(vec3(2.3, 0.16, 0.08) * (rails * 0.8 + fill + front * 0.9 * step(side, 0.98)) * uOn * (1.0 - smoothstep(0.75, 1.0, along)), 1.0); }` });
  const lane = strip(laneMat, 25);
  function bladeLay(w) {
    const Wv = B.wave, pos = w.mesh.geometry.attributes.position.array, rx = w.dz, rz = -w.dx;
    for (let i = 0; i <= WN; i++) {
      const u = (i / WN) * 2 - 1, back = Wv.bow * u * u, x = w.x + w.dx * (w.s - back) + rx * u * w.wide * 0.5, z = w.z + w.dz * (w.s - back) + rz * u * w.wide * 0.5, g = groundAt(x, z);
      const hi = (0.2 + 1.05 * Math.pow(Math.max(0, 1 - u * u), 0.55)) * w.tall;
      pos[i * 6] = x; pos[i * 6 + 1] = g - 0.05; pos[i * 6 + 2] = z; pos[i * 6 + 3] = x - w.dx * 0.5; pos[i * 6 + 4] = g + hi; pos[i * 6 + 5] = z - w.dz * 0.5;
    }
    w.mesh.geometry.attributes.position.needsUpdate = true;
  }
  function laneLay(x, z, dx, dz, far) {
    const Wv = B.wave, pos = lane.geometry.attributes.position.array, rx = dz, rz = -dx;
    for (let i = 0; i <= WN; i++) {
      const s = (i / WN) * far, cx = x + dx * s, cz = z + dz * s;
      for (let e = 0; e < 2; e++) { const side = e ? 1 : -1, px = cx + rx * side * Wv.wide * 0.5, pz = cz + rz * side * Wv.wide * 0.5; pos[i * 6 + e * 3] = px; pos[i * 6 + e * 3 + 1] = groundAt(px, pz) + 0.22; pos[i * 6 + e * 3 + 2] = pz; }
    }
    lane.geometry.attributes.position.needsUpdate = true;
  }
  function waveFire(dx, dz) {
    const w = waves.find((x) => !x.on); if (!w) return;
    Object.assign(w, { on: true, x: me.x, z: me.z, dx, dz, s: 1.2, hit: false, wide: B.wave.wide, tall: 1 }); w.mesh.visible = true; bladeLay(w);
    kick = 1.6; shake = Math.max(shake, 0.35); cue('wave', { p: tmp.set(me.x, me.y, me.z) });
  }
  // ---- his Cleave: the game's own cut, in the Shrine's black and red, struck from where he hangs ----
  // (a thin red sheet shows where it will fall, turning with you until just before; then the cut is where you were going)
  const his = air && world ? createCleave({ air, world, ruin, fx, scene, camera, heard }) : null;
  const FN = 28, ARCS = 3, fanN = FN + 2 + ARCS * (FN + 1) * 2, fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fanN * 3), 3));
  { const uv = new Float32Array(fanN * 2), idx = [];
    for (let i = 0; i <= FN; i++) { uv[(i + 1) * 2] = (i / FN) * 2 - 1; uv[(i + 1) * 2 + 1] = 1; if (i < FN) idx.push(0, i + 1, i + 2); }
    for (let k = 0; k < ARCS; k++) for (let i = 0; i <= FN; i++) { const o = FN + 2 + (k * (FN + 1) + i) * 2; uv[o * 2] = (i / FN) * 2 - 1; uv[o * 2 + 1] = 3; uv[o * 2 + 2] = (i / FN) * 2 - 1; uv[o * 2 + 3] = 5; if (i < FN) idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    fanGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); fanGeo.setIndex(idx); }
  const fanMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uOn, uT; varying vec2 vUv;
      void main() { float k;
        if (vUv.y > 2.0) { float v = vUv.y - 4.0, a = vUv.x; k = pow(max(0.0, 1.0 - abs(v)), 1.5) * (1.0 - a * a * a * a) * (0.55 + 0.9 * uT); }
        else { float r = vUv.y, a = vUv.x / max(r, 0.001); k = (0.035 + 0.3 * smoothstep(0.93, 1.0, abs(a))) * smoothstep(0.0, 0.04, r) * (1.0 - smoothstep(0.7, 1.0, r)) * (0.4 + 0.6 * uT); }
        k *= uOn; gl_FragColor = vec4(vec3(1.0, 0.06, 0.04) * k * 2.2 + vec3(1.0, 0.55, 0.45) * k * uT * uT * 1.4, 1.0); }` });
  const fan = new THREE.Mesh(fanGeo, fanMat); fan.frustumCulled = false; fan.visible = false; fan.renderOrder = 26; scene.add(fan);
  const cE = V(), cD = V(), cR = V(), cU = V(), cS = V(), cN = V(), cP = V(), cQ = V(), cT = V(), ROLLS = [0.1, 1.32, -0.72, 0.72];
  /** Where his next cut will be: from his chest through where you will be, tipped as its turn in the volley has it. */
  function cutAim(a, left) {
    if (!a.eye) { a.eye = V(); a.to = V(); a.flip = R() < 0.5 ? -1 : 1; }
    chest(a.eye); const lead = Math.min(0.4, Math.max(0, left)) * 0.85;
    a.to.set(f.x + walker.vel.x * lead, f.y + 1.0, f.z + walker.vel.z * lead); a.roll = ROLLS[a.n % 4] * a.flip;
  }
  function cutFrame(a) {
    cD.copy(a.to).sub(a.eye); const far = cD.length() || 1; cD.multiplyScalar(1 / far);
    cR.crossVectors(cD, UPY); if (cR.lengthSq() < 1e-4) cR.set(1, 0, 0); cR.normalize(); cU.crossVectors(cR, cD);
    cS.copy(cR).multiplyScalar(Math.cos(a.roll)).addScaledVector(cU, Math.sin(a.roll)); return far;
  }
  function fanLay(a) {
    const far = cutFrame(a), P = fanGeo.attributes.position.array, span = B.wave.span, cam = camera.position;
    P[0] = a.eye.x; P[1] = a.eye.y; P[2] = a.eye.z;
    for (let i = 0; i <= FN; i++) { const th = ((i / FN) * 2 - 1) * span, c = Math.cos(th) * 95, s_ = Math.sin(th) * 95, o = (i + 1) * 3; P[o] = a.eye.x + cD.x * c + cS.x * s_; P[o + 1] = a.eye.y + cD.y * c + cS.y * s_; P[o + 2] = a.eye.z + cD.z * c + cS.z * s_; }
    const radii = [Math.max(3, far - 4.5), Math.max(2, far - 12), far + 7];
    for (let k = 0; k < ARCS; k++) for (let i = 0; i <= FN; i++) {
      const th = ((i / FN) * 2 - 1) * span, c = Math.cos(th), s_ = Math.sin(th), r = radii[k];
      cP.copy(a.eye).addScaledVector(cD, c * r).addScaledVector(cS, s_ * r); cT.copy(cS).multiplyScalar(c).addScaledVector(cD, -s_);
      cQ.copy(cP).sub(cam); const w = 0.035 + 0.006 * cQ.length(); cQ.cross(cT).normalize().multiplyScalar(w);
      const o = (FN + 2 + (k * (FN + 1) + i) * 2) * 3; P[o] = cP.x - cQ.x; P[o + 1] = cP.y - cQ.y; P[o + 2] = cP.z - cQ.z; P[o + 3] = cP.x + cQ.x; P[o + 4] = cP.y + cQ.y; P[o + 5] = cP.z + cQ.z;
    }
    fanGeo.attributes.position.needsUpdate = true;
  }
  function cutFire(a) {
    cutFrame(a); const t_ = Math.tan(B.wave.span);
    his.strike(cE.copy(a.eye), cP.copy(cD).addScaledVector(cS, -t_), cQ.copy(cD).addScaledVector(cS, t_), { red: 1, stops: false, after: false, pace: B.wave.pace, hold: false, circle: false, shove: 5 });
    kick = 1.6; shake = Math.max(shake, 0.5); sprays(a.eye, HOT, 30, 9, 1, 0.5, [0.12, 0.02]); a.eye = null;
  }
  if (his) his.onCut = (c) => {
    if (hud.you <= 0 || ended >= 0) return;
    const Wv = B.wave, span = c.e1.angleTo(c.e2); let struck = false;
    for (let k = 0; k <= 8 && !struck; k++) {
      cP.set(f.x, f.y + lerp(0.1, 1.7, k / 8), f.z).sub(c.eye); const off = cP.dot(c.n);
      if (Math.abs(off) > Wv.thick || cP.length() > c.reach) continue;
      cQ.copy(cP).addScaledVector(c.n, -off).normalize(); if (cQ.angleTo(c.e1) + cQ.angleTo(c.e2) < span + 0.1) struck = true;
    }
    if (struck) { hurtYou(Wv.cut[0], c.eye.x, c.eye.z, Wv.cut[1], 3, 'wave'); cue('waveHit', { p: f }); shake = Math.max(shake, 0.9); inkN = Math.max(inkN, 2); }
  };
  // ---- what his claws leave in the air: a hand of his that goes fast tears five gashes behind it (claw-trail.js). `&claws2=0` on the link: none; `&claws2=N`: so much of it ----
  const CLAWS2 = Number(new URLSearchParams(location.search).get('claws2') ?? 0) /* (blendi, 2026-12-09, of a first take: "stop this i dont even think this is worth it". Off; `&claws2=1` shows it) */, trails = CLAWS2 > 0 ? createClawTrail({ scene, spark: (x, y, z, vx, vy, vz, k) => fx.spawn({ kind: 3, x, y, z, vx: vx + rnd(0.6), vy: vy + 0.4 + R(), vz: vz + rnd(0.6), life: 0.25 + 0.4 * R(), size: [0.05 + 0.05 * k, 0.012], colour: R() < 0.6 ? EMBER : HOT }) }) : null;
  if (trails) { trails.gain.value = Math.min(1.5, CLAWS2); for (const [sd, big] of [['Left', 1.25], ['Right', 1]]) trails.hand((P_, Q_) => { const b = other.bones, h = b?.[sd + 'Hand'], m = b?.[sd + 'HandMiddle3'] ?? b?.[sd + 'HandMiddle2'] ?? b?.[sd + 'HandMiddle1'], i = b?.[sd + 'HandIndex1'], k = b?.[sd + 'HandPinky1'];
    if (!h) { P_.set(me.x, me.y, me.z); Q_.copy(P_); return; } h.getWorldPosition(P_); if (m) { m.getWorldPosition(Q_); P_.lerp(Q_, 0.85); } if (i && k) { i.getWorldPosition(Q_); k.getWorldPosition(tmp3); Q_.sub(tmp3).add(P_); } else Q_.copy(P_); }, big); }
  const trailV = V();
  // ---- he smokes, more and more (blendi, 2026-12-09, of what I laid out from the Sun That Walks: "Worse each part" and "Drips"; then, of red cracks in the black of
  // him at midnight: "i dont think we need cracks, maybe just the smoky aura, like how hyperion's heat distortion gets more and more"). Black smoke stands off the whole
  // of him and goes up: a little from the first, and more and thicker the more of his life is gone, most of all once he has got up from his death. And whenever he
  // hangs in the air, black drops fall from his claws, and glow red a moment where they land.
  // `&worse=0` on the link: none of it; `&worse=N`: so much of the smoke; `&worn=K` (0 to 1): as if so much of his life were gone, from the first. ----
  const WORSE = new URLSearchParams(location.search).get('worse'), WORN = new URLSearchParams(location.search).get('worn');
  // (blendi, 2026-12-09, of the smoke: "nah remove this it just hides him lol"; and of a wavering of the air like the Sun That Walks's instead: "let's leave it". The smoke
  // is off: `&worse=N` shows so much of it. The drops are kept: `&drips=0`, none)
  const worse = { on: !/[?&]drips=0/.test(location.search), much: Number(WORSE) || 0, as: WORN == null ? -1 : clamp(Number(WORN) || 0, 0, 1), puffs: 0, owed: [0, 0], drops: [] };
  /** His smoke: puffs a second with all his life and with none of it; where it leaves him (his back and shoulders the most). */
  const SMOKES = { rate: [5, 30], from: ['LeftShoulder', 'RightShoulder', 'Spine2', 'Spine2', 'Spine1', 'Neck', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'Hips', 'LeftUpLeg', 'RightUpLeg'] };
  const WORSE_CLAWS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
  function worseRuns(dt, realDt) {
    // (drops that are falling: each lands in its time)
    for (let i = worse.drops.length - 1; i >= 0; i--) { const d = worse.drops[i]; d.t -= dt; if (d.t > 0) continue; worse.drops.splice(i, 1);
      fx.spawn({ kind: 6, x: d.x, y: d.g + 0.08, z: d.z, life: 0.75 + 0.3 * R(), size: [0.5 * S * (d.k ?? 1), 0.12 * S], colour: [1.9, 0.2, 0.05] });
      fx.spawn({ kind: 3, x: d.x, y: d.g + 0.06, z: d.z, life: 0.3, size: [0.16 * S, 0.03], colour: HOT });
      for (let q = 0; q < 3; q++) fx.spawn({ kind: 1, x: d.x, y: d.g + 0.05, z: d.z, vx: rnd(1.3), vy: 1.2 + 1.6 * R(), vz: rnd(1.3), life: 0.3 + 0.25 * R(), size: [0.05, 0.012], colour: EMBER, grav: -9 }); }
    const shown = worse.on && me.shown && ended < 0 && entered && !(arr.on && !arr.stood) && fd.stage !== 'lies' && fd.stage !== 'final' && state !== 'away' && state !== 'enter';
    if (!shown || dt <= 0) return;
    const b = other.bones; if (!b) return;
    // (how far gone he is, 0 to 1)
    const k = worse.as >= 0 ? worse.as : frenzy() ? 1 : clamp(1 - hud.boss / B.health, 0, 1) * 0.85;
    // (his smoke: off the whole of him, going up, carried a little the way he goes; bigger and longer in the air the further gone he is, with sparks in it)
    if (worse.much > 0) worse.puffs += dt * lerp(SMOKES.rate[0], SMOKES.rate[1], k) * worse.much;
    while (worse.puffs >= 1) { worse.puffs -= 1; const o = b[SMOKES.from[Math.floor(R() * SMOKES.from.length)]]; if (!o) continue; o.getWorldPosition(tmp3);
      fx.spawn({ kind: 2, x: tmp3.x + rnd(0.18 * S), y: tmp3.y + 0.08 * S + rnd(0.1 * S), z: tmp3.z + rnd(0.18 * S), vx: self.vx * 0.25 + rnd(0.5), vy: 1.2 + (1.4 + 1.2 * k) * R(), vz: self.vz * 0.25 + rnd(0.5), life: 0.7 + 0.5 * k + 0.8 * R(), size: [0.2 * S, (0.5 + 0.55 * k + 0.4 * R()) * S], colour: DARK, drag: 0.7, grav: 0.6 });
      if (R() < 0.06 + 0.16 * k) fx.spawn({ kind: 1, x: tmp3.x + rnd(0.2 * S), y: tmp3.y + 0.2 * S, z: tmp3.z + rnd(0.2 * S), vx: rnd(0.6), vy: 1.6 + 1.6 * R(), vz: rnd(0.6), life: 0.6 + 0.6 * R(), size: [0.045, 0.012], colour: EMBER, drag: 0.5 }); }
    // (drops: from the claws of a hand that hangs over the ground, the long arm's the more)
    const hangs = me.y - groundAt(me.x, me.z) > 0.9 && !(state === 'cast' && atk?.kind === 'hunt');
    if (hangs) for (let h = 0; h < 2; h++) { worse.owed[h] += dt * (h ? 1.1 : 1.9) * (1 + 0.8 * k);
      while (worse.owed[h] >= 1) { worse.owed[h] -= 1; const sd = h ? 'Right' : 'Left', F = WORSE_CLAWS[Math.floor(R() * 5)], o = b[sd + 'Hand' + F + '3'] ?? b[sd + 'Hand' + F + '2'] ?? b[sd + 'Hand']; if (!o) continue; o.getWorldPosition(tmp3);
        const g = groundAt(tmp3.x, tmp3.z), fall = tmp3.y - g; if (fall < 0.4) continue;
        const G = 15, secs = Math.sqrt(2 * fall / G), vx = self.vx * 0.15, vz = self.vz * 0.15;
        fx.spawn({ kind: 2, x: tmp3.x, y: tmp3.y, z: tmp3.z, vx, vy: 0, vz, life: secs, size: [0.11 * S, 0.085 * S], colour: DARK, grav: -G });
        fx.spawn({ kind: 1, x: tmp3.x, y: tmp3.y, z: tmp3.z, vx, vy: -0.4, vz, life: secs, size: [0.075 * S, 0.05 * S], colour: [0.75, 0.035, 0.02], grav: -G });
        worse.drops.push({ x: tmp3.x + vx * secs, z: tmp3.z + vz * secs, g, t: secs }); } }
  }
  // ---- the scare: the night goes out, his eyes open far off in it, and then he is in your face ----
  // (blendi, 2026-12-09: "the jumpscare thing now, it has the old face, and also it's quite annoying lol"; of two ways on, "Story beats only". It was on a clock
  // (9 s in, then every 20 to 32 s, three times as fast while he was out of your sight), at any moment, and took 26 unless you were dashing. Now: once as the night
  // falls, once at midnight, once as he gets up from his death; it takes nothing; and its face is his own, as he is painted now. `&scares=timer`: as it was.)
  const SCARE_TIMER = /[?&]scares=timer/.test(location.search);
  const SC = B.scare, scare = { t: -1, due: SC.first, dodged: false, hit: false, seed: 0, count: 0, heat: 0.3, len: 0.4, n: Number(new URLSearchParams(location.search).get('scream')) || 1 };
  const scareMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
    uniforms: { tFaces: { value: maskTex }, uNew: { value: maskTex ? 1 : 0 }, uT: { value: 0 }, uSeed: { value: 0 }, uAspect: { value: 1.78 }, uBlack: { value: 0 }, uFace: { value: 0 }, uEyes: { value: 0 }, uScale: { value: 1 }, uJaw: { value: 0 }, uTear: { value: 0 }, uOpen: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tFaces; uniform float uNew, uT, uSeed, uAspect, uBlack, uFace, uEyes, uScale, uJaw, uTear, uOpen; varying vec2 vUv;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n2(p); p *= 2.03; a *= 0.5; } return s; }
      float eyeD(vec2 p, float s) { p -= vec2(s * 0.275, 0.13); p.y /= max(uOpen, 0.06); float a = s * 0.42, c = cos(a), sn = sin(a); p = vec2(c * p.x + sn * p.y, -sn * p.x + c * p.y);
        p.x *= 0.82; return max(length(p) - 0.19, 0.2 - length(p + vec2(0.0, 0.108))); }
      // (his face as he is painted now: no hat, no mouth. A black ragged head in the red, and his two eyes in fury, from the same sheet as on his body,
      // a new drawing of them nine times a second)
      vec3 faceNow(vec2 p) {
        float cl = floor(h1(vec2(floor(uT * 9.0), 3.7)) * 5.999); vec2 uv = (p - vec2(0.02, 0.2)) / 1.3 + 0.5; float t = 0.0;
        if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) t = max(0.0, texture2D(tFaces, (vec2(cl, 2.0) + clamp(uv, 0.004, 0.996)) / vec2(6.0, 3.0)).r - 0.03);
        vec3 eyes = vec3(1.7, 0.09, 0.03) * pow(t, 0.8) + vec3(1.0, 0.93, 0.86) * 1.8 * smoothstep(0.45, 0.9, t);
        if (uEyes > 0.5) return eyes;
        float ang = atan(p.x, p.y), rad = length(p * vec2(1.0, 0.9)), fl = fbm(vec2(ang * 2.5, rad * 2.6 - uT * 5.0));
        vec3 col = vec3(0.85, 0.04, 0.02) * smoothstep(1.6, 0.55, rad - fl * 0.8) * (0.3 + 1.2 * fl * fl);
        float up = smoothstep(-0.1, 0.7, p.y), head = length((p - vec2(0.0, 0.02)) * vec2(1.0, 0.86)) - 0.68 - 0.3 * up * fbm(vec2(ang * 7.0, uT * 5.0 + rad)) - 0.06 * fbm(vec2(ang * 11.0, 3.0));
        col *= smoothstep(-0.01, 0.035, head);
        col += vec3(1.0, 0.1, 0.04) * exp(-abs(head) * 38.0) * 0.45 * (0.4 + fl);
        return col + eyes; }
      vec3 face(vec2 p) {
        if (uNew > 0.5) return faceNow(p);
        float e = min(eyeD(p, 1.0), eyeD(p, -1.0));
        vec3 eyes = vec3(1.0, 0.93, 0.86) * (1.0 - smoothstep(-0.014, 0.004, e)) * 1.8 + vec3(1.0, 0.1, 0.04) * exp(-max(e, 0.0) * 13.0) * 0.9;
        if (uEyes > 0.5) return eyes;
        float ang = atan(p.x, p.y), rad = length(p * vec2(1.0, 0.9)), fl = fbm(vec2(ang * 2.5, rad * 2.6 - uT * 5.0));
        vec3 col = vec3(0.85, 0.04, 0.02) * smoothstep(1.6, 0.55, rad - fl * 0.8) * (0.3 + 1.2 * fl * fl);
        float head = length(p * vec2(1.0, 0.84)) - 0.64 - 0.07 * fbm(vec2(ang * 5.0, uT * 4.0));
        float jaw = length((p - vec2(0.0, -0.3 - 0.36 * uJaw)) * vec2(1.2, 1.0)) - 0.5;
        vec2 hp = p - vec2(0.0, 0.46);
        float brim = length(hp * vec2(0.6, 3.4)) - 0.66, cone = max(abs(hp.x + 0.22 * hp.y * hp.y) - 0.44 * (1.0 - hp.y / 1.15), -hp.y);
        float sil = min(min(head, jaw), min(brim, cone));
        col *= smoothstep(-0.01, 0.035, sil);
        col += vec3(1.0, 0.1, 0.04) * exp(-abs(sil) * 38.0) * 0.4 * (0.4 + fl);
        col += eyes;
        float w = 0.5, ax = clamp(abs(p.x) / w, 0.0, 1.0), fall = 1.0 - ax * ax;
        float yT = -0.2 + 0.75 * p.x * p.x, yB = yT - (0.035 + 0.62 * uJaw) * fall;
        float inside = step(abs(p.x), w) * smoothstep(0.0, 0.008, yT - p.y) * smoothstep(0.0, 0.008, p.y - yB);
        float tx = p.x * 5.5 + 0.02 * sin(p.y * 40.0), t1 = abs(fract(tx) - 0.5) * 2.0, t2 = abs(fract(tx + 0.5) - 0.5) * 2.0;
        float len1 = (0.11 + 0.3 * uJaw) * (0.25 + 0.75 * fall) * (0.6 + 0.7 * h1(vec2(floor(tx), 3.0))), len2 = (0.09 + 0.26 * uJaw) * (0.25 + 0.75 * fall) * (0.6 + 0.7 * h1(vec2(floor(tx + 0.5), 7.0)));
        float teeth = max(step(yT - p.y, len1 * (1.0 - t1)), step(p.y - yB, len2 * (1.0 - t2)));
        float deep = smoothstep(0.0, 0.17, min(yT - p.y, p.y - yB));
        vec3 maw = mix(vec3(0.75, 0.04, 0.02), vec3(0.03, 0.0, 0.0), deep) + vec3(0.9, 0.08, 0.03) * 0.35 * fbm(vec2(p.x * 7.0, p.y * 3.0 - uT * 9.0)) * deep;
        col = mix(col, mix(maw, vec3(1.0, 0.92, 0.84) * 1.7, teeth), inside);
        col += vec3(1.0, 0.1, 0.04) * exp(-max(max(p.y - yT, yB - p.y), 0.0) * 22.0) * step(abs(p.x), w + 0.06) * 0.5 * (1.0 - inside);
        return col; }
      void main() {
        vec2 q = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
        float f1 = h1(vec2(uSeed, 5.0)), f2 = h1(vec2(uSeed, 6.0)), f3 = h1(vec2(uSeed, 7.0));
        float wreck = uTear * (0.45 + 1.1 * step(0.5, f1));
        float tr = h1(vec2(floor(vUv.y * 40.0), uSeed)) - 0.5; q.x += tr * tr * tr * 3.2 * wreck;
        float bl = h1(vec2(floor(vUv.y * 7.0 + f3 * 3.0), uSeed + 3.0)); q.x += step(0.72, bl) * (f2 - 0.5) * 1.3 * wreck; q.y += step(0.9, bl) * (f1 - 0.5) * 0.5 * wreck;
        vec2 p = q / (uScale * (1.0 + (f2 - 0.3) * 0.8 * uTear)) + (vec2(f1, f3) - 0.5) * 0.3 * uTear; p.y -= 0.15;
        p += (vec2(fbm(p * 2.5 + uSeed), fbm(p * 2.5 - uSeed)) - 0.5) * 0.42 * wreck;
        p.y += 0.5 * wreck * max(0.0, -p.y) * (fbm(vec2(p.x * 9.0, uSeed)) - 0.3);
        p.x *= 1.0 + 0.35 * wreck * sin(p.y * 9.0 + uSeed);
        float sp = 0.02 + 0.09 * wreck;
        vec3 c = face(p); c.r = max(c.r, face(p + vec2(sp, 0.0)).r * 0.9); c.gb = max(c.gb, face(p * (1.0 + 0.25 * wreck) - vec2(sp, sp * 0.6)).gb * 0.55);
        c *= 0.75 + 0.5 * h1(vUv * 913.0 + uSeed); c *= 1.0 - 0.12 * dot(q, q);
        c *= 0.8 + 0.2 * step(0.5, fract(vUv.y * 180.0));
        if (f3 > 1.0 - 0.34 * uTear) c = (1.0 - clamp(c, 0.0, 1.0)) * vec3(1.25, 0.1, 0.06);
        c += vec3(1.0, 0.55, 0.45) * max(0.0, 1.0 - uT / 0.05);
        gl_FragColor = vec4(max(c, 0.0) * uFace, uBlack); }` });
  const scareQuad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), scareMat); scareQuad.frustumCulled = false; scareQuad.renderOrder = 99999; scareQuad.visible = false; scene.add(scareQuad);
  const scareMay = () => ended < 0 && entered && (state === 'float' || state === 'spent' || state === 'cast' || state === 'held') && hud.you > 0 && !ecl.on && !last.on && (!time || time.phase === 'idle');
  function scareBegin() {
    const H = SC.heat, heat = clamp(H[0] + H[1] * scare.count + H[2] * (1 - hud.boss / B.health), 0, 1);
    Object.assign(scare, { t: 0, dodged: false, hit: false, heat, len: lerp(SC.lasts[0], SC.lasts[1], heat) }); scareQuad.visible = true; scare.count++;
    cue('scare', { n: scare.n, heat });
  }
  /** One of the three moments of the fight that have it. */
  function scareBeat() { if (!SCARE_TIMER && (!meadow || walker === you) && hud.you > 0 && ended < 0 && entered && scare.t < 0 && (!time || time.phase === 'idle')) scareBegin(); }
  function scareOut() { scare.t = -1; scareQuad.visible = false; scare.due = SC.first; scare.count = 0; }
  function scareRuns(rdt) {
    const s = scare, U = scareMat.uniforms; s.t += rdt;
    if (Math.floor(s.t * 30) !== Math.floor((s.t - rdt) * 30)) s.seed = R() * 100;
    const k = Math.min(1, s.t / s.len), e = 1 - (1 - k) ** 3, on = s.t < s.len;
    U.uSeed.value = s.seed; U.uT.value = s.t; U.uAspect.value = camera.aspect; U.uBlack.value = on ? 1 : 0; U.uFace.value = on ? 1 : 0; U.uEyes.value = 0; U.uOpen.value = 1;
    U.uScale.value = 1.0 + (0.5 + 0.4 * s.heat) * e; U.uJaw.value = 0.55 + 0.45 * smooth(k * 4); U.uTear.value = (0.3 + 0.7 * s.heat) * (0.7 + 0.3 * k); shake = Math.max(shake, 1.1);
    // (a dash while he is on you is out of it)
    if (on && Math.hypot(walker.vel.x, walker.vel.z) > SC.dash) s.dodged = true;
    if (!on && !s.hit) { s.hit = true; if (SCARE_TIMER && !s.dodged) { hurtYou(SC.damage, me.x, me.z, 0, 0, 'scare'); white = Math.max(white, 0.3); shake = Math.max(shake, 1.3); } }
    if (s.t >= s.len + 0.03) { s.t = -1; scareQuad.visible = false; grin.flare = 1; s.due = between(SC.every[0], SC.every[1]); wait = Math.max(wait, 0.5); }
  }
  // ---- the shade does as he did, a beat after ----
  const echo = { kind: '', t: 0, hot: 0 };
  function echoSet(kind) { if (B.echo[kind][part - 1] && umbra.on > 0.9 && ended < 0) { echo.kind = kind; echo.t = B.echo.after; cue('echoTell', { p: tmp.set(umbra.x, f.y + umbra.tall * 0.6, umbra.z) }); } }
  function echoRuns(dt) {
    const E = B.echo;
    echo.hot += ((echo.kind ? 1 - 0.6 * echo.t / E.after : 0) - echo.hot) * Math.min(1, dt * (echo.kind ? 12 : 3));
    if (!echo.kind) return;
    if (state === 'down' || state === 'turn' || ended >= 0 || umbra.on < 0.9 || hud.you <= 0) { echo.kind = ''; return; }
    echo.t -= dt; if (echo.t > 0) return;
    const kind = echo.kind; echo.kind = ''; echo.hot = 1.6;
    if (kind === 'wave') {
      const w = waves.find((x) => !x.on); if (!w) return;
      const dx = f.x - umbra.x, dz = f.z - umbra.z, d = Math.hypot(dx, dz) || 1;
      Object.assign(w, { on: true, x: umbra.x, z: umbra.z, dx: dx / d, dz: dz / d, s: 2, hit: false, wide: B.wave.wide * E.wide, tall: E.tall }); w.mesh.visible = true; bladeLay(w);
      shake = Math.max(shake, 0.5); cue('waveEcho', { p: tmp.set(umbra.x, f.y + 2, umbra.z) });
    } else if (kind === 'bolt') {
      const mesh = markFree(); if (!mesh) return;
      marks.push({ kind: 'bolt', mesh, x: f.x, z: f.z, t: 0, off: [0, 0], locked: false, wide: B.bolt.wide * E.boltWide, tell: E.boltTell, follows: B.bolt.follows, great: true });
      cue('boltMark', { p: tmp.set(f.x, f.y, f.z) });
    } else if (kind === 'walk') {
      const Wk = B.last.walk, dx = f.x - umbra.x, dz = f.z - umbra.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, n = Math.min(14, Math.ceil((d + Wk.past - Wk.from) / Wk.gap));
      for (let i = 0; i < n; i++) { const mesh = markFree(); if (!mesh) break; const s_ = Wk.from + i * Wk.gap, at = inMeadow({ x: umbra.x + ux * s_, z: umbra.z + uz * s_ });
        marks.push({ kind: 'bolt', mesh, x: at.x, z: at.z, t: -i * Wk.each, off: [0, 0], locked: false, wide: Wk.wide, tell: Wk.tell, follows: 0, walk: i + 1, lastOf: i === n - 1 }); }
      cue('boltMark', { p: tmp.set(umbra.x + ux * Wk.from, f.y, umbra.z + uz * Wk.from) });
    }
  }
  function wavesRun(dt) {
    const Wv = B.wave, now = performance.now() * 0.001;
    for (const w of waves) {
      if (!w.on) continue;
      w.s += Wv.speed * dt; bladeLay(w); w.mesh.material.uniforms.uNow.value = now; w.mesh.material.uniforms.uOn.value = Math.min(1, (Wv.far - w.s) / 8);
      // (where you are, as the blade has it: how far along its way, how far to its side)
      const px = f.x - w.x, pz = f.z - w.z, along = px * w.dx + pz * w.dz, side = (px * w.dz - pz * w.dx) / (w.wide * 0.5);
      if (!w.hit && hud.you > 0 && Math.abs(side) < 1 && Math.abs(along - (w.s - Wv.bow * side * side)) < 0.9 && f.y - groundAt(f.x, f.z) < Wv.high) { w.hit = true; hurtYou(Wv.damage, f.x - w.dx, f.z - w.dz, Wv.throw, 4, 'wave'); cue('waveHit', { p: f }); }
      for (let q = 0; q < 3; q++) if (R() < 60 * dt) { const u = rnd(1), x = w.x + w.dx * (w.s - Wv.bow * u * u) + w.dz * u * w.wide * 0.5, z = w.z + w.dz * (w.s - Wv.bow * u * u) - w.dx * u * w.wide * 0.5; fx.spawn({ kind: 1, x, y: groundAt(x, z) + 0.15, z, vx: -w.dx * 4 + rnd(1.5), vy: 1.5 + 3 * R(), vz: -w.dz * 4 + rnd(1.5), life: 0.4 + 0.4 * R(), size: [0.06, 0.016], colour: HOT, grav: -7, drag: 1 }); }
      tmp.set(w.x + w.dx * w.s, 0, w.z + w.dz * w.s);
      if (w.s > Wv.far || Math.hypot(tmp.x - world.home[0], tmp.z - world.home[1]) > world.edge + 6) { w.on = false; w.mesh.visible = false; }
    }
  }
  // (the cut he makes all round himself as he comes out of his sign)
  const sweep = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uOn; varying vec2 vP; void main() { float d = length(vP); float a = smoothstep(0.8, 0.97, d) * (1.0 - smoothstep(0.985, 1.0, d)); gl_FragColor = vec4(vec3(3.0, 0.24, 0.1) * a * uOn, 1.0); }' }));
  sweep.frustumCulled = false; sweep.visible = false; sweep.renderOrder = 29; scene.add(sweep);
  const swept = { t: -1, x: 0, y: 0, z: 0, wide: 5, secs: 0.32 };
  // (his Cleave as a rake of five claws, blendi's pick of three concepts 2026-12-09; `&rake=0` on the link shows the ring it was, `&claws=N` sets how bright)
  const RAKE = !/[?&]rake=0/.test(location.search), rake = createRake({ scene, tex: clawTex, groundAt, flame: (x, y, z, k) => fx.spawn({ kind: 3, x, y, z, vx: rnd(0.3), vy: 0.7 + R(), vz: rnd(0.3), life: 0.3 + 0.35 * R(), size: [0.22 + 0.2 * k, 0.04], colour: R() < 0.5 ? EMBER : HOT }) });
  { const m = /[?&]claws=([\d.]+)/.exec(location.search); if (m) rake.bright = Number(m[1]); }
  // (the black sun's ray: a pillar of dark from the sky to the ground, red along its edges, and a ring where it stands)
  const rayMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uOn: { value: 0 }, uDark: { value: 0 }, uHot: { value: 0 }, uNow: { value: 0 }, uSoft: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vH; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * vec3(position.x, 0.0, position.z); vV = cameraPosition - w.xyz; vH = position.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uOn; uniform float uDark; uniform float uHot; uniform float uNow; uniform float uSoft; varying vec3 vN; varying vec3 vV; varying float vH;
      void main() {
        float e = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float rim = pow(clamp(e, 0.0, 1.0), 2.2), flick = 0.82 + 0.18 * sin(uNow * 37.0 + vH * 900.0) * sin(uNow * 13.0 - vH * 260.0);
        // (it thins to nothing far up, where it goes into the sky)
        float up = 1.0 - smoothstep(0.55, 1.0, vH);
        vec3 col = vec3(3.4, 0.24, 0.08) * rim * flick * uHot + vec3(1.1, 0.05, 0.03) * (0.25 + 0.75 * rim) * (1.0 - uDark) * uHot;
        float a = uDark * (0.35 + 0.6 * smoothstep(0.0, 0.5, 1.0 - e));
        // (soft: not a beam but light standing in the air, most where it is looked through, nothing at its edge)
        col = mix(col, vec3(1.5, 0.1, 0.045) * pow(clamp(1.0 - e, 0.0, 1.0), 1.6) * (0.5 + 0.12 * sin(uNow * 2.3 + vH * 40.0)), uSoft);
        gl_FragColor = vec4(col * uOn * up, a * uOn * up * 0.85);
      }` });
  const rayBeam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0), rayMat); rayBeam.frustumCulled = false; rayBeam.visible = false; rayBeam.renderOrder = 8; scene.add(rayBeam);
  const rayRing = new THREE.Mesh(sweep.geometry, sweep.material.clone()); rayRing.frustumCulled = false; rayRing.visible = false; rayRing.renderOrder = 29; scene.add(rayRing);
  const ray = { on: false, P: V(), v: V(), bite: 0, laid: V(), hot: 0 }, UPY = V(0, 1, 0);
  // (as it burns it is the torrent (torrent.js; blendi's pick of the concepts, 2026-12-09): `tor`, how much of it. `&beam=N` on the link: how bright its light is, of what it was made)
  const torrent = createTorrent({ scene, tex: clawTex }), rayTilt = V(0, 1, 0); { const b_ = Number(new URLSearchParams(location.search).get('beam')); if (b_ > 0) torrent.bright = b_; }
  const AT_BEAM = /[?&]at=beam/.test(location.search); let atBeam = false;
  // (`&show=comets` or `&show=cleave` on the link, to look at one thing of his: once he is here it is the only thing he does, again and again)
  const SHOW = { comets: 'flick', cleave: 'reap' }[/[?&]show=(\w+)/.exec(location.search)?.[1]] ?? null;
  const TORRENT = !/[?&]torrent=0/.test(location.search);   // (`&torrent=0` on the link: the beam as it was before, to set one beside the other)
  function rayShow(wide, on, dark, hot, soft = 0, tor = 0) {
    if (tor > 0.004 && on > 0.002) { const e_ = 1.6, gx = groundAt(ray.P.x + e_, ray.P.z) - groundAt(ray.P.x - e_, ray.P.z), gz = groundAt(ray.P.x, ray.P.z + e_) - groundAt(ray.P.x, ray.P.z - e_); rayTilt.set(-gx, 2 * e_, -gz).normalize(); torrent.show(ray.P, sky.dir, wide, tor * on, camera, performance.now() * 0.001, rayTilt); } else torrent.hide();
    const on0 = on; on *= 1 - tor;
    rayBeam.visible = rayRing.visible = on > 0.002 || tor > 0.004; if (!rayBeam.visible) return; rayBeam.visible = on > 0.002;
    rayBeam.position.copy(ray.P); rayBeam.quaternion.setFromUnitVectors(UPY, sky.dir); rayBeam.scale.set(wide, 700, wide);
    rayMat.uniforms.uSoft.value = soft; rayMat.uniforms.uOn.value = on; rayMat.uniforms.uDark.value = dark; rayMat.uniforms.uHot.value = hot; rayMat.uniforms.uNow.value = performance.now() * 0.001;
    rayRing.position.set(ray.P.x, ray.P.y + 0.25, ray.P.z); rayRing.scale.setScalar(B.ray.wide * 0.62 * (0.9 + 0.1 * Math.sin(performance.now() * 0.02))); rayRing.material.uniforms.uOn.value = on0 * (0.5 + 0.5 * hot);
  }
  function rayOut() { ray.on = false; rayBeam.visible = rayRing.visible = false; torrent.hide(); }

  // ---- coming and going ----
  function vanish() {
    chest(tmp); sprays(tmp, EMBER, 46, 6, 3, 0.6); smoke(tmp, 10, 0.6); ring(tmp.setY(me.y + 0.2), BLOOD, 20, 5);
    me.shown = false; cue('blinkOut', { p: tmp });
  }
  function appear(x, z) {
    me.x = x; me.z = z; inMeadow(me); me.vx = me.vz = 0; me.y = groundAt(me.x, me.z) + me.lift; me.yaw = Math.atan2(f.x - me.x, f.z - me.z);
    me.shown = true; chest(tmp); sprays(tmp, EMBER, 40, 7, 3, 0.6); smoke(tmp, 8, 0.6); ring(tmp.setY(me.y + 0.2), EMBER, 26, 7); cue('blinkIn', { p: tmp });
  }
  /** What he held is gone: none of it is left in the air. */
  function lose() {
    if (!atk) return;
    if (atk.kind === 'moon' && moonHeld()) moonOut();
    if (atk.kind === 'collapse' && col.mine && hole.phase === 'open') { col.choked = true; hole.release(); }
    if (atk.kind === 'bolt') marksOut(false, 'bolt');
    if (atk.kind === 'reap') { marksOut(false, 'sign'); if (!me.shown) appear(me.x, me.z); }
    if (atk.kind === 'fall' && !atk.met) { fallMoon.visible = fallGlow.visible = false; marksOut(true); }
    lane.visible = fan.visible = false; pounce.visible = false; beast.clip = null; beast.arm = 0; beast.pitch = 0; atk = null; circle = 0; reach = false;
  }
  /** What he called is gone from the sky with him: the ray, the small moon and its shadow, the stars not yet falling. */
  function bgOut() {
    if (bg.ray) { bg.ray = null; rayOut(); cue('rayEnd', {}); }
    if (bg.corona) { bg.corona = null; shadeBreaks(); cue('coronaEnd', {}); }
    if (bg.hole) { bg.hole = null; if (col.mine && hole.phase === 'open') { col.choked = true; hole.release(); } }
    if (bg.stars) { bg.stars = null; marksOut(false, 'star'); for (let i = 0; i < fig.n; i++) if (fig.k[i] > 0.3) sprays(fig.pts[i], EMBER, 8, 4, 3, 0.5); }
  }
  /** He has called one of them: a short roar, and he is on all fours and coming. */
  function call() { beginHunt(); atk.call = true; }
  /** He is thrown down: on the ground, and yours, for so long. */
  function thrownDown(secs, text) {
    lose(); bgOut(); state = 'down'; rest = secs; chained = 0; me.want = 0; struck = 2; kick = 0; spentKind = 'down';
    if (text) word(text, tmp.set(me.x, me.y + 2.6 * S, me.z));
    chest(tmp); sprays(tmp, HOT, 40, 8, 1, 0.5, [0.05, 0.014]); ring(tmp.setY(me.y + 0.2), EMBER, 30, 9);
    shake = Math.max(shake, 0.6); cue('broken', { p: tmp }); cue('roar', { p: tmp, kind: 'hurt', k: size.g });
  }
  function broken() { thrownDown(B.broken, 'Broken'); }
  /** What he was doing is done: he is spent for a moment, or goes straight on to something more. */
  function done(base, alone = false) {
    lane.visible = fan.visible = false; pounce.visible = false; beast.clip = null; beast.arm = 0; beast.pitch = 0; atk = null; circle = 0; reach = false;
    if (frenzy()) { chained = 0; state = 'float'; wait = B.dead.between; return; }
    const lost = clamp((1 - hud.boss / B.health) / 0.8, 0, 1);
    if (!alone && chained < part && R() < lerp(B.string[0], B.string[1], lost)) { chained++; state = 'float'; wait = 0.3 / tempo; const nx0 = B.follows[lastKind]?.[part - 1], nx = Array.isArray(nx0) ? nx0[(turns[part] = (turns[part] ?? -1) + 1) % nx0.length] : nx0; again = nx && (nx !== 'reap' || W.reap <= 0) ? nx : null; return; }
    const strung = chained > 0; chained = 0;
    state = 'spent'; rest = (strung ? B.strung : base) / tempo; me.want = 0.12; spentKind = 'spent';
  }
  function begin(kind, o = {}) {
    atk = { kind, t: 0, taken: 0, breaks: false, n: 0, ...o }; state = 'cast'; lastKind = kind; t = 0;
    if (kind === 'moon' || kind === 'collapse' || kind === 'reap') great = lerp(B.great[0], B.great[1], clamp((1 - hud.boss / B.health) / 0.8, 0, 1));
  }
  function beginMoon(answer) {
    begin('moon', { breaks: true, answer, until: B.moon.form + B.moon.rise + B.moon.holds[part - 1] / tempo });
    Object.assign(moon, { phase: 'form', t: 0, R: 0.15, big: 0, answer, sunT: 0 }); tip(moon.C);
    W.moon = B.moon.every; me.want = 1.2; cue('moonForm', { p: moon.C });
  }
  function beginCollapse(at, there = false) {
    const C_ = B.collapse, p = V(at.x, 0, at.z);
    // (behind you, as he sees you: what he does to you next sends you its way. Or over your Explosion, to swallow it.)
    if (!there) { const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) || 1; p.x = f.x + (dx / d) * C_.off; p.z = f.z + (dz / d) * C_.off; }
    inMeadow(p, 8); p.y = groundAt(p.x, p.z);
    bg.hole = { t: 0, until: between(C_.holds[0], C_.holds[1]) }; great = Math.max(great, lerp(B.great[0], B.great[1], clamp((1 - hud.boss / B.health) / 0.8, 0, 1)));
    hole.his = 1; hole.big = there ? 1 : C_.big; hole.begin(p, tmp.set(me.x, me.y + 1.66 * S, me.z)); col.mine = true; col.choked = false; col.swallow = 0; col.was = 'open';
    W.collapse = C_.every; say('Collapse', 2.6); cue('collapse', { p }); call();
  }
  /** His black hole, as it stands: he is not held by it. */
  function holeTick(dt) {
    const b = bg.hole; if (!b) return; b.t += dt;
    if (!col.mine || hole.phase !== 'open') { bg.hole = null; return; }
    if (hole.hold(dt) || b.t >= b.until) { hole.release(); bg.hole = null; }
  }
  function beginReap() { begin('reap', { stage: 'out', at: V(), swept: 0, mark: null, fx: me.x, fz: me.z, cyc: 0 }); W.reap = B.reap.every; bound(); }
  /** He is off the mark: what he leaves where he was. */
  function bound() { const g = groundAt(me.x, me.z); tmp.set(me.x, g + 0.2, me.z); smoke(tmp, 8, 0.7 * S, 1.2); sprays(tmp, HOT, 16, 8, 1, 0.4, [0.05, 0.014]); shake = Math.max(shake, 0.3); kick = 1.4; cue('dart', { p: tmp }); }
  function beginRay() {
    bg.ray = { t: 0, stage: 'tell' }; W.ray = B.ray.every; great = Math.max(great, lerp(B.great[0], B.great[1], clamp((1 - hud.boss / B.health) / 0.8, 0, 1)));
    ray.on = true; ray.P.set(f.x, groundAt(f.x, f.z), f.z); ray.v.set(0, 0, 0); ray.bite = 0; ray.laid.copy(ray.P); ray.hot = 0;
    say('Black Sun', 2.6); cue('rayTell', { p: ray.P }); call();
  }
  function beginFall() {
    const F = B.fall, C = V((me.x + f.x) / 2, 0, (me.z + f.z) / 2); inMeadow(C, F.wide * 0.45); C.y = groundAt(C.x, C.z);
    fallen = true; lose(); bgOut(); state = 'fall'; t = 0; atk = { kind: 'fall', t: 0, taken: 0, breaks: false, stage: 'rise', C, rocks: 0, met: false, P: V(), R: 1, from: V(), R0: 1, edge: 0, up0: me.lift, x0: me.x, z0: me.z };
    me.want = 13; reach = true; say('Moonfall', 3.2); cue('fall', { p: C });
  }
  /** His next part begins: a ring of the night goes out from him (it takes nothing, and throws whoever is near away). */
  function turn(n) {
    lose(); bgOut(); part = n; state = 'turn'; t = 0; chained = 0; me.want = 2.6; reach = true;
    say(n === 2 ? 'Nightfall' : 'Midnight', 2.6); scareBeat();
    const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) || 1;
    if (d < 16 && hud.you > 0) { walker.vel.x += (dx / d) * 14 * (1 - d / 20); walker.vel.z += (dz / d) * 14 * (1 - d / 20); walker.vel.y = Math.max(walker.vel.y, 5); walker.grounded = false; }
    chest(tmp); ring(tmp, EMBER, 110, 30); ring(tmp, BLOOD, 90, 20); ring(tmp, EMBER, 70, 12); sprays(tmp, EMBER, 140, 14);
    Object.assign(swept, { t: 0, x: me.x, y: groundAt(me.x, me.z) + 0.7, z: me.z, wide: 44, secs: 1.05 });
    white = Math.max(white, 0.1); dark = Math.max(dark, 0.9); shake = Math.max(shake, 1.1); inkN = 4; zoom = Math.max(zoom, 3);
    for (const k of Object.keys(W)) W[k] = Math.min(W[k], 1.4);
    cue('midnight', { p: tmp }); cue('roar', { p: tmp, kind: part >= 3 ? 'mid' : 'grow' });
  }
  /** Everything of his that is out (his moon, his hole, his waves, his ray) put away: his end, or his going. */
  function putAway() {
    lose(); bgOut(); marksOut(true); for (const w of waves) { w.on = false; w.mesh.visible = false; } for (const fl of flicks) flickOff(fl); flicks.length = 0;
    if (moon.phase !== 'idle') moonOut(); if (col.mine && hole?.phase === 'open') { col.choked = true; hole.release(); }
    fallMoon.visible = fallGlow.visible = false; lane.visible = fan.visible = false; sweep.visible = false; rayOut();
  }
  function end() {
    if (ended >= 0) return;
    fd.stage = fd.on ? 'over' : '';
    putAway();
    if (last.on) { chest(tmp); sprays(tmp, HOT, 50, 8); sprays(tmp, EMBER, 60, 5); }
    ended = 0; state = 'ended'; me.want = 2.4; reach = false; circle = 0; inkN = 8; white = Math.max(white, 0.7); shake = Math.max(shake, 1.4); zoom = Math.max(zoom, 4);
    cue('dawn', { p: chest(tmp) }); cue('bedOff', {}); cue('roar', { p: tmp, kind: 'death', last: true });
  }

  // ---- what he does next ----
  function decide() {
    const d = dist(), free = (k) => W[k] <= 0, q = again; again = null;
    if (q) {
      if (q === 'hunt') return beginHunt(); if (q === 'rise') return beginHunt('rise'); if (q === 'leap' || q === 'swipe') { beginHunt(); atk.how = q; atk.passes = 0; atk.feint = false; return; } if (q === 'pass') { beginHunt(); atk.how = 'swipe'; atk.feint = false; atk.passes = B.hunt.pass.n[part - 1]; return; } if (q === 'feint') { beginHunt(); atk.how = 'swipe'; atk.passes = 0; atk.feint = true; return; }
      if (q === 'flick' || q === 'bolt' || q === 'wave' || q === 'dive') return begin(q);
      if (q === 'reap') return beginReap();
      if (q === 'moon') return beginMoon(false);
      if (q === 'collapse' && hole && !hole.busy) return beginCollapse(f);
      if (q === 'fall') return beginFall();
      if (q === 'ray') return beginRay();
      if (q === 'stars') return beginStars();
      if (q === 'corona') return beginCorona();
      if (q === 'turn') return turn(Math.min(3, part + 1));
      if (q === 'last') return beginFalse();
    }
    // (after his false death: nothing but the hunt, and no roar before it)
    if (frenzy()) { if (hud.you > 0 && !walker.grounded && f.y - groundAt(f.x, f.z) > B.hunt.air.over) return beginHunt('rise'); return beginHunt(d < B.hunt.swipeAt[part - 1] ? 'swipe' : 'run'); }
    // (what each part of his life must show before it can end: the night's black hole; midnight's black sun)
    { const press = hud.boss <= floorNow() + 1;
      if (part === 2 && !seen.hole && !bg.hole && hole && !hole.busy && (free('collapse') || press)) return beginCollapse(f);
      if (part >= 3 && !seen.ray && !bg.ray && !bg.corona && !bg.stars && !bg.hole && sky.hollow > 0.9 && (free('ray') || press)) return beginRay(); }
    // (your sun raised: his moon answers it. Your Explosion gathered: his collapse swallows it.)
    if (sunUp() && free('moon') && moon.phase === 'idle' && !ecl.on) return beginMoon(true);
    if (part >= 2 && blast?.phase === 'gather' && free('collapse') && hole && !hole.busy && !bg.hole) return beginCollapse(blast.centre, true);
    // (whoever stands far off, or stands gathering, is reaped)
    if (part >= 2 && free('reap') && (farT > 2.2 || gatherT > 0.9) && chained === 0) return beginReap();
    // (and now and then unasked, from the night on: it is his, and should be met in every fight)
    if (part >= 2 && free('reap') && chained === 0 && great <= 0 && R() < 0.3) return beginReap();
    // (too near: he is gone, and somewhere else; or the crescent, at once)
    if (nearT > 0.7) {
      // (blendi, 2026-12-08: "i don't think he should even teleport, I think he should just be fucking quick")
      if (free('swipeNear')) { W.swipeNear = 2.2; beginHunt('swipe'); me.lift = Math.min(me.lift, 0.6); return; }
      if (free('wave')) { W.wave = B.wave.every * 0.6; return begin('wave'); }
    }
    // (his great things: never one straight after another)
    if (great <= 0 && chained === 0) {
      const busy = bg.ray || bg.corona || bg.stars || bg.hole;
      const can = []; if (free('moon') && d > 11 && moon.phase === 'idle' && !ecl.on) can.push('moon'); if (!busy && part >= 2 && free('collapse') && hole && !hole.busy) can.push('collapse');
      // (the black sun is his once the moon is down: its ray is called before anything else that is great)
      if (!busy && part >= 3 && sky.hollow > 0.9 && free('ray')) return beginRay();
      if (!busy && !B.corona.out && part >= 3 && sky.hollow > 0.9 && free('corona')) return beginCorona();
      if (!busy && !B.stars.out && part >= 2 && free('stars')) can.push('stars');
      if (can.length) { const k = can[Math.floor(R() * can.length)]; return k === 'stars' ? beginStars() : k === 'moon' ? beginMoon(false) : beginCollapse(tmp.set(f.x + walker.vel.x * 0.5, 0, f.z + walker.vel.z * 0.5)); }
    }
    // (you are in the air: he comes up for you)
    if (free('rise') && hud.you > 0 && !walker.grounded && f.y - groundAt(f.x, f.z) > B.hunt.air.over) { W.rise = B.hunt.air.every; return beginHunt('rise'); }
    // (the hunt before anything small: it is what he is)
    if (free('hunt') && lastKind !== 'hunt' && d > 5) return beginHunt();
    // (the rest: whichever is ready, and never the same twice running)
    const can = ['flick', 'bolt', 'wave', 'dive'].filter((k) => free(k) && k !== lastKind && !(k === 'bolt' && marks.length > 2) && !(k === 'dive' && d < 7));
    if (!can.length) { wait = 0.25; return; }
    const k = can[Math.floor(R() * can.length)]; W[k] = B[k].every / tempo; begin(k);
  }

  function face(dt, rate = 6) { me.yaw = turnTo(me.yaw, Math.atan2(f.x - me.x, f.z - me.z), 1 - Math.exp(-dt * rate)); }
  function drift(dt, slow = 1) {
    const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    me.turn -= dt; if (me.turn <= 0) { me.turn = between(2.5, 5); if (R() < 0.5) me.side = -me.side; }
    // (his darts: of a sudden he is somewhere else round you, and at another height)
    const Fl = B.fly; fly.dart -= dt * slow;
    if (fly.dart <= 0 && fly.t <= 0 && slow >= 0.4 && me.shown) {
      const E = Fl.every[part - 1], a = Math.atan2(me.x - f.x, me.z - f.z) + (R() < 0.5 ? 1 : -1) * between(0.8, 2.1), r = Math.max(7, B.range[part - 1] + rnd(4.5)), to = inMeadow({ x: f.x + Math.sin(a) * r, z: f.z + Math.cos(a) * r });
      fly.dart = between(E[0], E[1]); fly.t = Fl.dash; fly.vx = (to.x - me.x) / Fl.dash; fly.vz = (to.z - me.z) / Fl.dash; fly.h = between(Fl.high[0], Fl.high[1]); me.side = R() < 0.5 ? 1 : -1;
      chest(tmp); sprays(tmp, EMBER, 16, 5, 3, 0.5); cue('dart', { p: tmp });
    }
    if (fly.t > 0) {
      fly.t -= dt; me.x += fly.vx * dt; me.z += fly.vz * dt; me.vx = fly.vx * 0.35; me.vz = fly.vz * 0.35; inMeadow(me); me.lift += (fly.h - me.lift) * Math.min(1, dt * 9);
      for (let q = 0; q < 3; q++) { const u = R(); fx.spawn({ kind: q ? 3 : 2, x: me.x - fly.vx * dt * u + rnd(0.3), y: me.y + (0.3 + 1.6 * R()) * S, z: me.z - fly.vz * dt * u + rnd(0.3), vx: rnd(0.6), vy: rnd(0.6), vz: rnd(0.6), life: 0.35 + 0.4 * R(), size: q ? [0.22, 0.03] : [0.5, 0.9], colour: q ? (q === 1 ? EMBER : BLOOD) : DARK, grav: 0, drag: 1 }); }
      face(dt, 14); return;
    }
    const rad = clamp((d - B.range[part - 1]) / 5, -1, 1) * 5.5 * slow, tan = Fl.speed[part - 1] * me.side * tempo * slow, k = 1 - Math.exp(-dt * 3);
    me.vx += (ux * rad - uz * tan - me.vx) * k; me.vz += (uz * rad + ux * tan - me.vz) * k;
    me.x += me.vx * dt; me.z += me.vz * dt; const was = me.x; inMeadow(me); if (me.x !== was) me.side = -me.side;
    face(dt);
  }
  function still(dt) { const k = Math.exp(-dt * 6); me.vx *= k; me.vz *= k; me.x += me.vx * dt; me.z += me.vz * dt; inMeadow(me); }

  // ---- each thing of his, a frame of it ----
  // ---- the hunt: the beast in him. On all fours over the ground, and then on you. ----
  function beginHunt(stage = 'drop') {
    const p = part - 1, d = dist();
    begin('hunt', { stage, st: 0, cyc: 0, step: 0, cool: 0, sw: -1, passes: (stage === 'drop' || (stage === 'run' && frenzy())) && R() < B.hunt.pass.odds ? B.hunt.pass.n[p] : 0, how: d > B.hunt.swipeAt[p] * 1.6 && R() < 0.5 ? 'leap' : 'swipe' });
    atk.feint = (stage === 'drop' || (stage === 'run' && frenzy())) && atk.how === 'swipe' && R() < B.hunt.feint.odds;
    W.hunt = B.hunt.every[p] / tempo; me.want = 0; fly.t = 0;
  }
  function roar(big = false) {
    chest(tmp); cue('roar', { p: tmp, n: scare.n, k: size.g, kind: big ? 'mid' : 'hunt' }); wrong.burst = Math.max(wrong.burst, 0.6); shake = Math.max(shake, 0.8); zoom = Math.max(zoom, 1.6); dark = Math.max(dark, 0.35); mask.laugh = 1;
    for (let i = 0; i < 26; i++) { const a = R() * 6.283, v = 9 + 7 * R(); fx.spawn({ kind: 2, x: tmp.x + Math.cos(a) * S, y: groundAt(me.x, me.z) + 0.3 + R() * 0.6, z: tmp.z + Math.sin(a) * S, vx: Math.cos(a) * v, vy: 0.6 + R(), vz: Math.sin(a) * v, life: 0.5 + 0.4 * R(), size: [0.8, 2.6], colour: DARK, grav: 0, drag: 2.5 }); }
    const H = B.hunt, d = dist(), near = H.push.near * Math.sqrt(size.k);
    if (d < near && hud.you > 0) { const k = (1 - d / near) * H.push.throw + 3; walker.vel.x += (f.x - me.x) / (d || 1) * k; walker.vel.z += (f.z - me.z) / (d || 1) * k; }
  }
  /** He comes down on a place with all of him: the ground gives, the air is pressed out, and whoever is near is struck or shoved. */
  function slam(x, z, wide, L, dry = false) {
    const g = groundAt(x, z), P = tmp2.set(x, g + 0.15, z), d = Math.hypot(f.x - x, f.z - z), big = 0.5 + 0.25 * (part - 1);
    Object.assign(swept, { t: 0, x, y: g + 0.5, z, wide: wide * L.shove, secs: 0.34 });
    sprays(P, HOT, 46, 13, 1, 0.5, [0.06, 0.016]); if (!dry) { smoke(P, 20, wide * 0.7, 1.8); sprays(P, DARK, 24, 8, 2, 0.9, [0.6, 1.6]); }
    for (let i = 0; i < (dry ? 0 : 30); i++) { const a = (i / 30) * 6.283 + rnd(0.2), v = (10 + 8 * R()) * (0.7 + 0.3 * big); fx.spawn({ kind: 2, x: x + Math.cos(a) * wide * 0.4, y: g + 0.25, z: z + Math.sin(a) * wide * 0.4, vx: Math.cos(a) * v, vy: 0.5 + 1.2 * R(), vz: Math.sin(a) * v, life: 0.55 + 0.4 * R(), size: [0.9, 3], colour: DARK, grav: 0, drag: 2.2 }); }
    const felt = clamp(1.6 - d / (wide * 3), 0.3, 1.4);
    shake = Math.max(shake, (1.1 + 0.5 * big) * felt); zoom = Math.max(zoom, 3.2 * felt); if (!dry) dark = Math.max(dark, 0.55 * felt); if (felt > 0.8 && !dry) inkN = Math.max(inkN, 3); wrong.burst = Math.max(wrong.burst, 0.3); kick = 2;
    cue('slam', { p: P });
    if (hud.you <= 0 || dry) return;
    if (d < wide && f.y - g < 2.4 + 1.2 * size.k) { hurtYou(L.damage, x - Math.sin(me.yaw) * 1.5, z - Math.cos(me.yaw) * 1.5, L.throw, 7, 'leap'); white = Math.max(white, 0.12); dark = Math.max(dark, 0.9); cue('waveHit', { p: f }); }
    else if (d < wide * L.shove && f.y - g < 3.5) { const k = (1 - (d - wide) / (wide * (L.shove - 1))) * 9 + 2; walker.vel.x += (f.x - x) / (d || 1) * k; walker.vel.z += (f.z - z) / (d || 1) * k; if (walker.grounded) { walker.vel.y = Math.max(walker.vel.y, 3.2); walker.grounded = false; } }
  }
  function huntRuns(dt, a) {
    const H = B.hunt, p = part - 1, k = size.k, fz = frenzy() ? B.dead.rests : 1; a.st += dt; me.want = 0; circle = 0; reach = false;
    if (a.stage === 'drop') {
      // (he falls to the ground and roars: this is what tells you he is coming)
      still(dt); face(dt, 10); me.lift += (0 - me.lift) * Math.min(1, dt * 14);
      const secs = a.call ? H.calls : H.roars;
      beast.clip = ['beast roar', lerp(H.roar[0], H.roar[1], clamp(a.st / secs, 0, 1))];
      if (!a.roared && a.st >= H.drop * secs / H.roars) { a.roared = true; roar(); }
      if (a.st >= secs) { a.stage = 'run'; a.st = 0; }
    } else if (a.stage === 'run' && a.sw < 0 && !a.arc && a.cool <= 0 && hud.you > 0 && !walker.grounded && f.y - groundAt(f.x, f.z) > H.air.over && dist() < 45) {
      a.stage = 'rise'; a.st = 0; a.passes = 0; a.feint = false; beast.arm = 0; W.rise = H.air.every;
    } else if (a.stage === 'run') {
      const want = Math.atan2(f.x - me.x, f.z - me.z), turn = Math.atan2(Math.sin(want - me.yaw), Math.cos(want - me.yaw)), v = H.speed[p] * (frenzy() ? B.dead.speed : 1) * Math.min(1, 0.6 + a.st * 5) * (a.cool <= 0 && !a.arc && Math.abs(turn) > 0.7 && dist() < H.swipeAt[p] * 1.6 ? 0.4 : 1);
      a.cool -= dt; { const tr = H.turns[p] * (a.wheels ? H.pass.wheel : 1); if (a.cool <= 0) me.yaw += clamp(turn, -tr * dt, tr * dt); }
      // (the feint: straight at you, and then not)
      if (a.feint && !a.arc && a.passes === 0 && a.cool <= 0 && a.sw < 0 && Math.abs(turn) < 0.6) { const d0 = dist(); if (d0 <= H.feint.at * H.swipeAt[p] && d0 > H.swipeAt[p] * 1.3) { a.feint = false; a.arc = { dir: R() < 0.5 ? 1 : -1, swept: 0 }; kick = 1.6; shake = Math.max(shake, 0.3); const g = groundAt(me.x, me.z); smoke(tmp.set(me.x, g + 0.2, me.z), 6, 0.6 * S, 1); sprays(tmp, HOT, 14, 8, 1, 0.35, [0.05, 0.014]); cue('dart', { p: tmp }); } }
      if (a.arc) { const ang = Math.atan2(me.x - f.x, me.z - f.z); me.yaw = ang + a.arc.dir * (Math.PI / 2 + 0.3); a.arc.swept += v * dt / Math.max(dist(), 2); a.st = Math.min(a.st, 1);
        if (a.arc.swept >= H.feint.sweep) { a.arc = null; a.wheels = true; me.yaw = Math.atan2(f.x - me.x, f.z - me.z); kick = 1.6; const g = groundAt(me.x, me.z); smoke(tmp.set(me.x, g + 0.2, me.z), 6, 0.6 * S, 1); cue('dart', { p: tmp }); } }
      const sx = Math.sin(me.yaw), sz = Math.cos(me.yaw), wasX = me.x, wasZ = me.z; me.x += sx * v * dt; me.z += sz * v * dt; inMeadow(me); me.vx = sx * 9; me.vz = sz * 9;
      a.cyc += dt * H.gait[p]; beast.clip = ['beast crawl', (a.cyc % 1) * 0.66];
      // (through you: his arm out as he goes by, and he does not stop)
      if (a.sw >= 0) { a.sw += dt; const u = a.sw / 0.2; if (u < 1) beast.arm = 1 - u; else { a.sw = -1; beast.arm = 0; } }
      if (a.passes > 0 && a.cool <= 0 && a.sw < 0 && Math.abs(turn) < 0.7 && dist() <= H.swipeAt[p] + 1) {
        a.passes--; a.gl = false; a.cool = H.pass.through; a.sw = 0; a.wheels = true; a.st = 0.3; kick = 1.8; cue('swipe', { p: chest(tmp) }); wrong.burst = Math.max(wrong.burst, 0.2);
        const off = Math.atan2(f.x - me.x, f.z - me.z), da = Math.abs(Math.atan2(Math.sin(off - me.yaw), Math.cos(off - me.yaw))), g = groundAt(me.x, me.z);
        for (let i = 0; i < 26; i++) { const an = me.yaw + (i / 25 - 0.5) * 2 * H.swipe.half, r = H.swipe.reach[p] * (0.4 + 0.5 * R()), x = me.x + Math.sin(an) * r, z = me.z + Math.cos(an) * r; fx.spawn({ kind: i % 3 ? 1 : 2, x, y: groundAt(x, z) + 0.3 + R() * 1.4 * S, z, vx: sx * 14 + rnd(2), vy: 1 + 3 * R(), vz: sz * 14 + rnd(2), life: 0.3 + 0.3 * R(), size: i % 3 ? [0.07, 0.018] : [0.7, 1.5], colour: i % 3 ? HOT : DARK, grav: i % 3 ? 6 : 0, drag: 1.5 }); }
        if (hud.you > 0 && da < H.swipe.half + 0.4 && f.y - g < 2 + 1.6 * k) { hurtYou(H.pass.damage, me.x - sz * 3, me.z + sx * 3, H.pass.throw, 3, 'swipe'); dark = Math.max(dark, 0.6); shake = Math.max(shake, 0.9); zoom = Math.max(zoom, 1.8); cue('waveHit', { p: f }); }
      }
      // (his hands and his feet on the ground: each is heard, and throws up what it lands on)
      if (Math.floor(a.cyc * 2) !== a.step) { a.step = Math.floor(a.cyc * 2); const g = groundAt(me.x, me.z); cue('gallop', { p: tmp.set(me.x, g, me.z), k: growOn ? size.g : (part - 1) / 2, soft: a.step % 2 }); smoke(tmp.set(me.x - sx * S * 0.5, g + 0.1, me.z - sz * S * 0.5), 3, 0.5 * S, 0.8); sprays(tmp, DARK, 6, 4, 2, 0.5, [0.3, 0.9]); const d_ = dist(), fk = growOn ? size.g : (part - 1) / 2; if (d_ < 60) { const near = 1 - d_ / 60; const beat = a.step % 2 ? 0.35 : 1; shake = Math.max(shake, (0.2 + 0.6 * fk) * near * beat); if (near > 0.3 && beat === 1) rumble(90, Math.min(1, (0.15 + 0.6 * fk) * near), 0.12 * near); } }
      a.stuck = Math.hypot(me.x - wasX, me.z - wasZ) < v * dt * 0.3 ? (a.stuck ?? 0) + dt : 0; const d = dist(), blocked = a.stuck > 0.35;
      // (the moment to parry his hand as he comes at a run: not while he has a feint in him yet)
      if (!a.gl && !a.feint && a.sw < 0 && !a.arc && a.cool <= 0 && hud.you > 0 && Math.abs(turn) < 0.8 && (a.passes > 0 ? d <= H.swipeAt[p] + 1 + v * (B.guard.parry.tell + 0.12) : a.how !== 'leap' && d <= H.swipeAt[p] + v * (B.guard.parry.tell + 0.12))) { a.gl = true; parryTell(); }
      if (a.passes > 0 || a.cool > 0 || a.sw >= 0 || a.arc) { if (a.st > H.long + 1.5) a.passes = 0; }
      else if (a.how === 'leap' ? d <= H.leapAt[p] && Math.abs(turn) < 0.5 : d <= H.swipeAt[p] && Math.abs(turn) < 0.8) { a.stage = a.how; a.st = 0; beast.pitch = 0; if (a.how === 'swipe') { a.st = H.swipe.tell; a.ran = true; a.dx = sx; a.dz = sz; wrong.burst = Math.max(wrong.burst, 0.25); } }
      else if (a.st > H.long || blocked) { if (d <= H.leapAt[p] * 1.5) { a.stage = 'leap'; a.st = 0; } else { beast.clip = null; done(B.rests * 0.5); } }
    } else if (a.stage === 'leap') {
      const Lp = H.leap, wide = Lp.wide[p];
      if (!a.gl && a.st >= Lp.tell + Lp.air - B.guard.parry.tell) { a.gl = true; parryTell(); }
      if (a.st < Lp.tell) {
        // (gathered on his haunches; where he will come down is seen on the ground, and follows you until he is off it)
        still(dt); face(dt, 9); beast.clip = ['beast crawl', ((a.cyc % 1) * 0.66)]; beast.pitch = -Lp.rears * smooth(a.st / Lp.tell);
        if (!a.told) { a.told = true; cue('diveTell', { p: chest(tmp) }); wrong.burst = Math.max(wrong.burst, Lp.tell); }
        a.tx = f.x + walker.vel.x * Lp.lead; a.tz = f.z + walker.vel.z * Lp.lead;
        { const dx = a.tx - me.x, dz = a.tz - me.z, d = Math.hypot(dx, dz) || 1, most = H.leapAt[p] * 1.6; if (d > most) { a.tx = me.x + dx / d * most; a.tz = me.z + dz / d * most; } }
        tmp3.set(a.tx, 0, a.tz); inMeadow(tmp3, 2); a.tx = tmp3.x; a.tz = tmp3.z;
        pounce.visible = true; pounce.position.set(a.tx, groundAt(a.tx, a.tz) + 0.09, a.tz); pounce.scale.setScalar(wide); pounce.material.uniforms.uT.value = clamp(a.st / (Lp.tell + Lp.air), 0, 1); pounce.material.uniforms.uOn.value = Math.min(1, a.st * 8); pounce.material.uniforms.uStar.value = 0;
      } else if (!a.landed) {
        if (!a.off) { a.off = true; a.fx = me.x; a.fz = me.z; const g = groundAt(me.x, me.z); tmp.set(me.x, g + 0.2, me.z); smoke(tmp, 10, 0.8 * S, 1.4); sprays(tmp, HOT, 20, 9, 1, 0.4, [0.05, 0.014]); shake = Math.max(shake, 0.35); kick = 1.6; cue('dive', { p: tmp }); me.yaw = Math.atan2(a.tx - me.x, a.tz - me.z); }
        const u = clamp((a.st - Lp.tell) / Lp.air, 0, 1), ox = me.x, oz = me.z;
        me.x = lerp(a.fx, a.tx, u); me.z = lerp(a.fz, a.tz, u); me.lift = me.want = 4 * Lp.high[p] * u * (1 - u); me.vx = (me.x - ox) / Math.max(dt, 1e-3) * 0.5; me.vz = (me.z - oz) / Math.max(dt, 1e-3) * 0.5;
        beast.clip = ['beast leap', lerp(0.95, 1.6, u)]; beast.pitch = Math.sin(Math.PI * Math.min(1, u * 1.15)) * H.leap.pitch; pounce.material.uniforms.uT.value = clamp((a.st) / (Lp.tell + Lp.air), 0, 1);
        // (what he leaves in the air behind him)
        for (let q = 0; q < 5; q++) fx.spawn({ kind: q === 4 ? 1 : 2, x: lerp(ox, me.x, R()) + rnd(0.22 * S), y: me.y + (0.4 + 0.8 * R()) * S, z: lerp(oz, me.z, R()) + rnd(0.22 * S), vx: rnd(1), vy: rnd(1), vz: rnd(1), life: q === 4 ? 0.25 : 0.4 + 0.4 * R(), size: q === 4 ? [0.05, 0.012] : [0.9 * k, 1.8 * k], colour: q === 4 ? HOT : DARK, grav: 0, drag: 1 });
        if (u >= 1) { a.landed = true; beast.pitch = 0; a.st = Lp.tell + Lp.air; me.lift = me.want = 0; me.vx = me.vz = 0; pounce.visible = false; slam(me.x, me.z, wide, Lp); }
      } else {
        // (down, and slow to rise: he is yours)
        const u = clamp((a.st - Lp.tell - Lp.air) / (Lp.rests * fz), 0, 1); still(dt); beast.clip = ['beast leap', lerp(1.6, 2.5, u)];
        if (u >= 1) { beast.clip = null; done(B.rests * 0.6); }
      }
    } else if (a.stage === 'swipe') {
      const Sw = H.swipe, reach_ = Sw.reach[p];
      if (a.st < Sw.tell) {
        still(dt); face(dt, 8); beast.clip = ['beast swipe', lerp(0.12, 0.78, a.st / Sw.tell)]; beast.arm = smooth(a.st / Sw.tell) * 0.5;
        if (!a.told) { a.told = true; cue('diveTell', { p: chest(tmp) }); wrong.burst = Math.max(wrong.burst, Sw.tell); if (!a.gl) { a.gl = true; parryTell(); } }
        a.dx = Math.sin(me.yaw); a.dz = Math.cos(me.yaw);
      } else if (a.st < Sw.tell + Sw.swings) {
        const u = (a.st - Sw.tell) / Sw.swings; beast.clip = ['beast swipe', lerp(0.78, 1.22, u)]; beast.arm = 0.5 + 0.5 * smooth(u * 2);
        // (and he comes forward with it)
        me.x += a.dx * Sw.lunge[p] / Sw.swings * dt; me.z += a.dz * Sw.lunge[p] / Sw.swings * dt; inMeadow(me);
        if (!a.swung) { a.swung = true; kick = 1.8; shake = Math.max(shake, 0.6); cue('swipe', { p: chest(tmp) }); }
        if (!a.hit && u >= (a.ran ? 0 : 0.4)) { a.hit = true; const g = groundAt(me.x, me.z);
          // (what his hand tears out of the air and the ground, all along its way)
          for (let i = 0; i < 40; i++) { const an = me.yaw + (i / 39 - 0.5) * 2 * Sw.half, r = reach_ * (0.45 + 0.55 * R()), x = me.x + Math.sin(an) * r, z = me.z + Math.cos(an) * r; fx.spawn({ kind: i % 3 ? 1 : 2, x, y: groundAt(x, z) + 0.3 + R() * 1.6 * S, z, vx: Math.sin(an) * 9 + rnd(2), vy: 1 + 3 * R(), vz: Math.cos(an) * 9 + rnd(2), life: 0.3 + 0.4 * R(), size: i % 3 ? [0.07, 0.018] : [0.7, 1.6], colour: i % 3 ? HOT : DARK, grav: i % 3 ? 6 : 0, drag: 1.5 }); }
          const d = dist(), off = Math.atan2(f.x - me.x, f.z - me.z), da = Math.abs(Math.atan2(Math.sin(off - me.yaw), Math.cos(off - me.yaw)));
          if (hud.you > 0 && d < reach_ && da < Sw.half && f.y - g < 2 + 1.6 * k) { hurtYou(H.up.damage, me.x, me.z, 1.5, H.up.launch[p], 'swipe'); dark = Math.max(dark, 0.25); shake = Math.max(shake, 1); zoom = Math.max(zoom, 2); white = Math.max(white, 0.06); cue('waveHit', { p: f });
            a.stage = 'up'; a.st = 0; a.fx = me.x; a.fz = me.z; a.fl = me.lift; a.ox = (me.x - f.x) / (d || 1); a.oz = (me.z - f.z) / (d || 1); a.tx = me.x; a.tz = me.z; a.ty = f.y; cue('dive', { p: chest(tmp) }); return; }
        }
      } else {
        const u = clamp((a.st - Sw.tell - Sw.swings) / (Sw.rests * fz), 0, 1); still(dt); beast.clip = ['beast swipe', lerp(1.22, 2.0, u)]; beast.arm = 1 - smooth(u * 2.5);
        if (u >= 1) { beast.clip = null; beast.arm = 0; done(B.rests * 0.6); }
      }
    } else if (a.stage === 'rise') {
      const A = H.air, Up = H.up;
      if (a.st < A.tell) {
        // (gathered under you)
        still(dt); face(dt, 14); beast.clip = ['beast crawl', 0.2]; beast.pitch = -0.5 * smooth(a.st / A.tell);
        if (!a.told) { a.told = true; cue('diveTell', { p: chest(tmp) }); wrong.burst = Math.max(wrong.burst, A.tell + 0.25); parryTell(); }
      } else {
        if (a.beat == null) {
          a.beat = 0; a.bt = 0; a.fx = me.x; a.fz = me.z; a.fl = me.lift; const d = dist() || 1; a.ox = (me.x - f.x) / d; a.oz = (me.z - f.z) / d;
          // (he leaves the ground, and it knows)
          const g = groundAt(me.x, me.z); tmp.set(me.x, g + 0.2, me.z); smoke(tmp, 12, 0.8 * S, 1.2); sprays(tmp, HOT, 30, 12, 1, 0.45, [0.06, 0.016]); Object.assign(swept, { t: 0, x: me.x, y: g + 0.5, z: me.z, wide: 2.2 * S, secs: 0.3 });
          shake = Math.max(shake, 0.7); kick = 2; cue('dive', { p: tmp }); cue('slam', { p: tmp });
        }
        a.bt += dt; const secs = a.beat === 0 ? A.dash : A.cross, u = smooth(a.bt / secs), side = a.beat === 0 ? 1 : -1, off = Math.max(A.off, 0.6 * S);
        const tx = f.x + a.ox * side * off, tz = f.z + a.oz * side * off, ty = f.y + 1.6 - 0.6 * S, ox = me.x, oz = me.z, oy = me.y;
        me.x = lerp(a.fx, tx, u); me.z = lerp(a.fz, tz, u); const g = groundAt(me.x, me.z); me.lift = me.want = Math.max(0, lerp(a.fl, ty - g, u)); me.vx = me.vz = 0;
        me.yaw = a.beat === 0 ? Math.atan2(f.x - me.x, f.z - me.z) : Math.atan2(-a.ox, -a.oz); beast.clip = ['beast leap', lerp(0.95, 1.2, u)]; beast.pitch = 0.7 * (1 - u); beast.arm = 0.4 + 0.6 * u;
        for (let q = 0; q < 4; q++) fx.spawn({ kind: 1, x: lerp(ox, me.x, R()) + rnd(0.25 * S), y: lerp(oy, g + me.lift, R()) + (0.3 + 0.8 * R()) * S, z: lerp(oz, me.z, R()) + rnd(0.25 * S), vx: rnd(1), vy: rnd(1), vz: rnd(1), life: 0.28, size: [0.06, 0.014], colour: HOT, grav: 0, drag: 1 });
        if (a.bt >= secs) {
          const near = Math.hypot(f.x - (me.x - a.ox * side * off), f.z - (me.z - a.oz * side * off)), has = hud.you > 0 && near < A.near[p];
          kick = 1.8; cue('swipe', { p: chest(tmp) });
          // (no sparks thrown at the blow: so near your eyes they are round lights, and cheap)
          if (has) {
            hurtYou(A.hit, me.x, me.z, 0, A.pop, 'swipe'); walker.vel.x *= 0.2; walker.vel.z *= 0.2; walker.vel.y = A.pop; shake = Math.max(shake, 0.9); zoom = Math.max(zoom, 1.8); dark = Math.max(dark, 0.25); cue('waveHit', { p: f });
            a.beat++; a.bt = 0; a.fx = me.x; a.fz = me.z; a.fl = me.lift;
            if (a.beat >= 2) { const d = dist() || 1; a.stage = 'up'; a.st = 0; a.ox = (me.x - f.x) / d; a.oz = (me.z - f.z) / d; a.tx = me.x; a.tz = me.z; a.ty = f.y; a.off = off; }
          } else { a.stage = 'up'; a.smashed = true; a.had = false; a.st = Up.rise + Up.holds; }
        }
      }
    } else if (a.stage === 'up') {
      // (you are in the air, and he is over you before you are at the top of it)
      const Up = H.up, all = Up.rise + Up.holds;
      if (!a.gl2 && !a.smashed && a.st < all - 0.2) { a.gl2 = true; parryTell(); }
      if (a.st < all) {
        const u = smooth(a.st / Up.rise);
        if (a.st < Up.rise) { a.off = Math.max(Up.off, 0.6 * S); a.tx = f.x + a.ox * a.off; a.tz = f.z + a.oz * a.off; a.ty = f.y + Math.max(0, Up.over - 0.6 * S); }
        const ox = me.x, oz = me.z, oy = me.y; me.x = lerp(a.fx, a.tx, u); me.z = lerp(a.fz, a.tz, u); const g = groundAt(me.x, me.z); me.lift = me.want = Math.max(0, lerp(a.fl, a.ty - g, u)); me.vx = me.vz = 0;
        me.yaw = Math.atan2(f.x - me.x, f.z - me.z); beast.clip = ['beast leap', lerp(0.95, 1.22, clamp(a.st / all, 0, 1))]; beast.pitch = 0.35 * u; beast.arm = 0.5;
        for (let q = 0; q < 3; q++) fx.spawn({ kind: 1, x: lerp(ox, me.x, R()) + rnd(0.25 * S), y: lerp(oy, g + me.lift, R()) + (0.3 + 0.8 * R()) * S, z: lerp(oz, me.z, R()) + rnd(0.25 * S), vx: rnd(1), vy: rnd(1), vz: rnd(1), life: 0.25, size: [0.05, 0.012], colour: HOT, grav: 0, drag: 1 });
      } else if (!a.smashed) {
        a.smashed = true; kick = 2; cue('swipe', { p: chest(tmp) });
        const near = Math.hypot(f.x - (me.x - a.ox * a.off), f.z - (me.z - a.oz * a.off));
        a.had = hud.you > 0 && near < Up.near[p];
        if (a.had) { hurtYou(Up.smash, me.x, me.z, 0, 0, 'smash'); walker.vel.x *= 0.15; walker.vel.z *= 0.15; walker.vel.y = -Up.down; walker.grounded = false; dark = Math.max(dark, 0.45); white = Math.max(white, 0.1); shake = Math.max(shake, 1.3); zoom = Math.max(zoom, 3); inkN = Math.max(inkN, 3); wrong.burst = Math.max(wrong.burst, 0.3); cue('waveHit', { p: f }); }
      } else if (!a.landed) {
        // (and he comes down after you, with all of him)
        me.lift = me.want = Math.max(0, me.lift - 60 * dt); beast.clip = ['beast leap', lerp(1.22, 1.6, clamp((a.st - all) / 0.18, 0, 1))]; beast.pitch = 0.5 * Math.min(1, me.lift); beast.arm = 0.5 * Math.min(1, me.lift);
        if (me.lift <= 0 && (!a.had || walker.grounded || a.st > all + 0.7)) { a.landed = true; a.st = 0; beast.pitch = 0; beast.arm = 0; slam(a.had ? f.x : me.x, a.had ? f.z : me.z, H.leap.wide[p], H.leap, true); }
      } else {
        const u = clamp(a.st / ((a.had ? Up.rests : Up.rests * 1.4) * fz), 0, 1); still(dt); beast.clip = ['beast leap', lerp(1.6, 2.5, u)];
        if (u >= 1) { beast.clip = null; done(B.rests * 0.6); }
      }
    }
  }
  // ---- what he has called, playing out while he is at you ----
  function starsRun(dt) {
    const a = bg.stars; if (!a) return; a.t += dt;
    const K = B.stars, n = fig.n, sp = K.spread[part >= 3 ? 1 : 0], C = K.chase;
    // (each star as it is set: its light in the figure, and its mark on the ground, which counts down to when it lands)
    while (fig.set < n && a.t >= K.first + fig.set * K.between) {
      const i = fig.set++, [u, v] = fig.at[i], mesh = markFree(), star = starPool.find((x) => !x.visible && !marks.some((k) => k.star === x)) ?? null;
      const x = fig.C.x - fig.F.z * u * sp, z = fig.C.z + fig.F.x * u * sp, gx = x + fig.F.x * v * sp, gz = z + fig.F.z * v * sp, left = (n - 1 - i) * K.between + K.holds + i * K.gap + K.falls;
      if (mesh) marks.push({ kind: 'star', mesh, star, i, x: gx, z: gz, t: 0, off: [0, 0], locked: false, wide: K.wide, tell: left, drop: K.falls, follows: 0, from: fig.pts[i] });
      kick = Math.max(kick, 0.5); cue('starSet', { p: fig.pts[i], i, n });
    }
    if (a.stage === 'set' && fig.set >= n) { a.stage = 'hang'; a.next = a.t + C.first; cue('starsSet', { p: chest(tmp) }); }
    // (and then the loose ones, out of the sky after you: each where you will be if you go on as you are going)
    while (a.stage === 'hang' && a.more > 0 && a.t >= a.next) {
      a.more--; a.next += C.between;
      const mesh = markFree(), star = starPool.find((x) => !x.visible && !marks.some((k) => k.star === x)) ?? null; if (!mesh) continue;
      tmp.set(f.x + walker.vel.x * C.tell * C.lead + rnd(C.off), 0, f.z + walker.vel.z * C.tell * C.lead + rnd(C.off)); inMeadow(tmp, 1);
      const x = tmp.x, z = tmp.z;
      marks.push({ kind: 'star', mesh, star, i: -1, x, z, t: 0, off: [0, 0], locked: false, wide: K.wide, tell: C.tell, drop: C.falls, follows: 0, from: V(x + fig.F.x * 9 + rnd(4), groundAt(x, z) + 30, z + fig.F.z * 9 + rnd(4)) });
    }
    // (a star that has left the figure is gone from it; when the last has left, it is over)
    let waiting = 0; for (const m of marks) if (m.kind === 'star') { if (m.locked) { if (m.i >= 0 && !fig.gone[m.i]) { fig.gone[m.i] = 1; kick = 1; } } else waiting++; }
    if (a.stage === 'hang' && waiting === 0 && a.more <= 0) bg.stars = null;
  }
  function rayRun(dt) {
    const a = bg.ray; if (!a) return; a.t += dt;
    const Y = B.ray;
    if (a.stage === 'tell') {
      // (a thread of red from the black sun to where you stand: it follows you, more and more slowly, and then stands)
      const k = 1 - smooth(a.t / (Y.tell * 0.8)); ray.P.x += (f.x - ray.P.x) * Math.min(1, dt * 9 * k); ray.P.z += (f.z - ray.P.z) * Math.min(1, dt * 9 * k); ray.P.y = groundAt(ray.P.x, ray.P.z);
      rayShow(lerp(0.08, 0.3, a.t / Y.tell), Math.min(1, a.t * 5), 0, 0.5 + 0.5 * (a.t / Y.tell));
      if (R() < 30 * dt) fx.spawn({ kind: 3, x: ray.P.x + rnd(Y.wide * 0.5), y: ray.P.y + 0.2, z: ray.P.z + rnd(Y.wide * 0.5), vx: 0, vy: 1 + 2 * R(), vz: 0, life: 0.5, size: [0.16, 0.03], colour: BLOOD });
      if (a.t >= Y.tell) { a.stage = 'burn'; a.t = 0; white = Math.max(white, 0.06); dark = Math.max(dark, 0.7); shake = Math.max(shake, 0.8); inkN = Math.max(inkN, 2); cue('ray', { p: ray.P, secs: Y.lasts }); fire?.scorch?.(ray.P.x, ray.P.z, Y.wide * 0.5); }
      return;
    }
    if (a.t > 2) seen.ray = true;
    const u = clamp(a.t / Y.lasts, 0, 1), sp = lerp(Y.speed[0], Y.speed[1], u), dx = f.x - ray.P.x, dz = f.z - ray.P.z, d = Math.hypot(dx, dz) || 1, k = 1 - Math.exp(-dt * Y.turns);
    // (it comes after you faster than you run, and cannot turn at once: it is turned inside, or dashed through)
    ray.v.x += ((dx / d) * sp - ray.v.x) * k; ray.v.z += ((dz / d) * sp - ray.v.z) * k;
    ray.P.x += ray.v.x * dt; ray.P.z += ray.v.z * dt; ray.P.y = groundAt(ray.P.x, ray.P.z);
    const open = smooth(a.t / 0.22) * (1 - smooth((a.t - Y.lasts + 0.35) / 0.35));
    rayShow(Y.wide * 0.5 * (0.25 + 0.75 * open), 1, open, 1, 0, TORRENT ? open : 0); ray.hot = open;
    // (lightning leaps from its sides into the air, and runs out over the ground from where it stands)
    if (TORRENT && R() < 30 * dt * open) { const hh = 1 + 46 * R() * R(), w_ = Y.wide * 0.5, seed = 1 + Math.floor(R() * 1e6), wd = 0.55 + 0.6 * R(), ls = 0.24 + 0.22 * R(); tmp2.set(rnd(1), rnd(1), rnd(1)).cross(sky.dir).normalize(); tmp.copy(ray.P).addScaledVector(sky.dir, hh).addScaledVector(tmp2, w_ * 0.8);
      tmp3.copy(tmp).addScaledVector(tmp2, 5 + 11 * R()).addScaledVector(sky.dir, rnd(12)); if (tmp3.y < groundAt(tmp3.x, tmp3.z) + 0.3) tmp3.y = groundAt(tmp3.x, tmp3.z) + 0.3;
      zs.bolt(tmp, tmp3, ZRED, null, { wide: wd * 2.1, lasts: ls, amp: 2.6, bow: 1.5, far: 4, forks: 1.6, seed }); zs.bolt(tmp, tmp3, ZHOT, null, { wide: wd * 0.9, lasts: ls * 0.9, amp: 2.6, bow: 1.5, far: 4, forks: 0, seed }); }
    if (R() < 5 * dt * open) zs.earth(tmp.set(ray.P.x, ray.P.y, ray.P.z), ZRED, { far: 5 + 4 * R(), lasts: 0.22, many: 3, wide: 0.55 }); shake = Math.max(shake, 0.22 * open); dark = Math.max(dark, 0.25 * open);
    // (what it does to the ground it crosses, and what goes up from where it stands)
    if (Math.hypot(ray.P.x - ray.laid.x, ray.P.z - ray.laid.z) > 1.7) { ray.laid.copy(ray.P); fire?.scorch?.(ray.P.x, ray.P.z, Y.wide * 0.5); tmp.set(ray.P.x, ray.P.y + 1, ray.P.z); if (ruin?.touches?.(tmp, Y.wide * 0.6)) ruin.blast(tmp, Y.wide * 0.7, 1.4); }
    for (let i = 0; i < 3; i++) if (R() < 40 * dt) { const ang = R() * 6.283, r = Y.wide * 0.5 * Math.sqrt(R()); fx.spawn({ kind: i ? 1 : 3, x: ray.P.x + Math.cos(ang) * r, y: ray.P.y + 0.2, z: ray.P.z + Math.sin(ang) * r, vx: Math.cos(ang) * 2, vy: 3 + 6 * R(), vz: Math.sin(ang) * 2, life: 0.5 + 0.5 * R(), size: i ? [0.07, 0.02] : [0.3, 0.05], colour: i ? HOT : EMBER, grav: -4 }); }
    if (R() < 9 * dt) smoke(ray.P, 1, Y.wide * 0.4, 2.5);
    // (and you, in it)
    ray.bite -= dt;
    if (ray.bite <= 0 && open > 0.6 && d < Y.wide * 0.5 + 0.35 && f.y - ray.P.y < 7) { ray.bite = Y.bites; hurtYou(Y.damage, ray.P.x - ray.v.x, ray.P.z - ray.v.z, 3, 0, 'ray'); cue('rayBite', {}); }
    if (a.t >= Y.lasts) { bg.ray = null; rayOut(); cue('rayEnd', { p: ray.P }); sprays(tmp.set(ray.P.x, ray.P.y + 0.5, ray.P.z), EMBER, 50, 8); }
  }
  function coronaTick(dt) {
    const a = bg.corona; if (!a) return; a.t += dt;
    const Co = B.corona, u = clamp(a.t / Co.tell, 0, 1); cor.t = u;
    // (the ground all round you begins to burn, but in the shadow)
    for (let i = 0; i < 5; i++) if (R() < (14 + 80 * u * u) * dt) {
      const ang = R() * 6.283, r = 17 * Math.sqrt(R()), x = f.x + Math.sin(ang) * r, z = f.z + Math.cos(ang) * r; if (Math.hypot(x - cor.P.x, z - cor.P.z) < Co.wide) continue;
      fx.spawn({ kind: i ? 3 : 1, x, y: groundAt(x, z) + 0.1, z, vx: 0, vy: 1 + 3 * u + 2 * R(), vz: 0, life: 0.5 + 0.5 * R(), size: i ? [0.16, 0.03] : [0.05, 0.015], colour: i ? EMBER : HOT });
    }
    dark = Math.max(dark, 0.3 * u * u);
    if (a.t >= Co.tell) { bg.corona = null; coronaBurns(); }
  }
  function castRuns(dt) {
    const a = atk; a.t += dt;
    if (a.kind === 'flick') {
      const F = B.flick, keep = part === 1 ? 6 : part === 2 ? 4 : 2, live = lets.reduce((n, L, i) => n + (i < keep && !L.gone && !(L.out > 0) ? 1 : 0), 0), of = Math.max(2, Math.round(F.n[part - 1] * (B.lets.least + (1 - B.lets.least) * live / keep))); drift(dt, 0.7); circle = Math.min(0.55, a.t / F.tell * 0.55); me.want = fly.h;
      while (a.n < of && a.t >= F.tell + a.n * F.between) { flickFire(a.n, of); a.n++; }
      if (a.n >= of && a.t > F.tell + of * F.between + 0.2) done(B.rests * 0.9);
    } else if (a.kind === 'bolt') {
      drift(dt, 0.5); circle = Math.min(1, a.t / 0.3); me.want = Math.max(2.2, fly.h);
      if (!a.sent && a.t >= 0.28) { a.sent = true; marksBegin(B.bolt.n[part - 1]); kick = 1.2; }
      if (a.t >= 0.9) { echoSet('bolt'); done(B.rests * 0.8); }
    } else if (a.kind === 'wave') {
      const Wv = B.wave, n = Wv.n[part - 1], due = Wv.tell + a.n * Wv.gap;
      still(dt); me.want = 0.5;
      // (he turns to you until just before each goes; then it is where you were)
      if (a.t < due - 0.22) { face(dt, 9); a.dx = Math.sin(me.yaw); a.dz = Math.cos(me.yaw); }
      circle = clamp(1 - (due - a.t) / Wv.tell, 0.2, 1);
      if (a.n < n) { lane.visible = true; laneLay(me.x, me.z, a.dx, a.dz, 46); laneMat.uniforms.uOn.value = Math.min(1, (a.t - (a.n ? due - Wv.gap : 0)) * 5) * 0.8; laneMat.uniforms.uT.value = clamp(1 - (due - a.t) / (a.n ? Wv.gap : Wv.tell), 0, 1); }
      if (his) { lane.visible = fan.visible = false; if (a.n < n) { if (a.t < due - Wv.locks || !a.eye) cutAim(a, due - a.t); fan.visible = true; fanLay(a); fanMat.uniforms.uOn.value = Math.min(1, (a.t - (a.n ? due - Wv.gap : 0)) * 6); fanMat.uniforms.uT.value = clamp(1 - (due - a.t) / (a.n ? Wv.gap : Wv.tell), 0, 1); } }
      if (a.n < n && a.t >= due) { if (his) cutFire(a); else waveFire(a.dx, a.dz); a.n++; if (a.n >= n) { lane.visible = fan.visible = false; echoSet('wave'); } }
      if (a.n >= n && a.t >= Wv.tell + (n - 1) * Wv.gap + 0.45) done(B.rests);
    } else if (a.kind === 'dive') {
      const D = B.dive; a.stage ??= 'up';
      if (!a.gl && hud.you > 0 && Math.max(0, D.tell - a.t) + Math.max(0, Math.hypot(f.x - me.x, f.z - me.z) - D.wide) / D.speed <= B.guard.parry.tell) { a.gl = true; parryTell(); }
      if (a.stage === 'up') {
        still(dt); me.want = D.high; reach = true; circle = clamp(a.t / D.tell, 0.2, 1);
        if (a.t < D.tell - 0.16) { face(dt, 12); a.dx = Math.sin(me.yaw); a.dz = Math.cos(me.yaw); }
        if (!a.told) { a.told = true; cue('diveTell', { p: chest(tmp) }); }
        lane.visible = true; laneLay(me.x, me.z, a.dx, a.dz, dist() + D.past); laneMat.uniforms.uOn.value = Math.min(1, a.t * 6) * 0.9; laneMat.uniforms.uT.value = clamp(a.t / D.tell, 0, 1);
        if (a.t >= D.tell) { a.stage = 'go'; a.left = dist() + D.past; a.hit = false; lane.visible = fan.visible = false; reach = false; kick = 1.8; shake = Math.max(shake, 0.4); cue('dive', { p: chest(tmp) }); }
      } else {
        const step = Math.min(a.left, D.speed * dt); me.x += a.dx * step; me.z += a.dz * step; a.left -= step; me.vx = a.dx * 14; me.vz = a.dz * 14; me.want = 0.5; me.lift += (0.5 - me.lift) * Math.min(1, dt * 16); circle = 1;
        const wasX = me.x, wasZ = me.z; inMeadow(me); if (me.x !== wasX || me.z !== wasZ) a.left = 0;
        for (let q = 0; q < 6; q++) { const u = R() * step; fx.spawn({ kind: q % 3 ? 3 : 2, x: me.x - a.dx * u + rnd(0.5), y: me.y + (0.2 + 1.8 * R()) * S, z: me.z - a.dz * u + rnd(0.5), vx: rnd(1), vy: rnd(1) + 0.5, vz: rnd(1), life: 0.4 + 0.5 * R(), size: q % 3 ? [0.26, 0.03] : [0.6, 1.1], colour: q % 3 ? (q % 2 ? EMBER : HOT) : DARK, grav: 0, drag: 1 }); }
        if (!a.hit && hud.you > 0 && Math.hypot(f.x - me.x, f.z - me.z) < D.wide && f.y - me.y < 2.6) { a.hit = true; hurtYou(D.damage, me.x - a.dx * 2, me.z - a.dz * 2, D.throw, 5, 'dive'); ring(tmp.set(f.x, f.y + 1, f.z), BLOOD, 26, 9); dark = Math.max(dark, 0.5); shake = Math.max(shake, 0.8); inkN = Math.max(inkN, 2); cue('waveHit', { p: f }); }
        if (a.left <= 0) { me.want = fly.h = B.fly.high[1]; me.vx = a.dx * 6; me.vz = a.dz * 6; done(B.rests * 0.8); }
      }
    } else if (a.kind === 'hunt') {
      huntRuns(dt, a);
    } else if (a.kind === 'blink') {
      if (!me.shown && a.t >= 0.32) { appear(a.to.x, a.to.z); me.want = 0.6; }
      if (me.shown && a.t >= 0.5) { atk = null; state = 'float'; wait = 0.25; }
    } else if (a.kind === 'reap') {
      const Rp = B.reap;
      if (a.stage === 'out') {
        // (his sign, on the ground beside you: it follows you a moment, then holds)
        if (!a.mark) { const mesh = markFree(); const ang = walker.yaw + (R() < 0.5 ? 1 : -1) * (1.2 + 0.6 * R()); a.offx = Math.sin(ang) * 2.8; a.offz = Math.cos(ang) * 2.8; if (mesh) { a.mark = { kind: 'sign', mesh, x: f.x + a.offx, z: f.z + a.offz, t: 0, off: [a.offx, a.offz], locked: false, wide: Rp.wide, tell: Rp.out + Rp.tell, follows: 0.3 }; marks.push(a.mark); } a.at.set(f.x + a.offx, 0, f.z + a.offz); cue('reapSign', { p: a.at }); }
        if (a.mark) a.at.set(a.mark.x, 0, a.mark.z);
        // (he crosses to it over the ground, on all fours, faster than you can turn to see)
        { const u = smooth(a.t / Rp.out), ox = me.x, oz = me.z; me.x = lerp(a.fx, a.at.x, u); me.z = lerp(a.fz, a.at.z, u); inMeadow(me); me.want = 0; me.lift += (0 - me.lift) * Math.min(1, dt * 18);
          const mx = me.x - ox, mz = me.z - oz, m = Math.hypot(mx, mz); if (m > 0.02) { me.yaw = Math.atan2(mx, mz); me.vx = mx / m * 9; me.vz = mz / m * 9; }
          a.cyc += dt * 2.2; beast.clip = ['beast crawl', (a.cyc % 1) * 0.66];
          for (let q = 0; q < 6; q++) fx.spawn({ kind: q % 3 ? 1 : 2, x: lerp(ox, me.x, R()) + rnd(0.5 * S), y: me.y + (0.2 + 1.2 * R()) * S, z: lerp(oz, me.z, R()) + rnd(0.5 * S), vx: rnd(1), vy: rnd(1) + 0.5, vz: rnd(1), life: 0.4 + 0.5 * R(), size: q % 3 ? [0.05, 0.012] : [0.7, 1.3], colour: q % 3 ? HOT : DARK, grav: 0, drag: 1 }); }
        if (a.t >= Rp.out) { beast.clip = null; me.vx = me.vz = 0; a.stage = 'cut'; a.t = 0; me.want = 0.25; kick = 0; { const g = groundAt(me.x, me.z); smoke(tmp.set(me.x, g + 0.2, me.z), 6, 0.6 * S, 1); shake = Math.max(shake, 0.4); } }
      } else if (a.stage === 'cut') {
        face(dt, 10); circle = Math.min(1, a.t / Rp.tell);
        if (a.t >= Rp.tell) {
          const G = tmp.set(me.x, groundAt(me.x, me.z), me.z);
          wideYou(G, Rp.wide, Rp.damage, Rp.damage * 0.75, Rp.throw, 'reap', 2.6);
          if (RAKE) { rake.go(G, Rp.wide, me.yaw, R() < 0.5 ? 1 : -1); ring(G, HOT, 44, 19, 1, [0.08, 0.02]); ring(G, EMBER, 20, 9, 1, [0.06, 0.014]); }
          else { Object.assign(swept, { t: 0, x: G.x, y: G.y + 0.9, z: G.z, wide: Rp.wide, secs: 0.32 }); ring(G, EMBER, 60, 22, 3, [0.5, 0.06]); ring(G, HOT, 30, 16, 1, [0.08, 0.02]); }
          kick = 1.8; shake = Math.max(shake, 0.9); inkN = Math.max(inkN, 3); zoom = Math.max(zoom, 2); cue('reap', { p: G });
          if (a.mark) { a.mark.mesh.visible = false; const i = marks.indexOf(a.mark); if (i >= 0) marks.splice(i, 1); a.mark = null; }
          a.swept++; reaps++; a.stage = 'after'; a.t = 0;
        }
      } else if (a.stage === 'after') {
        circle = Math.max(0, 1 - a.t * 3);
        if (a.swept < Rp.n[part - 1] && a.t >= 0.38) { a.stage = 'out'; a.t = 0; a.fx = me.x; a.fz = me.z; bound(); }
        else if (a.swept >= Rp.n[part - 1] && a.t >= 0.3) done(Rp.rest, true);
      }
    } else if (a.kind === 'moon') {
      still(dt); face(dt); circle = Math.min(1, 0.4 + 0.6 * moon.big + a.t * 0.4); me.want = 1.2;
      if (!moonHeld()) { if (moon.phase === 'meet') { a.breaks = false; return; } done(B.rests); return; }
      // (an answer to your sun waits for it, to go to it; if you have put it away, it is thrown as any other)
      // (and a moon he was gathering for you becomes his answer the moment your sun is begun: it is never thrown past a sun)
      if (!a.answer && (sunUp() || sunOut())) { a.answer = moon.answer = true; }
      if (a.answer && !sunUp() && !sunOut()) a.answer = false;
      if (!a.answer && a.t >= a.until && moon.phase === 'aloft') { moonThrow(tmp.set(f.x + walker.vel.x * 0.5, groundAt(f.x, f.z), f.z + walker.vel.z * 0.5)); done(B.rests * 1.1); }
    } else if (a.kind === 'collapse') {
      still(dt); face(dt); circle = 0.7; reach = true; me.want = 1.8;
      if (!col.mine || hole.phase !== 'open') { done(B.rests); return; }
      if (hole.hold(dt) || a.t >= a.until) { hole.release(); kick = 1.3; done(1.2); }
    }
  }
  const fallAt = V();
  function fallRuns(dt, realDt) {
    const a = atk, F = B.fall; a.t += dt; still(dt); face(dt, 3); reach = true; circle = 1;
    const far = Math.min(camera.far * 0.72, 900);
    if (a.stage === 'rise') {
      // (he goes up into his moon, and his eyes open on it: he is not to be had until it is down)
      if (me.shown) {
        const u = clamp(a.t / F.into[0], 0, 1), e = u * u, ox = me.x, oy = me.y, oz = me.z;
        me.lift = me.want = lerp(a.up0, 80, e); me.x = a.x0 + sky.dir.x * 46 * e; me.z = a.z0 + sky.dir.z * 46 * e;
        for (let q = 0; q < 5; q++) { const v = R(); fx.spawn({ kind: q % 2 ? 1 : 2, x: lerp(ox, me.x, v) + rnd(0.3 * S), y: oy + (me.lift - (oy - groundAt(ox, oz))) * v + (0.4 + R()) * S, z: lerp(oz, me.z, v) + rnd(0.3 * S), vx: rnd(1), vy: rnd(1), vz: rnd(1), life: q % 2 ? 0.3 : 0.7, size: q % 2 ? [0.07, 0.016] : [0.6, 1.6], colour: q % 2 ? HOT : DARK, grav: 0, drag: 1 }); }
        if (u >= 1) { me.shown = false; dark = Math.max(dark, 0.6); }
      }
      fe.k = smooth((a.t - F.into[1]) / (F.into[2] - F.into[1]));
      if (a.t >= F.rise) { a.stage = 'falls'; a.t = 0; a.from.copy(camera.position).addScaledVector(sky.dir, far); a.R0 = far * 0.11 * sky.grow; sky.moonless = true; fallMoon.visible = fallGlow.visible = true; a.P.copy(a.from); a.R = a.R0; fallMoon.position.copy(a.P); fallMoon.scale.setScalar(a.R); fallGlow.position.copy(a.P); fallGlow.quaternion.copy(camera.quaternion); fallGlow.scale.setScalar(a.R / 0.42); cue('fallComes', { p: a.C });
        // (the hollow it will leave: worked out a little each frame as it comes: world.js `digPlan`)
        a.plan = world.digs && world.digPlan && world.ground(a.C.x, a.C.z) > world.water ? world.digPlan(a.C.x, a.C.z, F.hollow[0], F.hollow[1], { rays: 1 }) : null; }
    } else if (a.stage === 'falls') {
      const u = clamp(a.t / F.falls, 0, 1), e = u * u * (0.4 + 0.6 * u);
      if (a.plan && !a.plan.done) a.plan.work(1.2);
      a.R = lerp(a.R0, F.size, smooth(u * 1.4)); a.P.lerpVectors(a.from, fallAt.set(a.C.x, a.C.y + a.R * 0.72, a.C.z), e);
      // (what falls ahead of it: marks within its shadow, some of them on you)
      a.rocks += F.rocks * (0.5 + u) * dt;
      for (; a.rocks >= 1; a.rocks--) {
        const mesh = markFree(), rock = rockPool.find((x) => !x.visible && !marks.some((k) => k.rock === x)); if (!mesh) break;
        const on = !sunUp() && R() < F.rock.onYou, ang = R() * 6.283, r = on ? R() * 2.2 : Math.sqrt(R()) * F.wide * 0.95, lead = F.rock.tell * F.rock.lead, x = (on ? f.x + walker.vel.x * lead : a.C.x) + Math.cos(ang) * r, z = (on ? f.z + walker.vel.z * lead : a.C.z) + Math.sin(ang) * r;
        let pick = R(), Z = F.rock.sizes[0]; for (const s_ of F.rock.sizes) { Z = s_; if ((pick -= s_[0]) <= 0) break; }
        marks.push({ kind: 'rock', mesh, rock: rock ?? null, x, z, t: 0, off: [0, 0], locked: true, wide: F.rock.wide * Z[1], big: F.rock.big * Z[1], dmg: F.rock.damage * Z[2], tell: F.rock.tell * Z[3], follows: 0, from: [(a.P.x - x) * 0.12, 70, (a.P.z - z) * 0.12] });
      }
      // (the edge of its shadow: a wall of sparks going up, all round)
      a.edge += 110 * dt; for (; a.edge >= 1; a.edge--) { const ang = R() * 6.283, x = a.C.x + Math.cos(ang) * F.wide, z = a.C.z + Math.sin(ang) * F.wide; fx.spawn({ kind: 3, x, y: groundAt(x, z) + 0.2, z, vx: 0, vy: 2.5 + 4 * R(), vz: 0, life: 0.9 + 0.7 * R(), size: [0.22, 0.04], colour: R() < 0.5 ? EMBER : BLOOD }); }
      shake = Math.max(shake, 0.25 + 0.9 * u * u); dark = Math.max(dark, 0.3 + 0.4 * u);
      // (your sun, thrown while it comes: it goes up to it. The great eclipse.)
      if (zenith?.phase === 'flight' && !ecl.on) {
        const big = zenith.grown[1] ?? 0;
        Object.assign(ecl, { on: true, great: true, t: 0, Rs: Math.max(1.2, zenith.radius), sun: 0.3 + 0.7 * clamp(big, 0, 1), moon: 1, seed: R() * 40, Rm: a.R });
        ecl.P.copy(a.P); ecl.Rbig = a.R * 1.12; ecl.from.copy(zenith.centre); zenith.clear();
        a.stage = 'met'; a.met = true; a.t = 0; marksOut(true); say('Eclipse', 3.6); cue('eclipse', { p: a.P, great: true });
      } else if (u >= 1) {
        // (it lands)
        const G = a.C; wideYou(G, F.wide, F.damage[0], F.damage[1], F.throw, 'moonfall', 60);
        // (and beyond its shadow you are thrown back by it, and nothing more)
        { const d = Math.hypot(f.x - G.x, f.z - G.z); if (d >= F.wide && d < F.wide * 2.2 && hud.you > 0) { walker.vel.x += ((f.x - G.x) / d) * 12; walker.vel.z += ((f.z - G.z) / d) * 12; walker.vel.y = Math.max(walker.vel.y, 4); walker.grounded = false; } }
        white = 0.3; dark = 1; inkN = 12; shake = 3.2; zoom = 9;
        for (let i = 0; i < 300; i++) { const ang = R() * 6.283, r = Math.sqrt(R()) * F.wide * 0.9, sp = 10 + 30 * R(), x = G.x + Math.cos(ang) * r, z = G.z + Math.sin(ang) * r; fx.spawn({ kind: i % 3 ? 3 : 1, x, y: groundAt(x, z) + 0.5, z, vx: Math.cos(ang) * sp, vy: 6 + 22 * R(), vz: Math.sin(ang) * sp, life: 1.2 + 2 * R(), size: i % 3 ? [0.7, 0.1] : [0.22, 0.05], colour: i % 2 ? EMBER : HOT, grav: -9, drag: 0.5 }); }
        for (let i = 0; i < 60; i++) { const ang = (i / 60) * 6.283; fx.spawn({ kind: 2, x: G.x + Math.cos(ang) * F.wide * 0.5, y: groundAt(G.x + Math.cos(ang) * F.wide * 0.5, G.z + Math.sin(ang) * F.wide * 0.5) + 1, z: G.z + Math.sin(ang) * F.wide * 0.5, vx: Math.cos(ang) * 22, vy: 2 + 3 * R(), vz: Math.sin(ang) * 22, life: 2 + 1.5 * R(), size: [3, 9], colour: DARK, drag: 0.8 }); }
        fire?.scorch?.(G.x, G.z, F.wide * 0.8); tmp.set(G.x, G.y + 2, G.z); if (ruin?.touches?.(tmp, F.wide)) ruin.blast(tmp, F.wide, 3);
        if (a.plan) { world.dig(G.x, G.z, F.hollow[0], F.hollow[1], { rays: 1, later: true, plan: a.plan }); world.tellDug?.(Infinity, 3, true); ruin?.heave?.(G.x, G.z, F.hollow[0], { sods: 40, clods: 80, power: 1.6 }); }
        // (and what goes out from it, all round: the crack of pressed air, then the wall of dust: titan-shock.js)
        shock?.go(G.x, G.y + 2, G.z, 1);
        shardsFall(G, tmp2.set(G.x, G.y + 7, G.z), F.hollow[0] + 2, F.hollow[0] + 12);
        fallMoon.visible = fallGlow.visible = false; marksOut(true); cue('fallLands', { p: G });
        // (and he is what is left of it, where it came down)
        me.x = G.x; me.z = G.z; me.vx = me.vz = 0; me.lift = 0; me.yaw = Math.atan2(f.x - me.x, f.z - me.z); me.shown = true; fe.k = 0;
        atk = null; reach = false; circle = 0; state = 'spent'; rest = F.rest; me.want = 0.12; spentKind = 'spent';
        return;
      }
      // (drawn: lit from under, by what burns on the meadow)
      fallMoon.position.copy(a.P); fallMoon.scale.setScalar(a.R); fallMoon.rotation.y += realDt * 0.05;
      const U = fallMoon.userData.u; U.uOn.value = 1; U.uKeyDir.value.set(-0.5, -0.75, 0.3).applyQuaternion(camera.quaternion).normalize(); U.uFillDir.value.set(0.4, 0.5, 0.77).applyQuaternion(camera.quaternion).normalize();
      fallGlow.position.copy(a.P); fallGlow.quaternion.copy(camera.quaternion); fallGlow.scale.setScalar(a.R / 0.42); fallGlow.userData.u.uOn.value = 0.8 + 0.6 * u; fallGlow.userData.u.uNow.value = performance.now() * 0.001;
    } else if (a.stage === 'met') {
      // (the eclipse stands; what comes of it is `eclipseEnds`)
      fallMoon.position.copy(a.P); fallGlow.position.copy(a.P); fallGlow.quaternion.copy(camera.quaternion); fallGlow.userData.u.uOn.value = Math.max(0, 1.4 - a.t * 2);
    }
  }

  // ---- his coming (blendi, 2026-12-08: "I want an epic horrifying entrance"; talked through, and tried). The moon
  // was in the day's sky all along, pale and small. Everything goes quiet. It runs red from one place, swells, and comes
  // over the sun, and the day goes. His two eyes open on it. Then his shadow lies across the ground from where no one
  // stands to your feet, and follows you; the eyes shut; the shadow runs back to its foot and stands up as him, as great
  // as he will ever be; and he comes down to the size he begins at, screaming, and the fight is on. A second coming, after
  // you have fallen to him, is only the shadow, and short. ----
  function arrive() {
    state = 'enter'; t = 0; arr.on = true; arr.set = false; arr.grow = 0; arr.drain = 0; arr.written = 0; arr.giant = 0; arr.eyes = 0; arr.stood = false; arr.folded = false;
    me.shown = false; me.vx = me.vz = 0; me.lift = 0; me.want = 0;
    cue('hush', { secs: entered ? 1.5 : B.arrive.folds[0] }); { const d = paleDir(); arr.from.set(d[0], d[1], d[2]); }
  }
  function arriveRuns(dt, realDt) {
    const A = B.arrive, quick = entered, sh0 = quick ? 0.1 : A.shadow[0], sh1 = quick ? 0.7 : A.shadow[1], st0 = quick ? 0.75 : A.stands[0], st1 = quick ? 1.5 : A.stands[1], fo0 = quick ? 1.5 : A.folds[0], fo1 = quick ? 1.5 : A.folds[1];
    if (!quick) { arr.bleed = clamp((t - A.bleeds[0]) / (A.bleeds[1] - A.bleeds[0]), 0, 1); arr.swell = smooth((t - A.swells[0]) / (A.swells[1] - A.swells[0])); arr.move = 0; arr.climb = 0; arr.pale = 1;
      sky.slide = lerp(0.3 * smooth((t - A.bleeds[0]) / 0.8) + (A.dusk - 0.3) * smooth((t - A.bleeds[0] - 0.8) / (A.swells[1] - A.bleeds[0] - 0.8)), 1, smooth((t - A.stands[0]) / (A.stands[1] - A.stands[0])));
      arr.eyes = t < A.eyes[0] ? 0 : t < A.eyes[1] ? Math.min(1, (t - A.eyes[0]) / 0.6) : Math.max(0, 1 - (t - A.eyes[1]) / 0.1);
      sky.grow = lerp(1, A.looms, arr.swell); }
    else { sky.slide = 1; arr.bleed = 1; arr.move = 1; arr.swell = 1; arr.eyes = 0; arr.pale = 0; }
    if (t < sh0) return;
    // (where he will stand: between you and the moon, so that he stands up against it)
    if (!arr.set) { arr.set = true; let ax = sky.dir.x, az_ = sky.dir.z, ad = Math.hypot(ax, az_) || 1;
      // (a second coming, with the moon on the sun: toward the open ground he keeps, unless you stand on it)
      if (quick && Math.hypot(home.x - f.x, home.z - f.z) > 6) { ax = home.x - f.x; az_ = home.z - f.z; ad = Math.hypot(ax, az_); }
      arr.P.set(f.x + ax / ad * A.off, 0, f.z + az_ / ad * A.off); inMeadow(arr.P, 6); arr.P.y = groundAt(arr.P.x, arr.P.z);
      arr.hx = f.x; arr.hz = f.z; me.x = arr.P.x; me.z = arr.P.z; me.yaw = Math.atan2(f.x - me.x, f.z - me.z); arr.giant = quick ? 0 : 1; }
    me.x = arr.P.x; me.z = arr.P.z; me.lift = 0; me.want = 0; me.vx = me.vz = 0; face(dt, 8);
    // (its head follows you)
    { const mx = f.x - arr.hx, mz = f.z - arr.hz, md = Math.hypot(mx, mz), st = Math.min(md, A.creeps * realDt); if (md > 1e-4) { arr.hx += mx / md * st; arr.hz += mz / md * st; } }
    arr.dir.set(arr.hx - arr.P.x, 0, arr.hz - arr.P.z); const dl = arr.dir.length(); arr.len = Math.max(A.least, dl) * 1.12 + A.past; if (dl < 1e-3) arr.dir.set(0, 0, 1); else arr.dir.divideScalar(dl); arr.side.set(arr.dir.z, 0, -arr.dir.x);
    arr.grow = smooth((t - sh0) / (sh1 - sh0));
    const w = clamp((t - st0) / (st1 - st0), 0, 1); arr.drain = smooth(w); arr.written = w;
    if (w > 0 && !me.shown) { me.shown = true; smoke(tmp.set(me.x, arr.P.y + 0.2, me.z), 8, 1.5 * size.k, 0.4); }
    if (w >= 1 && !arr.stood) { arr.stood = true; wrong.burst = 0.45; shake = Math.max(shake, 0.5); }
    // (and he comes down to his first size: in drawings, each held, not smoothly)
    if (t >= fo0 && !arr.folded) { arr.folded = true; met = true; hud.meet?.(); tmp.set(me.x, groundAt(me.x, me.z) + 0.2, me.z); smoke(tmp, 14, 2.5); shake = Math.max(shake, 1); zoom = Math.max(zoom, 2);
      wrong.burst = Math.max(wrong.burst, fo1 - fo0 + 0.5); cue('arrive', { p: tmp, quick, n: scare.n }); cue('bedOn', {}); }
    if (!quick && t >= fo0) arr.giant = Math.max(0, 1 - Math.floor(clamp((t - fo0) / (fo1 - fo0), 0, 1) * 5 + 1) / 5);
    // (he opens with his small things: nothing great in the first seconds of a fight)
    if (t >= fo1 + 0.3) { arr.on = false; if (quick) arr.pale = 0; arr.giant = 0; arr.written = 1; shadow.mesh.visible = false; entered = true; state = 'float'; wait = 0.7; me.want = fly.h; great = B.great[0]; Object.assign(W, { flick: 0, bolt: 2.5, wave: 4.5, moon: 8, collapse: 10, reap: 6, ray: 6 }); }
  }
  /** His shadow on the ground, laid again each frame over the land between his feet and yours. */
  function shadowRuns() {
    const on = arr.on && arr.set && arr.grow > 0.001 && arr.drain < 0.999; shadow.mesh.visible = on; if (!on) return;
    const T = 1.75 * S, Hh = T * 1.12, Wd = Hh * 1.1, pos = shadow.geo.attributes.position, uv = shadow.geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const sx = (uv.getX(i) - 0.5) * Wd * (1 + 0.3 * uv.getY(i)), al = uv.getY(i) * arr.len, x = arr.P.x + arr.dir.x * al + arr.side.x * sx, z = arr.P.z + arr.dir.z * al + arr.side.z * sx; pos.setXYZ(i, x, groundAt(x, z) + 0.3, z); }
    pos.needsUpdate = true;
    const c = shadow.cam; c.left = -Wd / 2; c.right = Wd / 2; c.bottom = -0.02 * Hh; c.top = Hh; c.updateProjectionMatrix();
    c.position.set(arr.P.x + arr.dir.x * 150, arr.P.y, arr.P.z + arr.dir.z * 150); c.up.set(0, 1, 0); c.lookAt(arr.P.x, arr.P.y, arr.P.z); c.updateMatrixWorld();
    const U = shadow.mat.uniforms; U.uGrow.value = arr.grow; U.uDrain.value = arr.drain; U.uNow.value = performance.now() * 0.001;
  }
  function enter() {
    if (!arr.old && faceOn) return arrive();
    state = 'enter'; t = 0; me.x = home.x; me.z = home.z; me.lift = 26; me.want = 26; me.shown = false; me.vx = me.vz = 0;
    cue('enter', { p: tmp.set(home.x, groundAt(home.x, home.z), home.z), quick: entered }); cue('bedOn', {});
  }
  function enterRuns(dt) {
    const quick = entered, T0 = quick ? 0.2 : 2.6, T1 = T0 + 1.9;
    // (first the moon comes over the sun, and the day goes)
    if (!quick) sky.slide = Math.min(1, t / 3.0); else sky.slide = 1;
    // (he comes down the moon's own light: a shaft of red from it to where he will stand, before he is seen)
    { const b = smooth((t - (T0 - 0.9)) / 0.5) * (1 - smooth((t - T1 + 0.1) / 0.45)); turning = true; ray.P.set(home.x, groundAt(home.x, home.z), home.z); rayShow(0.16 * b, b, 0, 1); }
    if (t >= T0) {
      if (!me.shown) { me.shown = true; cue('descend', { p: tmp.set(me.x, me.y, me.z) }); }
      const u = clamp((t - T0) / (T1 - T0), 0, 1), h = lerp(15, 0.6, smooth(u)), sl = (h - 0.6 + 1.7 * S * (1 - smooth(u))) / Math.max(0.3, sky.dir.y);
      // (along the thread: it leans as the moon stands, and so does his way down)
      me.x = home.x + sky.dir.x * sl; me.z = home.z + sky.dir.z * sl; me.want = 0.6; me.lift = Math.max(0.6, groundAt(home.x, home.z) + h - groundAt(me.x, me.z)); face(dt, 8);
      for (let i = 0; i < 2; i++) if (R() < 90 * dt) fx.spawn({ kind: 3, x: me.x + rnd(0.6), y: me.y + 2 * R(), z: me.z + rnd(0.6), vx: rnd(0.5), vy: 2 + 3 * R(), vz: rnd(0.5), life: 0.9 + R(), size: i ? [0.5, 0.06] : [0.18, 0.03], colour: i ? HOT : EMBER });
      if (u >= 1 && !met) { met = true; hud.meet?.(); tmp.set(me.x, groundAt(me.x, me.z) + 0.2, me.z); ring(tmp, EMBER, 60, 12); ring(tmp, BLOOD, 40, 7); smoke(tmp, 10, 1.5); shake = Math.max(shake, 0.8); zoom = Math.max(zoom, 2); cue('land', { p: tmp }); }
    }
    // (he opens with his small things: nothing great in the first seconds of a fight)
    if (t >= T1 + 0.6) { entered = true; state = 'float'; wait = 0.7; great = B.great[0]; Object.assign(W, { flick: 0, bolt: 2.5, wave: 4.5, moon: 8, collapse: 10, reap: 6, ray: 6 }); }
  }
  // ---- his end ----
  function endRuns(realDt) {
    if (fd.gone) { ended += realDt; return; }   // (nothing of him is left to burn, and the night does not lift)
    const was = ended; ended += realDt; still(realDt);
    // (he hangs, and burns from within; then he is embers, going up; and the moon goes from the sun)
    if (ended < 1.8) {
      lit.floor = 0.3 + 3.2 * smooth(ended / 1.6);
      const n = 30 + 160 * (ended / 1.8);
      if (R() < n * realDt) fx.spawn({ kind: 3, x: me.x + rnd(0.4), y: me.y + 2 * R() * S, z: me.z + rnd(0.4), vx: rnd(0.8), vy: 2 + 5 * R(), vz: rnd(0.8), life: 1 + 1.5 * R(), size: [0.16, 0.03], colour: R() < 0.5 ? EMBER : HOT });
    } else if (was < 1.8) {
      chest(tmp); for (let i = 0; i < 220; i++) fx.spawn({ kind: i % 4 ? 3 : 1, x: tmp.x + rnd(0.4), y: me.y + 2 * R() * S, z: tmp.z + rnd(0.4), vx: rnd(3), vy: 3 + 12 * R(), vz: rnd(3), life: 1.5 + 2.5 * R(), size: i % 4 ? [0.2, 0.035] : [0.07, 0.02], colour: i % 2 ? EMBER : HOT, grav: 1.5, drag: 0.6 });
      smoke(tmp, 12, 0.6, 2); me.shown = false; white = Math.max(white, 0.5); shake = Math.max(shake, 0.8); cue('ashes', { p: tmp });
    }
    sky.slide = 1 - smooth((ended - 2.2) / 5.5);
  }

  // ===================================================================================== in the meadow (erebus-meadow.js)
  // What of his scene is his (everything his making put in it), kept hidden while he is not in the meadow; and, in a meadow
  // shared with a friend (sandbox-boss-sync.js), how he is told to the other page (`snap`, some 15 times a second) and
  // drawn there from it (`puppet`): where he hangs and which way he faces, his size, the move his whole body is in, how far
  // the night has come and where the moon is, his end. Nothing of him is decided on that page: what strikes him there is
  // sent back and counted where he is.
  const roots = made.slice(), parked = new Map();
  function park() { for (const o of roots) if (!parked.has(o)) { parked.set(o, o.visible); o.visible = false; } other.body.visible = false; }
  function unpark() { for (const [o, v] of parked) o.visible = v; parked.clear(); }
  const pup = { on: false, s: null, late: 0, x: 0, y: 0, z: 0, yaw: 0, k: 0 };
  const rn = (x, n = 100) => Math.round((Number.isFinite(x) ? x : 0) * n) / n;
  function snap() {
    return { st: state, p: [rn(me.x), rn(me.y), rn(me.z)], v: [rn(me.vx), rn(me.vz)], y: rn(me.yaw, 1000), lf: rn(me.lift), sh: me.shown ? 1 : 0, ey: fd.eyes ? 1 : 0, sz: rn(size.k, 1000), pt: part, met: met ? 1 : 0,
      k: rn(sky.k, 1000), sl: rn(sky.slide, 1000), gw: rn(sky.grow, 1000), mo: sky.moonless ? 1 : 0, ho: rn(sky.hollow, 1000), en: rn(ended), cl: beast.clip ? [beast.clip[0], rn(beast.clip[1])] : null,
      ci: rn(circle), ki: rn(kick), cr: state === 'down' ? 1 : 0, at: atk?.kind ?? '', life: rn(hud.boss / B.health, 10000) };
  }
  /** Drawn from what the other page says of him (`late`: how old it is, s). Says whether he is drawn. */
  function puppetSet(o, late = 0) {
    if (!o || !Array.isArray(o.p)) return false;
    if (!pup.on) { pup.on = true; moons.bakeAll(); unpark(); pup.x = o.p[0]; pup.y = o.p[1]; pup.z = o.p[2]; pup.yaw = o.y ?? 0; entered = true; arr.on = false; arr.pale = 0; sky.k = Math.max(sky.k, 0); }
    pup.s = o; pup.late = Math.min(1, Math.max(0, late || 0));
    state = o.st ?? 'float'; met = Boolean(o.met); part = clamp(o.pt | 0, 1, 3); ended = Number.isFinite(o.en) ? o.en : -1; fd.eyes = Boolean(o.ey);
    sky.moonless = Boolean(o.mo); sky.slide = o.sl ?? 1; sky.grow = o.gw ?? 1; sky.hollow = o.ho ?? 0;
    beast.clip = o.cl ? [String(o.cl[0]), Number(o.cl[1]) || 0] : null;
    return true;
  }
  function puppetOff() { if (!pup.on) return; pup.on = false; pup.s = null; api.reset(); forget(); }
  function puppetRuns(realDt) {
    const o = pup.s; if (!o) return;
    // (where he is by now: what was said, run on by his going for as long as the word took)
    const tx = o.p[0] + (o.v?.[0] ?? 0) * pup.late, tz = o.p[2] + (o.v?.[1] ?? 0) * pup.late, k = Math.min(1, realDt * 12);
    pup.x += (tx - pup.x) * k; pup.y += (o.p[1] - pup.y) * k; pup.z += (tz - pup.z) * k;
    pup.yaw += Math.atan2(Math.sin((o.y ?? 0) - pup.yaw), Math.cos((o.y ?? 0) - pup.yaw)) * k;
    me.x = pup.x; me.y = pup.y; me.z = pup.z; me.yaw = pup.yaw; me.lift = o.lf ?? 0; me.shown = Boolean(o.sh); me.grounded = me.lift < 0.1;
    size.k += ((o.sz ?? 1) - size.k) * k; size.g = clamp((size.k - 1) / Math.max(0.01, B.grows[2] - 1), 0, 1); S = B.tall * size.k; other.body.scale.setScalar(S);
    sky.k += clamp((o.k ?? 0) - sky.k, -0.5 * realDt, 1.5 * realDt);
    circle = o.ci ?? 0; kick = o.ki ?? 0; if (ended >= 0) { const was = pup.endAt ?? -1; pup.endAt = ended; if (was < 1.8 && ended >= 1.8) { chest(tmp); smoke(tmp, 12, 0.6, 2); sprays(tmp, EMBER, 120, 8); } } else pup.endAt = -1;
    other.body.visible = me.shown && !fd.eyes;
    other.drive({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, vx: 0, vz: 0, grounded: me.grounded, fly: me.grounded ? null : [0, 1, 0, 0.9], circle: ended >= 0 ? 0 : circle, kick, pour: false, colour: o.cr ? '#5a0a0a' : '#b3121a', power: 0.6 + 1.8 * circle, struck: o.cr ? 0.6 : struck, dead: 0, reach: false, crouch: o.cr ? 1 : 0 });
    { const bc = beast.clip; if (bc) other.show?.(bc[0], bc[1]); else if (beast.was) other.show?.(null); beast.was = !!bc; }
    other.bones?.Head?.getWorldPosition(headAt);
    struck = Math.max(0, struck - realDt * 3);
    selfRuns(realDt);
    const back = tmp.copy(headAt).sub(camera.position).normalize();
    halo.position.copy(headAt).addScaledVector(back, 0.4); halo.position.y += 0.2 * S; halo.quaternion.copy(camera.quaternion); halo.scale.setScalar(1.75 * S);
    halo.material.uniforms.uNow.value = performance.now() * 0.001; halo.material.uniforms.uOn.value = ended >= 0 ? Math.max(0, 1.6 - ended) : 0.6 + 0.5 * sky.k; halo.visible = me.shown && !evilOn && !fd.eyes;
    const g = groundAt(me.x, me.z); under.visible = me.shown && !fd.eyes && ended < 0; if (under.visible) { under.position.set(me.x, g + 0.07, me.z); under.scale.setScalar(S * (0.75 + 0.05 * Math.min(8, me.lift))); under.material.uniforms.uOn.value = clamp(1.1 - me.lift / 16, 0.3, 1); }
    lit.floor = ended >= 0 || !me.shown ? 0 : 0.2 + 0.14 * sky.k + 0.12 * (part - 1) + 0.4 * circle;
    if (me.shown && ended < 0 && R() < (6 + 14 * (part - 1)) * realDt) fx.spawn({ kind: 3, x: me.x + rnd(0.45), y: me.y + 0.3 + 1.6 * R() * S, z: me.z + rnd(0.45), vx: rnd(0.3), vy: 0.4 + 0.8 * R(), vz: rnd(0.3), life: 0.8 + 0.8 * R(), size: [0.1, 0.02], colour: part >= 3 ? BLOOD : EMBER });
  }
  /** The day back, all of it: as if he had never come (after `reset`, which leaves the night for his fight again). */
  function forget() {
    entered = false; size.k = 1; size.g = 0; S = B.tall; arr.on = false; arr.pale = 0; arr.bleed = 0; arr.move = 0; arr.swell = 0; arr.climb = 0; arr.eyes = 0; arr.cat = 0;
    sky.k = 0; sky.slide = 0; sky.fire = 0; sky.ray = 0; sky.flare = 0; sky.pin = null; sky.grow = 1; sky.moonless = false; sky.hollow = 0; sky.dir.copy(SUN);
    if (sky.starred) { world.star?.(0); sky.starred = false; }
    lit.you = 0; lit.floor = 0; glowL.power = 0; bleedL.power = 0; waterRuns(); park();
  }

  const api = {
    get reached() { return STAGES[stageTop]; },
    rules: B, me, moon, ecl, fig, cutM, cor, shards, marks, flicks, waves, W, lets, ray, umbra, skyIs: sky, drawn: { skyMoon, skyGlow, fallMoon, fallGlow, orb, orbGlow, halo, lane, sweep, rayBeam },
    /** (for a check: his whole body held in one recorded move, [name, seconds], on the ground) */ set pose(v) { beast.dbg = v; }, /** (for a check: your Chains are cast at him, whatever you look at) */ bindNow() { return fetter(chest(V()).sub(camera.position).normalize()); }, get bound() { return fet; }, get flung() { return flung; }, get reaps() { return reaps; }, get rocksDown() { return rocksDown; }, get moves() { return other.names; },
    /** (for a check: where his head is; and his face held at one drawing, [which face, which expression]) */ get head() { const e = other.bones?.Head?.matrixWorld.elements; return e ? { x: e[12], y: e[13], z: e[14], fx: e[8], fy: e[9], fz: e[10] } : null; }, set face(v) { mask.force = v; }, get faceDbg() { const hb = other.bones?.Head, ht = other.bones?.HeadTop_End, e = hb.matrixWorld.elements, t = ht.matrixWorld.elements, f = (a) => a.map((v) => +v.toFixed(2)).join(' '), m = maskCard.matrixWorld.elements; return { X: f([e[0], e[1], e[2]]), Y: f([e[4], e[5], e[6]]), Z: f([e[8], e[9], e[10]]), top: f([t[12] - e[12], t[13] - e[13], t[14] - e[14]]), cR: f([m[0], m[1], m[2]]), cU: f([m[4], m[5], m[6]]), cF: f([m[8], m[9], m[10]]), cam: f(camera.position.toArray()), at: f([e[12], e[13], e[14]]) }; }, get face() { return [mask.row, mask.col]; },
    get state() { return state; }, /** (for a check: how much of his claws' trails is in the air, 0 to 1.25) */ get clawSeen() { return trails?.seen ?? 0; }, get clawSpeeds() { return trails?.speeds ?? []; }, get clawDebug() { return trails?.debug ?? []; }, /** (for a check: his coming, as it stands) */ get arriving() { return arr; }, get shadowIs() { return shadow; }, get clock() { return t; }, get doing() { return atk?.kind ?? ''; }, get stageIs() { return atk?.stage ?? ''; }, get moonIs() { return moon.phase; }, get cutAt() { return cutM.C; }, get cutPieces() { return cutM.on ? cutM.pcs.map((q) => +q.part.toFixed(2)) : []; }, /** (for a check: which of his called things are playing) */ get called() { return Object.keys(bg).filter((k) => bg[k]); }, /** His false death: where he is in it ('', lies, up, frenzy, final, gone); and whether the music is to be still for it. */ get falls() { return fd.stage; }, get silent() { return fd.stage === 'lies' || fd.stage === 'final' || fd.gone; }, get stage() { return atk?.stage ?? ''; }, get part() { return part; }, get size() { return size.k; }, /** (for a check: a burst of his static, for so long) */ set static(v) { wrong.burst = v; }, /** (for a check: he is in this part of his life at once, with nothing said) */ set part(n) { part = clamp(Math.round(n), 1, 3); }, get met() { return met; }, get tempo() { return tempo; },
    /** His end: how long since (s; -1, he is not ended), and how much he still moves (1 to 0). */
    get ending() { return ended; }, get still() { return ended < 0 ? 1 : 1 - smooth(ended / 1.8); },
    /** His chest, for the X lock (main.js), while he stands in the meadow; else null. (One vector, reused: read it, don't keep it) */
    get chest() { if (!(me.shown && ended < 0 && state !== 'away')) return null; return chest(chestV); },
    /** His level changed in place (Easy, Normal, Hard): how fast all of his goes. `&pace=` on the address still wins. */
    setPace(p) { PACE = PACE_URL || (Number(p) > 0 ? Number(p) : 1); },
    /** Off the page at once (paused, a menu over him): his off-screen arrow, his tell's words, the guard's ring. */
    hideUi,
    get shake() { return shake; }, get grown() { return size.g; }, get roaring() { return 0.7 * Math.min(1, roarT / 0.5); }, /** (his black sun's ray is burning: the music is bent under it with `&beamsound=1`, main.js) */ get rayBurns() { return Boolean(bg.ray && bg.ray.stage === 'burn'); }, get zoom() { return zoom; }, get white() { return white; }, get ink() { return inkN > 0 ? 1 : 0; },
    /** A blow of his on you, as the page has it: how slowly everything goes for its instant (1: as ever); how far your head is knocked (rad, about your eye's own axes); how far down you are (m). */
    /** (for a check: your guard, as it stands; `hold` holds its button; `hit` is a blow of his from before you) */ get guard() { return { get up() { return gd.up; }, get n() { return gd.n; }, /** (its socket in your life's row reads these: main.js) */ get layers() { return B.guard.shield.layers; }, get wait() { return gd.wait; }, /** (how many of its dials are back, and how long all of them take) */ get have() { return gd.have; }, get every() { return B.guard.shield.every; }, get win() { return gd.win; }, set hold(v) { gd.test = v; }, set fix(v) { shield.fix = v; }, hit(amount, by = 'moon') { camera.getWorldDirection(feltV); hurtYou(amount, f.x + feltV.x * 8, f.z + feltV.z * 8, 4, 0, by); } }; },
    get pace() { return felt.stop > 0 ? 0.03 : 1; }, get jolt() { return felt; }, get low() { return 0.95 * smooth(felt.low); },
    /** How far the day has gone to night (0 to 1); how far the glare of the day's sun is gone, for his moon stands on it. */
    get k() { return sky.k; }, get sunless() { return smooth((sky.slide - 0.45) / 0.5); },
    /** Whether the hole that is open is his (then it is drawn in his colours). */
    get holeMine() { return col.mine && Boolean(hole?.busy); },
    set active(v) { active = Boolean(v); }, get active() { return active; },
    /** For a check: his next is this ('flick', 'bolt', 'wave', 'reap', 'moon', 'collapse', 'fall', 'turn'); 'end' ends him; 'down' throws him down. */
    get grinFaces() { return grin.faces; },
    get scares() { return scare.count; }, set scares(v) { scare.count = v; }, get scareDue() { return scare.due; }, set scareDue(v) { scare.due = v; },
    again(what) { if (what === 'scare') { scareBegin(); return; } if (what === 'cutfall') { if (state === 'fall' && atk?.stage === 'falls') cutFall(new THREE.Vector3(1, 0.25, 0).normalize()); return; } if (what === 'cutmoon') { if (moon.phase === 'flight' || moonHeld()) cutMoon(new THREE.Vector3(0.2, 1, 0).normalize(), 0.1); return; } if (what === 'cutmore') { cutAgain(new THREE.Vector3(1, -0.15, 0.1).normalize(), -0.12); return; } if (what === 'cutmore2') { cutAgain(new THREE.Vector3(0.1, 0.3, 1).normalize(), 0.1); return; } if (what === 'dead') { beginFalse(); return; } if (what === 'final') { fd.on = true; fd.stage = 'frenzy'; hud.hit(hud.boss * 6 + 1, 'cleave', chest(V())); finale(); return; } if (what === 'end') { hud.life = 1; if (hittable()) take(5, 'cleave', chest(V())); return; } if (what === 'down') { thrownDown(3, 'Broken'); return; } if (what === 'cut') { if (moon.phase === 'flight') cutMoon(tmp3.copy(moon.G).sub(moon.from).cross(UPY).normalize().addScaledVector(UPY, 0.25)); return; } again = what; wait = 0; if (state === 'spent') rest = 0; },
    /** For a check: so much is taken from him, as by a Cleave. */
    strike(n) { if (hittable()) take(n, 'cleave', chest(V())); return hittable(); },
    last, get floor() { return floorNow(); },
    /** What a Spear of yours says of itself (smite.js): planted, it is a rod for his lightning; and the sky's answer down it is his if he is near. */
    spear(o) {
      if (o?.what === 'plant') { rod.at.copy(o.p); rod.on = true; rod.might = o.might ?? 0.5; }
      else if (o?.what === 'strike') { rod.on = false; if (meadow) return; /* (the meadow's Spear strikes him as it strikes anyone: main.js) */ const m = clamp(o.might ?? 0.5, 0, 1), d = off(o.p), wide = 3 + 9 * m, s = B.take.spear; if (d < wide) harm(lerp(s[0], s[1], clamp((m - 0.2) / 0.8, 0, 1)) * (1 - 0.6 * d / wide), 'spear', where_.copy(facing(o.p))); }
      else if (o?.what === 'end') rod.on = false;
    },
    /** What the Gaze says of itself: its opening blow, and each beat after it, while he is under the eyes. */
    gazed(o) { if ((o?.what === 'wake' || o?.what === 'pulse') && gaze && off(o.p) < gaze.foot) { if (meadow) { pressed = 1; return; } harm(B.take.gaze[o.what === 'wake' ? 0 : 1], 'gaze', where_.copy(facing(camera.position))); pressed = 1; } },
    /** The fight from its beginning: he is gone, and comes again (sooner than the first time: the night has fallen already). */
    reset() {
      if (gd.up) shield.lower(false); Object.assign(gd, { was: false, held: 0, win: 0, cd: 0, wait: 0, up: false, n: 0, dmg: 0, took: 0, keep: null, down: 0, back: null, have: B.guard.shield.layers, frac: 0, with: 0 });
      cue('bedOff', {}); lose(); bgOut(); atk = null; marksOut(true); for (const b of bolts) b.clear(); for (const w of waves) { w.on = false; w.mesh.visible = false; } for (const fl of flicks) flickOff(fl); flicks.length = 0;
      moonOut(false); if (ecl.on) { ecl.on = false; showSun(ecl.P, 0, 0, 0); showMoon(ecl.P, 0, 0); } if (col.mine && hole?.busy) { col.choked = true; if (hole.phase === 'open') hole.release(); }
      fallMoon.visible = fallGlow.visible = false; lane.visible = fan.visible = false; sweep.visible = false; rayOut(); rake.clear(); trails?.clear(); worse.drops.length = 0; swept.t = -1; kept.length = 0; rod.on = false;
      Object.assign(W, { flick: 1.2, bolt: 2.4, wave: 3.4, reap: 5, moon: 5, collapse: 8, blink: 0, ray: 5, stars: 4, corona: 9 }); figOut(); cutOut(); coronaOut(); shardsOut(); scareOut();
      seen.hole = seen.ray = false; fe.k = 0; pl.rest = 0; fetters.clear(); fet.on = false; fet.k = 0; fet.w.fill(0); if (hole) hole.big = 1; Object.assign(felt, { stop: 0, jx: 0, jy: 0, jz: 0, low: 0, down: 0 });
      Object.assign(fd, { on: false, stage: '', t: 0, gone: false, eyes: false, fill: 0 }); stageTop = 1; mask.hold = null; beast.tilt = 0; state = 'away'; t = 0; part = 1; size.k = 1; tempo = 1; ended = -1; met = false; fallen = false; lastKind = ''; chained = 0; great = B.great[0] * 0.6; awayT = 0.4; struck = 0; kick = 0; circle = 0; reach = false; again = null;
      arr.on = false; arr.set = false; arr.eyes = 0; arr.giant = 0; arr.written = 1; shadow.mesh.visible = false;
      // (nothing of his left on the page, and the world's sound let up if he was hushing it as he came)
      hideUi(); tell.t = -1; tellMesh.visible = false; cue('hushEnd', {});
      me.shown = false; me.x = home.x; me.z = home.z; me.lift = 26; sky.moonless = false; sky.hollow = 0; sky.grow = 1; for (const L of lets) { L.gone = false; L.out = 0; L.on = 0; L.g.visible = false; } last.on = false; ember.visible = false; umbra.on = 0; umbra.hurt = 0; umbra.away = 0; echo.kind = ''; echo.hot = 0; for (const c of umbra.parts) c.visible = false; for (const e of eyes) e.visible = false; sky.fire = 0; lit.floor = 0.2; told.t = 0;
    },

    /** A frame of the fight (dt: the meadow's time, which a spell may have stopped; realDt: the clock's). */
    /** Before the fight, at loading: for the next frames everything of his is drawn (see `made`). */
    /** Everything of his drawn once, wherever it is and whether or not it shows, so that the card has built it before the fight. */
    warm(n = 1, share = null) { warmN = n; warmShare = share; },
    // ---- in the meadow (erebus-meadow.js) ----
    /** Called where they stand, looking `yaw`: his coming is laid out from there (the day's moon ahead of them, where he will come down). */
    come(x, z, yaw) { moons.bakeAll(); s0 = { x, z, yaw }; home.x = x + Math.sin(yaw) * B.far; home.z = z + Math.cos(yaw) * B.far; inMeadow(home, 6); me.x = home.x; me.z = home.z; me.yaw = yaw + Math.PI; umbra.x = home.x; umbra.z = home.z; },
    /** Everything of his scene put away (`park`) or as it was (`unpark`), and the day back (`forget`). */
    park, unpark, forget,
    /** What of the scene is his: built while the seal is held (erebus-meadow.js `warm`). */
    get made() { return roots; },
    /** (the meadow) His moons' ground: one more band of it made (moon.js `bakeStep`: whether the card was given anything); all of it made now; whether it is whole. */
    bakeStep() { return moons.bakeStep(); }, bakeAll() { moons.bakeAll(); }, get baked() { return moons.baked; },
    /** Where he hangs, his capsule's foot (for the meadow's entity: erebus-meadow.js). */
    get at() { return me; }, get tall() { return 1.9 * S; }, get thick() { return 0.45 * S; }, get hittable() { return hittable(); },
    /** His fall in the meadow, whoever brought it: as a blow of yours would end him. */
    fell() { if (!hittable()) return; if (frenzy()) finale(); else end(); },
    /** (the meadow) What strikes him there, in his own life's units: kept while time stands still, as yours are. */
    harm(amount, kind = 'blast', at = null) { if (hittable()) harm(amount, kind, at ?? chest(V())); },
    /** (the meadow) No one is left for him to fight: he goes into his smoke, unburnt, and the night lifts after him. */
    leave() {
      if (ended >= 0) return;
      fd.stage = ''; putAway(); chest(tmp); smoke(tmp, 14, 0.8, 2);
      ended = 1.8; state = 'ended'; me.shown = false; reach = false; circle = 0; inkN = 0; cue('dawn', { p: tmp }); cue('bedOff', {});
    },
    snap, puppet: puppetSet, unpuppet: puppetOff, get puppeted() { return pup.on; },
    update(dt, realDt = dt, guardHeld = null) {
      // (in the meadow: whom he hunts this frame, as `walker` and `f` (erebus-meadow.js); drawn from another page, nothing of him is decided here)
      if (meadow) { walker = meadow.prey ?? you; f = walker.feet; if (pup.on) { puppetRuns(realDt); return; } }
      dt *= PACE; roarT = Math.max(0, roarT - realDt);
      stageTop = Math.max(stageTop, fd.stage === 'frenzy' ? 5 : fd.on ? 4 : part);
      { const want = growOn ? B.grows[part - 1] : 1; if (arr.on && growOn) size.k = lerp(1, B.grows[2], arr.giant); else size.k += (want - size.k) * Math.min(1, realDt * B.grew); size.g = clamp((size.k - 1) / Math.max(0.01, B.grows[2] - 1), 0, 1); S = B.tall * size.k; other.body.scale.setScalar(S); }
      // (the scare: all of his stands still for it; unlooked at, it comes sooner)
      if (scare.t >= 0) { scareRuns(realDt); dt = 0; }
      else if (SCARE_TIMER && ended < 0 && entered && hud.you > 0) { camera.getWorldDirection(tmp3); const ax = me.x - camera.position.x, ay = me.y + S - camera.position.y, az = me.z - camera.position.z, al = Math.hypot(ax, ay, az) || 1; scare.due -= realDt * ((tmp3.x * ax + tmp3.y * ay + tmp3.z * az) / al < 0.25 ? 3 : 1); if (scare.due <= 0 && scareMay()) scareBegin(); }
      feltRuns(realDt); guardRuns(realDt, guardHeld);
      shake = Math.max(0, shake - realDt * 1.8); zoom = Math.max(0, zoom - realDt * Math.max(4, zoom * 3)); white = Math.max(0, white - realDt * 1.8); dark = Math.max(0, dark - realDt * 1.6);
      // (his ink frames are counted at 60 a second, whatever the screen's rate)
      if (inkN > 0) { inkT += realDt; while (inkT >= 1 / 60 && inkN > 0) { inkT -= 1 / 60; inkN--; } } if (inkN === 0) inkT = 0;
      struck = Math.max(0, struck - dt * 3); kick = Math.max(0, kick - dt * 2.5); pressed = Math.max(0, pressed - realDt * 3);
      if (told.t > 0) { told.t -= realDt; hud.says = told.t > 0 ? told.text : ''; }
      for (const k of Object.keys(W)) W[k] = Math.max(0, W[k] - dt); great = Math.max(0, great - dt);
      sky.fire = clamp(sky.fire + (ecl.on ? 2.5 : -1.2) * realDt, 0, 1);
      // (what was taken from him while time was stopped is given him as it is let go, one blow after another)
      if (kept.length && (!time || time.phase === 'idle')) { keptIn -= realDt; while (kept.length && keptIn <= 0) { const [amount, kind, where] = kept.shift(); take(amount, kind, where); keptIn += 0.08; } if (!kept.length) keptIn = 0; }
      // (the Gaze over him: all he does is slower for it)
      { const under = gaze && gaze.phase === 'open' && gaze.foot > 1 && Math.hypot(me.x - gaze.ground.x, me.z - gaze.ground.z) < gaze.foot, wantW = under ? Math.min(1, (gaze.strength ?? 1) * 1.15) : 0; weight += (wantW - weight) * Math.min(1, realDt * (wantW > weight ? 4 : 2.5)); }
      const mdt = dt; dt *= 1 - B.take.gazeSlows * weight;
      const life = hud.boss / B.health, d = dist();
      tempo = lerp(B.tempo[0], B.tempo[1], clamp((1 - life) / 0.8, 0, 1));
      t += dt;
      if (ended >= 0) endRuns(realDt);
      else if (state === 'away') { if (!entered && !arr.old && faceOn) { sky.slide = 0; arr.pale = 1; arr.bleed = 0; arr.move = 0; arr.swell = 0; arr.climb = 0; const d = paleDir(); arr.from.set(d[0], d[1], d[2]); } if (begun()) { awayT += realDt; if (awayT > 1.4) enter(); } }
      else if (state === 'enter') { if (arr.on) arriveRuns(dt, realDt); else enterRuns(dt); }
      else if (state === 'dead' || state === 'final') falseRuns(dt, realDt);
      else if (hud.you <= 0) { if (atk && state !== 'fall') lose(); bgOut(); if (state !== 'fall') { state = 'float'; wait = 1; me.want = 1.6; drift(dt, 0.3); } else fallRuns(dt, realDt); }
      else {
        nearT = d < 8 ? nearT + dt : 0; farT = d > 30 ? farT + dt : 0; gatherT = spells?.gathering && walker === you ? gatherT + dt : 0;
        // (his parts: the second at two thirds of his life, the last at one, and with it the moon falls)
        // (`&at=beam` on the link, to look at the black sun's beam: once he is here it is midnight at once, the moon already down, a third of his life left, and the beam is the first thing he does and comes again every 7 s)
        if (SHOW && entered && state === 'float' && !again) again = SHOW;
        if (AT_BEAM && !atBeam && entered && state === 'float') { atBeam = true; part = 3; fallen = true; seen.hole = true; sky.moonless = true; sky.hollow = 1; hud.life = Math.round(hud.boss * 0.3); B.ray.every = 7; W.ray = 0; again = 'ray'; }
        if (state !== 'turn' && state !== 'fall' && !ecl.on) { if (part === 1 && life <= B.parts[0] + (meadow ? 0.002 : 0)) turn(2); else if (part === 2 && (meadow || seen.hole) && !bg.hole && life <= B.parts[1] + 0.002) turn(3); }
        // (the last of his life is his shade's: he burns away, and it fights on)
        if (!fd.on && lastOn && (meadow || seen.ray) && hud.boss <= 1.01 && part === 3 && fallen && state !== 'turn' && state !== 'fall' && !ecl.on) beginFalse();
        pl.rest = Math.max(0, pl.rest - realDt); if (state !== 'pulled' && pullable()) seized();
        if (state === 'pulled') pulledRuns(dt);
        else if (state === 'bound') fetterRuns(dt);
        else if (state === 'float') { me.want = fly.h; drift(dt); wait -= dt; if (wait <= 0 && active) { wait = B.every / tempo; decide(); } }
        else if (state === 'last') lastRuns(dt, realDt);
        else if (state === 'cast') castRuns(dt);
        else if (state === 'fall') fallRuns(dt, realDt);
        else if (state === 'turn') { still(dt); face(dt); reach = true; circle = 0.8;
          // (the moon's light comes down on him as the night deepens: a shaft of red from it to where he hangs)
          turning = true; { const g = groundAt(me.x, me.z), h = (me.y + 1.15 * S - g) / Math.max(0.3, sky.dir.y); ray.P.set(me.x - sky.dir.x * h, g, me.z - sky.dir.z * h); } { const b = smooth(t / 0.25) * (1 - smooth((t - 1.35) / 0.55)); rayShow(0.2 * b, b, 0, 1); }
          if (t >= 1.9) { reach = false; circle = 0; if (part === 3 && !fallen) beginFall(); else { state = 'float'; wait = 0.5; if (part === 2) again = 'reap'; } } }   // (the night opens with what is new in it)
        else if (state === 'held') { still(dt); rest -= realDt; if (rest <= 0 && !ecl.on) { state = 'float'; wait = 0.5; } }
        else if (state === 'spent' || state === 'down') { still(dt); if (state === 'spent') face(dt, 2); rest -= dt; if (rest <= 0) { wait = (state === 'down' ? 0.5 : B.every * 0.6) / tempo; state = 'float'; me.want = 0.6; } }
      }
      if (turning && state !== 'turn' && (state !== 'enter' || arr.on)) { turning = false; rayOut(); }
      // ---- what of his is in the air ----
      if (ended < 0 && hud.you > 0) { starsRun(mdt); rayRun(mdt); coronaTick(mdt); holeTick(mdt); }
      if (state !== 'fall') fe.k = Math.max(0, fe.k - realDt * 4);
      if (frenzy()) wrong.burst = Math.max(wrong.burst, 0.2);
      moonRuns(mdt); eclipseRuns(realDt); collapseRuns(mdt); figRuns(realDt); coronaRuns(realDt); shardsRun(mdt); marksRun(mdt); cutRuns(mdt); for (const b of bolts) b.update(realDt, camera.position); zeusRuns(realDt); his?.update(realDt, camera); flicksRun(mdt); wavesRun(mdt);
      rake.run(realDt, performance.now() * 0.001);
      if (swept.t >= 0) { swept.t += realDt; const u = swept.t / swept.secs; sweep.visible = u < 1; sweep.position.set(swept.x, swept.y, swept.z); sweep.scale.setScalar(swept.wide * (0.25 + 0.75 * smooth(u * 1.6))); sweep.material.uniforms.uOn.value = (1 - u) ** 1.5; if (u >= 1) swept.t = -1; }
      // ---- where he hangs, and how he is seen ----
      const down = state === 'down' || state === 'spent';
      me.lift += (me.want - me.lift) * (1 - Math.exp(-dt * (down ? 7 : state === 'fall' ? 1.6 : 4))); me.bob += dt;
      if (state !== 'enter' && state !== 'final' && state !== 'dead') me.lift = Math.max(0, me.lift - pressed * 0.5 * dt * 8);
      if (beast.dbg) { me.lift = 0; me.vx = me.vz = 0; }
      const g = groundAt(me.x, me.z); me.grounded = me.lift < 0.1; me.y = g + me.lift + (me.grounded ? 0 : Math.sin(me.bob * 1.7) * 0.07 * (part >= 3 ? 2 : 1));
      other.body.visible = me.shown && !fd.eyes;
      const hot = atk ? 1 : 0, col_ = state === 'down' ? '#5a0a0a' : atk?.kind === 'bolt' ? '#ff2a1a' : atk?.kind === 'moon' ? '#ff3a22' : atk?.kind === 'collapse' || atk?.kind === 'fall' ? '#c0101c' : '#b3121a';
      other.drive({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, vx: me.grounded ? 0 : me.vx * 0.4, vz: me.grounded ? 0 : me.vz * 0.4, grounded: me.grounded, fly: me.grounded ? null : [0, 1, 0, 0.9], circle: ended >= 0 ? 0 : circle, kick, pour: false, colour: col_, power: 0.6 + 1.8 * circle * hot, struck: state === 'down' ? Math.max(struck, 0.6 + 0.4 * Math.sin(me.bob * 9)) : struck, dead: 0, reach: reach && ended < 0, crouch: state === 'down' ? 1 : 0 });
      { const bc = beast.dbg ?? beast.clip; if (bc) other.show?.(bc[0], bc[1]); else if (beast.was) other.show?.(null); beast.was = !!bc; }
      other.bones?.Head?.getWorldPosition(headAt);
      fettersRun(dt, realDt);
      shadeRuns(dt, realDt); selfRuns(realDt); worseRuns(dt, realDt); if (trails) { const hp = other.bones?.Hips; if (hp) hp.getWorldPosition(trailV); else trailV.set(me.x, me.y, me.z); trails.run(dt, performance.now() * 0.001, camera, 1.75 * S, me.shown && ended < 0 && !(arr.on && !arr.stood) && fd.stage !== 'lies' && state === 'cast' && ((atk?.kind === 'hunt' && atk.stage !== 'drop' && atk.stage !== 'up') || atk?.kind === 'dive' || (atk?.kind === 'reap' && atk.stage === 'out')) ? 1 : 0, trailV); }   // (only while he is the beast: over the ground on all fours, leaping, on you. Hanging in the air and casting, his hands go round in small turns, and what they left there was a knot of lines) shadowRuns(); echoRuns(dt); emberRuns(realDt);
      const back = tmp.copy(headAt).sub(camera.position).normalize(), lost = clamp(1 - life, 0, 1);
      halo.position.copy(headAt).addScaledVector(back, 0.4); halo.position.y += 0.2 * S; halo.quaternion.copy(camera.quaternion); halo.scale.setScalar(1.75 * S * (1 + 0.25 * circle)); halo.material.uniforms.uNow.value = performance.now() * 0.001;
      halo.material.uniforms.uOn.value = ended >= 0 ? Math.max(0, 1.6 - ended) * (0.6 + 0.4 * Math.sin(ended * 40)) : down ? 0.3 : 0.6 + 0.5 * sky.k + 0.6 * circle; halo.material.uniforms.uBreak.value = smooth((lost - 0.3) / 0.6);
      halo.visible = (me.shown && !evilOn && !fd.eyes) || (last.on && ended < 0);
      under.visible = me.shown && !fd.eyes && ended < 0 && !arr.on; if (under.visible) { under.position.set(me.x, g + 0.07, me.z); under.scale.setScalar(S * (0.75 + 0.05 * Math.min(8, me.lift))); under.material.uniforms.uOn.value = clamp(1.1 - me.lift / 16, 0.3, 1) * (state === 'enter' ? smooth(1 - me.lift / 10) : 1); }
      letsRun(dt);
      if (ended < 0 && part >= 2 && sky.k > 0.5) {
        const cp = camera.position, n = (part >= 3 ? 16 : 7) * realDt;
        for (let q = Math.floor(n) + (R() < n % 1 ? 1 : 0); q > 0; q--) {
          const a = R() * 6.283, r = 3 + 19 * Math.sqrt(R()), x = cp.x + Math.cos(a) * r, z = cp.z + Math.sin(a) * r, up = part >= 3 && R() < 0.65;
          if (up) fx.spawn({ kind: 3, x, y: groundAt(x, z) + 0.1, z, vx: rnd(0.3), vy: 0.5 + 1.3 * R(), vz: rnd(0.3), life: 2.2 + 1.8 * R(), size: [0.07, 0.015], colour: R() < 0.5 ? EMBER : BLOOD, grav: 0.4, drag: 0.3 });
          else fx.spawn({ kind: 4, x, y: cp.y + 2 + 7 * R(), z, vx: 0.5 + rnd(0.3), vy: -0.7 - 0.5 * R(), vz: rnd(0.3), life: 3 + 2 * R(), size: [0.05 + 0.04 * R(), 0.04], colour: [0.035, 0.012, 0.012], grav: 0, drag: 0.1, rot: R() * 6.283, spin: rnd(2) });
        }
      }
      if (ended < 0) lit.floor = !me.shown ? 0 : down ? 0.08 : 0.2 + 0.14 * sky.k + 0.12 * (part - 1) + 0.4 * circle + (part >= 3 ? 0.08 * Math.sin(me.bob * 5) : 0);
      if (me.shown && !fd.eyes && ended < 0 && R() < (6 + 14 * (part - 1) + 20 * circle) * dt) fx.spawn({ kind: 3, x: me.x + rnd(0.45), y: me.y + 0.3 + 1.6 * R() * S, z: me.z + rnd(0.45), vx: rnd(0.3), vy: 0.4 + 0.8 * R(), vz: rnd(0.3), life: 0.8 + 0.8 * R(), size: [0.1, 0.02], colour: part >= 3 ? BLOOD : EMBER });
      // ---- the sky ----
      let to = !entered && state === 'away' ? 0 : state === 'enter' && !entered ? B.sky[0] * smooth((sky.slide - 0.3) / 0.7) : B.sky[part - 1];
      if (state === 'fall') to = 1; if (ecl.on) to = Math.max(to, 0.95); if (hud.you <= 0) to = Math.max(to, 0.92);
      if (ended >= 0) to = B.sky[part - 1] * (1 - smooth((ended - 2.4) / 6));
      if (sky.pin != null) to = sky.pin;
      sky.ray = clamp(sky.ray + (ray.on || bg.corona ? 2 : -2) * realDt, 0, 1); sky.flare = Math.max(0, sky.flare - realDt * 1.4);
      if (!sky.moonless) sky.grow += clamp(B.looms[part - 1] - sky.grow, -0.3 * realDt, 0.1 * realDt);
      sky.hollow = clamp(sky.hollow + (ended >= 0 ? -0.4 : sky.moonless && state !== 'fall' && !ecl.on ? 0.5 : -2) * realDt, 0, 1);   // (at his end the black sun goes with him, not at once)
      sky.k += clamp(to - sky.k, -0.5 * realDt, (ecl.on || state === 'enter' || state === 'turn' ? 1.5 : 0.5) * realDt);
    },
    /** Each frame, after the page has been told everything else: the sky and the light of the day as the night has them. */
    sky(post) {
      const k = sky.k, slide = sky.slide;
      // (after his coming the moon climbs onto the sun, and is the night's moon from there)
      if (arr.pale > 0 && arr.folded && ended < 0) { arr.climb += Math.min(0.05, (performance.now() * 0.001) - (arr.cat || performance.now() * 0.001)); arr.move = smooth(arr.climb / B.arrive.climbs); arr.pale = 1 - arr.move; } arr.cat = performance.now() * 0.001;
      // (where the moon is: on the sun; or to one side of it, as it comes and as it goes)
      if (arr.pale > 0 && ended < 0) sky.dir.copy(arr.from).lerp(SUN, arr.move).normalize(); else sky.dir.copy(SUN).addScaledVector(slideWay, (1 - slide) * 0.3).normalize();
      if (k > 0.002 || sky.starred) { world.star?.(0.9 * smooth(k / 0.6), sky.dir, [0.95, 0.035, 0.025], Math.min(1, 1.12 * k), 0, sky.moonless ? 0.001 : 0.11 * sky.grow); sky.starred = k > 0.002; if (!sky.starred) world.star?.(0); }
      const pale = arr.pale > 0 && ended < 0, turned = smooth(arr.bleed), swelled = arr.swell;
      const far = Math.min(camera.far * 0.72, 900), r = far * 0.11 * sky.grow * (pale ? lerp(B.arrive.small, 1, swelled) : 1), on = sky.moonless ? 0 : pale ? 1 : smooth((slide - 0.12) / 0.3) * (ended >= 0 ? smooth(slide / 0.3) : 1);
      skyMoon.position.copy(camera.position).addScaledVector(sky.dir, far); skyMoon.scale.setScalar(r); skyMoon.rotation.y += 0.00002;
      const gone = sky.moonless && sky.hollow > 0.01 && k > 0.1;
      skyMoon.userData.u.uOn.value = gone ? sky.hollow : on; skyMoon.visible = on > 0.001 || gone; skyGlow.visible = on > 0.001 || gone;
      // (what is left there when the moon has come down: the sun it hid, black, and a thin ring of red round it)
      if (gone !== sky.black) { sky.black = gone; const u = skyMoon.userData.u; if (gone) { u.uKeyCol.value.set(0, 0, 0); u.uRimCol.value.set(0.05, 0.002, 0.002); u.uFillCol.value.set(0, 0, 0); } else { u.uKeyCol.value.set(11, 0.55, 0.3); u.uRimCol.value.set(0.7, 0.04, 0.025); u.uFillCol.value.set(0.12, 0.1, 0.1); } }
      if (gone) skyMoon.scale.setScalar(far * 0.068);
      skyMoon.userData.u.uKeyDir.value.set(-0.8, -0.56, 0).applyQuaternion(camera.quaternion).addScaledVector(SUN, 0.22).normalize(); skyMoon.userData.u.uFillDir.value.set(0.4, 0.5, 0.77).applyQuaternion(camera.quaternion).normalize();
      { const mu = skyMoon.userData.u; mu.uPale.value = pale ? arr.pale : 0; mu.uEyed.value = Math.max(arr.eyes, fe.k); mu.uBleed.value = arr.bleed;
        if (pale) {
          // (by day the sun lights it, from the sun's side; the red comes from low on its other side)
          tmp3.copy(SUN).sub(sky.dir); if (tmp3.lengthSq() < 1e-4) tmp3.set(-0.8, -0.56, 0).applyQuaternion(camera.quaternion); tmp3.normalize().multiplyScalar(0.8).addScaledVector(sky.dir, -0.6).normalize(); mu.uKeyDir.value.lerp(tmp3, 1 - turned).normalize();
          mu.uBleedAt.value.set(0.45, -0.4, 0).applyQuaternion(camera.quaternion).addScaledVector(sky.dir, -1).normalize(); } }
      if (moonEyes) { const down = fallMoon.visible && fe.k > 0.02 && atk?.kind === 'fall', Rf = down ? atk.R : r, eo = Math.max(arr.eyes, fe.k);
        if (down) tmp3.copy(camera.position).sub(fallMoon.position);
        moonEyes.visible = eo > 0.02 && (down ? tmp3.length() > Rf * 1.25 : skyMoon.visible && !sky.moonless);
        if (moonEyes.visible) { const U = moonEyes.material.uniforms, tick = Math.floor(performance.now() * 0.001 * B.mask.redraws), W_ = Rf * B.arrive.eyeWide;
          if (tick !== arr.tick) { arr.tick = tick; arr.col = (arr.col + 1 + Math.floor(R() * 5)) % 6; arr.bx = (R() - 0.5) * 0.02; arr.by = (R() - 0.5) * 0.02; }
          const row = eo >= 0.98 ? 0 : 1; U.uCell.value.set(row ? Math.round(eo * 4) : arr.col, row); U.uOn.value = 1; U.uGain.value = B.arrive.eyeGain;
          if (down) moonEyes.position.copy(fallMoon.position).addScaledVector(tmp3.normalize(), Rf * 1.04); else moonEyes.position.copy(camera.position).addScaledVector(sky.dir, far - r * 1.05);
          moonEyes.quaternion.copy(camera.quaternion); moonEyes.scale.setScalar(W_); moonEyes.translateX(arr.bx * W_); moonEyes.translateY(arr.by * W_ + Rf * B.arrive.eyeUp); } }
      skyGlow.position.copy(skyMoon.position); skyGlow.quaternion.copy(camera.quaternion); skyGlow.scale.setScalar((gone ? far * 0.068 : r) / 0.3); skyGlow.userData.u.uOn.value = (sky.moonless ? (0.8 + 1.6 * sky.ray + (atk?.kind === 'corona' ? 2.2 * cor.t * cor.t : 0) + 7 * sky.flare * sky.flare) * sky.hollow : on * smooth((slide - 0.5) / 0.4)) * (0.7 + 0.5 * k); skyGlow.userData.u.uNow.value = performance.now() * 0.001;
      { const now_ = performance.now() * 0.001, gdt = Math.min(0.1, now_ - (grin.at || now_)); grin.at = now_; grin.flare = Math.max(0, grin.flare - gdt * 0.45);
        const heat = clamp(1.15 * (1 - hud.boss / B.health) + 0.04 * scare.count, 0, 1), all = smooth(k / 0.8) * (entered ? 1 : 0) * (ended >= 0 ? clamp(1 - ended / 2.5, 0, 1) : 1) * (scare.t < 0 ? 1 : 0);
        grin.mesh.visible = all > 0.004;
        if (grin.mesh.visible) {
          grin.mesh.position.copy(camera.position); grin.mesh.scale.setScalar(far * 1.04); grinU.uT.value = now_; grinU.uSteps.value = thrift() ? 20 : 48 /* (a slow card: fewer steps up through the curtains; measured on blendi's laptop, the aurora was 2.2 ms of a 15 ms frame at 48) */; grinU.uHeat.value = Math.min(1, heat + 0.4 * grin.flare); grinU.uAll.value = all;
          grinU.uGo.value = heat + 0.5 * grin.flare;
        } }
      whereRuns();
      waterRuns(); lit.you = youLit * smooth(k / 0.7) * (ended >= 0 ? clamp(1 - ended / 3, 0, 1) : 1);
      // (the night's own colour over the day: what is bright keeps its own. Not while an eclipse stands: its ring keeps its fire)
      const mine = dark * 0.8, mood = Math.max(Math.min(1, 1.15 * k) * (1 - 0.6 * sky.fire), col.mine ? Math.min(0.96, 1.1 * (hole?.dark ?? 0)) : 0);
      if (Math.max(mine, mood) > Math.max(0.02, col.mine ? 0 : hole?.dark ?? 0, blast?.dark ?? 0, smite?.dark ?? 0)) { post.doomWarm = 0; if (fd.stage === 'final' && !fd.snapped) { const q = fd.fill, c = B.dead.red; post.doom = lerp(mood * 0.92, 1, q); post.doomTint(lerp(0.86, c[0], q), lerp(0.06, c[1], q), lerp(0.05, c[2], q), lerp(0.27, c[3], q)); } else if (mine > mood) { post.doom = mine; post.doomTint(0.16, 0.012, 0.01, 0.18); } else { post.doom = mood * 0.92; post.doomTint(0.86, 0.06, 0.05, 0.27); } }
    },
  };
  delete scene.add;
  { const run = api.update; api.update = function (dt, realDt = dt, guardHeld = null) { run.call(api, dt, realDt, guardHeld); guardAfter(); }; }
  return api;
}
