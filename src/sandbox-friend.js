// Friend presence, remote spell visuals, floating nameplate, and optional free 1v1 PvP for Sandbox multiplayer.
// Registers a real entity in `entities` (`ally` when Co-op, `rival` when 1v1 PvP is enabled) so every Sandbox spell
// naturally targets, collides with, and hits your friend when PvP is on — with balanced 100-HP wizard PvP scaling,
// dash-slip evasion, live score tracking, and instant respawn in the open meadow.
import * as THREE from 'three';

const CSS = `
  #sb-hud { position: fixed; inset: 0; z-index: 4; pointer-events: none; font-family: var(--f-label, Georgia, serif); }
  #sb-hud[hidden], body.shot #sb-hud, body.menued #sb-hud, body.booked #sb-hud { display: none; }
  #sb-hud .sb-pill {
    position: fixed; left: 50%; top: 2.2vh; transform: translateX(-50%);
    display: inline-flex; align-items: center; gap: 1.1vh;
    padding: 0.55vh 1.6vh; border-radius: 999px;
    background: rgba(11, 8, 22, 0.72); border: 1px solid rgba(232, 176, 74, 0.34);
    color: #f3e6cc; font: 500 max(1.45vh, 12px)/1.2 var(--f-label, sans-serif);
    letter-spacing: 0.14em; text-transform: uppercase; white-space: nowrap;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
    transition: border-color 0.25s ease, background 0.25s ease, opacity 0.25s ease;
  }
  /* (a boss's name and life take the top of the view while they are up: combat-hud.js) */
  body:has(#cb .band.on) #sb-hud .sb-pill { opacity: 0; }
  #sb-hud .sb-pill .txt { display: inline-flex; align-items: baseline; gap: 1.1vh; }
  #sb-hud .sb-pill.pvp {
    border-color: rgba(255, 118, 72, 0.65);
    background: rgba(24, 10, 16, 0.8);
  }
  #sb-hud .sb-pill .sub { color: #d8ccb2; opacity: 0.8; font-size: 0.88em; }
  #sb-hud .sb-pill .sc { color: #ffe2a0; font-variant-numeric: tabular-nums; letter-spacing: 0.08em; }

  #sb-hud .sb-tag {
    position: fixed; left: 0; top: 0; transform: translate(-50%, -100%);
    display: flex; flex-direction: column; align-items: center; gap: 0.45vh;
    will-change: transform, opacity;
  }
  #sb-hud .sb-tag[hidden] { display: none; }
  #sb-hud .sb-name {
    padding: 0.25vh 0.85vh; border-radius: 3px;
    background: rgba(11, 8, 22, 0.65); border: 1px solid rgba(78, 196, 186, 0.45);
    color: #f6ead0; font: 500 max(1.45vh, 12px)/1.15 var(--f-book, Georgia, serif);
    letter-spacing: 0.06em; white-space: nowrap;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
  }
  #sb-hud .sb-tag.pvp .sb-name { border-color: rgba(255, 118, 72, 0.68); color: #fff0e2; }
  #sb-hud .sb-hp {
    width: clamp(68px, 7.8vw, 118px); height: 5px; border-radius: 999px;
    background: rgba(8, 6, 16, 0.82); border: 1px solid rgba(232, 176, 74, 0.45);
    overflow: hidden; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
  }
  #sb-hud .sb-hp[hidden] { display: none; }
  #sb-hud .sb-hp i {
    display: block; height: 100%; width: 100%;
    background: linear-gradient(90deg, #e04638, #ff8f52);
    transition: width 0.14s ease-out;
  }

  #sb-hud .sb-banner {
    position: fixed; left: 50%; top: 15vh; transform: translateX(-50%);
    text-align: center; opacity: 0; transition: opacity 0.28s ease;
    pointer-events: none;
  }
  #sb-hud .sb-banner.on { opacity: 1; }
  #sb-hud .sb-banner b {
    display: block; font: 400 clamp(22px, 3.6vh, 42px)/1.1 var(--f-sc, Georgia, serif);
    letter-spacing: 0.14em; color: #fff1cf;
    text-shadow: 0 2px 14px rgba(6, 4, 16, 0.95), 0 0 22px rgba(232, 176, 74, 0.4);
  }
  #sb-hud .sb-banner small {
    display: block; margin-top: 0.6vh; font: italic clamp(13px, 1.8vh, 18px)/1.3 var(--f-book, Georgia, serif);
    letter-spacing: 0.08em; color: #e2d4b8;
    text-shadow: 0 1px 8px rgba(6, 4, 16, 0.95);
  }
`;

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** Maps Sandbox boss-scale spell damage cleanly onto a 100-HP wizard 1v1 scale so fights feel punchy and fair. */
export function scalePvpDamage(amount, kind = 'blow', spell = '') {
  const raw = Math.max(0, Number(amount) || 0);
  if (raw <= 0) return 0;
  const k = String(spell || kind || '').toLowerCase();
  // Rapid DoT / chip spells
  if (k === 'cold' || k === 'frost' || k === 'wind') return clamp(raw * 0.42, 0.5, 10);
  if (k === 'vermilion') return clamp(raw * 0.85, 5, 9);
  if (k === 'constellation') return raw >= 30 ? 34 : clamp(raw * 1.1, 6, 10);
  // Core combat spells
  if (k === 'fire') return clamp(14 + raw * 0.18, 15, 34);
  if (k === 'earth') return clamp(raw * 0.9, 18, 26);
  if (k === 'gaze') return clamp(raw * 0.95, 16, 22);
  if (k === 'smite' || k === 'lightning') return clamp(14 + raw * 0.42, 16, 34);
  if (k === 'cleave' || k === 'shrine') return clamp(raw * 0.9, 18, 30);
  // Heavy / ultimate spells: huge and dramatic, yet survivable from full HP
  if (['explosion', 'blast', 'purple', 'atomic', 'zenith', 'nadir', 'gather', 'lodestar', 'rose'].includes(k)) {
    return clamp(28 + raw * 0.24, 32, 52);
  }
  return clamp(raw * 0.55, 6, 42);
}

