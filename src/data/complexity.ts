// Complexity Profiler: the business plan specifies a 24-item instrument across technical, organisational
// and interface complexity. The real item wording is proprietary and not in the plan, so the wording
// below is ILLUSTRATIVE for the prototype.
export type ComplexityCategory = 'Technical' | 'Organisational' | 'Interface'

export interface ComplexityItem {
  id: number
  category: ComplexityCategory
  text: string
}

export const COMPLEXITY_SCALE = ['Very low', 'Low', 'Moderate', 'High', 'Very high'] as const

export const COMPLEXITY_ITEMS: ComplexityItem[] = [
  { id: 1, category: 'Technical', text: 'Novelty of the building form or structure' },
  { id: 2, category: 'Technical', text: 'Intensity of building services (mechanical, electrical, ICT)' },
  { id: 3, category: 'Technical', text: 'Site constraints (ground conditions, access, space)' },
  { id: 4, category: 'Technical', text: 'Use of modern methods of construction' },
  { id: 5, category: 'Technical', text: 'Specialist systems (catering, security, AV)' },
  { id: 6, category: 'Technical', text: 'Demanding performance targets (energy, net zero)' },
  { id: 7, category: 'Technical', text: 'Construction next to an occupied or operational site' },
  { id: 8, category: 'Technical', text: 'Design maturity at contract award' },
  { id: 9, category: 'Organisational', text: 'Number of client-side approval bodies' },
  { id: 10, category: 'Organisational', text: 'Clarity of delegated authority limits' },
  { id: 11, category: 'Organisational', text: 'Availability of the Sponsor / SRO' },
  { id: 12, category: 'Organisational', text: 'Stability of the client project team' },
  { id: 13, category: 'Organisational', text: 'Number of end-user stakeholder groups' },
  { id: 14, category: 'Organisational', text: 'Conditions attached to funding approval' },
  { id: 15, category: 'Organisational', text: 'Client team experience with this project type' },
  { id: 16, category: 'Organisational', text: 'Dependence on statutory or external decisions' },
  { id: 17, category: 'Interface', text: 'Number of contract packages and interfaces' },
  { id: 18, category: 'Interface', text: 'Interfaces with existing operational facilities' },
  { id: 19, category: 'Interface', text: 'Utility and third-party connections' },
  { id: 20, category: 'Interface', text: 'Community or shared-use requirements' },
  { id: 21, category: 'Interface', text: 'Design consultant and contractor interfaces' },
  { id: 22, category: 'Interface', text: 'Dependence on other projects in the programme' },
  { id: 23, category: 'Interface', text: 'Maturity of information exchange between parties' },
  { id: 24, category: 'Interface', text: 'Planning and building control conditions to discharge' },
]

// Builds an answer set (1–5 per item) from a compact string of digits.
export function answers(digits: string): Record<number, number> {
  const out: Record<number, number> = {}
  digits.split('').forEach((d, i) => { out[i + 1] = Number(d) })
  return out
}
