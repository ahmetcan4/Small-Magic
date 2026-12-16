// Keyboard, mouse and gamepad, read once a frame into one plain state.
//   move: {x, y} (x right, y forward, length 0..1), walk, sprint, strafe (held), guard, other (held: strafe's two apart),
//   jump (pressed this frame), look: {x, y} (radians this frame), zoom (wheel steps this frame)
import { binds } from './binds.js';
import { axis } from './pads.js';

/**
 * Takes the mouse for looking: its raw movement where the browser gives it (no pointer acceleration, and none of the
 * jumps Chrome on Windows sometimes reports with it), else as it comes.
 */
export function lockPointer(el) {
  const plain = () => el.requestPointerLock?.()?.catch?.(() => {});
  try {
    const p = el.requestPointerLock?.({ unadjustedMovement: true });
    p?.catch?.(plain);
  } catch { plain(); }
}

const NAV = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', 'Tab', 'AltLeft', 'AltRight']);

export class Input {
  constructor(el, { pads = true } = {}) {
    this.el = el;
    this.pads = pads; // off in headless checks: this PC's real gamepad shows up in headless browsers too
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, wheel: 0, right: false, drag: false, usual: 0, held: null };
    this.walkToggle = false;
    this.pad = { a: false, l3: false, sprint: false, lb: false, rb: false, bookB: false, navWay: 0, navFor: 0, start: false, any: false, b: false, x: false, y: false, r3: false };
    this.padLook = 1;    // how fast the right stick turns the view, as a part of how it was made
    this.hush = false;   // buttons held from before (a menu was up) do nothing until all are let go
    this.sensitivity = 0.0022;
    this.override = null; // scripted input for captures
    this.touch = null;    // touch controller source (src/touch.js)
    this.lockable = true;
    this.airborne = false;
    this.flying = false; // told by the page: while the Warden flies, the d-pad's down is a sinking, not a zoom
    this.raw = false;    // while a 2D overlay (the book of spells) takes mouse deltas directly, never hold back large moves
    // Zero-GC reusable state objects returned by read(dt) each frame.
    this._move = { x: 0, y: 0 };
    this._look = { x: 0, y: 0 };
    this._mouse = { x: 0, y: 0 };
    this._nav = { x: 0, y: 0 };
    this._duel = { fire: false, ward: false, frost: false, dash: false, wall: false, blast: false };
    this._state = {
      move: this._move, walk: false, sprint: false, strafe: false, guard: false, other: false,
      timeKey: false, jump: false, jumpHeld: false, sink: false, padSink: false, dash: false,
      reset: false, resetHold: 0, drop: false, look: this._look, zoom: 0, device: 'keyboard',
      cast: null, spell: 0, pause: false, any: false, view: false, duel: null, pick: 0, vow: 0,
      book: false, bookHit: false, mouse: this._mouse, nav: null, ok: false, back: false, alt: false,
      lock: false, order: null, padOrder: null,
    };
    const typing = () => document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA';
    const down = (e) => {
      if (typing()) return;
      // (none of the keys that move a page or the focus round it does so here: not this page, nor Patch's round it, which
      // a key the game does not want scrolls; nor where a pad comes as keys, as some do on an iPad (#42))
      if (NAV.has(e.code) || binds.matches('book', e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (e.code === 'CapsLock') this.walkToggle = !this.walkToggle;
    };
    const up = (e) => this.keys.delete(e.code);
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    // (the window left: whatever was held is let go, the right button too, whose letting go is not seen from outside it)
    addEventListener('blur', () => { this.keys.clear(); this.mouse.right = false; });
    el.addEventListener('mousedown', (e) => {
      if (e.button === 2) this.mouse.right = true;
      // a click locks the mouse for looking, except while a panel or the replay wants the mouse
      if (e.button === 0 && this.lockable && document.pointerLockElement !== el) lockPointer(el);
    });
    addEventListener('mouseup', (e) => { if (e.button === 2) this.mouse.right = false; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === el || this.mouse.right) {
        // (now and then the browser reports a move of hundreds of pixels the mouse never made, often straight back the
        // way it came, and the view is thrown back where it was: one far out of line with the moves before it is dropped)
        // (it is held back a move, not dropped at once: if the next goes on the same way, and is not far smaller, the
        // hand did make it, a quick turn begun, and both are taken. Dropped outright, a quick turn begun from a slow
        // one was lost whole, every move of it as far out of line as the first.)
        const mx = e.movementX, my = e.movementY, big = Math.max(Math.abs(mx), Math.abs(my)), held = this.mouse.held;
        const odd = !this.raw && big > 250 && big > 6 * this.mouse.usual + 60;
        const goesOn = held && held.x * mx + held.y * my > 0 && big * 4 >= held.big;
        if (odd && !goesOn) { this.mouse.held = { x: mx, y: my, big }; return; }
        this.mouse.held = null;
        if (goesOn) { this.mouse.usual += (held.big - this.mouse.usual) * 0.25; this.mouse.x += held.x; this.mouse.y += held.y; }
        this.mouse.usual += (big - this.mouse.usual) * 0.25;
        this.mouse.x += mx; this.mouse.y += my;
      }
    });
    el.addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }

