import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { UVIT_FILTER_SPECS } from '../lib/uvit';

interface FilterReferenceModalProps {
  open: boolean;
  onClose: () => void;
  onSelectFilterCode: (code: string) => void;
}

export const FilterReferenceModal: React.FC<FilterReferenceModalProps> = ({
  open,
  onClose,
  onSelectFilterCode,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="UVIT filter passband reference"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-lg border border-slate-800 bg-[#0D1119] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">UVIT Filter Passband Reference</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any filter row to filter the observation catalog by that passband.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter reference"
            className="rounded-md border border-slate-700 bg-[#07090E] p-1.5 text-slate-300 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 border-b border-slate-800 bg-[#07090E] text-slate-300">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Code</th>
                <th className="px-4 py-2.5 font-semibold">Filter Name</th>
                <th className="px-4 py-2.5 font-semibold text-right">λ_eff (nm)</th>
                <th className="px-4 py-2.5 font-semibold text-right">Δλ (nm)</th>
                <th className="px-4 py-2.5 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {UVIT_FILTER_SPECS.map((spec) => (
                <tr
                  key={spec.code}
                  className="hover:bg-[#131A26] transition-colors"
                >
                  <td className="px-4 py-2.5 font-mono">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFilterCode(spec.code);
                        onClose();
                      }}
                      className="font-semibold text-cyan-300 hover:underline cursor-pointer"
                    >
                      {spec.code}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-100">{spec.name}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-200">
                    {spec.lambdaEffNm.toFixed(1)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">
                    {spec.bandwidthNm.toFixed(1)}
                  </td>
                  <td className="px-4 py-2.5 text-slate-400">{spec.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
