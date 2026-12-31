export type ShowcaseAssetId =
  | 'cygnus_loop'
  | 'ngc1365'
  | 'helix_nebula'
  | 'holmberg_ii'
  | 'm101';

export interface ShowcaseAsset {
  id: ShowcaseAssetId;
  title: string;
  subtitle: string;
  /** Relative path to public/assets so Vite base: './' works locally and on GitHub Pages. */
  src: string;
  /** Catalog search query verified to return matches in the public Level 2 index. */
  catalogQuery: string;
  /** Subtle ambient fallback tint if an image fails to load. */
  ambientTint: string;
  /** Base focal translation in image-side fractions (negative X brings right-side content to center). */
  focalX: number;
  focalY: number;
  /** Independent Lissajous pan frequencies (Hz * 2pi) & amplitudes (fraction of container). */
  panAmpX: number;
  panAmpY: number;
  panPeriodX: number;
  panPeriodY: number;
  panPhaseX: number;
  panPhaseY: number;
  /** Independent breathing zoom amplitude and period (seconds). */
  zoomBreathAmp: number;
  zoomPeriod: number;
  zoomPhase: number;
  /** Extra aesthetic zoom multiplier so smaller targets read dramatically inside panels. */
  zoomBias: number;
}

export interface MontageBeat {
  id: string;
  label: string;
  caption: string;
  /** Normalized panel width weights (auto-normalized to sum to 1.0). */
  weights: [number, number, number, number, number];
  /** Seconds spent transitioning into and gliding gently inside this beat. */
  durationSec: number;
  /** Optional featured asset index (0..4) for readout & search affordance. */
  featuredAssetId?: ShowcaseAssetId;
}

export interface PanelFrameState {
  id: ShowcaseAssetId;
  /** Left seam position in [0, 1]. */
  u0: number;
  /** Right seam position in [0, 1]. */
  u1: number;
  /** Pixel translation of the square image center relative to the panel midpoint. */
  panPxX: number;
  panPxY: number;
  /** Final safe scale factor relative to hero height (guarantees zero visible circular corners). */
  scale: number;
  /** Subtle focus dimming overlay opacity [0, 0.34] (0 = fully lit featured panel). */
  dimOpacity: number;
}

export const SHOWCASE_PANEL_ORDER: ShowcaseAssetId[] = [
  'cygnus_loop',
  'ngc1365',
  'helix_nebula',
  'holmberg_ii',
  'm101',
];