export function createSandboxFriend({
  net, wizards, world, entities, player, walker, camera, fx, fire, ruin, sound,
  spellNow, spells, far = null, onChat = null, onState = null,
  // `bodyNow()`: how whoever plays here holds themselves this frame (main.js), sent so that the friend sees it: { yaw,
  // pitch, lean, stance, sign, threw, striking, holdsTime, down, hits }. `theirStance()`: a stance of the friend's this
  // page knows better than their word of it (Time Stop, seen here from its beginning). `onReset(by)`: the friend put
  // the meadow back.
  bodyNow = null, theirStance = null, onReset = null,
}) {
  const root = document.createElement('div');
  root.id = 'sb-hud';
  root.hidden = true;
  root.innerHTML = `<style>${CSS}</style>
    <div class="sb-pill" hidden><span class="txt"></span></div>
    <div class="sb-tag" hidden><span class="sb-name"></span><div class="sb-hp" hidden><i></i></div></div>
    <div class="sb-banner"><b></b><small></small></div>`;
  document.body.appendChild(root);

  const pillEl = root.querySelector('.sb-pill');
  const pillTxt = pillEl.querySelector('.txt');
  const tagEl = root.querySelector('.sb-tag');
  const tagName = tagEl.querySelector('.sb-name');
  const tagHpWrap = tagEl.querySelector('.sb-hp');
  const tagHpBar = tagEl.querySelector('.sb-hp i');
  const bannerEl = root.querySelector('.sb-banner');
  const bannerB = bannerEl.querySelector('b');
  const bannerS = bannerEl.querySelector('small');

  /** How long a dash of theirs is seen to take them (s). */
  const DASH_SEEN = 0.26;
  let avatar = null;
  let avatarAdded = false;
  let pvp = false;
  let scores = { me: 0, them: 0 }, blockTold = -9999;
  let bannerTimer = 0;

  // Remote friend state (interpolated)
  const pos = new THREE.Vector3();
  const targetPos = new THREE.Vector3();
  const vel = new THREE.Vector3();
  const pourTo = new THREE.Vector3();
  const proj = new THREE.Vector3();
  const tipTmp = new THREE.Vector3();
  const dirTmp = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  let hasPose = false;
  let yaw = 0, targetYaw = 0;
  let grounded = true, flying = false, dashing = false, felled = false;
  let fHp = 100, fMax = 100;
  let fCol = '#ff8c42', fCircle = 0, fKick = 0, fPour = null, fPourOn = false;
  let fStruck = 0, fHits = null, struckAt = -9;
  // (how they hold themselves: as bodyNow says it there. `thrown`: their count of throws, last heard; `hand`: the throw
  // seen here, going; `stepFor`: a dash of theirs seen here, going)
  const body = { power: 1, pitch: 0, pour: false, stance: null, sign: 0, lean: null, leant: [0, 0], striking: false, down: false };
  const casting = { seal: null, lead: null };
  const sealIn = { x: 0, z: 0, r: 1, power: 0, sides: 3, written: 1, col: new THREE.Vector3() }, leadIn = { kind: null, to: new THREE.Vector3() };
  let thrown = null, hand = 0, stepFor = 0, shadeIn = 0, shades = null;
  let sendAcc = 0, koSent = false, lastHurtSent = 0;
  let dotOwed = 0, dotKind = 'cold', dotTimer = 0;
  let hitCd = new Map();
  let remoteBolts = [];
  let remoteGusts = [];
  let remoteBlasts = [];

  function banner(title, sub = '', ms = 2600) {
    clearTimeout(bannerTimer);
    bannerB.textContent = title;
    bannerS.textContent = sub;
    bannerEl.classList.add('on');
    bannerTimer = setTimeout(() => bannerEl.classList.remove('on'), ms);
  }

  function ensureAvatar() {
    if (avatar || !wizards) return avatar;
    avatar = wizards.make();
    if (avatar) {
      const s = world.start;
      pos.set(s.x + Math.sin(s.yaw) * 6, world.ground(s.x + Math.sin(s.yaw) * 6, s.z + Math.cos(s.yaw) * 6), s.z + Math.cos(s.yaw) * 6);
      targetPos.copy(pos);
      avatar.place(pos.x, pos.z, s.yaw + Math.PI);
      avatar.body.visible = false;
      // (left behind them as they dash, as this page's own are)
      shades = wizards.ghosts?.(7) ?? null;
    }
    return avatar;
  }

  function stepRingAt(p, col = [1, 0.65, 0.32]) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283;
      fx.spawn({ kind: 7, x: p.x + Math.cos(a) * 0.5, y: p.y + 0.14, z: p.z + Math.sin(a) * 0.5, vx: Math.cos(a) * 3, vy: 0.3, vz: Math.sin(a) * 3, life: 0.42, size: [0.22, 0.28], colour: col });
    }
    fx.spawn({ kind: 6, x: p.x, y: p.y + 0.9, z: p.z, life: 0.3, size: [2, 1], colour: col, alpha: 0.28 });
  }

  function hitSparks(p, col = [1, 0.78, 0.42]) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * 6.283, sp = 3 + 7 * Math.random();
      fx.spawn({ kind: 1, x: p.x, y: p.y + 1.0, z: p.z, vx: Math.cos(a) * sp, vy: 2 + 5 * Math.random(), vz: Math.sin(a) * sp, life: 0.35 + 0.3 * Math.random(), size: [0.06, 0.015], colour: col, grav: -8, drag: 1.2 });
    }
    fx.spawn({ kind: 6, x: p.x, y: p.y + 1.0, z: p.z, life: 0.22, size: [1.8, 3.2], colour: col, alpha: 0.45 });
  }

  // Friend registered as a real entity in `entities`: 'ally' in Co-op, 'rival' in 1v1 PvP!
  const friendEntity = {
    get name() { return net.state.friend || 'Friend'; },
    get faction() { return pvp ? 'rival' : 'ally'; },
    get alive() { return net.connected && !felled; },
    // (no teal about them, as about an ally: their name over them says who they are. ally-mark.js)
    unmarked: true,
    solid: true,
    radius: 0.42,
    height: 1.82,
    pos,
    takes(h) {
      if (!net.connected || !pvp || felled || !h) return;
      const spell = h.spell || h.phenomenon || h.kind || 'blow';
      const dmg = scalePvpDamage(h.amount, h.kind, spell);
      if (dmg <= 0 && !(h.push > 0) && !(h.lift > 0)) return;
      const isDot = h.kind === 'cold' || h.kind === 'wind';
      if (isDot) {
        dotOwed += dmg;
        dotKind = spell;
        // Also forward strong wind push immediately on a short throttle
        const now = performance.now();
        if (h.push > 2 && now - lastHurtSent > 180) {
          lastHurtSent = now;
          const d = h.dir ?? tmp.set(pos.x - walker.feet.x, 0, pos.z - walker.feet.z).normalize();
          net.send({ k: 'sb:hit', a: r2(Math.min(12, dotOwed)), kind: dotKind, push: r2(Math.min(18, h.push)), lift: r2(h.lift ?? 0), dx: r2(d.x), dz: r2(d.z) }, true);
          dotOwed = 0;
        }
        return;
      }
      const now = performance.now();
      const prev = hitCd.get(spell) ?? 0;
      if (now - prev < 140) return;
      hitCd.set(spell, now);
      const d = h.dir ?? tmp.set(pos.x - (h.at?.x ?? walker.feet.x), 0, pos.z - (h.at?.z ?? walker.feet.z)).normalize();
      net.send({
        k: 'sb:hit',
        a: r2(dmg),
        kind: spell,
        push: r2(clamp(h.push ?? 4, 0, 24)),
        lift: r2(clamp(h.lift ?? 0, 0, 11)),
        dx: r2(d.x),
        dz: r2(d.z),
      }, true);
      fStruck++; struckAt = performance.now();
      hitSparks(pos);
      sound?.cue?.('hit', { hard: Math.min(1, dmg / 35) });
    },
  };

  function syncHud() {
    const ph = net.state.phase;
    const show = ph === 'waiting' || ph === 'connected';
    root.hidden = !show;
    pillEl.hidden = !show;
    if (!show) {
      tagEl.hidden = true;
      return;
    }
    pillEl.classList.toggle('pvp', ph === 'connected' && pvp);
    if (ph === 'waiting') {
      pillTxt.innerHTML = `<span>Waiting for friend</span>${net.state.code ? `<span class="sub">Code ${escapeHtml(net.state.code)}</span>` : ''}`;
      tagEl.hidden = true;
    } else {
      const name = net.state.friend || 'Friend';
      tagName.textContent = name;
      tagEl.classList.toggle('pvp', pvp);
      tagHpWrap.hidden = !pvp;
      if (pvp) {
        pillTxt.innerHTML = `<span class="sc">You ${scores.me} &ndash; ${scores.them} ${escapeHtml(name)}</span><span>1v1 PvP</span>`;
      } else {
        pillTxt.innerHTML = `<span>${escapeHtml(name)}</span><span>Co-op</span><span class="sub">/pvp for 1v1</span>`;
      }
    }
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function setPvp(next, { broadcast = true, reset = false, by = null } = {}) {
    const on = Boolean(next);
    const changed = on !== pvp || reset;
    pvp = on;
    if (reset) scores = { me: 0, them: 0 };
    net.setPvp(on);
    if (changed) {
      // Fresh 100 HP on mode toggle so both wizards start fair
      player.mend(100);
      fHp = 100; fMax = 100; felled = false; koSent = false; dotOwed = 0;
      if (broadcast && net.connected) {
        net.send({ k: 'sb:pvp', on, reset: Boolean(reset), by: net.meName }, true);
      }
      if (net.connected) {
        if (reset) {
          banner('1v1 Score Reset', 'Both wizards restored to full health', 2200);
          onChat?.('system', '1v1 score reset · Full health');
        } else if (on) {
          banner('1v1 PvP Enabled', 'All spells live · Fight freely across the meadow', 2600);
          onChat?.('system', `${by ? `${by} turned` : 'Turned'} 1v1 PvP ON — all spells deal damage! Type /pvp to switch back.`);
        } else {
          banner('Co-op Sandbox', 'Friendly fire off · Full health restored', 2200);
          onChat?.('system', `${by ? `${by} turned` : 'Turned'} 1v1 PvP OFF — back to peaceful Co-op.`);
        }
      }
    }
    syncHud();
    onState?.();
  }

  function syncPresence() {
    if (net.connected) {
      ensureAvatar();
      if (avatar) avatar.body.visible = true;
      if (!avatarAdded) { entities.add(friendEntity); avatarAdded = true; }
      if (!hasPose) {
        // Place friend neatly across from us until their first packet arrives
        const a = walker.yaw;
        pos.set(walker.feet.x + Math.sin(a) * 8, world.ground(walker.feet.x + Math.sin(a) * 8, walker.feet.z + Math.cos(a) * 8), walker.feet.z + Math.cos(a) * 8);
        targetPos.copy(pos);
        yaw = targetYaw = a + Math.PI;
      }
    } else {
      if (avatar) avatar.body.visible = false;
      if (avatarAdded) { entities.remove(friendEntity); avatarAdded = false; }
      hasPose = false;
      thrown = fHits = null; hand = stepFor = 0; casting.seal = casting.lead = null;
      Object.assign(body, { power: 1, pour: false, stance: null, sign: 0, lean: null, striking: false, down: false });
      shades?.clear();
      pvp = false;
      felled = false;
      scores = { me: 0, them: 0 };
      remoteBolts.length = 0;
      remoteGusts.length = 0;
      remoteBlasts.length = 0;
    }
    syncHud();
  }

  /** Renders a remote spell cast from the friend in our local meadow (VFX + SFX + optional ruin/fire). */
  function playRemoteCast(m) {
    const sp = m.spell;
    // (the great ones the friend's page says as they are are played as they are: sandbox-far.js)
    if (far?.takes(sp)) return;
    const p = Array.isArray(m.p) ? new THREE.Vector3(...m.p) : pos.clone().add(new THREE.Vector3(0, 1.4, 0));
    const at = Array.isArray(m.at) ? new THREE.Vector3(...m.at) : p.clone();
    const d = Array.isArray(m.d) ? new THREE.Vector3(...m.d).normalize() : new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const rnd = fx.rnd;

    if (sp === 'fire') {
      const v = Array.isArray(m.v) ? new THREE.Vector3(...m.v) : d.clone().multiplyScalar(28);
      const big = clamp(Number(m.big) || 0, 0, 1);
      remoteBolts.push({ p: p.clone(), v, big, life: 0 });
      sound?.cue?.('fireThrow', { charge: big });
      for (let i = 0; i < 10; i++) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: d.x * 5 + rnd(2), vy: d.y * 5 + rnd(2), vz: d.z * 5 + rnd(2), life: 0.3, size: [0.03, 0.01], colour: [1, 0.6, 0.15], drag: 2 });
    } else if (sp === 'wind') {
      const wide = clamp(Number(m.wide) || 4.5, 3, 10);
      const life = clamp(Number(m.life) || 1.2, 0.5, 2.2);
      remoteGusts.push({ x: at.x, z: at.z, dx: d.x, dz: d.z, wide, life, t: 0, speed: 22 });
      sound?.cue?.('windThrow', { charge: (wide - 4.5) / 4.5 });
    } else if (sp === 'explosion') {
      if (m.phase === 'begin') {
        remoteBlasts.push({ at: at.clone(), t: 0, done: false });
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * 6.283, r = 4.5;
          fx.spawn({ kind: 1, x: at.x + Math.cos(a) * r, y: at.y + 0.5, z: at.z + Math.sin(a) * r, vx: 0, vy: 5 + 4 * Math.random(), vz: 0, life: 1.2, size: [0.16, 0.04], colour: [1, 0.5, 0.12] });
        }
      } else if (m.phase === 'fire') {
        remoteBurst(at, 1.8, [1, 0.45, 0.1]);
        ruin?.blast(at, 9, 2.2);
        fire.ignite(at.x, at.z, 7, 0.8);
        sound?.cue?.('fireBurst', { p: at, big: 1, water: false });
      }
    } else if (sp === 'cleave') {
      sound?.cue?.('cleave', { what: 'draw' });
      const reach = clamp(Number(m.reach) || 22, 6, 40);
      for (let i = 0; i < 42; i++) {
        const u = (i / 41) - 0.5;
        const a = u * 1.1;
        const rx = d.x * Math.cos(a) - d.z * Math.sin(a), rz = d.x * Math.sin(a) + d.z * Math.cos(a);
        const dist = 3 + Math.random() * reach * 0.7;
        fx.spawn({ kind: 5, x: p.x + rx * dist, y: p.y + rnd(1.5), z: p.z + rz * dist, vx: rx * 12, vy: rnd(2), vz: rz * 12, life: 0.45, size: [0.04, 0.04], colour: [1, 0.94, 0.78], alpha: 0.9, rot: 20 });
      }
      fx.spawn({ kind: 6, x: p.x + d.x * 6, y: p.y, z: p.z + d.z * 6, life: 0.28, size: [3, 9], colour: [1, 0.94, 0.82], alpha: 0.65 });
    } else if (sp === 'purple') {
      const col = [0.68, 0.34, 1];
      for (let i = 0; i < 48; i++) {
        const dist = 2 + i * 0.9;
        const x = p.x + d.x * dist, y = p.y + d.y * dist, z = p.z + d.z * dist;
        fx.spawn({ kind: 6, x, y, z, life: 0.55 + i * 0.015, size: [2.2, 4.5], colour: col, alpha: 0.35 });
        fx.spawn({ kind: 1, x: x + rnd(1.2), y: y + rnd(1.2), z: z + rnd(1.2), vx: d.x * 16 + rnd(4), vy: rnd(4), vz: d.z * 16 + rnd(4), life: 0.7, size: [0.14, 0.03], colour: [0.85, 0.55, 1] });
      }
      sound?.cue?.('fireBurst', { p, big: 0.9, water: false });
    } else if (sp === 'atomic') {
      remoteBurst(at, 2.0, [0.58, 0.34, 1]);
      ruin?.blast(at, 11, 2.4);
      sound?.cue?.('fireBurst', { p: at, big: 1, water: false });
    } else if (sp === 'smite') {
      const col = [0.35, 0.76, 1];
      for (let i = 0; i < 36; i++) {
        const y = at.y + i * 1.1;
        fx.spawn({ kind: 1, x: at.x + rnd(0.5), y, z: at.z + rnd(0.5), vx: rnd(3), vy: -14, vz: rnd(3), life: 0.45, size: [0.22, 0.05], colour: col });
      }
      remoteBurst(at, 1.1, col);
      sound?.cue?.('smite', { what: 'strike', p: at, might: clamp(Number(m.might) || 0.8, 0.2, 1) });
    } else if (sp === 'vermilion' || sp === 'constellation') {
      const col = sp === 'vermilion' ? [1, 0.26, 0.2] : [0.8, 0.68, 1];
      const v = d.clone().multiplyScalar(sp === 'vermilion' ? 38 : 34);
      remoteBolts.push({ p: p.clone(), v, big: m.great ? 0.9 : 0.25, life: 0, col });
      if (sp === 'vermilion') sound?.cue?.('vermilion', { what: 'shot', p });
      else sound?.cue?.('constellation', { what: m.great ? 'great' : 'fire' });
    } else if (sp === 'earth') {
      const col = [0.85, 0.62, 0.32];
      for (let i = 0; i < 28; i++) {
        const a = Math.random() * 6.283, r = 0.5 + 3.2 * Math.random();
        fx.spawn({ kind: 2, x: at.x + Math.cos(a) * r, y: at.y + 0.4, z: at.z + Math.sin(a) * r, vx: Math.cos(a) * 4, vy: 6 + 6 * Math.random(), vz: Math.sin(a) * 4, life: 0.9, size: [0.6, 2.0], colour: col, alpha: 0.55, grav: -10 });
      }
      sound?.cue?.('dragon', { what: 'rise', p: at });
    } else if (sp === 'gaze' || sp === 'zenith' || sp === 'gather') {
      const col = sp === 'gaze' ? [1, 0.22, 0.26] : sp === 'zenith' ? [1, 0.72, 0.22] : [0.95, 0.9, 0.78];
      remoteBurst(at, sp === 'gaze' ? 0.9 : 1.7, col);
      if (sp === 'zenith') fire.ignite(at.x, at.z, 6, 0.7);
      sound?.cue?.('fireBurst', { p: at, big: sp === 'gaze' ? 0.5 : 1, water: false });
    } else if (sp === 'singularity' || sp === 'tornado') {
      const col = sp === 'singularity' ? [0.62, 0.42, 1] : [0.65, 0.92, 0.94];
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * 6.283, r = 2 + 5 * Math.random();
        fx.spawn({ kind: 5, x: at.x + Math.cos(a) * r, y: at.y + 1 + 4 * Math.random(), z: at.z + Math.sin(a) * r, vx: -Math.sin(a) * 8, vy: 2, vz: Math.cos(a) * 8, life: 0.9, size: [0.04, 0.04], colour: col, alpha: 0.75, rot: 22 });
      }
      fx.spawn({ kind: 6, x: at.x, y: at.y + 2.5, z: at.z, life: 0.7, size: [3.5, 6.5], colour: col, alpha: 0.45 });
    } else if (sp === 'rose' || sp === 'domain' || sp === 'shrine' || sp === 'ward' || sp === 'time') {
      const col = sp === 'rose' ? [0.58, 0.84, 1] : sp === 'shrine' ? [1, 0.22, 0.22] : sp === 'domain' ? [0.45, 0.68, 1] : sp === 'time' ? [1, 0.84, 0.35] : [0.55, 0.92, 1];
      const rad = sp === 'ward' ? 2.5 : 9;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * 6.283;
        fx.spawn({ kind: 3, x: at.x + Math.cos(a) * rad, y: at.y + 0.5 + 2.5 * Math.random(), z: at.z + Math.sin(a) * rad, vx: Math.cos(a) * 4, vy: 2.5, vz: Math.sin(a) * 4, life: 1.0, size: [0.16, 0.05], colour: col });
      }
      fx.spawn({ kind: 6, x: at.x, y: at.y + 1.5, z: at.z, life: 0.65, size: [rad * 0.7, rad * 1.4], colour: col, alpha: 0.35 });
      if (sp === 'rose') world.mark(at.x, at.z, 8, 1, 0.8);
    }
  }

  function remoteBurst(p, big, col = [1, 0.62, 0.16]) {
    const rnd = fx.rnd;
    for (let i = 0, n = Math.min(80, Math.round(32 + 32 * big)); i < n; i++) {
      const a = Math.random() * 6.283, sp = (3 + 7 * Math.random()) * (0.7 + 0.5 * big);
      fx.spawn({ kind: 1, x: p.x + rnd(0.3), y: p.y + 0.3, z: p.z + rnd(0.3), vx: Math.cos(a) * sp, vy: 2 + 8 * Math.random(), vz: Math.sin(a) * sp, life: 0.55 + 0.6 * Math.random(), size: [0.06 + 0.04 * big, 0.015], colour: col, grav: -8, drag: 0.7 });
    }
    fx.spawn({ kind: 6, x: p.x, y: p.y + 0.8, z: p.z, life: 0.35, size: [2.5 + 2.5 * big, 6 + 6 * big], colour: col, alpha: 0.65 });
  }

  /** How the friend holds themselves, out of their word of where they are (sb:s): what `bodyNow` said there. */
  function hearBody(m) {
    const n = (v, d = 0) => (Number.isFinite(v) ? v : d);
    body.power = clamp(n(m.pw, 1), 0, 6); body.pitch = clamp(n(m.pi), -1.6, 1.6); body.pour = Boolean(m.po);
    body.sign = clamp(n(m.sg), 0, 1); body.striking = Boolean(m.sk); body.down = Boolean(m.dn);
    body.lean = Array.isArray(m.le) ? [n(m.le[0]), n(m.le[1])] : null;
    // (its clock runs on here between one word and the next, and is put right only when it is well out)
    const s = Array.isArray(m.st) && typeof m.st[0] === 'string' ? { key: m.st[0], t: n(m.st[1]), k: clamp(n(m.st[2], 1), 0, 1) } : null;
    if (s && body.stance?.key === s.key && Math.abs(body.stance.t - s.t) < 0.4) body.stance.k = s.k; else body.stance = s;
    // (a throw is counted, not caught as it goes by: a word lost on the way loses none of them)
    if (Number.isFinite(m.n)) { if (thrown !== null && m.n !== thrown) { hand = 1.4; if (avatar) avatar.got.kicked = 0; } thrown = m.n; fKick = 0; }
    if (Number.isFinite(m.hu)) { if (fHits !== null && m.hu !== fHits && performance.now() - struckAt > 900) fStruck++; fHits = m.hu; }
    if (m.ts) far?.timeHeld?.();
    const e = m.se;
    if (Array.isArray(e) && e.length === 9 && e.every(Number.isFinite)) { sealIn.x = e[0]; sealIn.z = e[1]; sealIn.r = clamp(e[2], 0.1, 60); sealIn.power = clamp(e[3], 0, 1.5); sealIn.sides = e[4]; sealIn.written = e[5]; sealIn.col.set(e[6], e[7], e[8]); casting.seal = sealIn; } else casting.seal = null;
    const l = m.ld;
    if (Array.isArray(l) && typeof l[0] === 'string' && Number.isFinite(l[1]) && Number.isFinite(l[2]) && Number.isFinite(l[3])) { leadIn.kind = l[0]; leadIn.to.set(l[1], l[2], l[3]); casting.lead = leadIn; } else casting.lead = null;
  }

  function clearCasts() { remoteBolts.length = remoteGusts.length = remoteBlasts.length = 0; }

  function handleMessage(m) {
    if (!m || typeof m.k !== 'string') return;
    if (m.k === 'sb:hi') {
      if (typeof m.pvp === 'boolean' && m.pvp !== pvp) {
        pvp = m.pvp;
        net.setPvp(pvp);
      }
      if (m.scores && typeof m.scores.me === 'number' && typeof m.scores.them === 'number') {
        scores = { me: m.scores.them, them: m.scores.me };
      }
      syncPresence();
      return;
    }
    if (m.k === 'sb:s') {
      if (Array.isArray(m.p) && m.p.length === 3) {
        targetPos.set(m.p[0], m.p[1], m.p[2]);
        if (!hasPose) { pos.copy(targetPos); hasPose = true; }
      }
      if (Array.isArray(m.v) && m.v.length === 2) vel.set(m.v[0], 0, m.v[1]);
      if (Number.isFinite(m.yaw)) {
        targetYaw = m.yaw;
        if (!hasPose) yaw = targetYaw;
      }
      grounded = Boolean(m.g);
      flying = Boolean(m.fl);
      dashing = Boolean(m.da);
      felled = Boolean(m.ko);
      if (Number.isFinite(m.hp)) fHp = clamp(m.hp, 0, 100);
      if (typeof m.col === 'string') fCol = m.col;
      fCircle = Number.isFinite(m.ci) ? m.ci : 0;
      fKick = Number.isFinite(m.ki) ? m.ki : 0;
      hearBody(m);
      fPour = typeof m.pr === 'string' ? m.pr : null;
      fPourOn = Boolean(fPour && Array.isArray(m.pt) && m.pt.length === 3);
      if (fPourOn) pourTo.set(m.pt[0], m.pt[1], m.pt[2]);
      return;
    }
    if (m.k === 'sb:reset') {
      // (said back once it is done here: what was cast here before it is no longer on its way to them)
      if (m.done) { far?.heard?.(); return; }
      onReset?.();
      far?.putBack?.(); clearCasts();
      net.send({ k: 'sb:reset', done: 1 }, true);
      banner(`${net.state.friend || 'Friend'} reset the meadow`, '', 2200);
      return;
    }
    if (m.k === 'sb:dash') {
      stepFor = DASH_SEEN; shadeIn = 0;
      const p = Array.isArray(m.at) ? tmp.set(m.at[0], m.at[1], m.at[2]) : pos;
      stepRingAt(p);
      sound?.cue?.('wardenStep', {});
      return;
    }
    if (m.k === 'sb:cast') {
      playRemoteCast(m);
      return;
    }
    if (m.k === 'sb:hit') {
      if (!pvp) return;
      const amount = clamp(Number(m.a) || 0, 0, 60);
      const push = clamp(Number(m.push) || 0, 0, 26);
      const lift = clamp(Number(m.lift) || 0, 0, 12);
      const d = new THREE.Vector3(Number(m.dx) || 0, 0, Number(m.dz) || 0);
      if (d.lengthSq() < 1e-4) d.set(walker.feet.x - pos.x, 0, walker.feet.z - pos.z);
      if (d.lengthSq() > 1e-4) d.normalize();
      const wasSlip = player.slipping;
      const before = player.life;
      const met = player.takes({ kind: 'blow', amount, at: pos.clone(), dir: d, push, lift, from: friendEntity, move: m.kind ?? 'spell' });
      // (told at most once in a while: a spell that is poured strikes many times a second)
      if (met === 'blocked') { const now = performance.now(); if (now - blockTold > 1500) { blockTold = now; net.send({ k: 'sb:evade', b: 1 }, true); } return; }
      if (wasSlip && player.life === before && amount > 0) {
        net.send({ k: 'sb:evade' }, true);
      }
      return;
    }
    if (m.k === 'sb:evade') {
      if (m.b) banner('Blocked', `${net.state.friend || 'Friend'} blocked your spell`, 1200);
      else banner('Dodged!', `${net.state.friend || 'Friend'} slipped your spell`, 1200);
      return;
    }
    if (m.k === 'sb:ko') {
      if (!pvp) return;
      scores.me++;
      felled = true;
      fHp = 0;
      const who = net.state.friend || 'Friend';
      banner(`You Defeated ${who}`, `Score: ${scores.me} – ${scores.them} · Respawning in a moment`, 3200);
      onChat?.('system', `You defeated ${who} (${scores.me} – ${scores.them})`);
      sound?.cue?.('slain', {});
      syncHud();
      return;
    }
    if (m.k === 'sb:pvp') {
      setPvp(Boolean(m.on), { broadcast: false, reset: Boolean(m.reset), by: m.by || net.state.friend || 'Friend' });
      return;
    }
    if (m.k === 'sb:chat') {
      if (typeof m.text === 'string') onChat?.('friend', m.text);
    }
  }

  return {
    get pvp() { return pvp; },
    get scores() { return scores; },
    get friendPos() { return pos; },
    /** (src/far/: what the friend casts from the hand is seen leaving it here) the head of the friend's staff, as they are seen. */
    friendTip(out) { return avatar?.body.visible && avatar.held?.heart ? avatar.held.heart(out) : out.copy(pos).setY(pos.y + 1.45); },
    get hasFriendPose() { return net.connected && hasPose; },
    entity: friendEntity,
    /** The way the friend faces, and how far up they look, as they are seen here; whether Time Stop's fists go. */
    get friendYaw() { return yaw; }, get friendPitch() { return body.pitch; }, get friendStrikes() { return body.striking; },
    /** What goes with their hand as they cast: { seal, lead }, either null (src/far/cast.js). */
    casting,
    /** The meadow was put back here, by whoever plays here: it is there too. */
    sendReset() {
      if (!net.connected) return;
      far?.putBack?.(true); clearCasts();
      net.send({ k: 'sb:reset' }, true);
    },
    /** The friend's figure, as it is drawn here (null until they first come). */
    get avatar() { return avatar; },
    onNetChange: syncPresence,
    onMessage: handleMessage,
    setPvp,
    resetScores() { setPvp(pvp, { broadcast: true, reset: true, by: net.meName }); },
    healBoth() {
      player.mend(100);
      fHp = 100;
      if (net.connected) {
        net.send({ k: 'sb:pvp', on: pvp, reset: false, by: net.meName }, true);
      }
    },
    teleportToFriend() {
      if (!net.connected || !hasPose) return false;
      const a = yaw + Math.PI;
      const tx = pos.x + Math.sin(a) * 3.2, tz = pos.z + Math.cos(a) * 3.2;
      const ty = world.ground(tx, tz);
      walker.place(tx, tz, Math.atan2(pos.x - tx, pos.z - tz));
      if (pos.y > ty + 2) { walker.feet.y = pos.y; walker.grounded = false; }
      stepRingAt(walker.feet, [0.3, 0.92, 0.85]);
      return true;
    },
    sayChat(text) {
      if (!net.connected || typeof text !== 'string' || !text.trim()) return;
      net.send({ k: 'sb:chat', text: text.slice(0, 120) }, true);
    },
    sendDash(at, way, up) {
      if (!net.connected) return;
      net.send({ k: 'sb:dash', at: [r2(at.x), r2(at.y), r2(at.z)], way: [r2(way[0]), r2(way[1])], up: r2(up) }, true);
    },
    sendCast(payload) {
      if (!net.connected || !payload?.spell) return;
      net.send({ k: 'sb:cast', ...payload }, true);
    },
    /** Called by main.js when an area/line spell that bypasses entities.harm (cleave, blast, purple, atomic, rose, shrine) lands near friend. */
    hitCheck({ spell, at, r, amount, push = 10, lift = 3 }) {
      if (!net.connected || !pvp || felled || !at) return;
      const d = Math.hypot(pos.x - at.x, pos.z - at.z);
      if (d > r + 0.5) return;
      const k = Math.max(0.25, 1 - d / Math.max(r, 1));
      const dir = tmp.set(pos.x - at.x, 0, pos.z - at.z);
      if (dir.lengthSq() > 1e-4) dir.normalize();
      friendEntity.takes({ kind: 'blow', spell, amount: amount * k, at, dir, push: push * k, lift: lift * k });
    },
    update(dt, { dashingNow = false } = {}) {
      if (!net.active) return;
      if (!net.connected) {
        syncHud();
        return;
      }

      // 1. Detect local KO in 1v1 PvP
      if (pvp && player.felled && !koSent) {
        koSent = true;
        scores.them++;
        const who = net.state.friend || 'Friend';
        net.send({ k: 'sb:ko' }, true);
        banner(`${who} Defeated You`, `Score: ${scores.me} – ${scores.them} · Standing back up soon`, 3200);
        onChat?.('system', `${who} defeated you (${scores.me} – ${scores.them})`);
        syncHud();
      } else if (!player.felled) {
        koSent = false;
      }

      // 2. Flush accumulated DoT damage (Frost/Wind) at ~5 Hz
      if (dotOwed > 0) {
        dotTimer += dt;
        if (dotTimer >= 0.22) {
          dotTimer = 0;
          const a = Math.min(18, dotOwed);
          dotOwed = 0;
          if (a >= 1 && pvp && !felled) {
            net.send({ k: 'sb:hit', a: r2(a), kind: dotKind, push: 0, lift: 0, dx: 0, dz: 0 }, true);
          }
        }
      }

      // 3. Stream our avatar + spell state at 15–30 Hz
      sendAcc += dt;
      const interval = 1 / Math.max(10, net.rate);
      if (sendAcc >= interval) {
        sendAcc = 0;
        const c = spells?.cast;
        const pouring = Boolean(c?.pour && c?.target), w = bodyNow?.() ?? {}, pours = Boolean(w.pours), seal = spells?.seal, st = w.stance;
        net.send({
          k: 'sb:s',
          p: ((f) => [r2(f.x), r2(f.y), r2(f.z)])(far?.body?.() ?? walker.feet),
          v: [r2(walker.vel.x), r2(walker.vel.z)],
          yaw: r2(w.yaw ?? walker.yaw),
          g: walker.grounded ? 1 : 0,
          fl: walker.flying ? 1 : 0,
          da: dashingNow ? 1 : 0,
          ko: player.felled ? 1 : 0,
          hp: r2(player.life),
          col: typeof spellNow?.colour === 'string' ? spellNow.colour : `#${spellNow?.colour?.getHexString?.() ?? '58d8ff'}`,
          // (a spell that is poured is neither gathered nor thrown: their arms are not raised for it)
          ci: pours ? 0 : r2(spellNow?.circle ?? 0),
          ki: pours ? 0 : r2(spellNow?.kick ?? 0),
          pw: r2(spellNow?.power ?? 1), pi: r2(walker.pitch), n: w.threw ?? 0, hu: player.hits ?? 0,
          ...(c?.pour ? { po: 1 } : {}),
          ...(st?.key ? { st: [st.key, r2(st.t), r2(st.k)] } : {}),
          ...(w.sign > 0 ? { sg: r2(w.sign) } : {}),
          ...(w.lean ? { le: [r2(w.lean[0]), r2(w.lean[1])] } : {}),
          ...(w.striking ? { sk: 1 } : {}), ...(w.holdsTime ? { ts: 1 } : {}), ...(w.down ? { dn: 1 } : {}),
          ...(!pours && seal?.power > 0.03 ? { se: [r2(seal.x), r2(seal.z), r2(seal.r), r2(seal.power), seal.sides, r2(seal.written), r2(seal.col.x), r2(seal.col.y), r2(seal.col.z)] } : {}),
          ...(c?.lead ? { ld: [c.lead, r2(c.to.x), r2(c.to.y), r2(c.to.z)] } : {}),
          ...(pouring ? { pr: c.pour, pt: [r2(c.target.x), r2(c.target.y), r2(c.target.z)] } : {}),
        }, false);
      }

      // 4. Smoothly interpolate friend's Warden avatar
      if (hasPose) {
        const snap = pos.distanceTo(targetPos) > 22;
        const k = snap ? 1 : 1 - Math.exp(-dt * 14);
        pos.lerp(targetPos, k);
        let dy = targetYaw - yaw;
        dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
        yaw += dy * (snap ? 1 : 1 - Math.exp(-dt * 14));
      }
      if (avatar) {
        avatar.body.visible = true;
        hand = Math.max(0, hand - dt * 5); stepFor = Math.max(0, stepFor - dt);
        if (body.stance) body.stance.t += dt;
        // (tipped, as by Nadir's dive, and stood up again as it lets them go)
        { const to = body.lean, k = 1 - Math.exp(-dt * 12); for (let i = 0; i < 2; i++) { body.leant[i] += ((to?.[i] ?? 0) - body.leant[i]) * k; if (!to && Math.abs(body.leant[i]) < 1e-3) body.leant[i] = 0; } }
        avatar.drive({
          x: pos.x, y: pos.y, z: pos.z,
          yaw,
          dash: dashing || stepFor > 0,
          fly: flying,
          vx: vel.x, vz: vel.z,
          grounded,
          lean: body.leant,
          circle: fCircle,
          kick: thrown === null ? fKick : hand,
          pour: fPourOn || body.pour,
          stance: theirStance?.() ?? body.stance,
          sign: body.sign,
          ward: Boolean(far?.other('shield')?.state.up),
          colour: fCol,
          power: body.power,
          dead: felled || body.down,
          struck: fStruck,
        });
        avatar.update(dt, camera);
        if (shades) {
          if (stepFor > 0 && (shadeIn -= dt) <= 0) { shadeIn = 0.04; shades.spawn(avatar, 0.42); }
          shades.update(dt);
        }
      }

      // 5. Render friend's poured Frost / Growth stream
      // (as it is, once their page says theirs so: src/far/pour.js)
      if (fPourOn && avatar && !far?.takes(fPour)) {
        avatar.held?.heart?.(tipTmp) ?? tipTmp.copy(pos).setY(pos.y + 1.45);
        dirTmp.copy(pourTo).sub(tipTmp);
        const dist = Math.max(0.5, dirTmp.length());
        dirTmp.divideScalar(dist);
        const isFrost = fPour === 'frost';
        const col = isFrost ? [0.55, 0.88, 1] : [0.55, 1, 0.35];
        const n = Math.min(18, Math.ceil(60 * dt));
        for (let i = 0; i < n; i++) {
          const sp = 15 + 6 * Math.random();
          fx.spawn({ kind: isFrost ? 1 : 3, x: tipTmp.x, y: tipTmp.y, z: tipTmp.z, vx: dirTmp.x * sp + fx.rnd(0.9), vy: dirTmp.y * sp + fx.rnd(0.9), vz: dirTmp.z * sp + fx.rnd(0.9), life: Math.min(0.85, dist / sp), size: [0.05, 0.09], colour: col });
        }
        world.mark(pourTo.x, pourTo.z, 2.2, isFrost ? 1 : 3, dt * 0.7);
      }

      // 6. Advance remote projectiles & gusts
      for (let i = remoteBolts.length - 1; i >= 0; i--) {
        const b = remoteBolts[i];
        b.life += dt;
        b.v.y -= 3.2 * dt;
        b.p.addScaledVector(b.v, dt);
        const floor = Math.max(world.ground(b.p.x, b.p.z), world.water);
        const col = b.col ?? [1, 0.68, 0.25];
        fx.spawn({ kind: b.col ? 1 : 0, x: b.p.x, y: b.p.y, z: b.p.z, vx: b.v.x * 0.1, vy: 0.4, vz: b.v.z * 0.1, life: 0.18, size: [0.16 + 0.16 * b.big, 0.28 + 0.28 * b.big], colour: col });
        const hitMe = pvp && Math.hypot(b.p.x - walker.feet.x, b.p.z - walker.feet.z) < 0.8 + b.big * 0.4 && Math.abs(b.p.y - (walker.feet.y + 1)) < 1.2;
        if (b.p.y <= floor + 0.12 || hitMe || b.life > 3.5) {
          if (b.p.y < floor) b.p.y = floor;
          remoteBurst(b.p, b.big, col);
          if (!b.col) {
            ruin?.blast(b.p, 1.5 + 1.8 * b.big, 0.9 + 0.7 * b.big);
            if (b.p.y - floor < 2.2 && world.ground(b.p.x, b.p.z) >= world.water) fire.ignite(b.p.x, b.p.z, 1.5 + 1.8 * b.big, 0.5);
            sound?.cue?.('fireBurst', { p: b.p, big: b.big, water: world.ground(b.p.x, b.p.z) < world.water });
          }
          remoteBolts.splice(i, 1);
        }
      }
      for (let i = remoteGusts.length - 1; i >= 0; i--) {
        const g = remoteGusts[i];
        g.t += dt; g.x += g.dx * g.speed * dt; g.z += g.dz * g.speed * dt;
        const y = world.ground(g.x, g.z);
        for (let q = 0; q < 6; q++) {
          const s = fx.rnd(g.wide);
          fx.spawn({ kind: 5, x: g.x - g.dz * s, y: y + 0.4 + 2 * Math.random(), z: g.z + g.dx * s, vx: g.dx * 22, vy: fx.rnd(1), vz: g.dz * 22, life: 0.3, size: [0.03, 0.03], colour: [0.94, 1, 0.97], alpha: 0.5, rot: 45 });
        }
        if (g.t >= g.life) remoteGusts.splice(i, 1);
      }
      for (let i = remoteBlasts.length - 1; i >= 0; i--) {
        const rb = remoteBlasts[i];
        rb.t += dt;
        if (rb.t > 5) remoteBlasts.splice(i, 1);
      }

      // 7. Update floating nameplate projection & PvP HP bar
      if (hasPose) {
        proj.set(pos.x, pos.y + 2.25, pos.z).project(camera);
        const dist = camera.position.distanceTo(pos);
        const onScreen = proj.z > -1 && proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1 && dist < 120;
        tagEl.hidden = !onScreen;
        if (onScreen) {
          const sx = (proj.x * 0.5 + 0.5) * innerWidth;
          const sy = (0.5 - proj.y * 0.5) * innerHeight;
          tagEl.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
          tagEl.style.opacity = dist > 85 ? ((120 - dist) / 35).toFixed(2) : '1';
          if (pvp) tagHpBar.style.width = `${clamp(fHp, 0, 100).toFixed(1)}%`;
        }
      } else {
        tagEl.hidden = true;
      }
    },
  };
}
