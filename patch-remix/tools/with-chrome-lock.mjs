// Runs a command under the machine-wide Chrome lock (C:\Users\Oddava\Projects\.chrome-lock, a folder: mkdir is atomic),
// as tools/smoke.mjs takes it: tried every 5 s for up to 15 minutes; one older than 15 minutes is stale and taken; let
// go of however the command ends. CHROME is set to the machine's Chrome if it is not set already.
//   node tools/with-chrome-lock.mjs node tools/sun-sandbox-check.mjs
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';

const LOCK = process.env.CHROME_LOCK ?? 'C:/Users/Oddava/Projects/.chrome-lock';
const STALE = 15 * 60 * 1000, WAIT = Number(process.env.LOCK_WAIT_MIN ?? 15) * 60 * 1000;
const [cmd, ...args] = process.argv.slice(2);
if (!cmd) { console.log('usage: node tools/with-chrome-lock.mjs <command> [args...]'); process.exit(2); }

let held = false;
const letGo = () => { if (held) { held = false; try { rmSync(LOCK, { recursive: true, force: true }); } catch { /* gone already */ } } };
process.on('exit', letGo);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => { letGo(); process.exit(130); });

const t0 = Date.now();
while (!held) {
  try { mkdirSync(LOCK); held = true; try { writeFileSync(`${LOCK}/owner`, `${process.env.LOCK_OWNER ?? 'with-chrome-lock'} ${process.pid} ${new Date().toString()}\n`); } catch { /* not needed */ } break; } catch { /* someone has it */ }
  try { if (Date.now() - statSync(LOCK).mtimeMs > STALE) { rmSync(LOCK, { recursive: true, force: true }); console.log('lock: a stale one taken'); continue; } } catch { continue; }
  if (Date.now() - t0 > WAIT) { console.log('lock: not had in 15 minutes'); process.exit(3); }
  await new Promise((r) => setTimeout(r, 5000));
}
console.log(`lock: held (${((Date.now() - t0) / 1000).toFixed(0)} s waited)`);
const child = spawn(cmd, args, { stdio: 'inherit', env: { CHROME: 'C:/Program Files/Google/Chrome/Application/chrome.exe', ...process.env } });
const code = await new Promise((r) => child.on('exit', (c) => r(c ?? 1)));
letGo();
process.exit(code);
