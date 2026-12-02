import type { ReactNode } from 'react'
import { Gauge, ListChecks, Network } from 'lucide-react'
import Logo from './Logo'

const POINTS = [
  { icon: ListChecks, text: 'Track how long client decisions take against the dates the programme needs them.' },
  { icon: Gauge, text: 'One explainable Overrun Exposure Score across five lenses, with a confidence band.' },
  { icon: Network, text: 'Every driver linked to the decisions, changes and estimates behind it.' },
]

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-slate-900 p-10 text-white lg:flex">
        <Logo light />
        <div>
          <h2 className="max-w-lg text-3xl font-semibold leading-tight">
            See overruns, and explain them, while there is still time to act.
          </h2>
          <p className="mt-4 max-w-md text-slate-300">
            Governance-aware early warning for client-side teams delivering £5m to £250m capital projects.
          </p>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex max-w-md gap-3 text-sm text-slate-300">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-slate-500">Demonstration prototype · project data is illustrative mock data.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  )
}
