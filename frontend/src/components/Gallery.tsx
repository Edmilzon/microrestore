import { useEffect, useState } from 'react'
import { api, pngSrc } from '../services/api'
import type { CaseItem, CasesResponse, Modality } from '../services/microrestore'
import { MODALITY_LABELS, MASK_LABELS, MASK_TYPES, formatMetric, type RealMaskType } from '../services/labels'
import { btn, control, focusRing, h2, muted, panel, small } from './ui'

type Order = 'worst' | 'best'

interface Props {
  onOpen: (sampleId: string, name: string, maskType: RealMaskType, percentage: number, seed: number) => void
}

function Thumb({ src, label, tone }: { src: string | null; label: string; tone: 'neutral' | 'cool' | 'hot' }) {
  const frame = { neutral: 'border-ink-600', cool: 'border-signal/50', hot: 'border-heat-500/50' }[tone]
  return (
    <figure className="m-0">
      <div className={`aspect-square overflow-hidden rounded-md border bg-ink-950 ${frame}`}>
        {src && <img src={src} alt={label} width="128" height="128" className="block size-full [image-rendering:pixelated]" />}
      </div>
      <figcaption className={`mt-1 text-center ${muted} text-xs`}>{label}</figcaption>
    </figure>
  )
}

function CaseCard({ item, order, onOpen }: { item: CaseItem; order: Order; onOpen: Props['onOpen'] }) {
  const mask = item.mask_type as RealMaskType
  const fraction = item.mask_params.fraction ?? (item.mask_params.percentage ?? 20) / 100
  const bad = order === 'worst'
  return (
    <article className={`rounded-xl border bg-ink-900/80 p-4 ${bad ? 'border-heat-600/40' : 'border-signal/40'}`}>
      <header className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-medium ${bad ? 'bg-heat-600/15 text-heat-600' : 'bg-signal/15 text-signal'}`}
        >
          {bad ? 'Fallo' : 'Acierto'} n.º {item.rank}
        </span>
        <h3 className="font-display text-base font-semibold text-ink-50">{MODALITY_LABELS[item.modality ?? ''] ?? item.modality}</h3>
        <span className={`${muted} ${small}`}>
          {MASK_LABELS[mask]} ({(fraction * 100).toFixed(0)} %) en {item.sample_id}
        </span>
      </header>

      <div className="grid grid-cols-4 gap-2">
        <Thumb tone="neutral" label="Entrada" src={pngSrc(item.masked_image)} />
        <Thumb tone="cool" label="Media" src={pngSrc(item.mean_image)} />
        <Thumb tone="hot" label="σ" src={pngSrc(item.std_image)} />
        <Thumb tone="hot" label="Error" src={pngSrc(item.abs_error_image)} />
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
        {(['rmse_normalized', 'coverage_2sigma', 'ssim'] as const).map((key) => (
          <div key={key} className="rounded-md border border-ink-700 bg-ink-950/60 px-2.5 py-1.5">
            <dt className="text-xs text-ink-300">{{ rmse_normalized: 'Error', coverage_2sigma: 'Cobertura 2σ', ssim: 'SSIM' }[key]}</dt>
            <dd className="m-0 font-mono text-ink-100 tabular-nums">{formatMetric(key, item.metrics[key])}</dd>
          </div>
        ))}
      </dl>

      <button
        type="button"
        className={`${btn} mt-3 w-full`}
        onClick={() => onOpen(item.sample_id ?? '', item.sample_id ?? '', mask, Math.round(fraction * 100), item.mask_params.seed ?? 42)}
      >
        Abrir en el visor
      </button>
    </article>
  )
}

export default function Gallery({ onOpen }: Props) {
  const [order, setOrder] = useState<Order>('worst')
  const [modality, setModality] = useState<Modality | ''>('')
  const [maskType, setMaskType] = useState<RealMaskType | ''>('')
  const key = `${order}|${modality}|${maskType}`
  const [loaded, setLoaded] = useState<{ key: string; data?: CasesResponse; error?: string } | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    api
      .cases(
        { order, limit: 3, ...(modality ? { modality } : {}), ...(maskType ? { mask_type: maskType } : {}) },
        ctrl.signal,
      )
      .then((data) => setLoaded({ key, data }))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setLoaded({ key, error: e instanceof Error ? e.message : 'No se pudo cargar la galería.' })
      })
    return () => ctrl.abort()
  }, [key, order, modality, maskType])

  const current = loaded?.key === key ? loaded : null

  return (
    <section aria-labelledby="gallery-title">
      <div className={panel}>
        <h2 id="gallery-title" className={h2}>
          Galería de aciertos y fallos
        </h2>
        <p className={`mb-4 max-w-[70ch] ${muted} ${small}`}>
          Casos del benchmark ordenados por error normalizado (error medio dividido por el rango de la imagen), para ver dónde funciona la
          reconstrucción y dónde se rompe. Los resultados usan imágenes sintéticas de demostración.
        </p>
        <div className="flex flex-wrap items-end gap-4">
          <div role="group" aria-label="Orden" className="flex gap-1 rounded-lg border border-ink-700 bg-ink-950/60 p-1">
            {(['worst', 'best'] as const).map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={order === o}
                onClick={() => setOrder(o)}
                className={`cursor-pointer rounded-md px-3.5 py-1.5 text-sm font-medium ${focusRing} ${
                  order === o ? 'bg-signal/15 text-signal ring-1 ring-signal/50 ring-inset' : 'text-ink-300 hover:text-ink-100'
                }`}
              >
                {o === 'worst' ? 'Mayores fallos' : 'Mejores resultados'}
              </button>
            ))}
          </div>
          <label className={small}>
            <span className="mb-1 block text-ink-200">Modalidad</span>
            <select className={control} value={modality} onChange={(e) => setModality(e.target.value as Modality | '')}>
              <option value="">Todas</option>
              {Object.entries(MODALITY_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className={small}>
            <span className="mb-1 block text-ink-200">Dato faltante</span>
            <select className={control} value={maskType} onChange={(e) => setMaskType(e.target.value as RealMaskType | '')}>
              <option value="">Todos</option>
              {MASK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {MASK_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {!current && <p className={`${panel} ${muted}`}>Cargando casos…</p>}
      {current?.error && (
        <p className={`${panel} border-heat-600 text-heat-600`} role="alert">
          {current.error}
        </p>
      )}
      {current?.data && (
        <>
          <p className={`mb-3 ${muted} ${small}`}>
            Mostrando {current.data.cases.length} de {current.data.total} casos.
          </p>
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {current.data.cases.map((c) => (
              <CaseCard key={`${c.sample_id}-${c.mask_type}`} item={c} order={order} onOpen={onOpen} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
