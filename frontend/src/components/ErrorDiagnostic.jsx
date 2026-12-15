import { useMemo } from 'react'
import { errorVsSigma } from '../services/diagnostic.js'
import { formatMetric } from '../services/labels.js'
import ErrorSigmaChart from './ErrorSigmaChart.jsx'

function verdict(ratio) {
  if (ratio === null) return null
  if (ratio > 1.25) return { level: 'danger', text: `El error real es ${ratio.toFixed(1)} veces el que anuncia σ: la incertidumbre está subestimada, no te fíes de ella.` }
  if (ratio < 0.8) return { level: 'info', text: `El error real es solo el ${(ratio * 100).toFixed(0)} % del que anuncia σ: la incertidumbre es conservadora (sobrestimada).` }
  return { level: 'info', text: 'El error real es coherente con el que anuncia σ.' }
}

export default function ErrorDiagnostic({ matrix, metrics }) {
  const diag = useMemo(() => errorVsSigma(matrix), [matrix])
  const v = diag && verdict(diag.ratio)

  return (
    <section className="panel" aria-labelledby="diag-title">
      <h2 id="diag-title">Diagnóstico: error vs incertidumbre</h2>
      {!diag ? (
        <p className="muted">Sin imagen de referencia no se puede medir el error real, así que no hay diagnóstico.</p>
      ) : (
        <div className="diag">
          <ErrorSigmaChart bins={diag.bins} />
          <div className="trust-controls">
            <p className="small">
              Comprueba si σ señala dónde se equivoca la reconstrucción. Los puntos deben subir hacia la derecha y acercarse a la línea discontinua.
            </p>
            <dl className="trust-stats">
              <div>
                <dt>Corr. error–σ</dt>
                <dd>{formatMetric('error_std_corr', metrics?.error_std_corr)}</dd>
              </div>
              <div>
                <dt>Error real / error esperado</dt>
                <dd>{diag.ratio === null ? '—' : diag.ratio.toFixed(2)}</dd>
              </div>
            </dl>
            {v && <p className={`warning ${v.level}`}><span className="icon" aria-hidden="true">{v.level === 'danger' ? '⛔' : 'ℹ'}</span><span>{v.text}</span></p>}
          </div>
        </div>
      )}
    </section>
  )
}
