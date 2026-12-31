import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Pause, Play, Search } from 'lucide-react';
import {
  MONTAGE_BEATS,
  SHOWCASE_ASSETS,
  SHOWCASE_PANEL_ORDER,
  TOTAL_CYCLE_SEC,
  computeMontageFrames,
  getBeatIndexForAsset,
  normalizeWeights,
  sampleBeatWeights,
  wrapIndex,
  type ShowcaseAssetId,
} from '../lib/showcase';

interface UvitShowcaseProps {
  metadataDate: string | null;
  onExploreCatalog: () => void;
  onSearchTarget: (catalogQuery: string) => void;
}

const TEXTURE_MAX_DIM = 1280;

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getBeatStartTime(beatIndex: number): number {
  let acc = 0;
  for (let i = 0; i < beatIndex; i++) {
    acc += MONTAGE_BEATS[i].durationSec;
  }
  return acc;
}

function drawPreScaledTexture(img: HTMLImageElement): HTMLCanvasElement | HTMLImageElement {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  if (natW <= 0 || natH <= 0) return img;
  if (natW <= TEXTURE_MAX_DIM && natH <= TEXTURE_MAX_DIM) return img;

  const scale = TEXTURE_MAX_DIM / Math.max(natW, natH);
  const targetW = Math.round(natW * scale);
  const targetH = Math.round(natH * scale);
  const off = document.createElement('canvas');
  off.width = targetW;
  off.height = targetH;
  const octx = off.getContext('2d');
  if (!octx) return img;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(img, 0, 0, targetW, targetH);
  return off;
}

