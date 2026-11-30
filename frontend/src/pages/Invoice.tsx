import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import InvoiceDocument from '../components/clients/InvoiceDocument'
import { Brand, Button, Card, LoadingState, PrinterIcon } from '../components/ui'
import { getPublicInvoice, type InvoiceDocument as Doc } from '../lib/api'

/** Public, read-only invoice page. Anyone with the link can view, print or save it as PDF. */
export default function Invoice() {
  const { token = '' } = useParams()
  const [doc, setDoc] = useState<Doc | null>(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    getPublicInvoice(token).then(setDoc).catch(() => setNotFound(true))
  }, [token])

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 sm:py-10 print:bg-white print:p-0">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <div className="flex items-center justify-between gap-3 print:hidden">
          <Brand />
          {doc && <Button variant="secondary" icon={<PrinterIcon className="h-4 w-4" />} onClick={() => window.print()}>Print / Save PDF</Button>}
        </div>
        {notFound ? (
          <Card>
            <h1 className="text-lg font-semibold text-slate-950">Invoice not found</h1>
            <p className="mt-1 text-sm text-slate-600">This link isn’t valid. Please ask your coach to send it again.</p>
          </Card>
        ) : doc ? (
          <InvoiceDocument invoice={doc} />
        ) : (
          <LoadingState />
        )}
      </div>
    </div>
  )
}
