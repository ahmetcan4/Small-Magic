import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { GraphicsSettings } from './types';

export interface RendererContext {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer | null;
  bloomPass: UnrealBloomPass | null;
  isSoftwareGl: boolean;
  backendLabel: 'WebGL2' | 'WebGPU-Ready (WebGL2 Active)';
  dispose: () => void;
  resize: (width: number, height: number, settings: GraphicsSettings) => void;
  applySettings: (settings: GraphicsSettings, width: number, height: number) => void;
  renderFrame: (scene: THREE.Scene, camera: THREE.Camera, settings: GraphicsSettings) => void;
  afterDraw: (cb: () => void) => number;
}

export function detectSoftwareWebGL(): { isSoftwareGl: boolean; webgl2Supported: boolean; webgpuAvailable: boolean } {
  const webgpuAvailable = typeof navigator !== 'undefined' && 'gpu' in navigator;
  if (typeof document === 'undefined') {
    return { isSoftwareGl: true, webgl2Supported: false, webgpuAvailable };
  }
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2');
  if (!gl) {
    return { isSoftwareGl: true, webgl2Supported: false, webgpuAvailable };
  }
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  return { isSoftwareGl, webgl2Supported: true, webgpuAvailable };
}

export function createGameRenderer(
  container: HTMLElement,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  settings: GraphicsSettings,
  onContextLost: () => void,
  onContextRestored: () => void,
): RendererContext {
  const { isSoftwareGl, webgl2Supported, webgpuAvailable } = detectSoftwareWebGL();
  if (!webgl2Supported) {
    throw new Error(
      'WebGL 2 is not available in your browser or graphics driver. Please enable hardware acceleration or use a modern Chrome, Edge, or Firefox browser.',
    );
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });

  const width = Math.max(container.clientWidth || window.innerWidth, 320);
  const height = Math.max(container.clientHeight || window.innerHeight, 240);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setSize(width, height);
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio * settings.renderScale, 2),
  );
  renderer.shadowMap.enabled = !isSoftwareGl && settings.shadows !== 'off';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const handleLost = (e: Event) => {
    e.preventDefault();
    onContextLost();
  };
  const handleRestored = () => {
    onContextRestored();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

  // Studio Environment Map (RoomEnvironment) for realistic metallic & crystal highlights
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmremGenerator.dispose();

  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;

  if (!isSoftwareGl) {
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.38, 0.55, 0.84);
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
  }

  const applySettings = (next: GraphicsSettings, w: number, h: number) => {
    const safeW = Math.max(w, 320);
    const safeH = Math.max(h, 240);
    const ratio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio * next.renderScale, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(safeW, safeH);
    renderer.shadowMap.enabled = !isSoftwareGl && next.shadows !== 'off';
    if (composer && bloomPass) {
      composer.setSize(safeW, safeH);
      composer.setPixelRatio(ratio);
      bloomPass.enabled = next.bloom;
    }
  };

  const resize = (w: number, h: number, currentSettings: GraphicsSettings) => {
    const safeW = Math.max(w, 320);
    const safeH = Math.max(h, 240);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
    applySettings(currentSettings, safeW, safeH);
  };

  const renderFrame = (sc: THREE.Scene, cam: THREE.Camera, currentSettings: GraphicsSettings) => {
    if (composer && !isSoftwareGl && currentSettings.bloom) {
      composer.render();
    } else {
      renderer.render(sc, cam);
    }
  };

  const afterDraw = (cb: () => void): number => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        window.setTimeout(cb, 80);
      }
    };
    return window.setTimeout(poll, 5);
  };

  const dispose = () => {
    renderer.domElement.removeEventListener('webglcontextlost', handleLost);
    renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
    envTexture.dispose();
    composer?.dispose();
    renderer.dispose();
    if (renderer.domElement.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    renderer,
    composer,
    bloomPass,
    isSoftwareGl,
    backendLabel: webgpuAvailable ? 'WebGPU-Ready (WebGL2 Active)' : 'WebGL2',
    dispose,
    resize,
    applySettings,
    renderFrame,
    afterDraw,
  };
}
