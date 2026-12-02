import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listClients, updateClient, type RosterEntry } from '../lib/api'
import { intakeUrl } from '../lib/format'
import AddClientModal from './AddClientModal'
import ClientCard from './clients/ClientCard'
import { Alert, Button, EmptyState, LoadingState, PageHeader, Pills, PlusIcon, SearchInput, Stat, UsersIcon } from './ui'

type Filter = 'all' | 'contest_prep' | 'natural' | 'enhanced' | 'general_fitness'

const FILTERS: { id: Filter; label: string; match: (e: RosterEntry) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'contest_prep', label: 'Contest Prep', match: (e) => e.relationship.client_track === 'contest_prep' },
  { id: 'natural', label: 'Natural', match: (e) => e.relationship.client_track === 'contest_prep' && e.relationship.prep_category === 'natural' },
  { id: 'enhanced', label: 'Enhanced', match: (e) => e.relationship.client_track === 'contest_prep' && e.relationship.prep_category === 'enhanced' },
  { id: 'general_fitness', label: 'General Fitness', match: (e) => e.relationship.client_track === 'general_fitness' },
]

export default function ClientsSection() {
  const [roster, setRoster] = useState<RosterEntry[] | null>(null)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const [copiedId, setCopiedId] = useState<number | null>(null)

  const reload = useCallback(() => {
    listClients().then((r) => setRoster(r.clients)).catch(() => setError('Could not load clients'))
  }, [])

  useEffect(reload, [reload])

  const toggle = async (entry: RosterEntry) => {
    const next = entry.relationship.status === 'active' ? 'paused' : 'active'
    try {
      await updateClient(entry.client.id, { status: next })
      reload()
    } catch {
      setError('Could not update status')
    }
  }

  const copyLink = async (entry: RosterEntry) => {
    try {
      await navigator.clipboard.writeText(intakeUrl(entry.relationship.intake_token))
      setCopiedId(entry.client.id)
      window.setTimeout(() => setCopiedId((id) => (id === entry.client.id ? null : id)), 2000)
    } catch {
      setError('Could not copy — your browser blocked clipboard access')
    }
  }

  const addButton = <Button icon={<PlusIcon className="h-4 w-4" />} onClick={() => setShowModal(true)}>Add Client</Button>
  const active = FILTERS.find((f) => f.id === filter) ?? FILTERS[0]
  const needle = query.trim().toLowerCase()
  const searched = (roster ?? []).filter((e) => !needle || e.client.full_name.toLowerCase().includes(needle) || e.client.email.toLowerCase().includes(needle))
  const visible = searched.filter(active.match)
  const summary = {
    prep: roster?.filter((e) => e.relationship.client_track === 'contest_prep').length ?? 0,
    due: roster?.filter((e) => e.payment?.days_until_renewal != null && e.payment.days_until_renewal <= 7).length ?? 0,
    intake: roster?.filter((e) => !e.relationship.intake_completed_at).length ?? 0,
  }

  return (
    <>
      <PageHeader
        title="Clients"
        description={roster ? `${roster.length} ${roster.length === 1 ? 'client' : 'clients'} on your roster` : 'Your roster'}
        actions={
          <>
            {roster && roster.length > 0 && (
              <SearchInput className="w-full sm:w-64 lg:w-72" label="Search clients" placeholder="Search name or email" value={query} onChange={setQuery} />
            )}
            {addButton}
          </>
        }
      />
      {error && <div className="mb-4"><Alert messages={[error]} /></div>}
      {roster === null && !error ? (
        <LoadingState />
      ) : roster?.length === 0 ? (
        <EmptyState
          icon={<UsersIcon />}
          title="No clients yet"
          description="Add your first client to get started. They'll receive a temporary password and an intake link."
          action={addButton}
        />
      ) : roster ? (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat variant="tile" label="Clients" value={roster.length} />
            <Stat variant="tile" label="Contest prep" value={summary.prep} hint={summary.prep > 0 ? 'Pinned first' : undefined} tone={summary.prep > 0 ? 'accent' : 'neutral'} />
            <Stat variant="tile" label="Renewals due" value={summary.due} hint="Next 7 days" tone={summary.due > 0 ? 'warning' : 'neutral'} />
            <Stat variant="tile" label="Intakes pending" value={summary.intake} tone={summary.intake > 0 ? 'warning' : 'neutral'} />
          </div>
          <div className="mb-4">
            <Pills<Filter>
              variant="segmented"
              label="Filter clients"
              value={filter}
              onChange={setFilter}
              options={FILTERS.map((f) => ({ id: f.id, label: f.label, count: searched.filter(f.match).length }))}
            />
          </div>
          {visible.length === 0 ? (
            <EmptyState icon={<UsersIcon />} title="No clients match" description={needle ? `No clients match “${query.trim()}”. Check the spelling or clear the search.` : 'Try a different filter.'} action={needle ? <Button variant="secondary" onClick={() => setQuery('')}>Clear search</Button> : undefined} />
          ) : (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
              {visible.map((e) => (
                <ClientCard
                  key={e.client.id}
                  entry={e}
                  copied={copiedId === e.client.id}
                  onView={() => navigate(`/trainer/clients/${e.client.id}`)}
                  onCopyLink={() => copyLink(e)}
                  onToggleStatus={() => toggle(e)}
                />
              ))}
            </ul>
          )}
        </>
      ) : null}
      {showModal && <AddClientModal onClose={() => setShowModal(false)} onCreated={reload} />}
    </>
  )
}
