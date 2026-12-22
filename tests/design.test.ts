import { test } from 'node:test'
import assert from 'node:assert/strict'
import { model, defaults } from '../apps/web/design.ts'
import { allLessons, allSolutions, allScenarios, job } from '../grading/node-js/catalog.ts'
import { grade } from '../grading/node-js/beginner/grade.ts'
import { execute } from '../services/runner/sandbox/run.ts'

test('the burst model conserves requests and jobs across outages and capacity boundaries', () => {
  for (const traffic of [0, 10, 80, 160, 400])
    for (const servers of [1, 2, 5])
      for (const failed of [false, true])
        for (const hit of [0, 35, 100])
          for (const shards of [1, 2, 5])
            for (const workers of [0, 1, 6]) {
              const s = { ...defaults, traffic, servers, failed, hit, shards, workers }
              const m = model(s)
              assert.equal(m.rejected + m.over + m.served, traffic)
              assert.equal(
                m.loads.reduce((a, b) => a + b, 0),
                m.accepted,
              )
              assert(m.loads.every((x) => x >= 0 && x <= 80))
              assert.equal(m.hits + m.reads, m.accepted)
              assert.equal(m.backlog + m.done, m.served * s.seconds)
              assert(m.done <= workers * 50 * s.seconds)
              assert(m.backlog >= 0 && m.over >= 0 && m.rejected >= 0)
            }
})
test('copies do not increase primary read capacity and recovery clears excess demand', () => {
  const cold = { ...defaults, hit: 0 }
  assert.equal(model(cold).over, 80)
  assert.equal(model({ ...cold, copies: 3 }).over, 80)
  assert.equal(model({ ...cold, shards: 4 }).over, 0)
  assert.equal(model(defaults).backlog, 600)
  assert.equal(model({ ...defaults, workers: 4 }).backlog, 0)
})
for (const [id, from, to] of [
  ['A00.1', 'nodes.filter(x=>x.healthy)', 'nodes'],
  ['A00.2', 'Math.ceil', 'Math.floor'],
  ['A00.3', 'Math.floor', 'Math.round'],
  ['A00.4', 'n<2', 'n<1'],
  ['A00.5', 'let left=initial', 'let left=0'],
  ['A00.6', 'p.finishMs<=deadlineMs', 'true'],
]) {
  test(id + ' rejects a faulty design decision', async () => {
    const i = allLessons.findIndex((l) => l.id === id)
    const text = allSolutions[i].reference['handler.js']
    assert(text.includes(from))
    const suite = allScenarios[i]
    const report = grade(
      suite,
      await execute(job(i, { 'handler.js': text.replace(from, to) }, suite)),
    )
    assert(report.some((row) => !row.ok))
    assert(report.some((row) => row.ok))
  })
}
