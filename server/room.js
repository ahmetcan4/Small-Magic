// Patch game server (overhear-only): captures in-game player feedback (bug reports & feature ideas) from
// ephemeral 1-player rooms into private shared data (`feedback`), without touching Duel rooms (`max: 2`).
// Also serves a private owner-only Inbox (`player.handle === 'oddava'`) for reading and triaging reports in-game.
// CLI reader: `npm run feedback` (`pch game data shared oddava/small-magic feedback`).

const OWNER = 'oddava';
const MAX_ITEMS = 200;
const MAX_TEXT = 600;
const MAX_REPLY = 240;
const MAX_PER_ROOM = 3;
const MAX_PAGE = 12; // keeps every paginated response well under Patch's 16 KB message cap
const MAX_MINE_IDS = 30;
const MAX_MINE_OUT = 20;
const META_KEYS = ['v', 'mode', 'quality', 'gpu', 'fps', 'screen', 'bosses', 'audio', 'errors'];

const isOwner = (player) => typeof player?.handle === 'string' && player.handle.toLowerCase() === OWNER;

function cleanMeta(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  for (const k of META_KEYS) {
    const v = raw[k];
    if (typeof v === 'string') {
      const t = v.trim().slice(0, k === 'errors' ? 240 : 80);
      if (t) out[k] = t;
    } else if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.round(v * 10) / 10;
    else if (typeof v === 'boolean') out[k] = v;
  }
  return Object.keys(out).length ? out : null;
}

function cleanVer(raw) {
  return typeof raw === 'string' ? raw.trim().replace(/^v/i, '').slice(0, 24) : '';
}

function playerView(it) {
  return {
    id: it.id,
    at: it.at,
    kind: it.kind === 'idea' ? 'idea' : 'bug',
    text: it.text,
    done: Boolean(it.done),
    ...(it.doneAt ? { doneAt: it.doneAt } : {}),
    ...(it.doneVer ? { doneVer: it.doneVer } : {}),
    ...(it.reply ? { reply: it.reply } : {}),
    ...(it.replyAt ? { replyAt: it.replyAt } : {}),
    ...(it.replyVer ? { replyVer: it.replyVer } : {}),
  };
}

function matchesFilter(item, filter) {
  if (filter === 'bug') return !item.done && item.kind !== 'idea';
  if (filter === 'idea') return !item.done && item.kind === 'idea';
  if (filter === 'done') return Boolean(item.done);
  if (filter === 'all') return true;
  return !item.done; // default: 'open'
}

