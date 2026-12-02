import { useState, type FormEvent } from 'react'
import { useLoad } from '../../hooks/useLoad'
import {
  ApiError, getMealPlanTemplate, getWorkoutTemplate, listMealPlanTemplates, listWorkoutTemplates,
  type MealPlanTemplate, type WorkoutTemplate,
} from '../../lib/api'
import { addDays } from '../../lib/dates'
import { formatDate } from '../../lib/format'
import { assignSchedule, fetchSchedules } from '../../lib/schedulesApi'
import { Alert, Button, Card, CardHeader, EmptyState, Field, FormActions, Input, LoadingState, PlusIcon, Select, Stat } from '../ui'

const LOOKAHEAD_DAYS = 28

type Kind = 'workout' | 'meal_plan'

interface Current {
  date: string
  upcoming: number
  workout: WorkoutTemplate | null
  meal: MealPlanTemplate | null
}

interface Loaded {
  today: string
  current: Current | null
  options: { id: number; name: string }[]
}

async function loadPlan(clientId: number, kind: Kind): Promise<Loaded> {
  // The server decides "today" in the client's time zone; the first window starts there.
  const first = await fetchSchedules(clientId)
  const win = await fetchSchedules(clientId, first.from, addDays(first.from, LOOKAHEAD_DAYS - 1))
  const items = win.items.filter((i) => i.kind === kind && i.template_id != null)
  const options = kind === 'workout'
    ? (await listWorkoutTemplates()).map((t) => ({ id: t.id, name: t.name }))
    : (await listMealPlanTemplates()).map((t) => ({ id: t.id, name: t.name }))
  if (items.length === 0) return { today: win.from, current: null, options }
  const next = items[0]
  const id = next.template_id as number
  const [workout, meal] = kind === 'workout' ? [await getWorkoutTemplate(id), null] : [null, await getMealPlanTemplate(id)]
  return { today: win.from, current: { date: next.date, upcoming: items.length, workout, meal }, options }
}

function WorkoutBody({ plan }: { plan: WorkoutTemplate }) {
  return (
    <div className="space-y-3">
      {plan.notes && <p className="text-sm text-slate-700">{plan.notes}</p>}
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {plan.exercises.map((x, i) => (
          <li key={x.id ?? i} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-3 py-2.5">
            <span className="min-w-0 break-words text-sm font-medium text-slate-950">{x.name}</span>
            <span className="text-sm tabular-nums text-slate-700">
              {x.sets != null ? `${x.sets} × ` : ''}{x.reps}{x.rest_seconds != null ? ` · ${x.rest_seconds}s rest` : ''}
            </span>
            {x.target_notes && <span className="w-full text-xs text-slate-500">{x.target_notes}</span>}
          </li>
        ))}
        {plan.exercises.length === 0 && <li className="px-3 py-2.5 text-sm text-slate-500">No exercises in this template.</li>}
      </ul>
    </div>
  )
}

function MealBody({ plan }: { plan: MealPlanTemplate }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Calories" value={plan.daily_calories ?? '—'} />
        <Stat label="Protein" value={plan.protein_g != null ? `${plan.protein_g} g` : '—'} />
        <Stat label="Carbs" value={plan.carbs_g != null ? `${plan.carbs_g} g` : '—'} />
        <Stat label="Fats" value={plan.fats_g != null ? `${plan.fats_g} g` : '—'} />
      </div>
      {plan.notes && <p className="text-sm text-slate-700">{plan.notes}</p>}
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {plan.meal_slots.map((m, i) => (
          <li key={m.id ?? i} className="px-3 py-2.5">
            <p className="flex items-baseline justify-between gap-3 text-sm font-medium text-slate-950">
              <span className="min-w-0 break-words">{m.title}</span>
              {m.scheduled_time && <span className="shrink-0 tabular-nums text-slate-600">{m.scheduled_time.slice(0, 5)}</span>}
            </p>
            <p className="text-sm text-slate-600">{m.items_summary}</p>
          </li>
        ))}
        {plan.meal_slots.length === 0 && <li className="px-3 py-2.5 text-sm text-slate-500">No meals in this template.</li>}
      </ul>
    </div>
  )
}

interface Props {
  clientId: number
  kind: Kind
}

const COPY = {
  workout: { title: 'Workout plan', noun: 'workout', assign: 'Assign workout plan', update: 'Update workout', none: 'No workout plan assigned', empty: 'workout templates' },
  meal_plan: { title: 'Meal plan', noun: 'meal plan', assign: 'Assign meal plan', update: 'Update meal plan', none: 'No meal plan assigned', empty: 'meal plan templates' },
} as const

/** Shows the plan currently scheduled for a client and lets the trainer assign or swap it. */
export default function ClientPlanTab({ clientId, kind }: Props) {
  const copy = COPY[kind]
  const state = useLoad(() => loadPlan(clientId, kind), [clientId, kind], 'Could not load the plan')
  const [assigning, setAssigning] = useState(false)
  const [templateId, setTemplateId] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const data = state.data

  if (!data) return state.error ? <Alert messages={[state.error]} /> : <LoadingState />

  const open = () => {
    setTemplateId('')
    setStart(data.today)
    setEnd('')
    setErrors([])
    setAssigning(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrors([])
    try {
      await assignSchedule({ client_id: clientId, kind, template_id: Number(templateId), start_date: start, end_date: end || undefined })
      setAssigning(false)
      state.reload()
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setSaving(false)
    }
  }

  const form = (
    <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <Alert messages={errors} />
      {data.options.length === 0 ? (
        <p className="text-sm text-slate-700">You have no {copy.empty} yet. Create one under Workouts or Meals first.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Template" className="sm:col-span-3">
            <Select required value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              <option value="">Choose a {copy.noun}…</option>
              {data.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </Select>
          </Field>
          <Field label="Start date" className="sm:col-span-1"><Input type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="End date" hint="Optional — leave blank for one day" className="sm:col-span-2"><Input type="date" min={start} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
        </div>
      )}
      <FormActions>
        <Button variant="secondary" onClick={() => setAssigning(false)}>Cancel</Button>
        <Button type="submit" loading={saving} disabled={data.options.length === 0}>Assign plan</Button>
      </FormActions>
    </form>
  )

  const cur = data.current
  const plan = cur?.workout ?? cur?.meal ?? null

  return (
    <Card>
      <CardHeader
        title={plan ? plan.name : copy.title}
        description={cur ? `Next on ${formatDate(cur.date)} · ${cur.upcoming} day${cur.upcoming === 1 ? '' : 's'} scheduled in the next ${LOOKAHEAD_DAYS}` : undefined}
        actions={cur && !assigning && <Button size="sm" variant="secondary" onClick={open}>{copy.update}</Button>}
      />
      <div className="space-y-4">
        {cur?.workout && <WorkoutBody plan={cur.workout} />}
        {cur?.meal && <MealBody plan={cur.meal} />}
        {!cur && !assigning && (
          <EmptyState
            title={copy.none}
            description={`Nothing is scheduled in the next ${LOOKAHEAD_DAYS} days. Assign a template to put it on their calendar.`}
            action={<Button icon={<PlusIcon className="h-4 w-4" />} onClick={open}>{copy.assign}</Button>}
          />
        )}
        {cur && !assigning && <p className="text-xs text-slate-500">Assigning a different template replaces it on the dates you choose.</p>}
        {assigning && form}
      </div>
    </Card>
  )
}
