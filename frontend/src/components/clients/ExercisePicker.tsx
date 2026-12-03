import { GIF_ATTRIBUTION, humanize, type Exercise } from '../../lib/exercisesApi'
import ExerciseFilterBar from '../exercises/ExerciseFilterBar'
import ExerciseMedia from '../exercises/ExerciseMedia'
import { useExerciseSearch } from '../exercises/useExerciseSearch'
import { Alert, Badge, Button, EmptyState, LoadingState, Modal, PlusIcon, SearchIcon } from '../ui'

interface Props {
  dayTitle: string
  /** How many exercises were added since the picker opened. */
  added: number
  /** Exercise id -> times already in this day, so the list can flag them. */
  inDay: Record<number, number>
  /** Total exercises currently in this day. */
  dayTotal: number
  onAdd: (exercise: Exercise) => void
  onClose: () => void
}

/** Searchable exercise browser; stays open so several exercises can be added in one go. */
export default function ExercisePicker({ dayTitle, added, inDay, dayTotal, onAdd, onClose }: Props) {
  const search = useExerciseSearch()
  const { items, error, filtered, reset } = search

  return (
    <Modal
      size="xl"
      title="Add exercises"
      description={`Adding to ${dayTitle || 'this day'}`}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 break-words text-sm text-slate-700" aria-live="polite">
            {added === 0 ? 'Nothing added yet' : `${added} added`} · {dayTotal} in {dayTitle || 'this day'}
          </p>
          <Button className="w-full sm:w-auto" onClick={onClose}>Done</Button>
        </div>
      }
    >
      <div className="space-y-4 pb-4">
        <ExerciseFilterBar search={search} />
        {error && <Alert messages={[error]} />}
        {items === null && !error ? (
          <LoadingState />
        ) : items?.length === 0 ? (
          <EmptyState
            icon={<SearchIcon />}
            title="No exercises match"
            description="Try a different search or clear your filters."
            action={filtered ? <Button variant="secondary" onClick={reset}>Clear filters</Button> : undefined}
          />
        ) : items ? (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {items.map((e) => (
              <li key={e.id} className="flex min-w-0 items-center gap-3 p-2.5 sm:p-3">
                <ExerciseMedia exercise={e} className="w-16 shrink-0 sm:w-20" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="break-words text-sm font-semibold leading-5 text-slate-950">{e.name}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {e.sub_part && <Badge tone="accent">{humanize(e.sub_part)}</Badge>}
                    {e.equipment && <Badge>{humanize(e.equipment)}</Badge>}
                    {inDay[e.id] > 0 && <Badge tone="success" emphasis="solid">Added{inDay[e.id] > 1 ? ` ×${inDay[e.id]}` : ''}</Badge>}
                  </div>
                </div>
                <Button size="sm" variant={inDay[e.id] > 0 ? 'ghost' : 'secondary'} icon={<PlusIcon className="h-4 w-4" />} aria-label={`Add ${e.name}`} onClick={() => onAdd(e)}>
                  {inDay[e.id] > 0 ? 'Add again' : 'Add'}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-xs text-slate-500">Exercise demonstrations {GIF_ATTRIBUTION}</p>
      </div>
    </Modal>
  )
}
