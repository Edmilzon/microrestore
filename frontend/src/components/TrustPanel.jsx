import { MASK_LABELS } from '../services/labels.js'
import { buildWarnings } from '../services/warnings.js'

const ICON = { info: 'ℹ', warn: '⚠', danger: '⛔' }
const LEVEL_LABEL = { info: 'Información', warn: 'Precaución', danger: 'Riesgo alto' }

export default function TrustPanel({ result }) {
  const warnings = buildWarnings(result)
  return (
    <section className="panel" aria-labelledby="trust-title">
      <h2 id="trust-title">Confianza y advertencias</h2>
      <p className="small">
        Método: <strong>{result.method === 'local' ? 'interpolación local con σ heurística' : result.method}</strong>
        {' · '}Faltante: <strong>{(result.missing_fraction * 100).toFixed(1)} %</strong>
        {' · '}Máscara: <strong>{MASK_LABELS[result.mask_type] ?? result.mask_type}</strong>
      </p>
      <ul className="warnings">
        {warnings.map((w, i) => (
          <li key={i} className={`warning ${w.level}`}>
            <span className="icon" aria-label={LEVEL_LABEL[w.level]}>
              {ICON[w.level]}
            </span>
            <span>{w.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
