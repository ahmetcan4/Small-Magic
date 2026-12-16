// The Feel Gym (?gym): one place to practise each moment of a fight, again and again, and to compare ways of making
// it feel (AUDIOVISUAL-LANGUAGE.md, BRIEF.md §8b).
//
// Orvane stands in as a sparring partner: in the drills he does not choose. Each drill is an exchange, repeated: he
// comes in to where the drill wants him (a glide in; brought back if he is far), delivers what the drill asks for (a
// string of blows, a Rend, a volley of shards), and then holds a moment, so that each moment can be felt, and felt
// again. His warnings are his own (the glint, the red of peril). The last drill lets him fight as himself.
//
//   [ and ]   the drill before, the next (the meadow is put back between drills: fires out, him called up again)
//   - and =   the way it feels: the variant before, the next          Y   the tempo: slow, normal, fast
//   \         the tuning panel (Esc first, to have the mouse)        `   the why log          G   the ward (intercept)
// The Gym keeps you standing and him whole. Its arena is out in the open meadow, and fire there is tame (fire.js):
// it burns where it lands and goes out, so that no drill is lost in smoke. R puts the meadow back; he is called again.
//
// Training (`?boss=training`, `createGym({ training: true })`) is the Gym as a player has it: the drills of LESSONS in
// order, each with a plain hint in the real keys and a goal counted as it is met ("2 of 3"), on a small panel of its
// own; N the next drill, B the one before (and the pause menu's Next drill / Previous drill). None of the Gym's
// development keys, no tuning panel, no why log.
import { SPELLS } from '../spells.js';
import { feelBus } from './bus.js';
import { MOMENTS } from './recipes.js';
import { devBlock } from '../dev.js'; // (ui/hand)
import { BOSSES } from '../boss-mode.js';

const hyp = (x, z) => Math.sqrt(x * x + z * z);

/** How fast the exchanges come: `rest` (s) between them, `wind` how drawn out his wind-ups are (1 as he is). */
export const TEMPOS = {
  slow: { rest: 2.0, wind: 1.5 },
  normal: { rest: 1.1, wind: 1 },
  fast: { rest: 0.55, wind: 1 },
};

/** The drills. `ex`: the exchanges he is asked for, in turn; `near`: where he stands from you (m); `rest`: extra rest. */
export const DRILLS = [
  { id: 'slip', label: 'Slip', moment: 'dodge', near: 3.4, ex: [{ move: 'combo', chain: ['jab', 'cross'] }],
    hint: 'Dash (Shift) through his jab and cross. Early: a plain slip. On the glint: a perfect one. Feel the difference.' },
  { id: 'hung', label: 'The Hung Blow', moment: 'perfect', near: 3.4, ex: [{ move: 'combo', chain: ['cross', 'hook'] }],
    hint: 'Dash on the glint (at most 0.17 s before the blow). His blow hangs; you do not.' },
  { id: 'counter', label: 'Counter', moment: 'counter', near: 3.4, ex: [{ move: 'combo', chain: ['cross'] }], loadout: ['fire', 'frost'], rest: 0.6,
    hint: 'Perfect-slip his cross, then fire (1) at him within 1.8 s: the counter. Time snaps back on its contact.' },
  { id: 'reaction', label: 'Thermal shock', moment: 'reaction', near: 8, ex: [{ move: 'rend', count: 1 }], loadout: ['frost', 'fire'], rest: 2.4,
    hint: 'Pour frost on him (1, held) until the cold is in him, then fire (2): thermal shock. Slip his Rend between.' },
  { id: 'intercept', label: 'Interception', moment: 'intercept', near: 12, ex: [{ move: 'rend', count: 1 }, { move: 'barrage', n: 4 }], loadout: ['wind', 'cleave', 'fire'], rest: 0.6,
    hint: 'Turn his Rend or shards with a gust (1) cast on his glint; or ward (G) just as they arrive; or cut them out of the air with the Cleave (2).' },
  { id: 'break', label: 'Posture break', moment: 'break', near: 3.4, ex: [{ move: 'combo', chain: ['jab', 'cross', 'hook'] }], posture: 0.82, loadout: ['fire', 'frost'],
    hint: 'His balance is nearly gone (the bar under his name). A perfect slip, a counter or thermal shock breaks him.' },
  { id: 'impact', label: 'Great impact', moment: 'impact', near: 9, broken: true, loadout: ['purple', 'explosion', 'fire'],
    hint: 'He is broken, open. Throw the Void Lance (1: hold, let go) or an explosion (2) at him.' },
  { id: 'weight', label: 'His weight', moment: 'weight', near: 3.4, ex: [{ move: 'combo', chain: ['hammer'] }, { move: 'combo', chain: ['kick'] }, { move: 'combo', chain: ['upper'] }], rest: 0.4,
    hint: 'His heavy blows: the hush before each lands. Slip them; a heavy one slipped perfectly throws him back.' },
  { id: 'spar', label: 'Free spar', moment: 'perfect', near: 8, free: true, loadout: ['fire', 'frost', 'wind', 'purple'],
    hint: 'He fights as himself. Everything the Gym tunes is on.' },
];

