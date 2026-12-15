import { METRIC_INFO, formatMetric } from '../services/labels.js'

export default function MetricsPanel({ metrics, hasGroundTruth }) {
  return (
    <section className="panel" aria-labelledby="metrics-title">
      <h2 id="metrics-title">Métricas</h2>
      {!hasGroundTruth && (
        <p className="muted small">
          No hay imagen original completa, así que el error real no se puede medir.
        </p>
      )}
      <dl className="metrics">
        {Object.entries(METRIC_INFO).map(([key, info]) => (
          <div key={key} className="metric" title={info.hint}>
            <dt>{info.label}</dt>
            <dd className={metrics?.[key] == null ? 'na' : ''}>{formatMetric(key, metrics?.[key])}</dd>
            <p className="muted small">{info.hint}</p>
          </div>
        ))}
      </dl>
    </section>
  )
}