export const UvitShowcase: React.FC<UvitShowcaseProps> = ({
  metadataDate,
  onExploreCatalog,
  onSearchTarget,
}) => {
  const [activeBeatIdx, setActiveBeatIdx] = useState(0);
  const [hoveredAssetId, setHoveredAssetId] = useState<ShowcaseAssetId | null>(null);
  const [paused, setPaused] = useState<boolean>(() => getPrefersReducedMotion());

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const progressRefs = useRef<Array<HTMLSpanElement | null>>([]);

  // Cached GPU-friendly textures keyed by panel index (0..4)
  const texturesRef = useRef<Array<CanvasImageSource | null>>([null, null, null, null, null]);

  // Single persistent rAF state — never restarted on hover or beat change
  const sizeRef = useRef<{ w: number; h: number; dpr: number }>({ w: 1440, h: 460, dpr: 1 });
  const timeSecRef = useRef<number>(0);
  const lastFrameMsRef = useRef<number | null>(null);
  const pausedRef = useRef<boolean>(paused);
  const hoveredIdRef = useRef<ShowcaseAssetId | null>(null);
  const beatIdxRef = useRef<number>(0);
  const displayedWeightsRef = useRef<[number, number, number, number, number]>([
    ...MONTAGE_BEATS[0].weights,
  ]);
  const targetScratchRef = useRef<[number, number, number, number, number]>([
    ...MONTAGE_BEATS[0].weights,
  ]);
  const lastSeamsRef = useRef<Array<{ id: ShowcaseAssetId; u0: number; u1: number }>>([]);
  const settlingRef = useRef<boolean>(false);
  const dirtyRef = useRef<boolean>(true);
  const dimLevelsRef = useRef<[number, number, number, number, number]>([0, 0, 0, 0, 0]);

  useEffect(() => {
    pausedRef.current = paused;
    dirtyRef.current = true;
  }, [paused]);

  useEffect(() => {
    hoveredIdRef.current = hoveredAssetId;
    dirtyRef.current = true;
  }, [hoveredAssetId]);

  const drawFrame = useCallback(
    (timeSec: number, weights: readonly number[], focusId: ShowcaseAssetId | null, dt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (!ctxRef.current) {
        ctxRef.current = canvas.getContext('2d');
      }
      const ctx = ctxRef.current;
      if (!ctx) return;

      const { w, h, dpr } = sizeRef.current;
      if (w <= 0 || h <= 0) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#03060B';
      ctx.fillRect(0, 0, w, h);

      const frames = computeMontageFrames(timeSec, weights, w, h, focusId);
      const seams: Array<{ id: ShowcaseAssetId; u0: number; u1: number }> = [];
      const dimDamp = 1 - Math.exp(-Math.max(0.016, dt) * 4.5);

      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        seams.push({ id: f.id, u0: f.u0, u1: f.u1 });

        const x0 = f.u0 * w;
        const x1 = f.u1 * w;
        // Slight subpixel overlap on internal edges eliminates dark cracks without drawing outlines
        const clipW = i < frames.length - 1 ? x1 - x0 + 0.9 : x1 - x0;
        const tex = texturesRef.current[i];

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, 0, clipW, h);
        ctx.clip();

        if (tex) {
          const side = h * f.scale;
          const drawX = (x0 + x1) * 0.5 + f.panPxX - side * 0.5;
          const drawY = h * 0.5 + f.panPxY - side * 0.5;
          ctx.drawImage(tex, drawX, drawY, side, side);
        } else {
          const asset = SHOWCASE_ASSETS[f.id];
          const grad = ctx.createRadialGradient(
            (x0 + x1) * 0.5,
            h * 0.5,
            10,
            (x0 + x1) * 0.5,
            h * 0.5,
            Math.max(clipW, h) * 0.7
          );
          grad.addColorStop(0, asset.ambientTint);
          grad.addColorStop(1, '#03060B');
          ctx.fillStyle = grad;
          ctx.fillRect(x0, 0, clipW, h);
        }

        // Smoothly damped subtle darkening on peripheral panels (no border outlines)
        dimLevelsRef.current[i] += (f.dimOpacity - dimLevelsRef.current[i]) * dimDamp;
        const dim = dimLevelsRef.current[i];
        if (dim > 0.004) {
          ctx.fillStyle = `rgba(3, 6, 11, ${dim.toFixed(3)})`;
          ctx.fillRect(x0, 0, clipW, h);
        }

        ctx.restore();
      }

      lastSeamsRef.current = seams;

      // Update active beat progress fill straight on DOM nodes
      const tMod = ((timeSec % TOTAL_CYCLE_SEC) + TOTAL_CYCLE_SEC) % TOTAL_CYCLE_SEC;
      let acc = 0;
      for (let i = 0; i < MONTAGE_BEATS.length; i++) {
        const dur = MONTAGE_BEATS[i].durationSec;
        const bar = progressRefs.current[i];
        if (bar) {
          let prog = 0;
          if (tMod >= acc + dur) prog = 1;
          else if (tMod > acc) prog = (tMod - acc) / dur;
          bar.style.transform = `scaleX(${prog.toFixed(4)}) translateZ(0)`;
        }
        acc += dur;
      }
    },
    []
  );

  // Preload and pre-scale the 5 UVIT PNGs safely once decoded
  useEffect(() => {
    let cancelled = false;
    SHOWCASE_PANEL_ORDER.forEach((assetId, idx) => {
      const asset = SHOWCASE_ASSETS[assetId];
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        if (cancelled) return;
        // Show immediately using the decoded image element
        texturesRef.current[idx] = img;
        dirtyRef.current = true;
        // Upgrade silently to a pre-scaled GPU-friendly texture to eliminate downscale shimmer
        const finalize = () => {
          if (cancelled) return;
          const maxDim = Math.max(img.naturalWidth, img.naturalHeight);
          if (typeof createImageBitmap === 'function' && maxDim > TEXTURE_MAX_DIM) {
            const scale = TEXTURE_MAX_DIM / maxDim;
            const rw = Math.round(img.naturalWidth * scale);
            const rh = Math.round(img.naturalHeight * scale);
            createImageBitmap(img, { resizeWidth: rw, resizeHeight: rh, resizeQuality: 'high' })
              .then((bmp) => {
                if (cancelled) {
                  bmp.close();
                  return;
                }
                texturesRef.current[idx] = bmp;
                dirtyRef.current = true;
              })
              .catch(() => {
                texturesRef.current[idx] = drawPreScaledTexture(img);
                dirtyRef.current = true;
              });
          } else {
            texturesRef.current[idx] = drawPreScaledTexture(img);
            dirtyRef.current = true;
          }
        };
        if (typeof img.decode === 'function') {
          img.decode().then(finalize).catch(finalize);
        } else {
          finalize();
        }
      };
      img.onerror = () => {
        if (cancelled) return;
        dirtyRef.current = true;
      };
      img.src = asset.src;
    });
    return () => {
      cancelled = true;
      texturesRef.current.forEach((tex) => {
        if (typeof ImageBitmap !== 'undefined' && tex instanceof ImageBitmap) {
          tex.close();
        }
      });
    };
  }, []);

  // Track OS reduced-motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setPaused(true);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Size canvas cleanly with DPR cap so Retina displays stay sharp and fast
  useEffect(() => {
    const el = stageRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const resize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = rect.width;
      const h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      sizeRef.current = { w, h, dpr };
      dirtyRef.current = true;
      drawFrame(timeSecRef.current, displayedWeightsRef.current, hoveredIdRef.current, 0.016);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawFrame]);

  // Single persistent 60fps requestAnimationFrame loop — never torn down by hover or beat updates
  useEffect(() => {
    let rafId = 0;

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);

      if (lastFrameMsRef.current === null) {
        lastFrameMsRef.current = nowMs;
      }
      // Cap delta for background tab recovery while preserving smooth real-time cadence
      const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMsRef.current) / 1000));
      lastFrameMsRef.current = nowMs;

      const isPaused = pausedRef.current;
      const hoverId = hoveredIdRef.current;
      const needsWork = !isPaused || settlingRef.current || hoverId !== null || dirtyRef.current;
      if (!needsWork) return;

      dirtyRef.current = false;
      if (!isPaused) {
        timeSecRef.current = (timeSecRef.current + dt) % TOTAL_CYCLE_SEC;
      }

      let targetWeights: [number, number, number, number, number];
      let nextBeatIdx = beatIdxRef.current;

      if (hoverId) {
        const hoverBeatIdx = getBeatIndexForAsset(hoverId);
        const base =
          hoverBeatIdx >= 0 ? MONTAGE_BEATS[hoverBeatIdx].weights : MONTAGE_BEATS[0].weights;
        targetWeights = sampleBeatWeights(
          timeSecRef.current,
          targetScratchRef.current,
          base
        ).weights;
      } else {
        const sampled = sampleBeatWeights(timeSecRef.current, targetScratchRef.current);
        targetWeights = sampled.weights;
        nextBeatIdx = sampled.beatIndex;
      }

      // Smooth frame-rate-independent exponential damping across variable widths
      const damp = 1 - Math.exp(-Math.max(0.008, dt) * (hoverId ? 4.2 : 3.2));
      const cur = displayedWeightsRef.current;
      let maxDiff = 0;
      for (let i = 0; i < 5; i++) {
        const diff = targetWeights[i] - cur[i];
        cur[i] += diff * damp;
        const absDiff = Math.abs(diff);
        if (absDiff > maxDiff) maxDiff = absDiff;
      }
      const norm = normalizeWeights(cur);
      for (let i = 0; i < 5; i++) cur[i] = norm[i];

      if (isPaused && hoverId === null && maxDiff < 0.0004) {
        settlingRef.current = false;
      }

      if (!hoverId && nextBeatIdx !== beatIdxRef.current) {
        beatIdxRef.current = nextBeatIdx;
        setActiveBeatIdx(nextBeatIdx);
      }

      drawFrame(timeSecRef.current, cur, hoverId, dt);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [drawFrame]);

  const jumpToBeat = useCallback((nextRaw: number) => {
    const targetIdx = wrapIndex(nextRaw, MONTAGE_BEATS.length);
    timeSecRef.current = getBeatStartTime(targetIdx);
    beatIdxRef.current = targetIdx;
    setActiveBeatIdx(targetIdx);
    settlingRef.current = true;
    dirtyRef.current = true;
  }, []);

  const handleTogglePause = () => {
    setPaused((p) => {
      const next = !p;
      if (!next) {
        lastFrameMsRef.current = null;
        settlingRef.current = false;
      }
      dirtyRef.current = true;
      return next;
    });
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const u = (e.clientX - rect.left) / rect.width;
    const hit = lastSeamsRef.current.find((s) => u >= s.u0 && u <= s.u1);
    if (hit && hit.id !== hoveredIdRef.current) {
      settlingRef.current = true;
      setHoveredAssetId(hit.id);
    }
  };

  const handleStagePointerLeave = () => {
    if (hoveredIdRef.current !== null) {
      settlingRef.current = true;
      setHoveredAssetId(null);
    }
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const u = (e.clientX - rect.left) / rect.width;
    const hit = lastSeamsRef.current.find((s) => u >= s.u0 && u <= s.u1);
    if (hit) {
      const idx = getBeatIndexForAsset(hit.id);
      if (idx >= 0) jumpToBeat(idx);
    }
  };

  const currentBeat = MONTAGE_BEATS[activeBeatIdx];
  const readoutAssetId = hoveredAssetId ?? currentBeat.featuredAssetId ?? null;
  const readoutAsset = readoutAssetId ? SHOWCASE_ASSETS[readoutAssetId] : null;
  const readoutTitle = readoutAsset ? readoutAsset.title : currentBeat.label;
  const readoutSubtitle = readoutAsset ? readoutAsset.subtitle : currentBeat.caption;
  const activeQuery = readoutAsset?.catalogQuery ?? null;

  return (
    <section
      aria-label="UVIT Astronomical Montage"
      data-testid="uvit-showcase"
      data-beat-index={activeBeatIdx}
      data-paused={paused ? 'true' : 'false'}
      data-hovered-asset={hoveredAssetId ?? ''}
      className="relative w-full overflow-hidden bg-[#03060B] border-b border-[#1D3242]"
    >
      <div
        ref={stageRef}
        onPointerMove={handleStagePointerMove}
        onPointerLeave={handleStagePointerLeave}
        onClick={handleStageClick}
        className="relative h-[430px] sm:h-[420px] lg:h-[460px] w-full overflow-hidden bg-[#03060B] cursor-pointer"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full"
        />

        {/* Accessible target list for screen readers */}
        <ul className="sr-only">
          {SHOWCASE_PANEL_ORDER.map((id) => (
            <li key={id}>
              {SHOWCASE_ASSETS[id].title} — {SHOWCASE_ASSETS[id].subtitle}
            </li>
          ))}
        </ul>

        {/* Measured radial + edge contrast scrim so hero typography stays legible over shifting panels */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            background:
              'radial-gradient(ellipse 56% 62% at 50% 46%, rgba(3, 6, 11, 0.50) 0%, rgba(3, 6, 11, 0.22) 58%, rgba(3, 6, 11, 0.06) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 sm:h-28 bg-gradient-to-t from-[#03060B]/92 via-[#03060B]/52 to-transparent"
        />

        {/* Center Hero Overlay */}
        <div className="pointer-events-none absolute inset-0 z-30 mx-auto flex max-w-[1440px] flex-col items-center justify-center px-4 text-center sm:px-6 pb-24 sm:pb-12">
          <div className="pointer-events-auto flex flex-col items-center space-y-3 max-w-3xl">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-white [text-wrap:balance] drop-shadow-[0_2px_16px_rgba(0,0,0,0.88)]">
              UVIT Data Discovery Portal
            </h1>
            <div className="inline-block bg-[#00617E] px-3.5 py-1 font-display text-base sm:text-lg font-semibold tracking-wider text-white shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              AstroSat · UVIT Level 2 (DR v7)
            </div>
            <div aria-hidden="true" className="h-px w-16 bg-white/50" />
            <p className="max-w-2xl text-sm sm:text-[15px] leading-relaxed text-[#EEF5F9] drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)]">
              Resolve astronomical target names via SIMBAD/NED, search J2000 sky coordinates, filter by passband, and link directly to Level 2 products hosted at ISSDC.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="inline-flex items-center gap-2 bg-[#A75000] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-[0_2px_12px_rgba(0,0,0,0.45)] transition-colors hover:bg-[#8C4300] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap"
              >
                <span>Explore Observations</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Control & Object Readout Bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30">
          <div className="pointer-events-auto mx-auto flex max-w-[1440px] flex-col sm:flex-row sm:items-end justify-between gap-2.5 px-4 py-3 sm:px-6">
            {/* STScI-style bottom-left playback & beat controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={paused ? 'Play UVIT montage' : 'Pause UVIT montage'}
                aria-pressed={paused}
                className="inline-flex items-center gap-1.5 border border-white/45 bg-[#05090E]/75 px-3 py-1.5 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-white/15 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap"
              >
                {paused ? (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Play Montage</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause Montage</span>
                  </>
                )}
              </button>

              <div className="flex items-center border border-white/30 bg-[#05090E]/70">
                <button
                  type="button"
                  onClick={() => jumpToBeat(activeBeatIdx - 1)}
                  aria-label="Previous montage focus"
                  className="p-1.5 text-white/90 transition-colors hover:bg-white/15 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpToBeat(activeBeatIdx + 1)}
                  aria-label="Next montage focus"
                  className="border-l border-white/20 p-1.5 text-white/90 transition-colors hover:bg-white/15 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Continuous cycle progress bars */}
              <div
                role="group"
                aria-label="Montage focus states"
                className="flex items-center gap-1.5 pl-1"
              >
                {MONTAGE_BEATS.map((beat, idx) => {
                  const active = idx === activeBeatIdx;
                  return (
                    <button
                      key={beat.id}
                      type="button"
                      onClick={() => jumpToBeat(idx)}
                      aria-label={`Focus beat ${idx + 1}: ${beat.label}`}
                      aria-current={active ? 'true' : undefined}
                      className="group py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <span className="relative block h-[3px] w-5 sm:w-7 overflow-hidden bg-white/30 transition-colors group-hover:bg-white/55">
                        <span
                          ref={(el) => {
                            progressRefs.current[idx] = el;
                          }}
                          style={{
                            transformOrigin: 'left center',
                            transform: 'scaleX(0) translateZ(0)',
                          }}
                          className={`block h-full w-full ${active ? 'bg-white' : 'bg-white/75'}`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom-right active target / montage readout */}
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-3 gap-y-1 text-right">
              <div className="min-w-0 text-left sm:text-right">
                <div className="text-xs font-semibold tracking-wide text-white leading-tight truncate">
                  {readoutTitle}
                  {metadataDate ? (
                    <span className="hidden md:inline font-mono font-normal text-white/60">
                      {' '}
                      · Index {metadataDate}
                    </span>
                  ) : null}
                </div>
                <div className="text-[11px] text-[#B8CBD8] leading-tight truncate max-w-[300px] sm:max-w-[380px]">
                  {readoutSubtitle}
                </div>
              </div>
              {activeQuery && (
                <button
                  type="button"
                  onClick={() => onSearchTarget(activeQuery)}
                  className="inline-flex items-center gap-1 border border-white/40 bg-[#05090E]/75 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#00617E] hover:border-[#00617E] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0"
                >
                  <Search className="h-3 w-3" aria-hidden="true" />
                  <span>Search {activeQuery}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
