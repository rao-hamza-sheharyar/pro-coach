import { useState, type FormEvent } from 'react'
import { ApiError, saveWorkoutTemplate, type WorkoutTemplate } from '../lib/api'
import ErrorList from './ErrorList'
import { inputCls, primaryBtn, secondaryBtn, toIntOrNull, toStr } from './formStyles'
import Modal from './Modal'

interface Row { name: string; sets: string; reps: string; rest: string; notes: string }
const blank = (): Row => ({ name: '', sets: '3', reps: '', rest: '', notes: '' })

export default function WorkoutTemplateForm({ initial, onClose, onSaved }: {
  initial?: WorkoutTemplate
  onClose: () => void
  onSaved: (t: WorkoutTemplate) => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [rows, setRows] = useState<Row[]>(
    initial?.exercises.map((e) => ({
      name: e.name, sets: toStr(e.sets), reps: e.reps, rest: toStr(e.rest_seconds), notes: e.target_notes ?? '',
    })) ?? [blank()],
  )
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const setRow = (i: number, patch: Partial<Row>) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= rows.length) return
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]]
    setRows(next)
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrors([])
    try {
      const saved = await saveWorkoutTemplate(
        {
          name, notes: notes || null,
          exercises: rows.map((r) => ({
            name: r.name, sets: toIntOrNull(r.sets), reps: r.reps, rest_seconds: toIntOrNull(r.rest), target_notes: r.notes || null,
          })),
        },
        initial?.id,
      )
      onSaved(saved)
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal>
      <form onSubmit={onSubmit} className="space-y-4">
        <h2 className="text-xl font-semibold">{initial ? 'Edit' : 'New'} workout template</h2>
        <ErrorList errors={errors} />
        <input className={inputCls} placeholder="Template name" required value={name} onChange={(e) => setName(e.target.value)} />
        <textarea className={inputCls} placeholder="Notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="space-y-3">
          <h3 className="font-medium">Exercises</h3>
          {rows.map((r, i) => (
            <div key={i} className="space-y-2 rounded border p-3">
              <div className="flex gap-2">
                <input className={inputCls} placeholder="Exercise name" required value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} />
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className={secondaryBtn}>↑</button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className={secondaryBtn}>↓</button>
                <button type="button" aria-label="Remove exercise" onClick={() => setRows(rows.filter((_, idx) => idx !== i))} className={secondaryBtn}>✕</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input className={inputCls} type="number" min="1" placeholder="Sets" required value={r.sets} onChange={(e) => setRow(i, { sets: e.target.value })} />
                <input className={inputCls} placeholder="Reps (e.g. 8-10)" required value={r.reps} onChange={(e) => setRow(i, { reps: e.target.value })} />
                <input className={inputCls} type="number" min="0" placeholder="Rest (sec)" value={r.rest} onChange={(e) => setRow(i, { rest: e.target.value })} />
              </div>
              <input className={inputCls} placeholder="Notes" value={r.notes} onChange={(e) => setRow(i, { notes: e.target.value })} />
            </div>
          ))}
          <button type="button" onClick={() => setRows([...rows, blank()])} className={secondaryBtn}>+ Add exercise</button>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondaryBtn}>Cancel</button>
          <button disabled={loading} className={primaryBtn}>{loading ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  )
}
