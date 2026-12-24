export interface UvitFileInfo {
  fn: string;
  sz: number;
  mb: number;
  md5: string;
  ver: string;
  sw: string;
  rel: string;
}

export interface UvitModeDetail {
  exp_time_in_seconds?: number;
  num_episodes?: number;
  seer_source_1?: number;
  seer_source_2?: number;
  astrometry_rms_in_arcsec?: number;
  combining_r?: number;
}

export interface UvitObservation {
  id: string;
  prop: string;
  pi: string;
  tid: string;
  src: string;
  ra: number;
  dec: number;
  t0: string;
  t1: string;
  ch: string;
  modesStr: string;
  l2Time: Record<string, number>;
  suffix: string;
  modes: Record<string, UvitModeDetail>;
  l2?: UvitFileInfo;
}

export interface ArchivePayload {
  generatedAt: string;
  sourceUrl: string;
  count: number;
  observations: UvitObservation[];
}

export interface ConeSearch {
  ra: number;
  dec: number;
  radiusArcmin: number;
}

export interface FilterCriteria {
  query: string;
  channels: ('FUV' | 'NUV' | 'VIS')[];
  filterCode: string;
  year: string;
  cone: ConeSearch | null;
}

export type SortField =
  | 't0'
  | 'src'
  | 'id'
  | 'ra'
  | 'fuvExp'
  | 'nuvExp'
  | 'l2Size'
  | 'separation';

export type SortDirection = 'asc' | 'desc';

export interface QueuedFile {
  obsId: string;
  sourceName: string;
  filename: string;
  url: string;
  sizeBytes: number;
  md5: string;
}

export interface ResolvedTarget {
  query: string;
  canonicalName: string;
  ra: number;
  dec: number;
  objectType?: string;
  resolver: 'SIMBAD/NED' | 'Offline Alias';
}

export interface UvitFilterSpec {
  code: string;
  channel: 'FUV' | 'NUV' | 'VIS';
  slot: string;
  oldName: string;
  newName: string | null;
  name: string;
  lambdaEffNm: number | null;
  bandwidthNm: number | null;
  notes: string;
}

export const ISSDC_DATA_BASE = 'https://data.issdc.gov.in/as1/data/uvit/';
export const ISSDC_METADATA_URL = 'https://data.issdc.gov.in/as1/meta_data/uvit/';
export const SESAME_BASE_URL = 'https://cds.unistra.fr/cgi-bin/nph-sesame/-oI/SNV?';

