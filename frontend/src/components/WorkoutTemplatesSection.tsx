import { useEffect, useState } from 'react'
import { deleteWorkoutTemplate, listWorkoutTemplates, type WorkoutTemplate } from '../lib/api'
import { primaryBtn } from './formStyles'
import WorkoutTemplateForm from './WorkoutTemplateForm'

export default function WorkoutTemplatesSection() {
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

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Workout templates</h2>
        <button onClick={() => setEditing('new')} className={primaryBtn}>New template</button>
      </div>
      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {items === null ? <p>Loading…</p> : items.length === 0 ? (
        <p className="text-gray-500">No workout templates yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((t) => (
            <li key={t.id} className="rounded border p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-medium">{t.name}</h3>
                  {t.notes && <p className="text-sm text-gray-500">{t.notes}</p>}
                </div>
                <div className="flex gap-3 text-sm">
                  <button onClick={() => setEditing(t)} className="text-indigo-600 hover:underline">Edit</button>
                  <button onClick={() => remove(t)} className="text-red-600 hover:underline">Delete</button>
                </div>
              </div>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                {t.exercises.map((e) => (
                  <li key={e.id}>
                    {e.name} — {e.sets}×{e.reps}{e.rest_seconds != null && `, rest ${e.rest_seconds}s`}
                    {e.target_notes && <span className="text-gray-500"> ({e.target_notes})</span>}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <WorkoutTemplateForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={onSaved} />
      )}
    </section>
  )
}
