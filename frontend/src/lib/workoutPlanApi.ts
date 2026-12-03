import { api } from './api'
import type { Exercise } from './exercisesApi'

export interface PlanExercise {
  id: number
  position: number
  sets: number
  reps: string
  rest_seconds: number | null
  notes: string | null
  exercise: Exercise
}

export type DurationMode = 'days' | 'weeks' | 'months'
export type DayType = 'workout' | 'rest'
export type CardioType = 'treadmill'

export interface Cardio {
  type: CardioType
  minutes: number
  notes: string | null
}

export interface PlanDay {
  id: number
  title: string
  position: number
  week_number: number
  day_type: DayType
  cardio: Cardio | null
  exercises: PlanExercise[]
}

export interface WorkoutPlan {
  id: number
  client_id: number
  name: string
  notes: string | null
  active: boolean
  duration_mode: DurationMode
  duration_value: number
  days_per_week: number
  total_weeks: number
  updated_at: string
  days: PlanDay[]
}

export interface WorkoutPlanInput {
  name: string
  notes: string | null
  duration_mode: DurationMode
  duration_value: number
  days_per_week: number
  days: { title: string; week_number: number; day_type: DayType; cardio_type: CardioType | null; cardio_minutes: number | null; cardio_notes: string | null; exercises: { exercise_id: number; sets: number; reps: string; rest_seconds: number | null; notes: string | null }[] }[]
}

const path = (clientId: number) => `/api/v1/clients/${clientId}/workout_plan`

export const getWorkoutPlan = (clientId: number) =>
  api<{ workout_plan: WorkoutPlan | null }>(path(clientId)).then((r) => r.workout_plan)

export const saveWorkoutPlan = (clientId: number, input: WorkoutPlanInput) =>
  api<{ workout_plan: WorkoutPlan }>(path(clientId), { method: 'PUT', body: JSON.stringify(input) }).then((r) => r.workout_plan)
