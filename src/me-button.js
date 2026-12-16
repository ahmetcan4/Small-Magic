// You, at the top right of the title: your face (your picture, signed in on Patch; else the Warden's hood), the numeral of
// your Wizard Rank under it, and a way to your profile (profile-ui.js). While you stand on a podium of the bosses'
// leaderboards, the crown of the best place you hold sits on it; a small gold light is a feat you have won and not looked at.
// Only on the title's first page (the stylesheet says so): it is never over a game, nor over another page.
// (After Small Magic's own, upstream's src/me-button.js.)
import { emblem, nth, style, PLACES } from './feats.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** A player's Patch username without a leading `@`, or ''. */
export const handleOf = (p) => String(p?.handle ?? p?.username ?? '').trim().replace(/^@+/, '');
/** A player's display name (falling back to `@handle`, then 'You'). */
export const labelOf = (p) => {
  const n = String(p?.name ?? p?.display_name ?? '').trim();
  if (n) return n;
  const h = handleOf(p);
  return h ? `@${h}` : 'You';
};
/** A player's avatar URL across Patch's shapes, or ''. */
export const picOf = (p) => {
  const u = String(p?.picture ?? p?.avatar ?? p?.avatar_url ?? p?.image ?? '').trim();
  return u && !/^(javascript|vbscript|file):/i.test(u) ? u : '';
};
/** The Warden's hood: cloth in ink with its edge gilt, nothing to be seen in it but the eyes, and the clasp at the throat. */
const HOOD = '<svg class="hood" viewBox="-50 -50 100 100" aria-hidden="true"><path d="M-52 54C-48 37 -35 31 -27 23C-34 6 -31 -19 -14 -33C-8 -38 -1 -41 6 -44C5 -39 7 -35 12 -31C30 -17 34 6 27 23C35 31 48 37 52 54Z" fill="#241b40" stroke="#e8c98a" stroke-width="2" stroke-linejoin="round"/><path d="M1 -24C-15 -18 -21 -2 -18 11C-15 23 -7 29 0 32C7 29 15 23 18 11C21 -2 15 -18 1 -24Z" fill="#07050f" stroke="#e8c98a" stroke-width="1.3"/><path d="M-27 23C-20 35 -10 41 0 43C10 41 20 35 27 23M-40 41C-30 39 -22 41 -16 47M40 41C30 39 22 41 16 47M-24 -12C-28 -2 -28 8 -25 17M25 -10C28 0 28 9 25 17" fill="none" stroke="#e8c98a" stroke-width="1.3" stroke-linecap="round" opacity="0.62"/><path d="M-11.5 2L-3.6 6.4M11.5 2L3.6 6.4" stroke="#ffb84a" stroke-width="7" stroke-linecap="round" opacity="0.28"/><path d="M-11 2.4L-4 6.2M11 2.4L4 6.2" stroke="#fff0c4" stroke-width="2.8" stroke-linecap="round"/><path d="M0 37L5 43L0 49L-5 43Z" fill="#ffe2a0"/></svg>';

/** A player's face: their picture as Patch has it, else the first letter of their name; a guest's is the Warden's hood. */
export function face(p) {
  if (!p) return `<span class="face">${HOOD}</span>`;
  const name = labelOf(p), pic = picOf(p), hue = [...name].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 360, 7);
  const first = [...name.replace(/^@+/, '')][0] ?? '?';
  const letter = `<b>${esc(first.toUpperCase())}</b>`;
  // (the letter is under the picture: a picture that does not come takes itself away, `mend`)
  return `<span class="face" style="--hue:${hue}">${letter}${pic ? `<img src="${esc(pic)}" alt="" draggable="false" referrerpolicy="no-referrer">` : ''}</span>`;
}
/** A picture that does not come leaves the letter. */
export const mend = (root) => { for (const img of root.querySelectorAll('.face img')) img.addEventListener('error', () => img.remove(), { once: true }); };
/** The crown of a podium place. */
export const crown = (c, cls) => emblem('crown', { cls, width: 1.9, colour: PLACES[c.place][1], label: `${nth(c.place)} on ${c.name}` });

