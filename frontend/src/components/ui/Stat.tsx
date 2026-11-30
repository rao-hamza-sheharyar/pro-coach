import type { ReactNode } from 'react'
import { cx } from './cx'
import { panelTones, type PanelTone } from './styles'

interface StatProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  /** Tints the whole panel to flag a high-signal fact. Omit for routine values. */
  tone?: PanelTone
  /** `tile` is a standalone white card; `inline` sits inside other cards. */
  variant?: 'tile' | 'inline'
  className?: string
}

export default function Stat({ label, value, hint, tone = 'neutral', variant = 'inline', className }: StatProps) {
  const t = panelTones[tone]
  const tile = variant === 'tile'
  return (
    <div
      className={cx(
        'min-w-0 rounded-lg border px-3 py-2.5',
        tile && tone === 'neutral' ? 'border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]' : t.box,
        tile && tone !== 'neutral' && 'px-4 py-3',
        className,
      )}
    >
      <p className={cx('truncate text-[11px] font-semibold uppercase tracking-wide', t.label)}>{label}</p>
      <p className={cx('mt-0.5 truncate font-semibold tabular-nums', t.value, tile ? 'text-xl' : 'text-sm')}>{value}</p>
      {hint && <p className={cx('mt-0.5 truncate text-xs font-medium tabular-nums', t.hint)}>{hint}</p>}
    </div>
  )
}