export default {
  async overhear(room, player, message) {
    if (room.max !== 1 || !message || typeof message.k !== 'string') return;

    // ---- Anyone: submit one bug report or feature idea ----
    if (message.k === 'feedback') {
      const sent = room.memory.sent ?? 0;
      if (sent >= MAX_PER_ROOM) {
        room.send({ k: 'feedback_err', why: 'rate' }, { to: player.id });
        return;
      }
      const kind = message.kind === 'idea' ? 'idea' : 'bug';
      const text = typeof message.text === 'string' ? message.text.trim().slice(0, MAX_TEXT) : '';
      if (text.length < 3) {
        room.send({ k: 'feedback_err', why: 'short' }, { to: player.id });
        return;
      }
      const meta = cleanMeta(message.meta);
      room.memory.sent = sent + 1;
      let id = 0;
      try {
        await room.shared.update('feedback', (cur) => {
          const prev = cur && Array.isArray(cur.items) ? cur : { v: 1, total: 0, items: [] };
          const nextTotal = (Number(prev.total) || prev.items.length) + 1;
          id = nextTotal;
          const entry = {
            id,
            at: room.now(),
            player: typeof player.name === 'string' ? player.name.slice(0, 48) : 'Guest',
            handle: typeof player.handle === 'string' ? player.handle.slice(0, 48) : null,
            ...(typeof player.id === 'string' && player.id ? { pid: player.id.slice(0, 64) } : {}),
            kind,
            done: false,
            text,
            ...(meta ? { meta } : {}),
          };
          const items = prev.items.length >= MAX_ITEMS ? [...prev.items.slice(-(MAX_ITEMS - 1)), entry] : [...prev.items, entry];
          return { v: 1, total: nextTotal, items };
        });
        room.send({ k: 'feedback_ok', id }, { to: player.id });
      } catch (e) {
        console.error('feedback save failed:', e?.message ?? e);
        room.send({ k: 'feedback_err', why: 'save' }, { to: player.id });
      }
      return;
    }

    // ---- Any player: check status & developer replies on their own submitted reports ----
    if (message.k === 'feedback_mine') {
      const req = message.req ?? 0;
      const ids = new Set(
        Array.isArray(message.ids)
          ? message.ids.slice(0, MAX_MINE_IDS).map(Number).filter((n) => Number.isInteger(n) && n > 0)
          : [],
      );
      const myHandle = typeof player?.handle === 'string' && player.handle ? player.handle.toLowerCase() : null;
      const myPid = typeof player?.id === 'string' && player.id ? player.id : null;
      if (!ids.size && !myHandle && !myPid) {
        room.send({ k: 'feedback_mine_items', req, items: [] }, { to: player.id });
        return;
      }
      try {
        const cur = await room.shared.get('feedback');
        const all = Array.isArray(cur?.items) ? cur.items : [];
        const matched = [];
        for (let i = all.length - 1; i >= 0 && matched.length < MAX_MINE_OUT; i--) {
          const it = all[i];
          const itemHandle = typeof it.handle === 'string' && it.handle ? it.handle.toLowerCase() : null;
          const byHandle = Boolean(myHandle && itemHandle && itemHandle === myHandle);
          const byPid = Boolean(myPid && it.pid && it.pid === myPid);
          const byLocalId = ids.has(it.id) && (!itemHandle || itemHandle === myHandle);
          if (byHandle || byPid || byLocalId) matched.push(playerView(it));
        }
        room.send({ k: 'feedback_mine_items', req, items: matched }, { to: player.id });
      } catch (e) {
        console.error('feedback mine failed:', e?.message ?? e);
        room.send({ k: 'feedback_err', req, why: 'read' }, { to: player.id });
      }
      return;
    }

    // ---- Owner-only Inbox actions (strictly checked against player.handle on Patch's server) ----
    if (message.k === 'feedback_list' || message.k === 'feedback_mark' || message.k === 'feedback_reply' || message.k === 'feedback_delete') {
      if (!isOwner(player)) {
        room.send({ k: 'feedback_err', req: message.req ?? 0, why: 'denied' }, { to: player.id });
        return;
      }
      if (message.k === 'feedback_list') {
        try {
          const cur = await room.shared.get('feedback');
          const all = Array.isArray(cur?.items) ? cur.items : [];
          const filter = ['open', 'bug', 'idea', 'done', 'all'].includes(message.filter) ? message.filter : 'open';
          const offset = Math.max(0, Math.floor(Number(message.offset) || 0));
          const limit = Math.max(1, Math.min(MAX_PAGE, Math.floor(Number(message.limit) || MAX_PAGE)));
          const openCount = all.reduce((n, it) => n + (it.done ? 0 : 1), 0);
          const filtered = all.filter((it) => matchesFilter(it, filter)).reverse();
          const slice = filtered.slice(offset, offset + limit);
          room.send({
            k: 'feedback_items',
            req: message.req ?? 0,
            filter,
            offset,
            limit,
            total: all.length,
            openCount,
            matched: filtered.length,
            hasMore: offset + slice.length < filtered.length,
            items: slice,
          }, { to: player.id });
        } catch (e) {
          console.error('feedback list failed:', e?.message ?? e);
          room.send({ k: 'feedback_err', req: message.req ?? 0, why: 'read' }, { to: player.id });
        }
        return;
      }
      if (message.k === 'feedback_mark') {
        const targetId = Number(message.id);
        const done = Boolean(message.done);
        const hasReply = typeof message.reply === 'string';
        const reply = hasReply ? message.reply.trim().slice(0, MAX_REPLY) : null;
        const ver = cleanVer(message.ver);
        if (!Number.isFinite(targetId)) return;
        try {
          let openCount = 0;
          const now = room.now();
          await room.shared.update('feedback', (cur) => {
            if (!cur || !Array.isArray(cur.items)) return undefined;
            const items = cur.items.map((it) => {
              if (it.id !== targetId) return it;
              const next = { ...it, done };
              if (done) {
                next.doneAt = now;
                if (ver) next.doneVer = ver;
              } else {
                delete next.doneAt;
                delete next.doneVer;
              }
              if (hasReply) {
                if (reply) {
                  next.reply = reply;
                  next.replyAt = now;
                  if (ver) next.replyVer = ver;
                } else {
                  delete next.reply;
                  delete next.replyAt;
                  delete next.replyVer;
                }
              }
              return next;
            });
            openCount = items.reduce((n, it) => n + (it.done ? 0 : 1), 0);
            return { ...cur, items };
          });
          room.send({ k: 'feedback_marked', req: message.req ?? 0, id: targetId, done, openCount }, { to: player.id });
        } catch (e) {
          console.error('feedback mark failed:', e?.message ?? e);
          room.send({ k: 'feedback_err', req: message.req ?? 0, why: 'save' }, { to: player.id });
        }
        return;
      }
      if (message.k === 'feedback_reply') {
        const targetId = Number(message.id);
        const reply = typeof message.reply === 'string' ? message.reply.trim().slice(0, MAX_REPLY) : '';
        const markDone = message.markDone === true;
        const ver = cleanVer(message.ver);
        if (!Number.isFinite(targetId)) return;
        try {
          let openCount = 0;
          let updated = null;
          const now = room.now();
          await room.shared.update('feedback', (cur) => {
            if (!cur || !Array.isArray(cur.items)) return undefined;
            const items = cur.items.map((it) => {
              if (it.id !== targetId) return it;
              const next = { ...it };
              if (reply) {
                next.reply = reply;
                next.replyAt = now;
                if (ver) next.replyVer = ver;
              } else {
                delete next.reply;
                delete next.replyAt;
                delete next.replyVer;
              }
              if (markDone) {
                next.done = true;
                next.doneAt = now;
                if (ver) next.doneVer = ver;
              }
              updated = next;
              return next;
            });
            openCount = items.reduce((n, it) => n + (it.done ? 0 : 1), 0);
            return { ...cur, items };
          });
          room.send({ k: 'feedback_replied', req: message.req ?? 0, id: targetId, done: Boolean(updated?.done), reply: updated?.reply ?? '', openCount }, { to: player.id });
        } catch (e) {
          console.error('feedback reply failed:', e?.message ?? e);
          room.send({ k: 'feedback_err', req: message.req ?? 0, why: 'save' }, { to: player.id });
        }
        return;
      }
      if (message.k === 'feedback_delete') {
        const targetId = Number(message.id);
        if (!Number.isFinite(targetId)) return;
        try {
          let openCount = 0;
          await room.shared.update('feedback', (cur) => {
            if (!cur || !Array.isArray(cur.items)) return undefined;
            const items = cur.items.filter((it) => it.id !== targetId);
            openCount = items.reduce((n, it) => n + (it.done ? 0 : 1), 0);
            return { ...cur, items };
          });
          room.send({ k: 'feedback_deleted', req: message.req ?? 0, id: targetId, openCount }, { to: player.id });
        } catch (e) {
          console.error('feedback delete failed:', e?.message ?? e);
          room.send({ k: 'feedback_err', req: message.req ?? 0, why: 'save' }, { to: player.id });
        }
      }
    }
  },
};
