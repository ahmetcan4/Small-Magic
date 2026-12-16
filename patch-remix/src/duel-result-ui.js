// Post-duel results page (`menu.js` `own`), styled in the Bosses results & Duel Loadout hand (gold-on-ink, editorial).
// Shows who won, final round score with round pips, combat stats (damage dealt/taken, best hit, time, combos/parries/dodges),
// and actions (Rematch with synchronized online handshake, Duel Loadout, Profile, Leave). Styles: index.html under `#duelres`.
const esc = (s) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const fmtTime = (sec) => {
  const s = Math.max(0, Math.round(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function createDuelResultUi({ root, binds, onRematch, onLoadout, onProfile, onLeave, hear = () => {} }) {
  const el = document.createElement('div');
  el.id = 'duelres';
  el.hidden = true;

  let data = null;
  let rematch = { you: false, foe: false };
  let buttons = [];
  let at = 0;
  let shown = false;

  const rematchLabel = () => {
    if (!data?.online) return 'Rematch';
    if (rematch.you) return 'Waiting for rival\u2026';
    if (rematch.foe) return 'Rematch \u00b7 Rival ready';
    return 'Rematch';
  };

  function mark() {
    for (const [i, b] of buttons.entries()) b.classList.toggle('at', i === at);
  }

  function render() {
    if (!data) return;
    const r = data;
    const pips = r.rounds.map((who, i) => `<i class="dr-pip ${who === 'you' ? 'you' : 'foe'}" title="Round ${i + 1}: ${who === 'you' ? 'You' : esc(r.rival)}"></i>`).join('');
    const highlights = [];
    if (r.combos > 0) highlights.push(`${r.combos} ${r.combos === 1 ? 'combo' : 'combos'}`);
    if (r.parries > 0) highlights.push(`${r.parries} ${r.parries === 1 ? 'parry' : 'parries'}`);
    if (r.slips > 0) highlights.push(`${r.slips} ${r.slips === 1 ? 'close dodge' : 'close dodges'}`);
    const note = r.online
      ? (rematch.you ? 'Waiting for your rival to accept the rematch\u2026' : rematch.foe ? `${esc(r.rival)} wants a rematch.` : 'Both wizards can adjust loadouts before a rematch.')
      : 'Swap spells in Duel Loadout or jump straight into another match.';

    el.innerHTML = `<div class="dr-scroll"><div class="dr ${r.won ? 'won' : 'lost'}">
      <div class="dr-verdict">${r.won ? 'Victory' : 'Defeat'}</div>
      <div class="dr-score" aria-label="Score ${r.score.you} to ${r.score.foe}"><span>${r.score.you}</span><i>&ndash;</i><span>${r.score.foe}</span></div>
      ${pips ? `<div class="dr-pips">${pips}</div>` : ''}
      <p class="dr-match">You <em>(${esc(r.kits.you)})</em> &middot; vs &middot; ${esc(r.rival)} <em>(${esc(r.kits.foe)})</em></p>
      <dl class="dr-nums">
        <div><dt>Damage dealt</dt><dd>${r.dealt}</dd></div>
        <div><dt>Damage taken</dt><dd>${r.taken}</dd></div>
        <div><dt>Best hit</dt><dd>${r.biggest}</dd></div>
        <div><dt>Match time</dt><dd>${fmtTime(r.time)}</dd></div>
      </dl>
      ${highlights.length ? `<p class="dr-hi">${highlights.join(' &middot; ')}</p>` : ''}
    </div></div>
    <div class="dr-foot">
      <button type="button" data-act="rematch"${r.online && rematch.you ? ' class="wait"' : ''}>${esc(rematchLabel())}</button>
      <button type="button" data-act="loadout">Duel Loadout</button>
      ${onProfile ? '<button type="button" data-act="profile">Profile</button>' : ''}
      <button type="button" data-act="leave">Leave</button>
    </div>
    <p class="dr-note">${note}</p>`;

    buttons = [...el.querySelectorAll('.dr-foot button')];
    at = Math.max(0, Math.min(at, buttons.length - 1));
    mark();
  }

  function move(dc) {
    const next = Math.max(0, Math.min(buttons.length - 1, at + dc));
    if (next === at) return;
    at = next;
    mark();
    buttons[at]?.focus();
    hear('move');
  }

  // (it comes up while they are still fighting: for a moment it takes nothing, and the jump is never a choice; as a boss's result, boss-ui.js)
  let came = -Infinity;
  const early = () => performance.now() - came < 900;
  function choose(b = buttons[at]) {
    if (!b || early()) return;
    const act = b.dataset.act;
    if (act === 'rematch') { hear('start'); onRematch(); }
    else if (act === 'loadout') { hear('choose'); onLoadout(); }
    else if (act === 'profile') { hear('choose'); onProfile(); }
    else if (act === 'leave') { hear('back'); onLeave(); }
  }

  el.addEventListener('mousemove', (e) => {
    const b = e.target.closest?.('.dr-foot button');
    if (!b) return;
    const i = buttons.indexOf(b);
    if (i >= 0 && i !== at) { at = i; mark(); hear('move'); }
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest?.('.dr-foot button');
    if (!b) return;
    const i = buttons.indexOf(b);
    if (i >= 0) { at = i; mark(); }
    choose(b);
  });

  const own = {
    top: true,
    show() {
      if (!el.isConnected) root.appendChild(el);
      el.hidden = false;
      if (!shown) came = performance.now();
      shown = true;
      at = 0;
      render();
    },
    hide() {
      shown = false;
      el.hidden = true;
    },
    key(e) {
      if (!shown) return false;
      const c = e.code;
      if (early() || c === 'Space') return true;
      if (c === 'ArrowLeft' || binds?.matches('left', c) || (!binds && c === 'KeyA')) move(-1);
      else if (c === 'ArrowRight' || binds?.matches('right', c) || (!binds && c === 'KeyD')) move(1);
      else if (c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat) choose(); }
      else return false;
      return true;
    },
  };

  return {
    pages: { 'duel-result': () => ({ own }) },
    setResult(summary) {
      data = summary;
      rematch = { ...(summary?.rematch ?? { you: false, foe: false }) };
      if (shown) render();
    },
    setRematch(state) {
      rematch = { you: Boolean(state?.you), foe: Boolean(state?.foe) };
      if (shown) render();
    },
    get shown() { return shown; },
  };
}
