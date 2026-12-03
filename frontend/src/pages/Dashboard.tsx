import type { ReactNode } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import AgendaView from '../components/AgendaView'
import AppFrame from '../components/AppFrame'
import CoachingView from '../components/CoachingView'
import ExerciseLibrary from '../components/exercises/ExerciseLibrary'
import MealPlanTemplatesSection from '../components/MealPlanTemplatesSection'
import SchedulesTab from '../components/schedules/SchedulesTab'
import WorkoutTemplatesSection from '../components/WorkoutTemplatesSection'
import type { Role } from '../lib/api'

const TABS: Record<Role, { id: string; render: () => ReactNode }[]> = {
  trainer: [
    { id: 'schedules', render: () => <SchedulesTab /> },
    { id: 'workouts', render: () => <WorkoutTemplatesSection /> },
    { id: 'exercises', render: () => <ExerciseLibrary /> },
    { id: 'meals', render: () => <MealPlanTemplatesSection /> },
  ],
  client: [
    { id: 'agenda', render: () => <AgendaView /> },
    { id: 'coaching', render: () => <CoachingView /> },
  ],
}

/** Home for the sections that still live under /dashboard?tab=. Trainer clients and fees have their own routes. */
export default function Dashboard() {
  const [params] = useSearchParams()
  const tab = params.get('tab')

  return (
    <AppFrame active={(u) => (TABS[u.role].find((t) => t.id === tab) ?? (u.role === 'trainer' ? { id: 'clients' } : TABS[u.role][0])).id}>
      {(user) => {
        const found = TABS[user.role].find((t) => t.id === tab)
        if (found) return found.render()
        return user.role === 'trainer' ? <Navigate to="/trainer/clients" replace /> : TABS.client[0].render()
      }}
    </AppFrame>
  )
}
