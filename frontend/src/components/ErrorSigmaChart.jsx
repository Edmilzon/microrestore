import { GAUSSIAN_SLOPE } from '../services/diagnostic.js'

const W = 320
const PAD = 46
const S = W - PAD - 16

function tick(v) {
  return v === 0 ? '0' : Math.abs(v) >= 100 || Math.abs(v) < 0.01 ? v.toExponential(0) : v.toPrecision(2)
}

// Eje X: σ medio del grupo. Eje Y: error absoluto medio real del grupo.
export default function ErrorSigmaChart({ bins }) {
  const max = Math.max(...bins.map((b) => Math.max(b.sigma, b.error)), 1e-12) * 1.05
  const x = (v) => PAD + (v / max) * S
  const y = (v) => 16 + (1 - v / max) * S
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)
  const refEnd = Math.min(max, max / GAUSSIAN_SLOPE)

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${W}`} role="img" aria-label="Error medio frente a incertidumbre media por grupos de píxeles">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(0)} x2={x(max)} y1={y(t)} y2={y(t)} className="grid" />
            <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(max)} className="grid" />
            <text x={PAD - 6} y={y(t) + 4} textAnchor="end">
              {tick(t)}
            </text>
            <text x={x(t)} y={y(0) + 16} textAnchor="middle">
              {tick(t)}
            </text>
          </g>
        ))}
        <line x1={x(0)} y1={y(0)} x2={x(refEnd)} y2={y(refEnd * GAUSSIAN_SLOPE)} className="diagonal" />
        <polyline points={bins.map((b) => `${x(b.sigma)},${y(b.error)}`).join(' ')} className="curve" />
        {bins.map((b, i) => (
          <circle key={i} cx={x(b.sigma)} cy={y(b.error)} r="3" className="dot">
            <title>{`Grupo ${i + 1} (${b.count} px): σ medio ${tick(b.sigma)}, error medio ${tick(b.error)}`}</title>
          </circle>
        ))}
        <text x={x(max / 2)} y={W - 2} textAnchor="middle" className="axis">
          σ medio del grupo
        </text>
        <text x="10" y={y(max / 2)} textAnchor="middle" className="axis" transform={`rotate(-90 10 ${y(max / 2)})`}>
          Error medio real
        </text>
      </svg>
      <figcaption className="muted small">
        Cada punto es un 10 % de los huecos ordenados de menor a mayor σ. La línea discontinua es lo esperado si σ estuviera bien calibrada (error ≈ 0,8·σ).
      </figcaption>
    </figure>
  )
}
