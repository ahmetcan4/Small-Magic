// Hyperion, the Sun That Walks, in the meadow: an entity among the others, as Orvane is (king.js `createKings`). He is
// no one's ('wild'): he fights the nearest living thing that is against him within his range, the player, Orvane,
// the general, an ally, and keeps to it (as the general keeps his prey) unless another is much nearer a while, or has
// hurt him more of late.
//
// His fight is the Boss Mode fight, the same file (titan-fight.js), given a port onto the meadow's entities instead
// of onto one player and a HUD: every front of his (his fist's blast, the crack and its bursting, the clap and his
// last's wave, his thrown sun where it lands and as it rolls, the black hole's pull) is judged against each entity it
// may reach, and reaches each at most once. What reaches the player goes through `player.takes` as a blow that must
// be got out of (`peril`: a dash does not pass through it), at `SUN.toYou` of its Boss Mode weight; what reaches
// another is weighed for it (`SUN_HIT`) and made of the phenomena the general already knows (adaptation.js).
//
// He is called from the book (spells.js `hyperion`: a seal held until it breaks), or at once with ?sun=fight. Called,
// he comes down as a second sun 50-60 m along the look, onto open ground, and rises out of the molten pool it leaves
// (`call`: the fall, the rise); or he stands at once (`summon`). He is loaded the first time his spell is taken up and
// never again (nothing of him is fetched at the sandbox's load): cleared, he is parked (titan.js `park`), not thrown
// away. His shaders are built while the seal is held (`warm`), so that he comes without a hitch.
//
// With the others (DESIGN §3.3-3.5): Orvane reads what he winds up (`strikeIn`, `threats`); his black hole draws
// whoever it reaches (entities.pulls, each by its own code); what he does to the general is made of phenomena the wheel
// already knows. The Abyss overruns him and keeps him in; Thousand Cuts and the Cleave are cut into him; the Gaze
// weighs on him; time stopped holds him, and what is done to him in it is given as it moves. What he scores precisely
// (a Zenith off his girth, a Constellation shot past his chest, chained onto the meadow's own hooks: chain.js) he does
// not take again from the meadow's capsule (`spell`). One at a time; R puts everything back.
import * as THREE from 'three';
import { createStatus, reachOf } from './entities.js';
import { loadTitan } from './titan.js';
import { createTitanSkin } from './titan-skin.js';
import { loadMoves } from './titan-moves.js';
import { createWalkTrial } from './titan-walk.js';
import { createFight } from './titan-fight.js';
import { createCrack } from './titan-crack.js';
import { createSlam } from './titan-slam.js';
import { createSunCut } from './titan-cut.js';
import { createShock } from './titan-shock.js';
import { createStarHole } from './titan-hole.js';
import { createTitanBody } from './titan-body.js';
import { chain } from './chain.js';
import { track } from './telemetry.js';
import { NAMES } from './names.js';
import { createPrep, breath } from './boss-prep.js';

/**
 * His life (the meadow's units: twice Orvane's); how far he looks for a foe (m); what each phenomenon does to him (a
 * sun: fire hardly, frost more); what of his Boss Mode weight reaches the player here (they have two dashes, not his
 * free ones); how much nearer another foe must be (a share) and for how long (s) before he turns to it; how long
 * what hurt him is remembered (s) and how much nearer that makes whoever did it seem (a share, at the most, for
 * `grudge.full` of his life taken).
 */
export const SUN = {
  life: 6000, range: 140, resist: { fire: 0.25, cold: 1.4, frost: 1.4 }, toYou: 0.6,
  stick: { nearer: 0.2, for: 1.5 }, grudge: { lasts: 10, most: 0.35, full: 600 },
  /** How long his end is let run before he is gone from the meadow (s: his dust is done by then), and how dark the night his end brings is let get here (0 to 1). */
  gone: 9.8, dusk: 0.35,
  /** His coming: how long the second sun falls (s), how long he rises out of what it leaves (s), and how far along the look it comes down (m). */
  arrive: { fall: 1.4, rise: 2.6, far: [50, 60] },
  /** With no one left to fight (whoever played felled, and none else near): how long he waits (s), and how long he takes to sink into the ground (s). */
  set: { after: 6, takes: 2.4 },
  /** Thrift (DESIGN §3.5), on a low setting or with another boss up: what share of his sparks are let be, and his embers a second at the most. */
  thrift: { share: 0.5, embers: 20 },
};
/** (titan-fight.js's own measures, for drawing him on a friend's page from what is said of him: how wide his thrown sun
 *  bursts where it comes down, in its radii (`THROWS.wide`), and from how far in his black hole draws wholly, as a
 *  share of how far it draws at all (`NOVAS.near / NOVAS.reach`).) */
const THROWN_WIDE = 2.8, PULL_NEAR = 3.5 / 7.5;
/** What he scores precisely, and so does not take again from the meadow's capsule (entities.harm `spell`). */
export const PRECISE = new Set(['zenith', 'constellation']);
/**
 * What a front of his does to one who is not the player, as so many times what it takes from the player (its Boss
 * Mode amount, as the fight measures it, falloff and all), by what that one is: the general (`adaptation`, as
 * king.js `kindOf` has it) or any other; and what it is made of (adaptation.js PHENOMENA). DESIGN §3.2's table.
 */
export const SUN_HIT = {
  ring: { general: 380 / 40, other: 420 / 40, phen: 'blast', heart: 'impact' },
  crack: { general: 260 / 30, other: 300 / 30, phen: 'impact' },
  burst: { general: 220 / 25, other: 250 / 25, phen: 'fire' },
  clap: { general: 360 / 40, other: 400 / 40, phen: 'blast' },
  fall: { general: 420 / 45, other: 460 / 45, phen: 'fire' },
  roll: { general: 180 / 20, other: 200 / 20, phen: 'fire' },
  bomb: { general: 460 / 50, other: 500 / 50, phen: 'blast' },
  nova: { general: 1100 / 60, other: 1200 / 60, phen: 'nova' },
  // (his solar flare, from his crown at one who keeps in the sky over him: #87)
  flare: { general: 300 / 34, other: 340 / 34, phen: 'fire' },
};
/** His moves by the names the game's numbers give them (boss-mode.js `moveName`). */
const BY = { blow: 'sunFist', run: 'run', throw: 'sunThrow', clap: 'clap', crack: 'crack', nova: 'nova', flare: 'solarFlare' };

/**
 * How he chooses whom to fight (pure: sun-logic-test.mjs). `cands`: those he may fight, each { o, d } (m to its
 * skin); `prey`: whom he fights now (or null); `held`: how long another has been much nearer (s, carried between
 * frames); `grudge(o)`: how much nearer what it did to him makes it seem (0 to `SUN.grudge.most`). Says { prey, held }.
 */
export function choosePrey(cands, prey, held, dt, grudge = () => 0) {
  let best = null, bd = Infinity, mine = Infinity;
  for (const c of cands) { const d = c.d * (1 - grudge(c.o)); if (c.o === prey) mine = d; if (d < bd) { bd = d; best = c.o; } }
  if (!best) return { prey: null, held: 0 };
  if (!prey || mine === Infinity) return { prey: best, held: 0 };
  if (best === prey || bd > mine * (1 - SUN.stick.nearer)) return { prey, held: 0 };
  held += dt;
  return held >= SUN.stick.for ? { prey: best, held: 0 } : { prey, held };
}

/** What one of his fronts gives an entity (pure: sun-logic-test.mjs): the hit `o.takes` is given. */
export function hitFor(o, amount, { from: [x, z], push = 0, lift = 0, move = null, front = 'ring' }, { me = null, toYou = SUN.toYou } = {}) {
  const T = SUN_HIT[front] ?? SUN_HIT.ring, p = o.pos, d = Math.hypot(p.x - x, p.z - z) || 1, dir = new THREE.Vector3((p.x - x) / d, 0, (p.z - z) / d);
  // (his fist's heart is a blow; the rest of its ring, a blast)
  const phen = T.heart && amount >= 0.8 * 40 ? T.heart : T.phen, at = new THREE.Vector3(x, p.y, z), by = BY[move] ?? move;
  // (the friend's wizard in a shared meadow is measured as whoever plays here is: sandbox-boss-sync.js `asPlayer`)
  if (o.faction === 'player' || o.asPlayer) return { kind: 'blow', phenomenon: phen, amount: amount * toYou, at, dir, push, lift, from: me, move: by, peril: true };
  return { kind: phen, phenomenon: phen, amount: amount * (o.adaptation ? T.general : T.other), at, dir, push: push * 0.6, lift: lift * 0.6, from: me, move: by };
}

