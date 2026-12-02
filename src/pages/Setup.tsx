import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Building, ClipboardCheck, Plus, Trash2, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useUser } from '../context/AuthContext'
import { useProjects } from '../context/ProjectContext'
import { Alert, Badge, Button, Card, DecisionPrompt, Field, Illustrative, Input, Note, PageHeader, Select, Tabs } from '../components/ui'
import { COMPLEXITY_ITEMS, COMPLEXITY_SCALE } from '../data/complexity'
import type { ComplexityCategory } from '../data/complexity'
import { REFERENCE_CLASSES, RC_FILTERS } from '../data/referenceClasses'
import type { ReferenceClass } from '../data/referenceClasses'
import { fmtDate, fromInputDate, toInputDate } from '../lib/dates'
import { gbp } from '../lib/format'
import type { GovernanceBody } from '../types'

const PROJECT_TYPES = ['Primary school', 'Secondary school', 'Health centre', 'University teaching building', 'Leisure centre', 'Housing regeneration phase']
const ROUTES = ['Design and build', 'Traditional', 'Two-stage design and build', 'Framework call-off']
const PHASES = ['Design', 'Procurement', 'Construction', 'Commissioning']
const CATEGORIES: ComplexityCategory[] = ['Technical', 'Organisational', 'Interface']

type Section = 'project' | 'complexity' | 'reference'

