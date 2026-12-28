import { progressStorage } from './learnerStorage.ts'
import type { Files, Report } from '../../packages/contracts/index.ts'
import {
  matchesFiles,
  type PracticeEntry,
  type Problem,
} from '../../packages/contracts/practice.ts'

type Snapshot = { at: number; files: Files; passed: boolean; count: number; total: number }
type Ref = Pick<PracticeEntry, 'id' | 'revision'>
const key = (p: Ref) => 'bytetrail.practice.1.' + p.id + '@' + p.revision
export function createPracticeStore(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  warn: () => void,
) {
  const pending = new Map<string, string>()
  function read(k: string) {
    try {
      return JSON.parse(pending.get(k) ?? storage().getItem(k) ?? 'null')
    } catch {
      return null
    }
  }
  function save(k: string, value: unknown) {
    const data = JSON.stringify(value)
    try {
      storage().setItem(k, data)
      pending.delete(k)
      return true
    } catch {
      pending.set(k, data)
      warn()
      return false
    }
  }
  function progress(p: Ref) {
    const saved = read(key(p))
    const submissions =
      Number.isSafeInteger(saved?.submissions) && saved.submissions > 0
        ? Number(saved.submissions)
        : 0
    const solved = submissions > 0 && saved?.solved === true
    return { submissions, solved, started: submissions > 0 || saved?.started === true }
  }
  const draftKey = (p: Problem, preview: boolean) => key(p) + (preview ? '.preview' : '.files')
  return {
    progress,
    bookmarked: (p: Ref) => read(key(p) + '.star') === true,
    bookmark: (p: Ref, v: boolean) => save(key(p) + '.star', v),
    note(p: Ref) {
      const v = read(key(p) + '.note')
      return typeof v === 'string' ? v : ''
    },
    saveNote: (p: Ref, v: string) => save(key(p) + '.note', v),
    history(p: Problem): Snapshot[] {
      const rows = read(key(p) + '.history')
      return Array.isArray(rows)
        ? rows.filter(
            (r) =>
              Number.isFinite(r?.at) &&
              typeof r?.passed === 'boolean' &&
              Number.isInteger(r?.count) &&
              Number.isInteger(r?.total) &&
              matchesFiles(r.files, p.files),
          )
        : []
    },
    snapshot(p: Problem, report: Report, files: Files, at = Date.now()) {
      if (report.mode !== 'submit' || !report.results.length) return
      const item = {
        at,
        files,
        passed: report.passed,
        count: report.results.filter((r) => r.ok).length,
        total: report.results.length,
      }
      save(key(p) + '.history', [item, ...this.history(p)].slice(0, 5))
    },
    earlier(p: Problem) {
      if (p.revision < 2) return null
      const ref = { id: p.id, revision: p.revision - 1 }
      const files = read(key(ref) + '.files')
      const note = this.note(ref)
      const entries =
        files && typeof files === 'object'
          ? Object.entries(files).filter((e): e is [string, string] => typeof e[1] === 'string')
          : []
      return entries.length || note ? { entries, note } : null
    },
    draft(p: Problem, preview = false) {
      const files: unknown = read(draftKey(p, preview))
      return matchesFiles(files, p.files) ? files : null
    },
    saveDraft(p: Problem, files: Files, preview = false) {
      if (!matchesFiles(files, p.files)) throw Error('Unexpected practice files.')
      const persisted = save(draftKey(p, preview), files)
      const state = progress(p)
      if (!state.started) save(key(p), { ...state, started: true })
      return persisted
    },
    record(p: Ref, report: Report) {
      if (report.mode !== 'submit' || !report.results.length) return
      const state = progress(p)
      const passed = report.passed && report.results.every((r) => r.ok)
      save(key(p), {
        started: true,
        submissions: state.submissions + 1,
        solved: state.solved || passed,
      })
    },
  }
}
export const practiceStore = createPracticeStore(
  () => progressStorage(),
  () => window.dispatchEvent(new Event('storage-error')),
)
