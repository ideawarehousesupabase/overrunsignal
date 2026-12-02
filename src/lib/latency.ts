import { DEMO_TODAY, daysBetween } from './dates'
import type { Decision } from '../types'

export type DecisionState = 'closed' | 'overdue' | 'due' | 'upcoming'

export interface DecisionStatus {
  state: DecisionState
  late: number // days past the needed-by date (negative = before it)
  turnaround: number // requested → closed (or today if still open)
  allowed: number // requested → needed-by
  label: string
}

const span = (n: number) => (n >= 7 && n % 7 === 0 ? `${n / 7} week${n === 7 ? '' : 's'}` : `${n} day${n === 1 ? '' : 's'}`)

// Decision latency (business plan glossary): time between the date a decision was needed and the date it was made.
// "Due" = still open and needed within the next 7 days; "Upcoming" = needed later than that.
export function decisionStatus(d: Decision, today: Date = DEMO_TODAY): DecisionStatus {
  const end = d.closed ? new Date(d.closed) : today
  const late = daysBetween(d.neededBy, end)
  const turnaround = daysBetween(d.requested, end)
  const allowed = daysBetween(d.requested, d.neededBy)

  if (d.closed) {
    const label = late > 0 ? `${span(late)} late` : late === 0 ? 'On time' : `${span(-late)} early`
    return { state: 'closed', late, turnaround, allowed, label }
  }
  if (late > 0) return { state: 'overdue', late, turnaround, allowed, label: `${span(late)} late and rising` }
  if (late >= -7) return { state: 'due', late, turnaround, allowed, label: late === 0 ? 'Due today' : `Due in ${span(-late)}` }
  return { state: 'upcoming', late, turnaround, allowed, label: `Due in ${span(-late)}` }
}

export interface LatencySummary {
  measured: number
  avgTurnaround: number
  avgAllowed: number
  overdue: number
  due: number
  upcoming: number
  closed: number
  reopened: number
}

// Averages cover decisions whose needed-by date has passed (latency can only be measured then).
export function latencySummary(decisions: Decision[]): LatencySummary {
  const all = decisions.map((d) => decisionStatus(d))
  const measured = all.filter((s) => s.state === 'closed' || s.state === 'overdue')
  const avg = (k: 'turnaround' | 'allowed') =>
    measured.length ? Math.round(measured.reduce((t, s) => t + s[k], 0) / measured.length) : 0
  return {
    measured: measured.length,
    avgTurnaround: avg('turnaround'),
    avgAllowed: avg('allowed'),
    overdue: all.filter((s) => s.state === 'overdue').length,
    due: all.filter((s) => s.state === 'due').length,
    upcoming: all.filter((s) => s.state === 'upcoming').length,
    closed: all.filter((s) => s.state === 'closed').length,
    reopened: decisions.filter((d) => d.reopened > 0).length,
  }
}
