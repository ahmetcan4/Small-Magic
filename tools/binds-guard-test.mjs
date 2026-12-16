// Unit tests for custom keybinds (src/binds.js) and panic-dodge / exposed guard tuning (src/guard.js).
//   node tools/binds-guard-test.mjs
import assert from 'node:assert/strict';
import { createBinds, FORBIDDEN_CODES } from '../src/binds.js';
import { createGuard, GUARD } from '../src/guard.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`ok   ${name}`); };

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test('binds: defaults, ShiftRight alias, Arrow movement fallback, and spell slots', () => {
  const b = createBinds({ storage: memStorage() });
  assert.equal(b.preset, 'wasd');
  assert.equal(b.moveLabel(), 'W A S D');
  assert.ok(b.matches('forward', 'KeyW'));
  assert.ok(b.matches('forward', 'ArrowUp'));
  assert.ok(b.matches('dash', 'ShiftLeft'));
  assert.ok(b.matches('dash', 'ShiftRight'));
  assert.equal(b.slotIndex('Digit1'), 0);
  assert.equal(b.slotIndex('Digit9'), 8);
  assert.equal(b.slotsSummary(), '1–9');
});

test('binds: AZERTY preset keeps physical WASD positions with ZQSD labels', () => {
  const b = createBinds({ storage: memStorage() });
  b.usePreset('azerty');
  assert.equal(b.preset, 'azerty');
  assert.equal(b.moveLabel(), 'Z Q S D');
  assert.equal(b.code('forward'), 'KeyW');
  assert.equal(b.code('left'), 'KeyA');
  assert.equal(b.label('drop'), 'A');
  assert.equal(b.label('allyFollow'), 'W');
  assert.equal(b.code('mute'), 'Semicolon');
});

test('binds: rebinding swaps conflicts, rejects forbidden keys, and persists', () => {
  const st = memStorage();
  const b = createBinds({ storage: st });
  let changes = 0;
  const off = b.onChange(() => changes++);
  assert.equal(b.set('dash', 'Escape', 'Esc'), false);
  assert.ok(FORBIDDEN_CODES.has('F12'));
  assert.equal(b.set('dash', 'KeyE', 'E'), true);
  assert.equal(b.code('dash'), 'KeyE');
  assert.equal(b.code('allyAttack'), 'ShiftLeft', 'conflicting action swapped to old dash code');
  assert.equal(b.preset, 'custom');
  assert.equal(changes, 1);
  // Explicit ArrowUp bind stops ArrowUp from also moving forward
  assert.equal(b.set('slot9', 'ArrowUp', '↑'), true);
  assert.equal(b.matches('forward', 'ArrowUp'), false);
  assert.equal(b.slotIndex('ArrowUp'), 8);
  off();
  // Reload from storage preserves custom binds
  const b2 = createBinds({ storage: st });
  assert.equal(b2.code('dash'), 'KeyE');
  assert.equal(b2.code('allyAttack'), 'ShiftLeft');
  assert.equal(b2.code('slot9'), 'ArrowUp');
});

test('guard: timed normal & perfect dodges keep full windows and issue refund', () => {
  const g = createGuard();
  const w = g.dashed(null, { combat: true, empty: false });
  assert.equal(w, GUARD.DODGE);
  g.update(0.15);
  assert.equal(g.meet({ kind: 'parry' }), 'perfectDodge');
  assert.equal(g.takeRefund(), true);
  assert.equal(g.takeRefund(), false);
  assert.equal(g.panic, 0);
  assert.equal(g.exposed, 0);
});

test('guard: consecutive whiffed dashes shrink plain slip window and leave player exposed', () => {
  const g = createGuard();
  // 1st whiffed dash in combat (still has full slip window)
  assert.equal(g.dashed(null, { combat: true, empty: false }), GUARD.DODGE);
  g.update(0.6);
  assert.equal(g.exposed, 0);
  // 2nd whiffed dash within PANIC_WINDOW -> panic = 1, tighter slip window (0.24 s)
  const w2 = g.dashed(null, { combat: true, empty: true });
  assert.equal(g.panic, 1);
  assert.equal(w2, GUARD.PANIC_DODGE);
  // Blow at 0.30 s misses the shrunk 0.24 s slip window (would have slipped on a fresh dash!)
  g.update(0.30);
  assert.equal(g.meet({ kind: 'parry' }), null);
  assert.ok(g.exposed > 0, 'whiffed spam/empty dash leaves player exposed');
  assert.equal(g.consumeExposed(), true, 'exposed counter-hit triggers once');
  assert.equal(g.consumeExposed(), false);
});

test('guard: perfect dodge still works during panic streak and resets panic/exposed', () => {
  const g = createGuard();
  g.dashed(null, { combat: true, empty: false });
  g.update(0.5);
  g.dashed(null, { combat: true, empty: true });
  assert.equal(g.panic, 1);
  g.update(0.12); // crisp timing inside DODGE_PERFECT (0.22 s)
  assert.equal(g.meet({ kind: 'parry' }), 'perfectDodge');
  assert.equal(g.panic, 0);
  assert.equal(g.exposed, 0);
  assert.equal(g.takeRefund(), true);
});

test('guard: non-combat sandbox dashes never build panic or exposed', () => {
  const g = createGuard();
  g.dashed(null, { combat: false, empty: false });
  g.update(0.4);
  const w = g.dashed(null, { combat: false, empty: true });
  assert.equal(w, GUARD.DODGE);
  assert.equal(g.panic, 0);
  g.update(0.6);
  assert.equal(g.exposed, 0);
});

console.log(`${passed} ok`);
