import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ClipboardList, FileText, LayoutDashboard, ListChecks, LogOut, Menu, Network, ShieldCheck, Upload, UserCog,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAuth, useUser } from '../context/AuthContext'
import { useProjects } from '../context/ProjectContext'
import { ORGANISATION } from '../data/mockData'
import { NAV_BY_ROLE, ROLES } from '../lib/roles'
import type { PageKey } from '../lib/roles'
import { DEMO_TODAY, fmtDate } from '../lib/dates'
import { Badge, scoreTone } from './ui'
import Logo from './Logo'
import AccountDialog from './AccountDialog'

export const PAGES: Record<PageKey, { label: string; path: string; icon: LucideIcon }> = {
  overview: { label: 'Project Overview', path: '/overview', icon: LayoutDashboard },
  setup: { label: 'Project Setup & Assessment', path: '/setup', icon: ClipboardList },
  import: { label: 'Data Import', path: '/import', icon: Upload },
  decisions: { label: 'Decision Log', path: '/decisions', icon: ListChecks },
  attribution: { label: 'Attribution Map', path: '/attribution', icon: Network },
  interventions: { label: 'Intervention Register', path: '/interventions', icon: ShieldCheck },
  'board-pack': { label: 'Board Pack Preview', path: '/board-pack', icon: FileText },
}

export default function Layout() {
  const user = useUser()
  const { logout } = useAuth()
  const { projects, project, selectProject, toast } = useProjects()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)

  const sidebar = (
    <nav className="flex h-full flex-col gap-6 p-4" aria-label="Main">
      <div>
        <Logo light />
        <div className="mt-1 text-xs text-slate-400">{ORGANISATION.name} · {ORGANISATION.programme}</div>
      </div>

      <div>
        <label htmlFor="project-select" className="mb-1.5 block px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Project</label>
        <select
          id="project-select"
          value={project.id}
          onChange={(e) => selectProject(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          {projects.map((p) => <option key={p.id} value={p.id}>{p.shortName} · score {p.score}</option>)}
        </select>
        <div className="mt-2 flex items-center justify-between px-1 text-xs text-slate-400">
          <span>{project.reference}</span>
          <Badge tone={scoreTone(project.score)}>{project.score} / 100</Badge>
        </div>
      </div>

      <ul className="space-y-1">
        {NAV_BY_ROLE[user.role].map((key) => {
          const { label, path, icon: Icon } = PAGES[key]
          return (
            <li key={key}>
              <NavLink
                to={path}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          )
        })}
      </ul>

      <div className="mt-auto rounded-lg bg-slate-800 p-3 text-xs leading-relaxed text-slate-400">
        Prototype with illustrative mock data as at {fmtDate(DEMO_TODAY)}. Scores and sub-indices are not outputs of the real FLOAM method.
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-72 overflow-y-auto bg-slate-900 lg:block">{sidebar}</aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMenuOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-slate-900">{sidebar}</aside>
        </div>
      )}

      <div className="app-content lg:pl-72">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-900">{project.name}</div>
              <div className="hidden truncate text-xs text-slate-500 sm:block">{ROLES[user.role].summary}</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button onClick={() => setAccountOpen(true)} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-slate-100" aria-label="Account settings">
              <UserCog className="h-5 w-5 text-slate-500" aria-hidden="true" />
              <span className="hidden sm:block">
                <span className="block text-sm font-medium text-slate-900">{user.name}</span>
                <span className="block text-xs text-slate-500">{ROLES[user.role].label}</span>
              </span>
            </button>
            <button
              onClick={() => { logout(); navigate('/login') }}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-600 ring-1 ring-slate-300 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>

      {accountOpen && <AccountDialog onClose={() => setAccountOpen(false)} />}

      {toast && (
        <div role="status" className="no-print fixed bottom-4 right-4 z-50 max-w-sm rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}