function ProjectInfo() {
  const user = useUser()
  const { project: p, updateSetup } = useProjects()
  const initial = () => ({
    name: p.name, reference: p.reference, type: p.type, value: String(p.value), approvedBudget: String(p.approvedBudget),
    procurementRoute: p.procurementRoute, phase: p.phase, baselineCompletion: toInputDate(p.baselineCompletion),
    governance: p.governance.map((g) => ({ ...g })),
  })
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  useEffect(() => setForm(initial()), [p.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const setGov = (i: number, k: keyof GovernanceBody, v: string) =>
    setForm({ ...form, governance: form.governance.map((g, j) => (j === i ? { ...g, [k]: v } : g)) })

  const save = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const value = Number(form.value)
    const budget = Number(form.approvedBudget)
    if (!form.name.trim() || !form.reference.trim()) return setError('Project name and reference are required.')
    if (!(value > 0) || !(budget > 0)) return setError('Project value and approved budget must be positive amounts in pounds.')
    if (!form.baselineCompletion) return setError('Enter the baseline completion date.')
    updateSetup(user, {
      name: form.name.trim(), reference: form.reference.trim(), type: form.type, value, approvedBudget: budget,
      procurementRoute: form.procurementRoute, phase: form.phase, baselineCompletion: fromInputDate(form.baselineCompletion),
      governance: form.governance.filter((g) => g.body.trim()),
    })
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <Card title="Project information" icon={<Building className="h-4 w-4" />}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Field label="Project name" htmlFor="s-name"><Input id="s-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Project reference" htmlFor="s-ref"><Input id="s-ref" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field>
          <Field label="Project type" htmlFor="s-type">
            <Select id="s-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{PROJECT_TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
          </Field>
          <Field label="Project value (£)" htmlFor="s-value" hint={Number(form.value) > 0 ? gbp(Number(form.value)) : undefined}>
            <Input id="s-value" inputMode="numeric" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value.replace(/[^\d]/g, '') })} />
          </Field>
          <Field label="Procurement route" htmlFor="s-route">
            <Select id="s-route" value={form.procurementRoute} onChange={(e) => setForm({ ...form, procurementRoute: e.target.value })}>{ROUTES.map((r) => <option key={r}>{r}</option>)}</Select>
          </Field>
          <Field label="Project phase" htmlFor="s-phase">
            <Select id="s-phase" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value })}>{PHASES.map((r) => <option key={r}>{r}</option>)}</Select>
          </Field>
        </div>
      </Card>

      <Card title="Baselines" icon={<ClipboardCheck className="h-4 w-4" />}>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <div className="mb-1 text-sm font-medium text-slate-700">Baseline programme</div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
              <div className="font-medium text-slate-900">{p.baselineProgramme.file}</div>
              <div className="text-xs text-slate-500">{p.baselineProgramme.activities.toLocaleString('en-GB')} activities · start {fmtDate(p.baselineProgramme.start)}</div>
            </div>
            <Link to="/import" className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:underline">Import a new programme file →</Link>
          </div>
          <Field label="Baseline completion date" htmlFor="s-completion">
            <Input id="s-completion" type="date" value={form.baselineCompletion} onChange={(e) => setForm({ ...form, baselineCompletion: e.target.value })} />
          </Field>
          <Field label="Approved cost baseline (£)" htmlFor="s-budget" hint={Number(form.approvedBudget) > 0 ? gbp(Number(form.approvedBudget)) : undefined}>
            <Input id="s-budget" inputMode="numeric" value={form.approvedBudget} onChange={(e) => setForm({ ...form, approvedBudget: e.target.value.replace(/[^\d]/g, '') })} />
          </Field>
        </div>
        <p className="mt-3 text-xs text-slate-500">Optimism-bias position at baseline: {p.optimismBias}.</p>
      </Card>

      <Card title="Governance structure" icon={<Users className="h-4 w-4" />} action={
        <Button variant="secondary" size="sm" onClick={() => setForm({ ...form, governance: [...form.governance, { body: '', role: '', limit: '' }] })}><Plus className="h-3.5 w-3.5" />Add body</Button>
      }>
        <p className="mb-3 text-sm text-slate-600">Project board, change authority and delegated limits. Decisions are compared with these limits to find bottlenecks.</p>
        <div className="space-y-3">
          {form.governance.map((g, i) => (
            <div key={i} className="grid gap-2 rounded-lg border border-slate-200 p-3 md:grid-cols-[1fr_1.5fr_1fr_auto] md:items-end">
              <Field label="Body or role" htmlFor={`g-body-${i}`}><Input id={`g-body-${i}`} value={g.body} onChange={(e) => setGov(i, 'body', e.target.value)} /></Field>
              <Field label="Responsibility" htmlFor={`g-role-${i}`}><Input id={`g-role-${i}`} value={g.role} onChange={(e) => setGov(i, 'role', e.target.value)} /></Field>
              <Field label="Delegated limit" htmlFor={`g-limit-${i}`}><Input id={`g-limit-${i}`} value={g.limit} onChange={(e) => setGov(i, 'limit', e.target.value)} /></Field>
              <Button variant="ghost" aria-label={`Remove ${g.body || 'row'}`} onClick={() => setForm({ ...form, governance: form.governance.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      </Card>

      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex gap-2">
        <Button type="submit">Save project setup</Button>
        <Button variant="secondary" onClick={() => setForm(initial())}>Reset</Button>
      </div>
    </form>
  )
}

function ComplexityProfiler({ answers, setAnswers }: { answers: Record<number, number>; setAnswers: (a: Record<number, number>) => void }) {
  const answered = Object.keys(answers).length
  const avg = (c: ComplexityCategory) => {
    const items = COMPLEXITY_ITEMS.filter((i) => i.category === c && answers[i.id])
    return items.length ? items.reduce((t, i) => t + answers[i.id], 0) / items.length : 0
  }
  return (
    <div className="space-y-6">
      <Note>The business plan specifies a 24-item instrument across technical, organisational and interface complexity, completed at onboarding and at each stage gate. The real item wording is proprietary, so the wording here is illustrative.</Note>
      <div className="grid gap-3 sm:grid-cols-3">
        {CATEGORIES.map((c) => {
          const a = avg(c)
          return (
            <div key={c} className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="text-xs text-slate-500">{c} complexity</div>
              <div className="mt-1 text-lg font-semibold text-slate-900">{a ? a.toFixed(1) : '—'} <span className="text-sm font-normal text-slate-500">/ 5 average rating</span></div>
            </div>
          )
        })}
      </div>
      {CATEGORIES.map((c) => (
        <Card key={c} title={`${c} complexity`}>
          <ul className="divide-y divide-slate-100">
            {COMPLEXITY_ITEMS.filter((i) => i.category === c).map((item) => (
              <li key={item.id} className="flex flex-col gap-2 py-3 lg:flex-row lg:items-center lg:justify-between">
                <span id={`q-${item.id}`} className="text-sm text-slate-800"><span className="mr-2 text-slate-400">{item.id}.</span>{item.text}</span>
                <div role="radiogroup" aria-labelledby={`q-${item.id}`} className="flex flex-wrap gap-1">
                  {COMPLEXITY_SCALE.map((label, i) => {
                    const v = i + 1
                    const on = answers[item.id] === v
                    return (
                      <button key={label} type="button" role="radio" aria-checked={on} onClick={() => setAnswers({ ...answers, [item.id]: v })}
                        className={`rounded-md px-2.5 py-1 text-xs ring-1 ring-inset transition ${on ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'}`}>
                        {label}
                      </button>
                    )
                  })}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ))}
      <p className="text-sm text-slate-600">{answered} of 24 items answered.</p>
    </div>
  )
}

function ReferenceLibrary({ selected, setSelected }: { selected: string; setSelected: (id: string) => void }) {
  const { project: p } = useProjects()
  const [filters, setFilters] = useState({ projectType: p.type, region: '', procurementRoute: '', country: '' })
  const list = REFERENCE_CLASSES.filter((r) =>
    (Object.keys(filters) as (keyof typeof filters)[]).every((k) => !filters[k] || r[k] === filters[k]))
  const current = REFERENCE_CLASSES.find((r) => r.id === selected)
  const assigned = REFERENCE_CLASSES.find((r) => r.id === p.referenceClassId)
  const describe = (rc?: ReferenceClass) => (rc ? `${rc.id} · ${rc.projectType} · ${rc.region} · ${rc.procurementRoute} · ${rc.country}` : 'None')
  const labels: Record<keyof typeof filters, string> = { projectType: 'Project type', region: 'Region', procurementRoute: 'Procurement route', country: 'Country' }

  return (
    <div className="space-y-6">
      <Note>Reference classes are sets of comparable completed projects whose outcomes calibrate the exposure assessment from the first project. Classes are compared by project type, region, procurement route and country. The classes and figures below are illustrative sample data, not published data.</Note>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="text-xs text-slate-500">Assigned to this project</div>
          <div className="mt-1 text-sm font-medium text-slate-900">{describe(assigned)}</div>
        </div>
        <div className={`rounded-lg border p-3 ${selected === p.referenceClassId ? 'border-slate-200 bg-white' : 'border-amber-200 bg-amber-50'}`}>
          <div className="text-xs text-slate-500">{selected === p.referenceClassId ? 'Selected (already assigned)' : 'Selected, not yet saved: use "Save assessment"'}</div>
          <div className="mt-1 text-sm font-medium text-slate-900">{describe(current)}</div>
        </div>
      </div>
      <Card title="Find a reference class" icon={<BookOpen className="h-4 w-4" />}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(filters) as (keyof typeof filters)[]).map((k) => (
            <Field key={k} label={labels[k]} htmlFor={`rc-${k}`}>
              <Select id={`rc-${k}`} value={filters[k]} onChange={(e) => setFilters({ ...filters, [k]: e.target.value })}>
                <option value="">All</option>
                {RC_FILTERS[k].map((v) => <option key={v}>{v}</option>)}
              </Select>
            </Field>
          ))}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="py-2 pr-3" /><th className="py-2 pr-3">Reference class</th><th className="py-2 pr-3">Projects</th><th className="py-2 pr-3">Cost overrun median / P80</th><th className="py-2">Time overrun median / P80</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((r) => (
                <tr key={r.id} className={`cursor-pointer ${r.id === selected ? 'bg-indigo-50' : 'hover:bg-slate-50'}`} onClick={() => setSelected(r.id)}>
                  <td className="py-2 pr-3"><input type="radio" name="rc" checked={r.id === selected} onChange={() => setSelected(r.id)} aria-label={`Select ${r.id}`} className="accent-indigo-600" /></td>
                  <td className="py-2 pr-3"><span className="text-slate-400">{r.id}</span> {r.projectType} · {r.region} · {r.procurementRoute} · {r.country}</td>
                  <td className="py-2 pr-3">{r.projects}</td>
                  <td className="py-2 pr-3">+{r.costMedian}% / +{r.costP80}%</td>
                  <td className="py-2">+{r.timeMedian}% / +{r.timeP80}%</td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={5} className="py-6 text-center text-slate-500">No reference class matches these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      {current && (
        <Card title={`Outcome distribution · ${current.id}`} action={<Illustrative />}>
          <p className="mb-3 text-sm text-slate-600">Share of the {current.projects} comparable projects by final cost overrun.</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={current.distribution} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="band" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v: number) => `${v}%`} />
                <Tooltip formatter={(v) => `${v}% of projects`} />
                <Bar dataKey="share" name="Share of projects" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  )
}

export default function Setup() {
  const user = useUser()
  const { project: p, saveAssessment } = useProjects()
  const [section, setSection] = useState<Section>('project')
  const [answers, setAnswers] = useState(p.complexity)
  const [rc, setRc] = useState(p.referenceClassId)
  useEffect(() => { setAnswers(p.complexity); setRc(p.referenceClassId) }, [p.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = useMemo(() => JSON.stringify(answers) !== JSON.stringify(p.complexity) || rc !== p.referenceClassId, [answers, rc, p])
  const assigned = REFERENCE_CLASSES.find((r) => r.id === p.referenceClassId)

  return (
    <>
      <PageHeader title="Project Setup & Assessment" subtitle="Onboard and baseline the project: project information, baselines, governance map, Complexity Profiler and reference class." />
      <DecisionPrompt>
        confirm the baseline, complete the Complexity Profiler and assign the reference class that will calibrate this project's assessment.
        Current reference class: <Badge tone="violet">{assigned ? `${assigned.id} ${assigned.projectType}, ${assigned.region}` : 'none'}</Badge>
      </DecisionPrompt>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Setup sections" value={section} onChange={setSection} tabs={[
          { key: 'project', label: 'Project & baseline' },
          { key: 'complexity', label: 'Complexity Profiler' },
          { key: 'reference', label: 'Reference-Class Library' },
        ]} />
        {section !== 'project' && (
          <Button onClick={() => saveAssessment(user, answers, rc)} disabled={!dirty}>{dirty ? 'Save assessment' : 'Assessment saved'}</Button>
        )}
      </div>
      {section === 'project' && <ProjectInfo />}
      {section === 'complexity' && <ComplexityProfiler answers={answers} setAnswers={setAnswers} />}
      {section === 'reference' && <ReferenceLibrary selected={rc} setSelected={setRc} />}
    </>
  )
}
