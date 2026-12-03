import { api } from './api'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export interface Exercise {
  id: number
  external_id: string
  name: string
  body_part: string
  sub_part: string | null
  target_muscle: string | null
  equipment: string | null
  secondary_muscles: string[]
  instructions: string[]
  gif_url: string | null
  is_custom: boolean
}

export interface ExerciseFilters {
  body_parts: string[]
  sub_parts: Record<string, string[]>
  equipment: string[]
}

export interface ExerciseQuery {
  q?: string
  body_part?: string
  sub_part?: string
  equipment?: string
}

export const listExercises = (query: ExerciseQuery) => {
  const qs = new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1]))).toString()
  return api<{ exercises: Exercise[]; filters: ExerciseFilters }>(`/api/v1/exercises${qs ? `?${qs}` : ''}`)
}

/** GIFs are served by the API host; the stored path is relative. */
export const gifSrc = (e: Exercise): string | null => (e.gif_url ? `${API_URL}${e.gif_url}` : null)

/** "upper_chest" / "upper legs" -> "Upper chest" */
export const humanize = (v: string): string => {
  const s = v.replace(/_/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export const GIF_ATTRIBUTION = '© Gym visual — https://gymvisual.com/'
