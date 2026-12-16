import type { Prediction } from './microrestore'
import { MASK_LABELS } from './labels'

export type WarningLevel = 'info' | 'warn' | 'danger'
export interface Warning {
  level: WarningLevel
  text: string
}

// Convierte los datos de la respuesta en avisos claros, no técnicos.
export function buildWarnings(r: Prediction): Warning[] {
  const out: Warning[] = []
  if (r.synthetic) {
    out.push({ level: 'info', text: 'La imagen es sintética (demostración). Los resultados no describen una muestra real.' })
  }
  if (r.calibrated) {
    out.push({
      level: 'info',
      text: 'La incertidumbre se calibró con validación interna: se ocultaron datos medidos con la misma forma de los huecos y se ajustó σ al error observado. En las 122 imágenes oficiales del reto, el 89 % de los píxeles cae dentro de ±1,645σ (ideal 90 %).',
    })
  } else {
    out.push({
      level: 'warn',
      text: 'La incertidumbre no está calibrada. Úsala para comparar zonas dentro de una imagen, no como probabilidad exacta.',
    })
  }
  const s = r.strategy
  if (s?.kind === 'cutoff') {
    out.push({ level: 'info', text: 'Se detectó un escaneo detenido: la zona sin medir se predice continuando el barrido. La media tiende al valor promedio y σ crece con la distancia a la última línea medida.' })
  } else if (s && (s.kind === 'fourier' || s.kind === 'blend')) {
    out.push({ level: 'info', text: `La imagen tiene estructura periódica: el relleno usa la red detectada en Fourier (peso ${Math.round((s.fourier_weight ?? 0) * 100)} %) además de la interpolación local.` })
  }
  if (r.missing_fraction > 0.4) {
    out.push({
      level: 'danger',
      text: `Falta el ${(r.missing_fraction * 100).toFixed(0)} % de la imagen. La reconstrucción es muy especulativa.`,
    })
  }
  if (r.mask_type === 'large_region' || r.mask_type === 'early_stop') {
    out.push({
      level: 'warn',
      text: `Con «${MASK_LABELS[r.mask_type]}» el algoritmo extrapola lejos del dato visible: puede perderse la forma de granos, bordes de dominio o el período de una red.`,
    })
  }
  const m = r.metrics
  if (m.coverage_2sigma != null && m.coverage_2sigma < 0.85) {
    out.push({
      level: 'danger',
      text: `Solo el ${(m.coverage_2sigma * 100).toFixed(0)} % de los huecos cae dentro de 2σ (ideal ≈ 95 %): la incertidumbre está subestimada.`,
    })
  }
  if (m.coverage_2sigma != null && m.coverage_2sigma > 0.99) {
    out.push({ level: 'info', text: 'La incertidumbre parece sobrestimada (cobertura 2σ cercana al 100 %).' })
  }
  if (!r.has_ground_truth) {
    out.push({ level: 'info', text: 'Sin imagen original completa no hay error real ni métricas de calidad.' })
  }
  return out
}
