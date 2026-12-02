import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { AuthProvider } from '../context/AuthContext'
import { ProjectProvider } from '../context/ProjectContext'
import type { Role } from '../types'

// Renders the full app at a route, optionally already signed in with a given role.
export function renderApp(route = '/overview', role?: Role, projectId?: string) {
  if (role) {
    localStorage.setItem('overrunsignal_session', JSON.stringify({ id: 'user-test', name: 'Test User', email: 'test@example.test', role }))
  }
  if (projectId) localStorage.setItem('overrunsignal_project', projectId)
  const user = userEvent.setup()
  const utils = render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <ProjectProvider>
          <App />
        </ProjectProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
  return { user, ...utils }
}
