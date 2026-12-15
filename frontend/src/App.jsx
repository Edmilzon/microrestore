import { useCallback, useEffect, useRef, useState } from 'react'
import { api, API_URL } from './services/api.js'
import InputPanel from './components/InputPanel.jsx'
import ResultGrid from './components/ResultGrid.jsx'
import MetricsPanel from './components/MetricsPanel.jsx'
import TrustPanel from './components/TrustPanel.jsx'
import UncertaintyTools from './components/UncertaintyTools.jsx'
import Benchmark from './components/Benchmark.jsx'
import './App.css'

function downloadJson(result) {
  // Se omiten las imágenes en base64 para que el JSON sea legible.
  const rest = Object.fromEntries(
    Object.entries(result).filter(([k]) => !k.endsWith('_image')),
  )
  const blob = new Blob([JSON.stringify(rest, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${result.sample_id ?? 'imagen'}-${result.mask_type}-resultado.json`
  a.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [catalog, setCatalog] = useState(null)
  const [catalogState, setCatalogState] = useState('loading')
  const [source, setSource] = useState({ kind: 'none' })
  const [maskType, setMaskType] = useState('random_lines')
  const [percentage, setPercentage] = useState(20)
  const [seed, setSeed] = useState(42)
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [result, setResult] = useState(null)
  const [lastInput, setLastInput] = useState(null) // petición de la última reconstrucción
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')
  const [view, setView] = useState('viewer') // viewer | benchmark
  const controller = useRef(null)

  const fetchCatalog = useCallback(() => {
    api
      .samples()
      .then((c) => {
        setCatalog(c)
        setCatalogState('ready')
        const first = Object.values(c.samples).flat()[0]
        if (first) setSource((s) => (s.kind === 'none' ? { kind: 'sample', id: first.id, name: first.name } : s))
      })
      .catch(() => setCatalogState('error'))
  }, [])

  const retryCatalog = useCallback(() => {
    setCatalogState('loading')
    fetchCatalog()
  }, [fetchCatalog])

  useEffect(() => {
    fetchCatalog()
  }, [fetchCatalog])

  async function run() {
    controller.current?.abort()
    const ctrl = new AbortController()
    controller.current = ctrl
    setStatus('loading')
    setError('')
    const base = { mask_type: maskType, mask_params: { percentage, seed } }
    const input =
      source.kind === 'sample' ? { sample_id: source.id, ...base } : { image: source.file, ...base }
    try {
      const res = await api.predict(input, ctrl.signal)
      setResult(res)
      setLastInput(input)
      setRunId((n) => n + 1)
      setStatus('success')
    } catch (e) {
      if (e.name === 'AbortError') return
      setError(
        e.status
          ? `${e.message} (código ${e.status})`
          : `No se pudo contactar con el backend en ${API_URL}. ¿Está corriendo «npm start» en backend/?`,
      )
      setStatus('error')
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>MicroRestore</h1>
          <p className="muted">Reconstrucción de imágenes de microscopía con mapa de incertidumbre</p>
        </div>
        <span className="badge">API: {API_URL}</span>
      </header>

      <nav className="tabs" aria-label="Vistas">
        {[
          ['viewer', 'Reconstrucción'],
          ['benchmark', 'Benchmark'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tab${view === id ? ' active' : ''}`}
            aria-current={view === id ? 'page' : undefined}
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div hidden={view !== 'benchmark'}>
        <Benchmark />
      </div>

      <main className="layout" hidden={view !== 'viewer'}>
        <InputPanel
          catalog={catalog}
          catalogState={catalogState}
          onRetryCatalog={retryCatalog}
          source={source}
          onSource={setSource}
          maskType={maskType}
          onMaskType={setMaskType}
          percentage={percentage}
          onPercentage={setPercentage}
          seed={seed}
          onSeed={setSeed}
          onRun={run}
          running={status === 'loading'}
        />

        <div className="results" aria-live="polite">
          {status === 'idle' && (
            <section className="panel placeholder">
              <h2>2 · Resultado</h2>
              <p>Elige una muestra, el tipo de dato faltante y pulsa <strong>Reconstruir</strong>.</p>
            </section>
          )}
          {status === 'error' && (
            <section className="panel error" role="alert">
              <h2>No se pudo reconstruir</h2>
              <p>{error}</p>
              <button type="button" onClick={run}>
                Reintentar
              </button>
            </section>
          )}
          {status === 'loading' && !result && (
            <section className="panel placeholder">
              <p>Reconstruyendo…</p>
            </section>
          )}
          {result && status !== 'error' && (
            <div className={status === 'loading' ? 'stale' : ''}>
              <section className="panel">
                <div className="panel-head">
                  <h2>2 · Resultado</h2>
                  <button type="button" onClick={() => downloadJson(result)}>
                    Descargar JSON
                  </button>
                </div>
                <ResultGrid result={result} />
              </section>
              <TrustPanel result={result} />
              {lastInput && <UncertaintyTools key={runId} input={lastInput} metrics={result.metrics} />}
              <MetricsPanel metrics={result.metrics} hasGroundTruth={result.has_ground_truth} />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
