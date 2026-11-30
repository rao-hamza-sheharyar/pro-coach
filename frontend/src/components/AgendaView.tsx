import { useLoad } from '../hooks/useLoad'
import { formatDay } from '../lib/dates'
import { fetchAgenda, type AgendaDay } from '../lib/schedulesApi'
import { Alert, Badge, CameraIcon, Card, cx, LoadingState, PageHeader } from './ui'

function DayCard({ day, highlight }: { day: AgendaDay; highlight: boolean }) {
  const empty = !day.workout && !day.meal_plan && !day.photo_required
  return (
    <Card className={cx('space-y-4', highlight && 'border-indigo-300 ring-1 ring-indigo-200')}>
      <header className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">{day.label}</h2>
        <span className="text-sm tabular-nums text-slate-500">{formatDay(day.date)}</span>
      </header>
      {day.photo_required && (
        <Badge tone="warning"><CameraIcon className="h-3.5 w-3.5" />{day.photo_label ?? 'Photo day'}</Badge>
      )}
      {day.workout && (
        <section aria-label="Workout">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Workout · {day.workout.name}</h3>
          <ol className="mt-2 divide-y divide-slate-100 text-sm">
            {day.workout.exercises.map((e) => (
              <li key={e.id} className="flex items-baseline justify-between gap-3 py-1.5">
                <span className="min-w-0 break-words text-slate-900">
                  {e.name}
                  {e.target_notes && <span className="block text-xs text-slate-500">{e.target_notes}</span>}
                </span>
                <span className="shrink-0 tabular-nums text-slate-600">
                  {e.sets}×{e.reps}{e.rest_seconds != null && <span className="text-slate-400"> · {e.rest_seconds}s</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {day.meal_plan && (
        <section aria-label="Meals">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Meals · {day.meal_plan.name}</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {day.meal_plan.meal_slots.map((s) => (
              <li key={s.id} className="flex gap-3">
                <span className="w-11 shrink-0 tabular-nums text-slate-500">{s.scheduled_time ?? '--:--'}</span>
                <span className="min-w-0 break-words"><span className="font-medium text-slate-900">{s.title}</span> <span className="text-slate-600">— {s.items_summary}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {empty && <p className="text-sm text-slate-400">Rest day — nothing scheduled.</p>}
    </Card>
  )
}

export default function AgendaView() {
  const { data, loading, error } = useLoad(fetchAgenda, [], 'Could not load your agenda')

  return (
    <>
      <PageHeader
        title="Your agenda"
        description={data ? `The next three days · ${data.time_zone}` : 'The next three days'}
      />
      {error ? (
        <Alert messages={[error]} />
      ) : loading && !data ? (
        <LoadingState label="Loading your agenda…" />
      ) : data ? (
        <div className="grid gap-4 md:grid-cols-3" aria-label="Your next three days">
          {data.agenda.map((day, i) => <DayCard key={day.date} day={day} highlight={i === 0} />)}
        </div>
      ) : null}
    </>
  )
}
