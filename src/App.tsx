import { Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import { NAV_BY_ROLE } from './lib/roles'
import type { PageKey } from './lib/roles'
import Login from './pages/Login'
import Register from './pages/Register'
import Overview from './pages/Overview'
import Setup from './pages/Setup'
import DataImport from './pages/DataImport'
import DecisionLog from './pages/DecisionLog'
import Attribution from './pages/Attribution'
import Interventions from './pages/Interventions'
import BoardPack from './pages/BoardPack'

function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return user ? <Navigate to="/overview" replace /> : children
}

// Keeps navigation simple: a page outside the role's navigation sends the user to the overview.
function RolePage({ page, children }: { page: PageKey; children: ReactNode }) {
  const { user } = useAuth()
  return user && NAV_BY_ROLE[user.role].includes(page) ? children : <Navigate to="/overview" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/overview" element={<Overview />} />
        <Route path="/setup" element={<RolePage page="setup"><Setup /></RolePage>} />
        <Route path="/import" element={<RolePage page="import"><DataImport /></RolePage>} />
        <Route path="/decisions" element={<RolePage page="decisions"><DecisionLog /></RolePage>} />
        <Route path="/attribution" element={<RolePage page="attribution"><Attribution /></RolePage>} />
        <Route path="/interventions" element={<RolePage page="interventions"><Interventions /></RolePage>} />
        <Route path="/board-pack" element={<RolePage page="board-pack"><BoardPack /></RolePage>} />
      </Route>
      <Route path="*" element={<Navigate to="/overview" replace />} />
    </Routes>
  )
}
