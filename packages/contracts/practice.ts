import { limit, type Files, type Attempt } from './index.ts'

export const minutes = { Easy: [10, 20], Medium: [20, 40], Hard: [40, 75] } as const
export type PracticeEntry = {
  id: string
  revision: number
  title: string
  difficulty: keyof typeof minutes
  topic: string
  tags: string[]
  format:
    'Build API' | 'Debug' | 'Complete feature' | 'Optimize' | 'Write tests' | 'Implement design'
  focus: 'Practical' | 'Interview'
  layout: 'Single' | 'Multiple'
  moduleId: string
  summary: string
}
export type Listing = PracticeEntry & { available: boolean }
export type Example = { label: string; input: string; output: string }
export type Starter = {
  instructions: string
  constraints: string[]
  files: Files
  examples: Example[]
  hints: string[]
}
export type Problem = PracticeEntry & Starter

export function matchesFiles(value: unknown, starter: Files): value is Files {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const names = Object.keys(starter)
  return (
    Object.keys(value).length === names.length &&
    names.every((k) => Object.hasOwn(value, k) && typeof (value as Files)[k] === 'string')
  )
}

export function checkAttempt(value: unknown, problem: Problem): Attempt {
  if (!value || typeof value !== 'object') throw Error('Missing practice attempt.')
  const { id, revision, files, mode, sample } = value as Attempt
  if (id !== problem.id || revision !== problem.revision)
    throw Error('Reload this problem before trying again.')
  if (mode !== 'submit' && mode !== 'run') throw Error('Invalid practice action.')
  if (!Number.isInteger(sample) || sample < 0 || sample >= problem.examples.length)
    throw Error('Unknown example.')
  if (!matchesFiles(files, problem.files)) throw Error('Check the list of practice files.')
  const size = Object.values(files).reduce(
    (sum, code) => sum + new TextEncoder().encode(code).length,
    0,
  )
  if (size > limit) throw Error('Keep the draft within 16 KiB.')
  return { id, revision, mode, sample, files }
}
