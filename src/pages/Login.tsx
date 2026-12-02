import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { Alert, Button, Field, Input } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { loginUser } from '../lib/userService'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? {}) as { email?: string; notice?: string }
  const [notice] = useState(() => state.notice ?? sessionStorage.getItem('overrunsignal_notice'))
  useEffect(() => sessionStorage.removeItem('overrunsignal_notice'), [])
  const [email, setEmail] = useState(state.email ?? '')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const v: typeof errors = {}
    if (!EMAIL.test(email.trim())) v.email = 'Enter a valid email address.'
    if (!password) v.password = 'Enter your password.'
    setErrors(v)
    if (Object.keys(v).length) return
    setLoading(true)
    try {
      setUser(await loginUser(email, password))
      navigate('/overview')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.')
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Log in" subtitle="Access your organisation's capital projects.">
      {notice && <div className="mb-4"><Alert tone="success">{notice}</Alert></div>}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email address" htmlFor="email" error={errors.email}>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password}>
          <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Checking your details…' : 'Log in'}</Button>
      </form>
      <p className="mt-6 text-sm text-slate-600">
        New to OverrunSignal? <Link to="/register" className="font-medium text-indigo-600 hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  )
}
