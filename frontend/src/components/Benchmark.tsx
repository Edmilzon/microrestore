import { useEffect, useState } from 'react'
import { api, API_URL } from '../services/api'
import type { Benchmark as BenchmarkData, BenchmarkGroup, MetricKey } from '../services/microrestore'
import type { LoadState } from '../services/types'
import { MODALITY_LABELS, MASK_LABELS, METRIC_INFO, METRIC_KEYS, formatMetric } from '../services/labels'
import Alert from './Alert'
import BenchmarkTable from './BenchmarkTable'
import CalibrationChart from './CalibrationChart'
import { btn, control, h2, muted, panel, small } from './ui'

export default function Benchmark() {
  const [data, setData] = useState<BenchmarkData | null>(null)
  const [state, setState] = useState<LoadState>('loading')
  const [outdated, setOutdated] = useState(false)
  const [metric, setMetric] = useState<MetricKey>('coverage_2sigma')
  const [selected, setSelected] = useState<BenchmarkGroup | null>(null)

  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api
      .benchmark(controller.signal)
      .then((d) => {
        if (controller.signal.aborted) return
        if (d.validation !== 'observed_holdout' || d.synthetic !== false || d.case_count !== 122 ||
            d.sample_count !== 122 || !Number.isFinite(d.held_pixels) || !d.groups?.length || !d.metrics || !d.calibration_curve?.length) {
          setOutdated(true)
          setState('error')
          return
        }
        setData(d)
        setState('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setState('error')
      })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setOutdated(false)
    setState('loading')
    setAttempt((n) => n + 1)
  }

  if (state === 'loading') return <section className={`${panel} ${muted}`}>Cargando benchmark…</section>
  if (state === 'error' || !data)
    return (
      <section className={`${panel} border-heat-600`} role="alert">
        <h2 className={`${h2} text-heat-600`}>No se pudo cargar el benchmark</h2>
        <p className="mb-3 break-words">
          {outdated ? 'Actualiza el backend para consultar la validación local de las 122 imágenes del reto.' : `No se pudieron obtener los resultados de ${API_URL}.`}
        </p>
        <button type="button" className={btn} onClick={retry}>
          Reintentar
        </button>
      </section>
    )

  // La intensidad de las cinco modalidades puede expresarse en unidades distintas.
  const metrics = METRIC_KEYS.filter((key) => key !== 'rmse' && data.metrics[key] != null)
  const curve = selected ? selected.calibration_curve : data.calibration_curve
  const curveTitle = selected
    ? `${MODALITY_LABELS[selected.modality] ?? selected.modality} · ${MASK_LABELS[selected.mask_type] ?? selected.mask_type}`
    : 'Todas las modalidades y máscaras originales'

  return (
    <div>
      <section className={panel}>
        <h2 className={h2}>Validación local del reto 1.27</h2>
        <p className={`mb-3 ${small}`}>
          {data.sample_count} imágenes · interpolación local · {data.held_pixels.toLocaleString('es')} píxeles evaluados ·{' '}
          {new Date(data.generated_at).toLocaleString('es')}
        </p>
        <div className="mb-3">
          <Alert level="info">
            Ocultamos el 10 % de los píxeles medidos de cada muestra y comprobamos la reconstrucción solo en esos puntos.
            El servidor del reto conserva la referencia completa y calcula la puntuación oficial por separado.
          </Alert>
        </div>
        <dl className="m-0 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
          {metrics.map((key) => {
            const value = data.metrics[key]
            return (
              <div key={key} className="rounded-lg border border-ink-700 bg-ink-950/60 p-3" title={METRIC_INFO[key].hint}>
                <dt className="text-[0.8rem] font-medium text-ink-300">{METRIC_INFO[key].label}</dt>
                <dd className="m-0 font-mono text-2xl font-medium text-signal tabular-nums">
                  {formatMetric(key, value)}
                </dd>
              </div>
            )
          })}
        </dl>
        <p className={`mt-3 ${muted} ${small}`}>
          El error normalizado y la NLL usan el rango de intensidades visible en cada imagen tras ocultar la reserva.
          La similitud estructural (SSIM) requiere la referencia completa y queda fuera de esta validación.
        </p>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className={panel}>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-wide text-ink-100">Modalidad × máscara original</h2>
            <label className={small}>
              Métrica{' '}
              <select className={control} value={metric} onChange={(e) => setMetric(e.target.value as MetricKey)}>
                {metrics.map((k) => (
                  <option key={k} value={k}>
                    {METRIC_INFO[k].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <BenchmarkTable groups={data.groups} metric={metric} selected={selected} onSelect={setSelected} />
          <p className={`mt-3 ${muted} ${small}`}>
            El verde azulado indica un mejor resultado y el naranja, uno peor. La cobertura se compara con el 68 % y el 95 %. El error normalizado se expresa como porcentaje del rango visible. La NLL se compara dentro de cada fila.
          </p>
        </section>

        <section className={panel}>
          <div className="mb-3 flex items-start justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-wide text-ink-100">Calibración</h2>
            {selected && (
              <button type="button" className={btn} onClick={() => setSelected(null)}>
                Ver global
              </button>
            )}
          </div>
          <CalibrationChart curve={curve} title={curveTitle} />
        </section>
      </div>
    </div>
  )
}
