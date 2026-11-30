import { useState, type FormEvent } from 'react'
import { ApiError, createClient } from '../lib/api'
import { intakeUrl } from '../lib/format'
import PaymentFields from './clients/PaymentFields'
import { emptyPayment, toPaymentInput, type PaymentState } from './clients/paymentState'
import TrackFields from './clients/TrackFields'
import { emptyTrack, toTrackInput, type TrackState } from './clients/trackState'
import { Alert, Button, Checkbox, CopyIcon, Field, FormSection, Input, Modal, ModalFooter, Textarea } from './ui'

interface Props {
  onClose: () => void
  onCreated: () => void
}

export default function AddClientModal({ onClose, onCreated }: Props) {
  const [form, setForm] = useState({ full_name: '', email: '', goal: '', starting_weight_kg: '', notes: '' })
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [track, setTrack] = useState<TrackState>(emptyTrack)
  const [withFee, setWithFee] = useState(false)
  const [payment, setPayment] = useState<PaymentState>(emptyPayment)
  const [created, setCreated] = useState<{ email: string; password: string; link: string } | null>(null)
  const [copied, setCopied] = useState<'password' | 'link' | null>(null)

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrors([])
    try {
      const res = await createClient({ ...form, ...toTrackInput(track), payment: withFee ? toPaymentInput(payment) : undefined })
      onCreated()
      setCreated({ email: res.client.email, password: res.temp_password, link: intakeUrl(res.relationship.intake_token) })
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setLoading(false)
    }
  }

  const copy = async (what: 'password' | 'link', text: string) => {
    await navigator.clipboard?.writeText(text)
    setCopied(what)
  }

  if (created) {
    return (
      <Modal title="Client added" description="Share these credentials with your client. The password is shown only once." onClose={onClose}>
        <dl className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Email</dt>
            <dd className="break-all font-mono text-slate-900">{created.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Temporary password</dt>
            <dd className="break-all font-mono text-base font-semibold text-slate-900">{created.password}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Intake link</dt>
            <dd className="break-all font-mono text-slate-900">{created.link}</dd>
          </div>
        </dl>
        <ModalFooter>
          <Button variant="secondary" icon={<CopyIcon className="h-4 w-4" />} onClick={() => copy('link', created.link)}>
            {copied === 'link' ? 'Copied' : 'Copy intake link'}
          </Button>
          <Button variant="secondary" icon={<CopyIcon className="h-4 w-4" />} onClick={() => copy('password', created.password)}>
            {copied === 'password' ? 'Copied' : 'Copy password'}
          </Button>
          <Button onClick={onClose}>Done</Button>
        </ModalFooter>
      </Modal>
    )
  }

  return (
    <Modal title="Add client" description="Create a client account and link it to you." size="lg" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-6">
        <Alert messages={errors} />
        <FormSection title="Client">
          <Field label="Full name"><Input required value={form.full_name} onChange={set('full_name')} /></Field>
          <Field label="Email"><Input type="email" required value={form.email} onChange={set('email')} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Goal"><Input value={form.goal} onChange={set('goal')} placeholder="e.g. Run a 5k" /></Field>
            <Field label="Starting weight (kg)">
              <Input type="number" step="0.01" min="0" inputMode="decimal" className="tabular-nums" value={form.starting_weight_kg} onChange={set('starting_weight_kg')} />
            </Field>
          </div>
          <Field label="Notes"><Textarea rows={3} value={form.notes} onChange={set('notes')} /></Field>
        </FormSection>
        <FormSection title="Track" description="Contest prep clients are listed first.">
          <TrackFields value={track} onChange={setTrack} />
        </FormSection>
        <FormSection title="Billing">
          <Checkbox label="Record a fee &amp; billing cycle now" checked={withFee} onChange={(e) => setWithFee(e.target.checked)} />
          {withFee && <PaymentFields value={payment} onChange={setPayment} />}
        </FormSection>
        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={loading}>{loading ? 'Adding…' : 'Add client'}</Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}
