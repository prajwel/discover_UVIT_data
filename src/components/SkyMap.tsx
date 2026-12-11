import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ConeSearch,
  UvitObservation,
  formatDecDms,
  formatRaHms,
  projectAitoff,
  unprojectAitoff,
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

interface ProjectedPoint {
  obs: UvitObservation;
  nx: number;
  ny: number;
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
  const [showUnfiltered, setShowUnfiltered] = useState(true);
  const [hoverCoord, setHoverCoord] = useState<{ ra: number; dec: number } | null>(null);
  const [hoveredObs, setHoveredObs] = useState<{ obs: UvitObservation; px: number; py: number } | null>(null);
  const [clickMode, setClickMode] = useState<'inspect' | 'cone'>('inspect');
  const [canvasSize, setCanvasSize] = useState({ width: 920, height: 320 });

  const projected = useMemo<ProjectedPoint[]>(() => {
    return allObservations.map((obs) => {
      const p = projectAitoff(obs.ra, obs.dec);
      return { obs, nx: p.x, ny: p.y };
    });
  }, [allObservations]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 100) {
        const w = Math.floor(rect.width);
        const h = Math.max(240, Math.min(340, Math.floor(w * 0.36)));
        setCanvasSize({ width: w, height: h });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toPixel = (nx: number, ny: number, width: number, height: number) => {
    const padX = 28;
    const padY = 20;
    const drawW = width - padX * 2;
    const drawH = height - padY * 2;
    const aspectW = Math.min(drawW, drawH * 2);
    const aspectH = aspectW / 2;
    const cx = width / 2;
    const cy = height / 2;
    return {
      px: cx + nx * (aspectW / 2),
      py: cy - ny * aspectH,
      rx: aspectW / 2,
      ry: aspectH / 2,
      cx,
      cy,
    };
  };

  const fromPixel = (px: number, py: number, width: number, height: number) => {
    const padX = 28;
    const padY = 20;
    const drawW = width - padX * 2;
    const drawH = height - padY * 2;
    const aspectW = Math.min(drawW, drawH * 2);
    const aspectH = aspectW / 2;
    const cx = width / 2;
    const cy = height / 2;
    const nx = (px - cx) / (aspectW / 2);
    const ny = (cy - py) / aspectH;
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

    const { cx, cy, rx, ry } = toPixel(0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#F7FBFD';
    ctx.fill();
    ctx.strokeStyle = '#648594';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.clip();

    // Dec parallels
    ctx.strokeStyle = 'rgba(0, 97, 126, 0.14)';
    ctx.lineWidth = 1;
    for (const dec of [-60, -30, 0, 30, 60]) {
      ctx.beginPath();
      for (let ra = 0; ra <= 360; ra += 4) {
        const p = projectAitoff(ra, dec);
        const pt = toPixel(p.x, p.y, width, height);
        if (ra === 0) ctx.moveTo(pt.px, pt.py);
        else ctx.lineTo(pt.px, pt.py);
      }
      if (dec === 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 97, 126, 0.28)';
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.stroke();
      }
    }

    // RA meridians
    for (let ra = 0; ra <= 360; ra += 60) {
      ctx.beginPath();
      for (let dec = -88; dec <= 88; dec += 4) {
        const p = projectAitoff(ra, dec);
        const pt = toPixel(p.x, p.y, width, height);
        if (dec === -88) ctx.moveTo(pt.px, pt.py);
        else ctx.lineTo(pt.px, pt.py);
      }
      ctx.stroke();
    }

    // Cone search circle
    if (cone) {
      const rDeg = Math.max(1.5, cone.radiusArcmin / 60);
      const center = projectAitoff(cone.ra, cone.dec);
      const cPt = toPixel(center.x, center.y, width, height);
      const edgeRa = (cone.ra + rDeg / Math.max(0.2, Math.cos((cone.dec * Math.PI) / 180))) % 360;
      const edge = projectAitoff(edgeRa, cone.dec);
      const ePt = toPixel(edge.x, edge.y, width, height);
      const radPx = Math.max(9, Math.hypot(ePt.px - cPt.px, ePt.py - cPt.py));
      ctx.beginPath();
      ctx.arc(cPt.px, cPt.py, radPx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(167, 80, 0, 0.10)';
      ctx.fill();
      ctx.strokeStyle = '#A75000';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Unfiltered archive points
    if (showUnfiltered) {
      ctx.fillStyle = 'rgba(100, 133, 148, 0.30)';
      for (const pt of projected) {
        if (filteredIds.has(pt.obs.id)) continue;
        const { px, py } = toPixel(pt.nx, pt.ny, width, height);
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
    }

    // Filtered points
    for (const pt of projected) {
      if (!filteredIds.has(pt.obs.id)) continue;
      const { px, py } = toPixel(pt.nx, pt.ny, width, height);
      const isQueued = queuedObsIds.has(pt.obs.id);
      const isSelected = pt.obs.id === selectedObsId;

      ctx.beginPath();
      ctx.arc(px, py, isSelected ? 4.5 : isQueued ? 3.2 : 2.3, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#141E26' : isQueued ? '#A75000' : '#00617E';
      ctx.fill();

      if (isSelected) {
        ctx.beginPath();
        ctx.arc(px, py, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#A75000';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    ctx.restore();

    // RA Hour Labels
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#4A6270';
    ctx.textAlign = 'center';
    for (const [ra, label] of [
      [300, '20h'],
      [240, '16h'],
      [180, '12h'],
      [120, '08h'],
      [60, '04h'],
    ] as Array<[number, string]>) {
      const p = projectAitoff(ra, 0);
      const pt = toPixel(p.x, p.y, width, height);
      ctx.fillText(label, pt.px, pt.py - 5);
    }

    // Dec labels
    ctx.textAlign = 'left';
    for (const [dec, label] of [
      [60, '+60°'],
      [30, '+30°'],
      [-30, '-30°'],
      [-60, '-60°'],
    ] as Array<[number, string]>) {
      const p = projectAitoff(180, dec);
      const pt = toPixel(p.x, p.y, width, height);
      ctx.fillText(label, pt.px + 4, pt.py + 3);
    }
  }, [canvasSize, projected, filteredIds, selectedObsId, queuedObsIds, cone, showUnfiltered]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const { nx, ny } = fromPixel(mx, my, canvasSize.width, canvasSize.height);
    const sky = unprojectAitoff(nx, ny);
    setHoverCoord(sky);

    let best: { obs: UvitObservation; px: number; py: number; dist: number } | null = null;
    for (const pt of projected) {
      if (!filteredIds.has(pt.obs.id) && !showUnfiltered) continue;
      const { px, py } = toPixel(pt.nx, pt.ny, canvasSize.width, canvasSize.height);
      const d = Math.hypot(px - mx, py - my);
      if (d <= 10 && (!best || d < best.dist)) {
        best = { obs: pt.obs, px, py, dist: d };
      }
    }
    setHoveredObs(best ? { obs: best.obs, px: best.px, py: best.py } : null);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (clickMode === 'cone' || e.shiftKey) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const { nx, ny } = fromPixel(e.clientX - rect.left, e.clientY - rect.top, canvasSize.width, canvasSize.height);
      const sky = unprojectAitoff(nx, ny);
      if (sky) {
        onConeCenterFromSky(Number(sky.ra.toFixed(4)), Number(sky.dec.toFixed(4)));
      }
      return;
    }

    if (hoveredObs) {
      onSelectObservation(hoveredObs.obs);
    }
  };

  return (
    <section
      id="skymap"
      aria-label="All-sky celestial coverage map"
      className="border border-[#9BB4C0] bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D1E0E7] bg-[#F7FBFD] px-4 py-2.5">
        <div className="flex items-center gap-4 min-w-0">
          <h2 className="font-display text-base font-semibold tracking-wide text-[#141E26] whitespace-nowrap">
            All-Sky Pointing Coverage (J2000 Aitoff)
          </h2>
          <div className="hidden sm:flex items-center gap-3 text-xs text-[#3D5563]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 bg-[#00617E]" aria-hidden="true" />
              Filtered ({filteredIds.size})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 bg-[#A75000]" aria-hidden="true" />
              Queued
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 bg-[#648594]/50" aria-hidden="true" />
              Archive ({allObservations.length})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#4D6874] bg-white text-xs divide-x divide-[#4D6874]">
            <button
              type="button"
              onClick={() => setClickMode('inspect')}
              className={`px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                clickMode === 'inspect' ? 'bg-[#CFE5EE] text-[#004A61] font-semibold' : 'text-[#3D5563] hover:bg-[#F2F7FA]'
              }`}
            >
              Click: Inspect
            </button>
            <button
              type="button"
              onClick={() => setClickMode('cone')}
              className={`px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                clickMode === 'cone' ? 'bg-[#CFE5EE] text-[#004A61] font-semibold' : 'text-[#3D5563] hover:bg-[#F2F7FA]'
              }`}
            >
              Click: Cone Center
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowUnfiltered((v) => !v)}
            aria-pressed={showUnfiltered}
            className={`px-2.5 py-1 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              showUnfiltered
                ? 'border-[#00617E] bg-[#00617E] text-white'
                : 'border-[#4D6874] bg-white text-[#3D5563] hover:bg-[#F2F7FA]'
            }`}
          >
            Background Sky
          </button>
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
            setHoveredObs(null);
          }}
          onClick={handleClick}
        />

        <div className="pointer-events-none absolute bottom-2 left-3 border border-[#9BB4C0] bg-white/95 px-2.5 py-1 font-mono text-[11px] text-[#233844] tabular-nums">
          {hoverCoord ? (
            <span>
              RA {hoverCoord.ra.toFixed(3)}° ({formatRaHms(hoverCoord.ra)}) · Dec{' '}
              {hoverCoord.dec >= 0 ? '+' : ''}
              {hoverCoord.dec.toFixed(3)}° ({formatDecDms(hoverCoord.dec)})
            </span>
          ) : (
            <span className="text-[#4A6270]">
              {clickMode === 'cone'
                ? 'Click anywhere on sky to center cone search'
                : 'Hover sky for J2000 coordinates · Click target to inspect'}
            </span>
          )}
        </div>

        {hoveredObs && (
          <div
            className="pointer-events-none absolute z-10 max-w-xs border border-[#00617E] bg-white px-2.5 py-1.5 text-xs shadow-md"
            style={{
              left: `${Math.min(canvasSize.width - 210, Math.max(8, hoveredObs.px + 12))}px`,
              top: `${Math.max(8, hoveredObs.py - 48)}px`,
            }}
          >
            <div className="font-semibold text-[#141E26] truncate">{hoveredObs.obs.src}</div>
            <div className="font-mono text-[11px] text-[#00617E] tabular-nums">{hoveredObs.obs.id}</div>
            <div className="font-mono text-[11px] text-[#4A6270] tabular-nums">
              {hoveredObs.obs.ra.toFixed(3)}°, {hoveredObs.obs.dec >= 0 ? '+' : ''}
              {hoveredObs.obs.dec.toFixed(3)}° · {hoveredObs.obs.ch}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
