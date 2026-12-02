// All project data is frontend mock data held in React state. Nothing here is saved to Firebase;
// changes reset when the page is reloaded. Each user action adds a record to the project's Evidence Trail.
import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { PROJECTS } from '../data/mockData'
import { nowStamp } from '../lib/dates'
import { ROLES } from '../lib/roles'
import type { Decision, EvidenceRecord, ImportRecord, InterventionStatus, Project, SessionUser } from '../types'

export type DecisionInput = Pick<Decision, 'title' | 'owner' | 'activity' | 'requested' | 'neededBy' | 'closed'>
export type SetupInput = Pick<Project, 'name' | 'reference' | 'type' | 'value' | 'approvedBudget' | 'procurementRoute' | 'phase' | 'baselineCompletion' | 'governance'>

interface ProjectValue {
  projects: Project[]
  project: Project
  selectProject: (id: string) => void
  addDecision: (user: SessionUser, input: DecisionInput, via?: string) => void
  editDecision: (user: SessionUser, id: string, input: DecisionInput) => void
  closeDecision: (user: SessionUser, id: string) => void
  decideIntervention: (user: SessionUser, id: string, status: InterventionStatus, rationale: string) => void
  approveBoardPack: (user: SessionUser) => void
  updateSetup: (user: SessionUser, input: SetupInput) => void
  saveAssessment: (user: SessionUser, complexity: Record<number, number>, referenceClassId: string) => void
  recordImport: (user: SessionUser, record: Omit<ImportRecord, 'id' | 'at' | 'user'>) => void
  logEvidence: (user: SessionUser, description: string, relatedItem: string, type: EvidenceRecord['type']) => void
  toast: string | null
  notify: (msg: string) => void
}

const ProjectContext = createContext<ProjectValue | null>(null)
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const who = (u: SessionUser) => `${u.name}, ${ROLES[u.role].label}`

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(() => clone(PROJECTS))
  const [selectedId, setSelectedId] = useState<string>(() => localStorage.getItem('overrunsignal_project') ?? PROJECTS[0].id)
  const [toast, setToast] = useState<string | null>(null)

  const project = projects.find((p) => p.id === selectedId) ?? projects[0]

  const notify = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3500)
  }, [])

  const selectProject = (id: string) => {
    localStorage.setItem('overrunsignal_project', id)
    setSelectedId(id)
  }

  // Applies a change to the selected project and appends an Evidence Trail record.
  type EvidenceInput = { description: string; relatedItem: string; type: EvidenceRecord['type'] }
  const mutate = (user: SessionUser, evidence: EvidenceInput | ((p: Project) => EvidenceInput), fn: (p: Project) => void) => {
    const targetId = project.id
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== targetId) return p
        const next = clone(p)
        fn(next)
        const ev = typeof evidence === 'function' ? evidence(next) : evidence
        next.evidence.push({ id: `EV-${String(next.evidence.length + 1).padStart(3, '0')}`, at: nowStamp(), user: who(user), ...ev })
        return next
      }),
    )
  }

  const value: ProjectValue = {
    projects,
    project,
    selectProject,
    toast,
    notify,
    addDecision: (user, input, via) => {
      mutate(
        user,
        (p) => ({
          description: `Decision required logged${via ? ` from ${via}` : ''}: "${input.title}" (owner: ${input.owner})`,
          relatedItem: p.decisions[p.decisions.length - 1].id,
          type: via ? 'Email-in record' : 'Decision Log entry',
        }),
        (p) => {
          p.decisions.push({ id: `D-${String(p.decisions.length + 1).padStart(2, '0')}`, reopened: 0, ...input })
        },
      )
      notify(`"${input.title}" added to the Decision Log. Latency indicators updated.`)
    },
    editDecision: (user, id, input) => {
      mutate(user, { description: `Decision edited: "${input.title}" (owner: ${input.owner})`, relatedItem: id, type: 'Decision Log entry' }, (p) => {
        const d = p.decisions.find((x) => x.id === id)
        if (d) Object.assign(d, input)
      })
      notify(`${id} updated.`)
    },
    closeDecision: (user, id) => {
      const title = project.decisions.find((d) => d.id === id)?.title ?? id
      mutate(user, { description: `Decision closed: "${title}"`, relatedItem: id, type: 'Decision Log entry' }, (p) => {
        const d = p.decisions.find((x) => x.id === id)
        if (d) d.closed = nowStamp()
      })
      notify(`${id} closed. Latency recalculated.`)
    },
    decideIntervention: (user, id, status, rationale) => {
      mutate(user, { description: `Intervention ${status}: ${project.interventions.find((i) => i.id === id)?.action}. Rationale: "${rationale}"`, relatedItem: id, type: 'Sponsor decision' }, (p) => {
        const i = p.interventions.find((x) => x.id === id)
        if (i) Object.assign(i, { status, rationale, decidedBy: who(user), decidedAt: nowStamp() })
      })
      notify(`${id} ${status}. Rationale recorded in the Evidence Trail.`)
    },
    approveBoardPack: (user) => {
      mutate(user, { description: 'Board pack approved; machine-drafted label removed', relatedItem: 'Board pack', type: 'Board pack' }, (p) => {
        p.boardPack = { approved: true, approvedBy: who(user), approvedAt: nowStamp() }
      })
      notify('Board pack approved.')
    },
    updateSetup: (user, input) => {
      mutate(user, { description: 'Project information and governance structure updated', relatedItem: 'Project setup', type: 'Project setup' }, (p) => {
        Object.assign(p, input)
      })
      notify('Project setup saved (prototype: kept in this browser session only).')
    },
    saveAssessment: (user, complexity, referenceClassId) => {
      mutate(user, { description: `Complexity Profiler saved and reference class ${referenceClassId} assigned`, relatedItem: 'Complexity Profiler', type: 'Project setup' }, (p) => {
        p.complexity = complexity
        p.referenceClassId = referenceClassId
      })
      notify('Assessment saved (prototype: kept in this browser session only).')
    },
    recordImport: (user, record) => {
      const type: EvidenceRecord['type'] = record.format.includes('cost') ? 'Cost report import' : record.format === 'Email-in' ? 'Email-in record' : 'Programme import'
      mutate(
        user,
        (p) => ({ description: `${record.format} imported: ${record.fileName} (${record.status.toLowerCase()})`, relatedItem: p.imports[p.imports.length - 1].id, type }),
        (p) => {
          p.imports.push({ id: `IMP-${String(p.imports.length + 1).padStart(2, '0')}`, at: nowStamp(), user: who(user), ...record })
        },
      )
    },
    logEvidence: (user, description, relatedItem, type) => mutate(user, { description, relatedItem, type }, () => {}),
  }

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
}

export function useProjects() {
  const ctx = useContext(ProjectContext)
  if (!ctx) throw new Error('useProjects must be used inside ProjectProvider')
  return ctx
}
