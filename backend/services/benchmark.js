import { readFileSync } from 'node:fs';
import { ApiError } from '../utils/errorHandler.js';

// La función HTTP solo lee el informe empacado. No reconstruye el catálogo
// durante una solicitud y no necesita Neon, Gemini ni las muestras originales.
// Resultados de las 122 imágenes oficiales (npm run official). Opcional: null si no existe.
function official() {
  try {
    return JSON.parse(readFileSync(new URL('../data-public/official.json', import.meta.url), 'utf8'));
  } catch {
    return null;
  }
}

export function benchmark() {
  try {
    const report = JSON.parse(readFileSync(new URL('../data-public/benchmark.json', import.meta.url), 'utf8'));
    if (!report.groups?.length || !report.case_count || !report.metrics) throw Error();
    return { ...report, official: official() };
  } catch {
    throw new ApiError(503, 'Falta un informe válido. Ejecuta npm run benchmark y vuelve a desplegar.');
  }
}
