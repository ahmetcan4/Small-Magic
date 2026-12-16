// How much of the meadow a machine is given.
//
// The meadow is seven million triangles a frame before a spell is cast: half a million leaves, each drawn again for
// the shadows, three quarters of a million blades of grass, and a picture half as big again as the screen's own
// points. A strong graphics card does not notice. One built into a laptop's processor takes sixty milliseconds a
// frame over it. So there are three measures of it: `high` is all of it, as it has always been; `medium` and `low`
// have a smaller picture, fewer leaves (each a little bigger, so a crown is as full), shadows that are coarser and
// made less often, and less grass (each blade a little wider).
//
// Which it is: what Settings says (Quality: low, medium, high); or, with Settings left at `auto`, what the game
// finds for itself: it begins with all of it, and in its first seconds steps down a measure each time its frames are
// long, and what it came to is kept for the next visit (main.js). The address can say too, for looking into it:
// ?q=low, ?q=medium, ?q=high; and ?qv=name:value,name:value sets single things over that (?qv=leaves:0.5,shadow:2048).
const SETS = {
  // ratio: the most points of picture to a point of screen; scale: of that, how much is drawn (the rest is stretched);
  // samples: how many times each point of the picture is sampled, for smooth edges (the leaves' edges are made of it);
  // leaves: how many of the leaves; leafSize: how much bigger each is; leafShadow: whether they cast shadows;
  // shadow: the shadow map, points across; shadowEvery: it is made every so many frames;
  // grass: how many of the blades and flowers; grassWide: how much wider each blade.
  // maxPixels: pixel-count cap (0 = uncapped) so 1440p/4K monitors on low/medium GPUs do not choke on raw pixel count.
  // postFast: 1 uses mobile/fast post-process tap counts (8-tap sun shafts, 3-tap mip bloom) for ~2.5x lower fragment bandwidth.
  // fxScale: particle spawn/budget scale (0.4..1.0) so mobile GPUs stay locked at 60–120 Hz during massive ultimates.
  high: { ratio: 1.5, scale: 1, samples: 4, leaves: 1, leafSize: 1, leafShadow: 1, shadow: 4096, shadowEvery: 1, grass: 1, grassWide: 1, maxPixels: 0, postFast: 0, fxScale: 1 },
  medium: { ratio: 1.25, scale: 1, samples: 4, leaves: 0.45, leafSize: 1.3, leafShadow: 1, shadow: 2048, shadowEvery: 2, grass: 0.5, grassWide: 1.35, maxPixels: 2300000, postFast: 0, fxScale: 0.9 },
  low: { ratio: 1, scale: 0.85, samples: 2, leaves: 0.3, leafSize: 1.5, leafShadow: 1, shadow: 1024, shadowEvery: 3, grass: 0.3, grassWide: 1.6, maxPixels: 1050000, postFast: 1, fxScale: 0.72 },
};

// Mobile-tuned presets (phones & tablets): hard DPR capping, tile-GPU-friendly MSAA (0–2x), tighter shadow
// & foliage budgets with wider blades/leaves so the meadow looks just as lush at 60–120 Hz without thermal throttling.
const MOBILE_SETS = {
  high: { ratio: 1.5, scale: 1, samples: 0, leaves: 0.48, leafSize: 1.32, leafShadow: 1, shadow: 1024, shadowEvery: 2, grass: 0.42, grassWide: 1.45, maxPixels: 1150000, postFast: 1, fxScale: 0.85 },
  medium: { ratio: 1.25, scale: 0.94, samples: 0, leaves: 0.34, leafSize: 1.48, leafShadow: 0, shadow: 1024, shadowEvery: 3, grass: 0.30, grassWide: 1.65, maxPixels: 1020000, postFast: 1, fxScale: 0.65 },
  low: { ratio: 1, scale: 0.82, samples: 0, leaves: 0.22, leafSize: 1.65, leafShadow: 0, shadow: 512, shadowEvery: 4, grass: 0.20, grassWide: 1.85, maxPixels: 720000, postFast: 1, fxScale: 0.48 },
};

/** The measures, from most to least. */
export const GRADES = ['high', 'medium', 'low'];
/** What a measure is made of. When `mobile` is true, uses tile-GPU-friendly mobile budgets for that tier. */
export const gradeNamed = (name, mobile = false) => {
  const table = mobile ? MOBILE_SETS : SETS;
  return { name, mobile: Boolean(mobile), ...(table[name] ?? table.high) };
};

/** Default starting grade for a hardware tier before auto-benchmarking refines it. */
export function initialGradeForTier(tier) {
  if (tier === 'mobile-low') return 'low';
  if (tier === 'mobile-mid') return 'medium';
  return 'high';
}

/**
 * The measure to begin with. `q`: the address's parameters, which win; `wanted`: what Settings says (auto, or a
 * measure); `found`: what the game came to for itself on an earlier visit; `tier`: 'desktop' or 'mobile-*'.
 * `auto`: whether the game is to go on finding it for itself.
 */
export function qualityOf(q, wanted = 'auto', found = null, tier = 'desktop') {
  const mobile = typeof tier === 'string' && tier.startsWith('mobile');
  const asked = SETS[q.get('q')] ? q.get('q') : null;
  const fallback = initialGradeForTier(tier);
  const name = asked ?? (SETS[wanted] ? wanted : SETS[found] ? found : fallback);
  const set = { ...gradeNamed(name, mobile), auto: !asked && !q.has('qv') && !SETS[wanted], fixed: Boolean(asked) || q.has('qv') };
  for (const pair of (q.get('qv') ?? '').split(',')) {
    const [k, v] = pair.split(':');
    if (k in SETS.high && v !== undefined && Number.isFinite(Number(v))) { set[k] = Number(v); set.name = `${name}*`; }
  }
  return set;
}
