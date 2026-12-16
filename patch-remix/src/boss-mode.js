// Boss Mode: a boss fought on purpose, from the menu's Bosses page (docs/BOSS-MODE.md).
//
// The page is loaded as its own kind of visit, `?boss=<id>`, as the duel is `?duel`: the sandbox's own load is left
// exactly as it was. In that load (main.js `bossLoad`) the feel director is on, Orvane wears his authored body and aura
// (king.js), the staff carries the boss's fixed nine spells and nothing of them is kept, and the book is sealed.
//
// What is here:
//   BOSSES, BOSS_ORDER    who can be fought, and with what (set 2); CLASSIC, their fights before it (kept as a record)
//   BOARDS, BOARD_ORDER   every leaderboard; boardAt(boss, lv, classic), boardOf(r), statOf(id, lv, classic)
//   loadoutOf(id)         the nine spells (indices into SPELLS), in the order of their keys
//   gradeOf(r)            a fight's score (0..1000) and grade, by the formula in docs/BOSS-MODE.md
//   gradeFor(score)       the grade a score is (for the leaderboard's rows)
//   bests / keepBest      the personal bests, kept in this browser
//   sane(r)               whether a result may go to the leaderboard
//   createBossFight(deps) the fight itself: the meadow put back, the boss called, what happens tallied, the end found
import { SPELLS, ALL_SPELLS, BOSS_SPELLS, EREBUS_SPELLS } from './spells.js';
import { feelBus } from './feel/bus.js';
import { NAMES } from './names.js';

