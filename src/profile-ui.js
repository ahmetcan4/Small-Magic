// The profile, as a page that draws itself over the title or a fight's result (menu.js `own`), in three tabs:
//
//   Profile   who you are: your face under its eclipse, the Wizard Rank large, the crowns you hold, your Signature Spell; then
//             each boss, on a slab of ink with him looming out of the end of it (a shadow, until he has been beaten), and a
//             seal for each difficulty; then your lifetime's numbers, the four that matter most first
//   Feats     the Codex of Deeds (feats.js), by chapter: a won one by candlelight, with its day; the rest put back in the
//             dark, with how far along it is. All of them, the earned or the locked
//   Spells    each spell's mastery, I to V, in its own colour: your Signature Spell, then the most used first; and those never
//             cast, on a shelf, as somewhere to go next
//
// Left and Right (A, D), Tab, or a pad's shoulders turn the tabs; Up and Down (W, S), Page Up and Down, the wheel or a
// finger scroll; Esc goes back; Enter signs in, where that is offered, and on Feats goes round what is shown. Everything it
// says is profile.js's: it keeps nothing. What moves on it moves as a tab is opened, and then it is still.
//
// createProfileUi({ root, profile, boards, back, signedIn, foot, hear }) -> { pages, open(tab) }   (its look: profile-css.js)
import { BOSSES, BOARDS, BOARD_ORDER, bossOf, gradeFor, nameOf } from './boss-mode.js';
import { FEATS, medal, style, PLACES } from './feats.js';
import { face, mend, crown, esc, handleOf, labelOf } from './me-button.js';
import { NUMERAL, RANKS, SKILLS } from './profile.js';
import { PROFILE_CSS } from './profile-css.js';

