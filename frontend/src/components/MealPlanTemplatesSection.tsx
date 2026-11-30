import { useEffect, useState } from 'react'
import { deleteMealPlanTemplate, listMealPlanTemplates, type MealPlanTemplate } from '../lib/api'
import MealPlanTemplateForm from './MealPlanTemplateForm'
import { Alert, Badge, Button, Card, EmptyState, LoadingState, PageHeader, PencilIcon, PlusIcon, TrashIcon, UtensilsIcon } from './ui'

function Macros({ t }: { t: MealPlanTemplate }) {
  const stats: [string, number | null, string][] = [
    ['Calories', t.daily_calories, 'kcal'], ['Protein', t.protein_g, 'g'], ['Carbs', t.carbs_g, 'g'], ['Fats', t.fats_g, 'g'],
  ]
  const present = stats.filter(([, v]) => v != null)
  if (present.length === 0) return null
  return (
    <dl className="grid grid-cols-4 gap-2">
      {present.map(([label, value, unit]) => (
        <div key={label} className="rounded-lg bg-slate-50 px-2 py-1.5 text-center">
          <dt className="text-[11px] text-slate-500">{label}</dt>
          <dd className="text-sm font-semibold tabular-nums text-slate-900">{value}<span className="ml-0.5 text-[11px] font-normal text-slate-500">{unit}</span></dd>
        </div>
      ))}
    </dl>
  )
}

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

  const newButton = <Button icon={<PlusIcon className="h-4 w-4" />} onClick={() => setEditing('new')}>New template</Button>

  return (
    <>
      <PageHeader title="Meal plan templates" description="Daily nutrition targets and timed meals, ready to schedule." actions={newButton} />
      {error && <div className="mb-4"><Alert messages={[error]} /></div>}
      {items === null && !error ? (
        <LoadingState />
      ) : items?.length === 0 ? (
        <EmptyState icon={<UtensilsIcon />} title="No meal plan templates yet" description="Set macros and meal times once, then reuse them." action={newButton} />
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
                <Macros t={t} />
                <Badge tone="success">{t.meal_slots.length} {t.meal_slots.length === 1 ? 'meal' : 'meals'}</Badge>
                <ul className="divide-y divide-slate-100 text-sm">
                  {t.meal_slots.map((s) => (
                    <li key={s.id} className="flex gap-3 py-1.5">
                      <span className="w-11 shrink-0 tabular-nums text-slate-500">{s.scheduled_time ?? '--:--'}</span>
                      <span className="min-w-0 break-words"><span className="font-medium text-slate-900">{s.title}</span> <span className="text-slate-600">— {s.items_summary}</span></span>
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
      {editing && (
        <MealPlanTemplateForm initial={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={onSaved} />
      )}
    </>
  )
}
