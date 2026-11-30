import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AppFrame from '../components/AppFrame'
import ClientHero from '../components/clients/ClientHero'
import FeeCard from '../components/clients/FeeCard'
import { BodyMetrics, DailyClock, Guardrails, PastHistory, TrainingCard } from '../components/clients/IntakeSections'
import InvoiceModal from '../components/fees/InvoiceModal'
import { Alert, Button, Card, CardHeader, ChevronLeftIcon, CopyIcon, EmptyState, LoadingState, UserIcon } from '../components/ui'
import { ApiError, getClientDetail, type ClientDetail, type Payment } from '../lib/api'
import { formatDate, intakeUrl } from '../lib/format'

function Dashboard({ clientId }: { clientId: number }) {
  const navigate = useNavigate()
  const [detail, setDetail] = useState<ClientDetail | null>(null)
  const [error, setError] = useState('')
  const [invoiceFor, setInvoiceFor] = useState<Payment | null>(null)
  const [copied, setCopied] = useState(false)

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

  if (error) return <>{back}<Alert messages={[error]} /></>
  if (!detail) return <>{back}<LoadingState /></>

  const { intake, relationship: r } = detail
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(intakeUrl(r.intake_token))
      setCopied(true)
    } catch {
      setError('Could not copy — your browser blocked clipboard access')
    }
  }

  return (
    <>
      {back}
      <div className="space-y-5">
        <ClientHero key={`${r.client_track}-${r.prep_category}-${r.contest_name}-${r.show_date}`} detail={detail} onChanged={load} />
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {intake ? (
              <>
                <TrainingCard intake={intake} />
                <DailyClock intake={intake} />
                <BodyMetrics intake={intake} />
                <Guardrails intake={intake} />
                <PastHistory intake={intake} />
              </>
            ) : (
              <EmptyState
                icon={<UserIcon />}
                title="Intake not submitted yet"
                description="Send your client the intake link to collect their schedule, body metrics, injuries and history."
                action={<Button icon={<CopyIcon className="h-4 w-4" />} onClick={copyLink}>{copied ? 'Copied' : 'Copy Intake Link'}</Button>}
              />
            )}
          </div>
          <div className="space-y-4 lg:sticky lg:top-6">
            <FeeCard detail={detail} onChanged={load} onInvoice={setInvoiceFor} />
            <Card>
              <CardHeader
                title="Intake link"
                description={r.intake_completed_at ? `Submitted ${formatDate(r.intake_completed_at.slice(0, 10))}` : 'Waiting for your client'}
              />
              <p className="mb-3 break-all rounded-lg bg-slate-50 p-2.5 font-mono text-xs text-slate-800">{intakeUrl(r.intake_token)}</p>
              <Button variant="secondary" className="w-full" icon={<CopyIcon className="h-4 w-4" />} onClick={copyLink}>{copied ? 'Copied' : 'Copy Intake Link'}</Button>
            </Card>
          </div>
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
