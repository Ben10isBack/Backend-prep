import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exercise } from '../services/runner/driver.mjs'
import { grade } from '../grading/node-js/beginner/grade.ts'
import {
  allLessons as units,
  allScenarios as scenarios,
  allSolutions as solutions,
  job,
} from '../grading/node-js/catalog.ts'
// Accept only identifiers of trusted fixtures. This helper is never imported by the app.
export async function fixture(id: number, edition: 'reference' | 'files' | 'alternative') {
  const dir = await mkdtemp(join(tmpdir(), 'trail-'))
  try {
    const cases = scenarios[id]
    const files = edition === 'files' ? units[id].files : solutions[id][edition]
    const outputs = JSON.parse(JSON.stringify(await exercise(job(id, files, cases), dir)))
    return grade(cases, outputs)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
