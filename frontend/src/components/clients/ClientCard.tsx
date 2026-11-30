import type { RosterEntry } from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'
import StatusBadge from '../StatusBadge'
import { Avatar, Button, CopyIcon, Stat, cx } from '../ui'
import { FeeBadge, IntakeBadge, TrackBadges } from './ClientBadges'
import { paidPanelTone, renewalHint, showCountdown, showPanelTone } from './countdown'

interface Props {
  entry: RosterEntry
  copied: boolean
  onView: () => void
  onCopyLink: () => void
  onToggleStatus: () => void
}

export default function ClientCard({ entry, copied, onView, onCopyLink, onToggleStatus }: Props) {
  const { client, relationship: r, payment: p } = entry
  const prep = r.client_track === 'contest_prep'
  const hint = p ? renewalHint(p) : null

  return (
    <li
      className={cx(
        'group flex min-w-0 flex-col rounded-xl border bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-150',
        'hover:-translate-y-px hover:border-slate-300 hover:shadow-md',
        prep ? 'border-indigo-300 ring-1 ring-indigo-600/10' : 'border-slate-200',
      )}
    >
      {prep && <div className="h-1 rounded-t-xl bg-gradient-to-r from-indigo-500 to-violet-500" aria-hidden="true" />}
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={client.full_name} size="md" />
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold text-slate-950">{client.full_name}</h3>
              <p className="truncate text-[13px] text-slate-500">{client.email}</p>
            </div>
          </div>
          <StatusBadge status={r.status} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <TrackBadges rel={r} />
          <FeeBadge payment={p} />
          <IntakeBadge rel={r} />
        </div>

        {(r.contest_name || r.goal) && (
          <p className="line-clamp-2 break-words text-sm leading-5 text-slate-700">
            {r.contest_name && <span className="font-semibold text-slate-950">{r.contest_name}</span>}
            {r.contest_name && r.goal && ' · '}
            {r.goal}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {prep ? (
            <Stat label="Show" value={r.show_date ? formatDate(r.show_date) : 'TBD'} hint={showCountdown(r).label} tone={showPanelTone(r)} />
          ) : (
            <Stat label="Start weight" value={r.starting_weight_kg != null ? `${r.starting_weight_kg} kg` : '—'} />
          )}
          <Stat label="Renews" value={p ? formatDate(p.renewal_date) : '—'} hint={hint?.text} tone={hint?.tone} />
          <Stat className="col-span-2 sm:col-span-1" label="Paid" value={p ? `${formatMoney(p.amount_paid, p.currency)}` : '—'} hint={p ? `of ${formatMoney(p.total_amount, p.currency)}` : undefined} tone={paidPanelTone(p)} />
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <Button size="sm" variant="secondary" onClick={onView}>View Details</Button>
          <Button size="sm" variant="secondary" icon={<CopyIcon className="h-4 w-4" />} onClick={onCopyLink}>
            {copied ? 'Copied' : 'Copy Intake Link'}
          </Button>
          {r.status !== 'archived' && (
            <Button size="sm" variant="ghost" className="ml-auto" onClick={onToggleStatus}>
              {r.status === 'active' ? 'Pause' : 'Activate'}
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}
