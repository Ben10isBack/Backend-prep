// Exercise the React controls in Node. Substitute only the Monaco rendering surface.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import React, { act } from 'react'
import Renderer from 'react-test-renderer'
import { once } from 'node:events'
import { lessons } from '../grading/node-js/beginner/grade.ts'
import { solutions } from '../grading/node-js/beginner/scenarios.ts'
import { modules } from '../content/node-js/beginner/catalog.ts'
import { createApp } from '../apps/api/server.ts'
import { courses } from '../grading/node-js/catalog.ts'
import { solutions as advancedLabs } from '../grading/node-js/advanced/index.ts'
import { solutions as labs } from '../grading/node-js/intermediate/index.ts'
import { store, completed, visit, forLevel } from '../apps/web/progress.ts'

registerHooks({
  resolve(name, ctx, next) {
    if (name.startsWith('./') && ctx.parentURL?.endsWith('.tsx')) {
      for (const ext of ['.ts', '.tsx']) {
        const path = new URL(name + ext, ctx.parentURL)
        if (existsSync(path)) return { url: path.href, shortCircuit: true }
      }
    }
    return next(name, ctx)
  },
  load(url, ctx, next) {
    if (url.endsWith('/Editor.tsx'))
      return {
        format: 'module',
        source:
          "import React from 'react';export default function Editor(p){return React.createElement('textarea',p)}",
        shortCircuit: true,
      }
    if (url.endsWith('.tsx'))
      return {
        format: 'module',
        shortCircuit: true,
        source: ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
          compilerOptions: {
            jsx: ts.JsxEmit.ReactJSX,
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2023,
          },
        }).outputText,
      }
    return next(url, ctx)
  },
})
const { LessonPage } = await import('../apps/web/Lesson.tsx')
const { Outline, ModulePage, url, moduleUrl, home, resolveCourse } =
  await import('../apps/web/Course.tsx')
const course = { lessons, modules, live: false }
const memory = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (key) => memory.get(key) ?? null, setItem: (k, v) => memory.set(k, v) },
})
globalThis.IS_REACT_ACT_ENVIRONMENT = true
globalThis.window = { matchMedia: () => ({ matches: true }), scrollTo: () => {} }
const text = (node) => (typeof node === 'string' ? node : (node?.children || []).map(text).join(''))
const h = React.createElement
let root
let pickerFocusCount = 0
const createNodeMock = ({ type, props }) =>
  type === 'select' && props['aria-label'] === 'Sample case'
    ? { focus: () => pickerFocusCount++ }
    : null
function checkEditorExit() {
  const before = pickerFocusCount
  editor().onExit()
  assert.equal(pickerFocusCount, before + 1)
}
const render = async (view, props) =>
  act(async () => {
    const element = h(view, props)
    if (root) root.update(element)
    else root = Renderer.create(element, { createNodeMock })
  })
const find = (type, predicate) => root.root.findAllByType(type).find(predicate)
const button = (name) =>
  find('button', (n) => text(n).trim() === name || n.props['aria-label'] === name)