/**
 * Training: the drills a player is taught by, in order. `drill`: the DRILLS entry it is (its exchanges, distance and
 * spells); `goal`: the feel bus events that count (`on`), how many make it done (`n`) and what they are called (`say`).
 * `hint(k)`: what to do, plainly; `k(key)` is a spell as the player is told of it, its name (read from SPELLS, so a
 * renamed spell is renamed here) and the key it is on in this drill (DRILLS[].loadout, keys 1, 2, 3 in that order).
 */
// (Training carries Orvane's own nine, as his fight does (boss-mode.js BOSSES.orvane.loadout, main.js `carried`): the
// keys said are his fight's, and each drill takes up its first spell (`take`) without moving any of them)
export const LESSONS = [
  { drill: 'slip', label: 'Dodge', take: 'fire', goal: { on: ['slip', 'perfectSlip'], n: 3, say: 'dodged' },
    hint: () => 'He throws a jab, then a cross. Press Shift just before each one lands to dash through it untouched.' },
  { drill: 'hung', label: 'Perfect dodge', take: 'fire', goal: { on: ['perfectSlip'], n: 3, say: 'perfect' },
    hint: () => 'His hand flashes gold just before the blow lands. Dash (Shift) on that flash: a perfect dodge, and his blow hangs in the air.' },
  { drill: 'counter', label: 'Counter', take: 'fire', goal: { on: ['counter'], n: 2, say: 'countered' },
    hint: (k) => `Perfect-dodge his punch, then click to cast ${k('fire')} at him within 2 seconds. A counter hits half again as hard.` },
  { drill: 'reaction', label: 'Thermal shock', take: 'frost', goal: { on: ['thermalShock'], n: 2, say: 'shocked' },
    hint: (k) => `Hold the left button with ${k('frost')} on him until he frosts over, then cast ${k('fire')}. Dash (Shift) through his Rend in between.` },
  { drill: 'intercept', label: 'Shield his throws', take: 'fire', goal: { on: ['deflect'], n: 2, say: 'turned' },
    hint: () => 'He throws a Rend and a volley of shards. Right click just as they reach you: your shield sends them back at him. One that\u2019s already up only stops them.' },
  { drill: 'break', label: 'Posture break', take: 'gaze', goal: { on: ['break'], n: 1, say: 'broken' },
    hint: (k) => `His balance is nearly gone (the cracked bar under his name). Hold ${k('gaze')} on him, then raise ${k('earth')}, or freeze then burn him.` },
  { drill: 'impact', label: 'Use the opening', take: 'explosion', goal: { on: ['impact'], n: 1, say: 'landed' },
    hint: (k) => `His posture is broken: that\u2019s an opening. Hold ${k('explosion')} over him, then let go.` },
  { drill: 'spar', label: 'Free spar', take: 'fire', goal: null,
    hint: () => 'He fights for real now, but he can\u2019t beat you. Use everything: dodge on the flash, counter, freeze then burn, break him.' },
];

