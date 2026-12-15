import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../services/api.js'
import { missingSigmas, thresholdFor, trustStats } from '../services/trust.js'

const SIZE = 256

function fmt(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—'
  return Math.abs(v) >= 100 || (v !== 0 && Math.abs(v) < 0.001) ? v.toExponential(2) : v.toFixed(4)
}

// Dibuja la reconstrucción en gris. Los huecos poco fiables se resaltan o se ocultan.
function draw(canvas, matrix, threshold, hide) {
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(SIZE, SIZE)
  const { mean_image: mean, std_image: std, mask_image: mask, scales } = matrix
  const s = scales?.std_image
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4
      const g = Math.round(mean[y][x] * 255)
      let r = g, gr = g, b = g
      const sigma = s ? s.min + std[y][x] * (s.max - s.min) : std[y][x]
      if (mask[y][x] > 0.5 && sigma > threshold) {
        if (hide) {
          r = gr = b = 40
        } else {
          r = Math.round(g * 0.4 + 220 * 0.6)
          gr = Math.round(g * 0.4 + 38 * 0.6)
          b = Math.round(g * 0.4 + 127 * 0.6)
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

export default function TrustFilter({ input }) {
  const [state, setState] = useState('idle') // idle | loading | ready | error
  const [matrix, setMatrix] = useState(null)
  const [keep, setKeep] = useState(80)
  const [hide, setHide] = useState(false)
  const canvasRef = useRef(null)

  const sigmas = useMemo(() => (matrix ? missingSigmas(matrix) : []), [matrix])
  const threshold = useMemo(() => thresholdFor(sigmas, keep), [sigmas, keep])
  const stats = useMemo(() => (matrix ? trustStats(matrix, threshold) : null), [matrix, threshold])

  useEffect(() => {
    if (matrix && canvasRef.current) draw(canvasRef.current, matrix, threshold, hide)
  }, [matrix, threshold, hide])

  async function load() {
    setState('loading')
    try {
      setMatrix(await api.predict({ ...input, format: 'matrix' }))
      setState('ready')
    } catch {
      setState('error')
    }
  }

  return (
    <section className="panel" aria-labelledby="tf-title">
      <h2 id="tf-title">Filtro de confianza</h2>
      <p className="muted small">
        Marca los huecos donde la incertidumbre (σ) es demasiado alta para confiar en la reconstrucción.
      </p>

      {state === 'idle' && (
        <button type="button" onClick={load}>
          Activar filtro de confianza
        </button>
      )}
      {state === 'loading' && <p className="muted">Calculando matrices…</p>}
      {state === 'error' && (
        <p className="inline-error" role="alert">
          No se pudo obtener la información de incertidumbre.{' '}
          <button type="button" className="link" onClick={load}>
            Reintentar
          </button>
        </p>
      )}

      {state === 'ready' && stats && (
        <div className="trust-filter">
          <div>
            <canvas ref={canvasRef} width={SIZE} height={SIZE} role="img" aria-label="Reconstrucción con huecos poco fiables marcados" />
            <p className="muted small">
              {hide ? 'Gris oscuro' : 'Magenta'} = hueco con σ por encima del umbral. Los píxeles medidos no se tocan.
            </p>
          </div>
          <div className="trust-controls">
            <label className="field-label" htmlFor="keep">
              Confiar en el <strong>{keep} %</strong> de los huecos con menor σ
            </label>
            <input id="keep" type="range" min="0" max="100" value={keep} onChange={(e) => setKeep(Number(e.target.value))} />
            <label className="small">
              <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> Ocultar en vez de resaltar
            </label>
            <dl className="trust-stats">
              <div>
                <dt>Umbral de σ</dt>
                <dd>{Number.isFinite(threshold) ? fmt(threshold) : keep >= 100 ? 'sin límite' : 'ninguno'}</dd>
              </div>
              <div>
                <dt>Huecos confiables</dt>
                <dd>
                  {stats.trusted} de {stats.missing} ({(stats.trustedFraction * 100).toFixed(0)} %)
                </dd>
              </div>
              {stats.meanErrorTrusted !== null || stats.meanErrorRejected !== null ? (
                <>
                  <div>
                    <dt>Error medio, zona confiable</dt>
                    <dd>{fmt(stats.meanErrorTrusted)}</dd>
                  </div>
                  <div>
                    <dt>Error medio, zona descartada</dt>
                    <dd>{fmt(stats.meanErrorRejected)}</dd>
                  </div>
                </>
              ) : (
                <div>
                  <dt>Error real</dt>
                  <dd className="na">Sin referencia</dd>
                </div>
              )}
            </dl>
            {stats.meanErrorTrusted !== null && stats.meanErrorRejected !== null && (
              <p className="small">
                {stats.meanErrorRejected > stats.meanErrorTrusted
                  ? 'La zona descartada tiene más error: σ está señalando dónde falla la reconstrucción.'
                  : 'La zona descartada no tiene más error que la confiable: en esta imagen σ no distingue bien las zonas difíciles.'}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
