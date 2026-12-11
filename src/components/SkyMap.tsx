import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ConeSearch,
  UvitObservation,
  equatorialToGalactic,
  formatDecDms,
  formatDuration,
  formatRaHms,
  galacticToEquatorial,
  getExposureSeconds,
  getPointRadiusPx,
  projectAitoff,
  projectGalacticAitoff,
  unprojectAitoff,
  unprojectGalacticAitoff,
} from '../lib/uvit';

interface SkyMapProps {
  allObservations: UvitObservation[];
  filteredIds: Set<string>;
  selectedObsId: string | null;
  queuedObsIds: Set<string>;
  cone: ConeSearch | null;
  onSelectObservation: (obs: UvitObservation) => void;
  onConeCenterFromSky: (ra: number, dec: number) => void;
}

type CoordFrame = 'galactic' | 'equatorial';

interface ProjectedPoint {
  obs: UvitObservation;
  nx: number;
  ny: number;
  l: number;
  b: number;
  fuvExp: number;
  nuvExp: number;
  hasNuv: boolean;
  radiusPx: number;
}

const DARK_INDIGO = '#1D1330';
const FUV_NUV_ORANGE = '#FFA72B';
const FUV_ONLY_CYAN = '#E1F7FA';
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function destinationPointSpherical(
  raDeg: number,
  decDeg: number,
  bearingRad: number,
  distDeg: number
): { ra: number; dec: number } {
  const lat1 = decDeg * DEG2RAD;
  const lon1 = raDeg * DEG2RAD;
  const d = distDeg * DEG2RAD;

  const sinLat2 =
    Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(bearingRad);
  const lat2 = Math.asin(Math.min(1, Math.max(-1, sinLat2)));
  const y = Math.sin(bearingRad) * Math.sin(d) * Math.cos(lat1);
  const x = Math.cos(d) - Math.sin(lat1) * Math.sin(lat2);
  const lon2 = lon1 + Math.atan2(y, x);

  return {
    ra: ((lon2 * RAD2DEG) % 360 + 360) % 360,
    dec: lat2 * RAD2DEG,
  };
}

function getCanvasLayout(width: number, height: number) {
  const padLeft = 60;
  const padRight = 32;
  const padTop = 22;
  const padBottom = 38;
  const drawW = Math.max(120, width - padLeft - padRight);
  const drawH = Math.max(80, height - padTop - padBottom);
  const aspectW = Math.min(drawW, drawH * 2);
  const aspectH = aspectW / 2;
  const cx = padLeft + drawW / 2;
  const cy = padTop + drawH / 2;
  return {
    cx,
    cy,
    rx: aspectW / 2,
    ry: aspectH / 2,
    aspectW,
    aspectH,
  };
}

