#!/usr/bin/env node
/**
 * Converts raw ISSDC metadata JSON (single file, multiple part files, or directory
 * of uvit-part-*.json files) into the compact pre-indexed Level 2 public/uvit-archive.json.
 * Excludes Level 2 records whose release_date_time is in the future (still proprietary).
 *
 * Usage:
 *   node scripts/sync-uvit.mjs [inputFileOrDir] [outputPath]
 *   node scripts/sync-uvit.mjs part1.json part2.json ... output.json
 *   node scripts/sync-uvit.mjs --out output.json part1.json part2.json ...
 */
import fs from 'node:fs';
import path from 'node:path';

const ISSDC_METADATA_URL = 'https://data.issdc.gov.in/as1/meta_data/uvit/';

const args = process.argv.slice(2);
let outputPath = null;
const inputArgs = [];

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out' && i + 1 < args.length) {
    outputPath = args[++i];
  } else {
    inputArgs.push(args[i]);
  }
}

if (!outputPath) {
  if (inputArgs.length >= 2) {
    outputPath = inputArgs.pop();
  } else {
    outputPath = 'public/uvit-archive.json';
  }
}

if (inputArgs.length === 0) {
  inputArgs.push('/tmp/uvit-parts');
}

const inputFiles = [];
for (const entry of inputArgs) {
  const stat = fs.statSync(entry);
  if (stat.isDirectory()) {
    const dirFiles = fs
      .readdirSync(entry)
      .filter((name) => name.endsWith('.json'))
      .sort()
      .map((name) => path.join(entry, name));
    inputFiles.push(...dirFiles);
  } else {
    inputFiles.push(entry);
  }
}

if (inputFiles.length === 0) {
  console.error('No input JSON files found.');
  process.exit(1);
}

const nowMs = process.env.SYNC_NOW ? Date.parse(process.env.SYNC_NOW) : Date.now();
if (!Number.isFinite(nowMs)) {
  console.error(`Invalid SYNC_NOW timestamp: ${process.env.SYNC_NOW}`);
  process.exit(1);
}

const byObs = new Map();
let rawCount = 0;
let skippedFuture = 0;

for (const filePath of inputFiles) {
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!Array.isArray(parsed)) {
    throw new Error(`Expected JSON array in ${filePath}`);
  }
  rawCount += parsed.length;

  for (const r of parsed) {
    const pd = r?.label?.Product_Details;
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
      if (Number.isFinite(relMs) && relMs > nowMs) {
        skippedFuture++;
        continue;
      }
    }

    const modeDetails = {};
    for (const [k, v] of Object.entries(obs.Mode || {})) {
      if (k !== 'name' && v && typeof v === 'object') modeDetails[k] = v;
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
}

const observations = [...byObs.values()].sort((a, b) => b.t0.localeCompare(a.t0));
if (observations.length === 0) {
  console.error('No public Level 2 UVIT observations found; refusing to overwrite output.');
  process.exit(1);
}

fs.writeFileSync(
  outputPath,
  JSON.stringify({
    generatedAt: new Date(nowMs).toISOString(),
    sourceUrl: ISSDC_METADATA_URL,
    count: observations.length,
    observations,
  })
);
console.log(
  `Synced ${observations.length} public Level 2 UVIT observations from ${inputFiles.length} file(s) (${rawCount} raw records, ${skippedFuture} future-dated skipped) -> ${outputPath}`
);