export function createSuns({ air, world, scene, fx, fire = null, ruin = null, camera, renderer, walker, entities, player, spells = {}, cast = null, kings = null, mahoraga = null, time = null, sound = null, grade = null, hud = null, zenith = null, constellation = null, gaze = null, compile = null, draw = null }) {
  const V = () => new THREE.Vector3();
  let rig = null, ready = false, failed = false, phase = 'idle', t = 0, life = SUN.life, prey = null, held = 0, alone = 0;
  // (what he does that is seen and heard as it happens is also kept a moment, for a friend's page: `tell`, below)
  const heard = (what, data) => { sound?.cue(what, data); tell(what, data); };
  /** Drawn from another page (a meadow shared with a friend: `puppet`, below): what that page last said of him, and how he is drawn from it here. */
  let puppet = null, sunBy0 = null, palmsBy0 = null;
  const said = []; let saidN = 0;
  const pos = new THREE.Vector3(0, -500, 0), wrote = { x: 0, y: -500, z: 0 }, chest = V(), aimAt = { x: 0, z: 0, r: 0 };
  /** Who has hurt him of late, and by how much: { o: [[t, amount], ...] }. */
  const hurtBy = new Map(); let clock = 0;
  const foes = [];
  // (the Abyss: overrun while it holds him, then dazed a while as it lets him go)
  let overrun = 0, daze = 0;
  const me = {
    name: NAMES.hyperion.name, faction: 'wild', boss: true, titan: true, alive: false, solid: true, radius: 3, height: 18,
    status: createStatus(),
    get pos() { return pos; },
    /** Where what is aimed at him goes: his chest (homing spells; entities.aimOf). */
    aim(out = V()) { return rig ? out.copy(rig.titan.chest) : out.set(pos.x, pos.y + 0.6 * me.height, pos.z); },
    head(out = V()) { return rig ? out.copy(rig.titan.head) : out.set(pos.x, pos.y + me.height, pos.z); },
    get airborne() { return (rig?.titan.lift ?? 0) > 2; },
    get life() { return life; }, get most() { return SUN.life; },
    /** (for Orvane's eyes, king.js `hazards`) his blow wound up at someone: { on, kind, eta, power }; and what else of his is on its way at whom. */
    strikeIn: null, threats: [],
    takes: (h) => takes(h),
    /** The Abyss over him (domain.js): overrun, standing there taking it; let out, dazed. */
    voidHit: (o) => voidHit(o), voidOver: (o) => voidOver(o), breaksOut: false, spared: false,
    /** Bound in ice briars (rose.js): stopped where he stands, all of him once the land is; and let out, dazed. */
    bind: (o) => bind(o), unbind: (o) => unbind(o),
  };
  const grudge = (o) => {
    const l = hurtBy.get(o); if (!l) return 0;
    let n = 0; for (const [at, a] of l) if (clock - at < SUN.grudge.lasts) n += a;
    return Math.min(SUN.grudge.most, (SUN.grudge.most * n) / SUN.grudge.full);
  };
  const live = () => me.alive && phase === 'fight';
  // (what was done to him while time was stopped is kept, and given as it moves, as Boss Mode does: hyperion.js `harm`;
  // what is done to him while it is wound back is dropped: he is not wound back with it, DESIGN §3.4)
  const kept = [];
  function takes(h) {
    if (!live()) return;
    // (what he scores precisely is not taken again from the capsule: the chained hooks, below)
    if (h.spell && PRECISE.has(h.spell) && !h.precise) return;
    if (puppet) { puppetTakes(h); return; }
    const kind = h.phenomenon ?? h.kind;
    const a = (h.amount ?? 0) * (SUN.resist[kind] ?? 1);
    if (a <= 0) return;
    if (time && time.back > 0) return;
    if (time && time.phase !== 'idle') { kept.push({ ...h, amount: a, phenomenon: kind, resisted: true }); return; }
    give(a, h);
  }
  // (a cut seen on him: the Cleave's own sheet where it went (watchSpells); the dome's storm and a blade, as a sheet
  // across him now and then, so that they show)
  let cutAt = -9;
  function give(a, h) {
    if (rig.fight.state === 'nova') a = Math.max(1, a * 0.5);
    life = Math.max(0, life - a);
    if (!h.dot && h.spell !== 'rose') rig.titan.strike(Math.min(1, 0.3 + a / 400));
    if (h.from && typeof h.from === 'object' && h.from !== me) { const l = hurtBy.get(h.from) ?? []; l.push([clock, a]); while (l.length > 40) l.shift(); hurtBy.set(h.from, l); }
    const k = kindOf(h);
    if (k === 'cold' || k === 'frost') me.status.chill = Math.min(1, me.status.chill + 0.05);
    if ((k === 'shrine' || k === 'slash') && !h.cut && clock - cutAt > 0.4) { cutAt = clock; cutAcross(h.dir); }
    if (life <= 0) { me.alive = false; prey = null; }
  }
  const kindOf = (h) => h.phenomenon ?? h.kind;
  const sheetC = { eye: V(), n: V(), e1: V(), e2: V(), theta: 0.55, reach: 0 }, sv = V();
  let cutsMade = 0;
  /** A cut across him, as a sheet the Cleave would make: across a way (a blade's), or any. */
  function cutAcross(dir = null) {
    if (!rig) return;
    const T = rig.titan, R = me.radius, y = world.ground(T.at.x, T.at.z) + T.tall * (0.2 + 0.6 * Math.random());
    const a = dir ? Math.atan2(dir.z, dir.x) + Math.PI / 2 : Math.random() * Math.PI * 2;
    sheetC.e1.set(-Math.cos(a), 0, -Math.sin(a));
    sheetC.eye.set(T.at.x + Math.cos(a) * (R + 8), y, T.at.z + Math.sin(a) * (R + 8));
    // (tilted, as a stroke is: never flat)
    sv.set(Math.random() - 0.5, 1.2, Math.random() - 0.5).normalize();
    sheetC.n.copy(sv).addScaledVector(sheetC.e1, -sv.dot(sheetC.e1)).normalize();
    sheetC.e2.crossVectors(sheetC.n, sheetC.e1).normalize();
    sheetC.eye.addScaledVector(sheetC.e2, -Math.tan(sheetC.theta / 2) * (R + 8));
    sheetC.reach = 2 * R + 16;
    T.wounds.cut(renderer, sheetC);
    cutsMade++;
  }
  function voidHit({ dt = 0, first, full }) {
    if (!live()) return;
    overrun = 0.25;
    if (first) rig.fight.active = false;
    takes({ kind: 'void', amount: first ? (full ? 180 : 240) : 45 * dt, from: player });
  }
  function voidOver({ full, lasted = 0, gone }) {
    overrun = 0;
    if (gone || !live()) return;
    daze = Math.max(daze, full ? Math.min(3.4, 1.8 + lasted * 0.15) : 2);
  }

  let bound = 0, boundStill = false;
  function bind({ first, still = false }) {
    if (!live()) return;
    if (first) { rig.fight.active = false; rig.fight.halt?.(); }
    bound = 0.25; boundStill = still;
  }
  function unbind({ broke = false, gone = false } = {}) {
    if (bound <= 0) return;
    bound = 0; boundStill = false;
    if (!gone && live()) daze = Math.max(daze, broke ? 3 : 0.9);
  }

  // ---- thrift (DESIGN §3.5): on a low setting, or with another boss up, half his sparks and his embers held down ----
  const low = () => Boolean(grade?.name?.startsWith('low'));
  const others = () => Boolean(kings?.phase && kings.phase !== 'idle') || Boolean(mahoraga?.wild?.entity?.alive || mahoraga?.ally?.entity?.alive);
  let thrifty = false, every = 0, embers = SUN.thrift.embers;
  const fxT = Object.create(fx);
  fxT.spawn = (o) => {
    if (thrifty) {
      if ((every = (every + 1) % 2) === 0) return;
      if (o.kind === 1 && (o.life ?? 0) > 0.8) { if (embers < 1) return; embers--; }
    }
    fx.spawn(o);
  };

  // ---- the port: his fight onto the meadow ----
  const port = {
    foe: () => prey, foes: () => foes, ear: () => walker.feet,
    hit(o, amount, how) { if (o.alive && o.takes) o.takes(hitFor(o, amount, how, { me })); },
    // (his black hole draws the player as it always did; others are drawn by their own code, from entities.pulls)
    pull(o, dx, dz) { if (o === player) { walker.feet.x += dx; walker.feet.z += dz; } },
    life: () => life, lifeMax: () => SUN.life, over: () => life <= 0,
  };

  /** He is loaded (once: the model, his moves, his fight). Nothing of him is fetched until this is asked. */
  // (what of the scene is his: whatever his load put in it, kept so that it can all be built under the seal, `warm`)
  let own = [];
  // (made ready a little a frame from the moment his seal is taken up (boss-prep.js): asked of the card as the page draws
  // him, onto its sheet and his shadow's. Asked for the screen, under the seal, he was all built again as he came down:
  // two thirds of a second with the page held)
  const prep = compile || renderer.compile ? createPrep({ renderer, camera, scene, compile, draw }) : null;
  const whenReady = (async () => {
    await Promise.resolve();
    const had = new Set(scene.children);
    // (`gentle`: his making spread over frames, his seal just taken up in the middle of play)
    const titan = await loadTitan({ air, world, scene, gentle: true });
    // (park him at once, before his moves are fetched: otherwise he stands visible in the meadow while they load)
    titan.park();
    const moves = await loadMoves(titan, undefined, { world });
    const walk = createWalkTrial({ titan, moves, target: () => aimAt, bench: false });
    await moves.ensure(walk.stride.idle);
    const attacks = [moves.slams[0], moves.swipeR, moves.plant, moves.clap, moves.throw, moves.nova].filter(Boolean);
    await Promise.all([walk.stride.walk, moves.run?.id, ...attacks.map((m) => m.id)].filter(Boolean).map((id) => moves.ensure(id)));
    await breath();
    const skin = createTitanSkin({ titan, fx: fxT, air, scene, world });
    await breath();
    await titan.wounds.warmSoon(renderer);
    await breath();
    const slam = createSlam({ air, scene, fx: fxT, fire }), hole = createStarHole({ air, scene }), shock = createShock({ air, scene, fx: fxT, world, heard });
    const fight = createFight({ titan, moves, trial: walk, bench: false, port, fx: fxT, world, fire, ruin,
      crack: createCrack({ scene, air, world, fx: fxT, fire, ruin, slam }), slam, shock, sunCut: createSunCut({ scene, air, fx: fxT, slam }), heard });
    fight.active = false;
    fight.printed = (x, y, z, yaw) => skin.print(x, y, z, yaw);
    // (where his fight puts his sun and the small ones in his palms: given back when he is drawn from another page no more)
    sunBy0 = titan.sunBy; palmsBy0 = titan.palmsBy;
    await breath();
    const body = createTitanBody(titan);
    rig = { titan, moves, walk, skin, slam, hole, shock, fight, body };
    own = scene.children.filter((o) => !had.has(o));
    titan.park();
    prep?.start([titan.body, ...own], { bounds: true });
    ready = true;
    return api;
  })();
  whenReady.catch(() => { failed = true; });

  // ---- his band (combat-hud.js: a third under Orvane's two), made the first time he comes ----
  let band = null, bandOn = false;
  const bandOf = () => (band ??= hud?.(2, { name: NAMES.hyperion.name, epithet: NAMES.hyperion.epithet.replace(/^./, (c) => c.toUpperCase()), card: true }) ?? null);

  // ---- precise hooks, chained onto the meadow's own (DESIGN §3.3): he is struck where he is, not as a capsule ----
  const segNear = V(), segAB = V();
  /** How far a place on the ground is from him, less how thick he is (m). */
  const off = (p) => Math.max(0, Math.hypot(p.x - pos.x, p.z - pos.z) - me.radius);
  if (zenith) chain(zenith, 'onLand', ({ at, might, reach }) => {
    if (!live()) return;
    const d = off(at), wide = reach * 1.1;
    if (d < wide) takes({ kind: 'fire', amount: (70 + 14 * might) * (1 - 0.7 * d / wide), from: player, spell: 'zenith', precise: true });
  });
  const shotHit = new WeakSet();
  if (constellation) chain(constellation, 'passed', (a, b, great, shot) => {
    if (!live() || (shot && shotHit.has(shot))) return;
    const c = rig.titan.chest, tall = rig.titan.tall;
    segAB.copy(b).sub(a); const u = Math.min(1, Math.max(0, segNear.copy(c).sub(a).dot(segAB) / Math.max(1e-6, segAB.lengthSq())));
    if (segNear.copy(a).addScaledVector(segAB, u).distanceTo(c) >= (great ? 6 : 4.4) * tall / 26) return;
    if (shot) shotHit.add(shot);
    takes({ kind: 'shock', amount: great ? 45 : 6, from: player, spell: 'constellation', precise: true });
  });

  let heat = 0, starOn = false, weighK = 0;
  const starDir = V();
  // (the seal held: how far it is broken, and where they stand and look; the arrival's place, its crater planned)
  let sealK = 0; const sealAt = { x: 0, z: 0, yaw: 0 };
  const come = { x: 0, y: 0, z: 0, yaw: 0, from: V(), sun: V(), hollow: null };
  /** Back to nothing: gone from the meadow, his body parked, his fight and everything of it put back. */
  function clear() {
    sealK = 0; said.length = 0;
    puppetOff();
    if (phase === 'idle') { if (starOn) { world.star(0); starOn = false; } return; }
    phase = 'idle'; t = 0; me.alive = false; prey = null; held = 0; alone = 0; kept.length = 0; hurtBy.clear(); overrun = 0; daze = 0; weighK = 0; bound = 0; boundStill = false;
    me.strikeIn = null; me.threats.length = 0; me.spared = false; me.breaksOut = false;
    entities.remove(me);
    const i = entities.pulls?.indexOf(rig?.fight.pulling) ?? -1; if (i >= 0) entities.pulls.splice(i, 1);
    if (rig) { rig.fight.reset(); rig.fight.active = false; rig.titan.reset(); rig.skin.reset(); rig.hole.reset(); rig.slam.reset?.(); rig.titan.park(); }
    if (cast) { cast.foeBody = null; cast.extraLight = null; }
    if (band) { band.clear(); bandOn = false; }
    heat = 0; world.heat?.(0); if (starOn) { world.star(0); starOn = false; }
    come.hollow = null;
    pos.y = wrote.y = -500;
  }
  /** He stands, his body shown at a place facing a way; not yet among the meadow's entities. */
  function standAt(at, yaw) {
    const { titan, fight, skin, hole } = rig;
    fight.reset(); titan.reset(); skin.reset(); hole.reset();
    titan.show(at.x, at.z, yaw);
    life = SUN.life; me.status.chill = 0; kept.length = 0; hurtBy.clear(); overrun = 0; daze = 0; weighK = 0; bound = 0; boundStill = false; cutsMade = 0;
    me.radius = 0.16 * titan.tall; me.height = 0.95 * titan.tall;
    pos.x = wrote.x = titan.at.x; pos.z = wrote.z = titan.at.z; pos.y = wrote.y = world.ground(pos.x, pos.z);
    if (cast) { cast.foeBody = rig.body; cast.extraLight = titan.light; }
    if (low()) titan.shadow = false;
  }
  /** He fights from now (among the meadow's entities, his band up). */
  function begin() {
    phase = 'fight'; t = 0; me.alive = true; alone = 0;
    rig.titan.dustTo(0, 1, false);
    entities.add(me);
    rig.fight.active = true;
  }
  /** He stands at a place, facing a way, and fights at once (no arrival: ?sun=fight, and the checks). */
  function summon(at, yaw) {
    if (!ready || phase !== 'idle') return false;
    prep?.all();
    standAt(at, yaw);
    begin();
    return true;
  }
  /** The ground he comes down on: 50-60 m along the look, open and nearly level, out of the water and clear of trees and what is built. */
  function arrivalOf(feet, yaw) {
    let best = null, bs = Infinity;
    const water = world.water ?? -1e9, [n, f] = SUN.arrive.far;
    for (const d of [(n + f) / 2, n, f]) for (const a of [0, 0.2, -0.2, 0.45, -0.45, 0.75, -0.75]) {
      const x = feet.x + Math.sin(yaw + a) * d, z = feet.z + Math.cos(yaw + a) * d, g = world.ground(x, z);
      if (g < water + 0.4) continue;
      let slope = 0; for (const [ox, oz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) slope = Math.max(slope, Math.abs(world.ground(x + ox, z + oz) - g));
      let trees = 0; for (const tr of world.trees ?? []) if (tr && Math.abs(tr.x - x) < 8 && Math.abs(tr.z - z) < 8) trees++;
      const built = ruin?.someNear?.({ x, y: g, z }, 10) ? 1 : 0;
      const score = slope * 3 + trees * 1.5 + built * 8 + Math.abs(a) * 2 + Math.abs(d - (n + f) / 2) * 0.05;
      if (score < bs) { bs = score; best = { x, z }; }
    }
    return best ?? { x: feet.x + Math.sin(yaw) * n, z: feet.z + Math.cos(yaw) * n };
  }
  /** Called from the seal (spells.js): he comes down as a second sun where they look, and rises out of what it leaves. */
  function call(feet, yaw) {
    if (!ready || phase !== 'idle') return false;
    prep?.all();
    const at = arrivalOf(feet, yaw);
    come.x = at.x; come.z = at.z; come.yaw = Math.atan2(feet.x - at.x, feet.z - at.z);
    come.y = world.ground(at.x, at.z);
    // (it comes from beyond where it lands, high over the far side of it)
    const bx = at.x - feet.x, bz = at.z - feet.z, bl = Math.hypot(bx, bz) || 1;
    come.from.set(at.x + (bx / bl) * 110, come.y + 75, at.z + (bz / bl) * 110);
    come.hollow = world.digs && world.digPlan ? world.digPlan(at.x, at.z, 3.6 * 2.2 + 1.5, 3.3, { rays: 1 }) : null;
    phase = 'fall'; t = 0; sealK = 0;
    heard('sunThrow', { T: SUN.arrive.fall });
    track('sandbox_boss_summoned', { boss: 'hyperion' });
    return true;
  }
  /** The second sun comes down: a burst, a crater, fire; then he stands in it, made of it from his feet up. */
  /** (for the checks: what each part of his landing cost, ms) */
  const landCost = {};
  function land() {
    const { x, z } = come, y = world.ground(x, z), wet = y < (world.water ?? -1e9), W = 3.6;
    let c0 = performance.now();
    const cost = (k) => { const c = performance.now(); landCost[k] = +(c - c0).toFixed(1); c0 = c; };
    rig.slam.burst(x, y, z, 26, 50, 3, { frames: false, much: thrifty ? 0.3 : 0.5 });
    cost('burst');
    heard('sunFist', { x, y, z }); heard('sunSwell', { x, y, z });
    cost('heard');
    if (world.digs && !wet && come.hollow?.done) { world.dig(x, z, W * 2.2 + 1.5, 3.3, { rays: 1, later: true, plan: come.hollow }); world.tellDug?.(Infinity, 2, true); }
    come.hollow = null;
    cost('dig');
    ruin?.blast(sv.set(x, y + 1, z), 5 + W * 4.2, 3 + 0.3 * W);
    if (!wet) { fire?.scorch?.(x, z, 2.5 + W * 2.9); world.mark?.(x, z, 4 + W * 3.6, 0, 1); }
    cost('ground');
    const k = thrifty ? SUN.thrift.share : 1;
    for (let i = 0; i < 120 * k; i++) { const a = Math.random() * 6.283, sp = 10 + 40 * Math.random(); fx.spawn({ kind: 1, x: x + Math.cos(a) * 2, y: y + 0.6, z: z + Math.sin(a) * 2, vx: Math.cos(a) * sp, vy: 8 + 30 * Math.random(), vz: Math.sin(a) * sp, life: 1.2 + 1.6 * Math.random(), size: [0.09, 0.03], colour: [1, 0.6 + 0.3 * Math.random(), 0.2], grav: -12, drag: 0.5 }); }
    for (let i = 0; i < 50 * k; i++) { const a = Math.random() * 6.283, sp = 8 + 22 * Math.random(), r0 = W * (0.5 + 1.2 * Math.random()); fx.spawn({ kind: 2, x: x + Math.cos(a) * r0, y: y + 0.6 + 1.5 * Math.random(), z: z + Math.sin(a) * r0, vx: Math.cos(a) * sp, vy: 1 + 6 * Math.random(), vz: Math.sin(a) * sp, life: 3 + 3 * Math.random(), size: [2.5, 9 + 6 * Math.random()], colour: [0.2, 0.16, 0.13], alpha: 0.42, drag: 1.2 }); }
    fx.spawn({ kind: 6, x, y: y + 3, z, life: 0.5, size: [22, 90], colour: [1, 0.86, 0.6], alpha: 1.2 });
    cost('sparks');
    standAt(come, come.yaw);
    rig.titan.dustTo(y - 2, 2, true);
    phase = 'rise'; t = 0;
    cost('stand');
    // (his name, as Orvane's is given as he comes: once a summon, combat-hud.js `card`)
    bandOf()?.card(true);
    cost('card');
  }

  /** The player's great spells, watched as Orvane watches them (king.js `watchSpells`, the parts that reach him), at the meadow's own weights. */
  const watch = { boom: 'idle', hole: 'idle', purple: false, atomic: false, cut: null };
  /** (for the checks: the last Cleave he was shown, and how it lay against him) */
  let seenCut = null;
  function watchSpells(dt) {
    const { blast, hole, purple, atomic, cleave } = spells, walled = (p) => Boolean(entities.between?.(p, pos));
    if (blast && blast.phase === 'boom' && watch.boom !== 'boom' && !walled(blast.centre)) { const d = reachOf(me, blast.centre); if (d < 18) takes({ kind: 'blast', amount: 560 * (1 - Math.max(0, d) / 18), from: player }); }
    watch.boom = blast?.phase ?? 'idle';
    if (hole && hole.phase === 'open' && !walled(hole.centre)) { const d = reachOf(me, hole.centre), r = hole.reach + 4; if (d < r) takes({ kind: 'gravity', amount: 70 * (1 - Math.max(0, d) / r) * dt, from: player }); }
    if (hole && hole.phase === 'burst' && watch.hole !== 'burst' && !walled(hole.centre)) { const d = reachOf(me, hole.centre); if (d < 22) takes({ kind: 'gravity', amount: 300 * (1 - Math.max(0, d) / 22), from: player }); }
    watch.hole = hole?.phase ?? 'idle';
    if (purple && purple.phase === 'fly') { if (!watch.purple && reachOf(me, purple.centre) < purple.radius + 0.4 && !walled(purple.centre)) { watch.purple = true; takes({ kind: 'void', amount: 1100, from: player }); } } else watch.purple = false;
    if (atomic && atomic.phase === 'boom') { const d = Math.hypot(pos.x - atomic.centre.x, pos.z - atomic.centre.z), Rn = atomic.range > 0.5 ? 95 : 46; if (!watch.atomic && atomic.shockR > d && d < Rn + 4 && !walled(atomic.centre)) { watch.atomic = true; takes({ kind: 'nova', amount: 3200 * (1 - 0.6 * (d / Rn) ** 2), from: player }); } } else watch.atomic = false;
    const cut = cleave?.lastCut;
    if (cut && cut.id !== watch.cut) {
      watch.cut = cut.id;
      // (as Orvane's, king.js: the sheet crosses the line of him, feet to head, within his reach and the stroke's span)
      const n = cut.n, R = me.radius, sa = n.dot(sv.set(pos.x, pos.y + R, pos.z).sub(cut.eye)), sb = n.dot(sv.set(pos.x, pos.y + me.height - R, pos.z).sub(cut.eye));
      const mid = V().set(pos.x, pos.y + me.height * 0.5, pos.z).sub(cut.eye), along = mid.length(), ang = Math.atan2(mid.dot(cut.e2), mid.dot(cut.e1)), wide = 0.12 + Math.asin(Math.min(1, (R + me.height * 0.5 * Math.sqrt(Math.max(0, 1 - n.y * n.y))) / Math.max(along, 1e-3)));
      // (his thrown sun, if the line went through it as it flew: cut out of the air, DESIGN §3.4 `cutSun`)
      const sunCut = puppet ? false : rig.fight.cutSun(cut);
      seenCut = { id: cut.id, sa: +sa.toFixed(2), sb: +sb.toFixed(2), along: +along.toFixed(1), ang: +ang.toFixed(3), wide: +wide.toFixed(3), theta: +cut.theta.toFixed(3), reach: cut.reach, walled: walled(cut.eye), sunCut: Boolean(sunCut) };
      if ((sa * sb <= 0 || Math.min(Math.abs(sa), Math.abs(sb)) <= R) && along < cut.reach + R && ang > -wide && ang < cut.theta + wide && !walled(cut.eye)) { takes({ kind: 'slash', amount: 480, from: player, cut: true }); if (!sunCut) { rig.titan.wounds.cut(renderer, cut); cutsMade++; } }
    }
  }

  // ---- what he winds up, for Orvane's eyes (king.js `hazards`: `strikeIn`, `threats`; DESIGN §3.3's table) ----
  let moveN = 0, moveWas = 'walk';
  const fwd = V();
  const threat = (kind, at, o) => me.threats.push({ id: `h:${kind}:${moveN}`, kind, at, ...o });
  function publish() {
    const F = rig.fight, T = rig.titan, M = rig.moves, s = F.state, b = F.blow, now = M.now, tall = T.tall;
    if (s !== moveWas) { moveN++; moveWas = s; }
    me.strikeIn = null; me.threats.length = 0;
    const kingsNear = foes.filter((o) => o.king);
    if (!kingsNear.length) return;
    fwd.set(Math.sin(T.at.yaw), 0, Math.cos(T.at.yaw));
    if ((s === 'blow' || s === 'plant') && b?.lands && now?.id === b.id) {
      const eta = Math.max(0.02, (b.lands.t - now.time) / Math.max(0.2, b.rate ?? 1));
      if (s === 'blow') {
        const p = prey?.pos ?? pos, at = V().set(p.x, world.ground(p.x, p.z), p.z);
        if (prey?.king) me.strikeIn = { on: prey, kind: 'fist', eta, power: 0.3 };
        for (const k of kingsNear) threat('burst', k, { pos: at, radius: 0.55 * tall, eta, power: 0.3 });
      } else for (const k of kingsNear) threat('line', k, { pos: V().set(T.at.x, 0, T.at.z), dir: V().set(k.pos.x - T.at.x, 0, k.pos.z - T.at.z).normalize(), eta, power: 0.25 });
    }
    if (s === 'clap' && b && now?.id === b.id) {
      const cl = M.clapped?.(b.id), eta = Math.max(0.05, ((cl?.hit ?? now.time + 0.5) - now.time) / Math.max(0.2, b.rate ?? 1));
      for (const k of kingsNear) { const ex = k.pos.x - T.at.x, ez = k.pos.z - T.at.z, d = Math.hypot(ex, ez) || 1; if ((ex * fwd.x + ez * fwd.z) / d > Math.cos(0.6)) threat('shock', k, { pos: V().set(T.at.x, 0, T.at.z), radius: 3.4 * tall, eta, power: 0.35 }); }
    }
    const S = F.sun;
    if (S.mode === 'fly') for (const k of kingsNear) threat('burst', k, { pos: S.b.clone(), radius: 2.8 * (T.sunRadius ?? 1) * 1.2, eta: Math.max(0.05, S.T - S.t), power: 0.35 });
    else if (S.mode === 'down') for (const k of kingsNear) threat('burst', k, { pos: S.at.clone(), radius: 0.5 * tall, eta: 1.2, power: 0.4 });
    if (s === 'nova') {
      for (const k of kingsNear) threat('nova', k, { pos: S.at.clone(), radius: 4 * tall, eta: F.stage === 'black' ? 0.8 : 2, power: 1, sure: true });
      if (F.pulling.strength > 0) for (const k of kingsNear) threat('pull', k, { pos: S.at.clone(), radius: 7.5 * tall, eta: 0.6, power: 0.15 });
    }
  }

  // ===================================================================================== shown from another page (a puppet)
  // In a meadow shared with a friend (sandbox-boss-sync.js) he is fought on the page of whoever called him: whom he
  // fights, his life, his fight (titan-fight.js) and every front of it are there. On the other page he is drawn from
  // what that page says of him (`snap`, some 15 times a second): where he is and which way he faces; his walk, or the
  // move he is in and how far into it (played again here from his own moves, not sent as bones); his sun, where it is
  // and how it looks, the sky and the bend of his last; his end's dust; his life. What he does as it happens (his fist
  // landing, the crack, the clap, his thrown sun coming down and going off, his last let go, his steps) is told as it is
  // heard (`tell`), and seen and heard here from that. Nothing of him is decided here and nothing of his takes life
  // here: what he does to the friend is judged there and sent (`sb:boss-hurt`). What strikes him here is sent back
  // (`onPuppetHit`) and counted there, once; his black hole draws whoever plays here as it draws them there.
  const rn = (x, n = 100) => Math.round((Number.isFinite(x) ? x : 0) * n) / n;
  const r3 = (v) => [rn(v.x), rn(v.y), rn(v.z)];
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  /** What of `heard` is told the other page: each kept a second (the snap that carries it may be lost; the next has it). */
  const TOLD = new Set(['sunFist', 'sunRift', 'sunClap', 'novaBurst', 'novaStage', 'sunImpact', 'sunThrow', 'sunDraw', 'sunCut', 'sunRiftBurst', 'sunRoll', 'sunSwell', 'titanStep']);
  function tell(what, data) {
    if (puppet || !rig || phase === 'idle' || phase === 'fall' || !TOLD.has(what)) return;
    const F = rig.fight, d = {};
    for (const [k, v] of Object.entries(data ?? {})) d[k] = typeof v === 'number' ? rn(v) : v;
    // (which of his it was: his fist's, or his thrown sun's coming down; the crack's line; the way the clap went)
    if (what === 'sunFist') d.f = F.sun.mode === 'down' && F.sun.t === 0 ? 1 : 0;
    if (what === 'sunRift' && F.crack) { const c = F.crack.state; Object.assign(d, { x: rn(c.x), z: rn(c.z), dx: rn(c.dx, 1000), dz: rn(c.dz, 1000), len: rn(c.len), high: rn(c.high) }); }
    if (what === 'sunClap') d.yaw = rn(rig.titan.at.yaw, 1000);
    const now = performance.now();
    said.push({ n: ++saidN, w: what, d, at: now });
    while (said.length > 12 || (said.length && now - said[0].at > 1000)) said.shift();
  }
  /** What is said of him to the other page. */
  function snap() {
    const T = rig.titan, F = rig.fight, M = rig.moves, now = M.now, g = M.gait, S = F.sun, sk = F.sky, L = F.lens, P = F.pulling, du = F.dust, vo = F.voice, C = T.sunCast;
    const o = {
      st: phase, t: rn(t), life: rn(life / SUN.life, 1000), p: [rn(T.at.x), rn(T.at.z)], v: [rn(vel.x), rn(vel.z)], y: rn(T.at.yaw, 1000), fs: F.state,
      k: [rn(T.sunSize, 1000), rn(T.sunGlow), T.eclipse ? 1 : 0, rn(C.x), rn(C.y), rn(C.z), rn(C.w), rn(T.hot), rn(T.risen, 1000), rn(T.lift), rn(T.weighed)],
      g: g.on ? [rn(g.speed), rn(g.cruise)] : 0, mv: !g.on && now ? [now.id, rn(now.time, 1000), rn(M.rate, 1000)] : 0,
      zs: [rn(F.zoom), rn(F.shake)], ev: said.map((e) => [e.n, e.w, e.d]),
    };
    if (phase === 'fall' || phase === 'rise') o.c = [rn(come.x), rn(come.z), rn(come.yaw, 1000), ...r3(come.from)];
    // (his sun away from his neck: flying, as it was thrown; in his hands or over them, from him; else where it is)
    if (S.mode === 'fly') o.s = ['fly', rn(S.t, 1000), rn(S.T, 1000), ...r3(S.a), ...r3(S.b), ...r3(S.v0), ...r3(S.v1)];
    else if (S.mode === 'held' || S.mode === 'nova' || S.mode === 'met') o.s = [S.mode, ...r3(T.body.worldToLocal(sv.copy(S.at)))];
    else if (S.mode !== 'on') o.s = [S.mode, ...r3(S.at)];
    if (sk.k > 0.001 || sk.night > 0.001 || sk.disc > 0) o.sk = [rn(sk.k, 1000), rn(sk.col[0]), rn(sk.col[1]), rn(sk.col[2]), rn(sk.night, 1000), rn(sk.spin), rn(sk.disc, 1000)];
    if (L.power > 0) o.ln = [rn(L.radius), rn(L.power, 1000), rn(L.pull, 1000)];
    if (P.strength > 0) o.pu = [rn(P.strength), rn(P.reach)];
    if (F.ending >= 0) o.en = [rn(F.ending), rn(du.y), rn(du.band), du.k, rn(du.gone, 1000)];
    if (vo.on) o.vo = [rn(vo.x), rn(vo.y), rn(vo.z), rn(vo.k), vo.dark];
    return o;
  }
  /** (his black hole here, for whoever else is drawn by such things: entities.pulls) */
  const pPull = { at: null, reach: 0, strength: 0 }, vel = { x: 0, z: 0 };
  const pGv = V(), pHv = V();
  /** Where his sun is drawn, on a page he is drawn on: as he was told to have it. */
  const puppetSun = (head) => {
    const s = puppet?.sun;
    if (!s || s.mode === 'on') return;
    if (s.rel) rig.titan.body.localToWorld(head.copy(s.loc)); else head.copy(s.at);
    rig.fight.sun.at.copy(head);
  };
  /** The two small suns over his palms as he draws his sun down into them (titan-fight.js `palmsBy`), from the move as it plays here. */
  const puppetPalms = (palms) => {
    const M = rig.moves, now = M.now, cl = puppet?.o.fs === 'clap' && now ? M.clapped(now.id) : null;
    if (!cl || now.time >= cl.hit) { palms[0].r = palms[1].r = 0; return; }
    const r = cl.small * rig.titan.body.scale.x * Math.pow(smooth((now.time - cl.drain[0]) / (cl.drain[1] - cl.drain[0])), 0.6);
    for (let i = 0; i < 2; i++) { palms[i].r = M.palmAt(now.id, now.time, i, palms[i].at) ? r : 0; rig.titan.body.localToWorld(palms[i].at); }
  };
  /** How far on from what was said of him he is drawn (s): by how old it was as it came, and how long since; not known (an
   *  older page, or its clock not yet), a guess, and not far. His move, and his thrown sun, are played on as far (`lead`). */
  const puppetAhead = () => puppet.late == null ? Math.min(puppet.age + 0.1, 0.25) : Math.min(puppet.late + puppet.age, 0.6);
  const puppetLead = () => puppet.late == null ? Math.min(puppet.age, 0.3) : Math.min(puppet.late + puppet.age, 0.9);
  /** Where he is by now, on from what was said (`o`), into `out`: at how fast he was going; and in a move, as much more or
   *  less as the ground its own root takes him over bends from how fast it takes him now (a lunge of the move's own slows
   *  and stops as it does; one his fight drives him through goes on as it went). */
  function puppetAt(o, out) {
    const s = puppetAhead(), mv = Array.isArray(o.mv) ? o.mv : null, M = rig.moves;
    out.x = o.p[0] + puppet.vx * s + 0.25 * (puppet.ax ?? 0) * s * s; out.z = o.p[1] + puppet.vz * s + 0.25 * (puppet.az ?? 0) * s * s;
    if (!mv || puppet.late == null) return out;
    const [id, t0, rate] = mv, u = Math.min(puppetLead(), s) * rate, e = 1 / 30;
    const a = M.rootAt(id, t0), b = a && M.rootAt(id, t0 + u), a1 = a && M.rootAt(id, t0 + e);
    if (!b || !a1) return out;
    const dx = b[0] - a[0] - (a1[0] - a[0]) * u / e, dz = b[1] - a[1] - (a1[1] - a[1]) * u / e;
    const k = rig.titan.body.scale.x, c = Math.cos(o.y ?? 0), sn = Math.sin(o.y ?? 0);
    out.x += (dx * c + dz * sn) * k; out.z += (-dx * sn + dz * c) * k;
    return out;
  }
  const pTo = { x: 0, z: 0 };
  /** Drawn from `o` (a `snap` from the page he is fought on), heard `late` seconds after it was said (if that is known).
   *  Says whether he is (not before he is loaded here). */
  function puppetSet(o, late) {
    if (!ready || !o || !Array.isArray(o.p)) return false;
    if (!puppet) {
      // (his own here, called on this page: not drawn over)
      if (phase !== 'idle') return false;
      prep?.all();
      puppet = { o, at: performance.now(), age: 0, vx: 0, vz: 0, late: null, ox: 0, oz: 0, x: o.p[0], z: o.p[1], yaw: o.y ?? 0, lift: 0, size: 1, glow: 0, hand: null, shake: 0, zoom: 0, flyT: 0,
        seen: (o.ev ?? []).reduce((n, e) => Math.max(n, e[0]), 0), sun: { mode: 'on', rel: false, loc: V(), at: V(), locT: V(), atT: V() }, voice: { on: false, x: 0, y: 0, z: 0, k: 0, dark: 0 } };
      rig.titan.sunBy = puppetSun; rig.titan.palmsBy = puppetPalms; rig.fight.active = false;
    }
    // (how fast he is going, from one word of him to the next: drawn where he will be by now, not where he was)
    { const now = performance.now(), gap = (now - puppet.at) / 1000, was = puppet.o;
      if (Array.isArray(o.v)) {
        const vx = Number(o.v[0]) || 0, vz = Number(o.v[1]) || 0, sent = now / 1000 - (late ?? 0), gone = sent - (puppet.sent ?? -1);
        // (and, walking, how fast that was gathering or falling from the word before, by when each left: half of it is
        // taken to hold on, as his going eases into what it is going to)
        puppet.ax = puppet.az = 0;
        if (Number.isFinite(late) && was !== o && !o.mv && !was.mv && Array.isArray(was.v) && gone > 0.03 && gone < 0.5) {
          const ax = (vx - puppet.vx) / gone, az = (vz - puppet.vz) / gone, a = Math.hypot(ax, az), c = a > 40 ? 40 / a : 1;
          puppet.ax = ax * c; puppet.az = az * c;
        }
        puppet.vx = vx; puppet.vz = vz; puppet.sent = sent;
      } else if (was !== o && was.st !== 'fall' && o.st !== 'fall' && gap > 0.02 && gap < 0.5) { const vx = (o.p[0] - was.p[0]) / gap, vz = (o.p[1] - was.p[1]) / gap, sp = Math.hypot(vx, vz), k = sp > 40 ? 40 / sp : 1; puppet.vx = vx * k; puppet.vz = vz * k; } else if (gap >= 0.5) puppet.vx = puppet.vz = 0;
      puppet.at = now; puppet.age = 0; }
    puppet.o = o; puppet.late = Number.isFinite(late) ? late : null;
    // (where this word says he is by now, against where he is drawn: the gap kept, and let go of over a moment, not leapt)
    if (o.st !== 'fall') { puppetAt(o, pTo); puppet.ox = puppet.x - pTo.x; puppet.oz = puppet.z - pTo.z; }
    life = Math.min(1, Math.max(0, o.life ?? 1)) * SUN.life;
    const st = ['fall', 'rise', 'fight', 'set'].includes(o.st) ? o.st : 'fight', tNow = (o.t ?? t) + (puppet.late ?? 0);
    if (st !== phase) puppetTo(st, o); else if (Math.abs(t - tNow) > 0.3) t = tNow;
    me.alive = phase === 'fight' && life > 0 && !o.en;
    if (Array.isArray(o.zs)) { puppet.zoom = o.zs[0] ?? 0; puppet.shake = Math.max(puppet.shake, o.zs[1] ?? 0); }
    // (his sun: taken up at once where it has gone from one way of being to another; else eased to what is said)
    const s = Array.isArray(o.s) ? o.s : null, S = puppet.sun, mode = s ? String(s[0]) : 'on', fresh = mode !== S.mode;
    S.mode = mode; S.rel = mode === 'held' || mode === 'nova' || mode === 'met';
    if (mode === 'fly' && s.length >= 15) {
      const f = puppet.fly ??= { a: V(), b: V(), v0: V(), v1: V(), T: 1 };
      f.T = Math.max(0.05, s[2]); f.a.set(s[3], s[4], s[5]); f.b.set(s[6], s[7], s[8]); f.v0.set(s[9], s[10], s[11]); f.v1.set(s[12], s[13], s[14]);
      const flyT = Math.min(f.T, s[1] + (puppet.late ?? 0));
      if (fresh || Math.abs(puppet.flyT - flyT) > 0.12) puppet.flyT = flyT;
    } else if (s && s.length >= 4) { const T0 = S.rel ? S.locT : S.atT; T0.set(s[1], s[2], s[3]); if (fresh) (S.rel ? S.loc : S.at).copy(T0); }
    rig.fight.sun.mode = mode;
    const vo = Array.isArray(o.vo) ? o.vo : null, pv = puppet.voice;
    pv.on = Boolean(vo); if (vo) { pv.x = vo[0]; pv.y = vo[1]; pv.z = vo[2]; pv.k = vo[3]; pv.dark = vo[4]; }
    // (what he did as it happened, each once)
    if (phase !== 'idle' && phase !== 'fall') for (const e of o.ev ?? []) if (Array.isArray(e) && e[0] > puppet.seen) { puppet.seen = e[0]; puppetDid(String(e[1]), e[2] && typeof e[2] === 'object' ? e[2] : {}); }
    return true;
  }
  /** He goes on to `st` here, as he has there. */
  function puppetTo(st, o) {
    const c = Array.isArray(o.c) && o.c.length >= 6 ? o.c : null;
    if (c && phase === 'idle') { come.x = c[0]; come.z = c[1]; come.yaw = c[2]; come.y = world.ground(c[0], c[1]); come.from.set(c[3], c[4], c[5]); come.hollow = null; }
    if (st === 'fall') { if (phase !== 'idle' || !c) return; phase = 'fall'; t = (o.t ?? 0) + (puppet.late ?? 0); sealK = 0; heard('sunThrow', { T: Math.max(0.1, SUN.arrive.fall - t) }); return; }
    // (the second sun came down there: here, it comes down now, if it has not yet)
    if (phase === 'fall') { landShake = 2.4; land(); }
    else if (phase === 'idle') { if (c && st === 'rise') standAt(come, come.yaw); else standAt({ x: o.p[0], z: o.p[1] }, o.y ?? 0); if (st !== 'set') bandOf()?.card(true); }
    puppet.x = rig.titan.at.x; puppet.z = rig.titan.at.z; puppet.yaw = rig.titan.at.yaw; puppet.ox = puppet.oz = 0;
    phase = st; t = (o.t ?? 0) + (puppet.late ?? 0);
    if (st === 'fight') { rig.titan.dustTo(0, 1, false); entities.add(me); }
    else { me.alive = false; entities.remove(me); if (band) { band.clear(); bandOn = false; } }
  }
  /** Seen and heard here, as it happened there (`tell`). */
  function puppetDid(w, d) {
    heard(w, d);
    const T = rig.titan, tall = T.tall, x = Number(d.x) || 0, y = Number(d.y) || 0, z = Number(d.z) || 0, sl = rig.slam;
    if (!Number.isFinite(x + y + z) || (!('x' in d) && w !== 'sunRift')) return;
    const flash = (k, a, b, c = [1, 0.88, 0.62], al = 1.2) => fx.spawn({ kind: 6, x, y: y + k, z, life: 0.5, size: [a, b], colour: c, alpha: al });
    const out = (n, sp, up, life, size, colour, kind = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.4 + 0.6 * Math.random()); fx.spawn({ kind, x, y: y + 0.6, z, vx: Math.cos(a) * v, vy: up * Math.random(), vz: Math.sin(a) * v, life: life * (0.6 + 0.8 * Math.random()), size, colour, grav: kind === 1 ? -10 : 0, drag: kind === 2 ? 1.3 : 0.6, ...(kind === 2 ? { alpha: 0.4 } : {}) }); } };
    if (w === 'sunFist' && d.f) {
      // (his thrown sun comes down)
      sl.burst(x, y, z, THROWN_WIDE * T.sunRadius * 1.7, 50, 0.16 * tall, { frames: false, much: 0.5 }); flash(3, 20, 90); out(120, 40, 30, 1.6, [0.09, 0.03], [1, 0.7, 0.2]); out(40, 20, 6, 4, [2.5, 12], [0.2, 0.16, 0.13], 2);
    } else if (w === 'sunFist') {
      sl.burst(x, y, z, 1.3 * tall, 60, 0.2 * tall); out(22, 4, 3, 2, [1.6, 5], [0.5, 0.42, 0.36], 2);
    } else if (w === 'sunRift' && Number(d.len) > 0) {
      rig.fight.crack?.begin(Number(d.x) || 0, Number(d.z) || 0, Number(d.dx) || 0, Number(d.dz) || 1, Number(d.len), Number(d.high) || 1.5 * tall);
    } else if (w === 'sunClap') {
      sl.frames?.(x, y, z, 0.3 * tall); sl.burst(x, y, z, 1, 120, 0.22 * tall, { frames: false, much: 0.7, scorch: false }); rig.shock.go(x, y, z, 0.8); flash(0, 10, 70, [1, 0.9, 0.66], 1.3);
      const yaw = Number(d.yaw) || 0, dx = Math.sin(yaw), dz = Math.cos(yaw);
      for (let i = 0; i < 160; i++) { const a = (Math.random() * 2 - 1) * 0.55, c = Math.cos(a), sn = Math.sin(a), vx = dx * c + dz * sn, vz = dz * c - dx * sn, sp = 88 * (0.5 + 0.6 * Math.random()); fx.spawn({ kind: i % 4 ? 1 : 0, x, y: y + 3 * (Math.random() - 0.5), z, vx: vx * sp, vy: -14 + 20 * Math.random(), vz: vz * sp, life: 0.5 + 0.8 * Math.random(), size: i % 4 ? [0.22, 0.04] : [2.4, 0.5], colour: [1, 0.66 + 0.25 * Math.random(), 0.22], grav: -6, drag: 0.8 }); }
    } else if (w === 'novaBurst') {
      sl.burst(x, y, z, 1, 1, 0.9 * tall, { frames: false, much: 2.5, scorch: false }); sl.frames?.(x, y, z, 1.2 * tall, true); rig.shock.go(x, y, z, 1.05); flash(0, 30, 260, [1, 0.92, 0.72], 1.5); out(200, 70, 60, 1.6, [0.3, 0.05], [1, 0.8, 0.4]);
    } else if (w === 'sunImpact' && (Number(d.R) || 0) >= 6) {
      // (his fallen sun goes off; or the pieces of one cut apart)
      sl.burst(x, y, z, 1.9 * tall, 70, 0.34 * tall, { much: 1.7 }); flash(3, 22, 150, [1, 0.9, 0.68], 1.4); out(120, 60, 40, 1.8, [0.22, 0.04], [1, 0.8, 0.3]);
    } else if (w === 'sunImpact') {
      out(40, 14, 5, 1.6, [1.8, 6.5], [0.56, 0.47, 0.38], 2); // (he comes down out of the air)
    } else if (w === 'novaStage' && d.what && d.what !== 'blue') {
      const c = { red: [1, 0.2, 0.05], white: [1, 1, 1], neutron: [0.5, 0.7, 1], black: [1, 0.8, 0.5] }[d.what] ?? [1, 1, 1];
      flash(0, tall * 0.3, tall * (d.what === 'black' ? 1.2 : 2.4), c, 1.3);
      if (d.what === 'black') sl.frames?.(x, y, z, 0.3 * tall);
    } else if (w === 'titanStep' && y >= (world.water ?? -1e9)) {
      const k = Number(d.k) || 0.7;
      out(Math.round(6 + 12 * k), 9, 5, 1, [0.16, 0.04], [1, 0.7, 0.18]); out(Math.round(8 + 10 * k), 6, 3, 1.6, [1.6, 5.5], [0.56, 0.47, 0.38], 2);
    }
  }
  /** A frame of him here, drawn from what was said (after his coming down, which is played here as there). */
  function puppetTick(dt, pace) {
    const o = puppet.o, { titan: T, moves: M, skin, slam, shock, fight: F } = rig, step = dt * pace;
    puppet.age += dt;
    // where he is: where he was said to be, run on by how fast he was going there for as long as the word of him is old
    // (through Patch's room some 300-400 ms, and at a run he covers 25 m a second), the gap from where he was drawn as the
    // word came let go of over a moment; a jump of metres is taken at once
    if (o.st !== 'fall') {
      const k = 1 - Math.exp(-dt * 24);
      puppetAt(o, pTo);
      if (Math.hypot(puppet.ox, puppet.oz) > 14) { puppet.ox = puppet.oz = 0; puppet.yaw = o.y; }
      else { const g = Math.exp(-dt * 9); puppet.ox *= g; puppet.oz *= g; puppet.yaw += wrapA((o.y ?? 0) - puppet.yaw) * k; }
      puppet.x = pTo.x + puppet.ox; puppet.z = pTo.z + puppet.oz;
    }
    // his body: his walk, at the pace he goes there; or the move he is in, kept to how far into it he is there
    const w = rig.walk.stride, mv = Array.isArray(o.mv) ? o.mv : null;
    if (Array.isArray(o.g)) {
      if (!M.gait.on && M.has(w.idle) && M.has(w.walk)) M.stride(w.idle, w.walk);
      M.gait.pick = 0.35; M.gait.cruise = o.g[1] || 1; M.gait.want = o.g[0] || 0;
    } else if (mv && M.has(mv[0])) {
      const [id, at, rate] = mv, want = at + puppetLead() * rate, now = M.now;
      if (M.gait.on || !now || now.id !== id) M.play(id, rate, o.fs === 'blow' || o.fs === 'plant' ? M.lands(id) : null, Math.max(0, want));
      else { const off = want - now.time; if (Math.abs(off) > 0.3) M.seek(want); M.rate = Math.max(0, rate * (1 + Math.max(-0.5, Math.min(0.5, off * 2)))); }
    } else if (mv && !puppet.asked?.has(mv[0])) { (puppet.asked ??= new Set()).add(mv[0]); M.ensure(mv[0]).catch(() => {}); }
    // his look: his sun, his seams, how far he has risen from the ground, how bent under the Gaze
    const L = Array.isArray(o.k) ? o.k : [], k = 1 - Math.exp(-dt * 18);
    puppet.size += ((L[0] ?? 1) - puppet.size) * (puppet.sun.mode === 'down' ? k : 1); puppet.lift += ((L[9] ?? 0) - puppet.lift) * k;
    T.sunSize = puppet.size; T.sunGlow = L[1] ?? 1; T.eclipse = Boolean(L[2]); T.sunCast.set(L[3] ?? 0, L[4] ?? 0, L[5] ?? 0, L[6] ?? 0); T.hot = L[7] ?? 1; T.risen = L[8] ?? 0; T.lift = puppet.lift; T.weighed = L[10] ?? 0;
    // his sun: flying as it was thrown; else eased to where it was said to be
    const S = puppet.sun;
    if (S.mode === 'fly' && puppet.fly) {
      const f = puppet.fly; puppet.flyT = Math.min(f.T, puppet.flyT + step);
      const u = puppet.flyT / f.T, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * f.T, h2 = -2 * u3 + 3 * u2, h3 = (u3 - u2) * f.T;
      S.at.set(0, 0, 0).addScaledVector(f.a, h0).addScaledVector(f.v0, h1).addScaledVector(f.b, h2).addScaledVector(f.v1, h3); S.rel = false;
      for (let i = 0; i < 3; i++) fx.spawn({ kind: 1, x: S.at.x, y: S.at.y, z: S.at.z, vx: 6 * (Math.random() - 0.5), vy: 6 * (Math.random() - 0.5), vz: 6 * (Math.random() - 0.5), life: 0.35 + 0.3 * Math.random(), size: [0.3, 0.05], colour: [1, 0.7, 0.25], grav: 0, drag: 1 });
    } else if (S.rel) S.loc.lerp(S.locT, k);
    else S.at.lerp(S.atT, k);
    // the sky his sun gives, and the black hole's bend
    const sk = Array.isArray(o.sk) ? o.sk : null, Sk = F.sky, Ln = F.lens, ln = Array.isArray(o.ln) ? o.ln : null;
    if (sk) { Sk.k = sk[0]; Sk.col[0] = sk[1]; Sk.col[1] = sk[2]; Sk.col[2] = sk[3]; Sk.night = sk[4]; Sk.spin = sk[5]; Sk.disc = sk[6]; } else { Sk.k = 0; Sk.night = 0; Sk.spin = 0; Sk.disc = 0; }
    Ln.at = F.sun.at; if (ln) { Ln.radius = ln[0]; Ln.power = ln[1]; Ln.pull = ln[2]; } else Ln.power = 0;
    // his black hole draws whoever plays here (and others, by their own code), as it draws them there
    const pu = Array.isArray(o.pu) ? o.pu : null;
    pPull.at = F.sun.at; pPull.strength = pu ? pu[0] : 0; pPull.reach = pu ? pu[1] : 0;
    if (entities.pulls) { const i = entities.pulls.indexOf(pPull); if (pPull.strength > 0 && i < 0) entities.pulls.push(pPull); else if (pPull.strength <= 0 && i >= 0) entities.pulls.splice(i, 1); }
    if (pPull.strength > 0 && player.alive !== false && pPull.reach > 0) {
      const f = walker.feet, ex = F.sun.at.x - f.x, ez = F.sun.at.z - f.z, d = Math.hypot(ex, ez), near = pPull.reach * PULL_NEAR;
      const reach = 1 - Math.min(1, Math.max(0, (d - near) / Math.max(1, pPull.reach - near)));
      if (d > 0.3 * T.tall && reach > 0) { const v = pPull.strength * reach * step; f.x += (ex / d) * v; f.z += (ez / d) * v; }
    }
    // a frame of him
    puppet.shake = Math.max(0, puppet.shake - dt * 1.8);
    const en = Array.isArray(o.en) ? o.en : null, alive = en ? Math.max(0, 1 - en[0] / 1.8) : 1, still = en ? 1 - smooth(en[0] / 1.1) : 1;
    const worn = 1 - life / SUN.life;
    T.wounds.hot = (2 - (1 - worn)) * alive;
    heat += ((en ? 0 : Math.min(1, worn * 1.5)) - heat) * Math.min(1, dt * 0.5);
    slam.update(step, dt, camera); shock.update(step, dt, camera);
    if (F.crack?.on) F.crack.update(step);
    T.watch = false; T.at.x = puppet.x; T.at.z = puppet.z; T.at.yaw = puppet.yaw;
    T.update(step * still, camera, null); rig.body.update(); skin.update(step * still, heat, camera);
    // (the fist he winds up, hot, as the move he is in comes to where it lands)
    const now = M.now, Ld = (o.fs === 'blow' || o.fs === 'plant') && now && !M.gait.on ? M.lands(now.id) : null;
    if (Ld && now.time < Ld.t) { puppet.hand = Ld.hand === 'l' ? 'hand_l' : 'hand_r'; puppet.glow = Math.max(puppet.glow, Math.pow(Math.min(1, now.time / Math.max(0.01, Ld.t)), 1.2)); }
    else puppet.glow = Math.max(0, puppet.glow - dt * 2.4);
    if (puppet.hand && puppet.glow > 0.004) { const a = T.bones[puppet.hand], b = T.bones[puppet.hand === 'hand_l' ? 'hand_r' : 'hand_l']; a.getWorldPosition(pGv); b?.getWorldPosition(pHv); T.fistAt?.(pGv, puppet.glow, b ? pHv : null, 0.55 * puppet.glow); }
    else if (puppet.hand) { T.fistAt?.(pGv, 0); puppet.hand = null; }
    pos.x = wrote.x = T.at.x; pos.z = wrote.z = T.at.z; pos.y = wrote.y = world.ground(pos.x, pos.z) + T.lift;
    me.radius = 0.16 * T.tall; me.height = 0.95 * T.tall;
    me.strikeIn = null; me.threats.length = 0;
    // his rising out of the pool, his sinking into the ground, his end's dust
    const g = world.ground(pos.x, pos.z), top = g + 1.42 * T.tall;
    if (phase === 'rise') { const u = Math.min(1, t / SUN.arrive.rise), kk = 1 - (1 - u) ** 2; T.dustTo(g - 2 + (top + 4 - g) * kk, 0.12 * T.tall, true); }
    else if (phase === 'set') T.dustTo(top + 2 - (top + 4 - g) * Math.min(1, t / SUN.set.takes), 0.12 * T.tall, true);
    else if (en) { T.dustTo(en[1], en[2], en[4] > 0); T.shadow = en[4] < 0.3; skin.crumble(step, en[1], en[2], en[3]); }
    // the friend's own great spells on him, here (what they do is counted there)
    if (live()) watchSpells(step);
    // his band: up while he fights
    const on = phase === 'fight' && me.alive, B = on ? bandOf() : band;
    if (B) { if (on !== bandOn) { bandOn = on; B.show(on); } if (on) B.life(life / SUN.life); }
  }
  /** A blow landing on him here, where he is only drawn: shown, and sent to be counted where he is fought. */
  function puppetTakes(h) {
    if (h.kind === 'time') return;
    api.onPuppetHit?.(h);
    const kind = kindOf(h), a = (h.amount ?? 0) * (SUN.resist[kind] ?? 1);
    if (a < 4) return;
    if (!h.dot && h.spell !== 'rose') rig.titan.strike(Math.min(1, 0.3 + a / 400));
    if ((kind === 'shrine' || kind === 'slash') && !h.cut && clock - cutAt > 0.4) { cutAt = clock; cutAcross(h.dir); }
  }
  /** Let go here: drawn no more, put back as he was. */
  function puppetOff() {
    if (!puppet) return;
    puppet = null;
    if (rig) { rig.titan.sunBy = sunBy0; rig.titan.palmsBy = palmsBy0; rig.titan.fistAt?.(pGv, 0); }
    const i = entities.pulls?.indexOf(pPull) ?? -1; if (i >= 0) entities.pulls.splice(i, 1);
    pPull.strength = 0;
  }
  const endOf = () => (puppet ? (Array.isArray(puppet.o.en) ? puppet.o.en[0] : -1) : rig.fight.ending);

  /** How much of a shake or a bend of the eye from him is felt here: all of it near him, less the further off he is. */
  const eye = V(), felt = () => { const d = camera.position.distanceTo(eye.set(pos.x, pos.y + 0.6 * me.height, pos.z)); return 1 / (1 + Math.max(0, d - 60) / 60); };
  const eclipsed = () => (kings?.presence?.want?.eclipse ?? 0) > 0.2;
  let landShake = 0, warmed = false;

  const api = {
    get entity() { return me; }, get ready() { return ready; }, get failed() { return failed; }, whenReady, get phase() { return phase; }, get rig() { return rig; }, get prey() { return prey; },
    get titan() { return rig?.titan ?? null; }, get fight() { return rig?.fight ?? null; },
    get life() { return life; }, set life(v) { life = Math.max(0, Math.min(SUN.life, v)); },
    /** Whether his thrift is on (DESIGN §3.5); how many cuts have been drawn into him since he came (for the checks). */
    get thrifty() { return thrifty; }, get cuts() { return cutsMade; }, landCost, get seenCut() { return seenCut; },
    /** (for the checks) whether the Abyss holds him, or he reels from it. */
    get overrun() { return overrun > 0; }, get dazed() { return daze > 0; },
    get band() { return band; },
    summon, call, clear, cancel: clear,
    /** (a meadow shared with a friend: sandbox-boss-sync.js) What is said of him to the other page; drawn from it there; and let go. */
    snap: () => snap(), puppet: (o, late) => puppetSet(o, late), unpuppet: () => { if (puppet) clear(); }, get puppeted() { return Boolean(puppet); }, onPuppetHit: null,
    /** The seal held (spells.js): how far it is broken (0 to 1; 0, let go), where they stand, and the way they look. */
    seal(k, feet, yaw) { sealK = phase === 'idle' ? k : 0; if (feet) { sealAt.x = feet.x; sealAt.z = feet.z; sealAt.yaw = yaw; } },
    get sealK() { return sealK; },
    /** The seal held: he is being made ready (boss-prep.js, begun as he was loaded, his seal first taken up; a little a frame in `update`). */
    warm() { if (rig) warmed = true; },
    /** (for the checks) how far his making ready has got. */
    get prepIs() { return prep?.is ?? null; },
    get warmed() { return warmed; },
    /** For the page and the eye: the world's pace in his fist's frames; his bend of the eye; his shake, felt from here. */
    get pace() { return phase === 'idle' || phase === 'fall' ? 1 : rig.slam.pace; },
    get fov() { return phase === 'idle' || phase === 'fall' ? 0 : ((puppet ? puppet.zoom : rig.fight.zoom) + rig.shock.fov) * felt(); },
    get shake() { return phase === 'idle' ? 0 : phase === 'fall' ? landShake : ((puppet ? puppet.shake : rig.fight.shake) + rig.shock.shake + landShake) * felt(); },
    get audio() { if (phase === 'idle' || phase === 'fall') return {}; const F = rig.fight; return { titanSun: endOf() > 1.8 ? null : puppet ? puppet.voice : F.voice, titanBody: life > 0 ? rig.skin.voice : null }; },
    cue(what, o) {
      // (the Gaze: a beat of it lands on him, and he is driven down)
      if (what === 'gaze' && (o?.what === 'pulse' || o?.what === 'wake') && live() && gaze && off(gaze.ground) < gaze.foot) rig.fight.press?.();
    },
    update(dt, pace = 1) {
      thrifty = phase !== 'idle' && (low() || others());
      embers = Math.min(SUN.thrift.embers, embers + dt * SUN.thrift.embers);
      landShake = Math.max(0, landShake - dt * 2.5);
      prep?.step();
      if (phase === 'idle' || !rig) return;
      const { titan, fight, walk, skin, slam, shock } = rig;
      t += dt * pace;
      clock += dt;
      // ---- his coming: the second sun falls ----
      if (phase === 'fall') {
        if (come.hollow && !come.hollow.done) come.hollow.work(1.2);
        const u = Math.min(1, t / SUN.arrive.fall), e = u * u;
        come.sun.copy(come.from).lerp(sv.set(come.x, come.y, come.z), e);
        const n = thrifty ? 3 : 6;
        for (let i = 0; i < n; i++) fx.spawn({ kind: 0, x: come.sun.x + fx.rnd(2.5), y: come.sun.y + fx.rnd(2.5), z: come.sun.z + fx.rnd(2.5), vx: fx.rnd(3), vy: 6 + 6 * Math.random(), vz: fx.rnd(3), life: 0.6 + 0.5 * Math.random(), size: [3 + 2 * Math.random(), 0.5], drag: 1.4 });
        fx.spawn({ kind: 6, x: come.sun.x, y: come.sun.y, z: come.sun.z, life: 0.07, size: [16, 16], colour: [1, 0.78, 0.42], alpha: 1 });
        if (u >= 1) { landShake = 2.4; land(); }
        return;
      }
      // (drawn from another page: what was said of him, and nothing decided here)
      if (puppet) { puppetTick(dt, pace); return; }
      // (moved by something else since he was last written, a domain's wall: he goes where he was put)
      if (pos.x !== wrote.x || pos.z !== wrote.z) { titan.at.x += pos.x - wrote.x; titan.at.z += pos.z - wrote.z; }
      // (what was kept for him in stopped time, given now, one blow after another)
      if (kept.length && (!time || time.phase === 'idle')) give(kept[0].amount, kept.shift());
      overrun = Math.max(0, overrun - dt); daze = Math.max(0, daze - dt * pace);
      // ---- whom he fights ----
      foes.length = 0;
      const cands = [];
      for (const o of entities.list) {
        if (o === me || !o.alive || !o.takes || o.faction === 'debris' || !entities.hostile(me, o)) continue;
        foes.push(o);
        if (o.felled || o.knocked) continue;
        const d = Math.hypot(o.pos.x - pos.x, o.pos.z - pos.z) - (o.radius ?? 0);
        if (d < SUN.range) cands.push({ o, d });
      }
      if (live()) ({ prey, held } = choosePrey(cands, prey, held, dt, grudge)); else prey = null;
      alone = prey || phase !== 'fight' ? 0 : alone + dt;
      if (prey) { aimAt.x = prey.pos.x; aimAt.z = prey.pos.z; aimAt.r = prey.radius ?? 0; } else { aimAt.x = titan.at.x + Math.sin(titan.at.yaw); aimAt.z = titan.at.z + Math.cos(titan.at.yaw); aimAt.r = 0; }
      fight.active = phase === 'fight' && Boolean(prey) && me.alive && bound <= 0 && overrun <= 0 && daze <= 0;
      // (the Gaze over him weighs on him, and slows him)
      const under = Boolean(gaze) && gaze.phase === 'open' && live() && off(gaze.ground) < gaze.foot, want = under ? Math.min(1, gaze.strength * 1.15) : 0;
      weighK += (want - weighK) * Math.min(1, dt * (want > weighK ? 4 : 2.5));
      fight.weight = weighK;
      bound = Math.max(0, bound - dt); if (bound <= 0) boundStill = false;
      const frozen = bound > 0 || boundStill;
      const step = frozen ? 0 : dt * pace * me.status.pace * (1 - 0.55 * weighK);
      if (phase === 'fight') watchSpells(boundStill ? 0 : dt * pace * me.status.pace);
      // ---- a frame of him ----
      if (fight.active) walk.update(step);
      fight.update(step);
      const end = fight.ending, alive = end < 0 ? 1 : Math.max(0, 1 - end / 1.8), motion = step * fight.still;
      slam.update(dt * pace, dt, camera); shock.update(dt * pace, dt, camera);
      const whom = !frozen && prey ? (prey.aim?.(chest) ?? chest.set(prey.pos.x, prey.pos.y + 1.2, prey.pos.z)) : null;
      titan.update(motion, camera, whom); rig.body.update(); skin.update(motion, heat, camera);
      if (end >= 0) { const dd = fight.dust; skin.crumble(dt * pace, dd.y, dd.band, dd.k); }
      const worn = 1 - life / SUN.life;
      titan.wounds.hot = (2 - (1 - worn)) * alive;
      heat += ((end >= 0 ? 0 : Math.min(1, worn * 1.5)) - heat) * Math.min(1, dt * 0.5);
      // (his black hole draws others, by their own code: entities.pulls)
      if (entities.pulls) { const P = fight.pulling, i = entities.pulls.indexOf(P); if (P.strength > 0 && i < 0) entities.pulls.push(P); else if (P.strength <= 0 && i >= 0) entities.pulls.splice(i, 1); }
      // (how fast he goes over the ground, for a friend's page: he is drawn there where he will be by the time it is told)
      if (dt > 1e-4) { const k = Math.min(1, dt * 20), vx = (titan.at.x - pos.x) / dt, vz = (titan.at.z - pos.z) / dt, sp = Math.hypot(vx, vz), c = sp > 40 ? 40 / sp : 1; vel.x += (vx * c - vel.x) * k; vel.z += (vz * c - vel.z) * k; }
      pos.x = wrote.x = titan.at.x; pos.z = wrote.z = titan.at.z; pos.y = wrote.y = world.ground(pos.x, pos.z) + titan.lift;
      me.radius = 0.16 * titan.tall; me.height = 0.95 * titan.tall;
      const g = world.ground(pos.x, pos.z), top = g + 1.42 * titan.tall;
      // ---- he rises out of the pool the sun left: made of it from his feet up ----
      if (phase === 'rise') {
        const u = Math.min(1, t / SUN.arrive.rise), k = 1 - (1 - u) ** 2;
        titan.dustTo(g - 2 + (top + 4 - g) * k, 0.12 * titan.tall, true);
        if (u >= 1) begin();
      }
      if (phase === 'fight' && !frozen) publish(); else { me.strikeIn = null; me.threats.length = 0; }
      // ---- his band: up while he fights someone ----
      const on = phase === 'fight' && me.alive && Boolean(prey), B = on ? bandOf() : band;
      if (B) { if (on !== bandOn) { bandOn = on; B.show(on); } if (on) B.life(life / SUN.life); }
      // ---- no one left: he waits, then sets, sinking into the ground ----
      if (phase === 'fight' && me.alive && alone >= SUN.set.after) { phase = 'set'; t = 0; me.alive = false; entities.remove(me); fight.active = false; if (band) { band.clear(); bandOn = false; } }
      if (phase === 'set') {
        const u = Math.min(1, t / SUN.set.takes);
        titan.dustTo(top + 2 - (top + 4 - g) * u, 0.12 * titan.tall, true);
        if (u >= 1) clear();
        return;
      }
      // (his end, run: then he is gone from the meadow, and the day is back)
      if (end >= 0 && band && bandOn) { band.clear(); bandOn = false; }
      if (end >= SUN.gone) clear();
    },
    post(post, now) {
      // (the seal held, and the sun falling: a second sun over where he will come down, rising from the horizon as the
      // seal breaks, then coming down; under Orvane's eclipse, none: his own is the only light)
      if (phase === 'idle' || phase === 'fall') {
        const u = Math.min(1, t / SUN.arrive.fall), k = phase === 'fall' ? 0.5 * Math.min(1, (1 - u) / 0.25) : 0.5 * sealK;
        if (k > 0.002 && !eclipsed()) {
          if (phase === 'fall') starDir.copy(come.sun).sub(camera.position).normalize();
          else starDir.set(Math.sin(sealAt.yaw), 0.02 + 0.2 * sealK, Math.cos(sealAt.yaw)).normalize();
          world.star(k, starDir, [1, 0.72, 0.36], 0, 0, 0.035);
          starOn = true;
        } else if (starOn) { world.star(0); starOn = false; }
        return;
      }
      if (!rig) return;
      const { titan, fight, skin, hole } = rig, S = fight.sky, L = fight.lens;
      // (under Orvane's eclipse his sun is the only light: he leaves the sky to it, but for his last)
      const hush = eclipsed() && (puppet ? puppet.o.fs : fight.state) !== 'nova' ? 0 : 1, k = S.k * hush, night = Math.min(S.night, SUN.dusk) * hush;
      if (k > 0.001 || night > 0.001) {
        starDir.set(fight.sun.at.x, fight.sun.at.y, fight.sun.at.z).sub(camera.position);
        const far = starDir.length(); starDir.normalize();
        world.star(k, starDir, S.col, night, S.spin, Math.atan(L.radius * 1.3 / Math.max(1, far)));
        starOn = true;
      } else if (starOn) { world.star(0); starOn = false; }
      hole.update(fight.sun.at, L.power > 0 ? L.radius : 0, S.disc, S.spin, camera);
      if (L.power > 0) post.hole(camera, L.at, L.radius, L.power, L.pull, 0, [1, 0.5, 0.16]);
      post.aura(camera, titan.chest, titan.tall, fight.aura, fight.auraCol, now);
      // (thrift: no haze of his own with another boss up, or on a low setting)
      const alive = Math.max(0, 1 - Math.max(0, endOf()) / 1.8);
      if (!thrifty) post.haze(camera, skin.haze, alive * (0.85 + 0.35 * heat), now);
    },
  };
  return api;
}
