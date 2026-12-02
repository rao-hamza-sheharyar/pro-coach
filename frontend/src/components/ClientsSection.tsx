import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listClients, updateClient, type RosterEntry } from '../lib/api'
import { formatDate } from '../lib/format'
import AddClientModal from './AddClientModal'
import { FeeStatusBadge, TrackBadges } from './clients/ClientBadges'
import { showCountdown } from './clients/countdown'
import StatusBadge from './StatusBadge'
import { Alert, Avatar, Button, EmptyState, LoadingState, PageHeader, Pills, PlusIcon, SearchInput, Stat, UsersIcon } from './ui'

type Filter = 'all' | 'contest_prep' | 'natural' | 'enhanced' | 'general_fitness'

const FILTERS: { id: Filter; label: string; match: (e: RosterEntry) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'contest_prep', label: 'Contest prep', match: (e) => e.relationship.client_track === 'contest_prep' },
  { id: 'natural', label: 'Natural', match: (e) => e.relationship.client_track === 'contest_prep' && e.relationship.prep_category === 'natural' },
  { id: 'enhanced', label: 'Enhanced', match: (e) => e.relationship.client_track === 'contest_prep' && e.relationship.prep_category === 'enhanced' },
  { id: 'general_fitness', label: 'General fitness', match: (e) => e.relationship.client_track === 'general_fitness' },
]

export default function ClientsSection() {
  const [roster, setRoster] = useState<RosterEntry[] | null>(null)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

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

  const addButton = <Button icon={<PlusIcon className="h-4 w-4" />} onClick={() => setShowModal(true)}>Add client</Button>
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
            <div className="relative overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <table className="w-full min-w-[34rem] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Client</th>
                    <th scope="col" className="hidden px-4 py-3 md:table-cell">Track</th>
                    <th scope="col" className="hidden px-4 py-3 lg:table-cell">Show date</th>
                    <th scope="col" className="px-4 py-3">Fee status</th>
                    <th scope="col" className="hidden px-4 py-3 sm:table-cell">Status</th>
                    <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((e) => {
                    const prep = e.relationship.client_track === 'contest_prep'
                    return (
                      <tr key={e.client.id} onClick={() => navigate(`/trainer/clients/${e.client.id}`)} className="cursor-pointer transition-colors hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar name={e.client.full_name} size="md" />
                            <div className="min-w-0">
                              <Link to={`/trainer/clients/${e.client.id}`} onClick={(ev) => ev.stopPropagation()} className="-my-1.5 block truncate py-1.5 font-semibold text-slate-950 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
                                {e.client.full_name}
                              </Link>
                              <p className="truncate text-[13px] text-slate-500">{e.client.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-4 py-3 md:table-cell"><div className="flex flex-wrap gap-1.5"><TrackBadges rel={e.relationship} /></div></td>
                        <td className="hidden px-4 py-3 tabular-nums text-slate-700 lg:table-cell">
                          {prep ? (e.relationship.show_date ? <>{formatDate(e.relationship.show_date)}<span className="block text-xs text-slate-500">{showCountdown(e.relationship).label}</span></> : 'TBD') : '—'}
                        </td>
                        <td className="px-4 py-3"><FeeStatusBadge payment={e.payment} /></td>
                        <td className="hidden px-4 py-3 sm:table-cell"><StatusBadge status={e.relationship.status} /></td>
                        <td className="px-4 py-3 text-right">
                          {e.relationship.status !== 'archived' && (
                            <Button size="sm" variant="ghost" onClick={(ev) => { ev.stopPropagation(); void toggle(e) }}>
                              {e.relationship.status === 'active' ? 'Pause' : 'Activate'}
                            </Button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
      {showModal && <AddClientModal onClose={() => setShowModal(false)} onCreated={reload} />}
    </>
  )
}
