// Precalcula fuera del servidor la comparación del método local por modalidad y máscara.
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { officialCatalog, loadOfficialSample } from '../services/official.js';
import { TYPES, SIZE } from '../algorithms/masks.js';
import { hide, limits } from '../algorithms/preprocessing.js';
import { reconstruct } from '../algorithms/inpainting.js';

const names = ['rmse', 'ssim', 'nll', 'coverage_1sigma', 'coverage_2sigma', 'error_std_corr'];
const fraction = 0.1, seed = 42;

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

// Reserva sin reemplazo de píxeles medidos. No se consulta su intensidad para elegirlos.
// Cada muestra tiene su propia secuencia estable, incluso si se reordena el catálogo.
export function reserveObserved({ info, mask, pixels }) {
  const measured = new Uint32Array(SIZE);
  let n = 0;
  for (let i = 0; i < SIZE; i++) {
    if (!mask[i]) {
      if (!Number.isFinite(pixels[i])) throw Error('Medición no válida en ' + info.id);
      measured[n++] = i;
    }
  }
  if (n < 2) throw Error('Se necesitan al menos dos mediciones en ' + info.id);
  const count = Math.max(1, Math.round(fraction * n));
  let state = createHash('sha256').update(seed + '/' + info.id).digest().readUInt32LE();
  const combined = mask.slice();
  for (let k = 0; k < count; k++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = k + Math.floor((state / 4294967296) * (n - k));
    const index = measured[j];
    measured[j] = measured[k];
    measured[k] = index;
    combined[index] = 1;
  }
  return { input: hide(pixels, combined), combined, held: measured.slice(0, count), measuredCount: n };
}

// P(|Z| ≤ k) para una normal estándar, de 0 a 3 en pasos de 0,25.
const expected = [
  0, 0.19741265136584743, 0.3829249225480262, 0.5467452952462636,
  0.6826894921370859, 0.7887004526662894, 0.8663855974622838,
  0.9198816862723658, 0.9544997361036416, 0.9755510546899105,
  0.9875806693484477, 0.9940404735298909, 0.9973002039367398
];

// La referencia es parcial. Se recorren exclusivamente los índices reservados,
// sin rellenar los huecos del reto con ceros ni con predicciones como referencia.
export function scoreHeld(pixels, { mean, sigma }, { input, held }) {
  const [lo, hi] = limits(input);
  const span = hi - lo;
  const hits = new Uint32Array(expected.length);
  let sumSquares = 0, nll = 0, n = 0, avgE = 0, avgS = 0, varE = 0, varS = 0, cov = 0;
  for (const i of held) {
    const e = Math.abs(pixels[i] - mean[i]), sd = sigma[i];
    if (!Number.isFinite(e) || !Number.isFinite(sd) || sd < 0) throw Error('Reserva o predicción no válida.');
    n++;
    const de = e - avgE, ds = sd - avgS;
    avgE += de / n;
    avgS += ds / n;
    varE += de * (e - avgE);
    varS += ds * (sd - avgS);
    cov += de * (sd - avgS);
    if (span > 0) {
      const err = e / span, scaledSd = Math.max(1e-6, sd / span);
      sumSquares += err ** 2;
      nll += Math.log(scaledSd) + 0.5 * (Math.log(2 * Math.PI) + (err / scaledSd) ** 2);
    }
    for (let j = 0; j < hits.length; j++) if (e <= (j / 4) * sd) hits[j]++;
  }
  if (!n) throw Error('La reserva está vacía.');
  const curve = expected.map((p, j) => ({ sigma: j / 4, expected: p, observed: hits[j] / n }));
  return {
    metrics: {
      rmse: span > 0 && Number.isFinite(sumSquares) ? Math.sqrt(sumSquares / n) : null,
      ssim: null,
      nll: span > 0 && Number.isFinite(nll) ? nll / n : null,
      coverage_1sigma: curve[4].observed,
      coverage_2sigma: curve[8].observed,
      error_std_corr: varE > 0 && varS > 0 ? Math.max(-1, Math.min(1, cov / Math.sqrt(varE * varS))) : null
    },
    calibration_curve: curve
  };
}

