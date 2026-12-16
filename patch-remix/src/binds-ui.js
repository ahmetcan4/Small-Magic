// Keybinds editor page in the menu (menu.js `own` page, styled in the same gold-on-ink hand as Feedback & Bosses).
// Lets players switch presets (WASD / AZERTY / ESDF), rebind any action or spell slot with one keypress (swapping
// conflicts automatically), cancel with Esc, or reset to defaults.
import { ACTIONS, PRESETS, PRESET_ORDER, FORBIDDEN_CODES, eventLabel } from './binds.js';

const SECTIONS = ['Movement', 'Controls', 'Spells'];
const esc = (s) => String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

export function createBindsUi({ root, binds, back, hear = () => {} }) {
  const el = document.createElement('div');
  el.id = 'binds';
  el.hidden = true;

  let listening = null; // action id currently waiting for a keypress
  let note = '';

  const finishListen = (msg = '') => {
    listening = null;
    note = msg;
    render();
  };

  function render() {
    const presetButtons = PRESET_ORDER.map((id) => {
      const p = PRESETS[id];
      const on = binds.preset === id;
      return `<button type="button" class="kb-preset${on ? ' on' : ''}" data-preset="${id}">${esc(p.name)}</button>`;
    }).join('');

    const groups = SECTIONS.map((sec) => {
      const rows = ACTIONS.filter((a) => a.section === sec).map((a) => {
        const waiting = listening === a.id;
        return `<button type="button" class="kb-row${waiting ? ' listen' : ''}" data-bind="${a.id}">
          <span class="kb-name">${esc(a.name)}</span>
          <span class="kb-key">${waiting ? 'Press a key…' : esc(binds.label(a.id))}</span>
        </button>`;
      }).join('');
      return `<section class="kb-sec"><h3>${esc(sec)}</h3><div class="kb-grid">${rows}</div></section>`;
    }).join('');

    el.innerHTML = `<div class="kb-wrap">
      <div class="kb-head">
        <div>
          <h2>Keybinds</h2>
          <p class="kb-lead">Click any action and press a key to rebind. Duplicate keys swap automatically.</p>
        </div>
        <div class="kb-presets">${presetButtons}<button type="button" class="kb-reset" data-act="reset">Reset defaults</button></div>
      </div>
      <div class="kb-note">${esc(listening ? 'Press any key to assign (Esc cancels)…' : note)}</div>
      <div class="kb-body">${groups}</div>
      <div class="kb-foot"><button type="button" class="kb-back" data-act="back">Back</button></div>
    </div>`;
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (!b) return;
    if (b.dataset.preset) {
      listening = null;
      binds.usePreset(b.dataset.preset);
      note = `Preset applied: ${PRESETS[b.dataset.preset]?.name ?? ''}`;
      hear('choose');
      render();
      return;
    }
    if (b.dataset.act === 'reset') {
      listening = null;
      binds.reset();
      note = 'Keybinds reset to WASD defaults.';
      hear('choose');
      render();
      return;
    }
    if (b.dataset.act === 'back') {
      listening = null;
      note = '';
      hear('back');
      back();
      return;
    }
    if (b.dataset.bind) {
      if (listening === b.dataset.bind) {
        finishListen('Cancelled.');
        hear('back');
      } else {
        listening = b.dataset.bind;
        note = '';
        hear('move');
        render();
      }
    }
  });

  const own = {
    top: false, only: 'back',
    get listening() { return Boolean(listening); },
    show() {
      listening = null;
      note = '';
      if (!el.parentNode) root.appendChild(el);
      el.hidden = false;
      render();
    },
    hide() {
      listening = null;
      el.hidden = true;
    },
    key(e) {
      if (listening) {
        if (e.repeat) return true;
        if (e.code === 'Escape') {
          hear('back');
          finishListen('Cancelled.');
          return true;
        }
        if (FORBIDDEN_CODES.has(e.code)) {
          hear('back');
          finishListen('That key is reserved.');
          return true;
        }
        const id = listening;
        const lbl = eventLabel(e);
        binds.set(id, e.code, lbl);
        hear('choose');
        finishListen(`Bound to ${lbl}.`);
        return true;
      }
      if (e.code === 'Escape' || e.code === 'Backspace') {
        if (!e.repeat) { hear('back'); back(); }
        return true;
      }
      return false;
    },
  };

  return {
    get listening() { return Boolean(listening); },
    pages: {
      binds: () => ({ title: 'Keybinds', own }),
    },
  };
}
