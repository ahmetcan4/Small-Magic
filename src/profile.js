// The player's profile: everything they have done, kept in this browser first (a guest, or a copy with no Patch under it,
// has all of it), and joined with what Patch keeps of them where they are signed in. It decides nothing of the game: the
// game tells it what happened, and it says what that comes to.
//
// What is kept (KEEP, versioned) is a ledger of plain counts. The rest is worked out from it whenever it is asked for:
// the Wizard Rank and its XP, each spell's mastery, the Signature Spell. So nothing can be counted twice, an old record
// brought in is worth what it is worth, and a change to a number below changes no one's save.
//
//   begin(boss, level)   a boss fight is begun: an attempt
//   boss(r)              a fight is over (boss-mode.js's result): counted, and what it was beside what came before (the
//                        result page's deltas: `pb`, below)
//   skill(key, n)        something done right, outside Boss Mode (there, the result says all of them at once)
//   cast(key)            a spell cast. Paced: the same spell again within CAST_EVERY s is the same cast
//   duel(s)              a duel is over (duel.js's summary)
//   sync(boards)         Patch asked who they are, what it has kept and where they stand (leaderboard.js); never throws
//   rank, spells, signature, chapters, bosses, totals     what it comes to, for the pages (profile-ui.js)
//   onFeats(fn), onChange(fn), flush()
//   onRank(fn), hailed(i)   their Wizard Rank has risen, and has not been said yet (feats.js `rise`); it now has been
// createCastWatch(deps, note): watches the spells, a frame at a time, and notes each cast as it is let go.
import { BOARDS, BOARD_ORDER, boardOf, boardAt, bests, gradeFor, bossOf, artOf } from './boss-mode.js';
import { bossBest } from './boss-select.js';
import { ALL_SPELLS, COLOSSUS } from './spells.js';
import { CHAPTERS, FEATS, needOf } from './feats.js';
const DUEL_FEATS = CHAPTERS.find((c) => c.id === 'duel').feats;

const KEEP = 'small-magic.profile.v1', SAVE_KEY = 'profile', WHEEL_KEPT = 'small-magic.mahoraga';
const GRADES = 'DCBAS';

// ---- what things are worth, towards the Wizard Rank ----
/** The six ranks: from so much XP. */
export const RANKS = [[0, 'I', 'Apprentice'], [150, 'II', 'Acolyte'], [500, 'III', 'Magus'], [1200, 'IV', 'Archmage'], [2600, 'V', 'Sovereign'], [5000, 'VI', 'Eclipse Walker']];
/** A difficulty's best grade (so that raising it is worth the difference), each clear, and how much a difficulty counts. */
const GRADE_XP = { D: 20, C: 40, B: 70, A: 110, S: 160 }, CLEAR_XP = 25, LEVEL_XP = { easy: 0.6, normal: 1, hard: 1.5 }, DUEL_XP = 20;
/** What is done right in a fight: [what it is called, XP]. (`rituals`: the sandbox's ritual alone, for its feat.) */
export const SKILLS = {
  perfect: ['Perfect dodges', 2], counters: ['Counters', 3], breaks: ['Posture breaks', 4], verdictBroken: ['Verdicts broken', 10], thermal: ['Thermal shocks', 4],
  deflects: ['Deflects', 3], jams: ['Wheel jams', 4], cuts: ['Cut apart', 4], sunCuts: ['Thrown suns cut', 5], novaUnhurt: ['Supernovas unhurt', 8], evaded: ['Blows evaded', 1],
  parries: ['Parries', 4], throwsBack: ['Blows thrown back', 5], eclipses: ['Eclipses won', 8], chokes: ['Black holes choked', 6], binds: ['Chainings', 3],
  clashes: ['Domain clashes won', 15], subjugated: [`${bossOf('mahoraga').name} subjugated`, 10], rituals: ['', 0],
};
/** The casts each mastery, I to V, is reached at, and the XP each brings: bounded, so that casting on and on is worth no more. */
const MASTERY = [5, 25, 75, 175, 400], MASTERY_XP = [0, 5, 15, 35, 70, 130];
export const NUMERAL = ['', 'I', 'II', 'III', 'IV', 'V'];
// (a great spell takes far longer to cast than a bolt, and a boss longer still: each is asked for fewer)
const GREAT = new Set(['explosion', 'singularity', 'tornado', 'time', 'purple', 'atomic', 'domain', 'shrine', 'gather', 'zenith', 'doom', 'nadir', 'rose', 'lodestar']), CALLED = new Set(['mahoraga', 'king', 'hyperion', 'erebus']);
const shareOf = (key) => (CALLED.has(key) ? 0.1 : GREAT.has(key) ? 0.4 : 1);
const stepsOf = Object.fromEntries(ALL_SPELLS.map((s) => [s.key, MASTERY.map((n) => Math.ceil(n * shareOf(s.key)))]));
const BOOK = ALL_SPELLS.filter((s) => (s.key !== 'colossus' || COLOSSUS) && !s.bossOnly);
const CAST_EVERY = 0.6, SETTLE = 2500, ASK_EVERY = 60;