export const UVIT_FILTER_SPECS: UvitFilterSpec[] = [
  { code: 'FUV-F1', channel: 'FUV', slot: 'F1', oldName: 'CaF2-1', newName: 'F148W', name: 'F148W (CaF2-1)', lambdaEffNm: 148.1, bandwidthNm: 50.0, notes: 'Broadband far-UV' },
  { code: 'FUV-F2', channel: 'FUV', slot: 'F2', oldName: 'BaF2', newName: 'F154W', name: 'F154W (BaF2)', lambdaEffNm: 154.1, bandwidthNm: 38.0, notes: 'Suppresses geocoronal O I 130.4 nm' },
  { code: 'FUV-F3', channel: 'FUV', slot: 'F3', oldName: 'Sapphire', newName: 'F169M', name: 'F169M (Sapphire)', lambdaEffNm: 160.8, bandwidthNm: 29.0, notes: 'Medium-band far-UV' },
  { code: 'FUV-F4', channel: 'FUV', slot: 'F4', oldName: 'Grating-1', newName: null, name: 'Grating-1', lambdaEffNm: null, bandwidthNm: null, notes: 'Slitless spectroscopy (dispersed)' },
  { code: 'FUV-F5', channel: 'FUV', slot: 'F5', oldName: 'Silica', newName: 'F172M', name: 'F172M (Silica)', lambdaEffNm: 171.7, bandwidthNm: 12.5, notes: 'Long-wavelength FUV passband' },
  { code: 'FUV-F6', channel: 'FUV', slot: 'F6', oldName: 'Grating-2', newName: null, name: 'Grating-2', lambdaEffNm: null, bandwidthNm: null, notes: 'Orthogonal slitless FUV grating' },
  { code: 'FUV-F7', channel: 'FUV', slot: 'F7', oldName: 'CaF2-2', newName: 'F148Wa', name: 'F148Wa (CaF2-2)', lambdaEffNm: 148.5, bandwidthNm: 50.0, notes: 'Secondary CaF2 broadband' },
  { code: 'NUV-F1', channel: 'NUV', slot: 'F1', oldName: 'Silica-1', newName: 'N242W', name: 'N242W (Silica-1)', lambdaEffNm: 241.8, bandwidthNm: 78.5, notes: 'Broadband near-UV' },
  { code: 'NUV-F2', channel: 'NUV', slot: 'F2', oldName: 'NUVB15', newName: 'N219M', name: 'N219M (NUVB15)', lambdaEffNm: 219.6, bandwidthNm: 27.0, notes: '2175 Å dust bump band' },
  { code: 'NUV-F3', channel: 'NUV', slot: 'F3', oldName: 'NUVB13', newName: 'N245M', name: 'N245M (NUVB13)', lambdaEffNm: 244.7, bandwidthNm: 28.0, notes: 'Medium-band near-UV' },
  { code: 'NUV-F4', channel: 'NUV', slot: 'F4', oldName: 'Grating', newName: null, name: 'Grating', lambdaEffNm: null, bandwidthNm: null, notes: 'Slitless NUV spectroscopy' },
  { code: 'NUV-F5', channel: 'NUV', slot: 'F5', oldName: 'NUVB4', newName: 'N263M', name: 'N263M (NUVB4)', lambdaEffNm: 263.2, bandwidthNm: 27.5, notes: 'Medium-band near-UV' },
  { code: 'NUV-F6', channel: 'NUV', slot: 'F6', oldName: 'NUVN2', newName: 'N279N', name: 'N279N (NUVN2)', lambdaEffNm: 279.2, bandwidthNm: 9.0, notes: 'Mg II narrowband' },
  { code: 'NUV-F7', channel: 'NUV', slot: 'F7', oldName: 'Silica-2', newName: 'N242Wa', name: 'N242Wa (Silica-2)', lambdaEffNm: 241.8, bandwidthNm: 78.5, notes: 'Secondary Silica broadband' },
  { code: 'VIS-F1', channel: 'VIS', slot: 'F1', oldName: 'VIS3', newName: 'V461W', name: 'V461W (VIS3)', lambdaEffNm: 461.4, bandwidthNm: 130.0, notes: 'Aspect tracking optical band' },
  { code: 'VIS-F2', channel: 'VIS', slot: 'F2', oldName: 'VIS2', newName: 'V391M', name: 'V391M (VIS2)', lambdaEffNm: 390.9, bandwidthNm: 40.0, notes: 'Primary drift-tracking band' },
  { code: 'VIS-F3', channel: 'VIS', slot: 'F3', oldName: 'VIS1', newName: 'V347M', name: 'V347M (VIS1)', lambdaEffNm: 346.6, bandwidthNm: 40.0, notes: 'U-band optical tracking' },
  { code: 'VIS-F4', channel: 'VIS', slot: 'F4', oldName: 'ND1', newName: 'V435ND', name: 'V435ND (ND1)', lambdaEffNm: 435.4, bandwidthNm: 220.0, notes: 'Neutral density attenuation (bright-star tracking)' },
  { code: 'VIS-F5', channel: 'VIS', slot: 'F5', oldName: 'BK7', newName: 'V420W', name: 'V420W (BK7)', lambdaEffNm: 420.0, bandwidthNm: 220.0, notes: 'Broadband optical aspect tracking' },
];

