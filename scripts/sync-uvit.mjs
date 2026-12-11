#!/usr/bin/env node
/**
 * Converts raw ISSDC uvit.json into the compact pre-indexed Level 2 public/uvit-archive.json
 * Usage: node scripts/sync-uvit.mjs [inputPath] [outputPath]
 */
import fs from 'node:fs';

const inputPath = process.argv[2] || '/tmp/uvit.json';
const outputPath = process.argv[3] || 'public/uvit-archive.json';

const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const byObs = new Map();

for (const r of raw) {
  const pd = r.label?.Product_Details;
  if (!pd) continue;
  const proc = pd.Processing_Details || {};
  if (proc.level !== 'Level2') continue;

  const id = pd.Identification_Details || {};
  const obs = pd.Observation_Details || {};
  const fd = pd.File_Details || {};
  const oid = String(id.observation_id || '').trim();
  if (!oid) continue;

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
      rel: String(fd.release_date_time?.$date || ''),
    },
  });
}

const observations = [...byObs.values()].sort((a, b) => b.t0.localeCompare(a.t0));
fs.writeFileSync(
  outputPath,
  JSON.stringify({
    generatedAt: new Date().toISOString(),
    sourceUrl: 'https://data.issdc.gov.in/as1/meta_data/uvit.json',
    count: observations.length,
    observations,
  })
);
console.log(`Synced ${observations.length} Level 2 UVIT observations -> ${outputPath}`);
