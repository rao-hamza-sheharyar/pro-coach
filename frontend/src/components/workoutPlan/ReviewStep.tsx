import { describeDuration, type Duration } from '../../lib/planDuration'
import { Alert, Badge, Button, Card, CardHeader, FormActions, PencilIcon } from '../ui'
import type { DraftWeek } from './draft'

interface Props {
  name: string
  duration: Duration
  weeks: DraftWeek[]
  done: Set<number>
  errors: string[]
  saving: boolean
  onEditWeek: (index: number) => void
  onEditSetup: () => void
  onSave: () => void
}

export default function ReviewStep({ name, duration, weeks, done, errors, saving, onEditWeek, onEditSetup, onSave }: Props) {
  const single = duration.mode === 'days'
  const ready = weeks.every((_, i) => done.has(i))
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title={name}
          description={describeDuration(duration)}
          actions={<Button size="sm" variant="secondary" icon={<PencilIcon className="h-4 w-4" />} onClick={onEditSetup}>Change setup</Button>}
        />
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          {weeks.map((week, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 p-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-950">{single ? 'Training days' : `Week ${i + 1}`}</p>
                <p className="text-[13px] text-slate-600">
                  {week.map((d) => `${d.title} (${d.dayType === 'rest' ? 'Rest' : `${d.exercises.length}${d.cardio.on ? ' + cardio' : ''}`})`).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={done.has(i) ? 'success' : 'warning'}>{done.has(i) ? 'Ready' : 'Needs exercises'}</Badge>
                <Button size="sm" variant="secondary" onClick={() => onEditWeek(i)}>{single ? 'Edit days' : `Edit Week ${i + 1}`}</Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <Alert messages={errors} />
      <FormActions>
        <Button onClick={onSave} loading={saving} disabled={!ready}>{saving ? 'Saving…' : 'Save and assign plan'}</Button>
      </FormActions>
    </div>
  )
}
