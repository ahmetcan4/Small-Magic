// Quick in-game chat for Duels (Enter to open, type + Enter to send, Esc to cancel).
// Works in both online duels (synced via net { k: 'M', text }) and Practise mode.
// Uses textContent everywhere (no HTML interpolation on chat text) and blends into Duel's gold-on-ink HUD.

const MAX_LEN = 120;
const MAX_LINES = 6;
const FADE_MS = 9000;
const RATE_MS = 550;

/** Quick slash shortcuts for fast mid-duel banter. */
export const QUICK_CHAT = {
  '/gg': 'Good game!',
  '/gl': 'Good luck, have fun!',
  '/glhf': 'Good luck, have fun!',
  '/wp': 'Well played!',
  '/ns': 'Nice shot!',
  '/np': 'Nice parry!',
  '/rm': 'Rematch?',
};

/** Sanitizes and expands a chat input line; returns null if empty. */
export function normalizeChatText(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  const expanded = QUICK_CHAT[clean.toLowerCase()] ?? clean;
  return expanded.slice(0, MAX_LEN);
}

const BOT_REPLIES = [
  [/\b(gg|good game)\b/i, 'Good game.'],
  [/\b(gl|glhf|good luck)\b/i, 'Ready when you are.'],
  [/\b(wp|well played|nice|parry)\b/i, 'Well played.'],
  [/\b(rematch|again)\b/i, 'Whenever you are ready.'],
];

const CSS = `
  #duel-chat {
    position: fixed;
    left: max(16px, 2vh);
    bottom: max(18px, 2.6vh);
    z-index: 8;
    width: min(420px, 44vw);
    display: flex;
    flex-direction: column;
    gap: 6px;
    pointer-events: none;
    color: #f6ead0;
    font: 500 max(13px, 1.65vh)/1.35 var(--f-book, Georgia, serif);
    text-shadow: 0 1px 4px rgba(6, 4, 16, 0.92);
  }
  /* (the sandbox: above their life, and the line that says what to press) */
  #duel-chat.raised { bottom: 16vh; }
  #duel-chat[hidden], body.shot #duel-chat, body.menued:not(.duel-result) #duel-chat { display: none; }
  #duel-chat .dc-log {
    display: flex;
    flex-direction: column;
    gap: 3px;
    align-items: flex-start;
  }
  #duel-chat .dc-msg {
    max-width: 100%;
    padding: 3px 9px 4px;
    border-radius: 3px;
    background: linear-gradient(90deg, rgba(11, 7, 22, 0.72), rgba(11, 7, 22, 0.42));
    border-left: 2px solid var(--mc, #f1d9a4);
    word-break: break-word;
    transition: opacity 0.6s ease;
  }
  #duel-chat .dc-msg.old { opacity: 0; }
  #duel-chat.open .dc-msg.old { opacity: 0.78; }
  #duel-chat .dc-who {
    font-weight: 700;
    color: var(--mc, #f1d9a4);
    margin-right: 6px;
    letter-spacing: 0.02em;
  }
  #duel-chat .dc-txt { color: #f8efdc; }
  #duel-chat .dc-sys {
    padding: 2px 8px;
    font-style: italic;
    color: #d8ccb2;
    background: rgba(11, 7, 22, 0.48);
    border-left: 2px solid rgba(241, 217, 164, 0.45);
    border-radius: 3px;
    transition: opacity 0.6s ease;
  }
  #duel-chat .dc-sys.old { opacity: 0; }
  #duel-chat.open .dc-sys.old { opacity: 0.68; }
  #duel-chat .dc-bar {
    display: none;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    background: rgba(11, 7, 22, 0.88);
    border: 1px solid rgba(241, 217, 164, 0.55);
    border-radius: 4px;
    box-shadow: 0 4px 18px rgba(4, 2, 12, 0.65);
    pointer-events: auto;
  }
  #duel-chat.open .dc-bar { display: flex; }
  #duel-chat .dc-tag {
    flex: none;
    font: 600 11px/1 var(--f-label, Georgia, serif);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #f1d9a4;
    opacity: 0.85;
  }
  #duel-chat input {
    flex: 1 1 auto;
    min-width: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: #fff6dc;
    font: inherit;
    caret-color: #ffe2a0;
  }
  #duel-chat input::placeholder { color: rgba(216, 204, 178, 0.55); font-style: italic; }
  #duel-chat .dc-hint {
    align-self: flex-start;
    padding: 2px 7px;
    font: italic max(11px, 1.35vh)/1.2 var(--f-book, Georgia, serif);
    color: rgba(241, 217, 164, 0.62);
    cursor: pointer;
    pointer-events: auto;
    transition: opacity 0.4s ease;
  }
  #duel-chat.open .dc-hint { display: none; }
  #duel-chat .dc-hint.dim { opacity: 0.28; }
`;

