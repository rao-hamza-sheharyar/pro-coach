import { useState } from 'react'
import { formatDay } from '../../lib/dates'
import type { ScheduleItem, ScheduleKind } from '../../lib/schedulesApi'
import { Button, CameraIcon, cx, XIcon } from '../ui'
import { PICK_MIME, kindStyles, parsePick, type Pick } from './types'

interface Props {
  date: string
  items: ScheduleItem[]
  selected: Pick | null
  disabled: boolean
  onAssign: (pick: Pick, date: string) => void
  onUnassign: (kind: ScheduleKind, date: string) => void
}

export default function DayCell({ date, items, selected, disabled, onAssign, onUnassign }: Props) {
  const [over, setOver] = useState(false)
  const byKind = (kind: ScheduleKind) => items.find((i) => i.kind === kind)
  const hasPhoto = byKind('photo') !== undefined

  const togglePhoto = () =>
    hasPhoto ? onUnassign('photo', date) : onAssign({ kind: 'photo', name: 'Photo check-in' }, date)

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(PICK_MIME)) {
          e.preventDefault()
          setOver(true)
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const pick = parsePick(e.dataTransfer.getData(PICK_MIME))
        if (pick && !disabled) onAssign(pick, date)
      }}
      className={cx(
        'flex min-h-36 min-w-0 flex-col gap-2 rounded-xl border p-3 transition-colors',
        over ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 bg-white',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium tabular-nums text-slate-900">{formatDay(date)}</span>
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          onClick={togglePhoto}
          aria-pressed={hasPhoto}
          aria-label={`Photo check-in on ${formatDay(date)}`}
          title="Toggle photo check-in"
          className={cx(hasPhoto && `${kindStyles.photo.chip} ring-1 ring-inset hover:bg-amber-100`)}
        >
          <CameraIcon className="h-4 w-4" />
        </Button>
      </div>

      {(['workout', 'meal_plan'] as const).map((kind) => {
        const item = byKind(kind)
        return item ? (
          <div key={kind} className={cx('flex items-start justify-between gap-1 rounded-lg px-2 py-1.5 text-xs font-medium ring-1 ring-inset', kindStyles[kind].chip)}>
            <span className="min-w-0 break-words">{item.template_name}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onUnassign(kind, date)}
              aria-label={`Remove ${kindStyles[kind].label} on ${formatDay(date)}`}
              className="shrink-0 rounded p-0.5 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null
      })}

      <button
        type="button"
        disabled={disabled || !selected}
        onClick={() => selected && onAssign(selected, date)}
        className="mt-auto truncate rounded-lg border border-dashed border-slate-300 px-2 py-1.5 text-xs text-slate-500 enabled:hover:border-indigo-400 enabled:hover:text-indigo-700 disabled:opacity-50"
      >
        {selected ? `+ ${selected.name}` : 'Pick a template'}
      </button>
    </div>
  )
}
