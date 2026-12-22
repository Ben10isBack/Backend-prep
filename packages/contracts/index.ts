export type Files = Record<string, string>
export type Lesson = {
  id: string
  moduleId: string
  concept: string
  example: string
  mistake: string
  demo: Files
  revision: number
  title: string
  minutes: number
  intro: string
  task: string
  hints: string[]
  insight: string
  files: Files
  samples: string[]
  requests: string[]
  context?: string
}
export type Module = { id: string; title: string; intro: string; outcome: string }
export type Level = { id: string; title: string; summary: string; stack: string }
export type Course = { modules: Module[]; lessons: Lesson[]; live: boolean; level?: Level }
export type Catalog = { courses: Course[] }
export type Step = {
  url: string
  method: string
  body?: unknown
  restart?: boolean
  type?: string
  inspect?: string
  replies?: unknown[]
}
export type Scenario = {
  label: string
  steps: Step[]
  expected: unknown[]
  option?: string
  schema?: string
  sample: boolean
  rule: string
}
export type Job = {
  id: string | number
  files: Files
  cases: { steps: Step[]; option?: string; schema?: string }[]
}
export type Mode = 'run' | 'submit'
export type Attempt = { id: string; revision: number; mode: Mode; files: Files; sample: number }
export type Result = {
  label: string
  ok: boolean
  detail: string
  request?: string
  actual?: string
  expected?: string
}
export type Report = { results: Result[]; message: string; mode: Mode; passed: boolean; ms: number }
export const limit = 16384
export function validate(input: Attempt, lesson?: Lesson) {
  if (!lesson || input.revision !== lesson.revision)
    throw Error('This lesson has changed. Reload to update your checkpoint.')
  if (
    !['run', 'submit'].includes(input.mode) ||
    !Number.isInteger(input.sample) ||
    !lesson.samples[input.sample]
  )
    throw Error('Invalid action or example.')
  const files = input.files
  if (
    !files ||
    Object.keys(files).length !== Object.keys(lesson.files).length ||
    !Object.keys(lesson.files).every((k) => Object.hasOwn(files, k) && typeof files[k] === 'string')
  )
    throw Error('Check the list of lesson files.')
  if (Object.values(files).reduce((size, v) => size + Buffer.byteLength(v), 0) > limit)
    throw Error('Keep the draft below 16 KiB.')
}
