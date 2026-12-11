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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="UVIT filter passband reference"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[85vh] flex flex-col border border-[#9BB4C0] bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#D1E0E7] bg-[#F7FBFD] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#141E26]">UVIT Filter Passband Reference</h2>
            <p className="text-xs text-[#4A6270] mt-0.5">
              Click any filter code to filter the observation catalog by that optical element.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter reference"
            className="border border-[#4D6874] bg-white p-1.5 text-[#233844] hover:border-[#00617E] hover:text-[#00617E] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 border-b border-[#B7CCD6] bg-[#EBF3F7] text-[#233844]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Code</th>
                <th className="px-4 py-2.5 font-semibold">Filter Name</th>
                <th className="px-4 py-2.5 font-semibold text-right">λ_eff (nm)</th>
                <th className="px-4 py-2.5 font-semibold text-right">Δλ (nm)</th>
                <th className="px-4 py-2.5 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE7ED]">
              {UVIT_FILTER_SPECS.map((spec) => (
                <tr key={spec.code} className="hover:bg-[#F2F7FA] transition-colors">
                  <td className="px-4 py-2.5 font-mono">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFilterCode(spec.code);
                        onClose();
                      }}
                      className="font-semibold text-[#00617E] hover:underline cursor-pointer"
                    >
                      {spec.code}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-[#141E26]">{spec.name}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#233844]">
                    {spec.lambdaEffNm.toFixed(1)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#4A6270]">
                    {spec.bandwidthNm.toFixed(1)}
                  </td>
                  <td className="px-4 py-2.5 text-[#4A6270]">{spec.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
