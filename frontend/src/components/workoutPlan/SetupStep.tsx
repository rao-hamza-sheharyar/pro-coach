import { LIMITS, MODE_LABEL, normalizeDuration, totalWeeks, type Duration } from '../../lib/planDuration'
import type { DurationMode } from '../../lib/workoutPlanApi'
import { Button, Card, Field, FormActions, Input, Textarea, cx } from '../ui'
import { useState, type FormEvent } from 'react'

interface Props {
  name: string
  notes: string
  duration: Duration
  isEdit: boolean
  onName: (v: string) => void
  onNotes: (v: string) => void
  onDuration: (d: Duration) => void
  onContinue: () => void
  onCancel: () => void
}

const HELP: Record<DurationMode, string> = {
  days: 'Up to 7 days, each with its own exercises.',
  weeks: '1–3 weeks. Build Week 1, then repeat it or design each week.',
  months: 'Longer programmes in blocks of 4 weeks, built week by week.',
}
const UNIT: Record<DurationMode, string> = { days: 'Number of days', weeks: 'Number of weeks', months: 'Number of months' }

export default function SetupStep({ name, notes, duration, isEdit, onName, onNotes, onDuration, onContinue, onCancel }: Props) {
  const [notice, setNotice] = useState<string | null>(null)
  // While typing, the field may be empty; it snaps back to the normalised value on blur.
  const [draft, setDraft] = useState<string | null>(null)
  const { mode, value, daysPerWeek } = duration
  const weeks = totalWeeks(duration)

  const setValue = (raw: string) => {
    setDraft(raw)
    if (raw === '') return
    const n = normalizeDuration(mode, Number(raw))
    setNotice(n.notice)
    onDuration({ ...duration, mode: n.mode, value: n.value, daysPerWeek: n.mode === 'days' ? n.value : duration.mode === 'days' ? 3 : duration.daysPerWeek })
  }
  const setMode = (next: DurationMode) => {
    setNotice(null)
    setDraft(null)
    const n = normalizeDuration(next, value)
    onDuration({ mode: n.mode, value: n.value, daysPerWeek: n.mode === 'days' ? n.value : mode === 'days' ? 3 : daysPerWeek })
  }
  const submit = (e: FormEvent) => { e.preventDefault(); onContinue() }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Card className="space-y-4">
        <Field label="Plan name"><Input required maxLength={120} placeholder="e.g. 8-week hypertrophy block" value={name} onChange={(e) => onName(e.target.value)} /></Field>
        <Field label="Coach notes" hint="Optional — visible to you only"><Textarea rows={2} maxLength={2000} value={notes} onChange={(e) => onNotes(e.target.value)} /></Field>
      </Card>

      <Card className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">How long is this plan?</h2>
          <p className="mt-0.5 text-[13px] text-slate-600">Choose how you want to plan it. You can change this later.</p>
        </div>
        <div role="radiogroup" aria-label="Plan duration" className="grid gap-3 sm:grid-cols-3">
          {(Object.keys(MODE_LABEL) as DurationMode[]).map((m) => {
            const active = m === mode
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(m)}
                className={cx(
                  'min-w-0 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                  active ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
                )}
              >
                <span className={cx('block text-sm font-semibold', active ? 'text-indigo-900' : 'text-slate-900')}>{MODE_LABEL[m]}</span>
                <span className="mt-0.5 block text-[13px] leading-5 text-slate-600">{HELP[m]}</span>
              </button>
            )
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={UNIT[mode]} hint={`Up to ${LIMITS[mode]}`}>
            <Input required type="number" min="1" inputMode="numeric" className="tabular-nums" value={draft ?? value} onChange={(e) => setValue(e.target.value)} onBlur={() => setDraft(null)} />
          </Field>
          {mode !== 'days' && (
            <Field label="Training days per week" hint="Each week uses the same number of days">
              <Input required type="number" min="1" max="7" inputMode="numeric" className="tabular-nums" value={daysPerWeek} onChange={(e) => onDuration({ ...duration, daysPerWeek: Math.min(7, Math.max(1, Number(e.target.value) || 1)) })} />
            </Field>
          )}
        </div>
        {notice && <p role="status" className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm text-indigo-900">{notice}</p>}
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
          {mode === 'days'
            ? `You'll set up ${value} ${value === 1 ? 'day' : 'days'}, each with its own exercises.`
            : `That's ${weeks} ${weeks === 1 ? 'week' : 'weeks'} with ${daysPerWeek} training ${daysPerWeek === 1 ? 'day' : 'days'} each. You'll build Week 1 first.`}
        </p>
      </Card>

      <FormActions>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{isEdit ? 'Continue' : mode === 'days' ? 'Continue to days' : 'Continue to Week 1'}</Button>
      </FormActions>
    </form>
  )
}
