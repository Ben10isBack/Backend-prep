import { sheet } from '../../content/sql/sheet.ts'
import { Worker } from 'node:worker_threads'
import { catalog } from './catalog.ts'
export function sqlAttempt(a: { id: string; mode: string; sql: string }, signal: AbortSignal) {
  const lesson = (a?.id?.[0] === 'Q' ? sheet : catalog).find((l) => l.id === a?.id)
  if (
    !lesson ||
    lesson.reading ||
    !['run', 'submit', 'preview'].includes(a.mode) ||
    typeof a.sql !== 'string' ||
    a.sql.length > 4096 ||
    a.sql.includes('\0') ||
    (a.mode !== 'preview' && !a.sql.trim())
  )
    throw Error('Choose a lesson and enter SQL (up to 4096 characters).')
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), {
      workerData: { lesson, mode: a.mode, sql: a.sql },
      env: {},
      execArgv: [],
      resourceLimits: { maxOldGenerationSizeMb: 64, stackSizeMb: 3 },
    })
    let done = false
    const cancel = () => finish('Execution cancelled.')
    const timer = setTimeout(() => finish('Time limit reached. Simplify the query.'), 4000)
    function finish(error?: string, value?: unknown) {
      if (done) return
      done = true
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      void worker.terminate().then(
        () => (error ? reject(Error(error)) : resolve(value)),
        () => reject(Error('Execution stopped.')),
      )
    }
    signal.addEventListener('abort', cancel, { once: true })
    worker.once('exit', () => finish('SQL worker stopped.'))
    worker.once('error', () => finish('SQL worker failed.'))
    worker.once('message', (m) => finish(m.error, m.value))
  })
}
