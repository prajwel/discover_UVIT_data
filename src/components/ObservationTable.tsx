import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Eye, FileSpreadsheet, ListPlus } from 'lucide-react';
import {
  SortDirection,
  SortField,
  UvitObservation,
  buildIssdcDownloadUrl,
  formatBytes,
  formatDuration,
  getExposureSeconds,
} from '../lib/uvit';

interface ObservationTableProps {
  items: Array<{ obs: UvitObservation; separationDeg: number | null }>;
  totalCount: number;
  page: number;
  pageSize: number;
  sortField: SortField;
  sortDir: SortDirection;
  selectedObsId: string | null;
  queuedObsIds: Set<string>;
  hasConeSearch: boolean;
  onSort: (field: SortField) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onInspect: (obs: UvitObservation) => void;
  onToggleQueueObs: (obs: UvitObservation) => void;
  onQueueFiltered: () => void;
  onExportCsv: () => void;
  onResetFilters: () => void;
}

export const ObservationTable: React.FC<ObservationTableProps> = ({
  items,
  totalCount,
  page,
  pageSize,
  sortField,
  sortDir,
  selectedObsId,
  queuedObsIds,
  hasConeSearch,
  onSort,
  onPageChange,
  onPageSizeChange,
  onInspect,
  onToggleQueueObs,
  onQueueFiltered,
  onExportCsv,
  onResetFilters,
}) => {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageItems = items.slice(startIdx, startIdx + pageSize);

  const SortHeader: React.FC<{ field: SortField; label: string; alignRight?: boolean }> = ({
    field,
    label,
    alignRight,
  }) => {
    const active = sortField === field;
    const Icon = active ? (sortDir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
    return (
      <th scope="col" className={`px-2.5 py-2.5 font-medium text-slate-300 ${alignRight ? 'text-right' : 'text-left'}`}>
        <button
          type="button"
          onClick={() => onSort(field)}
          className={`inline-flex items-center gap-1 text-xs font-semibold hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap ${
            active ? 'text-cyan-300' : 'text-slate-300'
          }`}
        >
          <span>{label}</span>
          <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
        </button>
      </th>
    );
  };

  return (
    <section
      id="catalog"
      aria-label="UVIT observation catalog"
      className="border border-slate-800 bg-[#0D1119] rounded-lg overflow-hidden"
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-3 text-xs text-slate-300 font-mono tabular-nums">
          <span>
            Showing <strong className="text-slate-100">{items.length.toLocaleString('en-US')}</strong> of{' '}
            {totalCount.toLocaleString('en-US')} observations
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-slate-400">
            Page {safePage} / {totalPages}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onQueueFiltered}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Queue Filtered ({items.length})
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="px-6 py-14 text-center space-y-3">
          <p className="text-sm font-medium text-slate-200">No UVIT observations match your current filters.</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Try resolving a target name to J2000 sky coordinates, expanding your cone radius, or resetting all filters.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center justify-center rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto" data-testid="catalog-table-wrapper">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#090D14]">
                <tr>
                  <th scope="col" className="w-9 px-2.5 py-2.5 text-center">
                    <span className="sr-only">Queue selection</span>
                  </th>
                  <SortHeader field="src" label="Target / Observation" />
                  <SortHeader field={hasConeSearch ? 'separation' : 'ra'} label={hasConeSearch ? 'RA · Dec · Sep' : 'J2000 RA · Dec'} />
                  <SortHeader field="t0" label="Obs Date (UTC)" />
                  <th scope="col" className="px-2.5 py-2.5 text-xs font-semibold text-slate-300 whitespace-nowrap">
                    Channels &amp; Modes
                  </th>
                  <SortHeader field="fuvExp" label="FUV / NUV Exp" alignRight />
                  <SortHeader field="l2Size" label="Level 2 Product" alignRight />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {pageItems.map(({ obs, separationDeg }) => {
                  const isSelected = obs.id === selectedObsId;
                  const isQueued = queuedObsIds.has(obs.id);
                  const fuvExp = getExposureSeconds(obs, 'fuv');
                  const nuvExp = getExposureSeconds(obs, 'nuv');
                  const l2Url = obs.l2 ? buildIssdcDownloadUrl(obs.suffix, obs.l2.fn) : null;

                  return (
                    <tr
                      key={obs.id}
                      className={`transition-colors ${
                        isSelected ? 'bg-cyan-500/10' : 'hover:bg-[#131A26]'
                      }`}
                    >
                      <td className="px-2.5 py-2.5 text-center align-top">
                        <input
                          type="checkbox"
                          checked={isQueued}
                          onChange={() => onToggleQueueObs(obs)}
                          aria-label={`Select ${obs.src} (${obs.id}) for download queue`}
                          className="h-4 w-4 rounded border-slate-600 bg-[#07090E] text-cyan-500 focus:ring-cyan-500 cursor-pointer"
                        />
                      </td>
                      <td className="px-2.5 py-2.5 align-top max-w-[230px]">
                        <button
                          type="button"
                          onClick={() => onInspect(obs)}
                          className="text-left group cursor-pointer focus-visible:outline-none focus-visible:underline w-full"
                        >
                          <div className="font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors truncate">
                            {obs.src}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400 tabular-nums mt-0.5 truncate">
                            {obs.id} · {obs.pi}
                          </div>
                        </button>
                      </td>
                      <td className="px-2.5 py-2.5 align-top font-mono text-[11px] text-slate-200 tabular-nums whitespace-nowrap">
                        <div>
                          {obs.ra.toFixed(4)}°, {obs.dec >= 0 ? '+' : ''}
                          {obs.dec.toFixed(4)}°
                        </div>
                        {separationDeg !== null && (
                          <div className="text-cyan-300 mt-0.5">
                            sep {(separationDeg * 60).toFixed(2)}&prime;
                          </div>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5 align-top font-mono text-[11px] text-slate-300 tabular-nums whitespace-nowrap">
                        <div>{obs.t0.slice(0, 10)}</div>
                        <div className="text-slate-400 mt-0.5">{obs.t0.slice(11, 19)}</div>
                      </td>
                      <td className="px-2.5 py-2.5 align-top max-w-[200px]">
                        <div className="font-mono text-[11px] text-slate-200 truncate">
                          {obs.ch.split(',').map((s) => s.trim()).join(' · ')}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400 truncate mt-0.5" title={obs.modesStr}>
                          {obs.modesStr}
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 align-top text-right font-mono text-[11px] text-slate-200 tabular-nums whitespace-nowrap">
                        <div>FUV {formatDuration(fuvExp)}</div>
                        <div className="text-slate-400 mt-0.5">NUV {formatDuration(nuvExp)}</div>
                      </td>
                      <td className="px-2.5 py-2.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {l2Url && obs.l2 && (
                            <a
                              href={l2Url}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={obs.l2.fn}
                              title={`Download Level 2 (${obs.l2.fn})`}
                              className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              L2 · {formatBytes(obs.l2.sz)}
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onInspect(obs)}
                            aria-label={`Inspect ${obs.src} (${obs.id})`}
                            className="inline-flex items-center justify-center rounded border border-slate-700 bg-[#07090E] p-1.5 text-slate-300 hover:border-slate-500 hover:text-slate-100 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-4 py-3 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <label htmlFor="rows-per-page" className="text-slate-400">
                Rows per page
              </label>
              <select
                id="rows-per-page"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="rounded border border-slate-700 bg-[#07090E] px-2 py-1 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            <div className="flex items-center gap-2 font-mono tabular-nums">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => onPageChange(safePage - 1)}
                className="rounded border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs text-slate-200 hover:border-slate-500 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="px-2 text-slate-300">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => onPageChange(safePage + 1)}
                className="rounded border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs text-slate-200 hover:border-slate-500 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
