import FieldCanvas from './FieldCanvas'

export default function Hero() {
  return (
    <section className="relative mb-4 grid items-center gap-4 overflow-hidden rounded-xl border border-white/10 bg-ink-900/70 px-5 py-4 md:grid-cols-[1fr_minmax(0,26rem)] md:gap-8">

      <div className="relative">
        <h1 className="font-display text-xl leading-tight font-bold tracking-tight text-ink-50 text-balance md:text-[1.7rem]">
          Reconstruye lo que falta. Mide cuánto puedes fiarte.
        </h1>
        <p className="mt-1.5 max-w-[60ch] text-sm text-ink-200">
          Rellena las zonas sin medir de una imagen de microscopía y marca, píxel a píxel, dónde la reconstrucción es sólida y dónde es una conjetura.
        </p>
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 w-8 rounded-full bg-linear-to-r from-signal-dim to-signal" />
            <dt className="text-ink-200">Media reconstruida</dt>
          </div>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-8 rounded-full bg-linear-to-r from-heat-700 via-heat-500 to-heat-300"
            />
            <dt className="text-ink-200">Incertidumbre σ</dt>
          </div>
        </dl>
      </div>

      <div className="relative rounded-lg border border-white/10 bg-ink-950/80 p-1.5">
        <FieldCanvas className="block h-24 w-full rounded md:h-28" />
      </div>
    </section>
  )
}
