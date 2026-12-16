import type { ReactNode } from 'react'
import type { WarningLevel } from '../services/warnings'

const STYLE: Record<WarningLevel, string> = {
  info: 'border-signal bg-signal/8 [&>span:first-child]:text-signal',
  warn: 'border-heat-400 bg-heat-400/10 [&>span:first-child]:text-heat-400',
  danger: 'border-heat-600 bg-heat-600/12 [&>span:first-child]:text-heat-600',
}
const ICON: Record<WarningLevel, string> = { info: 'ℹ', warn: '⚠', danger: '⛔' }
const LABEL: Record<WarningLevel, string> = { info: 'Información', warn: 'Precaución', danger: 'Riesgo alto' }

export default function Alert({ level, children }: { level: WarningLevel; children: ReactNode }) {
  return (
    <div className={`flex gap-3 rounded-md border-l-[3px] px-3.5 py-2.5 text-sm text-ink-100 ${STYLE[level]}`}>
      <span aria-label={LABEL[level]}>{ICON[level]}</span>
      <span>{children}</span>
    </div>
  )
}
