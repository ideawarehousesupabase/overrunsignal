import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useUser } from '../context/AuthContext'
import { useProjects } from '../context/ProjectContext'
import { Alert, Badge, Button, Card, DecisionPrompt, Note, PageHeader, Tabs, Textarea } from '../components/ui'
import type { Tone } from '../components/ui'
import { fmtDateTime } from '../lib/dates'
import { can } from '../lib/roles'
import type { Intervention, InterventionStatus, Project } from '../types'

const STATUS: Record<InterventionStatus, [Tone, string]> = { pending: ['amber', 'Awaiting Sponsor decision'], approved: ['green', 'Approved'], rejected: ['red', 'Rejected'] }
const PRIORITY: Record<Intervention['priority'], Tone> = { High: 'red', Medium: 'amber', Low: 'slate' }

function evidenceLink(p: Project, ref: string) {
  if (ref.startsWith('D-')) return { to: '/decisions', label: `${ref} ${p.decisions.find((d) => d.id === ref)?.title ?? ''}` }
  if (ref.startsWith('CR-')) return { to: '/attribution?driver=churn', label: `${ref} ${p.changes.find((c) => c.id === ref)?.title ?? ''}` }
  return { to: '/overview', label: `${ref} ${p.risks.flagged.find((r) => r.id === ref)?.title ?? ''}` }
}

function DecideForm({ onDecide }: { onDecide: (s: InterventionStatus, rationale: string) => void }) {
  const [rationale, setRationale] = useState('')
  const [error, setError] = useState('')
  const decide = (s: InterventionStatus) => {
    if (rationale.trim().length < 5) return setError('Record a rationale before approving or rejecting.')
    onDecide(s, rationale.trim())
  }
  return (
    <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
      <label className="block text-sm font-medium text-slate-700">
        Decision rationale (required)
        <Textarea rows={2} className="mt-1" value={rationale} onChange={(e) => { setRationale(e.target.value); setError('') }} placeholder="Why are you approving or rejecting this intervention?" />
      </label>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex gap-2">
        <Button variant="success" onClick={() => decide('approved')}>Approve</Button>
        <Button variant="secondary" onClick={() => decide('rejected')}>Reject</Button>
      </div>
    </div>
  )
}

export default function Interventions() {
  const user = useUser()
  const { project: p, decideIntervention } = useProjects()
  const editable = can.decideInterventions(user.role)
  const [filter, setFilter] = useState<'all' | InterventionStatus>('all')
  const count = (s: InterventionStatus) => p.interventions.filter((i) => i.status === s).length
  const list = p.interventions.filter((i) => filter === 'all' || i.status === filter)
  const driverName = (id: string | null) => (id ? p.drivers.find((d) => d.id === id)?.name ?? id : 'Risk Register Health Check')

  return (
    <>
      <PageHeader title="Intervention Register" subtitle="Governance actions from the Intervention Playbook that the client controls. The Sponsor approves or rejects each one and the rationale is recorded." />
      {editable ? (
        <DecisionPrompt>{count('pending') ? `${count('pending')} intervention${count('pending') === 1 ? ' awaits' : 's await'} your approval or rejection.` : 'All interventions have been decided.'}</DecisionPrompt>
      ) : (
        <div className="mb-6"><Note>Only the Sponsor / Senior Responsible Owner can approve or reject interventions. Your role can review them and their recorded rationale.</Note></div>
      )}

      <div className="mb-4">
        <Tabs label="Filter interventions" value={filter} onChange={setFilter} tabs={[
          { key: 'all', label: 'All', count: p.interventions.length },
          { key: 'pending', label: 'Awaiting decision', count: count('pending') },
          { key: 'approved', label: 'Approved', count: count('approved') },
          { key: 'rejected', label: 'Rejected', count: count('rejected') },
        ]} />
      </div>

      <div className="space-y-4">
        {list.map((i) => {
          const [tone, label] = STATUS[i.status]
          return (
            <Card key={i.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-500" aria-hidden="true" />
                  <div>
                    <div className="text-xs text-slate-500">{i.id} · {i.precedent}</div>
                    <h3 className="mt-0.5 font-semibold text-slate-900">{i.action}</h3>
                  </div>
                </div>
                <div className="flex gap-2"><Badge tone={PRIORITY[i.priority]}>{i.priority} priority</Badge><Badge tone={tone}>{label}</Badge></div>
              </div>

              <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2 xl:grid-cols-3">
                <div><dt className="text-xs uppercase tracking-wide text-slate-500">Reason for recommendation</dt><dd className="mt-0.5 text-slate-800">{i.reason}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-slate-500">Expected effect</dt><dd className="mt-0.5 text-slate-800">{i.expectedEffect}</dd></div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-slate-500">Related exposure driver</dt>
                  <dd className="mt-0.5">{i.driver ? <Link to={`/attribution?driver=${i.driver}`} className="text-indigo-600 hover:underline">{driverName(i.driver)}</Link> : <span className="text-slate-800">{driverName(null)}</span>}</dd>
                  <dt className="mt-3 text-xs uppercase tracking-wide text-slate-500">Responsible</dt>
                  <dd className="mt-0.5 text-slate-800">{i.responsible}</dd>
                </div>
              </dl>

              <div className="mt-4">
                <div className="text-xs uppercase tracking-wide text-slate-500">Supporting evidence</div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {i.evidence.map((ref) => {
                    const l = evidenceLink(p, ref)
                    return <Link key={ref} to={l.to} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-200">{l.label}</Link>
                  })}
                </div>
              </div>

              {i.status !== 'pending' && (
                <div className={`mt-4 rounded-lg px-3 py-2 text-sm ${i.status === 'approved' ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'}`}>
                  <span className="font-medium">{i.status === 'approved' ? 'Approved' : 'Rejected'} by {i.decidedBy}</span> · {i.decidedAt && fmtDateTime(i.decidedAt)}
                  <div className="mt-0.5">Rationale: “{i.rationale}”</div>
                </div>
              )}
              {editable && i.status === 'pending' && <DecideForm onDecide={(s, r) => decideIntervention(user, i.id, s, r)} />}
            </Card>
          )
        })}
        {!list.length && <p className="py-8 text-center text-sm text-slate-500">No interventions in this view.</p>}
      </div>
    </>
  )
}
