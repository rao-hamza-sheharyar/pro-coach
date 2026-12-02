import { useState, type FormEvent, type ReactNode } from 'react'
import { ApiError, updateClient, type ClientDetail } from '../../lib/api'
import { formatDate, formatMoney, intakeUrl } from '../../lib/format'
import StatusBadge from '../StatusBadge'
import { Alert, Avatar, Button, Card, CopyIcon, FormActions, PencilIcon, cx } from '../ui'
import { FeeStatusBadge, IntakeBadge, TrackBadges } from './ClientBadges'
import { renewalHint, showCountdown } from './countdown'
import TrackFields from './TrackFields'
import { toTrackInput, type TrackState } from './trackState'

interface Props {
  detail: ClientDetail
  onChanged: () => void
  onCopyError: () => void
}

const trackOf = (d: ClientDetail): TrackState => ({
  client_track: d.relationship.client_track,
  prep_category: d.relationship.prep_category ?? 'natural',
  contest_name: d.relationship.contest_name ?? '',
  show_date: d.relationship.show_date ?? '',
})

function Row({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className={cx('min-w-0 break-words text-right font-medium text-slate-900', className)}>{children}</dd>
    </div>
  )
}

/** Left panel of the client page: personal info, show date and fee status. */
export default function ClientProfilePanel({ detail, onChanged, onCopyError }: Props) {
  const { client, relationship: r, payment } = detail
  const prep = r.client_track === 'contest_prep'
  const [editing, setEditing] = useState(false)
  const [track, setTrack] = useState<TrackState>(() => trackOf(detail))
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const show = showCountdown(r)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrors([])
    try {
      const t = toTrackInput(track)
      await updateClient(client.id, {
        client_track: t.client_track,
        prep_category: t.prep_category === '' ? null : t.prep_category ?? null,
        contest_name: t.contest_name || null,
        show_date: t.show_date || null,
      })
      setEditing(false)
      onChanged()
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setSaving(false)
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(intakeUrl(r.intake_token))
      setCopied(true)
    } catch {
      onCopyError()
    }
  }

  return (
    <Card padded={false} className={cx('overflow-hidden', prep && 'border-indigo-300 ring-1 ring-indigo-600/10')}>
      {prep && <div className="h-1.5 bg-gradient-to-r from-indigo-600 to-fuchsia-600" aria-hidden="true" />}
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Avatar name={client.full_name} size="lg" />
          <div className="min-w-0">
            <h1 className="break-words text-lg font-semibold tracking-tight text-slate-950">{client.full_name}</h1>
            <p className="break-all text-sm text-slate-600">{client.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={r.status} />
          <TrackBadges rel={r} />
          <IntakeBadge rel={r} />
        </div>

        {editing ? (
          <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <Alert messages={errors} />
            <TrackFields value={track} onChange={setTrack} />
            <FormActions>
              <Button variant="secondary" onClick={() => { setEditing(false); setErrors([]) }}>Cancel</Button>
              <Button type="submit" loading={saving}>Save</Button>
            </FormActions>
          </form>
        ) : (
          <>
            <dl className="divide-y divide-slate-100 border-t border-slate-100">
              <Row label="Time zone">{client.time_zone}</Row>
              <Row label="Goal">{r.goal ?? '—'}</Row>
              <Row label="Starting weight" className="tabular-nums">{r.starting_weight_kg != null ? `${r.starting_weight_kg} kg` : '—'}</Row>
              {prep && <Row label="Contest">{r.contest_name ?? 'Not set'}</Row>}
              {prep && <Row label="Category"><span className="capitalize">{r.prep_category ?? '—'}</span></Row>}
              {prep && (
                <Row label="Show date" className="tabular-nums">
                  {r.show_date ? formatDate(r.show_date) : 'TBD'}
                  <span className="block text-xs font-medium text-slate-500">{show.label}</span>
                </Row>
              )}
            </dl>
            <Button size="sm" variant="secondary" className="w-full" icon={<PencilIcon className="h-4 w-4" />} onClick={() => { setTrack(trackOf(detail)); setEditing(true) }}>
              Edit track &amp; show date
            </Button>
          </>
        )}

        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Fee status</p>
            <FeeStatusBadge payment={payment} />
          </div>
          {payment ? (
            <p className="text-sm text-slate-800">
              <span className="font-semibold tabular-nums">{formatMoney(payment.amount_paid, payment.currency)}</span>
              <span className="tabular-nums text-slate-600"> of {formatMoney(payment.total_amount, payment.currency)}</span>
              <span className="block text-xs tabular-nums text-slate-600">Renews {formatDate(payment.renewal_date)} · {renewalHint(payment).text}</span>
            </p>
          ) : (
            <p className="text-sm text-slate-600">No fee has been set for this client yet.</p>
          )}
        </div>

        <Button variant="ghost" size="sm" className="w-full" icon={<CopyIcon className="h-4 w-4" />} onClick={copyLink}>
          {copied ? 'Copied' : 'Copy intake link'}
        </Button>
      </div>
    </Card>
  )
}
