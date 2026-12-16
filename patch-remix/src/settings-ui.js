// The Settings page in the menu: a page that draws itself (menu.js `own`), in the Keybinds and Bosses pages' hand (index.html,
// #settings). A few tabs, each a short list: a row's name on the left, what it can be set to beside it, all of it seen at
// once, and one line under the list saying what the marked row does.
// It is told what there is and nothing else: `tabs()` is asked for afresh whenever it is drawn, and gives back
//   { id, name, rows, reset }    reset: { can, say, do() }, this tab's own Restore defaults (`can`: something is not as made)
// and each row is { id, text, say, off } (`off`: it cannot be changed now, and is passed over) with one of
//   options: [[value, label]], value, set(v)    a choice, all of it written out; `step`: one at a time between two arrows
//   slide: { min, max, step, value, set(v) }    a slider, its value written as a percentage
//   value                                       a page of its own, gone to by `open(id)`; what it is at now, if anything
// Up and Down (W, S) move, Left and Right (A, D) set, Enter is the next choice or opens the page, Tab (or Q and E; a pad's
// shoulders) changes tab, Esc goes back. The mouse marks what it is over, and presses the choice it wants.
const esc = (s) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const ARROW = { prev: '<svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 L2 8 L8 14"/></svg>', next: '<svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2 L8 8 L2 14"/></svg>' };

