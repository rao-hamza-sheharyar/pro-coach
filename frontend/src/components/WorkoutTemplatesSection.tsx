import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { deleteWorkoutTemplate, listWorkoutTemplates, type WorkoutTemplate } from '../lib/api'
import { Alert, Badge, Button, Card, DumbbellIcon, EmptyState, LoadingState, PageHeader, PencilIcon, PlusIcon, TrashIcon } from './ui'
import WorkoutTemplateForm from './WorkoutTemplateForm'

export default function WorkoutTemplatesSection() {
  const navigate = useNavigate()
  const [items, setItems] = useState<WorkoutTemplate[] | null>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<WorkoutTemplate | 'new' | null>(null)

  useEffect(() => {
    listWorkoutTemplates().then(setItems).catch(() => setError('Could not load workout templates'))
  }, [])

  const remove = async (t: WorkoutTemplate) => {
    if (!window.confirm(`Delete "${t.name}"?`)) return
    try {
      await deleteWorkoutTemplate(t.id)
      setItems((l) => l?.filter((x) => x.id !== t.id) ?? null)
    } catch {
      setError('Could not delete template')
    }
  }

  const onSaved = (t: WorkoutTemplate) => {
    setItems((l) => (l?.some((x) => x.id === t.id) ? l.map((x) => (x.id === t.id ? t : x)) : [...(l ?? []), t]))
    setEditing(null)
  }

  const newButton = <Button icon={<PlusIcon className="h-4 w-4" />} onClick={() => setEditing('new')}>New template</Button>

  return (
    <>
      <PageHeader title="Workout templates" description="Reusable sessions you can schedule for any client." actions={<><Button variant="secondary" onClick={() => navigate('/dashboard?tab=exercises')}>Browse exercise library</Button>{newButton}</>} />
      {error && <div className="mb-4"><Alert messages={[error]} /></div>}
      {items === null && !error ? (
        <LoadingState />
      ) : items?.length === 0 ? (
        <EmptyState icon={<DumbbellIcon />} title="No workout templates yet" description="Create a template once, then schedule it on any day." action={newButton} />
      ) : items ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {items.map((t) => (
            <li key={t.id}>
              <Card className="h-full space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words text-base font-semibold text-slate-900">{t.name}</h2>
                    {t.notes && <p className="mt-0.5 break-words text-sm text-slate-500">{t.notes}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button variant="ghost" size="icon" aria-label={`Edit ${t.name}`} onClick={() => setEditing(t)}><PencilIcon className="h-4 w-4" /></Button>
                    <Button variant="danger" size="icon" aria-label={`Delete ${t.name}`} onClick={() => remove(t)}><TrashIcon className="h-4 w-4" /></Button>
                  </div>
                </div>
                <Badge tone="accent">{t.exercises.length} {t.exercises.length === 1 ? 'exercise' : 'exercises'}</Badge>
                <ol className="divide-y divide-slate-100 text-sm">
                  {t.exercises.map((e, i) => (
                    <li key={e.id} className="flex items-baseline gap-3 py-1.5">
                      <span className="w-4 shrink-0 text-xs tabular-nums text-slate-400">{i + 1}</span>
                      <span className="min-w-0 flex-1 break-words text-slate-900">
                        {e.name}
                        {e.target_notes && <span className="block text-xs text-slate-500">{e.target_notes}</span>}
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-600">
                        {e.sets}×{e.reps}{e.rest_seconds != null && <span className="text-slate-400"> · {e.rest_seconds}s</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
      {editing && (
        <WorkoutTemplateForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={onSaved} />
      )}
    </>
  )
}
