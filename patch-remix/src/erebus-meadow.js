// Erebus, the Night That Follows, in the sandbox's meadow: called from the book (spells.js `erebus`: a seal held until it
// breaks), as Hyperion is (sun.js). His fight is blendi's (night-boss.js, ported from blendi/small-magic 2.17.30, where
// he had only a dev link, `?sandbox&boss=night`): his coming, the day going down to his night and his blood moon, every
// move he has, his three parts and his end. Here it is given a port onto the meadow (night-boss.js `meadow`).
//
// He is an entity among the others ('wild', a boss): he hunts whoever is nearest that he is against (you, Varuun,
// Orvane, Hyperion, a tamed ally, a friend's wizard), and keeps to it unless another is much nearer a while or has hurt
// him more of late (as Hyperion chooses: sun.js `choosePrey`). His blows land on whoever he hunts through its own
// `takes` (`strike`), and what of them is wide reaches whoever else stands in it (`splash`); on you they are blows your
// shield meets and a dash slips. Whatever strikes him in the meadow comes to his `takes` and is weighed into his own
// life (the meadow's units to his: `EREBUS_MEADOW.k`); what his fight answers itself (your Zenith's eclipse, a Cleave
// across his moon, your stars against his, an Explosion his hole swallows) it answers on hooks chained onto the
// meadow's own, and is not taken twice.
//
// Whoever brings him down, he falls and the day comes back; with no one left to fight a while (you felled and none else
// near) he goes, and it comes back too. R puts everything back at once. Nothing of him is fetched at the sandbox's load:
// his body, his code and his sky are loaded the first time his seal is in hand (main.js `wakeNights`), and built while
// it is held (`prep`, a thing a frame). One of him at a time: Hyperion, Orvane and Varuun may all be up with him.
import * as THREE from 'three';
import { createNightBoss, NIGHT_BOSS } from './night-boss.js';
import { createPrep, breath } from './boss-prep.js';
import { readyDials } from './great-shield.js';
import { createShock } from './titan-shock.js';
import { createBossTheme, NIGHT } from './music.js';
import { createStatus, reachOf, segReachOf } from './entities.js';
import { track } from './telemetry.js';

/**
 * His life in the meadow's units (as Orvane's), and so what of the meadow's blows is his (`k`, his life being his own
 * fight's); how far he looks for a foe (m); what of his blows' weight reaches you here (you have two dashes and the
 * shield, not his fight's three and his guard), and what reaches another, as so many times what it would take from you
 * (a boss's life is some thirty of yours); how much nearer another foe must be (a share) and for how long (s) before he
 * turns to it; how long what hurt him is remembered (s) and how much nearer that makes whoever did it seem; with no one
 * to fight, how long he waits before he goes (s); after his end, how long until the day is whole and he is gone (s).
 */
export const EREBUS_MEADOW = {
  life: 3000, get k() { return NIGHT_BOSS.health / this.life; }, range: 140, toYou: 0.8, toOther: 10,
  stick: { nearer: 0.2, for: 1.5 }, grudge: { lasts: 10, most: 0.35, full: 600 },
  alone: 6, gone: 9.5, left: 7,
  /** What of the meadow's he answers on his own hooks (night-boss.js), and so is not taken again from his capsule. */
  own: new Set(['zenith', 'constellation']),
  /** What his blows are made of, to another (adaptation.js PHENOMENA): by the move that lands. */
  made: { swipe: 'impact', leap: 'impact', smash: 'impact', dive: 'impact', flick: 'impact', scare: 'impact', reap: 'slash', wave: 'slash', bolt: 'blast', star: 'blast', rock: 'blast', moon: 'blast', moonfall: 'blast', collapse: 'gravity', eclipse: 'fire', corona: 'fire', ray: 'fire' },
};
/** How long the seal is held before it breaks (s): spells.js. */
export const NIGHT_SEAL = 2.4;

