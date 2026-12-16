import { useCallback, useEffect, useRef, useState } from 'react'
import { api, API_URL } from './services/api'
import { ApiError, type Catalog, type ImageRequest, type Modality, type Prediction } from './services/microrestore'
import type { RealMaskType } from './services/labels'
import type { LoadState, Source, Status, View } from './services/types'
import Navbar from './components/Navbar'
import InputPanel from './components/InputPanel'
import ResultTabs from './components/ResultTabs'
import Benchmark from './components/Benchmark'
import Gallery from './components/Gallery'
import Landing from './components/Landing'
import FieldCanvas from './components/FieldCanvas'
import { btn } from './components/ui'

function downloadJson(result: Prediction) {
  // Se omiten las imágenes y las matrices para que el JSON sea legible.
  const rest = Object.fromEntries(Object.entries(result).filter(([k]) => !k.endsWith('_image') && k !== 'matrices'))
  const blob = new Blob([JSON.stringify(rest, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${result.sample_id ?? 'imagen'}-${result.mask_type}-resultado.json`
  a.click()
  URL.revokeObjectURL(url)
}

interface RunOptions {
  source: Source
  maskType: RealMaskType
  percentage: number
  seed: number
}

export default function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [catalogState, setCatalogState] = useState<LoadState>('loading')
  const [source, setSource] = useState<Source>({ kind: 'none' })
  const [maskType, setMaskType] = useState<RealMaskType>('random_lines')
  const [percentage, setPercentage] = useState(20)
  const [seed, setSeed] = useState(42)
  const [modality, setModality] = useState<Modality | ''>('')
  const [useOwnMask, setUseOwnMask] = useState(false)
  const [ownMask, setOwnMask] = useState<File | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [result, setResult] = useState<Prediction | null>(null)
  const [error, setError] = useState('')
  const [view, setView] = useState<View>('home')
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

  // `next` permite lanzar una reconstrucción con otros valores (por ejemplo desde la galería).
  async function run(next?: RunOptions) {
    const src = next?.source ?? source
    if (src.kind === 'none') return
    const mt = next?.maskType ?? maskType
    const params = { percentage: next?.percentage ?? percentage, seed: next?.seed ?? seed }
    controller.current?.abort()
    const ctrl = new AbortController()
    controller.current = ctrl
    setStatus('loading')
    setError('')
    // format 'both': los PNG para mostrar y las matrices para el filtro de confianza y el diagnóstico.
    let input: ImageRequest
    if (src.kind === 'sample') {
      input = { sample_id: src.id, mask_type: mt, mask_params: params, format: 'both', method: 'structured' }
    } else {
      const extra = modality ? { modality } : {}
      input =
        useOwnMask && ownMask
          ? { image: src.file, mask_type: 'custom', mask: ownMask, ...extra, format: 'both', method: 'structured' }
          : { image: src.file, mask_type: mt, mask_params: params, ...extra, format: 'both', method: 'structured' }
    }
    try {
      const res = await api.predict(input, ctrl.signal)
      setResult(res)
      setStatus('success')
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      setError(
        e instanceof ApiError
          ? `${e.message} (código ${e.status})`
          : import.meta.env.DEV
            ? `No se pudo contactar con el backend en ${API_URL}. ¿Está corriendo «npm start» en backend/?`
            : 'No se pudo contactar con el servicio de reconstrucción. Inténtalo de nuevo en unos segundos.',
      )
      setStatus('error')
    }
  }

  function openFromGallery(sampleId: string, name: string, mt: RealMaskType, pct: number, sd: number) {
    const next: RunOptions = { source: { kind: 'sample', id: sampleId, name }, maskType: mt, percentage: pct, seed: sd }
    setSource(next.source)
    setMaskType(mt)
    setPercentage(pct)
    setSeed(sd)
    setView('viewer')
    void run(next)
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-ink-950 text-ink-100">
      {/* Fondo: halos de color y una cuadrícula que se desvanece. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(56rem_30rem_at_10%_-10%,rgb(124_92_255/0.28),transparent),radial-gradient(48rem_28rem_at_100%_0%,rgb(24_212_255/0.13),transparent),radial-gradient(40rem_24rem_at_60%_110%,rgb(255_45_120/0.08),transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.03)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.03)_1px,transparent_1px)] bg-size-[44px_44px] [mask-image:linear-gradient(to_bottom,black,transparent_65%)]"
      />
      <div className="relative z-10">
        <Navbar view={view} onView={setView} />

        <div className="mx-auto max-w-350 px-5">
          {view === 'home' && <Landing onView={setView} />}

          <div hidden={view !== 'benchmark'} className="pt-4 pb-16">
            <Benchmark />
          </div>

          {view === 'gallery' && (
            <div className="pt-4 pb-16">
              <Gallery onOpen={openFromGallery} />
            </div>
          )}

          {/* La herramienta ocupa exactamente la pantalla en escritorio: sin scroll de página. */}
          <main
            className="grid gap-4 pt-4 pb-6 lg:h-[calc(100dvh-3.75rem)] lg:grid-cols-[340px_1fr] lg:pb-4"
            hidden={view !== 'viewer'}
          >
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
              onRun={() => void run()}
              running={status === 'loading'}
              modality={modality}
              onModality={setModality}
              useOwnMask={useOwnMask}
              onUseOwnMask={setUseOwnMask}
              ownMask={ownMask}
              onOwnMask={setOwnMask}
            />

            <div aria-live="polite" className="min-h-0">
              {result && status !== 'error' ? (
                <ResultTabs result={result} busy={status === 'loading'} onDownload={() => downloadJson(result)} />
              ) : (
                <section className="relative flex h-full min-h-80 flex-col items-center justify-center gap-4 overflow-hidden rounded-xl border border-white/10 bg-ink-900/80 p-8 text-center">
                  <FieldCanvas className="pointer-events-none absolute inset-0 h-full w-full opacity-25" />
                  {status === 'error' ? (
                    <div className="relative max-w-md" role="alert">
                      <h2 className="font-display text-lg font-semibold text-heat-500">No se pudo reconstruir</h2>
                      <p className="mt-2 text-sm text-ink-200">{error}</p>
                      <button type="button" className={`${btn} mt-4`} onClick={() => void run()}>
                        Reintentar
                      </button>
                    </div>
                  ) : (
                    <div className="relative max-w-md">
                      <h2 className="font-display text-xl font-semibold text-ink-50">
                        {status === 'loading' ? 'Reconstruyendo…' : 'Listo para reconstruir'}
                      </h2>
                      <p className="mt-2 text-sm text-ink-300">
                        {status === 'loading'
                          ? 'Calculando la media, la incertidumbre y las métricas. Tarda unos segundos.'
                          : 'Elige una muestra y el tipo de dato faltante a la izquierda y pulsa Reconstruir. El resultado aparece aquí, organizado en pestañas.'}
                      </p>
                    </div>
                  )}
                </section>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
