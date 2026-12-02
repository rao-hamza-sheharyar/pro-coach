import type { Payment, TrainerRelationship } from '../../lib/api'
import { formatDate } from '../../lib/format'
import { Badge } from '../ui'
import { showCountdown } from './countdown'

export function TrackBadges({ rel }: { rel: TrainerRelationship }) {
  if (rel.client_track !== 'contest_prep') return <Badge>General fitness</Badge>
  const show = showCountdown(rel)
  return (
    <>
      <Badge tone="accent" emphasis="solid">Priority</Badge>
      {rel.prep_category && (
        <Badge tone={rel.prep_category === 'natural' ? 'success' : 'fuchsia'} emphasis="solid">
          <span className="capitalize">{rel.prep_category}</span>
        </Badge>
      )}
      <Badge tone={show.tone} emphasis={show.known && show.tone !== 'neutral' ? 'solid' : 'soft'}>{show.label}</Badge>
    </>
  )
}

export function FeeBadge({ payment }: { payment: Payment | null }) {
  if (!payment) return <Badge>No fee set</Badge>
  const days = payment.days_until_renewal
  if (days != null && days < 0) return <Badge tone="danger" emphasis="solid">Renewal overdue {Math.abs(days)}d</Badge>
  if (payment.status === 'pending') return <Badge tone="warning" emphasis="solid">Payment pending</Badge>
  if (payment.status === 'partial') return <Badge tone="warning" emphasis="solid">Partially paid</Badge>
  if (days != null && days <= 7) return <Badge tone="warning" emphasis="solid">{days === 0 ? 'Renews today' : `Renews in ${days}d`}</Badge>
  return <Badge tone="success" dot>Paid · renews {formatDate(payment.renewal_date)}</Badge>
}

export function IntakeBadge({ rel }: { rel: TrainerRelationship }) {
  return rel.intake_completed_at
    ? <Badge tone="success" dot>Intake complete</Badge>
    : <Badge tone="warning">Intake pending</Badge>
}

/** One-word fee status for tables: Paid, Partial, Pending, Overdue or No fee. */
export function FeeStatusBadge({ payment }: { payment: Payment | null }) {
  if (!payment) return <Badge>No fee</Badge>
  if (payment.days_until_renewal != null && payment.days_until_renewal < 0) return <Badge tone="danger" emphasis="solid">Overdue</Badge>
  if (payment.status === 'pending') return <Badge tone="warning" emphasis="solid">Pending</Badge>
  if (payment.status === 'partial') return <Badge tone="warning">Partial</Badge>
  return <Badge tone="success" dot>Paid</Badge>
}
