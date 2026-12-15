import { MODALITY_LABELS, MASK_LABELS, MASK_HINTS, MASK_TYPES } from '../services/labels.js'

export default function InputPanel({
  catalog,
  catalogState,
  source,
  onSource,
  maskType,
  onMaskType,
  percentage,
  onPercentage,
  seed,
  onSeed,
  onRun,
  running,
  onRetryCatalog,
}) {
  const groups = catalog ? Object.entries(catalog.samples).filter(([, list]) => list.length) : []

  return (
    <section className="panel input-panel" aria-labelledby="input-title">
      <h2 id="input-title">1 · Datos de entrada</h2>

      <div className="field">
        <span className="field-label">Muestra del catálogo</span>
        {catalogState === 'loading' && <p className="muted">Cargando catálogo…</p>}
        {catalogState === 'error' && (
          <p className="inline-error" role="alert">
            No se pudo cargar el catálogo.{' '}
            <button type="button" className="link" onClick={onRetryCatalog}>
              Reintentar
            </button>
          </p>
        )}
        {groups.map(([modality, list]) => (
          <div key={modality} className="sample-group">
            <span className="sample-group-title">{MODALITY_LABELS[modality] ?? modality}</span>
            <div className="sample-list" role="radiogroup" aria-label={MODALITY_LABELS[modality]}>
              {list.map((s) => {
                const selected = source.kind === 'sample' && source.id === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`sample${selected ? ' selected' : ''}`}
                    onClick={() => onSource({ kind: 'sample', id: s.id, name: s.name })}
                    title={s.name}
                  >
                    <img src={s.thumbnail} alt="" width="72" height="72" />
                    <span>{s.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        {catalog?.synthetic && (
          <p className="muted small">Las muestras del catálogo son sintéticas (demostración).</p>
        )}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="upload">
          …o sube tu imagen
        </label>
        <input
          id="upload"
          type="file"
          accept=".png,.tif,.tiff,.npy"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onSource({ kind: 'file', file, name: file.name })
          }}
        />
        <p className="muted small">256 × 256, un canal, PNG / TIFF / NPY, máx. 3 MiB.</p>
        {source.kind === 'file' && <p className="small">Archivo: {source.name}</p>}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="mask-type">
          Tipo de dato faltante
        </label>
        <select id="mask-type" value={maskType} onChange={(e) => onMaskType(e.target.value)}>
          {MASK_TYPES.map((t) => (
            <option key={t} value={t}>
              {MASK_LABELS[t]}
            </option>
          ))}
        </select>
        <p className="muted small">{MASK_HINTS[maskType]}</p>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="percentage">
          Porcentaje faltante: <strong>{percentage} %</strong>
        </label>
        <input
          id="percentage"
          type="range"
          min="1"
          max="75"
          value={percentage}
          onChange={(e) => onPercentage(Number(e.target.value))}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="seed">
          Semilla
        </label>
        <input
          id="seed"
          type="number"
          min="0"
          max="4294967295"
          value={seed}
          onChange={(e) => onSeed(Math.max(0, Math.min(4294967295, Math.trunc(Number(e.target.value) || 0))))}
        />
      </div>

      <button type="button" className="primary" onClick={onRun} disabled={running || source.kind === 'none'}>
        {running ? 'Reconstruyendo…' : 'Reconstruir'}
      </button>
      {source.kind === 'none' && <p className="muted small">Elige una muestra o sube una imagen.</p>}
    </section>
  )
}
