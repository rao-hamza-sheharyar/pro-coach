import { useEffect, useState } from 'react'
import { listClients, updateClient, type RosterEntry } from '../lib/api'
import AddClientModal from './AddClientModal'
import MealPlanTemplatesSection from './MealPlanTemplatesSection'
import WorkoutTemplatesSection from './WorkoutTemplatesSection'
import StatusBadge from './StatusBadge'

type Tab = 'clients' | 'workouts' | 'meals'
const tabs: { id: Tab; label: string }[] = [
  { id: 'clients', label: 'Clients' },
  { id: 'workouts', label: 'Workout templates' },
  { id: 'meals', label: 'Meal plan templates' },
]

export default function TrainerView() {
  const [tab, setTab] = useState<Tab>('clients')
  return (
    <div className="space-y-6">
      <nav className="flex gap-1 border-b" aria-label="Trainer sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t.id ? 'border-indigo-600 font-medium text-indigo-600' : 'border-transparent text-gray-600 hover:text-gray-900'}`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'clients' && <ClientsSection />}
      {tab === 'workouts' && <WorkoutTemplatesSection />}
      {tab === 'meals' && <MealPlanTemplatesSection />}
    </div>
  )
}

function ClientsSection() {
  const [roster, setRoster] = useState<RosterEntry[] | null>(null)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    listClients().then((r) => setRoster(r.clients)).catch(() => setError('Could not load clients'))
  }, [])

  const toggle = async (entry: RosterEntry) => {
    const next = entry.relationship.status === 'active' ? 'paused' : 'active'
    try {
      const updated = await updateClient(entry.client.id, { status: next })
      setRoster((r) => r?.map((e) => (e.client.id === entry.client.id ? updated : e)) ?? null)
    } catch {
      setError('Could not update status')
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Clients</h2>
        <button onClick={() => setShowModal(true)} className="rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">Add Client</button>
      </div>
      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {roster === null ? (
        <p>Loading…</p>
      ) : roster.length === 0 ? (
        <p className="text-gray-500">No clients yet. Add your first client to get started.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-500">
              <tr><th className="py-2">Name</th><th>Email</th><th>Goal</th><th>Start (kg)</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {roster.map((e) => (
                <tr key={e.client.id} className="border-b">
                  <td className="py-2">{e.client.full_name}</td>
                  <td>{e.client.email}</td>
                  <td>{e.relationship.goal ?? '—'}</td>
                  <td>{e.relationship.starting_weight_kg ?? '—'}</td>
                  <td><StatusBadge status={e.relationship.status} /></td>
                  <td className="text-right">
                    {e.relationship.status !== 'archived' && (
                      <button onClick={() => toggle(e)} className="text-indigo-600 hover:underline">
                        {e.relationship.status === 'active' ? 'Pause' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showModal && (
        <AddClientModal
          onClose={() => setShowModal(false)}
          onCreated={(entry) => setRoster((r) => [...(r ?? []), entry])}
        />
      )}
    </section>
  )
}
