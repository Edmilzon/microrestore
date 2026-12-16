import { useCallback, useEffect, useRef, useState } from 'react'
import { api, API_URL } from './services/api'
import { ApiError, type Catalog, type ImageRequest, type Prediction } from './services/microrestore'
import type { RealMaskType } from './services/labels'
import type { LoadState, Source, Status, View } from './services/types'
import Navbar from './components/Navbar'
import InputPanel from './components/InputPanel'
import ResultGrid from './components/ResultGrid'
import MetricsPanel from './components/MetricsPanel'
import TrustPanel from './components/TrustPanel'
import UncertaintyTools from './components/UncertaintyTools'
import Benchmark from './components/Benchmark'
import Hero from './components/Hero'
import { btn, h2, muted, panel } from './components/ui'

function downloadJson(result: Prediction) {
  // Se omiten las imágenes en base64 para que el JSON sea legible.
  const rest = Object.fromEntries(Object.entries(result).filter(([k]) => !k.endsWith('_image')))
  const blob = new Blob([JSON.stringify(rest, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${result.sample_id ?? 'imagen'}-${result.mask_type}-resultado.json`
  a.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [catalogState, setCatalogState] = useState<LoadState>('loading')
  const [source, setSource] = useState<Source>({ kind: 'none' })
  const [maskType, setMaskType] = useState<RealMaskType>('random_lines')
  const [percentage, setPercentage] = useState(20)
  const [seed, setSeed] = useState(42)
  const [status, setStatus] = useState<Status>('idle')
  const [result, setResult] = useState<Prediction | null>(null)
  const [lastInput, setLastInput] = useState<ImageRequest | null>(null) // petición de la última reconstrucción
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')
  const [view, setView] = useState<View>('viewer')
  const controller = useRef<AbortController | null>(null)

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
    if (source.kind === 'none') return
    controller.current?.abort()
    const ctrl = new AbortController()
    controller.current = ctrl
    setStatus('loading')
    setError('')
    const base = { mask_type: maskType, mask_params: { percentage, seed } }
    const input: ImageRequest =
      source.kind === 'sample' ? { sample_id: source.id, ...base } : { image: source.file, ...base }
    try {
      const res = await api.predict(input, ctrl.signal)
      setResult(res)
      setLastInput(input)
      setRunId((n) => n + 1)
      setStatus('success')
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      setError(
        e instanceof ApiError
          ? `${e.message} (código ${e.status})`
          : `No se pudo contactar con el backend en ${API_URL}. ¿Está corriendo «npm start» en backend/?`,
      )
      setStatus('error')
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-ink-950 text-ink-100">
      {/* Fondo: dos halos (frío arriba a la izquierda, cálido a la derecha) y una cuadrícula que se desvanece. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(56rem_30rem_at_10%_-10%,rgb(124_92_255/0.28),transparent),radial-gradient(48rem_28rem_at_100%_0%,rgb(24_212_255/0.13),transparent),radial-gradient(40rem_24rem_at_60%_110%,rgb(255_45_120/0.08),transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.03)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.03)_1px,transparent_1px)] bg-size-[44px_44px] [mask-image:linear-gradient(to_bottom,black,transparent_65%)]"
      />
      <div className="relative z-10">
      <Navbar view={view} onView={setView} apiUrl={API_URL} />

      <div className="mx-auto max-w-350 px-5 pt-4 pb-16">
        <div hidden={view !== 'viewer'}>
          <Hero />
        </div>

        <div hidden={view !== 'benchmark'}>
          <Benchmark />
        </div>

        <main className="grid items-start gap-4 lg:grid-cols-[340px_1fr]" hidden={view !== 'viewer'}>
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

          <div aria-live="polite">
            {status === 'idle' && (
              <section className={`${panel} ${muted}`}>
                <h2 className={h2}>Resultado</h2>
                <p>
                  Elige una muestra, el tipo de dato faltante y pulsa <strong>Reconstruir</strong>.
                </p>
              </section>
            )}
            {status === 'error' && (
              <section className={`${panel} border-heat-600`} role="alert">
                <h2 className={`${h2} text-heat-600`}>No se pudo reconstruir</h2>
                <p className="mb-3">{error}</p>
                <button type="button" className={btn} onClick={run}>
                  Reintentar
                </button>
              </section>
            )}
            {status === 'loading' && !result && <section className={`${panel} ${muted}`}>Reconstruyendo…</section>}
            {result && status !== 'error' && (
              <div className={status === 'loading' ? 'pointer-events-none opacity-50' : ''}>
                <section className={panel}>
                  <div className="flex items-start justify-between">
                    <h2 className={h2}>Resultado</h2>
                    <button type="button" className={btn} onClick={() => downloadJson(result)}>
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
      </div>
    </div>
  )
}
