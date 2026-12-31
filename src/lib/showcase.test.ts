import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MONTAGE_BEATS,
  SHOWCASE_ASSETS,
  SHOWCASE_ASSET_LIST,
  SHOWCASE_PANEL_ORDER,
  TOTAL_CYCLE_SEC,
  computeCornerSafeScale,
  computeMontageFrames,
  sampleBeatWeights,
  smootherstep,
  wrapIndex,
} from './showcase';
import { filterObservations, type UvitObservation } from './uvit';

test('only the 5 selected UVIT showcase images exist under public/assets/', () => {
  assert.equal(SHOWCASE_ASSET_LIST.length, 5);
  const expectedFiles = new Set(SHOWCASE_ASSET_LIST.map((a) => path.basename(a.src)));
  const diskFiles = fs
    .readdirSync(path.resolve(process.cwd(), 'public', 'assets'))
    .filter((f) => !f.startsWith('.'));

  assert.deepEqual(new Set(diskFiles), expectedFiles);

  for (const asset of SHOWCASE_ASSET_LIST) {
    assert.ok(
      asset.src.startsWith('./assets/'),
      `Expected relative Vite path for ${asset.id}, got ${asset.src}`
    );
  }
});

test('all 5 UVIT assets have distinct montage beats and verified catalog queries', () => {
  const featured = new Set(
    MONTAGE_BEATS.map((b) => b.featuredAssetId).filter(Boolean)
  );
  for (const id of SHOWCASE_PANEL_ORDER) {
    assert.ok(featured.has(id), `Missing dedicated focus beat for ${id}`);
  }

  const archivePath = path.resolve(process.cwd(), 'public', 'uvit-archive.json');
  const archive = JSON.parse(fs.readFileSync(archivePath, 'utf8')) as {
    observations: UvitObservation[];
  };
  for (const asset of SHOWCASE_ASSET_LIST) {
    const matches = filterObservations(archive.observations, {
      query: asset.catalogQuery,
      channels: [],
      filterCode: 'ALL',
      year: 'ALL',
      cone: null,
    });
    assert.ok(
      matches.length > 0,
      `catalogQuery "${asset.catalogQuery}" for ${asset.id} returned 0 observations`
    );
  }
});

test('sampleBeatWeights and computeMontageFrames stay continuous across beat cycle restart', () => {
  const beforeT = TOTAL_CYCLE_SEC - 0.016;
  const afterT = TOTAL_CYCLE_SEC + 0.016;
  const beforeW = sampleBeatWeights(beforeT).weights;
  const afterW = sampleBeatWeights(afterT).weights;
  const beforeFrames = computeMontageFrames(beforeT, beforeW, 1440, 460, null);
  const afterFrames = computeMontageFrames(afterT, afterW, 1440, 460, null);

  for (let i = 0; i < 5; i++) {
    assert.ok(
      Math.abs(afterW[i] - beforeW[i]) < 0.002,
      `Weight jump at cycle restart for panel ${i}: ${beforeW[i]} vs ${afterW[i]}`
    );
    assert.ok(
      Math.abs(afterFrames[i].u0 - beforeFrames[i].u0) < 0.002 &&
        Math.abs(afterFrames[i].u1 - beforeFrames[i].u1) < 0.002,
      `Seam jump at cycle restart for panel ${i}`
    );
    assert.ok(
      Math.abs(afterFrames[i].panPxX - beforeFrames[i].panPxX) < 0.5 &&
        Math.abs(afterFrames[i].panPxY - beforeFrames[i].panPxY) < 0.5,
      `Pan jump at cycle restart for panel ${i}`
    );
    assert.ok(
      Math.abs(afterFrames[i].scale - beforeFrames[i].scale) < 0.005,
      `Scale jump at cycle restart for panel ${i}: ${beforeFrames[i].scale} vs ${afterFrames[i].scale}`
    );
    assert.ok(
      Math.abs(afterFrames[i].dimOpacity - beforeFrames[i].dimOpacity) < 0.005,
      `Dim opacity jump at cycle restart for panel ${i}`
    );
  }
  const sum = afterW.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
});

test('computeMontageFrames guarantees zero visible circular corners across viewports and time', () => {
  const viewports = [
    [1920, 460],
    [1440, 460],
    [1024, 420],
    [768, 420],
    [390, 430],
  ];

  for (const [w, h] of viewports) {
    for (let t = 0; t < TOTAL_CYCLE_SEC; t += 1.7) {
      const { weights } = sampleBeatWeights(t);
      const frames = computeMontageFrames(t, weights, w, h, null);
      assert.equal(frames.length, 5);
      assert.equal(frames[0].u0, 0);
      assert.equal(frames[4].u1, 1);

      for (const f of frames) {
        const panelW = (f.u1 - f.u0) * w;
        const required = computeCornerSafeScale(panelW, h, f.panPxX, f.panPxY);
        assert.ok(
          f.scale >= required,
          `Corner exposed for ${f.id} at ${w}x${h} t=${t.toFixed(1)}: scale=${f.scale.toFixed(3)} < required=${required.toFixed(3)}`
        );
      }
    }
  }
});

test('panels pan and zoom independently across time', () => {
  const a0 = computeMontageFrames(0, [0.2, 0.2, 0.2, 0.2, 0.2], 1440, 460, null);
  const a1 = computeMontageFrames(4.2, [0.2, 0.2, 0.2, 0.2, 0.2], 1440, 460, null);
  const deltas = a0.map((f, i) => a1[i].panPxY - f.panPxY);
  const distinctSigns = new Set(deltas.map((d) => Math.sign(d)));
  assert.ok(distinctSigns.size >= 2, 'Panels should not all pan in identical lockstep');
  assert.equal(smootherstep(0), 0);
  assert.equal(smootherstep(1), 1);
  assert.equal(wrapIndex(-1, 6), 5);
});
