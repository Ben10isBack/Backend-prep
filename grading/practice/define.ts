import type { Files } from '../../packages/contracts/index.ts'
import type { Suite } from './registry.ts'
import { request, check } from '../node-js/intermediate/spec.ts'
export type Definition = {
  id: string
  instructions: string
  constraints: string[]
  files: Files
  reference: Files
  harness: string
  rows: [unknown[], unknown, string?][]
  labels: string[]
  hint: string
  reason: string
  follow: string
}
export const guidance = new Map<string, { hint: string; reason: string; follow: string }>()
const regressions: Record<string, Definition['rows']> = {
  '027': [
    [
      [
        [
          ['grant', 1, 3, 'A', 5],
          ['read', 2, 4],
          ['read', 3, 4],
          ['read', 3, 5],
        ],
      ],
      [201, 403, 200, 403],
      'A grant must apply only to its named recipient.',
    ],
    [
      [
        [
          ['grant', 1, 3, 'A', 8],
          ['grant', 1, 2, 'A', 5],
          ['read', 2, 5],
          ['read', 3, 5],
        ],
      ],
      [201, 201, 403, 200],
      'Track each recipient’s expiration independently.',
    ],
  ],
  '024': [
    [
      [
        3,
        [
          [0, 'a', 2, 10],
          [1, 'a', 4, 2],
          [2, 'a'],
          [10, 'a'],
        ],
      ],
      [true, false],
      'An oversized replacement must preserve the existing value and expiry.',
    ],
    [
      [
        3,
        [
          [0, 'a', 2, 10],
          [1, 'b', 1, 10],
          [2, 'a', 4, 5],
          [3, 'c', 1, 8],
          [4, 'a'],
          [4, 'b'],
        ],
      ],
      [false, true],
      'An ignored write must not refresh recency.',
    ],
  ],
  '049': [
    [
      [[['A', 'start'], ['A', 'retry'], null, ['A', 'retry'], ['A', 'held']]],
      ['hold:A', 'hold:A', null, 'hold:A', 'enroll:A'],
      'Repeat the pending hold with the original key across restart.',
    ],
    [
      [
        [
          ['B', 'start'],
          ['B', 'held'],
          ['B', 'retry'],
          ['B', 'rejected'],
          ['B', 'retry'],
          ['B', 'released'],
          ['B', 'retry'],
        ],
      ],
      ['hold:B', 'enroll:B', 'enroll:B', 'release:B', 'release:B', null, null],
      'Retry only the current unfinished action.',
    ],
  ],
}
export function define(d: Definition): Suite {
  const { id, files, reference, instructions, constraints, harness, labels, hint, reason, follow } =
    d
  guidance.set(id, { hint, reason, follow })
  const examples = labels.map((label, i) => ({
    label,
    input: JSON.stringify(d.rows[i][0]),
    output: JSON.stringify(d.rows[i][1]),
  }))
  const cases = [...d.rows, ...(regressions[id] ?? [])].map(([args, output, rule], i) => ({
    ...check(labels[i] ?? 'Private case', rule ?? hint, request({ args }, 200, output)),
    sample: i < labels.length,
  }))
  return {
    id,
    revision: 1,
    starter: { files, instructions, constraints, examples, hints: [] },
    reference,
    cases,
    adapt: (source) => ({ ...source, 'handler.js': harness }),
  }
}