const count = (v, most = 1e9) => { v = Number(v); return Number.isFinite(v) && v > 0 ? Math.min(most, v) : 0; };
const better = (a, b) => (GRADES.indexOf(a) > GRADES.indexOf(b) ? a : b) || '';
const minPos = (a, b) => (a > 0 && b > 0 ? Math.min(a, b) : a || b);
const tenth = (t) => Math.round(t * 10) / 10;
const today = (now) => new Date(now).toLocaleDateString('en-CA');

const emptyDelta = () => ({ casts: {}, skills: {}, bosses: {}, duels: {}, bossStreak: {}, streak: false, duelStreak: false });
const hasDelta = (d) => Boolean(d && (d.streak || d.duelStreak || Object.keys(d.casts).length || Object.keys(d.skills).length || Object.keys(d.bosses).length || Object.keys(d.duels).length || Object.keys(d.bossStreak).length));
function addDelta(to, from) {
  if (!from) return;
  for (const [k, v] of Object.entries(from.casts)) to.casts[k] = (to.casts[k] ?? 0) + v;
  for (const [k, v] of Object.entries(from.skills)) to.skills[k] = (to.skills[k] ?? 0) + v;
  for (const [id, b] of Object.entries(from.bosses)) {
    const t = to.bosses[id] ?? (to.bosses[id] = { n: 0, w: 0, clean: 0 });
    t.n += b.n ?? 0; t.w += b.w ?? 0; t.clean += b.clean ?? 0;
  }
  for (const [k, v] of Object.entries(from.duels)) to.duels[k] = (to.duels[k] ?? 0) + v;
  for (const id of Object.keys(from.bossStreak)) to.bossStreak[id] = true;
  if (from.streak) to.streak = true;
  if (from.duelStreak) to.duelStreak = true;
}
function mergeLedger(cloud, local, d = null) {
  const c = ledger(cloud), l = ledger(local);
  const bosses = {};
  for (const id of BOARD_ORDER) {
    const cb = c.bosses[id], lb = l.bosses[id], db = d?.bosses?.[id];
    const w = Math.max(lb.w, cb.w + (db?.w ?? 0));
    const n = Math.max(w, lb.n, cb.n + (db?.n ?? 0));
    const clean = Math.max(lb.clean, cb.clean + (db?.clean ?? 0));
    bosses[id] = {
      n, w, clean,
      streak: d?.bossStreak?.[id] ? lb.streak : (cb.streak || lb.streak),
      best: Math.max(lb.best, cb.best),
      grade: better(lb.grade, cb.grade),
      score: Math.max(lb.score, cb.score),
      time: minPos(lb.time, cb.time),
    };
  }
  const classic = [...new Set([...c.classic, ...l.classic])].slice(0, 8);
  const streak = { now: d?.streak ? l.streak.now : (c.streak.now || l.streak.now), best: Math.max(l.streak.best, c.streak.best) };
  const skills = Object.fromEntries(Object.keys(SKILLS).map((k) => [k, Math.max(l.skills[k], c.skills[k] + (d?.skills?.[k] ?? 0))]));
  const duels = {
    n: Math.max(l.duels.n, c.duels.n + (d?.duels?.n ?? 0)),
    w: Math.max(l.duels.w, c.duels.w + (d?.duels?.w ?? 0)),
    online: Math.max(l.duels.online, c.duels.online + (d?.duels?.online ?? 0)),
    clean: Math.max(l.duels.clean, c.duels.clean + (d?.duels?.clean ?? 0)),
    now: d?.duelStreak ? l.duels.now : (c.duels.now || l.duels.now),
    best: Math.max(l.duels.best, c.duels.best),
    dealt: Math.max(l.duels.dealt, c.duels.dealt + (d?.duels?.dealt ?? 0)),
  };
  const casts = Object.fromEntries(BOOK.map((s) => [s.key, Math.max(l.casts[s.key], c.casts[s.key] + (d?.casts?.[s.key] ?? 0))]));
  const feats = {};
  for (const f of FEATS) {
    const cf = c.feats[f.key], lf = l.feats[f.key];
    if (cf && lf) feats[f.key] = cf < lf ? cf : lf;
    else if (cf || lf) feats[f.key] = cf || lf;
  }
  return {
    v: 2, bosses, classic, streak, skills, duels, casts, feats,
    unseen: l.unseen.filter((k) => !c.feats[k]),
    joined: l.joined || c.joined,
    crown: minPos(l.crown, c.crown),
    told: Math.max(l.told, c.told),
  };
}
const cloudDoc = (x) => ({ v: 2, bosses: x.bosses, classic: x.classic, streak: x.streak, skills: x.skills, duels: x.duels, casts: x.casts, feats: x.feats, crown: x.crown, told: x.told });
const hasAnyProgress = (x) => Object.values(x.casts).some((n) => n > 0) || Object.values(x.skills).some((n) => n > 0) || Object.values(x.bosses).some((b) => b.n > 0 || b.w > 0 || b.score > 0 || b.time > 0) || x.duels.n > 0 || Object.keys(x.feats).length > 0 || x.crown > 0 || x.classic.length > 0;

