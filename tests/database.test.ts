import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allLessons, allScenarios, allSolutions, job } from '../grading/node-js/catalog.ts'
import { grade } from '../grading/node-js/beginner/grade.ts'
import { execute } from '../services/runner/sandbox/run.ts'

test('index demo exposes a scan and then an indexed search with remaining sort work', async () => {
  const i = allLessons.findIndex((l) => l.id === 'I02.2')
  const [[out]] = await execute(job(i, allLessons[i].demo, [allScenarios[i][0]]))
  const { before, siteOnly } = (out as { body: { before: string[]; siteOnly: string[] } }).body
  assert(before.some((s) => s.includes('SCAN')))
  assert(siteOnly.some((s) => s.includes('SEARCH')))
  assert(siteOnly.some((s) => s.includes('TEMP B-TREE')))
})
for (const [id, from, to] of [
  ['I01D.2', 'COUNT(w.id)', 'COUNT(*)'],
  ['I01D.3', '>=?', '>?'],
  ['I01D.4', 'sort((a,b)=>a-b)', 'sort()'],
  ['I02.6', 'AND version=?', 'AND version<=?'],
]) {
  test(id + ' rejects ' + to, async () => {
    const i = allLessons.findIndex((l) => l.id === id)
    const code = allSolutions[i].reference['handler.js']
    assert(code.includes(from))
    const cases = allScenarios[i]
    const result = await execute(job(i, { 'handler.js': code.replace(from, to) }, cases))
    const report = grade(cases, result)
    assert(report.some((r) => !r.ok))
    assert(report.some((r) => r.ok))
  })
}
