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
  if (r.mask_kind) {
    out.push({
      level: 'info',
      text: 'Los organizadores del reto 1.27 conservan la referencia completa. El servidor oficial evalúa la media y la desviación estándar de los píxeles faltantes. Esta vista solo muestra la reconstrucción local.',
    })
  }
  if (r.calibrated) {
    out.push({
      level: 'info',
      text: 'La calibración interna copia la forma de los huecos sobre zonas medidas y ajusta σ según el error observado. Una validación independiente permite comprobar su precisión.',
    })
  } else {
    out.push({
      level: 'warn',
      text: 'La incertidumbre de esta reconstrucción no está calibrada. Úsala para comparar zonas de una misma imagen.',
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
  if (!r.has_ground_truth) {
    if (!r.mask_kind) out.push({ level: 'info', text: 'Para medir el error real hace falta una imagen completa de referencia.' })
    return out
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
  return out
}
