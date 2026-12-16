// Erebus, the Night That Follows: blendi's second boss (blendi/small-magic, night-boss.js), in a load of his own
// (`?boss=erebus&level=`), fought as Hyperion is: his fight is boss-mode.js `createBossFight`'s (its `erebus` adapter).
// He and his whole fight are night-boss.js, as upstream has it; here is only what this game asks of a boss: his life
// across the foot of the view (boss-hud.js) with your spells and his guard's socket, his three levels, Easy's spared
// falls, the tally the result is reckoned from, and his outcome. He wears his own figure (`public/erebus/`), or
// optionally `public/people/brute.glb` with `&body=brute` or a second Warden with `&body=wizard`.
import { SPELLS, KEYS } from './spells.js';
import { binds } from './binds.js';
import { createBossHud } from './boss-hud.js';
import { createBossTheme, NIGHT } from './music.js';
import { createShock } from './titan-shock.js';
import { createNightBoss, NIGHT_BOSS } from './night-boss.js';
import { BOSS_TUNING, EREBUS_BOSS } from './boss-mode.js';

const LEVELS = BOSS_TUNING.erebus.levels;
// (the moments of his fight a player earns, as its cues say them: night-boss.js `cue`. Each is one of the fight's answers)
const EARNED = { parry: 'parries', shieldBack: 'throwsBack', broken: 'breaks', moonCut: 'cuts', eclipse: 'eclipses', swallow: 'chokes' };

