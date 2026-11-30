import type { PaymentInput, PaymentStatus } from '../../lib/api'
import { addDays } from '../../lib/dates'

export interface PaymentState {
  status: PaymentStatus
  total_amount: string
  amount_paid: string
  paid_on: string
  cycle_weeks: string
  cycle_start_date: string
  renewal_override: string // empty = auto-calculated
  payment_method: string
  notes: string
}

export const emptyPayment: PaymentState = {
  status: 'paid', total_amount: '', amount_paid: '', paid_on: '', cycle_weeks: '4',
  cycle_start_date: '', renewal_override: '', payment_method: '', notes: '',
}

export const PRESETS = ['4', '8', '12', '16']
const ISO = /^\d{4}-\d{2}-\d{2}$/

export function autoRenewal(start: string, weeks: string): string {
  const w = Number(weeks)
  return ISO.test(start) && Number.isInteger(w) && w > 0 ? addDays(start, w * 7) : ''
}

export function toPaymentInput(p: PaymentState): PaymentInput {
  const pending = p.status === 'pending'
  return {
    status: p.status,
    total_amount: p.total_amount,
    amount_paid: pending ? '0' : p.status === 'paid' && p.amount_paid === '' ? p.total_amount : p.amount_paid,
    paid_on: pending ? undefined : p.paid_on || undefined,
    cycle_weeks: p.cycle_weeks,
    cycle_start_date: p.cycle_start_date,
    renewal_date: p.renewal_override || undefined,
    payment_method: p.payment_method || undefined,
    notes: p.notes || undefined,
  }
}
