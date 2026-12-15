import { useMemo } from 'react'
import type { Metrics } from '../services/microrestore'
import { errorVsSigma } from '../services/diagnostic'
import { formatMetric } from '../services/labels'
import type { Matrix } from '../services/trust'
import type { Warning } from '../services/warnings'
import Alert from './Alert'
import ErrorSigmaChart from './ErrorSigmaChart'
import { h2, muted, panel, small, statBox, statGrid, statLabel, statValue } from './ui'

function verdict(ratio: number | null): Warning | null {
  if (ratio === null) return null
  if (ratio > 1.25)
    return { level: 'danger', text: `El error real es ${ratio.toFixed(1)} veces el que anuncia σ: la incertidumbre está subestimada, no te fíes de ella.` }
  if (ratio < 0.8)
    return { level: 'info', text: `El error real es solo el ${(ratio * 100).toFixed(0)} % del que anuncia σ: la incertidumbre es conservadora (sobrestimada).` }
  return { level: 'info', text: 'El error real es coherente con el que anuncia σ.' }
}

export default function ErrorDiagnostic({ matrix, metrics }: { matrix: Matrix; metrics: Metrics }) {
  const diag = useMemo(() => errorVsSigma(matrix), [matrix])
  const v = diag ? verdict(diag.ratio) : null

  return (
    <section className={panel} aria-labelledby="diag-title">
      <h2 id="diag-title" className={h2}>
        Diagnóstico: error vs incertidumbre
      </h2>
      {!diag ? (
        <p className={muted}>Sin imagen de referencia no se puede medir el error real, así que no hay diagnóstico.</p>
      ) : (
        <div className="mt-2 grid gap-4 md:grid-cols-[340px_1fr]">
          <ErrorSigmaChart bins={diag.bins} />
          <div className="flex flex-col gap-2.5">
            <p className={small}>
              Comprueba si σ señala dónde se equivoca la reconstrucción. Los puntos deben subir hacia la derecha y acercarse a la línea discontinua.
            </p>
            <dl className={statGrid}>
              <div className={statBox}>
                <dt className={statLabel}>Corr. error–σ</dt>
                <dd className={statValue}>{formatMetric('error_std_corr', metrics.error_std_corr)}</dd>
              </div>
              <div className={statBox}>
                <dt className={statLabel}>Error real / error esperado</dt>
                <dd className={statValue}>{diag.ratio === null ? '—' : diag.ratio.toFixed(2)}</dd>
              </div>
            </dl>
            {v && <Alert level={v.level}>{v.text}</Alert>}
          </div>
        </div>
      )}
    </section>
  )
}
