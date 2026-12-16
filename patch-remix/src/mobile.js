// Mobile hardware tiering, display refresh-rate detection (60/90/120/144+ Hz),
// browser scroll/zoom/overscroll lockdown, and tactile haptics.

const SCROLLABLE = '.text, .bs-scroll, .kb-body, .dk-scroll, .dr-scroll, .pf-scroll, .fb-list, .tc-strip, .st-rows, #lobby .body, textarea, input';

/** Whether the browser/device is a phone or tablet (never falsely matches a desktop touchscreen laptop). */
export function detectMobile(q = null) {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isMobile: false, isTouch: false, isIOS: false, forced: false, compact: false };
  }
  const forced = Boolean(q?.has('touch') || q?.get('mobile') === '1');
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1);
  const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(ua) || isIOS;
  const coarseOnly = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;
  const anyTouch = (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window || coarseOnly;
  const isMobile = forced || uaMobile || coarseOnly;
  const compact = Math.min(window.innerWidth || 1280, window.innerHeight || 720) <= 520;
  return { isMobile, isTouch: forced || anyTouch, isIOS, forced, compact };
}

/**
 * Classifies the GPU / device into a mobile performance tier so phones start at a
 * smooth 60–120 Hz budget instead of stalling on desktop 4K shadows & 4x MSAA.
 * Returns 'desktop' | 'mobile-high' | 'mobile-mid' | 'mobile-low'.
 */
export function classifyDeviceTier(rendererStr = '', info = null) {
  const m = info ?? detectMobile();
  if (!m.isMobile) return 'desktop';
  const r = String(rendererStr || '').toLowerCase();
  const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;
  const mem = typeof navigator !== 'undefined' ? (navigator.deviceMemory || 0) : 0;

  // High-end flagship mobile GPUs: Apple A15+/M-series, Snapdragon 8 Gen 1/2/3/Elite (Adreno 7xx),
  // MediaTek Immortalis-G7xx / G9xx, Samsung Xclipse 9xx.
  if (
    /adreno\s*\(tm\)\s*7\d\d|adreno\s*7\d\d|adreno\s*8\d\d|immortalis|xclipse\s*9\d\d/i.test(r) ||
    (m.isIOS && /apple/i.test(r) && (Math.max(screen.width, screen.height) >= 844 || cores >= 6))
  ) {
    if (mem > 0 && mem <= 4) return 'mobile-mid';
    return 'mobile-high';
  }

  // Lower-end / older mobile GPUs or memory-constrained devices.
  if (
    /adreno\s*\(tm\)\s*[345]\d\d|adreno\s*[345]\d\d|mali-t|mali-g5[0-7]|mali-g3|powervr|tegra/i.test(r) ||
    (mem > 0 && mem <= 3) ||
    cores <= 4
  ) {
    return 'mobile-low';
  }

  // Mid-range mobile (Adreno 6xx, Mali-G68/G76/G77/G78, older iPhones).
  return 'mobile-mid';
}

/**
 * Tracks the real display refresh rate from rAF deltas (60 / 90 / 120 / 144 / 240 Hz)
 * and computes frame pacing budgets & optional 60 Hz thermal-cap skipping.
 */
