import { cx } from './cx'
import { DumbbellIcon } from './icons'

export default function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
        <DumbbellIcon className="h-4 w-4" />
      </span>
      <span className={cx('text-base font-semibold tracking-tight', inverted ? 'text-white' : 'text-slate-900')}>ProCoach</span>
    </span>
  )
}
