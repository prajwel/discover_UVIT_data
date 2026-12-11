import React from 'react';

interface HeaderProps {
  activeSection: 'catalog' | 'skymap';
  queueCount: number;
  onScrollTo: (section: 'catalog' | 'skymap') => void;
  onOpenFiltersModal: () => void;
  onOpenSyncModal: () => void;
  onOpenQueueModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  queueCount,
  onScrollTo,
  onOpenFiltersModal,
  onOpenSyncModal,
  onOpenQueueModal,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#07090E]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onScrollTo('catalog');
          }}
          className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-sm"
        >
          UVIT Archive
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => onScrollTo('catalog')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              activeSection === 'catalog'
                ? 'border-cyan-400 text-slate-100'
                : 'border-transparent hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            Observations
          </button>
          <button
            type="button"
            onClick={() => onScrollTo('skymap')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              activeSection === 'skymap'
                ? 'border-cyan-400 text-slate-100'
                : 'border-transparent hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            Sky Coverage
          </button>
          <button
            type="button"
            onClick={onOpenFiltersModal}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Filter Passbands
          </button>
          <button
            type="button"
            onClick={onOpenSyncModal}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            Sync &amp; Host
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenQueueModal}
            className="inline-flex items-center justify-center rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 tabular-nums"
          >
            Download Queue ({queueCount})
          </button>
        </div>
      </div>
    </header>
  );
};
