import { describe, expect, it } from 'vitest'
import { deleteUser, loginUser, registerUser, updateUser } from './userService'
import { fake } from '../test/firestoreFake'

const account = { name: '  Alex Murray ', email: ' Alex@Example.TEST ', password: 'secret-pass-1', role: 'pm' as const }

describe('userService (Firestore account CRUD)', () => {
  it('creates a users record with a hashed password and normalised email', async () => {
    await registerUser(account)
    const [rec] = fake.all('users')
    expect(rec).toMatchObject({ name: 'Alex Murray', email: 'alex@example.test', role: 'pm' })
    expect(rec.passwordHash).toMatch(/^[0-9a-f]{64}$/)
    expect(JSON.stringify(rec)).not.toContain('secret-pass-1')
  })

  it('rejects a duplicate email regardless of case', async () => {
    await registerUser(account)
    await expect(registerUser({ ...account, email: 'ALEX@example.test' })).rejects.toThrow(/already exists/)
    expect(fake.all('users')).toHaveLength(1)
  })

  it('logs in with matching credentials and returns the saved role', async () => {
    await registerUser({ ...account, role: 'sponsor' })
    const u = await loginUser('alex@example.test', 'secret-pass-1')
    expect(u).toMatchObject({ name: 'Alex Murray', email: 'alex@example.test', role: 'sponsor' })
  })

  it('rejects a wrong password and an unknown email with the same message', async () => {
    await registerUser(account)
    await expect(loginUser('alex@example.test', 'wrong')).rejects.toThrow('Incorrect email address or password.')
    await expect(loginUser('nobody@example.test', 'secret-pass-1')).rejects.toThrow('Incorrect email address or password.')
  })

  it('updates name and role, keeping the password unless a new one is given', async () => {
    await registerUser(account)
    const { id } = await loginUser('alex@example.test', 'secret-pass-1')
    const updated = await updateUser(id, { name: 'Alex M', role: 'partner' })
    expect(updated).toMatchObject({ name: 'Alex M', role: 'partner' })
    await expect(loginUser('alex@example.test', 'secret-pass-1')).resolves.toBeTruthy()
    await updateUser(id, { name: 'Alex M', role: 'partner', password: 'new-pass-22' })
    await expect(loginUser('alex@example.test', 'secret-pass-1')).rejects.toThrow()
    await expect(loginUser('alex@example.test', 'new-pass-22')).resolves.toBeTruthy()
  })

  it('deletes the record so login no longer works', async () => {
    await registerUser(account)
    const { id } = await loginUser('alex@example.test', 'secret-pass-1')
    await deleteUser(id)
    expect(fake.all('users')).toHaveLength(0)
    await expect(loginUser('alex@example.test', 'secret-pass-1')).rejects.toThrow()
  })

  it('only ever touches the users collection', async () => {
    await registerUser(account)
    await loginUser('alex@example.test', 'secret-pass-1')
    expect(fake.collections()).toEqual(['users'])
  })
})
