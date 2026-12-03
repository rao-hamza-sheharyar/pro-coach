import { Button, Card } from '../ui'

interface Props {
  week: number
  total: number
  onRepeatNext: () => void
  onRepeatAll: () => void
  onManual: () => void
}

/** Asked after a week is built: copy it forward or design the next week by hand. */
export default function DecisionStep({ week, total, onRepeatNext, onRepeatAll, onManual }: Props) {
  const remaining = total - week
  return (
    <Card tone="highlight" className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-950">Week {week} is ready</h2>
        <p className="mt-1 text-sm text-slate-600">
          {remaining} {remaining === 1 ? 'week' : 'weeks'} left to plan. Repeat this week to save time, or design Week {week + 1} yourself.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
        <Button onClick={onRepeatNext}>Repeat into Week {week + 1}</Button>
        {remaining > 1 && <Button variant="secondary" onClick={onRepeatAll}>Repeat into all {remaining} remaining weeks</Button>}
        <Button variant="secondary" onClick={onManual}>Design Week {week + 1} manually</Button>
      </div>
    </Card>
  )
}
