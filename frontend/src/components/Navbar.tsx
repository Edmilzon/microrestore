import type { View } from '../services/types'
import { focusRing } from './ui'

const LINKS: Array<{ id: View; label: string }> = [
  { id: 'viewer', label: 'Reconstrucción' },
  { id: 'benchmark', label: 'Benchmark' },
  { id: 'gallery', label: 'Galería' },
]

interface Props {
  view: View
  onView: (view: View) => void
  apiUrl: string
}

// Marca: una cuadrícula de 3×3 píxeles a la que le falta uno (frío) y otro es incierto (cálido).
function Mark() {
  return (
    <svg viewBox="0 0 24 24" className="size-8" aria-hidden="true">
      {[0, 1, 2].flatMap((r) =>
        [0, 1, 2].map((c) => {
          const missing = r === 1 && c === 1
          const hot = r === 1 && c === 2
          return (
            <rect
              key={`${r}${c}`}
              x={1 + c * 7.5}
              y={1 + r * 7.5}
              width="6"
              height="6"
              rx="1.2"
              className={missing ? 'fill-none stroke-signal/70 [stroke-dasharray:2_1.6]' : hot ? 'fill-heat-500' : 'fill-signal'}
              style={missing ? undefined : { opacity: 0.35 + ((r * 3 + c) % 4) * 0.2 }}
            />
          )
        }),
      )}
    </svg>
  )
}

export default function Navbar({ view, onView, apiUrl }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-700/80 bg-ink-950/75 backdrop-blur-md">
      <nav className="mx-auto flex max-w-350 flex-wrap items-center gap-x-8 gap-y-2 px-5 py-2.5" aria-label="Principal">
        <div className="flex items-center gap-3">
          <Mark />
          <div className="leading-tight">
            <p className="font-display text-xl font-bold tracking-wide text-ink-50">MicroRestore</p>
            <p className="hidden text-xs text-ink-300 md:block">Reconstrucción con incertidumbre por píxel</p>
          </div>
        </div>

        <ul className="flex max-w-full flex-wrap gap-1 rounded-lg border border-ink-700 bg-ink-900/80 p-1">
          {LINKS.map(({ id, label }) => {
            const active = view === id
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onView(id)}
                  className={`cursor-pointer rounded-md px-2 py-1.5 font-display text-xs sm:px-4 sm:text-sm font-semibold tracking-wide transition-colors ${focusRing} ${
                    active
                      ? 'bg-signal/15 text-signal ring-1 ring-signal/50 ring-inset'
                      : 'text-ink-300 hover:text-ink-100'
                  }`}
                >
                  {label}
                </button>
              </li>
            )
          })}
        </ul>

        <span className="ml-auto flex max-w-full items-center gap-2 rounded-full border border-ink-700 bg-ink-900/80 px-3 py-1 font-mono text-xs text-ink-300">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" />
          <span className="min-w-0 wrap-anywhere">{apiUrl}</span>
        </span>
      </nav>
    </header>
  )
}
