import type { ReactNode } from 'react'
import type { Prediction, Scale } from '../services/microrestore'
import { pngSrc } from '../services/api'
import { focusRing, muted, small } from './ui'

function fmt(v: number): string {
  return Math.abs(v) >= 100 || (v !== 0 && Math.abs(v) < 0.001) ? v.toExponential(2) : v.toFixed(4)
}

type Tone = 'neutral' | 'cool' | 'hot'

// El color del marco dice de qué trata el mapa: frío = reconstrucción, cálido = incertidumbre o error.
const TONE: Record<Tone, { frame: string; corner: string }> = {
  neutral: { frame: 'border-ink-600', corner: 'border-ink-400' },
  cool: { frame: 'border-signal/50 shadow-[0_0_36px_-12px_#18d4ff]', corner: 'border-signal' },
  hot: { frame: 'border-heat-500/50 shadow-[0_0_36px_-12px_#ff6a2b]', corner: 'border-heat-500' },
}

function Corners({ cls }: { cls: string }) {
  const base = `pointer-events-none absolute size-3 ${cls}`
  return (
    <>
      <span aria-hidden="true" className={`${base} top-1.5 left-1.5 border-t-2 border-l-2`} />
      <span aria-hidden="true" className={`${base} top-1.5 right-1.5 border-t-2 border-r-2`} />
      <span aria-hidden="true" className={`${base} bottom-1.5 left-1.5 border-b-2 border-l-2`} />
      <span aria-hidden="true" className={`${base} right-1.5 bottom-1.5 border-r-2 border-b-2`} />
    </>
  )
}

function Viewport({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <div className={`relative grid aspect-square place-items-center overflow-hidden rounded-lg border bg-ink-950 ${TONE[tone].frame}`}>
      {children}
      <Corners cls={TONE[tone].corner} />
    </div>
  )
}

interface PanelProps {
  title: string
  caption: string
  src: string | null
  name: string
  tone: Tone
  scale?: Scale
  legend?: boolean
}

function MapPanel({ title, caption, src, scale, legend, name, tone }: PanelProps) {
  return (
    <figure className="m-0">
      <Viewport tone={tone}>
        {src ? (
          <img src={src} alt={title} width="256" height="256" className="block size-full [image-rendering:pixelated]" />
        ) : (
          <div className="p-5 text-center text-sm text-ink-300">Sin imagen original: no se puede calcular el error real.</div>
        )}
      </Viewport>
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
  const base = `${result.sample_id ?? 'imagen'}-${result.mask_type}`
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
      <MapPanel tone="neutral" title="Entrada con huecos" caption="Lo que se midió; los huecos aparecen en negro." src={pngSrc(result.masked_image)} name={`${base}-entrada`} />
      <MapPanel tone="neutral" title="Máscara" caption="Blanco = dato faltante." src={pngSrc(result.mask_image)} name={`${base}-mascara`} />
      <MapPanel tone="cool" title="Reconstrucción (media)" caption="Valor más probable en cada píxel." src={pngSrc(result.mean_image)} name={`${base}-media`} />
      <MapPanel
        tone="hot"
        title="Incertidumbre (σ)"
        caption="Claro = más incierto. La escala es propia de este mapa."
        src={pngSrc(result.std_image)}
        scale={s.std_image}
        legend
        name={`${base}-sigma`}
      />
      <MapPanel
        tone="hot"
        title="Error absoluto"
        caption="Diferencia con el original, solo en los huecos."
        src={pngSrc(result.abs_error_image)}
        scale={s.abs_error_image}
        legend
        name={`${base}-error`}
      />
    </div>
  )
}