// ===================================================================================================== BOSS_TUNING
// Every number Boss Mode's balance turns on, here and nowhere else, to be retuned after a playtest. docs/BOSS-MODE.md
// says why each is what it is; tools/boss-balance.mjs plays a fight to measure them. The sandbox uses none of these.
export const BOSS_TUNING = {
  // What each boss's carried spells may do (checked as the cast button goes down, spells.js `gate`). Not named: free.
  //   cool: s it rests after it is cast · charges: times in a fight · opening: only while an opening lasts
  // (set 2, the loadouts fought since 2.14: boss-loadouts DESIGN §5. Fire and Frost are free in both)
  limits: {
    orvane: { earth: { cool: 8 }, ward: { cool: 6 }, gaze: { cool: 20 }, constellation: { cool: 4 }, time: { cool: 35 }, explosion: { cool: 45 }, domain: { charges: 1, opening: true } },
    mahoraga: { smite: { cool: 12 }, earth: { cool: 10 }, singularity: { cool: 30 }, vermilion: { cool: 3 }, time: { cool: 35 }, cleave: { cool: 8 }, shrine: { charges: 1, opening: true } },
    // (Hyperion: his time stop and his dome of cuts rest a minute each, as they always have; his other spells rest as
    // they rest in hand, spells.js, but Zeus's Spear: in hand it is ready again at once, and thrown on and on from afar
    // it was the fight, twice what any other spell does in a second (a bot that only threw it took Hard to 12% in 45 s,
    // 2026-12-12). The World's rest begins as time moves again. And the Gaze, 14 s (#87, 2026-12-13): ready again at once
    // in hand, held over him from the sky it was 130 a cast and him slowed by half for as long as it was kept up, and Hard
    // was a matter of keeping it up; Orvane's rests 20)
    hyperion: { time: { cool: 60 }, shrine: { cool: 60 }, smite: { cool: 8 }, gaze: { cool: 14 } },
    // (Erebus: his spells rest as they rest in hand, spells.js; the Singularity and the Chains as blendi set them there)
    erebus: { singularity: { cool: 30 }, chains: { cool: 25 } },
  },
  // How long an earned opening lasts (s): Orvane's posture break, thermal shock, Verdict Broken, his Court; the
  // General's jammed wheel, or him cut apart.
  opening: 8,
  // The Abyss, held open over Orvane (s): then it falls by itself, as the sandbox's never does. He can do nothing in it and
  // is hurt by everything, so with no end to it one cast was the fight. About what Thousand Cuts lasts (shrine.js LIVE).
  abyss: 6,
  // The guard on what reaches a boss (createRail; king.js / mahoraga.js `takes` via `api.limit`):
  //   takes: what reaches him is scaled by this first · hit: the most of his life one hit may take · burst: the most of
  //   it in any `s` seconds · floors: shares of his life where he is held `hold` s while his phase turns
  rail: { takes: { orvane: 1, mahoraga: 1.6 }, hit: 0.12, burst: { s: 3, share: 0.15 }, floors: [2 / 3, 1 / 3], hold: 3.5 },
  // What reaches each boss of each new spell's hit, scaled, by the phenomenon it is tagged with in a Boss Mode load
  // (main.js: Earth 'stone', Gaze 'gaze', Constellation 'star', Zeus's Spear 'lightning', Vermilion 'vermilion'). Applied
  // in the guard, before the rail: his posture is reckoned from what got through, so it is scaled with it. Not named: ×1.
  hits: {
    orvane: { stone: 3.5, gaze: 3, star: 1, lightning: 1, vermilion: 1 },
    mahoraga: { stone: 1, gaze: 1, star: 1, lightning: 1, vermilion: 1 },
  },
  // Mahoraga's wheel heals him this much of what it does in the sandbox, at each turn (mahoraga.js `api.healK`).
  turnHeal: 0.25,
  // Jammed, how long before his wheel can be jammed again (s; mahoraga.js `api.joltRest`, adaptation.js createJolts).
  // The sandbox's 1.2 s (adaptation.js JOLTED) is left alone; set 2's seven elements jam far more often than Classic's.
  joltRest: 25,
  // The grade (gradeOf). Each answer's points; the three parts' most; the time pars per boss (s: worth all of its time
  // points, and none); answers needed above C and for an S; the grades' floors; the least believable clear (s).
  weight: {
    orvane: { perfect: 30, counters: 45, breaks: 70, verdictBroken: 80, thermal: 40, deflects: 30, slips: 0, cuts: 0, jams: 0 },
    mahoraga: { perfect: 30, counters: 45, breaks: 70, verdictBroken: 0, thermal: 0, deflects: 30, slips: 12, cuts: 60, jams: 70 },
    // (Hyperion: a blow of his that never touched you, his thrown sun cut out of the air, his supernova come through untouched)
    hyperion: { evaded: 25, sunCuts: 80, novaUnhurt: 90 },
    // (Erebus: a parry that throws him down, his blows given back by the great shield, what he gathers broken, his moon
    // cut, an eclipse won, his hole choked with your Explosion, and him taken in your Chains: erebus.js `EARNED`)
    erebus: { parries: 40, throwsBack: 50, breaks: 60, cuts: 80, eclipses: 90, chokes: 70, binds: 30 },
  },
  // (won: what the victory itself is worth. unhurtAt: the damage, per boss, at which nothing of `unhurt` is left; he is
  // much harder to come through clean, and 230 against him is an ordinary clear, not a disaster)
  parts: { won: 150, answers: 400, answersK: 300, unhurt: 250, unhurtAt: { orvane: 300, mahoraga: 600, hyperion: 100, erebus: 120 }, time: 200 },
  par: { orvane: { fast: 184, slow: 480 }, mahoraga: { fast: 199, slow: 480 } },
  // (Hyperion's by level: what you take from him is 2.5×, 1.5× and 1× of it, and he has no rail; his least clears too)
  hyperionPar: { easy: { fast: 60, slow: 200 }, normal: { fast: 120, slow: 330 }, hard: { fast: 180, slow: 480 } },
  hyperionLeast: { easy: 15, normal: 25, hard: 40 },
  // (Erebus's by level: a first guess from blendi's "a fight won in 100 s, much more typical" at his Normal, 2026-12-09;
  // his Easy takes 3.5 of your spells' and his Hard 1.5, against Normal's 2.5)
  erebusPar: { easy: { fast: 75, slow: 240 }, normal: { fast: 100, slow: 300 }, hard: { fast: 160, slow: 450 } },
  erebusLeast: { easy: 30, normal: 40, hard: 60 },
  // (each of Hyperion's answers counts this much at his level, as points and towards the answers a grade asks for. His
  // tempo is the same at every level, and Easy's fight is as long as 1.5 / 2.5 of Normal's (what yours take from him,
  // below), so it has 0.6 of the moves to come through; without this the same play scored a median 53 lower on Easy
  // than on Normal on Patch's boards, 2026-12-12. Normal and Hard are as they were, so their boards stay comparable)
  hyperionAnswers: { easy: 5 / 3, normal: 1, hard: 1 },
  // (Erebus's Easy, as Hyperion's: your spells take 3.5x from him there (2.5x at Normal) and he runs at 0.9 pace, so each answer counts for more)
  erebusAnswers: { easy: 1.5, normal: 1, hard: 1 },
  answersFor: { B: 3, S: 6 },
  gradeAt: [['S', 850], ['A', 720], ['B', 560], ['C', 400], ['D', 0]],
  // (a win is a C at least, unless it barely counts: fewer than `answers` answers and slower than the boss's slow par)
  winFloor: { grade: 'C', answers: 3 },
  least: 40,
  // Easy (Orvane and Mahoraga; Hyperion has his own levels). Normal is everything above, as it was.
  //   falls: how many falls end the fight (the ones before it are spared: knocked down `down` s, struck by nothing, then
  //   up whole and safe for `spare` s) · hurt: what reaches the player is scaled by this · takes: what reaches him, in
  //   place of rail.takes · turnHeal: in place of the one above · par: the time pars · aim: how much of his attention
  //   he gives a fight (Orvane's mood, 0..1; Normal leaves it as his arrival sets it). docs/BOSS-MODE.md says why.
  easy: {
    falls: 2, down: 1.6, spare: 2.5,
    hurt: { orvane: 0.6, mahoraga: 0.6 },
    takes: { orvane: 1.25, mahoraga: 2.2 },
    turnHeal: 0.15,
    par: { orvane: { fast: 221, slow: 576 }, mahoraga: { fast: 239, slow: 576 } },
  },
  // Hyperion's three levels: `his`, what his blows take from you, as so much of their whole; `yours`, what yours take
  // from him, as so much of the spell's own (boss-hud.js). He has no rail. Easy is also the two falls of `easy.falls`.
  hyperion: {
    levels: { easy: { his: 0.3, yours: 2.5 }, normal: { his: 0.6, yours: 1.5 }, hard: { his: 1, yours: 1 } },
  },
  // Erebus's three levels, as blendi set them (main.js NIGHT_LEVELS there): `his`, `yours` as Hyperion's; `pace`, how quick
  // all he does is. Easy is also the two falls of `easy.falls`.
  erebus: {
    levels: { easy: { his: 0.18, yours: 3.5, pace: 0.9 }, normal: { his: 0.3, yours: 2.5, pace: 1 }, hard: { his: 0.6, yours: 1.5, pace: 1 } },
  },
};
const TUNE = BOSS_TUNING;
export const OPENING = TUNE.opening, EASY = TUNE.easy;
/** The levels Orvane and Mahoraga are fought at; Normal is the fight as it always was (its stat keys and bests too). */
export const LEVELS = [['easy', 'Easy'], ['normal', 'Normal']];
const levelOf = (lv) => (lv === 'easy' ? 'easy' : 'normal');
/** A level a boss is fought at: one of his own (Hyperion has Hard too), else Normal. */
const levelFor = (id, lv) => ((BOSSES[id]?.levels ?? []).includes(lv) ? lv : 'normal');
// (the fights as they are fought: set 2, the loadouts since 2.14 (boss-loadouts DESIGN §1). Their boards and bests are
// their own (`${id}-2`); the fights before them are CLASSIC, kept as a record (their boards are gone since 2.23). Every name in a line reads from the spells'
// and the bosses' own, `onKey`, so a renamed spell or boss is renamed here too)
export const BOSSES = {
  orvane: {
    id: 'orvane', name: 'Orvane', epithet: 'the Ashen King', art: 'ui/15.webp',
    get line() { return `Dash as he glints for a perfect dodge, then counter with ${onKey('orvane', 'fire')}. ${onKey('orvane', 'frost')} then ${nameOf('fire')}, ${onKey('orvane', 'earth')} and ${onKey('orvane', 'gaze')} break his posture.`; },
    // (slots 1 to 9: docs/BOSS-MODE.md says why each)
    loadout: ['fire', 'frost', 'earth', 'ward', 'gaze', 'constellation', 'time', 'explosion', 'domain'],
    limits: TUNE.limits.orvane,
    opens: 'a posture break, a thermal shock, Verdict Broken, or his Court opened',
    get rule() { return `${onKey('orvane', 'domain')}: once per fight, only during an opening. Big spells rest after each cast.`; },
    par: TUNE.par.orvane, least: TUNE.least,
    set: 2, stat: 'boss-orvane-2',
    levels: ['easy', 'normal'],
    // (the one spell an opening frees, and how to earn one, as the player is told: boss-mode.js refusal, the call)
    gated: 'domain', get earn() { return `break his posture (${onKey('orvane', 'earth')}, ${onKey('orvane', 'gaze')}, a counter), or freeze him and then burn him`; },
  },
  mahoraga: {
    id: 'mahoraga', name: NAMES.mahoraga.name, epithet: NAMES.mahoraga.epithet, art: 'ui/12.webp',
    line: 'He adapts to whatever you repeat. When his wheel turns, hit him with a different element: each of your nine counts as its own.',
    loadout: ['fire', 'frost', 'smite', 'earth', 'singularity', 'vermilion', 'time', 'cleave', 'shrine'],
    limits: TUNE.limits.mahoraga,
    opens: 'his wheel jammed, or him cut apart',
    get rule() { return `${onKey('mahoraga', 'shrine')}: once per fight, only during an opening. Big spells rest after each cast.`; },
    par: TUNE.par.mahoraga, least: TUNE.least,
    // (his code id stays 'mahoraga'; his new boards' stats are named for him as he is shown: DESIGN §8, answer 2)
    set: 2, stat: 'boss-varuun',
    levels: ['easy', 'normal'],
    gated: 'shrine', get earn() { return `switch element as his wheel turns (a jam), or cut him apart with ${onKey('mahoraga', 'cleave')}`; },
  },
};
// The fights before set 2 (to version 2.13): their boards and bests kept, read-only. Nothing is posted to them, and
// they are not played; their loadouts are kept here as the record of what they were.
export const CLASSIC = {
  orvane: { stat: 'boss-orvane', loadout: ['fire', 'frost', 'wind', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'domain'] },
  mahoraga: { stat: 'boss-mahoraga', loadout: ['fire', 'frost', 'wind', 'explosion', 'singularity', 'time', 'cleave', 'purple', 'shrine'] },
};
// (the rail's numbers as createRail reads them)
export const RAIL = { HIT: TUNE.rail.hit, BURST: TUNE.rail.burst, FLOORS: TUNE.rail.floors, HOLD: TUNE.rail.hold, TURN_HEAL: TUNE.turnHeal, TAKES: TUNE.rail.takes };
export const BOSS_ORDER = ['orvane', 'mahoraga'];
// Hyperion, the Sun That Walks: fought by createBossFight as the others are (his adapter, below), in a load of his
// own (`?boss=hyperion&level=`: his body, his moves and his own HUD, hyperion.js), at three levels. He is in BOSSES, but
// not in BOSS_ORDER: his boards are one for each level, made apart (BOARDS).
export const HYPERION_LEVELS = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']];
export const HYPERION_BOSS = {
  id: 'hyperion', name: NAMES.hyperion.name, epithet: NAMES.hyperion.epithet, art: 'ui/boss-sun-medal.webp',
  line: 'A mountain walks the meadow with the sun for a head. Dash up over his slams and bring the sky down on him.',
  loadout: BOSS_SPELLS,
  limits: TUNE.limits.hyperion,
  get rule() { return `Easy, Normal or Hard &middot; the book is sealed &middot; 3 air dashes (clean evades &amp; sun-cuts refund one) &middot; ${nameOf('time')} and ${nameOf('shrine')} rest a minute, ${nameOf('smite')} ${TUNE.limits.hyperion.smite.cool} s, ${nameOf('gaze')} ${TUNE.limits.hyperion.gaze.cool} s`; },
  par: TUNE.hyperionPar, least: TUNE.hyperionLeast,
  stat: (level) => `boss-hyperion-${level}`,
  levels: HYPERION_LEVELS.map(([k]) => k),
  // (what his fight asks of the load, main.js: the duel's moves, dashes free in the air, The World held 4 s, Zenith
  // that frees, the earth's dragons, and any blow of his breaking a cast. No rail: his levels are his balance)
  rules: { kit: 'duel', freeDashes: true, timeOnly: 4, zenithFrees: true, dragons: true, interruptOnHit: true, rail: false },
};
BOSSES.hyperion = HYPERION_BOSS;
// Erebus, the Night That Follows: blendi's second boss, in a load of his own (`?boss=erebus&level=`, erebus.js), fought by
// createBossFight as Hyperion is (his adapter, below), at the same three levels. His loadout is blendi's: the Singularity
// in the Shrine's place (it has him, if opened near enough), the Chains, and his guard on the right button (no spell).
export const EREBUS_BOSS = {
  id: 'erebus', name: 'Erebus', epithet: 'the Night That Follows', art: 'ui/stage-erebus.webp',
  line: 'The night comes down on the meadow and stays. Parry his blows, give them back with the great shield, and raise your sun against his moon.',
  loadout: EREBUS_SPELLS,
  limits: TUNE.limits.erebus,
  rule: 'Easy, Normal or Hard &middot; the book is sealed &middot; Right button: tap to parry, hold to raise the great shield',
  par: TUNE.erebusPar, least: TUNE.erebusLeast,
  stat: (level) => `boss-erebus-${level}`,
  levels: HYPERION_LEVELS.map(([k]) => k),
  rules: { kit: 'duel', freeDashes: true, zenithFrees: true, dragons: true, interruptOnHit: true, rail: false },
};
BOSSES.erebus = EREBUS_BOSS;
/** The bosses fought in a load of their own, at three levels (Hyperion's and Erebus's): `?boss=<id>&level=`. */
export const SOLO = ['hyperion', 'erebus'];
const solo = (id) => SOLO.includes(id);
/** The stat a boss's clear goes to at a level: Easy's is Normal's with `-easy`. `classic`: the stat of his fight before set 2. */
export const statOf = (id, lv, classic = false) => {
  if (solo(id)) return BOSSES[id].stat(lv);
  const s = (classic ? CLASSIC : BOSSES)[id]?.stat;
  return s ? (levelOf(lv) === 'easy' ? `${s}-easy` : s) : null;
};
// Training (src/feel/gym.js, as a player has it): its own load, `?boss=training`, the Gym's drills against a sparring
// Orvane who can't fell you, with plain hints. The Bosses page links it (boss-ui.js travel('training')).
export const TRAINING = { id: 'training', name: 'Training', get line() { return `Learn to dodge, counter and break his posture against a sparring ${BOSSES.orvane.name} who can’t beat you.`; }, url: '?boss=training' };
/** A boss by its id, Hyperion among them. */
export const bossOf = (id) => BOSSES[id] ?? null;
const levelName = (lv) => HYPERION_LEVELS.find(([k]) => k === lv)?.[1] ?? lv;
/**
 * The board a boss at a level is on: `orvane-2`, `mahoraga-2-easy`, `hyperion-hard`; with `classic`, his fight before set
 * 2: `orvane`, `mahoraga-easy` (the ids those boards and their bests always had).
 */
