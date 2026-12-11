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
      - run: npm ci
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
        msg: `Loaded ${normalized.count.toLocaleString('en-US')} observations from ${file.name}.`,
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
        msg: `Synced ${normalized.count.toLocaleString('en-US')} live observations from ISSDC.`,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Metadata synchronization and GitHub Pages deployment"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-lg border border-slate-800 bg-[#0D1119] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Metadata Sync &amp; GitHub Pages Hosting</h2>
            <p className="font-mono text-xs text-slate-400 mt-0.5 tabular-nums">
              Active index: {observationCount.toLocaleString('en-US')} observations · Snapshot{' '}
              {generatedAt ? generatedAt.slice(0, 10) : 'bundled'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sync modal"
            className="rounded-md border border-slate-700 bg-[#07090E] p-1.5 text-slate-300 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5 text-xs text-slate-300">
          <div className="rounded-md border border-slate-800 bg-[#07090E] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">Load Updated uvit.json</h3>
            <p className="text-slate-400 leading-relaxed">
              Because <code className="text-slate-200">data.issdc.gov.in</code> does not send cross-origin (CORS) headers for browser requests, this archive bundles a static pre-indexed snapshot for instant zero-server loading on GitHub Pages. You can load a newer <code className="text-slate-200">uvit.json</code> anytime below.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <label className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Load Local uvit.json
                <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="sr-only" />
              </label>

              <a
                href={ISSDC_METADATA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0D1119] px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Download uvit.json
              </a>

              <button
                type="button"
                onClick={handleTryLiveFetch}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0D1119] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/60 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try Direct Fetch
              </button>
            </div>

            {status.kind !== 'idle' && (
              <p
                role="status"
                className={`text-xs ${
                  status.kind === 'ok'
                    ? 'text-emerald-400'
                    : status.kind === 'error'
                    ? 'text-amber-400'
                    : 'text-cyan-300'
                }`}
              >
                {status.msg}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">GitHub Pages Auto-Sync Workflow</h3>
              <button
                type="button"
                onClick={copyYaml}
                className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#07090E] px-2.5 py-1 text-xs text-slate-200 hover:border-cyan-500/60 cursor-pointer"
              >
                {copiedYaml ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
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
            <pre className="max-h-48 overflow-auto rounded-md border border-slate-800 bg-[#07090E] p-3 font-mono text-[11px] leading-relaxed text-slate-300">
              {GH_PAGES_WORKFLOW}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