// (Training's panel: top left, plain; the game's own type and paper; 13 px at the least at 1280x720)
const LESSON_CSS = `
  #training { position: fixed; left: 4vw; top: 6vh; z-index: 3; width: min(30vw, 420px); pointer-events: none; --u: min(1vh, 0.61vw); color: var(--paper, #ede6d6);
    filter: drop-shadow(0 0 1.5px rgba(14, 16, 22, 0.95)) drop-shadow(0 1px 2px rgba(14, 16, 22, 0.7)); }
  #training .tr-a { display: flex; align-items: baseline; gap: calc(1.2 * var(--u)); }
  #training .tr-t { font: italic max(calc(3 * var(--u)), 19px) / 1.15 var(--f-name); font-weight: normal; }
  #training .tr-n, #training .tr-k { font: 500 max(calc(1.8 * var(--u)), 13px) / 1.3 var(--f-label); color: var(--paper-dim, #b9b2a3); }
  #training p { margin: calc(0.9 * var(--u)) 0 0; }
  #training .tr-h { font: max(calc(2.2 * var(--u)), 15px) / 1.45 var(--f-book); }
  #training .tr-p { font: 500 max(calc(2 * var(--u)), 14px) / 1.3 var(--f-label); color: var(--paper-dim, #b9b2a3); }
  #training .tr-p.done { color: var(--gold, #e8b04a); }
  #training .tr-p:empty { display: none; }
  body.titled #training, body.menued #training, body.shot #training { visibility: hidden; }
`;

