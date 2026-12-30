import {progressStorage} from './learnerStorage.ts'
import type { Files, Lesson, Report } from '../../packages/contracts/index.ts'
export type Progress = {
  level?: string
  visits?: Record<string, string>
  last: string
  passed: string[]
  size: number
}
export const key = (l: Lesson) => l.id + '@' + l.revision
export const completed = (p: Progress, l: Lesson) => p.passed.includes(key(l))
export function credit(
  l: Lesson,
  p: Progress,
  report: Report,
  scratch: boolean,
): Partial<Progress> {
  if (scratch || !report.results.length || !report.results.every((r) => r.ok)) return {}
  const id = key(l)
  if (report.mode === 'submit' && report.passed && !p.passed.includes(id))
    return { passed: [...p.passed, id] }
  return {}
}

export function createStore(storage: () => Pick<Storage, 'getItem' | 'setItem'>, warn: () => void) {
  const prefix = 'bytetrail.node.1.'
  const unsaved = new Map<string, string>()
  function read(k: string) {
    try {
      return JSON.parse(unsaved.get(k) ?? storage().getItem(prefix + k) ?? 'null')
    } catch {
      return null
    }
  }
  function save(k: string, value: unknown) {
    const encoded = JSON.stringify(value)
    try {
      storage().setItem(prefix + k, encoded)
      unsaved.delete(k)
    } catch {
      unsaved.set(k, encoded)
      warn()
    }
  }
  function progress(): Progress {
    const p = read('progress')
    const valid = (values: unknown) =>
      Array.isArray(values) ? values.filter((v) => typeof v === 'string') : []
    return {
      ...(typeof p?.level === 'string' ? { level: p.level } : {}),
      ...(p?.visits && typeof p.visits === 'object'
        ? {
            visits: Object.fromEntries(
              Object.entries(p.visits).filter(
                (x): x is [string, string] => typeof x[1] === 'string',
              ),
            ),
          }
        : {}),
      last: typeof p?.last === 'string' ? p.last : '',
      passed: valid(p?.passed),
      size: [13, 14, 15, 16, 17, 18, 19, 20].includes(p?.size) ? p.size : 15,
    }
  }
  function draft(l: Lesson, revision: number) {
    const saved = read(key({ ...l, revision }))
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null
    const names = Object.keys(l.files)
    if (!names.every((k) => typeof saved[k] === 'string')) return null
    return Object.fromEntries(names.map((k) => [k, saved[k]])) as Files
  }
  function readDraft(l: Lesson) {
    return draft(l, l.revision) ?? l.files
  }
  function previous(l: Lesson) {
    if (l.revision === 1 || draft(l, l.revision)) return null
    return draft(l, l.revision - 1)
  }
  function history(l: Lesson) {
    const id = key(l)
    return {
      review: read('review.' + id),
      help:
        read('hint.' + id) === true ||
        (read('pass.' + id) === 'guided' && read('fresh.' + id) !== true),
      pass: read('pass.' + id),
      started: read(id) != null || read('visit.' + id) === true,
    }
  }
  function recordPass(l: Lesson, files: Files) {
    const id = key(l)
    save('verified.' + id, files)
    const prior = history(l)
    const guided = prior.help || (prior.pass === 'guided' && read('fresh.' + id) !== true)
    save('pass.' + id, guided ? 'guided' : 'independent')
    save('fresh.' + id, false)
    save('hint.' + id, guided)
  }
  function answers(items: Lesson[]): Record<string, boolean> {
    const saved: Record<string, boolean> = {}
    for (const l of items) {
      const value = read('answer.' + key(l))
      if (typeof value === 'boolean') saved[l.id] = value
    }
    return saved
  }
  function recordAnswer(l: Lesson, ok: boolean) {
    save('answer.' + key(l), ok)
    save('review.' + key(l), ok ? 'clear' : 'review')
  }
  function retry(items: Lesson[]) {
    for (const l of items) save('answer.' + key(l), null)
  }
  function verified(l: Lesson): Files | undefined {
    const saved = read('verified.' + key(l))
    if (!saved || !Object.keys(l.files).every((name) => typeof saved[name] === 'string')) return
    return Object.fromEntries(Object.keys(l.files).map((name) => [name, saved[name]]))
  }
  return {
    progress,
    readPetSettings: () => read('pet.settings') ?? read('pet.grass'),
    readDraft,
    previous,
    save,
    history,
    recordPass,
    startFresh(l: Lesson, files: Files) {
      const id = key(l)
      save('prior.' + id, files)
      save('hint.' + id, false)
      save('fresh.' + id, true)
      save(id, l.files)
    },
    prior(l: Lesson): Files | undefined {
      const files = read('prior.' + key(l))
      if (files && Object.keys(l.files).every((k) => typeof files[k] === 'string')) return files
    },
    verified,
    answers,
    recordAnswer,
    retry,
  }
}
export const store = createStore(
  () => progressStorage(),
  () => window.dispatchEvent(new Event('storage-error')),
)
export function visit(p: Progress, level: string, lesson?: Lesson): Progress {
  if (!lesson) return { ...p, level }
  if (level === 'node-js/beginner') return { ...p, level, last: lesson.id }
  return { ...p, level, visits: { ...p.visits, [level]: lesson.id } }
}
export function forLevel(p: Progress, level: string): Progress {
  return level === 'node-js/beginner' ? p : { ...p, last: p.visits?.[level] ?? '' }
}
export function studyState(l: Lesson, prefs: Progress) {
  const h = store.history(l)
  if (h.review === 'review') return 'Needs revision'
  if (!completed(prefs, l)) return h.started ? 'In progress' : 'Not started'
  if (h.pass === 'guided') return 'Passed with hints'
  if (h.pass === 'independent')
    return h.review === 'clear' ? 'Passed + reviewed' : 'Passed without hints'
  return 'Passed'
}
