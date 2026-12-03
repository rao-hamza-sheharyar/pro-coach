import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GIF_ATTRIBUTION, humanize, type Exercise } from '../../lib/exercisesApi'
import { Alert, Badge, Button, DumbbellIcon, EmptyState, LoadingState, PageHeader } from '../ui'
import ExerciseFilterBar from './ExerciseFilterBar'
import ExerciseMedia from './ExerciseMedia'
import ExerciseModal from './ExerciseModal'
import { useExerciseSearch } from './useExerciseSearch'

export default function ExerciseLibrary() {
  const navigate = useNavigate()
  const search = useExerciseSearch()
  const { items, error, filtered, reset } = search
  const [open, setOpen] = useState<Exercise | null>(null)

  return (
    <>
      <PageHeader
        title="Exercise library"
        description="Browse demonstrations by muscle group and equipment, then build them into your workout templates."
        actions={<Button variant="secondary" onClick={() => navigate('/dashboard?tab=workouts')}>Workout templates</Button>}
      />
      <ExerciseFilterBar search={search} className="mb-5" />
      {error && <div className="mb-4"><Alert messages={[error]} /></div>}
      {items === null && !error ? (
        <LoadingState />
      ) : items?.length === 0 ? (
        <EmptyState
          icon={<DumbbellIcon />}
          title={filtered ? 'No exercises match' : 'Your exercise library is empty'}
          description={filtered ? 'Try a different search or clear your filters.' : 'Run the exercise import to add demonstrations to your library.'}
          action={filtered ? <Button variant="secondary" onClick={reset}>Clear filters</Button> : undefined}
        />
      ) : items ? (
        <>
          <p className="mb-3 text-sm text-slate-600" aria-live="polite">{items.length} {items.length === 1 ? 'exercise' : 'exercises'}</p>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {items.map((e) => (
              <li key={e.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => setOpen(e)}
                  className="flex h-full w-full min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-150 hover:-translate-y-px hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <ExerciseMedia exercise={e} />
                  <span className="block min-w-0 break-words text-sm font-semibold leading-5 text-slate-950">{e.name}</span>
                  <span className="mt-auto flex flex-wrap gap-1.5">
                    {e.sub_part && <Badge tone="accent">{humanize(e.sub_part)}</Badge>}
                    {e.equipment && <Badge>{humanize(e.equipment)}</Badge>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-slate-500">Exercise demonstrations {GIF_ATTRIBUTION}</p>
        </>
      ) : null}
      {open && <ExerciseModal exercise={open} onClose={() => setOpen(null)} />}
    </>
  )
}