export const boardAt = (boss, lv, classic = false) => (solo(boss) ? `${boss}-${lv}` : boss ? `${boss}${classic ? '' : '-2'}${levelOf(lv) === 'easy' ? '-easy' : ''}` : null);
/**
 * Each leaderboard by its id (a boss at a level, or Hyperion at a level): its name, its stat on Patch. Hyperion's first.
 * (The Classic boards, the fights before set 2, are no longer shown, since 2.23: their stats were archived on Patch.
 * A result from before set 2 has no board here, so `sane` refuses it.)
 */
export const BOARDS = Object.fromEntries([
  ...SOLO.flatMap((id) => HYPERION_LEVELS.map(([lv]) => [`${id}-${lv}`, { id: `${id}-${lv}`, boss: id, level: lv, classic: false, name: `${BOSSES[id].name} · ${levelName(lv)}`, stat: BOSSES[id].stat(lv) }])),
  ...BOSS_ORDER.flatMap((id) => LEVELS.map(([lv, said]) => {
    const b = boardAt(id, lv);
    return [b, { id: b, boss: id, level: lv, classic: false, name: `${BOSSES[id].name} · ${said}`, stat: statOf(id, lv) }];
  })),
]);
export const BOARD_ORDER = Object.keys(BOARDS);
/** The board a result goes to: a set 2 fight's to its own; one with no set (before 2.14) to its Classic one. */
export const boardOf = (r) => (r?.boss ? boardAt(r.boss, solo(r.boss) ? r.level : levelOf(r.level), !solo(r.boss) && r.set !== 2) : undefined);
/** A fight's pars and least believable clear (Hyperion's are his level's; Easy has its own). */
const parOf = (r) => { const B = bossOf(r.boss); return solo(r.boss) ? B.par[r.level] ?? B.par.normal : levelOf(r.level) === 'easy' ? EASY.par[r.boss] ?? B.par : B.par; };
const leastOf = (r) => { const B = bossOf(r.boss); return solo(r.boss) ? B.least[r.level] ?? B.least.normal : B.least; };

