import { useState } from 'react'
import type { Catalog, Modality } from '../services/microrestore'
import type { LoadState, Source } from '../services/types'
import { MODALITY_LABELS, MASK_LABELS, MASK_HINTS, MASK_TYPES, type RealMaskType } from '../services/labels'
import { btnPrimary, control, focusRing, linkBtn, muted, small } from './ui'

interface Props {
  catalog: Catalog | null
  catalogState: LoadState
  source: Source
  onSource: (s: Source) => void
  maskType: RealMaskType
  onMaskType: (t: RealMaskType) => void
  percentage: number
  onPercentage: (n: number) => void
  seed: number
  onSeed: (n: number) => void
  onRun: () => void
  running: boolean
  onRetryCatalog: () => void
  modality: Modality | ''
  onModality: (m: Modality | '') => void
  useOwnMask: boolean
  onUseOwnMask: (v: boolean) => void
  ownMask: File | null
  onOwnMask: (f: File | null) => void
}

const SHORT: Record<string, string> = {
  afm_height: 'AFM',
  pfm_amplitude: 'PFM',
  topography: 'Topo',
  kpfm: 'KPFM',
  haadf_stem: 'STEM',
}

// Icono de 16 × 16 que dibuja cada patrón de datos faltantes.
function MaskIcon({ type }: { type: RealMaskType }) {
  const hole = 'fill-current'
  const shapes: Record<RealMaskType, React.ReactNode> = {
    scan_lines: [2, 6, 10, 14].map((y) => <rect key={y} x="1" y={y - 0.75} width="14" height="1.5" className={hole} />),
    random_lines: (
      <>
        <rect x="1" y="3" width="14" height="1.3" className={hole} />
        <rect x="9" y="1" width="1.3" height="14" className={hole} />
        <path d="M1 13 L13 5" strokeWidth="1.3" className="stroke-current" />
      </>
    ),
    large_region: <rect x="4" y="4" width="8" height="7" rx="1" className={hole} />,
    small_holes: [[4, 4], [11, 5], [6, 11], [12, 12], [8, 7.5]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" className={hole} />),
    dropped_pixels: [[2, 3], [7, 2], [12, 4], [4, 8], [10, 9], [14, 12], [3, 13], [8, 13]].map(([x, y]) => (
      <rect key={`${x}${y}`} x={x - 0.9} y={y - 0.9} width="1.8" height="1.8" className={hole} />
    )),
    early_stop: <rect x="1" y="10" width="14" height="5" className={hole} />,
  }
  return (
    <svg viewBox="0 0 16 16" className="size-6" aria-hidden="true">
      <rect x="0.5" y="0.5" width="15" height="15" rx="2" className="fill-ink-700/60 stroke-ink-500" />
      {shapes[type]}
    </svg>
  )
}

const fileInput = `${control} w-full text-sm file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-ink-700 file:px-2.5 file:py-1 file:text-ink-100`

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
  modality,
  onModality,
  useOwnMask,
  onUseOwnMask,
  ownMask,
  onOwnMask,
}: Props) {
  const groups = catalog ? Object.entries(catalog.samples).filter(([, list]) => list.length) : []
  const [picked, setPicked] = useState<string | null>(null)
  const [mode, setMode] = useState<'catalog' | 'file'>(source.kind === 'file' ? 'file' : 'catalog')
  const [lastFile, setLastFile] = useState<Source | null>(source.kind === 'file' ? source : null)
  const selectedModality =
    source.kind === 'sample' ? groups.find(([, list]) => list.some((s) => s.id === source.id))?.[0] : undefined
  const active = picked ?? selectedModality ?? groups[0]?.[0]
  const samples = groups.find(([m]) => m === active)?.[1] ?? []
  const ownMaskMode = source.kind === 'file' && useOwnMask

  function switchMode(next: 'catalog' | 'file') {
    setMode(next)
    if (next === 'file') onSource(lastFile ?? { kind: 'none' })
    else if (source.kind !== 'sample' && samples[0]) onSource({ kind: 'sample', id: samples[0].id, name: samples[0].name })
  }

  const tab = (on: boolean) =>
    `flex-1 cursor-pointer rounded-md px-3 py-1.5 font-display text-sm font-semibold tracking-wide transition-colors ${focusRing} ${
      on ? 'bg-ink-700 text-ink-50' : 'text-ink-300 hover:text-ink-100'
    }`

  return (
    <section
      className="flex flex-col gap-4 rounded-xl border border-white/10 bg-ink-900/80 p-4 lg:h-full"
      aria-labelledby="input-title"
    >
      <div className="flex items-center justify-between">
        <h2 id="input-title" className="font-display text-base font-semibold tracking-wide text-ink-50">
          Datos de entrada
        </h2>
        <span className="font-mono text-[0.7rem] text-ink-400">256 × 256 · 1 canal</span>
      </div>

      <div className="flex gap-1 rounded-lg border border-ink-700 bg-ink-950/70 p-1" role="tablist" aria-label="Origen de la imagen">
        <button type="button" role="tab" aria-selected={mode === 'catalog'} className={tab(mode === 'catalog')} onClick={() => switchMode('catalog')}>
          Catálogo
        </button>
        <button type="button" role="tab" aria-selected={mode === 'file'} className={tab(mode === 'file')} onClick={() => switchMode('file')}>
          Mi imagen
        </button>
      </div>

      {mode === 'catalog' ? (
        <div className="flex flex-col gap-3">
          {catalogState === 'loading' && <p className={`${muted} ${small}`}>Cargando catálogo…</p>}
          {catalogState === 'error' && (
            <p className="text-sm text-heat-600" role="alert">
              No se pudo cargar el catálogo.{' '}
              <button type="button" className={linkBtn} onClick={onRetryCatalog}>
                Reintentar
              </button>
            </p>
          )}
          {groups.length > 0 && (
            <>
              <div className="grid grid-cols-5 gap-1" role="group" aria-label="Modalidad">
                {groups.map(([m]) => {
                  const on = m === active
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={on}
                      title={MODALITY_LABELS[m] ?? m}
                      onClick={() => setPicked(m)}
                      className={`cursor-pointer rounded-md border px-1 py-1 font-mono text-[0.72rem] font-medium transition-colors ${focusRing} ${
                        on ? 'border-signal bg-signal/12 text-signal' : 'border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-100'
                      }`}
                    >
                      {SHORT[m] ?? m}
                    </button>
                  )
                })}
              </div>
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label={`Muestras de ${MODALITY_LABELS[active ?? ''] ?? ''}`}>
                {samples.map((s) => {
                  const selected = source.kind === 'sample' && source.id === s.id
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onSource({ kind: 'sample', id: s.id, name: s.name })}
                      className={`group relative cursor-pointer overflow-hidden rounded-lg border bg-ink-950 text-left transition-colors ${focusRing} ${
                        selected ? 'border-signal' : 'border-ink-700 hover:border-ink-400'
                      }`}
                    >
                      <img src={s.thumbnail} alt="" width="72" height="72" className="block aspect-square w-full [image-rendering:pixelated]" />
                      <span className="absolute top-1.5 left-1.5 rounded bg-ink-950/80 px-1.5 py-0.5 font-mono text-[0.65rem] text-ink-100">
                        {SHORT[active ?? ''] ?? ''}
                      </span>
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-signal text-xs font-bold text-ink-950">
                          ✓
                        </span>
                      )}
                      <span className={`block truncate px-2 py-1.5 text-xs ${selected ? 'text-ink-50' : 'text-ink-300'}`}>{s.name}</span>
                    </button>
                  )
                })}
              </div>
              {catalog?.synthetic && <p className="text-[0.72rem] text-ink-400">Muestras sintéticas de demostración, con original completo para medir el error real.</p>}
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <label className="text-sm font-medium text-ink-100" htmlFor="upload">
            Imagen
          </label>
          <input
            id="upload"
            type="file"
            accept=".png,.tif,.tiff,.npy"
            className={fileInput}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const next: Source = { kind: 'file', file, name: file.name }
              setLastFile(next)
              onSource(next)
            }}
          />
          <p className="text-[0.72rem] text-ink-400">PNG, TIFF o NPY de 256 × 256, un canal, máx. 3 MiB.</p>
          <select
            aria-label="Modalidad de la imagen"
            className={`${control} text-sm`}
            value={modality}
            onChange={(e) => onModality(e.target.value as Modality | '')}
          >
            <option value="">Modalidad sin especificar</option>
            {Object.entries(MODALITY_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <label className="flex items-start gap-2 text-[0.82rem] text-ink-200">
            <input type="checkbox" checked={useOwnMask} className={`mt-0.5 accent-signal ${focusRing}`} onChange={(e) => onUseOwnMask(e.target.checked)} />
            <span>Ya tiene huecos: subo su máscara</span>
          </label>
          {useOwnMask && (
            <>
              <input
                type="file"
                aria-label="Máscara de la imagen"
                accept=".png,.tif,.tiff,.npy"
                className={fileInput}
                onChange={(e) => onOwnMask(e.target.files?.[0] ?? null)}
              />
              <p className="text-[0.72rem] text-ink-400">Negro = medido, blanco = faltante. Sin original completa no hay error real.</p>
            </>
          )}
        </div>
      )}

      {!ownMaskMode && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink-100">Tipo de dato faltante</span>
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Tipo de dato faltante">
            {MASK_TYPES.map((t) => {
              const on = t === maskType
              return (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  title={MASK_HINTS[t]}
                  onClick={() => onMaskType(t)}
                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-md border px-1 py-2 text-center text-[0.68rem] leading-tight transition-colors ${focusRing} ${
                    on ? 'border-signal bg-signal/10 text-signal' : 'border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-100'
                  }`}
                >
                  <MaskIcon type={t} />
                  {MASK_LABELS[t]}
                </button>
              )
            })}
          </div>
          <p className="text-[0.72rem] text-ink-400">{MASK_HINTS[maskType]}</p>

          <div className="mt-1 grid grid-cols-[1fr_5.5rem] items-end gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium text-ink-100" htmlFor="percentage">
              <span>
                Faltante <strong className="font-mono text-signal">{percentage} %</strong>
              </span>
              <input
                id="percentage"
                type="range"
                min="1"
                max="75"
                value={percentage}
                className={`my-1.5 accent-signal ${focusRing}`}
                onChange={(e) => onPercentage(Number(e.target.value))}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-ink-100" htmlFor="seed">
              Semilla
              <input
                id="seed"
                type="number"
                min="0"
                max="4294967295"
                value={seed}
                className={`${control} py-1.5 font-mono text-sm`}
                onChange={(e) => onSeed(Math.max(0, Math.min(4294967295, Math.trunc(Number(e.target.value) || 0))))}
              />
            </label>
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-col gap-1.5">
        <button type="button" className={btnPrimary} onClick={onRun} disabled={running || source.kind === 'none' || (ownMaskMode && !ownMask)}>
          {running ? 'Reconstruyendo…' : 'Reconstruir'}
        </button>
        {source.kind === 'none' && <p className="text-center text-[0.72rem] text-ink-400">Sube una imagen para empezar.</p>}
        {ownMaskMode && !ownMask && <p className="text-center text-[0.72rem] text-ink-400">Sube también la máscara.</p>}
      </div>
    </section>
  )
}
