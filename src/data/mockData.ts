// Mock data for the prototype, based on the business plan's worked example (section 3.5):
// a council delivering three replacement primary schools worth £48m in total under design and build.
//
// Figures taken from the business plan: the four Decision Latency Ledger rows (weeks 6/12, 8/open, 9/15, 10/11),
// 14 measured client decisions averaging 41 days against 21 days needed, School B's score rising from 38 to 61,
// decision latency as the main contributor, the £50,000 delegated-authority intervention, and latency falling to 18 days.
// EVERYTHING ELSE (names, other scores, sub-indices, costs, risks, reference classes) is ILLUSTRATIVE mock data.
// FLOAM weights and formulas are proprietary and not in the plan, so no scoring formula is implemented.
import { addDays, daysAgo, DEMO_TODAY } from '../lib/dates'
import { answers } from './complexity'
import type {
  ChangeRequest, Decision, EvidenceRecord, ImportRecord, Project, RetroPoint,
} from '../types'

export const ORGANISATION = {
  name: 'Northvale Council',
  type: 'Local authority',
  programme: 'Primary School Replacement Programme',
}

export const LENS_INFO = {
  Complexity: 'Technical, organisational and interface complexity from the 24-item Complexity Profiler.',
  Governance: 'Decision latency against programme need dates, delegated-authority bottlenecks, approval-cycle variance.',
  Decision: 'Re-opened decisions, change-request cycle time, cumulative scope movement, stakeholder conflict.',
  Behavioural: 'Forecast stickiness, estimate anchoring and progress plateaus against reference classes.',
  Phase: 'Weights all signals by the current and upcoming project phase.',
} as const

// dec(id, title, owner, linked activity, requested N days before today, days allowed to needed-by, days taken or null if open)
function dec(id: string, title: string, owner: string, activity: string, requestedAgo: number, allowed: number, taken: number | null, reopened = 0): Decision {
  const requested = addDays(DEMO_TODAY, -requestedAgo)
  return {
    id, title, owner, activity, reopened,
    requested: requested.toISOString(),
    neededBy: addDays(requested, allowed).toISOString(),
    closed: taken === null ? null : addDays(requested, taken).toISOString(),
  }
}

function cr(id: string, title: string, decision: string | null, raisedAgo: number, cycleDays: number | null, reopenedDecision: boolean, value: number): ChangeRequest {
  const raised = addDays(DEMO_TODAY, -raisedAgo)
  return {
    id, title, decision, reopenedDecision, value,
    raised: raised.toISOString(),
    closed: cycleDays === null ? null : addDays(raised, cycleDays).toISOString(),
  }
}

// Evidence Trail records generated from the project's own records so every page stays consistent.
function buildEvidence(p: { decisions: Decision[]; changes: ChangeRequest[]; imports: ImportRecord[]; pm: string; history: { month: string; score: number }[] }): EvidenceRecord[] {
  const out: EvidenceRecord[] = []
  let n = 0
  const add = (at: string, description: string, relatedItem: string, user: string, type: EvidenceRecord['type']) =>
    out.push({ id: `EV-${String(++n).padStart(3, '0')}`, at, description, relatedItem, user, type })

  p.decisions.forEach((d) => {
    add(d.requested, `Decision required logged: "${d.title}" (owner: ${d.owner})`, d.id, p.pm, 'Decision Log entry')
    if (d.closed) add(d.closed, `Decision closed: "${d.title}"`, d.id, p.pm, 'Decision Log entry')
  })
  p.changes.forEach((c) => {
    add(c.raised, `Change request raised: ${c.title}${c.reopenedDecision && c.decision ? ` (re-opens ${c.decision})` : ''}`, c.id, p.pm, 'Change request')
    if (c.closed) add(c.closed, `Change request closed: ${c.title}`, c.id, p.pm, 'Change request')
  })
  p.imports.forEach((i) => add(i.at, `${i.format} imported: ${i.fileName} (${i.status.toLowerCase()})`, i.id, i.user,
    i.format.includes('cost') ? 'Cost report import' : i.format === 'Email-in' ? 'Email-in record' : 'Programme import'))
  const h = p.history
  for (let i = h.length - 3; i < h.length; i++) {
    add(addDays(DEMO_TODAY, -30 * (h.length - 1 - i) - 2).toISOString(), `Exposure Score recalculated: ${h[i - 1].score} → ${h[i].score}`, 'Exposure Score', 'OverrunSignal (system)', 'Score recalculation')
  }
  add(daysAgo(2), 'Board pack for November 2026 drafted (machine-drafted, pending Sponsor approval)', 'Board pack', 'OverrunSignal (system)', 'Board pack')
  return out.sort((a, b) => a.at.localeCompare(b.at))
}

