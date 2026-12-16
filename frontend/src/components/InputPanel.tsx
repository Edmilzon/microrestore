import { useState } from 'react'
import type { Catalog, Modality } from '../services/microrestore'
import type { LoadState, Source } from '../services/types'
import { MODALITY_LABELS, MASK_LABELS, MASK_HINTS, MASK_TYPES, type RealMaskType } from '../services/labels'
import { btnPrimary, control, field, fieldLabel, focusRing, h2, linkBtn, muted, panel, small } from './ui'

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
  // La modalidad visible es la elegida a mano; si no, la de la muestra seleccionada; si no, la primera.
  const selectedModality =
    source.kind === 'sample' ? groups.find(([, list]) => list.some((s) => s.id === source.id))?.[0] : undefined
  const active = picked ?? selectedModality ?? groups[0]?.[0]
  const samples = groups.find(([m]) => m === active)?.[1] ?? []
  const ownMaskMode = source.kind === 'file' && useOwnMask

  return (
    <section className={panel} aria-labelledby="input-title">
      <h2 id="input-title" className={h2}>
        Datos de entrada
      </h2>

      <div className={field}>
        <span className={fieldLabel}>Muestra del catálogo</span>
        {catalogState === 'loading' && <p className={muted}>Cargando catálogo…</p>}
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
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Modalidad">
              {groups.map(([modality]) => {
                const on = modality === active
                return (
                  <button
                    key={modality}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPicked(modality)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[0.8rem] font-medium transition-colors ${focusRing} ${
                      on
                        ? 'border-signal bg-signal/15 text-signal'
                        : 'border-ink-600 text-ink-200 hover:border-ink-400 hover:text-ink-50'
                    }`}
                  >
                    {MODALITY_LABELS[modality] ?? modality}
                  </button>
                )
              })}
            </div>
            <div className="mt-1 flex flex-wrap gap-2" role="radiogroup" aria-label="Muestras">
              {samples.map((s) => {
                const selected = source.kind === 'sample' && source.id === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={s.name}
                    onClick={() => onSource({ kind: 'sample', id: s.id, name: s.name })}
                    className={`flex w-24 cursor-pointer flex-col items-center gap-1 rounded-lg border bg-ink-950 p-1.5 text-center text-[0.72rem] leading-tight text-ink-200 transition-[box-shadow,border-color] ${focusRing} ${
                      selected
                        ? 'border-signal text-ink-50 ring-1 ring-signal'
                        : 'border-ink-700 hover:border-ink-400'
                    }`}
                  >
                    <img src={s.thumbnail} alt="" width="72" height="72" className="size-16 rounded-sm [image-rendering:pixelated]" />
                    <span>{s.name}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}
        {catalog?.synthetic && <p className={`${muted} ${small}`}>Muestras sintéticas de demostración.</p>}
      </div>

      <div className={field}>
        <label className={fieldLabel} htmlFor="upload">
          …o sube tu imagen
        </label>
        <input
          id="upload"
          type="file"
          accept=".png,.tif,.tiff,.npy"
          className={`${control} text-sm file:mr-3 file:rounded file:border-0 file:bg-ink-700 file:px-2.5 file:py-1 file:text-ink-100`}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onSource({ kind: 'file', file, name: file.name })
          }}
        />
        <p className={`${muted} ${small}`}>256 × 256, un canal. PNG, TIFF o NPY, máx. 3 MiB.</p>
        {source.kind === 'file' && <p className={small}>Archivo: {source.name}</p>}
      </div>

      {source.kind === 'file' && (
        <div className={field}>
          <label className={fieldLabel} htmlFor="modality">
            Modalidad de la imagen
          </label>
          <select id="modality" className={control} value={modality} onChange={(e) => onModality(e.target.value as Modality | '')}>
            <option value="">Sin especificar</option>
            {Object.entries(MODALITY_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <label className={`mt-1 flex items-start gap-2 ${small}`}>
            <input
              type="checkbox"
              checked={useOwnMask}
              className={`mt-0.5 accent-signal ${focusRing}`}
              onChange={(e) => onUseOwnMask(e.target.checked)}
            />
            <span>Mi imagen ya tiene huecos y subo su máscara</span>
          </label>
          {useOwnMask && (
            <>
              <input
                type="file"
                aria-label="Máscara de la imagen"
                accept=".png,.tif,.tiff,.npy"
                className={`${control} text-sm file:mr-3 file:rounded file:border-0 file:bg-ink-700 file:px-2.5 file:py-1 file:text-ink-100`}
                onChange={(e) => onOwnMask(e.target.files?.[0] ?? null)}
              />
              <p className={`${muted} ${small}`}>Mismo tamaño que la imagen. Negro = medido, blanco = faltante. Sin original completa no hay error real.</p>
            </>
          )}
        </div>
      )}

      {!ownMaskMode && (
        <>
        <div className={field}>
          <label className={fieldLabel} htmlFor="mask-type">
            Tipo de dato faltante
          </label>
          <select id="mask-type" className={control} value={maskType} onChange={(e) => onMaskType(e.target.value as RealMaskType)}>
            {MASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {MASK_LABELS[t]}
              </option>
            ))}
          </select>
          <p className={`${muted} ${small}`}>{MASK_HINTS[maskType]}</p>
        </div>

        <div className="mb-4 grid grid-cols-[1fr_6.5rem] gap-3">
          <div className="flex flex-col gap-1.5">
            <label className={fieldLabel} htmlFor="percentage">
              Faltante: <strong className="font-mono text-signal">{percentage} %</strong>
            </label>
            <input
              id="percentage"
              type="range"
              min="1"
              max="75"
              value={percentage}
              className={`my-2 accent-signal ${focusRing}`}
              onChange={(e) => onPercentage(Number(e.target.value))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={fieldLabel} htmlFor="seed">
              Semilla
            </label>
            <input
              id="seed"
              type="number"
              min="0"
              max="4294967295"
              value={seed}
              className={`${control} font-mono`}
              onChange={(e) => onSeed(Math.max(0, Math.min(4294967295, Math.trunc(Number(e.target.value) || 0))))}
            />
          </div>
        </div>
        </>
      )}

      <button type="button" className={btnPrimary} onClick={onRun} disabled={running || source.kind === 'none' || (ownMaskMode && !ownMask)}>
        {running ? 'Reconstruyendo…' : 'Reconstruir'}
      </button>
      {source.kind === 'none' && <p className={`mt-2 ${muted} ${small}`}>Elige una muestra o sube una imagen.</p>}
      {ownMaskMode && !ownMask && <p className={`mt-2 ${muted} ${small}`}>Sube también la máscara.</p>}
    </section>
  )
}