async function calculate() {
  const { samples, total, source_sha256 } = officialCatalog();
  const all = [], groups = [];
  let heldTotal = 0, observedTotal = 0;
  for (const [modality, entries] of Object.entries(samples)) {
    const cases = new Map(TYPES.map(type => [type, []]));
    for (const { id, mask_type, mask_kind } of entries) {
      const sample = await loadOfficialSample(id);
      const split = reserveObserved(sample);
      const prediction = reconstruct(split.input, split.combined);
      const result = scoreHeld(sample.pixels, prediction, split);
      cases.get(mask_type).push({ ...result, mask_kind, heldCount: split.held.length });
      all.push(result);
      heldTotal += split.held.length;
      observedTotal += split.measuredCount;
    }
    for (const [type, rows] of cases) {
      if (!rows.length) continue;
      const count = rows.reduce((sum, row) => sum + row.heldCount, 0);
      groups.push({ modality, mask_type: type, mask_kind: rows[0].mask_kind, count: rows.length,
        held_pixels: count, masked_pixels_per_image: count / rows.length, ...aggregateCases(rows) });
    }
    console.log(modality, '·', entries.length, 'imágenes');
  }
  if (!all.length || all.length !== total) throw Error('Verifica las muestras y el total del catálogo.');
  return {
    method: 'local', validation: 'observed_holdout', synthetic: false, generated_at: new Date().toISOString(),
    source_sha256, mask_params: { fraction, seed }, sample_count: total, case_count: all.length,
    observed_pixels: observedTotal, held_pixels: heldTotal,
    ...aggregateCases(all), groups,
    aggregation: {
      unit: 'Un caso por imagen del reto. Las filas agrupan imágenes según su modalidad y su máscara original.',
      holdout: 'En cada imagen se reservó el 10 % de las mediciones, redondeado al entero más cercano. Se usó muestreo uniforme sin reemplazo con semilla 42 e identificador por imagen. Se evaluaron ' + heldTotal + ' de ' + observedTotal + ' mediciones.',
      method: 'La interpolación local recibe únicamente los píxeles que quedan tras ocultar la reserva y los huecos originales. El error se mide solo en la reserva. masked_pixels_per_image es la cantidad media de píxeles reservados por imagen del grupo.',
      normalization: 'El RMSE y la NLL usan el error y la desviación divididos por el rango visible de cada imagen tras retirar la reserva. Con rango cero se omiten ambos. Solo para la NLL gaussiana se aplica un mínimo de 0,000001 a la desviación normalizada.',
      mean: 'Cada imagen válida tiene el mismo peso. Se omiten los valores nulos y valid_counts indica cuántas imágenes aportan a cada métrica.',
      calibration: 'La curva promedia la fracción de aciertos de cada imagen para cada múltiplo de la desviación estimada. La cobertura esperada supone errores normales centrados.',
      limits: 'La reserva aleatoria solo mide el desempeño sobre píxeles observados. Los huecos originales carecen de referencia local y la puntuación oficial se calcula por separado. El SSIM se omite porque faltan datos en las ventanas de comparación.'
    }
  };
}

async function main() {
  const output = new URL('../reto-127/', import.meta.url);
  const temporary = new URL('benchmark-' + process.pid + '.tmp', output);
  const report = await calculate();
  await mkdir(output, { recursive: true });
  try {
    await writeFile(temporary, JSON.stringify(report, null, 2) + '\n');
    await rename(temporary, new URL('benchmark.json', output));
  } finally {
    await rm(temporary, { force: true });
  }
  console.log('Informe guardado en reto-127/benchmark.json ·', report.case_count, 'casos');
}

if (import.meta.main) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
