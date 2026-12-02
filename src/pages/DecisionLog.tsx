import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BellRing, CheckCircle2, Pencil, Plus, Search } from 'lucide-react'
import { useUser } from '../context/AuthContext'
import { useProjects } from '../context/ProjectContext'
import type { DecisionInput } from '../context/ProjectContext'
import { Alert, Badge, Button, Card, DecisionPrompt, Drawer, Field, Input, Modal, Note, PageHeader, Select, Stat, Tabs } from '../components/ui'
import { LatencyBadge, StatusBadge } from '../components/DecisionBadge'
import EvidenceList from '../components/EvidenceList'
import { decisionStatus, latencySummary } from '../lib/latency'
import type { DecisionState } from '../lib/latency'
import { addDays, DEMO_TODAY, fmtDate, fromInputDate, projectWeek, toInputDate } from '../lib/dates'
import { gbp } from '../lib/format'
import { can } from '../lib/roles'
import type { Decision } from '../types'

type Filter = 'all' | DecisionState

function DecisionForm({ initial, onSave, onClose }: { initial?: Decision; onSave: (d: DecisionInput) => void; onClose: () => void }) {
  const [f, setF] = useState({
    title: initial?.title ?? '',
    owner: initial?.owner ?? '',
    activity: initial?.activity ?? '',
    requested: toInputDate(initial?.requested ?? DEMO_TODAY),
    neededBy: toInputDate(initial?.neededBy ?? addDays(DEMO_TODAY, 21)),
    closed: initial?.closed ? toInputDate(initial.closed) : '',
  })
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!f.title.trim() || !f.owner.trim() || !f.activity.trim()) return setError('Decision, owner and linked activity are required.')
    if (!f.requested || !f.neededBy) return setError('Enter both the requested and needed-by dates.')
    if (f.neededBy < f.requested) return setError('The needed-by date cannot be before the requested date.')
    if (f.closed && f.closed < f.requested) return setError('The closure date cannot be before the requested date.')
    if (f.closed && f.closed > toInputDate(DEMO_TODAY)) return setError('The closure date cannot be in the future.')
    onSave({
      title: f.title.trim(), owner: f.owner.trim(), activity: f.activity.trim(),
      requested: fromInputDate(f.requested), neededBy: fromInputDate(f.neededBy), closed: f.closed ? fromInputDate(f.closed) : null,
    })
    onClose()
  }

  return (
    <Modal title={initial ? `Edit ${initial.id}` : 'Log a decision required'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Decision required" htmlFor="d-title"><Input id="d-title" autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Reception counter finish" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Decision owner" htmlFor="d-owner"><Input id="d-owner" value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })} placeholder="e.g. Head Teacher" /></Field>
          <Field label="Linked programme activity" htmlFor="d-activity"><Input id="d-activity" value={f.activity} onChange={(e) => setF({ ...f, activity: e.target.value })} placeholder="e.g. Joinery package" /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Requested" htmlFor="d-req"><Input id="d-req" type="date" value={f.requested} onChange={(e) => setF({ ...f, requested: e.target.value })} /></Field>
          <Field label="Needed by" htmlFor="d-need" hint="Programme need date"><Input id="d-need" type="date" value={f.neededBy} onChange={(e) => setF({ ...f, neededBy: e.target.value })} /></Field>
          <Field label="Closed" htmlFor="d-closed" hint="Leave blank if open"><Input id="d-closed" type="date" value={f.closed} onChange={(e) => setF({ ...f, closed: e.target.value })} /></Field>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex gap-2">
          <Button type="submit">{initial ? 'Save changes' : 'Add to Decision Log'}</Button>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  )
}

