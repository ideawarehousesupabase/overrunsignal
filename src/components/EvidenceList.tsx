import { FileCheck2 } from 'lucide-react'
import { Badge } from './ui'
import { fmtDateTime } from '../lib/dates'
import type { EvidenceRecord } from '../types'

// Evidence Trail records (timestamped, with user and record type). Visual demonstration only.
export default function EvidenceList({ records, empty = 'No evidence records yet.' }: { records: EvidenceRecord[]; empty?: string }) {
  if (!records.length) return <p className="text-sm text-slate-500">{empty}</p>
  const sorted = [...records].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <ol className="space-y-3">
      {sorted.map((e) => (
        <li key={e.id} className="flex gap-3 rounded-lg border border-slate-200 bg-white p-3">
          <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-800">{e.description}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <Badge tone="violet">{e.type}</Badge>
              <span>Related: <span className="font-medium text-slate-700">{e.relatedItem}</span></span>
              <span>·</span>
              <span>{e.user}</span>
              <span>·</span>
              <time dateTime={e.at}>{fmtDateTime(e.at)}</time>
              <span className="text-slate-400">({e.id})</span>
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}
