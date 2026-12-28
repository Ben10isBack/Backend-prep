import { parseProgress } from './backup.ts'
export type RecordsMap = Record<string, string>
export type Copy = { revision: number; records: RecordsMap }
export type Cache = Copy & { dirty: boolean }
export const empty = (): Cache => ({ revision: 0, records: {}, dirty: false })
export function validateCopy(copy: Copy) {
  if (!Number.isSafeInteger(copy.revision) || copy.revision < 1) throw Error('Invalid revision')
  parseProgress(JSON.stringify({ format: 'ByteTrail-1', records: copy.records }))
  return copy
}
export function learnerStorage(storage: Storage, id: string, notify: () => void) {
  const key = 'bytetrail.account.' + id
  let previous: string | null = null
  let current = empty()
  function read(): Cache {
    const raw = storage.getItem(key)
    if (raw !== previous) {
      current = raw ? JSON.parse(raw) : empty()
      previous = raw
    }
    return current
  }
  function write(data: Cache) {
    storage.setItem(key, JSON.stringify(data))
    notify()
  }
  const view: Storage = {
    get length() {
      return Object.keys(read().records).length
    },
    key(i) {
      return Object.keys(read().records)[i] ?? null
    },
    getItem(k) {
      return read().records[k] ?? null
    },
    setItem(k, v) {
      const data = read()
      if (data.records[k] === v) return
      write({ ...data, records: { ...data.records, [k]: v }, dirty: true })
    },
    removeItem(k) {
      const data = read()
      const records = { ...data.records }
      delete records[k]
      write({ ...data, records, dirty: true })
    },
    clear() {
      throw Error('Use a progress backup instead')
    },
  }
  return { read, write, view, key }
}
let active: Storage | undefined
export let owner = ''
export function useLearnerStorage(view: Storage, id: string) {
  active = view
  owner = id
}
export const progressStorage = () => active ?? localStorage

export function combine(primary: RecordsMap, secondary: RecordsMap) {
  const records = { ...secondary, ...primary }
  let conflicts = 0,
    added = 0
  for (const [k, v] of Object.entries(secondary)) {
    if (!(k in primary)) {
      added++
      continue
    }
    if (primary[k] === v) continue
    if (k === 'bytetrail.node.1.progress') {
      const a = JSON.parse(primary[k]),
        b = JSON.parse(v)
      records[k] = JSON.stringify({
        ...a,
        visits: { ...b.visits, ...a.visits },
        passed: [...new Set([...a.passed, ...b.passed])],
      })
    } else if (/^bytetrail\.node\.1\.dashboard\.\d{4}-\d{2}-\d{2}$/.test(k)) {
      // Offline attempts on the same day may overlap between devices.
      const a = JSON.parse(primary[k]),
        b = JSON.parse(v)
      if (!Array.isArray(a) || !Array.isArray(b)) {
        conflicts++
        continue
      }
      const unique = new Map()
      for (const row of [...a, ...b]) {
        if (
          typeof row?.id === 'string' &&
          Number.isSafeInteger(row.at) &&
          typeof row.passed === 'boolean'
        )
          unique.set(row.id + ':' + row.at, row)
      }
      records[k] = JSON.stringify([...unique.values()].sort((x, y) => y.at - x.at).slice(0, 100))
    } else conflicts++
  }
  return { records, added, conflicts }
}
export function sameRecords(a: RecordsMap, b: RecordsMap) {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
}
export function strategy(local: Cache, remote: Copy) {
  if (remote.revision < local.revision) return 'stale'
  if (remote.revision === local.revision) return local.dirty ? 'push' : 'current'
  return local.dirty ? 'conflict' : 'pull'
}
