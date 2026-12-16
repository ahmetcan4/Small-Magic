// The shield's rules (src/shield.js) and how a blow meets it (entities.js `takes`), with nothing drawn: node tools/shield-test.mjs
import assert from 'node:assert/strict';
import { createShield, SHIELD as S } from '../src/shield.js';
import { createPlayer } from '../src/entities.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log(`ok   ${name}`); };
const run = (s, sec, down, hz = 60, can = true) => { for (let i = 0; i < Math.round(sec * hz); i++) s.update(1 / hz, down, can); };
const close = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} against ${b}`);

ok('held, it stands its time and comes down by itself, and a button still held does not raise it again', () => {
  for (const hz of [30, 60, 144, 240]) {
    const s = createShield(); let up = 0;
    for (let i = 0; i < 8 * hz; i++) { s.update(1 / hz, true); if (s.up) up += 1 / hz; }
    close(up, S.lasts, 2 / hz, `${hz} Hz`); assert.equal(s.tally.raised, 1);
  }
});
ok('it takes 40, then breaks, and the rest of that blow goes through', () => {
  const s = createShield(); run(s, 0.3, true);
  assert.equal(s.meet(25), 0); run(s, 0.4, true);
  assert.equal(s.meet(25), 10); assert.equal(s.up, false); close(s.wait, S.rest, 1e-9);
  assert.equal(s.meet(25), 25, 'down, it stops nothing');
});
ok('a flurry costs it one blow, not all of them', () => {
  const s = createShield(); run(s, 0.3, true);
  for (let i = 0; i < 6; i++) { assert.equal(s.meet(9), 0); run(s, 0.04, true); }
  close(s.k, 31 / 40, 1e-9);
});
ok('met just in time it costs nothing, and is ready again almost at once', () => {
  const s = createShield(); run(s, 0.1, true);
  assert.ok(s.sharp); assert.equal(s.meet(200), 0); assert.equal(s.k, 1);
  run(s, 0.5, true); s.update(1 / 60, false); close(s.wait, S.again, 1e-9);
});
ok('the less it was used, the sooner it is ready', () => {
  const tap = createShield(); run(tap, 0.1, true); tap.update(1 / 60, false);
  const long = createShield(); run(long, 1.8, true); long.update(1 / 60, false);
  assert.ok(tap.wait >= S.restLeast && tap.wait < 1.6, `tap ${tap.wait}`); assert.ok(long.wait > 3.4 && long.wait <= S.rest, `long ${long.wait}`);
});
ok('pressed a moment early it still comes up; pressed while something has them it does not, then or after', () => {
  const s = createShield(); run(s, 0.3, true); s.meet(99);
  run(s, S.rest - 0.15, false); run(s, 0.3, true); assert.ok(s.up, 'a press 0.15 s early');
  const held = createShield(); run(held, 0.1, true, 60, false); run(held, 0.5, true); assert.equal(held.up, false);
});
ok('a blow on the player: met whole, met in part, not met when it must be got out of, and no shield is as it was', () => {
  const walker = { feet: { x: 0, y: 0, z: 0, clone() { return { ...this }; } }, vel: { x: 0, y: 0, z: 0 }, grounded: true };
  const blow = (amount, o = {}) => ({ kind: 'blow', amount, push: 10, lift: 4, dir: { x: 1, y: 0, z: 0, clone() { return this; } }, from: { name: 'x' }, ...o });
  const fresh = (guarded) => { const p = createPlayer({ walker }); p.guarded = guarded; walker.vel.x = walker.vel.y = 0; return p; };
  let p = fresh(() => 0); assert.equal(p.takes(blow(30)), 'blocked'); assert.equal(p.life, 100); assert.equal(walker.vel.x, 0, 'nor thrown');
  p = fresh((h) => h.amount / 2); p.takes(blow(30)); assert.equal(p.life, 85); assert.equal(walker.vel.x, 5);
  p = fresh(() => 0); p.takes(blow(30, { peril: true })); assert.equal(p.life, 70);
  p = fresh(null); p.takes(blow(30)); assert.equal(p.life, 70); assert.equal(walker.vel.x, 10);
});
console.log(`${n} ok`);
