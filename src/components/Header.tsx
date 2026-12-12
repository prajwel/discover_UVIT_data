import React from 'react';

export type PortalView = 'catalog' | 'guide';

interface HeaderProps {
  activeView: PortalView;
  queueCount: number;
  onSelectView: (view: PortalView) => void;
  onOpenQueueModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  queueCount,
  onSelectView,
  onOpenQueueModal,
}) => {
  const navLinkClass = (active: boolean) =>
    `border-b-2 py-1 text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E] ${
      active
        ? 'border-[#00617E] text-[#00617E]'
        : 'border-transparent text-[#2C3E4A] hover:text-[#00617E]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#B7CCD6] bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 sm:gap-x-6 gap-y-2 px-4 py-3 md:h-[60px] md:py-0 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('catalog');
          }}
          className="font-display text-base sm:text-2xl font-bold tracking-wide text-[#141E26] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E]"
        >
          UVIT Data Discovery Portal
        </a>

        <nav
          aria-label="Primary navigation"
          className="order-3 w-full sm:order-none sm:w-auto flex items-center gap-6 border-t border-[#E4EEF3] pt-2 sm:border-t-0 sm:pt-0"
        >
          <a
            href="#top"
            aria-current={activeView === 'catalog' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onSelectView('catalog');
            }}
            className={navLinkClass(activeView === 'catalog')}
          >
            Observations
          </a>
          <a
            href="#guide"
            aria-current={activeView === 'guide' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onSelectView('guide');
            }}
            className={navLinkClass(activeView === 'guide')}
          >
            Level 2 Guide
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenQueueModal}
            className="inline-flex items-center justify-center bg-[#A75000] px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#8C4300] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E] tabular-nums"
          >
            Download Queue ({queueCount})
          </button>
        </div>
      </div>
    </header>
  );
};