const LOCAL_TARGET_ALIASES: Record<string, { canonicalName: string; ra: number; dec: number; objectType: string }> = {
  m31: { canonicalName: 'M 31 (Andromeda Galaxy)', ra: 10.684708, dec: 41.26875, objectType: 'AGN' },
  andromeda: { canonicalName: 'M 31 (Andromeda Galaxy)', ra: 10.684708, dec: 41.26875, objectType: 'AGN' },
  andromedagalaxy: { canonicalName: 'M 31 (Andromeda Galaxy)', ra: 10.684708, dec: 41.26875, objectType: 'AGN' },
  lmc: { canonicalName: 'Large Magellanic Cloud', ra: 80.894167, dec: -69.756111, objectType: 'G' },
  largemagellaniccloud: { canonicalName: 'Large Magellanic Cloud', ra: 80.894167, dec: -69.756111, objectType: 'G' },
  smc: { canonicalName: 'Small Magellanic Cloud', ra: 13.158333, dec: -72.800278, objectType: 'G' },
  smallmagellaniccloud: { canonicalName: 'Small Magellanic Cloud', ra: 13.158333, dec: -72.800278, objectType: 'G' },
  m1: { canonicalName: 'M 1 (Crab Nebula)', ra: 83.633083, dec: 22.0145, objectType: 'SNR' },
  crab: { canonicalName: 'M 1 (Crab Nebula)', ra: 83.633083, dec: 22.0145, objectType: 'SNR' },
  crabnebula: { canonicalName: 'M 1 (Crab Nebula)', ra: 83.633083, dec: 22.0145, objectType: 'SNR' },
  m33: { canonicalName: 'M 33 (Triangulum Galaxy)', ra: 23.462042, dec: 30.659942, objectType: 'G' },
  triangulum: { canonicalName: 'M 33 (Triangulum Galaxy)', ra: 23.462042, dec: 30.659942, objectType: 'G' },
  m51: { canonicalName: 'M 51 (Whirlpool Galaxy)', ra: 202.469575, dec: 47.195258, objectType: 'G' },
  whirlpool: { canonicalName: 'M 51 (Whirlpool Galaxy)', ra: 202.469575, dec: 47.195258, objectType: 'G' },
  m81: { canonicalName: 'M 81 (Bode Galaxy)', ra: 148.888221, dec: 69.065295, objectType: 'AGN' },
  m82: { canonicalName: 'M 82 (Cigar Galaxy)', ra: 148.968458, dec: 69.679703, objectType: 'G' },
  m87: { canonicalName: 'M 87 (Virgo A)', ra: 187.705931, dec: 12.391123, objectType: 'AGN' },
  m101: { canonicalName: 'M 101 (Pinwheel Galaxy)', ra: 210.802429, dec: 54.34875, objectType: 'G' },
  m104: { canonicalName: 'M 104 (Sombrero Galaxy)', ra: 189.997633, dec: -11.623054, objectType: 'AGN' },
  sombrero: { canonicalName: 'M 104 (Sombrero Galaxy)', ra: 189.997633, dec: -11.623054, objectType: 'AGN' },
  '3c273': { canonicalName: '3C 273', ra: 187.277915, dec: 2.052388, objectType: 'QSO' },
  omegacen: { canonicalName: 'NGC 5139 (Omega Centauri)', ra: 201.697, dec: -47.479472, objectType: 'GlC' },
  omegacentauri: { canonicalName: 'NGC 5139 (Omega Centauri)', ra: 201.697, dec: -47.479472, objectType: 'GlC' },
  '47tuc': { canonicalName: 'NGC 104 (47 Tucanae)', ra: 6.023625, dec: -72.081283, objectType: 'GlC' },
  etacar: { canonicalName: 'Eta Carinae', ra: 161.264958, dec: -59.684431, objectType: 'Star' },
  etacarinae: { canonicalName: 'Eta Carinae', ra: 161.264958, dec: -59.684431, objectType: 'Star' },
  ngc188: { canonicalName: 'NGC 188', ra: 11.798, dec: 85.244, objectType: 'OpC' },
};

export function normalizeCatalogText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\s\-_.]+/g, '')
    .replace(/^([a-z]+)0+(\d)/, '$1$2');
}

