// Checks, by reading the code and running nothing, that every sound asked for by name is one its sound table has: a
// name it does not know is silence, and no error says so. (As when the sandbox's figure became the Warden, and
// 'shadowStep' became 'wardenStep'.) There are two tables:
//   sound.js     `cue(what, o)`: the names it answers itself (`what === 'name'`), and those of the cues it hands on
//                by prefix (`what.startsWith('sun')` → sunCue, which answers `what === 'sunClap'`...)
//   king-sound.js  Orvane's own: the keys of `cues` (and of what is Object.assign'ed to it)
//   sound.js     `nightCue(o)`: the night's own (Erebus and the duel's night, night-boss.js and night.js), which come in as
//                `cue('night', { what })` and are answered `w === 'name'`
// and each way of asking is tied to its table (ASKS, below). A `cue('night', { what: 'name' })` asked straight of
// sound.js has its `what` checked against the night's table too. Only the names at the top of the first argument count
// (`sound('glint', …)`, `cond ? 'a' : 'b'`), not those inside a nested call or compared with (`k === 'x'`); comments are
// read as blank. Names made at run time (`verdict:${name}`) are counted but not checked.
//   node tools/cue-check.mjs            (exit 1 on any unknown name)
//   check(srcDir) from another script  (tools/cue-check-test.mjs plants a missing cue to see it caught)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The ways a sound is asked for by name, and whose table answers. `files`: only in these (a bare `tell(` or `sound(`
// means something else elsewhere: main.js's `tell` is a hint, king.js's `cue` is the halo's flash).
const ASKS = [
  { re: /\bsound\??\.cue\(/g, table: 'sound' },
  { re: /(?<![.\w])heard(?:\?\.)?\(/g, table: 'sound', not: ['book.js'] }, // (the book's `heard` is the menu's page turn: any name plays)
  { re: /(?<![.\w])tell\(/g, table: 'sound', files: ['duel.js'] },
  { re: /(?<![.\w])say\(/g, table: 'sound', files: ['doom.js', 'gather.js', 'zenith.js', 'lodestar.js', 'nadir.js'] }, // (`const say = (what, o) => heard?.(what, o)`)
  { re: /(?<![.\w])cue\(/g, table: 'night', files: ['night.js', 'night-boss.js'] }, // (`const cue = (what, o) => heard?.('night', { what, ...o })`)
  { re: /\bkingSound\??\.cue\(/g, table: 'king' },
  { re: /\bsfx\??\.cue\(/g, table: 'king', files: ['king.js'] },
  { re: /(?<![.\w])sound\(/g, table: 'king', files: ['king.js'] },
];

// Names known to go unanswered, on purpose or until someone gives them a sound: each with why. (Keep this short: a
// name here is silence that no check will speak up about.)
const SILENT = {
  // (none now: gatherRise, found by this check in Sprint 1, has its own sound in moonCue)
};

// ---- reading JS just well enough: comments blanked (lines kept), strings and templates and regexes skipped whole
function blank(text) {
  let out = '', i = 0, last = '';
  const n = text.length;
  while (i < n) {
    const c = text[i], d = text[i + 1];
    if (c === '/' && d === '/') { const j = text.indexOf('\n', i); const e = j < 0 ? n : j; out += ' '.repeat(e - i); i = e; continue; }
    if (c === '/' && d === '*') { const j = text.indexOf('*/', i + 2); const e = j < 0 ? n : j + 2; out += text.slice(i, e).replace(/[^\n]/g, ' '); i = e; continue; }
    if (c === "'" || c === '"' || c === '`') { const e = endOfString(text, i); out += text.slice(i, e); i = e; last = c; continue; }
    if (c === '/' && (last === '' || '(,=:[!&|?{};+-*%<>~^'.includes(last))) { // a regex literal
      let j = i + 1, cls = false;
      for (; j < n && text[j] !== '\n'; j++) { const x = text[j]; if (x === '\\') { j++; continue; } if (x === '[') cls = true; else if (x === ']') cls = false; else if (x === '/' && !cls) break; }
      j++; while (j < n && /[a-z]/i.test(text[j])) j++;
      out += text.slice(i, j); i = j; last = 'r'; continue;
    }
    out += c; if (!/\s/.test(c)) last = /[\w$)\]]/.test(c) ? 'w' : c; i++;
  }
  return out;
}
function endOfString(text, i) {
  const q = text[i];
  let j = i + 1, depth = 0;
  for (; j < text.length; j++) {
    const x = text[j];
    if (x === '\\') { j++; continue; }
    if (q === '`') { if (x === '$' && text[j + 1] === '{') { depth++; j++; continue; } if (x === '}' && depth) { depth--; continue; } if (x === '`' && !depth) return j + 1; continue; }
    if (x === q) return j + 1;
    if (x === '\n') return j; // (an unclosed quote: stop at the line's end)
  }
  return j;
}
/** Index just past the bracket that closes the one opened at `open` (in blanked text). */
function closeOf(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === "'" || c === '"' || c === '`') { i = endOfString(text, i) - 1; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) return i + 1; }
  }
  return text.length;
}
const lineOf = (text, at) => text.slice(0, at).split('\n').length;

// ---- what the tables know
function soundNames(srcDir) {
  const text = blank(readFileSync(join(srcDir, 'sound.js'), 'utf8'));
  const at = text.search(/function cue\(what, o\)\s*\{/);
  if (at < 0) throw new Error('sound.js: no `function cue(what, o)`');
  const open = text.indexOf('{', at), body = text.slice(open, closeOf(text, open));
  const is = /(?<![.\w])what === (['"])(\w+)\1/g;
  const known = new Set([...body.matchAll(is)].map((m) => m[2]));
  // (the prefixes it hands on, and the names the cues it hands them to answer: a name under a prefix that no cue
  //  answers goes nowhere, so is not known)
  const prefixes = [...body.matchAll(/(?<![.\w])what\.startsWith\((['"])(\w+)\1\)/g)].map((m) => m[2]);
  for (const m of text.matchAll(is)) if (prefixes.some((p) => m[2].startsWith(p))) known.add(m[2]);
  return { known, prefixes };
}
function nightNames(srcDir) {
  const text = blank(readFileSync(join(srcDir, 'sound.js'), 'utf8'));
  const at = text.search(/function nightCue\(o\)\s*\{/);
  if (at < 0) throw new Error('sound.js: no `function nightCue(o)`');
  const open = text.indexOf('{', at), body = text.slice(open, closeOf(text, open));
  return new Set([...body.matchAll(/(?<![.\w])w === (['"])(\w+)\1/g)].map((m) => m[2]));
}
function kingNames(srcDir) {
  const text = blank(readFileSync(join(srcDir, 'king-sound.js'), 'utf8'));
  const known = new Set();
  const starts = [...text.matchAll(/const cues = \{/g)].map((m) => m.index + m[0].length - 1)
    .concat([...text.matchAll(/Object\.assign\(cues,\s*\{/g)].map((m) => m.index + m[0].length - 1));
  if (!starts.length) throw new Error('king-sound.js: no `const cues = {`');
  for (const open of starts) {
    const end = closeOf(text, open) - 1;
    // the keys at its top: after `{` or a `,` at depth 1, a name or a quoted name, then `(` (a method) or `:`
    let depth = 0, expect = true;
    for (let i = open; i < end; i++) {
      const c = text[i];
      if (c === "'" || c === '"' || c === '`') {
        const e = endOfString(text, i);
        if (depth === 1 && expect && /^\s*[(:]/.test(text.slice(e))) known.add(text.slice(i + 1, e - 1));
        i = e - 1; expect = false; continue;
      }
      if (c === '(' || c === '[' || c === '{') { depth++; if (depth === 1) expect = true; continue; }
      if (c === ')' || c === ']' || c === '}') { depth--; continue; }
      if (depth !== 1) continue;
      if (c === ',') { expect = true; continue; }
      if (/\s/.test(c)) continue;
      if (expect && /[A-Za-z_$]/.test(c)) {
        const m = /^[\w$]+/.exec(text.slice(i))[0];
        if (/^\s*[(:]/.test(text.slice(i + m.length))) known.add(m);
        i += m.length - 1;
      }
      expect = false;
    }
  }
  return known;
}

/** The names at the top of a call's first argument (`arg`: its text, blanked). Not those in a nested call, nor
 *  those compared with. `dynamic`: a template or a name that is not a string. */
function namesIn(arg) {
  const names = [];
  let depth = 0, dynamic = false;
  for (let i = 0; i < arg.length; i++) {
    const c = arg[i];
    if (c === "'" || c === '"' || c === '`') {
      const e = endOfString(arg, i), s = arg.slice(i + 1, e - 1);
      const before = arg.slice(0, i).trimEnd(), after = arg.slice(e).trimStart();
      const compared = /[=!]==?$/.test(before) || /^[=!]==?/.test(after);
      if (depth === 0 && !compared) { if (c === '`' && s.includes('${')) dynamic = true; else names.push(s); }
      i = e - 1; continue;
    }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
  }
  if (!names.length && arg.trim()) dynamic = true;
  return { names, dynamic };
}

export function check(srcDir) {
  const sound = soundNames(srcDir), king = kingNames(srcDir), night = nightNames(srcDir);
  const tables = { sound: sound.known, king, night };
  const files = [];
  const walk = (dir) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } };
  walk(srcDir);
  const fails = [], counts = { sound: 0, king: 0, night: 0, dynamic: 0 };
  for (const file of files) {
    const base = file.split(sep).pop();
    if (base === 'sound.js' || base === 'king-sound.js') continue;
    const text = blank(readFileSync(file, 'utf8'));
    for (const ask of ASKS) {
      if (ask.files && !ask.files.includes(base)) continue;
      if (ask.not?.includes(base)) continue;
      for (const m of text.matchAll(ask.re)) {
        // (a definition, `const tell = (what…` or `sound(what, o = {}) {`, is not an ask)
        const open = m.index + m[0].length - 1, close = closeOf(text, open);
        if (/^\s*(\{|=>)/.test(text.slice(close))) continue;
        let arg = '', rest = '', depth = 0, past = false;
        for (let i = open + 1; i < close - 1; i++) {
          const c = text[i];
          if (c === "'" || c === '"' || c === '`') { const e = endOfString(text, i); if (past) rest += text.slice(i, e); else arg += text.slice(i, e); i = e - 1; continue; }
          if (c === '(' || c === '[' || c === '{') depth++; else if (c === ')' || c === ']' || c === '}') depth--;
          else if (c === ',' && depth === 0 && !past) { past = true; continue; }
          if (past) rest += c; else arg += c;
        }
        const { names, dynamic } = namesIn(arg);
        // (`cue('night', { what: 'name' })` asked of sound.js: its `what` is the night's)
        if (ask.table === 'sound' && names.includes('night')) {
          for (const w of rest.matchAll(/(?<![.\w])what:\s*(['"])(\w+)\1/g)) {
            counts.night++;
            if (!night.has(w[2])) fails.push({ file: relative(resolve(srcDir, '..'), file), line: lineOf(text, m.index), name: w[2], table: 'night' });
          }
        }
        if (dynamic) counts.dynamic++;
        for (const name of names) {
          counts[ask.table]++;
          if (SILENT[name] === ask.table) { counts.silent = (counts.silent ?? 0) + 1; continue; }
          if (!tables[ask.table].has(name)) fails.push({ file: relative(resolve(srcDir, '..'), file), line: lineOf(text, m.index), name, table: ask.table });
        }
      }
    }
  }
  return { fails, counts, known: { sound: sound.known.size, king: king.size, night: night.size }, prefixes: sound.prefixes };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const here = resolve(fileURLToPath(import.meta.url), '..', '..');
  const r = check(join(here, 'src'));
  const where = { sound: 'sound.js', king: 'king-sound.js', night: "sound.js's nightCue" };
  for (const f of r.fails) console.log(`FAIL  ${f.file}:${f.line} asks for '${f.name}', which ${where[f.table]} does not have`);
  console.log(`${r.counts.sound} sounds asked of sound.js by name (it has ${r.known.sound}, with ${r.prefixes.length} prefixes handed on: ${r.prefixes.join(', ')}); ${r.counts.king} of king-sound.js (it has ${r.known.king}); ${r.counts.night} of the night's (nightCue has ${r.known.night}); ${r.counts.dynamic} named at run time, not checked; ${r.counts.silent ?? 0} known silent (${Object.keys(SILENT).join(', ')})`);
  console.log(r.fails.length ? `${r.fails.length} failed` : 'all pass');
  process.exit(r.fails.length ? 1 : 0);
}
