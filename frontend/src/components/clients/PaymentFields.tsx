import type { PaymentStatus } from '../../lib/api'
import { Field, Input, Select } from '../ui'
import { PRESETS, autoRenewal, type PaymentState } from './paymentState'

interface Props {
  value: PaymentState
  onChange: (next: PaymentState) => void
}

export default function PaymentFields({ value, onChange }: Props) {
  const set = <K extends keyof PaymentState>(key: K, v: PaymentState[K]) => onChange({ ...value, [key]: v })
  const custom = !PRESETS.includes(value.cycle_weeks)
  const renewal = value.renewal_override || autoRenewal(value.cycle_start_date, value.cycle_weeks)
  const money = { type: 'number', min: '0', step: '0.01', inputMode: 'decimal' as const, className: 'tabular-nums' }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Status">
        <Select value={value.status} onChange={(e) => set('status', e.target.value as PaymentStatus)}>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="pending">Pending</option>
        </Select>
      </Field>
      <Field label="Total fee (£)"><Input required {...money} value={value.total_amount} onChange={(e) => set('total_amount', e.target.value)} /></Field>
      {value.status !== 'pending' && (
        <>
          <Field label="Amount paid (£)" hint={value.status === 'paid' ? 'Defaults to the total fee' : undefined}>
            <Input required={value.status === 'partial'} {...money} value={value.amount_paid} onChange={(e) => set('amount_paid', e.target.value)} />
          </Field>
          <Field label="Payment date"><Input type="date" required value={value.paid_on} onChange={(e) => set('paid_on', e.target.value)} /></Field>
        </>
      )}
      <Field label="Cycle length">
        <Select value={custom ? 'custom' : value.cycle_weeks} onChange={(e) => set('cycle_weeks', e.target.value === 'custom' ? '6' : e.target.value)}>
          {PRESETS.map((w) => <option key={w} value={w}>{w} weeks</option>)}
          <option value="custom">Custom…</option>
        </Select>
      </Field>
      {custom && (
        <Field label="Custom weeks">
          <Input type="number" min="1" max="104" inputMode="numeric" className="tabular-nums" value={value.cycle_weeks} onChange={(e) => set('cycle_weeks', e.target.value)} />
        </Field>
      )}
      <Field label="Cycle start"><Input type="date" required value={value.cycle_start_date} onChange={(e) => set('cycle_start_date', e.target.value)} /></Field>
      <Field label="Renewal date" hint={value.renewal_override ? 'Manually set' : 'Auto-calculated — edit to override'}>
        <Input type="date" value={renewal} onChange={(e) => set('renewal_override', e.target.value)} />
      </Field>
      <Field label="Payment method" hint="Optional"><Input value={value.payment_method} maxLength={60} onChange={(e) => set('payment_method', e.target.value)} /></Field>
    </div>
  )
}
