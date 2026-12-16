// The player's profile, with nothing of the game running (src/profile.js, src/feats.js): what came before it is brought
// in and not announced, a fight's result says what it was beside the best before it, each number is counted once, what
// is kept comes back as it was, rubbish in the store is survived, and Patch being absent, slow or broken changes nothing.
// Run: node tools/profile-test.mjs
import assert from 'node:assert/strict';

const store = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const KEEP = 'small-magic.profile.v1';
// (boss-mode.js reads its bests from localStorage as it loads)
globalThis.localStorage = store({ 'small-magic.boss-best': JSON.stringify({ 'orvane-2': { v: 2, score: 784, grade: 'A', time: 141.2, at: 1 }, mahoraga: { score: 900, grade: 'S', time: 90 } }), 'small-magic.boss.sun.easy': '201.37' });
const { createProfile, createCastWatch, RANKS } = await import('../src/profile.js');
const { ALL_SPELLS } = await import('../src/spells.js');
const { FEATS, CHAPTERS, EMBLEMS } = await import('../src/feats.js');

let failed = 0;
const test = async (name, fn) => { try { await fn(); console.log('  ok ', name); } catch (e) { failed++; console.log('FAIL ', name, '\n      ', e.message.split('\n').join('\n       ')); } };
const win = (o = {}) => ({ boss: 'orvane', level: 'normal', set: 2, won: true, time: 120.04, damage: 10, hits: 1, score: 866, grade: 'A', perfect: 4, counters: 2, breaks: 1, verdictBroken: 0, thermal: 1, deflects: 0, cuts: 0, jams: 0, evaded: 0, sunCuts: 0, novaUnhurt: 0, ...o });
let clock = 1.8e12;
const now = () => clock;

await test('the feats are whole: each has a key of its own, words, XP and a face', () => {
  assert.equal(new Set(FEATS.map((f) => f.key)).size, FEATS.length);
  for (const f of FEATS) { assert.ok(f.name && f.rule && f.xp > 0, f.key); assert.ok(f.art || f.num || EMBLEMS[f.emblem], f.key); assert.ok(!/undefined/.test(f.rule + (f.art ?? '')), f.key); }
  assert.equal(CHAPTERS.filter((c) => !c.patch).length, 4);
});

await test('what came before is brought in, once, and nothing is announced', () => {
  const s = store(globalThis.localStorage.m); for (const [k, v] of globalThis.localStorage.m) s.setItem(k, v);
  const p = createProfile({ storage: s, now }), o = p.bosses('orvane').find((b) => b.level === 'normal');
  assert.deepEqual([o.w, o.score, o.grade, o.time], [1, 784, 'A', 141.2]);
  assert.equal(p.bosses('hyperion').find((b) => b.level === 'easy').time, 201.4);
  assert.equal(p.bosses('mahoraga').every((b) => !b.w), true, 'a Classic clear is not in the table');
  const won = p.chapters.flatMap((c) => c.feats).filter((f) => f.won).map((f) => f.key);
  assert.deepEqual(won.sort(), ['crownless', 'sunfall', 'wheel-stops']);
  assert.equal(p.unseen, 0);
  const again = createProfile({ storage: s, now });
  assert.deepEqual(again.ledger, p.ledger);
});

// (a guest with nothing: boss-mode's own bests are the ones above, so a fresh wizard is tested at a boss they have not)
const fresh = () => createProfile({ storage: store(), now });
await test('a first clear, then a better one, then a worse', () => {
  const p = fresh(), V = { boss: 'mahoraga' }, got = []; p.onFeats((f) => got.push(...f.map((x) => x.key)));
  p.begin('mahoraga', 'easy');
  const a = p.boss(win({ ...V, level: 'easy', score: 700, grade: 'B', time: 150 }));
  assert.equal(a.first, true); assert.equal(a.score, null); assert.equal(a.best, null); assert.equal(a.streak, 1); assert.ok(a.xp > 0);
  p.begin('mahoraga', 'easy');
  const b = p.boss(win({ ...V, level: 'easy', score: 910, grade: 'S', time: 137.6, damage: 0 }));
  assert.equal(b.first, false); assert.equal(b.firstS, true); assert.equal(b.score, 210); assert.equal(b.time, 12.4); assert.equal(b.streak, 2);
  assert.ok(got.includes('perfect-form') && got.includes('not-a-scratch'));
  const c = p.boss(win({ ...V, level: 'easy', score: 640, grade: 'C', time: 170 }));
  assert.equal(c.score, -270); assert.equal(c.time, -32.4); assert.equal(c.best.score, 910);
  const t = p.bosses('mahoraga').find((x) => x.level === 'easy');
  assert.deepEqual([t.n, t.w, t.clean, t.score, t.grade, t.time, t.best], [3, 3, 1, 910, 'S', 137.6, 3]);
});

