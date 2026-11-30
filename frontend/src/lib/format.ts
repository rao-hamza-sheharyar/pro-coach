// Display-only formatting. No business rules or "today" logic.
export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(`${iso}T00:00:00Z`))
}

export const intakeUrl = (token: string): string => `${window.location.origin}/intake/${token}`

export const invoiceUrl = (token: string): string => `${window.location.origin}/invoices/${token}`
