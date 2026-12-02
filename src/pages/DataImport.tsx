// File-first integration (business plan section 6.3), simulated in the browser: no file is parsed or sent anywhere.
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { CheckCircle2, FileSpreadsheet, FileText, Mail, AlertTriangle, UploadCloud, XCircle, CalendarRange } from 'lucide-react'
import { useUser } from '../context/AuthContext'
import { useProjects } from '../context/ProjectContext'
import { Badge, Button, Card, DecisionPrompt, Note, PageHeader, Select } from '../components/ui'
import type { Tone } from '../components/ui'
import { addDays, DEMO_TODAY, fmtDateTime } from '../lib/dates'
import { gbp } from '../lib/format'
import type { ImportFormat, ImportRecord, Project } from '../types'

const FORMATS: { format: ImportFormat; ext: string; icon: typeof FileText; reads: string }[] = [
  { format: 'P6 XER', ext: '.xer', icon: CalendarRange, reads: 'Primavera P6 programme: activities, logic links, float, data date.' },
  { format: 'P6 XML', ext: '.xml', icon: CalendarRange, reads: 'Primavera P6 programme exported as XML.' },
  { format: 'MS Project XML', ext: '.xml', icon: CalendarRange, reads: 'Microsoft Project programme exported as XML.' },
  { format: 'XLSX cost report', ext: '.xlsx', icon: FileSpreadsheet, reads: 'Monthly cost report mapped to the client template.' },
  { format: 'CSV cost report', ext: '.csv', icon: FileSpreadsheet, reads: 'Cost report as comma-separated values.' },
  { format: 'Email-in', ext: '.eml', icon: Mail, reads: 'Monthly report emails; decisions and changes found need human confirmation.' },
]

type Check = { label: string; level: 'ok' | 'warn' | 'error' }
type Result = { status: ImportRecord['status']; summary: string; checks: Check[] }
type Candidate = { title: string; owner: string; activity: string; neededInDays: number; checked: boolean }

const SAMPLES: { label: string; name: string; size: number }[] = [
  { label: 'Programme update (P6 XER)', name: 'Programme_Update_Dec26.xer', size: 4_812_330 },
  { label: 'Programme (MS Project XML)', name: 'Programme_Update_Dec26_MSP.xml', size: 3_204_118 },
  { label: 'Cost report (XLSX)', name: 'Cost_Report_Dec26.xlsx', size: 186_402 },
  { label: 'Cost report with errors (CSV)', name: 'Cost_Report_Dec26_errors.csv', size: 22_871 },
  { label: 'Monthly report email (Email-in)', name: 'Monthly report - Nov 2026.eml', size: 48_220 },
]

function detect(name: string): ImportFormat | null {
  const n = name.toLowerCase()
  if (n.endsWith('.xer')) return 'P6 XER'
  if (n.endsWith('.xml')) return /msp|msproject|ms_project/.test(n) ? 'MS Project XML' : 'P6 XML'
  if (n.endsWith('.xlsx')) return 'XLSX cost report'
  if (n.endsWith('.csv')) return 'CSV cost report'
  if (n.endsWith('.eml') || n.endsWith('.msg')) return 'Email-in'
  return null
}

