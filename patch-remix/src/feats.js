// The Codex of Deeds: the feats a wizard can earn, how each is drawn, and the banner that says one was earned.
//
// A feat says what it takes and nothing else: `have(v)` reads the profile (profile.js `view`) and gives how far along
// they are, won at `need` (1 where it is not said). When each was won, and which have not been looked at yet, is the
// profile's to keep. The names of the game's own things (bosses, spells) are read from where they are defined, never
// written into a line, so a renamed boss is renamed here too.
//
//   CHAPTERS, FEATS      the feats, by chapter; all of them in one list
//   medal(f, cls)        a feat's medallion (a boss's or spell's painted one; else the plain one, with an emblem or a
//                        numeral drawn over it); EMBLEMS, emblem(k): the line drawings; MEDAL_CSS: how one sits
//   createFeatToast(o)   the banner, gold on ink in the corner, never in the way; and the moment a new Wizard Rank has (see below)
import { artOf, bossOf, nameOf } from './boss-mode.js';

const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ring = (r) => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}`;
/** Rays out from the middle: so many, from `a` to `b`. */
const rays = (n, a, b) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return `M${(c * a).toFixed(1)} ${(s * a).toFixed(1)}L${(c * b).toFixed(1)} ${(s * b).toFixed(1)}`; }).join('');
/** Emblems for the plain medallion: line work and dots in a square of 28 with its middle at 0, 0. (The crown and the staves are upstream's.) */
export const EMBLEMS = {
  crown: { line: 'M-8.4 4.6L-9.6 -5.4L-4.4 -1L0 -7.8L4.4 -1L9.6 -5.4L8.4 4.6Z M-8.4 7.6H8.4', fill: dot(0, -11, 1.4) },
  staves: { line: 'M-8.6 8.6L8.6 -8.6 M8.6 8.6L-8.6 -8.6 M-10.4 6.8L-6.8 10.4 M10.4 6.8L6.8 10.4', fill: dot(9.6, -9.6, 1.7) + dot(-9.6, -9.6, 1.7) },
  shield: { line: 'M0 -10.6L8.6 -7V.4C8.6 5.6 4.8 9 0 11.2C-4.8 9 -8.6 5.6 -8.6 .4V-7Z', fill: 'M0 -4.4L3.4 0L0 4.4L-3.4 0Z' },
  rise: { line: 'M-8 8.6L0 2.6L8 8.6 M-8 2.2L0 -3.8L8 2.2 M-8 -4.2L0 -10.2L8 -4.2', fill: '' },
  blade: { line: 'M-8.6 10.4L-4.6 6.2 M-9 3.6L-2 9.4 M-5.2 6.4L.6 -.2L2.4 2L3.4 -2.2 M3.6 -5.6L10 -11.4L7 -3.4L5.4 -4.8Z', fill: '' },
  nova: { line: ring(4.2) + rays(8, 7, 11), fill: dot(0, 0, 1.6) },
  flit: { line: 'M1.4 -8L9.4 0L1.4 8 M-4.6 -6L1.4 0L-4.6 6 M-9.8 -4L-5.8 0L-9.8 4', fill: '' },
  wheel: { line: ring(8.4) + rays(8, 2.8, 11.2), fill: dot(0, 0, 2) },
  book: { line: 'M0 -6.4C-3 -9 -7 -9 -10.6 -7.6V7C-7 5.6 -3 5.8 0 8.4C3 5.8 7 5.6 10.6 7V-7.6C7 -9 3 -9 0 -6.4Z M0 -6.4V8.4', fill: '' },
  bond: { line: 'M-4.2 -6.2a6.2 6.2 0 1 0 0 12.4a6.2 6.2 0 1 0 0 -12.4 M4.2 -6.2a6.2 6.2 0 1 0 0 12.4a6.2 6.2 0 1 0 0 -12.4', fill: '' },
  laurel: { line: 'M-2 10C-8.4 8 -10.6 1.6 -8 -7.6 M2 10C8.4 8 10.6 1.6 8 -7.6 M-8.8 -1.4L-4.6 -3.6 M-8.4 3.4L-3.8 1.6 M-6 7.4L-2 4.6 M8.8 -1.4L4.6 -3.6 M8.4 3.4L3.8 1.6 M6 7.4L2 4.6', fill: 'M0 -6.6L2 -4L0 -1.4L-2 -4Z' },
  moon: { line: 'M3.4 -9.9A10.4 10.4 0 1 0 3.4 9.9A8 8 0 1 1 3.4 -9.9Z', fill: dot(8.6, -1.2, 1.5) },
};
/** An emblem as a little drawing of its own, in a colour. */
export const emblem = (k, { cls = '', width = 1.3, colour = '#f4dca6', label = '' } = {}) => `<svg class="${cls}" viewBox="-14 -14 28 28" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><path d="${EMBLEMS[k].line}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>${EMBLEMS[k].fill ? `<path d="${EMBLEMS[k].fill}" fill="${colour}"/>` : ''}</svg>`;

