import { readFileSync } from 'node:fs';
import { ApiError } from '../utils/errorHandler.js';

// La función HTTP solo lee el informe empacado. No reconstruye el catálogo
// durante una solicitud y no necesita Neon, Gemini ni las muestras originales.
export function benchmark() {
  try {
    const report = JSON.parse(readFileSync(new URL('../reto-127/benchmark.json', import.meta.url), 'utf8'));
    if (report.validation !== 'observed_holdout' || report.synthetic !== false ||
        report.sample_count !== 122 || report.case_count !== report.sample_count ||
        !Array.isArray(report.cases) || report.cases.length !== report.case_count ||
        !report.groups?.length || !report.metrics || !report.held_pixels) throw Error();
    return report;
  } catch {
    throw new ApiError(503, 'Falta un informe válido. Ejecuta npm run benchmark y vuelve a desplegar.');
  }
}
