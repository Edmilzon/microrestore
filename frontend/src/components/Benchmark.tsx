import { useCallback, useEffect, useState } from 'react'
import { api, API_URL } from '../services/api'
import type { Benchmark as BenchmarkData, BenchmarkGroup, MetricKey } from '../services/microrestore'
import type { LoadState } from '../services/types'
import { MODALITY_LABELS, MASK_LABELS, METRIC_INFO, METRIC_KEYS, formatMetric } from '../services/labels'
import OfficialResults from './OfficialResults'
import BenchmarkTable from './BenchmarkTable'
import CalibrationChart from './CalibrationChart'
import { btn, control, focusRing, h2, muted, panel, small } from './ui'

type Tab = 'official' | 'matrix' | 'calibration'

export default function Benchmark() {
  const [data, setData] = useState<BenchmarkData | null>(null)
  const [state, setState] = useState<LoadState>('loading')
  const [metric, setMetric] = useState<MetricKey>('coverage_2sigma')
  const [selected, setSelected] = useState<BenchmarkGroup | null>(null)
  const [tab, setTab] = useState<Tab>('official')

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
        <p className="mb-3">{import.meta.env.DEV ? `No hubo respuesta de ${API_URL}. ¿Está corriendo el backend?` : 'No hubo respuesta del servicio. Inténtalo de nuevo en unos segundos.'}</p>
        <button type="button" className={btn} onClick={retry}>
          Reintentar
        </button>
      </section>
    )

  const curve = selected ? selected.calibration_curve : data.calibration_curve
  const curveTitle = selected
    ? `${MODALITY_LABELS[selected.modality] ?? selected.modality} · ${MASK_LABELS[selected.mask_type] ?? selected.mask_type}`
    : 'Global (todas las modalidades y máscaras)'

  const tabs: Array<{ id: Tab; label: string; hint: string }> = [
    ...(data.official ? [{ id: 'official' as Tab, label: 'Resultados oficiales', hint: '122 imágenes reales del reto' }] : []),
    { id: 'matrix', label: 'Modalidad × máscara', hint: `${data.case_count} casos de demostración` },
    { id: 'calibration', label: 'Calibración', hint: 'Cobertura observada frente a esperada' },
  ]
  const current = tabs.some((t) => t.id === tab) ? tab : tabs[0].id

  return (
    <section className="flex flex-col rounded-xl border border-white/10 bg-ink-900/80 lg:h-[calc(100dvh-5.75rem)]" aria-label="Benchmark">
      <div role="tablist" aria-label="Secciones del benchmark" className="flex flex-wrap gap-1 border-b border-white/10 px-3 pt-3">
        {tabs.map((t) => {
          const on = t.id === current
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              title={t.hint}
              onClick={() => setTab(t.id)}
              className={`-mb-px cursor-pointer rounded-t-md border-b-2 px-3.5 py-2 font-display text-sm font-semibold tracking-wide transition-colors ${focusRing} ${
                on ? 'border-signal text-signal' : 'border-transparent text-ink-300 hover:text-ink-100'
              }`}
            >
              {t.label}
            </button>
          )
        })}
      </div>

      <div role="tabpanel" className="min-h-0 flex-1 p-4 lg:overflow-y-auto">
        {current === 'official' && data.official && <OfficialResults official={data.official} />}

        {current === 'matrix' && (
          <div className="flex flex-col gap-4">
            <dl className="m-0 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
              {METRIC_KEYS.map((key) => {
                const value = data.metrics[key]
                return (
                  <div key={key} className="rounded-lg border border-white/10 bg-ink-950/50 px-3 py-2" title={METRIC_INFO[key].hint}>
                    <dt className="truncate text-[0.68rem] text-ink-300">{METRIC_INFO[key].label}</dt>
                    <dd className={`m-0 font-mono tabular-nums ${value == null ? 'text-sm text-ink-400' : 'text-lg font-medium text-signal'}`}>
                      {formatMetric(key, value)}
                    </dd>
                  </div>
                )
              })}
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`${muted} ${small}`}>
                {data.case_count} casos ({data.sample_count} muestras × 6 máscaras) · método <strong>{data.method}</strong> · clic en una celda para ver su curva
                de calibración
              </p>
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
            <BenchmarkTable
              groups={data.groups}
              metric={metric}
              selected={selected}
              onSelect={(g) => {
                setSelected(g)
                setTab('calibration')
              }}
            />
            <p className={`${muted} text-[0.72rem]`}>
              Verde azulado = mejor, naranja = peor. En cobertura se compara con el ideal (68 % y 95 %). RMSE y NLL dependen de la escala de cada
              modalidad, por eso se colorean dentro de cada fila.
            </p>
          </div>
        )}

        {current === 'calibration' && (
          <div className="mx-auto flex max-w-3xl flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-ink-100">Cobertura observada frente a esperada</h2>
              {selected && (
                <button type="button" className={btn} onClick={() => setSelected(null)}>
                  Ver global
                </button>
              )}
            </div>
            <CalibrationChart curve={curve} title={curveTitle} />
          </div>
        )}
      </div>
    </section>
  )
}