const H = bossOf('hyperion'), E = bossOf('erebus'), O = bossOf('orvane'), M = bossOf('mahoraga');
/** The spells there are to cast, for the Whole Grimoire (set by profile.js, which knows which are in the game). */
const all = (v) => v.spells.length;

// (xp: what each is worth towards the Wizard Rank. `need`: a number, or a function of the profile)
export const CHAPTERS = [
  { id: 'boss', name: 'Boss Mastery', feats: [
    { key: 'sunfall', name: 'Sunfall', rule: `Bring ${H.name} down.`, art: H.art, xp: 40, have: (v) => v.cleared('hyperion') },
    { key: 'high-noon', name: 'High Noon', rule: `Beat ${H.name} on Hard.`, art: artOf('zenith'), xp: 120, have: (v) => v.cleared('hyperion', 'hard') },
    { key: 'nightfall', name: 'Nightfall', rule: `Bring ${E.name} down.`, art: artOf('erebus'), xp: 40, have: (v) => v.cleared('erebus') },
    { key: 'blood-moon', name: 'Blood Moon', rule: `Beat ${E.name} on Hard.`, emblem: 'moon', xp: 120, have: (v) => v.cleared('erebus', 'hard') },
    { key: 'crownless', name: 'Crownless', rule: `Beat ${O.name} on Normal.`, art: O.art, xp: 80, have: (v) => v.cleared('orvane', 'normal') },
    { key: 'wheel-stops', name: 'The Wheel Stops', rule: `Beat ${M.name} on Normal.`, art: M.art, xp: 80, have: (v) => v.cleared('mahoraga', 'normal') },
    { key: 'perfect-form', name: 'Perfect Form', rule: 'Earn an S against any boss.', num: 'S', xp: 120, have: (v) => v.graded('S') },
    { key: 'not-a-scratch', name: 'Not a Scratch', rule: 'Beat any boss without taking damage.', emblem: 'shield', xp: 150, have: (v) => v.clean },
    { key: 'unbroken', name: 'Unbroken', rule: 'Win five boss fights in a row.', emblem: 'rise', xp: 100, need: 5, have: (v) => v.streak.best },
  ] },
  { id: 'craft', name: 'Spellcraft', feats: [
    { key: 'overturned', name: 'Sentence Overturned', rule: `Break ${O.name}’s Verdict.`, emblem: 'blade', xp: 80, have: (v) => v.skills.verdictBroken },
    { key: 'eye-of-the-nova', name: 'Eye of the Nova', rule: `Come through ${H.name}’s supernova untouched.`, emblem: 'nova', xp: 80, have: (v) => v.skills.novaUnhurt },
    { key: 'eclipse-sovereign', name: 'Eclipse Sovereign', rule: `Win an eclipse against ${E.name}’s moon.`, art: artOf('zenith'), xp: 90, have: (v) => v.skills.eclipses },
    { key: 'iron-reflex', name: 'Iron Reflex', rule: `Parry ${E.name} 10 times.`, art: artOf('ward'), xp: 80, need: 10, have: (v) => v.skills.parries },
    { key: 'hairs-breadth', name: 'Hair’s Breadth', rule: '100 perfect dodges.', emblem: 'flit', xp: 100, need: 100, have: (v) => v.skills.perfect },
    { key: 'fire-and-ice', name: 'Fire and Ice', rule: '25 thermal shocks.', art: artOf('frost'), xp: 80, need: 25, have: (v) => v.skills.thermal },
    { key: 'spoke', name: 'Spoke in the Wheel', rule: `Jam ${M.name}’s wheel 10 times.`, emblem: 'wheel', xp: 80, need: 10, have: (v) => v.skills.jams },
  ] },
  { id: 'sandbox', name: 'Sandbox', feats: [
    { key: 'grimoire', name: 'Whole Grimoire', rule: 'Cast every spell in the book.', emblem: 'book', xp: 100, need: all, have: (v) => v.spells.filter((s) => s.n > 0).length },
    { key: 'signature', name: 'Signature Hand', rule: 'Take one spell to Mastery V.', num: 'V', xp: 100, need: 5, have: (v) => v.tierMost },
    { key: 'two-skies', name: 'Two Skies', rule: `Win a clash of domains with ${nameOf('domain')}.`, art: artOf('domain'), xp: 100, have: (v) => v.skills.clashes },
    { key: 'keeper', name: 'Wheelkeeper', rule: `Finish the ritual and win ${M.name} to your side.`, emblem: 'bond', xp: 80, have: (v) => v.skills.rituals },
  ] },
  { id: 'duel', name: 'Duels', feats: [
    { key: 'first-blood', name: 'First Blood', rule: 'Beat another player in a duel.', emblem: 'staves', xp: 40, have: (v) => v.duels.w },
    { key: 'clean-sheet', name: 'Clean Sheet', rule: 'Beat a player without losing a round.', emblem: 'laurel', xp: 60, have: (v) => v.duels.clean },
    { key: 'hot-hand', name: 'Hot Hand', rule: 'Beat three players in a row.', num: 'III', xp: 80, need: 3, have: (v) => v.duels.best },
    { key: 'duelist', name: 'Duelist', rule: '25 duels won against players.', num: 'XXV', xp: 120, need: 25, have: (v) => v.duels.w },
  ] },
  // (only where there are boards to stand on: signed in, on Patch. profile.js `chapters` leaves it out elsewhere)
  { id: 'podium', name: 'Podium', patch: true, feats: [
    { key: 'podium-crown', name: 'Podium Crown', rule: 'Stand in the top three of a boss leaderboard.', emblem: 'crown', xp: 150, have: (v) => (v.crown ? 1 : 0) },
  ] },
];
export const FEATS = CHAPTERS.flatMap((c) => c.feats.map((f) => ({ ...f, patch: Boolean(c.patch) })));
/** What a feat wants, as a number. */
export const needOf = (f, v) => (typeof f.need === 'function' ? f.need(v) : f.need ?? 1);

