import { useState, type FormEvent } from 'react'
import { ApiError, saveMealPlanTemplate, type MealPlanTemplate } from '../lib/api'
import { toIntOrNull, toStr } from '../lib/formValues'
import { Alert, ArrowDownIcon, ArrowUpIcon, Button, Field, Input, Modal, ModalFooter, PlusIcon, Textarea, XIcon } from './ui'

interface Row { title: string; time: string; items: string }
const blank = (): Row => ({ title: '', time: '', items: '' })

export default function MealPlanTemplateForm({ initial, onClose, onSaved }: {
  initial?: MealPlanTemplate
  onClose: () => void
  onSaved: (t: MealPlanTemplate) => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [macros, setMacros] = useState({
    calories: toStr(initial?.daily_calories), protein: toStr(initial?.protein_g),
    carbs: toStr(initial?.carbs_g), fats: toStr(initial?.fats_g),
  })
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [rows, setRows] = useState<Row[]>(
    initial?.meal_slots.map((s) => ({ title: s.title, time: s.scheduled_time ?? '', items: s.items_summary })) ?? [blank()],
  )
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const setRow = (i: number, patch: Partial<Row>) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  const setMacro = (k: keyof typeof macros) => (e: { target: { value: string } }) => setMacros({ ...macros, [k]: e.target.value })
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
      const saved = await saveMealPlanTemplate(
        {
          name, notes: notes || null,
          daily_calories: toIntOrNull(macros.calories), protein_g: toIntOrNull(macros.protein),
          carbs_g: toIntOrNull(macros.carbs), fats_g: toIntOrNull(macros.fats),
          meal_slots: rows.map((r) => ({ title: r.title, scheduled_time: r.time || null, items_summary: r.items })),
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

  const macroField = (label: string, key: keyof typeof macros) => (
    <Field label={label}>
      <Input className="tabular-nums" type="number" min="0" inputMode="numeric" value={macros[key]} onChange={setMacro(key)} />
    </Field>
  )

  return (
    <Modal size="lg" title={`${initial ? 'Edit' : 'New'} meal plan template`} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-5">
        <Alert messages={errors} />
        <Field label="Template name"><Input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {macroField('Calories', 'calories')}
          {macroField('Protein (g)', 'protein')}
          {macroField('Carbs (g)', 'carbs')}
          {macroField('Fats (g)', 'fats')}
        </div>
        <Field label="Notes"><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Meal slots</h3>
          {rows.map((r, i) => (
            <div key={i} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-1.5">
                <Field label="Title" hideLabel className="flex-1">
                  <Input placeholder="Title (e.g. Breakfast)" required value={r.title} onChange={(e) => setRow(i, { title: e.target.value })} />
                </Field>
                <Field label="Time" hideLabel className="w-28 shrink-0">
                  <Input className="tabular-nums" type="time" value={r.time} onChange={(e) => setRow(i, { time: e.target.value })} />
                </Field>
              </div>
              <Field label="Meal items" hideLabel>
                <Textarea rows={2} placeholder="Meal items" required value={r.items} onChange={(e) => setRow(i, { items: e.target.value })} />
              </Field>
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUpIcon className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDownIcon className="h-4 w-4" /></Button>
                <Button variant="danger" size="icon" aria-label="Remove slot" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}><XIcon className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
          <Button variant="secondary" size="sm" icon={<PlusIcon className="h-4 w-4" />} onClick={() => setRows([...rows, blank()])}>Add meal slot</Button>
        </div>

        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{loading ? 'Saving…' : 'Save'}</Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}
