import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import {
  cacheStep,
  initialCache,
  loopFrames,
  pipeline,
  joinRows,
  machines,
} from '../apps/web/visualModels.ts'
test('timeline distinguishes blocked work from a promise continuation', () => {
  for (const delay of [10, 40, 100]) {
    const sync = loopFrames(true, delay),
      asyncFrames = loopFrames(false, delay)
    assert.equal(sync.at(-1)?.sent, 'A → B')
    assert.equal(asyncFrames.at(-1)?.sent, 'B → A')
    assert.equal(asyncFrames.find((f) => f.sent === 'B')?.ms, 5)
    assert.equal(sync.find((f) => f.sent === 'A')?.ms, delay)
    assert.equal(sync.find((f) => f.ms === 5)?.ready, 'B waiting')
    assert.equal(asyncFrames.find((f) => f.micro)?.micro, 'Resume A')
    for (const frames of [sync, asyncFrames])
      assert(frames.every((f, i) => !i || f.ms >= frames[i - 1].ms))
  }
})
test('middleware short circuits and parser errors skip the create handler', () => {
  for (const [name, status] of [
    ['Wrong type', 415],
    ['Valid JSON', 201],
    ['Too large', 413],
    ['Broken JSON', 400],
  ] as const) {
    const { path } = pipeline(name, 1024, false)
    assert.equal(path.at(-1)?.action, 'HTTP ' + status)
    assert.equal(
      path.some((p) => p.index === 2),
      status === 201,
    )
  }
  assert.equal(pipeline('Too large', 2048, false).path.at(-1)?.action, 'HTTP 201')
  assert.equal(pipeline('Valid JSON', 1024, true).path.at(-1)?.action, 'Waiting')
  assert.equal(pipeline('Wrong type', 1024, true).path.length, 1)
})
test('all 81 table combinations agree with SQLite', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec(
      'CREATE TABLE equipment(id INTEGER PRIMARY KEY,name TEXT); CREATE TABLE tickets(id INTEGER PRIMARY KEY,equipment_id INTEGER REFERENCES equipment(id))',
    )
    machines.forEach((m, i) => db.prepare('INSERT INTO equipment VALUES(?,?)').run(i + 1, m))
    for (const a of [1, 2, 3])
      for (const b of [1, 2, 3])
        for (const c of [1, 2, 3]) {
          const keys = [a, b, c]
          db.exec('DELETE FROM tickets')
          keys.forEach((k, i) => db.prepare('INSERT INTO tickets VALUES(?,?)').run(i + 1, k))
          for (const mode of ['Left join', 'Inner join', 'ON 1=1'] as const) {
            const sql =
              'SELECT e.id AS machine,e.name,t.id AS ticket FROM equipment e ' +
              (mode === 'Left join' ? 'LEFT JOIN' : 'JOIN') +
              ' tickets t ON ' +
              (mode === 'ON 1=1' ? '1=1' : 'e.id=t.equipment_id') +
              ' ORDER BY e.id,t.id'
            assert.deepEqual(
              joinRows(keys, mode),
              db
                .prepare(sql)
                .all()
                .map((r) => ({ ...r })),
            )
          }
        }
  } finally {
    db.close()
  }
})
test('zero survives cache hits, expiry is exclusive and invalidation is per key', () => {
  let s = cacheStep(initialCache, 'Belt', 10, 'Read')
  s = cacheStep(s, 'Bolt', 20, 'Read')
  s = cacheStep(s, 'Belt', 10, 'Update stock')
  s = cacheStep(s, 'Belt', 10, 9)
  s = cacheStep(s, 'Belt', 30, 'Read')
  assert.equal(s.entries.Belt?.value, 0)
  assert.equal(s.entries.Belt?.until, 10)
  assert.match(s.log[0], /stale/)
  s = cacheStep(s, 'Belt', 10, 1)
  s = cacheStep(s, 'Belt', 10, 'Read')
  assert.equal(s.entries.Belt?.value, 1)
  assert.equal(s.hits, 1)
  assert.equal(s.reads, 3)
  s = cacheStep(s, 'Belt', 10, 'Invalidate')
  assert.equal(s.entries.Belt, undefined)
  assert.equal(s.entries.Bolt?.value, 8)
  assert.equal(initialCache.stock.Belt, 0)
})
