import { pictureKey, validPicture } from './pictureData.ts'
type Data = Record<string, string>
const allowed = (key: string) => /^bytetrail\.(node|practice|sql)\.1\.[\w.@-]+$/.test(key)
export function exportProgress(storage: Storage) {
  const records: Data = {}
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k && k !== pictureKey && allowed(k)) records[k] = storage.getItem(k)!
  }
  return JSON.stringify({ format: 'ByteTrail-1', records })
}
export function parseProgress(raw: string): Data {
  const data = JSON.parse(raw)
  if (
    data?.format !== 'ByteTrail-1' ||
    !data.records ||
    typeof data.records !== 'object' ||
    Array.isArray(data.records)
  )
    throw Error('Invalid backup')
  const rows = Object.entries(data.records)
  if (!rows.length) throw Error('Empty backup')
  for (const [key, value] of rows) {
    if (!allowed(key) || typeof value !== 'string') throw Error('Invalid record')
    const payload = JSON.parse(value)
    if (key === pictureKey && payload !== null && !validPicture(payload))
      throw Error('Invalid profile picture')
    if (key.endsWith('.progress') && !Array.isArray(payload?.passed))
      throw Error('Invalid progress')
    if (key.endsWith('.history') && (!Array.isArray(payload) || payload.length > 5))
      throw Error('Invalid history')
  }
  return data.records
}
export function restoreProgress(storage: Storage, raw: string) {
  const records = parseProgress(raw)
  const backup = new Map<string, string | null>()
  try {
    for (const [key, v] of Object.entries(records)) {
      if (key === pictureKey) continue
      const old = storage.getItem(key)
      storage.setItem(key, v)
      backup.set(key, old)
    }
  } catch (error) {
    for (const [key, old] of [...backup].reverse()) {
      if (old === null) storage.removeItem(key)
      else storage.setItem(key, old)
    }
    throw error
  }
}