export function createErebus({ renderer, scene, camera, world, air, fx, walker, other, mine = null, spells, zenith, blast, hole, smite, cleave, constellation, vermilion, earth, gaze, time, fire, ruin, sound, withMusic, level: level0 = 'normal', dash, rest = null, thrift = () => false }) {
  let level = LEVELS[level0] ? level0 : 'normal', L = LEVELS[level];
  // (his guard, in his life's row: the great shield's dials as they come back, raised or not. night-boss.js `guard`)
  let night = null;
  const bossHud = createBossHud({ camera, name: EREBUS_BOSS.name, kicker: NIGHT_BOSS.kicker, health: NIGHT_BOSS.health, look: NIGHT_BOSS.look, yours: 1, his: 1, dashes: dash ? 3 : 0, dash,
    carried: () => { const ls = binds.slotLabels(); return [...spells.bar.map((i, slot) => ({ k: SPELLS[i].key, art: SPELLS[i].art ?? String(i + 1), c: SPELLS[i].colour, key: ls[slot] ?? KEYS[slot] })), { k: 'shield', art: 'shield', c: '#ffc45a', key: 'RMB', pad: 'l2' }]; },
    state: (k) => {
      if (k === 'shield') { const g = night?.guard; return g ? { left: g.up ? 0 : g.wait, total: g.every, sel: false, on: g.up, g: g.up ? g.n / g.layers : 0 } : { left: 0, sel: false, on: false, g: 0 }; }
      const sel = SPELLS[spells.selected]?.key === k;
      return { left: Math.max(spells.waitOf(k), rest?.(k) ?? 0), sel, on: sel && spells.casting, g: sel ? spells.charge : 0 };
    } });
  const shock = createShock({ air, scene, fx, world, heard: (what, o) => sound?.cue(what, o) });
  shock.tint?.(2.2, 0.2, 0.12);

  let outcome = '', going = false, musicOn = true;
  // (Easy: a fall before the last is spared, boss-mode.js `spareFall`: knocked down `down` s, then up whole)
  let spare = null, knock = 0, safe = 0;
  const fresh = () => ({ hits: 0, damage: 0, byMove: {}, parries: 0, throwsBack: 0, breaks: 0, cuts: 0, eclipses: 0, chokes: 0, binds: 0, dashes: 0 });
  let tally = fresh();
  // (what his cues say, heard here first: what a player earned is counted, then it is sounded as ever)
  const heard = (what, o) => {
    if (what === 'night' && o && going && !outcome) {
      const k = EARNED[o.what];
      if (k && !(o.what === 'parry' && !o.body)) tally[k]++;
      if (o.what === 'chain' && o.kind === 'bite' && !o.n) tally.binds++;
    }
    sound?.cue(what, o);
  };
  // (what yours take from him, and his from you, at this level: what is written is what was taken)
  const hit = bossHud.hit.bind(bossHud);
  bossHud.hit = (amount, kind, where, floor) => hit(amount * L.yours, kind, where, floor);
  const hurt = bossHud.hurt;
  bossHud.hurt = (amount, where, by) => {
    if (safe > 0 || outcome) return;
    const was = bossHud.you;
    hurt(amount * L.his, where, by);
    const took = was - bossHud.you;
    let spared = null;
    if (bossHud.you <= 0 && (spared = spare?.())) { bossHud.mend(); knock = spared.down; safe = spared.down + spared.spare; }
    if (took > 0 && going) { tally.hits++; tally.damage += took; const m = by ?? 'blow'; tally.byMove[m] = (tally.byMove[m] ?? 0) + 1; }
    // (a blow of his breaks a spell being gathered, as Hyperion's do)
    if (took > 0 && spells.casting) spells.interrupt?.();
  };

  night = createNightBoss({ renderer, scene, camera, world, air, fx, walker, other, mine, hud: bossHud, spells, zenith, blast, hole, smite, cleave, constellation, vermilion, earth, gaze, time, fire, ruin, shock, levelPace: L.pace, thrift, heard, begun: () => going });
  const theme = withMusic ? createBossTheme({ ctx: () => sound?.ctx, piece: NIGHT, boost: 1.0 }) : null;

  /** He is away, the fight not yet begun: both lives whole, nothing kept or counted. */
  function stand() {
    night.reset(); shock.reset();
    bossHud.reset(); bossHud.took = ''; bossHud.veil = 0; bossHud.says = '';
    outcome = ''; tally = fresh(); knock = 0; safe = 0;
    // (his music and his marks on the page go now: the page's frames may stop under the result or a menu, and `update` with them)
    if (theme) theme.live = false;
    night.hideUi?.();
  }
  const api = {
    night, bossHud, shock,
    stand,
    /** His fight begun afresh at a level (boss-mode.js, his adapter): `spare()` is asked as a blow of his would fell them. */
    begin(lv, o = {}) { level = LEVELS[lv] ? lv : 'normal'; L = LEVELS[level]; night.setPace?.(L.pace); stand(); spare = o.spare ?? null; },
    get level() { return level; },
    get knocked() { return knock > 0; },
    get tally() { return tally; },
    dashed() { if (!outcome && going) tally.dashes++; },
    get outcome() { return outcome; },
    set music(v) { musicOn = v; }, set musicVolume(v) { if (theme) theme.master = v; },
    /** Paused, or a menu over the fight (main.js): his music and his marks on the page go at once, for `update` may not run again until it is shut. */
    setPaused(v) { if (v) { if (theme) theme.live = false; night.hideUi?.(); } },
    /** The game muted or unmuted while `update` is not running. */
    setQuiet(q) { if (theme) theme.quiet = Boolean(q); },
    /** His chest, for the X lock (main.js); null while he is not there to be locked. */
    get chest() { return night.chest; },
    /** What a spell says of itself (main.js `sound.cue` tap): Zeus's Spear planted and struck, the Gaze's blows. */
    cue(what, data) { if (what === 'smite') night.spear(data); if (what === 'gaze') night.gazed(data); },
    // (for the page: his blows on your head, the world slowed for his instants, his part of the shake and the view)
    get shake() { return night.shake + shock.shake; }, get fov() { return (night.zoom ?? 0) + shock.fov; }, get pace() { return night.pace; },
    get jolt() { return night.jolt; }, get low() { return night.low; }, get ink() { return night.ink; }, get white() { return Math.max(night.white ?? 0, shock.white ?? 0); },
    warm(n = 1, share = null) { night.warm(n, share); },
    update(dt, pace, begun, realDt = dt, guardHeld = null) {
      going = begun;
      knock = Math.max(0, knock - realDt); safe = Math.max(0, safe - realDt);
      night.update(dt * pace, realDt, guardHeld);
      if (!begun) night.hideUi?.();
      shock.update(dt * pace, realDt, camera);
      if (begun && !bossHud.met && night.state !== 'away') bossHud.meet();
      bossHud.update(realDt);
      // (his end, or yours: said here, and seen a while before boss-mode.js puts the result over it)
      if (!outcome && begun && (night.ending >= 0 || bossHud.you <= 0)) { outcome = night.ending >= 0 ? 'won' : 'lost'; spells.cancelHold(); }
      if (theme) {
        // (the voice alone until he comes; then a part for each of his sizes; the voice alone again at his last stand; the piece's own end at his)
        const st = night.state, end = night.ending;
        theme.stage = end >= 0 ? 5 : st === 'last' ? 4 : st === 'away' || (st === 'enter' && !night.met) ? 0 : night.part ?? 1;
        theme.live = musicOn && begun && bossHud.you > 0 && end < 9 && !night.silent;
        theme.quiet = sound?.quiet ?? true;
        theme.bend = time.phase !== 'idle' ? 'still' : 'none'; theme.duck = night.roaring ?? 0;
      }
    },
    /** After everything else has had its say: the night's sky and light over the day, and his instants' ink. */
    post(post) {
      night.sky(post);
      if (night.ink) post.inkPair?.([0.02, 0, 0.004], [1.75, 0.07, 0.045]);
      if (shock.shockP > 0) post.shock(camera, shock.at, shock.shockR, shock.shockP);
    },
  };
  return api;
}
