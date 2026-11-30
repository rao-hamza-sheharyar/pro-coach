import { useState, type FormEvent } from 'react'
import { ApiError, recordPayment, type ClientDetail, type Payment } from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'
import { Alert, Badge, Button, Card, CardHeader, FileTextIcon, FormActions, Stat } from '../ui'
import { paidPanelTone, renewalHint } from './countdown'
import PaymentFields from './PaymentFields'
import { emptyPayment, toPaymentInput, type PaymentState } from './paymentState'

interface Props {
  detail: ClientDetail
  onChanged: () => void
  onInvoice: (payment: Payment) => void
}

function CycleRow({ p, current, onInvoice }: { p: Payment; current: boolean; onInvoice: () => void }) {
  const pct = p.total_amount > 0 ? Math.min(100, Math.round((p.amount_paid / p.total_amount) * 100)) : 0
  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="text-sm font-medium tabular-nums text-slate-950">{formatDate(p.cycle_start_date)} → {formatDate(p.renewal_date)}</span>
        <span className="flex items-center gap-1.5">
          {current && <Badge tone="accent">Current</Badge>}
          <Badge tone={p.status === 'paid' ? 'success' : p.status === 'partial' ? 'warning' : 'neutral'}><span className="capitalize">{p.status}</span></Badge>
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${pct}% paid`}>
          <div className={p.status === 'paid' ? 'h-full bg-emerald-600' : 'h-full bg-amber-500'} style={{ width: `${pct}%` }} />
        </div>
        <span className="shrink-0 text-xs tabular-nums text-slate-700">{formatMoney(p.amount_paid, p.currency)} / {formatMoney(p.total_amount, p.currency)}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs tabular-nums text-slate-500">{p.cycle_weeks} weeks{p.invoice ? ` · ${p.invoice.invoice_number}` : ''}</span>
        <Button size="sm" variant="ghost" icon={<FileTextIcon className="h-4 w-4" />} onClick={onInvoice}>{p.invoice ? 'View invoice' : 'Invoice'}</Button>
      </div>
    </li>
  )
}

/** Current fee/cycle status, renewal logging and billing history for one client. */
export default function FeeCard({ detail, onChanged, onInvoice }: Props) {
  const [renewing, setRenewing] = useState(false)
  const [payment, setPayment] = useState<PaymentState>(emptyPayment)
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const current = detail.payment
  const hint = current ? renewalHint(current) : null

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrors([])
    try {
      await recordPayment(detail.client.id, toPaymentInput(payment))
      setRenewing(false)
      setPayment(emptyPayment)
      onChanged()
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader
        title="Fee & cycle"
        description={current ? `${current.cycle_weeks}-week cycle` : 'No billing cycle yet'}
        actions={!renewing && <Button size="sm" onClick={() => setRenewing(true)}>{current ? 'Log renewal' : 'Add fee'}</Button>}
      />
      <div className="space-y-4">
        {current && (
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Renews" value={formatDate(current.renewal_date)} hint={hint?.text} tone={hint?.tone} />
            <Stat label="Paid" value={formatMoney(current.amount_paid, current.currency)} hint={`of ${formatMoney(current.total_amount, current.currency)}`} tone={paidPanelTone(current)} />
          </div>
        )}
        {renewing && (
          <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <Alert messages={errors} />
            <PaymentFields value={payment} onChange={setPayment} />
            <FormActions>
              <Button variant="secondary" onClick={() => { setRenewing(false); setErrors([]) }}>Cancel</Button>
              <Button type="submit" loading={saving}>Save payment</Button>
            </FormActions>
          </form>
        )}
        {detail.payments.length > 0 && (
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Billing history</p>
            <ul className="divide-y divide-slate-200 border-t border-slate-200">
              {detail.payments.map((p, i) => <CycleRow key={p.id} p={p} current={i === 0} onInvoice={() => onInvoice(p)} />)}
            </ul>
          </div>
        )}
      </div>
    </Card>
  )
}
