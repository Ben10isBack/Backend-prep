import { explainError } from './diagnostics.ts'
import { parentPort, workerData } from 'node:worker_threads'
import { engine } from './engine.ts'
try {
  const { lesson, mode, sql } = workerData
  const runner = await engine()
  const value =
    mode === 'preview' ? runner.preview(lesson) : runner.grade(lesson, sql, mode === 'submit')
  parentPort!.postMessage({ value })
} catch (e) {
  const message = String((e as Error).message).slice(0, 250)
  parentPort!.postMessage({ error: explainError(message, workerData.sql) })
}
