// In-game Feedback page (bug reports & feature ideas): editorial UI in #lobby (#feedback), auto-captured
// technical context, native Patch submission via an ephemeral 1-player room (server/room.js `overhear` ->
// private `room.shared` key 'feedback'), one-click Copy debug info fallback, and a private owner-only
// Inbox tab visible exclusively when signed in on Patch as `oddava`.
import patchMeta from '../patch.json';

const VERSION = patchMeta?.version ?? '0.0.0';
const OWNER = 'oddava';
// (this game's own address on Patch begins with its id: a remix carries this code, but its inbox is not this one)
const HOME = '01a2263d192f76ef93367b9406ca8844';
const atHome = () => location.hostname.startsWith(HOME) || location.hostname === 'localhost';
const MAX_TEXT = 600;
const MAX_REPLY = 240;
const COOLDOWN_MS = 15000;
const TIMEOUT_MS = 8000;
const PAGE_SIZE = 12;
const MINE_KEY = 'small-magic.fb.mine';
const SEEN_KEY = 'small-magic.fb.seen';

function readMineIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(MINE_KEY) || '[]');
    return Array.isArray(raw) ? raw.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(-30) : [];
  } catch { return []; }
}
function rememberMineId(id) {
  if (!Number.isInteger(id) || id <= 0) return;
  try {
    const cur = readMineIds().filter((n) => n !== id);
    cur.push(id);
    localStorage.setItem(MINE_KEY, JSON.stringify(cur.slice(-30)));
  } catch { /* storage blocked */ }
}
function readSeen() {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch { return {}; }
}
function writeSeen(map) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(map)); } catch { /* storage blocked */ }
}
function updateStamp(it) {
  return `${it.done ? 1 : 0}:${it.replyAt ?? it.doneAt ?? 0}:${it.reply ?? ''}`;
}
function hasUpdate(it) {
  return Boolean(it && (it.done || it.reply));
}
function isUnread(it, seen) {
  return hasUpdate(it) && seen[String(it.id)] !== updateStamp(it);
}

// Ring buffer of recent runtime errors so bug reports automatically carry what went wrong.
const errLog = [];
export function recordError(msg) {
  const s = String(msg ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
  if (!s || errLog[errLog.length - 1] === s) return;
  errLog.push(s);
  if (errLog.length > 5) errLog.shift();
}
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => recordError(e?.message || e?.error?.message));
  window.addEventListener('unhandledrejection', (e) => recordError(e?.reason?.message || e?.reason));
}

function gpuName(renderer) {
  try {
    const gl = renderer?.getContext?.();
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return String(raw ?? '').replace(/^ANGLE \(([^,]+),\s*/, '').replace(/\s*\(0x[0-9a-f]+\).*$/i, '').replace(/\s*\([^)]*\)$/, '').trim().slice(0, 64);
  } catch { return ''; }
}

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function ago(ms) {
  if (!Number.isFinite(ms)) return '';
  const diff = Math.max(0, Date.now() - ms);
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 14) return `${d}d ago`;
  return new Date(ms).toISOString().slice(0, 10);
}

/** Sends one report to Patch's game server via an ephemeral 1-player room. */
async function sendToPatch({ kind, text, meta }) {
  const patch = typeof window !== 'undefined' && window.patch?.rooms ? window.patch : null;
  if (!patch) return { ok: false, why: 'offline' };
  let room = null;
  try {
    room = await patch.rooms.create({ max: 1, keep: 0, listed: false });
    const res = await new Promise((resolve) => {
      let settled = false;
      const done = (r) => { if (!settled) { settled = true; clearTimeout(timer); resolve(r); } };
      const timer = setTimeout(() => done({ ok: false, why: 'timeout' }), TIMEOUT_MS);
      room.on('message', (m) => {
        if (m?.k === 'feedback_ok') done({ ok: true, id: m.id });
        else if (m?.k === 'feedback_err') done({ ok: false, why: m.why ?? 'err' });
      });
      room.on('close', () => done({ ok: false, why: 'closed' }));
      room.send({ k: 'feedback', kind, text, meta });
    });
    return res;
  } catch (e) {
    return { ok: false, why: e?.code ?? 'failed' };
  } finally {
    try { room?.leave(); } catch { /* already closed */ }
  }
}

