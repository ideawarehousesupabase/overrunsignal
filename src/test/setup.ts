import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { fake } from './firestoreFake'

// Firebase is replaced by an in-memory fake: tests never read or write the real Firestore database.
vi.mock('firebase/app', () => ({ initializeApp: () => ({ fake: true }) }))
vi.mock('firebase/firestore', async () => (await import('./firestoreFake')).firestoreModule)

// Browser APIs jsdom does not provide (used by Recharts and the Board Pack print button).
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
window.scrollTo = () => {}
window.print = vi.fn()

beforeEach(() => {
  fake.reset()
  localStorage.clear()
  sessionStorage.clear()
})

afterEach(() => {
  cleanup()
})
