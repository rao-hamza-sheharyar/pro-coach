import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError, getIntakeInfo, submitIntake, type IntakeInfo, type IntakeInput } from '../lib/api'
import { Alert, Brand, Button, Card, CardHeader, Checkbox, Field, Input, LoadingState, Select, Textarea } from '../components/ui'

type FormState = Record<keyof IntakeInput, string>

const blank: FormState = {
  wake_time: '', sleep_time: '', breakfast_time: '', lunch_time: '', dinner_time: '', work_schedule: '',
  preferred_workout_time: '', training_days_per_week: '', age: '', sex: '', height_cm: '', weight_kg: '',
  body_fat_percent: '', primary_goal: '', injuries_notes: '', dietary_notes: '', past_history_summary: '',
  contest_name: '', show_date: '',
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-100 px-4 pt-8 sm:py-12">
      <div className="mx-auto w-full max-w-xl space-y-6 pb-0 sm:pb-0">
        <Brand />
        {children}
      </div>
    </div>
  )
}

export default function Intake() {
  const { token = '' } = useParams()
  const [info, setInfo] = useState<IntakeInfo | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [form, setForm] = useState<FormState>(blank)
  const [undecided, setUndecided] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    getIntakeInfo(token)
      .then((i) => {
        setInfo(i)
        setForm((f) => ({ ...f, contest_name: i.contest_name ?? '', show_date: i.show_date ?? '' }))
      })
      .catch(() => setNotFound(true))
  }, [token])

  const set = (k: keyof FormState) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrors([])
    try {
      const body: IntakeInput = { ...form }
      if (undecided) { body.contest_name = ''; body.show_date = '' }
      await submitIntake(token, body)
      setDone(true)
      window.scrollTo({ top: 0 })
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error — please try again'])
    } finally {
      setLoading(false)
    }
  }

  if (notFound) {
    return <Shell><Card><h1 className="text-lg font-semibold text-slate-900">Link not found</h1><p className="mt-1 text-sm text-slate-600">This intake link isn’t valid. Please ask your coach for a new one.</p></Card></Shell>
  }
  if (!info) return <Shell><LoadingState /></Shell>
  if (done) {
    return (
      <Shell>
        <Card className="space-y-2 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Thank you, {info.client_name.split(' ')[0]}!</h1>
          <p className="text-sm text-slate-600">Your details have been sent to {info.trainer_name}. You can close this page.</p>
        </Card>
      </Shell>
    )
  }

  const num = { type: 'number', inputMode: 'decimal' as const, className: 'tabular-nums' }
  return (
    <Shell>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Client intake</h1>
        <p className="mt-1 text-sm text-slate-700">Hi {info.client_name.split(' ')[0]} — {info.trainer_name} needs a few details to build your plan.</p>
      </div>
      {info.completed && <Alert tone="info">You’ve already submitted this form. Submitting again will replace your answers.</Alert>}
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert messages={errors} />

        <Card>
          <CardHeader title="About you" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Age"><Input required {...num} min="14" max="100" inputMode="numeric" value={form.age} onChange={set('age')} /></Field>
            <Field label="Sex">
              <Select required value={form.sex} onChange={set('sex')}>
                <option value="">Select…</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
              </Select>
            </Field>
            <Field label="Height (cm)"><Input required {...num} step="0.1" min="50" max="260" value={form.height_cm} onChange={set('height_cm')} /></Field>
            <Field label="Weight (kg)"><Input required {...num} step="0.1" min="20" max="400" value={form.weight_kg} onChange={set('weight_kg')} /></Field>
            <Field label="Body fat %" hint="Optional"><Input {...num} step="0.1" min="1" max="75" value={form.body_fat_percent} onChange={set('body_fat_percent')} /></Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="Goals & training" />
          <div className="space-y-4">
            <Field label="Primary goal"><Input required maxLength={255} value={form.primary_goal} onChange={set('primary_goal')} placeholder="e.g. Lose fat and build muscle" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Training days per week">
                <Select required value={form.training_days_per_week} onChange={set('training_days_per_week')}>
                  <option value="">Select…</option>
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </Field>
              <Field label="Preferred workout time" hint="Optional"><Input maxLength={60} value={form.preferred_workout_time} onChange={set('preferred_workout_time')} placeholder="e.g. Early morning" /></Field>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Daily routine" description="Typical times, so we can schedule around your day." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Wake up"><Input type="time" value={form.wake_time} onChange={set('wake_time')} /></Field>
            <Field label="Bed time"><Input type="time" value={form.sleep_time} onChange={set('sleep_time')} /></Field>
            <Field label="Breakfast"><Input type="time" value={form.breakfast_time} onChange={set('breakfast_time')} /></Field>
            <Field label="Lunch"><Input type="time" value={form.lunch_time} onChange={set('lunch_time')} /></Field>
            <Field label="Dinner"><Input type="time" value={form.dinner_time} onChange={set('dinner_time')} /></Field>
          </div>
          <Field label="Work schedule" hint="Shifts, hours, how active your job is" className="mt-4">
            <Textarea rows={3} maxLength={5000} value={form.work_schedule} onChange={set('work_schedule')} />
          </Field>
        </Card>

        <Card>
          <CardHeader title="Health & background" />
          <div className="space-y-4">
            <Field label="Injuries or limitations" hint="Optional"><Textarea rows={3} maxLength={5000} value={form.injuries_notes} onChange={set('injuries_notes')} /></Field>
            <Field label="Dietary notes" hint="Allergies, preferences, foods you avoid"><Textarea rows={3} maxLength={5000} value={form.dietary_notes} onChange={set('dietary_notes')} /></Field>
            <Field label="Training & diet history" hint="A short summary in English of what you’ve done before">
              <Textarea rows={4} maxLength={5000} value={form.past_history_summary} onChange={set('past_history_summary')} />
            </Field>
          </div>
        </Card>

        {info.client_track === 'contest_prep' && (
          <Card tone="highlight">
            <CardHeader title="Contest details" description="Tell us about your upcoming show, if you know." />
            <div className="space-y-4">
              <Checkbox label="Not decided yet" checked={undecided} onChange={(e) => setUndecided(e.target.checked)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contest name"><Input disabled={undecided} maxLength={120} value={form.contest_name} onChange={set('contest_name')} /></Field>
                <Field label="Show date"><Input type="date" disabled={undecided} value={form.show_date} onChange={set('show_date')} /></Field>
              </div>
            </div>
          </Card>
        )}

        <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <Button type="submit" loading={loading} className="w-full">{loading ? 'Sending…' : 'Submit'}</Button>
        </div>
      </form>
    </Shell>
  )
}
