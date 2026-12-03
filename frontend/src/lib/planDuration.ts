import type { DurationMode } from './workoutPlanApi'

export const LIMITS: Record<DurationMode, number> = { days: 7, weeks: 3, months: 6 }
export const WEEKS_PER_MONTH = 4

export const MODE_LABEL: Record<DurationMode, string> = { days: 'Days', weeks: 'Weeks', months: 'Months' }

export interface Duration {
  mode: DurationMode
  value: number
  daysPerWeek: number
}

export const totalWeeks = (d: Duration): number =>
  d.mode === 'weeks' ? d.value : d.mode === 'months' ? d.value * WEEKS_PER_MONTH : 1

const clamp = (n: number, max: number) => Math.min(Math.max(Math.trunc(n) || 1, 1), max)

export interface Normalized {
  mode: DurationMode
  value: number
  /** Explains an automatic switch to a longer mode. */
  notice: string | null
}

/** Keeps a (mode, value) pair inside the limits, moving to the next mode when a limit is exceeded. */
export function normalizeDuration(mode: DurationMode, raw: number): Normalized {
  const n = Math.trunc(raw) || 1
  if (mode === 'days' && n > LIMITS.days) {
    const weeks = Math.ceil(n / 7)
    return weeks > LIMITS.weeks
      ? normalizeDuration('months', Math.ceil(weeks / WEEKS_PER_MONTH))
      : { mode: 'weeks', value: weeks, notice: 'Plans longer than 7 days are built week by week, so we switched you to Weeks.' }
  }
  if (mode === 'weeks' && n > LIMITS.weeks) {
    return { mode: 'months', value: clamp(Math.ceil(n / WEEKS_PER_MONTH), LIMITS.months), notice: 'Plans longer than 3 weeks are planned in months, so we switched you to Months.' }
  }
  return { mode, value: clamp(n, LIMITS[mode]), notice: null }
}

export const describeDuration = (d: Duration): string => {
  const unit = d.mode === 'days' ? (d.value === 1 ? 'day' : 'days') : d.mode === 'weeks' ? (d.value === 1 ? 'week' : 'weeks') : d.value === 1 ? 'month' : 'months'
  const base = `${d.value} ${unit}`
  return d.mode === 'days' ? base : `${base} · ${d.daysPerWeek} training ${d.daysPerWeek === 1 ? 'day' : 'days'} per week`
}
