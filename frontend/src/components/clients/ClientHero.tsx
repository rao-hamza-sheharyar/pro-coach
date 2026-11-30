import { useState, type FormEvent } from 'react'
import { ApiError, updateClient, type ClientDetail } from '../../lib/api'
import { formatDate } from '../../lib/format'
import StatusBadge from '../StatusBadge'
import { Alert, Avatar, Button, Card, FormActions, PencilIcon, Stat, cx } from '../ui'
import { FeeBadge, IntakeBadge, TrackBadges } from './ClientBadges'
import { showCountdown, showPanelTone } from './countdown'
import TrackFields from './TrackFields'
import { toTrackInput, type TrackState } from './trackState'

interface Props {
  detail: ClientDetail
  onChanged: () => void
}

const trackOf = (d: ClientDetail): TrackState => ({
  client_track: d.relationship.client_track,
  prep_category: d.relationship.prep_category ?? 'natural',
  contest_name: d.relationship.contest_name ?? '',
  show_date: d.relationship.show_date ?? '',
})

/** Prominent track/priority header with an inline contest editor. */
export default function ClientHero({ detail, onChanged }: Props) {
  const { client, relationship: r } = detail
  const prep = r.client_track === 'contest_prep'
  const [editing, setEditing] = useState(false)
  const [track, setTrack] = useState<TrackState>(() => trackOf(detail))
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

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

  return (
    <Card padded={false} className={cx('overflow-hidden', prep && 'border-indigo-300 ring-1 ring-indigo-600/10')}>
      {prep && <div className="h-1.5 bg-gradient-to-r from-indigo-600 to-fuchsia-600" aria-hidden="true" />}
      <div className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={client.full_name} size="lg" />
            <div className="min-w-0">
              <h1 className="break-words text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">{client.full_name}</h1>
              <p className="break-all text-sm text-slate-600">{client.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={r.status} />
            {!editing && <Button size="sm" variant="secondary" icon={<PencilIcon className="h-4 w-4" />} onClick={() => { setTrack(trackOf(detail)); setEditing(true) }}>Edit track</Button>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <TrackBadges rel={r} />
          <FeeBadge payment={detail.payment} />
          <IntakeBadge rel={r} />
        </div>

        {editing ? (
          <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <Alert messages={errors} />
            <TrackFields value={track} onChange={setTrack} />
            <FormActions>
              <Button variant="secondary" onClick={() => { setEditing(false); setErrors([]) }}>Cancel</Button>
              <Button type="submit" loading={saving}>Save</Button>
            </FormActions>
          </form>
        ) : prep ? (
          <div className="grid gap-2 sm:grid-cols-3">
            <Stat tone="accent" label="Contest" value={r.contest_name ?? 'Not set'} />
            <Stat tone={showPanelTone(r)} label="Show date" value={r.show_date ? formatDate(r.show_date) : 'TBD'} hint={showCountdown(r).label} />
            <Stat tone={r.prep_category === 'enhanced' ? 'fuchsia' : 'success'} label="Category" value={<span className="capitalize">{r.prep_category ?? '—'}</span>} />
          </div>
        ) : (
          <p className="text-sm text-slate-600">General fitness client{r.goal ? ` · Goal: ${r.goal}` : ''}.</p>
        )}
      </div>
    </Card>
  )
}