export function parseSesameResponse(text: string, query: string): ResolvedTarget | null {
  if (!text) return null;
  let ra: number | null = null;
  let dec: number | null = null;
  let canonicalName = query.trim();
  let objectType: string | undefined;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('%J ')) {
      const match = line.match(/^%J\s+([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)/);
      if (match) {
        const parsedRa = Number(match[1]);
        const parsedDec = Number(match[2]);
        if (Number.isFinite(parsedRa) && Number.isFinite(parsedDec)) {
          ra = parsedRa;
          dec = parsedDec;
        }
      }
    } else if (line.startsWith('%I.0 ')) {
      const name = line.slice(5).trim().replace(/\s+/g, ' ');
      if (name) canonicalName = name;
    } else if (line.startsWith('%C.0 ')) {
      const otype = line.slice(5).trim();
      if (otype) objectType = otype;
    }
  }

  if (ra === null || dec === null) return null;
  return {
    query,
    canonicalName,
    ra,
    dec,
    objectType,
    resolver: 'SIMBAD/NED',
  };
}

export async function resolveTargetName(query: string): Promise<ResolvedTarget | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${SESAME_BASE_URL}${encodeURIComponent(trimmed)}`, {
      mode: 'cors',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const text = await res.text();
      const parsed = parseSesameResponse(text, trimmed);
      if (parsed) return parsed;
    }
  } catch {
    // Fall back to offline target alias table when network/Sesame is unreachable
  }

  const normalized = normalizeCatalogText(trimmed);
  const alias = LOCAL_TARGET_ALIASES[normalized];
  if (alias) {
    return {
      query: trimmed,
      canonicalName: alias.canonicalName,
      ra: alias.ra,
      dec: alias.dec,
      objectType: alias.objectType,
      resolver: 'Offline Alias',
    };
  }
  return null;
}

export function isGuideHash(hash: string): boolean {
  return hash === '#guide' || hash.startsWith('#guide/');
}

export function getGuideSectionFromHash(hash: string): string | null {
  if (!hash.startsWith('#guide/')) return null;
  const slug = hash.slice('#guide/'.length).trim();
  return slug ? slug : null;
}

export function buildIssdcDownloadUrl(suffix: string, filename: string): string {
  const cleanSuffix = suffix.replace(/^\/+/, '').replace(/^uvit\/+/, '');
  const cleanFile = filename.replace(/^\/+/, '');
  if (!cleanSuffix) return `${ISSDC_DATA_BASE}${cleanFile}`;
  return `${ISSDC_DATA_BASE}${cleanSuffix}/${cleanFile}`;
}

export function extractFilterCodes(modesStr: string): string[] {
  if (!modesStr) return [];
  const parts = modesStr.split(',').map((s) => s.trim()).filter(Boolean);
  const codes = new Set<string>();
  for (const part of parts) {
    const match = part.match(/^([A-Z]+)-[A-Z0-9]+(F\d+)$/);
    if (match) {
      codes.add(`${match[1]}-${match[2]}`);
    }
  }
  return [...codes];
}

export function normalizeUvitJson(input: unknown, options: { nowMs?: number } = {}): ArchivePayload {
  const nowMs = options.nowMs ?? Date.now();

  if (
    input &&
    typeof input === 'object' &&
    !Array.isArray(input) &&
    Array.isArray((input as ArchivePayload).observations)
  ) {
    const payload = input as ArchivePayload;
    return {
      generatedAt: payload.generatedAt || new Date(nowMs).toISOString(),
      sourceUrl: payload.sourceUrl || ISSDC_METADATA_URL,
      count: payload.observations.length,
      observations: payload.observations,
    };
  }

  if (!Array.isArray(input)) {
    throw new Error('Invalid UVIT metadata JSON: expected an array of ISSDC records or an ArchivePayload object.');
  }

  const byObs = new Map<string, UvitObservation>();

  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, any>;
    const pd = r.label?.Product_Details;
    if (!pd) continue;
    const proc = pd.Processing_Details || {};
    if (proc.level !== 'Level2') continue;

    const id = pd.Identification_Details || {};
    const obs = pd.Observation_Details || {};
    const fd = pd.File_Details || {};
    const oid = String(id.observation_id || '').trim();
    if (!oid) continue;

    const rel = String(fd.release_date_time?.$date || '');
    if (rel) {
      const relMs = Date.parse(rel);
      if (Number.isFinite(relMs) && relMs > nowMs) continue;
    }

    const modeDetails: Record<string, UvitModeDetail> = {};
    for (const [k, v] of Object.entries(obs.Mode || {})) {
      if (k !== 'name' && v && typeof v === 'object') {
        modeDetails[k] = v as UvitModeDetail;
      }
    }

    byObs.set(oid, {
      id: oid,
      prop: String(id.proposal_id || ''),
      pi: String(id.proposer_id || ''),
      tid: String(id.target_id || ''),
      src: String(id.source_name || ''),
      ra: Number(obs.Point_Location?.ra_degrees ?? 0),
      dec: Number(obs.Point_Location?.dec_degrees ?? 0),
      t0: String(obs.Time_Coordinates?.start_date_time?.$date || ''),
      t1: String(obs.Time_Coordinates?.stop_date_time?.$date || ''),
      ch: String(obs.channel || ''),
      modesStr: String(obs.Mode?.name || ''),
      l2Time: obs.Time_Details?.Level2 || {},
      suffix: String(r.data_path_suffix || ''),
      modes: modeDetails,
      l2: {
        fn: String(r.filename || fd.file_name || ''),
        sz: Number(r.file_size || 0),
        mb: Number(fd.file_size_in_mb || 0),
        md5: String(r.md5sum || fd.md5_checksum || ''),
        ver: String(fd.version || ''),
        sw: String(proc.used_software_version || ''),
        rel,
      },
    });
  }

  const observations = [...byObs.values()].sort((a, b) => b.t0.localeCompare(a.t0));
  return {
    generatedAt: new Date(nowMs).toISOString(),
    sourceUrl: ISSDC_METADATA_URL,
    count: observations.length,
    observations,
  };
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function angularSeparationDeg(ra1: number, dec1: number, ra2: number, dec2: number): number {
  const a1 = ra1 * DEG2RAD;
  const d1 = dec1 * DEG2RAD;
  const a2 = ra2 * DEG2RAD;
  const d2 = dec2 * DEG2RAD;

  const dRa = a2 - a1;
  const dDec = d2 - d1;
  const sinDDec = Math.sin(dDec / 2);
  const sinDRa = Math.sin(dRa / 2);
  const h = sinDDec * sinDDec + Math.cos(d1) * Math.cos(d2) * sinDRa * sinDRa;
  const clamped = Math.min(1, Math.max(0, h));
  return 2 * Math.asin(Math.sqrt(clamped)) * RAD2DEG;
}

export function parseRaInput(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;

  if (/^[+-]?\d+(\.\d+)?$/.test(s)) {
    const val = Number(s);
    if (!Number.isFinite(val) || val < 0 || val >= 360) return null;
    return val;
  }

  const normalized = s.replace(/[hms°'"′″]/gi, ' ').replace(/:/g, ' ').trim();
  const parts = normalized.split(/\s+/).map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return null;
  }
  const [h, m, sec = 0] = parts;
  if (h >= 24 || m >= 60 || sec >= 60) return null;
  return (h + m / 60 + sec / 3600) * 15;
}

export function parseDecInput(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;

  if (/^[+-]?\d+(\.\d+)?$/.test(s)) {
    const val = Number(s);
    if (!Number.isFinite(val) || val < -90 || val > 90) return null;
    return val;
  }

  const sign = s.startsWith('-') ? -1 : 1;
  const unsigned = s.replace(/^[+-]/, '').replace(/[d°'"′″]/gi, ' ').replace(/:/g, ' ').trim();
  const parts = unsigned.split(/\s+/).map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return null;
  }
  const [d, m, sec = 0] = parts;
  if (d > 90 || m >= 60 || sec >= 60) return null;
  const val = sign * (d + m / 60 + sec / 3600);
  if (val < -90 || val > 90) return null;
  return val;
}

export function formatRaHms(raDeg: number): string {
  const wrapped = ((raDeg % 360) + 360) % 360;
  const totalHours = wrapped / 15;
  const h = Math.floor(totalHours);
  const remMin = (totalHours - h) * 60;
  const m = Math.floor(remMin);
  const s = (remMin - m) * 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${s.toFixed(2).padStart(5, '0')}s`;
}

