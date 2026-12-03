import { useNavigate, useParams } from 'react-router-dom'
import AppFrame from '../components/AppFrame'
import WorkoutPlanWizard from '../components/workoutPlan/WorkoutPlanWizard'
import { Alert, Button, ChevronLeftIcon, LoadingState, PageHeader } from '../components/ui'
import { useLoad } from '../hooks/useLoad'
import { getWorkoutPlan } from '../lib/workoutPlanApi'

function Editor({ clientId }: { clientId: number }) {
  const navigate = useNavigate()
  const state = useLoad(() => getWorkoutPlan(clientId), [clientId], 'Could not load the workout plan')
  const back = () => navigate(`/trainer/clients/${clientId}`)
  const loaded = !state.loading || state.data !== null

  return (
    <>
      <Button variant="ghost" size="sm" className="-ml-2 mb-3" icon={<ChevronLeftIcon className="h-4 w-4" />} onClick={back}>Back</Button>
      <PageHeader
        title={state.data ? 'Edit workout plan' : 'Assign workout plan'}
        description="Choose how long the plan runs, then build each day from the exercise library."
      />
      {!loaded ? <LoadingState /> : state.error && state.data === null && !state.loading ? <Alert messages={[state.error]} /> : (
        <WorkoutPlanWizard clientId={clientId} plan={state.data} onCancel={back} onSaved={back} />
      )}
    </>
  )
}

export default function WorkoutPlanPage() {
  const { id } = useParams()
  const clientId = Number(id)
  return (
    <AppFrame active="clients" requireRole="trainer">
      {Number.isInteger(clientId) && clientId > 0 ? <Editor key={clientId} clientId={clientId} /> : <Alert messages={['Client not found']} />}
    </AppFrame>
  )
}
