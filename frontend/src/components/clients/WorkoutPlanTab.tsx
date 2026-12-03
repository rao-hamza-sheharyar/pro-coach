import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLoad } from '../../hooks/useLoad'
import { describeDuration } from '../../lib/planDuration'
import { humanize } from '../../lib/exercisesApi'
import { getWorkoutPlan, type WorkoutPlan } from '../../lib/workoutPlanApi'
import { formatDate } from '../../lib/format'
import ExerciseMedia from '../exercises/ExerciseMedia'
import { Alert, Badge, Button, Card, CardHeader, DumbbellIcon, EmptyState, LoadingState, PencilIcon, PlusIcon, Tabs } from '../ui'

function PlanView({ plan }: { plan: WorkoutPlan }) {
  const multi = plan.total_weeks > 1
  const [week, setWeek] = useState(1)
  const days = plan.days.filter((d) => d.week_number === (multi ? week : 1))
  const tabs = Array.from({ length: plan.total_weeks }, (_, i) => ({ id: String(i + 1), label: `Week ${i + 1}` }))

  return (
    <div className="space-y-4">
      {plan.notes && <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{plan.notes}</p>}
      {multi && <Tabs label="Plan weeks" tabs={tabs} value={String(week)} onChange={(v) => setWeek(Number(v))} />}
      {days.map((d) => (
        <section key={d.id} className="min-w-0 space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
            <span className="min-w-0 break-words">{d.title}</span>
            {d.day_type === 'rest' ? <Badge tone="info">Rest day</Badge> : <Badge>{d.exercises.length} {d.exercises.length === 1 ? 'exercise' : 'exercises'}</Badge>}
          </h3>
          {d.cardio && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900 ring-1 ring-inset ring-emerald-200">
              <span className="font-semibold capitalize">{d.cardio.type}</span> · {d.cardio.minutes} min{d.cardio.notes ? ` · ${d.cardio.notes}` : ''}
            </p>
          )}
          {d.exercises.length > 0 && <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {d.exercises.map((x) => (
              <li key={x.id} className="flex min-w-0 items-center gap-3 p-2.5">
                <ExerciseMedia exercise={x.exercise} className="w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-medium text-slate-950">{x.exercise.name}</p>
                  <p className="text-sm tabular-nums text-slate-700">
                    {x.sets} × {x.reps}{x.rest_seconds != null ? ` · ${x.rest_seconds}s rest` : ''}
                  </p>
                  {x.exercise.sub_part && <p className="text-xs text-slate-500">{humanize(x.exercise.sub_part)}</p>}
                  {x.notes && <p className="break-words text-xs text-slate-600">{x.notes}</p>}
                </div>
              </li>
            ))}
          </ul>}
        </section>
      ))}
    </div>
  )
}

/** Shows a client's active workout plan; building and editing happens on the dedicated assignment page. */
export default function WorkoutPlanTab({ clientId }: { clientId: number }) {
  const navigate = useNavigate()
  const state = useLoad(() => getWorkoutPlan(clientId), [clientId], 'Could not load the workout plan')
  const plan = state.data
  const open = () => navigate(`/trainer/clients/${clientId}/workout-plan`)

  if (state.loading && plan === null) return <LoadingState />
  if (state.error && plan === null) return <Alert messages={[state.error]} />

  if (!plan) {
    return (
      <Card>
        <EmptyState
          icon={<DumbbellIcon />}
          title="No workout plan assigned"
          description="Build a plan from the exercise library and assign it to this client."
          action={<Button icon={<PlusIcon className="h-4 w-4" />} onClick={open}>Assign workout plan</Button>}
        />
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader
        title={plan.name}
        description={`${describeDuration({ mode: plan.duration_mode, value: plan.duration_value, daysPerWeek: plan.days_per_week })} · Updated ${formatDate(plan.updated_at.slice(0, 10))}`}
        actions={<Button size="sm" variant="secondary" icon={<PencilIcon className="h-4 w-4" />} onClick={open}>Edit plan</Button>}
      />
      <PlanView plan={plan} />
    </Card>
  )
}
