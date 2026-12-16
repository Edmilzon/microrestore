// Precalcula fuera del servidor la comparación del método local por modalidad y máscara.
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { catalog, loadSample } from '../services/catalog.js';
import { TYPES, SIZE, generateMask } from '../algorithms/masks.js';
import { hide } from '../algorithms/preprocessing.js';
import { reconstruct } from '../algorithms/inpainting.js';
import { diagnostics } from '../algorithms/diagnostics.js';

const names = ['rmse', 'rmse_normalized', 'ssim', 'nll', 'coverage_1sigma', 'coverage_2sigma', 'error_std_corr'];
const fraction = 0.2, seed = 42;

function average(values) {
  const valid = values.filter(Number.isFinite);
  return { value: valid.length ? valid.reduce((sum,x) => sum + x, 0) / valid.length : null,
    count: valid.length };
}

// Cada caso es una imagen con una máscara. No se promedian medias de grupos,
// pues las modalidades pueden tener cantidades de muestras distintas.
export function aggregateCases(cases) {
  const metrics = {}, valid_counts = {}, points = new Map();
  for (const name of names) {
    const result = average(cases.map(c => c.metrics[name]));
    metrics[name] = result.value;
    valid_counts[name] = result.count;
  }
  for (const { calibration_curve } of cases) {
    for (const { sigma, expected, observed } of calibration_curve) {
      if (!points.has(sigma)) points.set(sigma, { sigma, expected, values: [] });
      const point = points.get(sigma);
      if (point.expected !== expected) throw Error('Se encontraron curvas de referencia incompatibles.');
      point.values.push(observed);
    }
  }
  const calibration_curve = [...points.values()].sort((a,b) => a.sigma - b.sigma)
    .map(({ sigma, expected, values }) => ({ sigma, expected, observed: average(values).value }));
  return { metrics, valid_counts, calibration_curve };
}

async function calculate() {
  const { samples, total, synthetic } = catalog();
  const masks = TYPES.map(type => ({ type, mask: generateMask(type, fraction, seed) }));
  const ids = new Set(), all = [], groups = [], perCase = [];
  for (const [modality, entries] of Object.entries(samples)) {
    if (!entries.length) continue;
    const cases = new Map(TYPES.map(type => [type, []]));
    for (const { id } of entries) {
      if (ids.has(id)) throw Error('Hay un identificador duplicado en el catálogo.');
      ids.add(id);
      const { pixels } = await loadSample(id);
      if (pixels.length !== SIZE || !pixels.every(Number.isFinite)) {
        throw Error('La referencia debe ser completa y de 256 × 256. Revisa ' + id);
      }
      for (const { type, mask } of masks) {
        // Solo el cálculo de métricas recibe los valores que se ocultaron.
        const { mean, sigma } = reconstruct(hide(pixels, mask), mask);
        const result = diagnostics(pixels, mean, sigma, mask);
        cases.get(type).push(result);
        all.push(result);
        perCase.push({ sample_id: id, modality, mask_type: type, metrics: result.metrics });
      }
    }
    for (const { type, mask } of masks) {
      const rows = cases.get(type);
      groups.push({ modality, mask_type: type, count: rows.length,
        masked_pixels_per_image: mask.reduce((a,b) => a+b, 0), ...aggregateCases(rows) });
    }
    console.log(modality, '·', entries.length, 'imágenes ·', entries.length * masks.length, 'casos');
  }
  if (!ids.size || ids.size !== total) throw Error('Verifica las muestras y el total del catálogo.');
  return {
    method: 'local', synthetic, generated_at: new Date().toISOString(),
    mask_params: { fraction, seed }, sample_count: ids.size, case_count: all.length,
    ...aggregateCases(all), groups, cases: perCase,
    aggregation: {
      unit: 'Cada caso corresponde a una imagen y una máscara. Las métricas se calculan en las posiciones ocultas.',
      mean: 'Cada caso válido pesa lo mismo, sin ponderar por número de píxeles. Se omiten los valores nulos. valid_counts indica cuántos casos aportan a cada métrica.',
      sigma: 'La desviación se calibra con validación interna (método geometry-holdout): se copia la forma de la máscara sobre píxeles medidos, se compara el error con σ y se escala σ para que cubra el 68 % a 1σ y el 95 % a 2σ. Es una calibración interna, no sustituye la verificación con imágenes reales independientes.',
      cases: 'cases lista cada caso (imagen y máscara) con sus métricas, para elegir ejemplos de éxito y de fallo.',
      calibration: 'Las coberturas son fracciones entre 0 y 1. Cada punto promedia la cobertura observada por caso para el mismo múltiplo de la desviación estándar. La cobertura esperada supone errores normales centrados.',
      limits: synthetic
        ? 'Las muestras son sintéticas y están normalizadas de 0 a 1. Los resultados solo describen esta demostración.'
        : 'El RMSE y la NLL dependen de la escala de intensidad. Si las unidades cambian entre modalidades, compara dentro de cada modalidad y usa el promedio global solo como descripción.'
    }
  };
}

async function main() {
  const output = new URL('../data-public/', import.meta.url);
  const temporary = new URL('benchmark-' + process.pid + '.tmp', output);
  const report = await calculate();
  await mkdir(output, { recursive: true });
  try {
    await writeFile(temporary, JSON.stringify(report, null, 2) + '\n');
    await rename(temporary, new URL('benchmark.json', output));
  } finally {
    await rm(temporary, { force: true });
  }
  console.log('Informe guardado en data-public/benchmark.json ·', report.case_count, 'casos');
}

if (import.meta.main) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
