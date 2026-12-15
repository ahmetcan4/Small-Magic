import * as THREE from 'three';
import { createContactShadowTexture } from '../assets/proceduralTextures';

export type AstraAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'dodge'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'heavy'
  | 'cast'
  | 'hurt'
  | 'dead';

export interface AstraRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  hairBack: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cape: THREE.Mesh;
  swordGroup: THREE.Group;
  swordSlashArc: THREE.Mesh;
  auraOrbs: THREE.Mesh[];
  shieldBubble: THREE.Mesh;
  infiniteBarrierMesh: THREE.Mesh;
  ascensionWings: THREE.Group;
  contactShadow: THREE.Mesh;
  updateAnimation: (
    dt: number,
    state: AstraAnimState,
    stateTime: number,
    moveSpeedRatio: number,
    shieldActive: boolean,
    ascensionActive?: boolean,
    infiniteBarrierActive?: boolean,
  ) => void;
}

/**
 * Builds original anime protagonist ASTRA as a 14-part composite THREE.Group
 * with bottom-center ground pivot, flowing dark violet hair, glowing violet eyes,
 * fantasy attire, floating mana particles, and runic broadsword.
 */
export function createAstraRig(toonGradient: THREE.DataTexture): AstraRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshToonMaterial({ color: '#fde2d4', gradientMap: toonGradient });
  const hairMat = new THREE.MeshToonMaterial({ color: '#2b1848', gradientMap: toonGradient });
  const tunicMat = new THREE.MeshToonMaterial({ color: '#1e2447', gradientMap: toonGradient });
  const ivoryMat = new THREE.MeshToonMaterial({ color: '#f8fafc', gradientMap: toonGradient });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.85, roughness: 0.25 });
  const scarfMat = new THREE.MeshToonMaterial({ color: '#7c3aed', gradientMap: toonGradient });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#a855f7',
    emissiveIntensity: 1.8,
  });

  // Contact shadow grounding
  const contactTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Legs
  const buildLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 4, 8), skinMat);
    thigh.position.y = -0.2;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.44, 8), tunicMat);
    boot.position.y = -0.52;
    const bootTrim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.025, 6, 12), goldMat);
    bootTrim.rotation.x = Math.PI / 2;
    bootTrim.position.y = -0.32;
    leg.add(thigh, boot, bootTrim);
    return leg;
  };
  const leftLeg = buildLeg(-0.16);
  const rightLeg = buildLeg(0.16);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso & Flowing Skirt
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.56, 10), tunicMat);
  torso.position.y = 1.1;
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.24), ivoryMat);
  chestPlate.position.set(0, 1.2, 0.03);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.08, 10), goldMat);
  belt.position.y = 0.86;
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.48, 10, 1, true), tunicMat);
  skirt.material.side = THREE.DoubleSide;
  skirt.position.y = 0.68;

  // Flowing Violet Scarf & Cape
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.06, 8, 14), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 1.38;

  const capeGeo = new THREE.PlaneGeometry(0.75, 1.05, 4, 6);
  capeGeo.translate(0, -0.52, 0);
  const cape = new THREE.Mesh(
    capeGeo,
    new THREE.MeshToonMaterial({ color: '#4c1d95', gradientMap: toonGradient, side: THREE.DoubleSide }),
  );
  cape.position.set(0, 1.35, -0.18);
  cape.rotation.x = 0.18;

  bodyPivot.add(torso, chestPlate, belt, skirt, scarfRing, cape);

  // Head, Glowing Violet Eyes, & Long Dark Violet Hair
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), skinMat);
  const eyeGeo = new THREE.SphereGeometry(0.035, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.075, 0.01, 0.19);
  eyeL.scale.set(1.0, 1.3, 0.6);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.075;

  // Hair crown + front bangs
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 12), hairMat);
  hairCrown.position.set(0, 0.04, -0.02);
  const bangs = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 6), hairMat);
  bangs.position.set(0, 0.12, 0.16);
  bangs.rotation.x = 0.55;

  const hairClip = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
  hairClip.position.set(0.18, 0.12, 0.08);

  // Long flowing back hair strands
  const hairBack = new THREE.Group();
  hairBack.position.set(0, 0.06, -0.14);
  for (let i = -1; i <= 1; i++) {
    const strand = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 7), hairMat);
    strand.rotation.x = Math.PI + 0.16;
    strand.position.set(i * 0.12, -0.44, -0.04);
    hairBack.add(strand);
  }

  head.add(face, eyeL, eyeR, hairCrown, bangs, hairClip, hairBack);
  bodyPivot.add(head);

  // Arms & Astral Edge Magical Sword
  const buildArm = (xOffset: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 1.34, 0);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldMat);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 4, 8), ivoryMat);
    sleeve.position.y = -0.24;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), skinMat);
    hand.position.y = -0.48;
    arm.add(pauldron, sleeve, hand);
    return arm;
  };
  const leftArm = buildArm(-0.29);
  const rightArm = buildArm(0.29);
  bodyPivot.add(leftArm, rightArm);

  // Magical Sword attached to Right Hand
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.48, 0.06);
  swordGroup.rotation.x = Math.PI * 0.42;

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 8), goldMat);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.07), goldMat);
  guard.position.y = 0.12;
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#e9d5ff',
    emissive: '#8b5cf6',
    emissiveIntensity: 0.9,
    metalness: 0.75,
    roughness: 0.15,
  });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.15, 0.025), bladeMat);
  blade.position.y = 0.72;
  const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 4), bladeMat);
  bladeTip.position.y = 1.38;
  swordGroup.add(hilt, guard, blade, bladeTip);
  rightArm.add(swordGroup);

  // Sword Slash Arc VFX
  const slashGeo = new THREE.RingGeometry(1.1, 2.0, 20, 1, -Math.PI * 0.45, Math.PI * 0.9);
  slashGeo.rotateX(-Math.PI / 2);
  const slashMat = new THREE.MeshBasicMaterial({
    color: '#c084fc',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const swordSlashArc = new THREE.Mesh(slashGeo, slashMat);
  swordSlashArc.position.set(0, 1.1, 0.4);
  root.add(swordSlashArc);

  // Floating Violet Magical Particles orbiting Astra
  const auraOrbs: THREE.Mesh[] = [];
  const orbMat = new THREE.MeshBasicMaterial({ color: '#c084fc' });
  const orbGeo = new THREE.OctahedronGeometry(0.055, 0);
  for (let i = 0; i < 4; i++) {
    const orb = new THREE.Mesh(orbGeo, orbMat);
    root.add(orb);
    auraOrbs.push(orb);
  }

  // Protective Light Shield Bubble
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.25, 20, 16),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.22,
      wireframe: true,
    }),
  );
  shieldBubble.position.y = 1.05;
  shieldBubble.visible = false;
  root.add(shieldBubble);

  // Infinite Barrier Spatial Dome
  const infiniteBarrierMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.1, 1),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.24,
      wireframe: true,
    }),
  );
  infiniteBarrierMesh.position.y = 1.1;
  infiniteBarrierMesh.visible = false;
  root.add(infiniteBarrierMesh);

  // Soul Ascension Luminous Astral Wings (4 wing blades attached to torso)
  const ascensionWings = new THREE.Group();
  ascensionWings.position.set(0, 1.28, -0.2);
  const wingMat = new THREE.MeshBasicMaterial({
    color: '#e879f9',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wingGoldMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const leftWingGroup = new THREE.Group();
  const rightWingGroup = new THREE.Group();
  for (let w = 0; w < 3; w++) {
    const featherGeo = new THREE.ConeGeometry(0.18 - w * 0.03, 1.35 - w * 0.2, 4);
    featherGeo.translate(0, 0.55, 0);
    const fl = new THREE.Mesh(featherGeo, w === 0 ? wingGoldMat : wingMat);
    fl.rotation.z = 0.55 + w * 0.34;
    fl.rotation.x = -0.15;
    leftWingGroup.add(fl);

    const fr = new THREE.Mesh(featherGeo, w === 0 ? wingGoldMat : wingMat);
    fr.rotation.z = -(0.55 + w * 0.34);
    fr.rotation.x = -0.15;
    rightWingGroup.add(fr);
  }
  ascensionWings.add(leftWingGroup, rightWingGroup);
  ascensionWings.visible = false;
  bodyPivot.add(ascensionWings);

  root.traverse((obj) => {
    if (
      (obj as THREE.Mesh).isMesh &&
      obj !== contactShadow &&
      obj !== swordSlashArc &&
      obj !== shieldBubble &&
      obj !== infiniteBarrierMesh
    ) {
      obj.castShadow = true;
    }
  });

  let elapsed = 0;

  const updateAnimation = (
    dt: number,
    state: AstraAnimState,
    stateTime: number,
    moveSpeedRatio: number,
    shieldActive: boolean,
    ascensionActive = false,
    infiniteBarrierActive = false,
  ) => {
    elapsed += dt;
    shieldBubble.visible = shieldActive;
    if (shieldActive) {
      shieldBubble.rotation.y += dt * 1.4;
    }

    infiniteBarrierMesh.visible = infiniteBarrierActive;
    if (infiniteBarrierActive) {
      infiniteBarrierMesh.rotation.y -= dt * 1.1;
      infiniteBarrierMesh.rotation.x += dt * 0.45;
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.05;
      infiniteBarrierMesh.scale.setScalar(pulse);
    }

    ascensionWings.visible = ascensionActive;
    if (ascensionActive) {
      const flap = Math.sin(elapsed * 5.2) * 0.16;
      leftWingGroup.rotation.y = 0.22 + flap;
      rightWingGroup.rotation.y = -(0.22 + flap);
      bladeMat.emissive.set('#f59e0b');
      bladeMat.emissiveIntensity = 1.9;
      eyeMat.emissive.set('#fde047');
    } else {
      bladeMat.emissive.set('#8b5cf6');
      bladeMat.emissiveIntensity = 0.9;
      eyeMat.emissive.set('#a855f7');
    }

    // Orbiting violet crystals
    for (let i = 0; i < auraOrbs.length; i++) {
      const a = elapsed * (ascensionActive ? 4.2 : 2.1) + (i / auraOrbs.length) * Math.PI * 2;
      const orbRadius = ascensionActive ? 0.98 : 0.72;
      auraOrbs[i].position.set(
        Math.cos(a) * orbRadius,
        1.15 + Math.sin(elapsed * 3.0 + i) * 0.24,
        Math.sin(a) * orbRadius,
      );
      auraOrbs[i].rotation.y = a;
      auraOrbs[i].scale.setScalar(ascensionActive ? 1.45 : 1.0);
    }

    // Reset default poses smoothly
    bodyPivot.position.y = THREE.MathUtils.lerp(bodyPivot.position.y, 0, Math.min(1, dt * 14));
    bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, 0, Math.min(1, dt * 14));
    bodyPivot.rotation.y = THREE.MathUtils.lerp(bodyPivot.rotation.y, 0, Math.min(1, dt * 14));
    slashMat.opacity = Math.max(0, slashMat.opacity - dt * 4.5);

    const strideFreq = state === 'run' ? 12 : 8;
    const strideAmp = state === 'run' ? 0.75 : state === 'walk' ? 0.42 : 0;

    if (state === 'idle') {
      bodyPivot.position.y = Math.sin(elapsed * 2.4) * 0.03;
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dt * 10);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dt * 10);
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0.08, dt * 10);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.18, dt * 10);
      hairBack.rotation.x = 0.08 + Math.sin(elapsed * 2.2) * 0.05;
      cape.rotation.x = 0.14 + Math.sin(elapsed * 2.2) * 0.04;
    } else if (state === 'walk' || state === 'run') {
      const swing = Math.sin(elapsed * strideFreq) * strideAmp * Math.max(0.4, moveSpeedRatio);
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.8;
      rightArm.rotation.x = swing * 0.55 - 0.25;
      bodyPivot.position.y = Math.abs(Math.cos(elapsed * strideFreq)) * 0.07;
      bodyPivot.rotation.x = state === 'run' ? 0.16 : 0.06;
      hairBack.rotation.x = 0.35 + (state === 'run' ? 0.32 : 0.12) + Math.sin(elapsed * 9) * 0.08;
      cape.rotation.x = 0.45 + (state === 'run' ? 0.35 : 0.15) + Math.sin(elapsed * 9) * 0.08;
    } else if (state === 'jump') {
      leftLeg.rotation.x = 0.35;
      rightLeg.rotation.x = -0.35;
      leftArm.rotation.x = -0.65;
      rightArm.rotation.x = -0.5;
      hairBack.rotation.x = 0.55;
      cape.rotation.x = 0.65;
    } else if (state === 'dodge') {
      bodyPivot.rotation.x = 0.52;
      bodyPivot.rotation.y = stateTime * 14;
      cape.rotation.x = 0.85;
    } else if (state === 'attack1' || state === 'attack2' || state === 'attack3' || state === 'heavy') {
      const p = Math.min(1, stateTime / (state === 'heavy' ? 0.45 : 0.28));
      const swingAngle = state === 'attack2' ? -1.4 + p * 2.8 : 1.5 - p * 3.0;
      rightArm.rotation.x = -1.1;
      rightArm.rotation.y = swingAngle;
      bodyPivot.rotation.y = swingAngle * 0.38;
      swordSlashArc.rotation.z = state === 'attack2' ? -0.25 : 0.18;
      swordSlashArc.rotation.y = swingAngle * 0.6;
      slashMat.opacity = p < 0.75 ? 0.75 : 0.2;
      slashMat.color.set(state === 'heavy' ? '#f59e0b' : '#c084fc');
    } else if (state === 'cast') {
      leftArm.rotation.x = -1.35;
      rightArm.rotation.x = -1.35;
      bodyPivot.position.y = 0.08;
    } else if (state === 'hurt') {
      bodyPivot.rotation.x = -0.35;
    } else if (state === 'dead') {
      bodyPivot.rotation.x = -Math.PI / 2;
      bodyPivot.position.y = 0.25;
    }
  };

  return {
    root,
    bodyPivot,
    head,
    hairBack,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    swordGroup,
    swordSlashArc,
    auraOrbs,
    shieldBubble,
    infiniteBarrierMesh,
    ascensionWings,
    contactShadow,
    updateAnimation,
  };
}
