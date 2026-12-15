import { pngSrc } from '../services/api.js'

function fmt(v) {
  if (v === undefined || v === null) return ''
  return Math.abs(v) >= 100 || (v !== 0 && Math.abs(v) < 0.001) ? v.toExponential(2) : v.toFixed(4)
}

function Panel({ title, caption, src, scale, legend, name }) {
  return (
    <figure className="map">
      <div className="map-frame">
        {src ? (
          <img src={src} alt={title} width="256" height="256" />
        ) : (
          <div className="map-empty">Sin referencia: no se puede calcular el error real.</div>
        )}
      </div>
      <figcaption>
        <strong>{title}</strong>
        <span className="muted small">{caption}</span>
        {legend && scale && (
          <span className={`legend legend-${legend}`}>
            <i aria-hidden="true" />
            <span>{fmt(scale.min)}</span>
            <span>{fmt(scale.max)}</span>
          </span>
        )}
        {src && (
          <a className="link small" href={src} download={`${name}.png`}>
            Descargar PNG
          </a>
        )}
      </figcaption>
    </figure>
  )
}

export default function ResultGrid({ result }) {
  const s = result.scales ?? {}
  const base = `${result.sample_id ?? 'imagen'}-${result.mask_type}`
  return (
    <div className="map-grid">
      <Panel
        title="Entrada con huecos"
        caption="Lo que se midió; los huecos aparecen en negro."
        src={pngSrc(result.masked_image)}
        name={`${base}-entrada`}
      />
      <Panel
        title="Máscara"
        caption="Blanco = dato faltante."
        src={pngSrc(result.mask_image)}
        name={`${base}-mascara`}
      />
      <Panel
        title="Reconstrucción (media)"
        caption="Valor más probable en cada píxel."
        src={pngSrc(result.mean_image)}
        name={`${base}-media`}
      />
      <Panel
        title="Incertidumbre (σ)"
        caption="Claro = más incierto. La escala es propia de este mapa."
        src={pngSrc(result.std_image)}
        scale={s.std_image}
        legend="heat"
        name={`${base}-sigma`}
      />
      <Panel
        title="Error absoluto"
        caption="Diferencia con el original, solo en los huecos."
        src={result.abs_error_image ? pngSrc(result.abs_error_image) : null}
        scale={s.abs_error_image}
        legend="heat"
        name={`${base}-error`}
      />
    </div>
  )
}
