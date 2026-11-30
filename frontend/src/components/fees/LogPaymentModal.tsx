import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, listClients, recordPayment, type RosterEntry } from '../../lib/api'
import PaymentFields from '../clients/PaymentFields'
import { emptyPayment, toPaymentInput, type PaymentState } from '../clients/paymentState'
import { Alert, Button, Field, LoadingState, Modal, ModalFooter, Select } from '../ui'

interface Props {
  onClose: () => void
  onSaved: () => void
}

/** Logs a payment or renewal for any client. Earlier cycles are kept as history. */
export default function LogPaymentModal({ onClose, onSaved }: Props) {
  const [roster, setRoster] = useState<RosterEntry[] | null>(null)
  const [clientId, setClientId] = useState('')
  const [payment, setPayment] = useState<PaymentState>(emptyPayment)
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    listClients().then((r) => setRoster(r.clients)).catch(() => setErrors(['Could not load clients']))
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrors([])
    try {
      await recordPayment(Number(clientId), toPaymentInput(payment))
      onSaved()
      onClose()
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Log payment" description="Record a payment or renewal. Earlier cycles stay in the history." size="lg" onClose={onClose}>
      {roster === null && errors.length === 0 ? (
        <LoadingState />
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <Alert messages={errors} />
          <Field label="Client">
            <Select required value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Select a client…</option>
              {roster?.map((c) => <option key={c.client.id} value={c.client.id}>{c.client.full_name}</option>)}
            </Select>
          </Field>
          <PaymentFields value={payment} onChange={setPayment} />
          <ModalFooter>
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving}>Save payment</Button>
          </ModalFooter>
        </form>
      )}
    </Modal>
  )
}