/** The podium's places: [name, the crown's colour], first to third. */
export const PLACES = { 1: ['Gold', '#f4dca6'], 2: ['Silver', '#e4e9ef'], 3: ['Bronze', '#e2a874'] };
export const nth = (p) => `${p}${['th', 'st', 'nd', 'rd'][p] ?? 'th'}`;

/** A medallion: a painted one, or the plain one with its numeral or emblem (a podium's crown in its place's own metal). */
export const medal = (f, cls = '') => `<span class="smm${f.art ? '' : ' plain'}${f.place > 1 ? ` place-${f.place}` : ''}${cls ? ` ${cls}` : ''}"><img src="${f.art ?? 'ui/medal.webp'}" alt="" draggable="false">${f.emblem ? emblem(f.emblem, { colour: PLACES[f.place]?.[1] ?? '#f4dca6' }) : ''}${f.num ? `<span class="num">${f.num}</span>` : ''}</span>`;
/**
 * How a medallion sits, wherever it is drawn: its width is the element's, a numeral's size is `--num`. (public/ui/medal.webp's
 * dark well is round 50.2%, 51.4% of it, 30% across its radius; what is drawn in it is set on that, and its painted stars are
 * shaded over, so that the drawing is all there is in it.)
 */
export const MEDAL_CSS = `
  .smm { position: relative; display: inline-block; flex: none; aspect-ratio: 1; }
  .smm img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
  .smm.plain::after { content: ''; position: absolute; left: 20.7%; top: 21.9%; width: 59%; height: 59%; border-radius: 50%; background: radial-gradient(circle at 50% 42%, #2a2150 0, #191233 52%, #0f0a20 88%, transparent 100%); }
  .smm svg { position: absolute; z-index: 1; left: 27.2%; top: 28.4%; width: 46%; height: 46%; overflow: visible; }
  .smm .num { position: absolute; z-index: 1; left: 20.2%; top: 21.4%; width: 60%; height: 60%; display: flex; align-items: center; justify-content: center; font: var(--num, 2vh)/1 var(--f-name); letter-spacing: 0.02em; color: #f4dca6; }
  .smm.place-2 img { filter: grayscale(0.92) brightness(1.22); }
  .smm.place-3 img { filter: sepia(0.5) hue-rotate(-18deg) saturate(1.35) brightness(0.92); }
`;
/** The metal the great words and numerals of these pages are cut from. */
export const GILT = 'linear-gradient(180deg, #fff8dc 0%, #f3d58c 40%, #c99a45 78%, #8a6426 100%)';

