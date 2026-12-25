import { test } from 'node:test'
import assert from 'node:assert/strict'
import { practice, suites, editorial } from '../grading/practice/index.ts'
import { executePractice } from '../grading/practice/execute.ts'
for (const s of suites)
  test('Practice controls ' + s.id, async () => {
    assert.equal(new Set(s.cases.map((c) => JSON.stringify(c.steps))).size, s.cases.length)
    assert.ok(
      editorial(s.id)?.reason && editorial(s.id)?.follow && practice.problem(s.id)?.hints.length,
    )
    for (const files of [s.reference, s.starter.files]) {
      const results = await executePractice(
        practice.prepare(s.id, {
          id: s.id,
          revision: s.revision,
          files,
          mode: 'submit',
          sample: 0,
        }),
      )
      assert.equal(
        results.every((r) => r.ok),
        files === s.reference,
        JSON.stringify(results.filter((r) => !r.ok).slice(0, 2)),
      )
    }
  })
