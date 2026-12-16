// The Duel Loadout page in the menu: a page that draws itself (menu.js `own`), in the Bosses page's hand (boss-ui.js).
// The archetypes in a row, then a row a slot: its key, and its spells. The choices carried are gold; the one in hand is
// underlined, and what it is (and what beats it) is said once, under them. Left and Right (A, D) move along a row, Up and
// Down (W, S) between them, Enter or Space chooses, Esc goes back (a pad's come as the same keys); the mouse moves to what
// it is over and a click chooses it. Styles: index.html, under `#duelkit`.
// The same page comes up by itself when another player has been found (`versus`): who they are, and the seconds left to
// choose in. What is chosen is carried at once; Ready says they need no more time, and once both have said so it begins.
import { DUEL_SLOTS, PVP_SPELLS, SLOT_OPTIONS, DUEL_PRESETS, PRESET_IDS } from './duel-kits.js';
import { glyph } from './pads.js';

const esc = (s) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
// (who is fought in Practise: what the line says, and what it means)
const RIVALS = {
  auto: ['Varied', 'The Practise rival brings a random archetype each round.'],
  mirror: ['Same as yours', 'The Practise rival brings the spells you carry.'],
  classic: ['Classic Mage', 'The Practise rival always brings Classic Mage.'],
};
const RIVAL_IDS = Object.keys(RIVALS);