export const SHOWCASE_ASSETS: Record<ShowcaseAssetId, ShowcaseAsset> = {
  cygnus_loop: {
    id: 'cygnus_loop',
    title: 'Cygnus Loop',
    subtitle: 'Supernova Remnant',
    src: './assets/cygnus_loop_f0745df5.png',
    catalogQuery: 'NGC 6960',
    ambientTint: 'rgba(65, 86, 210, 0.38)',
    focalX: -0.06,
    focalY: -0.01,
    panAmpX: 0.022,
    panAmpY: 0.038,
    panPeriodX: 19.3,
    panPeriodY: 13.7,
    panPhaseX: 0.4,
    panPhaseY: 1.2,
    zoomBreathAmp: 0.075,
    zoomPeriod: 17.1,
    zoomPhase: 0.2,
    zoomBias: 1.08,
  },
  ngc1365: {
    id: 'ngc1365',
    title: 'NGC 1365',
    subtitle: 'Barred Spiral Galaxy',
    src: './assets/NGC1365_601c40d5.png',
    catalogQuery: 'NGC 1365',
    ambientTint: 'rgba(98, 126, 224, 0.38)',
    focalX: -0.01,
    focalY: -0.03,
    panAmpX: 0.024,
    panAmpY: 0.034,
    panPeriodX: 16.7,
    panPeriodY: 21.1,
    panPhaseX: 2.1,
    panPhaseY: 0.5,
    zoomBreathAmp: 0.09,
    zoomPeriod: 15.3,
    zoomPhase: 1.7,
    zoomBias: 1.2,
  },
  helix_nebula: {
    id: 'helix_nebula',
    title: 'Helix Nebula (NGC 7293)',
    subtitle: 'Planetary Nebula',
    src: './assets/helix_nebula_f600fb9c.png',
    catalogQuery: 'NGC 7293',
    ambientTint: 'rgba(156, 162, 118, 0.36)',
    focalX: 0.045,
    focalY: 0.0,
    panAmpX: 0.026,
    panAmpY: 0.03,
    panPeriodX: 22.7,
    panPeriodY: 15.9,
    panPhaseX: 1.1,
    panPhaseY: 2.6,
    zoomBreathAmp: 0.085,
    zoomPeriod: 19.7,
    zoomPhase: 3.1,
    zoomBias: 1.14,
  },
  holmberg_ii: {
    id: 'holmberg_ii',
    title: 'Holmberg II',
    subtitle: 'Dwarf Irregular Galaxy',
    src: './assets/holmbergII_acecab60.png',
    catalogQuery: 'Holmberg II',
    ambientTint: 'rgba(72, 168, 176, 0.34)',
    focalX: 0.0,
    focalY: -0.035,
    panAmpX: 0.022,
    panAmpY: 0.036,
    panPeriodX: 18.1,
    panPeriodY: 24.3,
    panPhaseX: 3.4,
    panPhaseY: 1.9,
    zoomBreathAmp: 0.08,
    zoomPeriod: 16.3,
    zoomPhase: 4.2,
    zoomBias: 1.12,
  },
  m101: {
    id: 'm101',
    title: 'M101',
    subtitle: 'Pinwheel Spiral Galaxy',
    src: './assets/M101_23430f2e.png',
    catalogQuery: 'M 101',
    ambientTint: 'rgba(148, 164, 212, 0.36)',
    focalX: -0.025,
    focalY: 0.015,
    panAmpX: 0.024,
    panAmpY: 0.032,
    panPeriodX: 20.9,
    panPeriodY: 14.9,
    panPhaseX: 4.8,
    panPhaseY: 0.9,
    zoomBreathAmp: 0.085,
    zoomPeriod: 18.9,
    zoomPhase: 2.3,
    zoomBias: 1.06,
  },
};

export const SHOWCASE_ASSET_LIST: ShowcaseAsset[] = SHOWCASE_PANEL_ORDER.map(
  (id) => SHOWCASE_ASSETS[id]
);

/**
 * Six seamless montage beats that continuously redistribute panel widths across all 5 UVIT targets.
 */
export const MONTAGE_BEATS: MontageBeat[] = [
  {
    id: 'ensemble',
    label: 'UVIT Deep-Sky Montage',
    caption: 'Cygnus Loop · NGC 1365 · Helix Nebula · Holmberg II · M101',
    weights: [0.19, 0.17, 0.27, 0.16, 0.21],
    durationSec: 6.8,
  },
  {
    id: 'focus-cygnus',
    label: 'Cygnus Loop',
    caption: 'Supernova Remnant · UVIT False-Color Composite',
    weights: [0.43, 0.14, 0.15, 0.13, 0.15],
    durationSec: 6.4,
    featuredAssetId: 'cygnus_loop',
  },
  {
    id: 'focus-ngc1365',
    label: 'NGC 1365',
    caption: 'Barred Spiral Galaxy · UVIT False-Color Composite',
    weights: [0.14, 0.44, 0.15, 0.13, 0.14],
    durationSec: 6.4,
    featuredAssetId: 'ngc1365',
  },
  {
    id: 'focus-helix',
    label: 'Helix Nebula (NGC 7293)',
    caption: 'Planetary Nebula · UVIT False-Color Composite',
    weights: [0.13, 0.13, 0.46, 0.14, 0.14],
    durationSec: 6.4,
    featuredAssetId: 'helix_nebula',
  },
  {
    id: 'focus-holmberg',
    label: 'Holmberg II',
    caption: 'Dwarf Irregular Galaxy · UVIT False-Color Composite',
    weights: [0.13, 0.13, 0.15, 0.44, 0.15],
    durationSec: 6.4,
    featuredAssetId: 'holmberg_ii',
  },
  {
    id: 'focus-m101',
    label: 'M101',
    caption: 'Pinwheel Spiral Galaxy · UVIT False-Color Composite',
    weights: [0.13, 0.13, 0.15, 0.14, 0.45],
    durationSec: 6.4,
    featuredAssetId: 'm101',
  },
];

