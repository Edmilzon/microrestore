export const MODALITY_LABELS = {
  afm_height: 'AFM Height',
  pfm_amplitude: 'PFM Amplitude',
  topography: 'Topography',
  kpfm: 'KPFM',
  haadf_stem: 'HAADF-STEM',
}

export const MASK_LABELS = {
  scan_lines: 'Líneas de barrido',
  random_lines: 'Líneas aleatorias',
  large_region: 'Región grande',
  small_holes: 'Huecos pequeños',
  dropped_pixels: 'Píxeles perdidos',
  early_stop: 'Barrido interrumpido',
}

export const MASK_TYPES = Object.keys(MASK_LABELS)

export const MASK_HINTS = {
  scan_lines: 'Filas distribuidas regularmente.',
  random_lines: 'Filas perdidas al azar.',
  large_region: 'Un rectángulo completo sin datos.',
  small_holes: 'Huecos circulares dispersos.',
  dropped_pixels: 'Píxeles sueltos sin medir.',
  early_stop: 'Las últimas filas del barrido no se midieron.',
}

export const METRIC_INFO = {
  rmse: { label: 'RMSE', hint: 'Error cuadrático medio en los huecos. Menor es mejor.', digits: 4 },
  ssim: { label: 'SSIM', hint: 'Similitud estructural con el original (0–1). Mayor es mejor.', digits: 3 },
  nll: { label: 'NLL', hint: 'Log-verosimilitud negativa gaussiana. Puede ser negativa; menor es mejor.', digits: 2 },
  coverage_1sigma: { label: 'Cobertura 1σ', hint: 'Fracción de huecos con error ≤ 1σ. Ideal ≈ 68 %.', percent: true },
  coverage_2sigma: { label: 'Cobertura 2σ', hint: 'Fracción de huecos con error ≤ 2σ. Ideal ≈ 95 %.', percent: true },
  error_std_corr: { label: 'Corr. error–σ', hint: 'Correlación entre error absoluto e incertidumbre. Mayor indica que σ señala dónde falla.', digits: 2 },
}

export function formatMetric(key, value) {
  if (value === null || value === undefined) return 'Sin referencia'
  const info = METRIC_INFO[key]
  if (info?.percent) return `${(value * 100).toFixed(1)} %`
  return value.toFixed(info?.digits ?? 3)
}