export function createDuelKitUi({ root, store, binds, back, ready = () => {}, hear = () => {}, online = () => false, device = () => 'keys' }) {
  const el = document.createElement('div');
  el.id = 'duelkit';
  el.hidden = true;
  // (the choices, by row; the one in hand; the column gone back to on a longer row)
  let grid = [], at = null, want = 0;
  // (choosing before a match: { rival, left, you, foe }, the seconds left, and who has said they are ready)
  let match = null, next = null, since = 0;

  const PAD_SLOTS = { primary: 'r1', utility: 'west', heavy: 'north', control: 'l1' };
  const keyOf = (slot) => {
    const dev = device();
    if (dev !== 'keys' && PAD_SLOTS[slot.id]) return glyph(dev, PAD_SLOTS[slot.id]);
    return esc(slot.bind && binds ? `${binds.label(slot.bind)}${slot.also ? ` or ${slot.also}` : ''}` : slot.hint);
  };
  const btn = (row, data, inner, cls = '') => `<button type="button"${cls && ` class="${cls}"`} data-row="${row}" ${Object.entries(data).map(([k, v]) => `data-${k}="${v}"`).join(' ')}>${inner}</button>`;

  function render() {
    const dev = device();
    const presets = PRESET_IDS.map((id) => btn(0, { preset: id }, esc(DUEL_PRESETS[id].name))).join('');
    const slots = DUEL_SLOTS.map((slot, i) => `<h3 id="dk-${slot.id}">${esc(slot.name)}<span>${keyOf(slot)}</span></h3><div class="dk-spells" role="group" aria-labelledby="dk-${slot.id}">${SLOT_OPTIONS[slot.id].map((id) => btn(i + 1, { slot: slot.id, spell: id }, `<img src="ui/${PVP_SPELLS[id].art}.webp" alt="" draggable="false"><span>${esc(PVP_SPELLS[id].name)}</span>`)).join('')}</div>`).join('');
    const foot = DUEL_SLOTS.length + 1;
    const wardCap = dev !== 'keys' ? glyph(dev, 'l2') : 'right click';
    const dashCap = dev !== 'keys' ? glyph(dev, 'r2') : esc(binds?.label('dash') ?? 'Shift');
    el.innerHTML = `<div class="dk-scroll"><div class="dk">
      ${match ? `<div class="dk-top"><h2>Against ${esc(match.rival)}</h2><span class="dk-left" role="timer" aria-label="Seconds left to choose">${match.left}</span></div>` : '<h2>Duel Loadout</h2>'}
      <div class="dk-presets" role="group" aria-label="Archetypes">${presets}</div>
      <div class="dk-slots">${slots}</div>
      <div class="dk-say" aria-live="polite"></div>
    </div></div>
    <div class="dk-foot">${match ? btn(foot, { act: 'ready' }, 'Ready') : `${btn(foot, { act: 'rival' }, 'Practise rival: <span></span>')}${btn(foot, { act: 'back' }, 'Back')}`}</div>
    <p class="dk-note"${match ? ' aria-live="polite"' : ''}>You always have Ward (${wardCap}) and Dash (${dashCap}).${online() && !match ? ' Changes made during a round start with the next one.' : ''}</p>`;
    grid = [];
    for (const b of el.querySelectorAll('button')) (grid[b.dataset.row] ??= []).push(b);
    // (always open on a spell carried rather than Back, so the description panel is never blank)
    if (!at && match) at = [foot, 0]; // (before a match: on Ready, the one thing there is to do if nothing is to change)
    if (!at || !grid[at[0]]?.[at[1]] || grid[at[0]][at[1]].dataset.act === 'back') {
      at = [1, Math.max(0, SLOT_OPTIONS[DUEL_SLOTS[0].id].indexOf(store.kit[DUEL_SLOTS[0].id]))];
    }
    want = at[1];
    mark();
  }

  /** What the choice in hand is: a spell and what beats it, an archetype and its spells, or who the rival is. */
  function said({ spell, preset, act }) {
    if (spell) { const s = PVP_SPELLS[spell]; return [s.name, s.summary, `Counter: ${s.counter}`]; }
    if (preset) { const p = DUEL_PRESETS[preset]; return [p.name, p.blurb, DUEL_SLOTS.map((s) => PVP_SPELLS[p.kit[s.id]].name).join(', ')]; }
    return act === 'rival' ? ['Practise rival', RIVALS[store.botMode][1]] : null;
  }

  function mark() {
    const kit = store.kit, preset = store.preset;
    for (const [r, row] of grid.entries()) for (const [c, b] of row.entries()) {
      const { slot, spell, preset: p } = b.dataset;
      b.classList.toggle('at', r === at[0] && c === at[1]);
      if (!spell && !p) continue;
      const on = spell ? kit[slot] === spell : preset === p;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    const r = el.querySelector('[data-act="ready"]');
    if (r) { r.classList.toggle('on', match.you); r.setAttribute('aria-pressed', match.you); }
    const rival = el.querySelector('[data-act="rival"] span');
    if (rival) rival.textContent = RIVALS[store.botMode][0];
    // (on Back or Ready, what was last said stays; at first, the first spell carried)
    const box = el.querySelector('.dk-say'), s = said(grid[at[0]][at[1]].dataset) ?? (box.innerHTML ? null : said({ spell: kit[DUEL_SLOTS[0].id] }));
    if (s) box.innerHTML = `<h3>${esc(s[0])}</h3>${s.slice(1).map((t) => `<p>${esc(t)}</p>`).join('')}`;
  }

  function go(r, c) {
    if (!grid[r]?.[c] || (r === at[0] && c === at[1])) return false;
    at = [r, c];
    mark();
    hear('move');
    return true;
  }
  // (by the keys: the page's focus goes with it, and it is brought into view)
  function move(dr, dc) {
    const r = at[0] + dr;
    if (!grid[r]) return;
    if (dc) want = at[1] + dc;
    if (go(r, dc ? want : Math.min(want, grid[r].length - 1))) grid[at[0]][at[1]].focus();
    else if (dc) want = at[1];
  }

  // (before a match there is nowhere to go back to)
  const out = () => { if (match) return; hear('back'); back(); };
  function choose(b) {
    const { preset, slot, spell, act } = b.dataset;
    if (act === 'back') { out(); return; }
    if (act === 'ready') { if (!match?.you) { hear('choose'); ready(); } return; }
    if (preset) store.usePreset(preset);
    else if (spell) store.setSlot(slot, spell);
    else store.setBotMode(RIVAL_IDS[(RIVAL_IDS.indexOf(store.botMode) + 1) % RIVAL_IDS.length]);
    hear('choose');
    mark();
  }

  const over = (e) => {
    const b = e.target.closest?.('button');
    if (!b) return;
    const r = Number(b.dataset.row), c = grid[r].indexOf(b);
    if (go(r, c)) want = c;
  };
  el.addEventListener('mousemove', over);
  el.addEventListener('focusin', over);
  el.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b) { over(e); choose(b); } });

  const own = {
    top: false,
    show() {
      if (!el.isConnected) root.appendChild(el);
      el.hidden = false;
      render();
    },
    hide() { el.hidden = true; match = null; },
    key(e) {
      const c = e.code;
      if (c === 'ArrowLeft' || binds?.matches('left', c) || (!binds && c === 'KeyA')) move(0, -1);
      else if (c === 'ArrowRight' || binds?.matches('right', c) || (!binds && c === 'KeyD')) move(0, 1);
      else if (c === 'ArrowUp' || binds?.matches('forward', c) || (!binds && c === 'KeyW')) move(-1, 0);
      else if (c === 'ArrowDown' || binds?.matches('back', c) || (!binds && c === 'KeyS')) move(1, 0);
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat && !(match && performance.now() - since < 700)) choose(grid[at[0]][at[1]]); } // (a jump pressed as the page came up is not Ready)
      else if (c === 'Escape' || c === 'Backspace') { if (!e.repeat) out(); }
      else return false;
      return true;
    },
  };

  // (its own `top`: there is nothing for Esc to go back to)
  const versus = { ...own, top: true, show() { match = next; own.show(); } };

  return {
    pages: { loadout: () => ({ title: 'Duel Loadout', own }), versus: () => ({ title: 'Choose your spells', own: versus }) },
    /** Another player has been found: the `versus` page is for choosing against them. */
    against(rival, left) { next = { rival, left, you: false, foe: false }; at = null; since = performance.now(); },
    /** Who has said they are ready. */
    readied({ you, foe }) {
      if (!match || (match.you === you && match.foe === foe)) return;
      Object.assign(match, { you, foe });
      mark();
      if (you !== foe) el.querySelector('.dk-note').textContent = you ? `Waiting for ${match.rival}.` : `${match.rival} is ready.`;
    },
    /** How many seconds are left. */
    set left(n) { if (!match || match.left === n) return; match.left = n; const s = el.querySelector('.dk-left'); if (s) s.textContent = n; },
  };
}
