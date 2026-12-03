import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AppFrame from '../components/AppFrame'
import ClientPlanTab from '../components/clients/ClientPlanTab'
import WorkoutPlanTab from '../components/clients/WorkoutPlanTab'
import ClientProfilePanel from '../components/clients/ClientProfilePanel'
import FeeCard from '../components/clients/FeeCard'
import { IntakeSummary } from '../components/clients/IntakeSections'
import InvoiceModal from '../components/fees/InvoiceModal'
import { Alert, Button, ChevronLeftIcon, LoadingState, Tabs } from '../components/ui'
import { ApiError, getClientDetail, type ClientDetail, type Payment } from '../lib/api'

type Section = 'workout' | 'meal' | 'fee'

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'workout', label: 'Workout Plan' },
  { id: 'meal', label: 'Meal Plan' },
  { id: 'fee', label: 'Fee' },
]

function Dashboard({ clientId }: { clientId: number }) {
  const navigate = useNavigate()
  const [detail, setDetail] = useState<ClientDetail | null>(null)
  const [error, setError] = useState('')
  const [invoiceFor, setInvoiceFor] = useState<Payment | null>(null)
  const [section, setSection] = useState<Section>('workout')

  const load = useCallback(async () => {
    try {
      setDetail(await getClientDetail(clientId))
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? 'Client not found' : 'Could not load client')
    }
  }, [clientId])

  useEffect(() => { void load() }, [load])

  const back = (
    <Button variant="ghost" size="sm" className="-ml-2 mb-3" icon={<ChevronLeftIcon className="h-4 w-4" />} onClick={() => navigate('/trainer/clients')}>
      Clients
    </Button>
  )

  if (error && !detail) return <>{back}<Alert messages={[error]} /></>
  if (!detail) return <>{back}<LoadingState /></>

  const { intake, relationship: r } = detail

  return (
    <>
      {back}
      {error && <div className="mb-4"><Alert messages={[error]} /></div>}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <ClientProfilePanel
            key={`${r.client_track}-${r.prep_category}-${r.contest_name}-${r.show_date}`}
            detail={detail}
            onChanged={load}
            onCopyError={() => setError('Could not copy — your browser blocked clipboard access')}
          />
          {intake && <IntakeSummary intake={intake} />}
        </div>
        <div className="min-w-0 space-y-5">
          <Tabs<Section> label="Client sections" tabs={SECTIONS} value={section} onChange={setSection} />
          {section === 'workout' && <WorkoutPlanTab key="workout" clientId={clientId} />}
          {section === 'meal' && <ClientPlanTab key="meal" clientId={clientId} kind="meal_plan" />}
          {section === 'fee' && <FeeCard detail={detail} onChanged={load} onInvoice={setInvoiceFor} />}
        </div>
      </div>
      {invoiceFor && (
        <InvoiceModal paymentId={invoiceFor.id} clientEmail={detail.client.email} onClose={() => setInvoiceFor(null)} onChanged={load} />
      )}
    </>
  )
}

export default function ClientDashboard() {
  const { id } = useParams()
  const clientId = Number(id)
  return (
    <AppFrame active="clients" requireRole="trainer">
      {Number.isInteger(clientId) && clientId > 0 ? <Dashboard key={clientId} clientId={clientId} /> : <Alert messages={['Client not found']} />}
    </AppFrame>
  )
}