export const SkyMap: React.FC<SkyMapProps> = ({
  allObservations,
  filteredIds,
  selectedObsId,
  queuedObsIds,
  cone,
  onSelectObservation,
  onConeCenterFromSky,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [frame, setFrame] = useState<CoordFrame>('galactic');
  const [hoverCoord, setHoverCoord] = useState<{
    ra: number;
    dec: number;
    l: number;
    b: number;
  } | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{
    pt: ProjectedPoint;
    px: number;
    py: number;
  } | null>(null);
  const [clickMode, setClickMode] = useState<'inspect' | 'cone'>('inspect');
  const [canvasSize, setCanvasSize] = useState({ width: 920, height: 390 });

  const projected = useMemo<ProjectedPoint[]>(() => {
    return allObservations.map((obs) => {
      const fuvExp = getExposureSeconds(obs, 'fuv');
      const nuvExp = getExposureSeconds(obs, 'nuv');
      const gal = equatorialToGalactic(obs.ra, obs.dec);
      const p =
        frame === 'galactic'
          ? projectGalacticAitoff(gal.l, gal.b)
          : projectAitoff(obs.ra, obs.dec);
      return {
        obs,
        nx: p.x,
        ny: p.y,
        l: gal.l,
        b: gal.b,
        fuvExp,
        nuvExp,
        hasNuv: nuvExp > 0,
        radiusPx: getPointRadiusPx(fuvExp, nuvExp),
      };
    });
  }, [allObservations, frame]);

  const filteredStats = useMemo(() => {
    let fuvNuv = 0;
    let fuvOnly = 0;
    for (const pt of projected) {
      if (!filteredIds.has(pt.obs.id)) continue;
      if (pt.hasNuv) fuvNuv++;
      else fuvOnly++;
    }
    return { fuvNuv, fuvOnly };
  }, [projected, filteredIds]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 120) {
        const w = Math.floor(rect.width);
        const h = Math.max(300, Math.min(430, Math.floor(w * 0.42)));
        setCanvasSize({ width: w, height: h });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toPixel = (nx: number, ny: number, width: number, height: number) => {
    const layout = getCanvasLayout(width, height);
    return {
      px: layout.cx + nx * (layout.aspectW / 2),
      py: layout.cy - ny * layout.aspectH,
      ...layout,
    };
  };

  const fromPixel = (px: number, py: number, width: number, height: number) => {
    const layout = getCanvasLayout(width, height);
    const nx = (px - layout.cx) / (layout.aspectW / 2);
    const ny = (layout.cy - py) / layout.aspectH;
    return { nx, ny };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = canvasSize;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const { cx, cy, rx, ry } = getCanvasLayout(width, height);
    const projectLatLon = (lonDeg: number, latDeg: number) =>
      frame === 'galactic'
        ? projectGalacticAitoff(lonDeg, latDeg)
        : projectAitoff(lonDeg, latDeg);

    // Ellipse Sky Interior (#1d1330 from UVIT_pointings_plot.ipynb)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = DARK_INDIGO;
    ctx.fill();
    ctx.strokeStyle = '#141E26';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.clip();

    // Latitude parallels (15 deg spacing like notebook)
    const latitudes = [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75];
    for (const lat of latitudes) {
      ctx.beginPath();
      if (frame === 'galactic') {
        for (let lon = -180; lon <= 180; lon += 3) {
          const lNorm = ((lon % 360) + 360) % 360;
          const p = projectGalacticAitoff(lNorm, lat);
          const pt = toPixel(p.x, p.y, width, height);
          if (lon === -180) ctx.moveTo(pt.px, pt.py);
          else ctx.lineTo(pt.px, pt.py);
        }
      } else {
        for (let ra = 0; ra <= 360; ra += 3) {
          const p = projectAitoff(ra, lat);
          const pt = toPixel(p.x, p.y, width, height);
          if (ra === 0) ctx.moveTo(pt.px, pt.py);
          else ctx.lineTo(pt.px, pt.py);
        }
      }
      ctx.strokeStyle =
        lat === 0 ? 'rgba(225, 247, 250, 0.42)' : 'rgba(225, 247, 250, 0.22)';
      ctx.lineWidth = lat === 0 ? 1.1 : 0.85;
      ctx.stroke();
    }

    // Longitude meridians (30 deg spacing like notebook)
    const meridians =
      frame === 'galactic'
        ? [210, 240, 270, 300, 330, 0, 30, 60, 90, 120, 150]
        : [30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
    for (const lon of meridians) {
      ctx.beginPath();
      for (let lat = -89; lat <= 89; lat += 3) {
        const p = projectLatLon(lon, lat);
        const pt = toPixel(p.x, p.y, width, height);
        if (lat === -89) ctx.moveTo(pt.px, pt.py);
        else ctx.lineTo(pt.px, pt.py);
      }
      const isCenter = frame === 'galactic' ? lon === 0 : lon === 180;
      ctx.strokeStyle = isCenter
        ? 'rgba(225, 247, 250, 0.36)'
        : 'rgba(225, 247, 250, 0.20)';
      ctx.lineWidth = isCenter ? 1.0 : 0.85;
      ctx.stroke();
    }

    // Cone search spherical region overlay
    if (cone) {
      const visualRadiusDeg = Math.max(1.4, cone.radiusArcmin / 60);
      const steps = 72;
      ctx.beginPath();
      let prevX: number | null = null;
      let prevY: number | null = null;
      for (let i = 0; i <= steps; i++) {
        const bearing = (i / steps) * Math.PI * 2;
        const eqPt = destinationPointSpherical(cone.ra, cone.dec, bearing, visualRadiusDeg);
        const proj =
          frame === 'galactic'
            ? (() => {
                const g = equatorialToGalactic(eqPt.ra, eqPt.dec);
                return projectGalacticAitoff(g.l, g.b);
              })()
            : projectAitoff(eqPt.ra, eqPt.dec);
        const pix = toPixel(proj.x, proj.y, width, height);
        const jumped =
          prevX !== null &&
          prevY !== null &&
          Math.hypot(pix.px - prevX, pix.py - prevY) > rx * 0.45;
        if (i === 0 || jumped) {
          ctx.moveTo(pix.px, pix.py);
        } else {
          ctx.lineTo(pix.px, pix.py);
        }
        prevX = pix.px;
        prevY = pix.py;
      }
      ctx.fillStyle = 'rgba(255, 167, 43, 0.14)';
      ctx.fill();
      ctx.strokeStyle = FUV_NUV_ORANGE;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      const cProj =
        frame === 'galactic'
          ? (() => {
              const g = equatorialToGalactic(cone.ra, cone.dec);
              return projectGalacticAitoff(g.l, g.b);
            })()
          : projectAitoff(cone.ra, cone.dec);
      const cPix = toPixel(cProj.x, cProj.y, width, height);
      ctx.strokeStyle = FUV_NUV_ORANGE;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cPix.px - 6, cPix.py);
      ctx.lineTo(cPix.px + 6, cPix.py);
      ctx.moveTo(cPix.px, cPix.py - 6);
      ctx.lineTo(cPix.px, cPix.py + 6);
      ctx.stroke();
    }

    // Filtered UVIT pointings (notebook colors & log10 exposure sizing)
    const baseAlpha = filteredIds.size <= 45 ? 0.82 : 0.56;
    const drawPoint = (pt: ProjectedPoint, isQueued: boolean, isSelected: boolean) => {
      const { px, py } = toPixel(pt.nx, pt.ny, width, height);
      const r = isSelected ? Math.max(pt.radiusPx, 4.5) : pt.radiusPx;

      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = pt.hasNuv
        ? `rgba(255, 167, 43, ${isSelected ? 0.96 : baseAlpha})`
        : `rgba(225, 247, 250, ${isSelected ? 0.96 : baseAlpha})`;
      ctx.fill();

      ctx.lineWidth = 0.65;
      ctx.strokeStyle = pt.hasNuv
        ? 'rgba(255, 209, 138, 0.72)'
        : 'rgba(255, 255, 255, 0.65)';
      ctx.stroke();

      if (isQueued) {
        ctx.beginPath();
        ctx.arc(px, py, r + 2.2, 0, Math.PI * 2);
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      if (isSelected) {
        ctx.beginPath();
        ctx.arc(px, py, r + 4.8, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(px - (r + 9), py);
        ctx.lineTo(px - (r + 5), py);
        ctx.moveTo(px + (r + 5), py);
        ctx.lineTo(px + (r + 9), py);
        ctx.moveTo(px, py - (r + 9));
        ctx.lineTo(px, py - (r + 5));
        ctx.moveTo(px, py + (r + 5));
        ctx.lineTo(px, py + (r + 9));
        ctx.strokeStyle = FUV_NUV_ORANGE;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    // Draw standard filtered points first, then queued, then selected on top
    const deferredQueued: ProjectedPoint[] = [];
    let selectedPt: ProjectedPoint | null = null;
    for (const pt of projected) {
      if (!filteredIds.has(pt.obs.id)) continue;
      if (pt.obs.id === selectedObsId) {
        selectedPt = pt;
        continue;
      }
      if (queuedObsIds.has(pt.obs.id)) {
        deferredQueued.push(pt);
        continue;
      }
      drawPoint(pt, false, false);
    }
    for (const pt of deferredQueued) {
      drawPoint(pt, true, false);
    }
    if (selectedPt) {
      drawPoint(selectedPt, queuedObsIds.has(selectedPt.obs.id), true);
    }

    // Longitude tick labels along the 0 deg equator inside the dark indigo sky
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const lonTicks: Array<[number, string]> =
      frame === 'galactic'
        ? [
            [210, '210°'],
            [240, '240°'],
            [270, '270°'],
            [300, '300°'],
            [330, '330°'],
            [0, '0°'],
            [30, '30°'],
            [60, '60°'],
            [90, '90°'],
            [120, '120°'],
            [150, '150°'],
          ]
        : [
            [330, '22h'],
            [300, '20h'],
            [270, '18h'],
            [240, '16h'],
            [210, '14h'],
            [180, '12h'],
            [150, '10h'],
            [120, '08h'],
            [90, '06h'],
            [60, '04h'],
            [30, '02h'],
          ];

    for (const [lon, label] of lonTicks) {
      const p = projectLatLon(lon, 0);
      const pt = toPixel(p.x, p.y, width, height);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(29, 19, 48, 0.85)';
      ctx.strokeText(label, pt.px, pt.py - 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(label, pt.px, pt.py - 4);
    }

    ctx.restore();

    // Outer Latitude tick labels around the left ellipse rim (dark text on white canvas)
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#233844';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const lat of [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75]) {
      const p =
        frame === 'galactic'
          ? projectGalacticAitoff(180.001, lat)
          : projectAitoff(359.999, lat);
      const pt = toPixel(p.x, p.y, width, height);
      const label = lat > 0 ? `+${lat}°` : `${lat}°`;
      const dyOffset =
        lat >= 75 ? -5 : lat >= 60 ? -2 : lat <= -75 ? 6 : lat <= -60 ? 3 : 0;
      const dxOffset = Math.abs(lat) >= 60 ? 8 : 6;
      ctx.fillText(label, pt.px - dxOffset, pt.py + dyOffset);
    }

    // Left vertical axis label
    ctx.save();
    ctx.translate(15, cy);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '600 11.5px "Overpass", sans-serif';
    ctx.fillStyle = '#141E26';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      frame === 'galactic' ? 'Galactic latitude' : 'Declination (J2000)',
      0,
      0
    );
    ctx.restore();

    // Bottom horizontal axis label
    ctx.font = '600 11.5px "Overpass", sans-serif';
    ctx.fillStyle = '#141E26';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      frame === 'galactic' ? 'Galactic longitude' : 'Right Ascension (J2000)',
      cx,
      height - 7
    );
  }, [canvasSize, projected, filteredIds, selectedObsId, queuedObsIds, cone, frame]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const { nx, ny } = fromPixel(mx, my, canvasSize.width, canvasSize.height);
    if (frame === 'galactic') {
      const gal = unprojectGalacticAitoff(nx, ny);
      if (gal) {
        const eq = galacticToEquatorial(gal.l, gal.b);
        setHoverCoord({ ra: eq.ra, dec: eq.dec, l: gal.l, b: gal.b });
      } else {
        setHoverCoord(null);
      }
    } else {
      const eq = unprojectAitoff(nx, ny);
      if (eq) {
        const gal = equatorialToGalactic(eq.ra, eq.dec);
        setHoverCoord({ ra: eq.ra, dec: eq.dec, l: gal.l, b: gal.b });
      } else {
        setHoverCoord(null);
      }
    }

    let best: { pt: ProjectedPoint; px: number; py: number; dist: number } | null = null;
    for (const pt of projected) {
      if (!filteredIds.has(pt.obs.id)) continue;
      const { px, py } = toPixel(pt.nx, pt.ny, canvasSize.width, canvasSize.height);
      const d = Math.hypot(px - mx, py - my);
      const hitRadius = Math.max(8, pt.radiusPx + 4);
      if (d <= hitRadius && (!best || d < best.dist)) {
        best = { pt, px, py, dist: d };
      }
    }
    setHoveredPoint(best ? { pt: best.pt, px: best.px, py: best.py } : null);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (clickMode === 'cone' || e.shiftKey) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const { nx, ny } = fromPixel(
        e.clientX - rect.left,
        e.clientY - rect.top,
        canvasSize.width,
        canvasSize.height
      );
      if (frame === 'galactic') {
        const gal = unprojectGalacticAitoff(nx, ny);
        if (gal) {
          const eq = galacticToEquatorial(gal.l, gal.b);
          onConeCenterFromSky(Number(eq.ra.toFixed(4)), Number(eq.dec.toFixed(4)));
        }
      } else {
        const eq = unprojectAitoff(nx, ny);
        if (eq) {
          onConeCenterFromSky(Number(eq.ra.toFixed(4)), Number(eq.dec.toFixed(4)));
        }
      }
      return;
    }

    if (hoveredPoint) {
      onSelectObservation(hoveredPoint.pt.obs);
    }
  };

  return (
    <section
      id="skymap"
      aria-label="All-sky celestial coverage map"
      className="border border-[#9BB4C0] bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D1E0E7] bg-[#F7FBFD] px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="font-display text-base font-semibold tracking-wide text-[#141E26] whitespace-nowrap">
            UVIT Sky Pointings
          </h2>
          <div className="hidden xl:flex items-center gap-2 text-xs text-[#3D5563] font-mono tabular-nums whitespace-nowrap">
            <span>
              <strong className="text-[#141E26]">{filteredIds.size}</strong> shown
            </span>
            <span className="text-[#9BB4C0]">·</span>
            <span>FUV+NUV {filteredStats.fuvNuv}</span>
            <span className="text-[#9BB4C0]">·</span>
            <span>FUV {filteredStats.fuvOnly}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Coordinate frame"
            className="inline-flex border border-[#4D6874] bg-white text-xs divide-x divide-[#4D6874]"
          >
            <button
              type="button"
              onClick={() => setFrame('galactic')}
              aria-pressed={frame === 'galactic'}
              className={`px-2 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                frame === 'galactic'
                  ? 'bg-[#CFE5EE] text-[#004A61] font-semibold'
                  : 'text-[#3D5563] hover:bg-[#F2F7FA]'
              }`}
            >
              Galactic (l, b)
            </button>
            <button
              type="button"
              onClick={() => setFrame('equatorial')}
              aria-pressed={frame === 'equatorial'}
              className={`px-2 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                frame === 'equatorial'
                  ? 'bg-[#CFE5EE] text-[#004A61] font-semibold'
                  : 'text-[#3D5563] hover:bg-[#F2F7FA]'
              }`}
            >
              Equatorial (J2000)
            </button>
          </div>

          <div
            role="group"
            aria-label="Canvas click behavior"
            className="inline-flex border border-[#4D6874] bg-white text-xs divide-x divide-[#4D6874]"
          >
            <button
              type="button"
              onClick={() => setClickMode('inspect')}
              aria-pressed={clickMode === 'inspect'}
              className={`px-2 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                clickMode === 'inspect'
                  ? 'bg-[#CFE5EE] text-[#004A61] font-semibold'
                  : 'text-[#3D5563] hover:bg-[#F2F7FA]'
              }`}
            >
              Click: Inspect
            </button>
            <button
              type="button"
              onClick={() => setClickMode('cone')}
              aria-pressed={clickMode === 'cone'}
              className={`px-2 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                clickMode === 'cone'
                  ? 'bg-[#CFE5EE] text-[#004A61] font-semibold'
                  : 'text-[#3D5563] hover:bg-[#F2F7FA]'
              }`}
            >
              Click: Cone Center
            </button>
          </div>
        </div>
      </div>

      <div ref={containerRef} className="relative w-full bg-white">
        <canvas
          ref={canvasRef}
          data-testid="sky-map-canvas"
          style={{ width: `${canvasSize.width}px`, height: `${canvasSize.height}px` }}
          className="block w-full cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => {
            setHoverCoord(null);
            setHoveredPoint(null);
          }}
          onClick={handleClick}
        />

        {/* Notebook-inspired Dark Indigo Legend Badge in Upper-Right Corner */}
        <div
          aria-label="Sky map legend"
          className="pointer-events-none absolute top-2.5 right-3 border border-[#433365] bg-[#1D1330] px-2.5 py-2 text-[11px] text-white space-y-1 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-[#FFA72B]/85 border border-[#FFD18A]"
              aria-hidden="true"
            />
            <span>FUV &amp; NUV</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-[#E1F7FA]/85 border border-white"
              aria-hidden="true"
            />
            <span>FUV only</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#34D399]"
              aria-hidden="true"
            />
            <span>Queued ({queuedObsIds.size})</span>
          </div>
          <div className="pt-0.5 border-t border-[#433365] text-[10px] text-[#C8D4E3] font-mono">
            Size ∝ log₁₀(Exp)
          </div>
        </div>

        {hoveredPoint && (
          <div
            className="pointer-events-none absolute z-10 max-w-xs border border-[#433365] bg-[#1D1330]/95 px-3 py-2 text-xs text-white shadow-lg"
            style={{
              left: `${Math.min(canvasSize.width - 235, Math.max(8, hoveredPoint.px + 12))}px`,
              top: `${Math.max(8, hoveredPoint.py - 68)}px`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-white truncate">{hoveredPoint.pt.obs.src}</span>
              <span
                className="inline-block h-2 w-2 rounded-full shrink-0"
                style={{
                  backgroundColor: hoveredPoint.pt.hasNuv ? FUV_NUV_ORANGE : FUV_ONLY_CYAN,
                }}
              />
            </div>
            <div className="font-mono text-[11px] text-[#E1F7FA] tabular-nums">
              {hoveredPoint.pt.obs.id}
            </div>
            <div className="mt-0.5 font-mono text-[10.5px] text-[#C8D4E3] tabular-nums">
              l {hoveredPoint.pt.l.toFixed(2)}°, b {hoveredPoint.pt.b >= 0 ? '+' : ''}
              {hoveredPoint.pt.b.toFixed(2)}° · RA {hoveredPoint.pt.obs.ra.toFixed(2)}°, Dec{' '}
              {hoveredPoint.pt.obs.dec >= 0 ? '+' : ''}
              {hoveredPoint.pt.obs.dec.toFixed(2)}°
            </div>
            <div className="mt-0.5 font-mono text-[10.5px] text-[#FFA72B] tabular-nums">
              FUV {formatDuration(hoveredPoint.pt.fuvExp)} · NUV{' '}
              {hoveredPoint.pt.hasNuv ? formatDuration(hoveredPoint.pt.nuvExp) : '—'}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D1E0E7] bg-[#F7FBFD] px-4 py-1.5 font-mono text-[11px] text-[#233844] tabular-nums">
        {hoverCoord ? (
          frame === 'galactic' ? (
            <span>
              l {hoverCoord.l.toFixed(2)}° · b {hoverCoord.b >= 0 ? '+' : ''}
              {hoverCoord.b.toFixed(2)}° &nbsp;|&nbsp; RA {formatRaHms(hoverCoord.ra)} · Dec{' '}
              {formatDecDms(hoverCoord.dec)}
            </span>
          ) : (
            <span>
              RA {hoverCoord.ra.toFixed(3)}° ({formatRaHms(hoverCoord.ra)}) · Dec{' '}
              {formatDecDms(hoverCoord.dec)} &nbsp;|&nbsp; l {hoverCoord.l.toFixed(2)}° · b{' '}
              {hoverCoord.b >= 0 ? '+' : ''}
              {hoverCoord.b.toFixed(2)}°
            </span>
          )
        ) : (
          <span className="text-[#4A6270]">
            {clickMode === 'cone'
              ? 'Click anywhere inside the sky ellipse to center cone search'
              : 'Hover sky for Galactic & J2000 coords · Click pointing to inspect'}
          </span>
        )}
        <span className="text-[#4A6270]">
          {frame === 'galactic' ? 'Galactic (l, b) Aitoff' : 'Equatorial (J2000) Aitoff'}
        </span>
      </div>
    </section>
  );
};