function imp(id: string, ago: number, fileName: string, format: ImportRecord['format'], status: ImportRecord['status'], summary: string, user: string): ImportRecord {
  return { id, at: daysAgo(ago), fileName, format, status, summary, user }
}

function flatRetro(scores: number[]): RetroPoint[] {
  return scores.map((score, i) => ({ week: i + 1, score, base: score, latency: 0, churn: 0, drift: 0, float: 0 }))
}

// ------------------------------------------------------------------ School B (main demonstration project)
const bPM = 'A. Murray, Project Manager'
const bDecisions: Decision[] = [
  // The four rows from the business plan's Decision Latency Ledger extract (Table 8):
  dec('D-01', 'ICT specification for classrooms', 'Head of Education Estates', 'First-fix electrical, Block A', 84, 21, 63, 1), // needed Wk 6, closed Wk 12
  dec('D-02', 'Catering fit-out layout', 'Facilities Manager', 'Kitchen services design', 70, 21, null, 2), // needed Wk 8, open
  dec('D-03', 'Community-use access hours', 'Capital Board', 'Security and access design', 70, 28, 70, 1), // needed Wk 9, closed Wk 15
  dec('D-04', 'External play surface finish', 'Project Sponsor', 'External works package', 49, 14, 21), // needed Wk 10, closed Wk 11
  // Illustrative further decisions (14 measured decisions in total average 41 days against 21 days needed):
  dec('D-05', 'Classroom furniture schedule', 'Head Teacher', 'Loose furniture procurement', 60, 21, 35),
  dec('D-06', 'Kitchen extract route approval', 'Facilities Manager', 'Roof mechanical installation', 63, 14, 42),
  dec('D-07', 'Hall acoustic finish', 'Head of Education Estates', 'Hall ceiling installation', 49, 21, 28),
  dec('D-08', 'Signage and wayfinding scheme', 'Head Teacher', 'Internal finishes, Block B', 40, 28, 21),
  dec('D-09', 'Security and CCTV scope', 'Capital Board', 'Security and access design', 49, 21, null),
  dec('D-10', 'Sports hall flooring', 'Project Sponsor', 'Sports hall finishes', 45, 21, 35),
  dec('D-11', 'Staff room layout', 'Head Teacher', 'Internal partitions, Block A', 30, 14, 14),
  dec('D-12', 'Car park lighting levels', 'Facilities Manager', 'External lighting', 56, 21, 42),
  dec('D-13', 'Sprinkler coverage in sports hall', 'Capital Board', 'Fire protection installation', 77, 28, 56, 1),
  dec('D-14', 'Data cabling route, Block B', 'Council ICT Lead', 'First-fix electrical, Block B', 28, 21, null),
  dec('D-15', 'Reception counter finish', 'Head Teacher', 'Joinery package', 10, 14, null),
  dec('D-16', 'Library shelving layout', 'Head Teacher', 'Loose furniture procurement', 16, 21, null),
  dec('D-17', 'Outdoor classroom canopy colour', 'Project Sponsor', 'External works package', 3, 28, null),
]
const bChanges: ChangeRequest[] = [
  cr('CR-04', 'Additional classroom data points', 'D-01', 70, 34, true, 42_000),
  cr('CR-07', 'Catering layout revised after menu review', 'D-02', 45, 41, true, 68_000),
  cr('CR-09', 'Community-use entrance and access control', 'D-03', 50, 29, true, 55_000),
  cr('CR-11', 'Sprinkler coverage extended to sports hall', 'D-13', 60, 38, true, 96_000),
  cr('CR-12', 'Car park lighting upgrade', 'D-12', 30, 22, false, 18_000),
  cr('CR-13', 'Catering servery relocation', 'D-02', 12, null, true, 24_000),
]
const bImports: ImportRecord[] = [
  imp('IMP-01', 92, 'SchoolB_Baseline_Programme.xer', 'P6 XER', 'Validated', '1,248 activities and 2,931 logic links imported intact; baseline completion 30 Jul 2027.', 'OverrunSignal onboarding'),
  imp('IMP-02', 92, 'SchoolB_Cost_Plan_Stage4.xlsx', 'XLSX cost report', 'Validated', '46 cost lines mapped to the client template; approved budget £16.40m.', 'OverrunSignal onboarding'),
  imp('IMP-03', 62, 'SchoolB_Programme_Update_Sep26.xer', 'P6 XER', 'Validated', 'Data date 25 Sep 2026; 3 near-critical paths identified.', bPM),
  imp('IMP-04', 33, 'SchoolB_Cost_Report_Oct26.xlsx', 'XLSX cost report', 'Validated with warnings', 'Forecast outturn £16.45m; 2 rows without a cost code excluded.', bPM),
  imp('IMP-05', 5, 'SchoolB_Programme_Update_Nov26.xer', 'P6 XER', 'Validated', 'Data date 25 Nov 2026; kitchen path float down to 6 working days.', bPM),
  imp('IMP-06', 4, 'SchoolB_Cost_Report_Nov26.xlsx', 'XLSX cost report', 'Validated', 'Forecast outturn £16.74m against approved budget £16.40m.', bPM),
]
const bHistory = [
  { month: 'Jun', score: 32 }, { month: 'Jul', score: 34 }, { month: 'Aug', score: 36 },
  { month: 'Sep', score: 38 }, { month: 'Oct', score: 47 }, { month: 'Nov', score: 61 },
]
// Reconstructed weekly exposure (Retrospective Diagnostic Mode). Base = exposure before the rise from 38;
// the remaining points are attributed to the drivers below. Illustrative.
const bWeekly = [36, 36, 37, 37, 38, 39, 41, 43, 45, 47, 50, 53, 56, 59, 61]
const bSplit = { // weeks 6–15
  latency: [1, 2, 4, 5, 6, 8, 10, 12, 14, 15],
  churn: [0, 1, 1, 2, 2, 3, 3, 4, 5, 5],
  drift: [0, 0, 0, 0, 1, 1, 1, 1, 1, 2],
  float: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
}
const bRetro: RetroPoint[] = bWeekly.map((score, i) => {
  const k = i - 5
  if (k < 0) return { week: i + 1, score, base: score, latency: 0, churn: 0, drift: 0, float: 0 }
  return { week: i + 1, score, base: 38, latency: bSplit.latency[k], churn: bSplit.churn[k], drift: bSplit.drift[k], float: bSplit.float[k] }
})

