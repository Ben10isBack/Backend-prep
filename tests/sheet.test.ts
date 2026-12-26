import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sheet } from '../content/sql/sheet.ts'
import { catalog } from '../grading/sql/catalog.ts'
import { engine } from '../grading/sql/engine.ts'
const r = await engine()
test('SQL sheet coverage', () => {
  assert.equal(new Set(sheet.map((q) => q.title)).size, 50)
  assert.equal(new Set(sheet.map((q) => q.id)).size, 50)
  assert.deepEqual(
    [0, 1, 2].map((i) => sheet.filter((q) => q.unit.level === i).length),
    [20, 20, 10],
  )
})
for (const q of sheet)
  test(q.id + ' ' + q.title, () => {
    assert.ok(catalog.some((l) => l.id === q.unit.link))
    const sample = r.preview(q)
    assert.ok(sample.expected.rows.length)
    assert.ok(r.grade(q, q.solution, true).passed)
    assert.ok(!r.grade(q, 'SELECT 0 AS wrong', true).passed)
    const fixed =
      'WITH sample(' +
      sample.expected.columns.map((c) => '"' + c + '"').join(',') +
      ') AS (VALUES ' +
      sample.expected.rows
        .map(
          (row) =>
            '(' +
            row
              .map((v) => (typeof v === 'string' ? "'" + v.replaceAll("'", "''") + "'" : String(v)))
              .join(',') +
            ')',
        )
        .join(',') +
      ') SELECT * FROM sample'
    assert.ok(r.grade(q, fixed, false).passed)
    assert.ok(!r.grade(q, fixed, true).passed, 'sample alone must not pass')
  })
test('Q03 requires both the starting letter and the length', () => {
  for (const condition of ['length(name) = 4', "name LIKE 'A%'"])
    assert.equal(
      r.grade(sheet[2], 'SELECT name FROM members WHERE ' + condition, true).passed,
      false,
    )
})
test('Detect common logic errors', () => {
  for (const [i, from, to] of [
    [21, 'count(s.id)', 'count(*)'],
    [31, 'sum(c.amount)', 'max(c.amount)'],
    [37, 'DISTINCT', ''],
    [42, 'dense_rank()', 'row_number()'],
    [43, 'RANGE', 'ROWS'],
    [47, 'count(DISTINCT p.zone)', 'count(*)'],
    [48, 'prev<>device', 'prev=device'],
  ] as const) {
    const q = sheet[i - 1]
    assert.ok(!r.grade(q, q.solution.replace(from, to), true).passed, q.id)
  }
})
