import { useCallback, useEffect, useState } from 'react'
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
  const [metric, setMetric] = useState<MetricKey>('coverage_2sigma')
  const [selected, setSelected] = useState<BenchmarkGroup | null>(null)

  const fetchData = useCallback(() => {
    api
      .benchmark()
      .then((d) => {
        setData(d)
        setState('ready')
      })
      .catch(() => setState('error'))
  }, [])

  const retry = useCallback(() => {
    setState('loading')
    fetchData()
  }, [fetchData])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (state === 'loading') return <section className={`${panel} ${muted}`}>Cargando benchmark…</section>
  if (state === 'error' || !data)
    return (
      <section className={`${panel} border-heat-600`} role="alert">
        <h2 className={`${h2} text-heat-600`}>No se pudo cargar el benchmark</h2>
        <p className="mb-3">No hubo respuesta de {API_URL}. ¿Está corriendo el backend?</p>
        <button type="button" className={btn} onClick={retry}>
          Reintentar
        </button>
      </section>
    )

  const curve = selected ? selected.calibration_curve : data.calibration_curve
  const curveTitle = selected
    ? `${MODALITY_LABELS[selected.modality] ?? selected.modality} · ${MASK_LABELS[selected.mask_type] ?? selected.mask_type}`
    : 'Global (todas las modalidades y máscaras)'

  return (
    <div>
      <section className={panel}>
        <h2 className={h2}>Resumen global</h2>
        <p className={`mb-3 ${small}`}>
          {data.case_count} casos de {data.sample_count} imágenes · método <strong>{data.method}</strong> · generado{' '}
          {new Date(data.generated_at).toLocaleString('es')}
        </p>
        {data.synthetic && (
          <div className="mb-3">
            <Alert level="info">Resultados calculados con imágenes sintéticas: sirven para la demostración, no como evidencia científica.</Alert>
          </div>
        )}
        <dl className="m-0 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
          {METRIC_KEYS.map((key) => {
            const value = data.metrics[key]
            return (
              <div key={key} className="rounded-lg border border-ink-700 bg-ink-950/60 p-3" title={METRIC_INFO[key].hint}>
                <dt className="text-[0.8rem] font-medium text-ink-300">{METRIC_INFO[key].label}</dt>
                <dd className={`m-0 font-mono tabular-nums ${value == null ? 'text-[0.95rem] text-ink-400' : 'text-2xl font-medium text-signal'}`}>
                  {formatMetric(key, value)}
                </dd>
              </div>
            )
          })}
        </dl>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className={panel}>
          <div className="mb-3 flex items-start justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-wide text-ink-100">Modalidad × tipo de dato faltante</h2>
            <label className={small}>
              Métrica{' '}
              <select className={control} value={metric} onChange={(e) => setMetric(e.target.value as MetricKey)}>
                {METRIC_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {METRIC_INFO[k].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <BenchmarkTable groups={data.groups} metric={metric} selected={selected} onSelect={setSelected} />
          <p className={`mt-3 ${muted} ${small}`}>
            Verde azulado = mejor, naranja = peor. En cobertura se compara con el ideal (68 % y 95 %). RMSE y NLL dependen de la escala de cada modalidad, por eso se colorean dentro de cada fila.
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