  /** What was pressed and moved while the game was not reading it (stopped, or a menu up): none of it is acted on. */
  forget() {
    this.pressed.clear();
    this.mouse.x = this.mouse.y = this.mouse.wheel = 0; this.mouse.held = null;
    this.touch?.forget?.();
  }

  read(dt) {
    if (this.override) return this.override(dt);
    const k = this.keys, p = this.pressed;
    let x = (binds.has('right', k) ? 1 : 0) - (binds.has('left', k) ? 1 : 0);
    let y = (binds.has('forward', k) ? 1 : 0) - (binds.has('back', k) ? 1 : 0);
    let len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    const s = this._state, locked = document.pointerLockElement === this.el;
    this._move.x = x; this._move.y = y;
    this._look.x = this.mouse.x * this.sensitivity; this._look.y = this.mouse.y * this.sensitivity;
    this._mouse.x = this.mouse.x; this._mouse.y = this.mouse.y;
    s.move = this._move;
    s.walk = this.walkToggle !== (k.has('AltLeft') || k.has('AltRight'));
    s.sprint = binds.has('dash', k);
    s.strafe = (this.mouse.right && locked) || binds.has('wall', k);
    // (the same two apart: the right button is the shield (shield.js), and the key a spell's second use)
    s.guard = this.mouse.right && locked; s.other = binds.has('wall', k);
    s.timeKey = binds.has('time', p);
    s.jump = binds.has('jump', p); s.jumpHeld = binds.has('jump', k); s.sink = binds.has('sink', k); s.padSink = false;
    // (the sandbox: Dash key pressed is a dash, and held on is a sprint; a duel reads its own keys)
    s.dash = binds.has('dash', p); s.reset = false; s.resetHold = 0;
    s.drop = binds.has('drop', p); s.rise = false;
    s.look = this._look;
    s.zoom = this.mouse.wheel;
    s.device = 'keyboard';
    // (from a pad or touch: the cast held, a step to the next spell or the last, pause pressed, any button down;
    // the view changed; and the duel's own buttons, `duel`: fire, ward and frost held, the rest pressed this frame)
    s.cast = null; s.spell = 0; s.pause = false; s.any = false; s.view = false; s.duel = null;
    // (`pick`: a pad's d-pad struck left (-1) or right (1): which of a spell's two, where it has two: the Shrine)
    s.pick = 0;
    // (`vow`: a pad's d-pad held up (1) or down (-1): while the Shrine waits, how wide it is to be)
    s.vow = 0;
    // (the book of spells, in the sandbox: `bookHit`, book key struck this frame, which opens it or shuts it;
    // `mouse`, how far the mouse itself has gone this frame, whatever the looking is set to: the book's pointer goes by it;
    // `nav`, `ok`, `back`, `alt`: stepping through the book on a pad)
    s.book = false; s.bookHit = binds.has('book', p); s.mouse = this._mouse; s.nav = null; s.ok = false; s.back = false; s.alt = false;
    // (X: the eye kept softly on the foe, or let go (`lock`). The dodge is Dash: guard.js reads it from the dash)
    s.lock = binds.has('lock', p);
    s.order = binds.has('allyAttack', p) ? 'attack' : binds.has('drop', p) ? 'guard' : binds.has('allyFollow', p) ? 'follow' : null;
    s.padOrder = null;
    this.mouse.x = this.mouse.y = this.mouse.wheel = 0;
    this.pressed.clear();

    // gamepad: left stick moves (its tilt sets the speed), right stick looks, pressing the left stick sprints, the
    // bottom button jumps (held, in flight, rises), the right trigger casts, the shoulders change spell, the touchpad is
    // the book of spells, Start pauses; X / Square is T (time), the d-pad's down held in flight sinks (C)
    let pad = null;
    if (this.pads && navigator.getGamepads) {
      const gps = navigator.getGamepads();
      for (let i = 0; i < gps.length; i++) { const g = gps[i]; if (g && g.connected) { pad = g; break; } }
    }
    if (pad) {
      const dz = (v) => (Math.abs(v) < 0.15 ? 0 : Math.sign(v) * (Math.abs(v) - 0.15) / 0.85);
      // (each axis as a stick's: one that rests at an end, a trigger read where a stick is, is not read: pads.js)
      let px = dz(axis(pad, 0)), py = -dz(axis(pad, 1));
      const pl = Math.hypot(px, py);
      if (pl > 1) { px /= pl; py /= pl; }
      const btn = (i) => !!pad.buttons[i]?.pressed;
      if (pl > 0.01) { this._move.x = px; this._move.y = py; s.device = 'pad'; s.walk = false; }
      const rx = dz(axis(pad, 2)), ry = dz(axis(pad, 3));
      this._look.x += rx * Math.abs(rx) * 3.2 * dt * this.padLook;
      this._look.y += ry * Math.abs(ry) * 2.2 * dt * this.padLook;
      // (buttons that were down when a menu went: nothing is made of them until every one is let go)
      let held = false, anyBtn = false;
      for (let i = 0; i < pad.buttons.length; i++) {
        if (i === 16) continue;
        const b = pad.buttons[i];
        if (b.pressed) anyBtn = true;
        if (b.pressed || b.value > 0.4) held = true;
      }
      if (this.hush && !held) this.hush = false;
      if (this.hush) { s.any = true; if (rx || ry || pl > 0.01) s.device = 'pad'; return s; }
      if (btn(10) && !this.pad.l3) { if (this.airborne) s.drop = true; else this.pad.sprint = !this.pad.sprint; }
      if (pl < 0.2) this.pad.sprint = false;
      if (this.pad.sprint) s.sprint = true;
      s.cast = (pad.buttons[7]?.value ?? 0) > 0.4;
      // (a shoulder struck is a step to the next spell carried, or the last)
      if (btn(5) && !this.pad.rb) s.spell = 1; else if (btn(4) && !this.pad.lb) s.spell = -1;
      this.pad.rb = btn(5); this.pad.lb = btn(4);
      if (btn(14) && !this.pad.dl) s.pick = -1; else if (btn(15) && !this.pad.dr) s.pick = 1;
      // (the d-pad's right struck: attack; its left let go of soon: guard; held on: follow)
      if (btn(15) && !this.pad.dr) s.padOrder = 'attack';
      if (btn(14)) { this.pad.dlFor = (this.pad.dlFor ?? 0) + dt; if (this.pad.dlFor >= 0.5 && !this.pad.dlDone) { this.pad.dlDone = true; s.padOrder = 'follow'; } }
      else { if (this.pad.dl && !this.pad.dlDone && (this.pad.dlFor ?? 0) < 0.5) s.padOrder = 'guard'; this.pad.dlFor = 0; this.pad.dlDone = false; }
      this.pad.dl = btn(14); this.pad.dr = btn(15);
      // (the book of spells: the touchpad pressed, or the button where an Xbox pad has View, opens it and shuts it)
      { const b = btn(8) || btn(17); if (b && !this.pad.bookB) s.bookHit = true; this.pad.bookB = b; }
      // (`nav`: a step up, down, left or right, by the d-pad or the left stick pushed over)
      { const lx = axis(pad, 0), ly = axis(pad, 1), far = Math.max(Math.abs(lx), Math.abs(ly)) > 0.6;
        const way = btn(14) ? 1 : btn(15) ? 2 : btn(12) ? 3 : btn(13) ? 4 : !far ? 0 : Math.abs(lx) > Math.abs(ly) ? (lx < 0 ? 1 : 2) : ly < 0 ? 3 : 4;
        let navCode = 0;
        if (way !== this.pad.navWay) { this.pad.navWay = way; this.pad.navFor = 0; if (way) navCode = way; }
        else if (way) { const was = this.pad.navFor; this.pad.navFor += dt; if (this.pad.navFor > 0.34 && Math.floor((this.pad.navFor - 0.34) / 0.125) !== Math.floor((Math.max(was, 0.34) - 0.34) / 0.125)) navCode = way; }
        if (navCode) { this._nav.x = navCode === 1 ? -1 : navCode === 2 ? 1 : 0; this._nav.y = navCode === 3 ? -1 : navCode === 4 ? 1 : 0; s.nav = this._nav; } }
      if (btn(9) && !this.pad.start) s.pause = true;
      s.any = anyBtn;
      this.pad.start = btn(9);
      s.ok = btn(0) && !this.pad.a; s.back = btn(1) && !this.pad.b; s.alt = btn(2) && !this.pad.x;
      if (btn(0) && !this.pad.a) s.jump = true;
      if (btn(0)) s.jumpHeld = true;
      if ((pad.buttons[6]?.value ?? 0) > 0.4) s.strafe = s.guard = true;
      if (btn(3)) s.other = true;
      if (btn(12)) s.zoom -= 4 * dt;
      // (the d-pad's down, held: in flight, a sinking, as C is; on the ground, the view drawn back)
      if (btn(13)) { s.padSink = true; if (!this.flying) s.zoom += 4 * dt; }
      s.vow = (btn(12) ? 1 : 0) - (btn(13) && !this.flying ? 1 : 0);
      if (btn(2) && !this.pad.x) s.timeKey = true;
      const rt = (pad.buttons[7]?.value ?? 0) > 0.4;
      this._duel.fire = btn(5); this._duel.ward = (pad.buttons[6]?.value ?? 0) > 0.4; this._duel.frost = btn(4);
      this._duel.dash = rt && !this.pad.rt; this._duel.wall = btn(2) && !this.pad.x; this._duel.blast = btn(3) && !this.pad.y;
      s.duel = this._duel;
      // (the top one of the four, held for half a second: everything is put back as it was. Once a hold.)
      this.pad.yFor = btn(3) ? (this.pad.yFor ?? 0) + dt : 0;
      if (this.pad.yFor >= 0.5 && !this.pad.yDone) { s.reset = true; this.pad.yDone = true; }
      s.resetHold = this.pad.yDone ? 0 : Math.min(1, this.pad.yFor / 0.5);
      if (btn(1) && !this.pad.b) s.dash = true;
      this.pad.b = btn(1);
      if (!btn(3)) this.pad.yDone = false;
      if (btn(11) && !this.pad.r3) s.view = true;
      this.pad.rt = rt; this.pad.x = btn(2); this.pad.y = btn(3); this.pad.r3 = btn(11);
      this.pad.a = btn(0); this.pad.l3 = btn(10);
      if (rx || ry || pl > 0.01 || s.any) s.device = 'pad';
    }

    // Touch controls (src/touch.js): merges floating joystick, raw look + aim-while-cast, and action buttons cleanly.
    if (this.touch) this.touch.merge(s, this._duel, dt);
    return s;
  }
}
