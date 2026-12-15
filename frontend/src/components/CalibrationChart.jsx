// Curva de calibración: fracción esperada vs observada de píxeles dentro de kσ.
// La diagonal y = x es la calibración perfecta.
const W = 320
const PAD = 40
const S = W - PAD - 16

export default function CalibrationChart({ curve, title }) {
  const x = (v) => PAD + v * S
  const y = (v) => 16 + (1 - v) * S
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const points = (curve ?? []).map((p) => `${x(p.expected)},${y(p.observed)}`).join(' ')

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${W}`} role="img" aria-label={`Curva de calibración: ${title}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(0)} x2={x(1)} y1={y(t)} y2={y(t)} className="grid" />
            <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(1)} className="grid" />
            <text x={PAD - 6} y={y(t) + 4} textAnchor="end">
              {t * 100}
            </text>
            <text x={x(t)} y={y(0) + 16} textAnchor="middle">
              {t * 100}
            </text>
          </g>
        ))}
        <line x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} className="diagonal" />
        {points && <polyline points={points} className="curve" />}
        {(curve ?? []).map((p) => (
          <circle key={p.sigma} cx={x(p.expected)} cy={y(p.observed)} r="3" className="dot">
            <title>
              {`${p.sigma}σ: esperado ${(p.expected * 100).toFixed(1)} %, observado ${(p.observed * 100).toFixed(1)} %`}
            </title>
          </circle>
        ))}
        <text x={x(0.5)} y={W - 2} textAnchor="middle" className="axis">
          Esperado (%)
        </text>
        <text x="10" y={y(0.5)} textAnchor="middle" className="axis" transform={`rotate(-90 10 ${y(0.5)})`}>
          Observado (%)
        </text>
      </svg>
      <figcaption className="muted small">
        {title}. Sobre la diagonal = bien calibrado. Por debajo = σ subestimada (exceso de confianza); por encima = σ sobrestimada.
      </figcaption>
    </figure>
  )
}
