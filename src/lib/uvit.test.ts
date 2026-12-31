import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SESAME_MIRROR_URLS,
  UVIT_FILTER_SPECS,
  angularSeparationDeg,
  buildIssdcDownloadUrl,
  equatorialToGalactic,
  extractFilterCodes,
  filterObservations,
  formatDecDms,
  formatRaHms,
  galacticToEquatorial,
  generateCsvExport,
  generateDownloadScript,
  getGuideSectionFromHash,
  getPointRadiusPx,
  isGuideHash,
  normalizeCatalogText,
  normalizeUvitJson,
  parseDecInput,
  parseRaInput,
  parseSesameResponse,
  projectAitoff,
  projectGalacticAitoff,
  resolveTargetName,
  sortObservations,
  unprojectAitoff,
  unprojectGalacticAitoff,
  type UvitObservation,
} from './uvit';

const SAMPLE_RAW = [
  {
    filename: 'LEVL1AS1UVT20160519G05_083T03_9000000462_03482.tar_V9.2.gz',
    file_size: 1641715664,
    md5sum: '19f5ee44a408166d0f107c788d75890e',
    data_path_suffix: 'uvit/2016/G05_083T03_9000000462',
    label: {
      Product_Details: {
        Identification_Details: {
          proposal_id: 'G05_083',
          observation_id: 'G05_083T03_9000000462',
          proposer_id: 'koshy',
          target_id: 'T03',
          source_name: 'SDSSJ145323.38+390413.6',
        },
        Observation_Details: {
          Time_Coordinates: {
            start_date_time: { $date: '2016-05-19T16:26:37.052Z' },
            stop_date_time: { $date: '2016-05-19T21:40:09.633Z' },
          },
          Point_Location: { ra_degrees: 223.0682214, dec_degrees: 39.2033531 },
          Mode: { name: 'VIS-IM00F4, NUV-PC00F3, FUV-PC00F1' },
          channel: 'VIS, NUV, FUV',
          Time_Details: {
            Level1: { vis_in_seconds: 5751, nuv_in_seconds: 5566, fuv_in_seconds: 5530 },
          },
        },
        File_Details: {
          file_name: 'LEVL1AS1UVT20160519G05_083T03_9000000462_03482.tar_V9.2.gz',
          file_size_in_mb: 1565,
          md5_checksum: '19f5ee44a408166d0f107c788d75890e',
          version: 'V1',
          release_date_time: { $date: '2025-09-24T06:59:55Z' },
        },
        Processing_Details: {
          used_software_version: '7.0.2',
          level: 'Level1',
          Quality: { score: 9, flag: 'GOOD' },
        },
      },
    },
  },
  {
    filename: 'LEVL2AS1UVT20160519G05_083T03_9000000462.tar_V9.7.gz',
    file_size: 1337434059,
    md5sum: '9a9ed1323a186a05d9615b42a3dcdf79',
    data_path_suffix: 'uvit/2016/G05_083T03_9000000462',
    label: {
      Product_Details: {
        Identification_Details: {
          proposal_id: 'G05_083',
          observation_id: 'G05_083T03_9000000462',
          proposer_id: 'koshy',
          target_id: 'T03',
          source_name: 'SDSSJ145323.38+390413.6',
        },
        Observation_Details: {
          Time_Coordinates: {
            start_date_time: { $date: '2016-05-19T16:26:37.052Z' },
            stop_date_time: { $date: '2016-05-19T21:40:09.633Z' },
          },
          Point_Location: { ra_degrees: 223.0682214, dec_degrees: 39.2033531 },
          Mode: {
            name: 'VIS-IM00F4, NUV-PC00F3, FUV-PC00F1',
            'FUV-PC00F1': { exp_time_in_seconds: 2801, num_episodes: 2, astrometry_rms_in_arcsec: 0.498 },
          },
          channel: 'VIS, NUV, FUV',
          Time_Details: {
            Level2: { vis_in_seconds: 5640, nuv_in_seconds: 4391, fuv_in_seconds: 4364 },
          },
        },
        File_Details: {
          file_name: 'LEVL2AS1UVT20160519G05_083T03_9000000462.tar_V9.7.gz',
          file_size_in_mb: 1275,
          md5_checksum: '9a9ed1323a186a05d9615b42a3dcdf79',
          version: 'V1',
          release_date_time: { $date: '2025-09-24T06:59:55Z' },
        },
        Processing_Details: {
          used_software_version: '7.0.2',
          level: 'Level2',
        },
      },
    },
  },
];

