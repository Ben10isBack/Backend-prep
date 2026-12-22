import { isDeepStrictEqual } from 'node:util'
import { units } from '../../../content/node-js/beginner/catalog.ts'
import type { Files, Lesson, Result } from '../../../packages/contracts/index.ts'
import { scenarios, profile } from './scenarios.ts'
import type { Scenario } from '../../../packages/contracts/index.ts'
export function describe(s: Scenario) {
  return (
    s.steps
      .map((step) =>
        [
          step.replies ? 'Simulated provider replies ' + JSON.stringify(step.replies) : null,
          step.restart ? 'Restart service' : null,
          step.method + ' ' + step.url,
          step.body !== undefined ? 'Content-Type: ' + (step.type || 'application/json') : null,
          typeof step.body === 'string' && step.body.length > 200
            ? '(' + step.body.length + ' bytes)'
            : JSON.stringify(step.body),
        ]
          .filter(Boolean)
          .join('\n'),
      )
      .join('\n\n') || s.label
  )
}
export const lessons: Lesson[] = units.map((unit, i) => {
  const samples = scenarios[i].filter((s) => s.sample)
  return { ...unit, samples: samples.map((s) => s.label), requests: samples.map(describe) }
})
export const job = (id: number, files: Files, cases: Scenario[]) => ({
  id: profile(units[id].id),
  files,
  cases: cases.map(({ steps, option }) => ({ steps, option })),
})
function mismatch(actual: any, expected: any): string | undefined {
  if (typeof actual?.error === 'string' && !('status' in actual)) return actual.error
  if (expected === null || typeof expected !== 'object' || Array.isArray(expected)) {
    if (!isDeepStrictEqual(actual, expected)) return 'Expected ' + JSON.stringify(expected) + '.'
    return
  }
  for (const [key, want] of Object.entries(expected)) {
    const got = actual?.[key]
    if (isDeepStrictEqual(want, got)) continue
    if (key === 'rows')
      return 'Stored records differ after the request. Check the transaction and retry behavior.'
    if (key === 'calls')
      return 'The provider received an unexpected sequence of calls. Check early returns and retry limits.'
    if (key === 'indexed') return 'The query plan needs an indexed search with no temporary sort.'
    if (key === 'status')
      return 'Expected HTTP ' + want + ', received ' + (got ?? 'no response') + '.'
    if (key === 'throws') return 'Throw Error("Invalid PAGE_LIMIT") instead of returning a value.'
    if (key === 'json') return 'Set Content-Type to application/json.'
    if (key === 'asyncRead') return 'Wait for the supplied asynchronous read.'
    if (key === 'passed' || key === 'assertion')
      return want === false
        ? 'Your test missed the faulty write.'
        : actual?.reason || 'Check the assertions against the healthy service.'
    return 'Expected ' + key + ' ' + JSON.stringify(want) + '.'
  }
}
export function grade(cases: Scenario[], actual: unknown): Result[] {
  if (!Array.isArray(actual) || actual.length !== cases.length)
    throw Error('Incomplete worker response.')
  return cases.map((item, i) => {
    const { label, expected, sample, rule } = item
    const result = actual[i]
    if (!Array.isArray(result)) throw Error('Malformed case result.')
    const problem =
      (typeof result[0]?.error === 'string' ? result[0].error : undefined) ??
      (result.length !== expected.length
        ? 'Missing response.'
        : expected
            .map((v, k) => {
              const issue = mismatch(result[k], v)
              return (
                issue &&
                (result.length > 1 ? 'Request ' + (k + 1) + ' of ' + result.length + '. ' : '') +
                  issue
              )
            })
            .find(Boolean))
    const ok = problem === undefined
    if (!sample) return { label: 'Additional check ' + (i + 1), ok, detail: ok ? 'Passed.' : rule }
    return {
      label,
      ok,
      request: describe(item),
      detail: ok ? 'Passed.' : problem + ' ' + rule,
      actual: JSON.stringify(result),
      expected: JSON.stringify(expected),
    }
  })
}
