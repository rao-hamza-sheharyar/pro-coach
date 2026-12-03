import type { Exercise } from '../../lib/exercisesApi'
import { totalWeeks, type Duration } from '../../lib/planDuration'
import type { CardioType, DayType, WorkoutPlan, WorkoutPlanInput } from '../../lib/workoutPlanApi'

export interface DraftExercise { key: string; exercise: Exercise; sets: string; reps: string; rest: string; notes: string }
export interface DraftCardio { on: boolean; type: CardioType; minutes: string; notes: string }
export interface DraftDay { key: string; title: string; dayType: DayType; cardio: DraftCardio; exercises: DraftExercise[] }

export const blankCardio = (): DraftCardio => ({ on: false, type: 'treadmill', minutes: '20', notes: '' })
export const blankDay = (n: number): DraftDay => ({ key: nextKey(), title: `Day ${n}`, dayType: 'workout', cardio: blankCardio(), exercises: [] })
export type DraftWeek = DraftDay[]

let counter = 0
export const nextKey = () => `k${++counter}`

export const newExercise = (exercise: Exercise): DraftExercise => ({ key: nextKey(), exercise, sets: '3', reps: '10', rest: '60', notes: '' })

export const blankWeek = (daysPerWeek: number): DraftWeek =>
  Array.from({ length: daysPerWeek }, (_, i) => blankDay(i + 1))

/** Deep copy with fresh keys so a repeated week can be edited independently. */
export const cloneWeek = (week: DraftWeek): DraftWeek =>
  week.map((d) => ({ ...d, key: nextKey(), cardio: { ...d.cardio }, exercises: d.exercises.map((x) => ({ ...x, key: nextKey() })) }))

/** Adjusts the number of weeks and days per week, keeping everything already designed. */
export function resizeWeeks(weeks: DraftWeek[], d: Duration): DraftWeek[] {
  return Array.from({ length: totalWeeks(d) }, (_, w) => {
    const existing = weeks[w] ?? []
    return Array.from({ length: d.daysPerWeek }, (_, i) => existing[i] ?? blankDay(i + 1))
  })
}

/** A rest day is always complete; a workout day needs exercises or cardio. */
export const isDayComplete = (d: DraftDay) => d.dayType === 'rest' || d.exercises.length > 0 || d.cardio.on
export const isWeekComplete = (week: DraftWeek) => week.length > 0 && week.every(isDayComplete)

export function fromPlan(plan: WorkoutPlan): { duration: Duration; weeks: DraftWeek[] } {
  const duration: Duration = { mode: plan.duration_mode, value: plan.duration_value, daysPerWeek: plan.days_per_week }
  const weeks = Array.from({ length: plan.total_weeks }, (_, w) =>
    plan.days.filter((d) => d.week_number === w + 1).map((d) => ({
      key: nextKey(),
      title: d.title,
      dayType: d.day_type,
      cardio: d.cardio
        ? { on: true, type: d.cardio.type, minutes: String(d.cardio.minutes), notes: d.cardio.notes ?? '' }
        : blankCardio(),
      exercises: d.exercises.map((x) => ({
        key: nextKey(), exercise: x.exercise, sets: String(x.sets), reps: x.reps, rest: x.rest_seconds == null ? '' : String(x.rest_seconds), notes: x.notes ?? '',
      })),
    })),
  )
  return { duration, weeks: resizeWeeks(weeks, duration) }
}

export const toInput = (name: string, notes: string, duration: Duration, weeks: DraftWeek[]): WorkoutPlanInput => ({
  name,
  notes: notes || null,
  duration_mode: duration.mode,
  duration_value: duration.value,
  days_per_week: duration.daysPerWeek,
  days: weeks.flatMap((week, w) =>
    week.map((d) => ({
      title: d.title,
      week_number: w + 1,
      day_type: d.dayType,
      cardio_type: d.cardio.on ? d.cardio.type : null,
      cardio_minutes: d.cardio.on ? Number(d.cardio.minutes) : null,
      cardio_notes: d.cardio.on ? d.cardio.notes || null : null,
      exercises: (d.dayType === 'rest' ? [] : d.exercises).map((x) => ({
        exercise_id: x.exercise.id, sets: Number(x.sets), reps: x.reps, rest_seconds: x.rest === '' ? null : Number(x.rest), notes: x.notes || null,
      })),
    })),
  ),
})

export function move<T>(list: T[], i: number, d: -1 | 1): T[] {
  const j = i + d
  if (j < 0 || j >= list.length) return list
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]]
  return next
}
