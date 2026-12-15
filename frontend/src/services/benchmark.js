// Ayudas para colorear el dashboard. t = 0 es "bueno" y t = 1 es "malo".
const clamp = (x) => Math.max(0, Math.min(1, x))

export const IDEAL = { coverage_1sigma: 0.6827, coverage_2sigma: 0.9545 }

// Cuánto se aleja un valor de lo deseable, entre 0 y 1.
// `row` son los valores de la misma modalidad: RMSE y NLL dependen de la escala de cada una.
export function badness(key, value, row = []) {
  if (value == null) return null
  if (key in IDEAL) return clamp(Math.abs(value - IDEAL[key]) / 0.2)
  if (key === 'ssim') return clamp(1 - value)
  if (key === 'error_std_corr') return clamp(1 - value)
  // rmse, nll: menor es mejor, comparado dentro de la fila
  const vals = row.filter((v) => v != null)
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  return max === min ? 0 : clamp((value - min) / (max - min))
}

export function cellColor(t) {
  if (t == null) return 'transparent'
  return `hsl(${Math.round(120 * (1 - t))}, 60%, 85%)`
}

export function groupBenchmark(groups) {
  const modalities = [...new Set(groups.map((g) => g.modality))]
  const maskTypes = [...new Set(groups.map((g) => g.mask_type))]
  const byKey = new Map(groups.map((g) => [`${g.modality}|${g.mask_type}`, g]))
  return { modalities, maskTypes, get: (m, t) => byKey.get(`${m}|${t}`) }
}
