import { useCallback, useEffect, useState } from 'react'
import { api, API_URL } from '../services/api.js'
import { MODALITY_LABELS, MASK_LABELS, METRIC_INFO, formatMetric } from '../services/labels.js'
import BenchmarkTable from './BenchmarkTable.jsx'
import CalibrationChart from './CalibrationChart.jsx'

export default function Benchmark() {
  const [data, setData] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | error
  const [metric, setMetric] = useState('coverage_2sigma')
  const [selected, setSelected] = useState(null)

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

  if (state === 'loading') return <section className="panel placeholder">Cargando benchmark…</section>
  if (state === 'error')
    return (
      <section className="panel error" role="alert">
        <h2>No se pudo cargar el benchmark</h2>
        <p>No hubo respuesta de {API_URL}. ¿Está corriendo el backend?</p>
        <button type="button" onClick={retry}>
          Reintentar
        </button>
      </section>
    )

  const curve = selected ? selected.calibration_curve : data.calibration_curve
  const curveTitle = selected
    ? `${MODALITY_LABELS[selected.modality] ?? selected.modality} · ${MASK_LABELS[selected.mask_type] ?? selected.mask_type}`
    : 'Global (todas las modalidades y máscaras)'

  return (
    <div className="bench">
      <section className="panel">
        <h2>Resumen global</h2>
        <p className="small">
          {data.case_count} casos de {data.sample_count} imágenes · método <strong>{data.method}</strong> ·
          generado {new Date(data.generated_at).toLocaleString('es')}
        </p>
        {data.synthetic && (
          <p className="warning info">
            <span className="icon" aria-hidden="true">ℹ</span>
            <span>Resultados calculados con imágenes sintéticas: sirven para la demostración, no como evidencia científica.</span>
          </p>
        )}
        <dl className="metrics">
          {Object.entries(METRIC_INFO).map(([key, info]) => (
            <div key={key} className="metric" title={info.hint}>
              <dt>{info.label}</dt>
              <dd className={data.metrics?.[key] == null ? 'na' : ''}>{formatMetric(key, data.metrics?.[key])}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="bench-main">
        <section className="panel">
          <div className="panel-head">
            <h2>Modalidad × tipo de dato faltante</h2>
            <label className="small">
              Métrica{' '}
              <select value={metric} onChange={(e) => setMetric(e.target.value)}>
                {Object.entries(METRIC_INFO).map(([k, i]) => (
                  <option key={k} value={k}>
                    {i.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <BenchmarkTable groups={data.groups} metric={metric} selected={selected} onSelect={setSelected} />
          <p className="muted small">
            Verde = mejor, rojo = peor. En cobertura se compara con el ideal (68 % y 95 %). RMSE y NLL dependen de la escala de cada modalidad, por eso se colorean dentro de cada fila.
          </p>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Calibración</h2>
            {selected && (
              <button type="button" onClick={() => setSelected(null)}>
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