// ---- what is kept ----
const record = (r = {}) => ({ n: count(r.n), w: count(r.w), clean: count(r.clean), streak: count(r.streak), best: count(r.best), grade: GRADES.includes(r.grade) ? r.grade ?? '' : '', score: count(r.score, 1000), time: count(r.time, 3600) });
/** A ledger from whatever was kept: each number a number, and nothing that is not its own. */
function ledger(k) {
  const x = k && typeof k === 'object' ? k : {};
  const counts = (from, keys) => Object.fromEntries(keys.map((key) => [key, count(from?.[key])]));
  const l = {
    v: 2,
    bosses: Object.fromEntries(BOARD_ORDER.map((id) => [id, record(x.bosses?.[id])])),
    // (won in a fight before its set's: boss-mode.js CLASSIC. Cleared, but scored otherwise: no best of it is shown)
    classic: Array.isArray(x.classic) ? x.classic.filter((id) => typeof id === 'string').slice(0, 8) : [],
    streak: counts(x.streak, ['now', 'best']),
    skills: counts(x.skills, Object.keys(SKILLS)),
    duels: counts(x.duels, ['n', 'w', 'online', 'clean', 'now', 'best', 'dealt']),
    casts: Object.fromEntries(BOOK.map((s) => [s.key, count(x.casts?.[s.key])])),
    feats: Object.fromEntries(FEATS.filter((f) => typeof x.feats?.[f.key] === 'string').map((f) => [f.key, x.feats[f.key].slice(0, 10)])),
    unseen: Array.isArray(x.unseen) ? x.unseen.filter((key) => FEATS.some((f) => f.key === key)) : [],
    // (whose Patch record was last joined in, and the best podium place they have had)
    joined: typeof x.joined === 'string' ? x.joined : '', crown: count(x.crown, 3),
    // (the rank they have last been told they reached, by its place in RANKS; -1: kept before this was)
    told: Number.isInteger(x.told) ? Math.max(0, Math.min(RANKS.length - 1, x.told)) : -1,
  };
  // (kept before v2, a duel against the bot in Practise was counted with those against players. Of those, only the
  // wins against players were kept apart: they are all that is known of the duels now, and a duel feat stays only if
  // they earn it)
  if (!(x.v >= 2)) {
    const won = l.duels.online;
    l.duels = { n: won, w: won, online: won, clean: 0, now: 0, best: Math.min(won, 1), dealt: 0 };
    for (const f of DUEL_FEATS) if (l.feats[f.key] && f.have(l) < needOf(f, l)) delete l.feats[f.key];
    l.unseen = l.unseen.filter((key) => l.feats[key]);
  }
  return l;
}

