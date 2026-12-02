import { api, type MealPlanTemplate, type WorkoutTemplate } from './api'

export type ScheduleKind = 'workout' | 'meal_plan' | 'photo'

export interface ScheduleItem {
  kind: ScheduleKind
  date: string
  template_id: number | null
  template_name: string | null
  label: string | null
}

export interface ScheduleWindow {
  from: string
  to: string
  time_zone: string
  items: ScheduleItem[]
}

export interface AssignInput {
  client_id: number
  kind: ScheduleKind
  template_id?: number
  start_date: string
  end_date?: string
  days_of_week?: number[]
  label?: string
}

export const fetchSchedules = (clientId: number, from?: string, to?: string) => {
  const qs = [from && `from=${from}`, to && `to=${to}`].filter(Boolean).join('&')
  return api<ScheduleWindow>(`/api/v1/trainer/clients/${clientId}/schedules${qs ? `?${qs}` : ''}`)
}

export const assignSchedule = (input: AssignInput) =>
  api<{ items: ScheduleItem[] }>('/api/v1/trainer/schedules/assign', { method: 'POST', body: JSON.stringify(input) })

export const unassignSchedule = (clientId: number, kind: ScheduleKind, date: string) =>
  api<unknown>(`/api/v1/trainer/schedules/item?client_id=${clientId}&kind=${kind}&scheduled_date=${date}`, {
    method: 'DELETE',
  })

export interface AgendaDay {
  date: string
  label: string
  workout: WorkoutTemplate | null
  meal_plan: MealPlanTemplate | null
  photo_required: boolean
  photo_label: string | null
}

export interface Agenda {
  time_zone: string
  today: string
  agenda: AgendaDay[]
}

export const fetchAgenda = () => api<Agenda>('/api/v1/client/agenda')