const schoolB: Project = {
  id: 'school-b',
  name: 'School B – Replacement Primary School',
  shortName: 'School B',
  reference: 'NVC-CAP-2025-014',
  type: 'Primary school',
  phase: 'Construction',
  stage: 'RIBA Stage 5',
  procurementRoute: 'Design and build',
  region: 'Scotland',
  country: 'United Kingdom',
  value: 16_000_000,
  approvedBudget: 16_400_000,
  baselineCompletion: '2027-07-30',
  forecastCompletion: '2027-07-30',
  forecastNote: 'Contractor forecast unchanged despite open decisions on the kitchen path',
  sponsor: 'Head of Education Estates',
  projectManager: bPM,
  contractorStatus: 'On programme (contractor report)',
  baselineProgramme: { file: 'SchoolB_Baseline_Programme.xer', start: '2025-11-03', completion: '2027-07-30', activities: 1248 },
  governance: [
    { body: 'Capital Board', role: 'Approves scope changes and decisions above delegated limits', limit: 'Above £100,000' },
    { body: 'Project Sponsor (Head of Education Estates)', role: 'Sponsor / SRO; approves interventions', limit: 'Up to £100,000' },
    { body: 'Project Manager', role: 'Day-to-day change authority', limit: 'Up to £10,000' },
    { body: 'Facilities Manager', role: 'Service-user sign-off for catering and FM items', limit: 'No financial authority' },
  ],
  referenceClassId: 'RC-01',
  optimismBias: 'Green Book upper-bound uplift for standard buildings: 24% (business plan, section 2.4)',
  complexity: answers('334253423434233254433343'),
  score: 61,
  band: [54, 68],
  previousScore: 38,
  subIndices: { Complexity: 44, Governance: 78, Decision: 66, Behavioural: 52, Phase: 58 },
  history: bHistory,
  retrospective: bRetro,
  decisions: bDecisions,
  changes: bChanges,
  stakeholderConflicts: [
    'Catering fit-out layout (D-02): Facilities Manager and catering provider requirements differ; decision re-opened twice.',
    'Community-use access hours (D-03): Head Teacher and Capital Board positions differed; decision re-opened once.',
  ],
  estimates: [
    { label: 'Business case', date: 'Mar 2025', value: 15_800_000, refLow: 16_600_000, refHigh: 19_600_000 },
    { label: 'Stage 2', date: 'Sep 2025', value: 16_050_000, refLow: 16_600_000, refHigh: 18_900_000 },
    { label: 'Stage 3', date: 'Feb 2026', value: 16_320_000, refLow: 16_500_000, refHigh: 18_200_000 },
    { label: 'Contract award', date: 'Jun 2026', value: 16_450_000, refLow: 16_500_000, refHigh: 17_600_000 },
    { label: 'Current forecast', date: 'Nov 2026', value: 16_740_000, refLow: 16_500_000, refHigh: 17_200_000 },
  ],
  floatPaths: [
    { name: 'Kitchen services design → kitchen fit-out → commissioning', series: [{ month: 'Jun', days: 18 }, { month: 'Jul', days: 18 }, { month: 'Aug', days: 17 }, { month: 'Sep', days: 15 }, { month: 'Oct', days: 11 }, { month: 'Nov', days: 6 }] },
    { name: 'First-fix electrical Block A → internal finishes', series: [{ month: 'Jun', days: 12 }, { month: 'Jul', days: 12 }, { month: 'Aug', days: 11 }, { month: 'Sep', days: 9 }, { month: 'Oct', days: 6 }, { month: 'Nov', days: 5 }] },
    { name: 'External works → handover', series: [{ month: 'Jun', days: 20 }, { month: 'Jul', days: 20 }, { month: 'Aug', days: 20 }, { month: 'Sep', days: 19 }, { month: 'Oct', days: 18 }, { month: 'Nov', days: 16 }] },
  ],
  risks: {
    total: 32, stale: 7, unowned: 3, notReassessed: 5,
    flagged: [
      { id: 'R-04', title: 'Late client decisions on fit-out items', owner: null, lastReviewed: daysAgo(118), issues: ['Unowned', 'Stale (not reviewed for 90+ days)', 'Not re-scored since baseline'] },
      { id: 'R-09', title: 'Catering equipment lead times', owner: 'Facilities Manager', lastReviewed: daysAgo(104), issues: ['Stale (not reviewed for 90+ days)'] },
      { id: 'R-12', title: 'Utility connection for sports hall', owner: null, lastReviewed: daysAgo(96), issues: ['Unowned', 'Stale (not reviewed for 90+ days)'] },
      { id: 'R-17', title: 'Community-use security requirements', owner: 'Capital Board', lastReviewed: daysAgo(140), issues: ['Stale (not reviewed for 90+ days)', 'Not re-scored since baseline'] },
      { id: 'R-21', title: 'ICT specification changes', owner: null, lastReviewed: daysAgo(60), issues: ['Unowned', 'Not re-scored since baseline'] },
    ],
  },
  drivers: [
    {
      id: 'latency', name: 'Client decision latency', lens: 'Governance', points: 15,
      explanation: 'Fourteen client decisions on ICT, catering fit-out, community-use access and other items took 41 days on average against 21 days needed. Three decisions are still open past their needed-by date.',
      decisions: ['D-01', 'D-02', 'D-03', 'D-09', 'D-14'], changes: [], estimates: false,
    },
    {
      id: 'churn', name: 'Change churn and re-opened decisions', lens: 'Decision', points: 5,
      explanation: 'Five change requests re-opened decisions already taken. Catering and community-use decisions show stakeholder conflict.',
      decisions: ['D-02', 'D-03'], changes: ['CR-04', 'CR-07', 'CR-09', 'CR-13'], estimates: false,
    },
    {
      id: 'drift', name: 'Estimate drift', lens: 'Behavioural', points: 2,
      explanation: 'The forecast has risen at every stage, from £15.80m at business case to £16.74m, while the completion forecast has not moved.',
      decisions: ['D-13'], changes: ['CR-11'], estimates: true,
    },
    {
      id: 'float', name: 'Float erosion on the kitchen path', lens: 'Phase', points: 1,
      explanation: 'Total float on the kitchen services path has fallen from 18 to 6 working days as the project approaches fit-out and commissioning.',
      decisions: ['D-02', 'D-06'], changes: [], estimates: false, floatPath: 'Kitchen services design → kitchen fit-out → commissioning',
    },
  ],
  interventions: [
    {
      id: 'INT-01', action: 'Delegate fit-out decisions under £50,000 to the Project Sponsor',
      reason: 'Fit-out decisions wait for the Capital Board or service leads. They are taking 41 days on average against 21 days needed.',
      driver: 'latency', evidence: ['D-01', 'D-02', 'D-04'],
      expectedEffect: 'In the business plan scenario, average decision latency falls to 18 days, protecting handover before the academic year and avoiding temporary accommodation costs.',
      precedent: 'Playbook: delegated authority for low-value decisions (Governance lens).',
      responsible: 'Capital Board, on the Sponsor’s recommendation', priority: 'High',
      status: 'pending', rationale: '', decidedBy: '', decidedAt: null,
    },
    {
      id: 'INT-02', action: 'Set a decision deadline of 11 December 2026 for the catering fit-out layout',
      reason: 'D-02 has been open since its needed-by date in Week 8 and has been re-opened twice. It holds kitchen services design on the path with the least float.',
      driver: 'latency', evidence: ['D-02', 'CR-07', 'CR-13'],
      expectedEffect: 'Closes the longest-open decision before the kitchen path becomes critical.',
      precedent: 'Playbook: dated decision deadline with escalation to the Capital Board.',
      responsible: 'Facilities Manager', priority: 'High',
      status: 'pending', rationale: '', decidedBy: '', decidedAt: null,
    },
    {
      id: 'INT-03', action: 'Design freeze on ICT and security specifications',
      reason: 'ICT and security scope has been re-opened through CR-04 and remains open in D-09.',
      driver: 'churn', evidence: ['D-01', 'D-09', 'CR-04'],
      expectedEffect: 'Stops further re-opening of ICT and security decisions and limits change-request churn.',
      precedent: 'Playbook: design freeze after stage sign-off.',
      responsible: 'Head of Education Estates', priority: 'Medium',
      status: 'pending', rationale: '', decidedBy: '', decidedAt: null,
    },
    {
      id: 'INT-04', action: 'Refresh the risk register: assign owners to 3 unowned risks and re-score 7 stale risks',
      reason: 'The Risk Register Health Check found risks on fit-out decisions and ICT changes that have no owner and have not been re-scored since baseline.',
      driver: null, evidence: ['R-04', 'R-12', 'R-21'],
      expectedEffect: 'Restores the risk register as a live control ahead of fit-out and commissioning.',
      precedent: 'Playbook: Risk Register Health Check follow-up.',
      responsible: bPM, priority: 'Medium',
      status: 'pending', rationale: '', decidedBy: '', decidedAt: null,
    },
  ],
  evidence: [],
  imports: bImports,
  boardPack: { approved: false, approvedBy: '', approvedAt: null },
}
schoolB.evidence = buildEvidence({ decisions: bDecisions, changes: bChanges, imports: bImports, pm: bPM, history: bHistory })

