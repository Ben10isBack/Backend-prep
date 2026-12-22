import { test } from 'node:test'
import assert from 'node:assert/strict'
import { completed, credit, createStore, key } from '../apps/web/progress.ts'
import { lessons } from '../grading/node-js/beginner/grade.ts'
import type { Report } from '../packages/contracts/index.ts'
const l = lessons[0],
  next = lessons[1],
  updated = { ...l, revision: 2 }
const draft = { 'handler.js': '// unfinished work' }
const report: Report = {
  mode: 'submit',
  message: '',
  passed: true,
  results: [{ label: 'GET', ok: true, detail: '' }],
  ms: 5,
}
function memory() {
  const entries = new Map<string, string>()
  return {
    getItem: (k: string) => entries.get(k) ?? null,
    setItem: (k: string, v: string) => {
      entries.set(k, v)
    },
  }
}
test('restore the right draft and offer revision recovery after reload', () => {
  const storage = memory()
  const store = createStore(
    () => storage,
    () => assert.fail(),
  )
  store.save(key(l), draft)
  const reloaded = createStore(
    () => storage,
    () => assert.fail(),
  )
  assert.deepEqual(reloaded.readDraft(l), draft)
  assert.deepEqual(reloaded.readDraft(next), next.files)
  assert.deepEqual(reloaded.readDraft(updated), updated.files)
  assert.deepEqual(reloaded.previous(updated), draft)
  reloaded.save(key(updated), updated.files)
  assert.equal(reloaded.previous(updated), null)
  assert.deepEqual(reloaded.readDraft(l), draft)
})
test('blocked, corrupt and full storage keep the editor usable', () => {
  let warnings = 0
  const store = createStore(
    () => {
      throw Error('blocked')
    },
    () => warnings++,
  )
  assert.deepEqual(store.readDraft(l), l.files)
  store.save(key(l), draft)
  assert.equal(warnings, 1)
  assert.deepEqual(store.readDraft(l), draft)
  const corrupt = createStore(
    () => ({
      getItem: () => '{',
      setItem: () => {
        throw Error('full')
      },
    }),
    () => warnings++,
  )
  assert.equal(corrupt.progress().size, 15)
  assert.deepEqual(corrupt.readDraft(next), next.files)
  corrupt.save(key(next), draft)
  assert.deepEqual(corrupt.readDraft(next), draft)
  assert.equal(warnings, 2)
})
test('credit only current full submissions and never award scratchpad edits', () => {
  const storage = memory(),
    store = createStore(
      () => storage,
      () => assert.fail(),
    )
  let p = store.progress()
  assert.deepEqual(credit(l, p, { ...report, mode: 'run' }, false), {})
  assert.deepEqual(credit(l, p, report, true), {})
  assert.deepEqual(credit(l, p, { ...report, passed: false }, false), {})
  assert(!completed(p, l))
  for (const lesson of lessons) p = { ...p, ...credit(lesson, p, report, false) }
  assert.deepEqual(credit(l, p, report, false), {})
  store.save('progress', p)
  assert(lessons.every((unit) => completed(store.progress(), unit)))
  assert(!completed(store.progress(), updated))
})
import { indentationOptions, indentationRules } from '../apps/web/indentation.ts'
test('editor indentation and legacy review progress', () => {
  assert.equal(indentationOptions.tabSize, 2)
  for (const sample of [
    'if (ready) {',
    'app.post(',
    'const tickets = [',
    'function read() { // start',
  ])
    assert(indentationRules.increaseIndentPattern.test(sample))
  for (const sample of ['// {', 'res.end();', 'const list = [];'])
    assert(!indentationRules.increaseIndentPattern.test(sample))
  for (const sample of ['  }', '  ]', ');'])
    assert(indentationRules.decreaseIndentPattern.test(sample))
  const storage = memory()
  const store = createStore(
    () => storage,
    () => assert.fail(),
  )
  store.save('progress', { reviewed: [key(l)], last: l.id })
  assert(!completed(store.progress(), l))
})
