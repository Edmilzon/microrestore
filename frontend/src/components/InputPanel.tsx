import type { ReactNode } from 'react'
import type { Catalog, Modality, Sample } from '../services/microrestore'
import type { InputMode, Source } from '../services/types'
import { MODALITY_LABELS, MASK_LABELS, MASK_HINTS, MASK_TYPES, type RealMaskType } from '../services/labels'
import { btnPrimary, control, focusRing, linkBtn, muted, small } from './ui'

interface Props {
  mode: InputMode
  onMode: (mode: InputMode) => void
  catalog: Catalog | null
  catalogError: string
  onRetryCatalog: () => void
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
  checking: boolean
  recognizedName: string
  modality: Modality | ''
  onModality: (value: Modality | '') => void
  ownMask: File | null | undefined
  onOwnMask: (value: File | null | undefined) => void
}

const MODES: Array<{ id: InputMode; name: string }> = [
  { id: 'official', name: 'Reto 1.27' },
  { id: 'file', name: 'Mi imagen' },
]

const SHORT: Record<string, string> = {
  afm_height: 'AFM',
  pfm_amplitude: 'PFM',
  topography: 'Topo',
  kpfm: 'KPFM',
  haadf_stem: 'STEM',
}

const PAGE = 6
const MAX_BYTES = 3 * 1024 ** 2