/** The fixed spells for a boss, as indices into SPELLS, in the order of keys 1 to 9. */
export function loadoutOf(id) { return (BOSSES[id]?.loadout ?? []).map((k) => SPELLS.findIndex((s) => s.key === k)).filter((i) => i >= 0); }
/** A spell's painted medallion. */
export const artOf = (key) => { const i = ALL_SPELLS.findIndex((s) => s.key === key); return i < 0 ? '' : `ui/${ALL_SPELLS[i].art ?? i + 1}.webp`; };
export const nameOf = (key) => ALL_SPELLS.find((s) => s.key === key)?.name ?? key;
/** A spell as the player is told of it in a boss's fight: its name (from SPELLS), and the key it is on: "Fire (1)". */
export const onKey = (id, key) => { const i = BOSSES[id]?.loadout.indexOf(key) ?? -1; return i >= 0 ? `${nameOf(key)} (${i + 1})` : nameOf(key); };

// ---- the grade ----
// score = answers + unhurt + time (only as much of it as there were answers to earn it), rounded; and a clear with few
// answers is held down a grade or more (BOSS_TUNING; docs/BOSS-MODE.md)
export const GRADE_AT = TUNE.gradeAt, WEIGHT = TUNE.weight, ANSWERS_FOR = TUNE.answersFor;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
export function gradeFor(score) { for (const [g, at] of GRADE_AT) if (score >= at) return g; return 'D'; }
/** The least score a grade is, and the most. */
const bandFloor = (g) => GRADE_AT.find(([k]) => k === g)?.[1] ?? 0;
const bandTop = (g) => { const i = GRADE_AT.findIndex(([k]) => k === g); return i > 0 ? GRADE_AT[i - 1][1] - 1 : 1000; };
/** The answers a fight had: what the player did that a boss is beaten by, not what it was hit with. */
export function answersOf(r) {
  if (r.boss === 'hyperion') return (r.evaded ?? 0) + (r.sunCuts ?? 0) + (r.novaUnhurt ?? 0);
  if (r.boss === 'erebus') return (r.parries ?? 0) + (r.throwsBack ?? 0) + (r.breaks ?? 0) + (r.cuts ?? 0) + (r.eclipses ?? 0) + (r.chokes ?? 0) + (r.binds ?? 0);
  return r.boss === 'mahoraga'
    ? (r.jams ?? 0) + (r.cuts ?? 0) + Math.floor((r.slips ?? 0) / 3) + (r.deflects ?? 0)
    : (r.perfect ?? 0) + (r.counters ?? 0) + (r.breaks ?? 0) + (r.verdictBroken ?? 0) + (r.thermal ?? 0) + (r.deflects ?? 0);
}
/** How much each answer counts at a fight's level (Hyperion's Easy: more; everyone else: 1). */
export const answerScale = (r) => (r?.boss === 'hyperion' ? TUNE.hyperionAnswers[r.level] ?? 1 : r?.boss === 'erebus' ? TUNE.erebusAnswers[r.level] ?? 1 : 1);
/** How many answers a fight at this level needs for `grade` (B or S): what "Held to C: B needs 3 skill moves" says. */
export const answersNeeded = (r, grade) => Math.ceil(ANSWERS_FOR[grade] / answerScale(r) - 1e-9);
/** A fight's score and grade (none for a loss), and its three parts. */
export function gradeOf(r) {
  const par = parOf(r), w = WEIGHT[r.boss] ?? WEIGHT.orvane, k = answerScale(r);
  const n = answersOf(r), points = k * Object.keys(w).reduce((a, key) => a + w[key] * (r[key] ?? 0), 0), counted = k * n;
  const P = TUNE.parts, F = TUNE.winFloor;
  const won = P.won;
  const answers = P.answers * (1 - Math.exp(-points / P.answersK));
  const unhurt = P.unhurt * clamp01(1 - (r.damage ?? 0) / (P.unhurtAt[r.boss] ?? 300));
  const quick = P.time * clamp01((par.slow - r.time) / (par.slow - par.fast)) * Math.min(1, counted / ANSWERS_FOR.S);
  let score = Math.round(won + answers + unhurt + quick);
  let grade = r.won ? gradeFor(score) : null;
  const capped = grade && ((counted < ANSWERS_FOR.B && 'SAB'.includes(grade)) ? 'C' : (counted < ANSWERS_FOR.S && grade === 'S') ? 'A' : null);
  if (capped) grade = capped;
  const floored = grade === 'D' && !(counted < F.answers && r.time > par.slow);
  if (floored) grade = F.grade;
  // (a grade held down, or lifted to the least a win is, takes the score with it, to the edge of its band: what is posted
  // to a board is read back as a letter by the score alone, boss-ui.js, and must say what the result said)
  if (grade) score = Math.min(bandTop(grade), Math.max(bandFloor(grade), score));
  const parts = { won, answers: Math.round(answers), unhurt: Math.round(unhurt), time: Math.round(quick) };
  return { points, answers: n, capped: Boolean(capped), floored, parts, score: r.won ? score : null, grade, tip: r.won ? tipFor(r, parts) : tipFor(r, null) };
}
/** One line on the result: what lifted the grade most, and the one thing that would raise it next time. */
export function tipFor(r, parts) {
  const P = TUNE.parts, most = r.most?.name ?? null;
  let next;
  if (r.boss === 'hyperion') next = (r.evaded ?? 0) < 5 ? 'Dash (Shift) clear of each blow: every one that misses you counts' : (r.sunCuts ?? 0) === 0 ? `Cut his thrown sun out of the air with the ${nameOf('cleave')}` : (r.novaUnhurt ?? 0) === 0 ? 'Get through his supernova untouched: dash away from the hole, then dash up (Space and Shift) over the blast' : most ? `Dash (Shift) clear of the ${most}` : 'Dash (Shift) clear of his blows';
  else if (r.boss === 'erebus') next = (r.parries ?? 0) < 3 ? 'Tap the right button as his blow comes: a parry throws him down' : (r.throwsBack ?? 0) === 0 ? 'Hold the right button to raise the great shield, then let go to give back what it took' : (r.eclipses ?? 0) === 0 ? `Raise ${nameOf('zenith')} against his moon: the bigger one wins the eclipse` : 'Cut his thrown moon with the ' + nameOf('cleave');
  else if (r.boss === 'mahoraga') next = (r.jams ?? 0) === 0 ? `When his wheel starts to turn, switch element: ${onKey('mahoraga', 'smite')}, ${onKey('mahoraga', 'earth')} and ${onKey('mahoraga', 'vermilion')} each count` : (r.cuts ?? 0) < 2 ? `Cut him apart with ${onKey('mahoraga', 'cleave')}: click, then drag across him` : (r.casts?.time ?? 0) === 0 ? `Stop time with ${onKey('mahoraga', 'time')} and empty ${onKey('mahoraga', 'vermilion')} into him: it lands as one blow` : most ? `Dash (Shift) through the ${most} just before it lands` : 'Dash (Shift) through his blows just before they land';
  else next = (r.perfect ?? 0) < 3 ? `Dash (Shift) the moment his hand glints for a perfect dodge, then hit him with ${onKey('orvane', 'fire')}` : (r.thermal ?? 0) === 0 ? `Hold ${onKey('orvane', 'frost')} on him until he frosts over, then cast ${onKey('orvane', 'fire')}: thermal shock` : (r.breaks ?? 0) < 2 ? `${onKey('orvane', 'gaze')} on him slows him and doubles posture damage; then ${onKey('orvane', 'earth')}` : (r.deflects ?? 0) === 0 ? `Raise ${onKey('orvane', 'ward')} with the right button just as his Rend reaches you: it flies back at him` : most ? `Dash (Shift) through the ${most}` : 'Dash (Shift) through his blows as his hand glints';
  if (!parts) return next;
  const share = [['answers', parts.answers / P.answers], ['unhurt', parts.unhurt / P.unhurt], ['time', parts.time / P.time]].sort((a, b) => b[1] - a[1]);
  const lifted = { answers: 'Your skill moves lifted it', unhurt: 'Staying unhurt lifted it', time: 'Your pace lifted it' }[share[0][0]];
  // (what to do next: the weakest part's own advice, the damage's being the blow that landed most)
  const weak = share[share.length - 1][0];
  const fix = weak === 'unhurt' && most ? `Dash (Shift) clear of the ${most}` : weak === 'time' ? (r.boss === 'erebus' ? `Hit him while he is down: after a parry, a blow given back or an eclipse, ${nameOf('explosion')} and ${nameOf('constellation')}` : r.boss === 'hyperion' ? `Hit him with ${nameOf('zenith')} and ${nameOf('explosion')} while he stands still after a move` : r.boss === 'mahoraga' ? `Use each opening: ${onKey('mahoraga', 'shrine')} as soon as his wheel jams` : 'Use each opening: great spells hit hardest right after a break') : next;
  return `${lifted} · Next time: ${fix}`;
}
/** What a refused spell says, in the prompt's place (boss-ui.js refused): resting, used up, or locked until an opening. */
export function refusal(id, key, st) {
  const n = nameOf(key);
  if (st.why === 'cool') return `${n} · ready in ${Math.ceil(st.left)} s`;
  if (st.why === 'spent') return `${n} · used up for this fight`;
  return `${n} · locked until an opening: ${BOSSES[id]?.earn ?? 'earn one first'}`;
}
/** Whether a result may be posted: a win, of a fight that is fought now (never a Classic one), fought for long enough, with numbers that can be. */
export function sane(r) {
  const B = bossOf(r?.boss);
  if (!B || (!solo(r.boss) && r.set !== B.set) || BOARDS[boardOf(r)]?.classic !== false) return false;
  return Boolean(B && r.won &&(!solo(r.boss) ? r.level == null || LEVELS.some(([k]) => k === r.level) : HYPERION_LEVELS.some(([k]) => k === r.level)) && Number.isFinite(r.time) && r.time >= leastOf(r) && r.time <= 3600 && Number.isInteger(r.score) && r.score >= 0 && r.score <= 1000 && r.damage >= 0 && r.hits >= 0);
}
/** What reaches a boss, guarded (RAIL): a function of (amount, life, LIFE) by the fight's clock `now()`. */
export function createRail(now, takes = 1) {
  const log = []; let holdUntil = -1, heldAt = 0;
  const rail = (amount, life, LIFE) => {
    const t = now();
    amount = Math.min(amount * rail.takes, RAIL.HIT * LIFE);
    while (log.length && log[0].t < t - RAIL.BURST.s) log.shift();
    const used = log.reduce((a, e) => a + e.a, 0);
    amount = Math.min(amount, Math.max(0, RAIL.BURST.share * LIFE - used));
    for (const f of RAIL.FLOORS) { const F = f * LIFE; if (life > F + 0.5 && life - amount < F) { amount = life - F; holdUntil = t + RAIL.HOLD; heldAt = F; rail.held++; } }
    if (t < holdUntil && life - amount < heldAt) amount = Math.max(0, life - heldAt);
    if (amount > 0) log.push({ t, a: amount });
    return amount;
  };
  rail.held = 0; rail.takes = takes;
  rail.clear = () => { log.length = 0; holdUntil = -1; rail.held = 0; };
  return rail;
}

