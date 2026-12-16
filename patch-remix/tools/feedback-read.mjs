// Reads player bug reports & feature ideas stored in Patch's private shared data (`feedback`).
// Usage: node tools/feedback-read.mjs [--sandbox] [--open] [--json] [--limit 30]
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const sandbox = args.includes('--sandbox');
const onlyOpen = args.includes('--open');
const rawJson = args.includes('--json');
const limIdx = args.indexOf('--limit');
const limit = limIdx >= 0 ? Math.max(1, Number(args[limIdx + 1]) || 30) : 30;

const cliArgs = ['game', 'data', 'shared', 'oddava/small-magic', 'feedback', '--json'];
if (sandbox) cliArgs.splice(3, 0, '--sandbox');

let out = '';
try {
  out = execFileSync('pch', cliArgs, { encoding: 'utf8' });
} catch (e) {
  console.error('Could not read Patch shared feedback:', e?.stderr || e?.message || e);
  process.exit(1);
}

let parsed;
try { parsed = JSON.parse(out); } catch { console.log(out); process.exit(0); }
const val = parsed?.value ?? parsed?.data ?? parsed;
if (rawJson) { console.log(JSON.stringify(val, null, 2)); process.exit(0); }

const all = Array.isArray(val?.items) ? val.items : [];
const items = onlyOpen ? all.filter((it) => !it.done) : all;
if (!items.length) {
  console.log(`No ${onlyOpen ? 'open ' : ''}feedback entries yet (${sandbox ? 'sandbox' : 'live'}).`);
  process.exit(0);
}

const openCount = all.reduce((n, it) => n + (it.done ? 0 : 1), 0);
const shown = items.slice(-limit).reverse();
console.log(`Feedback (${sandbox ? 'sandbox' : 'live'}): showing ${shown.length} (${openCount} open / ${all.length} kept / ${val.total ?? all.length} total)\n`);
for (const it of shown) {
  const when = it.at ? new Date(it.at).toISOString().replace('T', ' ').slice(0, 16) + 'Z' : '?';
  const who = it.handle ? `${it.player} (@${it.handle})` : (it.player ?? 'Guest');
  const tag = it.kind === 'idea' ? 'IDEA' : 'BUG ';
  const state = it.done ? 'DONE' : 'OPEN';
  const m = it.meta ?? {};
  const diag = [m.v ? `v${m.v}` : '', m.mode, m.quality, m.fps ? `${m.fps}fps` : '', m.bosses ? `bosses:${m.bosses}` : '', m.audio ? `audio:${m.audio}` : ''].filter(Boolean).join(' · ');
  console.log(`#${it.id ?? '?'} [${tag}|${state}] ${when} — ${who}${diag ? ` (${diag})` : ''}`);
  console.log(`   ${it.text}`);
  if (it.reply) console.log(`   Reply${it.replyVer ? ` (v${it.replyVer})` : ''}: ${it.reply}`);
  if (m.gpu) console.log(`   GPU: ${m.gpu} | Screen: ${m.screen ?? ''}`);
  if (m.errors) console.log(`   Errors: ${m.errors}`);
  console.log('');
}
