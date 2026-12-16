import type { MaskType, MetricKey } from './microrestore'

export type RealMaskType = Exclude<MaskType, 'custom'>

export const MODALITY_LABELS: Record<string, string> = {
  afm_height: 'AFM Height',
  pfm_amplitude: 'PFM Amplitude',
  topography: 'Topography',
  kpfm: 'KPFM',
  haadf_stem: 'HAADF-STEM',
}

export const MASK_LABELS: Record<RealMaskType, string> = {
  scan_lines: 'Líneas de barrido',
  random_lines: 'Líneas aleatorias',
  large_region: 'Región grande',
  small_holes: 'Huecos pequeños',
  dropped_pixels: 'Píxeles perdidos',
  early_stop: 'Barrido interrumpido',
}

export const MASK_TYPES = Object.keys(MASK_LABELS) as RealMaskType[]

export const MASK_HINTS: Record<RealMaskType, string> = {
  scan_lines: 'Filas distribuidas regularmente.',
  random_lines: 'Filas perdidas al azar.',
  large_region: 'Un rectángulo completo sin datos.',
  small_holes: 'Huecos circulares dispersos.',
  dropped_pixels: 'Píxeles sueltos sin medir.',
  early_stop: 'Las últimas filas del barrido no se midieron.',
}

interface MetricInfo {
  label: string
  hint: string
  digits?: number
  percent?: boolean
}

export const METRIC_INFO: Record<MetricKey, MetricInfo> = {
  rmse: { label: 'RMSE', hint: 'Error cuadrático medio en los huecos. Menor es mejor.', digits: 4 },
  rmse_normalized: {
    label: 'Error normalizado',
    hint: 'RMSE dividido por el rango de la imagen. Comparable entre imágenes y modalidades. Menor es mejor.',
    percent: true,
  },
  ssim: { label: 'SSIM', hint: 'Similitud estructural con el original (0–1). Mayor es mejor.', digits: 3 },
  nll: { label: 'NLL', hint: 'Log-verosimilitud negativa gaussiana. Puede ser negativa; menor es mejor.', digits: 2 },
  coverage_1sigma: { label: 'Cobertura 1σ', hint: 'Fracción de huecos con error ≤ 1σ. Ideal ≈ 68 %.', percent: true },
  coverage_2sigma: { label: 'Cobertura 2σ', hint: 'Fracción de huecos con error ≤ 2σ. Ideal ≈ 95 %.', percent: true },
  error_std_corr: {
    label: 'Corr. error–σ',
    hint: 'Correlación entre error absoluto e incertidumbre. Mayor indica que σ señala dónde falla.',
    digits: 2,
  },
}

export const METRIC_KEYS = Object.keys(METRIC_INFO) as MetricKey[]

export function formatMetric(key: MetricKey, value: number | null | undefined): string {
  if (value === null || value === undefined) return 'Sin referencia'
  const info = METRIC_INFO[key]
  if (info.percent) return `${(value * 100).toFixed(1)} %`
  return value.toFixed(info.digits ?? 3)
}
