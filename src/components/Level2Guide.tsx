import React from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { ISSDC_DATA_BASE, UVIT_FILTER_SPECS } from '../lib/uvit';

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
  { id: 'guide-package', label: 'Package & Products' },
  { id: 'guide-modes', label: 'Filename & Windows' },
  { id: 'guide-filters', label: 'Filters & Plate Scales' },
  { id: 'guide-metrics', label: 'Pipeline & Metrics' },
  { id: 'guide-caveats', label: 'Science Caveats' },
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

export const Level2Guide: React.FC<Level2GuideProps> = ({ onBackToCatalog }) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <article className="space-y-6 pb-8">
      {/* Header & Section Jump Bar */}
      <section className="border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-4">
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
            Concise reference for working with regenerated AstroSat UVIT Level 2 (DR v7) products downloaded from ISSDC—covering tarball contents, FITS file suffixes, coordinate frames, filter assignments, window frame rates, quality metrics, and essential science caveats.
          </p>
        </div>

        <nav
          aria-label="Guide sections"
          className="flex flex-wrap items-center gap-2 border-t border-[#D1E0E7] pt-3"
        >
          {GUIDE_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="border border-[#B7CCD6] bg-[#F7FBFD] px-3 py-1.5 text-xs font-semibold text-[#00617E] hover:border-[#00617E] hover:bg-[#EBF3F7] transition-colors cursor-pointer whitespace-nowrap"
            >
              {sec.label}
            </button>
          ))}
        </nav>
      </section>

      {/* Section 1: Package Structure & Science Products */}
      <section id="guide-package" className="scroll-mt-20 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            1. Level 2 Package Structure &amp; FITS Products
          </h2>
          <p className="mt-1 text-xs text-[#4A6270]">
            Archive filenames follow <code className="font-mono text-[#141E26]">LEVL2AS1UVT&lt;YYYYMMDD&gt;&lt;OBSID&gt;.tar_V&lt;L1&gt;.7.gz</code>, where the <code className="font-mono text-[#141E26]">.7</code> suffix denotes DR v7 regeneration.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">
              Extracted Tarball Layout
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#141E26]">
              {DIRECTORY_TREE}
            </pre>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="overflow-x-auto border border-[#B7CCD6]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#B7CCD6] bg-[#EBF3F7] text-[#233844]">
                  <tr>
                    <th className="px-3 py-2 font-mono font-semibold whitespace-nowrap">Suffix</th>
                    <th className="px-3 py-2 font-semibold whitespace-nowrap">Channel</th>
                    <th className="px-3 py-2 font-semibold">Format &amp; Units</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE7ED] bg-white text-[#141E26]">
                  <tr>
                    <td className="px-3 py-2 font-mono font-semibold text-[#00617E] whitespace-nowrap">*_l2img.fits</td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap">FUV / NUV</td>
                    <td className="px-3 py-2">
                      4800 × 4800 sub-pixels (1 sub-px = 1/8 detector px); drift-, distortion-, and flat-field-corrected count rate (counts s⁻¹).
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-mono font-semibold text-[#00617E] whitespace-nowrap">*_l2err.fits</td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap">FUV / NUV</td>
                    <td className="px-3 py-2">4800 × 4800 sub-pixel 1σ count-rate uncertainty image (counts s⁻¹).</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-mono font-semibold text-[#00617E] whitespace-nowrap">*_l2exp.fits</td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap">FUV / NUV</td>
                    <td className="px-3 py-2">4800 × 4800 sub-pixel combined effective exposure map (seconds).</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-mono font-semibold text-[#00617E] whitespace-nowrap">*_l2ce.fits</td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap">FUV / NUV</td>
                    <td className="px-3 py-2">
                      Time-ordered photon events binary table with astrometrically calibrated coordinates and timestamps.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-mono font-semibold text-[#A75000] whitespace-nowrap">*_l2ql.fits</td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap">VIS</td>
                    <td className="px-3 py-2">
                      1800 × 1800 px image rescaled from 512 × 512 optical quick-look frames. Aspect/quick-look only (no photometric calibration).
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="border border-[#8CB9CB] bg-[#EBF3F7] p-3.5 space-y-1">
                <div className="font-mono text-xs font-bold text-[#004A61]">
                  A_ Prefix — Astronomical / Sky (ICRS)
                </div>
                <p className="text-xs text-[#233844] leading-relaxed">
                  Recommended for most science. Celestial North is UP and East is LEFT (RA/Dec aligned with image axes), with astrometry.
                </p>
              </div>
              <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-3.5 space-y-1">
                <div className="font-mono text-xs font-bold text-[#141E26]">
                  I_ Prefix — Instrument / Detector Frame
                </div>
                <p className="text-xs text-[#2C3E4A] leading-relaxed">
                  Preserves the detector orientation of the reference episode, with astrometry.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Filename Decoder & Window Modes */}
      <section id="guide-modes" className="scroll-mt-20 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            2. Filename Convention &amp; Detector Window Modes
          </h2>
          <p className="mt-1 text-xs text-[#4A6270]">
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
                <div className="text-[11px] text-[#2C3E4A] leading-snug">{item.meaning}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#00617E]">
            UV Detector Window Modes &amp; Nominal Frame Rates
          </div>
          <div className="overflow-x-auto border border-[#B7CCD6]">
            <table className="w-full text-left text-xs tabular-nums">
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

      {/* Section 3: Filter Wheels & Fixed Plate Scales */}
      <section id="guide-filters" className="scroll-mt-20 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            3. Filter Wheel Assignments &amp; Plate Scales
          </h2>
          <p className="mt-1 text-xs text-[#4A6270]">
            FITS headers record both legacy (<code className="font-mono text-[#141E26]">FILNAMEO</code>) and standard (<code className="font-mono text-[#141E26]">FILNAMEN</code>) filter names.
          </p>
        </div>

        <div className="overflow-x-auto border border-[#B7CCD6]">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="border-b border-[#B7CCD6] bg-[#EBF3F7] text-[#233844]">
              <tr>
                <th className="px-3 py-2 font-mono font-semibold">Portal Code</th>
                <th className="px-3 py-2 font-mono font-semibold">Channel</th>
                <th className="px-3 py-2 font-mono font-semibold">Old Name (FILNAMEO)</th>
                <th className="px-3 py-2 font-mono font-semibold">New Name (FILNAMEN)</th>
                <th className="px-3 py-2 font-mono font-semibold text-right">λ_eff</th>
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

      {/* Section 4: Processing Terms & Portal Metrics */}
      <section id="guide-metrics" className="scroll-mt-20 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            4. Processing Stages &amp; Portal Quality Metrics
          </h2>
          <p className="mt-1 text-xs text-[#4A6270]">
            Key pipeline terminology, FITS header keywords, and archive quality diagnostics.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#00617E]">Frame → Coadd → Combine</div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              Individual frames (~28.72 Hz full-window UV PC or ~1 s VIS IM) are drift-corrected and merged per orbit/dwell into a <strong>Coadded image</strong> (one episode). Separate episodes are then registered and <strong>Combined</strong> into final <code className="font-mono">data_products/</code> images and event lists.
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#00617E]">COMBMETH (Combining Method)</div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              FITS header keyword recording how multi-episode UV shifts were derived: <code className="font-mono">DEFAULT_METHOD</code> (all events), <code className="font-mono">ALT_METHOD1</code> (background-filtered for faint UV fields), or <code className="font-mono">ALT_METHOD2</code> (bright-source selection for gratings and extended sources).
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#00617E]">ASTMETH &amp; Astrometry RMS</div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              <code className="font-mono">Direct</code> matches UV sources directly against Gaia DR3/DR2 + Tycho-2 (typical RMS &lt; 1&Prime;). <code className="font-mono">Indirect</code> transforms the VIS astrometric solution onto the UV frame when Direct method fails (errors up to ~5&Prime;).
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#00617E]">combining_r (R) &amp; SEER_1 / SEER_2</div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              <code className="font-mono">R = (max(C) − min(C)) / mean(C)</code> checks flux consistency across episodes for bright stars (R ≥ 0.3 triggers manual QA, though intrinsic variability or field-edge losses can also raise R). <code className="font-mono">SEER</code> (r = 2.5 vs r = 5.0 sub-px encircled energy ratio) tracks PSF sharpness (~0.68 FUV, ~0.70 NUV nominal).
            </p>
          </div>
        </div>
      </section>

      {/* Section 5: Essential Science Caveats */}
      <section id="guide-caveats" className="scroll-mt-20 border border-[#9BB4C0] bg-white p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#D1E0E7] pb-3">
          <h2 className="font-display text-xl font-bold tracking-wide text-[#141E26]">
            5. Essential Science Caveats
          </h2>
          <p className="mt-1 text-xs text-[#4A6270]">
            Important operational and calibration notes before running photometry or astrometry on UVIT Level 2 files.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="border border-[#A75000] bg-[#FFF9F4] p-4 space-y-1">
            <div className="text-xs font-bold text-[#8C4300]">
              Episode-wise products lack calibrated astrometry
            </div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              Pipeline astrometry is not carried out on episode-wise products, so their astrometry could be really bad. Always use the combined science products under <code className="font-mono">data_products/</code>.
            </p>
          </div>

          <div className="border border-[#A75000] bg-[#FFF9F4] p-4 space-y-1">
            <div className="text-xs font-bold text-[#8C4300]">
              VIS quick-look images are not photometrically calibrated
            </div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              <code className="font-mono">VIS_data/*_l2ql.fits</code> images are intended solely for visual inspection and aspect reference. Minor processing artefacts may also appear as dark spots near bright optical sources.
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1">
            <div className="text-xs font-bold text-[#141E26]">
              NUV channel end of operations (August 2018)
            </div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              The UVIT NUV detector ceased operating in August 2018, leaving roughly three years of NUV archival observations alongside continuing FUV and VIS coverage.
            </p>
          </div>

          <div className="border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1">
            <div className="text-xs font-bold text-[#141E26]">
              N219M (NUVB15) plate scale &amp; astrometric RMS
            </div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              Because N219M introduces slight optical power, its plate scale is slightly larger (<code className="font-mono">0.41944&Prime;/sub-px</code>) and its typical astrometric RMS is more than twice that of other UV filters.
            </p>
          </div>

          <div className="md:col-span-2 border border-[#B7CCD6] bg-[#F7FBFD] p-4 space-y-1">
            <div className="text-xs font-bold text-[#141E26]">
              disclaimer.txt inspection
            </div>
            <p className="text-xs text-[#2C3E4A] leading-relaxed">
              Always review the observation-specific <code className="font-mono">disclaimer.txt</code> included in each tarball. It reports Scheduled, Level 1, and Level 2 exposure times alongside dataset-specific notices on FUV hot-pixel masking, centroid-gap losses, exposure-map or scattered-light artefacts, ~1 s MJD timing precision, and any TCT absolute-timing errors.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D1E0E7] pt-3 text-xs text-[#4A6270]">
          <span>Primary documentation references for UVIT DR v7</span>
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <a
              href="https://arxiv.org/html/2504.00982v1"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#00617E] hover:underline"
            >
              <span>Joseph et al. (2025) DR v7 Paper</span>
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
