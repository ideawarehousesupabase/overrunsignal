import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import type { SessionUser } from '../types'

interface AuthValue {
  user: SessionUser | null
  setUser: (u: SessionUser | null) => void
  logout: () => void
}

const AuthContext = createContext<AuthValue | null>(null)
const KEY = 'overrunsignal_session'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<SessionUser | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? 'null')
    } catch {
      return null
    }
  })

  const setUser = (u: SessionUser | null) => {
    if (u) localStorage.setItem(KEY, JSON.stringify(u))
    else localStorage.removeItem(KEY)
    setUserState(u)
  }

  return <AuthContext.Provider value={{ user, setUser, logout: () => setUser(null) }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

// For pages behind the login guard, where a user is always present.
export function useUser(): SessionUser {
  const { user } = useAuth()
  if (!user) throw new Error('No signed-in user')
  return user
}