// Icono de 16 × 16 que dibuja cada patrón de datos faltantes.
function MaskIcon({ type }: { type: RealMaskType }) {
  const hole = 'fill-current'
  const shapes: Record<RealMaskType, ReactNode> = {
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

const fileInput = `${control} w-full min-w-0 text-sm file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-ink-700 file:px-2.5 file:py-1 file:text-ink-100`
const pageButton = `cursor-pointer rounded-md border border-ink-600 px-2 py-1 text-xs text-ink-200 hover:enabled:border-signal hover:enabled:text-signal disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`

// Selector de las 122 muestras del reto: modalidad, tarjetas paginadas y la máscara oficial de la elegida.
function SamplePicker({ catalog, selected, pick }: { catalog: Catalog; selected: Sample; pick: (s: Sample) => void }) {
  const active = selected.modality
  const samples = catalog.samples[active]
  const groups = Object.entries(catalog.samples).filter(([, list]) => list.length)
  // La página se deduce de la muestra activa para que la selección siempre quede a la vista.
  const start = Math.floor(samples.findIndex((s) => s.id === selected.id) / PAGE) * PAGE
  const end = Math.min(start + PAGE, samples.length)

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-5 gap-1" role="group" aria-label="Modalidad">
        {groups.map(([m, list]) => {
          const on = m === active
          return (
            <button
              key={m}
              type="button"
              aria-pressed={on}
              title={`${MODALITY_LABELS[m] ?? m} (${list.length})`}
              onClick={() => {
                if (!on) pick(list[0])
              }}
              className={`flex cursor-pointer flex-col items-center rounded-md border px-1 py-1 font-mono text-[0.72rem] leading-tight font-medium transition-colors ${focusRing} ${
                on ? 'border-signal bg-signal/12 text-signal' : 'border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-100'
              }`}
            >
              {SHORT[m] ?? m}
              <span className="text-[0.6rem] text-ink-400">{list.length}</span>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={`Muestras de ${MODALITY_LABELS[active] ?? active}`}>
        {samples.slice(start, end).map((s) => {
          const chosen = s.id === selected.id
          const description = `${s.id} · ${MASK_LABELS[s.mask_type]} · ${(100 * s.missing_fraction).toFixed(1)} % faltante`
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={chosen}
              aria-label={description}
              title={description}
              onClick={() => {
                if (!chosen) pick(s)
              }}
              className={`relative min-w-0 cursor-pointer overflow-hidden rounded-lg border bg-ink-950 text-left transition-colors ${focusRing} ${
                chosen ? 'border-signal' : 'border-ink-700 hover:border-ink-400'
              }`}
            >
              <img src={s.thumbnail} alt="" width="96" height="96" className="block aspect-square w-full [image-rendering:pixelated]" />
              {chosen && (
                <span className="absolute top-1 right-1 grid size-4.5 place-items-center rounded-full bg-signal text-[0.65rem] font-bold text-ink-950">
                  ✓
                </span>
              )}
              <span className={`block truncate px-1.5 py-1 font-mono text-[0.65rem] ${chosen ? 'text-ink-50' : 'text-ink-300'}`}>{s.name}</span>
            </button>
          )
        })}
      </div>

      {samples.length > PAGE && (
        <div className="flex items-center justify-between gap-2">
          <button type="button" className={pageButton} disabled={!start} onClick={() => pick(samples[start - PAGE])}>
            ← Anterior
          </button>
          <span aria-live="polite" className="font-mono text-[0.7rem] text-ink-300 tabular-nums">
            {start + 1}–{end} de {samples.length}
          </span>
          <button type="button" className={pageButton} disabled={end >= samples.length} onClick={() => pick(samples[end])}>
            Siguiente →
          </button>
        </div>
      )}

      <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-ink-950/60 px-3 py-2" aria-live="polite">
        <span className="text-signal">
          <MaskIcon type={selected.mask_type} />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[0.68rem] text-ink-400">Máscara oficial</p>
          <p className="truncate text-sm text-ink-50">
            {MASK_LABELS[selected.mask_type]} <span className="font-mono text-[0.7rem] text-ink-400">({selected.mask_kind})</span>
          </p>
        </div>
        <strong className="font-mono text-sm text-heat-400 tabular-nums">{(selected.missing_fraction * 100).toFixed(1)} %</strong>
      </div>
    </div>
  )
}

export default function InputPanel({
  mode,
  onMode,
  catalog,
  catalogError,
  onRetryCatalog,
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
  checking,
  recognizedName,
  modality,
  onModality,
  ownMask,
  onOwnMask,
}: Props) {
  const file = source.kind === 'file' ? source.file : null
  const invalidSize = file && (file.size === 0 || file.size > MAX_BYTES)
  const maskEnabled = mode === 'file' && ownMask !== undefined
  const maskTooLarge = file && ownMask && file.size + ownMask.size > MAX_BYTES
  const id = file?.name.toLowerCase().match(/^(.+)(?:\.png|__(?:mask|masked)\.npy)$/)?.[1]
  const suggested = id && catalog ? Object.values(catalog.samples).flat().find((s) => s.id === id) : null
  const disabled = running || checking || source.kind === 'none' || !!invalidSize || (maskEnabled && (!ownMask?.size || !!maskTooLarge))

  const tab = (on: boolean) =>
    `flex-1 cursor-pointer rounded-md px-3 py-1.5 font-display text-sm font-semibold tracking-wide transition-colors ${focusRing} ${
      on ? 'bg-ink-700 text-ink-50' : 'text-ink-300 hover:text-ink-100'
    }`

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-xl border border-white/10 bg-ink-900/80 p-4 lg:h-full lg:overflow-y-auto" aria-labelledby="input-title">
      <div className="flex items-center justify-between">
        <h2 id="input-title" className="font-display text-base font-semibold tracking-wide text-ink-50">
          Datos de entrada
        </h2>
        <span className="font-mono text-[0.7rem] text-ink-400">
          {mode === 'official' && catalog ? `${catalog.total} mediciones` : '256 × 256 · 1 canal'}
        </span>
      </div>

      <div className="flex gap-1 rounded-lg border border-ink-700 bg-ink-950/70 p-1" role="tablist" aria-label="Origen de la imagen">
        {MODES.map((m) => (
          <button key={m.id} type="button" role="tab" aria-selected={mode === m.id} className={tab(mode === m.id)} onClick={() => onMode(m.id)}>
            {m.name}
          </button>
        ))}
      </div>

      {mode === 'official' ? (
        catalogError ? (
          <p className="text-sm text-heat-600" role="alert">
            {catalogError}{' '}
            <button type="button" className={linkBtn} onClick={onRetryCatalog}>
              Reintentar
            </button>
          </p>
        ) : catalog && source.kind === 'sample' ? (
          <>
            {recognizedName && (
              <p role="status" className={`rounded-lg bg-signal/10 p-2.5 wrap-anywhere text-signal ${small}`}>
                Reconocimos la vista previa {recognizedName}. Usaremos las mediciones originales de {source.sample.id} con su máscara.
              </p>
            )}
            <SamplePicker catalog={catalog} selected={source.sample} pick={(sample) => onSource({ kind: 'sample', sample })} />
          </>
        ) : (
          <p className={`${muted} ${small}`} role="status">
            Cargando catálogo…
          </p>
        )
      ) : (
        <div className="flex flex-col gap-2.5">
          <label className="text-sm font-medium text-ink-100" htmlFor="upload">
            Imagen
          </label>
          <input
            id="upload"
            type="file"
            accept=".png,.jpg,.jpeg,.tif,.tiff,.webp,.npy"
            aria-describedby="file-help"
            aria-invalid={!!invalidSize}
            className={fileInput}
            onChange={(e) => {
              const picked = e.target.files?.[0]
              onSource(picked ? { kind: 'file', file: picked, name: picked.name } : { kind: 'none' })
            }}
          />
          <p id="file-help" className="text-[0.72rem] text-ink-400">
            PNG, JPEG, TIFF, WebP o NPY, máx. 3 MiB. Un NPY con NaN se reconstruye en sus huecos.
          </p>
          {invalidSize && (
            <p className={`text-heat-600 ${small}`} role="alert">
              {file.size === 0 ? 'El archivo está vacío.' : 'Elige una imagen de hasta 3 MiB.'}
            </p>
          )}
          {checking && (
            <p role="status" className={`text-signal ${small}`}>
              Buscando esta vista en el catálogo…
            </p>
          )}
          {!checking && suggested && (
            <div role="status" className={`space-y-1.5 rounded-lg bg-ink-800 p-2.5 ${small}`}>
              <p>
                El nombre coincide con una muestra del reto.{' '}
                {file?.name.toLowerCase().endsWith('.png')
                  ? 'Si es su vista previa, al convertirla a gris los huecos azules se interpretarían como mediciones.'
                  : 'Si pertenece al reto, puedes abrir la medición del catálogo con su máscara.'}
              </p>
              <button type="button" className={`${linkBtn} text-left wrap-anywhere`} onClick={() => onSource({ kind: 'sample', sample: suggested })}>
                Abrir {suggested.id} con su máscara original
              </button>
            </div>
          )}

          {file && (
            <>
              <select
                aria-label="Modalidad de la imagen"
                className={`${control} text-sm`}
                value={modality}
                onChange={(e) => onModality(e.target.value as Modality | '')}
              >
                <option value="">Modalidad sin especificar</option>
                {Object.entries(MODALITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <label className="flex items-start gap-2 text-[0.82rem] text-ink-200">
                <input
                  type="checkbox"
                  checked={maskEnabled}
                  className={`mt-0.5 accent-signal ${focusRing}`}
                  onChange={(e) => onOwnMask(e.target.checked ? null : undefined)}
                />
                <span>Ya tiene huecos: subo su máscara</span>
              </label>
            </>
          )}
          {maskEnabled && (
            <>
              <input
                id="upload-mask"
                type="file"
                aria-label="Máscara de la imagen"
                aria-describedby="mask-help"
                accept=".png,.tif,.tiff,.npy"
                className={fileInput}
                onChange={(e) => onOwnMask(e.target.files?.[0] ?? null)}
              />
              <p id="mask-help" className="text-[0.72rem] text-ink-400">
                PNG o TIFF monocanal o NPY del mismo tamaño y orientación que la imagen. Negro o 0 = medido, blanco o 1 = hueco.
              </p>
              {maskTooLarge && (
                <p role="alert" className={`text-heat-600 ${small}`}>
                  El máximo es 3 MiB entre los dos archivos.
                </p>
              )}
              {ownMask?.size === 0 && (
                <p role="alert" className={`text-heat-600 ${small}`}>
                  El archivo de máscara está vacío.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {mode === 'file' && !maskEnabled && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink-100">Huecos simulados</span>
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
                step="1"
                max="4294967295"
                value={seed}
                className={`${control} py-1.5 font-mono text-sm`}
                onChange={(e) => onSeed(Math.max(0, Math.min(4294967295, Math.floor(Number(e.target.value) || 0))))}
              />
            </label>
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-col gap-1.5">
        <button type="button" className={btnPrimary} onClick={onRun} disabled={disabled}>
          {running ? 'Reconstruyendo…' : 'Reconstruir'}
        </button>
        {source.kind === 'none' && <p className="text-center text-[0.72rem] text-ink-400">Sube una imagen para empezar.</p>}
        {maskEnabled && !ownMask && <p className="text-center text-[0.72rem] text-ink-400">Sube también la máscara.</p>}
      </div>
    </section>
  )
}