/** A stylesheet of this module's (or a neighbour's) own, put in the page once. */
export function style(id, css) {
  if (document.getElementById(id)) return;
  const s = document.createElement('style'); s.id = id; s.textContent = css; document.head.appendChild(s);
}

// ---- the banner, and a new rank ----
// A feat earned: its medallion, its name and what it was worth, in the corner at the top right, for a few seconds. It takes
// no input and dims nothing. It waits its turn: `busy()` says whether something is going on it may not be laid over (a boss
// fought, a card, a cinematic, the Spellbook), and while that is so it is kept; several come one after another. If the
// HUD is hushed while one is up (body.hud-hush, combat-hud.js), it goes with the rest of the HUD.
//
// A new Wizard Rank has the middle of the view for a moment: the moon goes over the sun, and the rank's numeral is in it as
// the light breaks round it. (After Small Magic's own moment for a badge, upstream's src/badges.js.) It waits as a banner
// does, and for a lull besides (`lull`: over a game, nothing cast just now); what was won with it is said after it. A click,
// Space, Enter or Esc, or a pad's button (`skip`), puts it away once it has been up SKIP_AFTER ms; before that they do what
// they always do, and if what they do is to go into a fight, it is gone at once, and comes again after. (Over a game Space
// is a jump as well, still: `playing`. It is never in the way of being moved about.)
const SHOWN = 4800, GAP = 420, LOOK = 400, LEAD = 2300, RISEN = 6200, SAID = 1600, SKIP_AFTER = 700;
const TOAST_CSS = `
  #feat-toast { --u: max(1vh, 6.4px); position: fixed; right: calc(env(safe-area-inset-right, 0px) + max(3.4vh, 16px)); top: calc(env(safe-area-inset-top, 0px) + max(11vh, 64px)); z-index: 8; display: flex; align-items: center; gap: calc(var(--u) * 1.9); padding: calc(var(--u) * 1.3) calc(var(--u) * 4) calc(var(--u) * 1.3) calc(var(--u) * 1.6); max-width: min(58vh + 60px, calc(100vw - 32px)); box-sizing: border-box; pointer-events: none; color: #f6ead0; --num: calc(var(--u) * 3); opacity: 0; transform: translateX(calc(var(--u) * 3)); transition: opacity 0.3s ease, transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1); }
  #feat-toast[hidden] { display: none; }
  #feat-toast.on { opacity: 1; transform: none; }
  /* (ink cut by hand, with a hair of gold showing round it; and the candle the medallion is held to) */
  #feat-toast .cut { position: absolute; z-index: -1; inset: 0; background: linear-gradient(100deg, rgba(241, 217, 164, 0.75), rgba(241, 217, 164, 0.16) 46%, rgba(241, 217, 164, 0.4)); clip-path: polygon(calc(var(--u) * 0.7) 4%, 100% 0, calc(100% - var(--u) * 1.7) 97%, 0 100%); }
  #feat-toast .cut::before { content: ''; position: absolute; inset: 1px; background: radial-gradient(circle at calc(var(--u) * 6.6) 50%, rgba(255, 190, 96, 0.34) 0, rgba(255, 170, 80, 0.1) calc(var(--u) * 9), transparent calc(var(--u) * 17)), linear-gradient(100deg, #17102a, #0b0817 70%); clip-path: inherit; }
  #feat-toast .sweep { position: absolute; left: calc(var(--u) * 1.6); right: calc(var(--u) * 3.6); bottom: calc(var(--u) * 0.1); height: 2px; background: linear-gradient(90deg, rgba(255, 226, 160, 0.2), #ffe2a0); transform: scaleX(0); transform-origin: 0 50%; transition: transform 1s cubic-bezier(0.2, 0.7, 0.2, 1) 0.2s; }
  #feat-toast.on .sweep { transform: none; }
  #feat-toast .smm { width: calc(var(--u) * 10); filter: drop-shadow(0 0 calc(var(--u) * 1.3) rgba(255, 190, 100, 0.45)); transform: scale(0.9); transition: transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.08s; }
  #feat-toast.on .smm { transform: none; }
  #feat-toast small { display: block; font: max(1.8vh, 13px)/1.3 var(--f-book); color: #d8ccb2; }
  #feat-toast small:first-child { color: #f1d9a4; }
  #feat-toast b { display: block; margin: 0.05em 0 0.1em; font: max(3.3vh, 20px)/1.1 var(--f-name); letter-spacing: 0.01em; color: #fff6dc; }
  #feat-toast small em { margin-left: 0.3em; font-style: normal; white-space: nowrap; color: #ffe2a0; font-variant-numeric: lining-nums tabular-nums; }
  body.hud-hush #feat-toast, body.shot #feat-toast { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { #feat-toast, #feat-toast *, #feat-toast.on .smm { transition: opacity 0.2s; transform: none; } }
  ${MEDAL_CSS.replaceAll('.smm', '#feat-toast .smm')}
`;
const RISE_CSS = `
  #rank-up { --u: min(1vh, 1.5vw); position: fixed; inset: 0; z-index: 9; overflow: hidden; pointer-events: none; text-align: center; color: #f6ead0; animation: ru-in 0.5s ease both; transition: opacity 0.45s ease; }
  #rank-up.off { opacity: 0; transition-duration: 0.24s; }
  #rank-up .veil { position: absolute; inset: 0; background: radial-gradient(ellipse 72% 78% at 50% 44%, rgba(10, 7, 22, 0.9), rgba(10, 7, 22, 0.96) 100%); }
  /* (over a game going on, the meadow is left to be seen round it) */
  body:not(.menued, .titled, .covered) #rank-up .veil { background: radial-gradient(52vh 24vh at 50% 74%, rgba(10, 7, 22, 0.72), transparent), radial-gradient(ellipse min(80vh, 70vw) 62vh at 50% 52%, rgba(10, 7, 22, 0.84), rgba(10, 7, 22, 0.5) 58%, transparent); }
  #rank-up .sky { position: absolute; left: 50%; top: 39%; width: 0; height: 0; }
  #rank-up .sky > * { position: absolute; border-radius: 50%; }
  #rank-up .halo { inset: calc(var(--u) * -46); background: radial-gradient(closest-side, rgba(255, 206, 120, 0.5) 34%, rgba(255, 160, 70, 0.16) 52%, rgba(255, 140, 60, 0.05) 72%, transparent); animation: ru-flare 1.5s cubic-bezier(0.2, 0.7, 0.2, 1) 0.95s both; }
  #rank-up .rays { inset: calc(var(--u) * -40); background: repeating-conic-gradient(from 8deg, rgba(255, 226, 160, 0) 0deg, rgba(255, 226, 160, 0.2) 5deg, rgba(255, 226, 160, 0) 12deg, rgba(255, 226, 160, 0.1) 19deg, rgba(255, 226, 160, 0) 30deg); -webkit-mask-image: radial-gradient(closest-side, transparent 41%, #000 43%, transparent 92%); mask-image: radial-gradient(closest-side, transparent 41%, #000 43%, transparent 92%); animation: ru-flare 1.5s cubic-bezier(0.2, 0.7, 0.2, 1) 1.05s both, ru-turn 60s linear infinite; }
  #rank-up .sun { inset: calc(var(--u) * -17); background: radial-gradient(circle, #fff6d8 0, #ffd98a 58%, #f0a94a 100%); box-shadow: 0 0 calc(var(--u) * 5) rgba(255, 190, 96, 0.7); }
  #rank-up .moon { inset: calc(var(--u) * -16.6); background: radial-gradient(circle at 50% 40%, #1c1436 0, #0d091b 62%, #080512 100%); animation: ru-over 1s cubic-bezier(0.45, 0.05, 0.25, 1) 0.15s both; }
  #rank-up .num { left: 0; top: 0; transform: translate(-50%, -50%); padding: 0.1em 0.2em; border-radius: 0; font: calc(var(--u) * 19)/1 var(--f-name); letter-spacing: 0.02em; color: transparent; background: ${GILT}; -webkit-background-clip: text; background-clip: text; animation: ru-fade 0.7s ease 1s both; }
  #rank-up .words { position: absolute; left: 0; right: 0; top: calc(39% + var(--u) * 25); }
  #rank-up .words > * { display: block; animation: ru-rise 0.65s cubic-bezier(0.2, 0.7, 0.2, 1) 1.25s both; }
  #rank-up .words small { font: max(2.1vh, 14px)/1.3 var(--f-book); color: #d8ccb2; font-variant-numeric: lining-nums tabular-nums; }
  #rank-up .words b { padding: 0.04em 0 0.1em; font: calc(var(--u) * 8.6)/1.1 var(--f-name); letter-spacing: 0.015em; color: transparent; background: ${GILT}; -webkit-background-clip: text; background-clip: text; animation-delay: 1.35s; }
  #rank-up .words i { width: calc(var(--u) * 46); height: 1px; margin: calc(var(--u) * 1.2) auto calc(var(--u) * 1.8); position: relative; background: linear-gradient(90deg, transparent, rgba(241, 217, 164, 0.6) 30%, rgba(241, 217, 164, 0.6) 70%, transparent); animation: ru-rule 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 1.5s both; }
  #rank-up .words i::after { content: ''; position: absolute; left: 50%; top: 50%; width: calc(var(--u) * 1); height: calc(var(--u) * 1); margin: calc(var(--u) * -0.5); background: #ffe2a0; transform: rotate(45deg); }
  #rank-up .words i + small { animation-delay: 1.65s; }
  body.shot #rank-up { display: none; }
  @keyframes ru-in { from { opacity: 0; } }
  @keyframes ru-fade { from { opacity: 0; } }
  @keyframes ru-flare { from { opacity: 0; scale: 0.62; } 45% { opacity: 1; } }
  @keyframes ru-turn { to { rotate: 1turn; } }
  @keyframes ru-over { from { transform: translate(calc(var(--u) * 34), calc(var(--u) * -15)); } }
  @keyframes ru-rise { from { opacity: 0; transform: translateY(calc(var(--u) * 2)); } }
  @keyframes ru-rule { from { transform: scaleX(0); } }
  @media (prefers-reduced-motion: reduce) { #rank-up .sky > *, #rank-up .words > * { animation: none !important; } }
`;
const KEYS = new Set(['Space', 'Enter', 'NumpadEnter', 'Escape']);
/**
 * `busy()`: whether a banner must wait; `lull()`: whether a new rank may have the middle of the view;
 * `playing()`: whether it is over a game, not a menu; `hear(what)`: told as one
 * comes up ('feat' or 'rank'), for its sound; `hailed(i)`: told that a rank (by its place) has been said.
 * Gives { show(feats), rise(rank), skip(), waiting, up, rising }.
 */
