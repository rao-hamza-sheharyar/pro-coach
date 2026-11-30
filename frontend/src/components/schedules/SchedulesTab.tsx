import { useState, type ReactNode } from 'react'
import { useClientSchedule, type Placement } from '../../hooks/useClientSchedule'
import { useLoad } from '../../hooks/useLoad'
import { listClients, listMealPlanTemplates, listWorkoutTemplates } from '../../lib/api'
import { addDays, datesFrom, formatDay } from '../../lib/dates'
import { Alert, Button, Card, CalendarIcon, ChevronLeftIcon, ChevronRightIcon, EmptyState, LoadingState, PageHeader, Select, UsersIcon } from '../ui'
import DayCell from './DayCell'
import TemplatePalette from './TemplatePalette'
import type { Pick } from './types'

const WEEK = 7

export default function SchedulesTab() {
  const clients = useLoad(() => listClients().then((r) => r.clients), [], 'Could not load clients')
  const workouts = useLoad(listWorkoutTemplates, [], 'Could not load workout templates')
  const mealPlans = useLoad(listMealPlanTemplates, [], 'Could not load meal plan templates')

  const [clientId, setClientId] = useState<number | null>(null)
  const [from, setFrom] = useState<string | undefined>(undefined)
  const [selected, setSelected] = useState<Pick | null>(null)

  const schedule = useClientSchedule(clientId, from)
  const win = schedule.window

  const placement = (pick: Pick): Placement => ({ kind: pick.kind, templateId: pick.templateId })
  const assignDay = (pick: Pick, date: string) => schedule.assign(placement(pick), date)
  const fillWeek = () => win && selected && schedule.assign(placement(selected), win.from, win.to)

  const header = (actions?: ReactNode) => (
    <PageHeader title="Schedules" description="Plan each client's training, meals and photo check-ins." actions={actions} />
  )

  const setupError = clients.error || workouts.error || mealPlans.error
  if (clients.loading || workouts.loading || mealPlans.loading) return <>{header()}<LoadingState /></>
  if (setupError) return <>{header()}<Alert messages={[setupError]} /></>

  const roster = clients.data ?? []
  if (roster.length === 0) {
    return <>{header()}<EmptyState icon={<UsersIcon />} title="No clients to schedule" description="Add a client first, then you can plan their training." /></>
  }

  const selector = (
    <Select
      aria-label="Client"
      className="w-full sm:w-64"
      value={clientId ?? ''}
      onChange={(e) => {
        setClientId(e.target.value ? Number(e.target.value) : null)
        setFrom(undefined)
      }}
    >
      <option value="">Select a client…</option>
      {roster.map((r) => <option key={r.client.id} value={r.client.id}>{r.client.full_name}</option>)}
    </Select>
  )

  return (
    <>
      {header(selector)}
      {schedule.error && <div className="mb-4"><Alert messages={[schedule.error]} /></div>}

      {clientId == null ? (
        <EmptyState icon={<CalendarIcon />} title="Choose a client" description="Pick a client above to see and edit their week." />
      ) : !win ? (
        <LoadingState />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <TemplatePalette workouts={workouts.data ?? []} mealPlans={mealPlans.data ?? []} selected={selected} onSelect={setSelected} />
          <div className="min-w-0 space-y-4">
            <Card className="flex flex-wrap items-center gap-2 !p-3">
              <Button variant="secondary" size="icon" aria-label="Previous week" onClick={() => setFrom(addDays(win.from, -WEEK))}>
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              <span className="min-w-0 px-1 text-sm font-medium tabular-nums text-slate-900">
                {formatDay(win.from)} – {formatDay(win.to)}
              </span>
              <Button variant="secondary" size="icon" aria-label="Next week" onClick={() => setFrom(addDays(win.from, WEEK))}>
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="sm" className="ml-auto" disabled={!selected || schedule.busy} onClick={fillWeek}>
                Fill week{selected ? ` with ${selected.name}` : ''}
              </Button>
              <p className="w-full text-xs text-slate-500" aria-live="polite">
                {schedule.loading || schedule.busy ? 'Saving…' : `Dates in ${win.time_zone}`}
              </p>
            </Card>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {datesFrom(win.from, WEEK).map((date) => (
                <DayCell
                  key={date}
                  date={date}
                  items={win.items.filter((i) => i.date === date)}
                  selected={selected}
                  disabled={schedule.busy}
                  onAssign={assignDay}
                  onUnassign={schedule.unassign}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
