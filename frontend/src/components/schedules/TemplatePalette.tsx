import type { MealPlanTemplate, WorkoutTemplate } from '../../lib/api'
import { Card, CardHeader, cx } from '../ui'
import { PICK_MIME, kindStyles, type Pick } from './types'

interface Props {
  workouts: WorkoutTemplate[]
  mealPlans: MealPlanTemplate[]
  selected: Pick | null
  onSelect: (pick: Pick | null) => void
}

const same = (a: Pick | null, b: Pick) => a?.kind === b.kind && a?.templateId === b.templateId

export default function TemplatePalette({ workouts, mealPlans, selected, onSelect }: Props) {
  const chip = (pick: Pick) => (
    <li key={`${pick.kind}-${pick.templateId ?? 'photo'}`} className="min-w-0 max-w-full lg:w-full">
      <button
        type="button"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(PICK_MIME, JSON.stringify(pick))
          e.dataTransfer.effectAllowed = 'copy'
        }}
        onClick={() => onSelect(same(selected, pick) ? null : pick)}
        aria-pressed={same(selected, pick)}
        className={cx(
          'w-full cursor-grab truncate rounded-lg px-3 py-1.5 text-left text-sm ring-1 ring-inset transition-colors active:cursor-grabbing',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
          same(selected, pick) ? `${kindStyles[pick.kind].chip} font-medium ring-2` : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50',
        )}
      >
        {pick.name}
      </button>
    </li>
  )

  const group = (title: string, picks: Pick[], empty: string) => (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h4>
      {picks.length === 0 ? <p className="text-sm text-slate-400">{empty}</p> : <ul className="flex flex-wrap gap-2 lg:flex-col">{picks.map(chip)}</ul>}
    </div>
  )

  return (
    <aside aria-label="Templates">
      <Card>
        <CardHeader title="Templates" description="Click one, then a day — or drag it onto a day." />
        <div className="space-y-4">
          {group('Workouts', workouts.map((t) => ({ kind: 'workout' as const, templateId: t.id, name: t.name })), 'No workout templates yet.')}
          {group('Meal plans', mealPlans.map((t) => ({ kind: 'meal_plan' as const, templateId: t.id, name: t.name })), 'No meal plan templates yet.')}
          {group('Photos', [{ kind: 'photo', name: 'Photo check-in' }], '')}
        </div>
      </Card>
    </aside>
  )
}
