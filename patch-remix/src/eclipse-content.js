import * as THREE from 'three';
import './eclipse-content.css';

const STORE = 'small-magic.eclipse-unlocked';
const GEAR = 'small-magic.gear5-awakened';
const FAMILY = [
  ['spiral-seed', 'world-seed', 'storm-edge', 'echo-company', 'cinder-dark', 'astral-ward'],
  ['soul-crescent', 'black-court', 'pressure-bell', 'quiet-step', 'spirit-pillar', 'red-rend'],
  ['shade-caller', 'shade-volley', 'shade-knives', 'monarch-aegis', 'night-hook', 'wraith-drake'],
  ['river-arc', 'ember-vow', 'thunder-road', 'daybreak-arc', 'briar-bloom'],
  ['stillglass', 'azure-knot', 'crimson-recoil', 'null-lance', 'impact-star', 'sealed-garden'],
];
const TITLES = ['Spiral Shrine', 'Sunken Belfry', 'Hollow Cairn', 'Ashen Orchard', 'Veiled Court', 'Eclipse Arena'];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function makeSigil(scene, at, colour, big = false) {
  const group = new THREE.Group(); group.position.copy(at); scene.add(group);
  const stone = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 1.8 : 1.05, 1), new THREE.MeshStandardMaterial({ color: 0x111a17, roughness: 0.82, emissive: colour, emissiveIntensity: 0.12 }));
  stone.position.y = big ? 2.8 : 1.8; stone.scale.set(0.75, 1.25, 0.72); stone.castShadow = true; group.add(stone);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(big ? 1.5 : 0.92, 0.035, 7, 48), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.8, depthWrite: false }));
  trim.position.y = big ? 2.8 : 1.8; group.add(trim);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(big ? 1.7 : 1.1, big ? 2.1 : 1.35, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x252b25, roughness: 0.9 })); base.position.y = 0.25; base.castShadow = true; group.add(base);
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(big ? 0.32 : 0.22, 1), new THREE.MeshBasicMaterial({ color: colour, toneMapped: false })); gem.position.y = big ? 4.95 : 3.15; group.add(gem);
  return { group, stone, trim, gem, base };
}

