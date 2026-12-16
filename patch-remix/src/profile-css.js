// How the profile looks (profile-ui.js): put in the page the first time it is opened.
//
// It is in the hand of the Bosses page and the Duel Loadout: names in Fell, the rest in Alegreya, cream on night with gold only
// on what has been earned or is in hand. Ink is cut by hand into slabs (`.slab`), gold is drawn in hairs, and a count of
// things is a row of diamonds. What is earned has a candle behind it; what is not is put back in the dark.
//
// `--u` is what everything here is measured in: a hundredth of the view's height where there is the width for it, and on a
// phone no smaller than a finger wants. Words are never under 13 px. Only transform and opacity are ever moved.
import { GILT, MEDAL_CSS } from './feats.js';
import { FACE_CSS } from './me-button.js';

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 0.9 0 0 0 0 0.7 0 0 0 1.4 -0.2'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23g)'/%3E%3C/svg%3E")`;
/** A hair of gold drawn in a circle, so many `--u` across its radius, round the face on the first tab. */
const ring = (r, a) => `radial-gradient(circle at var(--rx) var(--ry), transparent calc(var(--u) * ${r} - 1px), rgba(241, 217, 164, ${a}) calc(var(--u) * ${r}), transparent calc(var(--u) * ${r} + 1.2px))`;

