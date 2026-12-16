// Native-feeling mobile touch controls ("Glass Grimoire") for Small Magic: Eclipse.
//
// Architecture:
//   - Left half: Dynamic floating analog joystick (Wild Rift / Brawl Stars style) with
//     deadzone, smooth nonlinear curve, dynamic tether-follow, and outer sprint-lock ring.
//   - Right half: Direct 1:1 touch camera look with subtle velocity acceleration + soft
//     magnetic aim-assist toward hostile bosses/rivals (toggleable in Settings).
//   - Primary Cast Orb: Shows equipped spell's painted medallion + live charge/cooldown arc,
//     AND supports simultaneous Aim-While-Casting (slide thumb on Cast to steer aim/draw!)
//     plus a Wild Rift-style Drag-to-Cancel crimson sigil when holding charged spells.
//   - Right-Thumb Action Arc: Ergonomic curve for Dash (with up-swipe Vault & charge pips),
//     Shield/Parry (with cooldown arc), Jump (double-tap Fly + contextual Sink/Drop),
//     and Lock-On (when a foe is present).
//   - Duel Mode: Auto-switches the action arc to all 6 Duel Kit slots with painted medallions.
//   - Contextual Glass Controls: Direct-on-glass Cleave line drawing, Shrine Slow/Fast/Size
//     pills, Resume Time pill, and bottom-center tactile Spell Dock + Grimoire button.
//   - Zero per-frame DOM allocations or layout reads; GPU-composited transform/opacity only.