export function createGym({ kings, spells, walker, world, player, director, why, sound = null, fire = null, intercept = null, reset = null, training = false, own = () => true }) {
  // (Training's drills, from LESSONS; the Gym's own, all of them)
  // (Training: Orvane's nine on their keys, as his fight has them; a spell said as "Ward (4)", and its key alone)
  const keys = BOSSES.orvane.loadout;
  const sp = (key) => SPELLS.find((s) => s.key === key)?.name ?? key, n = (key) => String(keys.indexOf(key) + 1), k = (key) => `${sp(key)} (${n(key)})`;
  const list = training ? LESSONS.map((l) => {
    const d = DRILLS.find((x) => x.id === l.drill);
    return { ...d, loadout: [l.take ?? 'fire'], label: l.label, hint: l.hint(k, n, sp), goal: l.goal };
  }) : DRILLS;
  let i = 0, el = null, ready = false, summoning = false, lastFired = '', tempo = 'normal', placed = false, settle = 0;
  // (Training: how many of the drill's goal are met, and when one was last counted)
  let got = 0, gotAt = -9, gymClock = 0;
  // the exchange: 'rest' (a pause), 'come' (he closes in), 'go' (he delivers; until he is done)
  const ex = { st: 'rest', t: 0, n: 0, of: 0, begun: false };
  const K = () => kings?.first;
  const drill = () => list[i];
  if (fire) fire.tame = true;

  function loadout(keys = ['fire', 'frost', 'wind', 'purple']) {
    // (Training: the bar is Orvane's nine and stays so; the drill's spell is only taken up)
    if (!training) keys.forEach((k, s) => { const n = SPELLS.findIndex((x) => x.key === k); if (n >= 0 && s < spells.bar.length) spells.carry(s, n); });
    const n0 = SPELLS.findIndex((x) => x.key === keys[0]); if (n0 >= 0) spells.select(n0);
  }
  /** The arena: out in the open meadow, away from the hamlet and its trees (as the films are made). */
  function arena() {
    const w = world.way; if (!w?.length) return;
    const a = w[Math.floor(w.length * 0.55)], b = w[Math.min(w.length - 1, Math.floor(w.length * 0.55) + 3)];
    walker.place(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1]));
  }
  /** Him, `d` m in front of you, facing you. */
  function place(d = drill().near) {
    const k = K(); if (!k?.entity) return;
    const f = walker.feet, yaw = walker.yaw;
    const x = f.x + Math.sin(yaw) * d, z = f.z + Math.cos(yaw) * d;
    k.entity.pos.set(x, world.ground(x, z), z);
  }
  /** Him as the drill wants him at the start of an exchange: whole, his energy full, his balance as the drill sets it. */
  function prime() {
    const k = K(), d = drill();
    if (!k) return;
    k.ce = 100; k.test?.set?.({ burnt: 0, quenchCool: 0 });
    if (k.life < 0.75) k.life = 1;
    // (his balance: preset where the drill is about breaking it; elsewhere settled, so that a drill about something else
    // is not interrupted by his breaking)
    if (d.posture != null && !k.broken && k.posture < d.posture) k.test?.set?.({ posture: d.posture });
    else if (d.posture == null && !d.broken && !k.broken) k.test?.set?.({ posture: 0 });
    // (impact: broken once, then held broken, kneeling, without breaking him again and again)
    if (d.broken) { if (!k.broken) k.test?.breakNow?.(); else k.test?.set?.({ broken: 2.5 }); }
    if (player.life < 60 && !player.felled) player.clear();
  }
  function setup() {
    const k = K(), d = drill();
    Object.assign(ex, { st: 'rest', t: 0.6, n: 0, of: 0, begun: false });
    if (!k || k.phase !== 'fight') return;
    k.mind?.clear?.();
    k.passive = !d.free;
    loadout(d.loadout);
    place();
    prime();
    director.clear();
    why?.clear?.();
    got = 0;
    feelBus.emit('gym:drill', { id: d.id, moment: d.moment, variant: director.variant(d.moment), tempo });
    draw();
  }
  function summon() {
    const k = K(); if (!k || summoning) return;
    summoning = true;
    kings.whenReady.then(() => {
      if (!placed) { placed = true; arena(); }
      k.summon(walker.feet, walker.yaw, { skip: true, mood: 0.6 });
      // (the drill is set up 0.3 s of the page's time after he is called, counted in update: a timer of the wall's
      // would land on a different frame of a page stepped by hand (the checks), and its director.clear() with it,
      // once in the middle of the first Hung Blow (motion-check's flake))
      settle = 0.3;
    });
  }
  /** Another drill: the meadow put back first (fires out, what was broken whole again, him called up again, you healed). */
  function step(dir) {
    i = (i + dir + list.length) % list.length; got = 0;
    if (reset && K()?.phase === 'fight') { reset(); arena(); } else setup();
    draw();
  }
  function vary(dir) { director.cycle(drill().moment, dir); draw(); }
  function pace(dir = 1) { const ts = Object.keys(TEMPOS); tempo = ts[(ts.indexOf(tempo) + dir + ts.length) % ts.length]; feelBus.emit('gym:tempo', { tempo }); draw(); }

  function draw() {
    if (!el) return;
    if (training) return drawLesson();
    const d = drill(), m = MOMENTS[d.moment], v = director.variant(d.moment);
    const vs = m ? m.variants.map((x) => (x === v ? `[${x}]` : x)).join(' · ') : v;
    const ts = Object.keys(TEMPOS).map((x) => (x === tempo ? `[${x}]` : x)).join(' · ');
    el.innerHTML = '';
    const line = (text, css) => { const e = document.createElement('div'); e.style.cssText = css; e.textContent = text; el.append(e); };
    // (ui/hand) the development layer's greys: brighter for the drill, darker for the keys
    line(`FEEL GYM ${i + 1}/${DRILLS.length} · ${d.label}${d.free ? '' : `  · exchange ${ex.n}`}`, 'color:#d6d6d6');
    line(`${m?.label ?? d.moment}: ${vs}`, 'color:#c4c4c4');
    if (!d.free) line(`tempo: ${ts}`, '');
    if (d.id === 'intercept' && intercept) { const s = intercept.stats; line(`turned ${s.turn} · warded back ${s.ward} · severed ${s.sever} · stopped ${s.blocked}`, ''); }
    line(d.hint, 'margin-top:3px');
    line(`[ ] drill  - = variant  ' A/B  Y tempo  ; slow  / replay  \\ panel  \` dev layer${lastFired ? `  ·  last: ${lastFired}` : ''}`, 'color:#6c6c6c;margin-top:3px');
  }

  // ---- Training's panel: the drill, what to do, how far along; small, top left, under nothing of the fight's ----
  function drawLesson() {
    const d = drill(), g = d.goal, done = g && got >= g.n;
    el.querySelector('.tr-t').textContent = d.label;
    el.querySelector('.tr-n').textContent = `${i + 1} of ${list.length}`;
    el.querySelector('.tr-h').textContent = d.hint;
    el.querySelector('.tr-p').textContent = !g ? '' : done ? `Done. Press N for the next drill.` : `${got} of ${g.n} ${g.say}`;
    el.querySelector('.tr-p').classList.toggle('done', Boolean(done));
    el.querySelector('.tr-k').textContent = `N next drill \u00b7 B previous \u00b7 P pause`;
  }
  function count(name) {
    const g = drill().goal;
    if (!training || !ready || !g || !g.on.includes(name)) return;
    // (one dodge is one, though a perfect one is told twice: as a slip and as perfect)
    if (gymClock - gotAt < 0.3) return;
    gotAt = gymClock; got++;
    if (got === g.n) { feelBus.emit('hud:call', { text: 'Drill done', sub: i + 1 < list.length ? 'Press N for the next one' : '', s: 2.4 }); feelBus.emit('training:done', { id: drill().id, n: i + 1, of: list.length }); }
    else if (got < g.n) feelBus.emit('hud:call', { text: `${got} of ${g.n}`, s: 1.1 });
    draw();
  }

  const api = {
    get drill() { return drill(); }, get index() { return i; }, DRILLS, TEMPOS, LESSONS, training,
    /** (Training) how many of this drill's goal are met; the drills it has. */
    get got() { return got; }, get drills() { return list; },
    /** (Training) the drill `n` (0-based), the meadow put back. */
    go(n) { const k = Math.max(0, Math.min(list.length - 1, n | 0)); if (k !== i) step(k - i); },
    get tempo() { return tempo; }, set tempo(v) { if (TEMPOS[v]) { tempo = v; draw(); } },
    /** Where the exchange is: { st, t, n } (for the checks). */
    get exchange() { return { ...ex }; },
    /** Whether the drill has been set up since he was last called (0.3 s of the page's time after it). */
    get ready() { return ready && settle <= 0; },
    mount() {
      if (el || typeof document === 'undefined') return;
      if (training) {
        const css = document.createElement('style'); css.textContent = LESSON_CSS; document.head.appendChild(css);
        el = document.createElement('div'); el.id = 'training';
        el.innerHTML = '<div class="tr-a"><b class="tr-t"></b><span class="tr-n"></span></div><p class="tr-h"></p><p class="tr-p"></p><p class="tr-k"></p>';
        document.body.appendChild(el);
        addEventListener('keydown', (e) => {
          if (e.repeat || !own()) return;
          if (e.code === 'KeyN') step(1); else if (e.code === 'KeyB') step(-1);
        });
        for (const name of new Set(LESSONS.flatMap((l) => l.goal?.on ?? []))) feelBus.on(name, () => count(name));
        draw();
        return;
      }
      // (ui/hand) in the development layer's stack (dev.js), under the frame rate and the tools' words
      el = devBlock('feel-gym', 2);
      if (!el) return;
      addEventListener('keydown', (e) => {
        if (e.repeat) return;
        if (e.code === 'BracketRight') step(1); else if (e.code === 'BracketLeft') step(-1);
        else if (e.code === 'Equal') vary(1); else if (e.code === 'Minus') vary(-1);
        else if (e.code === 'KeyY') pace(1);
      });
      feelBus.on('feel:fired', (f) => { lastFired = `${f.event} · ${f.variant} · tier ${f.tier}`; draw(); });
      feelBus.on('deflect', () => draw());
      why?.show?.(true);
      draw();
    },
    /** Each frame (world time `dt`; `realDt`, the page's). */
    update(dt, realDt = dt) {
      gymClock += realDt;
      const k = K();
      if (!k) return;
      if (settle > 0 && (settle -= realDt) <= 0) { settle = 0; summoning = false; ready = true; setup(); }
      if (k.phase !== 'fight' && k.phase !== 'enter') { if (!summoning) summon(); return; }
      if (!ready) return;
      // (the Gym keeps you standing: you are here to feel things, not to be sent back)
      if (player.life < 22 && !player.felled) player.clear();
      const d = drill();
      if (d.free) return;
      const T = TEMPOS[tempo];
      const dx = k.entity.pos.x - walker.feet.x, dz = k.entity.pos.z - walker.feet.z, dist = hyp(dx, dz);
      const busy = k.act && !['stalk', 'idle', 'walk', 'held'].includes(k.act);
      // (a blow begun: drawn out by the tempo, its glint with it)
      const a = k.test?.act;
      if (a?.kind === 'combo' && a.sub && !a.sub.gym) { a.sub.gym = true; a.sub.slow = Math.max(a.sub.slow ?? 1, T.wind); }
      // (him whole while he stands in for you; never into his next way of fighting in a drill)
      if (k.life < 0.7 && !k.broken) k.life = 1;
      ex.t -= realDt;
      if (ex.st === 'rest') {
        if (ex.t > 0) return;
        if (!d.ex) { prime(); ex.t = 0.5; return; } // (impact: nothing asked of him; he is kept broken and open)
        if (busy || k.broken) { ex.t = 0.2; return; }
        prime();
        // (wandered off, or too far to come in: brought back where the drill wants him)
        if (dist > d.near + 12 || dist < Math.min(1.2, d.near * 0.5) || (d.near > 6 && Math.abs(dist - d.near) > 6)) place();
        const dd = hyp(k.entity.pos.x - walker.feet.x, k.entity.pos.z - walker.feet.z);
        // (in close drills, he glides in to strike; ranged ones are thrown from where he stands)
        if (d.near < 6 && dd > d.near + 1.2) { k.test.begin({ move: 'rush', then: 'idle' }); ex.st = 'come'; ex.t = 1.4; return; }
        ex.st = 'go'; ex.t = 0;
      }
      if (ex.st === 'come') {
        const close = dist <= d.near + 1.4;
        if (!(close && !busy) && ex.t > 0) return;
        if (!close) place();
        ex.st = 'go'; ex.t = 0;
      }
      if (ex.st === 'go' && ex.t <= 0 && !ex.begun) {
        const s = d.ex[ex.of % d.ex.length];
        ex.of++; ex.n++; ex.begun = true;
        k.test.begin({ move: s.move, count: s.count, n: s.n });
        if (s.move === 'combo') { const b = k.test.act; if (b?.kind === 'combo') { b.chain = [...s.chain]; b.i = 0; b.sub = null; b.rest = 0; } }
        feelBus.emit('gym:exchange', { n: ex.n, move: s.move, chain: s.chain ?? null, tempo });
        ex.t = 6; // (at most; he is done sooner)
        draw();
        return;
      }
      if (ex.st === 'go') {
        if (busy && ex.t > 0) return;
        ex.st = 'rest'; ex.begun = false; ex.t = T.rest + (d.rest ?? 0);
      }
    },
    setup, summon, step, vary, pace, arena, place,
  };
  return api;
}
