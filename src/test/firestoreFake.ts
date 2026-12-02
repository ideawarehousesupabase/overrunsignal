// In-memory stand-in for the Firestore functions the app uses, so tests never touch the real database.
type Data = Record<string, unknown>

const store = new Map<string, Map<string, Data>>()
const touched = new Set<string>()
let counter = 0

const col = (name: string) => {
  touched.add(name)
  if (!store.has(name)) store.set(name, new Map())
  return store.get(name)!
}

export const fake = {
  reset() {
    store.clear()
    touched.clear()
    counter = 0
  },
  all(name: string): Array<Data & { id: string }> {
    return [...(store.get(name)?.entries() ?? [])].map(([id, data]) => ({ ...data, id }))
  },
  collections() {
    return [...touched]
  },
}

type ColRef = { kind: 'col'; name: string }
type DocRef = { kind: 'doc'; name: string; id: string }
type Where = { field: string; op: string; value: unknown }
type Query = { col: ColRef; wheres: Where[] }

export const firestoreModule = {
  getFirestore: () => ({ fake: true }),
  collection: (_db: unknown, name: string): ColRef => ({ kind: 'col', name }),
  doc: (_db: unknown, name: string, id: string): DocRef => ({ kind: 'doc', name, id }),
  where: (field: string, op: string, value: unknown): Where => ({ field, op, value }),
  query: (c: ColRef, ...wheres: Where[]): Query => ({ col: c, wheres }),
  serverTimestamp: () => 'SERVER_TIMESTAMP',
  async getDocs(q: Query) {
    const docs = [...col(q.col.name).entries()]
      .filter(([, d]) => q.wheres.every((w) => w.op === '==' && d[w.field] === w.value))
      .map(([id, d]) => ({ id, data: () => ({ ...d }) }))
    return { empty: docs.length === 0, docs }
  },
  async addDoc(c: ColRef, data: Data) {
    const id = `user-${++counter}`
    col(c.name).set(id, { ...data })
    return { id }
  },
  async getDoc(r: DocRef) {
    const d = col(r.name).get(r.id)
    return { id: r.id, exists: () => d !== undefined, data: () => (d ? { ...d } : undefined) }
  },
  async updateDoc(r: DocRef, data: Data) {
    const c = col(r.name)
    const d = c.get(r.id)
    if (!d) throw new Error('No document to update')
    c.set(r.id, { ...d, ...data })
  },
  async deleteDoc(r: DocRef) {
    col(r.name).delete(r.id)
  },
}
