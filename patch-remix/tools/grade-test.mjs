// The grade (boss-mode.js gradeOf), tried alone over thousands of made-up results: that a board, which reads a letter
// from the score alone (boss-ui.js), always reads the letter the result said; that Hyperion's Easy no longer scores the
// same play lower than his Normal; and that nothing else moved: Orvane's, Varuun's and Hyperion's Normal and Hard
// scores are the formula's as it was, but where a grade was held down or lifted (balance audit 2026-12-12). Erebus is
// swept with them at his three levels (his Easy counting each answer 1.5 times, as Hyperion's Easy does), and the line
// under a result (boss-ui.js resultLines.next) names `breaks` as each boss has them: Orvane's posture, Erebus's gathering.
//   node tools/grade-test.mjs
import assert from 'node:assert/strict';

globalThis.location = { search: '' };
const { gradeOf, gradeFor, answersNeeded, BOSS_TUNING: T } = await import('../src/boss-mode.js');
const { resultLines } = await import('../src/boss-ui.js');

// (the formula as it was before 2026-12-12, for the comparison: no answer scale, no band)
function before(r) {
  const par = r.boss === 'hyperion' ? T.hyperionPar[r.level] : r.level === 'easy' ? T.easy.par[r.boss] : T.par[r.boss];
  const w = T.weight[r.boss], P = T.parts;
  const n = r.boss === 'hyperion' ? r.evaded + r.sunCuts + r.novaUnhurt : r.boss === 'mahoraga' ? r.jams + r.cuts + Math.floor(r.slips / 3) + r.deflects : r.perfect + r.counters + r.breaks + r.verdictBroken + r.thermal + r.deflects;
  const points = Object.keys(w).reduce((a, k) => a + w[k] * (r[k] ?? 0), 0);
  const c = (x) => Math.max(0, Math.min(1, x));
  return Math.round(P.won + P.answers * (1 - Math.exp(-points / P.answersK)) + P.unhurt * c(1 - r.damage / P.unhurtAt[r.boss]) + P.time * c((par.slow - r.time) / (par.slow - par.fast)) * Math.min(1, n / T.answersFor.S));
}
let s = 7;
const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
function made(boss, level) {
  const r = { boss, level, won: true, time: 20 + rand() * 600, damage: rand() * (boss === 'hyperion' ? 140 : boss === 'erebus' ? 180 : 500), perfect: 0, counters: 0, breaks: 0, verdictBroken: 0, thermal: 0, deflects: 0, slips: 0, cuts: 0, jams: 0, evaded: 0, sunCuts: 0, novaUnhurt: 0, parries: 0, throwsBack: 0, eclipses: 0, chokes: 0, binds: 0 };
  const few = rand() < 0.4;
  if (boss === 'orvane') Object.assign(r, { perfect: int(0, few ? 2 : 20), counters: int(0, few ? 1 : 12), breaks: int(0, few ? 1 : 8), thermal: int(0, few ? 1 : 4), deflects: int(0, few ? 0 : 10) });
  else if (boss === 'mahoraga') Object.assign(r, { slips: int(0, few ? 5 : 24), cuts: int(0, few ? 1 : 5), jams: int(0, few ? 1 : 4), deflects: int(0, few ? 0 : 3) });
  else if (boss === 'erebus') Object.assign(r, { parries: int(0, few ? 2 : 14), throwsBack: int(0, few ? 1 : 6), breaks: int(0, few ? 1 : 5), cuts: int(0, few ? 0 : 3), eclipses: int(0, few ? 0 : 2), chokes: int(0, few ? 0 : 2), binds: int(0, few ? 1 : 4) });
  else Object.assign(r, { evaded: int(0, few ? 3 : 30), sunCuts: int(0, few ? 0 : 3), novaUnhurt: int(0, few ? 0 : 2) });
  return r;
}
/** The same result scored as if each answer counted once (Erebus's Easy without its answer scale). */
function flat(r) { const k = T.erebusAnswers.easy; T.erebusAnswers.easy = 1; try { return gradeOf(r); } finally { T.erebusAnswers.easy = k; } }
let n = 0;
for (const [boss, levels] of [['orvane', ['easy', 'normal']], ['mahoraga', ['easy', 'normal']], ['hyperion', ['easy', 'normal', 'hard']], ['erebus', ['easy', 'normal', 'hard']]]) {
  for (const level of levels) {
    for (let i = 0; i < 4000; i++) {
      const r = made(boss, level), g = gradeOf(r);
      assert.equal(gradeFor(g.score), g.grade, `the board reads the letter the result says: ${JSON.stringify({ r, g })}`);
      assert.ok(Number.isInteger(g.score) && g.score >= 0 && g.score <= 1000, 'a score is a whole number 0..1000');
      if (boss !== 'erebus' && !(boss === 'hyperion' && level === 'easy') && !g.capped && !g.floored) assert.equal(g.score, before(r), `unchanged where nothing was held: ${JSON.stringify(r)}`);
      if (boss === 'hyperion' && level === 'easy') assert.ok(g.score >= Math.min(before(r), g.capped ? 1000 : before(r)) || g.capped, 'Easy only ever scores more for the same fight');
      if (boss === 'erebus' && level === 'easy') assert.ok(g.score >= flat(r).score, `Erebus's Easy only ever scores more for the same fight: ${JSON.stringify(r)}`);
      // (the line under it never names the other boss's answer: Orvane's posture is not Erebus's gathering)
      if (i % 20 === 0 && g.grade && g.grade !== 'S') {
        const line = resultLines.next({ ...r, ...g });
        if (boss === 'erebus') assert.doesNotMatch(line, /posture/, `Erebus's line: ${line}`);
        else assert.doesNotMatch(line, /gathering/, `${boss}'s line: ${line}`);
      }
      n++;
    }
  }
}
console.log(`ok   ${n} results: the board's letter is the result's (Erebus's three levels among them), and only held grades and the Easy levels moved`);

