import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { createApp } from '../apps/api/server.ts'
import { practice } from '../grading/practice/index.ts'
import { createRegistry, type Suite } from '../grading/practice/registry.ts'
import { createPracticeStore } from '../apps/web/practiceProgress.ts'
import { practiceEntries } from '../content/practice/catalog.ts'
import type { Report } from '../packages/contracts/index.ts'

const entry = practiceEntries.find((e) => e.layout === 'Multiple')!
const files = { 'main.js': '', 'lib/data.js': 'x' }
const suite: Suite = {
  id: entry.id,
  revision: 1,
  starter: {
    files,
    instructions: 'Example',
    constraints: ['One input'],
    hints: [],
    examples: ['a', 'b'].map((label) => ({ label, input: 'request', output: 'response' })),
  },
  reference: { ...files, 'main.js': 'private solution' },
  cases: ['a', 'private test', 'b'].map((label) => ({
    label,
    sample: label !== 'private test',
    steps: [{ method: 'GET', url: '/' }],
    expected: [200],
    rule: 'private rule',
  })),
}
const make = (s: Suite) => createRegistry([entry], new Set([entry.moduleId]), [s])
const registry = make(suite)
const problem = registry.problem(entry.id)!
const attempt = { id: entry.id, mode: 'run', sample: 1, files, revision: 1 }

test('launch IDs and difficulty split remain stable as new entries are appended', () => {
  const launch = practice.catalog.filter((p) => Number(p.id) <= 50)
  assert.equal(launch.length, 50)
  assert.deepEqual(
    ['Easy', 'Medium', 'Hard'].map((d) => launch.filter((p) => p.difficulty === d).length),
    [20, 20, 10],
  )
  assert.equal(launch.filter((p) => p.focus === 'Interview').length, 15)
  assert.equal(launch.find((p) => p.id === '034')?.title, 'Prevent duplicate orders')
})
test('reject inconsistent metadata and incomplete suites', () => {
  const modules = new Set([entry.moduleId])
  assert.throws(() => createRegistry([entry, entry], modules, []))
  assert.throws(() => createRegistry([entry], new Set(), []))
  assert.throws(() => make({ ...suite, revision: 2 }))
  assert.throws(() => make({ ...suite, cases: suite.cases.filter((c) => c.sample) }))
  assert.throws(() =>
    make({ ...suite, starter: { ...suite.starter, files: { '../unsafe.js': '', 'a.js': '' } } }),
  )
  assert.throws(() => make({ ...suite, reference: {} }))
  assert.throws(() => make({ ...suite, cases: suite.cases.toReversed() }))
})
test('public objects exclude solutions, private fixtures and rules', () => {
  assert.equal(registry.catalog[0].available, true)
  assert.doesNotMatch(
    JSON.stringify([registry.catalog, problem]),
    /private|reference|expected|cases/,
  )
  assert.equal(registry.problem('unknown'), undefined)
})
test('run selects one example and submit always uses the full trusted suite', () => {
  const run = registry.prepare(entry.id, { ...attempt, cases: [] })
  assert.deepEqual(run.cases, [suite.cases[2]])
  assert.deepEqual(run.attempt, attempt)
  assert.deepEqual(
    registry.prepare(entry.id, { ...attempt, mode: 'submit', cases: [] }).cases,
    suite.cases,
  )
})
test('reject invalid drafts and stale attempts', () => {
  for (const bad of [
    { id: '100' },
    { mode: 'preview' },
    { sample: 2 },
    { sample: -1 },
    { sample: 0.5 },
    { revision: 0 },
    { files: [] },
    { files: { ...files, 'main.js': 1 } },
    { files: { ...files, extra: '' } },
    { files: { 'main.js': '' } },
    { files: { ...files, 'main.js': '€'.repeat(6000) } },
  ])
    assert.throws(() => registry.prepare(entry.id, { ...attempt, ...bad }))
  assert.throws(() => registry.prepare('999', attempt))
})
test('drafts and solved status persist per revision, with no credit for sample runs', () => {
  const map = new Map<string, string>()
  const open = () =>
    createPracticeStore(
      () => ({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }),
      () => assert.fail(),
    )
  const store = open()
  const pass: Report = {
    mode: 'submit',
    passed: true,
    ms: 1,
    message: '',
    results: [{ ok: true, label: '', detail: '' }],
  }
  store.saveDraft(problem, files)
  assert.deepEqual(open().draft(problem), files)
  store.record(problem, { ...pass, mode: 'run' })
  store.record(problem, { ...pass, results: [] })
  assert.deepEqual(store.progress(problem), { submissions: 0, started: true, solved: false })
  const fail = { ...pass, results: [{ ok: false, label: '', detail: '' }] }
  store.record(problem, fail)
  assert.equal(store.progress(problem).solved, false)
  store.record(problem, pass)
  store.record(problem, fail)
  assert.deepEqual(open().progress(problem), { started: true, submissions: 3, solved: true })
  const updated = { ...problem, revision: 2 }
  assert.equal(open().draft(updated), null)
  assert.equal(open().progress(updated).started, false)
  assert.ok([...map.keys()].every((k) => k.startsWith('bytetrail.practice.')))
})
test('storage failures retain the draft in memory and warn the learner', () => {
  let warned = false
  const store = createPracticeStore(
    () => {
      throw Error()
    },
    () => {
      warned = true
    },
  )
  store.saveDraft(problem, files)
  assert.ok(warned)
  assert.deepEqual(store.draft(problem), files)
  assert.equal(store.progress(problem).started, true)
})
test('practice routes serve a separate catalog and keep unavailable problems closed', async () => {
  const server = createApp().listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/'
    const response = await fetch(base + 'practice')
    assert.deepEqual(await response.json(), { problems: practice.catalog })
    for (const id of [
      'unknown',
      ...practice.catalog
        .filter((p) => !p.available)
        .slice(0, 1)
        .map((p) => p.id),
    ])
      assert.equal((await fetch(base + 'practice/' + id)).status, 404)
    assert.equal(
      (
        await fetch(base + 'attempt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(attempt),
        })
      ).status,
      400,
    )
  } finally {
    server.close()
  }
})
