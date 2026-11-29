import { useEffect, useState } from 'react'
import { clientProfile, type ClientProfile } from '../lib/api'
import StatusBadge from './StatusBadge'

export default function ClientView() {
  const [profile, setProfile] = useState<ClientProfile | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    clientProfile().then(setProfile).catch(() => setError('Could not load your profile'))
  }, [])

  if (error) return <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>
  if (!profile) return <p>Loading…</p>
  if (!profile.relationship || !profile.trainer) return <p className="text-gray-500">You haven't been assigned a trainer yet.</p>

  const { relationship: r, trainer: t } = profile
  return (
    <section className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Your coaching</h2>
        <StatusBadge status={r.status} />
      </div>
      <dl className="space-y-2">
        <div><dt className="text-sm text-gray-500">Trainer</dt><dd>{t.full_name} <span className="text-gray-500">({t.email})</span></dd></div>
        <div><dt className="text-sm text-gray-500">Goal</dt><dd>{r.goal ?? '—'}</dd></div>
        <div><dt className="text-sm text-gray-500">Starting weight</dt><dd>{r.starting_weight_kg != null ? `${r.starting_weight_kg} kg` : '—'}</dd></div>
      </dl>
    </section>
  )
}
