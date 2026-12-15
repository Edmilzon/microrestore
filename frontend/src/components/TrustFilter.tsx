import { useEffect, useMemo, useRef, useState } from 'react'
import { missingSigmas, thresholdFor, toUnits, trustStats, type Matrix } from '../services/trust'
import { h2, muted, panel, small, statBox, statGrid, statLabel, statValue, focusRing, fieldLabel } from './ui'

const SIZE = 256

function fmt(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—'
  return Math.abs(v) >= 100 || (v !== 0 && Math.abs(v) < 0.001) ? v.toExponential(2) : v.toFixed(4)
}

// Dibuja la reconstrucción en gris. Los huecos poco fiables se resaltan o se ocultan.
function draw(canvas: HTMLCanvasElement, matrix: Matrix, threshold: number, hide: boolean) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const img = ctx.createImageData(SIZE, SIZE)
  const { mean_image: mean, std_image: std, mask_image: mask, scales } = matrix
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4
      const g = Math.round(mean[y][x] * 255)
      let r = g
      let gr = g
      let b = g
      if (mask[y][x] > 0.5 && toUnits(std[y][x], scales.std_image) > threshold) {
        if (hide) {
          r = gr = b = 12
        } else {
          r = Math.round(g * 0.35 + 255 * 0.65)
          gr = Math.round(g * 0.35 + 106 * 0.65)
          b = Math.round(g * 0.35 + 43 * 0.65)
        }
      }
      img.data[i] = r
      img.data[i + 1] = gr
      img.data[i + 2] = b
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
}

export default function TrustFilter({ matrix }: { matrix: Matrix }) {
  const [keep, setKeep] = useState(80)
  const [hide, setHide] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const sigmas = useMemo(() => missingSigmas(matrix), [matrix])
  const threshold = useMemo(() => thresholdFor(sigmas, keep), [sigmas, keep])
  const stats = useMemo(() => trustStats(matrix, threshold), [matrix, threshold])

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, matrix, threshold, hide)
  }, [matrix, threshold, hide])

  const comparable = stats.meanErrorTrusted !== null && stats.meanErrorRejected !== null

  return (
    <section className={panel} aria-labelledby="tf-title">
      <h2 id="tf-title" className={h2}>
        Filtro de confianza
      </h2>
      <p className={`${muted} ${small}`}>
        Marca los huecos donde la incertidumbre (σ) es demasiado alta para confiar en la reconstrucción.
      </p>

      <div className="mt-3 grid gap-4 md:grid-cols-[256px_1fr]">
        <div>
          <canvas
            ref={canvasRef}
            width={SIZE}
            height={SIZE}
            role="img"
            aria-label="Reconstrucción con huecos poco fiables marcados"
            className="block size-64 rounded-lg border border-signal/50 bg-ink-950 shadow-[0_0_36px_-12px_#18d4ff] [image-rendering:pixelated]"
          />
          <p className={`mt-1 ${muted} ${small}`}>
            {hide ? 'Oscuro' : 'Naranja'} = hueco con σ por encima del umbral. Los píxeles medidos no se tocan.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <label className={fieldLabel} htmlFor="keep">
            Confiar en el <strong>{keep} %</strong> de los huecos con menor σ
          </label>
          <input
            id="keep"
            type="range"
            min="0"
            max="100"
            value={keep}
            className={`accent-signal ${focusRing}`}
            onChange={(e) => setKeep(Number(e.target.value))}
          />
          <label className={small}>
            <input type="checkbox" checked={hide} className="mr-1 accent-signal" onChange={(e) => setHide(e.target.checked)} />
            Ocultar en vez de resaltar
          </label>

          <dl className={statGrid}>
            <div className={statBox}>
              <dt className={statLabel}>Umbral de σ</dt>
              <dd className={statValue}>{Number.isFinite(threshold) ? fmt(threshold) : keep >= 100 ? 'sin límite' : 'ninguno'}</dd>
            </div>
            <div className={statBox}>
              <dt className={statLabel}>Huecos confiables</dt>
              <dd className={statValue}>
                {stats.trusted} de {stats.missing} ({(stats.trustedFraction * 100).toFixed(0)} %)
              </dd>
            </div>
            {stats.meanErrorTrusted !== null || stats.meanErrorRejected !== null ? (
              <>
                <div className={statBox}>
                  <dt className={statLabel}>Error medio, zona confiable</dt>
                  <dd className={statValue}>{fmt(stats.meanErrorTrusted)}</dd>
                </div>
                <div className={statBox}>
                  <dt className={statLabel}>Error medio, zona descartada</dt>
                  <dd className={statValue}>{fmt(stats.meanErrorRejected)}</dd>
                </div>
              </>
            ) : (
              <div className={statBox}>
                <dt className={statLabel}>Error real</dt>
                <dd className={`${statValue} font-medium text-ink-400`}>Sin referencia</dd>
              </div>
            )}
          </dl>
          {comparable && (
            <p className={small}>
              {stats.meanErrorRejected! > stats.meanErrorTrusted!
                ? 'La zona descartada tiene más error: σ está señalando dónde falla la reconstrucción.'
                : 'La zona descartada no tiene más error que la confiable: en esta imagen σ no distingue bien las zonas difíciles.'}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
