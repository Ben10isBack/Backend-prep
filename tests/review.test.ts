import { test } from 'node:test'
import assert from 'node:assert/strict'
import { practice, suites } from '../grading/practice/index.ts'
import { executePractice } from '../grading/practice/execute.ts'
for (const [id, from, to] of [
  ['027', 'grants.get(a)', 'grants.get(2)'],
  ['027', 'grants.set(b, t)', 'grants.set(2, t)'],
  ['024', 'if (size > budget) continue', 'if(size>budget){if(row)drop(k);continue}'],
  ['049', "['hold', 'enroll', 'release']", "['enroll','release']"],
])
  test('Reject ' + id + ' ' + to, async () => {
    const files = { ...suites.find((s) => s.id === id)!.reference }
    assert.ok(files['solution.js'].includes(from))
    files['solution.js'] = files['solution.js'].replace(from, to)
    const results = await executePractice(
      practice.prepare(id, { id, revision: 1, mode: 'submit', sample: 0, files }),
    )
    assert.ok(results.some((r) => !r.ok))
  })
for (const [id, name, from, to] of [
  ['003', 'handler.js', 'location:', 'etag:'],
  ['028', 'handler.js', 'INSERT OR IGNORE', 'INSERT'],
  ['039', 'solution.js', 'solve(events, states) {', 'solve(events, states) { states={};'],
  ['034', 'orders.js', 's.stock -= quantity', 's.stock -= 0'],
])
  test('Service regression ' + id, async () => {
    const s = suites.find((s) => s.id === id)!
    const files = { ...s.reference }
    assert.ok(files[name].includes(from))
    files[name] = files[name].replace(from, to)
    const r = await executePractice(
      practice.prepare(id, { id, revision: s.revision, files, mode: 'submit', sample: 0 }),
    )
    assert.ok(r.some((x) => !x.ok))
  })
import { exportProgress, restoreProgress, parseProgress } from '../apps/web/backup.ts'
test('Backup only restores saved course and practice records and rolls back on failure', () => {
  const a = 'bytetrail.node.1.progress',
    b = 'bytetrail.practice.1.001@1.note'
  const rows = new Map([
    [a, '{"passed":[]}'],
    [b, '"hi"'],
    ['other', '1'],
  ])
  let fail = false
  const storage = {
    clear: () => rows.clear(),
    get length() {
      return rows.size
    },
    key: (i: number) => [...rows.keys()][i],
    getItem: (k: string) => rows.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (fail && k === b) throw Error('quota')
      rows.set(k, v)
    },
    removeItem: (k: string) => rows.delete(k),
  } as Storage
  const raw = exportProgress(storage)
  assert.deepEqual(Object.keys(parseProgress(raw)), [a, b])
  assert.throws(() => parseProgress(raw.replace(b, 'other')))
  rows.set(a, '{"passed":["x"]}')
  rows.delete(b)
  fail = true
  assert.throws(() => restoreProgress(storage, raw), /quota/)
  assert.equal(rows.get(a), '{"passed":["x"]}')
  fail = false
  restoreProgress(storage, raw)
  assert.equal(rows.get(b), '"hi"')
  assert.equal(rows.get(a), '{"passed":[]}')
})
test('Workspace isolation gives distinct corrective feedback for each private variant', () => {
  const checks = suites.find((s) => s.id === '019')!.cases.filter((c) => !c.sample)
  assert.equal(new Set(checks.map((c) => c.rule.split(' · ')[1])).size, checks.length)
})
test('All hard problems have a follow-up hint', () => {
  for (const id of ['004', '009', '014', '019', '024', '029', '034', '039', '044', '049'])
    assert.equal(practice.problem(id)?.hints.length, 2)
})
