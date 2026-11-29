import { useEffect, useState } from 'react'
import { deleteMealPlanTemplate, listMealPlanTemplates, type MealPlanTemplate } from '../lib/api'
import { primaryBtn } from './formStyles'
import MealPlanTemplateForm from './MealPlanTemplateForm'

const macroLine = (t: MealPlanTemplate) =>
  [
    t.daily_calories != null && `${t.daily_calories} kcal`,
    t.protein_g != null && `P ${t.protein_g}g`,
    t.carbs_g != null && `C ${t.carbs_g}g`,
    t.fats_g != null && `F ${t.fats_g}g`,
  ].filter(Boolean).join(' · ')

export default function MealPlanTemplatesSection() {
  const [items, setItems] = useState<MealPlanTemplate[] | null>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<MealPlanTemplate | 'new' | null>(null)

  useEffect(() => {
    listMealPlanTemplates().then(setItems).catch(() => setError('Could not load meal plan templates'))
  }, [])

  const remove = async (t: MealPlanTemplate) => {
    if (!window.confirm(`Delete "${t.name}"?`)) return
    try {
      await deleteMealPlanTemplate(t.id)
      setItems((l) => l?.filter((x) => x.id !== t.id) ?? null)
    } catch {
      setError('Could not delete template')
    }
  }

  const onSaved = (t: MealPlanTemplate) => {
    setItems((l) => (l?.some((x) => x.id === t.id) ? l.map((x) => (x.id === t.id ? t : x)) : [...(l ?? []), t]))
    setEditing(null)
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Meal plan templates</h2>
        <button onClick={() => setEditing('new')} className={primaryBtn}>New template</button>
      </div>
      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {items === null ? <p>Loading…</p> : items.length === 0 ? (
        <p className="text-gray-500">No meal plan templates yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((t) => (
            <li key={t.id} className="rounded border p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-medium">{t.name}</h3>
                  {macroLine(t) && <p className="text-sm text-gray-600">{macroLine(t)}</p>}
                  {t.notes && <p className="text-sm text-gray-500">{t.notes}</p>}
                </div>
                <div className="flex gap-3 text-sm">
                  <button onClick={() => setEditing(t)} className="text-indigo-600 hover:underline">Edit</button>
                  <button onClick={() => remove(t)} className="text-red-600 hover:underline">Delete</button>
                </div>
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {t.meal_slots.map((s) => (
                  <li key={s.id}>
                    <span className="font-mono text-gray-500">{s.scheduled_time ?? '--:--'}</span> <strong>{s.title}</strong> — {s.items_summary}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <MealPlanTemplateForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={onSaved} />
      )}
    </section>
  )
}
