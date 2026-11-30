import { useState, type FormEvent } from 'react'
import { ApiError, saveWorkoutTemplate, type WorkoutTemplate } from '../lib/api'
import { toIntOrNull, toStr } from '../lib/formValues'
import { Alert, ArrowDownIcon, ArrowUpIcon, Button, Field, Input, Modal, ModalFooter, PlusIcon, Textarea, XIcon } from './ui'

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
    <Modal size="lg" title={`${initial ? 'Edit' : 'New'} workout template`} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-5">
        <Alert messages={errors} />
        <Field label="Template name"><Input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Notes"><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Exercises</h3>
          {rows.map((r, i) => (
            <div key={i} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-1.5">
                <span className="w-5 shrink-0 text-center text-xs tabular-nums text-slate-400">{i + 1}</span>
                <Field label="Exercise name" hideLabel className="flex-1">
                  <Input placeholder="Exercise name" required value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} />
                </Field>
                <Button variant="ghost" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUpIcon className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDownIcon className="h-4 w-4" /></Button>
                <Button variant="danger" size="icon" aria-label="Remove exercise" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}><XIcon className="h-4 w-4" /></Button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Field label="Sets" hideLabel><Input className="tabular-nums" type="number" min="1" inputMode="numeric" placeholder="Sets" required value={r.sets} onChange={(e) => setRow(i, { sets: e.target.value })} /></Field>
                <Field label="Reps" hideLabel><Input className="tabular-nums" placeholder="Reps (8-10)" required value={r.reps} onChange={(e) => setRow(i, { reps: e.target.value })} /></Field>
                <Field label="Rest (seconds)" hideLabel><Input className="tabular-nums" type="number" min="0" inputMode="numeric" placeholder="Rest (s)" value={r.rest} onChange={(e) => setRow(i, { rest: e.target.value })} /></Field>
              </div>
              <Field label="Exercise notes" hideLabel><Input placeholder="Notes" value={r.notes} onChange={(e) => setRow(i, { notes: e.target.value })} /></Field>
            </div>
          ))}
          <Button variant="secondary" size="sm" icon={<PlusIcon className="h-4 w-4" />} onClick={() => setRows([...rows, blank()])}>Add exercise</Button>
        </div>

        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{loading ? 'Saving…' : 'Save'}</Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}
