import { useEffect, useState } from 'react'
import { clientProfile, type ClientProfile } from '../lib/api'
import StatusBadge from './StatusBadge'
import { Alert, Avatar, Card, EmptyState, LoadingState, PageHeader, UserIcon } from './ui'

export default function CoachingView() {
  const [profile, setProfile] = useState<ClientProfile | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    clientProfile().then(setProfile).catch(() => setError('Could not load your profile'))
  }, [])

  const header = <PageHeader title="My coaching" description="Your trainer and the goal you're working towards." />

  if (error) return <>{header}<Alert messages={[error]} /></>
  if (!profile) return <>{header}<LoadingState /></>
  if (!profile.relationship || !profile.trainer) {
    return <>{header}<EmptyState icon={<UserIcon />} title="No trainer yet" description="You haven't been assigned a trainer yet. Ask your trainer to add you." /></>
  }

  const { relationship: r, trainer: t } = profile
  return (
    <>
      {header}
      <Card className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={t.full_name} size="md" />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Your trainer</p>
              <p className="truncate text-sm font-semibold text-slate-900">{t.full_name}</p>
              <p className="truncate text-sm text-slate-500">{t.email}</p>
            </div>
          </div>
          <StatusBadge status={r.status} />
        </div>
        <dl className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Goal</dt>
            <dd className="mt-0.5 text-sm text-slate-900">{r.goal ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Starting weight</dt>
            <dd className="mt-0.5 text-sm tabular-nums text-slate-900">{r.starting_weight_kg != null ? `${r.starting_weight_kg} kg` : '—'}</dd>
          </div>
        </dl>
      </Card>
    </>
  )
}