export function createProfile({ storage = globalThis.localStorage ?? null, now = Date.now } = {}) {
  const read = (key) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };
  const parsed = (key) => { try { return JSON.parse(read(key) ?? 'null'); } catch { return null; } };
  const kept = parsed(KEEP);
  let p = ledger(kept), dirty = false, timer = 0, fight = null, player = null, crowns = [], askedAt = -Infinity, asking = null;
  let cloudBoards = null, cloudDirty = false, cloudSaving = null, delta = emptyDelta();
  const changed = new Set(), featsFns = new Set(), rankFns = new Set(), paced = {};

  // ---- what came before the profile: the bests each board kept (boss-mode.js), and Hyperion's times from before he
  // was graded (boss-select.js). Joined in at every load: it only ever raises a best, so doing it again changes nothing ----
  function better1(id, { score = 0, grade = '', time = 0 }) {
    const r = p.bosses[id]; if (!r) return;
    r.w = Math.max(1, r.w); r.n = Math.max(r.n, r.w); r.streak = Math.max(r.streak, 0);
    r.score = Math.max(r.score, count(score, 1000)); r.grade = better(r.grade, GRADES.includes(grade) ? grade : ''); r.time = r.time && time ? Math.min(r.time, time) : r.time || time;
  }
  function bringIn() {
    for (const [id, b] of Object.entries(bests)) {
      if (BOARDS[id]) better1(id, { score: b?.score, grade: b?.grade ?? '', time: count(b?.time, 3600) });
      else if (b && !p.classic.includes(id)) p.classic.push(id);
    }
    for (const lv of ['easy', 'normal', 'hard']) { const t = count(read(bossBest(lv)), 3600); if (t) better1(boardAt('hyperion', lv), { time: tenth(t) }); }
    // (he was won over before there was a profile to write it in)
    if (parsed(WHEEL_KEPT)?.tamed) { p.skills.rituals = Math.max(1, p.skills.rituals); p.skills.subjugated = Math.max(1, p.skills.subjugated); }
  }

  // ---- what it comes to ----
  const tierOf = (key, n = p.casts[key] ?? 0) => { let t = 0; while (t < 5 && n >= stepsOf[key][t]) t++; return t; };
  const spells = () => BOOK.map((s) => {
    const n = p.casts[s.key], tier = tierOf(s.key, n), from = tier ? stepsOf[s.key][tier - 1] : 0, next = stepsOf[s.key][tier] ?? null;
    return { key: s.key, name: s.name, art: artOf(s.key), colour: s.colour, says: s.says, n, tier, next, k: next ? (n - from) / (next - from) : 1, used: n / shareOf(s.key) };
  });
  const totals = () => { const rs = Object.values(p.bosses), sum = (k) => rs.reduce((a, r) => a + r[k], 0); return { clears: sum('w'), attempts: sum('n'), clean: sum('clean') }; };
  /** The ledger as a feat reads it (feats.js `have`). */
  const view = () => ({
    skills: p.skills, duels: p.duels, streak: p.streak, crown: p.crown, spells: spells(), clean: totals().clean,
    tierMost: Math.max(...BOOK.map((s) => tierOf(s.key))),
    cleared: (boss, level = null) => Number(BOARD_ORDER.some((id) => BOARDS[id].boss === boss && (!level || BOARDS[id].level === level) && p.bosses[id].w > 0) || p.classic.some((id) => (level ? id === boardAt(boss, level, true) : id.startsWith(boss)))),
    graded: (g) => Number(Object.values(p.bosses).some((r) => r.grade === g)),
  });
  function xpNow() {
    let xp = 0;
    for (const id of BOARD_ORDER) { const r = p.bosses[id], k = LEVEL_XP[BOARDS[id].level] ?? 1; xp += k * ((GRADE_XP[r.grade] ?? (r.w ? GRADE_XP.D : 0)) + CLEAR_XP * r.w); }
    for (const k in SKILLS) xp += SKILLS[k][1] * p.skills[k];
    for (const s of BOOK) xp += MASTERY_XP[tierOf(s.key)];
    for (const f of FEATS) if (p.feats[f.key]) xp += f.xp;
    return Math.round(xp + DUEL_XP * p.duels.w);
  }
  function rankAt(xp) {
    let i = 0; while (i < RANKS.length - 1 && xp >= RANKS[i + 1][0]) i++;
    const [from, numeral, name] = RANKS[i], next = RANKS[i + 1] ?? null;
    return { i, numeral, name, xp, next: next && { at: next[0], name: next[2], numeral: next[1] }, k: next ? (xp - from) / (next[0] - from) : 1 };
  }

  // ---- kept, and told ----
  const tell = () => { for (const fn of changed) fn(); };
  /** The feats won since it was last asked. `quiet`: kept as won, with nothing said (an old record, brought in). */
  function weigh(quiet = false) {
    const v = view(), got = FEATS.filter((f) => !p.feats[f.key] && f.have(v) >= needOf(f, v));
    for (const f of got) { p.feats[f.key] = today(now()); if (!quiet) p.unseen.push(f.key); }
    if (got.length) { dirty = true; if (!quiet) for (const fn of featsFns) fn(got); }
    return got;
  }
  function pushCloud() {
    if (cloudSaving) return cloudSaving;
    if (!cloudDirty || !cloudBoards?.on || !player || typeof cloudBoards.saveUpdate !== 'function') return null;
    const b = cloudBoards;
    cloudSaving = (async () => {
      while (cloudDirty && b?.on && player) {
        cloudDirty = false;
        const snap = ledger(p), snapDelta = delta;
        delta = emptyDelta();
        const saved = await b.saveUpdate(SAVE_KEY, (prev) => cloudDoc(mergeLedger(prev, snap, snapDelta)));
        if (!saved) { addDelta(delta, snapDelta); cloudDirty = true; break; }
        const merged = mergeLedger(saved, p, delta);
        merged.unseen = p.unseen.filter((k) => !saved.feats?.[k]);
        merged.joined = p.joined;
        p = merged;
        try { storage?.setItem(KEEP, JSON.stringify(p)); } catch { /* nowhere to keep it */ }
        tell();
      }
    })().finally(() => { cloudSaving = null; });
    return cloudSaving;
  }
  function flush() {
    if (timer) { clearTimeout(timer); timer = 0; }
    if (!dirty) { if (cloudDirty) pushCloud(); return; }
    weigh(); dirty = false;
    const r = rankFns.size ? rankAt(xpNow()) : null;
    try { storage?.setItem(KEEP, JSON.stringify(p)); } catch { /* nowhere to keep it */ }
    tell();
    if (r && r.i > p.told) for (const fn of rankFns) fn(r);
    if (cloudDirty) pushCloud();
  }
  /** Flushes local state and, if a Patch cloud save is pending or in flight, awaits it up to `waitMs` before navigation. */
  function flushCloud(waitMs = 450) {
    flush();
    const pending = cloudSaving ?? (cloudDirty ? pushCloud() : null);
    if (!pending) return null;
    return Promise.race([pending, new Promise((r) => setTimeout(r, waitMs))]);
  }
  // (a count made in play is written a moment later, with whatever else came in it: never a write a frame)
  const soon = () => { dirty = true; if (!timer) timer = setTimeout(flush, SETTLE); };

  // (the first time: what they have already done is theirs, and is not announced one banner after another)
  bringIn(); weigh(!kept);
  if (p.told < 0) p.told = rankAt(xpNow()).i;
  if (!kept || dirty || !(kept.v >= 2)) { dirty = true; flush(); }
  if (typeof addEventListener === 'function') {
    // (every way into another mode is a load of the page: what is not written yet is written as this one goes)
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    // (the game open in another tab has written it: merged monotonically so neither tab loses counts)
    addEventListener('storage', (e) => { if (e.key === KEEP && e.newValue) { const other = parsed(KEEP); if (other) { p = mergeLedger(other, p, delta); tell(); } } });
  }

  const bumpBoss = (id, key, n = 1) => { const b = delta.bosses[id] ?? (delta.bosses[id] = { n: 0, w: 0, clean: 0 }); b[key] += n; };
  const api = {
    /** A fight is begun: an attempt, and the XP it is begun with (what it brings is counted from here). */
    begin(boss, level) {
      const id = boardAt(boss, level ?? 'normal'); if (!p.bosses[id]) return;
      p.bosses[id].n++; bumpBoss(id, 'n'); cloudDirty = true; fight = { id, xp: xpNow() }; soon();
    },
    /**
     * A fight is over. Counts it, and gives what it was beside what came before (or null: a fight with no board):
     *   first, firstS        their first clear of this boss at this level; their first S of it
     *   score, time          how much better than their best so far (points more; seconds quicker); null: nothing to set it beside
     *   best                 their best until now: { grade, score, time }, or null
     *   streak               boss fights won in a row, this one among them
     *   xp, rank, up, feats  what it brought; their rank now; whether that is a new one; the feats won by it
     *   from                 how far along the rank they are in now they were before it, 0 to 1
     */
    boss(r) {
      const id = boardOf(r), b = p.bosses[id]; if (!b) return null;
      const was = { ...b }, xp0 = fight?.id === id ? fight.xp : xpNow(), before = rankAt(xp0);
      if (fight?.id !== id) { b.n++; bumpBoss(id, 'n'); }
      fight = null;
      for (const k in SKILLS) if (r[k] > 0) { const add = count(r[k], 999); p.skills[k] += add; delta.skills[k] = (delta.skills[k] ?? 0) + add; }
      const pb = { won: Boolean(r.won), first: false, firstS: false, score: null, time: null, best: was.score || was.time ? { grade: was.grade, score: was.score, time: was.time } : null };
      if (r.won) {
        const time = tenth(r.time);
        pb.first = !was.w; pb.firstS = r.grade === 'S' && was.grade !== 'S';
        if (was.score) pb.score = r.score - was.score;
        if (was.time) pb.time = tenth(was.time - time);
        b.w++; bumpBoss(id, 'w'); b.streak++; p.streak.now++; if (r.damage === 0) { b.clean++; bumpBoss(id, 'clean'); }
        b.best = Math.max(b.best, b.streak); p.streak.best = Math.max(p.streak.best, p.streak.now);
        b.score = Math.max(b.score, count(r.score, 1000)); b.grade = better(b.grade, r.grade); b.time = b.time ? Math.min(b.time, time) : time;
        if (r.boss === 'mahoraga') { p.skills.subjugated++; delta.skills.subjugated = (delta.skills.subjugated ?? 0) + 1; }
      } else b.streak = p.streak.now = 0;
      delta.bossStreak[id] = true; delta.streak = true;
      dirty = true; cloudDirty = true;
      const feats = weigh(), xp = xpNow(), rank = rankAt(xp);
      flush();
      return { ...pb, streak: p.streak.now, xp: xp - xp0, rank, up: rank.i > before.i, from: rank.i > before.i ? 0 : before.k, feats };
    },
    skill(key, n = 1) { if (!(key in SKILLS)) return; p.skills[key] += n; delta.skills[key] = (delta.skills[key] ?? 0) + n; cloudDirty = true; soon(); },
    cast(key) {
      if (!(key in p.casts)) return;
      const t = now() / 1000; if (t - (paced[key] ?? -9) < CAST_EVERY) return;
      paced[key] = t; p.casts[key]++; delta.casts[key] = (delta.casts[key] ?? 0) + 1; cloudDirty = true; soon();
    },
    /** A duel's end: counted only against another player. Practise against the bot is not a duel won or lost. */
    duel(s) {
      if (!s?.online) return;
      const d = p.duels, dealt = Math.round(count(s.dealt, 1e5));
      d.n++; d.dealt += dealt;
      delta.duels.n = (delta.duels.n ?? 0) + 1; delta.duels.dealt = (delta.duels.dealt ?? 0) + dealt;
      if (s.won) {
        d.w++; d.now++; d.best = Math.max(d.best, d.now);
        delta.duels.w = (delta.duels.w ?? 0) + 1;
        d.online++; delta.duels.online = (delta.duels.online ?? 0) + 1;
        if (s.score?.foe === 0) { d.clean++; delta.duels.clean = (delta.duels.clean ?? 0) + 1; }
      } else d.now = 0;
      delta.duelStreak = true;
      dirty = true; cloudDirty = true; flush();
    },

    /**
     * Where the game is on Patch: who they are, their cloud save & bests joined in, and the podiums they stand on.
     * Asked at most once a minute (`force`: now). Off Patch, or for a guest, or if any of it fails, all here is as it was.
     */
    sync(boards, force = false) {
      if (!boards?.on) return Promise.resolve();
      cloudBoards = boards;
      if (asking) return asking;
      if (!force && performance.now() / 1000 - askedAt < ASK_EVERY) return Promise.resolve();
      askedAt = performance.now() / 1000;
      return (asking = (async () => {
        try {
          const me = await boards.who(), id = me?.id != null ? String(me.id) : '';
          if (id !== String(player?.id ?? '')) crowns = [];
          player = me ?? null; tell();
          if (!me) return;
          // (what was won here and not yet weighed is said first: then, the first time this player is seen on this
          // device, what Patch already had of them is taken in without a word)
          const hadDirty = dirty;
          if (hadDirty) { weigh(); dirty = false; try { storage?.setItem(KEEP, JSON.stringify(p)); } catch { /* nowhere to keep it */ } }
          const [stats, cloud] = await Promise.all([
            boards.stats(),
            typeof boards.saveGet === 'function' ? boards.saveGet(SAVE_KEY) : null,
          ]);
          const quiet = p.joined !== id;
          if (cloud) {
            const merged = mergeLedger(cloud, p, delta);
            merged.unseen = quiet ? [] : p.unseen.filter((k) => !cloud.feats?.[k]);
            p = merged;
          }
          for (const bid of BOARD_ORDER) { const score = Math.round(count(stats?.[BOARDS[bid].stat], 1000)); if (score) better1(bid, { score, grade: gradeFor(score) }); }
          const at = await Promise.all(BOARD_ORDER.map(async (bid) => ({ ...BOARDS[bid], place: (await boards.read(BOARDS[bid].stat))?.mine?.rank ?? 0 })));
          crowns = at.filter((b) => b.place >= 1 && b.place <= 3).sort((a, b) => a.place - b.place).map((b) => ({ place: b.place, boss: bossOf(b.boss).name, level: b.level, name: b.name }));
          if (crowns.length) p.crown = p.crown ? Math.min(p.crown, crowns[0].place) : crowns[0].place;
          p.joined = id; weigh(quiet); if (quiet) p.told = Math.max(p.told, rankAt(xpNow()).i);
          const needPush = hasDelta(delta) || (hasAnyProgress(p) && (!cloud || JSON.stringify(cloudDoc(ledger(cloud))) !== JSON.stringify(cloudDoc(p))));
          if (needPush) cloudDirty = true;
          dirty = true; flush();
          if (cloudSaving) await cloudSaving;
        } catch (e) { console.info('profile not joined with Patch:', e?.code ?? e?.message ?? e); } finally { asking = null; tell(); }
      })());
    },
    /** Whoever plays, as Patch has them ({ id, name, picture }), or null: a guest. The podium places they hold now, the best first. */
    get player() { return player; }, get crowns() { return crowns; },

    get rank() { return rankAt(xpNow()); },
    get spells() { return spells(); },
    /** The spell most theirs: the most cast, a great spell's casts counting for more. Null before there is one. */
    get signature() { return spells().reduce((a, s) => (s.used > (a?.used ?? 0) ? s : a), null); },
    /** Each boss's difficulties, with what they have done at each. */
    bosses(boss) { return BOARD_ORDER.filter((id) => BOARDS[id].boss === boss).map((id) => ({ id, level: BOARDS[id].level, ...p.bosses[id] })); },
    get totals() { return { ...totals(), streak: { ...p.streak }, skills: { ...p.skills }, duels: { ...p.duels } }; },
    /** The feats by chapter, each with the day it was won (or false) and how far along it is, 0 to 1. (The podium's: only signed in on Patch.) */
    get chapters() {
      const v = view();
      return CHAPTERS.filter((c) => !c.patch || player).map((c) => ({ ...c, feats: c.feats.map((f) => { const need = needOf(f, v), have = Math.min(need, f.have(v)); return { ...f, need, have, k: need ? have / need : 0, won: p.feats[f.key] ?? false, fresh: p.unseen.includes(f.key), place: f.emblem === 'crown' ? p.crown : 0 }; }) }));
    },
    /** How many feats have been won and not looked at; and that they now have been. */
    get unseen() { return p.unseen.length; },
    seen() { if (p.unseen.length) { p.unseen = []; dirty = true; flush(); } },
    onFeats(fn) { featsFns.add(fn); return () => featsFns.delete(fn); },
    /** Told of a rank reached and not yet said, at once if there is one (the page was left before it could be), until `hailed`. */
    onRank(fn) { rankFns.add(fn); const r = rankAt(xpNow()); if (r.i > p.told) fn(r); return () => rankFns.delete(fn); },
    hailed(i) { if (i > p.told) { p.told = i; dirty = true; cloudDirty = true; flush(); } },
    onChange(fn) { changed.add(fn); return () => changed.delete(fn); },
    flush,
    flushCloud,
    /** (for the checks) what is kept, as it is kept */
    get ledger() { return p; },
  };
  return api;
}

