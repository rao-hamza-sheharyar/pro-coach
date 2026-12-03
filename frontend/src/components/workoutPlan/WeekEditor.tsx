import { useState } from 'react'
import type { Exercise } from '../../lib/exercisesApi'
import type { DayType } from '../../lib/workoutPlanApi'
import ExerciseMedia from '../exercises/ExerciseMedia'
import ExercisePicker from '../clients/ExercisePicker'
import { ArrowDownIcon, ArrowUpIcon, Badge, Button, Checkbox, Field, Input, PlusIcon, Select, XIcon, cx } from '../ui'
import { move, newExercise, type DraftCardio, type DraftDay, type DraftExercise, type DraftWeek } from './draft'

interface Props {
  week: DraftWeek
  onChange: (week: DraftWeek) => void
}

const TYPES: { id: DayType; label: string; hint: string }[] = [
  { id: 'workout', label: 'Workout', hint: 'Strength session' },
  { id: 'rest', label: 'Rest day', hint: 'Recovery' },
]

/** Edits every training day of one week; each day is its own card with a workout or rest mode. */
export default function WeekEditor({ week, onChange }: Props) {
  const [picking, setPicking] = useState<string | null>(null)
  const [added, setAdded] = useState(0)

  const patchDay = (key: string, fn: (d: DraftDay) => DraftDay) => onChange(week.map((d) => (d.key === key ? fn(d) : d)))
  const patchExercise = (dayKey: string, exKey: string, patch: Partial<DraftExercise>) =>
    patchDay(dayKey, (d) => ({ ...d, exercises: d.exercises.map((x) => (x.key === exKey ? { ...x, ...patch } : x)) }))
  const patchCardio = (dayKey: string, patch: Partial<DraftCardio>) => patchDay(dayKey, (d) => ({ ...d, cardio: { ...d.cardio, ...patch } }))
  const addExercise = (exercise: Exercise) => {
    if (!picking) return
    setAdded((n) => n + 1)
    patchDay(picking, (d) => ({ ...d, exercises: [...d.exercises, newExercise(exercise)] }))
  }
  const pickingDay = week.find((d) => d.key === picking)

  return (
    <div className="space-y-5">
      {week.map((day) => {
        const rest = day.dayType === 'rest'
        const open = () => { setAdded(0); setPicking(day.key) }
        return (
          <section
            key={day.key}
            aria-label={day.title}
            className={cx('min-w-0 overflow-hidden rounded-xl border bg-white shadow-sm', rest ? 'border-sky-200' : 'border-indigo-200')}
          >
            <header className={cx('space-y-3 border-b p-3 sm:p-4', rest ? 'border-sky-200 bg-sky-50' : 'border-indigo-200 bg-indigo-50')}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={rest ? 'info' : 'accent'} emphasis="solid">{rest ? 'Rest day' : 'Workout'}</Badge>
                {!rest && <Badge>{day.exercises.length} {day.exercises.length === 1 ? 'exercise' : 'exercises'}</Badge>}
                {day.cardio.on && <Badge tone="success">Cardio</Badge>}
              </div>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <Field label="Day name">
                  <Input required maxLength={80} className="bg-white" value={day.title} onChange={(e) => patchDay(day.key, (d) => ({ ...d, title: e.target.value }))} />
                </Field>
                <div role="radiogroup" aria-label={`${day.title} type`} className="grid grid-cols-2 gap-2">
                  {TYPES.map((t) => {
                    const active = day.dayType === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => patchDay(day.key, (d) => ({ ...d, dayType: t.id }))}
                        className={cx(
                          'h-10 rounded-lg border px-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                          active ? 'border-indigo-600 bg-white ring-1 ring-indigo-600' : 'border-slate-300 bg-white/60 hover:bg-white',
                        )}
                      >
                        <span className={cx('block text-[13px] font-semibold leading-4', active ? 'text-indigo-800' : 'text-slate-800')}>{t.label}</span>
                        <span className="block text-[11px] leading-3 text-slate-600">{t.hint}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </header>

            <div className="space-y-4 p-3 sm:p-4">
              {rest ? (
                <p className="rounded-lg border border-dashed border-sky-300 bg-sky-50/60 px-3 py-4 text-center text-sm text-sky-900">
                  Recovery day. No strength exercises are needed — you can still add light cardio below.
                </p>
              ) : (
                <>
                  {day.exercises.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-6 text-center">
                      <p className="text-sm font-medium text-slate-800">No exercises yet</p>
                      <p className="mt-0.5 text-[13px] text-slate-600">Add exercises from the library to build this session.</p>
                    </div>
                  ) : (
                    <ol className="space-y-3">
                      {day.exercises.map((x, xi) => (
                        <li key={x.key} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold tabular-nums text-white">{xi + 1}</span>
                            <ExerciseMedia exercise={x.exercise} className="w-14 shrink-0 ring-1 ring-slate-200" />
                            <p className="min-w-0 flex-1 break-words text-sm font-semibold leading-5 text-slate-900">{x.exercise.name}</p>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <Button variant="ghost" size="icon" aria-label={`Move ${x.exercise.name} up`} disabled={xi === 0} onClick={() => patchDay(day.key, (d) => ({ ...d, exercises: move(d.exercises, xi, -1) }))}><ArrowUpIcon className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" aria-label={`Move ${x.exercise.name} down`} disabled={xi === day.exercises.length - 1} onClick={() => patchDay(day.key, (d) => ({ ...d, exercises: move(d.exercises, xi, 1) }))}><ArrowDownIcon className="h-4 w-4" /></Button>
                              <Button variant="danger" size="icon" aria-label={`Remove ${x.exercise.name}`} onClick={() => patchDay(day.key, (d) => ({ ...d, exercises: d.exercises.filter((y) => y.key !== x.key) }))}><XIcon className="h-4 w-4" /></Button>
                            </div>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-white p-2.5 ring-1 ring-inset ring-slate-200">
                            <Field label="Sets"><Input required className="tabular-nums" type="number" min="1" max="50" inputMode="numeric" value={x.sets} onChange={(e) => patchExercise(day.key, x.key, { sets: e.target.value })} /></Field>
                            <Field label="Reps"><Input required className="tabular-nums" maxLength={20} placeholder="8-10" value={x.reps} onChange={(e) => patchExercise(day.key, x.key, { reps: e.target.value })} /></Field>
                            <Field label="Rest (sec)"><Input className="tabular-nums" type="number" min="0" max="3600" inputMode="numeric" value={x.rest} onChange={(e) => patchExercise(day.key, x.key, { rest: e.target.value })} /></Field>
                            <Field label="Notes" hint="Optional — tempo, cues or targets" className="col-span-3"><Input maxLength={500} value={x.notes} onChange={(e) => patchExercise(day.key, x.key, { notes: e.target.value })} /></Field>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                  <Button variant={day.exercises.length === 0 ? 'primary' : 'secondary'} className="w-full" icon={<PlusIcon className="h-4 w-4" />} onClick={open}>Add exercise</Button>
                </>
              )}

              <div className={cx('space-y-3 rounded-xl border p-3', day.cardio.on ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-slate-50')}>
                <Checkbox label="Add cardio" checked={day.cardio.on} onChange={(e) => patchCardio(day.key, { on: e.target.checked })} />
                {day.cardio.on && (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Cardio type">
                      <Select value={day.cardio.type} onChange={() => patchCardio(day.key, { type: 'treadmill' })}>
                        <option value="treadmill">Treadmill</option>
                      </Select>
                    </Field>
                    <Field label="Duration (min)"><Input required className="tabular-nums" type="number" min="1" max="300" inputMode="numeric" value={day.cardio.minutes} onChange={(e) => patchCardio(day.key, { minutes: e.target.value })} /></Field>
                    <Field label="Cardio notes" hint="Optional — speed, incline"><Input maxLength={500} value={day.cardio.notes} onChange={(e) => patchCardio(day.key, { notes: e.target.value })} /></Field>
                  </div>
                )}
              </div>
            </div>
          </section>
        )
      })}
      {pickingDay && (
        <ExercisePicker
          dayTitle={pickingDay.title}
          added={added}
          inDay={pickingDay.exercises.reduce<Record<number, number>>((acc, x) => ({ ...acc, [x.exercise.id]: (acc[x.exercise.id] ?? 0) + 1 }), {})}
          dayTotal={pickingDay.exercises.length}
          onAdd={addExercise}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}
