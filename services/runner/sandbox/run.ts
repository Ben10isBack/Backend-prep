import { Worker } from 'node:worker_threads'
import type { Job } from '../../../packages/contracts/index.ts'
// Hosted workers can spend most of their elapsed time waiting for a CPU slice.
const hosted = Boolean(process.env.RENDER || process.env.PUBLIC_ORIGIN)
export const deadlineMs = hosted ? 18000 : 4000
export function execute(input: Job, signal?: AbortSignal): Promise<unknown[][]> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(Error('Cancelled.'))
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
      workerData: { ...input, hosted },
      env: {},
      execArgv: [],
      resourceLimits: { maxOldGenerationSizeMb: 64, maxYoungGenerationSizeMb: 12, stackSizeMb: 3 },
    })
    let done = false
    const cancel = () => finish('Cancelled.')
    const timer = setTimeout(
      () => finish('Time limit reached. Check loops, promises and calls to res.end().'),
      deadlineMs,
    )
    function finish(error?: string, results?: unknown[][]) {
      if (done) return
      done = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
      // Keep the API slot occupied until this worker and its loopback sockets are gone.
      void worker.terminate().then(
        () => {
          if (error || !results) reject(Error(error || 'Execution stopped.'))
          else resolve(results)
        },
        () => reject(Error('Execution worker could not shut down.')),
      )
    }
    signal?.addEventListener('abort', cancel, { once: true })
    worker.once('error', () => finish('Execution worker stopped. Check resource use and retry.'))
    worker.once('exit', () => finish('Execution worker stopped before returning results.'))
    worker.once('message', ({ error, results }) => finish(error, results))
  })
}
