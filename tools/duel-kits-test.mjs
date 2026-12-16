// Unit tests for balanced PvP Duel kits, socket generation, persistence, and damage/art sanity.
//   node tools/duel-kits-test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { DUEL_SLOTS, PVP_SPELLS, SLOT_OPTIONS, DUEL_PRESETS, PRESET_IDS, sanitizeKit, detectKitPreset, socketsFor, createKitStore } from '../src/duel-kits.js';
import { normalizeChatText, QUICK_CHAT } from '../src/duel-chat.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`ok   ${name}`); };

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test('all 4 customizable slots and all 11 real PvP spells have authentic painted medallions and balanced caps', () => {
  assert.equal(DUEL_SLOTS.length, 4);
  const allIds = Object.values(SLOT_OPTIONS).flat();
  assert.equal(allIds.length, 11);
  const forbiddenArt = new Set(['12', '13', '14', '15', 'doom']); // never reuse unrelated/ultimate medallions
  for (const id of allIds) {
    const sp = PVP_SPELLS[id];
    assert.ok(sp, `missing spell ${id}`);
    assert.ok(!forbiddenArt.has(sp.art), `${id} must not use mismatched medallion ${sp.art}`);
    const artPath = resolve('public/ui', `${sp.art}.webp`);
    assert.ok(existsSync(artPath), `missing medallion art ${artPath}`);
    if (typeof sp.damage === 'number') assert.ok(sp.damage > 0 && sp.damage <= 46, `${id} damage ${sp.damage} out of PvP balance cap`);
    assert.ok(sp.summary && sp.counter, `${id} needs summary and counterplay text`);
  }
});

test('all 4 archetype presets sanitize cleanly and round-trip detectKitPreset', () => {
  for (const id of PRESET_IDS) {
    const p = DUEL_PRESETS[id];
    assert.deepEqual(sanitizeKit(p.kit), p.kit);
    assert.equal(detectKitPreset(p.kit), id);
  }
  const bad = sanitizeKit({ primary: 'doom', defense: 'blink', heavy: 'cleave' });
  assert.equal(bad.primary, 'fire');
  assert.equal(bad.heavy, 'cleave');
  assert.equal('defense' in bad, false);
  assert.equal(detectKitPreset(bad), 'custom');
});

test('socketsFor builds 7 sockets for Classic (with Lightning) and 6 for non-Fire primaries with authentic Aegis Ward', () => {
  const classic = socketsFor(DUEL_PRESETS.classic.kit, { spark: { on: true } });
  assert.equal(classic.length, 7);
  assert.equal(classic[0].k, 'spark');
  assert.equal(classic[1].art, '1');
  assert.equal(classic[2].art, 'ward');
  const storm = socketsFor(DUEL_PRESETS.storm.kit, { spark: { on: true } });
  assert.equal(storm.length, 6);
  assert.equal(storm[0].art, 'constellation');
  assert.equal(storm[1].art, 'ward');
  assert.equal(storm[2].art, '3');
  assert.equal(storm[3].art, 'smite');
  assert.equal(storm[4].art, '6');
  assert.equal(storm[5].art, 'dash');
});

test('createKitStore persists kit and botMode and notifies listeners', () => {
  const st = memStorage();
  const store = createKitStore({ storage: st });
  let hits = 0;
  const off = store.onChange(() => hits++);
  assert.equal(store.preset, 'classic');
  store.usePreset('crimson');
  assert.equal(store.preset, 'crimson');
  store.setSlot('heavy', 'spear');
  assert.equal(store.preset, 'custom');
  assert.equal(store.kit.heavy, 'spear');
  store.setBotMode('mirror');
  assert.equal(hits, 3);
  off();

  const reloaded = createKitStore({ storage: st });
  assert.equal(reloaded.kit.primary, 'vermilion');
  assert.equal(reloaded.kit.heavy, 'spear');
  assert.equal(reloaded.botMode, 'mirror');
});

test('normalizeChatText expands quick commands, strips control chars, and caps length', () => {
  assert.equal(normalizeChatText('  /gg  '), QUICK_CHAT['/gg']);
  assert.equal(normalizeChatText('/WP'), QUICK_CHAT['/wp']);
  assert.equal(normalizeChatText('   '), null);
  assert.equal(normalizeChatText('nice\n\tshot!'), 'nice shot!');
  assert.equal(normalizeChatText('a'.repeat(200)).length, 120);
});

console.log(`${passed} ok`);