export function createSettingsUi({ root, tabs, open, back, hear = () => {}, foot = () => '' }) {
  const el = document.createElement('div');
  el.id = 'settings'; el.hidden = true;
  // all: the tabs as last asked for; tab: which is up; marked: where each was left; drawn: what is on the page now, so that it
  // is only made again when its rows change (a slider being dragged is never let go of)
  let all = [], tab = null, drawn = '', sliding = null;
  const marked = {};
  const now = () => all.find((t) => t.id === tab) ?? all[0];
  const rowOf = (id) => now().rows.find((r) => r.id === id);
  // (what can be moved between, down the page)
  const stops = () => [...now().rows.filter((r) => !r.off).map((r) => r.id), 'back', ...(now().reset?.can ? ['reset'] : [])];
  const at = () => { const s = stops(); return s.includes(marked[tab]) ? marked[tab] : s[0]; };

  const control = (r) => {
    if (r.slide) return `<span class="track"></span><small></small>`;
    if (r.step) return `<button type="button" tabindex="-1" data-by="-1" aria-label="Previous">${ARROW.prev}</button><span class="st-now"></span><button type="button" tabindex="-1" data-by="1" aria-label="Next">${ARROW.next}</button>`;
    if (r.options) return r.options.map(([v, label]) => `<button type="button" tabindex="-1" role="radio" data-v="${esc(v)}">${esc(label)}</button>`).join('');
    return `<span class="st-now"></span><i class="st-go">${ARROW.next}</i>`;
  };
  const row = (r) => {
    const name = `<span class="st-name">${esc(r.text)}</span>`, ctl = `<span class="st-ctl${r.step ? ' step' : ''}"${r.options && !r.step ? ` role="radiogroup" aria-label="${esc(r.text)}"` : ''}>${control(r)}</span>`;
    if (r.slide) return `<div class="st-row slide" data-do="${r.id}" role="slider" aria-label="${esc(r.text)}" aria-valuemin="${r.slide.min}" aria-valuemax="${r.slide.max}">${name}${ctl}</div>`;
    if (r.options) return `<div class="st-row" data-do="${r.id}">${name}${ctl}</div>`;
    return `<button type="button" tabindex="-1" class="st-row go" data-do="${r.id}">${name}${ctl}</button>`;
  };

  /** What is marked, set and dimmed, written onto the page as it stands. */
  function sync() {
    const t = now(), here = at();
    for (const r of t.rows) {
      const b = el.querySelector(`.st-row[data-do="${r.id}"]`);
      b.classList.toggle('at', here === r.id); b.classList.toggle('off', Boolean(r.off)); b.setAttribute('aria-disabled', Boolean(r.off));
      if (r.slide) {
        const { min, max, value } = r.slide;
        b.style.setProperty('--v', (value - min) / (max - min)); b.setAttribute('aria-valuenow', value); b.setAttribute('aria-valuetext', `${value}%`); b.querySelector('small').textContent = `${value}%`;
      } else if (r.options && !r.step) for (const o of b.querySelectorAll('[data-v]')) { const on = o.dataset.v === String(r.value); o.classList.toggle('on', on); o.setAttribute('aria-checked', on); }
      else b.querySelector('.st-now').textContent = r.step ? r.options.find(([v]) => v === r.value)?.[1] ?? '' : r.value ?? '';
    }
    for (const b of el.querySelectorAll('.st-foot button')) { b.classList.toggle('at', here === b.dataset.do); if (b.dataset.do === 'reset') b.disabled = !t.reset?.can; }
    el.querySelector('.st-say').textContent = here === 'back' ? '' : here === 'reset' ? t.reset.say : rowOf(here)?.say ?? '';
  }
  function render() {
    all = tabs().map((t) => ({ ...t, rows: t.rows.filter(Boolean) }));
    tab = now().id;
    const t = now(), what = `${tab}:${all.map((x) => x.id)}:${t.rows.map((r) => `${r.id}${r.options?.length ?? ''}`)}`;
    if (what !== drawn) {
      drawn = what;
      // (the longest tab's rows are the room every tab has, so that nothing under the list moves between them)
      el.innerHTML = `<div class="st" style="--rows: ${Math.max(...all.map((x) => x.rows.length))}"><h2>Settings</h2>
        <div class="st-tabs" role="tablist">${all.map((x) => `<button type="button" tabindex="-1" role="tab" data-tab="${x.id}" aria-selected="${x.id === tab}"${x.id === tab ? ' class="on"' : ''}>${esc(x.name)}</button>`).join('')}</div>
        <div class="st-rows" role="tabpanel" aria-label="${esc(t.name)}">${t.rows.map(row).join('')}</div>
        <p class="st-say" aria-live="polite"></p>
        <div class="st-foot"><button type="button" tabindex="-1" data-do="back">Back</button><button type="button" tabindex="-1" data-do="reset">Restore defaults</button></div></div>`;
    }
    sync();
  }

  function mark(id) { if (id === at() || !stops().includes(id)) return; marked[tab] = id; sync(); hear('move'); }
  function move(by) { const s = stops(); mark(s[(s.indexOf(at()) + by + s.length) % s.length]); }
  function turn(to) { if (!to || to === tab) return; tab = to; render(); hear('move'); }
  const turnBy = (by) => turn(all[(all.findIndex((t) => t.id === tab) + by + all.length) % all.length].id);
  // (set first and heard after: sound turned on is heard to be)
  function set(r, v) { if (r.off || v === r.value) return; r.set(v); render(); hear('choose', r); }
  /** The choice next to the one in force; `round`: past the last, the first again. */
  function next(r, by, round) {
    const i = r.options.findIndex(([v]) => v === r.value), n = r.options.length, to = round ? (i + by + n) % n : Math.min(n - 1, Math.max(0, i + by));
    set(r, r.options[to][0]);
  }
  function slideTo(r, v) {
    const s = r.slide; v = Math.min(s.max, Math.max(s.min, s.min + Math.round((v - s.min) / s.step) * s.step));
    if (r.off || v === s.value) return false;
    s.set(v); render(); return true;
  }
  // (left by its Back, it is come to again at its first row)
  const out = () => { if (marked[tab] === 'back') delete marked[tab]; hear('back'); back(); };
  function choose(id) {
    if (id === 'back') return out();
    if (id === 'reset') { const { reset } = now(); if (reset?.can) { marked[tab] = 'back'; reset.do(); render(); hear('choose'); } return; }
    const r = rowOf(id);
    if (!r || r.off || r.slide) return;
    if (r.options) next(r, 1, true); else { hear('choose', r); open(id); }
  }
  const side = (by) => {
    const id = at(), r = rowOf(id);
    if (id === 'back' || id === 'reset') mark(by > 0 ? 'reset' : 'back');
    else if (r.slide) { if (slideTo(r, r.slide.value + by * r.slide.step)) hear('move'); }
    else if (r.options) next(r, by, Boolean(r.step));
  };

  const idOf = (e) => e.target.closest?.('.st-row, .st-foot button')?.dataset.do;
  el.addEventListener('mousemove', (e) => { const id = idOf(e); if (id && !sliding) mark(id); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'), id = idOf(e);
    if (b?.dataset.tab) return turn(b.dataset.tab);
    if (!id) return;
    mark(id);
    const r = rowOf(id);
    if (b?.dataset.v !== undefined) set(r, r.options.find(([v]) => String(v) === b.dataset.v)[0]);
    else if (b?.dataset.by) next(r, Number(b.dataset.by), true);
    else choose(id);
  });
  // (a slider is taken hold of from wherever on its line; let go, it is heard once, as loud as it now is)
  const slideBy = (e) => { const r = rowOf(sliding.row), b = sliding.track.getBoundingClientRect(); if (r && slideTo(r, r.slide.min + (r.slide.max - r.slide.min) * (e.clientX - b.left) / b.width)) sliding.moved = true; };
  el.addEventListener('pointerdown', (e) => {
    const track = e.target.closest?.('.track'), id = idOf(e);
    if (!track || e.button !== 0 || rowOf(id)?.off) return;
    mark(id); sliding = { id: e.pointerId, row: id, track, moved: false }; track.setPointerCapture?.(e.pointerId); slideBy(e); e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => { if (sliding?.id === e.pointerId) slideBy(e); });
  const letGo = (e) => { if (sliding?.id !== e.pointerId) return; const { moved } = sliding; sliding = null; if (moved) hear('move'); };
  el.addEventListener('pointerup', letGo); el.addEventListener('pointercancel', letGo);

  const own = {
    get foot() { return foot(); },
    show() { if (!el.isConnected) root.appendChild(el); el.hidden = false; render(); },
    // (nothing of it is left behind for a key, a reader or a check to find)
    hide() { el.hidden = true; el.innerHTML = ''; drawn = ''; sliding = null; },
    key(e) {
      const c = e.code;
      if (c === 'ArrowUp' || c === 'KeyW') move(-1);
      else if (c === 'ArrowDown' || c === 'KeyS') move(1);
      else if (c === 'ArrowLeft' || c === 'KeyA') side(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') side(1);
      else if (c === 'Tab' || c === 'KeyQ' || c === 'KeyE') { if (!e.repeat) turnBy(c === 'KeyQ' || (c === 'Tab' && e.shiftKey) ? -1 : 1); }
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat) choose(at()); }
      else if (c === 'Escape' || c === 'Backspace') { if (!e.repeat) out(); }
      else return false;
      return true;
    },
  };
  return { pages: { settings: () => ({ title: 'Settings', own }) }, /** Brings a tab up, for whoever opens the page. */ turn(id) { tab = id; } };
}