// ------------------------------------------------------------------ School A (illustrative, low exposure)
const aPM = 'K. Reid, Project Manager'
const aDecisions = [
  dec('D-01', 'ICT specification for classrooms', 'Head of Education Estates', 'First-fix electrical', 60, 21, 19),
  dec('D-02', 'Catering fit-out layout', 'Facilities Manager', 'Kitchen services design', 55, 21, 24),
  dec('D-03', 'External play surface finish', 'Project Sponsor', 'External works package', 40, 14, 12),
  dec('D-04', 'Hall acoustic finish', 'Head of Education Estates', 'Hall ceiling installation', 35, 21, 22),
  dec('D-05', 'Classroom furniture schedule', 'Head Teacher', 'Loose furniture procurement', 12, 21, null),
  dec('D-06', 'Signage and wayfinding scheme', 'Head Teacher', 'Internal finishes', 9, 14, null),
]
const aChanges = [cr('CR-02', 'Additional external storage', 'D-03', 30, 14, false, 12_000)]
const aImports = [
  imp('IMP-01', 92, 'SchoolA_Baseline_Programme.xer', 'P6 XER', 'Validated', '1,102 activities imported intact; baseline completion 25 Jun 2027.', 'OverrunSignal onboarding'),
  imp('IMP-02', 4, 'SchoolA_Cost_Report_Nov26.xlsx', 'XLSX cost report', 'Validated', 'Forecast outturn £15.02m against approved budget £15.30m.', aPM),
]
const aHistory = [
  { month: 'Jun', score: 31 }, { month: 'Jul', score: 30 }, { month: 'Aug', score: 30 },
  { month: 'Sep', score: 31 }, { month: 'Oct', score: 30 }, { month: 'Nov', score: 29 },
]
const schoolA: Project = {
  id: 'school-a', name: 'School A – Replacement Primary School', shortName: 'School A', reference: 'NVC-CAP-2025-013',
  type: 'Primary school', phase: 'Construction', stage: 'RIBA Stage 5', procurementRoute: 'Design and build', region: 'Scotland', country: 'United Kingdom',
  value: 15_000_000, approvedBudget: 15_300_000, baselineCompletion: '2027-06-25', forecastCompletion: '2027-06-25',
  forecastNote: 'Forecast consistent with progress', sponsor: 'Head of Education Estates', projectManager: aPM,
  contractorStatus: 'On programme (contractor report)',
  baselineProgramme: { file: 'SchoolA_Baseline_Programme.xer', start: '2025-10-06', completion: '2027-06-25', activities: 1102 },
  governance: schoolB.governance,
  referenceClassId: 'RC-01', optimismBias: schoolB.optimismBias,
  complexity: answers('323243323323223233322333'),
  score: 29, band: [23, 36], previousScore: 31,
  subIndices: { Complexity: 40, Governance: 24, Decision: 28, Behavioural: 30, Phase: 26 },
  history: aHistory,
  retrospective: flatRetro([31, 31, 30, 30, 31, 31, 30, 30, 30, 30, 30, 29, 29, 29, 29]),
  decisions: aDecisions, changes: aChanges, stakeholderConflicts: [],
  estimates: [
    { label: 'Business case', date: 'Mar 2025', value: 14_900_000, refLow: 15_700_000, refHigh: 18_500_000 },
    { label: 'Stage 3', date: 'Feb 2026', value: 15_000_000, refLow: 15_600_000, refHigh: 17_200_000 },
    { label: 'Current forecast', date: 'Nov 2026', value: 15_020_000, refLow: 15_500_000, refHigh: 16_300_000 },
  ],
  floatPaths: [
    { name: 'Roof installation → internal finishes', series: [{ month: 'Jun', days: 20 }, { month: 'Jul', days: 20 }, { month: 'Aug', days: 19 }, { month: 'Sep', days: 19 }, { month: 'Oct', days: 18 }, { month: 'Nov', days: 17 }] },
  ],
  risks: { total: 26, stale: 1, unowned: 0, notReassessed: 1, flagged: [{ id: 'R-06', title: 'Shared site entrance with existing school', owner: 'Project Manager', lastReviewed: daysAgo(95), issues: ['Stale (not reviewed for 90+ days)'] }] },
  drivers: [
    { id: 'complexity', name: 'Shared site entrance interface', lens: 'Complexity', points: 1, explanation: 'Construction traffic shares an entrance with the existing school.', decisions: ['D-03'], changes: ['CR-02'], estimates: false },
    { id: 'drift', name: 'Estimate drift', lens: 'Behavioural', points: 0, explanation: 'The forecast is within 1% of the business case.', decisions: [], changes: [], estimates: true },
  ],
  interventions: [
    { id: 'INT-01', action: 'Re-score the stale risk on the shared site entrance', reason: 'R-06 has not been reviewed for over 90 days.', driver: 'complexity', evidence: ['R-06'], expectedEffect: 'Keeps the risk register current ahead of external works.', precedent: 'Playbook: Risk Register Health Check follow-up.', responsible: aPM, priority: 'Low', status: 'pending', rationale: '', decidedBy: '', decidedAt: null },
  ],
  evidence: [], imports: aImports, boardPack: { approved: false, approvedBy: '', approvedAt: null },
}
schoolA.evidence = buildEvidence({ decisions: aDecisions, changes: aChanges, imports: aImports, pm: aPM, history: aHistory })

