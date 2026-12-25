import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../grading/sql/catalog.ts'
import { engine, difference } from '../grading/sql/engine.ts'
import { checks } from '../content/sql/checks.ts'
import { exams } from '../content/sql/exams.ts'
import { path as units } from '../content/sql/course.ts'
const runner = await engine()
const lesson = (id: string) => catalog.find((l) => l.id === id)!
test('SQL course structure', () => {
  assert.equal(new Set(catalog.map((l) => l.id)).size, 150)
  for (const u of units) {
    const items = catalog.filter((l) => l.unit === u)
    assert.equal(items.filter((l) => l.check).length, 1)
    assert.equal(items.at(-1)!.check, true)
    assert.ok(checks[u.id] || items[0].reading)
    assert.equal(exams[u.id].quiz.length, 2)
    assert.equal(exams[u.id].interview.length, 2)
  }
})
for (const l of catalog)
  test('SQL ' + l.id + ' ' + l.title, () => {
    if (l.reading) {
      assert.equal(l.reading.frames.length, 3)
      assert.ok(l.reading.options[l.reading.correct])
      return
    }
    const p = runner.preview(l)
    if (!l.check) assert.ok(p.steps.length >= 2)
    assert.ok(p.expected.columns.length)
    assert.equal(runner.grade(l, l.solution, true).count, 4)
    if (!l.inspect) {
      assert.equal(runner.grade(l, 'SELECT 1 AS wrong', true).passed, false)
      assert.equal(runner.grade(l, 'SELECT * FROM (' + l.solution + ')', true).passed, true)
    }
  })
test('SQL equivalent joins, missing rows and duplicate-count errors', () => {
  const l = lesson('S06.3')
  assert.ok(
    runner.grade(
      l,
      "SELECT id,name,(SELECT COUNT(*) FROM tickets WHERE tech_id=tech.id AND status='open') AS open_count FROM tech ORDER BY id",
      true,
    ).passed,
  )
  for (const sql of [
    l.solution.replace('LEFT JOIN', 'JOIN'),
    l.solution.replace('COUNT(k.id)', 'COUNT(*)'),
    l.solution.replace('t.id,t.name ORDER', 't.name ORDER'),
  ])
    assert.ok(!runner.grade(l, sql, true).passed)
})
test('SQLite restrictions and transaction checks', () => {
  for (const sql of [
    'DELETE FROM tickets',
    'SELECT 1; SELECT 2',
    'PRAGMA database_list',
    'UPDATE tickets SET status=1',
  ])
    assert.throws(() => runner.execute(lesson('S01.1'), 0, sql))
  assert.throws(() => runner.grade(lesson('S13.2'), 'SELECT 1', true))
  assert.throws(() => runner.grade(lesson('S13.2'), 'BEGIN; ROLLBACK;', true))
  assert.throws(() =>
    runner.grade(
      lesson('S13.check'),
      lesson('S13.check').solution.replace('BEGIN;', '').replace('COMMIT;', ''),
      true,
    ),
  )
  assert.ok(!runner.grade(lesson('S14.2'), 'SELECT 1', true).passed)
  assert.ok(
    !runner.grade(lesson('S10.check'), "INSERT OR REPLACE INTO stock VALUES('D',3)", true).passed,
  )
})
test('SQL comparator preserves multiplicity, nulls, names and optional ordering', () => {
  const g = { columns: ['x'], rows: [[null], [1], [1], ['']] }
  const r = { ...g, rows: [...g.rows].reverse() }
  assert.ok(difference(g, r, false).ok)
  assert.ok(!difference(g, r, true).ok)
  assert.equal(difference({ ...g, rows: g.rows.slice(1) }, g, false).missing.length, 1)
  assert.ok(!difference({ ...g, columns: ['y'] }, g, false).ok)
  assert.ok(!difference({ ...g, rows: [[null], [1], ['1'], ['']] }, g, false).ok)
})
test('Window order alone does not constrain display order', () => {
  const l = lesson('S12.1')
  assert.equal(l.ordered, false)
  assert.ok(runner.grade(l, l.solution + ' ORDER BY id DESC', true).passed)
  assert.equal(lesson('S12.2').ordered, true)
})
test('Final review needs all riders tied in the top two tiers', () => {
  const l = lesson('S15.check')
  assert.ok(!runner.grade(l, l.solution.replace('DENSE_RANK', 'ROW_NUMBER'), true).passed)
})
test('Extra interview questions, classroom labs and assessments', () => {
  assert.equal(
    new Set([
      ...catalog.map((l) => l.question),
      ...Object.values(exams).flatMap((e) => e.interview.map(([q]) => q)),
    ]).size,
    210,
  )
  assert.equal(catalog.filter((l) => l.reading).length, 36)
  assert.equal(catalog.filter((l) => l.check).length, 30)
  for (const [id, sql] of [
    ['I03.1', 'CREATE TABLE enroll(code TEXT)'],
    ['I03.4', 'CREATE TABLE enroll(student_id INTEGER NOT NULL)'],
    ['I04.1', 'CREATE TABLE available(sku,qty)'],
    ['I04.3', 'SELECT 1'],
  ])
    assert.throws(() => runner.grade(lesson(id), sql, true))
  assert.ok(!runner.grade(lesson('I04.4'), lesson('I04.3').solution, true).passed)
  assert.match(
    runner.grade(lesson('B04.5'), 'SELECT id,name FROM students WHERE mark=NULL', true).message,
    /IS NULL/,
  )
})
