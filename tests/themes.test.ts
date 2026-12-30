import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { families, themeIds, preferences, look, petPath, milestone } from '../apps/web/themes.ts'
import { resolve, dirname } from 'node:path'

test('the next evolution counts the current backend level, in order', () => {
  const start = { done: 0, total: 25 }
  const beginner = { done: 25, total: 25 }
  const intermediate = { done: 36, total: 36 }
  assert.deepEqual(milestone(start, intermediate), { stage: 0, label: 'Beginner', ...start })
  assert.equal(milestone({ ...start, done: 24 }, intermediate).stage, 0)
  assert.deepEqual(milestone(beginner, { done: 3, total: 36 }), {
    stage: 1,
    label: 'Intermediate',
    done: 3,
    total: 36,
  })
  assert.equal(milestone(beginner, intermediate).stage, 2)
  assert.equal(milestone({ done: 0, total: 0 }, intermediate).stage, 0)
})

test('all form modules reference the same on-disk rendering engine', () => {
  const engines = new Set<string>()
  for (const name of Object.values(families).flat()) {
    const file = 'public' + petPath(name) + name.toLowerCase() + '.js'
    const src = readFileSync(file, 'utf8')
    const engine = src.match(/from\s*["']([^"']*engine-[\w-]+\.js)["']/)?.[1]
    assert.ok(engine, name)
    const path = resolve(dirname(file), engine)
    assert.ok(existsSync(path))
    engines.add(path)
  }
  assert.equal(engines.size, 1)
})

test('automatic evolution follows course progress and keeps Pikachu at every stage', () => {
  for (const theme of themeIds) {
    const expected = theme === 'electric' ? ['Pikachu', 'Pikachu', 'Pikachu'] : families[theme]
    assert.deepEqual(
      [0, 1, 2].map((stage) => look(theme, 'auto', stage).name),
      expected,
    )
    for (const name of families[theme]) {
      assert.equal(look(theme, name, 2).name, name)
      const base = 'public' + petPath(name)
      assert.ok(existsSync(base + name + '.png'), name)
      assert.ok(existsSync(base + name.toLowerCase() + '.js'), name)
    }
  }
})

test('Eevee changes the scene and palette with both automatic and manual forms', () => {
  assert.deepEqual(
    [0, 1, 2].map((stage) => look('eevee', undefined, stage).palette),
    ['eevee', 'espeon', 'umbreon'],
  )
  assert.equal(look('eevee', 'Espeon', 2).palette, 'espeon')
  assert.equal(look('water', 'Espeon', 1).name, 'Wartortle')
})

test('settings migrate the Grass form and ignore invalid family choices', () => {
  const old = { enabled: false, size: 0, paused: false, form: 'Ivysaur' }
  assert.deepEqual(preferences(old, true), {
    theme: 'grass',
    enabled: false,
    size: 0,
    paused: false,
    choices: { grass: 'Ivysaur' },
  })
  const saved = preferences(
    { theme: 'water', choices: { fire: 'Charizard', ghost: 'Eevee', water: 'auto' } },
    true,
  )
  assert.deepEqual(saved.choices, { fire: 'Charizard' })
  assert.equal(saved.theme, 'water')
  assert.equal(saved.paused, true)
  assert.equal(preferences({ theme: 'unknown' }, false).theme, 'grass')
})