test('buildIssdcDownloadUrl strips leading uvit/ prefix cleanly', () => {
  assert.equal(
    buildIssdcDownloadUrl('uvit/2016/G05_083T03_9000000462', 'LEVL2.tar.gz'),
    'https://data.issdc.gov.in/as1/data/uvit/2016/G05_083T03_9000000462/LEVL2.tar.gz'
  );
  assert.equal(
    buildIssdcDownloadUrl('2017/A02_001', 'LEVL2.tar.gz'),
    'https://data.issdc.gov.in/as1/data/uvit/2017/A02_001/LEVL2.tar.gz'
  );
});

test('normalizeUvitJson ingests only Level2 records', () => {
  const res = normalizeUvitJson(SAMPLE_RAW);
  assert.equal(res.count, 1);
  assert.equal(res.sourceUrl, 'https://data.issdc.gov.in/as1/meta_data/uvit/');
  const obs = res.observations[0];
  assert.equal(obs.id, 'G05_083T03_9000000462');
  assert.equal(obs.l2?.fn, 'LEVL2AS1UVT20160519G05_083T03_9000000462.tar_V9.7.gz');
  assert.equal(obs.l2Time.fuv_in_seconds, 4364);
  assert.equal(obs.modes['FUV-PC00F1']?.exp_time_in_seconds, 2801);
  assert.equal('l1' in obs, false);
});

test('normalizeUvitJson excludes Level2 records with future release_date_time', () => {
  const futureRecord = structuredClone(SAMPLE_RAW[1]);
  futureRecord.label.Product_Details.Identification_Details.observation_id = 'A13_999T01_9000009999';
  futureRecord.label.Product_Details.File_Details.release_date_time.$date = '2027-09-21T11:21:41Z';
  const res = normalizeUvitJson([...SAMPLE_RAW, futureRecord], {
    nowMs: Date.parse('2026-12-24T00:00:00Z'),
  });
  assert.equal(res.count, 1);
  assert.equal(res.observations[0].id, 'G05_083T03_9000000462');
});

test('coordinate parsing and formatting handles decimal and sexagesimal', () => {
  assert.ok(Math.abs((parseRaInput('180.5') ?? 0) - 180.5) < 1e-6);
  assert.ok(Math.abs((parseRaInput('12:00:00') ?? 0) - 180) < 1e-6);
  assert.equal(parseRaInput('25:00:00'), null);
  assert.ok(Math.abs((parseDecInput('-30:30:00') ?? 0) + 30.5) < 1e-6);
  assert.equal(parseDecInput('95.0'), null);

  assert.equal(formatRaHms(180), '12h 00m 00.00s');
  assert.equal(formatDecDms(-45.5), '-45° 30\' 00.0"');
});

test('angularSeparationDeg computes great-circle separation accurately', () => {
  assert.equal(angularSeparationDeg(100, 20, 100, 20), 0);
  const sep = angularSeparationDeg(0, 0, 1, 0);
  assert.ok(Math.abs(sep - 1) < 1e-6);
});

test('Aitoff projection and inverse round-trip cleanly', () => {
  const { x, y } = projectAitoff(180, 0);
  assert.ok(Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9);

  const p = projectAitoff(223.068, 39.203);
  const inv = unprojectAitoff(p.x, p.y);
  assert.ok(inv !== null);
  assert.ok(Math.abs(inv.ra - 223.068) < 0.05);
  assert.ok(Math.abs(inv.dec - 39.203) < 0.05);
});

test('Equatorial <-> Galactic transform and Galactic Aitoff match IAU sky conventions', () => {
  // Galactic Center (Sgr A* ~ RA 266.4168, Dec -29.0078 -> l ~ 359.94/0, b ~ -0.05)
  const gc = equatorialToGalactic(266.4168, -29.0078);
  const gcLWrapped = gc.l > 180 ? gc.l - 360 : gc.l;
  assert.ok(Math.abs(gcLWrapped) < 0.25);
  assert.ok(Math.abs(gc.b) < 0.25);

  // North Galactic Pole -> b = +90
  const ngp = equatorialToGalactic(192.85948, 27.12825);
  assert.ok(Math.abs(ngp.b - 90) < 1e-4);

  // M31 (RA 10.6847, Dec +41.2687 -> l ~ 121.17, b ~ -21.57)
  const m31 = equatorialToGalactic(10.6847, 41.2687);
  assert.ok(Math.abs(m31.l - 121.17) < 0.15);
  assert.ok(Math.abs(m31.b + 21.57) < 0.15);

  // Round-trip Galactic -> Equatorial -> Galactic
  const eqRt = galacticToEquatorial(m31.l, m31.b);
  assert.ok(Math.abs(eqRt.ra - 10.6847) < 1e-3);
  assert.ok(Math.abs(eqRt.dec - 41.2687) < 1e-3);

  // Galactic Aitoff centers l=0, b=0; l=210 is on left (x < 0), l=150 is on right (x > 0)
  const center = projectGalacticAitoff(0, 0);
  assert.ok(Math.abs(center.x) < 1e-9 && Math.abs(center.y) < 1e-9);
  assert.ok(projectGalacticAitoff(210, 0).x < 0);
  assert.ok(projectGalacticAitoff(150, 0).x > 0);

  const gProj = projectGalacticAitoff(280.5, -32.9);
  const gInv = unprojectGalacticAitoff(gProj.x, gProj.y);
  assert.ok(gInv !== null);
  assert.ok(Math.abs(gInv.l - 280.5) < 0.05);
  assert.ok(Math.abs(gInv.b + 32.9) < 0.05);
});

