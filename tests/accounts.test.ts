import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  combine,
  learnerStorage,
  empty,
  strategy,
  validateCopy,
} from '../apps/web/learnerStorage.ts'
import { exportProgress, restoreProgress } from '../apps/web/backup.ts'

const progress = 'bytetrail.node.1.progress'
const note = 'bytetrail.practice.1.001@1.note'
const sql = 'bytetrail.sql.1.B01.check'
function storage() {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v)
    },
    removeItem: (k: string) => map.delete(k),
    clear: () => map.clear(),
  } as Storage
}
test('guest, account and backup records stay separate', () => {
  const db = storage()
  db.setItem(note, '"guest"')
  db.setItem('auth', 'secret')
  const alice = learnerStorage(db, 'alice', () => {})
  const bob = learnerStorage(db, 'bob', () => {})
  alice.view.setItem(sql, '{"quiz":true}')
  assert.equal(bob.view.getItem(sql), null)
  assert.equal(alice.view.getItem(note), null)
  assert.equal(alice.read().dirty, true)
  assert.deepEqual(JSON.parse(exportProgress(db)).records, { [note]: '"guest"' })
  const copy = exportProgress(alice.view)
  assert.deepEqual(JSON.parse(copy).records, { [sql]: '{"quiz":true}' })
  restoreProgress(bob.view, copy)
  assert.equal(bob.view.getItem(sql), alice.view.getItem(sql))
})
test('merge retains distinct records and both sets of backend completions', () => {
  const a = { [progress]: JSON.stringify({ passed: ['one'], size: 15 }), [note]: '"mine"' }
  const b = {
    [progress]: JSON.stringify({ passed: ['two', 'one'], size: 18 }),
    [note]: '"other"',
    [sql]: '{}',
  }
  const { records, added, conflicts } = combine(a, b)
  assert.equal(added, 1)
  assert.equal(conflicts, 1)
  assert.equal(records[note], a[note])
  assert.equal(combine(b, a).records[note], b[note])
  assert.deepEqual(JSON.parse(records[progress]).passed, ['one', 'two'])
  assert.equal(records[sql], '{}')
})
test('pending changes survive offline reloads and remote conflicts need a decision', () => {
  const db = storage()
  const a = learnerStorage(db, 'alice', () => {})
  const remote = { revision: 2, records: { [note]: '"hello"' } }
  assert.equal(strategy(empty(), remote), 'pull')
  a.write({ ...remote, dirty: false })
  assert.equal(strategy(a.read(), remote), 'current')
  a.view.setItem(note, '"offline"')
  const after = learnerStorage(db, 'alice', () => {}).read()
  assert.equal(strategy(after, remote), 'push')
  assert.equal(strategy(after, { ...remote, revision: 3 }), 'conflict')
  assert.equal(strategy(after, empty()), 'stale')
  assert.equal(after.records[note], '"offline"')
})
test('malformed remote records are rejected before restoring', () => {
  assert.throws(() => validateCopy({ revision: 1, records: { auth: '{}' } }))
  assert.throws(() => validateCopy({ revision: 1, records: { [progress]: '{}' } }))
  assert.throws(() => validateCopy({ revision: 0, records: { [sql]: '{}' } }))
})

test('profile pictures stay with the right learner and out of backups', () => {
  const db = storage()
  const first = learnerStorage(db, 'one', () => {})
  const second = learnerStorage(db, 'two', () => {})
  const key = 'bytetrail.node.1.profile-picture'
  const image = JSON.stringify('data:image/webp;base64,UklGRg==')
  db.setItem(key, image)
  assert.deepEqual(JSON.parse(exportProgress(db)).records, {})
  first.view.setItem(key, image)
  assert.equal(second.view.getItem(key), null)
  assert.equal(first.read().dirty, true)
  assert.equal(validateCopy({revision: 1, records: first.read().records}).records[key], image)
  first.view.setItem(progress, JSON.stringify({passed: []}))
  assert.equal(JSON.parse(exportProgress(first.view)).records[key], undefined)
  assert.throws(() => validateCopy({revision: 1, records: {[key]: JSON.stringify('https://example.org/photo')}}))
  first.view.setItem(key, 'null')
  assert.equal(validateCopy({revision: 2, records: first.read().records}).records[key], 'null')
  assert.equal(db.getItem(key), image)
})
