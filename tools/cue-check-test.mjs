// Proves tools/cue-check.mjs still catches what it is for: on a copy of src/ with missing cues planted, of each table
// and by each way of asking, it must fail on exactly those, and on the untouched copy it must pass. No browser.
//   node tools/cue-check-test.mjs
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from './cue-check.mjs';

const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const tmp = mkdtempSync(join(tmpdir(), 'cue-check-')), src = join(tmp, 'src');
let bad = 0;
const ok = (cond, what) => { console.log(`${cond ? 'pass' : 'FAIL'}  ${what}`); if (!cond) bad++; };
try {
  cpSync(join(here, 'src'), src, { recursive: true });
  const clean = check(src);
  ok(clean.fails.length === 0, `the untouched copy passes (${clean.fails.length} failures)`);

  // planted: one of each way of asking, each for a name its table does not have
  appendFileSync(join(src, 'wall.js'), "\nexport const planted1 = (sound) => sound?.cue('plantedNoSuchCue', {});\n");
  appendFileSync(join(src, 'titan-fight.js'), "\nexport const planted2 = (heard) => heard?.(Math.random() < 0.5 ? 'sunNoSuchCue' : 'sunClap', {});\n");
  appendFileSync(join(src, 'king.js'), "\nexport const planted3 = (sfx) => sfx?.cue('plantedKingCue');\n");
  // and the ones it must not take for asks: a comment, a compared name, a name in a nested call, the hint's `tell`
  appendFileSync(join(src, 'main.js'), "\n// sound.cue('commentedOut')\nexport const planted4 = (sound, k) => { sound?.cue(k === 'notACue' ? 'hit' : 'hitSoft'); tell('notASoundHint'); };\n");
  const kingText = readFileSync(join(src, 'king.js'), 'utf8');
  writeFileSync(join(src, 'king.js'), kingText + "\nexport const planted5 = () => cue(hand('RHand', null), 'parry', 1);\n");

  const r = check(src), got = r.fails.map((f) => f.name).sort();
  const want = ['plantedKingCue', 'plantedNoSuchCue', 'sunNoSuchCue'];
  ok(JSON.stringify(got) === JSON.stringify(want), `the planted copy fails on exactly ${want.join(', ')} (got ${got.join(', ') || 'none'})`);
  ok(r.fails.find((f) => f.name === 'plantedKingCue')?.table === 'king', "sfx?.cue in king.js is checked against king-sound.js's table");
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log(bad ? `${bad} failed` : 'all pass');
process.exit(bad ? 1 : 0);