function DecisionDetails({ decision: d, onClose }: { decision: Decision; onClose: () => void }) {
  const { project: p } = useProjects()
  const st = decisionStatus(d)
  const changes = p.changes.filter((c) => c.decision === d.id)
  const drivers = p.drivers.filter((dr) => dr.decisions.includes(d.id))
  const evidence = p.evidence.filter((e) => e.relatedItem === d.id || changes.some((c) => c.id === e.relatedItem))
  return (
    <Drawer title={d.title} subtitle={`${d.id} · Decision Log record`} onClose={onClose}>
      <div className="flex flex-wrap gap-2"><StatusBadge decision={d} /><LatencyBadge decision={d} />{d.reopened > 0 && <Badge tone="amber">Re-opened {d.reopened}×</Badge>}</div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-slate-500">Owner</dt><dd className="font-medium text-slate-900">{d.owner}</dd></div>
        <div><dt className="text-slate-500">Linked activity</dt><dd className="font-medium text-slate-900">{d.activity}</dd></div>
        <div><dt className="text-slate-500">Requested</dt><dd className="font-medium text-slate-900">{fmtDate(d.requested)} (Wk {projectWeek(d.requested)})</dd></div>
        <div><dt className="text-slate-500">Needed by</dt><dd className="font-medium text-slate-900">{fmtDate(d.neededBy)} (Wk {projectWeek(d.neededBy)})</dd></div>
        <div><dt className="text-slate-500">Closed</dt><dd className="font-medium text-slate-900">{d.closed ? `${fmtDate(d.closed)} (Wk ${projectWeek(d.closed)})` : 'Open'}</dd></div>
        <div><dt className="text-slate-500">Time to decide</dt><dd className="font-medium text-slate-900">{st.turnaround} days ({st.allowed} needed)</dd></div>
      </dl>
      <div className="mt-4"><Note>Latency = closure date (or today, if open) minus the needed-by date: {st.label}.</Note></div>

      {changes.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Linked change requests</h3>
          <ul className="space-y-1 text-sm">
            {changes.map((c) => <li key={c.id} className="flex justify-between gap-2"><span><span className="text-slate-400">{c.id}</span> {c.title}</span><span className="shrink-0 text-slate-600">+{gbp(c.value)}</span></li>)}
          </ul>
        </section>
      )}
      {drivers.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Supports exposure drivers</h3>
          <div className="flex flex-wrap gap-2">
            {drivers.map((dr) => <Link key={dr.id} to={`/attribution?driver=${dr.id}`} className="text-sm font-medium text-indigo-600 hover:underline">{dr.name} ({dr.lens}) →</Link>)}
          </div>
        </section>
      )}
      <section className="mt-6">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Evidence Trail</h3>
        <EvidenceList records={evidence} />
      </section>
    </Drawer>
  )
}

