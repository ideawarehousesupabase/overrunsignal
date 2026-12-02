// Retrospective Diagnostic Mode: reconstructs the exposure history of a troubled project from its records.
import { useMemo, useState } from 'react'
import { History } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, Illustrative, Note } from './ui'
import { WEEK_ONE, addDays, fmtDate, projectWeek } from '../lib/dates'
import { decisionStatus } from '../lib/latency'
import type { Project } from '../types'

const SERIES = [
  { key: 'base', name: 'Exposure before the rise', color: '#cbd5e1' },
  { key: 'latency', name: 'Client decision latency (Governance)', color: '#dc2626' },
  { key: 'churn', name: 'Change churn (Decision)', color: '#f59e0b' },
  { key: 'drift', name: 'Estimate drift (Behavioural)', color: '#8b5cf6' },
  { key: 'float', name: 'Float erosion (Phase)', color: '#0ea5e9' },
] as const

type Event = { week: number; text: string; tone: 'red' | 'amber' | 'slate' }

function reconstructEvents(p: Project, lastWeek: number): Event[] {
  const events: Event[] = []
  const inRange = (w: number) => w >= 1 && w <= lastWeek
  p.decisions.forEach((d) => {
    const st = decisionStatus(d)
    const needWeek = projectWeek(d.neededBy)
    if (st.late > 0 && inRange(needWeek)) events.push({ week: needWeek, text: `${d.id} ${d.title}: needed-by date passed without a decision`, tone: 'red' })
    if (d.closed && st.late > 0 && inRange(projectWeek(d.closed))) events.push({ week: projectWeek(d.closed), text: `${d.id} ${d.title}: closed ${st.label}`, tone: 'amber' })
  })
  p.changes.forEach((c) => {
    const w = projectWeek(c.raised)
    if (c.reopenedDecision && inRange(w)) events.push({ week: w, text: `${c.id} ${c.title}: re-opened ${c.decision}`, tone: 'amber' })
  })
  return events.sort((a, b) => a.week - b.week)
}

export default function Retrospective({ project: p }: { project: Project }) {
  const lastWeek = p.retrospective[p.retrospective.length - 1].week
  const [week, setWeek] = useState(lastWeek)
  const events = useMemo(() => reconstructEvents(p, lastWeek), [p, lastWeek])
  const point = p.retrospective.find((r) => r.week === week) ?? p.retrospective[p.retrospective.length - 1]
  const contributions = SERIES.slice(1)
    .map((s) => ({ ...s, value: point[s.key] }))
    .sort((a, b) => b.value - a.value)
  const chartData = p.retrospective.map((r) => ({ ...r, label: `Wk ${r.week}` }))

  return (
    <div className="space-y-6">
      <Note>
        Retrospective Diagnostic Mode rebuilds the project's exposure week by week from its Decision Log, change register and
        programme and cost imports. It shows when exposure started to build and which drivers caused it. Weekly scores and
        contributions are illustrative mock results.
      </Note>

      <Card title="Reconstructed exposure history" icon={<History className="h-4 w-4" />} action={<Illustrative />}>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine x={`Wk ${week}`} stroke="#4f46e5" strokeDasharray="4 4" />
              {SERIES.map((s) => (
                <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stackId="1" stroke={s.color} fill={s.color} fillOpacity={0.75} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4">
          <label htmlFor="retro-week" className="text-sm font-medium text-slate-700">
            Replay week: <span className="text-indigo-700">Week {week}</span>{' '}
            <span className="font-normal text-slate-500">(w/c {fmtDate(addDays(WEEK_ONE, (week - 1) * 7))})</span>
          </label>
          <input id="retro-week" type="range" min={1} max={lastWeek} value={week} onChange={(e) => setWeek(Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr]">
          <div className="rounded-lg bg-slate-50 p-4 text-center">
            <div className="text-xs text-slate-500">Exposure in week {week}</div>
            <div className="mt-1 text-4xl font-bold text-slate-900">{point.score}</div>
          </div>
          <ul className="space-y-2">
            {contributions.map((c) => (
              <li key={c.key} className="flex items-center gap-3 text-sm">
                <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: c.color }} aria-hidden="true" />
                <span className="flex-1 text-slate-700">{c.name}</span>
                <span className="font-medium text-slate-900">+{c.value} pts</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card title="Reconstructed timeline of governance events">
        {events.length ? (
          <ol className="relative space-y-3 border-l border-slate-200 pl-5">
            {events.map((e, i) => (
              <li key={i} className={`relative ${e.week > week ? 'opacity-40' : ''}`}>
                <span className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ${e.tone === 'red' ? 'bg-red-500' : e.tone === 'amber' ? 'bg-amber-500' : 'bg-slate-400'}`} aria-hidden="true" />
                <span className="mr-2 text-xs font-semibold text-slate-500">Week {e.week}</span>
                <span className="text-sm text-slate-800">{e.text}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-500">No late decisions or re-opened scope in the reconstructed period.</p>
        )}
      </Card>
    </div>
  )
}