test('getPointRadiusPx scales monotonically with log10 total exposure time', () => {
  const rShort = getPointRadiusPx(120, 0);
  const rMed = getPointRadiusPx(4364, 4391);
  const rDeep = getPointRadiusPx(100000, 80000);
  assert.ok(rShort >= 2.2 && rShort < rMed && rMed < rDeep && rDeep <= 6.2);
});

test('normalizeCatalogText and filterObservations support flexible catalog matching', () => {
  assert.equal(normalizeCatalogText('NGC 0188'), 'ngc188');
  assert.equal(normalizeCatalogText('ngc-188'), 'ngc188');
  assert.equal(normalizeCatalogText('M 031'), 'm31');

  const codes = extractFilterCodes('VIS-IM00F4, NUV-PC00F3, FUV-PC00F1');
  assert.deepEqual(codes, ['VIS-F4', 'NUV-F3', 'FUV-F1']);

  const payload = normalizeUvitJson(SAMPLE_RAW);
  const second: UvitObservation = {
    ...payload.observations[0],
    id: 'G06_001T01_9000001000',
    src: 'NGC 188',
    ra: 12.11,
    dec: 85.25,
    t0: '2017-01-10T00:00:00Z',
    ch: 'VIS, FUV',
    modesStr: 'VIS-IM00F2, FUV-PC00F2',
  };
  const list = [payload.observations[0], second];

  const byNormalized = filterObservations(list, {
    query: 'ngc0188',
    channels: [],
    filterCode: 'ALL',
    year: 'ALL',
    cone: null,
  });
  assert.equal(byNormalized.length, 1);
  assert.equal(byNormalized[0].obs.id, 'G06_001T01_9000001000');

  const byCone = filterObservations(list, {
    query: '',
    channels: [],
    filterCode: 'ALL',
    year: 'ALL',
    cone: { ra: 223.07, dec: 39.2, radiusArcmin: 5 },
  });
  assert.equal(byCone.length, 1);
  assert.ok((byCone[0].separationDeg ?? 99) < 0.1);

  const sorted = sortObservations(
    list.map((obs) => ({ obs, separationDeg: null })),
    't0',
    'desc'
  );
  assert.equal(sorted[0].obs.id, 'G06_001T01_9000001000');
});

test('parseSesameResponse parses SIMBAD/NED coordinates and canonical names', () => {
  const sampleSesame = [
    '# Andromeda\t#Q1827210#=Sca=Simbad',
    '%C.0 AGN',
    '%J 10.68470833 +41.26875000 = 00 42 44.330 +41 16 07.50',
    '%I.0 M  31',
  ].join('\n');

  const resolved = parseSesameResponse(sampleSesame, 'Andromeda');
  assert.ok(resolved !== null);
  assert.equal(resolved.canonicalName, 'M 31');
  assert.equal(resolved.objectType, 'AGN');
  assert.ok(Math.abs(resolved.ra - 10.68470833) < 1e-6);
  assert.ok(Math.abs(resolved.dec - 41.26875) < 1e-6);

  assert.equal(parseSesameResponse('# NOPE\n! *** NNNothing found ***', 'NOPE'), null);
});

