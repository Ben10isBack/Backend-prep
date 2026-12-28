import assert from 'node:assert/strict'
import { combine } from '../apps/web/learnerStorage.ts'
import test from 'node:test'
import { activityStats, daysAgo } from '../apps/web/activity.ts'
test('merging same-day attempts keeps both devices without counting shared attempts twice', () => {
  const day = 'bytetrail.node.1.dashboard.2026-10-30'
  const rows = [3, 2, 1].map((at) => ({ at, id: 'node.1.01', passed: true }))
  const a = { [day]: JSON.stringify([rows[0], rows[2]]) }
  const b = { [day]: JSON.stringify([rows[1], rows[2]]) }
  for (const result of [combine(a, b), combine(b, a)]) {
    assert.deepEqual(JSON.parse(result.records[day]), rows)
    assert.equal(result.conflicts, 0)
  }
})
test('streaks use local calendar dates, including leap day, and allow today to still be open', () => {
  const today = new Date(2024, 2, 1, 9)
  const run = (days: number[]) =>
    activityStats(
      days.map((n) => ({
        at: new Date(daysAgo(today, n) + 'T23:59:00').getTime(),
        id: 'lesson',
        passed: false,
      })),
      today,
    )
  assert.equal(daysAgo(today, 1), '2024-02-29')
  assert.equal(run([]).current, 0)
  assert.equal(run([1, 1, 2, 5, 6, 7]).current, 2)
  assert.equal(run([1, 1, 2, 5, 6, 7]).longest, 3)
  assert.equal(run([0, 0, 1, 2]).current, 3)
  assert.equal(run([2, 3]).current, 0)
  assert.equal(run([0, 0]).counts.get('2024-03-01'), 2)
})
