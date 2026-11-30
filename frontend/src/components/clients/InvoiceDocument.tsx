import type { InvoiceDocument as Doc } from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'
import { Badge, type BadgeTone } from '../ui'

const statusTone: Record<Doc['status'], BadgeTone> = { paid: 'success', partial: 'warning', pending: 'danger' }
const statusLabel: Record<Doc['status'], string> = { paid: 'Paid', partial: 'Part paid', pending: 'Payment due' }

/** Read-only invoice/receipt. Shared by the public page, the trainer preview and print. */
export default function InvoiceDocument({ invoice: d }: { invoice: Doc }) {
  const money = (n: number) => formatMoney(n, d.currency)
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-9 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Invoice</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-950">{d.invoice_number}</h1>
          <p className="mt-1 text-sm tabular-nums text-slate-600">Issued {formatDate(d.issued_on)}</p>
        </div>
        <Badge tone={statusTone[d.status]} emphasis="solid" className="px-3 py-1 text-sm uppercase tracking-wide">{statusLabel[d.status]}</Badge>
      </header>

      <section className="grid gap-6 py-6 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">From</p>
          <p className="mt-1 break-words text-sm font-semibold text-slate-950">{d.trainer.full_name}</p>
          <p className="break-all text-sm text-slate-600">{d.trainer.email}</p>
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Billed to</p>
          <p className="mt-1 break-words text-sm font-semibold text-slate-950">{d.client.full_name}</p>
          <p className="break-all text-sm text-slate-600">{d.client.email}</p>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <span>Description</span>
          <span>Amount</span>
        </div>
        <div className="flex items-start justify-between gap-4 px-4 py-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-950">Coaching — {d.cycle_weeks} {d.cycle_weeks === 1 ? 'week' : 'weeks'}</p>
            <p className="mt-0.5 text-sm tabular-nums text-slate-600">{formatDate(d.cycle_start_date)} → {formatDate(d.renewal_date)}</p>
          </div>
          <p className="shrink-0 text-sm font-medium tabular-nums text-slate-950">{money(d.total_amount)}</p>
        </div>
      </section>

      <dl className="ml-auto mt-5 w-full max-w-xs space-y-2 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-slate-600">Total</dt><dd className="tabular-nums text-slate-950">{money(d.total_amount)}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-slate-600">Paid</dt><dd className="tabular-nums text-slate-950">{money(d.amount_paid)}</dd></div>
        <div className="flex justify-between gap-4 rounded-lg bg-slate-900 px-3 py-2.5 text-white print:bg-transparent print:px-0 print:text-slate-950 print:ring-1 print:ring-slate-900">
          <dt className="font-semibold">Balance due</dt>
          <dd className="text-base font-semibold tabular-nums">{money(d.balance_due)}</dd>
        </div>
      </dl>

      {(d.paid_on || d.payment_method) && (
        <p className="mt-6 border-t border-slate-200 pt-4 text-sm tabular-nums text-slate-600">
          {d.paid_on && <>Last payment received {formatDate(d.paid_on)}</>}
          {d.paid_on && d.payment_method && ' · '}
          {d.payment_method && <>via {d.payment_method}</>}
        </p>
      )}
    </article>
  )
}