// ------------------------------------------------------------------ School C (illustrative, moderate exposure)
const cPM = 'J. Patel, Project Manager'
const cDecisions = [
  dec('D-01', 'ICT specification for classrooms', 'Head of Education Estates', 'First-fix electrical', 58, 21, 27),
  dec('D-02', 'Catering fit-out layout', 'Facilities Manager', 'Kitchen services design', 50, 21, 26),
  dec('D-03', 'Community-use access hours', 'Capital Board', 'Security and access design', 44, 28, 33, 1),
  dec('D-04', 'Sports hall flooring', 'Project Sponsor', 'Sports hall finishes', 20, 14, null),
  dec('D-05', 'Library shelving layout', 'Head Teacher', 'Loose furniture procurement', 8, 14, null),
]
const cChanges = [cr('CR-03', 'Extended community-use changing rooms', 'D-03', 25, 21, true, 37_000)]
const cImports = [
  imp('IMP-01', 92, 'SchoolC_Baseline_Programme.xml', 'MS Project XML', 'Validated', '986 activities imported intact; baseline completion 13 Aug 2027.', 'OverrunSignal onboarding'),
  imp('IMP-02', 4, 'SchoolC_Cost_Report_Nov26.csv', 'CSV cost report', 'Validated', 'Forecast outturn £17.10m against approved budget £17.40m.', cPM),
]
const cHistory = [
  { month: 'Jun', score: 33 }, { month: 'Jul', score: 33 }, { month: 'Aug', score: 35 },
  { month: 'Sep', score: 35 }, { month: 'Oct', score: 35 }, { month: 'Nov', score: 34 },
]
const schoolC: Project = {
  id: 'school-c', name: 'School C – Replacement Primary School', shortName: 'School C', reference: 'NVC-CAP-2025-015',
  type: 'Primary school', phase: 'Construction', stage: 'RIBA Stage 5', procurementRoute: 'Design and build', region: 'Scotland', country: 'United Kingdom',
  value: 17_000_000, approvedBudget: 17_400_000, baselineCompletion: '2027-08-13', forecastCompletion: '2027-08-20',
  forecastNote: 'Contractor forecast one week later than baseline', sponsor: 'Head of Education Estates', projectManager: cPM,
  contractorStatus: 'One week behind (contractor report)',
  baselineProgramme: { file: 'SchoolC_Baseline_Programme.xml', start: '2025-12-01', completion: '2027-08-13', activities: 986 },
  governance: schoolB.governance,
  referenceClassId: 'RC-01', optimismBias: schoolB.optimismBias,
  complexity: answers('333253433334333354333343'),
  score: 34, band: [27, 41], previousScore: 35,
  subIndices: { Complexity: 46, Governance: 31, Decision: 33, Behavioural: 35, Phase: 30 },
  history: cHistory,
  retrospective: flatRetro([35, 35, 34, 34, 34, 35, 35, 35, 35, 35, 34, 34, 34, 34, 34]),
  decisions: cDecisions, changes: cChanges,
  stakeholderConflicts: ['Community-use access hours (D-03): sports club and school timetables overlap; decision re-opened once.'],
  estimates: [
    { label: 'Business case', date: 'Mar 2025', value: 16_700_000, refLow: 17_700_000, refHigh: 20_700_000 },
    { label: 'Stage 3', date: 'Feb 2026', value: 16_980_000, refLow: 17_600_000, refHigh: 19_300_000 },
    { label: 'Current forecast', date: 'Nov 2026', value: 17_100_000, refLow: 17_500_000, refHigh: 18_300_000 },
  ],
  floatPaths: [
    { name: 'Sports hall structure → sports hall finishes', series: [{ month: 'Jun', days: 15 }, { month: 'Jul', days: 15 }, { month: 'Aug', days: 14 }, { month: 'Sep', days: 13 }, { month: 'Oct', days: 12 }, { month: 'Nov', days: 11 }] },
  ],
  risks: { total: 29, stale: 3, unowned: 1, notReassessed: 2, flagged: [{ id: 'R-08', title: 'Community-use changing room scope', owner: null, lastReviewed: daysAgo(99), issues: ['Unowned', 'Stale (not reviewed for 90+ days)'] }] },
  drivers: [
    { id: 'complexity', name: 'Community-use interfaces', lens: 'Complexity', points: 2, explanation: 'Community use of the sports hall adds access, security and changing-room interfaces.', decisions: ['D-03'], changes: ['CR-03'], estimates: false },
    { id: 'latency', name: 'Client decision latency', lens: 'Governance', points: 1, explanation: 'Sports hall flooring (D-04) is now past its needed-by date.', decisions: ['D-04'], changes: [], estimates: false },
  ],
  interventions: [
    { id: 'INT-01', action: 'Set a decision deadline for sports hall flooring', reason: 'D-04 is past its needed-by date and holds sports hall finishes.', driver: 'latency', evidence: ['D-04'], expectedEffect: 'Closes D-04 before sports hall finishes reach the near-critical path.', precedent: 'Playbook: dated decision deadline.', responsible: 'Project Sponsor', priority: 'Medium', status: 'pending', rationale: '', decidedBy: '', decidedAt: null },
  ],
  evidence: [], imports: cImports, boardPack: { approved: false, approvedBy: '', approvedAt: null },
}
schoolC.evidence = buildEvidence({ decisions: cDecisions, changes: cChanges, imports: cImports, pm: cPM, history: cHistory })

export const PROJECTS: Project[] = [schoolB, schoolA, schoolC]
