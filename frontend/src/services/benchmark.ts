import type { BenchmarkGroup, MetricKey } from './microrestore'

// Ayudas para colorear el dashboard. t = 0 es "bueno" y t = 1 es "malo".
const clamp = (x: number) => Math.max(0, Math.min(1, x))

export const IDEAL: Partial<Record<MetricKey, number>> = { coverage_1sigma: 0.6827, coverage_2sigma: 0.9545 }

// Cuánto se aleja un valor de lo deseable, entre 0 y 1.
// `row` son los valores de la misma modalidad: RMSE y NLL dependen de la escala de cada una.
export function badness(key: MetricKey, value: number | null | undefined, row: Array<number | null | undefined> = []): number | null {
  if (value == null) return null
  const ideal = IDEAL[key]
  if (ideal !== undefined) return clamp(Math.abs(value - ideal) / 0.2)
  if (key === 'ssim' || key === 'error_std_corr') return clamp(1 - value)
  if (key === 'rmse_normalized') return clamp(value / 0.2)
  // rmse, nll: menor es mejor, comparado dentro de la fila
  const vals = row.filter((v): v is number => v != null)
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  return max === min ? 0 : clamp((value - min) / (max - min))
}

// Sobre fondo oscuro: verde azulado = bien, naranja = mal. El número siempre se muestra en la celda.
export function cellColor(t: number | null): string {
  if (t == null) return 'transparent'
  return `hsl(${Math.round(175 - 150 * t)} 62% 22%)`
}

export function groupBenchmark(groups: BenchmarkGroup[]) {
  const modalities = [...new Set(groups.map((g) => g.modality))]
  const maskTypes = [...new Set(groups.map((g) => g.mask_type))]
  const byKey = new Map(groups.map((g) => [`${g.modality}|${g.mask_type}`, g]))
  return { modalities, maskTypes, get: (m: string, t: string) => byKey.get(`${m}|${t}`) }
}
