// Integration: registration, login, routing guards, role navigation and account update/delete
// (real userService against the in-memory Firestore fake).
import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { renderApp } from './renderApp'
import { fake } from './firestoreFake'
import { registerUser } from '../lib/userService'

const navLabels = () => within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link').map((a) => a.textContent)

describe('authentication flow', () => {
  it('sends signed-out users to the login page', async () => {
    renderApp('/decisions')
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })

  it('offers exactly the five business-plan roles at registration', async () => {
    renderApp('/register')
    const options = within(await screen.findByLabelText('Role')).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual([
      'Project Manager', 'Sponsor / Senior Responsible Owner (SRO)', 'Project Board', 'PMO / Portfolio Lead', 'Consultancy Partner',
    ])
  })

  it('validates the registration form before writing anything', async () => {
    const { user } = renderApp('/register')
    await user.click(await screen.findByRole('button', { name: 'Create account' }))
    expect(screen.getByText('Enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Use at least 8 characters.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Password'), 'longenough1')
    await user.type(screen.getByLabelText('Confirm password'), 'different11')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    expect(fake.all('users')).toHaveLength(0)
  })

  it('registers, returns to login with the email filled in, then logs in with the saved role', async () => {
    const { user } = renderApp('/register')
    await user.type(await screen.findByLabelText('Full name'), 'Sam Sponsor')
    await user.type(screen.getByLabelText('Email address'), 'sam@example.test')
    await user.selectOptions(screen.getByLabelText('Role'), 'sponsor')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Account created. Log in to continue.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email address')).toHaveValue('sam@example.test')
    expect(fake.all('users')[0]).toMatchObject({ email: 'sam@example.test', role: 'sponsor' })

    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Sponsor / Senior Responsible Owner (SRO)')).toBeInTheDocument()
    expect(navLabels()).toEqual(['Project Overview', 'Decision Log', 'Attribution Map', 'Intervention Register', 'Board Pack Preview'])
  })

  it('shows an error for a duplicate registration and for wrong credentials', async () => {
    await registerUser({ name: 'Existing', email: 'taken@example.test', password: 'password123', role: 'pm' })
    const { user } = renderApp('/register')
    await user.type(await screen.findByLabelText('Full name'), 'Someone')
    await user.type(screen.getByLabelText('Email address'), 'TAKEN@example.test')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('An account with this email address already exists.')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Log in' }))
    await user.type(await screen.findByLabelText('Email address'), 'taken@example.test')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Incorrect email address or password.')).toBeInTheDocument()
  })
})

describe('role-based navigation', () => {
  it.each([
    ['pm', 7], ['sponsor', 5], ['board', 4], ['pmo', 5], ['partner', 7],
  ] as const)('%s sees %i pages and the overview', async (role, count) => {
    renderApp('/overview', role)
    await screen.findByRole('heading', { level: 1 })
    expect(navLabels()).toHaveLength(count)
    expect(navLabels()[0]).toBe('Project Overview')
  })

  it('redirects a role away from a page outside its navigation', async () => {
    renderApp('/setup', 'board')
    expect(await screen.findByRole('heading', { level: 1, name: /School B/ })).toBeInTheDocument()
  })

  it('logs out back to the login page', async () => {
    const { user } = renderApp('/overview', 'pm')
    await user.click(await screen.findByRole('button', { name: /Log out/ }))
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(localStorage.getItem('overrunsignal_session')).toBeNull()
  })
})

describe('account settings (update and delete)', () => {
  async function signedInAs(role: 'pm' | 'sponsor') {
    await registerUser({ name: 'Real User', email: 'real@example.test', password: 'password123', role })
    const id = fake.all('users')[0].id
    localStorage.setItem('overrunsignal_session', JSON.stringify({ id, name: 'Real User', email: 'real@example.test', role }))
    return renderApp('/overview')
  }

  it('updates the role in Firestore and switches the navigation', async () => {
    const { user } = await signedInAs('pm')
    await user.click(await screen.findByRole('button', { name: 'Account settings' }))
    await user.selectOptions(screen.getByLabelText('Role'), 'board')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Account updated.')).toBeInTheDocument()
    expect(fake.all('users')[0].role).toBe('board')
    expect(navLabels()).toHaveLength(4)
  })

  it('rejects mismatched new passwords', async () => {
    const { user } = await signedInAs('pm')
    await user.click(await screen.findByRole('button', { name: 'Account settings' }))
    await user.type(screen.getByLabelText('New password'), 'newpassword1')
    await user.type(screen.getByLabelText('Confirm new password'), 'newpassword2')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('New passwords do not match.')).toBeInTheDocument()
  })

  it('deletes the account and shows a notice on the login page', async () => {
    const { user } = await signedInAs('pm')
    await user.click(await screen.findByRole('button', { name: 'Account settings' }))
    await user.click(screen.getByRole('button', { name: 'Delete my account' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))
    expect(await screen.findByText('Your account has been deleted.')).toBeInTheDocument()
    await waitFor(() => expect(fake.all('users')).toHaveLength(0))
  })
})
