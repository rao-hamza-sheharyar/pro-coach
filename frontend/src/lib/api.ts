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

export type ClientTrack = 'general_fitness' | 'contest_prep'
export type PrepCategory = 'natural' | 'enhanced'
export type PaymentStatus = 'paid' | 'partial' | 'pending'

export interface Relationship {
  id: number
  trainer_id: number
  client_id: number
  status: Status
  goal: string | null
  starting_weight_kg: number | null
  notes: string | null
  client_track: ClientTrack
  prep_category: PrepCategory | null
  contest_name: string | null
  show_date: string | null
}

export interface TrainerRelationship extends Relationship {
  intake_token: string
  intake_completed_at: string | null
  days_to_show: number | null
  weeks_out: number | null
}

export interface InvoiceSummary {
  id: number
  invoice_number: string
  share_token: string
  issued_on: string
  sent_at: string | null
  sent_to: string | null
}

export interface Payment {
  id: number
  status: PaymentStatus
  total_amount: number
  amount_paid: number
  currency: string
  paid_on: string | null
  cycle_weeks: number
  cycle_start_date: string
  renewal_date: string
  payment_method: string | null
  notes: string | null
  days_until_renewal: number | null
  invoice: InvoiceSummary | null
}

export interface PaymentInput {
  status: PaymentStatus
  total_amount: string
  amount_paid: string
  currency?: string
  paid_on?: string
  cycle_weeks: string
  cycle_start_date: string
  renewal_date?: string
  payment_method?: string
  notes?: string
}

export interface RosterEntry {
  client: Client
  relationship: TrainerRelationship
  payment: Payment | null
}

export interface TrackInput {
  client_track: ClientTrack
  prep_category?: PrepCategory | ''
  contest_name?: string
  show_date?: string
}

export interface NewClientInput extends TrackInput {
  full_name: string
  email: string
  goal?: string
  starting_weight_kg?: string
  notes?: string
  payment?: PaymentInput
}

export const listClients = () => api<{ clients: RosterEntry[] }>('/api/v1/trainer/clients')

export const createClient = (body: NewClientInput) =>
  api<RosterEntry & { temp_password: string }>('/api/v1/trainer/clients', {
    method: 'POST',
    body: JSON.stringify(body),
  })

export type ClientUpdate = Partial<Pick<Relationship, 'status' | 'goal' | 'notes'>> & {
  client_track?: ClientTrack
  prep_category?: PrepCategory | null
  contest_name?: string | null
  show_date?: string | null
}

export const updateClient = (id: number, body: ClientUpdate) =>
  api<RosterEntry>(`/api/v1/trainer/clients/${id}`, { method: 'PATCH', body: JSON.stringify(body) })

export interface Intake {
  wake_time: string | null
  sleep_time: string | null
  breakfast_time: string | null
  lunch_time: string | null
  dinner_time: string | null
  work_schedule: string | null
  preferred_workout_time: string | null
  training_days_per_week: number | null
  age: number | null
  sex: 'male' | 'female' | 'other' | null
  height_cm: number | null
  weight_kg: number | null
  body_fat_percent: number | null
  primary_goal: string | null
  injuries_notes: string | null
  dietary_notes: string | null
  past_history_summary: string | null
}

export interface ClientDetail extends RosterEntry {
  intake: Intake | null
  payments: Payment[]
}

export const getClientDetail = (id: number) => api<ClientDetail>(`/api/v1/trainer/clients/${id}`)

export const recordPayment = (clientId: number, body: PaymentInput) =>
  api<{ payment: Payment }>(`/api/v1/trainer/clients/${clientId}/payments`, { method: 'POST', body: JSON.stringify(body) })

// ---- Public intake (token-scoped, no login) ----
export interface IntakeInfo {
  client_name: string
  trainer_name: string
  client_track: ClientTrack
  prep_category: PrepCategory | null
  contest_name: string | null
  show_date: string | null
  completed: boolean
}

export interface IntakeInput {
  wake_time?: string
  sleep_time?: string
  breakfast_time?: string
  lunch_time?: string
  dinner_time?: string
  work_schedule?: string
  preferred_workout_time?: string
  training_days_per_week: string
  age: string
  sex: string
  height_cm: string
  weight_kg: string
  body_fat_percent?: string
  primary_goal: string
  injuries_notes?: string
  dietary_notes?: string
  past_history_summary?: string
  contest_name?: string
  show_date?: string
}

export const getIntakeInfo = (token: string) => api<IntakeInfo>(`/api/v1/intake/${encodeURIComponent(token)}`)

export const submitIntake = (token: string, body: IntakeInput) =>
  api<{ completed: true }>(`/api/v1/intake/${encodeURIComponent(token)}`, { method: 'POST', body: JSON.stringify(body) })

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
export const getWorkoutTemplate = (id: number) =>
  api<{ workout_template: WorkoutTemplate }>(`/api/v1/trainer/workout_templates/${id}`).then((r) => r.workout_template)
export const getMealPlanTemplate = (id: number) =>
  api<{ meal_plan_template: MealPlanTemplate }>(`/api/v1/trainer/meal_plan_templates/${id}`).then((r) => r.meal_plan_template)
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

// ---- Fees & invoices ----
export type FeeFilter = 'all' | 'paid' | 'partial' | 'pending' | 'due_soon'

export interface FeeRow extends Payment {
  client: { id: number; full_name: string; email: string }
  is_current: boolean
  due_soon: boolean
}

export interface FeesResponse {
  summary: {
    currency: string
    collected: number
    outstanding: number
    outstanding_count: number
    due_soon: number
    due_soon_count: number
  }
  counts: Record<FeeFilter, number>
  payments: FeeRow[]
}

export const getFees = (status: FeeFilter, query = '') =>
  api<FeesResponse>(`/api/v1/trainer/fees?status=${status}${query ? `&q=${encodeURIComponent(query)}` : ''}`)

export const generateInvoice = (paymentId: number) =>
  api<{ invoice: InvoiceSummary }>(`/api/v1/trainer/payments/${paymentId}/invoice`, { method: 'POST' }).then((r) => r.invoice)

export const sendInvoice = (invoiceId: number) =>
  api<{ invoice: InvoiceSummary }>(`/api/v1/trainer/invoices/${invoiceId}/send`, { method: 'POST' }).then((r) => r.invoice)

export interface InvoiceDocument {
  invoice_number: string
  issued_on: string
  trainer: { id: number; full_name: string; email: string }
  client: { full_name: string; email: string }
  status: PaymentStatus
  currency: string
  total_amount: number
  amount_paid: number
  balance_due: number
  paid_on: string | null
  payment_method: string | null
  cycle_weeks: number
  cycle_start_date: string
  renewal_date: string
}

export const getPublicInvoice = (token: string) =>
  api<{ invoice: InvoiceDocument }>(`/api/v1/invoices/${encodeURIComponent(token)}`).then((r) => r.invoice)
