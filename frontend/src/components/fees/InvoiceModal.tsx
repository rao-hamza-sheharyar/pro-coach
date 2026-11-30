import { useCallback, useEffect, useState } from 'react'
import { ApiError, generateInvoice, getPublicInvoice, sendInvoice, type InvoiceDocument as Doc, type InvoiceSummary } from '../../lib/api'
import { formatDate, invoiceUrl } from '../../lib/format'
import InvoiceDocument from '../clients/InvoiceDocument'
import { Alert, Button, ButtonLink, CopyIcon, FileTextIcon, LoadingState, Modal, ModalFooter, SendIcon } from '../ui'

interface Props {
  paymentId: number
  clientEmail: string
  onClose: () => void
  onChanged: () => void
}

const errorsOf = (e: unknown): string[] => (e instanceof ApiError ? e.messages : ['Network error'])

/** Generates (or retrieves) the invoice for a payment, previews it, and lets the trainer share or email it. */
export default function InvoiceModal({ paymentId, clientEmail, onClose, onChanged }: Props) {
  const [invoice, setInvoice] = useState<InvoiceSummary | null>(null)
  const [doc, setDoc] = useState<Doc | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState(false)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    try {
      const inv = await generateInvoice(paymentId)
      setInvoice(inv)
      setDoc(await getPublicInvoice(inv.share_token))
      onChanged()
    } catch (e) {
      setErrors(errorsOf(e))
    }
  }, [paymentId, onChanged])

  useEffect(() => { void load() }, [load])

  const send = async () => {
    if (!invoice) return
    setSending(true)
    setErrors([])
    setNotice('')
    try {
      const updated = await sendInvoice(invoice.id)
      setInvoice(updated)
      setNotice(`Sent to ${updated.sent_to ?? clientEmail}`)
      onChanged()
    } catch (e) {
      setErrors(errorsOf(e))
    } finally {
      setSending(false)
    }
  }

  const copy = async () => {
    if (!invoice) return
    try {
      await navigator.clipboard.writeText(invoiceUrl(invoice.share_token))
      setCopied(true)
    } catch {
      setErrors(['Could not copy — your browser blocked clipboard access'])
    }
  }

  return (
    <Modal
      title={invoice ? `Invoice ${invoice.invoice_number}` : 'Invoice'}
      description={invoice?.sent_at ? `Sent ${formatDate(invoice.sent_at.slice(0, 10))} to ${invoice.sent_to ?? clientEmail}` : `Will be emailed to ${clientEmail}`}
      size="xl"
      onClose={onClose}
    >
      <div className="space-y-4">
        <Alert messages={errors} />
        {notice && <Alert tone="success" messages={[notice]} />}
        {doc ? <InvoiceDocument invoice={doc} /> : errors.length === 0 && <LoadingState />}
        {invoice && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Shareable link</p>
            <p className="mt-1 break-all font-mono text-[13px] text-slate-900">{invoiceUrl(invoice.share_token)}</p>
          </div>
        )}
      </div>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose}>Close</Button>
        {invoice && (
          <>
            <ButtonLink href={`/invoices/${invoice.share_token}`} target="_blank" rel="noreferrer" icon={<FileTextIcon className="h-4 w-4" />}>Print view</ButtonLink>
            <Button variant="secondary" icon={<CopyIcon className="h-4 w-4" />} onClick={copy}>{copied ? 'Copied' : 'Copy link'}</Button>
            <Button icon={<SendIcon className="h-4 w-4" />} loading={sending} onClick={send}>{invoice.sent_at ? 'Resend to client' : 'Send to client'}</Button>
          </>
        )}
      </ModalFooter>
    </Modal>
  )
}
