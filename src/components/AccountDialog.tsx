// Account update and delete: the "U" and "D" of the account CRUD on the Firestore users collection.
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Field, Input, Modal, Select } from './ui'
import { useAuth, useUser } from '../context/AuthContext'
import { deleteUser, updateUser } from '../lib/userService'
import { ROLES } from '../lib/roles'
import type { Role } from '../types'

export default function AccountDialog({ onClose }: { onClose: () => void }) {
  const user = useUser()
  const { setUser, logout } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: user.name, role: user.role as Role, password: '', confirm: '' })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(null)
    if (!form.name.trim()) return setMsg({ ok: false, text: 'Enter your full name.' })
    if (form.password && form.password.length < 8) return setMsg({ ok: false, text: 'New password must be at least 8 characters.' })
    if (form.password !== form.confirm) return setMsg({ ok: false, text: 'New passwords do not match.' })
    setBusy('save')
    try {
      const updated = await updateUser(user.id, { name: form.name, role: form.role, password: form.password || undefined })
      if (!mounted.current) return
      setUser(updated)
      setForm((f) => ({ ...f, password: '', confirm: '' }))
      setMsg({ ok: true, text: 'Account updated.' })
    } catch (err) {
      if (mounted.current) setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not update the account.' })
    } finally {
      if (mounted.current) setBusy(null)
    }
  }

  const remove = async () => {
    setBusy('delete')
    try {
      await deleteUser(user.id)
      sessionStorage.setItem('overrunsignal_notice', 'Your account has been deleted.')
      logout()
      navigate('/login')
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not delete the account.' })
      setBusy(null)
    }
  }

  return (
    <Modal title="Account settings" onClose={onClose}>
      <p className="mb-4 text-sm text-slate-600">Signed in as <span className="font-medium text-slate-900">{user.email}</span></p>
      <form onSubmit={save} className="space-y-4">
        <Field label="Full name" htmlFor="acc-name">
          <Input id="acc-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
        <Field label="Role" htmlFor="acc-role" hint={ROLES[form.role].summary}>
          <Select id="acc-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {(Object.keys(ROLES) as Role[]).map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password" htmlFor="acc-pass" hint="Leave blank to keep it">
            <Input id="acc-pass" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <Field label="Confirm new password" htmlFor="acc-confirm">
            <Input id="acc-confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          </Field>
        </div>
        {msg && <Alert tone={msg.ok ? 'success' : 'error'}>{msg.text}</Alert>}
        <Button type="submit" disabled={busy !== null}>{busy === 'save' ? 'Saving…' : 'Save changes'}</Button>
      </form>

      <div className="mt-6 border-t border-slate-200 pt-4">
        <h3 className="text-sm font-semibold text-slate-900">Delete account</h3>
        <p className="mt-1 text-sm text-slate-600">Removes your account record. This cannot be undone.</p>
        {!confirmDelete ? (
          <Button variant="secondary" className="mt-3 text-red-700" onClick={() => setConfirmDelete(true)}>Delete my account</Button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-red-700">Delete permanently?</span>
            <Button variant="danger" onClick={remove} disabled={busy !== null}>{busy === 'delete' ? 'Deleting…' : 'Yes, delete'}</Button>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={busy !== null}>Cancel</Button>
          </div>
        )}
      </div>
    </Modal>
  )
}
