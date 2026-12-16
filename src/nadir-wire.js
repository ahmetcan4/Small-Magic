// Nadir (blendi's spell, from blendi/small-magic: nadir.js) in this game. What upstream wove through its main.js is
// gathered here, so that this game's main.js only makes it, steps its pace, its fov, its shake and its eye with the
// other spells', and calls this once a frame for its sound and once for its picture.
//
//   wireNadir(opts) -> { nadir, audio(dt, quiet), look(post, camera, now) }
//     opts: the spells' scene (air, world, fx, ruin, scene, fire, heard), `quality` (0.3 to 1: the machine's measure),
//           `cuts` (3: one eye that goes with them; 2: shots as a film is cut; 1, 0: their own eyes, less cut away),
//           `harm(o)` (entities.harm), `friend()` (sandbox-friend.js, or null), `sound()` (sound.js, or null),
//           `music` (whether its piece is played), `ctx()` (the sound card), `like` (a piece of music whose settings,
//           off and how loud, it keeps: music.js), `doc` (the page, for the words over the view).
//
// What it does to whoever is against them is judged here, as the landing is heard ('nadirImpact'): one blow over the
// ground it breaks, the harder and the wider the longer it was gathered and the higher it fell from. A friend in the
// meadow is told where it came down (their page plays it as it is: src/far/nadir.js).
import * as THREE from 'three';
import { createNadir } from './nadir.js';
import { createDescent } from './music.js';
import FAR from './far/nadir.js';

/** The blow it lands with, by how strong it is (`R`, nadir.js `W`: 2.2 at a tap's leap, 5.2 a leap held to the last, 10.5 the great one). */
export const NADIR_BLOW = {
  /** how far it reaches (m): the ground it burns, and a little more */
  reach: (R) => 3.5 + R * 3.0,
  /** how much, at its heart: rising steeply with how far it was taken, so the great one is a great spell's blow (644, a
   *  little over a full Explosion's 560) and a tap's leap a light one (86). It was 40 + 16R, 206 at most: barely a
   *  scratch on a boss for a spell held so long (feedback #46). */
  amount: (R) => 60 + 5.3 * R * R,
  push: (R) => 10 + 1.6 * R,
  lift: (R) => 3 + 0.6 * R,
};

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;

export function wireNadir({ air, world, fx, ruin, scene, fire, heard = null, quality = () => 1, cuts = 3, harm = null, friend = () => null, sound = () => null, music = false, ctx = () => null, like = null, doc = globalThis.document ?? null }) {
  const at = new THREE.Vector3();
  /** (for the checks: each blow it landed, as it was dealt) */
  const blows = [];
  const hit = (o) => {
    const R = Number(o?.R) || 0;
    at.set(o.x, o.y, o.z);
    const struck = harm?.({ kind: 'blow', at, r: NADIR_BLOW.reach(R), amount: NADIR_BLOW.amount(R), push: NADIR_BLOW.push(R), lift: NADIR_BLOW.lift(R), spell: 'nadir' }) ?? [];
    blows.push({ R: r2(R), at: [r2(at.x), r2(at.y), r2(at.z)], struck: struck.length });
    if (blows.length > 20) blows.shift();
    friend()?.sendCast?.({ spell: 'nadir', at: [r2(at.x), r2(at.y), r2(at.z)], might: r2(R) });
  };
  const nadir = createNadir({ air, world, fx, ruin, scene, fire, quality, cuts, heard: (what, o) => { if (what === 'nadirImpact') hit(o); heard?.(what, o); } });
  const descent = music ? createDescent({ ctx }) : null;
  // (put away all at once, its music too: the meadow put back, Doom, time wound back)
  const clear0 = nadir.clear;
  nadir.clear = () => { clear0(); descent?.stop(); };

  // ---- the words over the view: what to do with the button, at each part of it ----
  let tip = null, cine = false, said = '';
  const SAY = { hold: 'Keep holding', 'let go': 'Look to aim &middot; let go to dive', again: 'Look to aim &middot; click to dive' };
  if (doc?.body) {
    const style = doc.createElement('style');
    style.textContent = '#dive-tip{position:fixed;left:50%;bottom:10%;transform:translateX(-50%);z-index:4;font-size:2.7vh;letter-spacing:.2em;text-transform:uppercase;white-space:nowrap;color:#f6e3b4;text-shadow:0 0 1vh #110c22,0 0 .5vh #110c22,0 .15vh .3vh #110c22;pointer-events:none;animation:dive-tip 1.1s ease-in-out infinite}'
      + '@keyframes dive-tip{0%,100%{opacity:.72}50%{opacity:1}}body.titled #dive-tip,body.shot #dive-tip,body.menued #dive-tip,body.booked #dive-tip{display:none}';
    doc.head.appendChild(style);
    tip = doc.createElement('div'); tip.id = 'dive-tip'; tip.hidden = true;
    doc.body.appendChild(tip);
  }

  return {
    nadir, descent,
    /** (for the checks) the blows it has landed, the latest last; and how a friend's page plays it (src/far/nadir.js) */
    get blows() { return blows; }, far: FAR,
    /** Each frame, with the other spells' music and sound: its piece, and the wind and hum it carries them in. */
    audio(dt, quiet) {
      if (descent && like) { descent.off = like.off; descent.master = like.master ?? 1; }
      descent?.drive(nadir, quiet, dt);
      sound()?.nadir?.(nadir);
    },
    /**
     * Each frame, after the other spells have laid what they lay over the picture: its own over theirs where it has
     * something (the dark blue day as it is gathered, its flashes, the frames of its landing, its dust and its shock),
     * and the words over the view. While it is shown as a film is cut, the spells are not shown over it.
     */
    look(post, camera, now, flash = null) {
      if (nadir.dark > post.doom) { post.doomWarm = 0; post.doom = nadir.dark; post.doomTint(0.06, 0.12, 0.5, 0.2); }
      // (as much of its white and blaze as Settings' Flashes lets every flash have: main.js `steady.flash`)
      const white = nadir.white * (flash?.white ?? 1), blaze = nadir.blaze * (flash?.blaze ?? 1);
      if (white > post.white) post.white = white;
      if (blaze > post.blaze) post.blaze = blaze;
      if (nadir.shockP > 0) post.shock(camera, nadir.shockAt, nadir.shockR, nadir.shockP);
      if (nadir.dust.on) post.dust(camera, nadir.dust);
      if (nadir.nova.on) post.nova(nadir.nova);
      if (nadir.sear.on) post.sear(camera, nadir.sear, now);
      if (tip) { const ask = nadir.ask; tip.hidden = !ask; if (ask && said !== ask) { said = ask; tip.innerHTML = SAY[ask]; } }
      if (nadir.cuts && doc) { const away = nadir.staged; if (away !== cine) { cine = away; const e = doc.getElementById('spells'); if (e) e.style.visibility = away ? 'hidden' : ''; } }
    },
  };
}
