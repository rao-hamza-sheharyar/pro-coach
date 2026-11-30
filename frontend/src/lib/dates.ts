// Pure display helpers over ISO date strings (YYYY-MM-DD). No "now" or time zone logic lives here:
// which date counts as "today" is always decided by the server in the client's time zone.

const DAY_MS = 86_400_000

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10)
}

export function datesFrom(iso: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(iso, i))
}

const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export function formatDay(iso: string): string {
  return dayFormat.format(new Date(`${iso}T00:00:00Z`))
}
