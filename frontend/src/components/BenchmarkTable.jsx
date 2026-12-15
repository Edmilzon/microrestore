import { MODALITY_LABELS, MASK_LABELS, METRIC_INFO, formatMetric } from '../services/labels.js'
import { badness, cellColor, groupBenchmark } from '../services/benchmark.js'

export default function BenchmarkTable({ groups, metric, selected, onSelect }) {
  const { modalities, maskTypes, get } = groupBenchmark(groups)

  return (
    <div className="table-wrap">
      <table className="bench-table">
        <caption className="muted small">
          {METRIC_INFO[metric].hint} Pulsa una celda para ver su curva de calibración.
        </caption>
        <thead>
          <tr>
            <th scope="col">Modalidad</th>
            {maskTypes.map((t) => (
              <th key={t} scope="col">
                {MASK_LABELS[t] ?? t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {modalities.map((m) => {
            const row = maskTypes.map((t) => get(m, t)?.metrics?.[metric])
            return (
              <tr key={m}>
                <th scope="row">{MODALITY_LABELS[m] ?? m}</th>
                {maskTypes.map((t, i) => {
                  const g = get(m, t)
                  const value = g?.metrics?.[metric]
                  const isSel = selected?.modality === m && selected?.mask_type === t
                  return (
                    <td key={t} style={{ background: cellColor(badness(metric, value, row)) }}>
                      {g ? (
                        <button
                          type="button"
                          className={`cell${isSel ? ' selected' : ''}`}
                          aria-pressed={isSel}
                          onClick={() => onSelect(g)}
                          title={`${g.count} imágenes`}
                        >
                          {formatMetric(metric, row[i])}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
