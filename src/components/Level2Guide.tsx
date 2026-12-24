import React, { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Info } from 'lucide-react';
import {
  ISSDC_DATA_BASE,
  UVIT_FILTER_SPECS,
  getGuideSectionFromHash,
} from '../lib/uvit';

interface Level2GuideProps {
  onBackToCatalog: () => void;
}

interface WindowModeSpec {
  code: string;
  box: string;
  rateHz: string;
}

const WINDOW_MODES: WindowModeSpec[] = [
  { code: '00', box: '512 × 512', rateHz: '28.719 Hz' },
  { code: '77', box: '350 × 350', rateHz: '59.82 Hz' },
  { code: '66', box: '300 × 300', rateHz: '80.29 Hz' },
  { code: '55', box: '250 × 250', rateHz: '113.42 Hz' },
  { code: '44', box: '200 × 200', rateHz: '172.30 Hz' },
  { code: '33', box: '150 × 150', rateHz: '292.76 Hz' },
  { code: '22', box: '100 × 100', rateHz: '605.08 Hz' },
];

const FILENAME_TOKENS = [
  { token: 'AS1', meaning: 'Mission (AstroSat)' },
  { token: 'A01_123T01_0123456789', meaning: 'Observation ID (first 7 chars = Proposal ID)' },
  { token: 'uvt', meaning: 'Instrument (UVIT)' },
  { token: 'F / N / V', meaning: 'Channel: FUV, NUV, or VIS' },
  { token: 'II', meaning: 'Data source identifier' },
  { token: 'PC / IM', meaning: 'Mode: Photon Counting (UV) or Integration (VIS)' },
  { token: '00–77', meaning: 'Window mode (full 512×512 to 100×100 sub-array)' },
  { token: 'F1–F7', meaning: 'Filter wheel slot' },
  { token: 'A / I', meaning: 'Frame: Astronomical Sky (A) or Instrument (I)' },
  { token: 'l2img', meaning: 'Product suffix (l2img, l2err, l2exp, l2ce, l2ql)' },
];

const GUIDE_SECTIONS = [
  { slug: 'quick-start', label: 'Quick Start' },
  { slug: 'files', label: 'Which File?' },
  { slug: 'modes', label: 'Filenames & Windows' },
  { slug: 'filters', label: 'Filters & Plate Scales' },
  { slug: 'calibration', label: 'Photometry & Calibration' },
  { slug: 'metrics', label: 'Pipeline & Metrics' },
  { slug: 'caveats', label: 'Science Caveats' },
  { slug: 'citation', label: 'Publication & Citation' },
] as const;

type GuideSectionSlug = (typeof GUIDE_SECTIONS)[number]['slug'];

const QUICK_START_STEPS = [
  {
    step: '1',
    title: 'Search locally or by coordinates',
    detail:
      'Type a target name, Observation ID, Proposal ID, or PI into Target / Observation / Proposal / PI to filter the portal locally, or enter J2000 RA/Dec directly under Cone Search (J2000).',
  },
  {
    step: '2',
    title: 'Resolve target names to sky position',
    detail:
      'For an astronomical target name, press Resolve to look up SIMBAD/NED coordinates and run a cone search, or click Apply Cone to highlight nearby pointings and sort by angular separation.',
  },
  {
    step: '3',
    title: 'Filter & inspect observations',
    detail:
      'Narrow results by Channels (FUV, NUV, VIS), Optical Element, or Observation Year. Click any row or Inspect button to view mode-wise exposure, episodes, and Astrometry RMS.',
  },
  {
    step: '4',
    title: 'Download one or many packages',
    detail:
      'Download a single Level 2 tarball directly from ISSDC via L2 / Download Level 2, or check multiple rows / Queue Filtered and open Download Queue for a curl/wget script with MD5 checksums.',
  },
  {
    step: '5',
    title: 'Read disclaimer.txt first',
    detail:
      'After extracting the Level 2 package, inspect disclaimer.txt (and README.txt) at the top of the uvit/ directory for observation-specific pipeline notices and exposure summaries.',
  },
  {
    step: '6',
    title: 'Start with A_*_l2img.fits',
    detail:
      'For ordinary imaging and aperture photometry, start with the astronomical-frame A_*_l2img.fits image inside data_products/FUV_data/ or NUV_data/.',
  },
];

