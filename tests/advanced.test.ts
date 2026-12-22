import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allLessons, allSolutions, allScenarios, job } from '../grading/node-js/catalog.ts'
import { grade } from '../grading/node-js/beginner/grade.ts'
import { execute } from '../services/runner/sandbox/run.ts'

// Each edit leaves the first visible example working. The full suite must still reject the service.
const mistakes = [
  [
    'A01.1',
    'allocating a fractional memory slot',
    'Math.floor(memory/heap)',
    'Math.ceil(memory/heap)',
  ],
  ['A02.3', 'skipping recovery when all events expired', 'seq??high+1', 'seq??0'],
  ['A03.3', 'accepting a changed replay', 'WHERE token<?', 'WHERE token<=?'],
  ['A04.2', 'overwriting the first buffered delta', '&&!p.q.has(seq)', ''],
  ['A05.2', 'failing to reopen after a failed probe', '++x.fails>=2', '++x.fails===2'],
  ['A06.1', 'missing a ticket at exactly twice the budget', 'over(long,2)', 'over(long,2.01)'],
  [
    'A07.3',
    'acknowledging the same sequence in every region',
    'WHERE region=? AND seq=?',
    'WHERE ? IS NOT NULL AND seq=?',
    'relay.js',
  ],
]
for (const [id, description, original, edit, name = 'handler.js'] of mistakes) {
  test(id + ' catches ' + description, async () => {
    const index = allLessons.findIndex((l) => l.id === id)
    const files: Record<string, string> = { ...allSolutions[index].reference }
    assert(files[name].includes(original), 'Update the faulty fixture for ' + id)
    files[name] = files[name].replace(original, edit)
    const suite = allScenarios[index]
    const actual = await execute(job(index, files, suite))
    const results = grade(suite, actual)
    assert(results[0].ok, JSON.stringify(results[0]))
    assert(
      results.some((row) => !row.ok),
      JSON.stringify(results),
    )
  })
}
