/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Info } from 'lucide-react';
import { BatchQueueModal } from './components/BatchQueueModal';
import { FilterBar } from './components/FilterBar';
import { Header, type PortalView } from './components/Header';
import { InspectorDrawer } from './components/InspectorDrawer';
import { Level2Guide } from './components/Level2Guide';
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
  isGuideHash,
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
  const [queueModalOpen, setQueueModalOpen] = useState(false);
  const [activeView, setActiveView] = useState<PortalView>(() =>
    typeof window !== 'undefined' && isGuideHash(window.location.hash) ? 'guide' : 'catalog'
  );

  useEffect(() => {
    const onHashChange = () => {
      setActiveView(isGuideHash(window.location.hash) ? 'guide' : 'catalog');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>(() => {
    try {
      const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queuedFiles));
    } catch {
      // ignore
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

  const selectView = (view: PortalView) => {
    setActiveView(view);
    if (view === 'guide') {
      setSelectedObs(null);
      if (!isGuideHash(window.location.hash)) {
        window.location.hash = '#guide';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      if (isGuideHash(window.location.hash)) {
        window.location.hash = '#top';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col mast-canvas-bg text-[#141E26]">
      <Header
        activeView={activeView}
        queueCount={queuedFiles.length}
        onSelectView={selectView}
        onOpenQueueModal={() => setQueueModalOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 space-y-5">
        {activeView === 'guide' ? (
          <Level2Guide onBackToCatalog={() => selectView('catalog')} />
        ) : (
          <>
        {/* Intro + 4-Cell Telemetry Strip */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#141E26] [text-wrap:balance]">
                  UVIT Data Discovery Portal
                </h1>
                <span className="inline-block bg-[#00617E] px-3 py-1 font-display text-lg sm:text-xl font-semibold tracking-wide text-white">
                  AstroSat · UVIT Level 2 (DR v7)
                </span>
              </div>
              <p className="text-sm text-[#2C3E4A]">
                Resolve astronomical target names via SIMBAD/NED, search J2000 sky coordinates, filter by passband, and link directly to Level 2 products hosted at ISSDC.
              </p>
            </div>
            <div className="text-xs text-[#4A6270] font-mono tabular-nums shrink-0">
              Metadata index: {payload?.generatedAt ? payload.generatedAt.slice(0, 10) : '—'}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-7 border border-[#8CB9CB] bg-[#EBF3F7] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>UVIT Level 2 Data Release v7 &amp; Pipeline v7</span>
                </div>
                <p className="text-sm text-[#141E26] leading-relaxed">
                  <strong>UVIT data release version 7: Regenerated high-level UVIT data products</strong> (Joseph et al., 2025, <em>J. Astrophys. Astron.</em>, 46, 41; DOI:{' '}
                  <span className="font-mono text-xs text-[#004A61]">10.1007/s12036-025-10069-5</span>) — data release paper describing UVIT Level 2 Data Release version 7 and explaining the <strong>UVIT Level 2 pipeline version 7</strong>.
                </p>
              </div>
              <div className="flex flex-wrap sm:flex-col items-stretch gap-1.5 shrink-0">
                <a
                  href="https://doi.org/10.1007/s12036-025-10069-5"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-[#00617E] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#004A61] transition-colors whitespace-nowrap"
                >
                  <span>Read DR v7 Paper</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => selectView('guide')}
                  className="inline-flex items-center justify-center border border-[#00617E] bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#00617E] hover:bg-[#F7FBFD] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Open Level 2 Guide
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 border border-[#B7CCD6] bg-white px-4 py-3 flex items-start gap-2.5">
              <Info className="h-4 w-4 text-[#A75000] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold uppercase tracking-wider text-[11px] text-[#A75000]">
                  ISSDC Search Disclaimer
                </div>
                <p className="text-sm text-[#2C3E4A] leading-relaxed">
                  This portal only provides a target-resolved search interface over public metadata. All UVIT Level 2 data products remain hosted and served exclusively by{' '}
                  <a
                    href={ISSDC_DATA_BASE}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#00617E] hover:underline"
                  >
                    ISSDC
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="border border-[#9BB4C0] bg-white px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">Observations</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-[#141E26] tabular-nums">
                <span>{archiveStats.totalObs.toLocaleString('en-US')}</span>
                <span className="text-xs font-normal text-[#4A6270]">OBS</span>
              </div>
            </div>
            <div className="border border-[#9BB4C0] bg-white px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">Unique Targets</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-[#141E26] tabular-nums">
                <span>{archiveStats.uniqueTargets.toLocaleString('en-US')}</span>
                <span className="text-xs font-normal text-[#4A6270]">SOURCES</span>
              </div>
            </div>
            <div className="border border-[#9BB4C0] bg-white px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">Matched Subset</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-[#A75000] tabular-nums">
                <span>{filteredItems.length.toLocaleString('en-US')}</span>
                <span className="text-xs font-normal text-[#4A6270]">
                  ({formatBytes(filteredBytes)})
                </span>
              </div>
            </div>
            <div className="border border-[#9BB4C0] bg-white px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">Total Archive Volume</div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-2xl font-semibold text-[#141E26] tabular-nums">
                <span>{formatBytes(archiveStats.totalBytes)}</span>
                <span className="text-xs font-normal text-[#4A6270]">LEVEL 2</span>
              </div>
            </div>
          </div>
        </section>

        {/* Loading / Error / Main Workspace */}
        {loading ? (
          <div className="border border-[#9BB4C0] bg-white p-12 text-center space-y-2">
            <div className="text-sm font-semibold text-[#141E26]">Loading UVIT Level 2 catalog…</div>
            <div className="font-mono text-xs text-[#4A6270]">Reading static ISSDC metadata index</div>
          </div>
        ) : loadError ? (
          <div role="alert" className="border border-rose-700/50 bg-white p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-rose-800">Failed to load UVIT archive index</p>
            <p className="text-xs text-[#4A6270]">{loadError}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void loadCatalog()}
                className="bg-[#00617E] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#004A61] cursor-pointer"
              >
                Retry Load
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
          </>
        )}
      </main>

      <footer className="border-t border-[#B7CCD6] bg-white py-5 px-4 sm:px-6 text-xs text-[#4A6270]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div>
            UVIT Data Discovery Portal — search interface for AstroSat UVIT Level 2 products hosted at the Indian Space Science Data Centre (ISSDC); target resolution via CDS Sesame (SIMBAD/NED).
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <a
              href="#guide"
              onClick={(e) => {
                e.preventDefault();
                selectView('guide');
              }}
              className="text-[#00617E] hover:underline transition-colors"
            >
              Level 2 Guide
            </a>
            <a
              href="https://doi.org/10.1007/s12036-025-10069-5"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00617E] hover:underline transition-colors"
            >
              DR v7 Paper (J. Astrophys. Astron. 46, 41)
            </a>
            <a
              href={ISSDC_METADATA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00617E] hover:underline transition-colors"
            >
              uvit.json
            </a>
            <a
              href={ISSDC_DATA_BASE}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00617E] hover:underline transition-colors"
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
    </div>
  );
}
