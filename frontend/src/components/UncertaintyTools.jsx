import { useState } from 'react'
import { api } from '../services/api.js'
import TrustFilter from './TrustFilter.jsx'
import ErrorDiagnostic from './ErrorDiagnostic.jsx'

// Pide una sola vez las matrices (σ, error, máscara) y las comparte con las herramientas.
export default function UncertaintyTools({ input, metrics }) {
  const [state, setState] = useState('idle') // idle | loading | ready | error
  const [matrix, setMatrix] = useState(null)

  async function load() {
    setState('loading')
    try {
      setMatrix(await api.predict({ ...input, format: 'matrix' }))
      setState('ready')
    } catch {
      setState('error')
    }
  }

  if (state === 'ready') {
    return (
      <>
        <TrustFilter matrix={matrix} />
        <ErrorDiagnostic matrix={matrix} metrics={metrics} />
      </>
    )
  }

  return (
    <section className="panel" aria-labelledby="ut-title">
      <h2 id="ut-title">Análisis de incertidumbre</h2>
      <p className="muted small">
        Filtro de confianza y diagnóstico error vs σ. Necesitan los valores de cada píxel, que se piden a la API al activarlos.
      </p>
      {state === 'loading' ? (
        <p className="muted">Calculando matrices…</p>
      ) : (
        <button type="button" onClick={load}>
          Activar análisis
        </button>
      )}
      {state === 'error' && (
        <p className="inline-error" role="alert">
          No se pudo obtener la información de incertidumbre. Pulsa para reintentar.
        </p>
      )}
    </section>
  )
}
