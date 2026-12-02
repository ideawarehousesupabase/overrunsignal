// Consistency checks on the mock data: every page reads from it, so broken references show up as UI glitches.
import { describe, expect, it } from 'vitest'
import { PROJECTS } from './mockData'
import { COMPLEXITY_ITEMS, answers } from './complexity'
import { REFERENCE_CLASSES } from './referenceClasses'
import { decisionStatus, latencySummary } from '../lib/latency'
import { projectWeek } from '../lib/dates'
import { buildNarrative } from '../lib/narrative'

const schoolB = PROJECTS.find((p) => p.id === 'school-b')!

describe('School B matches the business plan worked example', () => {
  it('places the four ledger rows on the plan weeks', () => {
    const wk = (id: string) => {
      const d = schoolB.decisions.find((x) => x.id === id)!
      return [projectWeek(d.neededBy), d.closed ? projectWeek(d.closed) : null]
    }
    expect(wk('D-01')).toEqual([6, 12])
    expect(wk('D-02')).toEqual([8, null])
    expect(wk('D-03')).toEqual([9, 15])
    expect(wk('D-04')).toEqual([10, 11])
  })
  it('has 14 measured decisions averaging 41 days against 21 days needed', () => {
    const s = latencySummary(schoolB.decisions)
    expect(s.measured).toBe(14)
    expect(s.avgTurnaround).toBe(41)
    expect(s.avgAllowed).toBe(21)
  })
  it('rises from 38 to 61 with decision latency as the main driver', () => {
    expect(schoolB.previousScore).toBe(38)
    expect(schoolB.score).toBe(61)
    const top = [...schoolB.drivers].sort((a, b) => b.points - a.points)[0]
    expect(top.id).toBe('latency')
    expect(schoolB.drivers.reduce((t, d) => t + d.points, 0)).toBe(61 - 38)
  })
  it('includes the £50,000 delegated-authority intervention', () => {
    expect(schoolB.interventions[0].action).toContain('under £50,000')
    expect(schoolB.interventions[0].expectedEffect).toContain('18 days')
  })
})

describe.each(PROJECTS)('$shortName mock data', (p) => {
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id)

  it('has unique record IDs', () => {
    for (const list of [p.decisions, p.changes, p.drivers, p.interventions, p.evidence, p.imports]) {
      expect(new Set(ids(list)).size).toBe(list.length)
    }
  })
  it('links every driver to at least one existing supporting record', () => {
    for (const d of p.drivers) {
      d.decisions.forEach((id) => expect(ids(p.decisions)).toContain(id))
      d.changes.forEach((id) => expect(ids(p.changes)).toContain(id))
      if (d.floatPath) expect(p.floatPaths.map((f) => f.name)).toContain(d.floatPath)
      expect(d.decisions.length + d.changes.length + (d.estimates ? 1 : 0)).toBeGreaterThan(0)
    }
  })
  it('links every intervention to an existing driver and existing evidence', () => {
    for (const i of p.interventions) {
      if (i.driver) expect(ids(p.drivers)).toContain(i.driver)
      for (const ref of i.evidence) {
        const pool = ref.startsWith('D-') ? ids(p.decisions) : ref.startsWith('CR-') ? ids(p.changes) : ids(p.risks.flagged)
        expect(pool).toContain(ref)
      }
    }
  })
  it('links every change request to an existing decision', () => {
    p.changes.forEach((c) => c.decision && expect(ids(p.decisions)).toContain(c.decision))
  })
  it('keeps the score, history and weekly reconstruction consistent', () => {
    expect(p.history[p.history.length - 1].score).toBe(p.score)
    expect(p.retrospective[p.retrospective.length - 1].score).toBe(p.score)
    for (const r of p.retrospective) expect(r.base + r.latency + r.churn + r.drift + r.float).toBe(r.score)
    expect(p.band[0]).toBeLessThanOrEqual(p.score)
    expect(p.band[1]).toBeGreaterThanOrEqual(p.score)
  })
  it('takes the previous score from September, the start of the three-month movement shown', () => {
    expect(p.history[p.history.length - 3]).toEqual({ month: 'Sep', score: p.previousScore })
  })
  it('never closes a decision in the future or before it was requested', () => {
    for (const d of p.decisions) {
      if (d.closed) {
        expect(new Date(d.closed).getTime()).toBeGreaterThanOrEqual(new Date(d.requested).getTime())
        expect(decisionStatus(d).state).toBe('closed')
      }
      expect(new Date(d.neededBy).getTime()).toBeGreaterThanOrEqual(new Date(d.requested).getTime())
    }
  })
  it('answers all 24 complexity items on the 1–5 scale', () => {
    expect(Object.keys(p.complexity)).toHaveLength(24)
    Object.values(p.complexity).forEach((v) => expect(v).toBeGreaterThanOrEqual(1))
    Object.values(p.complexity).forEach((v) => expect(v).toBeLessThanOrEqual(5))
  })
  it('uses an existing reference class and sensible estimate ranges', () => {
    expect(REFERENCE_CLASSES.map((r) => r.id)).toContain(p.referenceClassId)
    p.estimates.forEach((e) => expect(e.refLow).toBeLessThanOrEqual(e.refHigh))
    const lengths = new Set(p.floatPaths.map((f) => f.series.length))
    expect(lengths.size).toBe(1)
  })
  it('builds a narrative without undefined values', () => {
    const n = buildNarrative(p)
    for (const text of [n.headline, n.decisions, n.changes, n.cost, n.programme, n.attention]) {
      expect(text).not.toMatch(/undefined|NaN/)
    }
  })
})

describe('Complexity Profiler', () => {
  it('has exactly 24 items, 8 in each of the three categories', () => {
    expect(COMPLEXITY_ITEMS).toHaveLength(24)
    expect(new Set(COMPLEXITY_ITEMS.map((i) => i.id)).size).toBe(24)
    for (const c of ['Technical', 'Organisational', 'Interface']) {
      expect(COMPLEXITY_ITEMS.filter((i) => i.category === c)).toHaveLength(8)
    }
  })
  it('parses compact answer strings', () => {
    expect(answers('15')).toEqual({ 1: 1, 2: 5 })
  })
})

describe('Reference-Class Library', () => {
  it.each(REFERENCE_CLASSES)('$id distribution sums to 100% and P80 is above the median', (r) => {
    expect(r.distribution.reduce((t, b) => t + b.share, 0)).toBe(100)
    expect(r.costP80).toBeGreaterThan(r.costMedian)
    expect(r.timeP80).toBeGreaterThan(r.timeMedian)
  })
})
