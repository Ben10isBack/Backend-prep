import { createApp } from '../apps/api/server.ts'
import { once } from 'node:events'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { sheet } from '../content/sql/sheet.ts'
const app = createApp().listen(0, '127.0.0.1')
await once(app, 'listening')
const base = 'http://127.0.0.1:' + app.address().port + '/#/sql'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  p.setDefaultTimeout(8000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const rows = p.locator('.sqlRows a')
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const widths = async (id) => {
    for (const width of [320, 390, 768, 1024, 1366]) {
      await p.setViewportSize({ width, height: 844 })
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
        errors.push([id, width])
      if (process.env.SQL_SCREEN && [390, 1366].includes(width) && ['sheet', 'Q42'].includes(id))
        await p.screenshot({ path: '../bank' + id + width + '.png' })
    }
  }
  await p.goto(base)
  await p.getByText('SQL Practice', { exact: true }).click()
  await rows.first().waitFor()
  assert.equal(await rows.count(), 50)
  await widths('sheet')
  await p.getByLabel('Difficulty').selectOption('Hard')
  assert.equal(await rows.count(), 10)
  await p.getByLabel('Topic', { exact: true }).selectOption('CTEs')
  await p.getByLabel('Search SQL questions').fill('podium')
  assert.equal(await rows.count(), 1)
  await rows.first().click()
  await p.locator('.monaco-editor').first().waitFor()
  await click('View sample tables')
  await p.locator('.sqReader table').first().waitFor()
  await click('Problem')
  await p.getByText('← All SQL questions').click()
  await p.reload()
  await rows.first().waitFor()
  assert.equal(await rows.count(), 1)
  await click('Reset')
  for (const q of sheet) {
    await p.goto(base + '/' + q.id)
    await p.getByRole('heading', { name: q.title, exact: true }).waitFor()
    await p.locator('.monaco-editor').first().waitFor()
    await widths(q.id)
    if (['Q01', 'Q21', 'Q42'].includes(q.id)) {
      await p.locator('.monaco-editor').first().click()
      await p.evaluate((text) => {
        const clipboardData = new DataTransfer()
        clipboardData.setData('text/plain', text)
        document.activeElement.dispatchEvent(
          new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
        )
      }, q.solution)
      await click('Submit')
      await p
        .getByText(/4\/4 ·/)
        .waitFor()
        .catch(async (err) => {
          console.log(q.id, await p.locator('.sqResults').innerText(), errors)
          throw err
        })
    }
  }
  await p.goto(base + '/practice')
  await p.getByLabel('Status', { exact: true }).selectOption('Solved')
  assert.equal(await rows.count(), 3)
  await p.getByText('Learn SQL', { exact: true }).click()
  await p.getByText('0 / 120 lessons').waitFor()
  assert.equal(await p.evaluate(() => localStorage.getItem('bytetrail.sql.1.last')), null)
  assert.deepEqual(errors, [])
  console.log('50 workspaces x 5 widths, submissions, filters and independent progress passed')
} finally {
  await browser.close()
  app.close()
}