/** How a face sits: as large as its `--f`, in two hairs of gold with ink between them. */
export const FACE_CSS = `
  .face { position: relative; display: grid; place-items: center; width: var(--f); height: var(--f); border-radius: 50%; overflow: hidden; background: radial-gradient(circle at 50% 30%, #3a2c5e 0, #1a1233 58%, #0d0919 100%); }
  .face[style] { background: radial-gradient(circle at 50% 24%, hsl(var(--hue) 34% 36%), hsl(var(--hue) 34% 17%) 78%); }
  .face::after { content: ''; position: absolute; inset: 0; border-radius: 50%; box-shadow: inset 0 0 0 max(1.5px, calc(var(--f) * 0.016)) #e8c98a, inset 0 0 0 calc(var(--f) * 0.05) #0d0919, inset 0 0 0 calc(var(--f) * 0.05 + 1px) rgba(241, 217, 164, 0.42), inset 0 calc(var(--f) * 0.1) calc(var(--f) * 0.2) rgba(8, 5, 18, 0.5); }
  .face b { font: calc(var(--f) * 0.5)/1 var(--f-name); font-weight: normal; color: #f6ead0; }
  .face img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .face svg { position: absolute; left: 11%; top: 15%; width: 78%; height: 78%; overflow: visible; }
`;
const CSS = `
  #lobby #me { all: unset; display: none; --f: max(5.8vh, 44px); position: absolute; z-index: 3; top: calc(env(safe-area-inset-top, 0px) + max(3.4vh, 16px)); right: calc(env(safe-area-inset-right, 0px) + max(4.2vh, 16px)); border-radius: 50%; cursor: pointer; touch-action: manipulation; transition: transform 0.2s cubic-bezier(0.2, 0.7, 0.2, 1); }
  #lobby[data-page="main"]:not(.in) #me { display: block; }
  /* (a candle behind it: faint, and up when it is pointed at) */
  #lobby #me::before { content: ''; position: absolute; z-index: -1; inset: calc(var(--f) * -0.5); width: auto; height: auto; margin: 0; border-radius: 50%; transform: none; background: radial-gradient(closest-side, rgba(10, 7, 22, 0.72) 52%, rgba(10, 7, 22, 0.28) 74%, transparent); box-shadow: none; }
  #lobby #me::after { content: ''; position: absolute; z-index: -1; inset: calc(var(--f) * -0.42); border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 200, 112, 0.75) 50%, rgba(255, 180, 90, 0.18) 72%, transparent); opacity: 0.35; transition: opacity 0.2s; }
  #lobby #me:hover, #lobby #me:focus-visible { transform: scale(1.05); }
  #lobby #me:hover::after, #lobby #me:focus-visible::after { opacity: 0.95; }
  #lobby #me .rank { position: absolute; left: 50%; bottom: calc(var(--f) * -0.2); transform: translateX(-50%); min-width: 1.1em; padding: 0.1em 0.62em 0.14em; background: linear-gradient(180deg, #ffe9b8, #d9ac58); clip-path: polygon(0.5em 0, calc(100% - 0.5em) 0, 100% 50%, calc(100% - 0.5em) 100%, 0.5em 100%, 0 50%); font: max(1.75vh, 13px)/1.15 var(--f-name); letter-spacing: 0.05em; text-indent: 0.05em; text-align: center; color: #1a1126; text-shadow: none; }
  #lobby #me .worn { position: absolute; left: 50%; top: calc(var(--f) * -0.42); width: calc(var(--f) * 0.66); height: calc(var(--f) * 0.66); transform: translateX(-8%) rotate(15deg); overflow: visible; filter: drop-shadow(0 1px 1px rgba(8, 4, 14, 0.95)) drop-shadow(0 0 calc(var(--f) * 0.11) rgba(255, 190, 96, 0.75)); }
  #lobby #me .new { position: absolute; left: calc(var(--f) * -0.02); top: calc(var(--f) * 0.04); width: calc(var(--f) * 0.2); height: calc(var(--f) * 0.2); transform: rotate(45deg); background: linear-gradient(135deg, #fff6d8, #f0b858); box-shadow: 0 0 0 2px #0c0a18; }
  #lobby #me .new::after { content: ''; position: absolute; inset: -90%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 206, 120, 0.85), transparent); animation: me-breathe 2.6s ease-in-out infinite; z-index: -1; }
  @keyframes me-breathe { 0%, 100% { opacity: 0.25; transform: scale(0.75); } 50% { opacity: 1; transform: scale(1.1); } }
  @media (prefers-reduced-motion: reduce) { #lobby #me { transition: none; } #lobby #me:is(:hover, :focus-visible) { transform: none; } #lobby #me .new::after { animation: none; } }
  ${FACE_CSS.replaceAll('.face', '#lobby #me .face')}
`;

/** `root`: the title's menu; `profile`: profile.js; `open()`: the profile is asked for. */
export function createMeButton({ root, profile, open }) {
  style('me-css', CSS);
  const el = document.createElement('button'); el.id = 'me'; el.type = 'button';
  // (the menu under it takes a click as its own choice, and the arrows and Enter: Profile is a line there, for those)
  el.tabIndex = -1;
  el.addEventListener('click', (e) => { e.stopPropagation(); open(); });
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.appendChild(el);
  let was = '';
  function draw() {
    const p = profile.player, r = profile.rank, held = profile.crowns[0], fresh = profile.unseen;
    const html = `${face(p)}${held ? crown(held, 'worn') : ''}${fresh ? '<span class="new"></span>' : ''}<span class="rank">${r.numeral}</span>`;
    if (html === was) return;
    was = html; el.innerHTML = html; mend(el);
    const h = handleOf(p), nm = p ? labelOf(p) : 'Guest';
    el.title = `${nm}${h && nm.toLowerCase() !== `@${h.toLowerCase()}` ? ` (@${h})` : ''}, ${r.name}`;
    el.setAttribute('aria-label', `Your profile: ${r.name}${fresh ? `, ${fresh} new ${fresh === 1 ? 'feat' : 'feats'}` : ''}`);
  }
  draw(); profile.onChange(draw);
  return { el, draw };
}
