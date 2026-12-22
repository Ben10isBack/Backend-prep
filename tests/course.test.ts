import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { lessons as beginner, grade } from '../grading/node-js/beginner/grade.ts'
import {
  allLessons as lessons,
  allScenarios as scenarios,
  allSolutions as solutions,
  job,
  courses,
} from '../grading/node-js/catalog.ts'
import { modules } from '../content/node-js/beginner/catalog.ts'
import { execute, deadlineMs } from '../services/runner/sandbox/run.ts'
import { fixture } from './fixtures.ts'
import { createApp } from '../apps/api/server.ts'
import { format } from 'prettier'
import type { Files } from '../packages/contracts/index.ts'

test('complete three-level catalog with unique public lessons and private fixtures', () => {
  assert.equal(modules.length, 8)
  assert.equal(beginner.length, 25)
  const tracks = courses(false)
  assert.deepEqual(
    tracks.map((t) => [t.modules.length, t.lessons.length]),
    [
      [8, 25],
      [10, 36],
      [8, 27],
    ],
  )
  const catalogModules = tracks.flatMap((t) => t.modules)
  assert.equal(new Set(catalogModules.map((m) => m.id)).size, 26)
  assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length)
  assert.equal(scenarios.length, lessons.length)
  assert.equal(new Set(lessons.map((l, i) => job(i, l.files, []).id)).size, lessons.length)
  for (const l of lessons) {
    assert(
      catalogModules.some((m) => m.id === l.moduleId) &&
        l.task &&
        l.concept &&
        l.hints.length === 2 &&
        l.example &&
        l.mistake &&
        l.insight,
    )
    if (l.id.startsWith('A')) {
      const n = lessons.indexOf(l)
      assert.equal(l.samples.length, 2)
      assert(scenarios[n].filter((c) => !c.sample).length >= 2)
      assert.notDeepEqual(solutions[n].reference, solutions[n].alternative)
    }
    assert(l.samples.length && l.requests.every(Boolean))
    assert(!('reference' in l))
  }
})
async function api() {
  const server = createApp().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
  return {
    base,
    close() {
      server.close()
      server.closeAllConnections()
    },
    post: (data: object) =>
      fetch(base + '/api/attempt', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      }),
  }
}
for (const [i, l] of lessons.entries()) {
  test(
    l.id + ' · ' + l.title + ' · ' + scenarios[i].length + ' scenarios, Node parity and API',
    async () => {
      const suite = scenarios[i]
      const client = await api()
      const attempt = async (files: Files, mode = 'submit') => {
        const r = await client.post({ mode, id: l.id, revision: l.revision, sample: 0, files })
        const data = await r.json()
        assert.equal(r.status, 200, JSON.stringify(data))
        return data
      }
      try {
        for (const edition of ['files', 'reference', 'alternative'] as const) {
          const files = edition === 'files' ? l.files : solutions[i][edition]
          const formatted: Files = {}
          for (const [name, text] of Object.entries(files))
            formatted[name] = await format(text, {
              parser: 'babel',
              semi: false,
              singleQuote: true,
            })
          const data = await attempt(formatted)
          const native = await fixture(i, edition)
          const flags = (results: { ok: boolean }[]) => results.map((x) => x.ok)
          assert.deepEqual(
            flags(data.results),
            flags(native),
            edition + ' ' + JSON.stringify(data.results.filter((v: { ok: boolean }) => !v.ok)),
          )
          assert.equal(data.results.length, suite.length)
          assert.equal(data.passed, edition !== 'files', edition + ' ' + JSON.stringify(data))
          assert(data.results.every((r: { detail: string }) => r.detail.length))
          suite.forEach((s, n) => {
            if (!s.sample) assert(!data.results[n].actual && !data.results[n].expected)
          })
        }
        if (/^[IA]/.test(l.id)) {
          assert.deepEqual(Object.keys(l.demo), Object.keys(l.files))
          const demo = await attempt(l.demo, 'run')
          assert(
            demo.results[0].actual && !demo.results[0].actual.includes('"error":'),
            JSON.stringify(demo),
          )
        }
        const sample = await attempt(solutions[i].alternative, 'run')
        assert(sample.results.length === 1 && sample.results[0].ok && !sample.passed)
      } finally {
        client.close()
      }
    },
  )
  test(l.id + ' · syntax, exception and timeout', async () => {
    const key = Object.keys(l.files)[0]
    const run = (code: string) => execute(job(i, { ...l.files, [key]: code }, [scenarios[i][0]]))
    await assert.rejects(run('const broken = ;'), /Syntax error/i)
    const err = await run('throw Error("workshop unavailable");export default ()=>{}')
    assert.match(JSON.stringify(err), /workshop unavailable/)
    const start = Date.now()
    await assert.rejects(run('while(true){};export default ()=>{}'), /time limit/i)
    assert(Date.now() - start < deadlineMs + 1500)
  })
}
const run = (code: string) =>
  execute(
    job(0, { 'handler.js': 'export default function handler(req,res){' + code + '}' }, [
      scenarios[0][0],
    ]),
  )
