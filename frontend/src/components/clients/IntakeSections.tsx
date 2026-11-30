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

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      {children}
    </Card>
  )
}

export function TrainingCard({ intake }: { intake: Intake }) {
  const days = intake.training_days_per_week
  return (
    <Section title="Training">
      <div className="space-y-2">
        <div className={cx('rounded-lg border p-3', panelTones.accent.box)}>
          <p className={cx('text-[11px] font-semibold uppercase tracking-wide', panelTones.accent.label)}>Primary goal</p>
          <p className={cx('mt-1 break-words text-[15px] font-semibold leading-5', panelTones.accent.value)}>{intake.primary_goal ?? dash}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Stat tone="accent" label="Days per week" value={<span className="flex items-center gap-2">{days ?? dash}{days != null && <DaysDots days={days} />}</span>} />
          <Stat tone="accent" label="Workout window" value={intake.preferred_workout_time ?? dash} />
        </div>
      </div>
    </Section>
  )
}

export function BodyMetrics({ intake }: { intake: Intake }) {
  const sex = intake.sex ? intake.sex.charAt(0).toUpperCase() + intake.sex.slice(1) : dash
  return (
    <Section title="Body metrics">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Stat tone="info" label="Age" value={intake.age ?? dash} />
        <Stat tone="info" label="Sex" value={sex} />
        <Stat tone="info" label="Height" value={intake.height_cm != null ? `${intake.height_cm} cm` : dash} />
        <Stat tone="info" label="Weight" value={intake.weight_kg != null ? `${intake.weight_kg} kg` : dash} />
        <Stat tone="info" className="col-span-2 sm:col-span-1" label="Body fat" value={intake.body_fat_percent != null ? `${intake.body_fat_percent}%` : dash} />
      </div>
    </Section>
  )
}

export function DailyClock({ intake }: { intake: Intake }) {
  const times: [string, string | null][] = [
    ['Wake up', intake.wake_time],
    ['Breakfast', intake.breakfast_time],
    ['Lunch', intake.lunch_time],
    ['Dinner', intake.dinner_time],
    ['Bed time', intake.sleep_time],
  ]
  const timeline = times.filter((m): m is [string, string] => m[1] != null)
  return (
    <Section title="Daily clock" description="Typical times, in the client's own words.">
      <div className="grid gap-4 sm:grid-cols-2">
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

export function Guardrails({ intake }: { intake: Intake }) {
  return (
    <Section title="Injuries & dietary guardrails">
      <div className="grid gap-2 sm:grid-cols-2">
        <Note title="Injuries" tone="warning">{intake.injuries_notes}</Note>
        <Note title="Dietary notes" tone="success">{intake.dietary_notes}</Note>
      </div>
    </Section>
  )
}

export function PastHistory({ intake }: { intake: Intake }) {
  return (
    <Card tone="highlight">
      <CardHeader title="Past history" description="Training and diet background, summarised in English." />
      {intake.past_history_summary ? (
        <blockquote className="whitespace-pre-wrap break-words rounded-lg border-l-4 border-indigo-600 bg-white py-2.5 pl-4 pr-3 text-sm leading-6 text-slate-950">
          {intake.past_history_summary}
        </blockquote>
      ) : (
        <p className="text-sm text-slate-500">Nothing provided</p>
      )}
    </Card>
  )
}