await test('a loss is an attempt, ends the streak, and keeps what was done right', () => {
  const p = fresh(); p.begin('mahoraga', 'normal'); p.boss(win({ boss: 'mahoraga' }));
  const before = p.totals; p.begin('mahoraga', 'normal');
  const r = p.boss(win({ boss: 'mahoraga', won: false, perfect: 5, score: 0, grade: 'D' }));
  assert.equal(r.streak, 0); assert.equal(r.first, false); assert.ok(r.xp > 0);
  assert.equal(p.totals.attempts, before.attempts + 1); assert.equal(p.totals.clears, before.clears); assert.equal(p.totals.skills.perfect, before.skills.perfect + 5);
});

await test('a fight with no board is not counted', () => { const p = fresh(), x = JSON.stringify(p.ledger); assert.equal(p.boss(win({ set: 1 })), null); assert.equal(p.boss({}), null); assert.equal(JSON.stringify(p.ledger), x); });

await test('casts are paced, and mastery is bounded', () => {
  const p = fresh(), xp = p.rank.xp;
  for (let i = 0; i < 50; i++) p.cast('fire');
  assert.equal(p.ledger.casts.fire, 1);
  for (let i = 0; i < 3000; i++) { clock += 700; p.cast('fire'); }
  const f = p.spells.find((s) => s.key === 'fire');
  assert.equal(f.tier, 5); assert.equal(f.k, 1); assert.equal(p.signature.key, 'fire');
  p.flush(); assert.ok(p.rank.xp - xp <= 130 + 100, 'one spell, cast for ever, is worth its mastery and one feat');
  p.cast('nonsense'); p.skill('nonsense'); assert.ok(!('nonsense' in p.ledger.casts) && !('nonsense' in p.ledger.skills));
});

await test('duels: only those against another player count', () => {
  const p = fresh(); for (let i = 0; i < 3; i++) p.duel({ won: true, online: true, dealt: 100.4, score: { you: 3, foe: i } });
  p.duel({ won: false, online: true, dealt: 20, score: { you: 1, foe: 3 } });
  assert.deepEqual(p.ledger.duels, { n: 4, w: 3, online: 3, clean: 1, now: 0, best: 3, dealt: 320 });
  assert.equal(p.unseen, 3); p.seen(); assert.equal(p.unseen, 0);
  const xp = p.rank.xp, before = JSON.stringify(p.ledger.duels);
  for (let i = 0; i < 30; i++) p.duel({ won: true, online: false, dealt: 500, score: { you: 3, foe: 0 } });
  p.duel({ won: false, dealt: 20, score: { you: 0, foe: 3 } });
  assert.equal(JSON.stringify(p.ledger.duels), before, 'Practise against the bot is not counted');
  assert.equal(p.rank.xp, xp); assert.equal(p.unseen, 0);
  const bot = fresh(); for (let i = 0; i < 25; i++) bot.duel({ won: true, online: false, score: { you: 3, foe: 0 } });
  assert.equal(bot.ledger.duels.w, 0); assert.ok(bot.chapters.find((c) => c.id === 'duel').feats.every((f) => !f.won));
});

await test('a save from before: the bot’s duels are taken out, and the feats only they earned', () => {
  const old = (duels, feats, unseen = []) => store({ [KEEP]: JSON.stringify({ v: 1, duels, feats, unseen, casts: { fire: 7 } }) });
  const s = old({ n: 9, w: 6, online: 0, clean: 2, now: 3, best: 4, dealt: 900 }, { 'first-blood': '2026-12-01', 'clean-sheet': '2026-12-01', 'hot-hand': '2026-12-02', sunfall: '2026-11-02' }, ['hot-hand']);
  const p = createProfile({ storage: s, now });
  assert.deepEqual(p.ledger.duels, { n: 0, w: 0, online: 0, clean: 0, now: 0, best: 0, dealt: 0 });
  assert.ok(p.ledger.feats.sunfall && !['first-blood', 'clean-sheet', 'hot-hand', 'duelist'].some((k) => p.ledger.feats[k])); assert.ok(!p.ledger.unseen.includes('hot-hand')); assert.equal(p.ledger.casts.fire, 7);
  assert.equal(JSON.parse(s.getItem(KEEP)).v, 2, 'and it is written back as it is now');
  assert.deepEqual(createProfile({ storage: s, now }).ledger, p.ledger, 'once: a v2 save is left as it is');
  const q = createProfile({ storage: old({ n: 40, w: 30, online: 26, clean: 5, now: 2, best: 6 }, { 'first-blood': '2026-12-01', duelist: '2026-12-09', 'hot-hand': '2026-12-02' }), now });
  assert.deepEqual([q.ledger.duels.w, q.ledger.duels.best, q.ledger.feats['first-blood'], q.ledger.feats.duelist, q.ledger.feats['hot-hand']], [26, 1, '2026-12-01', '2026-12-09', undefined]);
});

