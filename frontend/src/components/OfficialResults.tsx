import { useState } from 'react'
import type { Official, OfficialMetric, OfficialScores } from '../services/microrestore'
import {
  OFFICIAL_DATASETS,
  OFFICIAL_INFO,
  OFFICIAL_MASKS,
  OFFICIAL_METHODS,
  byMask,
  cellColor,
  formatOfficial,
  officialBadness,
} from '../services/benchmark'
import { focusRing } from './ui'

const COLS: OfficialMetric[] = ['nrmse', 'ssim', 'pearson', 'crps', 'calib_error', 'coverage_90', 'unc_err_corr']
const ARROW = { low: '↓', high: '↑', target: '→0,90' } as const

function Table({ title, rows, labels }: { title: string; rows: Array<[string, OfficialScores]>; labels: Record<string, string> }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/10 bg-ink-950/40">
      <h3 className="border-b border-white/10 px-3 py-2 font-display text-sm font-semibold text-ink-100">{title}</h3>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="text-ink-300">
              <th scope="col" className="px-3 py-1.5 text-left font-medium" />
              {COLS.map((k) => (
                <th key={k} scope="col" title={OFFICIAL_INFO[k].hint} className="px-2 py-1.5 text-right font-medium whitespace-nowrap">
                  {OFFICIAL_INFO[k].label === 'Error de calibración' ? 'Calib.' : OFFICIAL_INFO[k].label === 'Cobertura 90 %' ? 'Cob. 90' : OFFICIAL_INFO[k].label}{' '}
                  <span className="text-ink-500">{ARROW[OFFICIAL_INFO[k].better]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([id, v]) => (
              <tr key={id} className="border-t border-white/5">
                <th scope="row" className="px-3 py-1.5 text-left font-medium whitespace-nowrap text-ink-100">
                  {labels[id] ?? id}
                  {v.n != null && <span className="ml-1.5 font-mono text-[0.65rem] text-ink-500">{v.n}</span>}
                </th>
                {COLS.map((k) => (
                  <td
                    key={k}
                    className="px-2 py-1.5 text-right font-mono text-ink-50 tabular-nums"
                    style={{ background: cellColor(officialBadness(k, v[k], rows.map(([, r]) => r[k]))) }}
                  >
                    {formatOfficial(k, v[k])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function OfficialResults({ official }: { official: Official }) {
  const available = OFFICIAL_METHODS.filter((m) => official.methods[m.id])
  const [methodId, setMethodId] = useState(official.methods[official.final_method] ? official.final_method : available[0]?.id)
  const method = official.methods[methodId]
  if (!method) return null
  const datasetRows = Object.entries(method.datasets).map(([k, d]) => [k, { ...d.overall, n: d.images }] as [string, OfficialScores])
  const maskOrder = Object.keys(OFFICIAL_MASKS)
  const maskRows = Object.entries(byMask(method)).sort(([a], [b]) => maskOrder.indexOf(a) - maskOrder.indexOf(b))
  const compare = available.map((m) => [m.label, official.methods[m.id].overall] as [string, OfficialScores])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[0.68rem] tracking-widest text-violet uppercase">Puntuado por el servidor oficial del reto</p>
          <h2 className="font-display text-lg font-semibold text-ink-50">
            {official.image_count} imágenes reales · 5 datasets · 6 tipos de dato faltante
          </h2>
        </div>
        <div className="flex gap-1 rounded-lg border border-ink-700 bg-ink-950/70 p-1" role="radiogroup" aria-label="Método">
          {available.map((m) => {
            const on = m.id === methodId
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={on}
                title={m.detail}
                onClick={() => setMethodId(m.id)}
                className={`cursor-pointer rounded-md px-3 py-1.5 font-display text-xs font-semibold tracking-wide transition-colors ${focusRing} ${
                  on ? 'bg-signal/15 text-signal' : 'text-ink-300 hover:text-ink-100'
                }`}
              >
                {m.label}
              </button>
            )
          })}
        </div>
      </div>

      <dl className="m-0 grid grid-cols-3 gap-2 md:grid-cols-5 xl:grid-cols-9">
        {official.metrics.map((k) => {
          const info = OFFICIAL_INFO[k]
          return (
            <div key={k} className="rounded-lg border border-white/10 bg-ink-950/50 px-3 py-2" title={info.hint}>
              <dt className="truncate text-[0.68rem] text-ink-300">
                {info.label} <span className="text-ink-500">{ARROW[info.better]}</span>
              </dt>
              <dd className={`m-0 font-mono text-lg font-medium tabular-nums ${k === 'coverage_90' ? 'text-heat-400' : 'text-signal'}`}>
                {formatOfficial(k, method.overall[k])}
              </dd>
            </div>
          )
        })}
      </dl>

      <div className="grid gap-4 xl:grid-cols-2">
        <Table title="Por dataset" rows={datasetRows} labels={OFFICIAL_DATASETS} />
        <Table title="Por tipo de dato faltante (media de los 5 datasets)" rows={maskRows} labels={OFFICIAL_MASKS} />
      </div>

      <Table title="Comparación de métodos (media de los 5 datasets)" rows={compare} labels={{}} />
      <p className="text-[0.72rem] text-ink-400">
        Verde azulado = mejor de la columna, naranja = peor. Errores divididos por el rango de cada imagen; solo se puntúan los píxeles que faltan.
      </p>
    </div>
  )
}
