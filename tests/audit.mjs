import { chromium } from 'playwright'
import { once } from 'node:events'
import { createApp } from '../apps/api/server.ts'
import { courses } from '../grading/node-js/catalog.ts'
import assert from 'node:assert/strict'
const server = createApp().listen(0, '127.0.0.1')
await once(server, 'listening')
const browser = await chromium.launch({ channel: 'chrome' })
const issues = []
try {
  for (const width of [320, 390, 768, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } })
    page.on('pageerror', (err) => issues.push([width, err.message]))
    page.setDefaultTimeout(6000)
    await page.goto('http://127.0.0.1:' + server.address().port)
    await page.locator('.levels').waitFor()
    let count = 0
    for (const c of courses(false)) {
      const paths = [
        ['#/' + c.level.id, c.level.title],
        ...c.modules.map((m) => ['#/module/' + m.id, m.title]),
        ...c.modules.map((m) => ['#/module/' + m.id + '/check', m.title]),
        ...c.lessons.map((l) => ['#/lesson/' + l.id, l.title]),
      ]
      for (const [hash, title] of paths) {
        const errors = await page.evaluate(
          async ([hash, title]) => {
            location.hash = hash
            const lesson = hash.startsWith('#/lesson/')
            const mod = hash.startsWith('#/module/')
            for (let i = 0; i < 120; i++) {
              const ready = lesson
                ? document.querySelector('.reader h1')?.textContent === title
                : mod
                  ? document.querySelector('.modulePage h1')?.textContent === title
                  : document.querySelector('.levels [aria-current]')?.getAttribute('href') === hash
              if (ready && (!hash.endsWith('/check') || document.querySelector('.review[open]')))
                break
              if (i === 119) return ['unreachable']
              await new Promise((resolve) => requestAnimationFrame(resolve))
            }
            const problems = []
            if (hash.endsWith('/check')) {
              const rect = document.querySelector('.review summary').getBoundingClientRect()
              if (rect.top < 0 || rect.bottom > innerHeight) problems.push('check outside viewport')
            }
            if (lesson && innerWidth <= 760) {
              const reader = document.querySelector('.reader')
              if (reader.scrollWidth > reader.clientWidth + 2)
                problems.push('mobile lesson overflow')
              const tabs = document.querySelectorAll('.mobile button')
              tabs[1].click()
              await new Promise((resolve) => setTimeout(resolve, 0))
            }
            for (const selector of [
              'html',
              '.hero',
              '.moduleRow',
              '.lessons a',
              '.actions',
              '.toolbar',
              '.modebar',
              '.crumbs',
              '.reader',
              '.levels',
              '.review',
              '.studyTools',
              '.code',
            ]) {
              const elements = document.querySelectorAll(selector)
              const excess = Math.max(
                0,
                ...Array.from(elements, (el) =>
                  el.clientWidth ? el.scrollWidth - el.clientWidth : 0,
                ),
              )
              if (excess > 2) problems.push(selector + ' ' + excess)
            }
            return problems
          },
          [hash, title],
        )
        if (errors.length) issues.push([width, hash, errors])
        if (
          process.env.TRAIL_SHOTS &&
          ['#/node-js/beginner', '#/module/I02A', '#/lesson/A07.3', '#/lesson/01.1'].includes(
            hash,
          ) &&
          [320, 1366].includes(width)
        )
          await page.screenshot({
            path: '../audit-' + width + '-' + title.replace(/[^a-zA-Z]/g, '') + '.png',
          })
        count++
      }
    }
    console.log(
      width,
      count,
      'pages checked',
      issues.filter((i) => i[0] === width).length,
      'issues',
    )
    await page.close()
  }
  console.log(issues.slice(0, 15))
  assert.equal(issues.length, 0)
} finally {
  await browser.close()
  server.close()
}
