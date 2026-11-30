import type { BadgeTone } from '../ui'
import type { ScheduleKind } from '../../lib/schedulesApi'

/** What the trainer has picked up from the palette (click-to-select or drag). */
export interface Pick {
  kind: ScheduleKind
  templateId?: number
  name: string
}

export const PICK_MIME = 'application/x-schedule-pick'

export function isPick(value: unknown): value is Pick {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (v.kind === 'workout' || v.kind === 'meal_plan' || v.kind === 'photo') && typeof v.name === 'string'
}

export function parsePick(raw: string): Pick | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    return isPick(parsed) ? parsed : null
  } catch {
    return null
  }
}

export const kindStyles: Record<ScheduleKind, { label: string; tone: BadgeTone; chip: string }> = {
  workout: { label: 'Workout', tone: 'accent', chip: 'bg-indigo-50 text-indigo-800 ring-indigo-200' },
  meal_plan: { label: 'Meals', tone: 'success', chip: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  photo: { label: 'Photos', tone: 'warning', chip: 'bg-amber-50 text-amber-800 ring-amber-200' },
}