const CSS = `
#touch-hud {
  position: fixed;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  --safe-t: env(safe-area-inset-top, 0px);
  --safe-r: env(safe-area-inset-right, 0px);
  --safe-b: env(safe-area-inset-bottom, 0px);
  --safe-l: env(safe-area-inset-left, 0px);
  --gold: #ffe2a0;
  --gold-dim: rgba(241, 217, 164, 0.42);
  --ink-bg: rgba(13, 10, 24, 0.62);
  --ink-deep: rgba(10, 7, 20, 0.82);
  --teal: #4ec4ba;
  --ember: #ff7a2a;
  --crimson: #e0363e;
  opacity: 1;
  transition: opacity 0.18s ease;
}
#touch-hud[hidden] { display: none !important; }
body:is(.titled, .menued, .booked, .shot, .garden, .hud-hush) #touch-hud {
  opacity: 0 !important;
  pointer-events: none !important;
}
body:is(.titled, .menued, .booked, .shot, .garden, .hud-hush) #touch-hud * {
  pointer-events: none !important;
}

/* Hide desktop-only chrome when touch UI is active, and keep player/boss HUD clear of touch buttons */
body.touch-ui #spells,
body.touch-ui #grab,
body.touch-ui #hint,
body.touch-ui #duel .sk .key,
body.touch-ui #duel .sk .note,
body.touch-ui #duel .sp > i,
body.touch-ui #duel .sp > u.alt,
body.touch-ui #duel-chat .dc-hint { display: none !important; }
body.touch-ui #cb .life {
  top: calc(var(--safe-t, 0px) + 14px);
  bottom: auto;
  left: calc(var(--safe-l, 0px) + 14px);
  width: clamp(118px, 20vw, 190px);
}
body.touch-ui #cb .ally {
  top: calc(var(--safe-t, 0px) + 38px);
  bottom: auto;
  left: calc(var(--safe-l, 0px) + 14px);
}
body.touch-ui #duel.boss .his {
  bottom: calc(var(--safe-b, 0px) + 64px);
  width: min(44vw, 340px);
}
body.touch-ui #prompt {
  left: 50%;
  transform: translateX(-50%);
  bottom: calc(var(--safe-b, 0px) + 100px);
  font-size: 12px;
}

/* Full-screen invisible capture layer underneath buttons for floating stick & camera look */
#touch-hud .tc-pad {
  position: absolute;
  inset: 0;
  pointer-events: auto;
  touch-action: none;
}

/* Floating Left Movement Joystick */
#touch-hud .tc-stick {
  position: fixed;
  left: 0;
  top: 0;
  width: 124px;
  height: 124px;
  margin: -62px 0 0 -62px;
  border-radius: 50%;
  border: 1.5px solid rgba(241, 217, 164, 0.34);
  background: radial-gradient(circle, rgba(16, 12, 30, 0.28) 0%, rgba(12, 9, 24, 0.52) 72%, rgba(255, 226, 160, 0.08) 100%);
  box-shadow: inset 0 0 18px rgba(0, 0, 0, 0.45), 0 0 14px rgba(10, 7, 22, 0.45);
  opacity: 0.32;
  transition: opacity 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
  pointer-events: none;
  will-change: transform, opacity;
}
#touch-hud .tc-stick.active {
  opacity: 0.96;
  border-color: rgba(255, 226, 160, 0.72);
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.55), 0 0 18px rgba(255, 210, 120, 0.18);
}
#touch-hud .tc-stick.sprint {
  border-color: var(--teal);
  box-shadow: inset 0 0 22px rgba(78, 196, 186, 0.24), 0 0 20px rgba(78, 196, 186, 0.35);
}
#touch-hud .tc-stick-ring {
  position: absolute;
  inset: 14px;
  border-radius: 50%;
  border: 1px dashed rgba(241, 217, 164, 0.22);
}
#touch-hud .tc-stick-sprint {
  position: absolute;
  left: 50%;
  top: -18px;
  transform: translateX(-50%);
  font: 600 9px/1 var(--f-label, sans-serif);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--teal);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
  opacity: 0;
  transition: opacity 0.14s ease;
}
#touch-hud .tc-stick.sprint .tc-stick-sprint { opacity: 1; }
#touch-hud .tc-knob {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 50px;
  height: 50px;
  margin: -25px 0 0 -25px;
  border-radius: 50%;
  background: radial-gradient(circle at 38% 34%, rgba(255, 240, 200, 0.92), rgba(212, 168, 86, 0.78) 54%, rgba(30, 22, 48, 0.92) 100%);
  border: 1.5px solid rgba(255, 242, 208, 0.85);
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.6), 0 0 14px rgba(255, 210, 120, 0.3);
  will-change: transform;
}
#touch-hud .tc-stick.sprint .tc-knob {
  background: radial-gradient(circle at 38% 34%, #d8fff8, var(--teal) 58%, #10323a 100%);
  border-color: #c8fff6;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.6), 0 0 18px rgba(78, 196, 186, 0.65);
}

/* Shared Glass Action Button Aesthetics */
#touch-hud .tc-btn {
  position: fixed;
  pointer-events: auto;
  touch-action: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1.5px solid rgba(241, 217, 164, 0.48);
  background: radial-gradient(circle at 35% 30%, rgba(34, 26, 56, 0.78), rgba(12, 9, 24, 0.84));
  color: #f6ead0;
  box-shadow: 0 4px 16px rgba(4, 2, 12, 0.62), inset 0 1px 1px rgba(255, 242, 208, 0.22);
  transition: transform 0.1s cubic-bezier(0.2, 0.8, 0.2, 1), border-color 0.14s ease, box-shadow 0.14s ease, opacity 0.16s ease;
  will-change: transform;
  box-sizing: border-box;
  overflow: visible;
}
#touch-hud .tc-btn.down {
  transform: scale(0.9);
  border-color: var(--gold);
  box-shadow: 0 2px 10px rgba(4, 2, 12, 0.75), 0 0 18px rgba(255, 218, 130, 0.45), inset 0 0 14px rgba(255, 226, 160, 0.22);
}
#touch-hud .tc-btn svg.tc-ic {
  width: 52%;
  height: 52%;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}
#touch-hud .tc-btn .tc-lbl {
  position: absolute;
  bottom: -13px;
  left: 50%;
  transform: translateX(-50%);
  font: 600 9px/1 var(--f-label, sans-serif);
  letter-spacing: 0.11em;
  text-transform: uppercase;
  color: rgba(246, 234, 208, 0.88);
  text-shadow: 0 1px 4px rgba(6, 4, 16, 0.96), 0 0 6px rgba(6, 4, 16, 0.92);
  white-space: nowrap;
  pointer-events: none;
}
#touch-hud .tc-btn .tc-ring {
  position: absolute;
  inset: -4px;
  width: calc(100% + 8px);
  height: calc(100% + 8px);
  transform: rotate(-90deg);
  pointer-events: none;
}
#touch-hud .tc-btn .tc-ring circle {
  fill: none;
  stroke: transparent;
  stroke-width: 2.6;
  stroke-linecap: round;
}
#touch-hud .tc-btn .tc-ring .tc-track { stroke: rgba(241, 217, 164, 0.14); }
#touch-hud .tc-btn .tc-ring .tc-fill {
  stroke: var(--c, var(--gold));
  stroke-dasharray: 1;
  stroke-dashoffset: calc(1 - var(--p, 0));
  filter: drop-shadow(0 0 4px var(--c, var(--gold)));
}
#touch-hud .tc-btn .tc-art {
  position: absolute;
  inset: 3px;
  width: calc(100% - 6px);
  height: calc(100% - 6px);
  border-radius: 50%;
  object-fit: cover;
  pointer-events: none;
}
#touch-hud .tc-btn .tc-cd {
  position: absolute;
  inset: 2px;
  border-radius: 50%;
  background: conic-gradient(rgba(10, 7, 20, 0.78) calc(var(--cd, 0) * 360deg), transparent 0);
  pointer-events: none;
  display: grid;
  place-items: center;
  font: 600 13px/1 var(--f-label, sans-serif);
  color: #fff6dc;
  text-shadow: 0 1px 4px #000;
}
#touch-hud .tc-btn .tc-cd:empty { background: conic-gradient(rgba(10, 7, 20, 0.72) calc(var(--cd, 0) * 360deg), transparent 0); }

/* Right-Thumb Cluster Anchors */
#touch-hud .tc-cast {
  right: calc(var(--safe-r) + 20px);
  bottom: calc(var(--safe-b) + 24px);
  width: 82px;
  height: 82px;
  border-width: 2px;
  border-color: var(--c, var(--gold));
  box-shadow: 0 6px 22px rgba(4, 2, 12, 0.72), 0 0 22px color-mix(in srgb, var(--c, #ffe2a0) 32%, transparent);
}
#touch-hud .tc-cast .tc-lbl {
  bottom: -17px;
  font-size: 10px;
  color: var(--gold);
}
#touch-hud .tc-cast.down {
  transform: scale(0.93);
  box-shadow: 0 3px 14px rgba(4, 2, 12, 0.8), 0 0 28px color-mix(in srgb, var(--c, #ffe2a0) 65%, transparent);
}

/* Ergonomic Arc Around Cast Orb */
#touch-hud .tc-dash {
  right: calc(var(--safe-r) + 114px);
  bottom: calc(var(--safe-b) + 18px);
  width: 58px;
  height: 58px;
  --c: var(--teal);
}
#touch-hud .tc-dash .tc-pips {
  position: absolute;
  top: -7px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 4px;
  pointer-events: none;
}
#touch-hud .tc-dash .tc-pips i {
  width: 6px;
  height: 6px;
  transform: rotate(45deg);
  border: 1px solid rgba(241, 217, 164, 0.65);
  background: rgba(14, 12, 26, 0.85);
  transition: background-color 0.14s, box-shadow 0.14s;
}
#touch-hud .tc-dash .tc-pips i.on {
  background: var(--teal);
  border-color: #c8fff6;
  box-shadow: 0 0 6px var(--teal);
}
#touch-hud .tc-dash.empty { opacity: 0.48; }

#touch-hud .tc-shield {
  right: calc(var(--safe-r) + 110px);
  bottom: calc(var(--safe-b) + 100px);
  width: 52px;
  height: 52px;
  --c: #9fe6ff;
}
#touch-hud .tc-shield.active {
  border-color: #9fe6ff;
  background: radial-gradient(circle, rgba(78, 196, 224, 0.36), rgba(14, 24, 42, 0.88));
  box-shadow: 0 0 20px rgba(130, 225, 255, 0.55);
}

#touch-hud .tc-jump {
  right: calc(var(--safe-r) + 28px);
  bottom: calc(var(--safe-b) + 128px);
  width: 52px;
  height: 52px;
  --c: var(--gold);
}
#touch-hud .tc-jump.flying {
  border-color: var(--teal);
  color: #c8fff6;
  box-shadow: 0 0 18px rgba(78, 196, 186, 0.5);
}

#touch-hud .tc-sink {
  right: calc(var(--safe-r) + 28px);
  bottom: calc(var(--safe-b) + 196px);
  width: 46px;
  height: 46px;
  --c: var(--teal);
}

#touch-hud .tc-lock {
  right: calc(var(--safe-r) + 102px);
  bottom: calc(var(--safe-b) + 170px);
  width: 46px;
  height: 46px;
  --c: var(--ember);
}
#touch-hud .tc-lock.locked {
  border-color: var(--ember);
  color: #ffd4a0;
  background: radial-gradient(circle, rgba(255, 110, 40, 0.34), rgba(24, 12, 16, 0.88));
  box-shadow: 0 0 18px rgba(255, 110, 40, 0.6);
}

/* Duel Mode Extra Ability Arc (generous thumb-radius clearance, zero overlapping labels) */
#touch-hud .tc-duel-wall {
  right: calc(var(--safe-r) + 188px);
  bottom: calc(var(--safe-b) + 20px);
  width: 50px;
  height: 50px;
}
#touch-hud .tc-duel-blast {
  right: calc(var(--safe-r) + 180px);
  bottom: calc(var(--safe-b) + 92px);
  width: 50px;
  height: 50px;
}
#touch-hud .tc-duel-frost {
  right: calc(var(--safe-r) + 114px);
  bottom: calc(var(--safe-b) + 172px);
  width: 50px;
  height: 50px;
}

/* Wild Rift / Brawl Stars Drag-to-Cancel Sigil */
#touch-hud .tc-cancel {
  position: fixed;
  right: calc(var(--safe-r) + 168px);
  bottom: calc(var(--safe-b) + 154px);
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: 1.5px solid rgba(224, 54, 62, 0.65);
  background: radial-gradient(circle, rgba(64, 12, 18, 0.85), rgba(18, 6, 12, 0.9));
  color: #ff9c9e;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font: 600 9px/1 var(--f-label, sans-serif);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  pointer-events: none;
  opacity: 0;
  transform: scale(0.75);
  transition: opacity 0.14s ease, transform 0.14s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.12s, box-shadow 0.12s;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.6);
}
#touch-hud .tc-cancel.show {
  opacity: 0.92;
  transform: scale(1);
}
#touch-hud .tc-cancel.hot {
  opacity: 1;
  transform: scale(1.18);
  border-color: #ff6268;
  background: radial-gradient(circle, rgba(224, 42, 52, 0.85), rgba(84, 10, 18, 0.94));
  color: #fff;
  box-shadow: 0 0 24px rgba(255, 62, 72, 0.78);
}
#touch-hud .tc-cancel svg { width: 22px; height: 22px; stroke: currentColor; stroke-width: 2.2; fill: none; }

/* Bottom-Center Mobile Spell Dock (9 Carried Medallions + Spellbook) */
#touch-hud .tc-dock {
  position: fixed;
  left: 50%;
  bottom: calc(var(--safe-b) + 10px);
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 8px;
  border-radius: 999px;
  background: rgba(12, 9, 24, 0.64);
  border: 1px solid rgba(241, 217, 164, 0.24);
  box-shadow: 0 6px 22px rgba(4, 2, 12, 0.58);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  pointer-events: auto;
  max-width: calc(100vw - 360px);
  overflow-x: auto;
  scrollbar-width: none;
  touch-action: pan-x;
}
#touch-hud .tc-dock::-webkit-scrollbar { display: none; }
#touch-hud .tc-slot {
  position: relative;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px solid rgba(201, 151, 74, 0.65);
  background: #100c1e;
  padding: 0;
  margin: 0;
  cursor: pointer;
  overflow: hidden;
  opacity: 0.76;
  transition: transform 0.14s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.14s, border-color 0.14s, box-shadow 0.14s;
  touch-action: manipulation;
}
#touch-hud .tc-slot img {
  position: absolute;
  inset: -14%;
  width: 128%;
  height: 128%;
  object-fit: cover;
  pointer-events: none;
}
#touch-hud .tc-slot.on {
  opacity: 1;
  transform: scale(1.16) translateY(-2px);
  border-color: var(--c, var(--gold));
  box-shadow: 0 0 12px color-mix(in srgb, var(--c, #ffe2a0) 75%, transparent);
  z-index: 2;
}
/* Boss Mode limits overlay (.bl from boss-limits-hud.js) mirrored on mobile Spell Dock & Cast Orb */
#touch-hud :is(.tc-slot, .tc-cast) > .bl { position: absolute; inset: 0; border-radius: 50%; pointer-events: none; z-index: 4; }
#touch-hud :is(.tc-slot, .tc-cast) > .bl::before { content: ''; position: absolute; inset: 2px; border-radius: 50%; background: conic-gradient(rgba(10, 8, 20, 0.78) calc(var(--k, 0) * 360deg), transparent 0); }
#touch-hud :is(.tc-slot, .tc-cast) > .bl:is([data-state="spent"], [data-state="opening"])::before { background: rgba(10, 8, 20, 0.62); }
#touch-hud :is(.tc-slot, .tc-cast) > .bl .bl-t { position: absolute; inset: 0; display: grid; place-items: center; font: 600 12px/1 var(--f-label, sans-serif); color: #ede6d6; text-shadow: 0 0 4px #000; }
#touch-hud .tc-cast > .bl .bl-t { font-size: 16px; }
#touch-hud :is(.tc-slot, .tc-cast) > .bl[data-state="open"] .bl-t { color: #ffe2a0; }
#touch-hud :is(.tc-slot, .tc-cast) > .bl .bl-l { position: absolute; right: -2px; top: -2px; width: 42%; height: 42%; color: #b9b2a3; filter: drop-shadow(0 0 2px #000); }
#touch-hud :is(.tc-slot, .tc-cast) > .bl .bl-l svg { width: 100%; height: 100%; display: block; }
#touch-hud :is(.tc-slot, .tc-cast) > .bl[data-state="open"] .bl-l { color: #ffe2a0; }
#touch-hud :is(.tc-slot, .tc-cast) > .bl .bl-c { position: absolute; left: -2px; bottom: -2px; min-width: 1.3em; padding: 0 3px; border-radius: 8px; background: rgba(10, 8, 20, 0.88); box-shadow: inset 0 0 0 1px #c9974a; font: 600 9.5px/1.35 var(--f-label, sans-serif); color: #f4dca6; text-align: center; }
#touch-hud :is(.tc-slot, .tc-cast) > .bl .bl-c:empty { display: none; }
#touch-hud .tc-slot-book {
  background: radial-gradient(circle, rgba(58, 44, 24, 0.9), rgba(20, 14, 30, 0.95));
  border-color: rgba(255, 226, 160, 0.7);
  display: grid;
  place-items: center;
  color: var(--gold);
  opacity: 0.92;
}
#touch-hud .tc-slot-book svg { width: 19px; height: 19px; stroke: currentColor; fill: none; stroke-width: 1.75; }

/* Minimal Top-Right Utility Buttons (Pause, View) — completely clear of top-left Boss/Duel HUD & portrait */
#touch-hud .tc-top {
  position: fixed;
  top: calc(var(--safe-t) + 10px);
  right: calc(var(--safe-r) + 12px);
  left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}
body.duel-touch #touch-hud .tc-top {
  top: auto;
  bottom: calc(var(--safe-b) + 12px);
  left: 50%;
  right: auto;
  transform: translateX(-50%);
}
#touch-hud .tc-pill {
  pointer-events: auto;
  touch-action: manipulation;
  height: 38px;
  min-width: 38px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid rgba(241, 217, 164, 0.36);
  background: rgba(12, 9, 24, 0.64);
  color: #f6ead0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font: 600 11px/1 var(--f-label, sans-serif);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  box-shadow: 0 3px 12px rgba(4, 2, 12, 0.5);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  transition: transform 0.1s ease, border-color 0.14s ease, background-color 0.14s ease;
}
#touch-hud .tc-pill.icon { padding: 0; width: 38px; }
#touch-hud .tc-pill.down, #touch-hud .tc-pill:active { transform: scale(0.92); border-color: var(--gold); }
#touch-hud .tc-pill svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }

/* Contextual Action Pills (Shrine Slow/Fast/Size, Time Resume, Cleave Cancel, Ally Order) stacked cleanly below top-right utility buttons */
#touch-hud .tc-ctx {
  position: fixed;
  top: calc(var(--safe-t) + 56px);
  right: calc(var(--safe-r) + 12px);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  pointer-events: none;
}
#touch-hud .tc-ctx-row {
  display: flex;
  align-items: center;
  gap: 6px;
  pointer-events: none;
}
#touch-hud .tc-pill.gold {
  border-color: rgba(255, 226, 160, 0.72);
  color: var(--gold);
  background: rgba(28, 20, 12, 0.78);
  box-shadow: 0 0 14px rgba(255, 198, 92, 0.28);
}
#touch-hud .tc-pill.danger {
  border-color: rgba(255, 108, 108, 0.75);
  color: #ffc2c2;
  background: rgba(46, 10, 16, 0.82);
}

/* Cleave Glass-Draw Prompt Banner */
#touch-hud .tc-cleave-hint {
  position: fixed;
  left: 50%;
  top: calc(var(--safe-t) + 18px);
  transform: translateX(-50%);
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(14, 10, 26, 0.76);
  border: 1px solid rgba(255, 226, 160, 0.55);
  color: var(--gold);
  font: 600 11px/1.2 var(--f-label, sans-serif);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  pointer-events: none;
  white-space: nowrap;
}

/* Responsive compact & portrait phone adjustments */
@media (max-width: 720px), (max-height: 420px) {
  #touch-hud .tc-cast { width: 72px; height: 72px; right: calc(var(--safe-r) + 18px); bottom: calc(var(--safe-b) + 22px); }
  #touch-hud .tc-dash { width: 50px; height: 50px; right: calc(var(--safe-r) + 104px); bottom: calc(var(--safe-b) + 16px); }
  #touch-hud .tc-shield { width: 46px; height: 46px; right: calc(var(--safe-r) + 102px); bottom: calc(var(--safe-b) + 88px); }
  #touch-hud .tc-jump { width: 46px; height: 46px; right: calc(var(--safe-r) + 28px); bottom: calc(var(--safe-b) + 114px); }
  #touch-hud .tc-sink { width: 42px; height: 42px; right: calc(var(--safe-r) + 28px); bottom: calc(var(--safe-b) + 176px); }
  #touch-hud .tc-lock { width: 42px; height: 42px; right: calc(var(--safe-r) + 98px); bottom: calc(var(--safe-b) + 154px); }
  #touch-hud .tc-duel-wall { width: 46px; height: 46px; right: calc(var(--safe-r) + 172px); bottom: calc(var(--safe-b) + 18px); }
  #touch-hud .tc-duel-blast { width: 46px; height: 46px; right: calc(var(--safe-r) + 168px); bottom: calc(var(--safe-b) + 86px); }
  #touch-hud .tc-duel-frost { width: 46px; height: 46px; right: calc(var(--safe-r) + 104px); bottom: calc(var(--safe-b) + 154px); }
  #touch-hud .tc-dock { max-width: calc(100vw - 270px); bottom: calc(var(--safe-b) + 8px); gap: 4px; padding: 4px 6px; }
  #touch-hud .tc-slot { width: 32px; height: 32px; }
  #touch-hud .tc-stick { width: 112px; height: 112px; margin: -56px 0 0 -56px; }
  #touch-hud .tc-knob { width: 44px; height: 44px; margin: -22px 0 0 -22px; }
}
@media (max-aspect-ratio: 1/1) {
  /* Portrait phone: dock sits cleanly above joystick/cast row so thumbs never collide with spell bar */
  #touch-hud .tc-dock {
    bottom: auto;
    top: calc(var(--safe-t) + 56px);
    max-width: calc(100vw - 24px);
  }
  body.touch-ui #cb .life { top: calc(var(--safe-t, 0px) + 104px); }
  body.touch-ui #cb .ally { top: calc(var(--safe-t, 0px) + 128px); }
}
`;

