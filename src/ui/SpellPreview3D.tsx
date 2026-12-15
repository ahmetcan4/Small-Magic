import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { CustomSpellArchetype } from '../core/types';

interface SpellPreview3DProps {
  archetype: CustomSpellArchetype;
  colorPrimary: string;
  colorSecondary: string;
  particleCount: number;
  radius: number;
}

export const SpellPreview3D: React.FC<SpellPreview3DProps> = ({
  archetype,
  colorPrimary,
  colorSecondary,
  particleCount,
  radius,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ archetype, colorPrimary, colorSecondary, particleCount, radius });
  propsRef.current = { archetype, colorPrimary, colorSecondary, particleCount, radius };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    const w = Math.max(220, container.clientWidth || 260);
    const h = 150;
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 40);
    camera.position.set(0, 1.6, 4.4);
    camera.lookAt(0, 0.2, 0);

    scene.add(new THREE.AmbientLight('#ffffff', 0.9));
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const pCount = Math.min(80, Math.max(12, Math.round(particleCount * 0.45)));
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const a = (i / pCount) * Math.PI * 2;
      const r = 1.0 + (i % 4) * 0.32;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = ((i % 5) - 2) * 0.22;
      pPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: colorSecondary, size: 0.11, transparent: true, opacity: 0.9 });
    const points = new THREE.Points(pGeo, pMat);
    scene.add(points);

    let lastArchetype = '';
    const rebuildMesh = (arch: CustomSpellArchetype, c1: string, c2: string) => {
      while (coreGroup.children.length > 0) {
        const ch = coreGroup.children[0] as THREE.Mesh;
        ch.geometry?.dispose();
        (ch.material as THREE.Material)?.dispose();
        coreGroup.remove(ch);
      }
      const m1 = new THREE.MeshBasicMaterial({ color: c1, wireframe: arch === 'barrier' });
      const m2 = new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: 0.55 });

      if (arch === 'slash_wave') {
        const arc = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 22, Math.PI * 1.15), m1);
        arc.rotation.x = Math.PI / 2;
        coreGroup.add(arc);
      } else if (arch === 'vortex') {
        for (let i = 0; i < 3; i++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45 + i * 0.35, 0.08, 6, 18), i % 2 === 0 ? m1 : m2);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = -0.4 + i * 0.5;
          coreGroup.add(ring);
        }
      } else if (arch === 'singularity') {
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 14), new THREE.MeshBasicMaterial({ color: '#090314' }));
        const halo = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 8, 24), m1);
        halo.rotation.x = Math.PI / 3;
        coreGroup.add(core, halo);
      } else if (arch === 'beam') {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.8, 12), m1);
        cyl.rotation.z = Math.PI / 2;
        coreGroup.add(cyl);
      } else {
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 1), m1);
        const shell = new THREE.Mesh(new THREE.SphereGeometry(1.02, 12, 10), m2);
        coreGroup.add(orb, shell);
      }
      lastArchetype = `${arch}_${c1}_${c2}`;
    };

    let rafId = 0;
    let t = 0;
    const renderLoop = () => {
      t += 0.02;
      const cur = propsRef.current;
      const key = `${cur.archetype}_${cur.colorPrimary}_${cur.colorSecondary}`;
      if (key !== lastArchetype) {
        rebuildMesh(cur.archetype, cur.colorPrimary, cur.colorSecondary);
        pMat.color.set(cur.colorSecondary);
      }
      coreGroup.rotation.y += 0.025;
      coreGroup.scale.setScalar(0.85 + Math.min(0.45, cur.radius * 0.03) + Math.sin(t * 2) * 0.05);
      points.rotation.y -= 0.035;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="rounded-xl bg-[#070a14] border border-white/10 overflow-hidden">
      <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between text-[11px] text-slate-300">
        <span>3D Spell Preview</span>
        <span className="font-mono-num text-slate-400">
          {archetype.replace('_', ' ')} · {radius}m
        </span>
      </div>
      <div ref={mountRef} className="w-full h-[150px] flex items-center justify-center" />
    </div>
  );
};
