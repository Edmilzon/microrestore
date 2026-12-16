import type { Catalog, Modality, Sample } from '../services/microrestore'
import type { InputMode, Source } from '../services/types'
import { MODALITY_LABELS, MASK_LABELS, MASK_HINTS, MASK_TYPES, type RealMaskType } from '../services/labels'
import { btnPrimary, control, field, fieldLabel, focusRing, h2, linkBtn, muted, panel, small } from './ui'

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

const modes: { id: InputMode; name: string }[] = [
  { id: 'official', name: 'Reto 1.27' },
  { id: 'file', name: 'Subir archivo' },
]
const PAGE = 6

function SamplePicker({ catalog, selected, pick }: { catalog: Catalog; selected: Sample; pick: (s: Sample) => void }) {
  const active = selected.modality
  const samples = catalog.samples[active]
  const groups = Object.entries(catalog.samples).filter(([, list]) => list.length)
  // La página se deduce de la muestra activa para que la selección siempre quede a la vista.
  const start = Math.floor(samples.findIndex((s) => s.id === selected.id) / PAGE) * PAGE
  const end = Math.min(start + PAGE, samples.length)
  const pageButton = `cursor-pointer rounded-md border border-ink-600 px-2 py-1 text-sm hover:enabled:text-signal disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`

  return (
    <>
      <div className={field}>
        <div className="flex items-center justify-between gap-2">
          <label className={fieldLabel} htmlFor="modality">Modalidad</label>
          <span className={`text-xs ${muted}`}>{catalog.total} oficiales en total</span>
        </div>
        <select
          id="modality"
          className={`${control} text-sm`}
          value={active}
          onChange={(e) => {
            const group = groups.find(([key]) => key === e.target.value)
            if (group) pick(group[1][0])
          }}
        >
          {groups.map(([key, list]) => (
            <option key={key} value={key}>{MODALITY_LABELS[key] ?? key} ({list.length})</option>
          ))}
        </select>
      </div>

      <div className={field}>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Muestras del catálogo">
          {samples.slice(start, end).map((s) => {
            const chosen = s.id === selected.id
            const description = `${s.id} · ${MASK_LABELS[s.mask_type]} · ${(100 * s.missing_fraction).toFixed(1)} % faltante`
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={chosen}
                aria-label={description}
                title={description}
                onClick={() => { if (!chosen) pick(s) }}
                className={`flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-lg border p-1 text-[0.7rem] leading-tight transition-colors ${focusRing} ${
                  chosen
                    ? 'border-signal bg-signal/10 text-signal'
                    : 'border-ink-700 bg-ink-950/70 text-ink-200 hover:border-ink-400'
                }`}
              >
                <img src={s.thumbnail} alt="" width="72" height="72" className="aspect-square w-full max-w-16 rounded [image-rendering:pixelated]" />
                <span className="max-w-full wrap-anywhere">{s.name}</span>
              </button>
            )
          })}
        </div>
        {samples.length > PAGE && (
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={pageButton} disabled={!start} onClick={() => pick(samples[start - PAGE])}>
              Anterior
            </button>
            <span aria-live="polite" className="text-xs text-ink-200 tabular-nums">{start + 1}–{end} de {samples.length}</span>
            <button type="button" className={pageButton} disabled={end >= samples.length} onClick={() => pick(samples[end])}>
              Siguiente
            </button>
          </div>
        )}
        <div className="mt-1 rounded-lg bg-ink-800 px-3 py-2" aria-live="polite">
          <div className="flex flex-wrap justify-between gap-1 text-xs text-ink-200">
            <span>Máscara oficial</span>
            <strong className="text-signal tabular-nums">{(selected.missing_fraction * 100).toFixed(1)} % faltante</strong>
          </div>
          <div className="mt-1 text-sm">{MASK_LABELS[selected.mask_type]} <span className="font-mono text-xs text-ink-300">({selected.mask_kind})</span></div>
        </div>
      </div>
    </>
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
  const invalidSize = file && (file.size === 0 || file.size > 3 * 1024 ** 2)
  const maskEnabled = mode === 'file' && ownMask !== undefined
  const maskTooLarge = file && ownMask && file.size + ownMask.size > 3 * 1024 ** 2
  const id = file?.name.toLowerCase().match(/^(.+)(?:\.png|__(?:mask|masked)\.npy)$/)?.[1]
  const suggested = id && catalog ? Object.values(catalog.samples).flat().find((s) => s.id === id) : null

  return (
    <section className={`${panel} min-w-0`} aria-labelledby="input-title">
      <h2 id="input-title" className={h2}>Datos de entrada</h2>
      <div role="group" aria-label="Fuente de imagen" className="mb-4 flex gap-1 rounded-lg border border-ink-700 bg-ink-950/80 p-1">
        {modes.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => onMode(id)}
            className={`grow cursor-pointer rounded-md px-1.5 py-2 text-[0.82rem] font-medium transition-colors ${focusRing} ${
              mode === id ? 'bg-signal/15 text-signal ring-1 ring-signal/50 ring-inset' : 'text-ink-200 hover:bg-ink-800'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {mode === 'file' ? (
        <div className={field}>
          <label className={fieldLabel} htmlFor="upload">Tu imagen</label>
          <input
            id="upload"
            type="file"
            accept=".png,.jpg,.jpeg,.tif,.tiff,.webp,.npy"
            aria-describedby="file-help"
            aria-invalid={!!invalidSize}
            className={`${control} min-w-0 text-sm file:mr-3 file:rounded file:border-0 file:bg-ink-700 file:px-2 file:py-1 file:text-ink-100`}
            onChange={(e) => {
              const file = e.target.files?.[0]
              onSource(file ? { kind: 'file', file, name: file.name } : { kind: 'none' })
            }}
          />
          <p id="file-help" className={`${muted} ${small}`}>
            PNG, JPEG, TIFF, WebP o NPY. Máximo 3 MiB.
          </p>
          {file && <p className={`wrap-anywhere ${small}`}>{file.name}</p>}
          {invalidSize && (
            <p className={`text-heat-600 ${small}`} role="alert">
              {file.size === 0 ? 'El archivo está vacío.' : 'Elige una imagen de hasta 3 MiB.'}
            </p>
          )}
          {checking && <p role="status" className={`text-signal ${small}`}>Buscando esta vista en el catálogo…</p>}
          {!checking && suggested && (
            <div role="status" className={`space-y-2 rounded-lg bg-ink-800 p-3 ${small}`}>
              <p>
                El nombre coincide con una muestra del reto.{' '}
                {id && file?.name.toLowerCase().endsWith('.png')
                  ? 'Si es su vista previa, al convertirla a gris los huecos azules se interpretarían como mediciones.'
                  : 'Si pertenece al reto, puedes abrir la medición del catálogo con su máscara.'}
              </p>
              <button type="button" className={`${linkBtn} text-left wrap-anywhere`} onClick={() => onSource({ kind: 'sample', sample: suggested })}>
                Abrir {suggested.id} con su máscara original
              </button>
            </div>
          )}
        </div>
      ) : catalogError ? (
        <p className={`mb-4 ${small}`} role="alert">
          {catalogError}{' '}
          <button type="button" className={linkBtn} onClick={onRetryCatalog}>Reintentar</button>
        </p>
      ) : catalog && source.kind === 'sample' ? (
        <>
          {recognizedName && (
            <p role="status" className={`mb-3 rounded-lg bg-signal/10 p-3 wrap-anywhere text-signal ${small}`}>
              Reconocimos la vista previa {recognizedName}. Usaremos las mediciones originales de {source.sample.id} con su máscara.
            </p>
          )}
          <SamplePicker catalog={catalog} selected={source.sample} pick={(sample) => onSource({ kind: 'sample', sample })} />
        </>
      ) : (
        <p className={`mb-4 ${muted}`} role="status">Cargando catálogo…</p>
      )}

      {file && (
        <div className={field}>
          <label className={fieldLabel} htmlFor="upload-modality">Modalidad de la imagen</label>
          <select id="upload-modality" className={control} value={modality} onChange={(e) => onModality(e.target.value as Modality | '')}>
            <option value="">Sin especificar</option>
            {Object.entries(MODALITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <label className={`mt-1 flex items-start gap-2 ${small}`}>
            <input
              type="checkbox"
              checked={maskEnabled}
              className={`mt-0.5 accent-signal ${focusRing}`}
              onChange={(e) => onOwnMask(e.target.checked ? null : undefined)}
            />
            <span>Mi imagen ya tiene huecos y subo su máscara</span>
          </label>
          {maskEnabled && (
            <>
              <input
                id="upload-mask"
                type="file"
                aria-label="Máscara de la imagen"
                aria-describedby="mask-help"
                accept=".png,.tif,.tiff,.npy"
                className={`${control} min-w-0 text-sm file:mr-3 file:rounded file:border-0 file:bg-ink-700 file:px-2 file:py-1 file:text-ink-100`}
                onChange={(e) => onOwnMask(e.target.files?.[0] ?? null)}
              />
              <p id="mask-help" className={`${muted} ${small}`}>
                Usa PNG o TIFF monocanal o NPY de 256 × 256. Negro o 0 indica mediciones y blanco o 1 indica huecos.
                Para que coincidan los píxeles, evita fotos de otro tamaño o con rotación EXIF.
                Prepara la imagen y la máscara con el mismo tamaño y orientación.
              </p>
              {maskTooLarge && <p role="alert" className={`text-heat-600 ${small}`}>El máximo es 3 MiB entre los dos archivos.</p>}
              {ownMask?.size === 0 && <p role="alert" className={`text-heat-600 ${small}`}>El archivo de máscara está vacío.</p>}
            </>
          )}
        </div>
      )}
      {mode === 'file' && !maskEnabled && (
        <>
          <div className={field}>
            <label className={fieldLabel} htmlFor="mask-type">Máscara para imágenes completas</label>
            <select id="mask-type" className={control} value={maskType} onChange={(e) => onMaskType(e.target.value as RealMaskType)}>
              {MASK_TYPES.map((t) => (
                <option key={t} value={t}>{MASK_LABELS[t]}</option>
              ))}
            </select>
            <p className={`${muted} ${small}`}>{MASK_HINTS[maskType]}</p>
          </div>
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_6.5rem] gap-3">
            <div className="flex flex-col gap-1.5">
              <label className={fieldLabel} htmlFor="percentage">
                Faltante <strong className="text-signal">{percentage} %</strong>
              </label>
              <input
                id="percentage"
                type="range"
                min="1"
                max="75"
                value={percentage}
                className={`min-w-0 accent-signal ${focusRing}`}
                onChange={(e) => onPercentage(Number(e.target.value))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={fieldLabel} htmlFor="seed">Semilla</label>
              <input
                id="seed"
                type="number"
                min="0"
                step="1"
                max="4294967295"
                value={seed}
                className={control}
                onChange={(e) => onSeed(Math.max(0, Math.min(4294967295, Math.floor(Number(e.target.value) || 0))))}
              />
            </div>
          </div>
        </>
      )}
      <button type="button" className={btnPrimary} onClick={onRun} disabled={running || checking || source.kind === 'none' || !!invalidSize || (maskEnabled && (!ownMask?.size || !!maskTooLarge))}>
        {running ? 'Reconstruyendo…' : 'Reconstruir'}
      </button>
    </section>
  )
}
