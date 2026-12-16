import { useEffect, useRef, useState } from 'react'
import { api } from '../services/api'
import type { Metrics, ImageRequest } from '../services/microrestore'
import type { Matrix } from '../services/trust'
import TrustFilter from './TrustFilter'
import ErrorDiagnostic from './ErrorDiagnostic'
import { btn, h2, muted, panel, small } from './ui'

type State = 'idle' | 'loading' | 'ready' | 'error'

interface Props {
  input: ImageRequest
  metrics: Metrics
  hasGroundTruth: boolean
}

// Las matrices se solicitan al activar el análisis y se comparten entre las herramientas.
export default function UncertaintyTools({ input, metrics, hasGroundTruth }: Props) {
  const [state, setState] = useState<State>('idle')
  const [matrix, setMatrix] = useState<Matrix | null>(null)
  const pending = useRef<AbortController | null>(null)

  useEffect(() => () => pending.current?.abort(), [])

  async function load() {
    pending.current?.abort()
    const ctrl = new AbortController()
    pending.current = ctrl
    setState('loading')
    try {
      const result = await api.predict({ ...input, format: 'matrix' }, ctrl.signal)
      if (ctrl.signal.aborted) return
      setMatrix(result)
      setState('ready')
    } catch {
      if (!ctrl.signal.aborted) setState('error')
    }
  }

  if (state === 'ready' && matrix) {
    return (
      <>
        <TrustFilter matrix={matrix} />
        {hasGroundTruth && matrix.has_ground_truth && matrix.abs_error_image && (
          <ErrorDiagnostic matrix={matrix} metrics={metrics} />
        )}
      </>
    )
  }

  return (
    <section className={panel} aria-labelledby="ut-title">
      <h2 id="ut-title" className={h2}>
        Análisis de incertidumbre
      </h2>
      <p className={`mb-3 ${muted} ${small}`}>
        Identifica los huecos con mayor incertidumbre mediante un filtro ajustable.
        {hasGroundTruth && ' Compara la incertidumbre estimada con el error observado.'}
      </p>
      {state === 'loading' ? (
        <p className={muted}>Calculando matrices…</p>
      ) : (
        <button type="button" className={btn} onClick={load}>
          Activar análisis
        </button>
      )}
      {state === 'error' && (
        <p className="mt-2 text-sm text-heat-600" role="alert">
          No se pudo obtener la información de incertidumbre. Pulsa para reintentar.
        </p>
      )}
    </section>
  )
}
