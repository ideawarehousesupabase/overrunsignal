// Account CRUD on the Firestore "users" collection. Prototype only: not production-grade authentication.
// Register = create a record; login = read the record by email and match the password hash.
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, updateDoc, where,
} from 'firebase/firestore'
import type { DocumentData } from 'firebase/firestore'
import { db } from './firebase'
import type { Role, SessionUser } from '../types'

const USERS = 'users'

// Passwords are stored as a SHA-256 hash rather than readable plaintext.
async function hashPassword(password: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

const normalise = (email: string) => email.trim().toLowerCase()

function toSession(id: string, data: DocumentData): SessionUser {
  return { id, name: String(data.name), email: String(data.email), role: data.role as Role }
}

async function findByEmail(email: string) {
  const snap = await getDocs(query(collection(db, USERS), where('email', '==', normalise(email))))
  return snap.empty ? null : snap.docs[0]
}

export async function registerUser(input: { name: string; email: string; password: string; role: Role }) {
  if (await findByEmail(input.email)) throw new Error('An account with this email address already exists.')
  await addDoc(collection(db, USERS), {
    name: input.name.trim(),
    email: normalise(input.email),
    passwordHash: await hashPassword(input.password),
    role: input.role,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function loginUser(email: string, password: string): Promise<SessionUser> {
  const found = await findByEmail(email)
  if (!found) throw new Error('Incorrect email address or password.')
  const data = found.data()
  if (data.passwordHash !== (await hashPassword(password))) throw new Error('Incorrect email address or password.')
  return toSession(found.id, data)
}

export async function updateUser(id: string, changes: { name: string; role: Role; password?: string }): Promise<SessionUser> {
  const update: Record<string, unknown> = { name: changes.name.trim(), role: changes.role, updatedAt: serverTimestamp() }
  if (changes.password) update.passwordHash = await hashPassword(changes.password)
  await updateDoc(doc(db, USERS, id), update)
  const snap = await getDoc(doc(db, USERS, id))
  if (!snap.exists()) throw new Error('This account no longer exists.')
  return toSession(snap.id, snap.data())
}

export async function deleteUser(id: string) {
  await deleteDoc(doc(db, USERS, id))
}
