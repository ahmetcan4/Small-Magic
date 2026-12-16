// Boss Mode's limits, shown on the spell hand (hud.js draws the hand; this only lays a mark over its faces, from outside,
// and is gone with Boss Mode): a spell resting is dimmed under a sweep of ink that wanes as it comes back, with the
// seconds left; one with charges wears how many are left (and, spent, is dimmed for good); one waiting for an opening
// wears a lock, and the lock opens (gold) while an opening lasts, with the seconds it has left. Styles: index.html
// `#spells .bl`, and the opening's own here (CSS).
// The rest shown is the longer of the fight's (BOSSES[id].limits) and the spell's own wait (spells.waitOf: Earth's 6 s,
// Vermilion's clip, a ward's), so that one sweep says "not yet" for both.
//   createLimitsHud({ box, fight, spells, caster })  box: #spells; fight: boss-mode.js createBossFight; spells: SPELLS;
//                                                    caster: the spells being cast (spells.js createSpells), for waitOf
//   .update()   each frame (it writes the page a few times a second at most)
import { BOSSES } from './boss-mode.js';

const LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5.2a3.5 3.5 0 0 1 7 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="7" width="10" height="7.2" rx="1.4" fill="currentColor"/></svg>';

// (the opening's seconds on its spell, in the lock's gold; and the open lock plain, as the closed one is: no glow)
const CSS = `
  #spells .slot > .bl[data-state="open"] .bl-t { color: var(--gold, #e8b04a); }
  #spells .slot > .bl[data-state="open"] .bl-l { filter: drop-shadow(0 0 2px rgba(10, 8, 20, 0.95)); }
`;
// (a spell's own wait under this is too short to be worth a sweep: the staff's breath between two bolts)
const SHORT = 0.75;

export function createLimitsHud({ box, fight, spells, caster = null }) {
  if (!box || !fight) return { update() {} };
  if (typeof document !== 'undefined') { const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
  // (each face says whose it is by the spell's key, hud.js `paint`: two spells may share one painting)
  const known = new Set(spells.map((s) => s.key));
  const keyOf = (slot) => { const k = slot.dataset.key; return k && known.has(k) ? k : null; };
  // (the longest each spell's own wait has been in this rest, for its sweep to wane from)
  const ownOf = {};
  let at = 0;
  return {
    update() {
      const now = performance.now();
      if (now - at < 120) return; at = now;
      const limits = BOSSES[fight.id]?.limits ?? {};
      const touchHud = typeof document !== 'undefined' ? document.getElementById('touch-hud') : null;
      const targets = touchHud && !touchHud.hidden
        ? [...box.querySelectorAll('.slot'), ...touchHud.querySelectorAll('.tc-slot[data-key], .tc-cast[data-key]')]
        : box.querySelectorAll('.slot');
      for (const slot of targets) {
        const key = keyOf(slot), L = key ? limits[key] : null;
        let el = slot.querySelector(':scope > .bl');
        // (the spell's own wait: only for a spell the fight limits, and only past a breath)
        const own = L && caster?.waitOf ? caster.waitOf(key) : 0;
        if (key) { if (own > SHORT) ownOf[key] = Math.max(ownOf[key] ?? 0, own); else if (own <= 0) delete ownOf[key]; }
        if (!L || fight.phase === 'idle') { if (el) el.remove(); continue; }
        if (!el) { el = document.createElement('div'); el.className = 'bl'; el.innerHTML = '<span class="bl-l"></span><span class="bl-t"></span><span class="bl-c"></span>'; slot.appendChild(el); }
        const st0 = fight.status(key);
        // (the fight's rest, or the spell's own wait if that is the longer: shown as one rest, its sweep over the longer)
        const st = st0.ok && own > SHORT && fight.phase === 'fight' ? { ...st0, ok: false, why: 'cool', left: own, of: ownOf[key] ?? own }
          : st0.why === 'cool' && own > st0.left ? { ...st0, left: own, of: Math.max(st0.of, ownOf[key] ?? own) } : st0;
        const state = st.ok ? (L.opening ? 'open' : 'ready') : st.why;
        if (el.dataset.state !== state) el.dataset.state = state;
        el.style.setProperty('--k', st.why === 'cool' ? Math.max(0, Math.min(1, st.left / st.of)).toFixed(3) : '0');
        // (resting: the seconds until it is back; open: the seconds the opening has left, unless his Court holds it open)
        const t = st.why === 'cool' ? String(Math.ceil(st.left)) : state === 'open' && st.open > 0 && !st.court ? String(Math.ceil(st.open)) : '';
        const b = el.children[1]; if (b.textContent !== t) b.textContent = t;
        // (the charges left, for a spell that has them; and the lock, for one that waits on an opening)
        const c = L.charges ? String(st.charges ?? L.charges) : '';
        const s = el.children[2]; if (s.textContent !== c) s.textContent = c;
        const i = el.children[0], lock = L.opening ? LOCK : '';
        if (i.dataset.lock !== String(Boolean(lock))) { i.dataset.lock = String(Boolean(lock)); i.innerHTML = lock; }
      }
    },
  };
}
