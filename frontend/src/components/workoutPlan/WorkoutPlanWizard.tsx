import { useState, type ReactNode } from 'react'
import { ApiError } from '../../lib/api'
import { totalWeeks, type Duration } from '../../lib/planDuration'
import { saveWorkoutPlan, type WorkoutPlan } from '../../lib/workoutPlanApi'
import { Alert, Badge, Button, FormActions } from '../ui'
import WizardStepper from './WizardStepper'
import { blankWeek, cloneWeek, fromPlan, isWeekComplete, resizeWeeks, toInput, type DraftWeek } from './draft'
import DecisionStep from './DecisionStep'
import ReviewStep from './ReviewStep'
import SetupStep from './SetupStep'
import WeekEditor from './WeekEditor'

type Phase = 'setup' | 'week' | 'decide' | 'review'

interface Props {
  clientId: number
  plan: WorkoutPlan | null
  onCancel: () => void
  onSaved: () => void
}

const DEFAULT_DURATION: Duration = { mode: 'weeks', value: 1, daysPerWeek: 3 }

export default function WorkoutPlanWizard({ clientId, plan, onCancel, onSaved }: Props) {
  const initial = plan ? fromPlan(plan) : null
  const [phase, setPhase] = useState<Phase>(plan ? 'review' : 'setup')
  const [name, setName] = useState(plan?.name ?? '')
  const [notes, setNotes] = useState(plan?.notes ?? '')
  const [duration, setDuration] = useState<Duration>(initial?.duration ?? DEFAULT_DURATION)
  const [weeks, setWeeks] = useState<DraftWeek[]>(initial?.weeks ?? [])
  const [done, setDone] = useState<Set<number>>(new Set(initial ? initial.weeks.map((_, i) => i) : []))
  const [weekIdx, setWeekIdx] = useState(0)
  const [backToReview, setBackToReview] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const total = totalWeeks(duration)
  const single = duration.mode === 'days'
  const markDone = (...idx: number[]) => setDone((s) => new Set([...s, ...idx]))
  const setWeek = (i: number, week: DraftWeek) => setWeeks((l) => l.map((w, idx) => (idx === i ? week : w)))

  const confirmSetup = () => {
    const previousDays = weeks[0]?.length
    const next = resizeWeeks(weeks, duration)
    setWeeks(next)
    // Weeks stay "ready" only when the number of days per week did not change.
    setDone((s) => new Set([...s].filter((i) => i < next.length && previousDays === duration.daysPerWeek)))
    setErrors([])
    setWeekIdx(0)
    setBackToReview(false)
    setPhase('week')
  }

  const finishWeek = () => {
    if (!isWeekComplete(weeks[weekIdx])) {
      setErrors([`Add exercises or cardio to every workout day${single ? '' : ` in Week ${weekIdx + 1}`}, or mark it as a rest day.`])
      return
    }
    setErrors([])
    markDone(weekIdx)
    setPhase(backToReview || weekIdx === total - 1 ? 'review' : 'decide')
  }

  const repeatNext = () => {
    setWeek(weekIdx + 1, cloneWeek(weeks[weekIdx]))
    markDone(weekIdx + 1)
    if (weekIdx + 1 === total - 1) setPhase('review')
    else setWeekIdx(weekIdx + 1)
  }

  const repeatAll = () => {
    setWeeks((l) => l.map((w, i) => (i > weekIdx ? cloneWeek(l[weekIdx]) : w)))
    markDone(...weeks.map((_, i) => i))
    setPhase('review')
  }

  const manual = () => {
    setWeekIdx(weekIdx + 1)
    setPhase('week')
  }

  const editWeek = (i: number) => {
    setWeekIdx(i)
    setBackToReview(true)
    setErrors([])
    setPhase('week')
  }

  const save = async () => {
    setSaving(true)
    setErrors([])
    try {
      await saveWorkoutPlan(clientId, toInput(name, notes, duration, weeks))
      onSaved()
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setSaving(false)
    }
  }

  const stepper = (
    <WizardStepper
      current={phase === 'setup' ? 'setup' : phase === 'review' ? 'review' : 'build'}
      steps={[{ id: 'setup', label: 'Plan setup' }, { id: 'build', label: single ? 'Build days' : 'Build weeks' }, { id: 'review', label: 'Review' }]}
    />
  )
  const frame = (children: ReactNode) => <div className="space-y-4">{stepper}{children}</div>

  if (phase === 'setup') {
    return frame(
      <SetupStep
        name={name} notes={notes} duration={duration} isEdit={plan !== null}
        onName={setName} onNotes={setNotes} onDuration={setDuration} onContinue={confirmSetup} onCancel={onCancel}
      />
    )
  }

  if (phase === 'review') {
    return frame(
      <ReviewStep
        name={name} duration={duration} weeks={weeks} done={done} errors={errors} saving={saving}
        onEditWeek={editWeek} onEditSetup={() => setPhase('setup')} onSave={save}
      />
    )
  }

  const label = single ? 'Your training days' : `Week ${weekIdx + 1} of ${total}`
  const chips = !single && (
    <ul className="flex flex-wrap gap-1.5" aria-label="Weeks">
      {weeks.map((_, i) => (
        <li key={i}>
          <Badge tone={i === weekIdx ? 'accent' : done.has(i) ? 'success' : 'neutral'} emphasis={i === weekIdx ? 'solid' : 'soft'}>
            Week {i + 1}{done.has(i) && i !== weekIdx ? ' ✓' : ''}
          </Badge>
        </li>
      ))}
    </ul>
  )

  if (phase === 'decide') {
    return frame(
      <>
        {chips}
        <DecisionStep week={weekIdx + 1} total={total} onRepeatNext={repeatNext} onRepeatAll={repeatAll} onManual={manual} />
      </>,
    )
  }

  return frame(
    <>
      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
        <h2 className="text-base font-semibold text-slate-950">{label}</h2>
        <p className="text-[13px] text-slate-600">Set each day to a workout or rest day, add exercises, then continue.</p>
        {chips}
      </div>
      <WeekEditor week={weeks[weekIdx] ?? blankWeek(duration.daysPerWeek)} onChange={(w) => { setErrors([]); setWeek(weekIdx, w) }} />
      <Alert messages={errors} />
      <FormActions>
        <Button variant="secondary" onClick={() => (backToReview ? setPhase('review') : weekIdx === 0 ? setPhase('setup') : (setWeekIdx(weekIdx - 1), setPhase('week')))}>
          {backToReview ? 'Back to summary' : weekIdx === 0 ? 'Back to setup' : `Back to Week ${weekIdx}`}
        </Button>
        <Button onClick={finishWeek}>{backToReview ? 'Save changes to summary' : weekIdx === total - 1 || single ? 'Review plan' : `Finish Week ${weekIdx + 1}`}</Button>
      </FormActions>
    </>,
  )
}
