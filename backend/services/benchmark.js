import { readFileSync } from 'node:fs';
import { ApiError } from '../utils/errorHandler.js';

// La función HTTP solo lee el informe empacado. No reconstruye el catálogo
// durante una solicitud y no necesita Neon, Gemini ni las muestras originales.
export function benchmark() {
  try {
    const report = JSON.parse(readFileSync(new URL('../data-public/benchmark.json', import.meta.url), 'utf8'));
    if (!report.groups?.length || !report.case_count || !report.metrics) throw Error();
    return report;
  } catch {
    throw new ApiError(503, 'Falta un informe válido. Ejecuta npm run benchmark y vuelve a desplegar.');
  }
}