export function formatDecDms(decDeg: number): string {
  const sign = decDeg < 0 ? '-' : '+';
  const abs = Math.abs(decDeg);
  const d = Math.floor(abs);
  const remMin = (abs - d) * 60;
  const m = Math.floor(remMin);
  const s = (remMin - m) * 60;
  return `${sign}${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}' ${s.toFixed(1).padStart(4, '0')}"`;
}

export const NGP_RA_DEG = 192.85948;
export const NGP_DEC_DEG = 27.12825;
export const NCP_L_DEG = 122.93192;

export function equatorialToGalactic(raDeg: number, decDeg: number): { l: number; b: number } {
  const ra = raDeg * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const ngpRa = NGP_RA_DEG * DEG2RAD;
  const ngpDec = NGP_DEC_DEG * DEG2RAD;

  const sinB =
    Math.sin(dec) * Math.sin(ngpDec) +
    Math.cos(dec) * Math.cos(ngpDec) * Math.cos(ra - ngpRa);
  const b = Math.asin(Math.min(1, Math.max(-1, sinB))) * RAD2DEG;

  const y = Math.cos(dec) * Math.sin(ra - ngpRa);
  const x =
    Math.sin(dec) * Math.cos(ngpDec) -
    Math.cos(dec) * Math.sin(ngpDec) * Math.cos(ra - ngpRa);

  const l = ((NCP_L_DEG - Math.atan2(y, x) * RAD2DEG) % 360 + 360) % 360;
  return { l, b };
}

