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
      className="w-full lg:w-[296px] shrink-0 border border-[#9BB4C0] bg-white p-4 space-y-5 self-start"
    >
      <div className="flex items-center justify-between border-b border-[#D1E0E7] pb-3">
        <h2 className="font-display text-base font-semibold tracking-wide text-[#141E26]">
          Search Parameters
        </h2>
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
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#00617E] hover:text-[#00455A] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Form
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            className="lg:hidden text-xs font-semibold text-[#00617E] hover:text-[#00455A] cursor-pointer"
          >
            {mobileOpen ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      <div className={`${mobileOpen ? 'block' : 'hidden lg:block'} space-y-5`}>
        {/* Target Name Resolution & Search */}
        <form onSubmit={handleResolveSubmit} className="space-y-2">
          <label htmlFor="uvit-search-input" className="block text-[13px] font-semibold text-[#00617E]">
            Target / Observation / Proposal / PI
          </label>
          <div className="flex items-stretch gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#546E7A]"
                aria-hidden="true"
              />
              <input
                id="uvit-search-input"
                type="text"
                value={criteria.query}
                onChange={(e) => onChange({ ...criteria, query: e.target.value })}
                placeholder="Andromeda, M87, NGC 188"
                className="w-full border border-[#4D6874] bg-white pl-8 pr-2.5 py-2 text-base md:text-sm text-[#141E26] placeholder:text-[#6B828E] focus:border-[#00617E] focus:outline-none focus:ring-1 focus:ring-[#00617E]"
              />
            </div>
            <button
              type="submit"
              disabled={resolvingTarget || !criteria.query.trim()}
              title="Resolve astronomical target name to J2000 coordinates via SIMBAD/NED"
              className="inline-flex items-center justify-center gap-1 bg-[#00617E] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#004A61] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              {resolvingTarget ? 'Resolving…' : 'Resolve'}
            </button>
          </div>
          <p className="text-[13px] text-[#3D5563] leading-snug">
            Type to search the portal locally. For an astronomical target name, press{' '}
            <strong className="font-semibold text-[#141E26]">Resolve</strong> to obtain SIMBAD/NED coordinates and perform a cone search.
          </p>

          {resolvedTarget && (
            <div className="border border-[#8CB9CB] bg-[#CFE5EE] px-2.5 py-2 text-xs text-[#141E26] space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#004A61] truncate">
                  {resolvedTarget.canonicalName}
                </span>
                <button
                  type="button"
                  onClick={clearCone}
                  className="font-semibold text-[#00617E] hover:underline cursor-pointer shrink-0"
                >
                  Clear
                </button>
              </div>
              <div className="font-mono text-[#233844] tabular-nums">
                {resolvedTarget.ra.toFixed(4)}°, {resolvedTarget.dec >= 0 ? '+' : ''}
                {resolvedTarget.dec.toFixed(4)}° · {resolvedTarget.resolver}
                {resolvedTarget.objectType ? ` · ${resolvedTarget.objectType}` : ''}
              </div>
            </div>
          )}

          {resolveError && (
            <p role="status" className="text-xs font-medium text-[#A75000]">
              {resolveError}
            </p>
          )}
        </form>

        {/* Cone Search */}
        <form onSubmit={applyConeSearch} className="space-y-2.5 border-t border-[#D1E0E7] pt-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[#00617E]">Cone Search (J2000)</span>
            {criteria.cone && (
              <button
                type="button"
                onClick={clearCone}
                className="text-xs font-medium text-[#4A6270] hover:text-[#141E26] cursor-pointer"
              >
                Clear cone
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="cone-ra" className="block text-xs font-medium text-[#3D5563] mb-1">
                RA (deg / HMS)
              </label>
              <input
                id="cone-ra"
                type="text"
                value={raText}
                onChange={(e) => setRaText(e.target.value)}
                placeholder="223.07 or 14:52:16"
                className="w-full border border-[#4D6874] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141E26] placeholder:text-[#6B828E] focus:border-[#00617E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cone-dec" className="block text-xs font-medium text-[#3D5563] mb-1">
                Dec (deg / DMS)
              </label>
              <input
                id="cone-dec"
                type="text"
                value={decText}
                onChange={(e) => setDecText(e.target.value)}
                placeholder="+39.20 or +39:12:12"
                className="w-full border border-[#4D6874] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141E26] placeholder:text-[#6B828E] focus:border-[#00617E] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="cone-radius" className="block text-xs font-medium text-[#3D5563] mb-1">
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
                className="w-full border border-[#4D6874] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141E26] focus:border-[#00617E] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="bg-[#00617E] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#004A61] transition-colors cursor-pointer whitespace-nowrap"
            >
              Apply Cone
            </button>
          </div>
          {coneError && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {coneError}
            </p>
          )}
        </form>

        {/* Channel Toggles */}
        <div className="space-y-2 border-t border-[#D1E0E7] pt-4">
          <span className="block text-[13px] font-semibold text-[#00617E]">Channels</span>
          <div className="grid grid-cols-3 border border-[#4D6874] divide-x divide-[#4D6874] bg-white">
            {(['FUV', 'NUV', 'VIS'] as const).map((ch) => {
              const active = criteria.channels.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleChannel(ch)}
                  className={`px-2 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#CFE5EE] text-[#004A61]'
                      : 'text-[#2C3E4A] hover:bg-[#F2F7FA]'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Wheel Code */}
        <div className="space-y-1.5 border-t border-[#D1E0E7] pt-4">
          <label htmlFor="uvit-filter-select" className="block text-[13px] font-semibold text-[#00617E]">
            Optical Element
          </label>
          <select
            id="uvit-filter-select"
            value={criteria.filterCode}
            onChange={(e) => onChange({ ...criteria, filterCode: e.target.value })}
            className="w-full border border-[#4D6874] bg-white px-2.5 py-2 text-xs text-[#141E26] focus:border-[#00617E] focus:outline-none"
          >
            <option value="ALL">All Filter Passbands</option>
            {UVIT_FILTER_SPECS.map((spec) => (
              <option key={spec.code} value={spec.code}>
                {spec.code} · {spec.name}
                {spec.lambdaEffNm !== null ? ` (${spec.lambdaEffNm} nm)` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Observation Year */}
        <div className="space-y-1.5 border-t border-[#D1E0E7] pt-4">
          <label htmlFor="uvit-year-select" className="block text-[13px] font-semibold text-[#00617E]">
            Observation Year
          </label>
          <select
            id="uvit-year-select"
            value={criteria.year}
            onChange={(e) => onChange({ ...criteria, year: e.target.value })}
            className="w-full border border-[#4D6874] bg-white px-2.5 py-2 font-mono text-xs text-[#141E26] focus:border-[#00617E] focus:outline-none"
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
