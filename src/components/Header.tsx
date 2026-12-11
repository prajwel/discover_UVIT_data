import React from 'react';

interface HeaderProps {
  queueCount: number;
  onScrollToTop: () => void;
  onOpenQueueModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  queueCount,
  onScrollToTop,
  onOpenQueueModal,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#B7CCD6] bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onScrollToTop();
          }}
          className="font-display text-2xl font-bold tracking-wide text-[#141E26] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00617E]"
        >
          UVIT Data Discovery Portal
        </a>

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