export function galacticToEquatorial(lDeg: number, bDeg: number): { ra: number; dec: number } {
  const l = lDeg * DEG2RAD;
  const b = bDeg * DEG2RAD;
  const ngpRa = NGP_RA_DEG * DEG2RAD;
  const ngpDec = NGP_DEC_DEG * DEG2RAD;
  const ncpL = NCP_L_DEG * DEG2RAD;

  const sinDec =
    Math.sin(b) * Math.sin(ngpDec) +
    Math.cos(b) * Math.cos(ngpDec) * Math.cos(ncpL - l);
  const dec = Math.asin(Math.min(1, Math.max(-1, sinDec))) * RAD2DEG;

  const y = Math.cos(b) * Math.sin(ncpL - l);
  const x =
    Math.sin(b) * Math.cos(ngpDec) -
    Math.cos(b) * Math.sin(ngpDec) * Math.cos(ncpL - l);

  const ra = (((ngpRa + Math.atan2(y, x)) * RAD2DEG) % 360 + 360) % 360;
  return { ra, dec };
}

export function projectAitoff(raDeg: number, decDeg: number): { x: number; y: number } {
  const wrappedRa = ((raDeg % 360) + 360) % 360;
  const lonDeg = 180 - wrappedRa;
  const lon = lonDeg * DEG2RAD;
  const lat = decDeg * DEG2RAD;
  const halfLon = lon / 2;
  const cosLat = Math.cos(lat);
  const alpha = Math.acos(Math.min(1, Math.max(-1, cosLat * Math.cos(halfLon))));
  const sincAlpha = alpha === 0 ? 1 : Math.sin(alpha) / alpha;

  const x = (2 * cosLat * Math.sin(halfLon)) / (sincAlpha * Math.PI);
  const y = Math.sin(lat) / (sincAlpha * Math.PI);
  return { x, y };
}

export function unprojectAitoff(x: number, y: number): { ra: number; dec: number } | null {
  if (x * x + 4 * y * y > 1.0001) return null;
  const X = x * Math.PI;
  const Y = y * Math.PI;
  let lon = X;
  let lat = Y;
  for (let i = 0; i < 6; i++) {
    const cosLat = Math.cos(lat);
    const halfLon = lon / 2;
    const c = Math.min(1, Math.max(-1, cosLat * Math.cos(halfLon)));
    const alpha = Math.acos(c);
    const sinc = alpha === 0 ? 1 : Math.sin(alpha) / alpha;
    const estX = (2 * cosLat * Math.sin(halfLon)) / sinc;
    const estY = Math.sin(lat) / sinc;
    lon += (X - estX) * 0.75;
    lat += (Y - estY) * 0.75;
  }
  const dec = lat * RAD2DEG;
  if (dec < -90 || dec > 90) return null;
  const lonDeg = lon * RAD2DEG;
  if (lonDeg < -180 || lonDeg > 180) return null;
  const ra = ((180 - lonDeg) % 360 + 360) % 360;
  return { ra, dec };
}

