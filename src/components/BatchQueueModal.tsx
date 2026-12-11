import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Trash2, X } from 'lucide-react';
import { QueuedFile, formatBytes, generateDownloadScript } from '../lib/uvit';

interface BatchQueueModalProps {
  open: boolean;
  files: QueuedFile[];
  onClose: () => void;
  onRemoveFile: (obsId: string) => void;
  onClearAll: () => void;
}

export const BatchQueueModal: React.FC<BatchQueueModalProps> = ({
  open,
  files,
  onClose,
  onRemoveFile,
  onClearAll,
}) => {
  const [tool, setTool] = useState<'curl' | 'wget'>('curl');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const totalBytes = files.reduce((s, f) => s + f.sizeBytes, 0);
  const script = generateDownloadScript(files, tool);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Batch download queue and script generator"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col border border-[#9BB4C0] bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#D1E0E7] bg-[#F7FBFD] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#141E26]">Batch Download Queue (Level 2)</h2>
            <p className="font-mono text-xs text-[#4A6270] tabular-nums mt-0.5">
              {files.length} files · {formatBytes(totalBytes)} total
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download queue"
            className="border border-[#4D6874] bg-white p-1.5 text-[#233844] hover:border-[#00617E] hover:text-[#00617E] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {files.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[#141E26]">Your download queue is empty.</p>
              <p className="text-xs text-[#4A6270]">
                Select observations in the table or use &ldquo;Queue Filtered&rdquo; to generate a batch curl/wget script with MD5 verification.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex border border-[#4D6874] divide-x divide-[#4D6874] bg-white text-xs font-mono">
                  {(['curl', 'wget'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTool(t)}
                      className={`px-3 py-1 transition-colors cursor-pointer ${
                        tool === t
                          ? 'bg-[#CFE5EE] text-[#004A61] font-semibold'
                          : 'text-[#3D5563] hover:bg-[#F2F7FA]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onClearAll}
                  className="text-xs font-semibold uppercase tracking-wider text-rose-700 hover:text-rose-800 cursor-pointer"
                >
                  Clear Queue
                </button>
              </div>

              <div className="max-h-48 overflow-y-auto border border-[#B7CCD6] bg-[#F7FBFD] divide-y divide-[#DCE7ED]">
                {files.map((f) => (
                  <div
                    key={f.obsId}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#141E26] truncate">{f.sourceName}</div>
                      <div className="font-mono text-[11px] text-[#4A6270] truncate">{f.filename}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-[11px] text-[#233844] tabular-nums">
                        {formatBytes(f.sizeBytes)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveFile(f.obsId)}
                        aria-label={`Remove ${f.filename} from queue`}
                        className="text-[#4A6270] hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#00617E]">
                    Generated Bash Script (resume &amp; MD5 verification)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 border border-[#4D6874] bg-white px-2.5 py-1 text-xs font-semibold text-[#141E26] hover:bg-[#EAF2F6] cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy Script
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadFile(script, 'uvit-level2-download.sh', 'text/x-shellscript')}
                      className="inline-flex items-center gap-1.5 bg-[#A75000] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#8C4300] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download .sh
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadFile(
                          files.map((f) => f.url).join('\n'),
                          'uvit-level2-urls.txt',
                          'text/plain'
                        )
                      }
                      className="inline-flex items-center gap-1.5 border border-[#4D6874] bg-white px-2.5 py-1 text-xs font-semibold text-[#141E26] hover:bg-[#EAF2F6] cursor-pointer"
                    >
                      URLs .txt
                    </button>
                  </div>
                </div>
                <pre className="max-h-56 overflow-auto border border-[#B7CCD6] bg-[#F7FBFD] p-3 font-mono text-[11px] leading-relaxed text-[#141E26]">
                  {script}
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
