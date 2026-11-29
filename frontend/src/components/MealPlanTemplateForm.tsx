import { useState, type FormEvent } from 'react'
import { ApiError, saveMealPlanTemplate, type MealPlanTemplate } from '../lib/api'
import ErrorList from './ErrorList'
import { inputCls, primaryBtn, secondaryBtn, toIntOrNull, toStr } from './formStyles'
import Modal from './Modal'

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

  return (
    <Modal>
      <form onSubmit={onSubmit} className="space-y-4">
        <h2 className="text-xl font-semibold">{initial ? 'Edit' : 'New'} meal plan template</h2>
        <ErrorList errors={errors} />
        <input className={inputCls} placeholder="Template name" required value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <input className={inputCls} type="number" min="0" placeholder="Calories" value={macros.calories} onChange={setMacro('calories')} />
          <input className={inputCls} type="number" min="0" placeholder="Protein (g)" value={macros.protein} onChange={setMacro('protein')} />
          <input className={inputCls} type="number" min="0" placeholder="Carbs (g)" value={macros.carbs} onChange={setMacro('carbs')} />
          <input className={inputCls} type="number" min="0" placeholder="Fats (g)" value={macros.fats} onChange={setMacro('fats')} />
        </div>
        <textarea className={inputCls} placeholder="Notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="space-y-3">
          <h3 className="font-medium">Meal slots</h3>
          {rows.map((r, i) => (
            <div key={i} className="space-y-2 rounded border p-3">
              <div className="flex gap-2">
                <input className={inputCls} placeholder="Title (e.g. Breakfast)" required value={r.title} onChange={(e) => setRow(i, { title: e.target.value })} />
                <input className="rounded border border-gray-300 px-3 py-2" type="time" aria-label="Time" value={r.time} onChange={(e) => setRow(i, { time: e.target.value })} />
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className={secondaryBtn}>↑</button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className={secondaryBtn}>↓</button>
                <button type="button" aria-label="Remove slot" onClick={() => setRows(rows.filter((_, idx) => idx !== i))} className={secondaryBtn}>✕</button>
              </div>
              <textarea className={inputCls} rows={2} placeholder="Meal items" required value={r.items} onChange={(e) => setRow(i, { items: e.target.value })} />
            </div>
          ))}
          <button type="button" onClick={() => setRows([...rows, blank()])} className={secondaryBtn}>+ Add meal slot</button>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondaryBtn}>Cancel</button>
          <button disabled={loading} className={primaryBtn}>{loading ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  )
}
