import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppFrame from '../components/AppFrame'
import { renewalHint } from '../components/clients/countdown'
import InvoiceModal from '../components/fees/InvoiceModal'
import LogPaymentModal from '../components/fees/LogPaymentModal'
import {
  Alert, Badge, Button, CoinIcon, EmptyState, FileTextIcon, LoadingState, PageHeader, PlusIcon, SearchInput, Stat, Tabs, cx,
} from '../components/ui'
import { getFees, type FeeFilter, type FeeRow, type FeesResponse } from '../lib/api'
import { formatDate, formatMoney } from '../lib/format'

const TABS: { id: FeeFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'paid', label: 'Paid' },
  { id: 'partial', label: 'Partial' },
  { id: 'pending', label: 'Pending' },
  { id: 'due_soon', label: 'Due soon' },
]

function FeeRowCard({ row, onInvoice }: { row: FeeRow; onInvoice: () => void }) {
  const pct = row.total_amount > 0 ? Math.min(100, Math.round((row.amount_paid / row.total_amount) * 100)) : 0
  const hint = row.is_current ? renewalHint(row) : null
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:shadow-md sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/trainer/clients/${row.client.id}`} className="-my-1.5 block truncate py-1.5 text-[15px] font-semibold text-slate-950 hover:text-indigo-700 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
            {row.client.full_name}
          </Link>
          <p className="mt-0.5 text-sm tabular-nums text-slate-600">{formatDate(row.cycle_start_date)} → {formatDate(row.renewal_date)} <span className="text-slate-400">· {row.cycle_weeks}w</span></p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {row.is_current ? <Badge tone="accent">Current</Badge> : <Badge>History</Badge>}
          {row.status === 'paid' && <Badge tone="success" dot>Paid</Badge>}
          {row.status === 'partial' && <Badge tone="warning" emphasis="solid">Partial</Badge>}
          {row.status === 'pending' && <Badge tone="danger" emphasis="solid">Pending</Badge>}
          {row.due_soon && hint && <Badge tone={hint.tone === 'danger' ? 'danger' : 'warning'} emphasis="solid">{hint.text}</Badge>}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${pct}% paid`}>
          <div className={cx('h-full', row.status === 'paid' ? 'bg-emerald-600' : 'bg-amber-500')} style={{ width: `${pct}%` }} />
        </div>
        <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-950">
          {formatMoney(row.amount_paid, row.currency)} <span className="font-normal text-slate-500">/ {formatMoney(row.total_amount, row.currency)}</span>
        </p>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <p className="min-w-0 truncate text-xs tabular-nums text-slate-500">
          {row.invoice
            ? `${row.invoice.invoice_number} · ${row.invoice.sent_at ? `Sent ${formatDate(row.invoice.sent_at.slice(0, 10))}` : 'Not sent'}`
            : 'No invoice yet'}
        </p>
        <Button size="sm" variant="secondary" icon={<FileTextIcon className="h-4 w-4" />} onClick={onInvoice}>
          {row.invoice ? 'View invoice' : 'Generate invoice'}
        </Button>
      </div>
    </li>
  )
}

function Fees() {
  const [filter, setFilter] = useState<FeeFilter>('all')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [data, setData] = useState<FeesResponse | null>(null)
  const [error, setError] = useState('')
  const [logging, setLogging] = useState(false)
  const [invoiceFor, setInvoiceFor] = useState<FeeRow | null>(null)

  // Debounce typing so we don't fire a request per keystroke.
  useEffect(() => {
    const t = window.setTimeout(() => setSearch(query.trim()), 250)
    return () => window.clearTimeout(t)
  }, [query])

  const [reload, setReload] = useState(0)
  const load = useCallback(() => setReload((n) => n + 1), [])

  useEffect(() => {
    let current = true // ignore out-of-order responses
    getFees(filter, search)
      .then((d) => { if (current) { setData(d); setError('') } })
      .catch(() => { if (current) setError('Could not load fees') })
    return () => { current = false }
  }, [filter, search, reload])

  const s = data?.summary
  const money = (n: number) => formatMoney(n, s?.currency ?? 'GBP')
  const logButton = <Button icon={<PlusIcon className="h-4 w-4" />} onClick={() => setLogging(true)}>Log payment</Button>

  return (
    <>
      <PageHeader
        title="Fees & invoicing"
        description="Track what you've collected, what's outstanding and what renews next."
        actions={
          <>
            <SearchInput className="w-full sm:w-64 lg:w-72" label="Search fees by client" placeholder="Search name or email" value={query} onChange={setQuery} />
            {logButton}
          </>
        }
      />
      {error && <div className="mb-4"><Alert messages={[error]} /></div>}
      {!data ? (
        error ? null : <LoadingState />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3">
            <Stat variant="tile" tone="success" label="Collected" value={money(s?.collected ?? 0)} hint="All time, GBP" />
            <Stat variant="tile" tone={(s?.outstanding_count ?? 0) > 0 ? 'warning' : 'neutral'} label="Pending / Partial" value={money(s?.outstanding ?? 0)} hint={`${s?.outstanding_count ?? 0} open ${s?.outstanding_count === 1 ? 'cycle' : 'cycles'}`} />
            <Stat variant="tile" tone={(s?.due_soon_count ?? 0) > 0 ? 'info' : 'neutral'} label="Due soon" value={money(s?.due_soon ?? 0)} hint={`${s?.due_soon_count ?? 0} renewing in 7 days or overdue`} />
          </div>

          <Tabs<FeeFilter>
            label="Filter payments"
            value={filter}
            onChange={setFilter}
            tabs={TABS.map((t) => ({ id: t.id, label: `${t.label} ${data.counts[t.id]}` }))}
          />

          {data.payments.length === 0 ? (
            <EmptyState
              icon={<CoinIcon />}
              title={search ? 'No clients match' : filter === 'all' ? 'No payments yet' : 'Nothing here'}
              description={search ? `No billing cycles for “${search}”. Check the spelling or clear the search.` : filter === 'all' ? 'Log your first payment to start tracking fees and renewals.' : 'No billing cycles match this filter.'}
              action={search ? <Button variant="secondary" onClick={() => setQuery('')}>Clear search</Button> : filter === 'all' ? logButton : undefined}
            />
          ) : (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2">
              {data.payments.map((row) => <FeeRowCard key={row.id} row={row} onInvoice={() => setInvoiceFor(row)} />)}
            </ul>
          )}
          <p className="text-[13px] leading-5 text-slate-600">
            Totals include GBP cycles only. “Due soon” counts each client’s latest cycle renewing within 7 days or already overdue.
          </p>
        </div>
      )}
      {logging && <LogPaymentModal onClose={() => setLogging(false)} onSaved={load} />}
      {invoiceFor && <InvoiceModal paymentId={invoiceFor.id} clientEmail={invoiceFor.client.email} onClose={() => setInvoiceFor(null)} onChanged={load} />}
    </>
  )
}

export default function FeesPage() {
  return (
    <AppFrame active="fees" requireRole="trainer">
      <Fees />
    </AppFrame>
  )
}