export function projectGalacticAitoff(lDeg: number, bDeg: number): { x: number; y: number } {
  const wrappedL = ((lDeg % 360) + 360) % 360;
  const lonDeg = wrappedL > 180 ? wrappedL - 360 : wrappedL;
  const lon = lonDeg * DEG2RAD;
  const lat = bDeg * DEG2RAD;
  const halfLon = lon / 2;
  const cosLat = Math.cos(lat);
  const alpha = Math.acos(Math.min(1, Math.max(-1, cosLat * Math.cos(halfLon))));
  const sincAlpha = alpha === 0 ? 1 : Math.sin(alpha) / alpha;

  const x = (2 * cosLat * Math.sin(halfLon)) / (sincAlpha * Math.PI);
  const y = Math.sin(lat) / (sincAlpha * Math.PI);
  return { x, y };
}

export function unprojectGalacticAitoff(x: number, y: number): { l: number; b: number } | null {
  if (x * x + 4 * y * y > 1.0001) return null;
  const X = x * Math.PI;
  const Y = y * Math.PI;
  let lon = X;
  let lat = Y;
  for (let i = 0; i < 6; i++) {
    const cosLat = Math.cos(lat);
    const halfLon = lon / 2;
    const c = Math.min(1, Math.max(-1, cosLat * Math.cos(halfLon)));
    const alpha = Math.acos(c);
    const sinc = alpha === 0 ? 1 : Math.sin(alpha) / alpha;
    const estX = (2 * cosLat * Math.sin(halfLon)) / sinc;
    const estY = Math.sin(lat) / sinc;
    lon += (X - estX) * 0.75;
    lat += (Y - estY) * 0.75;
  }
  const b = lat * RAD2DEG;
  if (b < -90 || b > 90) return null;
  const lonDeg = lon * RAD2DEG;
  if (lonDeg < -180 || lonDeg > 180) return null;
  const l = ((lonDeg % 360) + 360) % 360;
  return { l, b };
}

export function getExposureSeconds(obs: UvitObservation, channel: 'fuv' | 'nuv' | 'vis'): number {
  const key = `${channel}_in_seconds`;
  return Number(obs.l2Time?.[key] ?? 0);
}

export function getPointRadiusPx(fuvExpSec: number, nuvExpSec: number): number {
  const total = Math.max(0, fuvExpSec) + Math.max(0, nuvExpSec);
  if (total <= 1) return 2.2;
  const logExp = Math.log10(total);
  return Number(Math.max(2.2, Math.min(6.2, logExp * 1.1)).toFixed(2));
}

export function filterObservations(
  observations: UvitObservation[],
  criteria: FilterCriteria
): Array<{ obs: UvitObservation; separationDeg: number | null }> {
  const q = criteria.query.trim().toLowerCase();
  const qNorm = q ? normalizeCatalogText(q) : '';
  const radiusDeg = criteria.cone ? criteria.cone.radiusArcmin / 60 : null;
  const results: Array<{ obs: UvitObservation; separationDeg: number | null }> = [];

  for (const obs of observations) {
    if (q) {
      const hay = `${obs.src} ${obs.id} ${obs.prop} ${obs.pi} ${obs.modesStr}`.toLowerCase();
      const srcNorm = normalizeCatalogText(obs.src);
      if (!hay.includes(q) && !(qNorm && srcNorm.includes(qNorm))) continue;
    }

    if (criteria.channels.length > 0) {
      const chUpper = obs.ch.toUpperCase();
      const hasAll = criteria.channels.every((c) => chUpper.includes(c));
      if (!hasAll) continue;
    }

    if (criteria.filterCode && criteria.filterCode !== 'ALL') {
      const codes = extractFilterCodes(obs.modesStr);
      if (!codes.includes(criteria.filterCode)) continue;
    }

    if (criteria.year && criteria.year !== 'ALL') {
      if (!obs.t0.startsWith(criteria.year)) continue;
    }

    let separationDeg: number | null = null;
    if (criteria.cone && radiusDeg !== null) {
      separationDeg = angularSeparationDeg(criteria.cone.ra, criteria.cone.dec, obs.ra, obs.dec);
      if (separationDeg > radiusDeg) continue;
    }

    results.push({ obs, separationDeg });
  }

  return results;
}