const editor = () => root.root.findByType('textarea').props
let pending
async function click(name) {
  const target = button(name)
  assert(target, name)
  assert(!target.props.disabled)
  await act(async () => {
    await target.props.onClick()
    await pending
  })
}
test('navigation, hints, scratchpads and independent drafts across all lessons', async () => {
  const server = createApp().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const original = globalThis.fetch
  globalThis.fetch = (path, opts) => {
    const result = original('http://127.0.0.1:' + server.address().port + path, opts)
    pending = result.then((r) => r.clone().json())
    return result
  }
  let prefs = store.progress()
  const update = (delta) => {
    prefs = { ...prefs, ...delta }
    store.save('progress', prefs)
  }
  const open = (i) => render(LessonPage, { course, index: i, prefs, update, key: lessons[i].id })
  try {
    await render(Outline, { course, prefs })
    for (const m of modules) assert(find('a', (n) => n.props.href === moduleUrl(m)))
    for (const m of modules) {
      await render(ModulePage, { module: m, course, prefs })
      for (const l of lessons.filter((l) => l.moduleId === m.id))
        assert(find('a', (n) => n.props.href === url(l)))
    }
    for (const [i, l] of lessons.entries()) {
      await open(i)
      const adjacent = (label) => find('a', (n) => n.props['aria-label'] === label)?.props.href
      assert.equal(adjacent('Previous lesson'), i ? url(lessons[i - 1]) : undefined)
      assert.equal(
        adjacent('Next lesson'),
        i < lessons.length - 1 ? url(lessons[i + 1]) : undefined,
      )
      assert.equal(button('Show hint 1').props['aria-expanded'], false)
      await click('Show hint 1')
      assert.equal(button('Show hint 2').props['aria-expanded'], true)
      assert(text(root.root).includes(l.hints[0]))
      await click('Show hint 2')
      assert(text(root.root).includes(l.hints[1]))
      await click('Hide hints')
      await click('Code')
      checkEditorExit()
      const name = Object.keys(l.files)[0]
      const saved = l.files[name] + '\n// draft ' + l.id
      await act(async () => editor().onChange(saved))
      if (i === 3) {
        await click('tickets.js')
        await act(async () => editor().onChange(l.files['tickets.js'] + '\n// local'))
        await click('handler.js')
        assert.equal(editor().value, saved)
        assert(store.readDraft(l)['tickets.js'].endsWith('// local'))
      }
      await click('Run in scratchpad')
      const report = await pending
      assert.equal(report.mode, 'run', l.id + ' ' + JSON.stringify(report))
      assert.equal(report.passed, false)
      assert(text(root.root).includes('Experiment output'))
      assert(!text(root.root).includes('Sample failed'))
      assert.equal(report.results.length, 1)
      assert(!JSON.parse(report.results[0].actual)[0]?.error, l.id + ' ' + report.results[0].actual)
      assert(button('Submit').props.disabled)
      checkEditorExit()
      await act(async () => editor().onChange('// experiment'))
      assert.equal(button('Scratchpad').props['aria-pressed'], true)
      await click('Return to exercise')
      assert.equal(button('Exercise').props['aria-pressed'], true)
      assert.equal(button('Code').props['aria-pressed'], true)
      assert(!button('Submit').props.disabled)
      assert.equal(editor().value, saved)
      assert.equal(store.readDraft(l)[name], saved)
      assert(!completed(store.progress(), l))
      await click('Reset code')
      await click('Cancel')
      assert.equal(editor().value, saved)
    }
    for (const l of lessons)
      assert(Object.values(store.readDraft(l))[0].endsWith('// draft ' + l.id))
    await open(0)
    await click('Reset code')
    await click('Reset files')
    assert.deepEqual(store.readDraft(lessons[0]), lessons[0].files)
    await click('Submit')
    assert.equal((await pending).passed, false)
    assert(text(root.root).includes('Expected HTTP 200'))
    await act(async () => editor().onChange(solutions[0].alternative['handler.js']))
    await click('Format code')
    assert.match(editor().value, /writeHead\(200, /)
    const saved = editor().value
    await click('Run')
    assert(text(root.root).includes('Choose Submit'))
    assert(!completed(store.progress(), lessons[0]))
    await click('Submit')
    assert(completed(store.progress(), lessons[0]))
    assert(text(root.root).includes('Lesson complete'))
    await open(1)
    await open(0)
    assert.equal(editor().value, saved)
    await click('Reset code')
    await click('Reset files')
    assert(completed(store.progress(), lessons[0]))
    await act(async () => editor().onChange('export default function broken('))
    await click('Format code')
    assert(text(root.root).includes('Formatting failed'))
    assert.equal(editor().value, 'export default function broken(')
    await click('Run')
    assert(text(root.root).includes('Syntax error'))
    assert.equal(editor().value, 'export default function broken(')
    const apiFetch = globalThis.fetch
    let signal, reply
    globalThis.fetch = (_, opts) => {
      signal = opts.signal
      return new Promise((resolve) => {
        reply = resolve
      })
    }
    await act(async () => {
      void button('Run').props.onClick()
    })
    assert.equal(button('Results').props['aria-pressed'], true)
    checkEditorExit()
    await click('Cancel run')
    assert(signal.aborted)
    assert.equal(button('Code').props['aria-pressed'], true)
    await act(async () => {
      reply(
        Response.json({ message: 'Stale report', mode: 'run', passed: false, results: [], ms: 1 }),
      )
    })
    assert(!text(root.root).includes('Stale report'))
    globalThis.fetch = apiFetch
    update({ last: lessons[13].id })
    await render(Outline, { course, prefs: store.progress() })
    assert.equal(find('a', (a) => text(a).includes('Resume learning')).props.href, url(lessons[13]))
  } finally {
    globalThis.fetch = original
    await act(async () => root.unmount())
    server.close()
    server.closeAllConnections()
  }
})
for (const [index, controls] of [
  [1, labs],
  [2, advancedLabs],
])
  test(
    'level links, legacy progress, separate resumes and ' +
      courses(false)[index].level.title +
      ' workspaces',
    async () => {
      root = null
      const tracks = courses(false)
      const basic = tracks[0],
        target = tracks[index],
        other = tracks[index === 1 ? 2 : 1]
      const basicId = basic.level.id,
        level = target.level.id
      const first = target.lessons[0]
      const legacy = { last: lessons[3].id, size: 17, passed: ['01.1@1'] }
      store.save('progress', legacy)
      let saved = store.progress()
      assert.deepEqual(saved, legacy)
      assert.equal(resolveCourse(tracks, '#/', saved.level), basic)
      for (const track of tracks) {
        assert.equal(resolveCourse(tracks, home(track)), track)
        for (const l of track.lessons) assert.equal(resolveCourse(tracks, url(l)), track)
        for (const m of track.modules) assert.equal(resolveCourse(tracks, moduleUrl(m)), track)
      }
      const persist = (p) => {
        store.save('progress', p)
        saved = store.progress()
      }
      persist(visit(saved, other.level.id, other.lessons.at(-1)))
      persist(visit(saved, level, target.lessons[7]))
      assert.equal(resolveCourse(tracks, '#/', saved.level), target)
      const outline = async (track) =>
        render(Outline, { course: track, courses: tracks, prefs: forLevel(saved, track.level.id) })
      const resume = () => find('a', (n) => text(n).includes('Resume learning')).props.href
      await outline(target)
      assert.equal(resume(), url(target.lessons[7]))
      assert.equal(find('a', (n) => n.props['aria-current'] === 'page').props.href, home(target))
      persist(visit(saved, basicId))
      await outline(basic)
      assert.equal(resume(), url(lessons[3]))
      const server = createApp().listen(0, '127.0.0.1')
      await once(server, 'listening')
      const original = globalThis.fetch
      globalThis.fetch = (path, opts) => {
        const result = original('http://127.0.0.1:' + server.address().port + path, opts)
        pending = result.then((r) => r.clone().json())
        return result
      }
      try {
        for (const module of target.modules) {
          await render(ModulePage, { module, course: target, prefs: forLevel(saved, level) })
          for (const item of target.lessons.filter((l) => l.moduleId === module.id))
            assert(find('a', (a) => a.props.href === url(item)))
        }
        const open = async (index) => {
          const item = target.lessons[index]
          persist(visit(saved, level, item))
          await render(LessonPage, {
            key: item.id,
            course: target,
            index,
            prefs: forLevel(saved, level),
            update: (delta) => persist({ ...saved, ...delta }),
          })
        }
        for (const [i, item] of target.lessons.entries()) {
          await open(i)
          assert(text(root.root).includes(item.task))
          await click('Show hint 1')
          await click('Show hint 2')
          assert(text(root.root).includes(item.hints[1]))
          await click('Code')
          for (const [name, code] of Object.entries(item.files)) {
            if (Object.keys(item.files).length > 1) await click(name)
            await act(async () => editor().onChange(code + '\n// ' + item.id))
          }
          await click('Run in scratchpad')
          assert.equal((await pending).mode, 'run')
          assert(button('Submit').props.disabled)
          await click('Return to exercise')
          assert(Object.values(store.readDraft(item)).every((s) => s.endsWith('// ' + item.id)))
        }
        await open(0)
        await click('Code')
        for (const [name, code] of Object.entries(controls[0].alternative)) {
          if (Object.keys(first.files).length > 1) await click(name)
          await act(async () => editor().onChange(code))
        }
        await click('Submit')
        assert(completed(saved, first))
        assert.deepEqual(forLevel(saved, basicId).last, legacy.last)
        assert.deepEqual(saved.passed, [...legacy.passed, first.id + '@1'])
        assert.equal(saved.size, 17)
        await outline(target)
        assert(text(find('a', (n) => n.props.href === home(basic))).includes('1/25'))
        assert(
          text(find('a', (n) => n.props.href === home(target))).includes(
            '1/' + target.lessons.length,
          ),
        )
        assert.equal(resume(), url(target.lessons[1]))
        await outline(other)
        assert.equal(resume(), url(other.lessons.at(-1)))
        assert(
          text(find('a', (n) => n.props.href === home(other))).includes(
            '0/' + other.lessons.length,
          ),
        )
      } finally {
        globalThis.fetch = original
        await act(async () => root.unmount())
        server.close()
        server.closeAllConnections()
      }
    },
  )
