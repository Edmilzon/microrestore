import type { Prediction } from '../services/microrestore'
import { MASK_LABELS } from '../services/labels'
import { buildWarnings } from '../services/warnings'
import Alert from './Alert'
import { small } from './ui'

const METHOD_LABELS: Record<string, string> = {
  local: 'interpolación local con σ calibrada',
  structured: 'estructura (AR / Fourier) con σ calibrada',
  hybrid: 'híbrido con Gemini',
}

export default function TrustPanel({ result }: { result: Prediction }) {
  const warnings = buildWarnings(result)
  return (
    <section aria-label="Confianza y advertencias">
      <p className={`${small} text-ink-200`}>
        Método:{' '}
        <strong>
          {result.method === 'local' && !result.calibrated ? 'interpolación local con σ heurística' : (METHOD_LABELS[result.method] ?? result.method)}
        </strong>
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
