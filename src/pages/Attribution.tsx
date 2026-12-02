import { useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft, Network } from 'lucide-react'
import { useProjects } from '../context/ProjectContext'
import { Badge, Card, DecisionPrompt, Illustrative, Note, PageHeader, scoreTone } from '../components/ui'
import { LatencyBadge, StatusBadge } from '../components/DecisionBadge'
import EvidenceList from '../components/EvidenceList'
import { fmtDate } from '../lib/dates'
import { gbp, pct } from '../lib/format'
import type { Lens } from '../types'

const LENSES: Lens[] = ['Complexity', 'Governance', 'Decision', 'Behavioural', 'Phase']
const LENS_COLOUR: Record<Lens, string> = { Complexity: '#64748b', Governance: '#dc2626', Decision: '#f59e0b', Behavioural: '#8b5cf6', Phase: '#0ea5e9' }

export default function Attribution() {
  const { project: p } = useProjects()
  const [params, setParams] = useSearchParams()
  const drivers = [...p.drivers].sort((a, b) => b.points - a.points)
  const total = drivers.reduce((t, d) => t + d.points, 0) || 1
  const selected = drivers.find((d) => d.id === params.get('driver')) ?? drivers[0]
  const select = (id: string) => setParams({ driver: id }, { replace: true })

  const decisions = selected.decisions.map((id) => p.decisions.find((d) => d.id === id)).filter((d) => d !== undefined)
  const changes = selected.changes.map((id) => p.changes.find((c) => c.id === id)).filter((c) => c !== undefined)
  const floatPath = p.floatPaths.find((f) => f.name === selected.floatPath)
  const related = new Set([...selected.decisions, ...selected.changes])
  const evidence = p.evidence.filter((e) => related.has(e.relatedItem) || (selected.estimates && e.type === 'Cost report import'))
  const interventions = p.interventions.filter((i) => i.driver === selected.id)

  return (
    <>
      <PageHeader title="Attribution Map" subtitle={`${p.name}: ranked drivers of exposure, grouped by the five lenses. Each driver links to the decisions, changes, estimates and evidence records behind it.`}>
        <Link to="/overview" className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to Project Overview
        </Link>
      </PageHeader>
      <DecisionPrompt>
        which driver should be addressed first? The top driver, {drivers[0].name.toLowerCase()}, accounts for {Math.round((drivers[0].points / total) * 100)}% of the attributed movement.{' '}
        <Link to="/interventions" className="font-semibold underline">See recommended interventions</Link>.
      </DecisionPrompt>

      <Card title="Drivers grouped by the five lenses" className="mb-6" action={<Illustrative />}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {LENSES.map((lens) => {
            const ds = drivers.filter((d) => d.lens === lens)
            return (
              <div key={lens} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><span className="h-2.5 w-2.5 rounded-full" style={{ background: LENS_COLOUR[lens] }} />{lens}</div>
                <div className="mt-1 flex items-baseline gap-2"><span className="text-xl font-semibold text-slate-900">{p.subIndices[lens]}</span><Badge tone={scoreTone(p.subIndices[lens])}>sub-index</Badge></div>
                {ds.length ? (
                  <ul className="mt-1 space-y-0.5">
                    {ds.map((d) => (
                      <li key={d.id}>
                        <button onClick={() => select(d.id)} className={`text-left text-xs hover:underline ${d.id === selected.id ? 'font-semibold text-indigo-700' : 'text-slate-600'}`}>
                          #{drivers.indexOf(d) + 1} {d.name} (+{d.points})
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <div className="mt-1 text-xs text-slate-500">No change attributed this period</div>}
              </div>
            )
          })}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(280px,1fr)_2fr] [&>*]:min-w-0">
        <Card title="Ranked drivers" icon={<Network className="h-4 w-4" />}>
          <p className="mb-3 text-xs text-slate-500">Score movement {p.previousScore} → {p.score}. Select a driver to see its supporting records.</p>
          <ol className="space-y-2" role="listbox" aria-label="Exposure drivers">
            {drivers.map((d, i) => {
              const share = Math.round((d.points / total) * 100)
              const on = d.id === selected.id
              return (
                <li key={d.id}>
                  <button role="option" aria-selected={on} onClick={() => select(d.id)}
                    className={`w-full rounded-lg border p-3 text-left transition ${on ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <div className="flex items-start gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-slate-900">{d.name}</div>
                        <div className="text-xs text-slate-500">{d.lens} lens</div>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${share}%`, background: LENS_COLOUR[d.lens] }} /></div>
                          <span className="w-20 text-right text-xs text-slate-700">+{d.points} pts · {share}%</span>
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              )
            })}
          </ol>
        </Card>

        <div className="min-w-0 space-y-6">
          <Card title={selected.name} action={<Badge tone="violet">{selected.lens} lens</Badge>}>
            <p className="text-sm leading-relaxed text-slate-700">{selected.explanation}</p>
            <p className="mt-2 text-xs text-slate-500">Contribution: +{selected.points} of the {total} attributed points ({Math.round((selected.points / total) * 100)}%). Illustrative mock result; no attribution formula is implemented.</p>
            {interventions.length > 0 && (
              <p className="mt-3 text-sm">Recommended: {interventions.map((i) => <Link key={i.id} to="/interventions" className="mr-2 font-medium text-indigo-600 hover:underline">{i.id} {i.action}</Link>)}</p>
            )}
          </Card>

          {decisions.length > 0 && (
            <Card title="Supporting decisions">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-2 pr-3">Decision</th><th className="py-2 pr-3">Owner</th><th className="py-2 pr-3">Needed by</th><th className="py-2 pr-3">Status</th><th className="py-2">Latency</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {decisions.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2 pr-3"><span className="text-slate-400">{d.id}</span> {d.title}<div className="text-xs text-slate-500">Holds: {d.activity}</div></td>
                        <td className="py-2 pr-3">{d.owner}</td>
                        <td className="py-2 pr-3 whitespace-nowrap">{fmtDate(d.neededBy)}</td>
                        <td className="py-2 pr-3"><StatusBadge decision={d} /></td>
                        <td className="py-2"><LatencyBadge decision={d} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {changes.length > 0 && (
            <Card title="Supporting changes">
              <ul className="divide-y divide-slate-100">
                {changes.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <span><span className="text-slate-400">{c.id}</span> {c.title}<span className="block text-xs text-slate-500">Raised {fmtDate(c.raised)} · {c.closed ? `closed ${fmtDate(c.closed)}` : 'open'}{c.decision ? ` · linked to ${c.decision}` : ''}</span></span>
                    <span className="flex items-center gap-2">{c.reopenedDecision && <Badge tone="amber">Re-opened a decision</Badge>}<span className="text-slate-700">+{gbp(c.value)}</span></span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {selected.estimates && (
            <Card title="Supporting estimates" action={<Illustrative>Reference range illustrative</Illustrative>}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-2 pr-3">Estimate</th><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Value</th><th className="py-2 pr-3">Change vs business case</th><th className="py-2">Reference-class P50–P80</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {p.estimates.map((e) => (
                      <tr key={e.label}>
                        <td className="py-2 pr-3 font-medium text-slate-900">{e.label}</td>
                        <td className="py-2 pr-3">{e.date}</td>
                        <td className="py-2 pr-3">{gbp(e.value)}</td>
                        <td className="py-2 pr-3">{pct((e.value / p.estimates[0].value - 1) * 100)}</td>
                        <td className="py-2">{gbp(e.refLow)} – {gbp(e.refHigh)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {floatPath && (
            <Card title="Supporting programme data">
              <p className="text-sm text-slate-700">Near-critical path: {floatPath.name}.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {floatPath.series.map((pt) => <span key={pt.month} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-700">{pt.month}: <span className="font-semibold">{pt.days} days</span></span>)}
              </div>
            </Card>
          )}

          <Card title="Linked evidence records">
            <div className="mb-3"><Note>Timestamped records behind this driver, from the Evidence Trail.</Note></div>
            <EvidenceList records={evidence} />
          </Card>
        </div>
      </div>
    </>
  )
}