export const PROFILE_CSS = `
  #lobby[data-page="profile"] .col { display: none; }
  #lobby[data-page="profile"]::before { background: #0a0714; }
  body #lobby[data-page="profile"] .foot { left: auto; right: min(9vh, 6vw); bottom: 3.6vh; text-align: right; opacity: 0.6; font-size: max(13px, calc(var(--u) * 1.8)); z-index: 1; }
  #profile { --u: max(min(1vh, 0.62vw), 4.4px); --gold: #ffe2a0; --hair: rgba(241, 217, 164, 0.22); --gilt: ${GILT}; --ease: cubic-bezier(0.2, 0.7, 0.2, 1);
    position: absolute; inset: 0; isolation: isolate; box-sizing: border-box; padding: 4.2vh min(9vh, 6vw) 2.6vh; display: flex; flex-direction: column; color: #f6ead0; text-shadow: none; }
  #profile[hidden] { display: none; }
  /* The dusk behind it: a candle high on the left, the night at its edges, the hairs of an astrolabe round the light, and the grain of the page */
  #profile .dusk { --rx: calc(min(9vh, 6vw) + var(--u) * 9); --ry: calc(4.2vh + var(--u) * 21); position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none;
    background: ${ring(26, 0.1)}, ${ring(44, 0.075)}, ${ring(45, 0.05)}, ${ring(74, 0.05)}, radial-gradient(90vh 76vh at 19% 22%, rgba(214, 140, 62, 0.2), rgba(150, 84, 62, 0.09) 46%, transparent 76%), radial-gradient(120vh 90vh at 88% 96%, rgba(64, 52, 128, 0.26), transparent 72%), radial-gradient(ellipse at 50% 46%, transparent 46%, rgba(4, 2, 10, 0.72) 100%); }
  #profile .dusk::after { content: ''; position: absolute; inset: 0; opacity: 0.05; background: ${GRAIN}; }
  #lobby #profile :is(h2, h3, h4, p, dl, dd, dt) { margin: 0; max-width: none; font-weight: normal; letter-spacing: normal; text-transform: none; opacity: 1; text-shadow: none; }
  #lobby #profile button { all: unset; box-sizing: border-box; cursor: pointer; position: relative; color: inherit; touch-action: manipulation; }
  #lobby #profile button::before { content: none; }
  #lobby #profile :is(strong, b, em, i) { font-weight: normal; font-style: normal; }
  #profile .gilt { color: transparent; background: var(--gilt); -webkit-background-clip: text; background-clip: text; }
  #lobby #profile .tx { font: max(13px, calc(var(--u) * 2))/1.45 var(--f-book); color: #d8ccb2; min-height: 0; }
  #lobby #profile :is(.no, .no *) { font-variant-numeric: lining-nums tabular-nums !important; }

  /* ---- along the top, and the foot ---- */
  #lobby #profile .pf-tabs { flex: none; display: flex; align-items: baseline; gap: calc(var(--u) * 5); padding-bottom: calc(var(--u) * 1.3); border-bottom: 1px solid var(--hair); }
  #lobby #profile .pf-tabs button { padding: 0.4vh 0; font: max(22px, calc(var(--u) * 4.2))/1.15 var(--f-name); letter-spacing: 0.01em; color: #a29bab; transition: color 0.16s; }
  #lobby #profile .pf-tabs button:is(:hover, :focus-visible) { color: #f1e4c8; }
  #lobby #profile .pf-tabs button::after { content: ''; position: absolute; left: 0; right: 0; bottom: calc(var(--u) * -1.3 - 2px); height: 3px; background: linear-gradient(90deg, #ffe2a0, #d9a650); clip-path: polygon(0 34%, 100% 0, calc(100% - 4px) 100%, 3px 82%); transform: scaleX(0); transform-origin: 100% 50%; transition: transform 0.32s var(--ease); }
  #lobby #profile .pf-tabs button[aria-selected="true"] { color: #fff6dc; }
  #lobby #profile .pf-tabs button[aria-selected="true"]::after { transform: none; transform-origin: 0 50%; }
  #lobby #profile .pf-tabs small { margin: 0 0 0 0.5em; font: max(13px, calc(var(--u) * 2))/1 var(--f-book); letter-spacing: 0; color: #b9b2a3; font-variant-numeric: lining-nums tabular-nums; opacity: 1; }
  #lobby #profile .pf-inspect-title { display: none; padding: 0.4vh 0; font: max(22px, calc(var(--u) * 4.2))/1.15 var(--f-name); letter-spacing: 0.01em; color: #fff6dc; }
  #lobby #profile.inspecting .pf-tabs button { display: none; }
  #lobby #profile.inspecting .pf-inspect-title { display: inline-block; }
  #lobby #profile .pf-scroll { --ft: calc(var(--u) * 1.6); --fb: 0px; flex: 1 1 auto; min-height: 0; margin: 0 calc(var(--u) * -2) 0 calc(min(9vh, 6vw) * -1); padding: calc(var(--u) * 3) calc(var(--u) * 2) calc(var(--u) * 3) min(9vh, 6vw); overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(241, 217, 164, 0.4) transparent; outline: none; -webkit-mask-image: linear-gradient(transparent 0, #000 var(--ft), #000 calc(100% - var(--fb)), transparent 100%); mask-image: linear-gradient(transparent 0, #000 var(--ft), #000 calc(100% - var(--fb)), transparent 100%); }
  #lobby #profile .pf-scroll.up { --ft: calc(var(--u) * 5); }
  #lobby #profile .pf-scroll.down { --fb: calc(var(--u) * 7); }
  #lobby #profile .pf-foot { flex: none; padding-top: calc(var(--u) * 0.8); }
  #lobby #profile .pf-foot button { margin-left: -1.5vh; padding: 0.6vh 1.5vh 0.8vh; font: max(15px, calc(var(--u) * 2.6))/1.2 var(--f-name); letter-spacing: 0.02em; z-index: 0; transition: color 0.15s; }
  #lobby #profile :is(.pf-foot button, .pf-pick button)::after { content: ''; position: absolute; z-index: -1; inset: 0; background: #ffe2a0; clip-path: polygon(0.4vh 10%, 100% 4%, calc(100% - 0.5vh) 92%, 0 97%); transform: scaleX(0); transform-origin: 100% 50%; transition: transform 0.24s var(--ease); }
  #lobby #profile .pf-foot button:is(:hover, :focus-visible) { color: #17111f; }
  #lobby #profile :is(.pf-foot button:hover, .pf-foot button:focus-visible, .pf-pick button[aria-pressed="true"])::after { transform: none; transform-origin: 0 50%; }
  #lobby #profile .pf-link { display: inline; text-decoration: none; color: var(--gold); border-bottom: 1px solid rgba(255, 226, 160, 0.6); transition: border-color 0.14s, color 0.14s; }
  #lobby #profile .pf-link:is(:hover, :focus-visible) { color: #fff6dc; border-bottom-color: #fff6dc; }

  /* ---- what is used on all three ---- */
  /* a bar: a hair of gold run along it as far as it has come, a lit diamond at its end */
  #lobby #profile .bar { --at: var(--gold); display: block; position: relative; height: 3px; clip-path: inset(-12px -12px -12px 0); }
  #lobby #profile .bar::before { content: ''; position: absolute; left: 0; right: 0; top: 1px; height: 1px; background: rgba(241, 217, 164, 0.3); }
  #lobby #profile .bar i { position: absolute; inset: 0; transform: translateX(calc((var(--k) - 1) * 100%)); background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--at) 55%, transparent) 40%, var(--at)); }
  #lobby #profile .bar i::after { content: ''; position: absolute; right: -4px; top: -2.5px; width: 8px; height: 8px; background: color-mix(in srgb, var(--at) 45%, #fffaf0); transform: rotate(45deg); box-shadow: 0 0 9px 2px color-mix(in srgb, var(--at) 70%, transparent); }
  #lobby #profile .bar.nil i { display: none; }
  /* diamonds: as many lit as have been reached */
  #lobby #profile .pips { display: flex; gap: calc(var(--u) * 1.15); padding: 2px 0 2px 3px; }
  #lobby #profile .pips i { width: max(7px, calc(var(--u) * 1.05)); height: max(7px, calc(var(--u) * 1.05)); box-sizing: border-box; border: 1px solid rgba(241, 217, 164, 0.45); transform: rotate(45deg); }
  #lobby #profile .pips i.on { border-color: transparent; background: linear-gradient(135deg, #fff3cf, #d9a650); }
  #lobby #profile .pips i.now { box-shadow: 0 0 calc(var(--u) * 1.1) rgba(255, 200, 110, 0.75); }
  /* a slab of ink, cut by hand, with a hair of something showing round it */
  #lobby #profile .slab { position: relative; z-index: 0; }
  #lobby #profile .slab > .cut { --edge: rgba(241, 217, 164, 0.2); position: absolute; z-index: -1; inset: 0; overflow: hidden; background: var(--edge); clip-path: var(--clip); }
  #lobby #profile .slab > .cut::after { content: ''; position: absolute; inset: 1px; background: var(--ink); clip-path: inherit; }
  #lobby #profile h3 { font: max(20px, calc(var(--u) * 3.3))/1.15 var(--f-name); color: #f6ead0; }
  /* a heading, its count, and a rule under way with it */
  #lobby #profile .hd { display: flex; align-items: baseline; gap: calc(var(--u) * 1.8); margin: calc(var(--u) * 5) 0 calc(var(--u) * 2.2); }
  #lobby #profile .hd > span:not(.bar) { font: max(14px, calc(var(--u) * 2.1))/1 var(--f-book); color: #d8ccb2; white-space: nowrap; }
  #lobby #profile .hd .bar { flex: 1 1 auto; align-self: center; margin-top: 0.4em; }

  /* ---- Profile: who, down the left ---- */
  #lobby #profile .you { display: grid; grid-template-columns: calc(var(--u) * 41) minmax(0, calc(var(--u) * 124)); gap: calc(var(--u) * 6); align-items: start; }
  #lobby #profile .id { display: flex; align-items: center; gap: calc(var(--u) * 3); padding: calc(var(--u) * 2) 0 0 calc(var(--u) * 1); }
  #lobby #profile .crest { --f: calc(var(--u) * 16); position: relative; flex: none; }
  /* (the light round it: an eclipse's, its streamers the longest left and right) */
  #lobby #profile .crest::before { content: ''; position: absolute; z-index: -1; inset: calc(var(--f) * -0.42); border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 224, 160, 0.95) 53%, rgba(255, 184, 92, 0.34) 61%, rgba(255, 150, 70, 0.1) 80%, transparent); }
  #lobby #profile .crest::after { content: ''; position: absolute; z-index: -1; inset: calc(var(--f) * -0.46) calc(var(--f) * -1.1); background: conic-gradient(from 0deg, transparent 0deg, rgba(255, 216, 150, 0.16) 24deg, transparent 41deg, transparent 58deg, rgba(255, 216, 150, 0.34) 84deg, transparent 112deg, rgba(255, 216, 150, 0.14) 142deg, transparent 160deg, transparent 204deg, rgba(255, 216, 150, 0.18) 222deg, transparent 240deg, rgba(255, 216, 150, 0.34) 272deg, transparent 299deg, rgba(255, 216, 150, 0.12) 328deg, transparent 350deg); -webkit-mask-image: radial-gradient(closest-side, #000 40%, transparent 96%); mask-image: radial-gradient(closest-side, #000 40%, transparent 96%); }
  #lobby #profile .crest .face { box-shadow: 0 0 0 max(0.2vh, 2px) #0b0817; }
  #lobby #profile .crest .worn { position: absolute; left: 54%; top: calc(var(--f) * -0.34); width: calc(var(--f) * 0.56); height: calc(var(--f) * 0.56); transform: rotate(15deg); overflow: visible; filter: drop-shadow(0 2px 2px rgba(8, 4, 14, 0.95)) drop-shadow(0 0 calc(var(--u) * 1.4) rgba(255, 190, 96, 0.6)); }
  #lobby #profile .name { font: max(23px, calc(var(--u) * 4.4))/1.05 var(--f-name); color: #fff6dc; overflow-wrap: anywhere; }
  #lobby #profile .name.long { font-size: max(19px, calc(var(--u) * 3.2)); }
  #lobby #profile .handle { margin-top: 0.25em; font: max(13px, calc(var(--u) * 2))/1.25 var(--f-book); color: #f1d9a4; opacity: 0.88; overflow-wrap: anywhere; }
  #lobby #profile .other-meta { margin-top: calc(var(--u) * 3.4); padding-top: calc(var(--u) * 2.4); border-top: 1px solid var(--hair); }
  #lobby #profile .id .tx { margin-top: 0.3em; line-height: 1.3; }
  #lobby #profile .held { display: grid; gap: 0.35em; margin-top: 0.5em; }
  #lobby #profile .held p { display: flex; align-items: center; gap: 0.5em; font: max(13px, calc(var(--u) * 1.9))/1.25 var(--f-book); color: #f1e4c8; }
  #lobby #profile .held svg { width: 1.5em; height: 1.5em; flex: none; overflow: visible; }
  #lobby #profile .rank { margin-top: calc(var(--u) * 4.4); }
  #lobby #profile .rank > div { display: flex; align-items: center; gap: calc(var(--u) * 2.4); }
  #lobby #profile .rank .num { flex: none; margin: 0 0 0 -0.04em; padding: 0.02em 0.06em 0.06em 0.04em; font: calc(var(--u) * 17)/0.9 var(--f-name); letter-spacing: -0.01em; filter: drop-shadow(0 0 calc(var(--u) * 1.8) rgba(255, 180, 84, 0.26)); }
  #lobby #profile .rank h3 { margin: 0 0 0.3em; font-size: max(22px, calc(var(--u) * 4.4)); line-height: 1; color: #fff6dc; }
  #lobby #profile .rank .bar { margin-top: calc(var(--u) * 2.2); }
  #lobby #profile .rank .xp { display: flex; justify-content: space-between; gap: 1em; margin-top: calc(var(--u) * 1.4); font: max(13px, calc(var(--u) * 2))/1.3 var(--f-book); color: #d8ccb2; }
  #lobby #profile .rank .xp b { color: #fff6dc; }
  #lobby #profile .sig { display: flex; align-items: center; gap: calc(var(--u) * 2.6); margin-top: calc(var(--u) * 4); padding-top: calc(var(--u) * 2.6); border-top: 1px solid var(--hair); }
  /* (a spell's medallion, on the light of its own colour, its mastery sealed on its rim) */
  #lobby #profile .spell { --w: calc(var(--u) * 14); --b: max(17px, calc(var(--w) * 0.2)); position: relative; z-index: 0; flex: none; width: var(--w); height: var(--w); }
  #lobby #profile .spell::before { content: ''; position: absolute; z-index: -1; inset: -42%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--c) 72%, transparent) 30%, color-mix(in srgb, var(--c) 24%, transparent) 62%, transparent); opacity: var(--lit, 0.8); }
  #lobby #profile .spell img { display: block; width: 100%; height: 100%; }
  #lobby #profile .spell b { position: absolute; z-index: 1; left: 50%; bottom: calc(var(--b) * -0.4); height: var(--b); min-width: 1.2em; padding: 0 0.62em; transform: translateX(-50%); font: max(13px, calc(var(--b) * 0.76))/var(--b) var(--f-name); letter-spacing: 0.04em; text-indent: 0.04em; text-align: center; color: #1a1126; }
  #lobby #profile .spell b::before, #lobby #profile .spell b::after { content: ''; position: absolute; z-index: -1; inset: 0; background: linear-gradient(180deg, #fff0c8, #d9a650); clip-path: polygon(0.5em 0, calc(100% - 0.5em) 0, 100% 50%, calc(100% - 0.5em) 100%, 0.5em 100%, 0 50%); }
  #lobby #profile .spell b::after { z-index: -2; inset: -2px -3px; background: #0f0a20; }
  #lobby #profile .sig p:first-child { color: #f1d9a4; }
  #lobby #profile .sig h3 { margin: 0.05em 0 0.18em; font-size: max(20px, calc(var(--u) * 3.4)); color: #fff6dc; }
  #lobby #profile .guest { margin-top: calc(var(--u) * 3.4); }

  /* ---- each boss, on his slab ---- */
  #lobby #profile .plq { --clip: polygon(calc(var(--u) * 0.9) 2%, 100% 0, calc(100% - var(--u) * 2.4) 98%, 0 100%); --ink: linear-gradient(96deg, rgba(30, 21, 52, 0.97) 0, rgba(17, 12, 32, 0.98) 46%, rgba(10, 7, 20, 0.98)); min-height: calc(var(--u) * 16.2); display: grid; grid-template-columns: calc(var(--u) * 27) minmax(0, 1fr); align-items: center; padding: calc(var(--u) * 1.4) calc(var(--u) * 3) calc(var(--u) * 1.4) calc(var(--u) * 3.4); box-sizing: border-box; }
  #lobby #profile .plq + .plq { margin-top: calc(var(--u) * 1.3); }
  #lobby #profile .plq > .cut { --edge: linear-gradient(90deg, rgba(241, 217, 164, 0.42), rgba(241, 217, 164, 0.12) 50%, color-mix(in srgb, var(--c) 55%, transparent)); }
  #lobby #profile .plq .loom { position: absolute; z-index: 1; inset: 1px; overflow: hidden; clip-path: inherit; background: radial-gradient(circle at 84% 46%, color-mix(in srgb, var(--c) 34%, transparent) 0, transparent calc(var(--u) * 30)); }
  #lobby #profile .plq .loom img { position: absolute; right: var(--x); top: var(--y); height: var(--h); aspect-ratio: 1; filter: var(--look); -webkit-mask-image: linear-gradient(90deg, transparent 10%, #000 44%); mask-image: linear-gradient(90deg, transparent 10%, #000 44%); }
  #lobby #profile .plq .loom::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, rgba(10, 7, 20, 0.7), transparent 40%), linear-gradient(90deg, rgba(14, 10, 28, 0.9) 34%, rgba(14, 10, 28, 0.5) 74%, transparent 84%); }
  /* (not beaten yet: the shape of him, and no more) */
  #lobby #profile .plq.dark .loom img { filter: brightness(0) drop-shadow(0 0 5px color-mix(in srgb, var(--c) 85%, transparent)); opacity: 0.85; }
  #lobby #profile .plq.dark > .cut { --edge: rgba(241, 217, 164, 0.17); }
  #lobby #profile .plq.dark .loom { opacity: 0.75; }
  #lobby #profile .plq h3 { font-size: max(25px, calc(var(--u) * 4.9)); line-height: 1; color: #fff6dc; }
  #lobby #profile .plq.dark h3 { color: #cfc6bb; }
  #lobby #profile .plq .ep { margin-top: 0.25em; font: italic max(14px, calc(var(--u) * 2.2))/1.2 var(--f-name); color: #f1d9a4; }
  #lobby #profile .plq.s > .cut { --edge: linear-gradient(90deg, #e8c07a, rgba(241, 217, 164, 0.34) 40%, #ffd68a); }
  #lobby #profile .plq.s > .cut::before { content: ''; position: absolute; z-index: 0; top: 0; bottom: 0; left: 0; width: 34%; background: linear-gradient(100deg, transparent, #fffbe9 50%, transparent); transform: translateX(-110%); animation: pf-glint 6.5s ease-in-out calc(1.2s + var(--i) * 0.5s) infinite; }
  #lobby #profile .seals { display: grid; grid-template-columns: repeat(3, minmax(0, calc(var(--u) * 19.4))); }
  /* a difficulty: its grade pressed into a diamond, and what earned it */
  #lobby #profile .seal { --gc: rgba(241, 217, 164, 0.42); display: flex; align-items: center; gap: calc(var(--u) * 2.5); min-width: 0; padding-left: calc(var(--u) * 1.2); }
  #lobby #profile .seal > b { position: relative; z-index: 0; flex: none; display: grid; place-items: center; width: calc(var(--u) * 5.6); height: calc(var(--u) * 5.6); font: calc(var(--u) * 4.9)/1 var(--f-name); color: var(--gc); }
  #lobby #profile .seal > b::before { content: ''; position: absolute; z-index: -1; inset: 0; transform: rotate(45deg); border: 1px solid var(--gc); background: rgba(11, 8, 23, 0.86); outline: 1px solid color-mix(in srgb, var(--gc) 32%, transparent); outline-offset: 3px; }
  #lobby #profile .seal p { font: max(13px, calc(var(--u) * 1.9))/1.24 var(--f-book); color: #b9b2a3; white-space: nowrap; }
  #lobby #profile .seal .lv { color: #f1e4c8; }
  #lobby #profile .seal strong { display: block; font: max(19px, calc(var(--u) * 3.2))/1.12 var(--f-book); color: #fff6dc; }
  #lobby #profile .g-S { --gc: #ffe2a0; } #lobby #profile .g-A { --gc: #f3ead6; } #lobby #profile .g-B { --gc: #b9cfe0; } #lobby #profile .g-C { --gc: #c79f83; } #lobby #profile .g-D { --gc: #9a93a4; }
  #lobby #profile .seal.g-S > b { color: #1a1126; }
  #lobby #profile .seal.g-S > b::before { border: 0; background: linear-gradient(135deg, #fff8dc 4%, #f3cf80 46%, #c08c36); box-shadow: 0 0 calc(var(--u) * 2.4) rgba(255, 190, 90, 0.6); outline-color: rgba(255, 226, 160, 0.6); }
  #lobby #profile .seal.none > b::before { inset: 24%; background: none; outline: none; }

  /* ---- a lifetime ---- */
  #lobby #profile .heroes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top: calc(var(--u) * 3); padding: calc(var(--u) * 2.2) 0 calc(var(--u) * 2); border: solid var(--hair); border-width: 1px 0; }
  #lobby #profile .heroes > div { position: relative; display: flex; flex-direction: column-reverse; justify-content: flex-end; padding-left: calc(var(--u) * 3.4); }
  #lobby #profile .heroes > div:not(:first-child)::before { content: ''; position: absolute; left: 0; top: 50%; width: 6px; height: 6px; margin: -3px; transform: rotate(45deg); background: rgba(241, 217, 164, 0.6); }
  #lobby #profile .heroes dd { width: max-content; font: max(32px, calc(var(--u) * 6.6))/1 var(--f-book); }
  #lobby #profile .heroes dd small { margin-left: 0.5em; font-size: max(14px, 0.36em); color: #b9b2a3; }
  #lobby #profile .heroes dt { margin-top: 0.3em; font: max(13px, calc(var(--u) * 2))/1.2 var(--f-book); color: #d8ccb2; }
  #lobby #profile .heroes .z dd { color: #8f889c; background: none; }
  #lobby #profile .ledger { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: calc(var(--u) * 2) calc(var(--u) * 7); margin-top: calc(var(--u) * 3); }
  #lobby #profile .ledger h3 { margin-bottom: 0.35em; font-size: max(18px, calc(var(--u) * 2.8)); color: #f1d9a4; }
  #lobby #profile .ledger dl > div { display: flex; align-items: baseline; gap: 0.7em; padding: calc(var(--u) * 0.62) 0; font: max(14px, calc(var(--u) * 2.1))/1.3 var(--f-book); }
  #lobby #profile .ledger dt { flex: 1 1 auto; display: flex; align-items: baseline; gap: 0.7em; font: inherit; color: #e3d8c0; white-space: nowrap; }
  #lobby #profile .ledger dt::after { content: ''; flex: 1 1 auto; height: 1px; background: repeating-linear-gradient(90deg, rgba(241, 217, 164, 0.4) 0 1px, transparent 1px 6px); }
  #lobby #profile .ledger dd { font-size: 1.16em; color: #ffe2a0; }
  #lobby #profile .ledger .z :is(dt, dd) { color: #8f889c; }
  #lobby #profile .ledger .z dt::after { opacity: 0.45; }

  /* ---- Feats ---- */
  #lobby #profile .codex { display: grid; grid-template-columns: max-content minmax(0, 1fr) max-content; align-items: end; gap: calc(var(--u) * 7); }
  #lobby #profile .tally { display: flex; align-items: baseline; gap: calc(var(--u) * 1.6); }
  #lobby #profile .tally b { font: calc(var(--u) * 13)/0.84 var(--f-book); }
  #lobby #profile .tally span { font: max(16px, calc(var(--u) * 2.7))/1.15 var(--f-book); color: #f1e4c8; }
  #lobby #profile .tally b span { font: inherit; color: inherit; }
  #lobby #profile .near { display: flex; align-items: center; gap: calc(var(--u) * 1.8); min-width: 0; max-width: calc(var(--u) * 62); --num: calc(var(--u) * 3); }
  #lobby #profile .near .smm { width: calc(var(--u) * 8.4); }
  #lobby #profile .near > div { flex: 1 1 auto; min-width: 0; }
  #lobby #profile .near .bar { margin-top: calc(var(--u) * 1.3); }
  #lobby #profile .near b { color: #fff6dc; }
  #lobby #profile .pf-pick { display: flex; gap: calc(var(--u) * 0.8); }
  #lobby #profile .pf-pick button { z-index: 0; padding: 0.5vh 1.5vh 0.7vh; font: max(15px, calc(var(--u) * 2.4))/1.2 var(--f-name); color: #b9b2a3; transition: color 0.15s; }
  #lobby #profile .pf-pick button:is(:hover, :focus-visible) { color: #fff6dc; }
  #lobby #profile .pf-pick button[aria-pressed="true"] { color: #17111f; }
  #lobby #profile .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(calc(var(--u) * 47), 270px)), 1fr)); gap: calc(var(--u) * 1.6) calc(var(--u) * 2); }
  #lobby #profile .card { --clip: polygon(calc(var(--u) * 0.6) 1.5%, 100% 0, calc(100% - var(--u) * 1.1) 98.5%, 0 100%); display: flex; align-items: center; gap: calc(var(--u) * 2); min-width: 0; min-height: calc(var(--u) * 14.4); box-sizing: border-box; padding: calc(var(--u) * 1.5) calc(var(--u) * 2.4) calc(var(--u) * 1.5) calc(var(--u) * 1.8); --num: calc(var(--u) * 4); transition: transform 0.22s var(--ease); }
  #lobby #profile .card > div { flex: 1 1 auto; min-width: 0; }
  #lobby #profile .card h4 { font: max(17px, calc(var(--u) * 2.75))/1.12 var(--f-name); color: #fff6dc; }
  #lobby #profile .card p { margin-top: 0.22em; font: max(13px, calc(var(--u) * 1.95))/1.32 var(--f-book); color: #d8ccb2; }
  #lobby #profile .card .smm { width: calc(var(--u) * 11.4); }
  #lobby #profile .card .at { display: flex; align-items: center; gap: 0.75em; margin-top: 0.5em; color: #f1d9a4; line-height: 1.2; }
  #lobby #profile .card .at .bar { flex: 1 1 auto; max-width: calc(var(--u) * 26); }
  #lobby #profile .card .at > span:last-child { white-space: nowrap; }
  /* (earned: a candle behind it, and a hair of gold round its slab, which is up when it is pointed at) */
  #lobby #profile .card.won { --ink: radial-gradient(circle at calc(var(--u) * 7.4) 50%, rgba(226, 150, 66, 0.42) 0, rgba(190, 112, 54, 0.17) calc(var(--u) * 10), transparent calc(var(--u) * 21)), linear-gradient(98deg, #1d1430, #0e0a1d 74%); }
  #lobby #profile .card.won > .cut { --edge: linear-gradient(98deg, rgba(255, 226, 160, 0.82), rgba(241, 217, 164, 0.2) 48%, rgba(241, 217, 164, 0.42)); }
  #lobby #profile .card.won .smm { filter: drop-shadow(0 0 calc(var(--u) * 1.1) rgba(255, 196, 110, 0.42)); }
  #lobby #profile .card > .cut::before { content: ''; position: absolute; z-index: 0; inset: 0; background: #ffe2a0; opacity: 0; transition: opacity 0.22s; }
  @media (hover: hover) { #lobby #profile .card.won:hover { transform: translateY(calc(var(--u) * -0.45)); } #lobby #profile .card.won:hover > .cut::before { opacity: 0.85; } }
  /* (not yet: put back in the dark, only its edge to be seen) */
  #lobby #profile .card.lock { --ink: #0b0816; }
  #lobby #profile .card.lock > .cut { --edge: rgba(241, 217, 164, 0.11); opacity: 0.8; }
  #lobby #profile .card.lock .smm { filter: grayscale(0.9) brightness(0.5) contrast(0.92); }
  #lobby #profile .card.lock h4 { color: #c9c0b2; }
  #lobby #profile .card.lock p { color: #a8a1a6; }
  #lobby #profile .card.lock .at { color: #b9b2a3; }
  #lobby #profile .card .new { display: inline-flex; align-items: center; gap: 0.5em; margin-left: 0.6em; font: max(13px, calc(var(--u) * 1.9))/1 var(--f-book); color: var(--gold); white-space: nowrap; }
  #lobby #profile .card .new::before, #lobby #profile .pf-tabs i { content: ''; width: max(7px, calc(var(--u) * 0.9)); height: max(7px, calc(var(--u) * 0.9)); transform: rotate(45deg); background: #ffe2a0; box-shadow: 0 0 calc(var(--u) * 1.2) 1px rgba(255, 200, 110, 0.9); animation: pf-breathe 2.6s ease-in-out infinite; }
  #lobby #profile .pf-tabs i { position: absolute; right: -0.6em; top: 0.42em; }

  /* ---- Spells ---- */
  #lobby #profile .hand { --clip: polygon(calc(var(--u) * 1.2) 2%, 100% 0, calc(100% - var(--u) * 3) 98%, 0 100%); --ink: radial-gradient(circle at calc(var(--u) * 17) 50%, color-mix(in srgb, var(--c) 46%, #0d0919) 0, color-mix(in srgb, var(--c) 17%, #0d0919) calc(var(--u) * 24), transparent calc(var(--u) * 62)), linear-gradient(96deg, #150f29, #0b0817 80%); display: grid; grid-template-columns: max-content minmax(0, 1fr) max-content; align-items: center; gap: calc(var(--u) * 6); padding: calc(var(--u) * 3) calc(var(--u) * 7) calc(var(--u) * 3.6) calc(var(--u) * 6); }
  #lobby #profile .hand > .cut { --edge: linear-gradient(96deg, color-mix(in srgb, var(--c) 70%, #fff3cf), rgba(241, 217, 164, 0.24) 55%, rgba(241, 217, 164, 0.5)); }
  #lobby #profile .hand .spell { --w: calc(var(--u) * 22); --lit: 0.72; }
  #lobby #profile .hand p:first-child { color: #f1d9a4; }
  #lobby #profile .hand h3 { margin: 0.02em 0 0.14em; font-size: max(30px, calc(var(--u) * 6.4)); line-height: 1; color: #fff6dc; }
  #lobby #profile .hand .flavour { max-width: 34em; font: italic max(15px, calc(var(--u) * 2.4))/1.35 var(--f-name); color: #f1e4c8; }
  #lobby #profile .hand .bar { --at: color-mix(in srgb, var(--c) 72%, #fff3cf); max-width: calc(var(--u) * 66); margin: calc(var(--u) * 2.6) 0 calc(var(--u) * 1.3); }
  #lobby #profile .hand .tier { text-align: center; }
  #lobby #profile .hand .tier b { display: block; font: calc(var(--u) * 14)/0.95 var(--f-name); padding: 0 0.06em 0.05em; }
  #lobby #profile .hand .tier .pips { justify-content: center; margin-top: calc(var(--u) * 1.1); }
  #lobby #profile .lead { margin-top: calc(var(--u) * 3); font: max(14px, calc(var(--u) * 2.2))/1.45 var(--f-book); color: #d8ccb2; }
  #lobby #profile .hd + .lead { margin: 0 0 calc(var(--u) * 2.8); }
  #lobby #profile .cards.sp { grid-template-columns: repeat(auto-fill, minmax(min(100%, max(calc(var(--u) * 38), 236px)), 1fr)); margin-top: calc(var(--u) * 2.4); }
  #lobby #profile .card.sp { --ink: radial-gradient(circle at calc(var(--u) * 6.4) 50%, color-mix(in srgb, var(--c) 30%, transparent) 0, color-mix(in srgb, var(--c) 9%, transparent) calc(var(--u) * 10), transparent calc(var(--u) * 19)), linear-gradient(98deg, #161029, #0c0919 76%); min-height: calc(var(--u) * 12.6); gap: calc(var(--u) * 2.2); }
  #lobby #profile .card.sp > .cut { --edge: linear-gradient(98deg, color-mix(in srgb, var(--c) 60%, transparent), rgba(241, 217, 164, 0.14) 60%); }
  #lobby #profile .card.sp .spell { --w: calc(var(--u) * 9.2); --lit: 0.42; }
  #lobby #profile .card.sp .bar { --at: color-mix(in srgb, var(--c) 78%, #fff3cf); margin-top: calc(var(--u) * 1.3); }
  /* (Mastery V: there is no more to ask of it, and its slab is gilt) */
  #lobby #profile .card.sp.full > .cut { --edge: linear-gradient(98deg, #ffe9b8, #b98a3c 40%, #ffe2a0 72%, #c99a45); }
  #lobby #profile .card.sp.full h4 { color: #ffe2a0; }
  #lobby #profile .shelf { display: grid; grid-template-columns: repeat(auto-fill, minmax(max(calc(var(--u) * 14), 84px), 1fr)); gap: calc(var(--u) * 2.4) calc(var(--u) * 1.4); }
  #lobby #profile .shelf > div { text-align: center; font: max(13px, calc(var(--u) * 1.9))/1.2 var(--f-book); color: #b9b2a3; transition: color 0.2s; }
  #lobby #profile .shelf img { display: block; width: calc(var(--u) * 8.4); margin: 0 auto 0.5em; filter: grayscale(0.75) brightness(0.62); transition: filter 0.25s; }
  @media (hover: hover) { #lobby #profile .shelf > div:hover { color: #fff6dc; } #lobby #profile .shelf > div:hover img { filter: none; } }

  /* ---- as a tab is opened: one thing after another, up and into the light; then nothing moves ---- */
  #profile .in .st { animation: pf-rise 0.5s var(--ease) backwards; animation-delay: calc(var(--i, 0) * 35ms); }
  #lobby #profile .in .bar i { animation: pf-run 0.95s var(--ease) backwards; animation-delay: calc(var(--i, 0) * 35ms + 220ms); }
  #lobby #profile .in .loom { animation: pf-loom 0.9s ease-out backwards; animation-delay: calc(var(--i, 0) * 35ms + 140ms); }
  #lobby #profile .in .seal > b { animation: pf-stamp 0.4s var(--ease) backwards; animation-delay: calc(var(--i, 0) * 35ms + var(--j) * 70ms + 260ms); }
  #lobby #profile .in .crest::before, #lobby #profile .in .crest::after { animation: pf-corona 1.3s var(--ease) backwards 0.12s; }
  @keyframes pf-rise { from { opacity: 0; transform: translateY(calc(var(--u) * 1.9)); } }
  @keyframes pf-run { from { transform: translateX(-104%); } }
  @keyframes pf-loom { from { opacity: 0; transform: translateX(calc(var(--u) * 3)); } }
  @keyframes pf-stamp { from { opacity: 0; transform: scale(1.5); } }
  @keyframes pf-corona { from { opacity: 0; transform: scale(0.72); } }
  @keyframes pf-glint { 0%, 8% { transform: translateX(-110%); } 34%, 100% { transform: translateX(400%); } }
  @keyframes pf-breathe { 0%, 100% { opacity: 0.62; } 50% { opacity: 1; } }

  /* ---- narrower, and a phone ---- */
  @media (max-aspect-ratio: 8/5) { #lobby #profile .plq .loom { opacity: 0.45; } }
  @media (max-width: 900px), (max-aspect-ratio: 1/1) {
    #profile { padding: max(10px, env(safe-area-inset-top, 0px) + 8px) max(20px, env(safe-area-inset-right, 0px) + 16px) max(8px, env(safe-area-inset-bottom, 0px) + 6px) max(20px, env(safe-area-inset-left, 0px) + 16px); }
    #lobby #profile .pf-scroll { margin: 0 -10px 0 calc(max(20px, env(safe-area-inset-left, 0px) + 16px) * -1); padding: 14px 10px 14px max(20px, env(safe-area-inset-left, 0px) + 16px); }
    #lobby #profile .pf-tabs { gap: 26px; }
    #lobby #profile .pf-tabs button { min-height: 36px; font-size: 21px; display: inline-flex; align-items: baseline; }
    #lobby #profile .pf-foot { padding-top: 2px; }
    #lobby #profile .pf-foot button { min-height: 36px; display: inline-flex; align-items: center; padding: 4px 14px; margin-left: -14px; }
    #lobby #profile .pf-pick button { min-height: 36px; padding: 5px 14px; display: inline-flex; align-items: center; }
    #lobby[data-page="profile"] .foot { display: none; }
    #lobby #profile .you { grid-template-columns: minmax(0, 1fr); gap: calc(var(--u) * 6); }
    #lobby #profile .who { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 32px; align-items: center; }
    #lobby #profile .who > .rank { grid-column: 2; grid-row: 1 / span 2; margin-top: 0; }
    #lobby #profile .who > .sig { margin-top: 16px; padding-top: 14px; }
    #lobby #profile .who > .guest { grid-column: 1 / -1; margin-top: 18px; }
    #lobby #profile .crest { --f: 76px; }
    #lobby #profile .plq { grid-template-columns: max(150px, calc(var(--u) * 27)) minmax(0, 1fr); padding: 12px 18px; }
    #lobby #profile .seals { grid-template-columns: repeat(3, minmax(0, max(140px, calc(var(--u) * 19.4)))); }
    #lobby #profile .seal { gap: max(14px, calc(var(--u) * 2.5)); }
    #lobby #profile .codex { grid-template-columns: max-content minmax(0, 1fr); gap: 16px 28px; }
    #lobby #profile .codex .pf-pick { grid-column: 1 / -1; margin-left: -14px; }
    #lobby #profile .hand { gap: 22px; }
    #lobby #profile .heroes > div { padding-left: 16px; }
  }
  @media (max-width: 600px) {
    #lobby #profile .pf-tabs { gap: 22px; }
    #lobby #profile .pf-tabs button { font-size: 20px; }
    #lobby #profile .who { grid-template-columns: minmax(0, 1fr); }
    #lobby #profile .who > .rank { grid-column: 1; grid-row: auto; margin-top: 22px; }
    #lobby #profile .who > .guest { margin-top: 16px; }
    #lobby #profile .plq { grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 14px 16px 16px 18px; }
    #lobby #profile .plq + .plq { margin-top: 10px; }
    #lobby #profile .plq .loom::after { background: linear-gradient(0deg, rgba(10, 7, 20, 0.94) 30%, rgba(10, 7, 20, 0.2) 74%), linear-gradient(90deg, rgba(14, 10, 28, 0.8) 20%, transparent 70%); }
    #lobby #profile .plq .loom { opacity: 0.9; }
    #lobby #profile .seals { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    #lobby #profile .seal { flex-direction: column; align-items: flex-start; gap: 12px; padding: 6px 0 0 7px; }
    #lobby #profile .seal > div { margin-left: -6px; }
    #lobby #profile :is(.tx, .card p) { font-size: 14px; }
    #lobby #profile .card h4 { font-size: 18px; }
    #lobby #profile .heroes { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 20px; padding: 16px 0; }
    #lobby #profile .heroes > div:nth-child(odd)::before { content: none; }
    #lobby #profile .heroes > div:nth-child(odd) { padding-left: 0; }
    #lobby #profile .ledger { grid-template-columns: minmax(0, 1fr); gap: 20px; }
    #lobby #profile .codex { grid-template-columns: minmax(0, 1fr); gap: 18px; }
    #lobby #profile .hand { grid-template-columns: max-content minmax(0, 1fr); gap: 14px 20px; padding: 18px 24px 20px 22px; }
    #lobby #profile .hand .spell { --w: 88px; }
    #lobby #profile .hand .tier { grid-column: 1; grid-row: 2; } #lobby #profile .hand .tier b { font-size: 46px; } #lobby #profile .hand .tier .pips { gap: 4px; margin-top: 8px; }
    #lobby #profile .hand > div:not(.tier) { grid-column: 2; grid-row: 1 / span 2; }
  }
  @media (prefers-reduced-motion: reduce) { #profile *, #profile *::before, #profile *::after { animation: none !important; transition: none !important; } }
  ${MEDAL_CSS.replaceAll('.smm', '#lobby #profile .smm')}
  ${FACE_CSS.replaceAll('.face', '#lobby #profile .face')}
`;
