// Where the age of what a page hears of the other's comes from, in a meadow shared with a friend (sandbox-net.js), against
// Patch's own rooms: whether the two pages are linked directly (through Patch's relay) or speak through the room; the
// link's own round trip as WebRTC measures it; a word sent and answered at once, both ways, certain and not (the two
// pages share this machine's clock, so each way is measured, not halved); how long a word waits on each page for its
// turn (a task queued behind the frame); how long each page's frames take; and, with Varuun up on the host's page, how old
// each word of him is as it comes, and how big. Nothing is judged: it is told.
// npm run build, then `pch dev oddava/small-magic dist --port 5731 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/sandbox-lag-probe.mjs [http://localhost:5731/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5731/';
const args = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
const browsers = [];
const pct = (l, q) => { if (!l.length) return NaN; const x = [...l].sort((m, n) => m - n); return x[Math.min(x.length - 1, Math.floor(q * x.length))]; };
const tell = (what, l) => console.log(`  ${what.padEnd(44)} n ${String(l.length).padStart(4)}  median ${pct(l, 0.5)?.toFixed?.(0) ?? '-'} ms  90% ${pct(l, 0.9)?.toFixed?.(0) ?? '-'} ms  min ${l.length ? Math.min(...l).toFixed(0) : '-'}`);
const open = async (n, more = '') => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(b);
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  // (every peer connection the page makes, kept, for its own measure of the link's round trip)
  await ctx.addInitScript(() => { const R = window.RTCPeerConnection; if (!R) return; window.__pcs = []; window.RTCPeerConnection = class extends R { constructor(...a) { super(...a); window.__pcs.push(this); } }; });
  const p = await ctx.newPage(); p.setDefaultTimeout(180000);
  await p.goto(`${base}?nopad&nomusic&q=low&test=${n}${more}`); await p.waitForFunction(() => window.lab?.ready);
  return p;
};
const wait = (p, ms) => p.waitForTimeout(ms);
// (each page: how long a task waits for its turn, and how long its frames are)
const probe = (p) => p.evaluate(() => {
  window.__q = []; window.__fr = []; const ch = new MessageChannel(); let sent = 0;
  ch.port1.onmessage = () => { window.__q.push(performance.now() - sent); setTimeout(() => { sent = performance.now(); ch.port2.postMessage(0); }, 37); };
  sent = performance.now(); ch.port2.postMessage(0);
  let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (!window.__frOff) requestAnimationFrame(f); }; requestAnimationFrame(f);
});
const taken = (p) => p.evaluate(() => { const o = { q: window.__q, fr: window.__fr }; window.__q = []; window.__fr = []; return o; });
// (a word, answered at once by the other page, as it is heard)
const echo = (p) => p.evaluate(() => {
  const B = window.lab.sandboxBoss, on = B.onMessage.bind(B), N = window.lab.sandboxNet;
  window.__back = []; window.__ages = []; window.__size = [];
  B.onMessage = (m) => {
    if (m?.k === 'sb:boss-diag') { if (m.back) window.__back.push({ r: m.r, there: m.tb - m.t, back: Date.now() - m.tb, rt: Date.now() - m.t }); else N.send({ k: 'sb:boss-diag', back: 1, r: m.r, t: m.t, tb: Date.now() }, m.r); return; }
    if (m?.k === 'sb:boss-s' && m.w0) { window.__ages.push(Date.now() - m.w0); window.__size.push(JSON.stringify(m).length); }
    on(m);
  };
});
const pings = async (p, n, certain) => { for (let i = 0; i < n; i++) { await p.evaluate((r) => window.lab.sandboxNet.send({ k: 'sb:boss-diag', r, t: Date.now() }, r), certain); await wait(p, 90); } await wait(p, 1200); return p.evaluate(() => { const o = window.__back; window.__back = []; return o; }); };
const rtcRtt = (p) => p.evaluate(async () => {
  const out = [];
  for (const pc of window.__pcs ?? []) {
    if (pc.connectionState !== 'connected') continue;
    const s = await pc.getStats(); let pair = null; const by = new Map(); s.forEach((r) => by.set(r.id, r));
    s.forEach((r) => { if (r.type === 'transport' && r.selectedCandidatePairId) pair = by.get(r.selectedCandidatePairId); });
    if (!pair) s.forEach((r) => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r; });
    if (pair) out.push({ rtt: pair.currentRoundTripTime, local: by.get(pair.localCandidateId)?.candidateType, remote: by.get(pair.remoteCandidateId)?.candidateType, relayProto: by.get(pair.localCandidateId)?.relayProtocol ?? null });
  }
  return out;
});
try {
  const a = await open(1);
  await choose(a, 'sbfriend'); await wait(a, 300); await choose(a, 'sb-host');
  const code = await (await a.waitForFunction(() => document.querySelector('#lobby')?.textContent.match(/code\s*([A-Z0-9]{6})/)?.[1])).jsonValue();
  const b = await open(2, `&room=${code}`);
  for (const p of [a, b]) await p.waitForFunction(() => window.lab.sandboxNet?.connected, null, { timeout: 90000 });
  for (const p of [a, b]) if (!(await p.evaluate(() => document.getElementById('lobby').hidden))) await p.keyboard.press('KeyP');
  for (const p of [a, b]) await p.evaluate(() => { if (document.getElementById('lobby').hidden) document.body.classList.remove('blurred', 'menued'); });
  await b.evaluate(() => window.lab.sandboxFriend.teleportToFriend());
  // (the link, if there is to be one, is made a moment after the room)
  await Promise.all([a, b].map((p) => p.waitForFunction(() => window.lab.sandboxNet.state.direct, null, { timeout: 20000 }).catch(() => {})));
  console.log(`room ${code}; linked directly: host ${await a.evaluate(() => window.lab.sandboxNet.state.direct)}, friend ${await b.evaluate(() => window.lab.sandboxNet.state.direct)}; send rate ${await a.evaluate(() => window.lab.sandboxNet.rate)} Hz`);
  console.log('  link as WebRTC has it:', JSON.stringify(await rtcRtt(a)), JSON.stringify(await rtcRtt(b)));
  await echo(a); await echo(b); await probe(a); await probe(b);
  await wait(a, 1500);

  const round = async (what) => {
    await taken(a); await taken(b);
    const un = await pings(a, 50, false), ce = await pings(a, 25, true);
    tell(`${what}: host to friend, not certain`, un.map((x) => x.there)); tell(`${what}: friend to host, not certain`, un.map((x) => x.back)); tell(`${what}: round trip, not certain`, un.map((x) => x.rt));
    tell(`${what}: host to friend, certain`, ce.map((x) => x.there)); tell(`${what}: round trip, certain`, ce.map((x) => x.rt));
    console.log(`  (${50 - un.length} of 50 not certain lost)`);
    const [TA, TB] = [await taken(a), await taken(b)];
    tell(`${what}: host, a task waits`, TA.q); tell(`${what}: friend, a task waits`, TB.q);
    tell(`${what}: host frames`, TA.fr); tell(`${what}: friend frames`, TB.fr);
    console.log('  link as WebRTC has it:', JSON.stringify(await rtcRtt(a)));
  };
  console.log('--- nothing called');
  await round('quiet');

  console.log('--- Varuun up on the host\'s page, drawn on the friend\'s');
  await a.evaluate(() => { const N = window.lab.sandboxNet, send = N.send.bind(N); N.send = (m, r) => send(m?.k === 'sb:boss-s' ? { ...m, w0: Date.now() } : m, r); });
  await a.evaluate(() => { const L = window.lab, f = L.walker.feet, y = L.walker.yaw; L.mahoraga.wild.trial(new L.THREE.Vector3(f.x + Math.sin(y) * 14, 0, f.z + Math.cos(y) * 14), y + Math.PI); });
  await b.waitForFunction(() => window.lab.mahoraga.wild.puppeted, null, { timeout: 20000 }).catch(() => {});
  await wait(a, 2500);
  await b.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.walker.place(e.pos.x + 5, e.pos.z + 5, Math.atan2(-5, -5)); });
  await a.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.walker.place(e.pos.x - 30, e.pos.z - 30, Math.atan2(30, 30)); });
  await b.evaluate(() => { window.__ages = []; window.__size = []; });
  await round('Varuun');
  const ages = await b.evaluate(() => window.__ages), size = await b.evaluate(() => window.__size);
  tell('Varuun: each word of him as it comes, its age', ages);
  console.log(`  (each word of him ${pct(size, 0.5)} bytes as JSON, most ${Math.max(...size)})`);
  await a.evaluate(() => window.lab.resetMeadow());
} catch (e) { console.log('FAIL', e.message.slice(0, 400)); } finally { for (const b of browsers) await b.close().catch(() => {}); }
