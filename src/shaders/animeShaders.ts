import * as THREE from 'three';

/**
 * Creates a crisp stepped cel-shading gradient map for anime MeshToonMaterial.
 */
export function createToonGradientMap(steps: 3 | 4 = 4): THREE.DataTexture {
  const values =
    steps === 3 ? new Uint8Array([82, 168, 255]) : new Uint8Array([64, 130, 198, 255]);
  const tex = new THREE.DataTexture(values, values.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Custom GLSL arcane magic circle shader for spellcasting & shrine teleporters.
 */
export function createMagicCircleMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.85 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);

        float outerRing = smoothstep(0.03, 0.0, abs(r - 0.92));
        float innerRing = smoothstep(0.025, 0.0, abs(r - 0.65));
        float coreRing = smoothstep(0.02, 0.0, abs(r - 0.28));

        // Rotating arcane rune ticks
        float ticks = smoothstep(0.035, 0.0, abs(r - 0.78)) * step(0.35, sin(a * 16.0 + uTime * 2.2));
        // Hexagram star pattern
        float hexA = smoothstep(0.04, 0.0, abs(cos(a * 3.0 + uTime * 0.9) * 0.62 - r));
        float hexB = smoothstep(0.04, 0.0, abs(cos(a * 3.0 - uTime * 0.9 + 1.047) * 0.62 - r));

        float intensity = outerRing + innerRing + coreRing + ticks * 0.9 + (hexA + hexB) * 0.45 * step(r, 0.65);
        float edgeFade = 1.0 - smoothstep(0.95, 1.0, r);
        float alpha = clamp(intensity * edgeFade * uOpacity, 0.0, 1.0);
        if (alpha < 0.02) discard;

        vec3 col = uColor * (1.15 + 0.35 * sin(uTime * 3.0 + r * 8.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Atmospheric day-night & regional sky dome shader.
 */
export function createSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTopColor: { value: new THREE.Color('#1d3b72') },
      uBottomColor: { value: new THREE.Color('#a5c8f0') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.5).normalize() },
      uTime: { value: 0 },
      uNightFactor: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uNightFactor;
      varying vec3 vWorldDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float horizonBlend = pow(clamp(dir.y, 0.0, 1.0), 0.55);
        vec3 sky = mix(uBottomColor, uTopColor, horizonBlend);

        // Sun / Moon glow disc
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        vec3 sunColor = mix(vec3(1.0, 0.88, 0.65), vec3(0.75, 0.82, 1.0), uNightFactor);
        sky += sunColor * pow(sunDot, 36.0) * 0.65;
        sky += sunColor * smoothstep(0.996, 0.999, sunDot) * 1.4;

        // Subtle stars at night or in dark regions
        float starCell = hash(floor(dir * 190.0));
        float starMask = smoothstep(0.993, 0.999, starCell) * smoothstep(0.05, 0.45, dir.y);
        float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + starCell * 90.0);
        sky += vec3(0.85, 0.9, 1.0) * starMask * twinkle * clamp(uNightFactor + 0.18, 0.0, 1.0);

        // Soft horizon atmospheric haze
        float haze = exp(-abs(dir.y) * 9.0) * 0.18;
        sky = mix(sky, uBottomColor * 1.08, haze * h);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

/**
 * Fresnel barrier shader for Light Shield, Ice Wall aura, and Void Distortion.
 */
export function createFresnelAuraMaterial(colorHex: string, opacity = 0.6): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float fresnel = pow(1.0 - max(0.0, dot(vNormal, vViewDir)), 2.4);
        float pulse = 0.8 + 0.2 * sin(uTime * 4.0);
        gl_FragColor = vec4(uColor * (1.2 + fresnel * 0.8), clamp(fresnel * uOpacity * pulse, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
