import {progressStorage} from './learnerStorage.ts'
const prefix = 'bytetrail.sql.1.'
export function read(key: string) {
  try {
    return JSON.parse(progressStorage().getItem(prefix + key) ?? 'null')
  } catch {
    return null
  }
}
export type Saved = {
  quiz?: boolean
  draft?: string
  pass?: 'guided' | 'independent'
  help?: boolean
  review?: boolean
  history?: string[]
  prior?: string
}
export function record(id: string): Saved {
  const s = read(id)
  return {
    quiz: typeof s?.quiz === 'boolean' ? s.quiz : undefined,
    draft: typeof s?.draft === 'string' ? s.draft : undefined,
    prior: typeof s?.prior === 'string' ? s.prior : undefined,
    pass: ['guided', 'independent'].includes(s?.pass) ? s.pass : undefined,
    help: s?.help === true,
    review: s?.review === true,
    history: Array.isArray(s?.history)
      ? s.history.filter((v: unknown) => typeof v === 'string').slice(0, 5)
      : [],
  }
}
export function save(key: string, value: unknown) {
  try {
    progressStorage().setItem(prefix + key, JSON.stringify(value))
  } catch {
    window.dispatchEvent(new Event('storage-error'))
  }
}