/**
 * Notes each spell as it is cast (`note(key)`), whichever way it is cast, from what the spells already say of themselves;
 * called once a frame, after them. It makes nothing as it runs. A spell whose own state says it is under way is noted as
 * that begins, and only while it is the one in hand (a friend's, in a meadow two share, is not theirs).
 */
const LOOSED = ['earth', 'ward', 'gaze', 'constellation', 'smite', 'vermilion', 'rose'];
export function createCastWatch({ spells, list, time, twister, cleave, atomic, domain, shrine, gather, lodestar = null, zenith, nadir, doom, vermilion = null, mahoraga, kings, suns = () => null, nights = () => null }, note) {
  let sel = null, was = false, threw = spells.threw, vLeft = vermilion?.left ?? null;
  const loosed = {};
  /** Whether the spell in hand is under way, for those that are only told by that. */
  function under(key) {
    switch (key) {
      case 'frost': case 'growth': return Boolean(spells.cast.pour);
      case 'time': return Boolean(time?.stopped) && !time.farOn;
      case 'tornado': return Boolean(twister) && twister.phase !== 'idle' && twister.phase !== 'lift';
      case 'cleave': return cleave?.phase === 'strike';
      case 'atomic': return atomic?.phase === 'boom';
      case 'domain': return Boolean(domain?.isOpen) && !domain.farOn;
      case 'shrine': return shrine?.phase === 'live' && !shrine.farOn;
      case 'gather': return Boolean(gather?.busy);
      case 'lodestar': return Boolean(lodestar?.busy);
      case 'zenith': return Boolean(zenith?.busy);
      case 'nadir': return Boolean(nadir?.busy);
      case 'doom': return Boolean(doom?.busy);
      case 'mahoraga': { const ph = mahoraga?.phase; return Boolean(ph) && ph !== 'idle' && ph !== 'ritual' && ph !== 'fizzle'; }
      case 'king': { const ph = kings?.phase; return Boolean(ph) && ph !== 'idle' && ph !== 'invite'; }
      case 'hyperion': { const ph = suns()?.phase; return Boolean(ph) && ph !== 'idle'; }
      case 'erebus': { const ph = nights()?.phase; return Boolean(ph) && ph !== 'idle'; }
      default: return false;
    }
  }
  return () => {
    const key = list[spells.selected]?.key ?? null;
    // (what is thrown was thrown by the spell in hand when it was let go, not by one taken up since)
    if (spells.threw !== threw) { const active = key ?? sel; if (spells.threw > threw && active) note(active); threw = spells.threw; }
    for (let i = 0; i < LOOSED.length; i++) { const k = LOOSED[i], n = spells.loosed[k] ?? 0; if (n > (loosed[k] ?? 0)) note(k); loosed[k] = n; }
    if (vermilion) { const left = vermilion.left; if (vLeft !== null && left < vLeft) note('vermilion'); vLeft = left; }
    // (a spell taken up while one like it is already under way has not been cast by that)
    const on = under(key);
    if (key !== sel) { sel = key; was = on; return; }
    if (on && !was) note(key);
    was = on;
  };
}