export function createDuelChat({ onSend = () => {}, onState = () => {}, online = () => false, hear = () => {}, placeholder = 'Type message or /gg /gl /wp · Enter to send/close', raised = false } = {}) {
  const root = document.createElement('div');
  root.id = 'duel-chat';
  root.classList.toggle('raised', raised);
  root.hidden = true;
  root.innerHTML = `<style>${CSS}</style><div class="dc-log" aria-live="polite"></div><div class="dc-bar"><span class="dc-tag">Say</span><input type="text" maxlength="${MAX_LEN}" autocomplete="off" spellcheck="false" placeholder="${placeholder}"></div><div class="dc-hint">Enter · Chat</div>`;
  document.body.appendChild(root);

  const log = root.querySelector('.dc-log');
  const bar = root.querySelector('.dc-bar');
  const input = root.querySelector('input');
  const hint = root.querySelector('.dc-hint');

  let isOpen = false;
  let lastSent = 0;
  let hintTimer = 0;
  let botTimer = 0;
  let queueTimer = 0;
  let escUntil = 0;
  const rows = [];

  function push({ who, text, side = 'you', system = false }) {
    const clean = normalizeChatText(text);
    if (!clean) return;
    const row = document.createElement('div');
    if (system) {
      row.className = 'dc-sys';
      row.textContent = clean;
    } else {
      row.className = 'dc-msg';
      row.style.setProperty('--mc', side === 'you' ? '#ffd06b' : '#ff8cd6');
      const wEl = document.createElement('span');
      wEl.className = 'dc-who';
      wEl.textContent = who;
      const tEl = document.createElement('span');
      tEl.className = 'dc-txt';
      tEl.textContent = clean;
      row.append(wEl, tEl);
    }
    log.appendChild(row);
    const entry = { row, timer: setTimeout(() => row.classList.add('old'), FADE_MS) };
    rows.push(entry);
    while (rows.length > MAX_LINES) {
      const dead = rows.shift();
      clearTimeout(dead.timer);
      dead.row.remove();
    }
  }

  function setOpen(next) {
    if (isOpen === next) return;
    isOpen = next;
    root.classList.toggle('open', isOpen);
    if (isOpen) {
      input.value = '';
      input.focus({ preventScroll: true });
    } else {
      input.value = '';
      input.blur();
    }
    onState(isOpen);
  }

  function deliver(text) {
    lastSent = performance.now();
    if (onSend(text) === true) return;
    push({ who: 'You', text, side: 'you' });
    // Friendly offline Practise reply so solo players can also test chat naturally
    if (!online()) {
      const hit = BOT_REPLIES.find(([re]) => re.test(text));
      if (hit) {
        clearTimeout(botTimer);
        botTimer = setTimeout(() => {
          if (!root.hidden) {
            push({ who: 'Rival', text: hit[1], side: 'foe' });
            hear('move');
          }
        }, 850);
      }
    }
  }

  function submit() {
    const now = performance.now();
    const text = normalizeChatText(input.value);
    setOpen(false);
    if (!text) return;
    const wait = RATE_MS - (now - lastSent);
    if (wait > 0) {
      // Queue briefly instead of silently dropping back-to-back messages like /gg -> /rm
      clearTimeout(queueTimer);
      queueTimer = setTimeout(() => { if (!root.hidden) deliver(text); }, wait);
      return;
    }
    deliver(text);
  }

  // Keep clicks inside the chat bar from bubbling to window's lockPointer handler (which would blur & discard the draft)
  bar.addEventListener('mousedown', (e) => e.stopPropagation());
  hint.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); setOpen(true); });
  input.addEventListener('keydown', (e) => {
    // Capture every key while typing so game binds never fire behind the input
    e.stopPropagation();
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      submit();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      escUntil = performance.now() + 300;
      setOpen(false);
    }
  });
  input.addEventListener('keyup', (e) => e.stopPropagation());
  input.addEventListener('blur', () => { if (isOpen) setOpen(false); });

  return {
    get open() { return isOpen; },
    get escRecent() { return performance.now() < escUntil; },
    get el() { return root; },
    show() {
      root.hidden = false;
      hint.classList.remove('dim');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => hint.classList.add('dim'), 7000);
    },
    hide() {
      if (isOpen) setOpen(false);
      root.hidden = true;
      clearTimeout(botTimer);
      clearTimeout(queueTimer);
    },
    openInput() {
      if (root.hidden) return;
      setOpen(true);
    },
    close() { setOpen(false); },
    receive(who, text) {
      push({ who: who || 'Rival', text, side: 'foe' });
      hear('move');
    },
    system(text) { push({ text, system: true }); },
    clear() {
      if (isOpen) setOpen(false);
      clearTimeout(botTimer);
      clearTimeout(queueTimer);
      while (rows.length) { const d = rows.shift(); clearTimeout(d.timer); d.row.remove(); }
    },
  };
}