const DIRECTORY_TREE = `LEVL2AS1UVT<YYYYMMDD><OBSID>.tar_V<L1>.7.gz
└── <YYYYMMDD>_<OBSID>_level2/uvit/
  ├── data_products/                # Recommended science outputs
  │   ├── FUV_data/                 # *_l2img/err/exp/ce.fits
  │   ├── NUV_data/                 # *_l2img/err/exp/ce.fits
  │   └── VIS_data/                 # *_l2ql.fits (quick-look)
  ├── subsidiary_data_and_information/
  │   ├── combining_process_information/
  │   │   ├── astrometry_error_vector_plots/
  │   │   ├── curvit_plots/
  │   │   └── logs/combining.log
  │   └── episode_data/
  ├── README.txt                    # Summary notes & layout
  ├── disclaimer.txt                # Observation-specific notices
  └── *_dqr.xml`;

const VALID_SLUGS = new Set<string>(GUIDE_SECTIONS.map((s) => s.slug));

function scrollToSectionElement(slug: string, behavior: ScrollBehavior = 'smooth') {
  const el = document.getElementById(`guide-${slug}`);
  if (el) {
    el.scrollIntoView({ behavior, block: 'start' });
  }
}

export const Level2Guide: React.FC<Level2GuideProps> = ({ onBackToCatalog }) => {
  const [activeSlug, setActiveSlug] = useState<GuideSectionSlug>(() => {
    if (typeof window === 'undefined') return 'quick-start';
    const fromHash = getGuideSectionFromHash(window.location.hash);
    return fromHash && VALID_SLUGS.has(fromHash) ? (fromHash as GuideSectionSlug) : 'quick-start';
  });

  useEffect(() => {
    const initial = getGuideSectionFromHash(window.location.hash);
    if (initial && VALID_SLUGS.has(initial)) {
      setActiveSlug(initial as GuideSectionSlug);
      requestAnimationFrame(() => scrollToSectionElement(initial, 'auto'));
    }

    const onHashChange = () => {
      const slug = getGuideSectionFromHash(window.location.hash);
      if (slug && VALID_SLUGS.has(slug)) {
        setActiveSlug(slug as GuideSectionSlug);
        scrollToSectionElement(slug, 'smooth');
      } else if (window.location.hash === '#guide') {
        setActiveSlug('quick-start');
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const elements = GUIDE_SECTIONS.map((s) => document.getElementById(`guide-${s.slug}`)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const slug = visible[0].target.id.replace(/^guide-/, '');
          if (VALID_SLUGS.has(slug)) {
            setActiveSlug(slug as GuideSectionSlug);
          }
        }
      },
      { rootMargin: '-128px 0px -65% 0px', threshold: 0 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleNavigateSection = (e: React.MouseEvent<HTMLAnchorElement>, slug: GuideSectionSlug) => {
    e.preventDefault();
    const targetHash = `#guide/${slug}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
    setActiveSlug(slug);
    scrollToSectionElement(slug, 'smooth');
  };

  return (
    <article className="space-y-5 pb-10">
      {/* Compact Guide Header */}
      <section className="border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#00617E] hover:text-[#00455A] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Observations
          </button>
          <span className="font-mono text-xs text-[#4A6270]">
            AstroSat UVIT · Data Release v7 (Pipeline v7)
          </span>
        </div>

        <div className="space-y-1.5 max-w-4xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#141E26] [text-wrap:balance]">
            UVIT Level 2 Science Data Guide
          </h1>
          <p className="text-sm text-[#2C3E4A] leading-relaxed">
            Practical onboarding and reference guide for discovering and working with regenerated AstroSat UVIT Level 2 (DR v7) products—covering quick-start search and batch download, file selection, naming conventions, filters, photometry calibration, quality metrics, caveats, and publication citation.
          </p>
        </div>
      </section>

      {/* Sticky Section Navigation (Desktop sticky below 60px+1px Header) */}
      <nav
        aria-label="Guide sections"
        className="md:sticky md:top-[61px] z-20 border border-[#9BB4C0] bg-white/95 backdrop-blur-xs px-3 py-2.5 shadow-xs"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {GUIDE_SECTIONS.map((sec) => {
            const active = activeSlug === sec.slug;
            return (
              <a
                key={sec.slug}
                href={`#guide/${sec.slug}`}
                onClick={(e) => handleNavigateSection(e, sec.slug)}
                aria-current={active ? 'location' : undefined}
                className={`border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#00617E] bg-[#00617E] text-white'
                    : 'border-[#B7CCD6] bg-[#F7FBFD] text-[#00617E] hover:border-[#00617E] hover:bg-[#EBF3F7]'
                }`}
              >
                {sec.label}
              </a>
            );
          })}
        </div>
      </nav>

      {/* Quick Start Section */}
      <section
        id="guide-quick-start"
        className="scroll-mt-20 md:scroll-mt-32 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="border-b border-[#D1E0E7] pb-3 space-y-2">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            Quick Start — Using UVIT Level 2 data
          </h2>
          <div className="border-l-4 border-[#A75000] bg-[#FFF9F4] px-3.5 py-2.5 flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#A75000] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-[#141E26] leading-relaxed">
              <strong>This portal is for data discovery.</strong> The actual UVIT data products are hosted and distributed by{' '}
              <a
                href={ISSDC_DATA_BASE}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#00617E] hover:underline"
              >
                ISSDC
              </a>
              .
            </p>
          </div>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {QUICK_START_STEPS.map((item) => (
            <li
              key={item.step}
              className="border border-[#B7CCD6] bg-[#F7FBFD] p-3.5 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center bg-[#00617E] font-mono text-xs font-bold text-white shrink-0">
                  {item.step}
                </span>
                <span className="text-sm font-bold text-[#141E26]">{item.title}</span>
              </div>
              <p className="text-sm text-[#2C3E4A] leading-relaxed">{item.detail}</p>
            </li>
          ))}
        </ol>

        <div className="border border-[#B7CCD6] bg-[#EBF3F7] px-4 py-3 text-sm text-[#233844] leading-relaxed">
          <strong className="text-[#004A61]">Downloading several observations:</strong> Select checkboxes in the catalog table or click{' '}
          <span className="font-semibold">Queue Filtered</span>, then open{' '}
          <span className="font-semibold">Download Queue</span> in the top bar to copy or download a resumable{' '}
          <code className="font-mono text-xs bg-white px-1 py-0.5 border border-[#B7CCD6]">curl</code> /{' '}
          <code className="font-mono text-xs bg-white px-1 py-0.5 border border-[#B7CCD6]">wget</code> bash script with automatic{' '}
          <code className="font-mono text-xs bg-white px-1 py-0.5 border border-[#B7CCD6]">md5sum</code> checks, or click{' '}
          <span className="font-semibold">Export CSV</span> for a spreadsheet containing ISSDC URLs and checksums.
        </div>
      </section>

      {/* Section 1: Which File Do I Need? & Package Structure */}
      <section
        id="guide-files"
        className="scroll-mt-20 md:scroll-mt-32 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            1. Which File Do I Need? &amp; Package Structure
          </h2>
          <p className="mt-1 text-sm text-[#4A6270] leading-relaxed">
            Archive tarballs follow <code className="font-mono text-xs text-[#141E26]">LEVL2AS1UVT&lt;YYYYMMDD&gt;&lt;OBSID&gt;.tar_V&lt;L1&gt;.7.gz</code>, where the <code className="font-mono text-xs text-[#141E26]">.7</code> suffix denotes DR v7 regeneration.
          </p>
        </div>

        <div className="border-l-4 border-[#00617E] bg-[#EBF3F7] px-4 py-3 text-sm font-semibold text-[#004A61]">
          For most imaging users, the astronomical-frame <code className="font-mono text-xs bg-white px-1.5 py-0.5 border border-[#8CB9CB]">A_</code> products are the ones to start with.
        </div>

        <div className="overflow-x-auto border border-[#B7CCD6]">
          <table className="w-full text-left">
            <thead className="border-b border-[#B7CCD6] bg-[#EBF3F7] text-[13px] text-[#233844]">
              <tr>
                <th className="px-3 py-2.5 font-mono font-semibold whitespace-nowrap">Filename Pattern</th>
                <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Channel</th>
                <th className="px-3 py-2.5 font-semibold">Contents &amp; Typical Use</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE7ED] bg-white text-sm text-[#141E26]">
              <tr className="bg-[#F7FBFD]/60">
                <td className="px-3 py-2.5 font-mono text-[13px] font-bold text-[#00617E] whitespace-nowrap align-top">
                  A_*_l2img.fits
                </td>
                <td className="px-3 py-2.5 font-mono text-[13px] whitespace-nowrap align-top">FUV / NUV</td>
                <td className="px-3 py-2.5 leading-relaxed">
                  <strong>Astronomical-coordinate Level 2 image (normal starting point for imaging &amp; photometry).</strong>{' '}
                  4800 × 4800 sub-pixels (1 sub-px = 1/8 detector px); drift-, distortion-, and flat-field-corrected count rate (counts s⁻¹).
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-mono text-[13px] font-bold text-[#00617E] whitespace-nowrap align-top">
                  A_*_l2err.fits
                </td>
                <td className="px-3 py-2.5 font-mono text-[13px] whitespace-nowrap align-top">FUV / NUV</td>
                <td className="px-3 py-2.5 leading-relaxed">
                  Associated 1σ count-rate uncertainty image (4800 × 4800 sub-pixels, counts s⁻¹) for photometric error estimation.
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-mono text-[13px] font-bold text-[#00617E] whitespace-nowrap align-top">
                  A_*_l2exp.fits
                </td>
                <td className="px-3 py-2.5 font-mono text-[13px] whitespace-nowrap align-top">FUV / NUV</td>
                <td className="px-3 py-2.5 leading-relaxed">
                  Combined effective exposure map (4800 × 4800 sub-pixels, seconds) giving per-pixel integration time across combined episodes.
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-mono text-[13px] font-bold text-[#00617E] whitespace-nowrap align-top">
                  A_*_l2ce.fits
                </td>
                <td className="px-3 py-2.5 font-mono text-[13px] whitespace-nowrap align-top">FUV / NUV</td>
                <td className="px-3 py-2.5 leading-relaxed">
                  Time-ordered photon-event list binary table with calibrated sky coordinates and timestamps; useful for time-domain work or custom event-level analysis.
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-mono text-[13px] font-bold text-[#A75000] whitespace-nowrap align-top">
                  *_l2ql.fits
                </td>
                <td className="px-3 py-2.5 font-mono text-[13px] whitespace-nowrap align-top">VIS</td>
                <td className="px-3 py-2.5 leading-relaxed">
                  Optical quick-look / aspect-related product inside <code className="font-mono text-xs">VIS_data/</code> (1800 × 1800 px rescaled from 512 × 512 frames). Intended for aspect/visual inspection only—<strong>not a calibrated UV science image</strong>.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#00617E]">
              Extracted Tarball Layout
            </div>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[#141E26]">
              {DIRECTORY_TREE}
            </pre>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="border border-[#8CB9CB] bg-[#EBF3F7] p-4 space-y-1">
              <div className="font-mono text-xs font-bold text-[#004A61]">
                A_ Prefix — Astronomical / Sky Frame (ICRS)
              </div>
              <p className="text-sm text-[#233844] leading-relaxed">
                Recommended for most science. Celestial North is UP and East is LEFT (RA/Dec aligned with image axes), with astrometry.
              </p>
            </div>
            <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1">
              <div className="font-mono text-xs font-bold text-[#141E26]">
                I_ Prefix — Instrument / Detector Frame
              </div>
              <p className="text-sm text-[#2C3E4A] leading-relaxed">
                Preserves the detector orientation of the reference episode, with astrometry. Useful when detector-axis orientation matters (e.g., slitless gratings).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Filename Decoder & Window Modes */}
      <section
        id="guide-modes"
        className="scroll-mt-20 md:scroll-mt-32 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            2. Filename Convention &amp; Detector Window Modes
          </h2>
          <p className="mt-1 text-sm text-[#4A6270] leading-relaxed">
            Every combined Level 2 FITS file encodes the observation ID, detector channel, readout mode, window size, filter slot, and coordinate frame in its filename.
          </p>
        </div>

        <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">
            Example Filename Anatomy
          </div>
          <div className="overflow-x-auto font-mono text-xs sm:text-sm font-semibold text-[#141E26] whitespace-nowrap">
            <span className="text-[#00617E]">AS1</span>
            <span>A01_123T01_0123456789</span>
            <span className="text-[#4A6270]">uvt</span>
            <span className="text-[#00617E]">F</span>
            <span className="text-[#4A6270]">II</span>
            <span className="text-[#A75000]">PC</span>
            <span className="text-[#00617E]">00</span>
            <span className="text-[#A75000]">F4</span>
            <span className="text-[#00617E]">A</span>
            <span>_l2img.fits</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-1">
            {FILENAME_TOKENS.map((item) => (
              <div key={item.token} className="border border-[#D1E0E7] bg-white px-2.5 py-2 space-y-0.5">
                <div className="font-mono text-xs font-bold text-[#00617E]">{item.token}</div>
                <div className="text-xs text-[#2C3E4A] leading-snug">{item.meaning}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">
            UV Detector Window Modes &amp; Nominal Frame Rates
          </div>
          <div className="overflow-x-auto border border-[#B7CCD6]">
            <table className="w-full text-left text-[13px] tabular-nums">
              <thead className="border-b border-[#B7CCD6] bg-[#EBF3F7] text-[#233844]">
                <tr>
                  <th className="px-3 py-2 font-mono font-semibold">Mode Code</th>
                  <th className="px-3 py-2 font-mono font-semibold">Detector Window</th>
                  <th className="px-3 py-2 font-mono font-semibold text-right">Frame Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE7ED] bg-white text-[#141E26]">
                {WINDOW_MODES.map((w) => (
                  <tr key={w.code}>
                    <td className="px-3 py-2 font-mono font-bold text-[#00617E]">{w.code}</td>
                    <td className="px-3 py-2 font-mono">{w.box} px</td>
                    <td className="px-3 py-2 font-mono text-right">{w.rateHz}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Filters & Plate Scales */}
      <section
        id="guide-filters"
        className="scroll-mt-20 md:scroll-mt-32 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            3. Filters &amp; Plate Scales
          </h2>
          <p className="mt-1 text-sm text-[#4A6270] leading-relaxed">
            FITS headers record both legacy (<code className="font-mono text-xs text-[#141E26]">FILNAMEO</code>) and standard (<code className="font-mono text-xs text-[#141E26]">FILNAMEN</code>) filter names.
          </p>
        </div>

        <div className="overflow-x-auto border border-[#B7CCD6]">
          <table className="w-full text-left text-[13px] tabular-nums">
            <thead className="border-b border-[#B7CCD6] bg-[#EBF3F7] text-[#233844]">
              <tr>
                <th className="px-3 py-2 font-mono font-semibold">Portal Code</th>
                <th className="px-3 py-2 font-mono font-semibold">Channel</th>
                <th className="px-3 py-2 font-mono font-semibold">Old Name (FILNAMEO)</th>
                <th className="px-3 py-2 font-mono font-semibold">New Name (FILNAMEN)</th>
                <th className="px-3 py-2 font-mono font-semibold text-right">λ_mean</th>
                <th className="px-3 py-2 font-mono font-semibold text-right">Δλ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE7ED] bg-white text-[#141E26]">
              {UVIT_FILTER_SPECS.map((f) => (
                <tr key={f.code}>
                  <td className="px-3 py-2 font-mono font-bold text-[#00617E] whitespace-nowrap">{f.code}</td>
                  <td className="px-3 py-2 font-mono whitespace-nowrap">{f.channel}</td>
                  <td className="px-3 py-2 font-mono whitespace-nowrap">{f.oldName}</td>
                  <td className="px-3 py-2 font-mono font-semibold whitespace-nowrap">{f.newName ?? '—'}</td>
                  <td className="px-3 py-2 font-mono text-right whitespace-nowrap">
                    {f.lambdaEffNm !== null ? `${f.lambdaEffNm.toFixed(1)} nm` : '—'}
                  </td>
                  <td className="px-3 py-2 font-mono text-right whitespace-nowrap">
                    {f.bandwidthNm !== null ? `${f.bandwidthNm.toFixed(1)} nm` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">
            DR v7 Fixed UV Plate Scales (Identical on X and Y Axes)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
            <div className="border border-[#D1E0E7] bg-white px-3 py-2">
              <div className="text-[11px] text-[#4A6270]">All FUV Filters</div>
              <div className="mt-0.5 font-semibold text-[#141E26]">0.41686&Prime; / sub-px</div>
            </div>
            <div className="border border-[#D1E0E7] bg-white px-3 py-2">
              <div className="text-[11px] text-[#4A6270]">NUV (exc. N242W, N219M)</div>
              <div className="mt-0.5 font-semibold text-[#141E26]">0.41726&Prime; / sub-px</div>
            </div>
            <div className="border border-[#D1E0E7] bg-white px-3 py-2">
              <div className="text-[11px] text-[#4A6270]">NUV-F1 (N242W / Silica-1)</div>
              <div className="mt-0.5 font-semibold text-[#141E26]">0.41733&Prime; / sub-px</div>
            </div>
            <div className="border border-[#D1E0E7] bg-white px-3 py-2">
              <div className="text-[11px] text-[#4A6270]">NUV-F2 (N219M / NUVB15)</div>
              <div className="mt-0.5 font-semibold text-[#A75000]">0.41944&Prime; / sub-px</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Photometry & Calibration */}
      <section
        id="guide-calibration"
        className="scroll-mt-20 md:scroll-mt-32 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            4. Photometry &amp; Calibration
          </h2>
          <p className="mt-1 text-sm text-[#4A6270] leading-relaxed">
            Level 2 science images record count-rate units rather than flux-calibrated quantities.
          </p>
        </div>

        <div className="space-y-3 text-sm text-[#2C3E4A] leading-relaxed max-w-4xl">
          <p>
            UVIT Level 2 FUV and NUV science images (<code className="font-mono text-xs text-[#141E26]">*_l2img.fits</code>) contain drift-, distortion-, and flat-field-corrected count rates in <code className="font-mono text-xs text-[#141E26]">counts s⁻¹</code>. Converting measured count rates into AB magnitudes or physical flux units requires applying the appropriate UVIT instrument calibration.
          </p>
          <p>
            Before extracting final magnitudes, fluxes, or upper limits, consult the published UVIT calibration documentation and DR v7 release notes for:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-sm text-[#2C3E4A]">
            <li>Filter zero points (AB magnitude system)</li>
            <li>Count-rate-to-flux unit conversion factors</li>
            <li>Point-spread function (PSF) characterization and aperture corrections</li>
            <li>Detector sensitivity and filter calibration updates</li>
            <li>Bright-source effects such as coincidence loss and saturation</li>
          </ul>
        </div>

        <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#00617E]">
            Key Calibration References
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm text-[#2C3E4A] leading-relaxed">
            <div className="border border-[#D1E0E7] bg-white p-3.5 space-y-1.5">
              <div className="font-semibold text-[#141E26]">
                Tandon et al. 2020, AJ, 159, 158
              </div>
              <div>
                <a
                  href="https://doi.org/10.3847/1538-3881/ab72a3"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-baseline gap-1 font-medium text-[#00617E] hover:underline"
                >
                  <span>&ldquo;Additional Calibration of the Ultraviolet Imaging Telescope on Board AstroSat&rdquo;</span>
                  <ExternalLink className="h-3 w-3 shrink-0 self-center" aria-hidden="true" />
                </a>
              </div>
              <div className="font-mono text-xs text-[#3D5563]">
                DOI:{' '}
                <a
                  href="https://doi.org/10.3847/1538-3881/ab72a3"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00617E] hover:underline"
                >
                  10.3847/1538-3881/ab72a3
                </a>
              </div>
              <p className="text-sm text-[#2C3E4A]">
                Recommended for updated photometric zero points, sensitivity, saturation/coincidence-loss calibration, PSF characterization, and flat-field calibration.
              </p>
            </div>

            <div className="border border-[#D1E0E7] bg-white p-3.5 space-y-1.5">
              <div className="font-semibold text-[#141E26]">
                Tandon et al. 2017, AJ, 154, 128
              </div>
              <div>
                <a
                  href="https://doi.org/10.3847/1538-3881/aa8451"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-baseline gap-1 font-medium text-[#00617E] hover:underline"
                >
                  <span>&ldquo;In-orbit Calibrations of the Ultraviolet Imaging Telescope&rdquo;</span>
                  <ExternalLink className="h-3 w-3 shrink-0 self-center" aria-hidden="true" />
                </a>
              </div>
              <div className="font-mono text-xs text-[#3D5563]">
                DOI:{' '}
                <a
                  href="https://doi.org/10.3847/1538-3881/aa8451"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00617E] hover:underline"
                >
                  10.3847/1538-3881/aa8451
                </a>
              </div>
              <p className="text-sm text-[#2C3E4A]">
                Foundational in-orbit calibration reference covering early-mission detector characterization, zero points, and photometric methodology.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Processing Stages & Portal Quality Metrics */}
      <section
        id="guide-metrics"
        className="scroll-mt-20 md:scroll-mt-32 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            5. Processing Stages &amp; Portal Quality Metrics
          </h2>
          <p className="mt-1 text-sm text-[#4A6270] leading-relaxed">
            Key pipeline terminology, FITS header keywords, and archive quality diagnostics.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#00617E]">Frame → Coadd → Combine</div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              Individual frames (~28.72 Hz full-window UV PC or ~1 s VIS IM) are drift-corrected and merged per orbit/episode into a <strong>Coadded image</strong> (one episode). Separate episodes are then registered and <strong>Combined</strong> into final <code className="font-mono text-xs">data_products/</code> images and event lists.
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#00617E]">COMBMETH (Combining Method)</div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              FITS header keyword recording how multi-episode UV shifts were derived: <code className="font-mono text-xs">DEFAULT_METHOD</code> (all events), <code className="font-mono text-xs">ALT_METHOD1</code> (background-filtered for faint UV fields), or <code className="font-mono text-xs">ALT_METHOD2</code> (bright-source selection for gratings and extended sources).
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#00617E]">ASTMETH &amp; Astrometry RMS</div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              <code className="font-mono text-xs">Direct</code> matches UV sources directly against astrometric reference stars (Gaia DR3/DR2 + Tycho-2). When Direct matching fails, <code className="font-mono text-xs">Indirect</code> transfers the VIS astrometric solution onto the UV frame with coarser accuracy. Check <code className="font-mono text-xs">Astrometry RMS</code> in the Observation Inspector and <code className="font-mono text-xs">ASTMETH</code> in FITS headers.
            </p>
          </div>
        </div>
      </section>

      {/* Section 6: Essential Science Caveats */}
      <section
        id="guide-caveats"
        className="scroll-mt-20 md:scroll-mt-32 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            6. Essential Science Caveats
          </h2>
          <p className="mt-1 text-sm text-[#4A6270] leading-relaxed">
            Important operational, astrometric, and calibration warnings to check before running science analysis on UVIT Level 2 files.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="border border-[#A75000] bg-[#FFF9F4] p-4 space-y-1">
            <div className="text-sm font-bold text-[#8C4300]">
              disclaimer.txt inspection
            </div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              Always read the observation-specific <code className="font-mono text-xs">disclaimer.txt</code> inside each Level 2 package. It records pipeline warnings alongside Scheduled, Level 1, and Level 2 exposure times, FUV hot-pixel masking, centroid-gap losses, exposure-map or scattered-light artefacts, ~1 s MJD timing precision, and any TCT absolute-timing issues.
            </p>
          </div>

          <div className="border border-[#A75000] bg-[#FFF9F4] p-4 space-y-1">
            <div className="text-sm font-bold text-[#8C4300]">
              Bright-source saturation &amp; coincidence loss
            </div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              UVIT photon-counting detectors (FUV and NUV) experience coincidence loss and saturation for bright UV sources.
            </p>
          </div>

          <div className="border border-[#A75000] bg-[#FFF9F4] p-4 space-y-1">
            <div className="text-sm font-bold text-[#8C4300]">
              Episode-wise products lack calibrated astrometry
            </div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              Pipeline astrometry is not carried out on episode-wise files under <code className="font-mono text-xs">subsidiary_data_and_information/episode_data/</code>, so their astrometry can be substantially offset. Always use the combined science products under <code className="font-mono text-xs">data_products/</code>.
            </p>
          </div>

          <div className="border border-[#A75000] bg-[#FFF9F4] p-4 space-y-1">
            <div className="text-sm font-bold text-[#8C4300]">
              VIS quick-look images are not calibrated science images
            </div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              VIS products (<code className="font-mono text-xs">VIS_data/*_l2ql.fits</code>) reflect the optical channel used primarily for spacecraft drift and aspect tracking and are not photometrically calibrated science images. Minor dark-spot processing artefacts may also appear near bright optical sources.
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1">
            <div className="text-sm font-bold text-[#141E26]">
              Direct vs. Indirect astrometric solutions
            </div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              Astrometric quality differs between <code className="font-mono text-xs">Direct</code> solutions (matched directly using UV sources against astrometric catalogs) and <code className="font-mono text-xs">Indirect</code> solutions (transformed from the VIS astrometric solution when Direct matching fails). Verify <code className="font-mono text-xs">ASTMETH</code> in the FITS header and mode-wise <code className="font-mono text-xs">Astrometry RMS</code> in the Observation Inspector.
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1">
            <div className="text-sm font-bold text-[#141E26]">
              NUV channel unavailability (ended 30 March 2018)
            </div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              The NUV channel operated during the early part of the AstroSat mission and became unavailable on <strong>30 March 2018</strong> during a detector reset operation. Archival NUV observations from before that date remain available in the archive alongside FUV and VIS observations.
            </p>
          </div>

          <div className="md:col-span-2 border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1">
            <div className="text-sm font-bold text-[#141E26]">
              N219M (NUVB15) plate scale &amp; astrometric RMS
            </div>
            <p className="text-sm text-[#2C3E4A] leading-relaxed">
              Because N219M introduces slight optical power, its plate scale is slightly larger (<code className="font-mono text-xs">0.41944&Prime;/sub-px</code>) and its typical astrometric RMS is noticeably higher than that of other UV filters.
            </p>
          </div>
        </div>
      </section>

      {/* Section 7: Using UVIT Data in a Publication */}
      <section
        id="guide-citation"
        className="scroll-mt-20 md:scroll-mt-32 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            7. Using UVIT Data in a Publication
          </h2>
          <p className="mt-1 text-sm text-[#4A6270] leading-relaxed">
            Recommended citation and archival attribution references when publishing results from AstroSat UVIT Level 2 data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[#2C3E4A] leading-relaxed">
          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#00617E]">
              Data Release &amp; Calibration References
            </div>
            <p>
              When using regenerated UVIT Level 2 (DR v7) products, cite <strong>Joseph et al. (2025)</strong>, Journal of Astrophysics and Astronomy, 46, 41, DOI:{' '}
              <a
                href="https://doi.org/10.1007/s12036-025-10069-5"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-[#00617E] hover:underline"
              >
                10.1007/s12036-025-10069-5
              </a>
              , <em>UVIT data release version 7: Regenerated high-level UVIT data products</em>, along with the published UVIT instrument and calibration literature corresponding to the zero points or other calibration parameters used in your analysis.
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#00617E]">
              Official Data Source &amp; Acknowledgements
            </div>
            <p>
              All UVIT Level 2 data products are hosted and distributed by the <strong>Indian Space Science Data Centre (ISSDC, ISRO)</strong>. Please follow the AstroSat / UVIT / ISSDC acknowledgement wording specified by ISSDC.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D1E0E7] pt-3 text-xs text-[#4A6270]">
          <span>
            Portal note: this site provides metadata search and discovery over ISSDC&apos;s public <code className="font-mono">meta_data/uvit/</code> index.
          </span>
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <a
              href="https://doi.org/10.1007/s12036-025-10069-5"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#00617E] hover:underline"
            >
              <span>Joseph et al. (2025), J. Astrophys. Astron., 46, 41</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <a
              href={ISSDC_DATA_BASE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#00617E] hover:underline"
            >
              <span>ISSDC UVIT Archive</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </article>
  );
};
