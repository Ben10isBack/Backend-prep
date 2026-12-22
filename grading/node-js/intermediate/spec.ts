import type { Files, Scenario, Step } from '../../../packages/contracts/index.ts'
type Options = {
  headers?: Record<string, string>
  replies?: unknown[]
  calls?: unknown[]
  inspect?: string
  rows?: unknown[]
  indexed?: boolean
  restart?: boolean
}
export function request(input: object, status: number, body: unknown, o: Options = {}) {
  const step: Step = {
    method: 'POST',
    url: '/service',
    body: input,
    ...(o.restart ? { restart: true } : {}),
    ...(o.replies ? { replies: o.replies } : {}),
    ...(o.inspect ? { inspect: o.inspect } : {}),
  }
  const expected = {
    status,
    body,
    json: true,
    headers: o.headers ?? {},
    calls: o.calls ?? [],
    ...(o.rows ? { rows: o.rows } : {}),
    ...(o.indexed !== undefined ? { indexed: o.indexed } : {}),
  }
  return { step, expected }
}
export function check(
  label: string,
  rule: string,
  ...rows: ReturnType<typeof request>[]
): Scenario {
  return {
    label,
    rule,
    sample: false,
    steps: rows.map((x) => x.step),
    expected: rows.map((x) => x.expected),
  }
}
export const suites = new Map<string, { reference: Files; alternative: Files; cases: Scenario[] }>()
export const code = (handler: string, other: Files = {}) => ({ 'handler.js': handler, ...other })
export function define(
  id: string,
  reference: string | Files,
  alternative: string | Files,
  cases: Scenario[],
  schema?: string,
) {
  if (suites.has(id)) throw Error('Duplicate suite ' + id)
  suites.set(id, {
    reference: typeof reference === 'string' ? code(reference) : reference,
    alternative: typeof alternative === 'string' ? code(alternative) : alternative,
    cases: cases.map((c, i) => ({ ...c, sample: i < 2, schema })),
  })
}
