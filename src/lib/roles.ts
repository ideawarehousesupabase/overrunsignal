import type { Role } from '../types'

// The five readers named in the business plan (Table 9, "Users and outputs").
export const ROLES: Record<Role, { label: string; short: string; summary: string }> = {
  pm: {
    label: 'Project Manager',
    short: 'PM',
    summary: 'Maintains the Decision Log and project records each week (about ten minutes).',
  },
  sponsor: {
    label: 'Sponsor / Senior Responsible Owner (SRO)',
    short: 'Sponsor',
    summary: 'Reviews exposure monthly; approves or rejects interventions with a recorded rationale.',
  },
  board: {
    label: 'Project Board',
    short: 'Board',
    summary: 'Reviews exposure movement and the evidence-backed board narrative.',
  },
  pmo: {
    label: 'PMO / Portfolio Lead',
    short: 'PMO',
    summary: 'Reviews governance patterns across the organisation’s projects monthly.',
  },
  partner: {
    label: 'Consultancy Partner',
    short: 'Partner',
    summary: 'Prepares client-facing diagnostics and board packs across commissions.',
  },
}

export type PageKey = 'overview' | 'setup' | 'import' | 'decisions' | 'attribution' | 'interventions' | 'board-pack'

// Simple role-based navigation. The plan names the roles and their outputs, not a permissions matrix.
export const NAV_BY_ROLE: Record<Role, PageKey[]> = {
  pm: ['overview', 'setup', 'import', 'decisions', 'attribution', 'interventions', 'board-pack'],
  sponsor: ['overview', 'decisions', 'attribution', 'interventions', 'board-pack'],
  board: ['overview', 'attribution', 'interventions', 'board-pack'],
  pmo: ['overview', 'decisions', 'attribution', 'interventions', 'board-pack'],
  partner: ['overview', 'setup', 'import', 'decisions', 'attribution', 'interventions', 'board-pack'],
}

export const can = {
  editDecisions: (r: Role) => r === 'pm',
  editProjectSetup: (r: Role) => r === 'pm' || r === 'partner',
  importData: (r: Role) => r === 'pm' || r === 'partner',
  decideInterventions: (r: Role) => r === 'sponsor',
  approveBoardPack: (r: Role) => r === 'sponsor',
}
