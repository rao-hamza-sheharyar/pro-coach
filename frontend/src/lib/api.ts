const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const TOKEN_KEY = 'token'

export type Role = 'trainer' | 'client'

export interface User {
  id: number
  full_name: string
  email: string
  role: Role
  time_zone: string
}

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export class ApiError extends Error {
  status: number
  messages: string[]
  constructor(status: number, messages: string[]) {
    super(messages.join(', '))
    this.status = status
    this.messages = messages
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const messages: string[] = data.errors ?? (data.error ? [data.error] : ['Something went wrong'])
    throw new ApiError(res.status, messages)
  }
  return data as T
}

export interface AuthResponse {
  token: string
  user: User
}

export const signup = (body: Record<string, string>) =>
  api<AuthResponse>('/api/v1/auth/signup', { method: 'POST', body: JSON.stringify(body) })

export const login = (body: { email: string; password: string }) =>
  api<AuthResponse>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(body) })

export const me = () => api<{ user: User }>('/api/v1/auth/me')

// ---- Coaching ----
export type Status = 'active' | 'paused' | 'archived'

export interface Client {
  id: number
  full_name: string
  email: string
  time_zone: string
}

export interface Relationship {
  id: number
  trainer_id: number
  client_id: number
  status: Status
  goal: string | null
  starting_weight_kg: number | null
  notes: string | null
}

export interface RosterEntry {
  client: Client
  relationship: Relationship
}

export interface NewClientInput {
  full_name: string
  email: string
  goal?: string
  starting_weight_kg?: string
  notes?: string
}

export const listClients = () => api<{ clients: RosterEntry[] }>('/api/v1/trainer/clients')

export const createClient = (body: NewClientInput) =>
  api<RosterEntry & { temp_password: string }>('/api/v1/trainer/clients', {
    method: 'POST',
    body: JSON.stringify(body),
  })

export const updateClient = (id: number, body: Partial<Pick<Relationship, 'status' | 'goal' | 'notes'>>) =>
  api<RosterEntry>(`/api/v1/trainer/clients/${id}`, { method: 'PATCH', body: JSON.stringify(body) })

export interface ClientProfile {
  relationship: Relationship | null
  trainer: { id: number; full_name: string; email: string } | null
}

export const clientProfile = () => api<ClientProfile>('/api/v1/client/profile')

// ---- Plans ----
export interface WorkoutExercise {
  id?: number
  name: string
  sets: number | null
  reps: string
  rest_seconds: number | null
  target_notes: string | null
}

export interface WorkoutTemplate {
  id: number
  name: string
  notes: string | null
  exercises: WorkoutExercise[]
}

export interface WorkoutTemplateInput {
  name: string
  notes: string | null
  exercises: Omit<WorkoutExercise, 'id'>[]
}

export interface MealSlot {
  id?: number
  title: string
  scheduled_time: string | null
  items_summary: string
}

export interface MealPlanTemplate {
  id: number
  name: string
  daily_calories: number | null
  protein_g: number | null
  carbs_g: number | null
  fats_g: number | null
  notes: string | null
  meal_slots: MealSlot[]
}

export interface MealPlanTemplateInput {
  name: string
  daily_calories: number | null
  protein_g: number | null
  carbs_g: number | null
  fats_g: number | null
  notes: string | null
  meal_slots: Omit<MealSlot, 'id'>[]
}

const json = (method: string, body?: unknown): RequestInit => ({ method, body: body ? JSON.stringify(body) : undefined })

export const listWorkoutTemplates = () =>
  api<{ workout_templates: WorkoutTemplate[] }>('/api/v1/trainer/workout_templates').then((r) => r.workout_templates)
export const saveWorkoutTemplate = (input: WorkoutTemplateInput, id?: number) =>
  api<{ workout_template: WorkoutTemplate }>(
    id ? `/api/v1/trainer/workout_templates/${id}` : '/api/v1/trainer/workout_templates',
    json(id ? 'PATCH' : 'POST', input),
  ).then((r) => r.workout_template)
export const deleteWorkoutTemplate = (id: number) =>
  api<unknown>(`/api/v1/trainer/workout_templates/${id}`, json('DELETE'))

export const listMealPlanTemplates = () =>
  api<{ meal_plan_templates: MealPlanTemplate[] }>('/api/v1/trainer/meal_plan_templates').then((r) => r.meal_plan_templates)
export const saveMealPlanTemplate = (input: MealPlanTemplateInput, id?: number) =>
  api<{ meal_plan_template: MealPlanTemplate }>(
    id ? `/api/v1/trainer/meal_plan_templates/${id}` : '/api/v1/trainer/meal_plan_templates',
    json(id ? 'PATCH' : 'POST', input),
  ).then((r) => r.meal_plan_template)
export const deleteMealPlanTemplate = (id: number) =>
  api<unknown>(`/api/v1/trainer/meal_plan_templates/${id}`, json('DELETE'))