const TABS = [['you', 'Profile'], ['feats', 'Feats'], ['spells', 'Spells']];
const SHOWS = [['all', 'All'], ['won', 'Earned'], ['lock', 'Locked']];
const LEVEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const BOSS_LIST = () => Object.keys({ hyperion: 1, erebus: 1, ...BOSSES });
// (each boss's picture for the Bosses page, boss-stage.js: how large he is on his slab, how far in from its right and down from
// its top, in `--u`, and what is done to his light, so that the four stand in one dusk; `c`: the colour of the light behind him)
const LOOM = {
  hyperion: { c: '#ff9a3c', h: 43, x: -7.8, y: -5.4, look: 'brightness(0.86) saturate(1.05)' },
  erebus: { c: '#d8323c', h: 38, x: -4.2, y: -1.8, look: 'brightness(1.12) contrast(1.08)' },
  orvane: { c: '#e8622c', h: 53.5, x: -6.7, y: -17.2, look: 'brightness(1.25) contrast(1.05)' },
  mahoraga: { c: '#b9a4d8', h: 31, x: -1.4, y: -1.7, look: 'brightness(0.8) contrast(1.15) sepia(0.2)' },
};
const said = (n) => Math.round(n).toLocaleString('en-GB');
const clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const day = (d) => { const [y, m, n] = String(d).split('-').map(Number); return m ? `${n} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}` : ''; };
const bar = (k) => `<span class="bar${k > 0 ? '' : ' nil'}"><i style="--k:${Math.max(0, Math.min(1, k)).toFixed(3)}"></i></span>`;
const pips = (n, of, now = false) => `<span class="pips" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i${i < n ? ` class="on${now && i === n - 1 ? ' now' : ''}"` : ''}></i>`).join('')}</span>`;
const many = (n, one, more = `${one}s`) => `${said(n)} ${n === 1 ? one : more}`;
/** A number that runs up to itself as its tab is opened (`count`, below). */
const runs = (n) => (n > 0 ? `<span data-n="${Math.round(n)}">${said(n)}</span>` : '0');
const CUT = '<span class="cut"></span>';
/** A spell's medallion on its own light, with its mastery sealed on it. */
const spellArt = (s) => `<span class="spell"><img src="${s.art}" alt="" draggable="false">${s.tier ? `<b>${NUMERAL[s.tier]}</b>` : ''}</span>`;

export function createProfileUi({ root, profile, boards, back, signedIn = () => {}, foot = () => '', hear = () => {} }) {
  let el = null, at = null, tab = 'you', shows = 'all', shown = false, unwatch = null, asking = false, was = '', counting = 0;
  // (another wizard looked at from a leaderboard: { who, scores, crowns, loading }, or null for yourself)
  let other = null, inspectSeq = 0;
  // (the feats new to them as this page was opened: marked while it is looked at, though they count as seen from then on)
  let fresh = new Set();
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const guest = () => Boolean(boards?.on) && !profile.player;
  // (what comes up after what, as a tab is opened: the first dozen, and the rest with the last of them)
  let order = 0;
  const st = () => `--i:${Math.min(14, order++)}`;

  /** Loads another player's standings across every boss leaderboard so their dossier shows all four bosses. */
  async function loadOther(who) {
    const seq = ++inspectSeq;
    other = { who, scores: {}, crowns: [], loading: Boolean(boards?.on) };
    if (!boards?.on) { other.loading = false; return; }
    const same = (r) => {
      if (!r) return false;
      if (who.id != null && r.id != null) return String(r.id) === String(who.id);
      if (who.handle && r.handle) return r.handle.toLowerCase() === who.handle.toLowerCase();
      return r.rawName === who.rawName;
    };
    const found = await Promise.all(BOARD_ORDER.map(async (bid) => {
      const b = await boards.read(BOARDS[bid].stat);
      const hit = b?.rows?.find(same) ?? (same(b?.mine) ? b.mine : null);
      return [bid, hit];
    }));
    if (seq !== inspectSeq || !other) return;
    const scores = {}, crowns = [];
    for (const [bid, hit] of found) {
      if (!hit) continue;
      scores[bid] = { rank: hit.rank, score: hit.value, grade: gradeFor(hit.value) };
      if (hit.rank >= 1 && hit.rank <= 3) crowns.push({ place: hit.rank, boss: bossOf(BOARDS[bid].boss).name, level: BOARDS[bid].level, name: BOARDS[bid].name });
    }
    crowns.sort((a, b) => a.place - b.place);
    other = { who, scores, crowns, loading: false };
    draw();
  }

  function whoHtml() {
    const p = profile.player, r = profile.rank, s = profile.signature, held = profile.crowns;
    const name = p ? labelOf(p) : 'Wizard', handle = p ? handleOf(p) : '';
    const showHandle = handle && name.toLowerCase() !== `@${handle.toLowerCase()}`;
    const under = `${showHandle ? `<p class="handle">@${esc(handle)}</p>` : ''}${held.length ? `<div class="held">${held.slice(0, 3).map((c) => `<p>${crown(c, '')}<span>${PLACES[c.place][0]}, ${esc(c.boss)} on ${LEVEL[c.level]}</span></p>`).join('')}</div>` : p ? '' : `<p class="tx">${boards?.on ? 'Playing as a guest' : 'Kept in this browser'}</p>`}`;
    return `<div class="who">
      <div class="id st" style="${st()}"><span class="crest">${face(p)}${held[0] ? crown(held[0], 'worn') : ''}</span><div><h2 class="name${name.length > 13 ? ' long' : ''}">${esc(name)}</h2>${under}</div></div>
      <div class="rank st" style="${st()}"><div><span class="num gilt">${r.numeral}</span><div><h3>${r.name}</h3>${pips(r.i + 1, RANKS.length, true)}</div></div>
        ${bar(r.k)}<p class="xp no"><span><b>${runs(r.xp)}</b> XP</span><span>${r.next ? `${said(r.next.at - r.xp)} to ${r.next.name}` : 'The highest rank'}</span></p></div>
      <div class="sig st" style="${st()}${s ? `;--c:${s.colour}` : ''}">${s ? `${spellArt(s)}<div><p class="tx">Signature Spell</p><h3>${s.name}</h3><p class="tx no">${s.tier ? `Mastery ${NUMERAL[s.tier]}, ` : ''}${many(s.n, 'cast')}</p></div>` : '<div><p class="tx">Signature Spell</p><p class="tx">The spell you cast most will stand here.</p></div>'}</div>
      ${guest() ? `<p class="tx guest st" style="${st()}"><button type="button" class="pf-link" data-act="signin">${asking ? 'Signing in&hellip;' : 'Sign in with Patch'}</button> to join this with your scores there. It is kept in this browser either way.</p>` : ''}
    </div>`;
  }
  function otherHtml() {
    const { who, scores, crowns, loading } = other;
    const p = { name: who.rawName, handle: who.handle, picture: who.picture };
    const name = labelOf(p), handle = handleOf(p);
    const showHandle = handle && name.toLowerCase() !== `@${handle.toLowerCase()}`;
    const held = crowns.length ? `<div class="held">${crowns.slice(0, 3).map((c) => `<p>${crown(c, '')}<span>${PLACES[c.place][0]}, ${esc(c.boss)} on ${LEVEL[c.level]}</span></p>`).join('')}</div>` : '';
    const ranked = Object.values(scores), topS = ranked.filter((x) => x.grade === 'S').length, bestRank = ranked.length ? Math.min(...ranked.map((x) => x.rank)) : 0;
    const plaque = (id) => {
      const B = bossOf(id), L = LOOM[id] ?? LOOM.hyperion;
      const bids = BOARD_ORDER.filter((bid) => BOARDS[bid].boss === id);
      const beaten = bids.some((bid) => scores[bid]), s = bids.some((bid) => scores[bid]?.grade === 'S');
      const seal = (bid, j) => {
        const sc = scores[bid], lv = BOARDS[bid].level;
        return `<div class="seal ${sc ? `g-${sc.grade}` : 'none'}" style="--j:${j}"><b>${sc ? sc.grade : ''}</b><div class="no"><p class="lv">${LEVEL[lv]}</p>${sc ? `<strong>${sc.score}</strong><p>#${sc.rank} on board</p>` : `<p>${loading ? 'Reading&hellip;' : 'Unranked'}</p>`}</div></div>`;
      };
      return `<section class="plq slab st${beaten ? '' : ' dark'}${s ? ' s' : ''}" style="${st()};--c:${L.c};--h:calc(var(--u) * ${L.h});--x:calc(var(--u) * ${L.x});--y:calc(var(--u) * ${L.y});--look:${L.look}"><span class="cut"><span class="loom"><img src="ui/stage-${id}.webp" alt="" draggable="false"></span></span><div><h3>${B.name}</h3><p class="ep">${B.epithet}</p></div><div class="seals">${bids.map(seal).join('')}</div></section>`;
    };
    const patchUrl = handle ? `https://patch.gg/@${encodeURIComponent(handle)}` : '';
    return `<div class="you"><div class="who">
      <div class="id st" style="${st()}"><span class="crest">${face(p)}${crowns[0] ? crown(crowns[0], 'worn') : ''}</span><div><h2 class="name${name.length > 13 ? ' long' : ''}">${esc(name)}</h2>${showHandle ? `<p class="handle">@${esc(handle)}</p>` : ''}${held}</div></div>
      <div class="other-meta st" style="${st()}">
        <p class="tx">${loading ? 'Reading leaderboard standings&hellip;' : `${ranked.length} ranked ${ranked.length === 1 ? 'board' : 'boards'}${topS ? ` &middot; ${topS} S-Rank` : ''}${bestRank ? ` &middot; Best #${bestRank}` : ''}`}</p>
        ${patchUrl ? `<p class="tx" style="margin-top:1.2vh"><a class="pf-link" href="${patchUrl}" target="_blank" rel="noopener noreferrer">Open Patch profile &#8599;</a></p>` : ''}
      </div>
    </div><div>${BOSS_LIST().map(plaque).join('')}</div></div>`;
  }
  function plaqueHtml(id) {
    const B = bossOf(id), L = LOOM[id] ?? LOOM.hyperion, all = profile.bosses(id), beaten = all.some((b) => b.w), s = all.some((b) => b.grade === 'S');
    const seal = (b, j) => `<div class="seal ${b.w ? `g-${b.grade || 'D'}` : 'none'}" style="--j:${j}"><b>${b.w ? b.grade || '&middot;' : ''}</b><div class="no"><p class="lv">${LEVEL[b.level]}</p>${b.w ? `${b.score ? `<strong>${b.score}</strong>` : ''}${b.time ? `<p>${clock(b.time)}</p>` : ''}<p>${many(b.w, 'clear')}</p>` : `<p>${b.n ? many(b.n, 'attempt') : 'Not faced'}</p>`}</div></div>`;
    return `<section class="plq slab st${beaten ? '' : ' dark'}${s ? ' s' : ''}" style="${st()};--c:${L.c};--h:calc(var(--u) * ${L.h});--x:calc(var(--u) * ${L.x});--y:calc(var(--u) * ${L.y});--look:${L.look}"><span class="cut"><span class="loom"><img src="ui/stage-${id}.webp" alt="" draggable="false"></span></span><div><h3>${B.name}</h3><p class="ep">${B.epithet}</p></div><div class="seals">${all.map(seal).join('')}</div></section>`;
  }
  function youHtml() {
    if (other) return otherHtml();
    const t = profile.totals, k = t.skills, feats = profile.chapters.flatMap((c) => c.feats);
    const hero = (name, n, of = '') => `<div${n ? '' : ' class="z"'}><dt>${name}</dt><dd class="gilt no">${runs(n)}${of ? `<small>${of}</small>` : ''}</dd></div>`;
    const line = (name, n) => `<div${n ? '' : ' class="z"'}><dt>${name}</dt><dd class="no">${said(n)}</dd></div>`, skill = (key) => line(SKILLS[key][0], k[key]);
    return `<div class="you">${whoHtml()}<div>
      ${BOSS_LIST().map(plaqueHtml).join('')}
      <dl class="heroes st" style="${st()}">${hero('Boss clears', t.clears, t.attempts ? `of ${said(t.attempts)}` : '')}${hero('Best win streak', t.streak.best)}${hero('Feats earned', feats.filter((f) => f.won).length, `of ${feats.length}`)}${hero('Duels won', t.duels.w, t.duels.n ? `of ${said(t.duels.n)}` : '')}</dl>
      <div class="ledger st" style="${st()}">
        <div><h3>Combat</h3><dl>${['perfect', 'parries', 'counters', 'deflects', 'breaks'].map(skill).join('')}${line('Damageless clears', t.clean)}${line('Boss wins in a row', t.streak.now)}${line('Best duel streak', t.duels.best)}</dl></div>
        <div><h3>Craft</h3><dl>${line('Spells cast', profile.spells.reduce((a, s) => a + s.n, 0))}${['thermal', 'jams', 'eclipses', 'verdictBroken', 'novaUnhurt', 'clashes', 'subjugated'].map(skill).join('')}</dl></div>
      </div></div></div>`;
  }

  function featHtml(f) {
    const along = f.need > 1 ? `${bar(f.k)}<span>${said(f.have)} of ${said(f.need)}</span>` : `<span>${f.xp} XP</span>`;
    return `<div class="card slab st ${f.won ? 'won' : 'lock'}" style="${st()}">${CUT}${medal(f)}<div><h4>${f.name}${fresh.has(f.key) ? '<span class="new">New</span>' : ''}</h4><p>${f.rule}</p><p class="at no">${f.won ? `<span>${f.place ? `${PLACES[f.place][0]}, ` : ''}${day(f.won)}</span>` : along}</p></div></div>`;
  }
  function featsHtml() {
    const chapters = profile.chapters, all = chapters.flatMap((c) => c.feats), won = all.filter((f) => f.won);
    // (what is nearest to being won: the furthest along, or, with nothing begun, the first there is)
    const near = all.filter((f) => !f.won).reduce((a, f) => (f.k > (a?.k ?? -1) ? f : a), null);
    const wants = (f) => shows === 'all' || (shows === 'won') === Boolean(f.won);
    const top = `<div class="codex">
      <div class="tally st" style="${st()}"><b class="gilt no">${runs(won.length)}</b><span>of ${all.length}<br>deeds done</span></div>
      ${near ? `<div class="near st" style="${st()}">${medal(near)}<div><p class="tx no">Nearest: <b>${near.name}</b>${near.need > 1 ? `, ${said(near.have)} of ${said(near.need)}` : ''}</p>${near.need > 1 ? bar(near.k) : `<p class="tx">${near.rule}</p>`}</div></div>` : `<p class="tx st" style="${st()}">Every deed in the book is yours.</p>`}
      <div class="pf-pick st" style="${st()}" role="group" aria-label="Which feats to show">${SHOWS.map(([k, name]) => `<button type="button" tabindex="-1" data-show="${k}" aria-pressed="${k === shows}">${name}</button>`).join('')}</div>
    </div>`;
    const body = chapters.map((c) => {
      const list = c.feats.filter(wants), n = c.feats.filter((f) => f.won).length; if (!list.length) return '';
      return `<div class="hd st" style="${st()}"><h3>${c.name}</h3><span class="no">${n} of ${c.feats.length}</span>${bar(n / c.feats.length)}</div><div class="cards">${list.map(featHtml).join('')}</div>`;
    }).join('');
    return top + (body || `<p class="lead">${shows === 'won' ? 'No feat earned yet. The first is a boss or a duel away.' : 'None are left.'}</p>`);
  }

  const spellHtml = (s) => `<div class="card sp slab st${s.tier === 5 ? ' full' : ''}" style="${st()};--c:${s.colour}">${CUT}${spellArt(s)}<div><h4>${s.name}</h4><p class="no">${many(s.n, 'cast')}${s.next ? `, ${said(s.next - s.n)} to ${NUMERAL[s.tier + 1]}` : ', mastered'}</p>${bar(s.k)}</div></div>`;
  const handHtml = (s) => `<section class="hand slab st" style="${st()};--c:${s.colour}">${CUT}${spellArt({ ...s, tier: 0 })}
    <div><p class="tx">Signature Spell</p><h3>${s.name}</h3><p class="flavour">${s.says}</p>${bar(s.k)}<p class="tx no">${many(s.n, 'cast')}${s.next ? `, ${said(s.next - s.n)} to Mastery ${NUMERAL[s.tier + 1]}` : ', and nothing more to master'}</p></div>
    <div class="tier">${s.tier ? `<b class="gilt">${NUMERAL[s.tier]}</b>` : ''}<p class="tx">${s.tier ? 'Mastery' : 'Not yet mastered'}</p>${pips(s.tier, 5, true)}</div></section>`;
  function spellsHtml() {
    const all = profile.spells, hand = profile.signature, cast = all.filter((s) => s.n && s.key !== hand?.key).sort((a, b) => b.tier - a.tier || b.used - a.used), rest = all.filter((s) => !s.n), n = all.length - rest.length;
    const top = `${hand ? handHtml(hand) : ''}${cast.length ? `<div class="cards sp">${cast.map(spellHtml).join('')}</div>` : ''}`;
    if (!rest.length) return top;
    return `${top}<div class="hd st" style="${st()}"><h3>${n ? 'Still to cast' : 'The whole book'}</h3><span class="no">${n} of ${all.length} cast</span>${bar(n / all.length)}</div>
      <p class="lead st" style="${st()}">${n ? `Cast them all for the feat ${FEATS.find((f) => f.key === 'grimoire').name}. A first mastery takes only a few casts.` : `Every spell you cast is counted here, and mastered, I to V. ${nameOf('fire')}, in the Sandbox, is a good one to begin with.`}</p>
      <div class="shelf st" style="${st()}">${rest.map((s) => `<div><img src="${s.art}" alt="" draggable="false">${s.name}</div>`).join('')}</div>`;
  }

  const HTML = { you: youHtml, feats: featsHtml, spells: spellsHtml };
  /** The numbers run up from nothing to what they are: as a tab is opened, and once. What is written is right from the first. */
  function count() {
    cancelAnimationFrame(counting); if (calm.matches) return;
    const list = [...at.querySelectorAll('[data-n]')].map((e) => ({ e, n: Number(e.dataset.n), is: -1 })), from = performance.now(), LONG = 900;
    if (!list.length) return;
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - from - 160) / LONG)), s = 1 - (1 - k) ** 4;
      for (const x of list) { const v = k === 1 ? x.n : Math.round(x.n * s); if (v !== x.is) { x.is = v; x.e.textContent = said(v); } }
      if (k < 1) counting = requestAnimationFrame(step);
    };
    counting = requestAnimationFrame(step);
  }
  // (whether there is more above or below what is seen: faded there)
  const ends = () => { at.classList.toggle('up', at.scrollTop > 4); at.classList.toggle('down', at.scrollTop + at.clientHeight < at.scrollHeight - 4); };
  /**
   * Draws the tab in hand. `opened`: it has just been come to, and comes up a piece at a time; drawn again because something
   * has changed, it is as it was, with that in it (and if nothing has that shows, nothing is touched).
   */
  function draw(opened = false) {
    if (!shown) return;
    order = 0;
    const feats = profile.chapters.flatMap((c) => c.feats), n = feats.filter((f) => f.won).length;
    const html = other ? otherHtml() : HTML[tab]();
    el.classList.toggle('inspecting', Boolean(other));
    for (const b of el.querySelectorAll('[data-tab]')) {
      b.setAttribute('aria-selected', String(!other && b.dataset.tab === tab));
      if (b.dataset.tab === 'feats') { b.querySelector('small').textContent = `${n} of ${feats.length}`; b.querySelector('i').hidden = !profile.unseen; }
    }
    if (html === was && !opened) return;
    const top = at.scrollTop; was = html;
    cancelAnimationFrame(counting);
    at.classList.toggle('in', opened); at.innerHTML = html; mend(at);
    at.scrollTop = opened ? 0 : top;
    ends(); if (opened) count();
  }
  /** The feats are being looked at: the new ones marked, and the light on them put out. */
  function look() {
    if (tab !== 'feats') return;
    for (const c of profile.chapters) for (const f of c.feats) if (f.fresh) fresh.add(f.key);
    profile.seen();
  }
  const refoot = () => { const f = root.querySelector('.foot'); if (f && shown) f.innerHTML = own.foot; };
  function turn(to) { if (to === tab) return; tab = to; look(); draw(true); refoot(); hear('move'); }
  const turnBy = (by) => turn(TABS[(TABS.findIndex(([k]) => k === tab) + by + TABS.length) % TABS.length][0]);
  /** Which feats are shown: the rest are put away, and those there are come up again. */
  function show(which) { if (which === shows) return; shows = which; draw(true); hear('move'); }
  const scroll = (by) => at.scrollBy({ top: by * at.clientHeight, behavior: calm.matches ? 'auto' : 'smooth' });
  async function signIn() {
    if (asking || !guest()) return;
    asking = true; hear('choose'); draw();
    try { if (await boards.signIn()) { await profile.sync(boards, true); signedIn(); } } finally { asking = false; draw(); refoot(); }
  }

  const own = {
    get foot() { return other ? foot({ signs: false, picks: false, single: true }) : foot({ signs: guest() && tab === 'you', picks: tab === 'feats' }); },
    show() {
      if (!el) {
        style('profile-css', PROFILE_CSS);
        el = document.createElement('div'); el.id = 'profile';
        el.innerHTML = `<div class="dusk"></div><div class="pf-tabs" role="tablist">${TABS.map(([k, name]) => `<button type="button" role="tab" tabindex="-1" data-tab="${k}">${name}${k === 'feats' ? '<small></small><i hidden></i>' : ''}</button>`).join('')}<span class="pf-inspect-title">Wizard Dossier</span></div><div class="pf-scroll" role="tabpanel"></div><div class="pf-foot"><button type="button" tabindex="-1" data-act="back">Back</button></div>`;
        root.appendChild(el); at = el.querySelector('.pf-scroll');
        at.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', () => { if (shown) ends(); });
        // (its clicks are its own: the menu under it has choices of its own by number)
        el.addEventListener('click', (e) => {
          if (e.target.closest?.('a')) { e.stopPropagation(); return; }
          const b = e.target.closest?.('button'); if (!b) return; e.stopPropagation();
          if (b.dataset.tab) turn(b.dataset.tab); else if (b.dataset.show) show(b.dataset.show); else if (b.dataset.act === 'back') { hear('back'); back(); } else if (b.dataset.act === 'signin') signIn();
        });
      }
      if (!shown) { shown = true; el.hidden = false; fresh = new Set(); shows = 'all'; profile.flush(); if (!other) look(); draw(true); unwatch = profile.onChange(() => draw()); if (!other) profile.sync(boards); return; }
      draw();
    },
    hide() { if (!shown) return; shown = false; other = null; inspectSeq++; unwatch?.(); unwatch = null; cancelAnimationFrame(counting); el.hidden = true; at.innerHTML = was = ''; },
    key(e) {
      const c = e.code;
      if (c === 'Escape' || c === 'Backspace') { if (!e.repeat) { hear('back'); back(); } }
      else if (!other && (c === 'ArrowLeft' || c === 'KeyA' || (c === 'Tab' && e.shiftKey))) { if (!e.repeat) turnBy(-1); }
      else if (!other && (c === 'ArrowRight' || c === 'KeyD' || c === 'Tab')) { if (!e.repeat) turnBy(1); }
      else if (c === 'ArrowUp' || c === 'KeyW') scroll(-0.3);
      else if (c === 'ArrowDown' || c === 'KeyS') scroll(0.3);
      else if (c === 'PageUp' || c === 'PageDown') scroll(c === 'PageUp' ? -0.85 : 0.85);
      else if (c === 'Home' || c === 'End') at.scrollTo({ top: c === 'Home' ? 0 : 1e6, behavior: calm.matches ? 'auto' : 'smooth' });
      else if (!other && (c === 'Enter' || c === 'NumpadEnter' || c === 'Space')) { if (!e.repeat) { if (tab === 'you') signIn(); else if (tab === 'feats') show(SHOWS[(SHOWS.findIndex(([k]) => k === shows) + 1) % SHOWS.length][0]); } }
      else return false;
      return true;
    },
  };
  return {
    pages: { profile: () => ({ own }) },
    /** Which tab it opens at (clears any inspected player). */
    open(to = 'you') { other = null; inspectSeq++; if (HTML[to]) tab = to; },
    /** Opens another wizard's dossier from a leaderboard row. */
    inspect(who) { tab = 'you'; if (!who) { other = null; inspectSeq++; return; } loadOther(who); },
    get tab() { return tab; },
  };
}