export function createRefreshTracker() {
  const BUCKETS = [60, 90, 120, 144, 165, 240];
  let hz = 60, emaMs = 16.67, samples = 0, mode = 'auto';
  // Ring buffer of recent frame intervals for robust median refresh-rate estimation (zero GC).
  const ring = new Float32Array(24);
  const scratch = new Float32Array(24);
  let ringIdx = 0, ringCount = 0;

  const snapHz = (rawHz) => {
    let best = 60, bestDiff = Infinity;
    for (let i = 0; i < BUCKETS.length; i++) {
      const diff = Math.abs(BUCKETS[i] - rawHz);
      if (diff < bestDiff) { bestDiff = diff; best = BUCKETS[i]; }
    }
    return best;
  };

  return {
    get hz() { return hz; },
    get mode() { return mode; },
    set mode(v) { mode = v === '60' || v === 'max' ? v : 'auto'; },
    /** Effective target FPS based on detected display refresh & user setting. */
    get targetFps() {
      if (mode === '60') return 60;
      if (mode === 'max') return Math.max(hz, 120);
      return hz;
    },
    get targetMs() { return 1000 / this.targetFps; },
    /** Feed each rAF raw delta in ms. Zero allocations. */
    sample(rawMs) {
      if (!(rawMs > 2.5 && rawMs < 40)) return;
      emaMs = samples++ ? emaMs + (rawMs - emaMs) * 0.08 : rawMs;
      ring[ringIdx] = rawMs;
      ringIdx = (ringIdx + 1) % 24;
      if (ringCount < 24) ringCount++;
      // Re-classify display refresh every 24 samples using fast insertion sort on fixed scratch buffer.
      if (samples % 24 === 0 && ringCount >= 12) {
        for (let i = 0; i < ringCount; i++) scratch[i] = ring[i];
        for (let i = 1; i < ringCount; i++) {
          const x = scratch[i]; let j = i - 1;
          while (j >= 0 && scratch[j] > x) { scratch[j + 1] = scratch[j]; j--; }
          scratch[j + 1] = x;
        }
        // Take lower-quartile (25th percentile) interval: reflects native display vsync even if occasional frames drop.
        const q25 = scratch[Math.floor(ringCount * 0.25)];
        if (q25 > 3 && q25 < 20) hz = snapHz(1000 / q25);
      }
    },
    /**
     * When user chooses 60 FPS thermal cap on a 90/120/144 Hz display, returns true
     * if this rAF tick is too soon and should skip rendering to save battery & heat.
     */
    shouldSkip(elapsedSinceRenderMs) {
      if (mode !== '60' || hz <= 65) return false;
      // 15.2 ms threshold gives clean 60 fps pacing on 120 Hz (renders every 2nd vblank = 16.67 ms).
      return elapsedSinceRenderMs < 15.2;
    },
  };
}

/**
 * Bulletproof native-app viewport lockdown for iOS Safari & Android Chrome:
 * - Zero accidental page scroll, rubber-band bounce, or pull-to-refresh
 * - Zero pinch-to-zoom or double-tap zoom
 * - Preserves smooth native momentum scrolling inside scrollable menu/book/chat panels
 */
export function lockMobileViewport(onResize = null) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};

  const canScroll = (target) => {
    if (!target || typeof target.closest !== 'function') return false;
    const el = target.closest(SCROLLABLE);
    if (!el) return false;
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return true;
    return el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2;
  };

  let lastTouchEnd = 0;

  const onTouchMove = (e) => {
    // Multi-touch anywhere (pinch zoom) is always suppressed; game uses its own pointer/touch tracking.
    if (e.touches.length > 1) { e.preventDefault(); return; }
    if (!canScroll(e.target)) e.preventDefault();
  };

  const onGesture = (e) => { e.preventDefault(); };

  const onTouchEnd = (e) => {
    const now = performance.now();
    // Prevent iOS Safari double-tap-to-zoom outside inputs while never blocking rapid game taps.
    if (now - lastTouchEnd < 280 && !e.target?.closest?.('input, textarea, a, button')) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  };

  const onContext = (e) => {
    if (!e.target?.closest?.('input, textarea')) e.preventDefault();
  };

  const onVpResize = () => {
    // Keep scroll pinned at (0,0) if iOS address bar shifts layout viewport.
    if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
    onResize?.();
  };

  document.addEventListener('touchmove', onTouchMove, { passive: false });
  document.addEventListener('touchend', onTouchEnd, { passive: false });
  document.addEventListener('gesturestart', onGesture, { passive: false });
  document.addEventListener('gesturechange', onGesture, { passive: false });
  document.addEventListener('gestureend', onGesture, { passive: false });
  document.addEventListener('contextmenu', onContext);
  window.visualViewport?.addEventListener('resize', onVpResize);
  window.visualViewport?.addEventListener('scroll', onVpResize);

  return () => {
    document.removeEventListener('touchmove', onTouchMove);
    document.removeEventListener('touchend', onTouchEnd);
    document.removeEventListener('gesturestart', onGesture);
    document.removeEventListener('gesturechange', onGesture);
    document.removeEventListener('gestureend', onGesture);
    document.removeEventListener('contextmenu', onContext);
    window.visualViewport?.removeEventListener('resize', onVpResize);
    window.visualViewport?.removeEventListener('scroll', onVpResize);
  };
}

/** Tactile micro-haptics for glass feedback (Android Chrome Web Vibration; graceful no-op on iOS). */
export function createHaptics() {
  let enabled = true, lastAt = 0;
  const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const pulse = (pattern, minGap = 24) => {
    if (!enabled || !canVibrate) return;
    const now = performance.now();
    if (now - lastAt < minGap) return;
    lastAt = now;
    try { navigator.vibrate(pattern); } catch { /* ignored */ }
  };
  return {
    get enabled() { return enabled; },
    set enabled(v) { enabled = Boolean(v); },
    tap: () => pulse(8, 22),
    switchSpell: () => pulse(10, 28),
    dash: () => pulse([12, 18, 10], 50),
    cast: () => pulse(14, 35),
    heavy: () => pulse([22, 24, 18], 80),
    parry: () => pulse([18, 16, 28], 80),
    cancel: () => pulse([7, 25, 7], 45),
  };
}

