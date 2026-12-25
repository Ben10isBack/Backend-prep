import { execute } from '../../services/runner/sandbox/run.ts'
import { grade } from '../node-js/beginner/grade.ts'
import type { Attempt, Files, Scenario } from '../../packages/contracts/index.ts'

type Prepared = { attempt: Attempt; cases: Scenario[]; adapt?: (files: Files) => Files }
export async function executePractice({ attempt, cases, adapt }: Prepared, signal?: AbortSignal) {
  const files = adapt ? adapt(attempt.files) : attempt.files
  // Only send input fixtures to QuickJS. Expected values stay in the API process.
  const job = {
    id: 'practice/' + attempt.id,
    files,
    cases: cases.map(({ steps, schema, option }) => ({ steps, schema, option })),
  }
  try {
    const results = grade(cases, await execute(job, signal))
    return results.map((result, i) =>
      cases[i].sample
        ? result
        : {
            label: 'Hidden check ' + (i + 1),
            ok: result.ok,
            detail: result.ok ? 'Passed.' : cases[i].rule,
          },
    )
  } catch (error) {
    // Guest-thrown messages may contain private inputs during Submit.
    if (attempt.mode === 'run') throw error
    const message = error instanceof Error ? error.message : ''
    if (message.startsWith('Time limit reached.'))
      throw Error('Time limit reached. Check loops and unresolved promises.')
    if (message.startsWith('Output limit reached.'))
      throw Error('Output limit reached. Reduce response size.')
    throw Error('Submission stopped. Run a visible example to check syntax and resource use.')
  }
}
