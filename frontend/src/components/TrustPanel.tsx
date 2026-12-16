import type { Prediction } from '../services/microrestore'
import { MASK_LABELS } from '../services/labels'
import { buildWarnings } from '../services/warnings'
import Alert from './Alert'
import { h2, panel, small } from './ui'

export default function TrustPanel({ result }: { result: Prediction }) {
  const warnings = buildWarnings(result)
  return (
    <section className={panel} aria-labelledby="trust-title">
      <h2 id="trust-title" className={h2}>
        Confianza y advertencias
      </h2>
      <p className={small}>
        Método: <strong>{result.method === 'local' ? (result.calibrated ? 'interpolación local con σ calibrada' : 'interpolación local con σ heurística') : result.method === 'structured' ? 'reconstrucción estructurada' : result.method}</strong>
        {' · '}Faltante: <strong>{(result.missing_fraction * 100).toFixed(1)} %</strong>
        {' · '}Máscara: <strong>{result.mask_type === 'custom' ? 'Propia' : MASK_LABELS[result.mask_type]}</strong>
        {result.mask_kind && <code className="ml-1 text-signal">({result.mask_kind})</code>}
      </p>
      <ul className="mt-3 flex list-none flex-col gap-2 p-0">
        {warnings.map((w, i) => (
          <li key={i}>
            <Alert level={w.level}>{w.text}</Alert>
          </li>
        ))}
      </ul>
    </section>
  )
}
