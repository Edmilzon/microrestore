import { useState } from 'react'
import { api } from '../services/api'
import type { Metrics, ImageRequest } from '../services/microrestore'
import type { Matrix } from '../services/trust'
import TrustFilter from './TrustFilter'
import ErrorDiagnostic from './ErrorDiagnostic'
import { btn, h2, muted, panel, small } from './ui'

type State = 'idle' | 'loading' | 'ready' | 'error'

// Pide una sola vez las matrices (σ, error, máscara) y las comparte con las herramientas.
export default function UncertaintyTools({ input, metrics }: { input: ImageRequest; metrics: Metrics }) {
  const [state, setState] = useState<State>('idle')
  const [matrix, setMatrix] = useState<Matrix | null>(null)

  async function load() {
    setState('loading')
    try {
      setMatrix(await api.predict({ ...input, format: 'matrix' }))
      setState('ready')
    } catch {
      setState('error')
    }
  }

  if (state === 'ready' && matrix) {
    return (
      <>
        <TrustFilter matrix={matrix} />
        <ErrorDiagnostic matrix={matrix} metrics={metrics} />
      </>
    )
  }

  return (
    <section className={panel} aria-labelledby="ut-title">
      <h2 id="ut-title" className={h2}>
        Análisis de incertidumbre
      </h2>
      <p className={`mb-3 ${muted} ${small}`}>
        Filtro de confianza y diagnóstico error vs σ. Necesitan los valores de cada píxel, que se piden a la API al activarlos.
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