/** Fetches the current player's own reports and any developer replies via an ephemeral 1-player room. */
async function fetchMineFromPatch(ids) {
  const patch = typeof window !== 'undefined' && window.patch?.rooms ? window.patch : null;
  if (!patch) return { ok: false, why: 'offline', items: [] };
  let room = null;
  try {
    room = await patch.rooms.create({ max: 1, keep: 0, listed: false });
    const res = await new Promise((resolve) => {
      let settled = false;
      const done = (r) => { if (!settled) { settled = true; clearTimeout(timer); resolve(r); } };
      const timer = setTimeout(() => done({ ok: false, why: 'timeout', items: [] }), TIMEOUT_MS);
      room.on('message', (m) => {
        if (m?.k === 'feedback_mine_items') done({ ok: true, items: Array.isArray(m.items) ? m.items : [] });
        else if (m?.k === 'feedback_err') done({ ok: false, why: m.why ?? 'err', items: [] });
      });
      room.on('close', () => done({ ok: false, why: 'closed', items: [] }));
      room.send({ k: 'feedback_mine', req: 1, ids });
    });
    return res;
  } catch (e) {
    return { ok: false, why: e?.code ?? 'failed', items: [] };
  } finally {
    try { room?.leave(); } catch { /* already closed */ }
  }
}