export function sortObservations(
  items: Array<{ obs: UvitObservation; separationDeg: number | null }>,
  field: SortField,
  direction: SortDirection
): Array<{ obs: UvitObservation; separationDeg: number | null }> {
  const dir = direction === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    switch (field) {
      case 't0':
        return a.obs.t0.localeCompare(b.obs.t0) * dir;
      case 'src':
        return a.obs.src.localeCompare(b.obs.src) * dir;
      case 'id':
        return a.obs.id.localeCompare(b.obs.id) * dir;
      case 'ra':
        return (a.obs.ra - b.obs.ra) * dir;
      case 'fuvExp':
        return (getExposureSeconds(a.obs, 'fuv') - getExposureSeconds(b.obs, 'fuv')) * dir;
      case 'nuvExp':
        return (getExposureSeconds(a.obs, 'nuv') - getExposureSeconds(b.obs, 'nuv')) * dir;
      case 'l2Size':
        return ((a.obs.l2?.sz || 0) - (b.obs.l2?.sz || 0)) * dir;
      case 'separation':
        return ((a.separationDeg ?? 999) - (b.separationDeg ?? 999)) * dir;
      default:
        return 0;
    }
  });
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exp = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, exp);
  return `${val >= 100 || exp === 0 ? val.toFixed(0) : val.toFixed(2)} ${units[exp]}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  return `${Math.round(seconds).toLocaleString('en-US')} s`;
}

export function generateDownloadScript(files: QueuedFile[], tool: 'curl' | 'wget'): string {
  const lines = [
    '#!/usr/bin/env bash',
    '# AstroSat UVIT Level 2 Data Archive — Batch Download Script',
    `# Files: ${files.length} | Total Size: ${formatBytes(files.reduce((s, f) => s + f.sizeBytes, 0))}`,
    'set -euo pipefail',
    '',
  ];

  for (const f of files) {
    if (tool === 'curl') {
      lines.push(`echo "Downloading ${f.filename}..."`);
      lines.push(`curl -fL -C - -o "${f.filename}" "${f.url}"`);
    } else {
      lines.push(`echo "Downloading ${f.filename}..."`);
      lines.push(`wget -c -O "${f.filename}" "${f.url}"`);
    }
  }

  lines.push('');
  lines.push('# Verify MD5 checksums');
  lines.push("cat <<'EOF' | md5sum -c -");
  for (const f of files) {
    lines.push(`${f.md5}  ${f.filename}`);
  }
  lines.push('EOF');

  return lines.join('\n');
}

function escapeCsvCell(val: string | number): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvExport(observations: UvitObservation[]): string {
  const header = [
    'observation_id',
    'source_name',
    'proposal_id',
    'proposer_id',
    'ra_deg',
    'dec_deg',
    'start_utc',
    'stop_utc',
    'channels',
    'modes',
    'fuv_exp_s',
    'nuv_exp_s',
    'level2_url',
    'level2_md5',
  ];

  const rows = observations.map((o) => [
    o.id,
    o.src,
    o.prop,
    o.pi,
    o.ra.toFixed(6),
    o.dec.toFixed(6),
    o.t0,
    o.t1,
    o.ch,
    o.modesStr,
    getExposureSeconds(o, 'fuv'),
    getExposureSeconds(o, 'nuv'),
    o.l2 ? buildIssdcDownloadUrl(o.suffix, o.l2.fn) : '',
    o.l2?.md5 ?? '',
  ].map(escapeCsvCell).join(','));

  return [header.join(','), ...rows].join('\n');
}
