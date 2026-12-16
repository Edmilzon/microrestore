// Ajusta un modelo de σ (log σ lineal en rasgos, por máxima verosimilitud gaussiana) y lo valida
// con validación cruzada por imagen. Uso: node scripts/fit-sigma.js [dir] [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { FEATURES } from '../algorithms/sigmaFeatures.js';
import { foldOf, FOLDS } from '../validation/protocol.js';
import { scoreSigma, LEVELS } from '../validation/metrics.js';
import { summarize } from '../validation/aggregate.js';

const dir = process.argv[2]?.startsWith('--') ? 'outputs/validation' : process.argv[2] ?? 'outputs/validation';
const { records } = JSON.parse(readFileSync(`${dir}/records.json`, 'utf8'));
const runs = records.filter(r => r.pixels?.length).map(r => ({ ...r, fold: foldOf(r.id) }));
const D = FEATURES.length;
const dot = (w, x) => { let a = 0; for (let k = 0; k < D; k++) a += w[k] * x[k]; return a; };
const SIGMA_MIN = 1e-6;

function fit(train) {
  const px = train.flatMap(r => r.pixels);
  let w = Array.from({ length: D }, (_, k) => (k === 1 ? 1 : 0));   // empieza en σ_nueva = σ_base
  const w0 = w.slice(), m = new Array(D).fill(0), v = new Array(D).fill(0), lr = 0.05, lambda = 1e-3;
  for (let it = 1; it <= 400; it++) {
    const g = new Array(D).fill(0);
    for (const p of px) {
      const ls = Math.max(Math.log(SIGMA_MIN), dot(w, p.x)), z2 = (p.e / Math.exp(ls)) ** 2;
      const d = 1 - z2;                       // d(nll)/d(log σ)
      for (let k = 0; k < D; k++) g[k] += d * p.x[k];
    }
    for (let k = 0; k < D; k++) {
      g[k] = g[k] / px.length + 2 * lambda * (w[k] - w0[k]);
      m[k] = 0.9 * m[k] + 0.1 * g[k];
      v[k] = 0.999 * v[k] + 0.001 * g[k] * g[k];
      w[k] -= lr * (m[k] / (1 - 0.9 ** it)) / (Math.sqrt(v[k] / (1 - 0.999 ** it)) + 1e-8);
    }
  }
  return w;
}

const quantile = (arr, q) => { const a = Float64Array.from(arr).sort(); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };
// Escala conforme: c tal que el 90 % de |e|/σ queda dentro de 1,645·c·σ.
const scaleFor = (rows, w) => quantile(rows.flatMap(r => r.pixels.map(p => p.e / Math.exp(dot(w, p.x)))), 0.9) / LEVELS[90];

function calibrate(train, w) {
  const global = scaleFor(train, w), byModality = {};
  for (const mod of new Set(train.map(r => r.modality))) {
    const rows = train.filter(r => r.modality === mod);
    // Pocas imágenes: se encoge hacia la escala global.
    const images = new Set(rows.map(r => r.id)).size, shrink = images / (images + 4);
    byModality[mod] = global * (scaleFor(rows, w) / global) ** shrink;
  }
  return { global, byModality };
}

const variants = {
  base: () => 1,
  'base × escala': (r, m, w, c) => c.global,
  'modelo × escala': (r, m, w, c) => c.global,
  'modelo × escala/modalidad': (r, m, w, c) => c.byModality[r.modality] ?? c.global
};
const results = Object.fromEntries(Object.keys(variants).map(k => [k, []]));
for (let fold = 0; fold < FOLDS; fold++) {
  const train = runs.filter(r => r.fold !== fold), test = runs.filter(r => r.fold === fold);
  const w = fit(train), wBase = Array.from({ length: D }, (_, k) => (k === 1 ? 1 : 0));
  const cNew = calibrate(train, w), cBase = calibrate(train, wBase);
  for (const r of test) {
    for (const [name, scale] of Object.entries(variants)) {
      const useBase = name.startsWith('base');
      const ww = useBase ? wBase : w, c = useBase ? cBase : cNew;
      const k = scale(r, null, ww, c);
      const e = r.pixels.map(p => p.e), s = r.pixels.map(p => Math.max(SIGMA_MIN, Math.exp(dot(ww, p.x)) * k));
      results[name].push({ id: r.id, modality: r.modality, type: r.type, ...scoreSigma(e, s) });
    }
  }
  console.log(`pliegue ${fold}: pesos`, w.map(x => x.toFixed(2)).join(' '));
}

const f = (s, d = 3) => (s ? `${s.value.toFixed(d)} [${s.lo.toFixed(d)},${s.hi.toFixed(d)}]` : '—');
console.log('\n| σ | corr σ–error | CRPS | NLL | calib | cov50 | cov80 | cov90 | cov95 | sharpness | NRMSE al 50 % |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const [name, rows] of Object.entries(results)) {
  const g = pick => summarize(rows, pick);
  console.log(`| ${name} | ${f(g(r => r.unc_err_corr))} | ${f(g(r => r.crps), 4)} | ${f(g(r => r.nll))} | ${f(g(r => r.calib_error))} | ${f(g(r => r.coverage[50]), 2)} | ${f(g(r => r.coverage[80]), 2)} | ${f(g(r => r.coverage[90]), 2)} | ${f(g(r => r.coverage[95]), 2)} | ${f(g(r => r.sharpness), 4)} | ${f(g(r => r.rc[4]), 4)} |`);
}
for (const key of ['modality', 'type']) {
  console.log(`\nPor ${key}: corr σ–error (base → modelo × escala/modalidad), cobertura 90 %`);
  for (const k of [...new Set(runs.map(r => r[key]))]) {
    const a = results.base.filter(r => r[key] === k), b = results['modelo × escala/modalidad'].filter(r => r[key] === k);
    const g = (rows, pick) => summarize(rows, pick)?.value;
    console.log(`  ${k}: ${g(a, r => r.unc_err_corr)?.toFixed(3)} → ${g(b, r => r.unc_err_corr)?.toFixed(3)} · cov90 ${g(a, r => r.coverage[90])?.toFixed(3)} → ${g(b, r => r.coverage[90])?.toFixed(3)}`);
  }
}

if (process.argv.includes('--write')) {
  const w = fit(runs), c = calibrate(runs, w);
  writeFileSync(new URL('../reto-127/sigma-model.json', import.meta.url), JSON.stringify({
    version: 1, features: FEATURES, weights: w, scale: c.global, scale_by_modality: c.byModality,
    trained_on: { images: new Set(runs.map(r => r.id)).size, runs: runs.length, pixels: runs.reduce((a, r) => a + r.pixels.length, 0) },
    generated_at: new Date().toISOString()
  }, null, 2));
  console.log('Modelo guardado en reto-127/sigma-model.json');
}
