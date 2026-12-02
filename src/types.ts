export type Role = 'pm' | 'sponsor' | 'board' | 'pmo' | 'partner'

export interface SessionUser {
  id: string
  name: string
  email: string
  role: Role
}

export type Lens = 'Complexity' | 'Governance' | 'Decision' | 'Behavioural' | 'Phase'

export interface Decision {
  id: string
  title: string
  owner: string
  activity: string
  requested: string
  neededBy: string
  closed: string | null
  reopened: number
}

export interface ChangeRequest {
  id: string
  title: string
  decision: string | null
  raised: string
  closed: string | null
  reopenedDecision: boolean
  value: number
}

export interface Estimate {
  label: string
  date: string
  value: number
  refLow: number // illustrative reference-class P50
  refHigh: number // illustrative reference-class P80
}

export interface FloatPath {
  name: string
  series: { month: string; days: number }[]
}

export interface FlaggedRisk {
  id: string
  title: string
  owner: string | null
  lastReviewed: string
  issues: string[]
}

export interface RiskHealth {
  total: number
  stale: number
  unowned: number
  notReassessed: number
  flagged: FlaggedRisk[]
}

export interface Driver {
  id: string
  name: string
  lens: Lens
  points: number // illustrative contribution to the score movement
  explanation: string
  decisions: string[]
  changes: string[]
  estimates: boolean
  floatPath?: string
}

export type InterventionStatus = 'pending' | 'approved' | 'rejected'

export interface Intervention {
  id: string
  action: string
  reason: string
  driver: string | null
  evidence: string[]
  expectedEffect: string
  precedent: string
  responsible: string
  priority: 'High' | 'Medium' | 'Low'
  status: InterventionStatus
  rationale: string
  decidedBy: string
  decidedAt: string | null
}

export type EvidenceType =
  | 'Decision Log entry'
  | 'Change request'
  | 'Programme import'
  | 'Cost report import'
  | 'Email-in record'
  | 'Score recalculation'
  | 'Sponsor decision'
  | 'Board pack'
  | 'Project setup'

export interface EvidenceRecord {
  id: string
  at: string
  description: string
  relatedItem: string
  user: string
  type: EvidenceType
}

export type ImportFormat = 'P6 XER' | 'P6 XML' | 'MS Project XML' | 'XLSX cost report' | 'CSV cost report' | 'Email-in'

export interface ImportRecord {
  id: string
  at: string
  fileName: string
  format: ImportFormat
  status: 'Validated' | 'Validated with warnings' | 'Failed'
  summary: string
  user: string
}

export interface GovernanceBody {
  body: string
  role: string
  limit: string
}

export interface RetroPoint {
  week: number
  score: number
  base: number
  latency: number
  churn: number
  drift: number
  float: number
}

export interface Project {
  id: string
  name: string
  shortName: string
  reference: string
  type: string
  phase: string
  stage: string
  procurementRoute: string
  region: string
  country: string
  value: number
  approvedBudget: number
  baselineCompletion: string
  forecastCompletion: string
  forecastNote: string
  sponsor: string
  projectManager: string
  contractorStatus: string
  baselineProgramme: { file: string; start: string; completion: string; activities: number }
  governance: GovernanceBody[]
  referenceClassId: string
  optimismBias: string
  complexity: Record<number, number>
  score: number
  band: [number, number]
  previousScore: number
  subIndices: Record<Lens, number>
  history: { month: string; score: number }[]
  retrospective: RetroPoint[]
  decisions: Decision[]
  changes: ChangeRequest[]
  stakeholderConflicts: string[]
  estimates: Estimate[]
  floatPaths: FloatPath[]
  risks: RiskHealth
  drivers: Driver[]
  interventions: Intervention[]
  evidence: EvidenceRecord[]
  imports: ImportRecord[]
  boardPack: { approved: boolean; approvedBy: string; approvedAt: string | null }
}
