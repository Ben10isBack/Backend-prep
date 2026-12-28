import { chromium } from 'playwright'
import { createApp } from '../apps/api/server.ts'
import { catalog } from '../grading/sql/catalog.ts'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const server = createApp().listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(7000)
const dashboard = () => p.getByRole('link', { name: 'Dashboard', exact: true }).click()
const click = (name) => p.getByRole('button', { name, exact: true }).click()
try {
  await p.goto(base)
  await dashboard()
  await p.getByText('0 / 50', { exact: true }).first().waitFor()
  assert.equal(await p.getByText('0 / 50', { exact: true }).count(), 2)
  const today = p.locator('.dashDays button[aria-pressed=true]')
  await today.press('ArrowLeft')
  assert.equal(await today.evaluate((el) => el === document.activeElement), true)
  await today.press('ArrowRight')
  for (const width of [1366, 1121, 1000, 961, 820, 768, 730, 600, 480, 390, 360, 320]) {
    await p.setViewportSize({ width, height: 850 })
    if (process.env.DASH_PREVIEW && (width === 1366 || width === 390))
      await p.screenshot({ path: '../dash-' + width + '.png', fullPage: true })
    const size = await p.evaluate(() => [
      document.documentElement.scrollWidth,
      document.querySelector('nav').scrollWidth,
    ])
    if (size.some((n) => n > width)) errors.push({ width, size })
  }
  await p.getByLabel('Daily goal', { exact: true }).selectOption('2')
  const lesson = catalog.find((l) => l.reading && !l.check)
  await p.goto(base + '#/sql/' + lesson.id)
  await click('Bookmark')
  await click('Add note')
  await p.getByLabel('My notes').fill('Remember null handling')
  const answer = lesson.reading.correct
  await click(lesson.reading.options[answer === 0 ? 1 : 0])
  await dashboard()
  await p.getByText('1 / 2 attempts').waitFor()
  await p.locator('details.dashRow summary').click()
  await p.getByText('Last attempt missed').waitFor()
  await click('Notes (1)')
  await p.getByText('Remember null handling').waitFor()
  await click('Bookmarks (1)')
  await p.locator('.dashRow a').last().click()
  await click(lesson.reading.options[answer])
  await dashboard()
  await p.reload()
  await p.getByText('Goal reached today!').waitFor()
  await p.getByText('History (2)').waitFor()
  await p.getByText('0 topics to revisit').waitFor()
  await p.locator('.dashNext').first().click()
  await click('Bookmark')
  await click('Add note')
  await p.getByLabel('My notes').fill('Backend note')
  await dashboard()
  await click('Notes (2)')
  await p.getByLabel('Filter library').selectOption('Backend')
  await p.getByText('Backend note').waitFor()
  assert.equal(await p.getByText('Remember null handling').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Dashboard checks passed')
} finally {
  await browser.close()
  server.close()
}