const ICONS = {
  pause: '<path d="M6 5h12M6 12h12M6 19h12"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.8"/>',
  dash: '<path d="M4 15c3-2 7-2 11-2M6 10c3-2 7-2 12-2M3 19c3-1 6-1 9-1"/><path d="M15 6l4 2-4 2"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3Z"/>',
  jump: '<path d="M12 19V6M6 11l6-6 6 6"/>',
  sink: '<path d="M12 5v13M6 13l6 6 6-6"/>',
  lock: '<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16.5h5.5A2.5 2.5 0 0 1 20 22V5.5Z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  time: '<path d="M7 4h10M7 20h10M8 4c0 4 4 5.5 4 8s-4 4-4 8M16 4c0 4-4 5.5-4 8s4 4 4 8"/>',
};

const svgIcon = (name) => `<svg class="tc-ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;
const svgRing = () => '<svg class="tc-ring" viewBox="0 0 44 44" aria-hidden="true"><circle class="tc-track" cx="22" cy="22" r="20"/><circle class="tc-fill" cx="22" cy="22" r="20" pathLength="1"/></svg>';

/**
 * Creates the Glass Grimoire touch control layer and hooks into Input + main game systems.
 */
export function createTouchControls({
  duel = false,
  duelKits = null,
  pvpSpells = null,
  spellsList = [],
  hasShield = true,
  canFly = true,
  haptics = null,
  onUse = () => {},
  onPause = () => {},
  onView = () => {},
  onSelectSpell = () => {},
  onCancelCast = () => {},
  onShrinePick = () => {},
  onShrineVow = () => {},
  onAllyOrder = () => {},
  getSensitivity = () => 1,
  getAimAssist = () => true,
  getAimTarget = null, // () => { dx, dy } normalized screen offset from center (-1..1) of nearest hostile in cone, or null
}) {
  if (typeof document === 'undefined') {
    return { active: false, setVisible() {}, merge() {}, sync() {}, forget() {}, destroy() {} };
  }

  // Inject styles once.
  if (!document.getElementById('touch-hud-style')) {
    const st = document.createElement('style');
    st.id = 'touch-hud-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  const root = document.createElement('div');
  root.id = 'touch-hud';
  root.hidden = true;
  if (duel) document.body.classList.add('duel-touch');

  // Invisible full-screen pad for dynamic floating joystick (left) & camera look / Cleave draw (right).
  const pad = document.createElement('div');
  pad.className = 'tc-pad';
  root.appendChild(pad);

  // Left floating joystick visual.
  const stickEl = document.createElement('div');
  stickEl.className = 'tc-stick';
  stickEl.innerHTML = '<div class="tc-stick-ring"></div><span class="tc-stick-sprint">Sprint</span><div class="tc-knob"></div>';
  const knobEl = stickEl.querySelector('.tc-knob');
  root.appendChild(stickEl);

  // Drag-to-cancel crimson sigil (shown while holding a chargeable spell).
  const cancelEl = document.createElement('div');
  cancelEl.className = 'tc-cancel';
  cancelEl.innerHTML = `${svgIcon('close')}<span>Cancel</span>`;
  root.appendChild(cancelEl);

  // Cleave direct-on-glass hint.
  const cleaveHintEl = document.createElement('div');
  cleaveHintEl.className = 'tc-cleave-hint';
  cleaveHintEl.textContent = 'Swipe across glass to cleave';
  cleaveHintEl.hidden = true;
  root.appendChild(cleaveHintEl);

  // Helper to build a circular glass action button.
  const makeBtn = (cls, inner, label = '') => {
    const b = document.createElement('div');
    b.className = `tc-btn ${cls}`;
    b.setAttribute('role', 'button');
    if (label) b.setAttribute('aria-label', label);
    b.innerHTML = `${svgRing()}${inner}${label ? `<span class="tc-lbl">${label}</span>` : ''}`;
    root.appendChild(b);
    return b;
  };

  // Primary Cast Orb (shows active spell's painted medallion + aim-while-casting!).
  const castBtn = makeBtn('tc-cast', '<img class="tc-art" alt="" draggable="false"/><div class="tc-cd"></div>', duel ? 'Cast' : 'Fire');
  const castImg = castBtn.querySelector('.tc-art');
  const castLbl = castBtn.querySelector('.tc-lbl');
  const castCd = castBtn.querySelector('.tc-cd');

  // Dash button with charge pips & up-swipe Vault support.
  const dashBtn = makeBtn('tc-dash', `<div class="tc-pips"><i></i><i></i><i></i></div>${svgIcon('dash')}`, 'Dash');
  const dashPips = [...dashBtn.querySelectorAll('.tc-pips i')];

  // Shield / Ward button (or Alt button when shield isn't active).
  const shieldBtn = makeBtn('tc-shield', svgIcon('shield'), duel ? 'Ward' : hasShield ? 'Shield' : 'Alt');
  const shieldLbl = shieldBtn.querySelector('.tc-lbl');

  // Jump / Fly button + contextual Sink/Drop button.
  const jumpBtn = makeBtn('tc-jump', svgIcon('jump'), 'Jump');
  const jumpLbl = jumpBtn.querySelector('.tc-lbl');
  const sinkBtn = makeBtn('tc-sink', svgIcon('sink'), 'Sink');
  sinkBtn.hidden = true;

  // Lock-On target button (shown automatically when a hostile boss/entity is nearby).
  const lockBtn = makeBtn('tc-lock', svgIcon('lock'), 'Lock');
  lockBtn.hidden = true;

  // Duel Mode ability buttons (Utility/Wall, Heavy/Blast, Control/Frost).
  let duelWallBtn = null, duelBlastBtn = null, duelFrostBtn = null;
  if (duel) {
    duelWallBtn = makeBtn('tc-duel-wall', '<img class="tc-art" alt="" draggable="false"/><div class="tc-cd"></div>', 'Wall');
    duelBlastBtn = makeBtn('tc-duel-blast', '<img class="tc-art" alt="" draggable="false"/><div class="tc-cd"></div>', 'Blast');
    duelFrostBtn = makeBtn('tc-duel-frost', '<img class="tc-art" alt="" draggable="false"/><div class="tc-cd"></div>', 'Frost');
  }

  // Bottom-center tactile Spell Dock (Sandbox / Boss Mode).
  let dockEl = null, slotEls = [], bookSlotBtn = null;
  if (!duel) {
    dockEl = document.createElement('div');
    dockEl.className = 'tc-dock';
    root.appendChild(dockEl);
  }

  // Top-left minimal utility bar (Pause + Camera View toggle).
  const topBar = document.createElement('div');
  topBar.className = 'tc-top';
  const pausePill = document.createElement('button');
  pausePill.type = 'button'; pausePill.className = 'tc-pill icon'; pausePill.setAttribute('aria-label', 'Pause');
  pausePill.innerHTML = svgIcon('pause');
  const viewPill = document.createElement('button');
  viewPill.type = 'button'; viewPill.className = 'tc-pill icon'; viewPill.setAttribute('aria-label', 'Switch camera');
  viewPill.innerHTML = svgIcon('eye');
  topBar.append(pausePill, viewPill);
  root.appendChild(topBar);

  // Top-right contextual action stack (Time Resume, Cleave Cancel, Shrine Slow/Fast/Size, Ally Order).
  const ctxBar = document.createElement('div');
  ctxBar.className = 'tc-ctx';
  const timePill = document.createElement('button');
  timePill.type = 'button'; timePill.className = 'tc-pill gold'; timePill.hidden = true;
  timePill.innerHTML = `${svgIcon('time')}<span>Resume Time</span>`;

  const cleaveCancelPill = document.createElement('button');
  cleaveCancelPill.type = 'button'; cleaveCancelPill.className = 'tc-pill danger'; cleaveCancelPill.hidden = true;
  cleaveCancelPill.innerHTML = `${svgIcon('close')}<span>Cancel Cut</span>`;

  const shrineRow = document.createElement('div');
  shrineRow.className = 'tc-ctx-row'; shrineRow.hidden = true;
  const shrineSlow = document.createElement('button'); shrineSlow.type = 'button'; shrineSlow.className = 'tc-pill gold'; shrineSlow.textContent = 'Slow';
  const shrineFast = document.createElement('button'); shrineFast.type = 'button'; shrineFast.className = 'tc-pill danger'; shrineFast.textContent = 'Fast';
  const shrineMinus = document.createElement('button'); shrineMinus.type = 'button'; shrineMinus.className = 'tc-pill'; shrineMinus.textContent = '−';
  const shrineSizeLbl = document.createElement('span'); shrineSizeLbl.className = 'tc-pill'; shrineSizeLbl.style.pointerEvents = 'none'; shrineSizeLbl.textContent = '20 m';
  const shrinePlus = document.createElement('button'); shrinePlus.type = 'button'; shrinePlus.className = 'tc-pill'; shrinePlus.textContent = '+';
  shrineRow.append(shrineSlow, shrineFast, shrineMinus, shrineSizeLbl, shrinePlus);

  const allyPill = document.createElement('button');
  allyPill.type = 'button'; allyPill.className = 'tc-pill'; allyPill.hidden = true;
  allyPill.textContent = 'Ally: Attack';

  ctxBar.append(timePill, cleaveCancelPill, shrineRow, allyPill);
  root.appendChild(ctxBar);

  document.body.appendChild(root);

  // ---- Input & Multi-Touch State (Zero-GC plain fields) ----
  let visible = false;
  const stick = { id: null, ax: 108, ay: 0, dx: 0, dy: 0, mx: 0, my: 0, sprint: false };
  const look = { id: null, lastX: 0, lastY: 0, accX: 0, accY: 0, cleaveDrag: false };
  const cast = { id: null, down: false, startX: 0, startY: 0, lastX: 0, lastY: 0, steering: false, cancelHot: false, canCancel: false };
  const dash = { id: null, startY: 0, vaulted: false };
  const buttons = {
    jumpId: null, jumpHeld: false, jumpQueued: false,
    sinkId: null, sinkHeld: false, dropQueued: false,
    dashQueued: false, dashUpQueued: false,
    shieldId: null, shieldHeld: false,
    lockQueued: false, bookQueued: false, timeQueued: false,
    duelWall: false, duelBlast: false, duelFrostId: null, duelFrostHeld: false,
    shrineVowDir: 0,
  };
  let cleaveActive = false, flyingNow = false, airborneDrop = false;
  let allyOrderIdx = 0;
  const ALLY_ORDERS = ['attack', 'guard', 'follow'];
  const ALLY_LABELS = ['Ally: Attack', 'Ally: Guard', 'Ally: Follow'];

  const restStickPos = () => {
    const w = window.innerWidth || 844, h = window.innerHeight || 390;
    stick.ax = Math.max(82, Math.min(126, w * 0.13));
    stick.ay = h - Math.max(86, Math.min(118, h * 0.25));
    stickEl.style.transform = `translate3d(${stick.ax.toFixed(1)}px, ${stick.ay.toFixed(1)}px, 0)`;
    knobEl.style.transform = 'translate3d(0px, 0px, 0)';
  };
  restStickPos();
  addEventListener('resize', () => { if (stick.id === null) restStickPos(); });

  const markTouch = () => { onUse(); };
  const safeCapture = (el, id) => { try { el.setPointerCapture?.(id); } catch { /* synthetic or cancelled pointer */ } };

  const maxStickR = () => (window.innerWidth <= 720 || window.innerHeight <= 420 ? 48 : 54);

  const updateStick = (cx, cy) => {
    const R = maxStickR();
    let ox = cx - stick.ax, oy = cy - stick.ay;
    let dist = Math.hypot(ox, oy);
    // Dynamic tether follow (Wild Rift style): if thumb pulls past outer ring, anchor slides gently
    // so reversing direction is always instant with zero dead travel.
    if (dist > R * 1.18) {
      const pull = dist - R * 1.18;
      const nx = ox / dist, ny = oy / dist;
      const w = window.innerWidth || 844, h = window.innerHeight || 390;
      stick.ax = Math.max(58, Math.min(w * 0.44, stick.ax + nx * pull));
      stick.ay = Math.max(70, Math.min(h - 58, stick.ay + ny * pull));
      ox = cx - stick.ax; oy = cy - stick.ay;
      dist = Math.hypot(ox, oy);
      stickEl.style.transform = `translate3d(${stick.ax.toFixed(1)}px, ${stick.ay.toFixed(1)}px, 0)`;
    }
    const clamped = Math.min(dist, R);
    const kx = dist > 0.001 ? (ox / dist) * clamped : 0;
    const ky = dist > 0.001 ? (oy / dist) * clamped : 0;
    knobEl.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;

    const norm = clamped / R;
    const DZ = 0.1;
    if (norm <= DZ) {
      stick.mx = 0; stick.my = 0; stick.sprint = false;
    } else {
      const mag = (norm - DZ) / (1 - DZ);
      // Smooth power response (1.28) for ultra-precise walking + crisp full run.
      const curved = Math.pow(mag, 1.28);
      const nx = ox / dist, ny = oy / dist;
      stick.mx = nx * curved;
      stick.my = -ny * curved;
      const wantSprint = norm > 0.88;
      if (wantSprint && !stick.sprint) haptics?.tap?.();
      stick.sprint = wantSprint;
    }
    stickEl.classList.toggle('sprint', stick.sprint);
  };

  // Accumulate raw touch camera delta with velocity-based acceleration curve (COD Mobile / Genshin feel).
  const addLookDelta = (dx, dy) => {
    const sens = (getSensitivity() || 1) * 0.0052;
    const speed = Math.hypot(dx, dy);
    // Slow drags stay 1:1 linear for pinpoint spell aiming; quick swipes accelerate cleanly up to 1.85x.
    const accel = cleaveActive ? 1 : 1 + Math.min(0.85, Math.max(0, speed - 5) * 0.022);
    let lx = dx * sens * accel;
    let ly = dy * sens * accel;

    // Gentle magnetic touch aim-assist when sweeping over a hostile boss/rival (never yanks away from player).
    if (!cleaveActive && getAimAssist() && getAimTarget) {
      const tgt = getAimTarget();
      if (tgt) {
        const dist = Math.hypot(tgt.dx, tgt.dy);
        if (dist < 0.14) {
          // Subtle friction inside target cone (makes locking onto moving bosses feel buttery).
          const slow = 0.68 + 0.32 * (dist / 0.14);
          lx *= slow; ly *= slow;
        }
        // Micro-magnetism proportional to active thumb input (only nudges while player is actively steering).
        if (speed > 0.6 && dist < 0.22 && dist > 0.015) {
          const pull = Math.min(0.016, speed * 0.00055) * (1 - dist / 0.22);
          lx += Math.sign(tgt.dx) * Math.min(Math.abs(tgt.dx) * 0.12, pull);
          ly += Math.sign(tgt.dy) * Math.min(Math.abs(tgt.dy) * 0.12, pull * 0.7);
        }
      }
    }

    look.accX += lx;
    look.accY += ly;
  };

  // ---- Main Pad Pointer Tracking (Floating Left Joystick + Right Camera Look / Cleave Swipe) ----
  pad.addEventListener('pointerdown', (e) => {
    if (!visible) return;
    if (e.pointerType === 'mouse' && (e.button !== 0 || !document.body.classList.contains('touch-ui'))) return;
    e.preventDefault();
    markTouch();
    const w = window.innerWidth || 844, h = window.innerHeight || 390;

    // In Cleave mode, swiping ANYWHERE draws the cut directly on the glass!
    if (cleaveActive) {
      if (look.id === null) {
        look.id = e.pointerId;
        look.lastX = e.clientX; look.lastY = e.clientY;
        look.cleaveDrag = true;
        cast.down = true;
        safeCapture(pad, e.pointerId);
        haptics?.tap?.();
      }
      return;
    }

    // Left 46% of screen -> Floating Analog Movement Joystick.
    if (e.clientX < w * 0.46 && stick.id === null) {
      stick.id = e.pointerId;
      stick.ax = Math.max(60, Math.min(w * 0.42, e.clientX));
      stick.ay = Math.max(72, Math.min(h - 60, e.clientY));
      stickEl.style.transform = `translate3d(${stick.ax.toFixed(1)}px, ${stick.ay.toFixed(1)}px, 0)`;
      knobEl.style.transform = 'translate3d(0px, 0px, 0)';
      stickEl.classList.add('active');
      stick.mx = stick.my = 0; stick.sprint = false;
      safeCapture(pad, e.pointerId);
      return;
    }

    // Right side (or second finger) -> 3D Touch Camera Look.
    if (look.id === null) {
      look.id = e.pointerId;
      look.lastX = e.clientX; look.lastY = e.clientY;
      look.cleaveDrag = false;
      safeCapture(pad, e.pointerId);
    }
  });

  pad.addEventListener('pointermove', (e) => {
    if (!visible) return;
    if (e.pointerId === stick.id) {
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    } else if (e.pointerId === look.id) {
      e.preventDefault();
      const dx = e.clientX - look.lastX, dy = e.clientY - look.lastY;
      look.lastX = e.clientX; look.lastY = e.clientY;
      addLookDelta(dx, dy);
    }
  });

  const endPad = (e) => {
    if (e.pointerId === stick.id) {
      stick.id = null; stick.mx = 0; stick.my = 0; stick.sprint = false;
      stickEl.classList.remove('active', 'sprint');
      restStickPos();
    } else if (e.pointerId === look.id) {
      if (look.cleaveDrag) { cast.down = false; look.cleaveDrag = false; haptics?.cast?.(); }
      look.id = null;
    }
  };
  pad.addEventListener('pointerup', endPad);
  pad.addEventListener('pointercancel', endPad);

  // ---- Primary Cast Orb (Tap / Hold + Aim-While-Casting + Drag-to-Cancel) ----
  let cancelRect = null;
  const checkCancelHit = (cx, cy) => {
    if (!cast.canCancel || !cancelRect) return false;
    const mx = cancelRect.left + cancelRect.width * 0.5;
    const my = cancelRect.top + cancelRect.height * 0.5;
    return Math.hypot(cx - mx, cy - my) <= cancelRect.width * 0.72;
  };

  castBtn.addEventListener('pointerdown', (e) => {
    if (!visible || cast.id !== null) return;
    e.preventDefault(); e.stopPropagation();
    markTouch();
    cast.id = e.pointerId;
    cast.down = true;
    cast.startX = cast.lastX = e.clientX;
    cast.startY = cast.lastY = e.clientY;
    cast.steering = false;
    cast.cancelHot = false;
    cancelRect = cancelEl.getBoundingClientRect();
    castBtn.classList.add('down');
    safeCapture(castBtn, e.pointerId);
    haptics?.tap?.();
  });

  castBtn.addEventListener('pointermove', (e) => {
    if (e.pointerId !== cast.id) return;
    e.preventDefault();
    const dx = e.clientX - cast.lastX, dy = e.clientY - cast.lastY;
    cast.lastX = e.clientX; cast.lastY = e.clientY;
    if (!cast.steering && Math.hypot(e.clientX - cast.startX, e.clientY - cast.startY) > 6) {
      cast.steering = true;
    }
    const hot = checkCancelHit(e.clientX, e.clientY);
    if (hot !== cast.cancelHot) {
      cast.cancelHot = hot;
      cancelEl.classList.toggle('hot', hot);
      if (hot) haptics?.cancel?.();
    }
    // Slide-to-aim right from the Cast Orb (unless dragging into the Cancel zone)!
    if (cast.steering && !hot) addLookDelta(dx, dy);
  });

  const endCast = (e) => {
    if (e.pointerId !== cast.id) return;
    const cancelled = cast.cancelHot && cast.canCancel;
    cast.id = null;
    cast.down = false;
    cast.steering = false;
    cast.cancelHot = false;
    castBtn.classList.remove('down');
    cancelEl.classList.remove('show', 'hot');
    if (cancelled) {
      onCancelCast();
      haptics?.cancel?.();
    } else {
      haptics?.cast?.();
    }
  };
  castBtn.addEventListener('pointerup', endCast);
  castBtn.addEventListener('pointercancel', endCast);

  // ---- Dash Button (Instant Tap + Up-Swipe Aerial Vault) ----
  dashBtn.addEventListener('pointerdown', (e) => {
    if (!visible) return;
    e.preventDefault(); e.stopPropagation();
    markTouch();
    dash.id = e.pointerId; dash.startY = e.clientY; dash.vaulted = false;
    buttons.dashQueued = true;
    dashBtn.classList.add('down');
    safeCapture(dashBtn, e.pointerId);
    haptics?.dash?.();
  });
  dashBtn.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dash.id || dash.vaulted) return;
    if (dash.startY - e.clientY > 26) {
      dash.vaulted = true;
      buttons.dashUpQueued = true;
      haptics?.dash?.();
    }
  });
  const endDash = (e) => { if (e.pointerId === dash.id) { dash.id = null; dashBtn.classList.remove('down'); } };
  dashBtn.addEventListener('pointerup', endDash);
  dashBtn.addEventListener('pointercancel', endDash);

  // ---- Shield / Ward Button ----
  shieldBtn.addEventListener('pointerdown', (e) => {
    if (!visible) return;
    e.preventDefault(); e.stopPropagation();
    markTouch();
    buttons.shieldId = e.pointerId;
    buttons.shieldHeld = true;
    shieldBtn.classList.add('down');
    safeCapture(shieldBtn, e.pointerId);
    haptics?.tap?.();
  });
  const endShield = (e) => {
    if (e.pointerId === buttons.shieldId) {
      buttons.shieldId = null; buttons.shieldHeld = false;
      shieldBtn.classList.remove('down');
    }
  };
  shieldBtn.addEventListener('pointerup', endShield);
  shieldBtn.addEventListener('pointercancel', endShield);

  // ---- Jump / Fly Button ----
  jumpBtn.addEventListener('pointerdown', (e) => {
    if (!visible) return;
    e.preventDefault(); e.stopPropagation();
    markTouch();
    buttons.jumpId = e.pointerId;
    buttons.jumpHeld = true;
    buttons.jumpQueued = true;
    jumpBtn.classList.add('down');
    safeCapture(jumpBtn, e.pointerId);
    haptics?.tap?.();
  });
  const endJump = (e) => {
    if (e.pointerId === buttons.jumpId) {
      buttons.jumpId = null; buttons.jumpHeld = false;
      jumpBtn.classList.remove('down');
    }
  };
  jumpBtn.addEventListener('pointerup', endJump);
  jumpBtn.addEventListener('pointercancel', endJump);

  // ---- Sink / Drop Button (Flight Descent / Hyperion Ground Drop) ----
  sinkBtn.addEventListener('pointerdown', (e) => {
    if (!visible) return;
    e.preventDefault(); e.stopPropagation();
    markTouch();
    buttons.sinkId = e.pointerId;
    if (airborneDrop) buttons.dropQueued = true;
    else buttons.sinkHeld = true;
    sinkBtn.classList.add('down');
    safeCapture(sinkBtn, e.pointerId);
    haptics?.tap?.();
  });
  const endSink = (e) => {
    if (e.pointerId === buttons.sinkId) {
      buttons.sinkId = null; buttons.sinkHeld = false;
      sinkBtn.classList.remove('down');
    }
  };
  sinkBtn.addEventListener('pointerup', endSink);
  sinkBtn.addEventListener('pointercancel', endSink);

  // ---- Lock-On Button ----
  lockBtn.addEventListener('pointerdown', (e) => {
    if (!visible) return;
    e.preventDefault(); e.stopPropagation();
    markTouch();
    buttons.lockQueued = true;
    lockBtn.classList.add('down');
    setTimeout(() => lockBtn.classList.remove('down'), 120);
    haptics?.tap?.();
  });

  // ---- Duel Extra Ability Buttons ----
  if (duel) {
    duelWallBtn.addEventListener('pointerdown', (e) => {
      if (!visible) return; e.preventDefault(); e.stopPropagation(); markTouch();
      buttons.duelWall = true; duelWallBtn.classList.add('down'); haptics?.cast?.();
      setTimeout(() => duelWallBtn.classList.remove('down'), 140);
    });
    duelBlastBtn.addEventListener('pointerdown', (e) => {
      if (!visible) return; e.preventDefault(); e.stopPropagation(); markTouch();
      buttons.duelBlast = true; duelBlastBtn.classList.add('down'); haptics?.heavy?.();
      setTimeout(() => duelBlastBtn.classList.remove('down'), 140);
    });
    duelFrostBtn.addEventListener('pointerdown', (e) => {
      if (!visible) return; e.preventDefault(); e.stopPropagation(); markTouch();
      buttons.duelFrostId = e.pointerId; buttons.duelFrostHeld = true;
      duelFrostBtn.classList.add('down'); safeCapture(duelFrostBtn, e.pointerId);
      haptics?.tap?.();
    });
    const endFrost = (e) => {
      if (e.pointerId === buttons.duelFrostId) {
        buttons.duelFrostId = null; buttons.duelFrostHeld = false;
        duelFrostBtn.classList.remove('down');
      }
    };
    duelFrostBtn.addEventListener('pointerup', endFrost);
    duelFrostBtn.addEventListener('pointercancel', endFrost);
  }

  // ---- Top Utility & Contextual Pills ----
  pausePill.addEventListener('click', (e) => { e.stopPropagation(); markTouch(); haptics?.tap?.(); onPause(); });
  viewPill.addEventListener('click', (e) => { e.stopPropagation(); markTouch(); haptics?.tap?.(); onView(); });
  // (these are pressed with a second finger while the first holds the cast orb: a phone makes no click of a touch
  // while another is down, so they are taken as the finger lands. A click is only a keyboard's Enter or Space)
  const press = (el, fn) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); markTouch(); fn(); });
    el.addEventListener('click', (e) => { e.stopPropagation(); if (e.detail === 0) fn(); });
  };
  press(timePill, () => { buttons.timeQueued = true; haptics?.cast?.(); });
  press(cleaveCancelPill, () => { onCancelCast(); haptics?.cancel?.(); });
  press(shrineSlow, () => { onShrinePick(0); haptics?.cast?.(); });
  press(shrineFast, () => { onShrinePick(1); haptics?.cast?.(); });
  const bindVowHold = (el, dir) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); markTouch(); buttons.shrineVowDir = dir; onShrineVow(dir * 2); haptics?.tap?.(); safeCapture(el, e.pointerId); });
    const stop = () => { if (buttons.shrineVowDir === dir) buttons.shrineVowDir = 0; };
    el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop);
  };
  bindVowHold(shrineMinus, -1);
  bindVowHold(shrinePlus, 1);
  allyPill.addEventListener('click', (e) => {
    e.stopPropagation(); markTouch();
    allyOrderIdx = (allyOrderIdx + 1) % ALLY_ORDERS.length;
    allyPill.textContent = ALLY_LABELS[allyOrderIdx];
    onAllyOrder(ALLY_ORDERS[allyOrderIdx]);
    haptics?.tap?.();
  });

  // ---- Spell Dock Builder (Rebuilt only when carried bar or sealed status changes) ----
  let lastBarKey = '', lastSealed = null, lastSelected = -1, lastKitKey = '';
  const rebuildDock = (bar, sealed) => {
    if (!dockEl) return;
    const key = `${bar.join(',')}|${sealed ? 1 : 0}`;
    if (key === lastBarKey && sealed === lastSealed) return;
    lastBarKey = key; lastSealed = sealed;
    dockEl.innerHTML = '';
    slotEls = [];
    for (let s = 0; s < bar.length; s++) {
      const idx = bar[s], sp = spellsList[idx];
      if (!sp) continue;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tc-slot';
      b.dataset.key = sp.key ?? '';
      b.style.setProperty('--c', sp.colour ?? '#ffe2a0');
      b.setAttribute('aria-label', sp.name ?? 'Spell');
      b.innerHTML = `<img src="ui/${sp.art ?? idx + 1}.webp" alt="" draggable="false"/>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); markTouch();
        onSelectSpell(idx);
        haptics?.switchSpell?.();
      });
      dockEl.appendChild(b);
      slotEls.push({ el: b, idx });
    }
    if (!sealed) {
      bookSlotBtn = document.createElement('button');
      bookSlotBtn.type = 'button'; bookSlotBtn.className = 'tc-slot tc-slot-book';
      bookSlotBtn.setAttribute('aria-label', 'Spellbook');
      bookSlotBtn.innerHTML = svgIcon('book');
      bookSlotBtn.addEventListener('click', (e) => {
        e.stopPropagation(); markTouch();
        buttons.bookQueued = true;
        haptics?.tap?.();
      });
      dockEl.appendChild(bookSlotBtn);
    } else {
      bookSlotBtn = null;
    }
    lastSelected = -1;
  };

  // Update Duel Kit icons & labels only when kit changes.
  const syncDuelKit = () => {
    if (!duel || !duelKits || !pvpSpells) return;
    const k = duelKits.kit;
    const key = `${k.primary}|${k.utility}|${k.heavy}|${k.control}`;
    if (key === lastKitKey) return;
    lastKitKey = key;
    const shortName = (n) => (n && n.length > 10 ? n.split(/[&\s]+/)[0] : n);
    const apply = (btn, spellKey, fallbackArt) => {
      const info = pvpSpells[spellKey];
      const img = btn.querySelector('.tc-art'), lbl = btn.querySelector('.tc-lbl');
      const art = info?.art ?? fallbackArt;
      if (img) img.src = `ui/${art}.webp`;
      if (lbl) lbl.textContent = shortName(info?.name ?? spellKey);
      if (info?.colour) btn.style.setProperty('--c', info.colour);
    };
    apply(castBtn, k.primary, '1');
    apply(duelWallBtn, k.utility, 'wall');
    apply(duelBlastBtn, k.heavy, '5');
    apply(duelFrostBtn, k.control, '2');
  };

  // Cached DOM values to guarantee ZERO redundant style writes per frame.
  const prev = {
    charge: -1, shieldK: -1, shieldUp: false, dashN: -1, dashMax: -1,
    flying: false, sinkShow: false, lockShow: false, locked: false,
    timeShow: false, cleaveShow: false, shrineShow: false, shrineSize: -1,
    allyShow: false, cancelShow: false,
    dWallCd: -1, dBlastCd: -1, dFrostCd: -1, dCastCd: -1,
  };

  return {
    get active() { return visible; },
    setVisible(v) {
      const next = Boolean(v);
      if (next === visible) return;
      visible = next;
      root.hidden = !visible;
      document.body.classList.toggle('touch-ui', visible);
      if (!visible) this.forget();
      else restStickPos();
    },
    forget() {
      stick.id = null; stick.mx = stick.my = 0; stick.sprint = false;
      stickEl.classList.remove('active', 'sprint');
      look.id = null; look.accX = look.accY = 0; look.cleaveDrag = false;
      cast.id = null; cast.down = false; cast.steering = false; cast.cancelHot = false;
      castBtn.classList.remove('down');
      cancelEl.classList.remove('show', 'hot');
      dash.id = null; dashBtn.classList.remove('down');
      buttons.jumpId = null; buttons.jumpHeld = false; buttons.jumpQueued = false; jumpBtn.classList.remove('down');
      buttons.sinkId = null; buttons.sinkHeld = false; buttons.dropQueued = false; sinkBtn.classList.remove('down');
      buttons.dashQueued = false; buttons.dashUpQueued = false;
      buttons.shieldId = null; buttons.shieldHeld = false; shieldBtn.classList.remove('down');
      buttons.lockQueued = false; buttons.bookQueued = false; buttons.timeQueued = false;
      buttons.duelWall = false; buttons.duelBlast = false; buttons.duelFrostId = null; buttons.duelFrostHeld = false;
      buttons.shrineVowDir = 0;
      duelFrostBtn?.classList.remove('down');
    },
    /** Called once a frame inside Input.read(dt). Zero allocations. */
    merge(s, duelScratch, dt) {
      if (!visible) return;
      const hasMove = stick.id !== null && (Math.abs(stick.mx) > 0.001 || Math.abs(stick.my) > 0.001);
      if (hasMove) {
        s.move.x = stick.mx; s.move.y = stick.my;
        s.walk = false;
        if (stick.sprint) s.sprint = true;
        s.device = 'touch';
      }
      if (look.accX !== 0 || look.accY !== 0) {
        s.look.x += look.accX;
        s.look.y += look.accY;
        look.accX = 0; look.accY = 0;
        s.device = 'touch';
      }
      if (buttons.jumpQueued) { s.jump = true; buttons.jumpQueued = false; s.device = 'touch'; }
      if (buttons.jumpHeld) { s.jumpHeld = true; s.device = 'touch'; }
      if (buttons.sinkHeld) { s.sink = true; s.padSink = true; s.device = 'touch'; }
      if (buttons.dropQueued) { s.drop = true; buttons.dropQueued = false; s.device = 'touch'; }
      if (buttons.dashUpQueued) {
        s.dash = true; s.jumpHeld = true;
        buttons.dashUpQueued = false; buttons.dashQueued = false;
        s.device = 'touch';
      } else if (buttons.dashQueued) {
        s.dash = true; buttons.dashQueued = false;
        s.device = 'touch';
      }
      if (buttons.shieldHeld) {
        s.guard = true; s.strafe = true;
        if (!hasShield) s.other = true;
        s.device = 'touch';
      }
      if (buttons.lockQueued) { s.lock = true; buttons.lockQueued = false; s.device = 'touch'; }
      if (buttons.bookQueued) { s.bookHit = true; buttons.bookQueued = false; s.device = 'touch'; }
      if (buttons.timeQueued) { s.timeKey = true; buttons.timeQueued = false; s.device = 'touch'; }
      if (buttons.shrineVowDir !== 0) { s.vow = buttons.shrineVowDir; s.device = 'touch'; }

      // Cast state: always feed s.cast cleanly in touch mode when no gamepad overrides it.
      if (!duel) {
        if (s.cast === null) s.cast = cast.down;
        else if (cast.down) s.cast = true;
        if (cast.down) s.device = 'touch';
      } else {
        // Duel mode feeds all 6 combat verbs directly through s.duel (same proven pipeline as gamepad).
        duelScratch.fire = cast.down || Boolean(s.duel?.fire);
        duelScratch.ward = buttons.shieldHeld || Boolean(s.duel?.ward);
        duelScratch.frost = buttons.duelFrostHeld || Boolean(s.duel?.frost);
        duelScratch.dash = s.dash || Boolean(s.duel?.dash);
        duelScratch.wall = buttons.duelWall || Boolean(s.duel?.wall);
        duelScratch.blast = buttons.duelBlast || Boolean(s.duel?.blast);
        buttons.duelWall = false; buttons.duelBlast = false;
        s.duel = duelScratch;
        if (cast.down || buttons.shieldHeld || buttons.duelFrostHeld) s.device = 'touch';
      }
      if (cast.down || buttons.jumpHeld || buttons.shieldHeld || hasMove) s.any = true;
      void dt;
    },
    /** Sync visual HUD state (charge rings, cooldown wipes, spell dock, contextual buttons). Zero allocations. */
    sync(st) {
      if (!visible) return;
      if (duel) {
        syncDuelKit();
        const w = st.duelWait;
        if (w) {
          const setCd = (btn, prevK, val, max) => {
            const p = max > 0 ? Math.max(0, Math.min(1, val / max)) : 0;
            const q = Math.round(p * 40);
            if (q !== prev[prevK]) {
              prev[prevK] = q;
              const cdEl = btn.querySelector('.tc-cd');
              if (cdEl) { cdEl.style.setProperty('--cd', p.toFixed(3)); cdEl.textContent = val > 0.2 ? val.toFixed(1) : ''; }
            }
          };
          setCd(castBtn, 'dCastCd', w.bolt ?? 0, 1.2);
          setCd(duelWallBtn, 'dWallCd', w.wall ?? 0, 6);
          setCd(duelBlastBtn, 'dBlastCd', w.blast ?? 0, 7);
          setCd(duelFrostBtn, 'dFrostCd', w.frost ?? 0, 5);
        }
        return;
      }

      // Sandbox / Boss Mode Spell Dock + Active Cast Orb
      if (st.bar) rebuildDock(st.bar, Boolean(st.sealed));
      if (st.selected !== lastSelected && st.selected >= 0) {
        lastSelected = st.selected;
        const sp = spellsList[st.selected];
        if (sp) {
          castBtn.dataset.key = sp.key ?? '';
          castImg.src = `ui/${sp.art ?? st.selected + 1}.webp`;
          castLbl.textContent = sp.name ?? 'Cast';
          castBtn.style.setProperty('--c', sp.colour ?? '#ffe2a0');
        }
        for (let i = 0; i < slotEls.length; i++) {
          const item = slotEls[i], isOn = item.idx === st.selected;
          item.el.classList.toggle('on', isOn);
          if (isOn) item.el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        }
      }

      // Charge / Cooldown Ring on Cast Orb
      const chargeQ = Math.round(Math.max(0, Math.min(1, st.charge ?? 0)) * 50);
      if (chargeQ !== prev.charge) {
        prev.charge = chargeQ;
        castBtn.style.setProperty('--p', (chargeQ / 50).toFixed(3));
      }
      const waitSec = st.wait ?? 0;
      const waitQ = waitSec > 0.4 ? Math.ceil(waitSec * 10) : 0;
      if (waitQ !== prev.dCastCd) {
        prev.dCastCd = waitQ;
        castCd.textContent = waitQ > 0 ? (waitQ / 10).toFixed(1) : '';
        castCd.style.setProperty('--cd', waitQ > 0 ? Math.min(1, waitSec / 4).toFixed(3) : '0');
      }

      // Drag-to-cancel sigil visibility (appears smoothly while holding a chargeable spell)
      const canCancel = Boolean(cast.down && st.cancelable);
      cast.canCancel = canCancel;
      if (canCancel !== prev.cancelShow) {
        prev.cancelShow = canCancel;
        cancelEl.classList.toggle('show', canCancel);
        if (canCancel) cancelRect = cancelEl.getBoundingClientRect();
        else cancelEl.classList.remove('hot');
      }

      // Dash Charge Pips
      const dn = st.dashN ?? 0, dMax = st.dashMax ?? 2;
      if (dn !== prev.dashN || dMax !== prev.dashMax) {
        prev.dashN = dn; prev.dashMax = dMax;
        for (let i = 0; i < dashPips.length; i++) {
          dashPips[i].hidden = i >= dMax;
          dashPips[i].classList.toggle('on', i < dn);
        }
        dashBtn.classList.toggle('empty', dn <= 0);
      }

      // Shield integrity/readiness ring (clean hairline when full, live progress glow while recovering or raised)
      const sVal = st.shieldK ?? 1, sUp = Boolean(st.shieldUp);
      const showRing = sUp || sVal < 0.99;
      const sk = showRing ? Math.round(sVal * 40) : 0;
      if (sk !== prev.shieldK) { prev.shieldK = sk; shieldBtn.style.setProperty('--p', (sk / 40).toFixed(3)); }
      if (sUp !== prev.shieldUp) { prev.shieldUp = sUp; shieldBtn.classList.toggle('active', sUp); }
      if (!hasShield && shieldLbl.textContent !== (st.altLabel ?? 'Alt')) shieldLbl.textContent = st.altLabel ?? 'Alt';

      // Flight / Airborne Drop states
      flyingNow = Boolean(st.flying && canFly);
      airborneDrop = Boolean(st.airborneDrop);
      if (flyingNow !== prev.flying) {
        prev.flying = flyingNow;
        jumpBtn.classList.toggle('flying', flyingNow);
        jumpLbl.textContent = flyingNow ? 'Rise' : 'Jump';
      }
      const showSink = flyingNow || airborneDrop;
      if (showSink !== prev.sinkShow) {
        prev.sinkShow = showSink;
        sinkBtn.hidden = !showSink;
        sinkBtn.querySelector('.tc-lbl').textContent = airborneDrop ? 'Drop' : 'Sink';
      }

      // Lock-On target button (only shown when hostile enemy exists)
      const showLock = Boolean(st.hasFoe), isLocked = Boolean(st.locked);
      if (showLock !== prev.lockShow) { prev.lockShow = showLock; lockBtn.hidden = !showLock; }
      if (isLocked !== prev.locked) { prev.locked = isLocked; lockBtn.classList.toggle('locked', isLocked); }

      // Contextual Cleave Glass-Draw Mode
      cleaveActive = Boolean(st.cleaveLocked);
      if (cleaveActive !== prev.cleaveShow) {
        prev.cleaveShow = cleaveActive;
        cleaveHintEl.hidden = !cleaveActive;
        cleaveCancelPill.hidden = !cleaveActive;
      }

      // Contextual Time Stop Resume Pill
      const showTime = Boolean(st.timeStopped);
      if (showTime !== prev.timeShow) { prev.timeShow = showTime; timePill.hidden = !showTime; }

      // Contextual Shrine Slow/Fast + Radius Vow Bar
      const showShrine = Boolean(st.shrineChoose);
      if (showShrine !== prev.shrineShow) { prev.shrineShow = showShrine; shrineRow.hidden = !showShrine; }
      if (showShrine) {
        const sr = Math.round(st.shrineSize ?? 20);
        if (sr !== prev.shrineSize) { prev.shrineSize = sr; shrineSizeLbl.textContent = `${sr} m`; }
      }

      // Contextual Mahoraga Ally Order Pill
      const showAlly = Boolean(st.hasAlly);
      if (showAlly !== prev.allyShow) { prev.allyShow = showAlly; allyPill.hidden = !showAlly; }
    },
    destroy() {
      this.setVisible(false);
      root.remove();
    },
  };
}
