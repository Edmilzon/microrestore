import { benchmark } from './benchmark.js';
import { predict } from './predict.js';
import { MODALITIES } from './catalog.js';
import { TYPES } from '../algorithms/masks.js';
import { ApiError, requireValue } from '../utils/errorHandler.js';

const MAX_LIMIT = 6;

/**
 * Ejemplos del benchmark para la galería de éxitos y fallos. Se ordenan por el error
 * normalizado (RMSE entre el rango de la imagen), que permite comparar modalidades distintas,
 * y se reconstruyen con los mismos parámetros del benchmark para que las cifras coincidan.
 */
export async function cases({ order = 'worst', limit = '3', modality = null, mask_type: maskType = null } = {}) {
  requireValue(order === 'worst' || order === 'best', 'order debe ser worst o best.');
  const count = Number(limit);
  requireValue(Number.isInteger(count) && count >= 1 && count <= MAX_LIMIT, `limit debe ser un entero de 1 a ${MAX_LIMIT}.`);
  requireValue(modality === null || MODALITIES.includes(modality), 'Modalidad no válida.');
  requireValue(maskType === null || TYPES.includes(maskType), 'Tipo de máscara no válido.');

  const report = benchmark();
  if (!Array.isArray(report.cases)) throw new ApiError(503, 'El informe no incluye los casos. Ejecuta npm run benchmark y vuelve a desplegar.');
  const pool = report.cases.filter(c =>
    (modality === null || c.modality === modality) &&
    (maskType === null || c.mask_type === maskType) &&
    Number.isFinite(c.metrics.rmse_normalized));
  requireValue(pool.length, 'No hay casos con esos filtros.', 404);
  const sign = order === 'worst' ? -1 : 1;
  pool.sort((a, b) => sign * (a.metrics.rmse_normalized - b.metrics.rmse_normalized));

  const results = [];
  for (const item of pool.slice(0, count)) {
    results.push({
      rank: results.length + 1,
      ...await predict({ sample_id: item.sample_id, mask_type: item.mask_type, mask_params: report.mask_params })
    });
  }
  return { order, total: pool.length, mask_params: report.mask_params, cases: results };
}
