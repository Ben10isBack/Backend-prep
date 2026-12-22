// Local validation only. No configurable target, no account or external services.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { createApp } from '../apps/api/server.ts'
import { lessons } from '../grading/node-js/beginner/grade.ts'
import { scenarios, solutions } from '../grading/node-js/beginner/scenarios.ts'

if (process.env.BYTETRAIL_TOKEN) throw Error('Use the default local profile for this test.')
const app = createApp().listen(0, '127.0.0.1')
await once(app, 'listening')
const address = 'http://127.0.0.1:' + app.address().port
const started = performance.now()
const metrics = { run: [], submit: [], course: [] }
let expectedFailures = 0
async function send(index, mode, edition) {
  const lesson = lessons[index]
  const sample = 0
  const files = edition === 'starter' ? lesson.files : solutions[index][edition]
  const t = performance.now()
  const response = await fetch(address + '/api/attempt', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: address },
    body: JSON.stringify({ id: lesson.id, revision: lesson.revision, mode, sample, files }),
    signal: AbortSignal.timeout(7500),
  })
  const data = await response.json()
  metrics[mode].push(performance.now() - t)
  const label = lesson.id + ' ' + edition + ' ' + mode + ' ' + data.message
  assert.equal(response.status, 200, label)
  assert.equal(data.mode, mode, label)
  assert.equal(data.results.length, mode === 'submit' ? scenarios[index].length : 1, label)
  const valid = edition !== 'starter'
  assert.equal(data.passed, valid && mode === 'submit', label)
  assert.equal(
    data.results.every((r) => r.ok),
    valid,
    label,
  )
  if (!valid) expectedFailures++
}
async function readCourse() {
  const t = performance.now()
  const response = await fetch(address + '/api/course', { signal: AbortSignal.timeout(5000) })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).lessons.length, lessons.length)
  metrics.course.push(performance.now() - t)
}
try {
  for (let i = 0; i < lessons.length * 2; i++) {
    const t = performance.now(),
      n = i % lessons.length
    const pair =
      i < lessons.length
        ? [send(n, 'submit', 'reference'), send(n, 'submit', 'starter')]
        : [send(n, 'run', 'reference'), send(n, 'submit', 'alternative')]
    await Promise.all([...pair, readCourse()])
    if ((i + 1) % 10 === 0) console.log(i + 1, 'pairs passed')
    // Stay below the app's existing quota of 60 attempts in each minute.
    if (i + 1 < lessons.length * 2) await delay(Math.max(0, 2500 - (performance.now() - t)))
  }
  const stats = {}
  for (const [mode, values] of Object.entries(metrics)) {
    values.sort((a, b) => a - b)
    const p = (q) => Math.round(values[Math.ceil(q * values.length) - 1])
    stats[mode] = { count: values.length, medianMs: p(0.5), p95Ms: p(0.95), maxMs: p(1) }
  }
  console.log(
    JSON.stringify({
      node: process.version,
      seconds: Math.round((performance.now() - started) / 1000),
      expectedFailures,
      stats,
    }),
  )
} finally {
  app.close()
  app.closeAllConnections()
}
