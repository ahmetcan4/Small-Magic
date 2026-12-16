// Hand casting's switch: Settings' Hand casting, or ?hands in the address (?hands=fake: no camera, for the checks).
// Hand casting is blendi's, from his Small Magic (hands.js). This is all of it the page has until it is turned on:
// hands.js, MediaPipe's library (@mediapipe/tasks-vision, Apache-2.0) and its models (public/hands, about 10 MB with
// its program) are fetched then and only then, and the camera is asked for then and at no other time. The camera's
// picture never leaves the page. Turned off, the camera is let go (its tracks stopped) and nothing of it is left.
// It is not kept over a reload: each visit, the player turns it on themselves.
import { track } from './telemetry.js';

/** Why it could not come on, as Settings says it. */
const WHY = { refused: 'camera not allowed', none: 'no camera found', busy: 'camera in use', tracker: 'could not start', timeout: 'could not start', failed: 'could not start' };

/**
 * `opts`: what createHands is given (camera, cleave, scene, air, gaze, walker, ground); `spells`; `keyIndex(key)`;
 * `names(key)`, a spell's name; `view`: { third(), setThird(v), me } (whether they look on from behind their wizard, and
 * whether there is one); `weak()`: whether the game has found this machine's card the least it measures (quality low).
 */
export function createHandSwitch({ opts, spells, keyIndex, names, view, weak = () => false }) {
  const q = new URLSearchParams(location.search);
  let mod = null, hands = null, coming = null, wanted = false, why = null, kept = null, handView = null;
  // (each start has its own number and its own way to be called off: turned off while it starts, the camera and the
  // tracker are let go at once, and Settings says off; a start called off never touches what a later one does)
  let run = 0, halt = null;
  // (the Gaze is aimed from behind their wizard, up in the air: put there while it is, and back as they had it after)
  const first = () => { if (handView !== null) { view.setThird(handView); handView = null; } };
  const behind = () => { if (!view.me) return; if (handView === null) handView = view.third(); view.setThird(true); };
  // (what was cast by hand is said as it goes, and when the page is hidden or left: hands.js `said`)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hands?.said('hidden'); });
  addEventListener('pagehide', () => hands?.said('left'));

  function stop() {
    hands.stop(); hands = null; first();
    // (the spell that was in hand before is in hand again)
    if (kept != null && spells.selected !== kept) spells.select(kept);
    kept = null;
  }
  /** On: a promise of why it could not be (`refused`, `none`, `busy`, `tracker`, `timeout`, `failed`), or of null once it is on (or turned off before it was). */
  function on() {
    wanted = true;
    if (hands) return Promise.resolve(null);
    if (coming) return coming;
    why = null;
    const asked = performance.now(), was = spells.selected, me = ++run, ctl = (halt = new AbortController());
    // (the tracker on the processor where the game's own drawing is all the card can do: on the card, its first look
    // alone held the card for seconds (six, on a good one), and the game's frames with it; and each look after takes
    // the card from the game. ?handscpu and ?handsgpu choose for themselves)
    const cpu = q.has('handscpu') || (!q.has('handsgpu') && Boolean(weak()));
    const mine = (coming = import('./hands.js')
      .then((m) => (mod = m).createHands({ ...opts, spells, cleaveAt: keyIndex('cleave'), smiteAt: keyIndex('smite'), blastAt: keyIndex('explosion'), sunAt: keyIndex('zenith'), redAt: keyIndex('vermilion'), gazeAt: keyIndex('gaze'), first, behind, ownEyes: () => !view.third(), fake: q.get('hands') === 'fake', cpu, signal: ctl.signal }))
      .then((h) => {
        // (turned off just as it came on: put away again)
        if (me !== run) { h.stop(); return 'cancelled'; }
        hands = h; kept = was; return null;
      }, (e) => { if (e?.hands !== 'cancelled') console.warn('hands: not on,', e); return e?.hands ?? 'failed'; })
      .then((w) => {
        track('hands_started', { result: w ?? 'on', seconds: Math.round((performance.now() - asked) / 100) / 10, gpu: w ? null : hands.gpu });
        if (me === run) { why = w === 'cancelled' ? null : w; coming = null; halt = null; }
        return w === 'cancelled' ? null : w;
      }));
    return mine;
  }
  function off() { wanted = false; why = null; run++; halt?.abort(); halt = null; coming = null; if (hands) stop(); }
  if (q.has('hands')) on();

  return {
    /** The hands, while they are on (hands.js); null otherwise. */
    get hands() { return hands; },
    /** What Settings says of it. */
    get value() { return hands ? 'on' : coming && wanted ? 'starting' : why ? WHY[why] ?? WHY.failed : 'off'; },
    on, off,
    /** Settings' line pressed: on if it is off, off if it is on (or coming on). A promise, settled when it has. */
    toggle() { if (hands || (coming && wanted)) { off(); return Promise.resolve(null); } return on(); },
    /** Each frame while play goes on, after the input is read: the hand casts, and nothing the mouse, keys or pad say does. */
    update(dt, inp) {
      if (!hands) return;
      hands.update(dt);
      inp.cast = null; inp.spell = 0; inp.book = inp.bookHit = false;
    },
    /** Their hand put where it is for this frame's eye, once the eye is placed. */
    late() { hands?.late(); },
    /** Its page of controls' part: each spell's moves, with the drawings of them (only while it is on). */
    guide() { return hands ? mod.guide(keyIndex, names) : ''; },
  };
}