test('live edits, errors, boundary checks and cancellation', async () => {
  const [[out]] = await run(
    'const values=[1,2,3].map(x=>x*2);console.log(req.method);res.statusCode=201;res.write(values.join(","));res.end(req.url)',
  )
  assert.deepEqual(out, { status: 201, body: '2,4,6/health', log: 'GET' })
  for (const code of [
    'process.cwd()',
    'fetch("http://localhost")',
    'res.end();res.end()',
    'res.write("x");res.setHeader("Allow","GET")',
    'res.statusCode=200',
  ]) {
    assert.match(JSON.stringify(await run(code)), /error/, code)
  }
  const controller = new AbortController()
  const task = execute(job(0, lessons[0].files, scenarios[0]), controller.signal)
  controller.abort()
  await assert.rejects(task, /Cancelled/)
  await assert.rejects(run('res.end("a".repeat(45000))'), /Output limit/)
  assert.deepEqual(await run('res.end("clean")'), [[{ status: 200, body: 'clean' }]])
  assert.throws(() => grade(scenarios[0], [{}]))
})
test('API rejects unsupported files, stale revisions and malformed attempts', async () => {
  const client = await api()
  try {
    const course = await (await fetch(client.base + '/api/course')).json()
    assert.equal(course.lessons.length, 25)
    const catalog = await (await fetch(client.base + '/api/catalog')).json()
    assert.deepEqual(
      catalog.courses.map((c: { lessons: unknown[] }) => c.lessons.length),
      [25, 36, 27],
    )
    assert(!/"(reference|alternative|expected|inspect|rule)":/.test(JSON.stringify(catalog)))
    assert.equal(course.modules.length, 8)
    assert(!course.live && !JSON.stringify(course).includes('"reference"'))
    assert.equal((await fetch(client.base + '/archive/pre-module-scope/CHECKLIST.md')).status, 404)
    const a = { id: '01.1', revision: 1, sample: 0, mode: 'run', files: lessons[0].files }
    for (const delta of [
      { id: '99.1' },
      { revision: 2 },
      { sample: 45 },
      { mode: 'review' },
      { files: { '../x': 'a' } },
      { files: { 'handler.js': 'x'.repeat(16385) } },
    ])
      assert.equal((await client.post({ ...a, ...delta })).status, 400)
    assert.equal((await client.post({ ...a, files: { 'handler.js': '(' } })).status, 422)
  } finally {
    client.close()
  }
})
test('guest memory, unavailable imports, async errors and database restrictions', async () => {
  await assert.rejects(run('new ArrayBuffer(20000000)'), /out of memory/i)
  assert.match(
    JSON.stringify(await run('return Promise.reject(Error("bad dependency"))')),
    /bad dependency/,
  )
  assert.match(JSON.stringify(await run('return new Promise(()=>{})')), /did not finish/)
  const blocked = await execute(
    job(0, { 'handler.js': 'import fs from "node:fs/promises";export default ()=>{}' }, [
      scenarios[0][0],
    ]),
  )
  assert.match(JSON.stringify(blocked), /Unavailable import/)
  const i = lessons.findIndex((l) => l.id === '06.1')
  const denied = await execute(
    job(i, { 'handler.js': 'export default db=>db.exec("PRAGMA user_version")' }, [
      scenarios[i][0],
    ]),
  )
  assert.match(JSON.stringify(denied), /not authorized/)
  const index = lessons.findIndex((l) => l.id === '07.1')
  const bad = solutions[index].reference['handler.js'].replace(
    'throw new Error("Invalid PAGE_LIMIT")',
    'return "Invalid PAGE_LIMIT"',
  )
  const cases = scenarios[index]
  const results = grade(cases, await execute(job(index, { 'handler.js': bad }, cases)))
  assert(results.some((r) => !r.ok))
})