export default function DecisionLog() {
  const user = useUser()
  const { project: p, addDecision, editDecision, closeDecision } = useProjects()
  const editable = can.editDecisions(user.role)
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [owner, setOwner] = useState('')
  const [form, setForm] = useState<{ mode: 'add' } | { mode: 'edit'; decision: Decision } | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)

  const s = latencySummary(p.decisions)
  const rows = useMemo(() => p.decisions.map((d) => ({ d, st: decisionStatus(d) })), [p.decisions])
  const owners = [...new Set(p.decisions.map((d) => d.owner))].sort()
  // An owner chosen on another project is ignored rather than hiding every row.
  const ownerFilter = owners.includes(owner) ? owner : ''
  const overdue = rows.filter((r) => r.st.state === 'overdue').sort((a, b) => b.st.late - a.st.late)
  const dueThisWeek = rows.filter((r) => r.st.state === 'due').sort((a, b) => b.st.late - a.st.late)
  const q = search.trim().toLowerCase()
  const visible = rows
    .filter((r) => filter === 'all' || r.st.state === filter)
    .filter((r) => !ownerFilter || r.d.owner === ownerFilter)
    .filter((r) => !q || [r.d.id, r.d.title, r.d.owner, r.d.activity].some((x) => x.toLowerCase().includes(q)))
    .sort((a, b) => {
      const order: Record<DecisionState, number> = { overdue: 0, due: 1, upcoming: 2, closed: 3 }
      return order[a.st.state] - order[b.st.state] || b.st.late - a.st.late
    })
  const detail = p.decisions.find((d) => d.id === detailId)

  const PromptRow = ({ d, label }: { d: Decision; label: string }) => (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <button onClick={() => setDetailId(d.id)} className="text-left text-sm text-slate-800 hover:underline">
        <span className="text-slate-400">{d.id}</span> {d.title}
        <span className="block text-xs text-slate-500">{d.owner} · needed {fmtDate(d.neededBy)} · {label}</span>
      </button>
      {editable && <Button size="sm" variant="secondary" onClick={() => closeDecision(user, d.id)}><CheckCircle2 className="h-3.5 w-3.5" />Close</Button>}
    </li>
  )

  return (
    <>
      <PageHeader title="Decision Log" subtitle="Decision Latency Ledger: each decision required from the client, its owner, when it was requested, when the programme needs it and when it was made.">
        {editable && <Button onClick={() => setForm({ mode: 'add' })}><Plus className="h-4 w-4" />Log a decision</Button>}
      </PageHeader>

      {editable ? (
        <DecisionPrompt>close or chase the {s.overdue} overdue decision{s.overdue === 1 ? '' : 's'} and the {s.due} falling due this week. Weekly entry should take about ten minutes.</DecisionPrompt>
      ) : (
        <div className="mb-6"><Note>Read only for your role. The Project Manager keeps the Decision Log up to date each week.</Note></div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Average time to decide" value={`${s.avgTurnaround} days`} hint={`${s.measured} decisions past their needed-by date`} alert={s.avgTurnaround > s.avgAllowed * 1.3} />
        <Stat label="Average time needed" value={`${s.avgAllowed} days`} hint="requested → needed-by" />
        <Stat label="Overdue" value={s.overdue} alert={s.overdue > 0} />
        <Stat label="Due this week" value={s.due} />
      </div>

      <Card title="Weekly prompt" icon={<BellRing className="h-4 w-4" />} className="mb-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-red-700">Overdue decisions ({overdue.length})</h3>
            {overdue.length ? <ul className="divide-y divide-slate-100">{overdue.map(({ d, st }) => <PromptRow key={d.id} d={d} label={st.label} />)}</ul> : <p className="mt-2 text-sm text-slate-500">None overdue.</p>}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-amber-700">Due this week ({dueThisWeek.length})</h3>
            {dueThisWeek.length ? <ul className="divide-y divide-slate-100">{dueThisWeek.map(({ d, st }) => <PromptRow key={d.id} d={d} label={st.label} />)}</ul> : <p className="mt-2 text-sm text-slate-500">Nothing due in the next seven days.</p>}
          </div>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs label="Filter by status" value={filter} onChange={setFilter} tabs={[
            { key: 'all', label: 'All', count: rows.length },
            { key: 'overdue', label: 'Overdue', count: s.overdue },
            { key: 'due', label: 'Due', count: s.due },
            { key: 'upcoming', label: 'Upcoming', count: s.upcoming },
            { key: 'closed', label: 'Closed', count: s.closed },
          ]} />
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <Input aria-label="Search decisions" placeholder="Search decisions" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 sm:w-56" />
            </div>
            <Select aria-label="Filter by owner" value={ownerFilter} onChange={(e) => setOwner(e.target.value)} className="sm:w-52">
              <option value="">All owners</option>
              {owners.map((o) => <option key={o}>{o}</option>)}
            </Select>
          </div>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-2 pr-3">Decision</th><th className="py-2 pr-3">Owner</th><th className="py-2 pr-3">Requested</th>
                <th className="py-2 pr-3">Needed by</th><th className="py-2 pr-3">Closed</th><th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Latency</th><th className="py-2 pr-3">Linked activity</th>
                {editable && <th className="py-2"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map(({ d }) => (
                <tr key={d.id} className="align-top hover:bg-slate-50">
                  <td className="py-3 pr-3">
                    <button onClick={() => setDetailId(d.id)} className="text-left font-medium text-slate-900 hover:text-indigo-700 hover:underline">{d.title}</button>
                    <div className="text-xs text-slate-500">{d.id}{d.reopened > 0 && ` · re-opened ${d.reopened}×`}</div>
                  </td>
                  <td className="py-3 pr-3 text-slate-700">{d.owner}</td>
                  <td className="py-3 pr-3 text-slate-700">{fmtDate(d.requested)}</td>
                  <td className="py-3 pr-3 text-slate-700">{fmtDate(d.neededBy)}<div className="text-xs text-slate-400">Wk {projectWeek(d.neededBy)}</div></td>
                  <td className="py-3 pr-3 text-slate-700">{d.closed ? <>{fmtDate(d.closed)}<div className="text-xs text-slate-400">Wk {projectWeek(d.closed)}</div></> : 'Open'}</td>
                  <td className="py-3 pr-3"><StatusBadge decision={d} /></td>
                  <td className="py-3 pr-3"><LatencyBadge decision={d} /></td>
                  <td className="py-3 pr-3 text-slate-700">{d.activity}</td>
                  {editable && (
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" aria-label={`Edit ${d.id}`} onClick={() => setForm({ mode: 'edit', decision: d })}><Pencil className="h-3.5 w-3.5" /></Button>
                        {!d.closed && <Button size="sm" variant="secondary" onClick={() => closeDecision(user, d.id)}>Close</Button>}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {!visible.length && <tr><td colSpan={9} className="py-8 text-center text-slate-500">No decisions match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-slate-500">Week numbers follow the project's Decision Log weeks (Week 1 = w/c 24 Aug 2026). Changes are kept in this browser session only and reset on reload.</p>
      </Card>

      {form?.mode === 'add' && <DecisionForm onClose={() => setForm(null)} onSave={(d) => addDecision(user, d)} />}
      {form?.mode === 'edit' && <DecisionForm initial={form.decision} onClose={() => setForm(null)} onSave={(d) => editDecision(user, form.decision.id, d)} />}
      {detail && <DecisionDetails decision={detail} onClose={() => setDetailId(null)} />}
    </>
  )
}