export function createFeatToast({ busy = () => false, lull = () => true, playing = () => false, hear = () => {}, hailed = () => {} } = {}) {
  const queue = [];
  let el = null, timer = 0, up = null, rank = null, due = 0, hail = null;
  const wait = (ms = LOOK) => { timer = setTimeout(next, ms); };
  // (asked again a few times a second, and only while one is waiting: nothing runs when there is nothing to say)
  function next() {
    timer = 0; up = null;
    if (!queue.length && !rank) { if (el) el.hidden = true; return; }
    if (busy()) return wait();
    if (rank) { if (performance.now() < due || !lull()) return wait(); if (el) el.hidden = true; return risen(); }
    const f = up = queue.shift();
    if (!el) { style('feat-toast-css', TOAST_CSS); el = document.createElement('div'); el.id = 'feat-toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.hidden = false;
    el.innerHTML = `<span class="cut"></span>${medal(f)}<span><small>${f.place ? `${PLACES[f.place][0]}: feat earned` : 'Feat earned'}</small><b>${f.name}</b><small>${f.rule}<em>+${f.xp} XP</em></small></span><span class="sweep"></span>`;
    void el.offsetWidth; el.classList.add('on'); hear('feat');
    timer = setTimeout(() => { el.classList.remove('on'); wait(GAP); }, SHOWN);
  }
  function risen() {
    const r = rank, at = performance.now(), box = document.createElement('div'); rank = null;
    style('rank-up-css', RISE_CSS);
    box.id = 'rank-up'; box.setAttribute('role', 'status');
    box.innerHTML = `<span class="veil"></span><span class="sky"><span class="halo"></span><span class="rays"></span><span class="sun"></span><span class="moon"></span><span class="num">${r.numeral}</span></span><span class="words"><small>A new Wizard Rank</small><b>${r.name}</b><i></i><small>${r.next ? `${r.next.name} at ${r.next.at.toLocaleString('en-GB')} XP` : 'There is none above it'}</small></span>`;
    document.body.appendChild(box); hear('rank');
    const open = () => performance.now() - at >= SKIP_AFTER;
    const end = () => {
      clearInterval(watch); clearTimeout(done); for (const k of ['pointerdown', 'mousedown', 'keydown']) removeEventListener(k, skip, true);
      hail = null; box.classList.add('off'); setTimeout(() => box.remove(), 460);
      // (cut short before it could be read: it is still to be said)
      if (performance.now() - at < SAID && busy()) { if (!rank || rank.i < r.i) rank = r; } else hailed(r.i);
      wait(GAP);
    };
    const skip = (e) => {
      if ((e.type === 'keydown' && !KEYS.has(e.code)) || !open()) return;
      if (!(e.code === 'Space' && playing())) { e.preventDefault(); e.stopImmediatePropagation(); }
      end();
    };
    // (once a press would put it away, the press is its own: what is under it is not pressed too)
    const watch = setInterval(() => { if (busy()) end(); else if (open()) box.style.pointerEvents = 'auto'; }, 100), done = setTimeout(end, RISEN);
    box.addEventListener('click', (e) => e.stopPropagation());
    for (const k of ['pointerdown', 'mousedown', 'keydown']) addEventListener(k, skip, true);
    hail = { i: r.i, skip() { if (open()) end(); return true; } };
  }
  return {
    // (a moment is left for the new rank they may have brought, which is said before them)
    show(feats) { queue.push(...feats); if (!timer && !hail) wait(60); },
    /** A new rank ({ i, numeral, name, next }, profile.js `rank`): the highest told of is the one said. */
    rise(r) { if ((rank ?? hail ?? { i: -1 }).i >= r.i) return; if (!rank) due = performance.now() + LEAD; rank = r; if (!timer && !hail) wait(); },
    /** A pad's button, while a new rank is up: whether it was taken by that. */
    skip() { return hail?.skip() ?? false; },
    get waiting() { return queue.length; }, get up() { return up?.key ?? null; }, get rising() { return Boolean(hail); },
  };
}
