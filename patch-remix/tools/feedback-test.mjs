// Unit tests for server/room.js feedback submit, owner replies/marking, and player notification lookup.
import assert from 'node:assert/strict';
import roomHandler from '../server/room.js';

function makeRoom(initial = null) {
  let store = initial ? structuredClone(initial) : null;
  let now = 1_700_000_000_000;
  const sent = [];
  const room = {
    max: 1,
    memory: {},
    now: () => (now += 1000),
    shared: {
      async get(k) { return k === 'feedback' ? structuredClone(store) : null; },
      async update(k, fn) {
        assert.equal(k, 'feedback');
        const next = fn(structuredClone(store));
        if (next !== undefined) store = structuredClone(next);
        return store;
      },
    },
    send(msg, opts) { sent.push({ msg, to: opts?.to }); },
  };
  const last = () => sent[sent.length - 1]?.msg;
  const raw = () => store;
  return { room, sent, last, raw };
}

const owner = { id: 'p-owner', name: 'Oddava', handle: 'oddava' };
const alice = { id: 'p-alice', name: 'Alice', handle: 'alice' };
const guest1 = { id: 'p-g1', name: 'Guest 1111', handle: null };
const guest2 = { id: 'p-g2', name: 'Guest 2222', handle: null };

// 1. Submit strips empty meta strings and stores pid + handle
const { room, last, raw } = makeRoom();
await roomHandler.overhear(room, alice, { k: 'feedback', kind: 'bug', text: 'I keep dashing up in boss fight', meta: { v: '2.24.2', mode: 'boss:hyperion:easy', bosses: '', errors: '' } });
assert.deepEqual(last(), { k: 'feedback_ok', id: 1 });
assert.equal(raw().items[0].pid, 'p-alice');
assert.equal(raw().items[0].handle, 'alice');
assert.deepEqual(raw().items[0].meta, { v: '2.24.2', mode: 'boss:hyperion:easy' });

room.memory = {};
await roomHandler.overhear(room, guest1, { k: 'feedback', kind: 'idea', text: 'Add a cool lightning staff', meta: { v: '2.25.0' } });
assert.deepEqual(last(), { k: 'feedback_ok', id: 2 });
console.log('ok   submit stores pid/handle and prunes empty meta strings');

// 2. Non-owner cannot reply, mark, list or delete
await roomHandler.overhear(room, alice, { k: 'feedback_reply', req: 10, id: 1, reply: 'spoof', markDone: true });
assert.deepEqual(last(), { k: 'feedback_err', req: 10, why: 'denied' });
await roomHandler.overhear(room, guest1, { k: 'feedback_mark', req: 11, id: 2, done: true });
assert.deepEqual(last(), { k: 'feedback_err', req: 11, why: 'denied' });
console.log('ok   non-owner reply and mark requests are denied');

// 3. Owner reply + markDone stamps reply, replyAt, replyVer, done, doneAt, doneVer
await roomHandler.overhear(room, owner, { k: 'feedback_reply', req: 20, id: 1, reply: 'Fixed in v2.25.0! Thanks for reporting.', markDone: true, ver: 'v2.25.0' });
assert.deepEqual(last(), { k: 'feedback_replied', req: 20, id: 1, done: true, reply: 'Fixed in v2.25.0! Thanks for reporting.', openCount: 1 });
const item1 = raw().items.find((x) => x.id === 1);
assert.equal(item1.done, true);
assert.equal(item1.doneVer, '2.25.0');
assert.equal(item1.replyVer, '2.25.0');
assert.ok(item1.replyAt > 0 && item1.doneAt > 0);
console.log('ok   owner reply + markDone persists reply and version stamps');

// 4. Owner can send a note without closing the report
await roomHandler.overhear(room, owner, { k: 'feedback_reply', req: 21, id: 2, reply: 'Love this idea, putting it on the list.', markDone: false, ver: '2.25.0' });
assert.deepEqual(last(), { k: 'feedback_replied', req: 21, id: 2, done: false, reply: 'Love this idea, putting it on the list.', openCount: 1 });
console.log('ok   owner can reply without closing');

// 5. Player lookup matches by handle (even on a new device with empty ids), strips meta/pid, and isolates players
await roomHandler.overhear(room, { id: 'p-alice-phone', name: 'Alice', handle: 'ALICE' }, { k: 'feedback_mine', req: 30, ids: [] });
const aliceMine = last();
assert.equal(aliceMine.k, 'feedback_mine_items');
assert.equal(aliceMine.items.length, 1);
assert.equal(aliceMine.items[0].id, 1);
assert.equal(aliceMine.items[0].reply, 'Fixed in v2.25.0! Thanks for reporting.');
assert.equal(aliceMine.items[0].meta, undefined);
assert.equal(aliceMine.items[0].pid, undefined);

// Guest matches by localStorage id, and cannot peek at a signed-in user's report (#1) even if passing id 1
await roomHandler.overhear(room, guest2, { k: 'feedback_mine', req: 31, ids: [1, 2] });
const guestMine = last();
assert.deepEqual(guestMine.items.map((x) => x.id), [2]);
console.log('ok   feedback_mine matches by handle/pid/guest-id without leaking signed-in reports or meta');

console.log('all pass');