export const TOTAL_CYCLE_SEC = MONTAGE_BEATS.reduce((sum, b) => sum + b.durationSec, 0);

/** Quintic smootherstep for zero-jerk acceleration/deceleration across transitions. */
export function smootherstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

export function normalizeWeights(weights: readonly number[]): [number, number, number, number, number] {
  let sum = 0;
  for (const w of weights) sum += Math.max(0.01, w);
  return [
    Math.max(0.01, weights[0]) / sum,
    Math.max(0.01, weights[1]) / sum,
    Math.max(0.01, weights[2]) / sum,
    Math.max(0.01, weights[3]) / sum,
    Math.max(0.01, weights[4]) / sum,
  ];
}

/**
 * Given elapsed continuous montage time, computes the active beat index and smoothly interpolated
 * normalized width weights (including subtle organic harmonic breathing on every seam).
 */
export function sampleBeatWeights(
  timeSec: number,
  weightsOut?: [number, number, number, number, number],
  manualBeatWeights?: readonly number[] | null
): { weights: [number, number, number, number, number]; beatIndex: number } {
  const tMod = ((timeSec % TOTAL_CYCLE_SEC) + TOTAL_CYCLE_SEC) % TOTAL_CYCLE_SEC;
  let acc = 0;
  let beatIndex = 0;
  let localT = 0;
  for (let i = 0; i < MONTAGE_BEATS.length; i++) {
    const dur = MONTAGE_BEATS[i].durationSec;
    if (tMod < acc + dur) {
      beatIndex = i;
      localT = (tMod - acc) / dur;
      break;
    }
    acc += dur;
  }

  let raw: [number, number, number, number, number];
  if (manualBeatWeights) {
    raw = [
      manualBeatWeights[0],
      manualBeatWeights[1],
      manualBeatWeights[2],
      manualBeatWeights[3],
      manualBeatWeights[4],
    ];
  } else {
    const fromBeat = MONTAGE_BEATS[beatIndex];
    const toBeat = MONTAGE_BEATS[wrapIndex(beatIndex + 1, MONTAGE_BEATS.length)];
    // Continuous cosine-blended glide with no hard stops or sudden acceleration
    const glideProgress = 0.5 - 0.5 * Math.cos(Math.PI * localT);
    raw = [
      fromBeat.weights[0] + (toBeat.weights[0] - fromBeat.weights[0]) * glideProgress,
      fromBeat.weights[1] + (toBeat.weights[1] - fromBeat.weights[1]) * glideProgress,
      fromBeat.weights[2] + (toBeat.weights[2] - fromBeat.weights[2]) * glideProgress,
      fromBeat.weights[3] + (toBeat.weights[3] - fromBeat.weights[3]) * glideProgress,
      fromBeat.weights[4] + (toBeat.weights[4] - fromBeat.weights[4]) * glideProgress,
    ];
  }

  // Layer slow, low-amplitude asynchronous breathing so seams never look mechanically frozen
  const tau = Math.PI * 2;
  const breathed: [number, number, number, number, number] = [
    raw[0] + Math.sin(timeSec * (tau / 11.3) + 0.3) * 0.014,
    raw[1] + Math.sin(timeSec * (tau / 13.9) + 1.8) * 0.014,
    raw[2] + Math.sin(timeSec * (tau / 15.7) + 3.1) * 0.016,
    raw[3] + Math.sin(timeSec * (tau / 12.1) + 4.4) * 0.014,
    raw[4] + Math.sin(timeSec * (tau / 14.3) + 5.2) * 0.014,
  ];

  const norm = normalizeWeights(breathed);
  if (weightsOut) {
    weightsOut[0] = norm[0];
    weightsOut[1] = norm[1];
    weightsOut[2] = norm[2];
    weightsOut[3] = norm[3];
    weightsOut[4] = norm[4];
    return { weights: weightsOut, beatIndex };
  }
  return { weights: norm, beatIndex };
}