/** Whom he hunts (pure, as sun.js `choosePrey`): `cands` { o, d }, whom he hunts now, how long another has been much nearer. */
export function chooseNightPrey(cands, prey, held, dt, grudge = () => 0) {
  let best = null, bd = Infinity, mine = Infinity;
  for (const c of cands) { const d = c.d * (1 - grudge(c.o)); if (c.o === prey) mine = d; if (d < bd) { bd = d; best = c.o; } }
  if (!best) return { prey: null, held: 0 };
  if (!prey || mine === Infinity) return { prey: best, held: 0 };
  if (best === prey || bd > mine * (1 - EREBUS_MEADOW.stick.nearer)) return { prey, held: 0 };
  held += dt;
  return held >= EREBUS_MEADOW.stick.for ? { prey: best, held: 0 } : { prey, held };
}

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export function createNights({ renderer, scene, camera, world, air, fx, walker, entities, player, me: mine = null, spells = {}, cast = null, time = null, fire = null, ruin = null, sound = null, grade = null, hud = null, withMusic = false, compile = null, draw = null, body }) {
  const V = () => new THREE.Vector3();
  const M = EREBUS_MEADOW, B = NIGHT_BOSS;
  /** 'idle' (not in the meadow), 'fight' (called: coming, then fighting), 'end' (fallen or gone; the day coming back). */
  let phase = 'idle', ready = false, failed = false, night = null, shock = null, figure = null, theme = null;
  let hp = B.health, prey = null, held = 0, alone = 0, clock = 0, since = 0, endT = 0, how = '', sealK = 0, warmed = false, paused = false, musicOn = true;
  const hurtBy = new Map();
  const pos = new THREE.Vector3(0, -500, 0), chestV = V();
  const status = createStatus();
  // (the Abyss over him and briars round him: he does nothing while they hold him, and a while after)
  let overrun = 0, daze = 0, bound = 0;

  // ---- him, as the meadow has him ----
  const E = {
    name: B.name, faction: 'wild', boss: true, night: true, alive: false, solid: true, radius: 0.7, height: 2.9, status,
    get pos() { return pos; },
    /** Where what is aimed at him goes: his chest. */
    aim(out = V()) { const c = night?.chest; return c ? out.copy(c) : out.set(pos.x, pos.y + 0.6 * E.height, pos.z); },
    head(out = V()) { return out.set(pos.x, pos.y + E.height * 0.95, pos.z); },
    get airborne() { return (night?.at.lift ?? 0) > 2; },
    get life() { return hp * (M.life / B.health); }, get most() { return M.life; },
    strikeIn: null, threats: [],
    takes: (h) => takes(h),
    voidHit: (o) => { if (!E.alive) return; overrun = 0.25; takes({ kind: 'void', amount: o?.first ? (o.full ? 180 : 240) : 45 * (o?.dt ?? 0), from: player }); },
    voidOver: (o) => { overrun = 0; if (!o?.gone && E.alive) daze = Math.max(daze, o?.full ? Math.min(3.4, 1.8 + (o.lasted ?? 0) * 0.15) : 2); },
    bind: () => { if (E.alive) bound = 0.25; },
    unbind: (o) => { if (bound <= 0) return; bound = 0; if (!o?.gone && E.alive) daze = Math.max(daze, o?.broke ? 3 : 0.9); },
    breaksOut: false, spared: false,
    /** On a friend's page, drawn from theirs: what strikes him here is sent there (sandbox-boss-sync.js). */
    onPuppetHit: null,
  };
  const grudge = (o) => { const l = hurtBy.get(o); if (!l) return 0; let n = 0; for (const [at, a] of l) if (clock - at < M.grudge.lasts) n += a; return Math.min(M.grudge.most, (M.grudge.most * n) / M.grudge.full); };

  /** What strikes him, in the meadow's units: weighed into his own life (or, drawn from another page, sent there). */
  function takes(h) {
    if (!h || !night || !E.alive || h.from === E) return;
    if (puppet) { E.onPuppetHit?.(h); return; }
    // (what his own fight answers on its own hooks, a Zenith's sun, the Constellation's shots, is not taken again here)
    if (!h.precise && h.spell && M.own.has(h.spell)) return;
    const a = h.precise ? Math.max(0, h.amount ?? 0) : Math.max(0, h.amount ?? 0) * M.k;
    if (a <= 0) return;
    if (h.from && typeof h.from === 'object' && h.from !== E) { const l = hurtBy.get(h.from) ?? []; l.push([clock, a / M.k]); while (l.length > 40) l.shift(); hurtBy.set(h.from, l); }
    const k = h.phenomenon ?? h.kind;
    if (k === 'cold' || k === 'frost') status.chill = Math.min(1, status.chill + 0.05);
    by.now = h.from && typeof h.from === 'object' ? h.from : player;
    night.harm(a, k === 'slash' || k === 'shrine' ? 'cleave' : k === 'fire' ? 'sun' : 'blast', h.at ?? null);
    by.now = null;
  }
  /** Who struck him last (his end is theirs): whoever's blow came through `takes`; else yours, on his own hooks. */
  const by = { last: null, now: null };

  // ---- his life, and how his fight asks of yours ----
  let band = null, bandOn = false;
  const bandOf = () => (band ??= hud?.(3, { name: B.name, epithet: B.kicker, card: true }) ?? null);
  const H = {
    get boss() { return hp; },
    /** Whoever he hunts: alive, and how much (night-boss.js reads it as yours). */
    get you() { const o = prey ?? player; if (o === player) return player.felled || player.knocked ? 0 : Math.max(1, player.life); return o?.alive ? Math.max(1, o.life ?? 1) : 0; },
    hurt() {},
    hit(amount, kind, at, floor = 0) {
      if (hp <= 0 || !(amount > 0)) return false;
      // (drawn from another page: what is done to him here is sent there, in his own units, and counted there once)
      if (puppet) { E.onPuppetHit?.({ kind: 'night', amount, precise: true, from: player }); return false; }
      const was = hp; hp = Math.max(Math.min(floor, was), hp - amount);
      if (hp < was) by.last = by.now ?? player;
      return hp <= 0;
    },
    set life(v) { hp = Math.min(B.health, Math.max(1, Number(v) || B.health)); }, get life() { return hp; },
    meet() { bandOf()?.card(true); },
    set says(v) {}, hud: null,
  };

  // ---- whom he hunts, as his fight has them: where they stand and go (night-boss.js `walker`) ----
  const proxy = { feet: V(), vel: V(), grounded: true, yaw: 0, flying: false, air: 0, shove() {} };
  const was = V(); let wasOf = null;
  function follow(o, dt) {
    const p = o.pos, dx = (night?.at.x ?? p.x) - p.x, dz = (night?.at.z ?? p.z) - p.z, d = Math.hypot(dx, dz) || 1;
    // (his reach measured to its skin, not its middle: Hyperion is a hill of a body)
    const r = Math.min(o.radius ?? 0.4, Math.max(0, d - 0.6));
    proxy.feet.set(p.x + (dx / d) * r, p.y, p.z + (dz / d) * r);
    if (wasOf !== o) { wasOf = o; was.copy(proxy.feet); proxy.vel.set(0, 0, 0); }
    if (dt > 1e-4) { const k = Math.min(1, dt * 8); proxy.vel.x += ((proxy.feet.x - was.x) / dt - proxy.vel.x) * k; proxy.vel.y += ((proxy.feet.y - was.y) / dt - proxy.vel.y) * k; proxy.vel.z += ((proxy.feet.z - was.z) / dt - proxy.vel.z) * k; }
    was.copy(proxy.feet);
    proxy.grounded = !o.airborne && p.y - world.ground(p.x, p.z) < 0.6;
    if (Math.hypot(proxy.vel.x, proxy.vel.z) > 0.5) proxy.yaw = Math.atan2(proxy.vel.x, proxy.vel.z);
  }

  // ---- his blows, on whoever they reach ----
  const dirV = V();
  function hitOn(o, amount, ux, uz, push, lift, move) {
    const asYou = o === player || o.faction === 'player' || o.asPlayer, at = new THREE.Vector3(o.pos.x - ux * 2, o.pos.y + 1, o.pos.z - uz * 2), dir = new THREE.Vector3(ux, 0, uz);
    if (asYou) return { kind: 'blow', amount: amount * M.toYou, at, dir, push, lift, from: E, move, asPlayer: o !== player || undefined };
    const ph = M.made[move] ?? 'impact';
    return { kind: ph === 'impact' ? 'blow' : ph, phenomenon: ph, amount: amount * M.toOther, at, dir, push: push * 0.6, lift: lift * 0.6, from: E, move };
  }
  const meadow = {
    get prey() { return prey && prey !== player ? proxy : null; },
    /** A blow of his on whoever he hunts; says whether it landed (not met by a shield, not slipped). */
    strike(amount, ux, uz, push, lift, move) {
      const o = prey ?? player;
      if (!o?.alive || !o.takes) return false;
      const r = o.takes(hitOn(o, amount, ux, uz, push, lift, move));
      return r !== 'blocked' && !(o === player && player.slipping);
    },
    /** What of his is wide (his moon landing, his hole, his lightning, his reaping): on whoever else is in it. */
    splash(G, r, most, least, push, move, high) {
      const aim = prey ?? player;
      for (const o of entities.list) {
        if (o === E || o === aim || !o.alive || !o.takes || o.faction === 'debris' || !entities.hostile(E, o)) continue;
        const d = Math.max(0, Math.hypot(o.pos.x - G.x, o.pos.z - G.z) - (o.radius ?? 0));
        if (d >= r || o.pos.y - (G.y ?? o.pos.y) > high) continue;
        dirV.set(o.pos.x - G.x, 0, o.pos.z - G.z); if (dirV.lengthSq() < 1e-4) dirV.set(1, 0, 0); dirV.normalize();
        o.takes(hitOn(o, most + (least - most) * d / r, dirV.x, dirV.z, push * (1 - 0.5 * d / r), 4, move));
      }
    },
  };

  // ---- the player's great spells that come to no one's `takes`, watched as Orvane and Hyperion watch them (king.js, sun.js) ----
  const watch = { purple: 'idle', purpleHit: false, purpleP: V(), atomic: 'idle', atomicHit: false };
  function watchSpells(dt) {
    const { purple, atomic, twister } = spells, walled = (p) => Boolean(entities.between?.(p, pos));
    if (twister?.down) { const d = Math.hypot(twister.base.x - pos.x, twister.base.z - pos.z); if (d < 11 && !walled(twister.base)) takes({ kind: 'wind', amount: 50 * (1 - d / 11) * dt, from: player, dot: true }); }
    const lanceWas = watch.purple === 'fly';
    if (purple && (purple.phase === 'fly' || (lanceWas && purple.phase === 'fade'))) {
      const c = purple.centre;
      if (!lanceWas) watch.purpleHit = false;
      if (!watch.purpleHit) { const d = lanceWas ? segReachOf(E, watch.purpleP, c) : reachOf(E, c); if (d < purple.radius + 0.4 && !walled(c)) { watch.purpleHit = true; takes({ kind: 'void', amount: 1100, at: c.clone(), from: player }); } }
      watch.purpleP.copy(c);
    }
    watch.purple = purple?.phase ?? 'idle';
    if (atomic && atomic.phase === 'boom') {
      if (watch.atomic !== 'boom') watch.atomicHit = false;
      const d = Math.hypot(pos.x - atomic.centre.x, pos.z - atomic.centre.z), Rn = atomic.range > 0.5 ? 95 : 46;
      if (!watch.atomicHit && atomic.shockR > d && d < Rn + 4 && !walled(atomic.centre)) { watch.atomicHit = true; takes({ kind: 'nova', amount: 3200 * (1 - 0.6 * (d / Rn) ** 2), at: atomic.centre.clone(), from: player }); }
    }
    watch.atomic = atomic?.phase ?? 'idle';
  }

  // ---- made ready a little at a time, from the moment his seal is taken up ----
  // (made all in one go, he held the page: his body, his fight and his sky made in one frame, the moon's ground drawn
  // whole in it, and then, the instant the seal was held, every program of his asked of the card at once. So a frame is
  // let go between each part of his making, and after it a little is done each frame (boss-prep.js, in `update`): a
  // band of the moon's ground (moon.js `bakeStep`), and the things of his drawn with one program asked of the card
  // together (some two hundred and sixty materials of his, but most of them the same few programs); then his pictures
  // sent to the card, one a frame. Whatever is not done by the time he is called is done then (`call`).)
  const prep = compile || renderer.compile ? createPrep({ renderer, camera, scene, compile, draw }) : null;
  const prepStep = () => prep?.step();
  const prepAll = () => { night?.bakeAll(); prep?.all(); };

  /** He is loaded (once: his body, his fight, his sky). Nothing of him is fetched until this is asked. */
  const whenReady = (async () => {
    await Promise.resolve();
    figure = await body();
    figure.body.visible = false;
    await breath();
    const had = new Set(scene.children);
    shock = createShock({ air, scene, fx, world, heard: (what, o) => sound?.cue(what, o) });
    shock.tint?.(2.2, 0.2, 0.12);
    const shockMade = scene.children.filter((o) => !had.has(o));
    await breath();
    // (his fight's own asks of the spells: what is being gathered (he reaps whoever stands gathering), and a spell broken by his blows)
    await readyDials(breath);
    const ask = { get gathering() { return Boolean(cast?.gathering); }, broken: (w) => cast?.broken?.(w) };
    night = createNightBoss({ renderer, scene, camera, world, air, fx, walker, other: figure, mine, hud: H, spells: ask, zenith: spells.zenith, blast: spells.blast, hole: spells.hole, smite: spells.smite, cleave: spells.cleave, constellation: spells.constellation, gaze: spells.gaze, time, fire, ruin, shock,
      heard: (what, o) => sound?.cue(what, o), begun: () => phase === 'fight' && !paused, thrift: () => Boolean(grade?.name?.startsWith('low')), meadow });
    night.forget();
    await breath();
    theme = withMusic ? createBossTheme({ ctx: () => sound?.ctx, piece: NIGHT, boost: 1.0 }) : null;
    // (all of him: his body, his fight's, the wind of his last move)
    prep?.start([figure.body, ...shockMade, ...night.made], { bake: { step: () => night.bakeStep(), done: () => night.baked, all: () => night.bakeAll() }, bounds: true });
    ready = true;
    return api;
  })();
  whenReady.catch(() => { failed = true; });

  /** Back to nothing: gone from the meadow, his fight put back, and the day as it was. */
  function clear() {
    sealK = 0;
    // (drawn from a friend's page, he is theirs to send away: their R puts both meadows back, sandbox-friend.js)
    if (puppet || phase === 'idle') return;
    phase = 'idle'; E.alive = false; prey = null; held = 0; alone = 0; hurtBy.clear(); overrun = daze = bound = 0; by.last = null; how = '';
    entities.remove(E);
    if (band) { band.clear(); bandOn = false; }
    if (theme) theme.live = false;
    if (night) { night.active = true; night.reset(); night.forget(); night.hideUi?.(); }
    shock?.reset();
    pos.set(0, -500, 0);
  }
  /** He is called where they stand, looking `yaw`: his coming begins (the day's moon reddens ahead of them; then his shadow). */
  function call(feet, yaw) {
    if (!ready || puppet || phase === 'fight') return false;
    if (phase === 'end') clear(); // (his day still coming back: called again, he comes again)
    prepAll();
    night.reset(); night.forget(); night.come(feet.x, feet.z, yaw); night.unpark();
    hp = B.health; prey = null; held = 0; alone = 0; clock = 0; since = 0; endT = 0; how = ''; hurtBy.clear(); by.last = null; status.chill = 0;
    phase = 'fight'; sealK = 0;
    entities.add(E);
    track('sandbox_boss_summoned', { boss: 'erebus' });
    return true;
  }

  /** His music: the voice alone until he comes; a part for each of his sizes; the piece's end at his (as erebus.js has it). */
  function music() {
    if (!theme) return;
    const st = night.state, end = night.ending;
    theme.stage = end >= 0 ? 5 : st === 'last' ? 4 : st === 'away' || (st === 'enter' && !night.met) ? 0 : night.part ?? 1;
    theme.live = musicOn && !paused && phase !== 'idle' && how !== 'left' && end < 9 && !night.silent;
    theme.quiet = sound?.quiet ?? true;
    theme.bend = time && time.phase !== 'idle' ? 'still' : 'none'; theme.duck = night.roaring ?? 0;
  }

  // ---- in a meadow shared with a friend (sandbox-boss-sync.js): told there as `snap`, drawn here from theirs as `puppet` ----
  let puppet = null;
  const api = {
    get entity() { return E; }, get ready() { return ready; }, get failed() { return failed; }, whenReady, get phase() { return phase; },
    get night() { return night; }, get figure() { return figure; }, get prey() { return prey; }, get life() { return hp / B.health; },
    /** (for the checks) how he came to his end: 'you', 'boss' (another brought him down), 'friend', 'left' (no one to fight), 'reset' */
    get how() { return how; }, get band() { return band; },
    call, clear,
    /** The seal held (spells.js): how far it is broken (0 to 1; 0, let go). Seen as the day reddening a little. */
    seal(k) { sealK = phase === 'idle' ? k : 0; },
    get sealK() { return sealK; },
    /** The seal held (spells.js): he is being made ready (`prep`, begun as his seal was taken up, a thing a frame in `update`). */
    warm() { if (ready) warmed = true; },
    get warmed() { return warmed; },
    /** (for the checks) all of him made ready: the moon's ground whole, every program of his built. */
    get prepared() { return Boolean(prep?.done) && Boolean(night?.baked); },
    get prepIs() { return prep?.is ?? null; },
    /** Paused, or a menu over the meadow (main.js): his music, his marks on the page and his frames stop at once. */
    setPaused(v) { paused = Boolean(v); if (paused) { if (theme) theme.live = false; night?.hideUi?.(); } },
    setQuiet(q) { if (theme) theme.quiet = Boolean(q); },
    set music(v) { musicOn = v; }, set musicVolume(v) { if (theme) theme.master = v; },
    /** His chest, for the X lock (main.js); null while he is not there to be locked. */
    get chest() { return phase === 'fight' && E.alive ? night?.chest ?? null : null; },
    /** What a spell says of itself (main.js `sound.cue` tap): Zeus's Spear planted (a rod for his lightning), the Gaze over him. */
    cue(what, data) { if (phase !== 'fight' || !night) return; if (what === 'smite') night.spear(data); if (what === 'gaze') night.gazed(data); },
    // (for the page: the world slowed for his instants, his blows on your head, his part of the shake and the view)
    get pace() { return phase === 'idle' || !night ? 1 : night.pace; },
    get fov() { return phase === 'idle' || !night ? 0 : (night.zoom ?? 0) + shock.fov; },
    get shake() { return phase === 'idle' || !night ? 0 : night.shake + shock.shake; },
    get jolt() { return phase === 'idle' || !night || prey ? null : night.jolt; }, get low() { return phase === 'idle' || !night || prey ? 0 : night.low; },
    get ink() { return phase === 'idle' || !night ? 0 : night.ink; }, get white() { return phase === 'idle' || !night ? 0 : Math.max(night.white ?? 0, shock.white ?? 0); },
    get dust() { return phase === 'idle' || !shock ? null : shock.dust; },
    snap: () => ({ ...night.snap(), life: hp / B.health }),
    puppet(o, late) {
      if (!ready || (phase !== 'idle' && !puppet)) return false;
      if (!puppet) { prepAll(); puppet = { since: 0 }; hp = B.health; entities.add(E); }
      const on = night.puppet(o, late);
      phase = Number.isFinite(o?.en) && o.en >= 0 ? 'end' : 'fight';
      if (Number.isFinite(o?.life)) hp = Math.max(0, o.life) * B.health;
      E.alive = on && night.hittable && hp > 0;
      return on;
    },
    unpuppet() { if (!puppet) return; puppet = null; phase = 'idle'; night.unpuppet(); E.alive = false; entities.remove(E); if (band) { band.clear(); bandOn = false; } pos.set(0, -500, 0); },
    get puppeted() { return Boolean(puppet); },
    update(dt, pace = 1, running = true, realDt = dt) {
      if (!ready) return;
      prepStep();
      if (puppet) {
        if (running) { night.update(dt * pace, realDt, false); figure.update(dt * pace, camera); }
        const at = night.at; pos.set(at.x, at.y, at.z); E.height = night.tall; E.radius = night.thick;
        E.alive = night.hittable && hp > 0;
        const B_ = bandOf(), on = E.alive && phase === 'fight'; if (B_) { if (on !== bandOn) { bandOn = on; B_.show(on); } if (on) B_.life(hp / B.health); }
        if (running) music(); else if (theme) theme.live = false;
        return;
      }
      if (phase === 'idle') { if (theme) theme.live = false; return; }
      if (!running) { if (theme) theme.live = false; return; }
      clock += realDt; since += realDt;
      overrun = Math.max(0, overrun - dt); daze = Math.max(0, daze - dt * pace); bound = Math.max(0, bound - dt);
      // ---- whom he hunts ----
      const cands = [];
      if (phase === 'fight') for (const o of entities.list) {
        if (o === E || !o.alive || !o.takes || o.faction === 'debris' || !entities.hostile(E, o)) continue;
        if (o.felled || o.knocked) continue;
        const d = Math.hypot(o.pos.x - pos.x, o.pos.z - pos.z) - (o.radius ?? 0);
        if (d < M.range) cands.push({ o, d });
      }
      ({ prey, held } = chooseNightPrey(cands, prey, held, dt, grudge));
      if (prey === player) prey = null; // (null: you, as his fight has always had it)
      const nobody = !cands.length;
      if (prey) follow(prey, dt); else wasOf = null;
      night.active = overrun <= 0 && daze <= 0 && bound <= 0;
      const slow = status.pace;
      night.update(dt * pace * slow, realDt, false);
      figure.update(dt * pace * slow, camera);
      shock.update(dt * pace, realDt, camera);
      if (phase === 'fight' && night.state !== 'away' && night.state !== 'enter') watchSpells(dt * pace);
      // ---- his capsule, where he hangs, as tall as he has grown ----
      const at = night.at; pos.set(at.x, at.y, at.z); E.height = night.tall; E.radius = night.thick;
      E.alive = phase === 'fight' && night.hittable && hp > 0;
      // ---- his band: up while he is in the meadow and not yet ended ----
      const on = phase === 'fight' && night.met && night.ending < 0, B_ = on || band ? bandOf() : null;
      if (B_) { if (on !== bandOn) { bandOn = on; B_.show(on); } if (on) B_.life(hp / B.health); }
      // ---- his end: whoever brought it; or no one left to fight a while, and he goes ----
      if (phase === 'fight') {
        const midPhase = night.state === 'enter' || night.state === 'turn' || night.state === 'fall' || night.state === 'dead' || night.state === 'final';
        alone = nobody && night.met && !midPhase ? alone + realDt : 0;
        if (night.ending >= 0) { phase = 'end'; endT = 0; E.alive = false; entities.remove(E); how = !by.last || by.last === player ? 'you' : by.last.asPlayer ? 'friend' : 'boss'; track('sandbox_boss_defeated', { boss: 'erebus', by: how, secs: Math.round(since) }); }
        else if (alone >= M.alone && night.ending < 0) { night.leave(); phase = 'end'; endT = 0; E.alive = false; entities.remove(E); how = 'left'; track('sandbox_boss_left', { boss: 'erebus', secs: Math.round(since) }); }
      }
      if (phase === 'end') { endT += realDt; if (band && bandOn) { band.clear(); bandOn = false; } if (endT >= (how === 'left' ? M.left : M.gone)) clear(); }
      music();
    },
    /** After everything else has had its say: his night's sky and light over the day; the seal reddening it as it is held. */
    post(post) {
      if (night && (phase !== 'idle' || puppet)) {
        night.sky(post);
        if (night.ink) post.inkPair?.([0.02, 0, 0.004], [1.75, 0.07, 0.045]);
        if (shock?.shockP > 0) post.shock(camera, shock.at, shock.shockR, shock.shockP);
      } else if (sealK > 0.01 && post.doomTint) {
        // (the seal: the day's light goes red and low as it is broken)
        const k = 0.45 * smooth(sealK); if (k > (post.doom ?? 0)) { post.doom = k; post.doomWarm = 0; post.doomTint(0.86, 0.06, 0.05, 0.27); }
      }
    },
  };
  return api;
}
