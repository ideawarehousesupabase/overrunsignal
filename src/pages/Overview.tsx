import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, FileText, Gauge, LineChart as LineIcon, Target } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useUser } from '../context/AuthContext'
import { useProjects } from '../context/ProjectContext'
import ScoreGauge from '../components/ScoreGauge'
import Indicators from '../components/Indicators'
import Retrospective from '../components/Retrospective'
import { Badge, Card, DecisionPrompt, Illustrative, PageHeader, Tabs, TONE_HEX, scoreTone } from '../components/ui'
import { LENS_INFO } from '../data/mockData'
import { buildNarrative } from '../lib/narrative'
import { latencySummary } from '../lib/latency'
import { fmtDate } from '../lib/dates'
import { gbp } from '../lib/format'
import type { Lens, Project, Role } from '../types'

const LENSES: Lens[] = ['Complexity', 'Governance', 'Decision', 'Behavioural', 'Phase']
const MONTHS: Record<string, string> = { Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November' }

function Prompt({ project: p, role }: { project: Project; role: Role }) {
  const s = latencySummary(p.decisions)
  const pending = p.interventions.filter((i) => i.status === 'pending').length
  switch (role) {
    case 'pm':
      return <DecisionPrompt>{s.overdue} decisions are past their needed-by date and {s.due} fall due this week. <Link to="/decisions" className="font-semibold underline">Update the Decision Log</Link>.</DecisionPrompt>
    case 'sponsor':
      return <DecisionPrompt>{pending} recommended intervention{pending === 1 ? ' awaits' : 's await'} your approval{p.boardPack.approved ? '' : ', and the board pack is waiting for sign-off'}. <Link to="/interventions" className="font-semibold underline">Review interventions</Link>.</DecisionPrompt>
    case 'board':
      return <DecisionPrompt>is the board content with the exposure trend and the actions recommended to the Sponsor? <Link to="/board-pack" className="font-semibold underline">Read the board pack</Link>.</DecisionPrompt>
    case 'pmo':
      return <DecisionPrompt>which of the organisation’s projects needs attention this month? Select a project below to review it.</DecisionPrompt>
    case 'partner':
      return <DecisionPrompt>prepare the client diagnostic and board pack for {p.shortName}. <Link to="/board-pack" className="font-semibold underline">Open the board pack</Link>.</DecisionPrompt>
  }
}

// A simple list of the organisation's projects. Cross-project benchmarking of governance metrics is
// Portfolio Benchmarking (Release 3 in the business plan) and is deliberately not included.
function ProgrammeView() {
  const { projects, project, selectProject } = useProjects()
  return (
    <Card title="Organisation projects" icon={<Building2 className="h-4 w-4" />} className="mb-6" action={<Illustrative />}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="py-2 pr-3">Project</th><th className="py-2 pr-3">Exposure</th><th className="py-2 pr-3">Movement</th>
              <th className="py-2 pr-3">Contractor status</th><th className="py-2 pr-3">Forecast completion</th><th className="py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {projects.map((p) => {
              const delta = p.score - p.previousScore
              return (
                <tr key={p.id} className={p.id === project.id ? 'bg-indigo-50/50' : ''}>
                  <td className="py-2 pr-3 font-medium text-slate-900">{p.shortName} <span className="font-normal text-slate-400">· {gbp(p.value)}</span></td>
                  <td className="py-2 pr-3"><Badge tone={scoreTone(p.score)}>{p.score}</Badge></td>
                  <td className={`py-2 pr-3 ${delta > 0 ? 'text-red-700' : 'text-emerald-700'}`}>{delta > 0 ? '+' : ''}{delta}</td>
                  <td className="py-2 pr-3">{p.contractorStatus.split(' (')[0]}</td>
                  <td className="py-2 pr-3">{fmtDate(p.forecastCompletion)}</td>
                  <td className="py-2 text-right">
                    {p.id !== project.id && <button onClick={() => selectProject(p.id)} className="text-sm font-medium text-indigo-600 hover:underline">View</button>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export default function Overview() {
  const user = useUser()
  const { project: p } = useProjects()
  const [tab, setTab] = useState<'current' | 'retro'>('current')
  const n = buildNarrative(p)
  const tone = scoreTone(p.score)
  const topDrivers = [...p.drivers].sort((a, b) => b.points - a.points).slice(0, 3)

  const info: [string, string][] = [
    ['Project reference', p.reference],
    ['Project type', p.type],
    ['Phase', `${p.phase} (${p.stage})`],
    ['Procurement route', p.procurementRoute],
    ['Project value', gbp(p.value)],
    ['Approved budget', gbp(p.approvedBudget)],
    ['Baseline completion', fmtDate(p.baselineCompletion)],
    ['Current forecast completion', fmtDate(p.forecastCompletion)],
  ]

  return (
    <>
      <PageHeader title={p.name} subtitle={`Sponsor: ${p.sponsor} · Project Manager: ${p.projectManager} · Data as at 30 Nov 2026`}>
        <Tabs label="Overview view" value={tab} onChange={setTab} tabs={[{ key: 'current', label: 'Current position' }, { key: 'retro', label: 'Retrospective diagnostic' }]} />
      </PageHeader>

      {tab === 'retro' ? (
        <Retrospective project={p} />
      ) : (
        <>
          <Prompt project={p} role={user.role} />
          {(user.role === 'pmo' || user.role === 'partner') && <ProgrammeView />}

          <div className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
            <Card title="Overrun Exposure Score" icon={<Gauge className="h-4 w-4" />} action={<Illustrative />}>
              <div className="flex flex-col items-center">
                <ScoreGauge score={p.score} band={p.band} />
                <p className="mt-1 text-sm text-slate-600">
                  <span className={`font-semibold ${p.score > p.previousScore ? 'text-red-600' : 'text-emerald-600'}`}>{p.previousScore} → {p.score}</span> since {MONTHS[p.history[p.history.length - 3].month] ?? p.history[p.history.length - 3].month}
                </p>
                <p className="mt-1 text-xs text-slate-500">Confidence band {p.band[0]}–{p.band[1]}</p>
              </div>
            </Card>

            <Card title="Project information" icon={<FileText className="h-4 w-4" />} className="xl:col-span-2">
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                {info.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="text-right font-medium text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-slate-500">Contractor status: {p.contractorStatus}. {p.forecastNote}.</p>
            </Card>

            <Card title="Five lenses (sub-indices)" className="xl:col-span-2" action={<Illustrative />}>
              <ul className="space-y-3">
                {LENSES.map((lens) => {
                  const v = p.subIndices[lens]
                  return (
                    <li key={lens}>
                      <div className="mb-1 flex justify-between text-sm"><span className="font-medium text-slate-800">{lens}</span><span className="text-slate-600">{v}</span></div>
                      <div className="h-2.5 rounded-full bg-slate-100" role="meter" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={`${lens} sub-index`}>
                        <div className="h-2.5 rounded-full" style={{ width: `${v}%`, background: TONE_HEX[scoreTone(v)] }} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{LENS_INFO[lens]}</p>
                    </li>
                  )
                })}
              </ul>
            </Card>

            <Card title={topDrivers.length === 3 ? 'Top three drivers' : 'Top drivers'} icon={<Target className="h-4 w-4" />} action={<Illustrative />}>
              <ol className="space-y-4">
                {topDrivers.map((d, i) => (
                  <li key={d.id} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">{i + 1}</span>
                    <div>
                      <div className="text-sm font-medium text-slate-900">{d.name}</div>
                      <div className="text-xs text-slate-500">{d.lens} lens · {d.points > 0 ? `+${d.points} point${d.points === 1 ? '' : 's'}` : 'no change this period'}</div>
                      <Link to={`/attribution?driver=${d.id}`} className="text-xs font-medium text-indigo-600 hover:underline">View supporting evidence →</Link>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>

            <Card title="Exposure movement" icon={<LineIcon className="h-4 w-4" />} className="xl:col-span-2" action={<Illustrative />}>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={p.history} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#f1f5f9" vertical={false} />
                    <ReferenceArea y1={p.band[0]} y2={p.band[1]} x1={p.history[p.history.length - 1].month} x2={p.history[p.history.length - 1].month} fill={TONE_HEX[tone]} fillOpacity={0.15} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" name="Exposure Score" stroke={TONE_HEX[tone]} strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Summary">
              <p className="text-sm font-medium leading-relaxed text-slate-900">{n.headline}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{n.decisions}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-700"><span className="font-medium text-slate-900">Needs attention: </span>{n.attention}</p>
            </Card>
          </div>

          <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Indicators this month</h2>
          <Indicators project={p} />
        </>
      )}
    </>
  )
}
