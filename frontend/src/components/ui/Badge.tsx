import type { ReactNode } from 'react'
import { cx } from './cx'

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'info' | 'fuchsia'

const soft: Record<BadgeTone, { pill: string; dot: string }> = {
  neutral: { pill: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-400' },
  success: { pill: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500' },
  warning: { pill: 'bg-amber-50 text-amber-900 ring-amber-300', dot: 'bg-amber-500' },
  danger: { pill: 'bg-red-50 text-red-700 ring-red-200', dot: 'bg-red-500' },
  accent: { pill: 'bg-indigo-50 text-indigo-700 ring-indigo-200', dot: 'bg-indigo-500' },
  info: { pill: 'bg-sky-50 text-sky-800 ring-sky-200', dot: 'bg-sky-500' },
  fuchsia: { pill: 'bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-200', dot: 'bg-fuchsia-500' },
}

// Solid fills for high-signal facts; each pairing is >= 4.5:1.
const solid: Record<BadgeTone, { pill: string; dot: string }> = {
  neutral: { pill: 'bg-slate-700 text-white ring-slate-700', dot: 'bg-white/80' },
  success: { pill: 'bg-emerald-700 text-white ring-emerald-700', dot: 'bg-white/80' },
  warning: { pill: 'bg-amber-400 text-amber-950 ring-amber-500', dot: 'bg-amber-950/70' },
  danger: { pill: 'bg-red-600 text-white ring-red-600', dot: 'bg-white/80' },
  accent: { pill: 'bg-indigo-600 text-white ring-indigo-600', dot: 'bg-white/80' },
  info: { pill: 'bg-sky-700 text-white ring-sky-700', dot: 'bg-white/80' },
  fuchsia: { pill: 'bg-fuchsia-700 text-white ring-fuchsia-700', dot: 'bg-white/80' },
}

interface BadgeProps {
  tone?: BadgeTone
  /** `solid` is for facts that must stand out; default `soft` is for routine status. */
  emphasis?: 'soft' | 'solid'
  dot?: boolean
  className?: string
  children: ReactNode
}

export default function Badge({ tone = 'neutral', emphasis = 'soft', dot = false, className, children }: BadgeProps) {
  const style = (emphasis === 'solid' ? solid : soft)[tone]
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs leading-5 tabular-nums ring-1 ring-inset',
        emphasis === 'solid' ? 'font-semibold' : 'font-medium',
        style.pill, className,
      )}
    >
      {dot && <span className={cx('h-1.5 w-1.5 rounded-full', style.dot)} aria-hidden="true" />}
      {children}
    </span>
  )
}
