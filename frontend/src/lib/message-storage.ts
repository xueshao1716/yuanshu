import type { Outgoing } from './message-outbox'

const storeName = 'outbox'
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('yuanshu-message-delivery', 1)
    let blocked = false
    req.onblocked = () => { blocked = true; reject(new Error('outbox blocked')) }
    req.onerror = () => reject(req.error)
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(storeName, { keyPath: 'id' })
      store.createIndex('session', ['scope', 'body.sessionId'])
    }
    req.onsuccess = () => blocked ? req.result.close() : resolve(req.result)
  })
}

// A successful put is not a committed transaction (quota checks can still abort).
async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => () => T): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode)
      tx.onabort = () => reject(tx.error || new Error('outbox aborted'))
      const result = run(tx.objectStore(storeName))
      tx.oncomplete = () => resolve(result())
    })
  } finally { db.close() }
}

export const messageStorage = {
  add(item: Outgoing) {
    return transaction('readwrite', store => {
      store.add(item)
      return () => undefined
    })
  },
  list(scope: string, sessionId: string) {
    return transaction<Outgoing[]>('readonly', store => {
      const rows = store.index('session').getAll([scope, sessionId])
      return () => rows.result.sort((a, b) => a.at - b.at)
    })
  },
  transition(item: Outgoing, next: Outgoing['state'] | null) {
    return transaction('readwrite', store => {
      let changed = false
      const read = store.get(item.id)
      read.onsuccess = () => {
        const row: Outgoing = read.result
        if (!row || row.scope !== item.scope || row.state !== item.state ||
            row.body.sessionId !== item.body.sessionId) return
        if (next === null) store.delete(item.id)
        else store.put({ ...row, state: next })
        changed = true
      }
      return () => changed
    })
  },
}