// Mock validation results, consistent with the selected project's data.
function mockResult(p: Project, format: ImportFormat, fileName: string): Result {
  const latest = p.estimates[p.estimates.length - 1]
  const minFloat = Math.min(...p.floatPaths.map((f) => f.series[f.series.length - 1].days))
  switch (format) {
    case 'P6 XER':
    case 'P6 XML':
      return { status: 'Validated', summary: `${p.baselineProgramme.activities.toLocaleString('en-GB')} activities read; logic links intact; lowest near-critical float ${minFloat} days.`, checks: [
        { label: 'File structure recognised as Primavera P6', level: 'ok' },
        { label: `${p.baselineProgramme.activities.toLocaleString('en-GB')} activities read, no duplicates`, level: 'ok' },
        { label: 'Logic links intact; no open ends on near-critical paths', level: 'ok' },
        { label: `${p.decisions.length} Decision Log entries matched to linked activities`, level: 'ok' },
      ] }
    case 'MS Project XML':
      return { status: 'Validated with warnings', summary: 'Programme read; 2 activities without predecessors flagged for review.', checks: [
        { label: 'File structure recognised as Microsoft Project XML', level: 'ok' },
        { label: 'Activities and logic links read', level: 'ok' },
        { label: '2 activities have no predecessor (Library fit-out, External signage)', level: 'warn' },
      ] }
    case 'XLSX cost report':
      return { status: 'Validated with warnings', summary: `Forecast outturn ${gbp(latest.value)} against approved budget ${gbp(p.approvedBudget)}; 2 rows excluded.`, checks: [
        { label: 'Client cost-report template mapping applied (46 cost lines)', level: 'ok' },
        { label: `Forecast outturn read: ${gbp(latest.value)}`, level: 'ok' },
        { label: '2 rows without a cost code were excluded', level: 'warn' },
      ] }
    case 'CSV cost report':
      if (fileName.toLowerCase().includes('error')) {
        return { status: 'Failed', summary: 'Import stopped: required column missing and invalid values found.', checks: [
          { label: 'File read as comma-separated values', level: 'ok' },
          { label: "Required column 'Forecast outturn' not found in the mapping template", level: 'error' },
          { label: "3 rows contain non-numeric values in 'Committed cost' (rows 14, 22, 31)", level: 'error' },
        ] }
      }
      return { status: 'Validated', summary: `Forecast outturn ${gbp(latest.value)} read from the CSV cost report.`, checks: [
        { label: 'Columns matched to the client template', level: 'ok' },
        { label: `Forecast outturn read: ${gbp(latest.value)}`, level: 'ok' },
      ] }
    case 'Email-in':
      return { status: 'Validated with warnings', summary: '3 possible decisions and 1 change request found; awaiting human confirmation.', checks: [
        { label: 'Email from the project mailbox recognised', level: 'ok' },
        { label: '3 possible decisions required found in the report text', level: 'warn' },
        { label: '1 possible change request found (servery counter material)', level: 'warn' },
      ] }
  }
}

const EMAIL_CANDIDATES: Candidate[] = [
  { title: 'Servery counter material', owner: 'Facilities Manager', activity: 'Kitchen fit-out', neededInDays: 14, checked: true },
  { title: 'Staff car park barrier type', owner: 'Facilities Manager', activity: 'External works package', neededInDays: 21, checked: true },
  { title: 'Classroom blind colour', owner: 'Head Teacher', activity: 'Internal finishes, Block A', neededInDays: 28, checked: false },
]

const STATUS_TONE: Record<ImportRecord['status'], Tone> = { Validated: 'green', 'Validated with warnings': 'amber', Failed: 'red' }
const fmtSize = (b: number) => (b > 1_000_000 ? `${(b / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`)

