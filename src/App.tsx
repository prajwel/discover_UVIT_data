/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { BatchQueueModal } from './components/BatchQueueModal';
import { FilterBar } from './components/FilterBar';
import { FilterReferenceModal } from './components/FilterReferenceModal';
import { Header } from './components/Header';
import { InspectorDrawer } from './components/InspectorDrawer';
import { MetadataSyncModal } from './components/MetadataSyncModal';
import { ObservationTable } from './components/ObservationTable';
import { SkyMap } from './components/SkyMap';
import {
  ArchivePayload,
  FilterCriteria,
  ISSDC_DATA_BASE,
  ISSDC_METADATA_URL,
  QueuedFile,
  ResolvedTarget,
  SortDirection,
  SortField,
  UvitObservation,
  buildIssdcDownloadUrl,
  filterObservations,
  formatBytes,
  generateCsvExport,
  resolveTargetName,
  sortObservations,
} from './lib/uvit';

const INITIAL_FILTERS: FilterCriteria = {
  query: '',
  channels: [],
  filterCode: 'ALL',
  year: 'ALL',
  cone: null,
};

const QUEUE_STORAGE_KEY = 'uvit_level2_archive_queue_v2';

export default function App() {
  const [payload, setPayload] = useState<ArchivePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [criteria, setCriteria] = useState<FilterCriteria>(INITIAL_FILTERS);
  const [sortField, setSortField] = useState<SortField>('t0');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [resolvingTarget, setResolvingTarget] = useState(false);
  const [resolvedTarget, setResolvedTarget] = useState<ResolvedTarget | null>(null);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const [selectedObs, setSelectedObs] = useState<UvitObservation | null>(null);
  const [activeSection, setActiveSection] = useState<'catalog' | 'skymap'>('catalog');
  const [queueModalOpen, setQueueModalOpen] = useState(false);
  const [filtersModalOpen, setFiltersModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>(() => {
    try {
      const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queuedFiles));
    } catch {
      // ignore storage errors
    }
  }, [queuedFiles]);

  const loadCatalog = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('./uvit-archive.json');
      if (!res.ok) throw new Error(`HTTP ${res.status} loading catalog`);
      const data = (await res.json()) as ArchivePayload;
      setPayload(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load UVIT catalog index.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCatalog();
  }, []);

  const allObservations = payload?.observations ?? [];

  const availableYears = useMemo(() => {
    const yrs = new Set<string>();
    for (const o of allObservations) {
      if (o.t0.length >= 4) yrs.add(o.t0.slice(0, 4));
    }
    return [...yrs].sort((a, b) => b.localeCompare(a));
  }, [allObservations]);

  const archiveStats = useMemo(() => {
    const uniqueTargets = new Set<string>();
    let totalBytes = 0;
    for (const o of allObservations) {
      uniqueTargets.add(o.src.toLowerCase());
      totalBytes += o.l2?.sz ?? 0;
    }
    return {
      totalObs: allObservations.length,
      uniqueTargets: uniqueTargets.size,
      totalBytes,
    };
  }, [allObservations]);

  const filteredItems = useMemo(() => {
    return filterObservations(allObservations, criteria);
  }, [allObservations, criteria]);

  const sortedItems = useMemo(() => {
    return sortObservations(filteredItems, sortField, sortDir);
  }, [filteredItems, sortField, sortDir]);

  const filteredIds = useMemo(() => {
    return new Set(filteredItems.map((item) => item.obs.id));
  }, [filteredItems]);

  const filteredBytes = useMemo(() => {
    return filteredItems.reduce((sum, { obs }) => sum + (obs.l2?.sz ?? 0), 0);
  }, [filteredItems]);

  const queuedObsIds = useMemo(() => {
    return new Set(queuedFiles.map((f) => f.obsId));
  }, [queuedFiles]);

  const hasActiveFilters =
    criteria.query.trim() !== '' ||
    criteria.channels.length > 0 ||
    criteria.filterCode !== 'ALL' ||
    criteria.year !== 'ALL' ||
    criteria.cone !== null ||
    resolvedTarget !== null;

  const handleFilterChange = (next: FilterCriteria) => {
    setCriteria(next);
    setPage(1);
    if (next.query !== criteria.query) {
      setResolveError(null);
    }
    if (next.cone && !criteria.cone) {
      setSortField('separation');
      setSortDir('asc');
    } else if (!next.cone && sortField === 'separation') {
      setSortField('t0');
      setSortDir('desc');
    }
  };

  const handleResolveTarget = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;
    setResolvingTarget(true);
    setResolveError(null);
    const resolved = await resolveTargetName(q);
    setResolvingTarget(false);

    if (!resolved) {
      setResolvedTarget(null);
      setResolveError(`Could not resolve "${q}" via SIMBAD/NED. Matching locally instead.`);
      return;
    }

    setResolvedTarget(resolved);
    const radiusArcmin = criteria.cone?.radiusArcmin ?? 30;
    setCriteria((prev) => ({
      ...prev,
      query: '',
      cone: {
        ra: Number(resolved.ra.toFixed(5)),
        dec: Number(resolved.dec.toFixed(5)),
        radiusArcmin,
      },
    }));
    setSortField('separation');
    setSortDir('asc');
    setPage(1);
  };

  const handleResetFilters = () => {
    setCriteria(INITIAL_FILTERS);
    setResolvedTarget(null);
    setResolveError(null);
    setPage(1);
    if (sortField === 'separation') {
      setSortField('t0');
      setSortDir('desc');
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'src' || field === 'id' || field === 'separation' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleToggleQueueObs = (obs: UvitObservation) => {
    setQueuedFiles((prev) => {
      const exists = prev.some((f) => f.obsId === obs.id);
      if (exists) {
        return prev.filter((f) => f.obsId !== obs.id);
      }
      if (!obs.l2) return prev;
      return [
        ...prev,
        {
          obsId: obs.id,
          sourceName: obs.src,
          filename: obs.l2.fn,
          url: buildIssdcDownloadUrl(obs.suffix, obs.l2.fn),
          sizeBytes: obs.l2.sz,
          md5: obs.l2.md5,
        },
      ];
    });
  };

  const handleToggleQueuedFile = (file: QueuedFile) => {
    setQueuedFiles((prev) => {
      const exists = prev.some((f) => f.obsId === file.obsId);
      if (exists) {
        return prev.filter((f) => f.obsId !== file.obsId);
      }
      return [...prev, file];
    });
  };

  const handleQueueFiltered = () => {
    setQueuedFiles((prev) => {
      const map = new Map(prev.map((f) => [f.obsId, f]));
      for (const { obs } of filteredItems) {
        if (obs.l2) {
          map.set(obs.id, {
            obsId: obs.id,
            sourceName: obs.src,
            filename: obs.l2.fn,
            url: buildIssdcDownloadUrl(obs.suffix, obs.l2.fn),
            sizeBytes: obs.l2.sz,
            md5: obs.l2.md5,
          });
        }
      }
      return [...map.values()];
    });
    setQueueModalOpen(true);
  };

  const handleExportCsv = () => {
    const csv = generateCsvExport(sortedItems.map((i) => i.obs));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uvit-level2-catalog-${sortedItems.length}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleConeCenter = (ra: number, dec: number) => {
    const radiusArcmin = criteria.cone?.radiusArcmin ?? 30;
    setResolvedTarget(null);
    setResolveError(null);
    handleFilterChange({
      ...criteria,
      cone: { ra: Number(ra.toFixed(4)), dec: Number(dec.toFixed(4)), radiusArcmin },
    });
  };

  const scrollToSection = (section: 'catalog' | 'skymap') => {
    setActiveSection(section);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#07090E] text-slate-100">
      <Header
        activeSection={activeSection}
        queueCount={queuedFiles.length}
        onScrollTo={scrollToSection}
        onOpenFiltersModal={() => setFiltersModalOpen(true)}
        onOpenSyncModal={() => setSyncModalOpen(true)}
        onOpenQueueModal={() => setQueueModalOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 space-y-5">
        {/* Intro + 4-Cell Telemetry Strip */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 [text-wrap:balance]">
                AstroSat UVIT Level 2 Science Archive
              </h1>
              <p className="text-sm text-slate-400">
                Resolve astronomical target names via SIMBAD/NED, search J2000 sky coordinates, filter by UVIT passband, and download Level 2 products directly from ISSDC.
              </p>
            </div>
            <div className="text-xs text-slate-400 font-mono tabular-nums">
              Metadata index: {payload?.generatedAt ? payload.generatedAt.slice(0, 10) : '—'}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg border border-slate-800 bg-[#0D1119] px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Observations</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                <span>{archiveStats.totalObs.toLocaleString('en-US')}</span>
                <span className="text-xs font-normal text-slate-400">OBS</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0D1119] px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Unique Targets</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                <span>{archiveStats.uniqueTargets.toLocaleString('en-US')}</span>
                <span className="text-xs font-normal text-slate-400">SOURCES</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0D1119] px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Matched Subset</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
                <span>{filteredItems.length.toLocaleString('en-US')}</span>
                <span className="text-xs font-normal text-slate-400">
                  ({formatBytes(filteredBytes)})
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0D1119] px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Total Archive Volume</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                <span>{formatBytes(archiveStats.totalBytes)}</span>
                <span className="text-xs font-normal text-slate-400">LEVEL 2</span>
              </div>
            </div>
          </div>
        </section>

        {/* Loading / Error / Main Workspace */}
        {loading ? (
          <div className="rounded-lg border border-slate-800 bg-[#0D1119] p-12 text-center space-y-2">
            <div className="text-sm font-medium text-slate-200">Loading UVIT Level 2 catalog…</div>
            <div className="font-mono text-xs text-slate-400">Reading static ISSDC metadata index</div>
          </div>
        ) : loadError ? (
          <div role="alert" className="rounded-lg border border-rose-900/60 bg-[#0D1119] p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-rose-300">Failed to load UVIT archive index</p>
            <p className="text-xs text-slate-400">{loadError}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void loadCatalog()}
                className="rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 cursor-pointer"
              >
                Retry Load
              </button>
              <button
                type="button"
                onClick={() => setSyncModalOpen(true)}
                className="rounded-md border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer"
              >
                Load Local uvit.json
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            <FilterBar
              criteria={criteria}
              years={availableYears}
              hasActiveFilters={hasActiveFilters}
              resolvingTarget={resolvingTarget}
              resolvedTarget={resolvedTarget}
              resolveError={resolveError}
              onChange={handleFilterChange}
              onResolveTarget={(q) => void handleResolveTarget(q)}
              onClearResolved={() => {
                setResolvedTarget(null);
                setResolveError(null);
              }}
              onReset={handleResetFilters}
            />

            <div className="flex-1 min-w-0 w-full space-y-5">
              <SkyMap
                allObservations={allObservations}
                filteredIds={filteredIds}
                selectedObsId={selectedObs?.id ?? null}
                queuedObsIds={queuedObsIds}
                cone={criteria.cone}
                onSelectObservation={setSelectedObs}
                onConeCenterFromSky={handleConeCenter}
              />

              <ObservationTable
                items={sortedItems}
                totalCount={allObservations.length}
                page={page}
                pageSize={pageSize}
                sortField={sortField}
                sortDir={sortDir}
                selectedObsId={selectedObs?.id ?? null}
                queuedObsIds={queuedObsIds}
                hasConeSearch={criteria.cone !== null}
                onSort={handleSort}
                onPageChange={setPage}
                onPageSizeChange={(sz) => {
                  setPageSize(sz);
                  setPage(1);
                }}
                onInspect={setSelectedObs}
                onToggleQueueObs={handleToggleQueueObs}
                onQueueFiltered={handleQueueFiltered}
                onExportCsv={handleExportCsv}
                onResetFilters={handleResetFilters}
              />
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/80 bg-[#07090E] py-5 px-4 sm:px-6 text-xs text-slate-400">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div>
            Level 2 data sourced from Indian Space Science Data Centre (ISSDC) AstroSat UVIT archive; target resolution via CDS Sesame (SIMBAD/NED).
          </div>
          <div className="flex items-center gap-4 font-mono">
            <a
              href={ISSDC_METADATA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-cyan-300 transition-colors"
            >
              uvit.json
            </a>
            <a
              href={ISSDC_DATA_BASE}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-cyan-300 transition-colors"
            >
              data/uvit/
            </a>
          </div>
        </div>
      </footer>

      <InspectorDrawer
        observation={selectedObs}
        queuedFiles={queuedFiles}
        onClose={() => setSelectedObs(null)}
        onUseAsConeCenter={handleConeCenter}
        onToggleQueuedFile={handleToggleQueuedFile}
      />

      <BatchQueueModal
        open={queueModalOpen}
        files={queuedFiles}
        onClose={() => setQueueModalOpen(false)}
        onRemoveFile={(obsId) =>
          setQueuedFiles((prev) => prev.filter((f) => f.obsId !== obsId))
        }
        onClearAll={() => setQueuedFiles([])}
      />

      <FilterReferenceModal
        open={filtersModalOpen}
        onClose={() => setFiltersModalOpen(false)}
        onSelectFilterCode={(code) => handleFilterChange({ ...criteria, filterCode: code })}
      />

      <MetadataSyncModal
        open={syncModalOpen}
        generatedAt={payload?.generatedAt ?? ''}
        observationCount={allObservations.length}
        onClose={() => setSyncModalOpen(false)}
        onUpdateCatalog={(nextPayload) => {
          setPayload(nextPayload);
          setPage(1);
        }}
      />
    </div>
  );
}