function makeEclipseSovereign(scene, world, walker, entities, ruin, finish) {
  const yaw = walker.yaw ?? 0, sx = walker.feet.x + Math.sin(yaw) * 14, sz = walker.feet.z + Math.cos(yaw) * 14;
  const pos = V(sx, Math.max(world.ground(sx, sz), world.water), sz);
  const root = new THREE.Group(); root.scale.setScalar(0.86); scene.add(root);
  const dark = new THREE.MeshStandardMaterial({ color: 0x080e0c, roughness: 0.6, metalness: 0.3, emissive: 0x082017, emissiveIntensity: 0.55 });
  const green = new THREE.MeshStandardMaterial({ color: 0x075b37, roughness: 0.4, metalness: 0.5, emissive: 0x14b861, emissiveIntensity: 1.5, toneMapped: false });
  const bone = new THREE.MeshStandardMaterial({ color: 0x07100d, roughness: 0.32, metalness: 0.64, emissive: 0x45d985, emissiveIntensity: 1.25, toneMapped: false });
  const add = (geo, mat, y, x = 0, z = 0, s = [1, 1, 1]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(...s); m.castShadow = true; m.receiveShadow = true; root.add(m); return m; };
  const body = add(new THREE.CapsuleGeometry(0.55, 1.4, 5, 9), dark, 1.5, 0, 0, [1.25, 1.08, 0.8]);
  add(new THREE.IcosahedronGeometry(0.72, 1), dark, 3.1, 0, 0, [0.82, 1.1, 0.72]);
  add(new THREE.TorusGeometry(1.45, 0.1, 9, 40), green, 2.85, 0, -0.1).rotation.x = Math.PI / 2.9;
  add(new THREE.ConeGeometry(0.78, 1.65, 8), dark, 0.82, 0, -0.25, [1.5, 1, 0.7]);
  for (const side of [-1, 1]) {
    const horn = add(new THREE.ConeGeometry(0.2, 1.35, 7), bone, 4.08, side * 0.52, -0.02); horn.rotation.z = side * -0.48;
    const arm = add(new THREE.CapsuleGeometry(0.18, 1.05, 3, 6), green, 1.9, side * 0.9, 0.08); arm.rotation.z = side * -0.38;
    add(new THREE.BoxGeometry(0.42, 0.62, 0.46), bone, 2.75, side * 0.68, 0.02, [1, 1, 1.2]);
  }
  const core = add(new THREE.IcosahedronGeometry(0.32, 2), green, 2.5, 0, 0.47, [1, 1, 0.5]);
  const halo = add(new THREE.TorusGeometry(1.7, 0.05, 6, 48), green, 3.45, 0, -0.1); halo.rotation.x = 1.08;
  const tell = add(new THREE.TorusGeometry(4, 0.045, 5, 56), new THREE.MeshBasicMaterial({ color: 0x62ffad, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 0.12);
  const phaseTag = document.createElement('div'); phaseTag.className = 'eclipse-toast eclipse-boss-status'; phaseTag.hidden = true; document.body.appendChild(phaseTag);
  let hp = 3600, age = 0, tellLeft = 1.7, attacking = false, evasion = 0, dead = false, phase = 1, t = 0;
  const entity = {
    name: 'GEAR5 — Eclipse Sovereign', faction: 'wild', alive: true, solid: false, boss: true, radius: 1.1, height: 4.5, pos,
    get life() { return hp; }, get maxLife() { return 3600; }, get phase() { return phase; },
    takes(hit) {
      if (dead || !this.alive || hit.amount <= 0) return;
      const amount = Math.min(220, hit.amount * (phase === 2 ? 0.78 : phase === 3 ? 0.65 : 0.9)); hp = Math.max(0, hp - amount);
      if (hp <= 0) { dead = true; this.alive = false; root.visible = false; tell.visible = false; entities.remove(this); ruin?.blast?.(pos, 12, 1.7); finish(); }
    },
    update(dt) {
      if (dead) return; age += dt; t += dt;
      const nextPhase = hp < 1200 ? 3 : hp < 2400 ? 2 : 1;
      if (nextPhase !== phase) { phase = nextPhase; tellLeft = 0.8; attacking = true; ruin?.blast?.(pos, 6 + phase, 0.8); }
      const dx = walker.feet.x - pos.x, dz = walker.feet.z - pos.z, d = Math.hypot(dx, dz) || 1;
      if (evasion > 0) { evasion = Math.max(0, evasion - dt); pos.x += Math.sin(age * 8) * dt * 7; pos.z -= Math.cos(age * 8) * dt * 7; }
      else if (d > 6) { const speed = phase === 3 ? 3.6 : phase === 2 ? 2.3 : 1.5; pos.x += dx / d * speed * dt; pos.z += dz / d * speed * dt; }
      pos.y = world.ground(pos.x, pos.z); root.position.copy(pos); root.rotation.y = Math.atan2(dx, dz);
      body.rotation.z = Math.sin(age * 1.3) * 0.05; halo.rotation.y += dt * (phase === 3 ? 1.8 : 0.6); core.scale.setScalar(1 + Math.sin(age * 3) * 0.08);
      tellLeft -= dt;
      const radius = phase === 3 ? 7 : phase === 2 ? 5.5 : 4.4;
      tell.scale.setScalar(radius / 4); tell.material.opacity = tellLeft > 0 ? 0.8 : 0;
      if (tellLeft <= 0 && attacking) {
        attacking = false; tell.material.opacity = 0;
        const p = walker.feet.clone();
        if (p.distanceTo(pos) < radius + 1) entities.harm({ kind: 'shock', amount: phase === 3 ? 24 : phase === 2 ? 18 : 13, at: pos.clone(), r: radius, push: 12 + phase * 4, lift: 5, from: this, spell: 'eclipse-sovereign' });
        ruin?.blast?.(p, 4 + phase, 0.35 + phase * 0.2);
        tellLeft = phase === 3 ? 1.15 : phase === 2 ? 1.8 : 2.65;
        attacking = true; evasion = phase > 1 ? 0.34 : 0;
      }
      if (age > 0.4 && !phaseTag.hidden) phaseTag.hidden = true;
      phaseTag.innerHTML = `<b>GEAR5 — THE ECLIPSE SOVEREIGN</b><br>PHASE ${phase} · ${Math.ceil(hp)} / 3600`; 
    },
  };
  entities.add(entity); phaseTag.hidden = false; tell.visible = true;
  return { entity, clear() { entities.remove(entity); root.removeFromParent(); phaseTag.remove(); } };
}

export function createEclipseContent({ scene, world, walker, me, entities, ruin, spells, dom }) {
  const unlocked = new Set((globalThis.localStorage?.getItem(STORE) ?? '').split(',').filter(Boolean));
  for (const key of unlocked) spells?.unlock?.(key);
  const home = world.start ?? { x: walker.feet.x, z: walker.feet.z };
  const offsets = [[0, 39], [44, 12], [30, -39], [-43, -25], [-18, 58], [112, 32]];
  const colors = [0x6effac, 0x95d4ff, 0x8977ff, 0xffaa66, 0xff6a85, 0x5dff9f];
  const marks = offsets.map(([x, z], i) => {
    const p = V(home.x + x, 0, home.z + z); p.y = world.ground(p.x, p.z);
    return makeSigil(scene, p, colors[i], i === 5);
  });
  const status = document.createElement('div'); status.className = 'eclipse-toast'; status.hidden = true; document.body.appendChild(status);
  let encounter = null, hero = null, notice = 0, current = null, elapsed = 0;
  const toast = (text, duration = 5) => { status.textContent = text; status.hidden = false; notice = duration; };
  const addHero = () => {
    if (hero || !me?.body) return;
    hero = new THREE.Group(); hero.name = 'GEAR5 — The Ultimate Arcane Wanderer';
    const cloth = new THREE.MeshStandardMaterial({ color: 0x07130e, roughness: 0.72, metalness: 0.15, emissive: 0x092516, emissiveIntensity: 0.45 });
    const green = new THREE.MeshStandardMaterial({ color: 0x26bb70, roughness: 0.32, metalness: 0.45, emissive: 0x16ee82, emissiveIntensity: 1.8, toneMapped: false });
    const cape = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), cloth); cape.scale.set(0.95, 1.12, 0.24); cape.position.set(0, 0.93, -0.24); hero.add(cape);
    const shoulder = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.11, 7, 16), green); shoulder.position.y = 1.42; shoulder.rotation.x = Math.PI / 2; hero.add(shoulder);
    const hood = new THREE.Mesh(new THREE.IcosahedronGeometry(0.29, 1), cloth); hood.scale.set(0.9, 1.15, 0.95); hood.position.y = 1.69; hero.add(hood);
    const emblem = new THREE.Mesh(new THREE.TorusKnotGeometry(0.16, 0.035, 48, 6, 2, 3), green); emblem.position.set(0, 1.12, 0.26); hero.add(emblem);
    // The Sovereign's reward is a visible, wielded weapon. GEAR5 Rift provides its
    // matching playable line cut through the existing spell-casting controls.
    const blade = new THREE.Group(); blade.name = 'Eclipse Edge — unlocked weapon'; blade.position.set(0.55, 0.88, 0.28); blade.rotation.z = -0.34; hero.add(blade);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.42, 7), cloth); grip.position.y = -0.05; blade.add(grip);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 5, 12), green); guard.position.y = 0.19; blade.add(guard);
    const edge = new THREE.Mesh(new THREE.ConeGeometry(0.115, 1.02, 4), green); edge.position.y = 0.76; edge.rotation.y = Math.PI / 4; blade.add(edge);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), green); pommel.position.y = -0.29; blade.add(pommel);
    const aura = new THREE.Group(); hero.add(aura);
    for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.57 + i * 0.16, 0.018, 5, 40), green); ring.position.y = 0.65 + i * 0.52; ring.rotation.x = Math.PI / 2; aura.add(ring); }
    const shards = [];
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.055 + 0.012 * (i % 3), 0), green); m.userData.orbit = i / 7 * Math.PI * 2; aura.add(m); shards.push(m); }
    hero.userData.shards = shards; hero.userData.aura = aura; hero.visible = false; me.body.add(hero);
  };
  if (unlocked.has('gear5-final-judgment') || globalThis.localStorage?.getItem(GEAR) === '1') addHero();
  const encounterStart = () => {
    if (encounter) { toast('The Sovereign already walks the arena.', 2.5); return; }
    encounter = makeEclipseSovereign(scene, world, walker, entities, ruin, () => {
      globalThis.localStorage?.setItem(GEAR, '1');
      for (const key of ['gear5-ultimate', 'gear5-rift', 'gear5-dominion', 'gear5-awakening', 'gear5-final-judgment']) { unlocked.add(key); spells?.unlock?.(key); }
      try { globalThis.localStorage?.setItem(STORE, [...unlocked].join(',')); } catch {}
      addHero(); if (hero) hero.visible = true;
      toast('ECLIPSE SOVEREIGN DEFEATED · GEAR5 — THE ULTIMATE ARCANE WANDERER AWAKENED · FIVE SIGNATURE SPELLS UNLOCKED', 9);
      encounter = null;
    });
    toast('THE ECLIPSE SOVEREIGN HAS ARRIVED · USE THE SPELLBOOK TO ARM YOUR NEW TECHNIQUES', 3.5);
  };
  const activate = (index) => {
    if (index < 5) {
      const firstMissing = [0, 1, 2, 3, 4].find((i) => !unlocked.has(`eclipse-seal-${i}`));
      if (firstMissing !== index) { toast('The next seal is still quiet. Follow the green trail in the field.', 3); return; }
      unlocked.add(`eclipse-seal-${index}`);
      for (const key of FAMILY[index]) { unlocked.add(key); spells?.unlock?.(key); }
      try { globalThis.localStorage?.setItem(STORE, [...unlocked].join(',')); } catch {}
      marks[index].gem.material.color.set(colors[index]); marks[index].stone.material.emissiveIntensity = 1.7;
      toast(`${TITLES[index]} OPENED · ${FAMILY[index].length} SPELLBOOK PAGES ADDED`, 6);
      if (index === 4) { marks[5].group.visible = true; toast('THE VEILED COURT IS OPEN · SEEK THE ECLIPSE ARENA BEYOND THE OLD STARTING GROVE', 7); }
    } else if ([0, 1, 2, 3, 4].every((i) => unlocked.has(`eclipse-seal-${i}`))) encounterStart();
    else toast('Five seals answer this arena. Find their shrines first.', 4);
  };
  const interact = (event) => {
    if (event.code !== 'KeyE' || event.repeat || document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
    if (!dom || document.pointerLockElement !== dom || !current || current.d > 5.5) return;
    activate(current.index);
  };
  addEventListener('keydown', interact);
  marks[5].group.visible = [0, 1, 2, 3, 4].every((i) => unlocked.has(`eclipse-seal-${i}`));
  return {
    update(dt) {
      elapsed += dt;
      if (notice > 0) { notice -= dt; if (notice <= 0 && !current) status.hidden = true; }
      if (hero) { hero.visible = globalThis.localStorage?.getItem(GEAR) === '1'; const { shards, aura } = hero.userData; aura.rotation.y += dt * 0.35; shards.forEach((m) => { const a = elapsed * 0.75 + m.userData.orbit; m.position.set(Math.cos(a) * 0.82, 0.55 + (0.5 + 0.5 * Math.sin(a * 1.7)) * 1.45, Math.sin(a) * 0.38); }); }
      let near = null, best = 11;
      for (let i = 0; i < marks.length; i++) { const m = marks[i], d = Math.hypot(m.group.position.x - walker.feet.x, m.group.position.z - walker.feet.z); m.group.rotation.y += dt * (i === 5 ? -0.08 : 0.12); m.trim.material.opacity = 0.55 + 0.25 * Math.sin(elapsed * 1.9 + i); if (m.group.visible && d < best) { best = d; near = { index: i, d }; } }
      current = near;
      if (current) {
        const { index } = current, done = index < 5 && unlocked.has(`eclipse-seal-${index}`);
        status.textContent = index === 5 ? 'ECLIPSE ARENA · PRESS E TO CALL THE SOVEREIGN' : done ? `${TITLES[index]} · SEAL RESTORED` : `${TITLES[index]} · PRESS E TO STUDY THE SEAL`;
        status.hidden = false;
      } else if (notice <= 0) status.hidden = true;
    },
    clear() { encounter?.clear(); encounter = null; status.remove(); removeEventListener('keydown', interact); hero?.removeFromParent(); for (const mark of marks) mark.group.removeFromParent(); },
    get boss() { return encounter?.entity ?? null; }, get hero() { return hero; },
    ...(new URLSearchParams(globalThis.location?.search ?? '').has('eclipse-test') ? { test: { discover(index) { if (!Number.isInteger(index) || index < 0 || index > 5) throw new RangeError('seal index must be 0–5'); activate(index); }, get positions() { return marks.map((m) => m.group.position.toArray()); } } } : {}),
  };
}
