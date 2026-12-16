import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aggregateCases } from '../scripts/benchmark.js';
import { benchmark } from '../services/benchmark.js';
import { catalog, loadSample } from '../services/catalog.js';
import { TYPES, generateMask } from '../algorithms/masks.js';
import { hide } from '../algorithms/preprocessing.js';
import { reconstruct } from '../algorithms/inpainting.js';
import { diagnostics } from '../algorithms/diagnostics.js';

const names = ['rmse','rmse_normalized','ssim','nll','coverage_1sigma','coverage_2sigma','error_std_corr'];
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-10 * Math.max(1,Math.abs(b)), a + ' ≠ ' + b);

test('Al promediar por caso conserva los ceros, omite nulos y registra las cantidades válidas', () => {
  const example = (rmse,nll,observed) => ({
    metrics: { rmse, nll, error_std_corr: null },
    calibration_curve: [{ sigma: 1, expected: 0.683, observed }]
  });
  const result = aggregateCases([example(0,-2,0),example(5,null,null),example(7,-4,0.5)]);
  assert.equal(result.metrics.rmse,4);
  assert.equal(result.valid_counts.rmse,3);
  assert.equal(result.metrics.nll,-3);
  assert.equal(result.valid_counts.nll,2);
  assert.equal(result.metrics.error_std_corr,null);
  assert.equal(result.valid_counts.error_std_corr,0);
  assert.deepEqual(result.calibration_curve,[{ sigma: 1, expected: 0.683, observed: 0.25 }]);
});

test('El precálculo cubre todo el catálogo y las seis máscaras, con curva global coherente', () => {
  const info = catalog();
  const data = benchmark();
  assert.equal(data.method,'local');
  assert.equal(data.synthetic,info.synthetic);
  assert.ok(Number.isFinite(Date.parse(data.generated_at)));
  assert.equal(data.sample_count,info.total);
  assert.equal(data.case_count,info.total * TYPES.length);
  assert.deepEqual(data.mask_params,{ fraction: 0.2, seed: 42 });
  assert.equal(data.groups.reduce((n,g) => n + g.count,0),data.case_count);
  for (const [modality, items] of Object.entries(info.samples)) {
    if (!items.length) continue;
    const rows = data.groups.filter(g => g.modality === modality);
    assert.deepEqual(rows.map(g => g.mask_type),TYPES);
    assert.ok(rows.every(g => g.count === items.length));
  }
  for (const row of [data,...data.groups]) {
    assert.deepEqual(Object.keys(row.metrics).sort(),[...names].sort());
    for (const key of names) {
      assert.ok(row.valid_counts[key] >= 0 && row.valid_counts[key] <= (row.count ?? data.case_count));
      if (row.valid_counts[key]) assert.ok(Number.isFinite(row.metrics[key]));
      else assert.equal(row.metrics[key],null);
    }
    assert.equal(row.calibration_curve.length,13);
    let last = 0;
    for (const [i,point] of row.calibration_curve.entries()) {
      assert.equal(point.sigma,i/4);
      assert.ok(point.expected >= 0 && point.expected <= 1);
      assert.ok(point.observed >= last && point.observed <= 1);
      last = point.observed;
    }
    near(row.calibration_curve[4].observed,row.metrics.coverage_1sigma);
    near(row.calibration_curve[8].observed,row.metrics.coverage_2sigma);
  }
  // Reconstruir la media general desde grupos de distinto tamaño.
  for (const key of names) {
    const valid = data.groups.filter(g => g.valid_counts[key]);
    const count = valid.reduce((n,g) => n + g.valid_counts[key],0);
    assert.equal(data.valid_counts[key],count);
    if (count) near(data.metrics[key],valid.reduce((n,g) => n + g.metrics[key]*g.valid_counts[key],0)/count);
  }
});

test('La primera comparación se reproduce a partir de las imágenes enmascaradas', async () => {
  const data = benchmark(), first = data.groups[0];
  const mask = generateMask(first.mask_type,data.mask_params.fraction,data.mask_params.seed);
  const rows = [];
  for (const { id } of catalog().samples[first.modality]) {
    const { pixels } = await loadSample(id);
    const input = hide(pixels,mask);
    assert.ok(input.every((v,i) => mask[i] ? Number.isNaN(v) : v === pixels[i]));
    const { mean,sigma } = reconstruct(input,mask);
    rows.push(diagnostics(pixels,mean,sigma,mask));
  }
  const actual = aggregateCases(rows);
  assert.deepEqual(actual.valid_counts,first.valid_counts);
  for (const key of names) {
    if (actual.metrics[key] === null) assert.equal(first.metrics[key],null);
    else near(first.metrics[key],actual.metrics[key]);
  }
  assert.deepEqual(actual.calibration_curve,first.calibration_curve);
});
