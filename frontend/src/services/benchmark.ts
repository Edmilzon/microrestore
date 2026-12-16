import type { BenchmarkGroup, MetricKey, OfficialMethod, OfficialMetric, OfficialScores } from './microrestore'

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

// ---------------------------------------------------------------- resultados oficiales

export const OFFICIAL_INFO: Record<OfficialMetric, { label: string; hint: string; better: 'low' | 'high' | 'target'; digits: number }> = {
  nrmse: { label: 'NRMSE', hint: 'Error cuadrático medio / rango de la imagen', better: 'low', digits: 3 },
  nmae: { label: 'NMAE', hint: 'Error absoluto medio / rango', better: 'low', digits: 3 },
  psnr: { label: 'PSNR', hint: 'Relación señal-ruido de pico (dB)', better: 'high', digits: 1 },
  ssim: { label: 'SSIM', hint: 'Similitud estructural en los huecos', better: 'high', digits: 3 },
  pearson: { label: 'Pearson', hint: 'Correlación con los valores reales', better: 'high', digits: 3 },
  crps: { label: 'CRPS', hint: 'Exactitud e incertidumbre en un número', better: 'low', digits: 4 },
  calib_error: { label: 'Error de calibración', hint: 'Diferencia media entre cobertura real y anunciada (50/80/90/95 %)', better: 'low', digits: 3 },
  coverage_90: { label: 'Cobertura 90 %', hint: 'Píxeles con el valor real dentro de ±1,645σ (ideal 0,90)', better: 'target', digits: 3 },
  unc_err_corr: { label: 'Corr. σ–error', hint: '¿σ crece donde crece el error?', better: 'high', digits: 3 },
}

export const OFFICIAL_METHODS: Array<{ id: string; label: string; detail: string }> = [
  { id: 'structured', label: 'v2 structured', detail: 'AR / Fourier + σ calibrada (final)' },
  { id: 'calibrated', label: 'v1 calibrado', detail: 'Interpolación local + σ calibrada' },
  { id: 'raw', label: 'v1 sin calibrar', detail: 'Interpolación local, σ bruta' },
]

export const OFFICIAL_DATASETS: Record<string, string> = {
  afm_height: 'AFM Height',
  pfm_amplitude: 'PFM Amplitude',
  topography: 'Topography',
  kpfm: 'KPFM',
  stem: 'HAADF-STEM',
}

export const OFFICIAL_MASKS: Record<string, string> = {
  scan_lines: 'Líneas de barrido',
  random_lines: 'Líneas aleatorias',
  lakes: 'Región grande',
  blobs: 'Huecos pequeños',
  dropped_pixels: 'Píxeles perdidos',
  cutoff: 'Barrido interrumpido',
}

export function formatOfficial(key: OfficialMetric, v: number | undefined): string {
  return v == null || !Number.isFinite(v) ? '—' : v.toFixed(OFFICIAL_INFO[key].digits).replace('.', ',')
}

// t entre 0 (mejor de la columna) y 1 (peor), según la dirección de la métrica.
export function officialBadness(key: OfficialMetric, value: number, column: number[]): number {
  const info = OFFICIAL_INFO[key]
  const score = (v: number) => (info.better === 'target' ? Math.abs(v - 0.9) : info.better === 'low' ? v : -v)
  const vals = column.map(score)
  const min = Math.min(...vals), max = Math.max(...vals)
  return max === min ? 0 : clamp((score(value) - min) / (max - min))
}

// Promedio por tipo de máscara sobre los datasets (cada dataset pesa igual).
export function byMask(method: OfficialMethod): Record<string, OfficialScores> {
  const acc: Record<string, OfficialScores[]> = {}
  for (const d of Object.values(method.datasets)) for (const [k, v] of Object.entries(d.by_group)) (acc[k] ??= []).push(v)
  return Object.fromEntries(
    Object.entries(acc).map(([k, list]) => [
      k,
      Object.fromEntries((Object.keys(OFFICIAL_INFO) as OfficialMetric[]).map((m) => [m, list.reduce((a, v) => a + v[m], 0) / list.length])) as OfficialScores,
    ]),
  )
}
