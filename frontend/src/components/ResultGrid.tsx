import { useState, type Dispatch, type SetStateAction } from 'react'
import type { Prediction, Scale } from '../services/microrestore'
import { pngSrc } from '../services/api'
import { RESET_VIEW, zoomAt, type MapView, type Point } from '../services/view'
import ZoomViewport, { type Tone } from './ZoomViewport'
import { MASK_LABELS, MODALITY_LABELS, formatMetric, type RealMaskType } from '../services/labels'
import { btn, focusRing } from './ui'

function fmt(v: number): string {
  return Math.abs(v) >= 100 || (v !== 0 && Math.abs(v) < 0.001) ? v.toExponential(2) : v.toFixed(4)
}

interface Sync {
  view: MapView
  hover: Point | null
  onView: Dispatch<SetStateAction<MapView>>
  onHover: (p: Point | null) => void
}

interface PanelProps extends Sync {
  title: string
  caption: string
  src: string | null
  name: string
  tone: Tone
  scale?: Scale
  legend?: boolean
}

// Lado del mapa en pantallas grandes: dos filas deben caber en la altura disponible sin scroll.
const SIDE = 'mx-auto w-full lg:w-[min(100%,calc((100dvh-22rem)/2))]'

function MapPanel({ title, caption, src, scale, legend, name, tone, view, hover, onView, onHover }: PanelProps) {
  return (
    <figure className="m-0 flex min-w-0 flex-col">
      <div className={SIDE}>
        <ZoomViewport src={src} alt={title} tone={tone} view={view} hover={hover} onView={onView} onHover={onHover} />
        <figcaption className="mt-1.5 flex flex-col gap-0.5">
          <span className="flex items-center justify-between gap-2">
            <strong className="truncate font-display text-sm font-semibold text-ink-50" title={caption}>
              {title}
            </strong>
            {src && (
              <a
                className={`shrink-0 rounded border border-ink-700 px-1.5 py-0.5 font-mono text-[0.65rem] text-ink-300 hover:border-signal hover:text-signal ${focusRing}`}
                href={src}
                download={`${name}.png`}
                aria-label={`Descargar ${title} en PNG`}
              >
                PNG ↓
              </a>
            )}
          </span>
          {legend && scale ? (
            <span className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 font-mono text-[0.65rem] text-ink-300">
              <span>{fmt(scale.min)}</span>
              <i aria-hidden="true" className="h-1.5 rounded-full bg-linear-to-r from-heat-900 via-heat-500 to-heat-300" />
              <span>{fmt(scale.max)}</span>
            </span>
          ) : (
            <span className="truncate text-[0.7rem] text-ink-400">{caption}</span>
          )}
        </figcaption>
      </div>
    </figure>
  )
}

function Summary({ result }: { result: Prediction }) {
  const m = result.metrics
  const rows: Array<[string, string]> = [
    ['Modalidad', MODALITY_LABELS[result.modality ?? ''] ?? 'Sin especificar'],
    ['Máscara', result.mask_type === 'custom' ? 'Propia' : MASK_LABELS[result.mask_type as RealMaskType]],
    ['Faltante', `${(result.missing_fraction * 100).toFixed(1)} %`],
    ['Estrategia', STRATEGY[result.strategy?.kind ?? ''] ?? (result.method === 'local' ? 'Interpolación local' : result.method)],
    ['Error normalizado', formatMetric('rmse_normalized', m.rmse_normalized)],
    ['Cobertura 2σ', formatMetric('coverage_2sigma', m.coverage_2sigma)],
  ]
  return (
    <div className={`${SIDE} flex flex-col`}>
      <div className="flex aspect-square flex-col justify-between rounded-lg border border-violet/40 bg-violet/5 p-3">
        <p className="font-mono text-[0.65rem] tracking-widest text-violet uppercase">Resumen</p>
        <dl className="m-0 flex flex-col gap-1.5">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-2 border-b border-white/5 pb-1 last:border-0">
              <dt className="text-[0.7rem] text-ink-300">{k}</dt>
              <dd className="m-0 truncate text-right font-mono text-xs text-ink-50">{v}</dd>
            </div>
          ))}
        </dl>
        <p className={`text-[0.65rem] ${result.calibrated ? 'text-signal' : 'text-heat-400'}`}>
          {result.calibrated ? '● σ calibrada' : '● σ sin calibrar'}
          {result.synthetic ? ' · muestra sintética' : ''}
        </p>
      </div>
    </div>
  )
}

const STRATEGY: Record<string, string> = {
  local: 'Interpolación local',
  fourier: 'Relleno Fourier',
  blend: 'Local + Fourier',
  cutoff: 'Extrapolación de barrido',
  flat: 'Imagen plana',
}

export default function ResultGrid({ result }: { result: Prediction }) {
  const s = result.scales
  const base = `${result.sample_id ?? 'imagen'}-${result.mask_type}`
  // Una sola vista para los cinco mapas: moverse en uno mueve todos.
  const [view, setView] = useState<MapView>(RESET_VIEW)
  const [hover, setHover] = useState<Point | null>(null)
  const sync: Sync = { view, hover, onView: setView, onHover: setHover }
  const px = hover ? { x: Math.min(255, Math.floor(hover.x * 256)), y: Math.min(255, Math.floor(hover.y * 256)) } : null

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={() => setView((v) => zoomAt(v, v.k * 1.5, 0.5, 0.5))} aria-label="Acercar">
          +
        </button>
        <button type="button" className={btn} onClick={() => setView((v) => zoomAt(v, v.k / 1.5, 0.5, 0.5))} aria-label="Alejar">
          −
        </button>
        <button type="button" className={btn} onClick={() => setView(RESET_VIEW)} disabled={view.k === 1}>
          Restablecer
        </button>
        <span className="rounded-md border border-ink-700 bg-ink-950/60 px-2.5 py-1.5 font-mono text-sm text-signal tabular-nums">
          ×{view.k.toFixed(1)}
        </span>
        <span className="min-w-28 font-mono text-sm text-ink-200 tabular-nums" aria-live="off">
          {px ? `x ${px.x}, y ${px.y}` : 'x –, y –'}
        </span>
        <p className="ml-auto text-[0.72rem] text-ink-400">Ctrl + rueda: zoom · arrastrar: mover · doble clic: restablecer · los mapas se mueven juntos</p>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-3">
        <MapPanel {...sync} tone="neutral" title="Entrada con huecos" caption="Lo medido; huecos en negro." src={pngSrc(result.masked_image)} name={`${base}-entrada`} />
        <MapPanel {...sync} tone="cool" title="Reconstrucción (media)" caption="Valor más probable por píxel." src={pngSrc(result.mean_image)} name={`${base}-media`} />
        <MapPanel
          {...sync}
          tone="hot"
          title="Incertidumbre (σ)"
          caption="Claro = más incierto."
          src={pngSrc(result.std_image)}
          scale={s.std_image}
          legend
          name={`${base}-sigma`}
        />
        <MapPanel
          {...sync}
          tone="hot"
          title="Error absoluto"
          caption="Diferencia con el original."
          src={pngSrc(result.abs_error_image)}
          scale={s.abs_error_image}
          legend
          name={`${base}-error`}
        />
        <MapPanel {...sync} tone="neutral" title="Máscara" caption="Blanco = dato faltante." src={pngSrc(result.mask_image)} name={`${base}-mascara`} />
        <Summary result={result} />
      </div>
    </div>
  )
}
