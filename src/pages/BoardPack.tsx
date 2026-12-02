import { useState } from 'react'
import type { ReactNode } from 'react'
import { CheckCircle2, Printer } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { useUser } from '../context/AuthContext'
import { useProjects } from '../context/ProjectContext'
import ScoreGauge from '../components/ScoreGauge'
import { Badge, Button, Card, DecisionPrompt, Note, PageHeader, Tabs, TONE_HEX, scoreTone } from '../components/ui'
import { ORGANISATION } from '../data/mockData'
import { buildNarrative } from '../lib/narrative'
import { decisionStatus } from '../lib/latency'
import { fmtDate, fmtDateTime } from '../lib/dates'
import { gbp, pct } from '../lib/format'
import { can, ROLES } from '../lib/roles'
import type { Lens } from '../types'

const LENSES: Lens[] = ['Complexity', 'Governance', 'Decision', 'Behavioural', 'Phase']

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid border-t border-slate-200 pt-5">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500"><span className="mr-2 text-slate-400">{n}.</span>{title}</h3>
      {children}
    </section>
  )
}

export default function BoardPack() {
  const user = useUser()
  const { project: p, approveBoardPack, logEvidence, notify } = useProjects()
  const [period, setPeriod] = useState<'monthly' | 'quarterly'>('monthly')
  const n = buildNarrative(p)
  const canApprove = can.approveBoardPack(user.role)
  const months = period === 'monthly' ? 2 : 4
  const movement = p.history.slice(-months)
  const from = movement[0]
  const drivers = [...p.drivers].sort((a, b) => b.points - a.points).slice(0, 3)
  const keyDecisions = p.decisions
    .map((d) => ({ d, s: decisionStatus(d) }))
    .filter(({ s }) => s.late > 0)
    .sort((a, b) => b.s.late - a.s.late)
    .slice(0, 6)
  const decided = p.interventions.filter((i) => i.status !== 'pending')
  const evidenceRefs = p.evidence.filter((e) => keyDecisions.some(({ d }) => d.id === e.relatedItem) || e.type === 'Sponsor decision' || e.type === 'Programme import' || e.type === 'Cost report import').slice(-10)
  const title = period === 'monthly' ? 'Monthly board pack · November 2026' : 'Quarterly board pack · three months to 30 November 2026'

  const exportPack = () => {
    logEvidence(user, `${title} exported (print / PDF)`, 'Board pack', 'Board pack')
    notify('Opening the print dialog. Choose "Save as PDF" to export.')
    window.setTimeout(() => window.print(), 300)
  }

  return (
    <>
      <div className="no-print">
        <PageHeader title="Board Pack Preview" subtitle="Plain-English, evidence-backed report for the project board and Sponsor, generated from the project's records.">
          <Tabs label="Reporting period" value={period} onChange={setPeriod} tabs={[{ key: 'monthly', label: 'Monthly' }, { key: 'quarterly', label: 'Quarterly' }]} />
        </PageHeader>
        {canApprove && !p.boardPack.approved ? (
          <DecisionPrompt>review the machine-drafted narrative and approve it before it is issued to the board.</DecisionPrompt>
        ) : !p.boardPack.approved ? (
          <div className="mb-6"><Note>This draft is awaiting Sponsor approval. Machine-drafted text stays labelled until a named user approves it.</Note></div>
        ) : null}
        <div className="mb-4 flex flex-wrap gap-2">
          {canApprove && !p.boardPack.approved && <Button variant="success" onClick={() => approveBoardPack(user)}><CheckCircle2 className="h-4 w-4" />Approve board pack</Button>}
          <Button variant="secondary" onClick={exportPack}><Printer className="h-4 w-4" />Print / export PDF</Button>
        </div>
      </div>

      <Card className="print-plain mx-auto max-w-4xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">{ORGANISATION.name} · {title}</div>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">{p.name}</h2>
            <p className="text-sm text-slate-500">Prepared by {user.name}, {ROLES[user.role].label} · data as at 30 Nov 2026</p>
          </div>
          {p.boardPack.approved
            ? <Badge tone="green">Approved by {p.boardPack.approvedBy} · {p.boardPack.approvedAt && fmtDateTime(p.boardPack.approvedAt)}</Badge>
            : <Badge tone="amber">Machine-drafted · pending approval</Badge>}
        </header>

        <div className="mt-5 rounded-lg bg-slate-50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Summary for the board</div>
          <p className="mt-1 text-base font-medium leading-relaxed text-slate-900">{n.headline}</p>
        </div>

        <div className="mt-5 space-y-5">
          <Section n={1} title="Project overview">
            <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
              {([
                ['Reference', p.reference], ['Type', p.type], ['Phase', `${p.phase} (${p.stage})`], ['Procurement route', p.procurementRoute],
                ['Project value', gbp(p.value)], ['Approved budget', gbp(p.approvedBudget)],
                ['Baseline completion', fmtDate(p.baselineCompletion)], ['Forecast completion', fmtDate(p.forecastCompletion)],
              ] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-slate-500">{k}</dt><dd className="font-medium text-slate-900">{v}</dd></div>)}
            </dl>
          </Section>

          <Section n={2} title="Overrun Exposure Score, confidence band and five lenses">
            <div className="grid items-center gap-6 sm:grid-cols-[220px_1fr]">
              <div className="flex flex-col items-center">
                <ScoreGauge score={p.score} band={p.band} size={200} />
                <div className="text-xs text-slate-500">Confidence band {p.band[0]}–{p.band[1]} (illustrative)</div>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {LENSES.map((l) => (
                    <tr key={l} className="border-b border-slate-100">
                      <td className="py-1.5 text-slate-600">{l} sub-index</td>
                      <td className="py-1.5 text-right"><Badge tone={scoreTone(p.subIndices[l])}>{p.subIndices[l]}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section n={3} title="Exposure movement">
            <p className="text-sm text-slate-700">{from.month} {from.score} → Nov {p.score} ({p.score - from.score > 0 ? '+' : ''}{p.score - from.score} points this {period === 'monthly' ? 'month' : 'quarter'}).</p>
            <div className="mt-2 h-36">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={p.history} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Line dataKey="score" stroke={TONE_HEX[scoreTone(p.score)]} strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Section>

          <Section n={4} title="Top contributing drivers">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
              {drivers.map((d) => <li key={d.id}><span className="font-medium text-slate-900">{d.name}</span> ({d.lens} lens, +{d.points} points): {d.explanation}</li>)}
            </ol>
          </Section>

          <Section n={5} title="Important decisions and their latency">
            <p className="mb-2 text-sm text-slate-700">{n.decisions}</p>
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-1 pr-2 text-left">Decision</th><th className="py-1 pr-2 text-left">Owner</th><th className="py-1 text-right">Latency</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {keyDecisions.map(({ d, s }) => <tr key={d.id}><td className="py-1.5 pr-2">{d.id} {d.title}</td><td className="py-1.5 pr-2 text-slate-600">{d.owner}</td><td className={`py-1.5 text-right ${s.state === 'overdue' ? 'font-medium text-red-700' : ''}`}>{s.state === 'overdue' ? `Open, ${s.label}` : s.label}</td></tr>)}
              </tbody>
            </table>
          </Section>

          <Section n={6} title="Changes and estimate revisions">
            <p className="text-sm text-slate-700">{n.changes} {n.cost}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              {p.estimates.map((e) => <span key={e.label} className="rounded bg-slate-100 px-2 py-1">{e.label} ({e.date}): <span className="font-semibold">{gbp(e.value)}</span> {e !== p.estimates[0] && `(${pct((e.value / p.estimates[0].value - 1) * 100)})`}</span>)}
            </div>
            <p className="mt-2 text-sm text-slate-700">{n.programme}</p>
          </Section>

          <Section n={7} title="Recommended interventions">
            <ul className="space-y-1.5 text-sm text-slate-700">
              {p.interventions.map((i) => <li key={i.id}><span className="font-medium text-slate-900">{i.id} {i.action}</span> ({i.priority} priority, {i.responsible}). Expected effect: {i.expectedEffect}</li>)}
            </ul>
          </Section>

          <Section n={8} title="Sponsor decisions and recorded rationale">
            {decided.length ? (
              <ul className="space-y-1.5 text-sm text-slate-700">
                {decided.map((i) => <li key={i.id}>{i.id}: <span className="font-medium">{i.status}</span> by {i.decidedBy}. Rationale: “{i.rationale}”</li>)}
              </ul>
            ) : <p className="text-sm text-slate-500">No Sponsor decisions recorded yet this period.</p>}
          </Section>

          <Section n={9} title="Supporting evidence references">
            <ul className="space-y-1 text-xs text-slate-600">
              {evidenceRefs.map((e) => <li key={e.id}><span className="font-medium text-slate-800">{e.id}</span> · {fmtDateTime(e.at)} · {e.type} · {e.description}</li>)}
            </ul>
          </Section>
        </div>

        <p className="mt-6 border-t border-slate-200 pt-3 text-xs text-slate-500">
          OverrunSignal outputs support governance decisions and assurance reviews. They do not replace formal delay analysis by qualified experts and are not legal advice. Scores in this prototype are illustrative mock results.
        </p>
      </Card>
    </>
  )
}
