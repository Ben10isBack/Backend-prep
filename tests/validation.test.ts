import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { createApp } from '../apps/api/server.ts'
import { lessons } from '../grading/node-js/beginner/grade.ts'
import { solutions } from '../grading/node-js/beginner/scenarios.ts'
import { type Files } from '../packages/contracts/index.ts'
import { setTimeout as delay } from 'node:timers/promises'

const sample = (id = '01.1', files?: Files) => {
  const index = lessons.findIndex((l) => l.id === id)
  return {
    id,
    revision: lessons[index].revision,
    sample: 0,
    mode: 'run',
    files: files ?? solutions[index].reference,
  }
}
async function start() {
  const server = createApp().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
  return {
    base,
    async send(input: object, signal?: AbortSignal, origin = base) {
      const start = performance.now()
      const r = await fetch(base + '/api/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', origin },
        body: JSON.stringify(input),
        signal,
      })
      const data = await r.json()
      return { status: r.status, data, ms: performance.now() - start, headers: r.headers }
    },
    close() {
      server.close()
      server.closeAllConnections()
    },
  }
}

test('loopback API rejects unrelated origins and enforces body and rate limits', async (t) => {
  const app = await start()
  t.after(app.close)
  assert.equal((await app.send(sample(), undefined, 'https://example.org')).status, 403)
  assert.equal((await app.send({ text: 'x'.repeat(106497) })).status, 413)
  const response = await app.send(sample())
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.match(response.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
  // Freeze the minute boundary so the quota test also works near the end of the minute.
  t.mock.timers.enable({ apis: ['Date'], now: 120000 })
  for (let i = 0; i < 60; i++) assert.equal((await app.send({})).status, 400)
  const denied = await app.send({})
  assert.equal(denied.status, 429)
  assert.equal(denied.headers.get('retry-after'), '60')
  t.mock.timers.tick(60000)
  assert.equal((await app.send({})).status, 400)
})
test('two concurrent learners get distinct responses and independent SQLite databases', async (t) => {
  const app = await start()
  t.after(app.close)
  const ms: number[] = []
  for (let n = 0; n < 10; n++) {
    const values = ['first-' + n, 'second-' + n]
    const pair = await Promise.all(
      values.map((v) =>
        app.send(
          sample('01.1', {
            'handler.js': `export default (req,res)=>{console.log("${v}");res.end("${v}")}`,
          }),
        ),
      ),
    )
    for (const [i, r] of pair.entries()) {
      assert.equal(r.status, 200)
      assert(!r.data.passed)
      const [out] = JSON.parse(r.data.results[0].actual)
      assert.equal(out.body, values[i])
      assert.equal(out.log, values[i])
      ms.push(r.ms)
    }
  }
  ms.sort((a, b) => a - b)
  t.diagnostic(
    '20 paired HTTP attempts, ms · median ' +
      ms[9].toFixed(0) +
      ' · p95 ' +
      ms[18].toFixed(0) +
      ' · max ' +
      ms[19].toFixed(0),
  )
  const pair = await Promise.all(
    ['06.3', '08.2'].map((id) => app.send({ ...sample(id), mode: 'submit' })),
  )
  for (const r of pair) {
    assert.equal(r.status, 200)
    assert.equal(r.data.passed, true)
  }
  t.diagnostic('Paired SQLite submissions, ms · ' + pair.map((r) => r.ms.toFixed(0)).join(', '))
})
test('busy responses include retry guidance and releasing cancelled slots permits new work', async (t) => {
  const app = await start()
  t.after(app.close)
  const ctrl = new AbortController()
  const input = sample('01.1', { 'handler.js': 'export default function handler(){while(true){}}' })
  const running = Promise.allSettled([app.send(input, ctrl.signal), app.send(input, ctrl.signal)])
  try {
    // Once both slots are busy, a third request must finish without waiting for either job.
    await delay(100)
    const busy = await app.send(sample())
    assert.equal(busy.status, 429)
    assert.equal(busy.headers.get('retry-after'), '1')
    assert.match(busy.data.message, /busy/)
    const course = await fetch(app.base + '/api/course')
    assert.equal((await course.json()).lessons.length, 25)
  } finally {
    ctrl.abort()
  }
  for (const result of await running)
    assert(result.status === 'rejected' && result.reason.name === 'AbortError')
  let pair
  for (let tries = 0; tries < 10; tries++) {
    await delay(50)
    pair = await Promise.all([app.send(sample()), app.send(sample())])
    if (pair.every((r) => r.status === 200)) break
  }
  assert(pair?.every((r) => r.status === 200 && r.data.results[0].ok))
})
