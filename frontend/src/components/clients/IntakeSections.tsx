import type { ReactNode } from 'react'
import type { Intake } from '../../lib/api'
import { Card, CardHeader, Stat, cx, panelTones, type PanelTone } from '../ui'

const dash = '—'

function Note({ title, tone, children }: { title: string; tone: PanelTone; children: string | null }) {
  const t = panelTones[children ? tone : 'neutral']
  return (
    <div className={cx('min-w-0 rounded-lg border p-3', t.box)}>
      <p className={cx('text-[11px] font-semibold uppercase tracking-wide', t.label)}>{title}</p>
      {children ? (
        <p className={cx('mt-1 whitespace-pre-wrap break-words text-sm font-medium leading-5', t.value)}>{children}</p>
      ) : (
        <p className="mt-1 text-sm text-slate-500">None reported</p>
      )}
    </div>
  )
}

function TimelineRow({ label, time }: { label: string; time: string }) {
  return (
    <li className="relative flex items-center justify-between gap-3 pb-3 pl-5 last:pb-0">
      <span className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-indigo-600 ring-4 ring-indigo-100" aria-hidden="true" />
      <span className="text-sm text-slate-600">{label}</span>
      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-sm font-semibold tabular-nums text-indigo-950 ring-1 ring-inset ring-indigo-200">{time}</span>
    </li>
  )
}

function DaysDots({ days }: { days: number }) {
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`${days} of 7 days`}>
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} className={cx('h-2 w-2 rounded-full', i < days ? 'bg-indigo-600' : 'bg-indigo-200')} />
      ))}
    </span>
  )
}

interface Compact { compact?: boolean }

function Section({ title, description, children, compact }: { title: string; description?: string; children: ReactNode } & Compact) {
  if (compact) {
    return (
      <section className="min-w-0 space-y-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
        {children}
      </section>
    )
  }
  return (
    <Card>
      <CardHeader title={title} description={description} />
      {children}
    </Card>
  )
}

export function TrainingCard({ intake, compact }: { intake: Intake } & Compact) {
  const days = intake.training_days_per_week
  return (
    <Section title="Training" compact={compact}>
      <div className="space-y-2">
        <div className={cx('rounded-lg border p-3', panelTones.accent.box)}>
          <p className={cx('text-[11px] font-semibold uppercase tracking-wide', panelTones.accent.label)}>Primary goal</p>
          <p className={cx('mt-1 break-words text-[15px] font-semibold leading-5', panelTones.accent.value)}>{intake.primary_goal ?? dash}</p>
        </div>
        <div className={cx('grid gap-2', !compact && 'sm:grid-cols-2')}>
          <Stat tone="accent" label="Days per week" value={<span className="flex items-center gap-2">{days ?? dash}{days != null && <DaysDots days={days} />}</span>} />
          <Stat tone="accent" label="Workout window" value={intake.preferred_workout_time ?? dash} />
        </div>
      </div>
    </Section>
  )
}

export function BodyMetrics({ intake, compact }: { intake: Intake } & Compact) {
  const sex = intake.sex ? intake.sex.charAt(0).toUpperCase() + intake.sex.slice(1) : dash
  return (
    <Section title="Body metrics" compact={compact}>
      <div className={cx('grid grid-cols-2 gap-2', !compact && 'sm:grid-cols-5')}>
        <Stat tone="info" label="Age" value={intake.age ?? dash} />
        <Stat tone="info" label="Sex" value={sex} />
        <Stat tone="info" label="Height" value={intake.height_cm != null ? `${intake.height_cm} cm` : dash} />
        <Stat tone="info" label="Weight" value={intake.weight_kg != null ? `${intake.weight_kg} kg` : dash} />
        <Stat tone="info" className={cx('col-span-2', !compact && 'sm:col-span-1')} label="Body fat" value={intake.body_fat_percent != null ? `${intake.body_fat_percent}%` : dash} />
      </div>
    </Section>
  )
}

export function DailyClock({ intake, compact }: { intake: Intake } & Compact) {
  const times: [string, string | null][] = [
    ['Wake up', intake.wake_time],
    ['Breakfast', intake.breakfast_time],
    ['Lunch', intake.lunch_time],
    ['Dinner', intake.dinner_time],
    ['Bed time', intake.sleep_time],
  ]
  const timeline = times.filter((m): m is [string, string] => m[1] != null)
  return (
    <Section title="Daily clock" description="Typical times, in the client's own words." compact={compact}>
      <div className={cx('grid gap-4', !compact && 'sm:grid-cols-2')}>
        {timeline.length > 0 ? (
          <ul className="relative border-l border-indigo-200 pl-0.5 pt-1">{timeline.map(([l, t]) => <TimelineRow key={l} label={l} time={t} />)}</ul>
        ) : (
          <p className="text-sm text-slate-500">No times provided</p>
        )}
        <Note title="Work schedule" tone="neutral">{intake.work_schedule}</Note>
      </div>
    </Section>
  )
}

export function Guardrails({ intake, compact }: { intake: Intake } & Compact) {
  return (
    <Section title="Injuries & dietary guardrails" compact={compact}>
      <div className={cx('grid gap-2', !compact && 'sm:grid-cols-2')}>
        <Note title="Injuries" tone="warning">{intake.injuries_notes}</Note>
        <Note title="Dietary notes" tone="success">{intake.dietary_notes}</Note>
      </div>
    </Section>
  )
}

export function PastHistory({ intake, compact }: { intake: Intake } & Compact) {
  const body = (
    <>
      {intake.past_history_summary ? (
        <blockquote className="whitespace-pre-wrap break-words rounded-lg border-l-4 border-indigo-600 bg-white py-2.5 pl-4 pr-3 text-sm leading-6 text-slate-950">
          {intake.past_history_summary}
        </blockquote>
      ) : (
        <p className="text-sm text-slate-500">Nothing provided</p>
      )}
    </>
  )
  if (compact) {
    return (
      <section className="min-w-0 space-y-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Past history</h3>
        {body}
      </section>
    )
  }
  return (
    <Card tone="highlight">
      <CardHeader title="Past history" description="Training and diet background." />
      {body}
    </Card>
  )
}

/** Whole intake stacked in one column, sized for the client sidebar. */
export function IntakeSummary({ intake }: { intake: Intake }) {
  return (
    <Card>
      <CardHeader title="Intake" description="Baseline details from the client's form." />
      <div className="space-y-5">
        <TrainingCard intake={intake} compact />
        <BodyMetrics intake={intake} compact />
        <DailyClock intake={intake} compact />
        <Guardrails intake={intake} compact />
        <PastHistory intake={intake} compact />
      </div>
    </Card>
  )
}