// (Hyperion: the same play, at the same pace of damage, so a fight as long as what yours take from him at the level
// allows (Easy 2.5, Normal 1.5, Hard 1: 45 s, 75 s, 112 s), with as many of his moves as that gives: Easy no lower)
const play = (level, secs, share, damage) => { const moves = Math.round(secs / 8); return gradeOf({ boss: 'hyperion', level, won: true, time: secs, damage, evaded: Math.round(moves * share), sunCuts: 0, novaUnhurt: 0 }).score; };
for (const [share, damage] of [[1, 0], [0.5, 40], [0.8, 15]]) {
  const easy = play('easy', 45, share, damage), normal = play('normal', 75, share, damage), hard = play('hard', 112, share, damage);
  assert.ok(Math.abs(easy - normal) <= 25, `Easy ${easy} is about Normal ${normal} for the same play (${share} evaded, ${damage} damage)`);
  console.log(`ok   Hyperion, ${share * 100}% of his moves evaded, ${damage} damage: Easy ${easy}, Normal ${normal}, Hard ${hard}`);
}
assert.deepEqual([answersNeeded({ boss: 'hyperion', level: 'easy' }, 'B'), answersNeeded({ boss: 'hyperion', level: 'easy' }, 'S')], [2, 4]);
assert.deepEqual([answersNeeded({ boss: 'orvane', level: 'normal' }, 'B'), answersNeeded({ boss: 'orvane', level: 'normal' }, 'S')], [3, 6]);
assert.deepEqual(T.erebusAnswers, { easy: 1.5, normal: 1, hard: 1 });
assert.deepEqual([answersNeeded({ boss: 'erebus', level: 'easy' }, 'B'), answersNeeded({ boss: 'erebus', level: 'easy' }, 'S')], [2, 4]);
for (const level of ['normal', 'hard']) assert.deepEqual([answersNeeded({ boss: 'erebus', level }, 'B'), answersNeeded({ boss: 'erebus', level }, 'S')], [3, 6], level);
// (and the grade holds to it: two eclipses won score a B at either level, but at his Normal two answers hold it to C)
const two = { boss: 'erebus', won: true, time: 60, damage: 0, eclipses: 2 };
const twoN = gradeOf({ ...two, level: 'normal' }), twoE = gradeOf({ ...two, level: 'easy' });
assert.deepEqual([twoN.grade, twoN.capped], ['C', true], `two answers hold his Normal to C: ${JSON.stringify(twoN)}`);
assert.equal(twoE.capped, false, 'two answers are enough at his Easy');
assert.ok('BA'.includes(twoE.grade), `and his Easy gives the B or better they earned: ${twoE.grade}`);
assert.match(resultLines.next({ ...two, level: 'normal', ...twoN }), /^Held to C: B needs 3 skill moves\./);
console.log('ok   held lines ask Hyperion Easy and Erebus Easy for 2 and 4 answers, everyone else (Erebus Normal and Hard too) 3 and 6');

// (boss-ui.js ANSWER(boss): `breaks` was written twice, and the second, Erebus's, won for everyone: Orvane's B said
// "1 more gathering broken". Each says its own now)
const orvaneB = { boss: 'orvane', level: 'normal', won: true, time: 200, damage: 100, perfect: 3, counters: 2, breaks: 0, verdictBroken: 0, thermal: 0, deflects: 0 };
const og = gradeOf(orvaneB), oLine = resultLines.next({ ...orvaneB, ...og });
assert.equal(og.grade, 'B');
assert.match(oLine, /^1 more posture break\b/, `Orvane's B: ${oLine}`);
assert.doesNotMatch(oLine, /gathering/);
// (Erebus: a cut of his moon (80) is worth more than a broken gathering (60) for less, so it is always the cheaper
// suggestion; set aside here, the gathering's own words can be read)
const W = T.weight.erebus, cut = W.cuts;
W.cuts = 0;
try {
  const erebusB = { boss: 'erebus', level: 'normal', won: true, time: 180, damage: 20, parries: 3, throwsBack: 2, breaks: 0, cuts: 0, eclipses: 0, chokes: 0, binds: 0 };
  const eg = gradeOf(erebusB), eLine = resultLines.next({ ...erebusB, ...eg });
  assert.equal(eg.grade, 'B');
  assert.match(eLine, /^1 more gathering broken\b/, `Erebus's B: ${eLine}`);
  assert.doesNotMatch(eLine, /posture/);
} finally { W.cuts = cut; }
console.log(`ok   the line under a B names breaks as each boss has them: Orvane "${oLine}"; Erebus says "gathering broken"`);
// (a win that barely counts is still a D; any other win is a C at least, and now posts as one)
assert.equal(gradeOf({ boss: 'orvane', level: 'normal', won: true, time: 540, damage: 300, perfect: 1 }).grade, 'D');
const least = gradeOf({ boss: 'hyperion', level: 'easy', won: true, time: 40, damage: 100, evaded: 0, sunCuts: 0, novaUnhurt: 0 });
assert.deepEqual([least.grade, least.score], ['C', 400]);
console.log('all pass');