/**
 * Exact minimum scale required so the circular UVIT disk inscribed in a square PNG completely covers
 * a rectangular panel of width `panelW`, height `panelH` even when translated by `(panPxX, panPxY)`.
 */
export function computeCornerSafeScale(
  panelW: number,
  panelH: number,
  panPxX: number,
  panPxY: number
): number {
  const safeH = Math.max(1, panelH);
  const dx = Math.max(0, panelW) * 0.5 + Math.abs(panPxX);
  const dy = safeH * 0.5 + Math.abs(panPxY);
  const farthestCorner = Math.hypot(dx, dy);
  // Inscribed circular disk radius is ~0.495 * side; 0.486 leaves a subtle anti-aliasing safety buffer.
  return farthestCorner / (0.486 * safeH);
}

/**
 * Computes all 5 panel frame states at continuous time `timeSec` for a container of size `(width, height)`.
 */
export function computeMontageFrames(
  timeSec: number,
  weights: readonly number[],
  width: number,
  height: number,
  focusId: ShowcaseAssetId | null
): PanelFrameState[] {
  const tau = Math.PI * 2;
  const maxW = Math.max(...weights);
  const minW = Math.min(...weights);
  const spread = Math.max(0.01, maxW - minW);

  let cursor = 0;
  const frames: PanelFrameState[] = [];

  for (let i = 0; i < SHOWCASE_PANEL_ORDER.length; i++) {
    const id = SHOWCASE_PANEL_ORDER[i];
    const asset = SHOWCASE_ASSETS[id];
    const wFrac = weights[i];
    const u0 = cursor;
    const u1 = i === SHOWCASE_PANEL_ORDER.length - 1 ? 1 : cursor + wFrac;
    cursor = u1;

    const panelW = (u1 - u0) * width;

    // Independent continuous Lissajous pan per panel
    const panNormX =
      asset.focalX + Math.sin(timeSec * (tau / asset.panPeriodX) + asset.panPhaseX) * asset.panAmpX;
    const panNormY =
      asset.focalY + Math.cos(timeSec * (tau / asset.panPeriodY) + asset.panPhaseY) * asset.panAmpY;

    const panPxX = panNormX * height;
    const panPxY = panNormY * height;

    // Aesthetic independent breathing zoom, guaranteed >= corner-safe minimum at every pixel width
    const breath =
      Math.sin(timeSec * (tau / asset.zoomPeriod) + asset.zoomPhase) * asset.zoomBreathAmp;
    const minSafe = computeCornerSafeScale(panelW, height, panPxX, panPxY);
    const preferred = Math.max(asset.zoomBias + breath, minSafe * (1.03 + Math.max(0, breath * 0.55)));
    const scale = Math.max(minSafe * 1.01, preferred);

    // Subtle cinematic dimming on narrower peripheral panels (zero CSS filter!)
    let dimOpacity = 0;
    if (focusId) {
      dimOpacity = id === focusId ? 0 : 0.30;
    } else if (maxW > 0.30) {
      const prominence = (wFrac - minW) / spread;
      dimOpacity = Math.max(0, (1 - prominence) * 0.24);
    }

    frames.push({
      id,
      u0,
      u1,
      panPxX,
      panPxY,
      scale,
      dimOpacity,
    });
  }

  return frames;
}

/** Convenience wrapper for tests or static first-paint computation at a given beat. */
export function getBeatWeightsByAsset(
  beatIndex: number,
  assetId: ShowcaseAssetId
): number {
  const idx = SHOWCASE_PANEL_ORDER.indexOf(assetId);
  if (idx < 0) return 0;
  return MONTAGE_BEATS[wrapIndex(beatIndex, MONTAGE_BEATS.length)].weights[idx];
}

export function getBeatIndexForAsset(assetId: ShowcaseAssetId): number {
  return MONTAGE_BEATS.findIndex((b) => b.featuredAssetId === assetId);
}
