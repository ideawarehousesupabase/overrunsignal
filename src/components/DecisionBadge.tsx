import { Badge } from './ui'
import type { Tone } from './ui'
import { decisionStatus } from '../lib/latency'
import type { DecisionState } from '../lib/latency'
import type { Decision } from '../types'

const STATE: Record<DecisionState, { tone: Tone; label: string }> = {
  overdue: { tone: 'red', label: 'Overdue' },
  due: { tone: 'amber', label: 'Due' },
  upcoming: { tone: 'blue', label: 'Upcoming' },
  closed: { tone: 'slate', label: 'Closed' },
}

export function StatusBadge({ decision }: { decision: Decision }) {
  const s = STATE[decisionStatus(decision).state]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function LatencyBadge({ decision }: { decision: Decision }) {
  const s = decisionStatus(decision)
  const tone: Tone = s.state === 'overdue' ? 'red' : s.state === 'closed' ? (s.late > 0 ? 'amber' : 'green') : 'slate'
  return <Badge tone={tone}>{s.label}</Badge>
}