test('resolveTargetName prefers IDIA mirror, falls back on failure, and stops on 200 not-found', async () => {
  const originalFetch = globalThis.fetch;
  try {
    const called: string[] = [];
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      called.push(url);
      if (url.startsWith(SESAME_MIRROR_URLS[0])) {
        throw new Error('simulated IDIA error');
      }
      return new Response('%I.0 Vega\n%J 279.23473479 +38.78368896\n', { status: 200 });
    }) as typeof fetch;

    const hit = await resolveTargetName('Vega');
    assert.ok(hit !== null);
    assert.equal(hit.canonicalName, 'Vega');
    assert.equal(called.length, 2);
    assert.ok(called[0].startsWith('https://vizier.idia.ac.za/'));
    assert.ok(called[1].startsWith('https://cds.unistra.fr/'));

    const notFoundCalls: string[] = [];
    globalThis.fetch = (async (input: string | URL | Request) => {
      notFoundCalls.push(String(input));
      return new Response('# NOPE\n! *** NNNothing found ***', { status: 200 });
    }) as typeof fetch;

    const miss = await resolveTargetName('NO_SUCH_OBJECT_XYZ');
    assert.equal(miss, null);
    assert.equal(notFoundCalls.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('script and CSV export include only Level 2 URLs and MD5 checksums', () => {
  const payload = normalizeUvitJson(SAMPLE_RAW);
  const obs = payload.observations[0];
  const script = generateDownloadScript(
    [
      {
        obsId: obs.id,
        sourceName: obs.src,
        filename: obs.l2!.fn,
        url: buildIssdcDownloadUrl(obs.suffix, obs.l2!.fn),
        sizeBytes: obs.l2!.sz,
        md5: obs.l2!.md5,
      },
    ],
    'curl'
  );
  assert.match(script, /curl -fL -C - -o/);
  assert.match(script, /9a9ed1323a186a05d9615b42a3dcdf79/);
  assert.doesNotMatch(script, /Level1/);

  const csv = generateCsvExport([obs]);
  assert.match(csv, /SDSSJ145323\.38\+390413\.6/);
  assert.match(csv, /level2_url/);
  assert.doesNotMatch(csv, /level1_url/);
});

test('UVIT_FILTER_SPECS matches canonical Curvit filter slot assignments', () => {
  assert.equal(UVIT_FILTER_SPECS.length, 19);
  const byCode = new Map(UVIT_FILTER_SPECS.map((spec) => [spec.code, spec]));

  assert.equal(byCode.get('FUV-F1')?.oldName, 'CaF2-1');
  assert.equal(byCode.get('FUV-F1')?.newName, 'F148W');
  assert.equal(byCode.get('FUV-F4')?.oldName, 'Grating-1');
  assert.equal(byCode.get('FUV-F4')?.newName, null);
  assert.equal(byCode.get('FUV-F6')?.oldName, 'Grating-2');
  assert.equal(byCode.get('FUV-F6')?.newName, null);
  assert.equal(byCode.get('FUV-F7')?.oldName, 'CaF2-2');
  assert.equal(byCode.get('FUV-F7')?.newName, 'F148Wa');

  assert.equal(byCode.get('NUV-F4')?.oldName, 'Grating');
  assert.equal(byCode.get('NUV-F4')?.newName, null);
  assert.equal(byCode.get('NUV-F7')?.oldName, 'Silica-2');
  assert.equal(byCode.get('NUV-F7')?.newName, 'N242Wa');

  assert.equal(byCode.get('VIS-F1')?.lambdaEffNm, 461.4);
  assert.equal(byCode.get('VIS-F1')?.bandwidthNm, 130.0);
  assert.equal(byCode.get('VIS-F2')?.lambdaEffNm, 390.9);
  assert.equal(byCode.get('VIS-F2')?.bandwidthNm, 40.0);
  assert.equal(byCode.get('VIS-F3')?.lambdaEffNm, 346.6);
  assert.equal(byCode.get('VIS-F3')?.bandwidthNm, 40.0);
  assert.equal(byCode.get('VIS-F4')?.oldName, 'ND1');
  assert.equal(byCode.get('VIS-F4')?.newName, 'V435ND');
  assert.equal(byCode.get('VIS-F4')?.lambdaEffNm, 435.4);
  assert.equal(byCode.get('VIS-F4')?.bandwidthNm, 220.0);
  assert.equal(byCode.get('VIS-F5')?.oldName, 'BK7');
  assert.equal(byCode.get('VIS-F5')?.newName, 'V420W');
  assert.equal(byCode.get('VIS-F5')?.lambdaEffNm, 420.0);
  assert.equal(byCode.get('VIS-F5')?.bandwidthNm, 220.0);
});

test('isGuideHash and getGuideSectionFromHash handle #guide and section deep links', () => {
  assert.equal(isGuideHash('#guide'), true);
  assert.equal(isGuideHash('#guide/quick-start'), true);
  assert.equal(isGuideHash('#guide/caveats'), true);
  assert.equal(isGuideHash('#top'), false);
  assert.equal(isGuideHash(''), false);

  assert.equal(getGuideSectionFromHash('#guide'), null);
  assert.equal(getGuideSectionFromHash('#guide/'), null);
  assert.equal(getGuideSectionFromHash('#guide/files'), 'files');
  assert.equal(getGuideSectionFromHash('#guide/calibration'), 'calibration');
  assert.equal(getGuideSectionFromHash('#top'), null);
});


