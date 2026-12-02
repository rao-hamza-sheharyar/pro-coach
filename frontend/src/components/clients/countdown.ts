import type { Payment, TrainerRelationship } from '../../lib/api'
import type { BadgeTone, PanelTone } from '../ui'

export interface Countdown {
  label: string
  tone: BadgeTone
  /** True when the date is known; TBD renders as a soft warning instead of a solid fill. */
  known: boolean
}

/** Presentation of the server-computed show countdown. */
export function showCountdown(rel: TrainerRelationship): Countdown {
  if (rel.days_to_show == null) return { label: 'Show date TBD', tone: 'warning', known: false }
  if (rel.days_to_show < 0) return { label: 'Show passed', tone: 'neutral', known: true }
  if (rel.days_to_show === 0) return { label: 'Show day', tone: 'danger', known: true }
  const w = rel.weeks_out ?? 0
  return { label: `${w} ${w === 1 ? 'week' : 'weeks'} out`, tone: w <= 4 ? 'warning' : 'info', known: true }
}

/** Panel tint for the show stat: closer or undecided shows draw the eye. */
export function showPanelTone(rel: TrainerRelationship): PanelTone {
  if (rel.client_track !== 'contest_prep') return 'neutral'
  const c = showCountdown(rel)
  if (!c.known || c.tone === 'warning' || c.tone === 'danger') return 'warning'
  return 'accent'
}

export interface RenewalHint {
  text: string
  tone: PanelTone
}

/** Presentation of the server-computed days until renewal. */
export function renewalHint(p: Payment): RenewalHint {
  const d = p.days_until_renewal
  if (d == null) return { text: '', tone: 'neutral' }
  if (d < 0) return { text: `${Math.abs(d)}d overdue`, tone: 'danger' }
  if (d === 0) return { text: 'Due today', tone: 'warning' }
  if (d <= 7) return { text: `In ${d} days`, tone: 'warning' }
  return { text: `In ${d} days`, tone: 'neutral' }
}

/** Panel tint for the "paid" stat. */
export function paidPanelTone(p: Payment | null): PanelTone {
  if (!p) return 'neutral'
  return p.status === 'paid' ? 'success' : 'warning'
}
