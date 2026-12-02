import { describe, expect, it } from 'vitest'
import { decisionStatus, latencySummary } from './latency'
import { addDays, DEMO_TODAY, daysBetween, fmtDate, fromInputDate, projectWeek, toInputDate } from './dates'
import { gbp, pct } from './format'
import type { Decision } from '../types'

const at = (offset: number) => addDays(DEMO_TODAY, offset).toISOString()
const decision = (requested: number, neededBy: number, closed: number | null): Decision => ({
  id: 'D-T', title: 'Test', owner: 'Owner', activity: 'Activity', reopened: 0,
  requested: at(requested), neededBy: at(neededBy), closed: closed === null ? null : at(closed),
})

describe('dates', () => {
  it('numbers project weeks from Week 1 = w/c 24 Aug 2026', () => {
    expect(projectWeek('2026-08-24T09:00:00')).toBe(1)
    expect(projectWeek('2026-09-28T09:00:00')).toBe(6)
    expect(projectWeek('2026-11-30T09:00:00')).toBe(15)
  })
  it('counts whole days ignoring time of day', () => {
    expect(daysBetween('2026-11-01T23:00:00', '2026-11-02T01:00:00')).toBe(1)
    expect(daysBetween('2026-11-02T09:00:00', '2026-11-01T09:00:00')).toBe(-1)
  })
  it('round-trips date input values', () => {
    expect(toInputDate(fromInputDate('2026-12-11'))).toBe('2026-12-11')
  })
  it('formats missing dates as a dash', () => {
    expect(fmtDate(null)).toBe('—')
    expect(fmtDate('2026-11-30T09:00:00')).toBe('30 Nov 2026')
  })
})

describe('format', () => {
  it('formats pounds and percentages', () => {
    expect(gbp(16_740_000)).toBe('£16.74m')
    expect(gbp(42_000)).toBe('£42,000')
    expect(pct(5.94)).toBe('+5.9%')
    expect(pct(-2)).toBe('-2.0%')
  })
})

describe('decisionStatus', () => {
  it('marks an open decision past its need date as overdue', () => {
    const s = decisionStatus(decision(-30, -9, null))
    expect(s.state).toBe('overdue')
    expect(s.late).toBe(9)
    expect(s.label).toBe('9 days late and rising')
  })
  it('uses weeks for whole-week latency', () => {
    expect(decisionStatus(decision(-63, -49, null)).label).toBe('7 weeks late and rising')
    expect(decisionStatus(decision(-30, -14, -7)).label).toBe('1 week late')
  })
  it('treats a decision needed today as due, not overdue', () => {
    const s = decisionStatus(decision(-10, 0, null))
    expect(s.state).toBe('due')
    expect(s.label).toBe('Due today')
  })
  it('treats decisions needed within 7 days as due and later ones as upcoming', () => {
    expect(decisionStatus(decision(-1, 1, null)).label).toBe('Due in 1 day')
    expect(decisionStatus(decision(-1, 7, null)).state).toBe('due')
    expect(decisionStatus(decision(-1, 8, null)).state).toBe('upcoming')
  })
  it('labels closed decisions as late, on time or early', () => {
    expect(decisionStatus(decision(-30, -10, -10)).label).toBe('On time')
    expect(decisionStatus(decision(-30, -10, -12)).label).toBe('2 days early')
    expect(decisionStatus(decision(-30, -10, -9)).label).toBe('1 day late')
  })
  it('measures turnaround and allowed time', () => {
    const s = decisionStatus(decision(-30, -9, -2))
    expect(s.turnaround).toBe(28)
    expect(s.allowed).toBe(21)
  })
})

describe('latencySummary', () => {
  it('returns zeros for an empty log', () => {
    expect(latencySummary([])).toMatchObject({ measured: 0, avgTurnaround: 0, avgAllowed: 0, overdue: 0, due: 0 })
  })
  it('excludes decisions not yet due from the averages', () => {
    const s = latencySummary([decision(-30, -9, -2), decision(-1, 20, null)])
    expect(s.measured).toBe(1)
    expect(s.avgTurnaround).toBe(28)
    expect(s.upcoming).toBe(1)
  })
})