await test('the ranks rise, and the bar with them', () => {
  const p = fresh(); let last = -1;
  for (let i = 0; i < 120; i++) { p.boss(win({ boss: 'hyperion', level: 'hard', score: 950, grade: 'S', damage: 0 })); const r = p.rank; assert.ok(r.i >= last && r.k >= 0 && r.k <= 1); last = r.i; }
  assert.equal(p.rank.name, RANKS.at(-1)[2]); assert.equal(p.rank.next, null);
});

await test('rubbish in the store, or no store at all', () => {
  for (const bad of ['{', '7', 'null', '[]', '{"v":1,"casts":{"fire":"x"},"bosses":{"orvane-2":{"w":-4,"grade":"ZZ"}},"unseen":[1],"feats":{"sunfall":9}}']) {
    const p = createProfile({ storage: store({ [KEEP]: bad }), now }); assert.equal(p.ledger.casts.fire, 0); assert.ok(Number.isFinite(p.rank.xp)); p.boss(win());
  }
  const p = createProfile({ storage: { getItem() { throw new Error('no'); }, setItem() { throw new Error('full'); } }, now }); assert.ok(p.boss(win()).xp >= 0);
});

await test('Patch: joined without a word the first time, crowns read, and every failure survived', async () => {
  const stats = { 'boss-hyperion-hard': 905, 'boss-varuun': 'x' }, me = { id: 'u1', name: 'Wizard' };
  const boards = { on: true, who: async () => me, stats: async () => stats, read: async (s) => ({ rows: [], mine: s === 'boss-hyperion-hard' ? { rank: 2 } : { rank: 40 } }) };
  const p = fresh(), got = []; p.onFeats((f) => got.push(...f));
  await p.sync(boards);
  const h = p.bosses('hyperion').find((b) => b.level === 'hard');
  assert.deepEqual([h.score, h.grade, h.w], [905, 'S', 1]); assert.equal(got.length, 0); assert.equal(p.crowns[0].place, 2); assert.equal(p.ledger.crown, 2);
  assert.equal(p.chapters.at(-1).id, 'podium'); assert.ok(p.chapters.at(-1).feats[0].won);
  for (const broken of [{ on: false }, null, { on: true, who: async () => { throw new Error('x'); } }, { on: true, who: async () => me, stats: async () => null, read: async () => null }, { on: true, who: async () => null }]) {
    const q = fresh(), x = JSON.stringify(q.ledger.bosses); await q.sync(broken, true); assert.equal(JSON.stringify(q.ledger.bosses), x);
  }
  const g = fresh(); assert.ok(g.chapters.every((c) => c.id !== 'podium'), 'a guest is not shown what only Patch has');
});

await test('a new rank is told until it has been said, then never again; Patch\'s record raises one without a word', async () => {
  const s = store(), p = createProfile({ storage: s, now }), got = []; p.onRank((r) => got.push(r.i)); assert.equal(got.length, 0);
  const before = p.rank; p.begin('mahoraga', 'normal');
  const r = p.boss(win({ boss: 'mahoraga', score: 930, grade: 'S', damage: 0 }));
  assert.ok(r.up && r.rank.i > before.i); assert.equal(r.from, 0); assert.deepEqual(got, [r.rank.i]);
  // (the page left before it was said: said the next time, and once said, not again)
  const q = createProfile({ storage: s, now }), late = []; q.onRank((x) => { late.push(x.i); q.hailed(x.i); }); assert.deepEqual(late, [r.rank.i]);
  const t = createProfile({ storage: s, now }), never = []; t.onRank((x) => never.push(x.i)); assert.equal(never.length, 0);
  const k = t.rank.k, next = (t.begin('mahoraga', 'easy'), t.boss(win({ boss: 'mahoraga', level: 'easy', won: false, perfect: 1, counters: 0, breaks: 0, thermal: 0 })));
  if (!next.up) { assert.equal(next.from, k); assert.ok(next.rank.k >= next.from); }
  // (a ledger from before this was kept)
  const old = { ...JSON.parse(s.getItem(KEEP)) }; delete old.told;
  const o = createProfile({ storage: store({ [KEEP]: JSON.stringify(old) }), now }), hush = []; o.onRank((x) => hush.push(x.i)); assert.equal(hush.length, 0);
  const b = fresh(), said = []; b.onRank((x) => said.push(x.i));
  await b.sync({ on: true, who: async () => ({ id: 'u9' }), stats: async () => ({ 'boss-hyperion-hard': 905, 'boss-varuun': 930 }), read: async () => null });
  assert.equal(said.length, 0); assert.equal(b.ledger.told, b.rank.i);
});

