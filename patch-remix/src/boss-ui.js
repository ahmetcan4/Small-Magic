// Boss Mode's pages in the menu (menu.js): the Bosses page, with its leaderboards, and a fight's result. docs/BOSS-MODE.md.
//
// The two are drawn here, in one element (#bosses, laid in the menu's root), as a page that draws itself (menu.js
// `own`): the menu hands it the keys, and a pad's come as the same keys. Each page is a grid of choices: a row of them
// is moved along with Left and Right (A, D), the rows with Up and Down (W, S); Enter or Space chooses, Esc goes back;
// the mouse moves to what it is over and a click chooses it. Styles: index.html, under `#bosses`.
//
//   Bosses       the three names down the left (Hyperion, Orvane, Varuun), each with his difficulties under it and the grade
//                of those cleared; the one in hand on the stage beside them (boss-stage.js), and, once, under his own name: how he
//                is beaten, and what the difficulty in hand is to you (your best, or "Start here"). On the right, the
//                leaderboard of the difficulty in hand: it follows the choice. One that can't be read offers Try again, at the
//                end of that boss's row. On touch, where a tap on a difficulty begins the fight, the board has the
//                difficulties over it too, to look without fighting. Training, Back (or Leave to the title)
//   Result       down the left, he on the stage beside it: the grade and score, three numbers, and one line of what raises
//                the grade next; or "Defeated", how long it was, what hit most, and the most useful tip. Retry first and
//                chosen at first
//
// createBossUi({ fight, boards, inBoss, root, page, draw, current, play, replay, travel, toTitle, back, hear, sealedEl, quiet })
//   fight        the fight (boss-mode.js createBossFight), in the Boss Mode load; null elsewhere
//   boards       the leaderboards (leaderboard.js)
//   record(r)    the fight counted in the player's profile: gives what it was beside their best (profile.js `boss`), or null
//   profile(from) the profile's page asked for from a page here
//   root         the menu's root (#lobby): the pages are laid in it
//   page(to)     shows a page of the menu; draw() draws it again; current() is the one shown
//   play(id, lv) the fight, begun again here (the Boss Mode load); travel(id, lv) loads it (anywhere else, and Hyperion)
//   support(from)  the page that says what a tip is for (main.js); without it, a win does not ask
//   replay()     Hyperion's fight had again (his own load, hyperion.js): his result's Retry
//   toTitle()    back to the title; back() the page the Bosses page was come to from
//   hear(what)   'move', 'choose', 'start', 'back': for the menu's sounds
// gives { pages, act(line, from) -> handled, result(r), sealed(), refused(key, st), last }
import { BOSSES, BOARDS, HYPERION_LEVELS, SOLO, WEIGHT, TRAINING, bossOf, boardAt, boardOf, gradeOf, bests, keepBest, sane, gradeFor, answersNeeded, refusal, nameOf as nameOfKey } from './boss-mode.js';
import { bossBest, LEVEL_KEPT } from './boss-select.js';
import { createBossStage } from './boss-stage.js';
import { ASK, SUPPORT, mayAsk } from './support.js';
import { face, mend, FACE_CSS } from './me-button.js';
import { style } from './feats.js';

// (a boss's difficulties, Hyperion's among them; the board a boss at a difficulty goes to; every board)
// (the difficulty last chosen for a boss of three levels, kept apart for each: Hyperion's under the old key)
const keptKey = (b) => (b === 'hyperion' ? LEVEL_KEPT : `${LEVEL_KEPT}.${b}`);
const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const levelsOf = (id) => (SOLO.includes(id) ? HYPERION_LEVELS.map(([k]) => k) : BOSSES[id]?.levels ?? ['normal']);
const boardFor = (boss, level = 'normal') => boardAt(boss, level);
const ALL_BOARDS = BOARDS;

const ORDER = ['hyperion', 'erebus', 'orvane', 'mahoraga'];
const LEVEL_NAME = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const levelName = (lv) => LEVEL_NAME[lv] ?? lv;
// (a spell's name, from its definition: never written into a line here, so a renamed spell is renamed everywhere)
const sp = (key) => nameOfKey(key);
// (how he is beaten, in a line: the one in hand's, on the Bosses page)
const LINE = {
  hyperion: () => 'Dash over his slams, then hit him while he recovers.',
  erebus: () => 'Tap the right button to parry, hold it to give his blows back. Raise your sun against his moon.',
  orvane: () => `Dash the moment he glints, then counter with ${sp('fire')}.`,
  mahoraga: () => 'He adapts. When his wheel turns, switch element.',
};
// (how hot he burns on the stage, by the difficulty in hand)
const HEAT = { easy: 0.2, normal: 0.55, hard: 1 };
// (each answer, as a player says it: one, many; and how hard it is to come by, to choose which to suggest. `breaks` is
// Orvane's and Varuun's posture, Erebus's broken gathering)
const ANSWER = (boss) => ({
  perfect: ['perfect dodge', 'perfect dodges', 1], counters: ['counter', 'counters', 1], thermal: ['thermal shock', 'thermal shocks', 1.2],
  breaks: boss === 'erebus' ? ['gathering broken', 'gatherings broken', 1.6] : ['posture break', 'posture breaks', 1.6], verdictBroken: ['Verdict broken', 'Verdicts broken', 3], deflects: ['deflected attack', 'deflected attacks', 2.5],
  jams: ['wheel jam', 'wheel jams', 1.2], cuts: [`${sp('cleave')} cut`, `${sp('cleave')} cuts`, 1.5], slips: ['dodge', 'dodges', 0.4],
  evaded: ['blow dodged', 'blows dodged', 0.5], sunCuts: ['thrown sun cut', 'thrown suns cut', 2], novaUnhurt: ['supernova taken clean', 'supernovas taken clean', 2.5],
  parries: ['parry', 'parries', 1], throwsBack: ['blow given back', 'blows given back', 1.4], eclipses: ['eclipse won', 'eclipses won', 2.5], chokes: ['black hole choked', 'black holes choked', 2.2], binds: ['chaining', 'chainings', 1],
});
const GRADES = 'DCBAS';

