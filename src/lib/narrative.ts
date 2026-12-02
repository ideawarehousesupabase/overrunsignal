// Builds the plain-English narrative from the project's (mock) records, so the Overview summary and the
// Board Pack always match the Decision Log, change register, estimates and float data shown elsewhere.
import type { Project } from '../types'
import { decisionStatus, latencySummary } from './latency'
import { fmtDate } from './dates'
import { gbp, pct } from './format'

export function projectStats(p: Project) {
  const latency = latencySummary(p.decisions)
  const reopeningChanges = p.changes.filter((c) => c.reopenedDecision)
  const closedChanges = p.changes.filter((c) => c.closed)
  const crCycle = closedChanges.length
    ? Math.round(closedChanges.reduce((t, c) => t + (new Date(c.closed!).getTime() - new Date(c.raised).getTime()) / 86_400_000, 0) / closedChanges.length)
    : 0
  const scopeMovement = p.changes.reduce((t, c) => t + c.value, 0)
  const first = p.estimates[0]
  const latest = p.estimates[p.estimates.length - 1]
  const drift = (latest.value / first.value - 1) * 100
  const worstFloat = [...p.floatPaths].sort((a, b) => a.series[a.series.length - 1].days - b.series[b.series.length - 1].days)[0]
  const floatStart = worstFloat.series[0].days
  const floatNow = worstFloat.series[worstFloat.series.length - 1].days
  const overdue = p.decisions
    .map((d) => ({ d, s: decisionStatus(d) }))
    .filter(({ s }) => s.state === 'overdue')
    .sort((a, b) => b.s.late - a.s.late)
  return { latency, reopeningChanges, crCycle, scopeMovement, first, latest, drift, worstFloat, floatStart, floatNow, overdue }
}

export function buildNarrative(p: Project) {
  const s = projectStats(p)
  const drivers = [...p.drivers].sort((a, b) => b.points - a.points)
  const top = drivers[0]
  const rose = p.score > p.previousScore
  const pending = p.interventions.filter((i) => i.status === 'pending')

  const headline = rose
    ? `${p.shortName} is reported as "${p.contractorStatus.split(' (')[0].toLowerCase()}" by the contractor, but its Overrun Exposure Score has risen from ${p.previousScore} to ${p.score}. Most of the increase is attributed to ${top.name.toLowerCase()}.`
    : `${p.shortName}'s Overrun Exposure Score moved from ${p.previousScore} to ${p.score}. Exposure remains ${p.score < 40 ? 'low' : 'moderate'}.`

  const longest = s.overdue[0]
  const decisions = `${s.latency.measured} client decisions have reached their needed-by date. They took ${s.latency.avgTurnaround} days on average against ${s.latency.avgAllowed} days needed. ` +
    (s.overdue.length
      ? `${s.overdue.length} ${s.overdue.length === 1 ? 'is' : 'are'} still open past the needed-by date; the longest is ${longest.d.title.toLowerCase()} (${longest.d.id}, ${longest.s.label}), which holds ${longest.d.activity.toLowerCase()}.`
      : 'None is open past its needed-by date.')

  const changes = s.reopeningChanges.length
    ? `${s.reopeningChanges.length} change request${s.reopeningChanges.length === 1 ? '' : 's'} re-opened decisions already taken (${s.reopeningChanges.map((c) => c.id).join(', ')}). Cumulative scope movement is +${gbp(s.scopeMovement)} (${pct((s.scopeMovement / p.approvedBudget) * 100)} of the approved budget).`
    : `Change activity is low: cumulative scope movement is +${gbp(s.scopeMovement)}.`

  const cost = `The forecast has moved from ${gbp(s.first.value)} at business case to ${gbp(s.latest.value)} (${pct(s.drift)}), against an approved budget of ${gbp(p.approvedBudget)}.`

  const programme = `Total float on the ${s.worstFloat.name.toLowerCase()} path has moved from ${s.floatStart} to ${s.floatNow} working days. The contractor forecasts completion on ${fmtDate(p.forecastCompletion)} (baseline ${fmtDate(p.baselineCompletion)}).`

  const attention = pending.length
    ? `${pending.length} recommended intervention${pending.length === 1 ? ' awaits' : 's await'} a Sponsor decision, led by: ${pending[0].action.toLowerCase()}.`
    : 'All recommended interventions have been decided by the Sponsor.'

  return { headline, decisions, changes, cost, programme, attention, stats: s }
}
