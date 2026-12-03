import { cx } from '../ui'

export interface Step {
  id: string
  label: string
}

interface Props {
  steps: Step[]
  current: string
}

/** Numbered progress for the assignment flow: finished steps are green, the current step is indigo. */
export default function WizardStepper({ steps, current }: Props) {
  const at = steps.findIndex((s) => s.id === current)
  return (
    <ol className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:gap-3 sm:p-3" aria-label="Progress">
      {steps.map((s, i) => {
        const state = i < at ? 'done' : i === at ? 'current' : 'todo'
        return (
          <li key={s.id} className="flex min-w-0 flex-1 items-center gap-2" aria-current={state === 'current' ? 'step' : undefined}>
            <span
              className={cx(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                state === 'done' && 'bg-emerald-600 text-white',
                state === 'current' && 'bg-indigo-600 text-white ring-4 ring-indigo-100',
                state === 'todo' && 'bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200',
              )}
            >
              {state === 'done' ? '✓' : i + 1}
            </span>
            <span className={cx('min-w-0 truncate text-[13px] font-medium', state === 'current' ? 'text-slate-950' : state === 'done' ? 'text-emerald-800' : 'text-slate-500')}>
              {s.label}
            </span>
            {i < steps.length - 1 && <span className={cx('hidden h-px flex-1 sm:block', state === 'done' ? 'bg-emerald-300' : 'bg-slate-200')} aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}