const esc = (s) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const clock = (s, tenths = true) => { if (!Number.isFinite(s)) return '–'; const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${tenths ? r.toFixed(1) : Math.floor(r)}`; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const keyOf = (r, k) => { const i = r.loadout?.indexOf(k) ?? -1; return i >= 0 ? ` (${i + 1})` : ''; };

/** The best kept for a boss at a level: its grade, score and time; or, for Hyperion cleared before he was graded, a time. */
function bestOf(boss, level) {
  const b = bests[boardFor(boss, level)];
  if (b) return { grade: b.grade, score: b.score, time: b.time };
  if (boss !== 'hyperion') return null;
  let t = NaN; try { t = Number(localStorage.getItem(bossBest(level)) ?? NaN); } catch { /* nothing kept */ }
  return t > 0 ? { time: t } : null;
}

/** The one line under a won result: the least that would raise its grade, from gradeOf itself. */
function nextLine(r) {
  if (!r.won || !r.grade) return tipLine(r);
  if (r.grade === 'S') return 'S is the top grade.';
  const at = GRADES.indexOf(r.grade), target = GRADES[at + 1];
  const reach = (x) => GRADES.indexOf(gradeOf(x).grade) > at;
  const ways = [];
  // (more answers: the one of them that is easiest to come by)
  let more = null;
  for (const [k, [one, many, hard]] of Object.entries(ANSWER(r.boss))) {
    if (!(WEIGHT[r.boss]?.[k] > 0)) continue;
    const most = k === 'slips' ? 24 : k === 'evaded' ? 20 : 8;
    for (let n = 1; n <= most; n++) {
      if (!reach({ ...r, [k]: (r[k] ?? 0) + n })) continue;
      if (!more || n * hard < more.cost) more = { cost: n * hard, text: `${n} more ${n === 1 ? one : many}` };
      break;
    }
  }
  if (more) ways.push(more.text);
  // (or quicker, or less hurt: whichever is the smaller change)
  let other = null;
  for (let dt = 5; dt <= r.time * 0.6; dt += 5) if (reach({ ...r, time: r.time - dt })) { other = { cost: dt / r.time, text: `${dt} s faster` }; break; }
  const step = SOLO.includes(r.boss) ? 5 : 10;
  for (let dd = step; dd < (r.damage ?? 0) + step; dd += step) {
    const d = Math.min(dd, r.damage);
    if (!reach({ ...r, damage: r.damage - d })) continue;
    const cost = d / Math.max(1, r.damage);
    if (!other || cost < other.cost) other = { cost, text: d >= r.damage ? 'no damage taken' : `${d} less damage taken` };
    break;
  }
  if (other) ways.push(other.text);
  const need = answersNeeded(r, r.grade === 'C' ? 'B' : 'S');
  const held = r.capped ? `Held to ${r.grade}: ${target} needs ${need} skill moves. ` : '';
  if (!ways.length) return held + tipLine(r);
  return `${held}${cap(ways.join(', or '))} = ${target}`;
}

/** Beaten early at a level above his easiest, which they have never cleared: that level; else null. */
function easierFor(r) {
  const easier = levelsOf(r.boss)[0];
  return !r.won && (r.level ?? 'normal') !== easier && r.time < 45 && !bestOf(r.boss, easier) ? easier : null;
}

/** The single most useful thing to try next: after a defeat, or when nothing simple raises a grade. */
function tipLine(r) {
  const most = r.most?.name;
  if (easierFor(r)) {
    return SOLO.includes(r.boss) ? 'Try Easy first: he hits much softer, and your spells hit harder.' : 'Try Easy first: you can fall once and get back up.';
  }
  if (r.boss === 'erebus') {
    if ((r.parries ?? 0) < 3) return 'Tap the right button just as his blow comes: a parry throws him down.';
    if ((r.throwsBack ?? 0) === 0) return 'Hold the right button to raise the great shield; let go to give back what it took.';
    if ((r.eclipses ?? 0) === 0) return `Raise ${sp('zenith')}${keyOf(r, 'zenith')} against his moon: whoever gathered more wins the eclipse.`;
    return most ? `Watch for his ${most}: parry it, or dash clear.` : 'Parry, or dash clear of each blow.';
  }
  if (r.boss === 'hyperion') {
    if ((r.evaded ?? 0) < 5) return 'Dash (Shift) away as each blow comes down. Dash again in the air to clear his slams.';
    if ((r.sunCuts ?? 0) === 0) return `Cut his thrown sun out of the air with ${sp('cleave')}${keyOf(r, 'cleave')}.`;
    if ((r.novaUnhurt ?? 0) === 0) return 'Supernova: dash away from the hole, then dash up over the burst.';
    return most ? `Watch for ${most}: dash (Shift) as it lands.` : 'Dash (Shift) as each blow lands.';
  }
  if (r.boss === 'mahoraga') {
    if ((r.jams ?? 0) === 0) return r.loadout?.includes('smite') ? `He adapts to what you repeat. As his wheel turns, switch element: ${sp('smite')}${keyOf(r, 'smite')}, ${sp('earth')}${keyOf(r, 'earth')} and ${sp('vermilion')}${keyOf(r, 'vermilion')} each count.` : 'He adapts to what you repeat. Switch element just as his wheel turns to jam it.';
    if ((r.cuts ?? 0) < 2) return `Cut him apart with ${sp('cleave')}${keyOf(r, 'cleave')}: it opens him for ${sp('shrine')}${keyOf(r, 'shrine')}.`;
    return most ? `Dash (Shift) just as ${most} comes.` : 'Dash (Shift) just as his blows come.';
  }
  if ((r.perfect ?? 0) < 3) return `Dash (Shift) the moment he glints for a perfect dodge, then counter with ${sp('fire')}${keyOf(r, 'fire')}.`;
  if ((r.thermal ?? 0) === 0) return `Hit him with ${sp('frost')}${keyOf(r, 'frost')}, then ${sp('fire')}${keyOf(r, 'fire')}: the thermal shock breaks his guard.`;
  if ((r.breaks ?? 0) < 2) return r.loadout?.includes('gaze') ? `Hold ${sp('gaze')}${keyOf(r, 'gaze')} on him, then raise ${sp('earth')}${keyOf(r, 'earth')}: his posture breaks, and that is an opening.` : 'Break his guard, then use the opening for your big spells.';
  if ((r.deflects ?? 0) === 0) return 'Right click to raise your shield just as his Rend reaches you: it flies back at him.';
  return most ? `Watch for ${most}: dash (Shift) as he glints.` : 'Dash (Shift) as he glints.';
}

export function createBossUi({ fight, boards, inBoss, root, page, draw, current, play, replay, travel, toTitle, back, feedback, profile = null, inspect = null, onSignIn = null, record = () => null, support = null, hear = () => {}, sealedEl, quiet }) {
  style('lb-face-css', FACE_CSS.replaceAll('.face', '#bosses .lb .face'));
  const ranks = {}; // (each board, by its id, as last read: { rows, mine, signedIn }, null (could not be read), or undefined)
  let last = null, asking = false, signing = false, post = { state: '', rank: null };
  const reading = new Set();
  const reread = (id) => {
    if (!boards.on || !ALL_BOARDS[id] || reading.has(id)) return;
    reading.add(id);
    boards.read(ALL_BOARDS[id].stat).then((v) => { reading.delete(id); ranks[id] = v; if (drawn === 'bosses') mark(); });
  };
  // (where the Bosses page begins: on the boss this load was asked for, or Hyperion · Easy, where to start)
  let pick = { boss: 'hyperion', level: 'easy' };
  try {
    const q = new URLSearchParams(location.search), b = q.get('boss');
    if (SOLO.includes(b)) pick = { boss: b, level: q.get('level') ?? localStorage.getItem(keptKey(b)) ?? 'normal' };
    else if (BOSSES[b]) pick = { boss: b, level: q.get('level') ?? 'normal' };
  } catch { /* the default stands */ }

  // ---- the pages, as HTML: each choice a button with its row (`data-row`); its column is its order in the row ----
  const btn = (row, attrs, inner, off = false) => `<button data-row="${row}" ${Object.entries(attrs).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}${off ? ' disabled' : ''}>${inner}</button>`;
  /** A boss's name, large, what he is called, and his difficulties under it. */
  const nameHtml = (id, r, lvs) => { const B = bossOf(id); return `<section class="bp-b" data-card="${r}" data-boss="${id}"><h3 class="bp-n" data-n="${esc(B.name)}">${B.name}</h3><i class="bp-e">${B.epithet}</i><div class="bp-lv" role="group" aria-label="${esc(B.name)}">${lvs}</div></section>`; };
  function bossesHtml() {
    const names = ORDER.map((id, r) => nameHtml(id, r, levelsOf(id).map((lv) => { const g = bestOf(id, lv)?.grade; return btn(r, { do: 'fight', boss: id, level: lv }, `${levelName(lv)}${g ? ` <em class="g g-${g}">${g}</em>` : ''}`); }).join(''))).join(''), row = ORDER.length;
    const foot = [
      btn(row, { do: 'training' }, TRAINING.name),
      inBoss ? btn(row, { do: 'title' }, 'Leave to the title') : btn(row, { do: 'back' }, 'Back'),
    ].join('');
    return `<div class="bs-scroll"><div class="bp lp"><div class="lp-pick"><h2>Bosses <small>Pick a difficulty to start the fight</small></h2>${names}<div class="bp-say" aria-live="polite"></div></div><section class="lp-board" aria-label="Leaderboard"></section></div></div><div class="bs-foot"><div class="bs-row">${foot}</div></div>`;
  }
  /** What a difficulty is to the player, in a line: their best at it, or what to know before it. */
  function standing(boss, level) {
    const b = bestOf(boss, level);
    if (b) return b.grade ? `Your best: <em class="g g-${b.grade}">${b.grade}</em> ${b.score} &middot; ${clock(b.time, false)}` : `Cleared &middot; ${clock(b.time, false)}`;
    if (level === 'easy') return `${boss === 'hyperion' ? 'Start here. ' : ''}You can fall once and get back up.`;
    return 'Not cleared yet.';
  }
  /** The leaderboard of a boss at a difficulty, beside the names: its first three the largest, and your own place in gold. */
  function boardHtml(boss, level, row) {
    // (the difficulties over it are for touch, index.html: there a tap on one of his own begins the fight)
    const tabs = levelsOf(boss).map((lv) => `<button data-look="${lv}" aria-pressed="${lv === level}">${levelName(lv)}</button>`).join('');
    const title = `<h2>Leaderboard <small>${bossOf(boss).name} &middot; ${levelName(level)}</small><span class="lp-tabs">${tabs}</span></h2>`;
    if (!boards.on) return `${title}<p class="lp-say">Leaderboards appear when playing on Patch.</p>`;
    const v = ranks[boardFor(boss, level)];
    if (v === undefined) return `${title}<p class="lp-say">Loading&hellip;</p>`;
    if (v === null) return `${title}<p class="lp-say">This board couldn&rsquo;t be loaded.</p><div class="lp-again">${btn(row, { do: 'reread' }, 'Try again')}</div>`;
    const signIn = v.signedIn ? '' : `<p class="lp-say lp-sign"><button type="button" class="lp-link" data-lb-signin${signing ? ' disabled' : ''}>${signing ? 'Signing in&hellip;' : 'Sign in with Patch'}</button> to appear here.</p>`;
    if (!v.rows.length) return `${title}<p class="lp-say">No clears yet.</p>${signIn}`;
    const line = (r, key) => {
      const p = { name: r.rawName, handle: r.handle, picture: r.picture };
      const showHandle = r.handle && r.rawName.toLowerCase() !== r.handle.toLowerCase() && r.rawName.toLowerCase() !== `@${r.handle.toLowerCase()}`;
      const clickable = Boolean(r.me ? profile : inspect);
      return `<div class="r${Math.min(r.rank, 4)}${r.me ? ' me' : ''}${clickable ? ' lb-click' : ''}"${clickable ? ` role="button" tabindex="0" data-lb-who="${key}" title="View ${esc(r.rawName)}&rsquo;s profile"` : ''}><i>${r.rank}</i>${face(p)}<span class="lb-who"><span class="lb-nm">${r.name}</span>${showHandle ? `<small>@${esc(r.handle)}</small>` : ''}</span><em class="g g-${gradeFor(r.value)}">${gradeFor(r.value)}</em><b>${r.value}</b></div>`;
    };
    const rows = v.rows.map((r, i) => line(r, String(i))).join('');
    // (further down than the board goes: the places between are passed over, and seen to be)
    const mine = v.mine && !v.rows.some((r) => r.me) ? `${v.mine.rank > v.rows.length + 1 ? '<p class="lb-gap" aria-hidden="true">&middot;<br>&middot;<br>&middot;</p>' : ''}${line(v.mine, 'mine')}` : '';
    return `${title}<div class="lb">${rows}${mine}</div>${signIn}`;
  }
  function postSaid(r = last) {
    if (post.state === 'guest') {
      const what = r?.grade === 'S' ? '<b>S-Rank</b>' : r?.grade ? `<b>${esc(r.grade)}-Rank (${r.score})</b>` : 'score';
      return `Sign in to save your ${what} &amp; claim your spot on the Leaderboard.`;
    }
    return { offline: 'Leaderboards appear when playing on Patch.', posting: 'Posting your score&hellip;', posted: `Posted to the leaderboard${post.rank ? `: #${post.rank}` : ''}.`, insane: 'This clear cannot be posted.', failed: 'Your score couldn&rsquo;t be posted.' }[post.state] ?? '';
  }
  /** What a win was beside what came before (profile.js `boss`): new ground in gold, else the best it was set against. */
  function besideHtml(r) {
    const pb = r.pb, gold = [], plain = [];
    if (pb?.first) gold.push('First clear!');
    if (pb?.firstS) gold.push('First S-Rank!');
    // (points and seconds are numbers, and in the book face; the name face has old figures, whose 1 and 0 read as I and O)
    if (!pb?.first && (pb ? pb.score > 0 : r.best)) gold.push(pb ? `<b>+${pb.score} pts</b> New best!` : 'New best!');
    if (pb?.time > 0) plain.push(`<b>\u2212${pb.time.toFixed(1)}s</b> faster`);
    if (pb?.best?.score && pb.score <= 0) plain.push(pb.score ? `${-pb.score} short of your best, ${pb.best.score}` : 'Level with your best');
    return gold.length + plain.length ? `<span class="rp-pb">${gold.map((t) => `<span class="rp-best">${t}</span>`).join('')}${plain.map((t) => `<span class="rp-was">${t}</span>`).join('')}</span>` : '';
  }
  /** What the fight brought: the wins in a row, the XP, and their rank (gold, when it is a new one), with how far it took them along it. */
  function broughtHtml(r) {
    const pb = r.pb; if (!pb) return '';
    const k = pb.rank, parts = [pb.xp > 0 ? `<b>+${pb.xp} XP</b>` : '', pb.up ? `<b>New rank: ${k.name} ${k.numeral}</b>` : `${k.name} ${k.numeral}`, pb.streak > 1 ? `${pb.streak}-win streak` : ''];
    return `<p class="rp-xp">${parts.filter(Boolean).join('<i></i>')}</p><p class="rp-way"><span style="--from:${pb.from.toFixed(3)};--k:${k.k.toFixed(3)}"><i></i></span>${k.next ? `${k.next.at - k.xp} XP to ${k.next.name}` : 'The highest rank'}</p>`;
  }
  function resultHtml(r) {
    const B = bossOf(r.boss), what = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
    const head = `<h2>${B.name} &middot; ${levelName(r.level ?? 'normal')}</h2>${r.won
      ? `<div class="rp-won"><span class="rp-grade g-${r.grade}">${r.grade}</span><span class="rp-score">${r.score}</span>${besideHtml(r)}</div>`
      : '<div class="rp-lost">Defeat</div>'}`;
    // (a defeat has no grade to account for: how long it was, and what it was that did it)
    const nums = `<dl class="rp-nums">${r.won ? `${what('Time', clock(r.time))}${what('Damage taken', r.damage ?? 0)}${what('Skill moves', r.answers ?? 0)}` : `${what('Time', clock(r.time, false))}${r.most ? what('Hit most by', `${esc(r.most.name)} &times;${r.most.n}`) : ''}`}</dl>`;
    const next = r.won && r.grade === 'S' ? '' : `<p class="rp-next">${nextLine(r)}</p>`;
    // (told to try an easier level first: there is a choice that does it, in Feedback's place)
    const easier = easierFor(r);
    const choices = [
      btn(0, { do: 'retry' }, 'Retry'),
      easier ? btn(0, { do: 'fight', boss: r.boss, level: easier }, `Try ${levelName(easier)}`) : '',
      r.won && post.state === 'guest' ? btn(0, { do: 'signin' }, 'Sign in and post') : '',
      r.won && post.state === 'failed' ? btn(0, { do: 'repost' }, 'Try posting again') : '',
      profile ? btn(0, { do: 'profile' }, 'Profile') : '',
      easier ? '' : btn(0, { do: 'feedback' }, 'Feedback'),
      // (the way out: last, where every page has its Back, and what Esc does)
      btn(0, { do: 'tobosses' }, 'Back to Bosses'),
    ].join('');
    // (its line is there before there is anything to say, so that nothing moves when there is. `--been`: how long this result
    // has been up, so that drawn again, as its score is posted, what was coming in goes on from where it was)
    const ask = asking ? `<p class="ask">${ASK} ${btn(1, { do: 'support' }, SUPPORT)}</p>` : '';
    return `<div class="bs-scroll"><div class="bp rp" style="--been:${Math.round(performance.now() - came)}ms">${head}${nums}${broughtHtml(r)}${next}${r.won ? `<p class="rp-post${post.state === 'guest' ? ' guest' : ''}" aria-live="polite">${postSaid(r) || '&nbsp;'}</p>` : ''}</div></div><div class="bs-foot"><div class="bs-row">${choices}</div>${ask}</div>`;
  }

  // ---- the page that draws itself: a grid of choices ----
  const el = document.createElement('div'); el.id = 'bosses'; el.hidden = true;
  const spot = {}; // (where each page's choice was left: [row, column])
  let grid = [], at = [0, 0], want = 0, drawn = null, shown = false;
  const HTML = { bosses: bossesHtml, result: () => (last ? resultHtml(last) : '') };
  const ESC = { bosses: () => (inBoss ? null : 'back'), result: () => 'tobosses' };
  const can = (r, c) => Boolean(grid[r]?.[c]) && !grid[r][c].disabled;
  const mark = () => {
    if (drawn === 'bosses') staged();
    for (const [r, row] of grid.entries()) for (const [c, b] of row.entries()) b.classList.toggle('at', r === at[0] && c === at[1]);
    // (who it was: over you, or, beaten, back in the dark)
    if (drawn === 'result' && last) stage.show(last.boss, HEAT[last.level ?? 'normal'], last.won ? 0.35 : 0);
  };
  // (the Bosses page's stage: the boss in hand, and what is said of him; on the row under them, the one last in hand stays)
  const stage = createBossStage(root, quiet);
  function staged() {
    const d = grid[at[0]]?.[at[1]]?.dataset; if (d?.do === 'fight') pick = { boss: d.boss, level: d.level };
    const boss = ORDER.includes(pick.boss) ? pick.boss : ORDER[0], level = levelsOf(boss).includes(pick.level) ? pick.level : 'normal';
    for (const s of el.querySelectorAll('.bp-b')) s.classList.toggle('on', s.dataset.boss === boss);
    const box = el.querySelector('.bp-say');
    // (it goes under whoever is in hand, in the room only he keeps for it: the others glide to make it, index.html)
    const under = el.querySelector(`.bp-b[data-boss="${boss}"]`); if (box && under && box.parentNode !== under) under.append(box);
    if (box && box.dataset.of !== `${boss} ${level}`) { box.dataset.of = `${boss} ${level}`; box.innerHTML = `<p>${LINE[boss]()}</p><p>${standing(boss, level)}</p>`; }
    const board = el.querySelector('.lp-board');
    if (board) {
      const html = boardHtml(boss, level, ORDER.indexOf(boss));
      // (Try again comes and goes with what is said of the board: the choices are counted again, and one that was on it goes back to the difficulty)
      if (board.of !== html) { board.of = html; board.innerHTML = html; mend(board); index(); if (!can(...at)) at = spot.bosses = [ORDER.indexOf(boss), levelsOf(boss).indexOf(level)]; }
    }
    stage.show(boss, HEAT[level], 0, board);
  }
  function focus(r, c) {
    if (!can(r, c) || (r === at[0] && c === at[1])) return;
    at = [r, c]; spot[drawn] = at; mark();
    grid[r][c].scrollIntoView?.({ block: 'nearest' });
    hear('move');
  }
  // (the first choice that can be made in a row, nearest to a column)
  const nearest = (r, c) => { const row = grid[r] ?? []; for (let d = 0; d < Math.max(row.length, c + 1); d++) { if (can(r, c - d)) return c - d; if (can(r, c + d)) return c + d; } return -1; };
  /** The choices on the page, by their rows: a button is numbered by the row it was written in, then by the rows there are. */
  function index() {
    const rows = new Map();
    for (const b of el.querySelectorAll('button[data-row]')) { const r = Number(b.dataset.row); if (!rows.has(r)) rows.set(r, []); rows.get(r).push(b); }
    grid = [...rows.keys()].sort((a, b) => a - b).map((r) => rows.get(r));
    for (const [r, row] of grid.entries()) for (const b of row) b.dataset.row = r;
  }
  function render() {
    const name = current();
    if (!HTML[name]) return;
    const scroller = el.querySelector('.bs-scroll'), top = drawn === name ? scroller?.scrollTop ?? 0 : 0;
    const opened = drawn !== name;
    drawn = name; el.dataset.page = name;
    el.innerHTML = HTML[name]();
    index();
    let [r, c] = spot[name] ?? [0, 0];
    r = Math.min(r, grid.length - 1);
    c = nearest(r, c);
    if (c < 0) { r = grid.findIndex((row, i) => nearest(i, 0) >= 0); c = r < 0 ? 0 : nearest(r, 0); }
    at = [Math.max(0, r), Math.max(0, c)]; spot[name] = at;
    mark();
    // (the page come to: the board in hand read again, and every other not read yet: on Patch a read takes a second or two, so moving between them is then instant)
    if (opened && name === 'bosses') { const now = boardFor(pick.boss, pick.level); reread(now); for (const id of Object.keys(ALL_BOARDS)) if (!ranks[id]) reread(id); }
    const s = el.querySelector('.bs-scroll'); if (s) s.scrollTop = top;
  }
  function move(dr, dc) {
    let [r, c] = at;
    if (dc) { for (let k = c + dc; k >= 0 && k < (grid[r]?.length ?? 0); k += dc) if (can(r, k)) { want = k; return focus(r, k); } return; }
    for (let k = r + dr; k >= 0 && k < grid.length; k += dr) { const n = nearest(k, Math.max(want, 0)); if (n >= 0) return focus(k, n); }
  }
  // (a result comes up while they are still fighting: for a moment it takes nothing, so that a press meant for the fight chooses nothing)
  let came = -Infinity;
  const early = () => drawn === 'result' && performance.now() - came < 900;
  function choose(b = grid[at[0]]?.[at[1]]) {
    if (!b || b.disabled || early()) return;
    const l = { do: b.dataset.do, boss: b.dataset.boss, level: b.dataset.level };
    if (l.do === 'fight') stage.flare();
    hear(['back', 'tobosses'].includes(l.do) ? 'back' : l.do === 'fight' || l.do === 'retry' ? 'start' : 'choose', l);
    api.act(l, drawn);
  }
  // (over a boss's name, or a tap on it, and not a difficulty of his: he is in hand, at the one nearest the last)
  const overName = (t) => { const name = drawn === 'bosses' && t.closest?.('.bp-b'); if (!name) return; const r = Number(name.dataset.card); if (r !== at[0]) focus(r, nearest(r, Math.max(want, 0))); };
  // (a finger's tap comes as the mouse moving there, then a click. Were the move heeded, what is said of him would go under
  // the new name and, on a phone, push a difficulty beneath the click: the tap on a name would begin a fight. Only the click counts)
  let finger = false;
  for (const t of ['pointerdown', 'pointermove']) el.addEventListener(t, (e) => { finger = e.pointerType === 'touch'; });
  el.addEventListener('mousemove', (e) => {
    if (finger) return;
    const b = e.target.closest?.('button[data-row]');
    if (!b) return overName(e.target);
    if (b.disabled) return;
    const r = Number(b.dataset.row), c = grid[r]?.indexOf(b) ?? -1; if (c < 0) return;
    want = c; focus(r, c);
  });
  function openBoardRow(rowEl) {
    const key = rowEl?.dataset?.lbWho, v = ranks[boardFor(pick.boss, pick.level)];
    if (!key || !v) return;
    const entry = key === 'mine' ? v.mine : v.rows[Number(key)];
    if (!entry) return;
    hear('choose');
    if (entry.me) profile?.('bosses');
    else inspect?.(entry, 'bosses');
  }
  async function signInBoard() {
    if (signing || !boards.on) return;
    signing = true;
    if (drawn === 'bosses') mark();
    const me = await boards.signIn();
    signing = false;
    if (me) {
      boards.forget();
      for (const k of Object.keys(ranks)) delete ranks[k];
      onSignIn?.();
      if (drawn === 'bosses') {
        const now = boardFor(pick.boss, pick.level);
        reread(now);
        for (const id of Object.keys(ALL_BOARDS)) if (id !== now) reread(id);
      }
    }
    if (drawn === 'bosses') mark();
  }
  el.addEventListener('click', (e) => {
    const signBtn = drawn === 'bosses' && e.target.closest?.('button[data-lb-signin]');
    if (signBtn) { e.stopPropagation(); hear('choose'); signInBoard(); return; }
    const rowEl = drawn === 'bosses' && e.target.closest?.('.lb-click[data-lb-who]');
    if (rowEl) { e.stopPropagation(); openBoardRow(rowEl); return; }
    const tab = e.target.closest?.('button[data-look]');
    if (tab) { e.stopPropagation(); want = levelsOf(pick.boss).indexOf(tab.dataset.look); focus(ORDER.indexOf(pick.boss), want); return; }
    const b = e.target.closest?.('button[data-row]'); if (!b) return overName(e.target);
    e.stopPropagation(); choose(b);
  });
  el.addEventListener('keydown', (e) => {
    if (drawn !== 'bosses' || (e.code !== 'Enter' && e.code !== 'Space')) return;
    const signBtn = e.target.closest?.('button[data-lb-signin]');
    if (signBtn) { e.preventDefault(); e.stopPropagation(); hear('choose'); signInBoard(); return; }
    const rowEl = e.target.closest?.('.lb-click[data-lb-who]');
    if (rowEl) { e.preventDefault(); e.stopPropagation(); openBoardRow(rowEl); }
  });
  const own = {
    show() { if (!el.isConnected) root.append(stage.el, el); el.hidden = false; shown = true; render(); },
    hide() { shown = false; el.hidden = true; drawn = null; stage.hide(); },
    /** Esc has nothing to go back to (the foot says so). */
    get top() { return !ESC[current()]?.(); },
    key(e) {
      if (!shown) return false;
      const c = e.code;
      // (and at no time is the jump a choice there: only Enter or a click has the fight again)
      if (early() || (drawn === 'result' && c === 'Space')) return true;
      if (c === 'ArrowLeft' || c === 'KeyA') move(0, -1);
      else if (c === 'ArrowRight' || c === 'KeyD') move(0, 1);
      else if (c === 'ArrowUp' || c === 'KeyW') move(-1, 0);
      else if (c === 'ArrowDown' || c === 'KeyS') move(1, 0);
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat) choose(); }
      else if (c === 'Escape' || c === 'Backspace') { const to = ESC[drawn]?.(); if (!e.repeat && to) { hear('back'); api.act({ do: to }, drawn); } }
      else return false;
      return true;
    },
  };
  /** The Bosses page's choice put on a boss at a level. */
  const pickOn = (boss, level) => { const r = ORDER.indexOf(boss), c = levelsOf(boss).indexOf(level); if (r >= 0 && c >= 0) { spot.bosses = [r, c]; want = c; } };
  pickOn(pick.boss, pick.level);

  async function submit(r, signIn = false) {
    if (!r.won) return;
    if (!boards.on) { post.state = 'offline'; draw(); return; }
    if (!sane(r)) { post.state = 'insane'; draw(); return; }
    post.state = 'posting'; draw();
    const me = signIn ? await boards.signIn() : await boards.who();
    if (!me) { post.state = 'guest'; draw(); return; }
    // (the board its result goes to, by its set; never a Classic one: those are closed to new scores, sane says so too)
    const id = boardOf(r), B = ALL_BOARDS[id];
    if (!B || B.classic) { post.state = 'insane'; draw(); return; }
    const stat = B.stat;
    const sent = await boards.submit(stat, r.score);
    if (!sent.ok) {
      if (signIn) onSignIn?.();
      post.state = sent.why === 'guest' ? 'guest' : 'failed'; draw(); return;
    }
    post.state = 'posted'; draw();
    boards.forget(stat);
    const v = await boards.read(stat); ranks[id] = v; post.rank = v?.mine?.rank ?? null; if (current() === 'result') draw();
    if (signIn) {
      for (const k of Object.keys(ranks)) if (k !== id) delete ranks[k];
      onSignIn?.();
    }
  }
  const pages = { bosses: () => ({ own }), result: () => ({ own }) };
  let sealedT = 0;
  const say = (html) => {
    if (!sealedEl) return;
    sealedEl.querySelector('.say').innerHTML = html;
    sealedEl.classList.add('on'); clearTimeout(sealedT); sealedT = setTimeout(() => sealedEl.classList.remove('on'), 2600);
  };
  const api = {
    pages,
    /** A choice made on one of these pages (or the main page's Bosses, or the pause menu's): true if it was this one's. */
    act(l, from) {
      switch (l.do) {
        case 'bosses': page('bosses'); return true;
        case 'fight': {
          const lv = l.level ?? 'normal';
          pickOn(l.boss, lv);
          if (SOLO.includes(l.boss)) { try { localStorage.setItem(keptKey(l.boss), lv); } catch { /* storage is optional */ } }
          if (fight && BOSSES[l.boss]) play(l.boss, lv); else travel(l.boss, lv);
          return true;
        }
        case 'training': travel('training'); return true;
        // (the leaderboard in hand, that could not be read: read again)
        case 'reread': { const id = boardFor(pick.boss, pick.level); boards.forget(ALL_BOARDS[id].stat); delete ranks[id]; reread(id); mark(); return true; }
        case 'retry': {
          if (!fight && SOLO.includes(last?.boss)) { replay?.(); return true; }
          // (at the level of the fight being had, if there is one: a pause's Retry comes before any result is shown)
          const id = fight?.id ?? last?.boss; if (id) play(id, fight?.id ? fight.level : last?.level);
          return true;
        }
        case 'tobosses': page('bosses'); return true;
        case 'feedback': feedback?.(from); return true;
        case 'profile': if (from === 'main') return false; profile?.(from); return true;
        case 'support': support?.(from); return true;
        case 'signin': if (last) submit(last, true); return true;
        case 'repost': if (last) submit(last); return true;
        case 'title': toTitle(); return true;
        // (the Bosses page's own Back: whichever page it was come to from)
        case 'back': if (from === 'bosses') { back?.(); return true; } return false;
        default: return false;
      }
    },
    /** A fight's end, its after played: its result shown, kept if best, posted if it may be; Retry chosen at first. */
    result(r) {
      last = r; post = { state: '', rank: null }; asking = Boolean(r.won && support) && mayAsk();
      // (what it is beside their best is worked out before it can become their best)
      r.pb = record(r); r.best = keepBest(r);
      spot.result = [0, 0]; came = performance.now();
      pickOn(r.boss, r.level ?? 'normal');
      page('result');
      submit(r);
    },
    /** The book asked for in a boss fight: said in the prompt's place, a moment, that it is sealed. */
    sealed() { const n = BOSSES[fight?.id]?.loadout?.length; say(`The Spellbook is sealed in boss fights: your ${COUNT[n] ?? (fight?.id === 'erebus' ? 'eight' : 'nine')} spells are fixed`); },
    /** A spell asked for that is resting, spent or waiting for an opening: said, a moment, in the prompt's place. */
    refused(key, st) {
      say(refusal(fight?.id, key, st).replace(' · ', ' &middot; '));
    },
    get last() { return last; },
  };
  return api;
}
// (the lab's hold on the lines, for the checks: what a result's next line says)
export const resultLines = { next: nextLine, tip: tipLine };