// ---- personal bests, in this browser ----
const KEEP = 'small-magic.boss-best';
export const bests = (() => { try { const v = JSON.parse(localStorage.getItem(KEEP) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })();
/** Keeps `r` if it is the best yet for its boss; says whether it was. */
export function keepBest(r) {
  if (!r.won || r.score == null) return false;
  const key = boardOf(r), was = bests[key];
  if (was && was.score >= r.score) return false;
  bests[key] = { v: 1, score: r.score, grade: r.grade, time: Math.round(r.time * 10) / 10, at: Date.now() };
  try { localStorage.setItem(KEEP, JSON.stringify(bests)); } catch { /* nowhere to keep it */ }
  return true;
}

// ---- the names of what struck them, as a player would say them ----
const MOVES = {
  great: 'Great Rend', sunder: 'Sundering Palm', palm: 'Sundering Palm', rend: 'Rend', crescent: 'Crescent Rend', verdict: 'The Verdict', fault: 'The Verdict', axe: 'Axe Kick', kick: 'Kick', hammer: 'Hammer Blow', upper: 'Uppercut', pin: 'Pin', guardBreak: 'Guard Break', blink: 'Blink Strike', blades: 'Blades', shards: 'Shards', shard: 'Shards', pyre: 'Pyre', ashfall: 'Ashfall', rift: 'Rift', jab: 'Jab', combo: 'String', court: 'The Ashen Court', skyfall: 'Skyfall', plunge: 'Plunge', talon: 'Talon', barrage: 'Barrage', sigils: 'Sigils', wave: 'Wave', piston: 'Piston',
  slash: 'Blade', swing: 'Sword Swing', chop: 'Overhead Chop', sweep: 'Sweep', stomp: 'Stomp', burst: 'Burst', grab: 'Grab', hold: 'Grab', leap: 'Leaping Blow', throw: 'Thrown Slab', slab: 'Thrown Slab', rock: 'Thrown Slab', impact: 'Thrown Slab', shock: 'Shockwave', worldcut: 'World-Cutting Slash', worldCut: 'World-Cutting Slash', punch: 'Fist', swat: 'Swat', blow: 'A blow',
};
// (Hyperion's, by what his fight calls them: titan-fight.js `strike`)
Object.assign(MOVES, { sunFist: 'Sun Fist', run: 'Charging Fist', clap: 'Sun Clap', crack: 'Ground Crack', nova: 'Supernova', sunThrow: 'Thrown Sun', solarFlare: 'Solar Flare' });
// (Erebus's, by what night-boss.js calls them as they land: `hurtYou`'s last)
Object.assign(MOVES, { swipe: 'Claw', wave: 'Crescent', bolt: 'Black Lightning', moon: 'Thrown Moon', eclipse: 'Eclipse', smash: 'Hammer Down', scare: 'The Dark', ray: "Black Sun's Ray", leap: 'Pounce', flick: 'Dark Flicks', dive: 'Swoop', corona: 'Corona', collapse: 'Collapse', reap: 'Reaping', fall: 'Moonfall', stars: 'Starfall', rock: 'Falling Rock', hunt: 'The Hunt', pass: 'Passing Claw', air: 'Air Strike' });
export const moveName = (m) => MOVES[m] ?? (m ? String(m).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()) : 'A blow');

/**
 * One boss fight at a time. `deps`: kings, mahoraga, hyperion (each only if this load has him: a getter, for Hyperion,
 * who is made after the fight is), walker, world, player (the entity), spells, time, cleave, atomic, domain, shrine,
 * twister, hole, blast, purple, and the spells of the meadow's set (earth, ward, gaze, constellation, smite, vermilion),
 * why, reset (the meadow put back), onEnd(result) (the fight is over, and its after has played: show the result).
 *
 * What differs from boss to boss is his adapter (`ADAPT`, below): whether this load has him; calling him; when he has
 * come; what ends the fight; what of his own goes into the result; how long his fall or yours plays before it. The
 * rest, the tally, the limits, the openings, Easy's falls and the result, is one for all of them.
 */
export function createBossFight(deps) {
  const { kings, mahoraga, walker, world, player, why, reset } = deps;
  let id = null, level = 'normal', phase = 'idle', t = 0, clock = 0, afterFor = 0, result = null, ritualOf = null;
  let tally = null;
  if (deps.domain) deps.domain.most = BOSS_TUNING.abyss;
  const offs = [];
  // (the bosses whose arrival has been seen in this load: fought again, Retry among it, he is there at once)
  const seen = new Set(); let skip = false;
  // (the falls this fight allows, counting the one that ends it: 1 on Normal, EASY.falls on Easy)
  let fallsLeft = 1;
  // what is done right, named as it happens (combat-hud.js `call`): one short word, and the opening it earned under it
  const call = (text, o = {}) => feelBus.emit('hud:call', { text, ...o });
  // the limits: when each resting spell is ready again, the charges left, and until when an opening lasts
  // (on the limits' own clock, `lim`: the fight's, but standing still while the player's own time stop holds the world, so
  // that The World is never a way to wait out a spell's rest or to stretch an opening)
  const cools = {}, charges = {}; let openUntil = -1, opened = 0, lim = 0;
  const limitOf = (key) => BOSSES[id]?.limits?.[key] ?? null;
  /** An opening earned: true if there was none until now. */
  const open = () => { const fresh = openUntil <= lim; openUntil = lim + OPENING; opened++; return fresh; };
  /** What an opening frees, said once as it opens: "Opening: 9 Unlimited Void ready, 8 s" (nothing once it is used up). */
  function openingLine(court = false) {
    const B = BOSSES[id], key = B?.gated, L = limitOf(key);
    if (!key || !L || (L.charges && (charges[key] ?? L.charges) <= 0)) return '';
    return `Opening: ${B.loadout.indexOf(key) + 1} ${nameOf(key)} ready${court ? ' while his Court stands' : `, ${OPENING} s`}`;
  }
  /** An answer: counted by the caller, named here, and the opening it earns (if it earns one) said under it. */
  const answer = (word, opens = false) => { const fresh = opens && open(); call(word, { sub: fresh ? openingLine() : '' }); };
  // (Easy: a fall before the last is spared. They are knocked down, struck by nothing, and get up whole: entities.js spare)
  function spareFall() {
    if (phase !== 'fight' || fallsLeft <= 1) return null;
    fallsLeft--; tally.falls++;
    call('Knocked down', { sub: `${fallsLeft} ${fallsLeft === 1 ? 'fall' : 'falls'} left`, tone: 'peril', s: EASY.down + 1.2 });
    why.note(`boss mode: knocked down, ${fallsLeft} left`, 'warn');
    return { down: EASY.down, spare: EASY.spare };
  }
  const rail = createRail(() => clock, 1);
  function spent(key) { const L = limitOf(key); if (!L) return; if (L.cool) cools[key] = lim + L.cool; if (L.charges) charges[key] = Math.max(0, (charges[key] ?? L.charges) - 1); }
  // (a spell already under way: pressing it again ends, continues or lets it go, and that is never refused. The World's
  // second press, Unlimited Void let fall, the Shrine's choice, the Cleave's drag, what is held or led)
  function active(key) {
    const { time, cleave, shrine, domain, twister, hole, blast, purple, earth, ward, gaze, constellation, smite } = deps;
    switch (key) {
      case 'time': return Boolean(time?.stopped) || (time?.phase ?? 'idle') !== 'idle';
      case 'cleave': return (cleave?.phase ?? 'idle') !== 'idle';
      case 'shrine': return (shrine?.phase ?? 'idle') !== 'idle';
      case 'domain': return (domain?.phase ?? 'idle') !== 'idle';
      case 'tornado': return (twister?.phase ?? 'idle') !== 'idle';
      case 'singularity': return (hole?.phase ?? 'idle') !== 'idle';
      case 'explosion': return blast?.phase === 'gather';
      case 'purple': return purple?.phase === 'form';
      // (the meadow's set: drawn, held open, or grown and not yet let go. Vermilion's each press is a cast of its own)
      case 'earth': return Boolean(earth?.drawing);
      case 'ward': return ward?.phase === 'draw';
      case 'gaze': return gaze?.phase === 'open';
      case 'constellation': return constellation?.phase === 'draw';
      case 'smite': return smite?.phase === 'charge';
      default: return false;
    }
  }
  const fresh = () => ({ falls: 0, hits: 0, damage: 0, byMove: {}, perfect: 0, slips: 0, counters: 0, breaks: 0, verdictBroken: 0, thermal: 0, deflects: 0, cuts: 0, jams: 0, adaptations: 0, casts: {} });
  // what happened, as it happens: from the why log (what struck them, and what they slipped) and the feel bus
  offs.push(why.listen((e) => {
    if (!tally || phase !== 'fight') return;
    if (e.type === 'hit') { tally.hits++; tally.damage += e.amount; const m = e.move || e.by; tally.byMove[m] = (tally.byMove[m] ?? 0) + 1; }
    else if (e.type === 'met' && e.result === 'perfectDodge') { tally.perfect++; call('Perfect dodge'); }
    else if (e.type === 'met' || e.type === 'slip') { tally.slips++; if (id === 'mahoraga') call('Dodged', { low: true }); }
  }));
  const on = (name, fn) => { offs.push(feelBus.on(name, (d) => { if (tally && phase === 'fight') fn(d); })); };
  on('counter', () => { tally.counters++; answer('Counter'); });
  on('break', () => { tally.breaks++; answer('Posture broken', true); });
  on('thermalShock', () => { tally.thermal++; answer('Thermal shock', true); });
  on('deflect', () => { tally.deflects++; answer('Turned aside'); });
  on('verdict', (d) => { if (d?.name === 'broken') { tally.verdictBroken++; answer('Verdict broken', true); } });
  // (the spells, by what each does as it is cast: a rising edge of its own state)
  const was = {};
  const edge = (key, now) => { const r = now && !was[key]; was[key] = now; return r; };
  function castWatch() {
    const { spells, time, cleave, atomic, domain, shrine, twister } = deps;
    if (!spells) return;
    const sel = SPELLS[spells.selected]?.key, add = (k, n = 1, spend = true) => { if (k) { tally.casts[k] = (tally.casts[k] ?? 0) + n; if (spend) spent(k); } };
    // (what is thrown or poured is so in the spells' own update, after this one: it was the spell in hand then, a frame
    // ago, that did it, not one taken up since. Else a bolt let go just as The World is taken up rests The World)
    const by = was.sel ?? sel; was.sel = sel;
    const threw = spells.threw - (was.threw ?? spells.threw); was.threw = spells.threw;
    if (threw > 0) add(by, threw);
    if (edge('pour', Boolean(spells.cast?.pour))) add(by);
    if (edge('twister', twister && twister.phase !== 'idle' && twister.phase !== 'lift')) add('tornado');
    // (The World: counted as time stops; its rest begins as time moves again, however long it was held)
    if (edge('time', Boolean(time?.stopped) && (sel === 'time' || was.time))) add('time', 1, false);
    if (was.timeWas && !time?.stopped) spent('time');
    was.timeWas = Boolean(time?.stopped) && Boolean(was.time);
    if (edge('cleave', cleave?.phase === 'strike')) add('cleave');
    if (edge('atomic', atomic?.phase === 'boom')) add('atomic');
    if (edge('domain', Boolean(domain?.isOpen))) add('domain');
    if (edge('shrine', shrine?.phase === 'live')) add('shrine');
    // (and whatever the spells count as it is let go, by its own key: spells.js `loosed`. Any spell, with no edge of its own here)
    const L = spells.loosed;
    // (what was loosed before the fight began is not this fight's: the first look only notes it; a key first counted after that began at none)
    if (L) { const first = !was.loosed, seen = (was.loosed ??= {}); for (const k in L) { const n = L[k] - (seen[k] ?? (first ? L[k] : 0)); seen[k] = L[k]; if (n > 0) add(k, n); } }
  }
  const king = () => kings?.first ?? null, wild = () => mahoraga?.wild ?? null, sun = () => deps.hyperion ?? null, night = () => deps.erebus ?? null;
  // ---- each boss's own part of his fight ----
  //   has()          this load has him (else he is fought in a load of his own: main.js `travel`)
  //   call()         in 'wait': calls him if he can be, and says whether he was
  //   arrive()       in 'arrive': 'fight' once he fights, 'wait' if he was lost on his way, else nothing yet
  //   fight()        in 'fight': true he fell, false they did (or he left), else nothing
  //   settle(T)      his own into the tally as the fight ends; extra(): his own fields of the result
  //   after(won)     how long his fall, or theirs, plays before the result (s)
  const ADAPT = {
    orvane: {
      has: () => Boolean(kings),
      call() { if (!kings?.ready || kings.phase !== 'idle') return false; const f = walker.feet; kings.summon(f, walker.yaw, skip ? { skip: true } : undefined); return true; },
      arrive: (t) => (king()?.phase === 'fight' ? 'fight' : king()?.phase === 'idle' && t > 1 ? 'wait' : null),
      fight() {
        const K = king();
        // (his Court opened: open while it stands, and said so once as it opens)
        if (K?.court && !was.court && openUntil <= lim) call('His Court is open', { sub: openingLine(true) });
        was.court = Boolean(K?.court);
        if (K?.court) openUntil = Math.max(openUntil, lim + 0.5);
        if (K?.seq === 'defeat') return true;
        if (player.felled) return false;
        if (K && (K.phase === 'leave' || K.phase === 'gone' || K.phase === 'idle')) return false;
        return null;
      },
      after: (won) => (won ? 6.5 : 3.2),
    },
    mahoraga: {
      has: () => Boolean(mahoraga),
      // (fought again: no arrival. The General is there, hunting; else the ritual, said by whoever plays)
      call(dt, realDt) {
        const W = wild();
        if (W?.ready && W.phase === 'idle' && skip) { const f = walker.feet, x = f.x + Math.sin(walker.yaw) * 16, z = f.z + Math.cos(walker.yaw) * 16; W.trial({ x, z }, Math.atan2(f.x - x, f.z - z)); return true; }
        if (W?.ready && W.phase === 'idle') { W.hold(true, dt, realDt, walker.feet, walker.yaw, null); return W.phase === 'ritual'; }
        return false;
      },
      arrive(t, dt, realDt) {
        const W = wild();
        // (the words, held to the end: the exorcism ritual, said by whoever plays; then he comes up out of the shadow)
        if (W.phase === 'ritual') W.hold(true, dt, realDt, walker.feet, walker.yaw, null);
        else if (W.phase === 'fight') return 'fight';
        else if (W.phase === 'idle' || W.phase === 'fizzle') return 'wait';
        return null;
      },
      fight() {
        const W = wild();
        if (W.cut?.on && !was.sundered) { tally.cuts++; answer('Cut apart', true); }
        if ((W.jolts ?? 0) > (was.jolts ?? 0)) answer('Wheel jammed', true);
        was.jolts = W.jolts ?? 0;
        was.sundered = Boolean(W.cut?.on);
        tally.adaptations = Math.max(tally.adaptations, W.adapt?.turns ?? 0);
        if (W.phase === 'fall') return true;
        if (player.felled || W.phase === 'depart' || W.phase === 'idle') return false;
        return null;
      },
      settle(T) { const W = wild(); T.adaptations = Math.max(T.adaptations, W?.adapt?.turns ?? 0); T.jams = W?.jolts ?? T.jams; },
      after: (won) => (won ? 5.6 : 3.2),
    },
    // (Hyperion: his blows go to his own HUD, not to `player`, and are counted there, as are the moves of his you came
    // through untouched; his Easy is the same two falls, asked of this fight as each would end it: hyperion.js `spare`)
    hyperion: {
      has: () => Boolean(sun()),
      call() { const H = sun(); if (!H) return false; H.begin(level, { spare: spareFall }); return true; },
      arrive: () => 'fight',
      fight() { const o = sun()?.outcome; return o === 'won' ? true : o === 'lost' ? false : null; },
      settle(T) { const H = sun()?.tally; if (!H) return; T.hits = H.hits; T.damage = H.damage; T.byMove = { ...H.byMove }; },
      extra() { const H = sun()?.tally ?? {}; return { evaded: H.evaded ?? 0, sunCuts: H.sunCuts ?? 0, novaUnhurt: H.novaUnhurt ?? 0, dashes: H.dashes ?? 0 }; },
      after: (won) => (won ? 4.2 : 3),
    },
    // (Erebus: as Hyperion. His blows go to his own HUD and are counted there (erebus.js), with what a player earned: a
    // parry, a blow given back, what he gathers broken, his moon cut, an eclipse won, his hole choked, him chained)
    erebus: {
      has: () => Boolean(night()),
      call() { const E = night(); if (!E) return false; E.begin(level, { spare: spareFall }); return true; },
      arrive: () => 'fight',
      fight() { const o = night()?.outcome; return o === 'won' ? true : o === 'lost' ? false : null; },
      settle(T) { const E = night()?.tally; if (!E) return; T.hits = E.hits; T.damage = E.damage; T.byMove = { ...E.byMove }; },
      extra() { const E = night()?.tally ?? {}; return { parries: E.parries ?? 0, throwsBack: E.throwsBack ?? 0, breaks: E.breaks ?? 0, cuts: E.cuts ?? 0, eclipses: E.eclipses ?? 0, chokes: E.chokes ?? 0, binds: E.binds ?? 0, dashes: E.dashes ?? 0 }; },
      // (his dawn plays out: he goes to ash, the night lifts)
      after: (won) => (won ? 6 : 3),
    },
  };
  const adapt = () => ADAPT[id] ?? ADAPT.orvane;
  /** The meadow put back and whoever plays set at the start, facing the way in. */
  function arena() {
    reset();
    kings?.clear?.(); mahoraga?.clear?.(); sun()?.stand?.(); night()?.stand?.();
    // (and on the ground: flying, as in the sandbox, is not done in a boss fight; `place` sets them down)
    if (walker.flying) walker.fly(false);
    const s = world.start; walker.place(s.x, s.z, s.yaw);
    if ('pitch' in walker) walker.pitch = 0.05;
    walker.vel?.set?.(0, 0, 0);
  }
  function end(won) {
    const B = BOSSES[id], T = tally, A = adapt();
    A.settle?.(T);
    const top = Object.entries(T.byMove).sort((a, b) => b[1] - a[1])[0] ?? null;
    const r = { v: 3, set: B.set, boss: id, level, falls: T.falls, name: B.name, won, time: clock, held: rail.held, opened, hits: T.hits, damage: Math.round(T.damage), most: top ? { move: top[0], name: moveName(top[0]), n: top[1] } : null, perfect: T.perfect, slips: T.slips, counters: T.counters, breaks: T.breaks, verdictBroken: T.verdictBroken, thermal: T.thermal, deflects: T.deflects, cuts: T.cuts, jams: T.jams, adaptations: T.adaptations, ...(A.extra?.() ?? {}), casts: { ...T.casts }, loadout: B.loadout.slice() };
    Object.assign(r, gradeOf(r));
    result = r; phase = 'after'; t = 0;
    // (the King's fall and its line, or his Felled; the General's fall; Hyperion's dust: each plays out before the result is shown)
    afterFor = A.after(won);
    why.note(`boss mode: ${won ? 'won' : 'lost'} against ${B.name} in ${clock.toFixed(1)} s`, won ? 'good' : 'warn');
  }
  const api = {
    get id() { return id; }, get level() { return level; }, get phase() { return phase; },
    /** Falls left before the one that ends the fight (0 on Normal); whether this fight's arrival is skipped (a Retry). */
    get fallsLeft() { return fallsLeft - 1; }, get skipped() { return skip; }, get clock() { return clock; }, get result() { return result; }, get tally() { return tally; },
    /** A fight is going (being called, or fought): Resume and Retry mean something. */
    get live() { return phase === 'wait' || phase === 'arrive' || phase === 'fight' || phase === 'after'; },
    /**
     * Begins a fight against `which` at `lv` ('easy' or 'normal', the default) from the start, the meadow fresh. His
     * arrival plays the first time he is fought in this load; after that (Retry, or him chosen again) he is there at once,
     * unless `ceremony` says otherwise.
     */
    enter(which, lv = 'normal', { ceremony } = {}) {
      if (!BOSSES[which] || !ADAPT[which]?.has()) return false;
      if (id === 'mahoraga' && ritualOf !== null && mahoraga) mahoraga.ritual = ritualOf;
      skip = ceremony === undefined ? seen.has(which) : !ceremony; seen.add(which);
      id = which; level = levelFor(which, lv); arena(); tally = fresh(); clock = 0; t = 0; result = null;
      fallsLeft = level === 'easy' ? EASY.falls : 1;
      player.spare = spareFall; player.hurtK = level === 'easy' ? EASY.hurt[which] ?? 1 : 1;
      was.court = false;
      for (const k of Object.keys(was)) delete was[k];
      for (const k of Object.keys(cools)) delete cools[k];
      for (const k of Object.keys(charges)) delete charges[k];
      openUntil = -1; opened = 0; lim = 0; rail.clear(); rail.takes = (level === 'easy' ? EASY.takes[which] : RAIL.TAKES[which]) ?? 1;
      // (the guard on what reaches him, while this fight is fought: king.js and mahoraga.js `takes`; each new spell's
      // phenomenon scaled for him first, BOSS_TUNING.hits)
      const scale = TUNE.hits[which] ?? {};
      const guard = (a, life, LIFE, kind) => (phase === 'fight' ? rail(a * (scale[kind] ?? 1), life, LIFE) : a);
      if (king()) king().limit = which === 'orvane' ? guard : null;
      if (wild()) { wild().limit = which === 'mahoraga' ? guard : null; wild().healK = which === 'mahoraga' ? (level === 'easy' ? EASY.turnHeal : RAIL.TURN_HEAL) : 1; wild().joltRest = which === 'mahoraga' ? TUNE.joltRest : 0; }
      why.clear();
      if (which === 'mahoraga' && mahoraga) ritualOf = mahoraga.ritual;
      phase = 'wait';
      return true;
    },
    /** Whether this load can fight `which` here (else he is loaded for: main.js `travel`). */
    can(which) { return Boolean(BOSSES[which] && ADAPT[which]?.has()); },
    /** His fight is being fought, or played out: Hyperion's fight runs only then (main.js). */
    get fighting() { return phase === 'fight' || phase === 'after'; },
    /** Leaves the fight: everything of it gone. */
    leave() {
      if (id === 'mahoraga' && ritualOf !== null && mahoraga) { mahoraga.ritual = ritualOf; ritualOf = null; }
      if (phase !== 'idle') arena();
      phase = 'idle'; tally = null;
      player.spare = null; player.hurtK = 1;
      if (king()) king().limit = null;
      if (wild()) { wild().limit = null; wild().healK = 1; wild().joltRest = 0; }
    },
    /** What stands in the way of casting `key` now: { ok, why: '' | 'cool' | 'spent' | 'opening', left, of, charges }. */
    status(key) {
      const L = limitOf(key);
      if (!L) return { ok: true, why: '' };
      const left = L.charges ? (charges[key] ?? L.charges) : null;
      if (phase !== 'fight') return { ok: true, why: '', charges: left };
      if (L.charges && left <= 0) return { ok: false, why: 'spent', charges: 0 };
      if (L.cool && (cools[key] ?? -1) > lim) return { ok: false, why: 'cool', left: cools[key] - lim, of: L.cool, charges: left };
      if (L.opening && openUntil < lim) return { ok: false, why: 'opening', charges: left };
      return { ok: true, why: '', charges: left, open: L.opening ? openUntil - lim : 0, court: Boolean(L.opening && id === 'orvane' && king()?.court) };
    },
    /** Asked as the cast button goes down, and quietly while it is held (spells.js `gate`): may it be started? Never
     * refused: going on with, or ending, one already under way. Refused aloud, they are told why. */
    allows(key, quiet = false) { if (active(key)) return true; const st = api.status(key); if (!st.ok && !quiet) deps.refused?.(key, st); return st.ok; },
    /** Until when the opening earned lasts (s from now, on the limits' clock; 0 or less: none). */
    get opening() { return openUntil - lim; },
    get rail() { return rail; },
    /** (for the checks: an opening, as a break or a jam gives one) */
    test: { open: () => open() },
    update(dt, realDt) {
      if (phase === 'idle' || phase === 'done') return;
      t += realDt;
      const A = adapt();
      if (phase === 'wait') {
        // (called as soon as he can be: the authored body may still be on its way. Fought again: no arrival)
        if (A.call(dt, realDt)) { phase = 'arrive'; t = 0; }
        return;
      }
      if (phase === 'arrive') {
        const to = A.arrive(t, dt, realDt);
        if (to === 'fight') { phase = 'fight'; t = 0; } else if (to === 'wait') phase = 'wait';
        return;
      }
      if (phase === 'fight') {
        clock += realDt;
        if (!deps.time?.stopped) lim += realDt;
        castWatch();
        const won = A.fight();
        if (won != null) end(won);
        return;
      }
      if (phase === 'after' && t >= afterFor) { phase = 'done'; deps.onEnd?.(result); }
    },
    /** (for the checks) the fight's end, at once: as if he fell, or they did */
    finish(won) { if (phase === 'fight') end(Boolean(won)); },
    dispose() { for (const off of offs) off?.(); },
  };
  return api;
}
