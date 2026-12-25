import { observations } from '../apps/web/observations.ts'
import { interviews } from '../apps/web/interviews.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { courses, allLessons } from '../grading/node-js/catalog.ts'
import { guides } from '../apps/web/guides.ts'
import { traces } from '../apps/web/traces.ts'
test('every learning unit has a guide and an explorable trace', () => {
  for (const l of allLessons) {
    if (/^[AI]/.test(l.id)) assert(observations[l.id])
    assert(interviews[l.id]?.endsWith('?'))
    const g = guides[l.id]
    assert.equal(g.length, 5)
    assert(g.every(Boolean))
    assert.notEqual(g[1], g[2])
  }
  for (const m of courses(false).flatMap((c) => c.modules)) {
    const t = traces[m.id]
    assert(t.body && t.code && t.paths.length >= 2)
    assert(t.paths.every((p) => p.label && p.steps.length >= 2 && p.steps.every(Boolean)))
  }
})
import { createStore, key } from '../apps/web/progress.ts'
test('hint history survives reload and verified code survives edits', () => {
  const data = new Map<string, string>()
  const load = () =>
    createStore(
      () => ({ getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }),
      () => assert.fail(),
    )
  const l = allLessons[0]
  load().save('hint.' + key(l), true)
  load().recordPass(l, l.files)
  assert.equal(load().history(l).pass, 'guided')
  load().save(key(l), { 'handler.js': 'later edit' })
  assert.deepEqual(load().verified(l), l.files)
  load().recordPass(l, l.files)
  assert.equal(load().history(l).pass, 'guided')
  load().startFresh(l, load().readDraft(l))
  assert.deepEqual(load().prior(l), { 'handler.js': 'later edit' })
  assert.deepEqual(load().readDraft(l), l.files)
  load().recordPass(l, l.files)
  assert.equal(load().history(l).pass, 'independent')
})
import { archive, projectFiles, replayFiles, carry, capstones } from '../apps/web/project.ts'
test('capstone transfer preserves custom tabs and archive contains the three stages', async () => {
  for (const id of capstones) {
    const items = allLessons.filter((l) => l.moduleId === id)
    const files = items.map((l) => l.files)
    const tar = archive(projectFiles(items, files))
    assert.equal(tar.size % 512, 0)
    const text = await tar.text()
    for (const l of items) assert(text.includes(l.id + '/' + Object.keys(l.files)[0]))
    assert(
      text.includes('README.md') && text.includes('src/server.js') && !text.includes('replay.mjs'),
    )
    assert(replayFiles(items, files)['replay.mjs'])
  }
  const l = allLessons.find((l) => l.id === 'I08.3')!
  const { next, imported } = carry(l, { ...l.files, 'send.js': 'draft' }, [
    { 'handler.js': 'old', 'store.js': 'passed' },
    { 'send.js': 'other' },
  ])
  assert.deepEqual(imported, ['store.js'])
  assert.equal(next['send.js'], 'draft')
  assert.equal(next['handler.js'], l.files['handler.js'])
  assert.equal(next['store.js'], 'passed')
})
test('partial checks survive reload and retries preserve pending revision', () => {
  const values = new Map<string, string>()
  const open = () =>
    createStore(
      () => ({ getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }),
      () => assert.fail(),
    )
  const [a, b] = allLessons
  open().recordAnswer(a, false)
  assert.deepEqual(open().answers([a, b]), { [a.id]: false })
  assert.deepEqual(open().answers([{ ...a, revision: a.revision + 1 }]), {})
  open().retry([a, b])
  assert.deepEqual(open().answers([a, b]), {})
  assert.equal(open().history(a).review, 'review')
  open().recordAnswer(a, true)
  assert.equal(open().history(a).review, 'clear')
  assert.equal(open().progress().passed.length, 0)
})
test('all lessons have distinct instructions, examples, predictions and interviews', () => {
  for (const field of ['task', 'example', 'title', 'insight', 'mistake'] as const)
    assert.equal(new Set(allLessons.map((l) => l[field])).size, allLessons.length)
  assert.equal(new Set(allLessons.map((l) => guides[l.id][0])).size, allLessons.length)
  assert.equal(new Set(allLessons.map((l) => interviews[l.id])).size, allLessons.length)
})
