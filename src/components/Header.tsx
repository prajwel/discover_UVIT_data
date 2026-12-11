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
    <header className="sticky top-0 z-30 border-b border-[#B7CCD6] bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onScrollTo('catalog');
          }}
          className="font-display text-2xl font-bold tracking-wide text-[#141E26] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E]"
        >
          UVIT Archive
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-[#2C3E4A]">
          <button
            type="button"
            onClick={() => onScrollTo('catalog')}
            className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E] ${
              activeSection === 'catalog'
                ? 'border-[#00617E] text-[#00617E]'
                : 'border-transparent hover:text-[#00617E] hover:border-[#94B6C4]'
            }`}
          >
            Observations
          </button>
          <button
            type="button"
            onClick={() => onScrollTo('skymap')}
            className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E] ${
              activeSection === 'skymap'
                ? 'border-[#00617E] text-[#00617E]'
                : 'border-transparent hover:text-[#00617E] hover:border-[#94B6C4]'
            }`}
          >
            Sky Coverage
          </button>
          <button
            type="button"
            onClick={onOpenFiltersModal}
            className="whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent hover:text-[#00617E] hover:border-[#94B6C4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E]"
          >
            Filter Passbands
          </button>
          <button
            type="button"
            onClick={onOpenSyncModal}
            className="whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent hover:text-[#00617E] hover:border-[#94B6C4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E]"
          >
            Sync &amp; Host
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenQueueModal}
            className="inline-flex items-center justify-center bg-[#A75000] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#8C4300] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E] tabular-nums"
          >
            Download Queue ({queueCount})
          </button>
        </div>
      </div>
    </header>
  );
};