/**
 * Automatic landscape orientation lock (Android Chrome/Edge/Firefox via Fullscreen + Screen Orientation API)
 * paired with a Grimoire-styled portrait rotation prompt for iOS Safari & portrait entry.
 */
export function createOrientationGuard({ mobile, onLandscape = null } = {}) {
  const noop = { tryLock: () => Promise.resolve(false), sync: () => {}, dismiss: () => {}, dispose: () => {}, get portrait() { return false; } };
  if (typeof window === 'undefined' || typeof document === 'undefined' || !mobile?.isMobile) return noop;

  let dismissed = false;
  let root = null;
  let noteEl = null;
  let busy = false;

  const isPortrait = () => {
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    // Only show portrait prompt on phone-sized compact screens held vertically (tablets play fine either way).
    return h > w * 1.06 && Math.min(w, h) <= 560;
  };

  /**
   * Requests fullscreen and locks orientation to landscape.
   * Must be called inside a user gesture to succeed on Android Chrome/Edge/Firefox.
   * Silently returns false on iOS Safari or restricted iframes.
   */
  const tryLock = async (fromButton = false) => {
    if (busy) return false;
    busy = true;
    let locked = false;
    try {
      const docEl = document.documentElement;
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (!fsEl) {
        const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
        if (typeof req === 'function') {
          try { await req.call(docEl, { navigationUI: 'hide' }); }
          catch { try { await req.call(docEl); } catch { /* ignored */ } }
        }
      }
      const orient = screen?.orientation;
      if (orient && typeof orient.lock === 'function') {
        try {
          await orient.lock('landscape');
          locked = true;
        } catch {
          try {
            await orient.lock('landscape-primary');
            locked = true;
          } catch { /* iOS Safari / desktop / restricted iframe */ }
        }
      }
    } finally {
      busy = false;
    }
    if (locked) {
      sync();
      onLandscape?.();
    } else if (fromButton && noteEl) {
      noteEl.textContent = mobile.isIOS
        ? 'Turn your iPhone sideways (check Portrait Orientation Lock in Control Center).'
        : 'Rotate your phone sideways to play in landscape.';
      noteEl.classList.add('on');
    }
    return locked;
  };

  const build = () => {
    if (root) return;
    const style = document.createElement('style');
    style.id = 'rotate-guard-css';
    style.textContent = `
      #rotate-guard {
        position: fixed; inset: 0; z-index: 30;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        padding: calc(env(safe-area-inset-top, 0px) + 28px) 28px calc(env(safe-area-inset-bottom, 0px) + 28px);
        background:
          radial-gradient(circle at 50% 34%, rgba(255, 190, 96, 0.14), transparent 46%),
          radial-gradient(ellipse at 50% 50%, rgba(16, 11, 34, 0.88), rgba(8, 6, 18, 0.96));
        -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
        color: #f6ead0; text-align: center;
        font-family: var(--f-book, 'Palatino Linotype', Georgia, serif);
        opacity: 0; pointer-events: none; transition: opacity 0.24s ease;
        touch-action: manipulation;
      }
      #rotate-guard.on { opacity: 1; pointer-events: auto; }
      #rotate-guard .rg-icon {
        position: relative; width: 84px; height: 84px; margin-bottom: 18px;
        display: grid; place-items: center;
      }
      #rotate-guard .rg-halo {
        position: absolute; inset: 4px; border-radius: 50%;
        border: 1px solid rgba(255, 226, 160, 0.34);
        box-shadow: 0 0 26px rgba(255, 176, 72, 0.24), inset 0 0 18px rgba(255, 176, 72, 0.12);
      }
      #rotate-guard .rg-phone {
        width: 44px; height: 44px; fill: none; stroke: #ffe2a0; stroke-width: 1.7;
        stroke-linecap: round; stroke-linejoin: round;
        animation: rg-tilt 2.4s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        filter: drop-shadow(0 0 8px rgba(255, 200, 110, 0.45));
      }
      @keyframes rg-tilt {
        0%, 18% { transform: rotate(0deg); }
        48%, 74% { transform: rotate(-90deg); }
        100% { transform: rotate(0deg); }
      }
      #rotate-guard h2 {
        margin: 0; font: 400 28px/1.15 var(--f-name, Georgia, serif);
        color: #fff6dc; letter-spacing: 0.03em;
        text-shadow: 0 2px 16px rgba(10, 7, 22, 0.9);
      }
      #rotate-guard p {
        margin: 10px 0 0; max-width: 280px; font-size: 14.5px; line-height: 1.45;
        color: #d8ccb2; letter-spacing: 0.02em;
      }
      #rotate-guard .rg-note {
        margin-top: 12px; min-height: 1.4em; max-width: 290px;
        font-size: 12.5px; font-style: italic; color: #ffe2a0; opacity: 0; transition: opacity 0.2s;
      }
      #rotate-guard .rg-note.on { opacity: 0.92; }
      #rotate-guard .rg-cta {
        margin-top: 22px; padding: 12px 26px; border-radius: 999px;
        border: 1.5px solid rgba(255, 226, 160, 0.78);
        background: linear-gradient(180deg, rgba(255, 220, 140, 0.22), rgba(212, 148, 62, 0.14));
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.55), 0 0 18px rgba(255, 190, 96, 0.2);
        color: #fff6dc; font: 500 13px/1 var(--f-label, sans-serif);
        letter-spacing: 0.2em; text-transform: uppercase; cursor: pointer;
        touch-action: manipulation; -webkit-tap-highlight-color: transparent;
      }
      #rotate-guard .rg-cta:active { transform: scale(0.96); background: rgba(255, 226, 160, 0.3); }
      #rotate-guard .rg-skip {
        margin-top: 16px; padding: 8px 16px; border: 0; background: none;
        color: rgba(216, 204, 178, 0.68); font: italic 13.5px/1.2 var(--f-book, Georgia, serif);
        letter-spacing: 0.04em; text-decoration: underline; text-underline-offset: 4px;
        cursor: pointer; touch-action: manipulation;
      }
    `;
    document.head.appendChild(style);
    root = document.createElement('div');
    root.id = 'rotate-guard';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Rotate to landscape');
    root.innerHTML = `
      <div class="rg-icon" aria-hidden="true">
        <span class="rg-halo"></span>
        <svg class="rg-phone" viewBox="0 0 36 36">
          <rect x="10" y="5" width="16" height="26" rx="3.2" />
          <line x1="15.5" y1="27.2" x2="20.5" y2="27.2" />
          <circle cx="18" cy="15" r="3" />
        </svg>
      </div>
      <h2>Turn for the Eclipse</h2>
      <p>Small Magic plays best sideways — full arena view and twin-thumb spellcasting.</p>
      <button type="button" class="rg-cta">Enter Landscape</button>
      <div class="rg-note"></div>
      <button type="button" class="rg-skip">Continue in portrait</button>
    `;
    noteEl = root.querySelector('.rg-note');
    root.querySelector('.rg-cta').addEventListener('click', (e) => {
      e.stopPropagation();
      tryLock(true);
    });
    root.querySelector('.rg-skip').addEventListener('click', (e) => {
      e.stopPropagation();
      dismissed = true;
      sync();
    });
    document.body.appendChild(root);
  };

  const sync = () => {
    const port = isPortrait();
    document.body.classList.toggle('mobile-portrait', port);
    document.body.classList.toggle('mobile-landscape', !port);
    if (port && !dismissed) {
      build();
      root.classList.add('on');
    } else if (root) {
      root.classList.remove('on');
      if (!port) dismissed = false; // Reset dismissal once user actually rotates sideways
    }
  };

  // On first touch gesture on Android/supported browsers, seamlessly enter fullscreen + lock landscape.
  const onFirstGesture = (e) => {
    if (e.target?.closest?.('.rg-skip')) return;
    tryLock(false);
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible' && (document.fullscreenElement || document.webkitFullscreenElement)) {
      screen?.orientation?.lock?.('landscape')?.catch?.(() => {});
    }
  };

  window.addEventListener('resize', sync);
  window.addEventListener('orientationchange', sync);
  window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
  document.addEventListener('visibilitychange', onVisible);
  sync();

  return {
    tryLock,
    sync,
    dismiss() { dismissed = true; sync(); },
    get portrait() { return isPortrait(); },
    dispose() {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.removeEventListener('pointerdown', onFirstGesture);
      document.removeEventListener('visibilitychange', onVisible);
      root?.remove();
    },
  };
}
