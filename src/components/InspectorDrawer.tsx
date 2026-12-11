import React, { useEffect, useState } from 'react';
import { Check, Copy, Crosshair, Download, Plus, Trash2, X } from 'lucide-react';
import {
  QueuedFile,
  UvitObservation,
  buildIssdcDownloadUrl,
  formatBytes,
  formatDecDms,
  formatDuration,
  formatRaHms,
} from '../lib/uvit';

interface InspectorDrawerProps {
  observation: UvitObservation | null;
  queuedFiles: QueuedFile[];
  onClose: () => void;
  onUseAsConeCenter: (ra: number, dec: number) => void;
  onToggleQueuedFile: (file: QueuedFile) => void;
}

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  observation,
  queuedFiles,
  onClose,
  onUseAsConeCenter,
  onToggleQueuedFile,
}) => {
  const [copiedMd5, setCopiedMd5] = useState<string | null>(null);

  useEffect(() => {
    if (!observation) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [observation, onClose]);

  if (!observation) return null;

  const isQueued = queuedFiles.some((f) => f.obsId === observation.id);

  const copyMd5 = async (md5: string) => {
    try {
      await navigator.clipboard.writeText(md5);
      setCopiedMd5(md5);
      setTimeout(() => setCopiedMd5(null), 1500);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const l2 = observation.l2;
  const l2Url = l2 ? buildIssdcDownloadUrl(observation.suffix, l2.fn) : null;
  const modeEntries = Object.entries(observation.modes || {});

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Observation details for ${observation.src}`}
        onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-xl overflow-y-auto border-l border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#D1E0E7] pb-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-[#141E26] truncate">{observation.src}</h2>
            <p className="font-mono text-xs text-[#00617E] mt-0.5 tabular-nums">
              {observation.id} · {observation.prop} · PI: {observation.pi}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close observation inspector"
            className="border border-[#4D6874] bg-white p-1.5 text-[#233844] hover:border-[#00617E] hover:text-[#00617E] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-3.5 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">Pointing (J2000)</div>
            <div className="font-mono text-xs font-medium text-[#141E26] tabular-nums">
              {observation.ra.toFixed(6)}°, {observation.dec >= 0 ? '+' : ''}
              {observation.dec.toFixed(6)}°
            </div>
            <div className="font-mono text-[11px] text-[#4A6270] tabular-nums">
              {formatRaHms(observation.ra)} · {formatDecDms(observation.dec)}
            </div>
            <button
              type="button"
              onClick={() => onUseAsConeCenter(observation.ra, observation.dec)}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#00617E] hover:underline cursor-pointer"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              Use as Cone Search Center
            </button>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-3.5 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">Observation Window (UTC)</div>
            <div className="font-mono text-xs text-[#141E26] tabular-nums">
              Start: {observation.t0.replace('T', ' ').replace('Z', '')}
            </div>
            <div className="font-mono text-xs text-[#233844] tabular-nums">
              Stop:  {observation.t1.replace('T', ' ').replace('Z', '')}
            </div>
            <div className="font-mono text-[11px] text-[#4A6270]">
              Channels: {observation.ch}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#00617E]">
            Level 2 Exposure Time
          </h3>
          <div className="grid grid-cols-3 gap-2.5">
            {(['fuv', 'nuv', 'vis'] as const).map((ch) => (
              <div key={ch} className="border border-[#B7CCD6] bg-[#F7FBFD] px-3 py-2.5">
                <div className="font-mono text-[11px] uppercase text-[#4A6270]">{ch}</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[#00617E] tabular-nums">
                  {formatDuration(observation.l2Time?.[`${ch}_in_seconds`] ?? 0)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {modeEntries.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#00617E]">
              Filter &amp; Window Mode Telemetry (Level 2)
            </h3>
            <div className="overflow-x-auto border border-[#B7CCD6]">
              <table className="w-full text-left font-mono text-xs tabular-nums">
                <thead className="border-b border-[#B7CCD6] bg-[#EBF3F7] text-[#233844]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Mode / Filter</th>
                    <th className="px-3 py-2 font-semibold text-right">Exp</th>
                    <th className="px-3 py-2 font-semibold text-right">Episodes</th>
                    <th className="px-3 py-2 font-semibold text-right">Astrometry RMS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE7ED] bg-white text-[#141E26]">
                  {modeEntries.map(([modeName, detail]) => (
                    <tr key={modeName}>
                      <td className="px-3 py-2 font-medium">{modeName}</td>
                      <td className="px-3 py-2 text-right">
                        {formatDuration(detail.exp_time_in_seconds ?? 0)}
                      </td>
                      <td className="px-3 py-2 text-right">{detail.num_episodes ?? '—'}</td>
                      <td className="px-3 py-2 text-right">
                        {detail.astrometry_rms_in_arcsec !== undefined
                          ? `${detail.astrometry_rms_in_arcsec.toFixed(3)}"`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {l2 && l2Url && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#00617E]">
              ISSDC Level 2 Archive Product
            </h3>
            <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#141E26]">Level 2 Science Data</span>
                <span className="font-mono text-xs font-semibold text-[#233844] tabular-nums">{formatBytes(l2.sz)}</span>
              </div>

              <div className="font-mono text-[11px] text-[#233844] break-all">{l2.fn}</div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#4A6270] tabular-nums">
                <span>SW v{l2.sw || '—'}</span>
                <span>Rel {l2.rel ? l2.rel.slice(0, 10) : '—'}</span>
                <button
                  type="button"
                  onClick={() => copyMd5(l2.md5)}
                  className="inline-flex items-center gap-1 text-[#00617E] hover:underline cursor-pointer"
                >
                  {copiedMd5 === l2.md5 ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                      MD5 copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      MD5 {l2.md5.slice(0, 10)}…
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <a
                  href={l2Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={l2.fn}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#A75000] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#8C4300] transition-colors"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download Level 2
                </a>
                <button
                  type="button"
                  onClick={() =>
                    onToggleQueuedFile({
                      obsId: observation.id,
                      sourceName: observation.src,
                      filename: l2.fn,
                      url: l2Url,
                      sizeBytes: l2.sz,
                      md5: l2.md5,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                    isQueued
                      ? 'border-[#A75000] bg-[#A75000]/10 text-[#8C4300]'
                      : 'border-[#00617E] bg-white text-[#00617E] hover:bg-[#EBF3F7]'
                  }`}
                >
                  {isQueued ? (
                    <>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Queued
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Queue
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