export default function DataImport() {
  const user = useUser()
  const { project: p, recordImport, addDecision, logEvidence, notify } = useProjects()
  const [file, setFile] = useState<{ name: string; size: number } | null>(null)
  const [format, setFormat] = useState<ImportFormat | ''>('')
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'validating' | 'done'>('idle')
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [dragging, setDragging] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const validateTimer = useRef<number | undefined>(undefined)
  const inputRef = useRef<HTMLInputElement>(null)
  const stopTimers = () => {
    window.clearInterval(timer.current)
    window.clearTimeout(validateTimer.current)
  }
  // Leaving the page or switching project cancels an import in progress, so it is never recorded afterwards.
  useEffect(() => stopTimers, [])
  useEffect(() => {
    stopTimers()
    setFile(null)
    setFormat('')
    setPhase('idle')
    setResult(null)
    setCandidates([])
    setProgress(0)
  }, [p.id])

  const choose = (f: { name: string; size: number }) => {
    stopTimers()
    setFile(f)
    setFormat(detect(f.name) ?? '')
    setPhase('idle')
    setResult(null)
    setCandidates([])
    setProgress(0)
  }

  const onInput = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) choose({ name: f.name, size: f.size })
    e.target.value = ''
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files?.[0]
    if (f) choose({ name: f.name, size: f.size })
  }

  const start = () => {
    if (!file) return
    if (!format) {
      setPhase('done')
      setResult({ status: 'Failed', summary: 'Unsupported file type.', checks: [{ label: `"${file.name}" is not a supported format. Use .xer, .xml, .xlsx, .csv or .eml.`, level: 'error' }] })
      return
    }
    if (file.size === 0) {
      setPhase('done')
      setResult({ status: 'Failed', summary: 'The file is empty.', checks: [{ label: `"${file.name}" contains no data. Export the file again and retry.`, level: 'error' }] })
      return
    }
    setPhase('uploading')
    setProgress(0)
    let value = 0
    timer.current = window.setInterval(() => {
      value += 10
      setProgress(value)
      if (value < 100) return
      window.clearInterval(timer.current)
      setPhase('validating')
      validateTimer.current = window.setTimeout(() => {
        const r = mockResult(p, format, file.name)
        setResult(r)
        setPhase('done')
        recordImport(user, { fileName: file.name, format, status: r.status, summary: r.summary })
        if (format === 'Email-in') setCandidates(EMAIL_CANDIDATES.map((c) => ({ ...c })))
      }, 800)
    }, 120)
  }

  const confirmCandidates = () => {
    const chosen = candidates.filter((c) => c.checked)
    chosen.forEach((c) => addDecision(user, {
      title: c.title, owner: c.owner, activity: c.activity, closed: null,
      requested: DEMO_TODAY.toISOString(), neededBy: addDays(DEMO_TODAY, c.neededInDays).toISOString(),
    }, 'email-in'))
    if (candidates.some((c) => !c.checked)) logEvidence(user, `${candidates.filter((c) => !c.checked).length} email-in item(s) rejected at human confirmation`, 'Email-in', 'Email-in record')
    setCandidates([])
    notify(`${chosen.length} decision${chosen.length === 1 ? '' : 's'} confirmed and added to the Decision Log.`)
  }

  const busy = phase === 'uploading' || phase === 'validating'
  const imports = [...p.imports].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <>
      <PageHeader title="Data Import" subtitle="OverrunSignal receives project-control information file-first: programme exports, cost reports and monthly report emails." />
      <DecisionPrompt>import this month's programme update and cost report so the indicators reflect the latest position for {p.shortName}.</DecisionPrompt>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        <Card title="Upload a file" icon={<UploadCloud className="h-4 w-4" />}>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50'}`}
          >
            <UploadCloud className="h-10 w-10 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-700">Drag a file here, or</p>
            <Button variant="secondary" className="mt-2" onClick={() => inputRef.current?.click()} disabled={busy}>Choose file</Button>
            <input ref={inputRef} type="file" className="sr-only" onChange={onInput} accept=".xer,.xml,.xlsx,.csv,.eml,.msg" aria-label="Choose a file to import" />
            <p className="mt-3 text-xs text-slate-500">.xer · .xml · .xlsx · .csv · .eml. Prototype: files are not read or uploaded.</p>
          </div>

          <div className="mt-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Or try a sample file</div>
            <div className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <button key={s.name} onClick={() => choose(s)} disabled={busy} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700 hover:bg-slate-200 disabled:opacity-50">{s.label}</button>
              ))}
            </div>
          </div>

          {file && (
            <div className="mt-5 rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900">{file.name}</div>
                  <div className="text-xs text-slate-500">{fmtSize(file.size)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="imp-format" className="text-xs text-slate-500">Format</label>
                  <Select id="imp-format" value={format} onChange={(e) => setFormat(e.target.value as ImportFormat | '')} disabled={busy} className="w-48">
                    <option value="">Not recognised</option>
                    {FORMATS.map((f) => <option key={f.format} value={f.format}>{f.format}</option>)}
                  </Select>
                </div>
              </div>
              {phase !== 'idle' && phase !== 'done' && (
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{phase === 'uploading' ? 'Uploading…' : 'Validating and de-duplicating…'}</span><span>{progress}%</span></div>
                  <div className="h-2 rounded-full bg-slate-100" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-2 rounded-full bg-indigo-500 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}
              {phase === 'idle' && <Button className="mt-4" onClick={start}>Import file</Button>}
            </div>
          )}

          {result && (
            <div className="mt-5 rounded-lg border border-slate-200 p-4" aria-live="polite">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900">Import summary</h3>
                <Badge tone={STATUS_TONE[result.status]}>{result.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-700">{result.summary}</p>
              <ul className="mt-3 space-y-1.5">
                {result.checks.map((c) => (
                  <li key={c.label} className="flex items-start gap-2 text-sm">
                    {c.level === 'ok' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="Passed" />}
                    {c.level === 'warn' && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-label="Warning" />}
                    {c.level === 'error' && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-label="Error" />}
                    <span className={c.level === 'error' ? 'text-red-700' : 'text-slate-700'}>{c.label}</span>
                  </li>
                ))}
              </ul>
              {result.status === 'Failed' && <p className="mt-3 text-xs text-slate-500">Nothing was imported. Correct the file and try again.</p>}
            </div>
          )}

          {candidates.length > 0 && (
            <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Human confirmation required</h3>
              <p className="mt-1 text-xs text-slate-600">Confirm which possible decisions from the email should be added to the Decision Log.</p>
              <ul className="mt-3 space-y-2">
                {candidates.map((c, i) => (
                  <li key={c.title}>
                    <label className="flex items-start gap-2 text-sm">
                      <input type="checkbox" className="mt-1 accent-indigo-600" checked={c.checked} onChange={(e) => setCandidates(candidates.map((x, j) => (j === i ? { ...x, checked: e.target.checked } : x)))} />
                      <span><span className="font-medium text-slate-900">{c.title}</span><span className="block text-xs text-slate-500">Owner: {c.owner} · {c.activity} · needed in {c.neededInDays} days</span></span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={confirmCandidates}>Confirm selected</Button>
                <Button size="sm" variant="secondary" onClick={() => setCandidates([])}>Dismiss</Button>
              </div>
            </div>
          )}
        </Card>

        <Card title="Supported formats">
          <ul className="space-y-3">
            {FORMATS.map(({ format, ext, icon: Icon, reads }) => (
              <li key={format} className="flex gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-indigo-500" aria-hidden="true" />
                <div>
                  <div className="text-sm font-medium text-slate-900">{format} <span className="font-normal text-slate-400">{ext}</span></div>
                  <div className="text-xs text-slate-500">{reads}</div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4"><Note>Imports are validated, de-duplicated and timestamped, and each one is written to the Evidence Trail.</Note></div>
        </Card>
      </div>

      <Card title="Import history" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="py-2 pr-3">Imported</th><th className="py-2 pr-3">File</th><th className="py-2 pr-3">Format</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Summary</th><th className="py-2">By</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {imports.map((i) => (
                <tr key={i.id} className="align-top">
                  <td className="py-2 pr-3 whitespace-nowrap">{fmtDateTime(i.at)}</td>
                  <td className="py-2 pr-3">{i.fileName}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{i.format}</td>
                  <td className="py-2 pr-3"><Badge tone={STATUS_TONE[i.status]}>{i.status}</Badge></td>
                  <td className="py-2 pr-3 text-slate-600">{i.summary}</td>
                  <td className="py-2 text-slate-600">{i.user}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
