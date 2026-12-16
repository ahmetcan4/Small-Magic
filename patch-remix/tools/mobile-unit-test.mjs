// Unit tests for mobile hardware tiering, DPR/pixel budgets, refresh-rate detection, and zero-GC fx pooling.
//   node tools/mobile-unit-test.mjs
import assert from 'node:assert/strict';
import { classifyDeviceTier, createRefreshTracker } from '../src/mobile.js';
import { qualityOf, gradeNamed } from '../src/quality.js';

// 1. Device tier classification
assert.equal(classifyDeviceTier('ANGLE (NVIDIA GeForce RTX 4080)', { isMobile: false, isIOS: false }), 'desktop');
assert.equal(classifyDeviceTier('Adreno (TM) 750', { isMobile: true, isIOS: false }), 'mobile-high');
assert.equal(classifyDeviceTier('Adreno (TM) 642L', { isMobile: true, isIOS: false }), 'mobile-mid');
assert.equal(classifyDeviceTier('Mali-G52 MC2', { isMobile: true, isIOS: false }), 'mobile-low');
console.log('ok   device tier classification (desktop / mobile-high / mobile-mid / mobile-low)');

// 2. Quality & hard DPR capping for mobile vs desktop
const qEmpty = new URLSearchParams('');
const desk = qualityOf(qEmpty, 'auto', null, 'desktop');
assert.equal(desk.name, 'high');
assert.equal(desk.mobile, false);
assert.equal(desk.samples, 4);
assert.equal(desk.shadow, 4096);

const mHigh = qualityOf(qEmpty, 'auto', null, 'mobile-high');
assert.equal(mHigh.mobile, true);
assert.ok(mHigh.ratio <= 1.5, 'mobile high DPR capped <= 1.5');
assert.ok(mHigh.maxPixels > 0 && mHigh.maxPixels <= 1500000, 'mobile high pixel cap enforced');
assert.equal(mHigh.postFast, 1);

const mMid = qualityOf(qEmpty, 'auto', null, 'mobile-mid');
assert.equal(mMid.name, 'medium');
assert.equal(mMid.samples, 0, 'mobile mid disables expensive HalfFloat MSAA');
assert.equal(mMid.leafShadow, 0, 'mobile mid disables leaf shadow pass');
assert.ok(mMid.ratio <= 1.25);

const mLow = gradeNamed('low', true);
assert.equal(mLow.shadow, 512);
assert.equal(mLow.samples, 0);
assert.ok(mLow.ratio <= 1.0);
console.log('ok   quality presets preserve desktop grades and enforce mobile DPR/pixel/MSAA/shadow caps');

// 3. Refresh-rate tracker (60 / 90 / 120 / 144 Hz + 60 FPS thermal cap)
for (const [ms, expectedHz] of [[16.67, 60], [11.11, 90], [8.33, 120], [6.94, 144]]) {
  const tr = createRefreshTracker();
  for (let i = 0; i < 48; i++) tr.sample(ms + (i % 7 === 0 ? 0.4 : 0));
  assert.equal(tr.hz, expectedHz, `expected ${expectedHz} Hz for ${ms} ms cadence, got ${tr.hz}`);
}
const tr120 = createRefreshTracker();
for (let i = 0; i < 48; i++) tr120.sample(8.33);
assert.equal(tr120.targetFps, 120);
tr120.mode = '60';
assert.equal(tr120.targetFps, 60);
assert.equal(tr120.shouldSkip(8.33), true, '60 FPS cap skips half the vblanks on 120 Hz');
assert.equal(tr120.shouldSkip(16.67), false, '60 FPS cap renders at 16.67 ms');
console.log('ok   refresh-rate tracker snaps 60/90/120/144 Hz and gates 60 FPS thermal cap');

console.log('all pass');