await test('the cast watch notes each cast once', () => {
  const list = ALL_SPELLS, at = (k) => list.findIndex((s) => s.key === k), got = [];
  const spells = { threw: 0, loosed: {}, cast: { pour: false }, selected: at('fire') }, domain = { isOpen: false, farOn: false }, vermilion = { left: 11 };
  const step = createCastWatch({ spells, list, domain, vermilion }, (k) => got.push(k));
  // first-frame throw is still credited to the spell in hand
  spells.threw = 1; step(); step(); spells.loosed.ward = 1; step(); step();
  spells.selected = at('frost'); step(); spells.cast.pour = true; step(); step(); spells.cast.pour = false; step();
  domain.isOpen = true; spells.selected = at('domain'); step(); step(); domain.isOpen = false; step(); domain.isOpen = true; step();
  // individual Vermilion shots register even before the 11-shot clip empties
  spells.selected = at('vermilion'); step(); vermilion.left = 10; step(); vermilion.left = 9; step(); vermilion.left = 11; step();
  assert.deepEqual(got, ['fire', 'ward', 'frost', 'domain', 'vermilion', 'vermilion']);
});

await test('Patch cloud saves: survives wiped/blocked localStorage, pre-sync casts, concurrent tabs, and transient failure', async () => {
  let cloud = null;
  let failNext = false;
  const makeBoards = (id = 'u7') => ({
    on: true,
    who: async () => ({ id, name: 'Oddava' }),
    stats: async () => ({}),
    read: async () => null,
    saveGet: async (k) => (k === 'profile' && cloud ? JSON.parse(JSON.stringify(cloud)) : null),
    saveUpdate: async (k, fn) => {
      if (k !== 'profile') return null;
      if (failNext) { failNext = false; return null; }
      const next = fn(cloud ? JSON.parse(JSON.stringify(cloud)) : null);
      if (next !== undefined) cloud = JSON.parse(JSON.stringify(next));
      return cloud ? JSON.parse(JSON.stringify(cloud)) : null;
    },
  });

  // 1. Session A casts Fire x3 and Frost x2 with completely blocked localStorage (Brave Shields)
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const a = createProfile({ storage: blocked, now });
  const boardsA = makeBoards();
  await a.sync(boardsA, true);
  for (let i = 0; i < 3; i++) { clock += 700; a.cast('fire'); }
  for (let i = 0; i < 2; i++) { clock += 700; a.cast('frost'); }
  await a.flushCloud(500);
  assert.equal(cloud?.casts?.fire, 3);
  assert.equal(cloud?.casts?.frost, 2);

  // 2. Session B reloads with empty localStorage (Brave cleared it): casts Fire x1 BEFORE sync finishes
  const b = createProfile({ storage: store(), now });
  clock += 700; b.cast('fire');
  assert.equal(b.ledger.casts.fire, 1);
  await b.sync(makeBoards(), true);
  assert.equal(b.ledger.casts.fire, 4, 'cloud (3) + pre-sync cast (1) = 4 without loss or double-count');
  assert.equal(b.ledger.casts.frost, 2, 'cloud frost casts restored on empty localStorage');
  assert.equal(cloud?.casts?.fire, 4, 'merged total persisted back to cloud');

  // 3. Re-syncing same browser with persistent localStorage never double-counts
  await b.sync(makeBoards(), true);
  assert.equal(b.ledger.casts.fire, 4);
  assert.equal(cloud?.casts?.fire, 4);

  // 4. Transient cloud write failure preserves delta and commits cleanly on retry
  failNext = true;
  clock += 700; b.cast('wind');
  await b.flushCloud(500);
  assert.equal(cloud?.casts?.wind, 0, 'failed write did not update cloud yet');
  await b.flushCloud(500);
  assert.equal(cloud?.casts?.wind, 1, 'retry committed the preserved delta');

  // 5. Concurrent second tab pushes without overwriting first tab's casts
  const c = createProfile({ storage: store(), now });
  await c.sync(makeBoards(), true);
  assert.equal(c.ledger.casts.fire, 4);
  // Tab B casts 2 Fire and pushes first
  clock += 700; b.cast('fire'); clock += 700; b.cast('fire');
  await b.flushCloud(500);
  assert.equal(cloud?.casts?.fire, 6);
  // Tab C (still at 4 locally) casts 1 Fire and pushes: atomic update merges 6 + 1 = 7
  clock += 700; c.cast('fire');
  await c.flushCloud(500);
  assert.equal(cloud?.casts?.fire, 7);
  assert.equal(c.ledger.casts.fire, 7);
});

console.log(failed ? `\n${failed} failed` : '\nthe profile: all well');
process.exit(failed ? 1 : 0);
