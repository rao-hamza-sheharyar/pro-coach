import { cx } from './cx'

const scroller = 'flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

interface TabOption<T extends string> {
  id: T
  label: string
}

interface TabsProps<T extends string> {
  label: string
  tabs: TabOption<T>[]
  value: T
  onChange: (id: T) => void
}

/** Underline tabs for switching sections inside a view or popup. Scrolls horizontally when cramped. */
export function Tabs<T extends string>({ label, tabs, value, onChange }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={cx(scroller, 'gap-5 border-b border-slate-200')}>
      {tabs.map((t) => {
        const active = t.id === value
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={cx(
              '-mb-px shrink-0 whitespace-nowrap border-b-2 px-0.5 pb-2.5 pt-1 text-sm font-medium transition-colors',
              'focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
              active ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800',
            )}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

interface PillOption<T extends string> {
  id: T
  label: string
  count?: number
}

interface PillsProps<T extends string> {
  label: string
  options: PillOption<T>[]
  value: T
  onChange: (id: T) => void
  /** `segmented` renders one joined control; `pills` renders separate chips. */
  variant?: 'pills' | 'segmented'
}

/** Filter bar. Scrolls horizontally on phones. `segmented` is one joined control, `pills` are separate chips. */
export function Pills<T extends string>({ label, options, value, onChange, variant = 'pills' }: PillsProps<T>) {
  const segmented = variant === 'segmented'
  return (
    <div
      role="group"
      aria-label={label}
      className={cx(
        scroller,
        segmented
          ? 'w-full gap-1 rounded-xl bg-slate-200/70 p-1 ring-1 ring-inset ring-slate-300/50 sm:w-fit'
          : '-mx-4 gap-2 px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0',
      )}
    >
      {options.map((o) => {
        const active = o.id === value
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.id)}
            className={cx(
              'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-medium transition duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
              segmented
                ? cx('h-8 rounded-lg px-3', active ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5' : 'text-slate-700 hover:text-slate-950')
                : cx(
                    'h-8 rounded-full px-3 ring-1 ring-inset focus-visible:ring-offset-1 active:scale-[0.98]',
                    active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300',
                  ),
            )}
          >
            {o.label}
            {o.count != null && (
              <span
                className={cx(
                  'min-w-[1.25rem] rounded-full px-1.5 text-center text-xs tabular-nums',
                  segmented ? (active ? 'bg-indigo-600 text-white' : 'bg-white/70 text-slate-700') : active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600',
                )}
              >
                {o.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
