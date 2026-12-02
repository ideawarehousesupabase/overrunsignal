// The five analytical indicators (Decision latency, Change churn, Estimate drift, Float erosion, Risk register health).
import { Link } from 'react-router-dom'
import { AlertTriangle, Clock, GitPullRequest, Layers, TrendingUp } from 'lucide-react'
import {
  Area, CartesianGrid, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { Card, Illustrative, Stat } from './ui'
import { gbp, pct } from '../lib/format'
import { fmtDate } from '../lib/dates'
import { projectStats } from '../lib/narrative'
import type { Project } from '../types'

const LINE_COLOURS = ['#dc2626', '#d97706', '#2563eb']

export default function Indicators({ project: p }: { project: Project }) {
  const s = projectStats(p)
  const estimateData = p.estimates.map((e) => ({ label: e.label, forecast: e.value / 1e6, range: [e.refLow / 1e6, e.refHigh / 1e6] }))
  const floatData = p.floatPaths[0].series.map((pt, i) => {
    const row: Record<string, string | number> = { month: pt.month }
    p.floatPaths.forEach((fp, j) => { row[`p${j}`] = fp.series[i].days })
    return row
  })

  return (
    <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
      <Card title="Decision latency" icon={<Clock className="h-4 w-4" />} action={<Link to="/decisions" className="text-sm font-medium text-indigo-600 hover:underline">Decision Log →</Link>}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Avg time to decide" value={`${s.latency.avgTurnaround} days`} alert={s.latency.avgTurnaround > s.latency.avgAllowed * 1.3} hint={`${s.latency.measured} decisions`} />
          <Stat label="Avg time needed" value={`${s.latency.avgAllowed} days`} hint="requested → needed-by" />
          <Stat label="Overdue" value={s.latency.overdue} alert={s.latency.overdue > 0} />
          <Stat label="Due this week" value={s.latency.due} />
        </div>
        {s.overdue.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-sm">
            {s.overdue.slice(0, 3).map(({ d, s: st }) => (
              <li key={d.id} className="flex justify-between gap-3">
                <span className="text-slate-700"><span className="text-slate-400">{d.id}</span> {d.title}</span>
                <span className="shrink-0 font-medium text-red-700">{st.label}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Change churn" icon={<GitPullRequest className="h-4 w-4" />} action={<Link to="/attribution" className="text-sm font-medium text-indigo-600 hover:underline">Attribution →</Link>}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Re-opened decisions" value={s.latency.reopened} alert={s.latency.reopened >= 2} />
          <Stat label="CR cycle time" value={`${s.crCycle} days`} hint="average, closed CRs" />
          <Stat label="Scope movement" value={`+${gbp(s.scopeMovement)}`} hint={`${pct((s.scopeMovement / p.approvedBudget) * 100)} of budget`} />
          <Stat label="Change requests" value={p.changes.length} hint={`${p.changes.filter((c) => !c.closed).length} open`} />
        </div>
        <div className="mt-4">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Stakeholder conflict indicators</div>
          {p.stakeholderConflicts.length ? (
            <ul className="space-y-1 text-sm text-slate-700">
              {p.stakeholderConflicts.map((c) => <li key={c} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{c}</li>)}
            </ul>
          ) : <p className="text-sm text-slate-500">None flagged.</p>}
        </div>
      </Card>

      <Card title="Estimate drift" icon={<TrendingUp className="h-4 w-4" />} action={<Illustrative>Reference range illustrative</Illustrative>}>
        <p className="mb-3 text-sm text-slate-600">
          {gbp(s.first.value)} at business case → {gbp(s.latest.value)} now (<span className={s.drift > 3 ? 'font-semibold text-red-700' : 'font-semibold'}>{pct(s.drift)}</span>). Shaded band: reference-class P50–P80 range.
        </p>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={estimateData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} interval={0} angle={-15} textAnchor="end" height={45} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} domain={['dataMin - 0.5', 'dataMax + 0.5']} tickFormatter={(v: number) => `£${v.toFixed(1)}m`} />
              <Tooltip formatter={(v) => (Array.isArray(v) ? `£${Number(v[0]).toFixed(2)}m – £${Number(v[1]).toFixed(2)}m` : `£${Number(v).toFixed(2)}m`)} />
              <Area dataKey="range" name="Reference-class P50–P80" fill="#c7d2fe" stroke="none" fillOpacity={0.6} />
              <Line dataKey="forecast" name="Estimate" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Float erosion" icon={<Layers className="h-4 w-4" />}>
        <p className="mb-3 text-sm text-slate-600">
          Total float on near-critical paths (working days), from programme imports. Lowest now: <span className="font-semibold text-slate-900">{s.floatNow} days</span> on {s.worstFloat.name.toLowerCase()}.
        </p>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={floatData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {p.floatPaths.map((fp, j) => (
                <Line key={fp.name} dataKey={`p${j}`} name={fp.name} stroke={LINE_COLOURS[j % 3]} strokeWidth={2} dot={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Risk register health" icon={<AlertTriangle className="h-4 w-4" />} className="lg:col-span-2">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Risks on register" value={p.risks.total} />
          <Stat label="Stale (90+ days)" value={p.risks.stale} alert={p.risks.stale > 5} />
          <Stat label="Without an owner" value={p.risks.unowned} alert={p.risks.unowned > 0} />
          <Stat label="Not re-assessed since baseline" value={p.risks.notReassessed} alert={p.risks.notReassessed > 3} />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="py-2 pr-3">Flagged risk</th><th className="py-2 pr-3">Owner</th><th className="py-2 pr-3">Last reviewed</th><th className="py-2">Health check findings</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {p.risks.flagged.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-3"><span className="text-slate-400">{r.id}</span> {r.title}</td>
                  <td className="py-2 pr-3">{r.owner ?? <span className="font-medium text-red-700">No owner</span>}</td>
                  <td className="py-2 pr-3">{fmtDate(r.lastReviewed)}</td>
                  <td className="py-2 text-slate-600">{r.issues.join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
