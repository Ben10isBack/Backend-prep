import { progressStorage } from './learnerStorage.ts'
const prefix = 'bytetrail.node.1.dashboard.'
export function getSaved(key: string): unknown {
  try {
    return JSON.parse(progressStorage().getItem(prefix + key) ?? 'null')
  } catch {
    return null
  }
}
export function putSaved(key: string, value: unknown) {
  try {
    progressStorage().setItem(prefix + key, JSON.stringify(value))
  } catch {
    window.dispatchEvent(new Event('storage-error'))
  }
}
export type Entry = { at: number; id: string; passed: boolean }
export function dayKey(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function daysAgo(today: Date, n: number) {
  return dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - n, 12))
}
export function entries(day: string): Entry[] {
  const rows = getSaved(day)
  return Array.isArray(rows)
    ? rows.filter(
        (r) =>
          typeof r?.id === 'string' &&
          typeof r.passed === 'boolean' &&
          Number.isSafeInteger(r.at) &&
          Number.isFinite(new Date(r.at).getTime()),
      )
    : []
}
export function logAttempt(id: string, passed: boolean, at = Date.now()) {
  const day = dayKey(new Date(at))
  putSaved(day, [{ at, id, passed }, ...entries(day)].slice(0, 100))
}
export function timeline() {
  const logs: Entry[] = []
  const legacy: Entry[] = []
  try {
    const storage = progressStorage()
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (key?.startsWith('bytetrail.practice.1.') && key.endsWith('.history')) {
        try {
          const history = JSON.parse(storage.getItem(key) ?? '[]')
          if (Array.isArray(history))
            for (const row of history) {
              if (
                Number.isSafeInteger(row?.at) &&
                row.at > 0 &&
                row.at <= Date.now() &&
                typeof row.passed === 'boolean'
              )
                legacy.push({ id: key.slice(10, -8), at: row.at, passed: row.passed })
            }
        } catch {
          continue
        }
      }
      if (key?.startsWith(prefix) && /^\d{4}-\d{2}-\d{2}$/.test(key.slice(prefix.length)))
        logs.push(...entries(key.slice(prefix.length)))
    }
  } catch {
    return []
  }
  const ids = new Set(logs.map((r) => r.id + ':' + r.at))
  for (const row of legacy) if (!ids.has(row.id + ':' + row.at)) logs.push(row)
  return logs.sort((a, b) => b.at - a.at)
}
export function activityStats(logs: Entry[], today: Date) {
  const counts = new Map<string, number>()
  for (const row of logs) {
    const day = dayKey(new Date(row.at))
    counts.set(day, (counts.get(day) ?? 0) + 1)
  }
  let current = 0,
    longest = 0,
    run = 0,
    prev = ''
  const start = counts.has(dayKey(today)) ? 0 : 1
  while (counts.has(daysAgo(today, current + start))) current++
  for (const day of [...counts.keys()].sort()) {
    run = prev === daysAgo(new Date(day + 'T12:00:00'), 1) ? run + 1 : 1
    prev = day
    longest = Math.max(longest, run)
  }
  return { current, longest, counts }
}
