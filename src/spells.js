// The spells, and casting them.
//
// The staff holds one spell at a time (1 to 4, or the wheel). The left button casts it: some are thrown when the
// button is let go, and are bigger the longer it was held; some pour for as long as it is held.
//   Fire    thrown. A bolt that bursts where it lands and sets light to what will burn. Held: a ball of it.
//   Frost   poured. Cold that whitens the grass, puts out fire, freezes water hard enough to walk on, rimes a tree.
//   Wind    thrown. A gust that lays the grass flat ahead, strips leaves, and drives fire on. Held: a longer, wider one.
//   Growth  poured. What was burnt or frozen comes back, and more: long grass, and flowers where there were none.
//   Tornado  called down over a place (twister.js), then led about by where the staff points for as long as the button is down.
//   Singularity  held open over a place for as long as the button is down (hole.js); let go, it shuts and throws out what it took.
//   Explosion  gathered: held for some seconds until it goes by itself (blast.js). Let go sooner and it comes to nothing.
//   Cleave  drawn: held while the staff is swept across what is to be cut, let go to cut it (cleave.js): a line, a
//           frozen instant, and everything it crossed comes apart along it.
//   Void Lance  made: held, Draw at one hand and Spurn at the other, brought together into one; let go, it is
//           thrown, and what it passes through is not there any more (purple.js). Held on, the incantation is said.
//   Nova Within  drawn in: held, the magic is gathered into the one who casts it; let go, everything round them is
//           turned to dust, and they are left standing under a barrier in a crater (atomic.js). Held on: everywhere, twice as far.
//   Mahoraga  summoned: held, the stance is taken and the words are said; said to the end, the Divine General comes up
//           out of the shadow (mahoraga.js). The first time it is an exorcism ritual, and he is not theirs.
// What a spell does to whatever stands in the meadow (entities.js) is told to it as it happens: fire, frost, wind.
// Every spell is a light, and where a poured one works it draws its seal on the ground.
import * as THREE from 'three';
import { grace } from './time.js';
import { NAMES, DOMAIN } from './names.js';
import { PAYOFF, capAt } from './feel/payoff.js'; // (feel/vfx2: the player's landings capped on him under the feel director)
import { binds } from './binds.js';
import { ECLIPSE_PAGES } from './eclipse-spells.js';

/** The Colossus is not finished: he is in the game only when the address says ?colossus. */
export const COLOSSUS = new URLSearchParams(globalThis.location?.search ?? '').has('colossus');
// The bank: every spell there is. The staff carries as many of them as there are keys, one to a key (the bar); when
// there are more spells than keys, which are carried is the player's to choose, in the book of spells (book.js), and
// so is which key each is on.
// What the book says of each: `says`, what it does; `cast`, how (one line, or one for the keys and one for a pad
// where they differ). `tip`: the short how-to the spell hand shows under its name the first few times it is taken up
// ({B} the cast button, {Click}/{click} a press of it, {l1} etc. a pad's button: main.js `handSay`); `fizzle`, for a
// spell that comes to nothing if let go too soon, what the hand says when it is (at most twice a spell, main.js).
// `art`: the number of its painted medallion in public/ui, where that is not its place in this
// list. What the wizard wrote in its margins is in notes.js, and his drawing of it is public/book/study-<key>.webp.
export const BOSS_SPELLS = ['cleave', 'constellation', 'vermilion', 'smite', 'zenith', 'shrine', 'gaze', 'explosion', 'time'];
// (Erebus's, blendi's: the Singularity in the Shrine's place, for it has him if it is opened near enough; the Chains; and
// his guard on the right button, which is no spell: night-boss.js)
export const EREBUS_SPELLS = ['cleave', 'constellation', 'vermilion', 'chains', 'earth', 'explosion', 'zenith', 'singularity'];
// (a boss fought in a load of his own, with his own fixed spells: Hyperion, or Erebus)
const BOSS_ID = new URLSearchParams(globalThis.location?.search ?? '').get('boss');
const BOSS = BOSS_ID === 'hyperion' || BOSS_ID === 'erebus', BOSS_KIT = BOSS_ID === 'erebus' ? EREBUS_SPELLS : BOSS_SPELLS;
/** Any Boss Mode load (Hyperion's, Orvane's, the General's, or Training): how a spell is told of there (its `cast`/`tip`). Training's own, where no limits are asked: the great beam is off there too. */
const IN_BOSS = Boolean(new URLSearchParams(globalThis.location?.search ?? '').get('boss')), TRAINING = new URLSearchParams(globalThis.location?.search ?? '').get('boss') === 'training';
/** Every spell, whatever this load carries: for naming and picturing one (the Bosses page shows other fights' spells). */
export const ALL_SPELLS = [
  { key: 'fire', name: 'Fire', colour: '#ff7a1c', pour: false, sides: 3, says: 'A bolt that bursts where it lands, and sets light to what will burn.', cast: 'Hold for a bigger one, let go to throw', tip: '{Click} to throw. Hold for a bigger one' },
  { key: 'frost', name: 'Frost', colour: '#9fe6ff', pour: true, sides: 6, says: 'Cold that whitens the grass, puts out fire, and freezes water hard enough to walk on.', cast: 'Hold to pour it', tip: 'Hold {B} to pour' },
  { key: 'wind', name: 'Wind', colour: '#dffff0', pour: false, sides: 4, says: 'A gust that lays the grass flat, strips the leaves, and drives fire on.', cast: 'Hold for a wider one, let go to throw', tip: '{Click} to throw. Hold for a wider gust' },
  { key: 'growth', name: 'Growth', colour: '#7dff5a', pour: true, sides: 5, says: 'What was burnt or frozen comes back, and more: long grass, and flowers where there were none.', cast: 'Hold to pour it', tip: 'Hold {B} to pour' },
  { key: 'explosion', name: 'Explosion', colour: '#ff4a1c', pour: false, sides: 8, says: 'Circles gather in the sky over a place, and then nothing is left standing there.', cast: 'Hold until the circles close; let go early and nothing happens', tip: 'Hold {B} until the circles close', fizzle: 'Too soon. Hold until the circles close' },
  { key: 'singularity', name: 'Singularity', colour: '#a06bff', pour: false, sides: 7, says: 'A black hole, held open over a place. It takes in whatever is near, and throws it all out as it shuts.', cast: 'Hold it open, let go to shut it', tip: 'Hold {B} to keep it open. Let go to shut it' },
  { key: 'tornado', name: 'Tornado', colour: '#8fe0e4', pour: false, sides: 9, says: 'A whirlwind called down over a place, and led about by where the staff points.', cast: 'Hold to lead it, let go to leave it', tip: 'Hold {B} to lead it. Let go to leave it' },
  { key: 'time', name: NAMES.time.name, colour: '#ffcf4a', pour: false, sides: 12, says: BOSS ? 'Stops time for four seconds. Spells you land during the stop take effect when time moves.' : 'Time stops for everyone but you. Cast what you like; it hangs until you let time move. Held, time winds back.', cast: BOSS ? 'Press to stop time' : { keys: 'Press to stop time; press again, or T, to let it move. Hold to wind it back. Right button: strike', pad: 'Press to stop time, press again to let it move. Hold to wind it back. Left trigger: strike' }, tip: BOSS ? '{Click} to stop time for 4 seconds' : { keys: 'Click to stop time. Click again or press T to start it', pad: 'Press {B} to stop time. Press again to start it' } },
  { key: 'cleave', name: 'Cleave', colour: '#fff1c9', pour: false, sides: 2, says: 'A line drawn across the view. Everything it crosses comes apart along it, the hill too.', cast: { keys: 'Click to stop time; drag the line; let go to cut, or right click to cancel', pad: 'Press to stop time; hold and sweep the line; let go to cut, or left trigger to cancel' }, tip: { keys: 'Click to stop time, drag a line, let go to cut', pad: 'Press {B} to stop time, hold and sweep, let go to cut' } },
  { key: 'purple', name: 'Void Lance', colour: '#a35cff', pour: false, sides: 11, says: 'Draw and Spurn made one and thrown: whatever it passes through is gone, leaving a clean round trench.', cast: 'Hold until the ring fills, let go to throw; keep holding for the incantation', tip: 'Hold {B} until the ring fills, then let go', fizzle: 'Too soon. Hold until the ring fills' },
  { key: 'atomic', name: 'Nova Within', colour: '#b45cff', pour: false, sides: 12, says: 'Draws the magic in under a barrier, then turns everything round you to dust in a crater.', cast: 'Hold until the ring fills, then let go; keep holding to reach everywhere', tip: 'Hold {B} until the ring fills, then let go', fizzle: 'Too soon. Hold until the ring fills' },
  { key: 'mahoraga', name: NAMES.mahoraga.name, colour: '#e6d6ae', sides: 8, pour: false, says: `${NAMES.mahoraga.name} learns from each attack he survives.`, cast: { keys: 'Hold to summon. Once tamed, select his key again to switch rituals.', pad: 'Hold to summon. Once tamed, switch rituals in Settings.' }, tip: 'Hold {B} through all the words', fizzle: 'Too soon. Hold through all the words' },
  { key: 'domain', name: NAMES.domain.name, colour: '#7fb0ff', sides: 6, pour: false, says: `${DOMAIN}. A black barrier shuts over the place, and whoever is in it is told everything, without end.`, cast: { keys: 'Hold through the words and it opens, and stays; click again to let it fall. Let go too soon and it comes to nothing. Dash to step out', pad: 'Hold through the words and it opens, and stays; press again to let it fall. Let go too soon and it comes to nothing. Dash to step out' }, tip: IN_BOSS && !TRAINING ? 'Hold {B} through the words. It stands for 6 seconds' : 'Hold {B} through the words to open it', fizzle: 'Hold through the words to open it' },
  { key: 'shrine', name: NAMES.shrine.name, colour: '#ff3b3b', sides: 5, pour: false, says: "A dome of dark red closes over everything near, and all that stands in it is cut, over and over. pmar's.", cast: { keys: 'Hold, then press 1 for the slow one, 2 for the fast; the wheel says how wide', pad: 'Hold, then a shoulder or the d-pad: left for the slow one, right for the fast; up and down, how wide' }, tip: { keys: 'Hold {B}, then press 1 (slow) or 2 (fast)', pad: 'Hold {B}, then {l1} slow or {r1} fast' } },
  { key: 'king', name: 'The Ashen King', colour: '#ff7a2a', sides: 7, pour: false, says: 'A shard of a burnt crown, still warm after a thousand years. Break its seal and Orvane steps out of the ash into the meadow. He is no one’s.', cast: 'Hold until the seal breaks; then let go', tip: 'Hold {B} until the seal breaks, then let go', fizzle: 'Too soon. Hold until the seal breaks' },
  { key: 'gather', art: 'gather', name: 'Gather', colour: '#f1e6c8', pour: false, sides: 11, sandbox: true, says: 'A dark bead goes up before the sun, and the meadow goes up to it: stones, trees, the land. Then it falls.', cast: 'Hold, facing the sun; let go to drop it', tip: 'Hold {B} facing the sun. Let go to drop it' },
  { key: 'zenith', art: 'zenith', name: 'Zenith', colour: '#ffb42a', pour: false, sides: 6, sandbox: true, says: 'A sun made over the staff. It carries you up into the sky under it, and is thrown at where you look.', cast: 'Hold, and it lifts you; look where it should go; let go to throw it', tip: 'Hold {B} to rise. Let go to throw' },
  { key: 'doom', art: 'doom', name: 'Doom', colour: '#e8262a', pour: false, sides: 13, sandbox: true, says: 'One word, said as if it were nothing. Then a hole opens in the sky and takes everything: the meadow, the other wizard, and you.', cast: 'Press once. There is no stopping it', tip: '{Click} once. It cannot be stopped' },
  { key: 'gaze', name: 'Gaze', colour: '#ff3d3d', pour: false, sides: 10, sandbox: true, art: 'gaze', says: 'A pair of great eyes opens over a place. What stands under them is pressed down, a storey to a beat, and the ground with it.', cast: IN_BOSS && !BOSS ? 'Hold on him: he slows, and his balance breaks faster. Let go, and the eyes shut' : 'Hold, and they open where you point; let go, and they shut. A quick press is one blow', tip: IN_BOSS && !BOSS ? 'Hold {B} on him: he slows, and his balance breaks faster' : 'Hold {B} to keep the eyes open. A quick {click} is one blow' },
  { key: 'smite', name: "Zeus's Spear", colour: '#3a9cff', pour: false, sides: 7, sandbox: true, art: 'smite', says: 'A spear of lightning, grown over your head and thrown. It plants itself where it lands; then the sky comes down it, with far more than was called for.', cast: 'Hold to grow the spear; let go to throw it where you look. The longer you hold, the bigger it is', tip: 'Hold {B} to grow the spear. Let go to throw' },
  { key: 'ward', name: 'Ward', art: 'ward', colour: '#8fe8ff', pour: false, sides: 6, sandbox: true, says: 'A wall of light drawn in the air, cell by cell. Blows stop at it; your own spells go through.', cast: IN_BOSS ? 'Hold and draw a wall, let go to set it. Set just as his throw reaches it, it sends it back' : 'Hold and draw a wall, let go to set it', tip: 'Hold {B} and draw a wall. Let go to set it' },
  { key: 'constellation', name: 'Constellation', art: 'constellation', colour: '#c9a8ff', pour: false, sides: 8, sandbox: true, says: 'Circles written in the air, and from each a shot that turns after what it was aimed at.', cast: IN_BOSS ? 'Hold and draw circles, let go to fire' : { keys: 'Hold and draw circles, let go to fire. F fires the great beam', pad: 'Hold and draw circles, let go to fire. Y fires the great beam' }, tip: 'Hold {B} and draw circles. Let go to fire' },
  // (blendi's Chains, against Erebus: seals of light round him, a chain out of each to a limb. Only in his fight for now: night-boss.js, chains.js)
  { key: 'chains', name: 'Chains', colour: '#ffd27a', pour: false, sides: 5, bossOnly: true, art: 'chains', says: 'Seals of light open round him, and a chain out of each takes a limb. He hangs between them until they give, one by one.', cast: 'Press while you look at him' },
  { key: 'earth', name: 'Earth', art: 'earth', colour: '#d9933f', pour: false, sides: 3, sandbox: true, says: 'Seals written on the ground, and out of each a course of red stone that arches after them and splits the ground where it strikes.', cast: 'Hold and look over the ground, let go to raise them', tip: 'Hold {B} and look over the ground. Let go to raise' },
  { key: 'vermilion', name: 'Vermilion', art: 'vermilion', colour: '#ff3b2f', pour: false, sides: 9, sandbox: true, says: 'A small red light for each press, eleven before a short wait. It goes after them.', cast: 'Press, and press again', tip: '{Click} for each shot, up to 11' },
  // (blendi's, from blendi/small-magic: nadir.js)
  { key: 'nadir', name: 'Nadir', art: 'nadir', colour: '#9fd6ff', pour: false, sides: 8, sandbox: true, says: 'Power is drawn in out of the meadow. It takes you up past the clouds, and you are what comes down.', cast: { keys: 'Hold to gather it and rise; look where to land; let go, or click again, to fall', pad: 'Hold to gather it and rise; look where to land; let go, or press again, to fall' }, tip: 'Hold {B} to rise. Look where to land, then let go' },
  { key: 'colossus', name: 'Colossus', art: 'zenith', colour: '#ffd27a', pour: false, sides: 10, sandbox: true, says: 'A giant written in light stands up behind you, and brings his staff down the way you face.', cast: 'Hold to raise him, let go for the blow', tip: 'Hold {B}, then let go' },
  // (Hyperion, called into the meadow as Orvane is: his Bosses medallion for now, `art`, not a numbered one)
  { key: 'hyperion', name: NAMES.hyperion.name, art: 'boss-sun-medal', colour: '#ffb648', sides: 9, pour: false, says: `A seal on a fallen sun. Break it and the sun comes down to walk the meadow. He is no one’s.`, cast: 'Hold to break the seal; let go once it breaks', tip: 'Hold {B} until the seal breaks, then let go', fizzle: 'Hold until the seal breaks.', refuse: `${NAMES.hyperion.name} is already here.`, failed: `${NAMES.hyperion.name} couldn’t load. Try again.` },
  { key: 'rose', name: NAMES.rose.name, art: 'rose', colour: '#8fc4ff', sides: 6, pour: false, sandbox: true, says: `${NAMES.rose.first}: ice runs out from your palm, and briars of it hold whoever is near. Then the rest of it, and everything that lives is given to the roses.`, cast: 'Hold until the ring fills, then let go to bind them. While the briars stand, hold and let go again to make them bloom', tip: 'Hold {B} until the ring fills, then let go. Do it again and they bloom', fizzle: 'Too soon. Hold until the ring fills', refuse: 'Nothing grows while time is stopped or a domain stands', high: 'Come down to open ground first', resting: 'Wait for the last of it to thaw' },
  // (blendi's Blue, from blendi/small-magic: lodestar.js)
  { key: 'lodestar', name: 'Blue', art: 'lodestar', colour: '#3aa8ff', pour: false, sides: 9, sandbox: true, says: 'A blue orb goes where you look, and what it passes goes into it.', cast: 'Hold, and lead it; let go to burst it', tip: 'Hold {B} and look where it should go. Let go to burst it' },
  // (blendi's Erebus, called into the meadow as Hyperion is (erebus-meadow.js): last, so no numbered medallion moves)
  { key: 'erebus', name: NAMES.erebus.name, art: 'erebus', colour: '#d8323c', sides: 7, pour: false, says: `A seal on the dark under the day. Break it and the night comes down after the sun, and ${NAMES.erebus.name} in it. He is no one’s.`, cast: 'Hold to break the seal; let go once it breaks', tip: 'Hold {B} until the seal breaks, then let go', fizzle: 'Hold until the seal breaks.', refuse: `${NAMES.erebus.name} is already here.`, failed: `${NAMES.erebus.name} couldn’t load. Try again.` },
  ...ECLIPSE_PAGES.map((s, i) => ({ ...s, art: String((i % 15) + 1), pour: ['frost', 'growth'].includes(s.mechanic) })),
].map((spell, i) => ({ art: String(i + 1), ...spell }));
/** The thread of light from the staff's head to what is held on it: its width, its glow, its two colours, its strength. */
export const LEADS = {
  tornado: [0.012, 0.35, [0.25, 0.7, 0.75], [0.9, 1, 1], 0.4],
  gather: [0.01, 0.2, [0.75, 0.7, 0.55], [1, 0.98, 0.9], 0.55],
  lodestar: [0.01, 0.2, [0.1, 0.45, 1], [0.8, 0.97, 1], 0.6],
  singularity: [0.012, 0.28, [0.3, 0.12, 1], [1, 0.8, 1], 1.1],
};
/** It drawn with `beam`, from `tip` to `to`, so strong (0 to 1). */
export const drawLead = (beam, kind, tip, to, power) => { const [w, glow, a, b, k] = LEADS[kind]; beam.set(tip, to, 0, w, glow, a, b, power * k); };
export const SPELLS = ALL_SPELLS.filter((spell) => BOSS ? BOSS_KIT.includes(spell.key) : (spell.key !== 'colossus' || COLOSSUS) && !spell.bossOnly && (!spell.secret || (globalThis.localStorage?.getItem('small-magic.eclipse-unlocked') ?? '').split(',').includes(spell.key)));
/** The keys spells are carried on, in their order: as each is written on a bead, and as a keyboard calls it. */
export const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'], CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'];
/** The spells the staff carries as made, in the order of their keys: from the least of them to the greatest. (Wind and Growth are in the book.) */
export const AS_MADE = ['fire', 'frost', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'purple', 'atomic'];
/**
 * How many the staff carries: one to a key, which is fewer than there are spells. (`?keys=8` in the address leaves it
 * so many keys and no more, for looking into the book of spells. Not for players.)
 */
