// The prototype uses a fixed "data as at" date so the mock data always reads the same.
export const DEMO_TODAY = new Date('2026-11-30T09:00:00')
// Week 1 of the Decision Log (the business plan's worked example uses project weeks).
export const WEEK_ONE = new Date('2026-08-24T09:00:00')

const DAY = 86_400_000

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY)
export const daysAgo = (n: number) => addDays(DEMO_TODAY, -n).toISOString()

function startOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export const daysBetween = (from: Date | string, to: Date | string) =>
  Math.round((startOfDay(new Date(to)).getTime() - startOfDay(new Date(from)).getTime()) / DAY)

export const projectWeek = (d: Date | string) => Math.floor(daysBetween(WEEK_ONE, d) / 7) + 1

export const fmtDate = (d?: string | Date | null) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

export const fmtDateTime = (d: string | Date) =>
  new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function toInputDate(d: string | Date) {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const fromInputDate = (s: string) => new Date(`${s}T09:00:00`).toISOString()

// Stamps a user action with the demo date and the current time of day.
export function nowStamp() {
  const now = new Date()
  const d = new Date(DEMO_TODAY)
  d.setHours(now.getHours(), now.getMinutes(), now.getSeconds())
  return d.toISOString()
}
