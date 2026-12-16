import { useState, type Dispatch, type SetStateAction } from 'react'
import type { Prediction, Scale } from '../services/microrestore'
import { pngSrc } from '../services/api'
import { RESET_VIEW, zoomAt, type MapView, type Point } from '../services/view'
import ZoomViewport, { type Tone } from './ZoomViewport'
import { btn, focusRing, muted, small } from './ui'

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

function MapPanel({ title, caption, src, scale, legend, name, tone, view, hover, onView, onHover }: PanelProps) {
  return (
    <figure className="m-0">
      <ZoomViewport src={src} alt={title} tone={tone} view={view} hover={hover} onView={onView} onHover={onHover} />
      <figcaption className="mt-2 flex flex-col gap-0.5">
        <strong className="font-display text-base font-semibold text-ink-50">{title}</strong>
        <span className={`${muted} ${small}`}>{caption}</span>
        {legend && scale && (
          <span className="mt-1 grid grid-cols-[1fr_auto] items-center gap-x-2 font-mono text-xs text-ink-300">
            <i aria-hidden="true" className="col-span-2 mb-1 h-1.5 rounded-full bg-linear-to-r from-heat-900 via-heat-500 to-heat-300" />
            <span>{fmt(scale.min)}</span>
            <span className="text-right">{fmt(scale.max)}</span>
          </span>
        )}
        {src && (
          <a className={`mt-1 w-fit text-sm text-signal underline decoration-signal/40 underline-offset-2 hover:decoration-signal ${focusRing}`} href={src} download={`${name}.png`}>
            Descargar PNG
          </a>
        )}
      </figcaption>
    </figure>
  )
}

export default function ResultGrid({ result }: { result: Prediction }) {
  const s = result.scales
  const base = `${result.sample_id ?? 'imagen'}-${result.mask_kind ?? result.mask_type}`
  const showError = result.has_ground_truth && Boolean(result.abs_error_image)
  const [view, setView] = useState<MapView>(RESET_VIEW)
  const [hover, setHover] = useState<Point | null>(null)
  const sync: Sync = { view, hover, onView: setView, onHover: setHover }
  const px = hover ? { x: Math.min(255, Math.floor(hover.x * 256)), y: Math.min(255, Math.floor(hover.y * 256)) } : null

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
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
        <p className={`ml-auto max-w-[44ch] ${muted} ${small}`}>
          Ctrl y rueda para acercar, arrastra para mover y doble clic para restablecer. Todos los mapas se mueven juntos.
        </p>
      </div>

      <div className={showError ? 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-5' : 'grid grid-cols-1 gap-5 sm:grid-cols-2'}>
        <MapPanel {...sync} tone="neutral" title="Entrada con huecos" caption="Los huecos aparecen en negro sobre las mediciones." src={pngSrc(result.masked_image)} name={`${base}-entrada`} />
        <MapPanel {...sync} tone="neutral" title="Máscara" caption="Blanco = dato faltante." src={pngSrc(result.mask_image)} name={`${base}-mascara`} />
        <MapPanel {...sync} tone="cool" title="Reconstrucción (media)" caption="Estimación en cada hueco y mediciones conservadas." src={pngSrc(result.mean_image)} name={`${base}-media`} />
        <MapPanel
          {...sync}
          tone="hot"
          title="Incertidumbre (σ)"
          caption="Claro = más incierto. La escala es propia de este mapa."
          src={pngSrc(result.std_image)}
          scale={s.std_image}
          legend
          name={`${base}-sigma`}
        />
        {showError && (
          <MapPanel
            {...sync}
            tone="hot"
            title="Error absoluto"
            caption="Diferencia con el original, solo en los huecos."
            src={pngSrc(result.abs_error_image)}
            scale={s.abs_error_image}
            legend
            name={`${base}-error`}
          />
        )}
      </div>
    </div>
  )
}
