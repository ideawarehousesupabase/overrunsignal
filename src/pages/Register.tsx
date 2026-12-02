import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { Alert, Button, Field, Input, Select } from '../components/ui'
import { registerUser } from '../lib/userService'
import { ROLES } from '../lib/roles'
import type { Role } from '../types'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
type Errors = Partial<Record<'name' | 'email' | 'password' | 'confirm', string>>

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'pm' as Role })
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const v: Errors = {}
    if (!form.name.trim()) v.name = 'Enter your full name.'
    if (!EMAIL.test(form.email.trim())) v.email = 'Enter a valid email address.'
    if (form.password.length < 8) v.password = 'Use at least 8 characters.'
    if (form.confirm !== form.password) v.confirm = 'Passwords do not match.'
    setErrors(v)
    if (Object.keys(v).length) return
    setLoading(true)
    try {
      await registerUser(form)
      navigate('/login', { state: { email: form.email.trim(), notice: 'Account created. Log in to continue.' } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account.')
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Create an account" subtitle="Choose the role you play on your organisation's projects.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <Input id="name" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} />
        </Field>
        <Field label="Email address" htmlFor="email" error={errors.email}>
          <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} />
        </Field>
        <Field label="Role" htmlFor="role" hint={ROLES[form.role].summary}>
          <Select id="role" value={form.role} onChange={set('role')}>
            {(Object.keys(ROLES) as Role[]).map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="password" error={errors.password}>
            <Input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} aria-invalid={!!errors.password} />
          </Field>
          <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}>
            <Input id="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} aria-invalid={!!errors.confirm} />
          </Field>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</Button>
      </form>
      <p className="mt-6 text-sm text-slate-600">
        Already have an account? <Link to="/login" className="font-medium text-indigo-600 hover:underline">Log in</Link>
      </p>
    </AuthShell>
  )
}