export const CARRIED = ((n) => (n >= 1 && n < KEYS.length ? Math.floor(n) : KEYS.length))(Number(new URLSearchParams(globalThis.location?.search ?? '').get('keys')));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createSpells({ world, air, fx, fire, staff, beam, ruin, blast, hole, twister, time, cleave, giant, gather, lodestar = null, zenith, nadir = null, doom, gaze, smite, ward, constellation, earth, vermilion, purple, atomic, mahoraga, rose = null, domain = null, shrine = null, clash = null, web = null, kings = null, entities, camera, walker, dom, onSelect, carried: carried0, onBar, own = () => true, gate = null }) {
  // (whoever plays, as a side: what their spells strike is whatever is against them)
  const MINE = { faction: 'player', alive: true }, at3 = new THREE.Vector3();
  const U = air.uniforms, rnd = fx.rnd, cols = SPELLS.map((s) => new THREE.Color(s.colour));
  const unlocked = new Set(SPELLS.map((s) => s.key));
  // (the Void Lance's staff is lit by what is in hand: blue, then red, then the violet)
  const PURPLE_TINTS = ['#5aa8ff', '#ff5a4a', '#a35cff'].map((c) => new THREE.Color(c));
  const dir = V(0, 0, -1), tip = V(0, 0, 0), tmp = V(0, 0, 0), flat = V(0, 0, 0), aimFrom = V(0, 0, 0), headAt = V(0, 0, 0);
  // (how long ago each great spell was let go into stopped time, s, or long ago: what is left of its own time to go in; and Nova Within, full and let go of in stopped time, waiting for it to move)
  const loosed = { blast: 9, hole: 9, twister: 9, purple: 9 };
  // (in any Boss Mode load: Hyperion's (`BOSS`), or a fight whose limits are asked (`gate`, boss-mode.js). Its great
  // beam is not cast there, and what is cast on the other button asks the limits as the left one does)
  const inBoss = BOSS || Boolean(gate) || TRAINING;
  // (each spell let go, by its key: counted at the instant it is loosed, for Boss Mode's limits to start its rest by
  // (boss-mode.js castWatch). Earth raised, a ward set, the Gaze shut, a Constellation fired,
  // Zeus's Spear thrown, Vermilion's clip emptied)
  const looses = {};
  const loose = (k) => { looses[k] = (looses[k] ?? 0) + 1; };
  /** The other button, for a spell of the bar: asked of Boss Mode's limits as the left one is (as it goes down). */
  const altGate = (k) => !gate || gate(k);
  let primed = false, threw = 0;
  // (hint plumbing: a spell gathered and let go too soon, that came to nothing, is told of once (`onFizzle(key)`), for
  // the hand to say why. One rule for all of them: gathering at the start of a frame, the button up, and its fizzle after)
  let onFizzle = null, downWas = false, roseDown = false;
  const gathering = (k) => (k === 'explosion' ? channel : k === 'purple' ? purple?.phase === 'form' : k === 'atomic' ? atomic?.phase === 'gather' : k === 'rose' ? rose?.phase === 'gather' || rose?.phase === 'draw' : k === 'king' ? kings?.phase === 'invite' : k === 'mahoraga' ? mahoraga?.phase === 'ritual' : k === 'domain' ? downWas && domain?.phase === 'sign' && domain.charge < 1 : false);
  const fizzled = (k) => (k === 'explosion' ? !channel && blast.phase === 'fade' : k === 'purple' ? purple.phase === 'fizzle' : k === 'atomic' ? atomic.phase === 'fizzle' : k === 'rose' ? rose.phase === 'fizzle' || rose.phase === 'stand' : k === 'king' ? kings.phase === 'idle' : k === 'mahoraga' ? mahoraga.phase === 'fizzle' : k === 'domain' ? domain.phase === 'idle' : false);
  // (a whirlwind let go of in stopped time is not sent away: it is owed as long as it was led there, to stand and do its work once time moves)
  let windOwed = 0, windHeld = 0;
  const leaveWind = () => { leash = false; if (time?.stopped) windOwed = Math.max(3, windHeld); else twister.release(); };
  const bolts = [], gusts = [], flash = { x: 0, y: -999, z: 0, power: 0, r: 1, c: [1, 1, 1] }, shock = { x: 0, z: 0, r: 1, power: 0 };
  let selected = -1, down = false, shrineWas = false, hold = 0, sealPower = 0, cooldown = 0, kick = 0, beamPower = 0, beamKind = 'frost', channel = false, tether = false, leash = false;
  const beamTo = V(0, 0, -1);
  // The bar: the spells the staff carries, one to a key, out of all there are (`carried0`: which, as they were left;
  // without it, those it carries as made, `AS_MADE`). A spell taken up that is not on it takes the place
  // of the one that was in hand: a spell in hand is always on a key (ui/playtest 2026-12-04; the book asks which key
  // for one that has none, and this keeps it so for whatever else takes one up, such as ?king=fight).
  const bar = [...new Set((carried0 ?? (BOSS ? BOSS_KIT : AS_MADE).map((k) => SPELLS.findIndex((s) => s.key === k))).filter((i) => Number.isInteger(i) && i >= 0 && i < SPELLS.length))].slice(0, CARRIED);
  for (let i = 0; bar.length < Math.min(CARRIED, SPELLS.length); i++) if (!bar.includes(i)) bar.push(i);
  // (the spell already in hand, chosen again, changes nothing: a number key held down says so over and over, and a
  // wheel turned sideways says it once, and each shut a singularity, sent a tornado away or began an explosion afresh)
  // (what is being gathered or made in hand comes to nothing; what has been let go goes on)
  let star = false, moon = false, noon = false, wrath = false, stare = false, spotting = false;
  // (Nadir: whether it is theirs and under way; whether the button was down last frame; and whether the press that
  // sent them down is still held, so that it does not begin the next)
  let dove = false, gripped = false, spent = false;
  let gazeDown = false, redWas = false, alt = false, altWas = false, wardWas = 'idle', constellationWas = 'idle';
  const waits = new Map();
  let interrupted = 0, foeBody = null, extraLight = null;
  // (a light of a boss's own at the staff's lamp, while no spell has it; and his Chains' question, whether they took him: night-boss.js)
  let glow = null, chainsTake = null;
  // (cast by a hand held up to a camera, hands.js: the mouse's button, the number keys and the wheel cast and choose
  // nothing, and a spell may be aimed where the hand says rather than where the eye looks: `aimed`)
  let byHand = false, aimed = null;
  // (Hyperion, held: how long the seal has been held (s), whether it has broken, whether he is owed (it broke, and he is
  // not come yet: still on his way to the page), and whether this press was refused (he is already here). `suns`: him,
  // once sent for (sun.js, made by main.js the first time his spell is taken up), and the seal's time (s))
  let sunHeld = 0, sunBroke = false, sunOwed = false, sunRefused = false, sunDown = false, sunFailed = false, suns = null;
  const SUN_SEAL = 2.4;
  // (Erebus, held, as Hyperion is: his own seal, and him once sent for (erebus-meadow.js, made by main.js the first time
  // his spell is taken up). Another boss in the meadow does not refuse him; only he himself, already here)
  const night = { held: 0, broke: false, owed: false, refused: false, down: false }; let nights = null;
  const NIGHT_SEAL = 2.4;
  const skySpells = [gather, lodestar, zenith, nadir, doom, gaze, smite].filter(Boolean);
  const wizFrame = { eye: V(0, 0, 0), quat: camera.quaternion };
  const WAITS = { constellation: 2, great: 20, ward: 4, earth: 6 };
  const cd = { constellation: 0, great: 0, ward: 0, earth: 0 };
  const putDown = () => {
    if (moon) gather.release();
    if (star) { star = false; lodestar.release(); }
    if (noon) zenith.drop();
    if (wrath) smite.clear();
    if (stare) { gaze.release(); loose('gaze'); }
    // (a ward being drawn is set as another is taken up (ward.cancel): its wait begins now, as one let go does. Left
    // to `wardWas`, it was set again on coming back to it: told of twice, and a fresh wait from then; feedback #52)
    if (ward?.phase === 'draw') { loose('ward'); cd.ward = WAITS.ward; onCast?.({ spell: 'ward', at: p3(walker.feet) }); }
    gaze?.mark(null); smite?.mark(null); constellation?.drop(); constellation?.cancel(); earth?.drop(); ward?.cancel();
    wardWas = constellationWas = 'idle';
    moon = noon = wrath = stare = spotting = false;
    if (channel) { channel = false; blast.cancel(); }
    if (tether) { tether = false; hole.release(); }
    if (leash) leaveWind();
    cleave?.cancel(); purple?.cancel(); rose?.cancel(); if (!primed) atomic?.cancel(); mahoraga?.cancel(); domain?.letBe(); shrine?.cancel(); kings?.cancel();
    if (!sunBroke) { sunHeld = 0; suns?.seal?.(0); }
    if (!night.broke) { night.held = 0; nights?.seal?.(0); }
    if (giant?.busy && giant.phase !== 'after') giant.clear();
    // (Nadir still being gathered comes to nothing too. Left to itself it went on gathering, took them up once it was
    // full, and held them up there for good: nothing in hand let them down, and nothing could be taken up while it
    // held them; feedback #52)
    // (once it has them in the air it is theirs to finish: `dove` stays, for the press that lets them down)
    if (dove && nadir?.phase === 'form') { dove = false; nadir.clear(); }
    hold = 0;
  };
  const select = (i) => {
    // (while Nadir carries them, the spell in hand is not changed: it is what lets them down)
    if (nadir?.locked) return;
    const next = ((i % SPELLS.length) + SPELLS.length) % SPELLS.length;
    if (next === selected && (bar.includes(selected) || byHand)) return;
    const was = selected;
    // (time stays stopped, whatever else is taken up)
    if (time && next !== selected) time.letBe();
    putDown();
    if (BOSS) {
      if (was >= 0) waits.set(SPELLS[was].key, cooldown);
      cooldown = waits.get(SPELLS[next].key) ?? 0;
    }
    selected = next;
    // (cast by hand the spell is taken up by the hand's move, and the keys the player chose are left as they were)
    if (!bar.includes(selected) && !byHand) { bar[Math.max(0, bar.indexOf(was))] = selected; onBar?.(bar); }
    onSelect?.(selected);
  };
  /**
   * To the next spell on a key, or the one before, round the keys (ui/playtest 2026-12-04: the wheel, and a pad's
   * shoulders, go round the keys alone, never to a spell with no key; that is given a key in the book). From one with
   * no key in hand, were there ever one: the first key going on, the last going back.
   */
  const step = (by) => { const n = bar.length, at = bar.indexOf(selected), d = Math.sign(by) || 1; select(bar[at < 0 ? (d > 0 ? 0 : n - 1) : (at + d + n) % n]); };
  if (dom) {
    // (`gate`: Boss Mode's limits, asked as the button goes down: a spell resting, spent or waiting for an opening is not cast)
    dom.addEventListener('mousedown', (e) => { if (e.button === 0 && document.pointerLockElement === dom && own() && !byHand && (!gate || gate(SPELLS[selected]?.key))) down = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) down = false; });
    // (a key calls the spell on it, and the wheel goes round those on keys; not while the book of spells has them: `own`)
    // (while the Shrine is held and waits to be told which of its two, a number key says that, and calls no spell)
    addEventListener('keydown', (e) => { if (rose?.taken || byHand) return; const n = binds.slotIndex(e.code); if (n >= 0 && own() && shrine?.choose(n)) return; if (n >= 0 && n < bar.length && own()) {
      if (!e.repeat && bar[n] === selected && SPELLS[selected].key === 'mahoraga') mahoraga?.toggle();
      if (!e.repeat && bar[n] === selected && SPELLS[selected].key === 'time' && time?.stopped) time.toggle();
      select(bar[n]);
    } });
    // (and while it waits, the wheel says how wide it is to be: up, wider)
    dom.addEventListener('wheel', (e) => { if (!own() || rose?.taken || byHand) return; if (shrine?.phase === 'choose') shrine.vow(-Math.sign(e.deltaY) * 2); else step(Math.sign(e.deltaY)); });
  }
  let lit = false;
  // What is being cast, for whoever makes the sound of it: which spell; whether one is being gathered to throw and how far;
  // whether one is being poured, where it lands, how wide it has spread there, whether that is water. And `heard` is
  // told of what happens at an instant (a thing thrown, a thing landing, a tree shaken).
  let heard = null, onCast = null;
  const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
  const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
  // (`to`: while one is poured, where its stream goes: where it lands, or as far as it reaches into the air)
  const cast = { key: 'fire', holding: false, charge: 0, pour: null, target: null, spread: 0, water: false, to: beamTo, lead: null };
  // (the circle this page's own spell writes on the ground, as it was last written: for the friend's page, src/far/cast.js)
  const sealSeen = { x: 0, z: 0, r: 1, power: 0, sides: 3, written: 1, col: new THREE.Vector3() };
  const lamp = (i, x, y, z, r, c, power) => { if (power > 0.004) lit = true; U.uLamp.value[i].set(x, y, z, r); U.uLampCol.value[i].set(c[0] * power, c[1] * power, c[2] * power); };

  // --- fire ---
  function throwFire(charge, hit) {
    heard?.('fireThrow', { charge });
    const big = charge, speed = 36 - 12 * big, to = tmp.copy(hit.point).sub(tip), far = to.length();
    const v = to.normalize().multiplyScalar(speed); v.y += (far / speed) * 1.6;
    bolts.push({ p: tip.clone(), v: v.clone(), life: 0, big, own: time?.stopped ? 0 : 9, p0: tip.clone(), v0: v.clone() }); threw++;
    if (farThrown.length < 32) farThrown.push(bolts[bolts.length - 1]);
    onCast?.({ spell: 'fire', p: p3(tip), v: p3(v), big: r2(big) });
    kick = 0.6 + 0.6 * big; cooldown = 0.25;
    fireFrom(tip, dir);
  }
  /** The sparks a bolt is thrown with, from the staff's head, the way it goes. */
  function fireFrom(at, way) {
    for (let i = 0; i < 14; i++) fx.spawn({ kind: 1, x: at.x, y: at.y, z: at.z, vx: way.x * 6 + rnd(3), vy: way.y * 6 + rnd(3), vz: way.z * 6 + rnd(3), life: 0.3 + 0.3 * Math.random(), size: [0.03, 0.01], colour: [1, 0.6, 0.15], drag: 2 });
  }
  // (`theirs`: the friend's, in the meadow two share (sandbox-far.js, src/far/): seen as it is, and harming nothing here)
  function burst(p, big, way = null, theirs = false) {
    const onWater = world.ground(p.x, p.z) < world.water, r = 1.5 + 2.3 * big;
    // (feel/vfx2: under the feel director, a bolt landing on him, or anything in a tier-2+ moment, is not a growing ball
    // of fire over him: no flame billboards or glows, its smoke and sparks cut down, a smaller fire on the ground, and
    // its landing drawn as an ember line through him and ash (src/feel/payoff.js, src/feel/vfx.js). Off: as it was.)
    const capK = capAt(p, 3 + 2 * big), capped = capK > 0.5;
    if (capped && !theirs) PAYOFF.land?.({ at: p, kind: 'fire', big, way });
    // (one that went off high up, in the air or on something tall, reaches the ground only if it was near it: a fireball
    // thrown at the sky, or at the roof of a tower, set the meadow alight far under where it burst)
    const low = p.y - Math.max(world.ground(p.x, p.z), world.water) < r;
    heard?.('fireBurst', { p, big, water: onWater });
    for (let i = 0, n = capped ? 0 : 70 + 150 * big; i < n; i++) {
      const a = Math.random() * 6.283, up = Math.random(), sp = (2 + 7 * Math.random()) * (1 + big);
      fx.spawn({ kind: 0, x: p.x + rnd(0.3), y: p.y + 0.2, z: p.z + rnd(0.3), vx: Math.cos(a) * sp * (1 - up * 0.6), vy: 1 + up * sp * 0.8, vz: Math.sin(a) * sp * (1 - up * 0.6), life: 0.35 + 0.55 * Math.random(), size: [0.5 + 0.6 * big, 1.0 + 1.3 * big], colour: [1, 1, 1], drag: 2.4 });
    }
    for (let i = 0, n = capped ? 8 : 40 + 90 * big; i < n; i++) { const a = Math.random() * 6.283, sp = 4 + 12 * Math.random(); fx.spawn({ kind: 1, x: p.x, y: p.y + 0.3, z: p.z, vx: Math.cos(a) * sp, vy: 3 + 9 * Math.random(), vz: Math.sin(a) * sp, life: 0.8 + 1.2 * Math.random(), size: [0.045, 0.012], colour: [1, 0.6, 0.15], grav: -9, drag: 0.6 }); }
    for (let i = 0, n = capped ? 2 : 7 + 9 * big; i < n; i++) fx.spawn({ kind: 2, x: p.x + rnd(r * 0.5), y: p.y + 0.6 + Math.random(), z: p.z + rnd(r * 0.5), vx: rnd(1.2), vy: 1.8 + 1.8 * Math.random(), vz: rnd(1.2), life: (capped ? 1.2 : 2.6) + 2 * Math.random(), size: capped ? [0.35, 1.1] : [0.9 + big, 3.2 + 2.4 * big], colour: onWater ? [0.9, 0.93, 1] : [0.1, 0.1, 0.13], alpha: onWater ? 0.5 : 0.5, wind: 1, drag: 0.5 });
    if (!capped) {
      fx.spawn({ kind: 6, x: p.x, y: p.y + 0.8, z: p.z, life: 0.28, size: [2 + 2.5 * big, 5 + 7 * big], colour: [1, 0.86, 0.55], alpha: 0.7 });
      fx.spawn({ kind: 6, x: p.x, y: p.y + 1.2, z: p.z, life: 1.3, size: [3 + 3 * big, 6 + 7 * big], colour: [1, 0.4, 0.08], alpha: 0.16 });
    }
    Object.assign(flash, { x: p.x, y: p.y + 1, z: p.z, power: capped ? 0.5 : 1, r: 10 + 10 * big, c: [2.2, 1.0, 0.3] });
    Object.assign(shock, { x: p.x, z: p.z, r: 3.5 + 5.5 * big, power: 1 });
    // what is built of blocks is torn open by it
    ruin?.blast(p, 1.7 + 2.1 * big, 1 + 0.9 * big);
    // and whatever stands there is burnt by it
    if (!theirs) entities?.harm({ kind: 'fire', at: p, r: 1.9 + 2.3 * big, amount: 34 + 86 * big, push: 2 + 4 * big, from: MINE });
    // it melts frost where it lands, and sets light to what will burn
    if (low && melt(p.x, p.z, r * 1.2) > 0) for (let i = 0; i < 10; i++) fx.spawn({ kind: 2, x: p.x + rnd(r), y: p.y + 0.5, z: p.z + rnd(r), vy: 2, life: 2, size: [0.8, 2.6], colour: [0.92, 0.95, 1], alpha: 0.4, wind: 0.6 });
    if (low && !onWater) fire.ignite(p.x, p.z, capped ? r * 0.35 : r, 0.6);
    for (let t = 1; t < world.trees.length; t++) { const tree = world.trees[t]; if (tree.clumps.some(([x, y, z, cr]) => Math.hypot(x - p.x, y - p.y, z - p.z) < cr + 0.6 + 1.5 * big)) { tree.frost = 0; fire.kindle(tree); world.treeChanged(tree); } }
  }
  /** Takes frost off the ground within r of a place. Says how much there was. */
  function melt(x, z, r) {
    const S = world.state; let had = 0;
    for (let j = Math.floor((z - r - S.z0) / S.cell); j <= (z + r - S.z0) / S.cell; j++) for (let i = Math.floor((x - r - S.x0) / S.cell); i <= (x + r - S.x0) / S.cell; i++) {
      if (i < 0 || j < 0 || i >= S.N || j >= S.N) continue;
      if (Math.hypot(S.x0 + (i + 0.5) * S.cell - x, S.z0 + (j + 0.5) * S.cell - z) < r) { had += S.data[(j * S.N + i) * 4 + 1]; S.data[(j * S.N + i) * 4 + 1] = 0; }
    }
    if (had) S.touch();
    return had;
  }

  // --- wind ---
  function throwWind(charge) {
    heard?.('windThrow', { charge });
    flat.set(dir.x, 0, dir.z).normalize();
    const wx = walker.feet.x + flat.x * 1.5, wz = walker.feet.z + flat.z * 1.5, wide = 4.5 + 4.5 * charge, life = 1.1 + 0.8 * charge;
    gusts.push({ x: wx, z: wz, dx: flat.x, dz: flat.z, t: 0, life, wide, speed: 22, hit: new Set(), own: time?.stopped ? 0 : 9 }); threw++;
    onCast?.({ spell: 'wind', at: [r2(wx), r2(walker.feet.y), r2(wz)], d: [r2(flat.x), 0, r2(flat.z)], wide: r2(wide), life: r2(life) });
    kick = 0.5 + 0.5 * charge; cooldown = 0.3;
    windFrom(tip, dir);
  }
  /** The air a gust is thrown with, from the staff's head, the way it goes. */
  function windFrom(at, way) {
    for (let i = 0; i < 26; i++) fx.spawn({ kind: 5, x: at.x + rnd(0.3), y: at.y + rnd(0.3), z: at.z + rnd(0.3), vx: way.x * 26 + rnd(7), vy: way.y * 26 + rnd(5), vz: way.z * 26 + rnd(7), life: 0.22 + 0.15 * Math.random(), size: [0.012, 0.012], colour: [0.92, 1, 0.96], alpha: 0.5, rot: 30 + 30 * Math.random() });
  }
  /**
   * One frame of a bolt in the air, `bd` s of its own time (`still`: in stopped time): it goes, burns, and bursts on
   * the first thing it meets. True once it has burst. (`theirs`: the friend's, sandbox-far.js: it meets only what is
   * the meadow's, the ground, the trees and what is built, and harms nothing here)
   */
  function fly(b, bd, still, theirs = false) {
    b.life += bd;
    // (it goes forward a little at a time, and stops at the first thing it meets: in one long frame it went
    // through the wall of a house and burst on the far side)
    const hops = Math.max(1, Math.ceil((b.v.length() * bd) / 0.6));
    let floor = 0, struck = false;
    for (let h = 0; h < hops && !struck; h++) {
      tmp.copy(b.p);
      b.v.y -= (3.2 * bd) / hops; b.p.addScaledVector(b.v, bd / hops);
      floor = Math.max(world.ground(b.p.x, b.p.z), world.water);
      const inTree = !world.unseen && world.trees.some((t, k) => k && t.burnt < 0.9 && t.clumps.some(([x, y, z, r]) => Math.hypot(x - b.p.x, y - b.p.y, z - b.p.z) < r * 0.75));
      const ahead = still ? 0.45 : 0;
      struck = (!theirs && ward?.between(tmp, b.p, still ? 0 : 1 + b.big) >= 0) || b.p.y <= floor + 0.1 || inTree || Boolean(ruin?.touches(b.p, 0.25 + 0.2 * b.big + ahead)) || (!theirs && Boolean(entities?.touches(b.p, 0.3 + 0.2 * b.big + ahead, MINE))) || Boolean(domain?.walls(b.p));
      if (struck && still) { b.p.addScaledVector(b.v, -bd / hops); b.own = 9; struck = false; break; }
    }
    const n = (130 + 150 * b.big) * bd;
    for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 0, x: b.p.x + rnd(0.1 + 0.2 * b.big), y: b.p.y + rnd(0.1 + 0.2 * b.big), z: b.p.z + rnd(0.1 + 0.2 * b.big), vx: b.v.x * 0.12 + rnd(0.6), vy: b.v.y * 0.12 + 0.8, vz: b.v.z * 0.12 + rnd(0.6), life: 0.22 + 0.25 * Math.random(), size: [(0.13 + 0.2 * b.big) * Math.min(1, 0.25 + b.life * 3), (0.24 + 0.34 * b.big) * Math.min(1, 0.25 + b.life * 3)], colour: [1, 1, 1], rot: Math.random() * 6.283 });
    fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: b.v.x, vy: b.v.y, vz: b.v.z, life: 0.05, size: [(0.12 + 0.14 * b.big) * Math.min(1, 0.2 + b.life * 3), 0.1 + 0.1 * b.big], colour: [1, 0.72, 0.3], alpha: 0.9 });
    fx.spawn({ kind: 6, x: b.p.x, y: b.p.y, z: b.p.z, life: 0.07, size: [0.6 + 0.6 * b.big, 0.6 + 0.6 * b.big], colour: [1, 0.5, 0.12], alpha: 0.16 });
    if (Math.random() < 20 * bd) fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: rnd(3), vy: rnd(3), vz: rnd(3), life: 0.5 + 0.5 * Math.random(), size: [0.035, 0.01], colour: [1, 0.6, 0.15], grav: -4, drag: 1 });
    if (Math.random() < 14 * bd) fx.spawn({ kind: 2, x: b.p.x, y: b.p.y, z: b.p.z, life: 1.1, size: [0.25, 1.1 + b.big], colour: [0.12, 0.12, 0.15], alpha: 0.3, vy: 0.6 });
    if (struck || (b.life > 4 && !still)) { if (b.p.y < floor) b.p.y = floor; burst(b.p, b.big, b.v, theirs); b.burst = true; return true; }
    return false;
  }
  /**
   * One frame of a gust going over the meadow, `dt` s of its own time: what it lays flat, tears loose, strips and drives
   * on. Says how strong it is now (0 to 1), or -1 if it rang on the wall of a domain and is spent. (`theirs`: the
   * friend's, sandbox-far.js: harming nothing here)
   */
  function blowGust(g, dt, theirs = false) {
    const gx = g.x, gz = g.z;
    g.t += dt; g.x += g.dx * g.speed * dt; g.z += g.dz * g.speed * dt;
    const u = Math.min(1, g.t / g.life), fade = Math.min(1, g.t / 0.12) * (1 - Math.max(0, (u - 0.55) / 0.45) ** 2), y = world.ground(g.x, g.z);
    // (it goes no further than the wall of a domain, from in it or from outside: it rings on it, and is spent)
    if (domain) {
      at3.set(g.x, y + 1.5, g.z);
      const crossed = domain.between(tmp.set(gx, world.ground(gx, gz) + 1.5, gz), at3);
      const rung = domain.walls(at3);
      if (rung || crossed) { if (!rung) domain.ringAt(at3); return -1; }
    }
    // lines of moving air, and what it tears loose: blades of grass, petals
    const n = 150 * dt * (0.3 + 0.7 * fade) * (g.wide / 4.5);
    for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const s = rnd(g.wide), back = 9 * Math.random(), up = Math.random(); fx.spawn({ kind: 5, x: g.x - g.dz * s - g.dx * back, y: y + 0.25 + 3.2 * up * up, z: g.z + g.dx * s - g.dz * back, vx: g.dx * g.speed * 1.15, vy: rnd(1.2), vz: g.dz * g.speed * 1.15, life: 0.35 + 0.3 * Math.random(), size: [0.03, 0.03], colour: [0.94, 1, 0.97], alpha: 0.5, rot: 55 + 70 * Math.random() }); }
    // (and the dust and pollen it lifts off the meadow)
    const n3 = 34 * dt * fade;
    for (let q = Math.floor(n3) + (Math.random() < n3 % 1 ? 1 : 0); q > 0; q--) { const s = rnd(g.wide); fx.spawn({ kind: 2, x: g.x - g.dz * s, y: y + 0.3 + 0.5 * Math.random(), z: g.z + g.dx * s, vx: g.dx * 11 + rnd(1.5), vy: 0.6 + Math.random(), vz: g.dz * 11 + rnd(1.5), life: 0.9 + 0.7 * Math.random(), size: [0.35, 1.7], colour: [0.97, 0.98, 0.9], alpha: 0.13, drag: 1.4 }); }
    const n2 = 90 * dt * world.grassAt(g.x, g.z);
    for (let q = Math.floor(n2) + (Math.random() < n2 % 1 ? 1 : 0); q > 0; q--) { const s = rnd(g.wide * 0.8), petal = Math.random() < 0.25; fx.spawn({ kind: 4, x: g.x - g.dz * s, y: y + 0.25, z: g.z + g.dx * s, vx: g.dx * (9 + 9 * Math.random()) + rnd(2), vy: 2 + 4 * Math.random(), vz: g.dz * (9 + 9 * Math.random()) + rnd(2), life: 1.2 + Math.random(), size: [petal ? 0.045 : 0.07, petal ? 0.045 : 0.07], colour: petal ? [[0.9, 0.2, 0.12], [0.2, 0.35, 0.9], [1, 0.95, 0.85], [0.95, 0.75, 0.1]][Math.floor(Math.random() * 4)] : [0.3, 0.62, 0.12], grav: -5, drag: 0.9, rot: Math.random() * 6.283, spin: rnd(9) }); }
    // it strips leaves off the trees it passes, and drives fire on ahead of it
    for (let t = 1; t < world.trees.length; t++) {
      const tree = world.trees[t];
      if (g.hit.has(t) || !tree.clumps.length || tree.burnt > 0.6 || Math.hypot(tree.x - g.x, tree.z - g.z) > g.wide + tree.r) continue;
      g.hit.add(t); tree.shake = 1; world.treeChanged(tree); heard?.('treeShake', { x: tree.x, z: tree.z });
      for (let q = 0; q < 130; q++) { const [x, cy, z, r] = tree.clumps[Math.floor(Math.random() * tree.clumps.length)]; fx.spawn({ kind: 4, x: x + rnd(r), y: cy + rnd(r * 0.6), z: z + rnd(r), vx: g.dx * (8 + 10 * Math.random()) + rnd(3), vy: 1 + 3 * Math.random(), vz: g.dz * (8 + 10 * Math.random()) + rnd(3), life: 1.6 + 1.4 * Math.random(), size: [0.13, 0.13], colour: tree.frost > 0.5 ? [0.85, 0.94, 1] : [0.3 + 0.3 * Math.random(), 0.62, 0.12], grav: -3.5, drag: 0.7, rot: Math.random() * 6.283, spin: rnd(9) }); }
    }
    fire.fan(g.x, g.z, g.dx, g.dz, g.wide);
    ruin?.push(g.x, g.z, g.dx, g.dz, g.wide, 20 * fade, dt);
    if (!theirs) entities?.harm({ kind: 'wind', at: at3.set(g.x, y + 2.5, g.z), r: g.wide * 0.8, amount: 26 * dt * fade, dir: at3.clone().set(g.dx, 0, g.dz), push: 40 * dt * fade, from: MINE, falloff: false });
    ruin?.gust(g.x, g.z, g.dx, g.dz, g.wide, (g.wide - 4.5) / 4.5);
    return fade;
  }
  /**
   * One frame of Frost or Growth poured (`key`): from the staff's head `from` the way `way`, as far as `len` m, landing
   * at `target` (null: into the air) and aimed at `aim`; `hold` s since it was begun, and `own` s of its maker's time.
   * `onTree`, a tree poured on. Says how wide it has spread. (`theirs`: the friend's, sandbox-far.js: harming nothing here)
   */
  function pour(key, from, way, len, aim, target, hold, own, onTree = null, theirs = false) {
    const spread = key === 'frost' ? 1.2 + 4.3 * (1 - Math.exp(-hold * 0.55)) : 1.4 + 4.4 * (1 - Math.exp(-hold * 0.5));
    if (key === 'frost') {
      // Cold streams from the staff to the place in lines that show against anything, with ice in it. Where it
      // lands it rolls outward along the ground, and the frost spreads from there for as long as it is poured.
      const far = len, n = 200 * own;
      // (feel/vfx2: poured on him under the feel director, no soft glows in the stream and its mist thinner: the cold
      // is seen on him, as frost, by the feel vfx; src/feel/payoff.js)
      const frostCap = capAt(aim, 3.5) > 0.5;
      for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
        const sp = 16 + 6 * Math.random(), wide = sp * 0.055, pick = Math.random(), life = Math.min(1.1, far / sp);
        const vx = way.x * sp + rnd(wide), vy = way.y * sp + rnd(wide), vz = way.z * sp + rnd(wide);
        if (pick < 0.36) fx.spawn({ kind: 1, x: from.x, y: from.y, z: from.z, vx, vy, vz, life, size: [0.03, 0.06], colour: Math.random() < 0.5 ? [0.3, 0.72, 1] : [0.75, 0.95, 1] });
        else if (pick < 0.6) fx.spawn({ kind: 3, x: from.x, y: from.y, z: from.z, vx: vx * 0.95, vy: vy * 0.95, vz: vz * 0.95, life, size: [0.05, 0.11], colour: [0.85, 0.97, 1], drag: 0.1 });
        else if (pick < 0.8) { if (!frostCap) fx.spawn({ kind: 6, x: from.x, y: from.y, z: from.z, vx, vy, vz, life, size: [0.12, 0.75], colour: [0.25, 0.65, 1], alpha: 0.2 }); }
        else fx.spawn({ kind: 2, x: from.x, y: from.y, z: from.z, vx, vy, vz, life: Math.min(0.9, far / sp), size: [0.07, 0.8], colour: [0.42, 0.66, 1], alpha: 0.3, drag: 0.2 });
      }
      if (target) {
        const floor = (x, z) => Math.max(world.ground(x, z), world.water);
        world.mark(target.x, target.z, spread, 1, own * 1.3);
        if (!theirs) entities?.harm({ kind: 'cold', at: target, r: spread * 0.8, amount: 20 * own, from: MINE });
        if (fire.quench(target.x, target.z, spread * 0.9)) for (let i = 0; i < 3; i++) fx.spawn({ kind: 2, x: target.x + rnd(1.5), y: target.y + 0.4, z: target.z + rnd(1.5), vy: 2.2, life: 1.8, size: [0.6, 2.2], colour: [0.92, 0.95, 1], alpha: 0.4, wind: 0.5 });
        // cold rolling outward over the ground from where it lands: mist that keeps low, and lines of it
        const n2 = 46 * own;
        for (let q = Math.floor(n2) + (Math.random() < n2 % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, r = spread * 0.2 * Math.random(), x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r, sp = 2.4 + 3 * Math.random();
          fx.spawn({ kind: 2, x, y: floor(x, z) + 0.2, z, vx: Math.cos(a) * sp, vy: 0.15, vz: Math.sin(a) * sp, life: 0.8 + 0.6 * Math.random(), size: [0.25, 1.0], colour: [0.48, 0.7, 1], alpha: frostCap ? 0.08 : 0.2, drag: 0.9 });
        }
        const n3 = 34 * own;
        for (let q = Math.floor(n3) + (Math.random() < n3 % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, r = spread * 0.12, x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r, sp = 6 + 3 * Math.random();
          fx.spawn({ kind: 5, x, y: floor(x, z) + 0.14, z, vx: Math.cos(a) * sp, vy: 0, vz: Math.sin(a) * sp, life: Math.min(1.1, (spread * 0.9) / sp), size: [0.012, 0.012], colour: [0.35, 0.78, 1], alpha: 0.8, rot: 14 + 12 * Math.random() });
        }
        // and crystals glinting where the frost has just reached
        const n4 = 40 * own;
        for (let q = Math.floor(n4) + (Math.random() < n4 % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, r = spread * (0.75 + 0.25 * Math.random()), x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r; fx.spawn({ kind: 3, x, y: floor(x, z) + 0.1 + 0.4 * Math.random(), z, vy: 0.5, life: 0.6, size: [0.07, 0.02], colour: [0.8, 0.95, 1] }); }
        for (let t = 1; t < world.trees.length; t++) { const tree = world.trees[t]; if (tree === onTree || Math.hypot(tree.x - target.x, tree.z - target.z) < spread * 0.7) { tree.frost = Math.min(1, tree.frost + own * (tree === onTree ? 0.7 : 0.35)); if (tree.frost > 0.4) tree.burning = 0; world.treeChanged(tree); } }
      }
    } else {
      // Growth: a stream of green and gold light arcs from the staff to the place, with leaves and petals borne
      // on it. Where it lands light wells up out of the ground, leaves wind upward round it, and the meadow
      // comes back, and more than back, in a ring that widens for as long as it is poured.
      if (target) {
        const far = tmp.copy(target).sub(from).length(), G = 7, n = 150 * own;
        const PETALS = [[1, 0.55, 0.75], [1, 0.97, 0.9], [1, 0.85, 0.3], [0.35, 0.72, 0.16], [0.5, 0.82, 0.2]];
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
          // (lobbed, so that it arcs over and comes down on the place)
          const sp = 13 + 4 * Math.random(), T = far / sp, pick = Math.random(), c = Math.random() < 0.35 ? [1, 0.88, 0.4] : [0.45, 1, 0.3];
          const o = { x: from.x, y: from.y, z: from.z, vx: (target.x - from.x) / T + rnd(0.7), vy: (target.y - from.y) / T + 0.5 * G * T + rnd(0.7), vz: (target.z - from.z) / T + rnd(0.7), life: T, grav: -G };
          if (pick < 0.34) fx.spawn({ ...o, kind: 1, size: [0.03, 0.06], colour: c });
          else if (pick < 0.58) fx.spawn({ ...o, kind: 3, size: [0.05, 0.1], colour: c });
          else if (pick < 0.78) fx.spawn({ ...o, kind: 6, size: [0.1, 0.6], colour: [0.35, 0.9, 0.25], alpha: 0.16 });
          else fx.spawn({ ...o, kind: 4, size: [0.012, 0.085], colour: PETALS[Math.floor(Math.random() * PETALS.length)], rot: Math.random() * 6.283, spin: rnd(9) });
        }
        const n2 = 150 * own;
        for (let q = Math.floor(n2) + (Math.random() < n2 % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, r = spread * Math.sqrt(Math.random()), x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r, y = world.ground(x, z), pick = Math.random();
          const c = Math.random() < 0.4 ? [1, 0.9, 0.45] : [0.5, 1, 0.35];
          // light welling up in motes and in wavering threads; leaves and petals winding upward round the place;
          // lines of it running out along the ground; and a glow over all
          if (pick < 0.3) fx.spawn({ kind: 3, x, y: y + 0.1, z, vx: rnd(0.2), vy: 0.8 + 1.8 * Math.random(), vz: rnd(0.2), life: 1 + Math.random(), size: [0.13, 0.04], colour: c });
          else if (pick < 0.5) fx.spawn({ kind: 5, x, y: y + 0.3, z, vx: rnd(0.3), vy: 2.2 + 1.5 * Math.random(), vz: rnd(0.3), life: 0.9 + 0.6 * Math.random(), size: [0.02, 0.02], colour: c, alpha: 0.7, rot: 22 + 16 * Math.random() });
          else if (pick < 0.78) fx.spawn({ kind: 4, x, y: y + 0.2, z, vx: -Math.sin(a) * 2.4 + rnd(0.4), vy: 0.9 + 1.8 * Math.random(), vz: Math.cos(a) * 2.4 + rnd(0.4), life: 1.4 + Math.random(), size: [0.1, 0.15], colour: PETALS[Math.floor(Math.random() * PETALS.length)], grav: -0.6, drag: 0.5, rot: Math.random() * 6.283, spin: rnd(8) });
          else if (pick < 0.9) { const sp = 4 + 2.5 * Math.random(), r0 = spread * 0.12; fx.spawn({ kind: 5, x: target.x + Math.cos(a) * r0, y: world.ground(target.x + Math.cos(a) * r0, target.z + Math.sin(a) * r0) + 0.16, z: target.z + Math.sin(a) * r0, vx: Math.cos(a) * sp, vy: 0, vz: Math.sin(a) * sp, life: Math.min(1.2, (spread * 0.9) / sp), size: [0.02, 0.02], colour: c, alpha: 0.8, rot: 12 + 10 * Math.random() }); }
          else fx.spawn({ kind: 6, x, y: y + 0.6, z, life: 1 + 0.6 * Math.random(), size: [1.0, 2.4], colour: [0.6, 1, 0.3], alpha: 0.09 });
        }
        // where it has just reached, the flowers come out: a puff of petals and a wink of light at the edge of it
        const n3 = 22 * own;
        for (let q = Math.floor(n3) + (Math.random() < n3 % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, r = spread * (0.8 + 0.2 * Math.random()), x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r, y = world.ground(x, z), petal = PETALS[Math.floor(Math.random() * 3)];
          fx.spawn({ kind: 3, x, y: y + 0.35, z, life: 0.4, size: [0.3, 0.08], colour: [1, 0.95, 0.6] });
          for (let k = 0; k < 6; k++) fx.spawn({ kind: 4, x, y: y + 0.35, z, vx: rnd(1.3), vy: 1.4 + 1.6 * Math.random(), vz: rnd(1.3), life: 0.9 + 0.6 * Math.random(), size: [0.07, 0.1], colour: petal, grav: -4, drag: 0.6, rot: Math.random() * 6.283, spin: rnd(10) });
        }
        melt(target.x, target.z, spread * 0.9 * Math.min(1, hold));
        fire.regrow(target.x, target.z, spread, own * 0.9);
        world.mark(target.x, target.z, spread, 3, own * 0.7);
        for (let t = 1; t < world.trees.length; t++) { const tree = world.trees[t]; if (tree === onTree || Math.hypot(tree.x - target.x, tree.z - target.z) < spread * 0.8) { if (tree.burning <= 0) tree.burnt = Math.max(0, tree.burnt - own * 0.3); tree.frost = Math.max(0, tree.frost - own * 0.6); world.treeChanged(tree); } }
      }
    }
    return spread;
  }
  /** Fire or Wind gathered at the staff's head while the button is held, so far (0 to 1), for `own` s. */
  function charging(key, at, charge, own) {
    if (key === 'fire') {
      const n = (24 + 50 * charge) * own;
      for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 0, x: at.x + rnd(0.05), y: at.y - 0.03, z: at.z + rnd(0.05), vx: rnd(0.12), vy: 0.2 + 0.3 * Math.random(), vz: rnd(0.12), life: 0.2 + 0.18 * Math.random(), size: [0.022 + 0.04 * charge, 0.04 + 0.055 * charge], colour: [1, 1, 1], alpha: 0.9 });
    } else {
      const n = 40 * own * (0.4 + charge);
      for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, r = 0.05 + 0.05 * Math.random(); fx.spawn({ kind: 5, x: at.x + Math.cos(a) * r, y: at.y + rnd(0.05), z: at.z + Math.sin(a) * r, vx: -Math.sin(a) * 0.5, vy: rnd(0.1), vz: Math.cos(a) * 0.5, life: 0.3, size: [0.004, 0.004], colour: [0.9, 1, 0.95], alpha: 0.5 }); }
    }
  }

  // ---- the friend's, in the meadow two share (sandbox-far.js; src/far/fire.js, wind.js, pour.js) ----
  // Their bolts, gusts and pours, played here as theirs were, from where they were, and drawn as this page's own are;
  // but they strike only what is the meadow's, and harm nothing: what they do to whoever is here is judged on the
  // friend's page. Each frame after this page's own (whose light, seal and grass they take only when it is not using them).
  const farBolts = [], farGusts = [], farThrown = [], FROST = new THREE.Color(ALL_SPELLS.find((s) => s.key === 'frost').colour);
  const farPoured = { kind: 'frost', power: 0, seal: 0, spread: 0, from: V(0, 0, 0), to: V(0, 0, 0), way: V(0, 0, 0) };
  let lampTaken = false, gustLaid = false;
  const far = {
    /** Theirs in the air, and blowing (for the checks). */
    get bolts() { return farBolts; }, get gusts() { return farGusts; },
    /** A bolt of theirs, thrown from p at v, so big (0 to 1): seen leaving `from` (their staff's head as they are seen here), and drawn onto its way. */
    bolt(p, v, big, from = null) {
      const b = { p: p.clone(), v: v.clone(), life: 0, big, own: time?.stopped ? 0 : 9, off: from ? from.clone().sub(p) : null };
      if (b.off) b.p.add(b.off);
      farBolts.push(b);
      heard?.('fireThrow', { charge: big });
      fireFrom(b.p, tmp.copy(v).normalize());
      return b;
    },
    /** It burst at `at` on their page: so it does here, there, if it has not already. */
    land(b, at) { const i = farBolts.indexOf(b); if (i < 0) return; farBolts.splice(i, 1); b.p.copy(at); burst(b.p, b.big, b.v, true); b.burst = true; },
    /** It was struck out of its way there: from p, at v. */
    turn(b, p, v) { if (!farBolts.includes(b)) return; b.p.copy(p); b.v.copy(v); b.off = null; },
    /** It was unmade there (the world put back, time wound back): it is gone, unburst. */
    drop(b) { const i = farBolts.indexOf(b); if (i >= 0) farBolts.splice(i, 1); },
    /** A gust of theirs, from (x, z) the way (dx, dz), so wide, lasting so long: seen leaving `from`. */
    gust(x, z, dx, dz, wide, life, from = null) {
      const g = { x, z, dx, dz, t: 0, life, wide, speed: 22, hit: new Set(), own: time?.stopped ? 0 : 9 };
      farGusts.push(g);
      heard?.('windThrow', { charge: (wide - 4.5) / 4.5 });
      if (from) windFrom(from, tmp.set(dx, 0, dz));
      return g;
    },
    /** Fire or Wind gathered at their staff's head `at`, so far (0 to 1), this frame. */
    charge(key, at, charge, dt, realDt) { charging(key, at, charge, time?.stopped ? realDt : dt); },
    /**
     * What they pour, each frame while it is poured and as it fades: `key` (null: nothing now), from their staff's
     * head to `to`, landing there if `lands`, poured for `hold` s; drawn with `beam`, a stream of their own. False once nothing of it is left.
     */
    pour(key, from, to, lands, hold, dt, realDt, beam) {
      const P = farPoured, own = time?.stopped ? realDt : dt;
      if (key) {
        P.kind = key; P.from.copy(from); P.to.copy(to);
        const len = P.way.copy(to).sub(from).length();
        P.way.multiplyScalar(1 / Math.max(1e-3, len));
        P.spread = pour(key, P.from, P.way, len, P.to, lands ? P.to : null, hold, own, null, true);
        if (lands && !lampTaken) { lamp(0, to.x, to.y + 1, to.z, 9, key === 'growth' ? [0.8, 1, 0.42] : [FROST.r, FROST.g, FROST.b], key === 'growth' ? 0.6 : 0.9); U.uLampOn.value = 1; }
      }
      P.seal += ((key && lands ? 1 : 0) - P.seal) * Math.min(1, own * (key && lands ? 8 : 5));
      if (P.seal > 0.004 && sealPower < 0.02) {
        U.uSeal.value.set(P.to.x, P.to.z, P.spread, P.seal); U.uSealSides.value = P.kind === 'frost' ? 6 : 5;
        if (P.kind === 'growth') U.uSealCol.value.set(0.85, 1.35, 0.4); else U.uSealCol.value.set(FROST.r * 2.4, FROST.g * 2.4, FROST.b * 2.4);
      }
      P.power += ((key ? 1 : 0) - P.power) * Math.min(1, own * (key ? 10 : 7));
      if (P.kind === 'frost') beam?.set(P.from, P.to, 0, 0.02, 0.5, [0.16, 0.5, 1], [0.75, 0.95, 1], P.power * 1.3);
      else beam?.set(P.from, P.to, (7 * (P.from.distanceTo(P.to) / 15) ** 2) / 8, 0.02, 0.36, [0.25, 0.85, 0.15], [1, 0.9, 0.4], P.power * 1.1);
      return Boolean(key) || P.power > 0.005 || P.seal > 0.004;
    },
    /** Their bolts, each frame while any is in the air: `dt` the world's, `realDt` the clock's. */
    fly(dt, realDt) {
      const still = Boolean(time?.stopped);
      let carried = null;
      for (let i = farBolts.length - 1; i >= 0; i--) {
        const b = farBolts[i];
        let bd = dt;
        if (still && b.own < 9) { bd = realDt * grace(b.own); b.own += realDt; }
        // (seen leaving their staff where it is seen here, and brought onto the way theirs went, as it goes)
        if (b.off) { const k = 1 - Math.exp(-Math.max(bd, realDt * 0.5) * 9); b.p.addScaledVector(b.off, -k); b.off.multiplyScalar(1 - k); if (b.off.lengthSq() < 1e-4) b.off = null; }
        if (fly(b, bd, still, true)) { farBolts.splice(i, 1); carried = null; } else carried = b;
      }
      if (carried && !lampTaken) { lamp(0, carried.p.x, carried.p.y, carried.p.z, 5 + 5 * carried.big, [1.2, 0.5, 0.13], Math.min(1, carried.life * 2.5)); U.uLampOn.value = 1; }
    },
    /** Their gusts, each frame while any is blowing. */
    blow(dt, realDt) {
      const still = Boolean(time?.stopped);
      let blowing = null;
      for (let i = farGusts.length - 1; i >= 0; i--) {
        const g = farGusts[i];
        let gd = dt;
        if (still && g.own < 9) { gd = realDt * grace(g.own); g.own += realDt; }
        const fade = blowGust(g, gd, true);
        if (fade < 0) { farGusts.splice(i, 1); continue; }
        blowing = { g, fade };
        if (g.t >= g.life) farGusts.splice(i, 1);
      }
      if (blowing && !gustLaid) { U.uGust.value.set(blowing.g.x, blowing.g.z, blowing.g.wide * 1.4, 1.9 * blowing.fade); U.uGustDir.value.set(blowing.g.dx, blowing.g.dz); U.uGustTail.value = Math.min(blowing.g.t * blowing.g.speed, 16); }
    },
    /** This page's own bolts as they were thrown (`p0`, `v0`), since this was last emptied: even one that burst as it left. (Kept to 32.) */
    get thrown() { return farThrown; },
    /** Nothing of theirs is left (they are gone). */
    clear() { farBolts.length = 0; farGusts.length = 0; farPoured.power = farPoured.seal = 0; },
  };

  const api = {
    get selected() { return selected; }, select, step,
    /** (ui/hand) How long until the staff will cast again, s: the hand's ink ring closes as it runs out. */
    get wait() { return cooldown; },
    /** The spells carried, by key. */
    get bar() { return bar; },
    /** Puts a spell on a key. One already carried changes places with what was there. If what was in hand is carried no longer, the new one is in hand. */
    carry(slot, i) {
      if (!(slot >= 0 && slot < bar.length && i >= 0 && i < SPELLS.length) || bar[slot] === i) return;
      const from = bar.indexOf(i);
      if (from >= 0) bar[from] = bar[slot];
      bar[slot] = i;
      onBar?.(bar);
      if (!bar.includes(selected)) select(i);
    },
    /** What has been thrown and is in the air yet, for whoever sees it coming (to be looked at, and not changed but by `turnAside`). */
    get bolts() { return bolts; }, get gusts() { return gusts; },
    /** Something has struck a bolt out of its way: it goes off that way, and bursts where it comes down. */
    turnAside(b, way) { const i = bolts.indexOf(b); if (i < 0) return false; b.v.copy(way); b.life = Math.max(b.life, 3.2); return true; },
    /** The circle on the ground as this page's own spell has it: { x, z, r, power, sides, written, col }. */
    get seal() { return sealSeen; },
    /** The friend's circle on the ground (as `seal`), this frame: drawn where this page's own is not. */
    set farSeal(s) { if (sealPower >= 0.02) return; U.uSeal.value.set(s.x, s.z, s.r, s.power); U.uSealSides.value = s.sides; U.uSealWritten.value = s.written; U.uSealCol.value.copy(s.col); },
    get cast() { return cast; }, set hear(fn) { heard = fn; }, set onCast(fn) { onCast = fn; },
    /** Whether the cast button is down; and who is told of a spell let go too soon, that came to nothing (its key). */
    get down() { return down; }, set onFizzle(fn) { onFizzle = fn; },
    /** Hyperion, once he has been sent for (sun.js); and whether sending for him failed (his spell says so, and the seal goes out). */
    set suns(v) { suns = v; }, set sunsFailed(v) { sunFailed = Boolean(v); if (sunFailed && sunOwed) { sunOwed = false; sunBroke = false; sunHeld = 0; onFizzle?.('hyperion', 'failed'); } },
    /** (for the checks and the hand) how far the seal is broken (0 to 1), and whether he is owed. */
    get sunSeal() { return Math.min(1, sunHeld / SUN_SEAL); }, get sunOwed() { return sunOwed; },
    /** Erebus, once he has been sent for (erebus-meadow.js); and whether sending for him failed. As Hyperion's, above. */
    set nights(v) { nights = v; }, set nightsFailed(v) { if (v && night.owed) { night.owed = false; night.broke = false; night.held = 0; onFizzle?.('erebus', 'failed'); } },
    get nightSeal() { return Math.min(1, night.held / NIGHT_SEAL); }, get nightOwed() { return night.owed; },
    set foeBody(v) { foeBody = v; },
    set extraLight(v) { extraLight = v; },
    set glow(v) { glow = v; }, set chains(v) { chainsTake = v; },
    /** Something is being gathered or drawn (Erebus reaps whoever stands gathering: night-boss.js). */
    get gathering() { return (down && hold > 0) || channel || constellation?.phase === 'draw' || constellation?.phase === 'great' || Boolean(cleave?.locked) || Boolean(earth?.drawing); },
    get casting() { return down && (hold > 0 || channel || noon || wrath || stare || constellation?.phase === 'draw' || ['draw', 'aim'].includes(cleave?.phase) || shrine?.phase === 'choose'); },
    get charge() { return Math.max(blast.charge, zenith?.heat ?? 0, nadir?.heat ?? 0, smite?.charge ?? 0, cleave?.charge ?? 0, constellation?.charge ?? 0, shrine?.charge ?? 0); },
    waitOf(k) {
      const spellWait = SPELLS[selected]?.key === k ? cooldown : waits.get(k) ?? 0;
      return Math.max(interrupted, spellWait, cd[k] ?? 0, k === 'vermilion' ? vermilion?.wait ?? 0 : 0);
    },
    set alternate(v) { alt = v; },
    /**
     * A heavy blow breaks their concentration: whatever is being gathered or said in hand comes to nothing (as putting it
     * down does), and it cannot be begun again for a moment. What has been let go goes on. (king.js: he interrupts.)
     */
    interrupt() {
      if (BOSS) { this.cancelHold(); interrupted = 0.6; return; }
      if (channel) { channel = false; blast.cancel(); }
      cleave?.cancel(); purple?.cancel(); rose?.cancel(); if (atomic?.phase === 'gather') atomic.cancel(); if (domain?.phase === 'sign') domain.letBe(); shrine?.cancel();
      hold = 0; cooldown = Math.max(cooldown, 0.45);
    },
    press() { if (!gate || gate(SPELLS[selected]?.key)) down = true; }, release() { down = false; },
    /** Cast by a hand held up to a camera (hands.js): no mouse button, number key or wheel; the Explosion gathered whole waits for the hand to open. */
    set byHand(v) { byHand = Boolean(v); if (!byHand) aimed = null; }, get byHand() { return byHand; },
    /** Spells go this way, not the way the eye looks (the hand aims them: hands.js); nothing gives the eye its say back. */
    aimAt(v) { aimed = v ? (aimed ?? new THREE.Vector3()).copy(v) : null; },
    /** What was being gathered comes to nothing, the button is as good as let go, and nothing is begun for so long (s). */
    broken(wait = 0) { down = false; putDown(); cooldown = Math.max(cooldown, wait); },
    /** The game is paused, or the book of spells opened: the button is let go, and what was being gathered comes to nothing (not thrown). */
    cancelHold() { down = false; gripped = false; time?.letBe(); putDown(); },
    get busy() { return bolts.length + gusts.length; },
    /** How many things have been thrown; whether Nova Within waits for time to move. */
    get threw() { return threw; }, get primed() { return primed; },
    /** How many times each spell has been let go, by its key (only those counted there: see `loose`). */
    get loosed() { return looses; },
    /** A discovered page is added to the live book and selection list without reloading the meadow. */
    unlock(key) {
      const page = ALL_SPELLS.find((s) => s.key === key && s.secret);
      if (!page || unlocked.has(key)) return false;
      SPELLS.push(page); cols.push(new THREE.Color(page.colour)); unlocked.add(key); return true;
    },
    /** Whatever is being cast or is in the air comes to nothing (the world is being put back). */
    // (the explosion, the singularity and the tornado end there and then: let go as a cast is, one would still land, or
    // shut and throw out what it held, on the meadow just put back)
    reset() {
      rose?.lift(); // (the garden's light off first: what is put back is the meadow's own)
      moon = noon = wrath = stare = spotting = redWas = gazeDown = alt = altWas = star = false;
      dove = gripped = spent = false;
      for (const k of Object.keys(cd)) cd[k] = 0;
      wardWas = constellationWas = 'idle';
      for (const spell of [gather, lodestar, zenith, nadir, doom, gaze, smite, constellation, earth, vermilion, ward]) spell?.clear();
      bolts.length = 0; gusts.length = 0; channel = false; tether = false; leash = false; windOwed = windHeld = 0; blast.clear(); hole.clear(); twister.clear(); cleave?.clear(); giant?.clear(); purple?.clear(); rose?.clear(); atomic?.clear(); mahoraga?.clear(); clash?.clear(); web?.clear(); domain?.clear(); shrine?.clear(); kings?.clear(); suns?.clear(); sunHeld = 0; sunBroke = sunOwed = sunRefused = false; nights?.clear(); night.held = 0; night.broke = night.owed = night.refused = false; primed = false; down = false; hold = 0; cooldown = 0.4; flash.power = 0; shock.power = 0; },
    /** How bright the last burst still is to the eye, 0 to 1. */
    get glare() { return flash.power * flash.power * Math.max(0, 1 - Math.hypot(flash.x - camera.position.x, flash.z - camera.position.z) / 50); },
    blast, hole, twister, cleave, giant, purple, atomic, shrine, rose, far, zenith,
    update(dt, realDt = dt) {
      // (in stopped time whoever stopped it goes on in their own: what they gather, pour and wait for goes by it)
      const still = Boolean(time?.stopped), own = still ? realDt : dt;
      if (BOSS) {
        for (const [key, left] of waits) if (key !== SPELLS[selected].key) waits.set(key, Math.max(0, left - realDt));
        interrupted = Math.max(0, interrupted - realDt);
        if (interrupted > 0) down = false;
      }
      if (still && down && SPELLS[selected].key !== 'time') time.settle();
      const spell = SPELLS[selected], baseKey = spell.mechanic ?? spell.key, col = spell.mechanic ? cols[selected] : baseKey === 'purple' && purple ? PURPLE_TINTS[purple.tint] : cols[selected];
      const gatheringWas = spell.fizzle && gathering(baseKey);
      camera.getWorldDirection(dir);
      if (aimed) dir.copy(aimed);
      staff.tip(camera, tip);
      // (where the line they aim along begins: the eye. But Zeus's Spear has the eye stand far back behind them (main.js
      // SPEAR_BACK), and what stands on that line behind them, a tree or a wall, is not what they aim at; nor is its
      // reach to be shortened by it: its line begins where it passes their head)
      const from = aimFrom.copy(camera.position);
      if (baseKey === 'smite') { const ahead = headAt.copy(walker.feet).setY(walker.feet.y + 1.66).sub(camera.position).dot(dir); if (ahead > 0.5) from.addScaledVector(dir, ahead - 0.5); }
      const hit = world.aim(from, dir, 70), reach = baseKey === 'frost' ? 17 : 34;
      // (a block of the ruin may stand nearer than the ground or a tree)
      const block = ruin ? ruin.ray(from, dir, hit.dist) : null;
      if (block !== null) { hit.point.copy(from).addScaledVector(dir, block); hit.dist = block; hit.ground = hit.water = hit.none = false; hit.tree = null; }
      // (and so may whatever is against them: what is aimed at it lands on it)
      const body = entities ? entities.ray(from, dir, hit.dist, MINE) : null;
      if (body !== null) { hit.point.copy(from).addScaledVector(dir, body); hit.dist = body; hit.ground = hit.water = hit.none = false; hit.tree = null; }
      // (nor is anything aimed at past the wall of the domain, from in it)
      { const wall = domain?.reach(from, dir); if (wall != null && wall - 1.2 < hit.dist) { hit.dist = Math.max(0.5, wall - 1.2); hit.point.copy(from).addScaledVector(dir, hit.dist); hit.ground = hit.water = false; hit.tree = null; hit.none = false; } }
      // (while whoever plays has no say, nothing they press is cast: but the summoning's own words go on being said)
      // (and their own time stop can always be let go: held by him or not, The World pressed again lets time move)
      if (mahoraga?.locked && !(baseKey === 'mahoraga' && mahoraga.phase === 'ritual') && !(baseKey === 'time' && time?.stopped)) down = false;
      // (while the garden has them there is nothing else in their hands; and felled or seized with the palm still up, it comes to nothing)
      if (rose?.taken) { down = down && baseKey === 'rose'; alt = false; }
      if (mahoraga?.locked && baseKey === 'rose') rose?.cancel();
      cooldown = Math.max(0, cooldown - own);
      // (Boss Mode's limits, asked again while the button is held, quietly: a spell switched to under a held button is
      // not cast that way either. What is already under way is never stopped by it: `gate` lets an active spell be)
      if (down && gate && !gate(spell.key, true)) down = false;
      wizFrame.eye.copy(walker.feet).y += 1.66;
      for (const k of Object.keys(cd)) cd[k] = Math.max(0, cd[k] - own);
      let power = 1, circle = 0, seal = 0, target = null;
      if (down && cooldown <= 0) hold += own;
      const charge = Math.min(1, Math.max(0, (hold - 0.25) / 1.1));
      // (Hyperion owed, the seal broken: he comes as soon as he is here, whatever is in hand since; and the second sun
      // over the place he will come down, as the seal is held, sun.js `seal`)
      if (sunOwed && suns?.ready && suns.phase === 'idle' && suns.call(walker.feet, walker.yaw)) { sunOwed = false; sunBroke = false; sunHeld = 0; sunRefused = down; }
      suns?.seal?.(sunOwed ? 1 : Math.min(1, sunHeld / SUN_SEAL), walker.feet, walker.yaw);
      if (baseKey !== 'hyperion') sunDown = down;
      if (night.owed && nights?.ready && nights.phase !== 'fight' && !nights.puppeted && nights.call(walker.feet, walker.yaw)) { night.owed = false; night.broke = false; night.held = 0; night.refused = down; }
      nights?.seal?.(night.owed ? 1 : Math.min(1, night.held / NIGHT_SEAL));
      if (baseKey !== 'erebus') night.down = down;

      // (Hyperion's minute's rest on The World and the dome of cuts is Boss Mode's, as every boss's limits are:
      // BOSS_TUNING.limits.hyperion, boss-mode.js)
      if (baseKey === 'time') {
        // Time: pressed it stops, held it is wound back, pressed again it is let go (time.js)
        const wasTime = time?.phase;
        time?.hold(down && (!BOSS || cooldown <= 0), realDt, walker.feet, tip);
        if (wasTime !== 'still' && time?.phase === 'still') onCast?.({ spell: 'time', at: p3(walker.feet) });
        // (a bolt or a gust that was on its way when time was wound back is unmade)
        if (time?.phase === 'back') { bolts.length = 0; gusts.length = 0; if (purple?.phase === 'fly' || purple?.phase === 'fade') purple.clear(); if (atomic?.phase === 'boom' || primed) { primed = false; atomic.clear(); } shrine?.clear(); rose?.clear(); if (nadir && nadir.phase !== 'idle') { dove = false; nadir.clear(); } }
        hold = 0;
        // (the seal another spell left on the ground would stand there for as long as time did: it goes out)
        if (time && time.phase !== 'idle') { power = 1.3 + 0.5 * time.back; circle = time.back > 0 ? 1 : 0; sealPower = Math.max(0, sealPower - realDt * 2.5); }
      } else if (baseKey === 'tornado') {
        if (down && (cooldown <= 0 || windOwed > 0) && (leash || windOwed > 0 || !twister.busy)) {
          // where the staff points on the ground: it is called down there, and afterwards led toward there
          flat.set(dir.x, 0, dir.z).normalize();
          // (looking up at it, at the sky, leaves it where it is)
          const p = leash && hit.none ? tmp.copy(twister.base) : hit.none || hit.tree ? tmp.copy(camera.position).addScaledVector(flat, hit.tree ? hit.dist : 40) : tmp.copy(hit.point);
          if (!leash && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 16) { p.x = camera.position.x + flat.x * 16; p.z = camera.position.z + flat.z * 16; }
          p.y = Math.max(world.ground(p.x, p.z), world.water);
          if (!leash) { leash = true; if (windOwed > 0) windOwed = 0; else { twister.begin(p); windHeld = 0; onCast?.({ spell: 'tornado', at: p3(p) }); } }
          if (still) windHeld += realDt;
          if (still && loosed.twister > 8) loosed.twister = 0;
          if (twister.steer(p, dt)) { twister.release(); leash = false; cooldown = 2.5; }
        } else if (leash) { leaveWind(); cooldown = 2.5; }
        // (its circle is on the ground from the first instant, and is gone once it has struck)
        if (leash) { power = 1.2 + 0.15 * Math.sin(U.uNow.value * 12); circle = 0.25; target = twister.base; seal = twister.mark; U.uSeal.value.z = 8; }
        hold = 0;
      } else if (baseKey === 'cleave' && cleave) {
        // The Cleave: held, the staff draws its line across the view; let go, everything it crossed is cut (cleave.js)
        const was = cleave.phase;
        cleave.hold(down && (cooldown <= 0 || cleave.phase !== 'idle'), camera.position, dir);
        if (cleave.phase === 'aim') { power = 1.1; circle = 0.25; }
        else if (cleave.phase === 'draw') {
          power = 1.1 + 0.8 * cleave.charge; circle = 0.3 + 0.7 * cleave.charge;
          // (light gathers at the staff's head as it draws, and is drawn out along the way it is swept)
          const n = 30 * realDt;
          for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 3, x: tip.x + rnd(0.04), y: tip.y + rnd(0.04), z: tip.z + rnd(0.04), vx: rnd(0.3), vy: rnd(0.3), vz: rnd(0.3), life: 0.25 + 0.2 * Math.random(), size: [0.06, 0.02], colour: [1, 0.95, 0.8] });
        } else if (cleave.phase === 'strike') { power = 1.6; circle = 1; }
        if (was === 'draw' && cleave.phase === 'strike') { kick = 1.5; cooldown = 0.9; onCast?.({ spell: 'cleave', p: p3(camera.position), d: p3(dir), reach: 24 }); }
        hold = 0;
      } else if (baseKey === 'purple' && purple) {
        // Void Lance: held, Draw and Spurn are made and brought together; let go once they are one, it is thrown (purple.js)
        purple.hold(down && (cooldown <= 0 || purple.phase === 'form'), dt, realDt, camera.position, dir, tip);
        if (purple.phase === 'form') { const c = purple.charge; power = 1.3 + 1.2 * c + 0.8 * purple.chanted; circle = 0.3 + 0.7 * c; }
        if (purple.kick > 0.9) { if (kick < 1.7) { threw++; if (still) loosed.purple = 0; onCast?.({ spell: 'purple', p: p3(tip), d: p3(dir) }); } kick = 1.8; cooldown = 1.2; }
        if (purple.phase === 'fly') { power = 2.2; circle = 1; }
        hold = 0;
      } else if (baseKey === 'atomic' && atomic) {
        // Nova Within: held, the magic is drawn into them; let go once it is full, everything round them is dust (atomic.js)
        // (full, and let go of in stopped time: it waits)
        const wasAtomic = atomic.phase;
        atomic.hold((down && (cooldown <= 0 || atomic.phase === 'gather')) || primed || (still && atomic.phase === 'gather' && atomic.charge >= 1), own, primed || (still && !down) ? 0 : realDt, walker.feet, camera.position, dir, tip);
        if (atomic.phase === 'gather') { power = 1.4 + 1.6 * atomic.charge + 0.8 * atomic.range; circle = 0.35 + 0.65 * atomic.charge; }
        if (still && atomic.phase === 'gather' && !down && atomic.charge >= 1) primed = true;
        if (atomic.seal.power > 0.01) { target = atomic.seal.at; seal = atomic.seal.power; U.uSeal.value.z = atomic.seal.r; }
        if (atomic.phase === 'boom') { if (wasAtomic !== 'boom') onCast?.({ spell: 'atomic', at: p3(atomic.centre ?? walker.feet) }); power = 2.8; circle = 1; cooldown = 1; }
        hold = 0;
      } else if (baseKey === 'rose' && rose) {
        // Release Recollection: held and let go once for the briars, and again while they stand for the garden (rose.js).
        // It is done on the ground: in the air they come down to it first. Nothing grows in stopped time, nor in a domain
        const barred = still || Boolean(domain?.busy) || Boolean(shrine?.busy) || Boolean(clash?.active), free = rose.phase === 'idle' || rose.phase === 'stand', high = free && walker.grounded && !walker.flying && walker.feet.y - Math.max(world.ground(walker.feet.x, walker.feet.z), world.water) > 0.8;
        if (down && !downWas && ((free && (barred || high)) || rose.phase === 'after' || rose.phase === 'wither')) onFizzle?.('rose', barred ? 'refuse' : high ? 'high' : 'resting');
        if (down && free && !barred && walker.flying) walker.fly(false);
        const begins = !barred && !high && !roseDown && walker.grounded && cooldown <= 0, was = rose.phase;
        rose.hold(down && (free ? begins : true), realDt, walker.feet, dir, hit.none ? null : hit.point);
        if (was !== rose.phase && (rose.phase === 'arm' || rose.phase === 'release')) { loose('rose'); onCast?.({ spell: 'rose', phase: rose.phase, at: p3(walker.feet) }); }
        // (a press that runs through Stage 2 or hits a refusal does not auto-recast; a fresh press after Stage 1 unlocks queues cleanly into Stage 2)
        roseDown = down && (roseDown || rose.phase === 'release' || barred);
        if (rose.phase === 'gather' || rose.phase === 'draw') power = 1.2 + 1.2 * rose.charge;
        hold = 0;
      } else if (baseKey === 'domain' && domain) {
        // Unlimited Void: pressed, the sign is made; let go of soon, it opens and falls; held through the words, it stays (domain.js)
        // (not while the Shrine is being called or falls: while it stands, the two push on one another, clash.js)
        const wasDomain = domain.phase;
        domain.hold(down && (cooldown <= 0 || domain.busy) && (domain.busy || !shrine?.busy || shrine.phase === 'rise' || shrine.phase === 'live'), realDt);
        if (wasDomain !== 'open' && domain.phase === 'open') onCast?.({ spell: 'domain', at: p3(walker.feet) });
        power = domain.busy ? 1.6 : 1; hold = 0;
      } else if (baseKey === 'shrine' && shrine) {
        // The Shrine (pmar's): held, it waits to be told which of its two; told, it rises where they stand (shrine.js)
        // (not while Unlimited Void is being made or falls: over it, standing, the two push; and a press pushes, clash.js)
        const wasShrine = shrine.phase;
        shrine.hold(down && cooldown <= 0 && (!domain?.busy || (domain.phase === 'open' && domain.full)), walker.feet, own);
        if (wasShrine !== 'rise' && shrine.phase === 'rise') onCast?.({ spell: 'shrine', at: p3(shrine.centre ?? walker.feet) });
        if (down && !shrineWas && clash?.active) clash.push('shrine');
        if (shrine.phase === 'choose') { power = 1.6 + 0.4 * Math.sin(U.uNow.value * 9); circle = 1; target = shrine.centre; seal = 1; U.uSeal.value.z = 2.6; }
        else if (shrine.phase === 'hush' || shrine.phase === 'rise' || shrine.phase === 'live' || shrine.phase === 'finale') { power = 2.4; circle = 1; target = shrine.centre; seal = shrine.phase === 'live' || shrine.phase === 'finale' ? 0.22 : 1; U.uSeal.value.z = Math.max(2.6, shrine.radius * shrine.spread); if (shrine.phase === 'rise') kick = Math.max(kick, 1.2); }
        hold = 0;
      } else if (baseKey === 'king' && kings) {
        // the Ashen King: held, the seal on the crown-shard is broken; let go once it is, and he comes (king.js)
        kings.hold(down && cooldown <= 0, realDt, walker.feet, walker.yaw);
        if (kings.phase === 'invite') { const c = kings.charge; power = 1.2 + 1.4 * c; circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.4 + 4 * c; }
        hold = 0;
      } else if (baseKey === 'hyperion') {
        // Hyperion: held, the seal on the fallen sun is broken (`SUN_SEAL` s); once it breaks he is owed, and comes as
        // soon as he is here (sun.js `call`: the fall, the rise). Pressed while he stands: refused, once a press
        const busy = Boolean(suns && suns.phase !== 'idle');
        const pressed = down && !sunDown;
        if (pressed && (busy || sunOwed)) { sunRefused = true; if (busy) onFizzle?.('hyperion', 'refuse'); }
        if (down && !sunRefused && !sunOwed && !busy && cooldown <= 0) {
          sunHeld += realDt;
          if (sunHeld >= SUN_SEAL) { sunBroke = true; sunOwed = true; }
          suns?.warm?.();
        } else if (!down && !sunOwed && sunHeld > 0) {
          // (let go before it broke: the second sun sinks back, and the hand says why)
          if (sunHeld > 0.25) onFizzle?.('hyperion');
          sunHeld = 0; cooldown = 0.4;
        }
        if (!down) sunRefused = false;
        sunDown = down;
        const c = sunOwed ? 1 : Math.min(1, sunHeld / SUN_SEAL);
        if (sunHeld > 0 || sunOwed) { power = 1.2 + 1.4 * c + (sunOwed ? 0.2 * Math.sin(U.uNow.value * 7) : 0); circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.4 + 4 * c; }
        hold = 0;
      } else if (baseKey === 'erebus') {
        // Erebus: as Hyperion's seal, above (erebus-meadow.js `call`: the day goes, and he comes after it). Pressed while
        // he is here (his, or a friend's drawn here): refused, once a press. His going, the day still coming back, is not
        const busy = Boolean(nights && (nights.phase === 'fight' || nights.puppeted));
        const pressed = down && !night.down;
        if (pressed && (busy || night.owed)) { night.refused = true; if (busy) onFizzle?.('erebus', 'refuse'); }
        if (down && !night.refused && !night.owed && !busy && cooldown <= 0) {
          night.held += realDt;
          if (night.held >= NIGHT_SEAL) { night.broke = true; night.owed = true; }
          nights?.warm?.();
        } else if (!down && !night.owed && night.held > 0) {
          if (night.held > 0.25) onFizzle?.('erebus');
          night.held = 0; cooldown = 0.4;
        }
        if (!down) night.refused = false;
        night.down = down;
        const c = night.owed ? 1 : Math.min(1, night.held / NIGHT_SEAL);
        if (night.held > 0 || night.owed) { power = 1.2 + 1.4 * c + (night.owed ? 0.2 * Math.sin(U.uNow.value * 5) : 0); circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.4 + 4 * c; }
        hold = 0;
      } else if (baseKey === 'mahoraga' && mahoraga) {
        // Mahoraga: held, the words are said; tamed and at their side, a press sends him where the staff points (mahoraga.js)
        mahoraga.hold(down && (cooldown <= 0 || mahoraga.phase === 'ritual' || mahoraga.phase === 'ally'), dt, realDt, walker.feet, walker.yaw, hit.none ? null : hit.point);
        if (mahoraga.phase === 'ritual') { const c = mahoraga.charge; power = 1.1 + 1.2 * c; circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.6 + 4 * c; }
        if (mahoraga.phase === 'ally' && down) { power = 1.6; circle = 0.6; if (!hit.none) { target = hit.point; seal = 0.8; U.uSeal.value.z = 4; } }
        hold = 0;
      } else if (baseKey === 'constellation' && constellation) {
        // Constellation: held, the look writes circles in the air before them; let go, each looses its shot. The other button: the great one (constellation.js)
        if (!inBoss && alt && !altWas && constellation.phase === 'idle' && cooldown <= 0 && cd.great <= 0 && constellation.great(wizFrame)) { kick = 0.6; cd.great = WAITS.great; onCast?.({ spell: 'constellation', p: p3(tip), d: p3(dir), great: 1 }); }
        constellation.hold(down && ((cooldown <= 0 && cd.constellation <= 0) || constellation.phase === 'draw'), own, wizFrame);
        if (constellation.phase === 'draw') { power = 1.4 + 0.9 * constellation.charge; circle = 0.5 + 0.5 * constellation.charge; }
        else if (constellation.phase === 'fire') { power = 2.4; circle = 1; kick = Math.max(kick, 0.5); if (constellationWas === 'draw') { cd.constellation = WAITS.constellation; loose('constellation'); onCast?.({ spell: 'constellation', p: p3(tip), d: p3(dir), great: 0 }); } }
        else if (constellation.phase === 'great') { power = 2 + 1.5 * constellation.charge; circle = 1; }
        else if (constellationWas === 'great') kick = 1.8;
        constellationWas = constellation.phase;
        hold = 0;
      } else if (baseKey === 'earth' && earth) {
        // Earth: held, seals written on the ground where the look falls; let go, a course of red stone out of each (earth.js)
        const wrote = earth.drawing;
        earth.hold(down && ((cooldown <= 0 && cd.earth <= 0) || earth.drawing), camera.position, dir);
        if (earth.drawing) { power = 1.3 + 0.9 * earth.charge; circle = 0.4 + 0.6 * earth.charge; } else if (wrote) { kick = 1; cd.earth = WAITS.earth; loose('earth'); onCast?.({ spell: 'earth', at: p3(hit.none ? walker.feet : hit.point) }); }
        hold = 0;
      } else if (baseKey === 'vermilion' && vermilion) {
        // Vermilion: one for each press, of either button; eleven, and then a short wait (vermilion.js)
        if (((down && !redWas) || (alt && !altWas && altGate('vermilion'))) && cooldown <= 0) {
          const foe = foeBody?.ray(camera.position, dir, hit.none ? 160 : hit.dist);
          const to = foe ? tmp.copy(foe.point) : hit.none ? tmp.copy(camera.position).addScaledVector(dir, 200) : tmp.copy(hit.point);
          if (vermilion.shoot(tip, to.sub(tip))) { kick = Math.max(kick, vermilion.left === 0 ? 1.1 : 0.6); if (vermilion.left === 0) loose('vermilion'); onCast?.({ spell: 'vermilion', p: p3(tip), d: p3(dir) }); }
        }
        power = 1.2 + 0.1 * vermilion.left; circle = 0.3;
        hold = 0;
      } else if (baseKey === 'ward' && ward) {
        // A ward: held, the look draws it in the air; let go, it is set, and stands (ward.js)
        ward.hold(down && ((cooldown <= 0 && cd.ward <= 0) || ward.phase === 'draw'), dt, wizFrame);
        if (ward.phase === 'draw') { power = 1.4 + 0.8 * ward.charge; circle = 0.5 + 0.5 * ward.charge; } else if (wardWas === 'draw') { kick = 0.8; cd.ward = WAITS.ward; loose('ward'); onCast?.({ spell: 'ward', at: p3(walker.feet) }); }
        wardWas = ward.phase;
        hold = 0;
      } else if (baseKey === 'smite' && smite) {
        // Smite: held, red lightning gathers on them; let go, it is thrown where they look, and the sky answers (smite.js)
        // (looked at, he is what it is thrown at: the place on him the eye's line meets, however high, and nearly-on-him counts at his edges)
        const him = foeBody?.ray(from, dir, hit.none ? 160 : hit.dist, 0.035 * foeBody.tall);
        const place = () => { if (him) return tmp.copy(him.point); const p = hit.none ? tmp.copy(from).addScaledVector(dir, 60) : tmp.copy(hit.point); { const dx = p.x - walker.feet.x, dz = p.z - walker.feet.z, far = Math.hypot(dx, dz); if (far > 45) { p.x = walker.feet.x + dx * 45 / far; p.z = walker.feet.z + dz * 45 / far; p.y = -1e9; } } p.y = hit.none || hit.ground || hit.water ? Math.max(world.ground(p.x, p.z), world.water) : Math.max(p.y, world.ground(p.x, p.z), world.water); return p; };
        // (what is built is marked where it is aimed at: on the ground the ground's own circle is the mark)
        const built = (at) => { if (!him && (block === null || at.y - world.ground(at.x, at.z) < 1.2)) smite.mark(null); else smite.mark(at, camera); };
        if (down && cooldown <= 0 && (wrath || smite.free)) {
          if (!wrath) { wrath = true; smite.begin(); }
          smite.hold(own, place());
        } else if (wrath) { wrath = false; smite.release(place(), tip, him ? foeBody.pin(him) : null); cooldown = 0.05; loose('smite'); }
        if (wrath) { power = 2; circle = 0.5; target = smite.centre; seal = smite.centre.y - world.ground(smite.centre.x, smite.centre.z) < 1.2 ? 0.7 : 0; U.uSeal.value.z = smite.reach; built(smite.centre, 3); }
        // (its mark lies where it would go, before it is called: so that it is aimed, and then thrown)
        else if (smite.free) { target = at3.copy(place()); seal = at3.y - world.ground(at3.x, at3.z) < 1.2 ? 0.7 : 0; U.uSeal.value.z = 3; built(at3, 3); }
        if (smite.kick > 0) kick = Math.max(kick, 1.7 * smite.kick);
        hold = 0;
      } else if (baseKey === 'gaze' && gaze) {
        // The Gaze, cast as the Cleave is. A press takes its mark out: the world all but stops (whoever is in the air
        // hangs there) and a mark lies on the ground where the staff points, to be carried anywhere. Pressed again and
        // held, the eyes open over the mark; while it is held, the look turned from there turns which way is down in it;
        // let go, they shut (gaze.js). Pressed and let go at once: one blow, and the mark stays out for another. The right button puts the mark away.
        flat.set(dir.x, 0, dir.z).normalize();
        const spot = () => {
          const foe = foeBody?.ray(camera.position, dir, hit.none ? 160 : hit.dist);
          const p = foe ? tmp.copy(foe.point) : hit.none ? tmp.copy(camera.position).addScaledVector(flat, 40) : tmp.copy(hit.point);
          // (never nearer than twelve metres: it is not a thing to stand in; and its middle is on the ground)
          if (Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 12) { p.x = camera.position.x + flat.x * 12; p.z = camera.position.z + flat.z * 12; }
          p.y = Math.max(world.ground(p.x, p.z), world.water);
          return p;
        };
        // (As Zenith is cast: pressed and held, and let go. While it is chosen its mark lies on the ground where the
        // staff points, the world going on about it; pressed, the eyes open over the mark at once; held, they stay
        // open and the weight comes on; let go, they shut. Pressed and let go at once: one blow.)
        if (stare) {
          gaze.aim(dir);
          if (down) { if (gaze.hold(own)) { gaze.release(); stare = false; cooldown = 1.6; kick = 1.4; loose('gaze'); } }
          else { stare = false; gaze.release(); kick = 1.4; cooldown = 0.7; loose('gaze'); }
        } else if (cooldown <= 0 && !gaze.busy) {
          spotting = true;
          gaze.mark(spot(), true);
          if (down && !gazeDown) { spotting = false; stare = true; gaze.mark(null); gaze.begin(spot(), camera.position, dir); }
        } else if (spotting) { spotting = false; gaze.mark(null); }
        gazeDown = down;
        // (the game's own circle is written on the ground at the foot of the ball; and, before it is cast, is its mark)
        if (stare) { power = 1.3 + 1.2 * gaze.strength + 0.15 * Math.sin(U.uNow.value * 14); circle = 0.3 + 0.7 * gaze.strength; target = gaze.ground; if (gaze.foot > 1) { seal = 0.75; U.uSeal.value.z = gaze.foot; } }
        else if (spotting) { power = 1.1; circle = 0.25; target = gaze.markAt; seal = 1; U.uSeal.value.z = gaze.foot; }
        hold = 0;
      } else if (baseKey === 'doom' && doom) {
        // Doom: pressed once. It is said, and after that it is not theirs to stop (doom.js)
        if (down && cooldown <= 0 && !doom.busy) doom.begin(walker);
        if (doom.busy) { const h = doom.heat; power = 0.45 + 1.0 * h + (doom.strength > 0 ? 0.35 * Math.sin(U.uNow.value * 19) : 0); circle = doom.raise; cooldown = 2.5; }
        // (the staff raised as it is said, and flicked as what is said is let go into the sky: doom.js `raise`, `kick`)
        if (doom.kick > 0) kick = Math.max(kick, doom.kick);
        hold = 0;
      } else if (baseKey === 'zenith' && zenith) {
        // Zenith: held, a sun grows over the staff and they are carried up with it; let go, it is thrown where they look (zenith.js)
        if (down && cooldown <= 0 && (noon || !zenith.busy)) {
          if (!noon) { noon = true; zenith.begin(walker); }
          if (zenith.hold(own)) { zenith.release(); noon = false; cooldown = 3; }
        } else if (noon) { noon = false; zenith.release(); cooldown = 3; }
        if (noon) {
          const h = zenith.heat; power = 1.4 + 1.5 * h + 0.25 * Math.sin(U.uNow.value * 23); circle = 0.3 + 0.7 * h;
          // (its circle is on the ground where it will go, as wide as what it will burn)
          if (zenith.aiming) { target = zenith.aim; seal = 0.45 + 0.55 * h; U.uSeal.value.z = zenith.reach; }
        }
        if (zenith.kick > 0) kick = Math.max(kick, 1.7 * zenith.kick);
        hold = 0;
      } else if (baseKey === 'nadir' && nadir) {
        // Nadir (blendi's): held, power is drawn in and they go up, and wait there. Let go then (having held all the way
        // up), or pressed again (having let go on the way), they come down where they look (nadir.js). Let go while it
        // is still being gathered: a leap, and a smaller blow. (A press that sent them down does not begin the next.)
        const pressed = down && !gripped, loosed = !down && gripped; gripped = down;
        if (!down) spent = false;
        if (!dove) { if (down && !spent && cooldown <= 0 && !nadir.busy) { dove = true; nadir.begin(walker); } }
        else if (nadir.phase === 'form') { if (!down) { dove = false; nadir.release(); cooldown = nadir.phase === 'idle' ? 0 : 3; } }
        else if (nadir.phase === 'aloft') { if (pressed || loosed || nadir.hold(own)) { spent = down; dove = false; nadir.release(); cooldown = 3; } }
        else if (nadir.phase !== 'rise') dove = false;
        nadir.grip(down);
        if (dove || nadir.aiming) {
          const h = nadir.heat; power = 1.2 + 1.6 * h + 0.25 * Math.sin(U.uNow.value * 23); circle = nadir.phase === 'form' ? nadir.reach : 0.3 + 0.7 * h;
          // (its circle: under their feet while it is gathered, then on the ground where they will land)
          if (nadir.aiming) { target = nadir.aim; seal = 0.45 + 0.55 * h; U.uSeal.value.z = nadir.mark; }
          else { target = nadir.under; seal = nadir.padOn; U.uSeal.value.z = nadir.pad; }
        }
        if (nadir.kick > 0) kick = Math.max(kick, 1.7 * nadir.kick);
        hold = 0;
      } else if (baseKey === 'lodestar' && lodestar) {
        // Blue: held, a blue star leaves the staff and is led about by where they look, and what it passes goes into it; let go, it bursts (lodestar.js)
        if (down && cooldown <= 0 && (star || (!lodestar.busy && !gather?.busy))) {
          if (!star) { star = true; lodestar.begin(tip, camera.position); }
          lodestar.lead(tip, camera.position, dir, hit, walker.feet);
          if (lodestar.hold(dt)) { lodestar.release(); star = false; cooldown = 3; kick = 1.4; }
        } else if (star) { star = false; lodestar.release(); cooldown = 3; kick = 1.4; }
        if (star) {
          const h = lodestar.heat; power = 1.3 + 1.2 * h; circle = 0.3 + 0.7 * h;
          kick = Math.max(kick, lodestar.tremble * (0.55 + 0.45 * Math.sin(U.uNow.value * 53) * Math.sin(U.uNow.value * 37)));
        }
        hold = 0;
      } else if (baseKey === 'gather' && gather) {
        // Gather: held, the meadow goes up to the bead before the sun; let go, what it has made falls (gather.js)
        if (down && cooldown <= 0 && (moon || (!gather.busy && !lodestar?.busy))) {
          if (!moon) { moon = true; gather.begin(tip, camera.position); }
          if (gather.hold(dt)) { gather.release(); moon = false; cooldown = 5; kick = 1.4; }
        } else if (moon) { moon = false; gather.release(); cooldown = 5; kick = 1.4; }
        if (moon) {
          // (the staff shakes in the hand, harder as the ball grows)
          const h = gather.heat; power = 1.3 + 1.3 * h + 0.3 * h * Math.sin(U.uNow.value * 31); circle = 0.3 + 0.7 * h;
          kick = Math.max(kick, gather.tremble * (0.55 + 0.45 * Math.sin(U.uNow.value * 53) * Math.sin(U.uNow.value * 37)));
          // (its circle on the ground is under the ball only: drawn as wide as the ball reaches, its light bleached the grass for fifty metres)
          target = gather.ground; seal = 0.3 + 0.3 * h; U.uSeal.value.z = 6 + 8 * h;
        }
        hold = 0;
      } else if (baseKey === 'colossus' && giant) {
        // The Colossus: held, a giant is written behind them and raises his staff as they do; let go, his comes down (giant.js)
        giant.hold(down && (cooldown <= 0 || giant.busy), walker.feet, walker.yaw);
        if (giant.charge > 0) { power = 1.3 + 1.3 * giant.charge; circle = 0.35 + 0.65 * giant.charge; }
        if (giant.aiming) { target = giant.aim; seal = 0.4 + 0.6 * giant.charge; U.uSeal.value.z = 5.5; }
        if (giant.kick > 1.5) { kick = 1.7; cooldown = 3.2; }
        if (giant.phase === 'strike') { power = 2.6; circle = 1; }
        hold = 0;
      } else if (baseKey === 'chains') {
        // Chains: pressed while he is looked at, they take him if he can be taken (night-boss.js, chains.js). Held, they are thrown the moment he can be.
        if (down && cooldown <= 0 && chainsTake?.(dir)) { cooldown = 1; kick = 1.3; loose('chains'); onCast?.({ spell: 'chains', p: p3(camera.position), d: p3(dir) }); }
        hold = 0;
      } else if (baseKey === 'singularity') {
        if (down && cooldown <= 0 && (tether || !hole.busy)) {
          if (!tether) {
            // over the place aimed at (never nearer than twenty-two metres)
            flat.set(dir.x, 0, dir.z).normalize();
            const foe = foeBody?.ray(camera.position, dir, hit.none ? 160 : hit.dist);
          const p = foe ? tmp.copy(foe.point) : hit.none ? tmp.copy(camera.position).addScaledVector(flat, 40) : tmp.copy(hit.point);
            if (Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 22) { p.x = camera.position.x + flat.x * 22; p.z = camera.position.z + flat.z * 22; }
            p.y = Math.max(world.ground(p.x, p.z), world.water);
            tether = true; hole.begin(p, camera.position); if (still) loosed.hole = 0; threw++; onCast?.({ spell: 'singularity', at: p3(p) });
          }
          if (hole.hold(dt)) { hole.release(); tether = false; cooldown = 3; kick = 1.3; }
        } else if (tether) { tether = false; hole.release(); cooldown = 3; kick = 1.3; }
        if (tether) { power = 1.5 + 0.2 * Math.sin(U.uNow.value * 16); circle = 0.3; target = hole.ground; seal = hole.power; U.uSeal.value.z = 6 + 2.6 * hole.radius; }
        hold = 0;
      } else if (baseKey === 'explosion') {
        if (down && cooldown <= 0 && !blast.busy) {
          if (!channel) {
            // over the place aimed at (never nearer than sixteen metres: it is not a thing to stand under)
            flat.set(dir.x, 0, dir.z).normalize();
            const p = hit.none ? tmp.copy(camera.position).addScaledVector(flat, 45) : tmp.copy(hit.point);
            if (Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 16) { p.x = camera.position.x + flat.x * 16; p.z = camera.position.z + flat.z * 16; }
            p.y = Math.max(world.ground(p.x, p.z), world.water);
            channel = true; blast.begin(p); onCast?.({ spell: 'explosion', phase: 'begin', at: p3(p) });
          }
          // (cast by hand it waits, gathered, for the hand to open: below)
          if (blast.gather(own) && !byHand) { blast.fire(); onCast?.({ spell: 'explosion', phase: 'fire', at: p3(blast.centre) }); channel = false; cooldown = 2.5; kick = 1.6; threw++; if (still) loosed.blast = 0; }
        } else if (channel && byHand && blast.charge >= 1) { blast.fire(); onCast?.({ spell: 'explosion', phase: 'fire', at: p3(blast.centre) }); channel = false; cooldown = 2.5; kick = 1.6; threw++; if (still) loosed.blast = 0; }
        else if (channel) { channel = false; blast.cancel(); }
        if (blast.charge > 0) { power = 2.4 + 0.4 * Math.sin(U.uNow.value * 18); circle = 0.4 + 0.6 * blast.charge; target = blast.centre; seal = blast.charge; U.uSeal.value.z = 4 + 8 * blast.charge; }
        hold = 0;
      } else if (!spell.pour) {
        // gathered while the button is held, and thrown when it is let go
        if (down && cooldown <= 0) {
          power = 1.3 + 1.7 * charge; circle = 0.35 + 0.65 * charge;
          charging(baseKey, tip, charge, own);
          if (baseKey === 'fire' && hit.ground && !hit.water) { seal = 0.5 + 0.5 * charge; target = hit.point; U.uSeal.value.z = 1.5 + 3.4 * charge; }
        } else if (hold > 0) {
          if (baseKey === 'fire') throwFire(charge, hit); else throwWind(charge);
          hold = 0;
        }
      } else if (down) {
        power = 2.2 + 0.3 * Math.sin(U.uNow.value * 14); circle = 0.7;
        if (!hit.none && hit.dist < reach) { target = hit.point; seal = 1; U.uSeal.value.z = baseKey === 'frost' ? 3.1 : 3.4; }
        const spread = pour(baseKey, tip, dir, Math.min(hit.dist, reach), hit.point, target, hold, own, hit.tree);
        if (target) U.uSeal.value.z = spread;
        hold += 0;
      } else hold = 0;
      redWas = down; altWas = alt;
      shrineWas = baseKey === 'shrine' && down;
      if (gatheringWas && !down && fizzled(spell.key)) onFizzle?.(spell.key);
      downWas = down;

      cast.key = spell.key; cast.holding = (baseKey === 'fire' || baseKey === 'wind') && down && cooldown <= 0; cast.charge = cast.holding ? charge : 0;
      cast.pour = spell.pour && down ? baseKey : null; cast.target = cast.pour && target ? target : null;
      cast.spread = baseKey === 'frost' ? 1.2 + 4.3 * (1 - Math.exp(-hold * 0.55)) : 1.4 + 4.4 * (1 - Math.exp(-hold * 0.5));
      cast.water = Boolean(cast.target) && world.ground(target.x, target.z) < world.water;

      // --- what has been thrown ---
      let carried = null;
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        // (thrown in stopped time, it goes a little way of its own, and hangs; and short of anything it would strike)
        let bd = dt;
        if (still && b.own < 9) { bd = realDt * grace(b.own); b.own += realDt; }
        if (fly(b, bd, still)) { bolts.splice(i, 1); carried = null; } else carried = b;
      }
      let blowing = null;
      const worldDt = dt;
      for (let i = gusts.length - 1; i >= 0; i--) {
        const g = gusts[i];
        let dt = worldDt;
        if (still && g.own < 9) { dt = realDt * grace(g.own); g.own += realDt; }
        const fade = blowGust(g, dt);
        if (fade < 0) { gusts.splice(i, 1); continue; }
        blowing = { g, fade };
        if (g.t >= g.life) gusts.splice(i, 1);
      }
      if (blowing) { U.uGust.value.set(blowing.g.x, blowing.g.z, blowing.g.wide * 1.4, 1.9 * blowing.fade); U.uGustDir.value.set(blowing.g.dx, blowing.g.dz); U.uGustTail.value = Math.min(blowing.g.t * blowing.g.speed, 16); } else U.uGust.value.w = 0;
      // (a tree a gust has struck goes on shaking for a moment)
      for (let t = 1; t < world.trees.length; t++) { const tree = world.trees[t]; if (tree.shake > 0) { tree.shake = Math.max(0, tree.shake - dt * 0.8); world.treeChanged(tree); } }

      // --- light, the seal, the shock in the grass, and the staff ---
      lit = false;
      flash.power = Math.max(0, flash.power - own * 2.6); shock.power = Math.max(0, shock.power - dt * 2.2);
      U.uPush.value[1].set(shock.x, shock.z, shock.r * (1.3 - 0.5 * shock.power), 2.2 * shock.power);
      if (carried) lamp(0, carried.p.x, carried.p.y, carried.p.z, 5 + 5 * carried.big, [1.2, 0.5, 0.13], Math.min(1, carried.life * 2.5));
      else if (target && down) lamp(0, target.x, target.y + 1, target.z, 9, baseKey === 'growth' ? [0.8, 1, 0.42] : [col.r, col.g, col.b], baseKey === 'growth' ? 0.6 : spell.pour ? 0.9 : 0.5 * charge);
      else if (glow && glow.power > 0.004) lamp(0, glow.x, glow.y, glow.z, glow.r, glow.c, glow.power);
      else lamp(0, 0, -999, 0, 1, [0, 0, 0], 0);
      lampTaken = Boolean(carried) || Boolean(target && down); gustLaid = Boolean(blowing);
      // (what is being made is made in its maker's time; what has been let go has a moment of that time left, and then hangs)
      const goes = (key, making, k = 1) => { if (!still) { loosed[key] = 9; return dt; } if (making) return realDt; const g = grace(loosed[key]) * k; loosed[key] = Math.min(9, loosed[key] + realDt); return realDt * g; };
      if (primed && !still) { primed = false; atomic?.hold(false, dt, realDt, walker.feet, camera.position, dir, tip); }
      blast.update(goes('blast', blast.phase === 'gather' || blast.phase === 'fade', 0.75), realDt, camera.position);
      cleave?.update(realDt);
      giant?.update(realDt);
      gather?.update(dt, realDt, camera); lodestar?.update(dt, realDt, camera); zenith?.update(dt, realDt, camera); doom?.update(dt, realDt, camera);
      // (Nadir's light runs in to the staff's tip while it is theirs to see; seen from outside, to their chest)
      nadir?.update(dt, realDt, camera, nadir.view.k > 0.03 ? null : tip);
      gaze?.update(dt, realDt, camera, !hole.busy); smite?.update(dt, realDt);
      ward?.update(dt, realDt); constellation?.update(realDt, dt); earth?.update(dt, realDt); vermilion?.update(dt, realDt, camera.position);
      domain?.update(dt, realDt);
      // (the Shrine is held still with everything else while time is stopped or wound back)
      shrine?.update(dt, realDt, camera.position, still, walker.feet, time);
      purple?.update(goes('purple', purple.phase === 'form' || purple.phase === 'fizzle'), realDt);
      // (a domain raised over the garden: it goes back into the air)
      if (rose?.stands && (domain?.busy || shrine?.busy)) rose.wither();
      rose?.update(dt, realDt);
      atomic?.update(still && (atomic.phase === 'gather' || atomic.phase === 'fizzle') ? realDt : dt, realDt);
      hole.update(goes('hole', false), realDt, camera.position);
      // (a whirlwind is gathered in its maker's time, and waits to strike until time moves; owed, it stands as long as it was led, then goes)
      if (windOwed > 0 && !still) { windOwed -= dt; if (windOwed <= 0 || !twister.busy) { windOwed = 0; if (!leash) twister.release(); } }
      twister.brink = still;
      twister.update(goes('twister', twister.phase === 'gather'), realDt, camera.position);
      const hl0 = hole.light.power >= twister.light.power ? hole.light : twister.light, hl1 = purple && purple.light.power > hl0.power ? purple.light : hl0, hl = atomic && atomic.light.power > hl1.power ? atomic.light : hl1, bl0 = blast.light.power >= hl.power ? blast.light : hl, baseLight = shrine && shrine.light.power > bl0.power ? shrine.light : bl0;
      let bl = kings?.light.power > baseLight.power ? kings.light : baseLight;
      for (const spell of skySpells) if (spell.light.power > bl.power) bl = spell.light;
      if (rose?.light.power > bl.power) bl = rose.light;
      if (extraLight?.power > bl.power) bl = extraLight;
      if (bl.power > flash.power * flash.power) lamp(1, bl.x, bl.y, bl.z, bl.r, bl.c, bl.power); else lamp(1, flash.x, flash.y, flash.z, flash.r, flash.c, flash.power * flash.power);
      const [ground, tree] = fire.lamps();
      lamp(2, ground.x, ground.y, ground.z, 15, [2.2, 0.85, 0.2], ground.power);
      lamp(3, tree.x, tree.y, tree.z, 20, [2.2, 0.85, 0.22], tree.power);
      U.uLampOn.value = lit ? 1 : 0;
      // (a blast leaves its circle branded on the burnt ground for a while)
      let branded = false;
      if (seal <= 0 && blast.brand > 0) { branded = true; target = blast.centre; seal = blast.brand; U.uSeal.value.z = 12; }
      U.uSealSides.value = branded ? 8 : baseKey === 'nadir' ? -3 : spell.sides; U.uSealWritten.value = nadir ? nadir.padWritten : 1;
      sealPower += ((seal > 0 ? seal : 0) - sealPower) * Math.min(1, own * (seal > 0 ? 8 : 5));
      if (target) { U.uSeal.value.x = target.x; U.uSeal.value.y = target.z; }
      U.uSeal.value.w = sealPower; if (branded) U.uSealCol.value.set(3.4, 0.75, 0.1); else if (baseKey === 'tornado' && twister.fire > 0.3) U.uSealCol.value.set(5, 1.4, 0.3); else if (baseKey === 'growth') U.uSealCol.value.set(0.85, 1.35, 0.4); else if (baseKey === 'explosion') U.uSealCol.value.set(7, 1.6, 0.3); else U.uSealCol.value.set(col.r * 2.4, col.g * 2.4, col.b * 2.4);
      { const s = U.uSeal.value; sealSeen.x = s.x; sealSeen.z = s.y; sealSeen.r = s.z; sealSeen.power = sealPower; sealSeen.sides = U.uSealSides.value; sealSeen.written = U.uSealWritten.value; sealSeen.col.copy(U.uSealCol.value); }
      staff.cast(col, power, circle, kick, own, spell.sides);
      // the stream from the staff, for a spell that is poured
      // (a whirlwind is on a lead only once it stands: until then nothing goes from the staff, it all happens over there)
      const pouring = (spell.pour && down) || moon || (star && lodestar.phase === 'out') || tether || (leash && twister.down);
      beamPower += ((pouring ? 1 : 0) - beamPower) * Math.min(1, own * (pouring ? 10 : 7));
      if (pouring) { beamKind = spell.key; if (star) beamTo.copy(lodestar.centre); else if (moon) beamTo.copy(gather.centre); else if (tether) beamTo.copy(hole.centre); else if (leash) beamTo.copy(twister.base).setY(twister.base.y + 5); else if (target) beamTo.copy(target); else beamTo.copy(tip).addScaledVector(dir, Math.min(hit.dist, reach)); }
      const span = tip.distanceTo(beamTo);
      cast.lead = pouring && LEADS[beamKind] ? beamKind : null;
      if (LEADS[beamKind]) drawLead(beam, beamKind, tip, beamTo, beamPower);
      else if (beamKind === 'frost') beam.set(tip, beamTo, 0, 0.02, 0.5, [0.16, 0.5, 1], [0.75, 0.95, 1], beamPower * 1.3);
      else beam.set(tip, beamTo, (7 * (span / 15) ** 2) / 8, 0.02, 0.36, [0.25, 0.85, 0.15], [1, 0.9, 0.4], beamPower * 1.1);
      kick = Math.max(0, kick - own * 5);
    },
  };
  select(bar[0]);
  return api;
}
