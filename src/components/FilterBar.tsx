import React, { useEffect, useState } from 'react';
import { Crosshair, RotateCcw, Search } from 'lucide-react';
import {
  ConeSearch,
  FilterCriteria,
  ResolvedTarget,
  UVIT_FILTER_SPECS,
  parseDecInput,
  parseRaInput,
} from '../lib/uvit';

interface FilterBarProps {
  criteria: FilterCriteria;
  years: string[];
  hasActiveFilters: boolean;
  resolvingTarget: boolean;
  resolvedTarget: ResolvedTarget | null;
  resolveError: string | null;
  onChange: (next: FilterCriteria) => void;
  onResolveTarget: (query: string) => void;
  onClearResolved: () => void;
  onReset: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  criteria,
  years,
  hasActiveFilters,
  resolvingTarget,
  resolvedTarget,
  resolveError,
  onChange,
  onResolveTarget,
  onClearResolved,
  onReset,
}) => {
  const [raText, setRaText] = useState(criteria.cone ? String(criteria.cone.ra) : '');
  const [decText, setDecText] = useState(criteria.cone ? String(criteria.cone.dec) : '');
  const [radiusText, setRadiusText] = useState(
    criteria.cone ? String(criteria.cone.radiusArcmin) : '30'
  );
  const [coneError, setConeError] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(true);

  useEffect(() => {
    if (criteria.cone) {
      setRaText(String(criteria.cone.ra));
      setDecText(String(criteria.cone.dec));
      setRadiusText(String(criteria.cone.radiusArcmin));
      setConeError(null);
    } else if (!raText && !decText) {
      setConeError(null);
    }
  }, [criteria.cone]);

  const toggleChannel = (channel: 'FUV' | 'NUV' | 'VIS') => {
    const exists = criteria.channels.includes(channel);
    const nextChannels = exists
      ? criteria.channels.filter((c) => c !== channel)
      : [...criteria.channels, channel];
    onChange({ ...criteria, channels: nextChannels });
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!criteria.query.trim()) return;
    onResolveTarget(criteria.query);
  };

  const applyConeSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const ra = parseRaInput(raText);
    const dec = parseDecInput(decText);
    const rad = Number(radiusText);

    if (ra === null) {
      setConeError('Enter RA as 0–359.99° or HH:MM:SS');
      return;
    }
    if (dec === null) {
      setConeError('Enter Dec as -90 to +90° or ±DD:MM:SS');
      return;
    }
    if (!Number.isFinite(rad) || rad <= 0 || rad > 10800) {
      setConeError('Radius must be between 0.1 and 10800 arcmin');
      return;
    }

    setConeError(null);
    const cone: ConeSearch = { ra, dec, radiusArcmin: rad };
    onChange({ ...criteria, cone });
  };

  const clearCone = () => {
    setRaText('');
    setDecText('');
    setRadiusText('30');
    setConeError(null);
    onClearResolved();
    onChange({ ...criteria, cone: null });
  };

  return (
    <aside
      aria-label="Catalog search and filter controls"
      className="w-full lg:w-[292px] shrink-0 border border-slate-800 bg-[#0D1119] rounded-lg p-4 space-y-5 self-start"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <h2 className="text-sm font-semibold text-slate-100">Query Parameters</h2>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setRaText('');
                setDecText('');
                setRadiusText('30');
                setConeError(null);
                onReset();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset All
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            className="lg:hidden text-xs font-medium text-slate-300 hover:text-slate-100 cursor-pointer"
          >
            {mobileOpen ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      <div className={`${mobileOpen ? 'block' : 'hidden lg:block'} space-y-5`}>
        {/* Target Name Resolution & Search */}
        <form onSubmit={handleResolveSubmit} className="space-y-2">
          <label htmlFor="uvit-search-input" className="block text-xs font-medium text-slate-300">
            Target Name, Observation ID, or Proposal
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="uvit-search-input"
                type="text"
                value={criteria.query}
                onChange={(e) => onChange({ ...criteria, query: e.target.value })}
                placeholder="Andromeda, M87, NGC 188"
                className="w-full rounded-md border border-slate-700 bg-[#07090E] pl-8 pr-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
            <button
              type="submit"
              disabled={resolvingTarget || !criteria.query.trim()}
              title="Resolve astronomical target name to J2000 coordinates via SIMBAD/NED"
              className="inline-flex items-center gap-1 rounded-md border border-cyan-500/50 bg-cyan-500/15 px-2.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              {resolvingTarget ? 'Resolving…' : 'Resolve'}
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Type to filter locally, or press Enter / Resolve for SIMBAD/NED sky coordinates.
          </p>

          {resolvedTarget && (
            <div className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-2 text-[11px] text-slate-200 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-cyan-300 truncate">
                  {resolvedTarget.canonicalName}
                </span>
                <button
                  type="button"
                  onClick={clearCone}
                  className="text-slate-400 hover:text-slate-100 cursor-pointer shrink-0"
                >
                  Clear
                </button>
              </div>
              <div className="font-mono text-slate-300 tabular-nums">
                {resolvedTarget.ra.toFixed(4)}°, {resolvedTarget.dec >= 0 ? '+' : ''}
                {resolvedTarget.dec.toFixed(4)}° · {resolvedTarget.resolver}
                {resolvedTarget.objectType ? ` · ${resolvedTarget.objectType}` : ''}
              </div>
            </div>
          )}

          {resolveError && (
            <p role="status" className="text-[11px] text-amber-400">
              {resolveError}
            </p>
          )}
        </form>

        {/* Cone Search */}
        <form onSubmit={applyConeSearch} className="space-y-2.5 border-t border-slate-800 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Cone Search (J2000)</span>
            {criteria.cone && (
              <button
                type="button"
                onClick={clearCone}
                className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Clear cone
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="cone-ra" className="block text-[11px] text-slate-400 mb-1">
                RA (deg or HMS)
              </label>
              <input
                id="cone-ra"
                type="text"
                value={raText}
                onChange={(e) => setRaText(e.target.value)}
                placeholder="223.07 or 14:52:16"
                className="w-full rounded-md border border-slate-700 bg-[#07090E] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cone-dec" className="block text-[11px] text-slate-400 mb-1">
                Dec (deg or DMS)
              </label>
              <input
                id="cone-dec"
                type="text"
                value={decText}
                onChange={(e) => setDecText(e.target.value)}
                placeholder="+39.20 or +39:12:12"
                className="w-full rounded-md border border-slate-700 bg-[#07090E] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="cone-radius" className="block text-[11px] text-slate-400 mb-1">
                Radius (arcmin)
              </label>
              <input
                id="cone-radius"
                type="number"
                min="0.1"
                max="10800"
                step="any"
                value={radiusText}
                onChange={(e) => setRadiusText(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-[#07090E] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-md border border-cyan-500/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition-colors cursor-pointer whitespace-nowrap"
            >
              Apply Cone
            </button>
          </div>
          {coneError && (
            <p role="alert" className="text-xs text-rose-400">
              {coneError}
            </p>
          )}
        </form>

        {/* Channel Toggles */}
        <div className="space-y-2 border-t border-slate-800 pt-4">
          <span className="block text-xs font-medium text-slate-300">Required Channels</span>
          <div className="grid grid-cols-3 gap-1.5 rounded-md border border-slate-800 bg-[#07090E] p-1">
            {(['FUV', 'NUV', 'VIS'] as const).map((ch) => {
              const active = criteria.channels.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleChannel(ch)}
                  className={`rounded px-2 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/70'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Wheel Code */}
        <div className="space-y-1.5 border-t border-slate-800 pt-4">
          <label htmlFor="uvit-filter-select" className="block text-xs font-medium text-slate-300">
            UVIT Filter Passband
          </label>
          <select
            id="uvit-filter-select"
            value={criteria.filterCode}
            onChange={(e) => onChange({ ...criteria, filterCode: e.target.value })}
            className="w-full rounded-md border border-slate-700 bg-[#07090E] px-2.5 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Filter Passbands</option>
            {UVIT_FILTER_SPECS.map((spec) => (
              <option key={spec.code} value={spec.code}>
                {spec.code} · {spec.name} ({spec.lambdaEffNm} nm)
              </option>
            ))}
          </select>
        </div>

        {/* Observation Year */}
        <div className="space-y-1.5 border-t border-slate-800 pt-4">
          <label htmlFor="uvit-year-select" className="block text-xs font-medium text-slate-300">
            Observation Year
          </label>
          <select
            id="uvit-year-select"
            value={criteria.year}
            onChange={(e) => onChange({ ...criteria, year: e.target.value })}
            className="w-full rounded-md border border-slate-700 bg-[#07090E] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Years (2016–2026)</option>
            {years.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>
    </aside>
  );
};