export function createFeedbackUi({ root, back, open = null, hear = () => {}, context = () => ({}), renderer = null, onUnread = null }) {
  const el = document.createElement('div');
  el.id = 'feedback';
  el.hidden = true;

  // Non-intrusive developer-reply toast shown inside #lobby (title/pause menu only, never during play)
  const noticeEl = document.createElement('div');
  noticeEl.id = 'fb-notice';
  noticeEl.hidden = true;

  let tab = 'bug'; // 'bug' | 'idea' | 'mine' | 'inbox'
  let includeMeta = true;
  let sending = false;
  let lastSentAt = 0;
  let status = '';
  let statusTone = '';
  let cachedGpu = gpuName(renderer) || null;

  // Player's own submitted reports & unseen developer updates
  const mine = { items: [], loading: false, loaded: false, err: '', unread: 0, dismissed: false };
  let checkingUpdates = null;

  // Owner-only Inbox state (never visible to regular players; enforced server-side too)
  let isOwner = false;
  let inboxRoom = null;
  let inboxOpening = null;
  let reqSeq = 0;
  const pending = new Map();
  const inbox = { filter: 'open', offset: 0, items: [], total: 0, openCount: null, matched: 0, hasMore: false, loading: false, err: '', confirmDel: null, replyId: null, replyDraft: '', replyBusy: false };

  const closeInboxRoom = () => {
    const r = inboxRoom;
    inboxRoom = null;
    inboxOpening = null;
    for (const { done } of pending.values()) done({ ok: false, why: 'closed' });
    pending.clear();
    try { r?.leave(); } catch { /* already closed */ }
  };

  async function ensureInboxRoom() {
    if (inboxRoom && inboxRoom.status !== 'closed') return inboxRoom;
    if (inboxOpening) return inboxOpening;
    const patch = typeof window !== 'undefined' && window.patch?.rooms ? window.patch : null;
    if (!patch) return null;
    inboxOpening = patch.rooms.create({ max: 1, keep: 0, listed: false }).then((r) => {
      inboxRoom = r;
      inboxOpening = null;
      r.on('message', (m) => {
        if (!m || typeof m.k !== 'string') return;
        const p = pending.get(m.req);
        if (p) { pending.delete(m.req); p.done({ ok: m.k !== 'feedback_err', msg: m }); }
      });
      r.on('close', () => { if (inboxRoom === r) closeInboxRoom(); });
      return r;
    }).catch(() => { inboxOpening = null; return null; });
    return inboxOpening;
  }

  async function inboxCall(payload) {
    const r = await ensureInboxRoom();
    if (!r) return { ok: false, why: 'offline' };
    const req = ++reqSeq;
    return new Promise((resolve) => {
      let settled = false;
      const done = (v) => { if (!settled) { settled = true; clearTimeout(timer); pending.delete(req); resolve(v); } };
      const timer = setTimeout(() => done({ ok: false, why: 'timeout' }), TIMEOUT_MS);
      pending.set(req, { done });
      try { r.send({ ...payload, req }); } catch { done({ ok: false, why: 'send' }); }
    });
  }

  async function checkOwner() {
    const patch = typeof window !== 'undefined' ? window.patch : null;
    if (!patch?.getPlayer || !atHome()) { isOwner = false; return; }
    try {
      const p = await patch.getPlayer();
      const next = typeof p?.handle === 'string' && p.handle.toLowerCase() === OWNER;
      if (next !== isOwner) {
        isOwner = next;
        if (!isOwner && tab === 'inbox') tab = 'bug';
        sync();
      }
    } catch { /* guest or unavailable */ }
  }
  if (typeof window !== 'undefined') window.patch?.addEventListener?.('playerchange', () => { checkOwner(); checkUpdates(true); });

  function markMineSeen() {
    if (!mine.items.length) return;
    const seen = readSeen();
    let changed = false;
    for (const it of mine.items) {
      if (!hasUpdate(it)) continue;
      const st = updateStamp(it);
      if (seen[String(it.id)] !== st) { seen[String(it.id)] = st; changed = true; }
    }
    if (changed) writeSeen(seen);
    if (mine.unread !== 0) {
      mine.unread = 0;
      onUnread?.(0);
    }
    noticeEl.hidden = true;
  }

  function recomputeUnread() {
    const seen = readSeen();
    const fresh = mine.items.filter((it) => isUnread(it, seen));
    const prev = mine.unread;
    mine.unread = fresh.length;
    if (prev !== mine.unread) onUnread?.(mine.unread);
    renderNotice(fresh);
  }

  function renderNotice(fresh) {
    if (!fresh.length || mine.dismissed || !el.hidden) {
      noticeEl.hidden = true;
      return;
    }
    if (!noticeEl.parentNode && root) root.appendChild(noticeEl);
    const first = fresh[0];
    const head = fresh.length === 1
      ? (first.done ? `Your report #${first.id} was resolved${first.doneVer ? ` in v${first.doneVer}` : ''}` : `Reply on your report #${first.id}`)
      : `${fresh.length} updates on your feedback`;
    const body = first.reply
      ? first.reply
      : (fresh.length === 1 ? first.text : `Includes #${first.id}${first.doneVer ? ` (v${first.doneVer})` : ''}`);
    noticeEl.innerHTML = `
      <div class="fbn-kicker">Developer update</div>
      <div class="fbn-head">${escHtml(head)}</div>
      <p class="fbn-body">${escHtml(body.slice(0, 140))}${body.length > 140 ? '\u2026' : ''}</p>
      <div class="fbn-row">
        <button type="button" data-fbn="view" class="at">View</button>
        <button type="button" data-fbn="dismiss">Dismiss</button>
      </div>
    `;
    noticeEl.hidden = false;
  }

  async function loadMine() {
    const ids = readMineIds();
    const patch = typeof window !== 'undefined' ? window.patch : null;
    if (!patch?.rooms || !atHome()) return;
    let signedIn = false;
    try {
      const p = await patch.getPlayer?.();
      signedIn = Boolean(p?.handle || p?.id);
    } catch { /* guest */ }
    if (!ids.length && !signedIn) {
      mine.loaded = true;
      mine.items = [];
      recomputeUnread();
      return;
    }
    mine.loading = true;
    mine.err = '';
    if (!el.hidden && tab === 'mine') renderMine();
    const res = await fetchMineFromPatch(ids);
    mine.loading = false;
    mine.loaded = true;
    if (res.ok) {
      mine.items = res.items;
      if (!el.hidden && tab === 'mine') markMineSeen();
      else recomputeUnread();
    } else if (!el.hidden && tab === 'mine') {
      mine.err = 'Could not load your reports right now.';
    }
    if (!el.hidden) sync();
  }

  function checkUpdates(force = false) {
    if (checkingUpdates && !force) return checkingUpdates;
    checkingUpdates = loadMine().finally(() => { checkingUpdates = null; });
    return checkingUpdates;
  }

  const snap = () => {
    if (cachedGpu === null) cachedGpu = gpuName(renderer);
    const c = context() ?? {};
    return {
      v: VERSION,
      mode: String(c.mode ?? 'sandbox').slice(0, 40),
      quality: String(c.quality ?? '').slice(0, 24),
      fps: Number.isFinite(c.fps) ? Math.round(c.fps) : 0,
      screen: `${innerWidth}x${innerHeight}@${+(devicePixelRatio || 1).toFixed(2)}`,
      gpu: cachedGpu,
      bosses: String(c.bosses ?? '').slice(0, 64),
      audio: String(c.audio ?? '').slice(0, 48),
      errors: errLog.join(' | ').slice(0, 240),
    };
  };

  const summaryLine = (m) => {
    const bits = [`v${m.v}`, m.mode, m.quality, m.fps ? `${m.fps} fps` : '', m.bosses ? `active: ${m.bosses}` : '', errLog.length ? `${errLog.length} error${errLog.length > 1 ? 's' : ''}` : '0 errors'].filter(Boolean);
    return bits.join(' \u00b7 ');
  };

  const copyBlock = (text, m) => {
    const lines = [
      `Small Magic: Eclipse (${tab === 'idea' ? 'Feature idea' : 'Bug report'})`,
      `Version: v${m.v} | Mode: ${m.mode} | Quality: ${m.quality} | FPS: ${m.fps} | Screen: ${m.screen}`,
      m.gpu ? `GPU: ${m.gpu}` : '',
      m.bosses ? `Active bosses: ${m.bosses}` : '',
      m.audio ? `Audio: ${m.audio}` : '',
      m.errors ? `Errors: ${m.errors}` : 'Errors: none',
      text ? `\n${text}` : '',
    ].filter(Boolean);
    return lines.join('\n');
  };

  el.innerHTML = `
    <div class="fb-wrap">
      <h2>Feedback</h2>
      <p class="fb-lead">Report a bug or suggest a spell, boss or change. Every note goes straight to the developer.</p>
      <div class="fb-tabs" role="tablist">
        <button type="button" data-tab="bug" class="at">Bug report</button>
        <button type="button" data-tab="idea">Feature idea</button>
        <button type="button" data-tab="mine" class="fb-mine-tab" hidden>Your notes</button>
        <button type="button" data-tab="inbox" class="fb-owner-tab" hidden>Inbox</button>
      </div>
      <div class="fb-compose">
        <textarea class="fb-text" maxlength="${MAX_TEXT}" rows="5" spellcheck="true" aria-label="Your feedback"></textarea>
        <div class="fb-meta">
          <label class="fb-chk"><input type="checkbox" checked /><span>Include technical info</span></label>
          <span class="fb-count">0 / ${MAX_TEXT}</span>
        </div>
        <p class="fb-diag"></p>
        <p class="fb-status" aria-live="polite"></p>
        <div class="fb-row">
          <button type="button" data-fb="send" class="at">Send</button>
          <button type="button" data-fb="copy">Copy debug info</button>
          <button type="button" data-fb="back">Back</button>
        </div>
      </div>
      <div class="fb-mine" hidden>
        <div class="fb-list fb-mine-list"></div>
        <div class="fb-row fb-foot-row">
          <button type="button" data-fb="mine-refresh">Refresh</button>
          <button type="button" data-fb="back">Back</button>
        </div>
      </div>
      <div class="fb-inbox" hidden>
        <div class="fb-filters">
          <button type="button" data-flt="open" class="at">Open</button>
          <button type="button" data-flt="bug">Bugs</button>
          <button type="button" data-flt="idea">Ideas</button>
          <button type="button" data-flt="done">Done</button>
          <button type="button" data-flt="all">All</button>
          <button type="button" data-fb="refresh" class="fb-refresh">Refresh</button>
        </div>
        <div class="fb-list"></div>
        <div class="fb-row fb-foot-row">
          <button type="button" data-fb="newer" hidden>Newer</button>
          <button type="button" data-fb="older" hidden>Older</button>
          <button type="button" data-fb="back">Back</button>
        </div>
      </div>
    </div>
  `;

  const composeEl = el.querySelector('.fb-compose');
  const mineEl = el.querySelector('.fb-mine');
  const mineListEl = el.querySelector('.fb-mine-list');
  const mineTab = el.querySelector('.fb-mine-tab');
  const inboxEl = el.querySelector('.fb-inbox');
  const leadEl = el.querySelector('.fb-lead');
  const ta = el.querySelector('.fb-text');
  const chk = el.querySelector('.fb-chk input');
  const countEl = el.querySelector('.fb-count');
  const diagEl = el.querySelector('.fb-diag');
  const statusEl = el.querySelector('.fb-status');
  const sendBtn = el.querySelector('[data-fb="send"]');
  const copyBtn = el.querySelector('[data-fb="copy"]');
  const ownerTab = el.querySelector('.fb-owner-tab');
  const tabBtns = [...el.querySelectorAll('[data-tab]')];
  const fltBtns = [...el.querySelectorAll('[data-flt]')];
  const listEl = el.querySelector('.fb-list:not(.fb-mine-list)');
  const newerBtn = el.querySelector('[data-fb="newer"]');
  const olderBtn = el.querySelector('[data-fb="older"]');

  function renderMine() {
    if (mine.loading && !mine.items.length) {
      mineListEl.innerHTML = '<p class="fb-empty">Loading your reports\u2026</p>';
      return;
    }
    if (mine.err) {
      mineListEl.innerHTML = `<p class="fb-empty err">${escHtml(mine.err)}</p>`;
      return;
    }
    if (!mine.items.length) {
      mineListEl.innerHTML = '<p class="fb-empty">Reports you send will show up here along with any replies.</p>';
      return;
    }
    mineListEl.innerHTML = mine.items.map((it) => {
      const kindLbl = it.kind === 'idea' ? 'Idea' : 'Bug';
      const stateLbl = it.done ? (it.doneVer ? `Resolved in v${it.doneVer}` : 'Resolved') : 'Open';
      const replyMeta = [it.replyVer ? `v${it.replyVer}` : '', it.replyAt ? ago(it.replyAt) : ''].filter(Boolean).join(' \u00b7 ');
      return `
        <article class="fb-item${it.done ? ' resolved' : ''}" data-id="${it.id}">
          <div class="fb-ih">
            <span class="fb-tag ${it.kind === 'idea' ? 'idea' : 'bug'}">${kindLbl}</span>
            <b>#${it.id}</b>
            <span class="fb-when">${escHtml(ago(it.at))}</span>
            <span class="fb-state${it.done ? ' ok' : ''}">${escHtml(stateLbl)}</span>
          </div>
          <p class="fb-body">${escHtml(it.text)}</p>
          ${it.reply ? `<div class="fb-reply-note"><div class="fb-rn-h">Developer reply${replyMeta ? ` \u00b7 ${escHtml(replyMeta)}` : ''}</div><p>${escHtml(it.reply)}</p></div>` : ''}
        </article>
      `;
    }).join('');
  }

  function renderInbox() {
    for (const b of fltBtns) b.classList.toggle('at', b.dataset.flt === inbox.filter);
    newerBtn.hidden = inbox.offset <= 0;
    olderBtn.hidden = !inbox.hasMore;
    if (inbox.loading && !inbox.items.length) {
      listEl.innerHTML = '<p class="fb-empty">Loading reports\u2026</p>';
      return;
    }
    if (inbox.err) {
      listEl.innerHTML = `<p class="fb-empty err">${escHtml(inbox.err)}</p>`;
      return;
    }
    if (!inbox.items.length) {
      listEl.innerHTML = `<p class="fb-empty">No ${inbox.filter === 'all' ? '' : `${inbox.filter} `}reports yet.</p>`;
      return;
    }
    listEl.innerHTML = inbox.items.map((it) => {
      const who = it.handle ? `${it.player} (@${it.handle})` : (it.player ?? 'Guest');
      const kindLbl = it.kind === 'idea' ? 'Idea' : 'Bug';
      const m = it.meta ?? {};
      const diag = [m.v ? `v${m.v}` : '', m.mode, m.quality, m.fps ? `${m.fps} fps` : '', m.bosses ? `bosses: ${m.bosses}` : '', m.audio ? `audio: ${m.audio}` : '', m.gpu, m.screen].filter(Boolean).join(' \u00b7 ');
      const confirming = inbox.confirmDel === it.id;
      const replying = inbox.replyId === it.id;
      const replyMeta = [it.replyVer ? `v${it.replyVer}` : '', it.replyAt ? ago(it.replyAt) : ''].filter(Boolean).join(' \u00b7 ');
      return `
        <article class="fb-item${it.done ? ' done' : ''}" data-id="${it.id}">
          <div class="fb-ih">
            <span class="fb-tag ${it.kind === 'idea' ? 'idea' : 'bug'}">${kindLbl}</span>
            <b>#${it.id}</b>
            <span class="fb-who">${escHtml(who)}</span>
            <span class="fb-when">${escHtml(ago(it.at))}</span>
            <span class="fb-act">
              <button type="button" data-reply-open="${it.id}">${it.reply ? 'Edit note' : 'Reply'}</button>
              <button type="button" data-mark="${it.id}" data-done="${it.done ? '0' : '1'}">${it.done ? 'Reopen' : 'Mark done'}</button>
              <button type="button" data-del="${it.id}" class="${confirming ? 'warn' : ''}">${confirming ? 'Confirm?' : 'Delete'}</button>
            </span>
          </div>
          <p class="fb-body">${escHtml(it.text)}</p>
          ${it.reply && !replying ? `<div class="fb-reply-note"><div class="fb-rn-h">Note sent${replyMeta ? ` \u00b7 ${escHtml(replyMeta)}` : ''}</div><p>${escHtml(it.reply)}</p></div>` : ''}
          ${replying ? `
            <div class="fb-reply-box" data-reply-for="${it.id}">
              <input type="text" class="fb-reply-in" maxlength="${MAX_REPLY}" placeholder="Short note to the player (e.g. Fixed in v${VERSION}!)" value="${escHtml(inbox.replyDraft)}" />
              <div class="fb-reply-acts">
                <button type="button" data-reply-send="done" class="at" ${inbox.replyBusy ? 'disabled' : ''}>${inbox.replyBusy ? 'Saving\u2026' : 'Reply & Done'}</button>
                <button type="button" data-reply-send="note" ${inbox.replyBusy ? 'disabled' : ''}>Send note</button>
                <button type="button" data-reply-cancel="1" ${inbox.replyBusy ? 'disabled' : ''}>Cancel</button>
              </div>
            </div>
          ` : ''}
          ${diag ? `<p class="fb-idiag">${escHtml(diag)}</p>` : ''}
          ${m.errors ? `<p class="fb-ierr">Errors: ${escHtml(m.errors)}</p>` : ''}
        </article>
      `;
    }).join('');
    if (inbox.replyId != null) {
      const inp = listEl.querySelector('.fb-reply-in');
      if (inp && document.activeElement !== inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  }

  async function loadInbox(resetOffset = false) {
    if (!isOwner) return;
    if (resetOffset) inbox.offset = 0;
    inbox.loading = true;
    inbox.err = '';
    inbox.confirmDel = null;
    renderInbox();
    const res = await inboxCall({ k: 'feedback_list', filter: inbox.filter, offset: inbox.offset, limit: PAGE_SIZE });
    inbox.loading = false;
    if (res.ok && res.msg?.k === 'feedback_items') {
      inbox.items = res.msg.items ?? [];
      inbox.total = res.msg.total ?? 0;
      inbox.openCount = res.msg.openCount ?? 0;
      inbox.matched = res.msg.matched ?? 0;
      inbox.hasMore = Boolean(res.msg.hasMore);
    } else {
      inbox.err = res.msg?.why === 'denied' ? 'Owner sign-in required.' : 'Could not load reports right now.';
    }
    sync();
  }

  const sync = () => {
    const showMineTab = mine.items.length > 0 || readMineIds().length > 0 || tab === 'mine';
    mineTab.hidden = !showMineTab;
    mineTab.textContent = mine.unread > 0 ? `Your notes (${mine.unread})` : 'Your notes';
    ownerTab.hidden = !isOwner;
    ownerTab.textContent = inbox.openCount != null ? `Inbox (${inbox.openCount})` : 'Inbox';
    for (const b of tabBtns) b.classList.toggle('at', b.dataset.tab === tab);
    const inInbox = tab === 'inbox' && isOwner;
    const inMine = tab === 'mine';
    composeEl.hidden = inInbox || inMine;
    mineEl.hidden = !inMine;
    inboxEl.hidden = !inInbox;
    leadEl.textContent = inInbox
      ? 'Private developer inbox. Only visible when signed in as @oddava.'
      : inMine
        ? 'Your submitted reports and any updates from the developer.'
        : 'Report a bug or suggest a spell, boss or change. Every note goes straight to the developer.';
    if (inInbox) {
      renderInbox();
      return;
    }
    if (inMine) {
      renderMine();
      return;
    }
    ta.placeholder = tab === 'bug'
      ? 'What happened, and how can it be reproduced? (e.g. which boss or spell)'
      : 'What spell, boss, balance tweak or feature would you like to see?';
    countEl.textContent = `${ta.value.length} / ${MAX_TEXT}`;
    const m = snap();
    diagEl.textContent = includeMeta ? summaryLine(m) : 'Technical info will not be attached.';
    diagEl.classList.toggle('off', !includeMeta);
    statusEl.textContent = status;
    statusEl.dataset.tone = statusTone;
    sendBtn.disabled = sending;
    sendBtn.textContent = sending ? 'Sending\u2026' : 'Send';
  };

  noticeEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-fbn]');
    if (!b) return;
    if (b.dataset.fbn === 'dismiss') {
      hear('back');
      mine.dismissed = true;
      markMineSeen();
      return;
    }
    if (b.dataset.fbn === 'view') {
      hear('choose');
      tab = 'mine';
      noticeEl.hidden = true;
      open?.();
    }
  });

  el.addEventListener('input', (e) => {
    if (e.target.classList?.contains('fb-reply-in')) {
      inbox.replyDraft = e.target.value;
    }
  });

  ta.addEventListener('input', () => {
    if (statusTone === 'err') { status = ''; statusTone = ''; }
    sync();
  });
  chk.addEventListener('change', () => { includeMeta = chk.checked; sync(); });

  el.addEventListener('click', async (e) => {
    const tabBtn = e.target.closest?.('[data-tab]');
    if (tabBtn && !tabBtn.hidden) {
      const next = tabBtn.dataset.tab;
      if (next === 'inbox' && !isOwner) return;
      tab = next;
      hear('move');
      sync();
      if (tab === 'inbox') loadInbox(true);
      else if (tab === 'mine') { markMineSeen(); loadMine(); }
      else ta.focus();
      return;
    }
    const flt = e.target.closest?.('[data-flt]');
    if (flt) {
      inbox.filter = flt.dataset.flt;
      inbox.replyId = null;
      hear('move');
      loadInbox(true);
      return;
    }
    const replyOpen = e.target.closest?.('[data-reply-open]');
    if (replyOpen) {
      const id = Number(replyOpen.dataset.replyOpen);
      const cur = inbox.items.find((x) => x.id === id);
      inbox.replyId = inbox.replyId === id ? null : id;
      inbox.replyDraft = cur?.reply ?? '';
      inbox.confirmDel = null;
      hear('move');
      renderInbox();
      return;
    }
    if (e.target.closest?.('[data-reply-cancel]')) {
      inbox.replyId = null;
      inbox.replyDraft = '';
      hear('back');
      renderInbox();
      return;
    }
    const replySend = e.target.closest?.('[data-reply-send]');
    if (replySend && !inbox.replyBusy) {
      const box = replySend.closest('[data-reply-for]');
      const id = Number(box?.dataset.replyFor);
      const inp = box?.querySelector('.fb-reply-in');
      const reply = (inp?.value ?? inbox.replyDraft ?? '').trim().slice(0, MAX_REPLY);
      const markDone = replySend.dataset.replySend === 'done';
      inbox.replyBusy = true;
      renderInbox();
      hear('choose');
      const res = await inboxCall({ k: 'feedback_reply', id, reply, markDone, ver: VERSION });
      inbox.replyBusy = false;
      if (res.ok && res.msg?.k === 'feedback_replied') {
        inbox.openCount = res.msg.openCount;
        inbox.replyId = null;
        inbox.replyDraft = '';
        loadInbox(false);
      } else {
        renderInbox();
      }
      return;
    }
    const markBtn = e.target.closest?.('[data-mark]');
    if (markBtn) {
      const id = Number(markBtn.dataset.mark);
      const done = markBtn.dataset.done === '1';
      hear('choose');
      const res = await inboxCall({ k: 'feedback_mark', id, done, ver: VERSION });
      if (res.ok && res.msg?.k === 'feedback_marked') {
        inbox.openCount = res.msg.openCount;
        loadInbox(false);
      }
      return;
    }
    const delBtn = e.target.closest?.('[data-del]');
    if (delBtn) {
      const id = Number(delBtn.dataset.del);
      if (inbox.confirmDel !== id) {
        inbox.confirmDel = id;
        hear('move');
        renderInbox();
        return;
      }
      inbox.confirmDel = null;
      hear('choose');
      const res = await inboxCall({ k: 'feedback_delete', id });
      if (res.ok && res.msg?.k === 'feedback_deleted') {
        inbox.openCount = res.msg.openCount;
        loadInbox(false);
      }
      return;
    }
    const btn = e.target.closest?.('[data-fb]');
    if (!btn || btn.disabled) return;
    const act = btn.dataset.fb;
    if (act === 'back') { hear('back'); back?.(); return; }
    if (act === 'refresh') { hear('choose'); loadInbox(false); return; }
    if (act === 'mine-refresh') { hear('choose'); loadMine(); return; }
    if (act === 'newer') { hear('move'); inbox.offset = Math.max(0, inbox.offset - PAGE_SIZE); loadInbox(false); return; }
    if (act === 'older') { hear('move'); inbox.offset += PAGE_SIZE; loadInbox(false); return; }
    if (act === 'copy') {
      hear('choose');
      const m = snap();
      const body = copyBlock(ta.value.trim(), m);
      try {
        await navigator.clipboard.writeText(body);
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = 'Copy debug info'; }, 2000);
      } catch {
        status = 'Could not access clipboard here.';
        statusTone = 'err';
        sync();
      }
      return;
    }
    if (act === 'send') {
      const text = ta.value.trim();
      if (text.length < 3) {
        status = 'Write a few words before sending.';
        statusTone = 'err';
        sync();
        ta.focus();
        return;
      }
      const wait = COOLDOWN_MS - (Date.now() - lastSentAt);
      if (wait > 0) {
        status = `Wait ${Math.ceil(wait / 1000)} s before sending another note.`;
        statusTone = 'err';
        sync();
        return;
      }
      hear('choose');
      sending = true;
      status = '';
      statusTone = '';
      sync();
      const meta = includeMeta ? snap() : { v: VERSION };
      const res = await sendToPatch({ kind: tab === 'idea' ? 'idea' : 'bug', text, meta });
      sending = false;
      if (res.ok) {
        lastSentAt = Date.now();
        ta.value = '';
        rememberMineId(res.id);
        if (inbox.openCount != null) inbox.openCount++;
        status = `Sent (#${res.id}). Thank you!`;
        statusTone = 'ok';
      } else if (res.why === 'offline') {
        status = 'Direct sending works on Patch. Use Copy debug info to share it.';
        statusTone = 'err';
      } else if (res.why === 'rate') {
        status = 'Too many notes sent in a row. Try again in a moment.';
        statusTone = 'err';
      } else {
        status = 'Could not send right now. Try again, or use Copy debug info.';
        statusTone = 'err';
      }
      sync();
    }
  });

  const own = {
    top: false, only: 'back',
    show() {
      if (!el.parentNode) root.appendChild(el);
      el.hidden = false;
      noticeEl.hidden = true;
      status = '';
      statusTone = '';
      sync();
      checkOwner().then(() => { if (tab === 'inbox' && isOwner) loadInbox(false); });
      if (tab === 'mine') { markMineSeen(); loadMine(); }
      else if (tab !== 'inbox') {
        if (!mine.loaded) loadMine();
        requestAnimationFrame(() => ta.focus());
      }
    },
    hide() {
      el.hidden = true;
      ta.blur();
      closeInboxRoom();
      recomputeUnread();
    },
    key(e) {
      if (document.activeElement?.classList?.contains('fb-reply-in')) {
        if (e.code === 'Escape' && !e.repeat) {
          inbox.replyId = null; inbox.replyDraft = ''; hear('back'); renderInbox();
          return true;
        }
        if (e.code === 'Enter' && !e.repeat) {
          const mode = (e.ctrlKey || e.metaKey) ? 'done' : 'note';
          el.querySelector(`[data-reply-send="${mode}"]`)?.click();
          return true;
        }
        return false;
      }
      if (e.code === 'Escape') {
        if (!e.repeat) { hear('back'); back?.(); }
        return true;
      }
      if (document.activeElement === ta) {
        if ((e.ctrlKey || e.metaKey) && e.code === 'Enter' && !e.repeat) {
          sendBtn.click();
          return true;
        }
        return false;
      }
      if (e.code === 'Backspace' && !e.repeat) { hear('back'); back?.(); return true; }
      return false;
    },
  };

  // (the game leaves the keys alone while something is typed in, so Esc and Ctrl+Enter are heard here; kept from the menu, which would go back twice)
  el.addEventListener('keydown', (e) => {
    if (e.isComposing || !e.target.matches?.('input, textarea')) return;
    if (own.key(e)) { e.preventDefault(); e.stopPropagation(); }
  });

  return {
    pages: { feedback: () => ({ own }) },
    get unread() { return mine.unread; },
    checkUpdates,
    recordError,
    snap,
  };
}
