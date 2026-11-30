import { useState } from 'react'
import { ApiError } from '../lib/api'
import {
  assignSchedule, fetchSchedules, unassignSchedule,
  type ScheduleItem, type ScheduleKind, type ScheduleWindow,
} from '../lib/schedulesApi'
import { useLoad } from './useLoad'

const sameSlot = (a: ScheduleItem, kind: ScheduleKind, date: string) => a.kind === kind && a.date === date

export interface Placement {
  kind: ScheduleKind
  templateId?: number
}

/** A trainer's calendar window for one client, with optimistic-free assign/unassign helpers. */
export function useClientSchedule(clientId: number | null, from: string | undefined) {
  const state = useLoad<ScheduleWindow | null>(
    () => (clientId == null ? Promise.resolve(null) : fetchSchedules(clientId, from)),
    [clientId, from],
    'Could not load the schedule',
  )
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setActionError('')
    try {
      await action()
    } catch (err) {
      setActionError(err instanceof ApiError ? err.messages.join(', ') : 'Network error')
    } finally {
      setBusy(false)
    }
  }

  const merge = (items: ScheduleItem[]) =>
    state.setData((prev) => {
      if (!prev) return prev
      const replaced = prev.items.filter((existing) => !items.some((n) => sameSlot(existing, n.kind, n.date)))
      return { ...prev, items: [...replaced, ...items.filter((i) => i.date >= prev.from && i.date <= prev.to)] }
    })

  const assign = (placement: Placement, startDate: string, endDate?: string) =>
    run(async () => {
      if (clientId == null) return
      const res = await assignSchedule({
        client_id: clientId, kind: placement.kind, template_id: placement.templateId,
        start_date: startDate, end_date: endDate,
      })
      merge(res.items)
    })

  const unassign = (kind: ScheduleKind, date: string) =>
    run(async () => {
      if (clientId == null) return
      await unassignSchedule(clientId, kind, date)
      state.setData((prev) => (prev ? { ...prev, items: prev.items.filter((i) => !sameSlot(i, kind, date)) } : prev))
    })

  return { window: state.data, loading: state.loading, error: state.error || actionError, busy, assign, unassign }
}
