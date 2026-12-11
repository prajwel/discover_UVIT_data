import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, RefreshCw, Upload, X } from 'lucide-react';
import { ArchivePayload, ISSDC_METADATA_URL, normalizeUvitJson } from '../lib/uvit';

interface MetadataSyncModalProps {
  open: boolean;
  generatedAt: string;
  observationCount: number;
  onClose: () => void;
  onUpdateCatalog: (payload: ArchivePayload) => void;
}

const GH_PAGES_WORKFLOW = `name: Sync UVIT Catalog & Deploy to GitHub Pages
on:
  schedule:
    - cron: '0 3 * * 1' # Weekly Monday 03:00 UTC
  workflow_dispatch:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then
            npm ci
          else
            npm install --legacy-peer-deps
          fi
      - name: Fetch latest ISSDC uvit.json
        run: |
          curl -fsSL https://data.issdc.gov.in/as1/meta_data/uvit.json -o /tmp/uvit.json || true
          if [ -s /tmp/uvit.json ]; then
            node scripts/sync-uvit.mjs /tmp/uvit.json public/uvit-archive.json
          fi
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4`;

export const MetadataSyncModal: React.FC<MetadataSyncModalProps> = ({
  open,
  generatedAt,
  observationCount,
  onClose,
  onUpdateCatalog,
}) => {
  const [status, setStatus] = useState<{ kind: 'idle' | 'loading' | 'ok' | 'error'; msg: string }>({
    kind: 'idle',
    msg: '',
  });
  const [copiedYaml, setCopiedYaml] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus({ kind: 'loading', msg: `Parsing ${file.name}...` });
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const normalized = normalizeUvitJson(parsed);
      onUpdateCatalog(normalized);
      setStatus({
        kind: 'ok',
        msg: `Loaded ${normalized.count.toLocaleString('en-US')} Level 2 observations from ${file.name}.`,
      });
    } catch (err) {
      setStatus({
        kind: 'error',
        msg: err instanceof Error ? err.message : 'Failed to parse JSON file.',
      });
    }
  };

  const handleTryLiveFetch = async () => {
    setStatus({ kind: 'loading', msg: 'Requesting uvit.json directly from ISSDC...' });
    try {
      const res = await fetch(ISSDC_METADATA_URL, { mode: 'cors' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const normalized = normalizeUvitJson(json);
      onUpdateCatalog(normalized);
      setStatus({
        kind: 'ok',
        msg: `Synced ${normalized.count.toLocaleString('en-US')} live Level 2 observations from ISSDC.`,
      });
    } catch {
      setStatus({
        kind: 'error',
        msg: 'Blocked by ISSDC CORS headers in browser. Download uvit.json directly using the link below and load it here, or sync via GitHub Actions.',
      });
    }
  };

  const copyYaml = async () => {
    try {
      await navigator.clipboard.writeText(GH_PAGES_WORKFLOW);
      setCopiedYaml(true);
      setTimeout(() => setCopiedYaml(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Metadata synchronization and GitHub Pages deployment"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col border border-[#9BB4C0] bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#D1E0E7] bg-[#F7FBFD] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#141E26]">Metadata Sync &amp; GitHub Pages Hosting</h2>
            <p className="font-mono text-xs text-[#4A6270] mt-0.5 tabular-nums">
              Active index: {observationCount.toLocaleString('en-US')} Level 2 observations · Snapshot{' '}
              {generatedAt ? generatedAt.slice(0, 10) : 'bundled'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sync modal"
            className="border border-[#4D6874] bg-white p-1.5 text-[#233844] hover:border-[#00617E] hover:text-[#00617E] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5 text-xs text-[#233844]">
          <div className="border border-[#8CB9CB] bg-[#EBF3F7] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#141E26]">Load Updated uvit.json</h3>
            <p className="text-[#2C3E4A] leading-relaxed">
              Because <code className="font-semibold text-[#00617E]">data.issdc.gov.in</code> does not send cross-origin (CORS) headers for browser requests, this archive bundles a static pre-indexed snapshot for instant zero-server loading on GitHub Pages. You can load a newer <code className="font-semibold text-[#00617E]">uvit.json</code> anytime below.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <label className="inline-flex items-center gap-1.5 bg-[#00617E] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#004A61] transition-colors cursor-pointer">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Load Local uvit.json
                <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="sr-only" />
              </label>

              <a
                href={ISSDC_METADATA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-[#4D6874] bg-white px-3 py-2 text-xs font-semibold text-[#141E26] hover:bg-[#F2F7FA]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Download uvit.json
              </a>

              <button
                type="button"
                onClick={handleTryLiveFetch}
                className="inline-flex items-center gap-1.5 border border-[#4D6874] bg-white px-3 py-2 text-xs font-semibold text-[#141E26] hover:border-[#00617E] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try Direct Fetch
              </button>
            </div>

            {status.kind !== 'idle' && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  status.kind === 'ok'
                    ? 'text-emerald-800'
                    : status.kind === 'error'
                    ? 'text-[#A75000]'
                    : 'text-[#00617E]'
                }`}
              >
                {status.msg}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#141E26]">GitHub Pages Auto-Sync Workflow</h3>
              <button
                type="button"
                onClick={copyYaml}
                className="inline-flex items-center gap-1.5 border border-[#4D6874] bg-white px-2.5 py-1 text-xs font-semibold text-[#141E26] hover:bg-[#EAF2F6] cursor-pointer"
              >
                {copiedYaml ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    Copied YAML
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Workflow
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-48 overflow-auto border border-[#B7CCD6] bg-[#F7FBFD] p-3 font-mono text-[11px] leading-relaxed text-[#141E26]">
              {GH_PAGES_WORKFLOW}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
