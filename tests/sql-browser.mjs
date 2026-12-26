import { exams } from '../content/sql/exams.ts'
import { chromium } from 'playwright'
import { createApp } from '../apps/api/server.ts'
import { catalog } from '../grading/sql/catalog.ts'
import { once } from 'node:events'
import assert from 'node:assert/strict'
let app = createApp().listen(0, '127.0.0.1')
await once(app, 'listening')
let base = 'http://127.0.0.1:' + app.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(6000)
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const edit = async (sql) => {
    await p.locator('.monaco-editor').first().click()
    await p.keyboard.press('Control+a')
    await p.evaluate((text) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/plain', text)
      document.activeElement.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
      )
    }, sql)
  }
  await p.goto(base)
  await p.locator('a[href="#/sql"]').first().click()
  await p.locator('.sqHero').waitFor()
  await p.locator('a.primary[href="#/sql/B01.1"]').waitFor()
  await click('Interview review')
  assert.equal(await p.locator('.sqModule a').count(), 10)
  await click('Beginner')
  let loaded = 0
  for (const id of ['', ...catalog.map((l) => l.id)]) {
    const activity = catalog.find((l) => l.id === id)
    if (activity && !activity.reading && ++loaded % 40 === 0) {
      app.close()
      app = createApp().listen(0, '127.0.0.1')
      await once(app, 'listening')
      base = 'http://127.0.0.1:' + app.address().port + '/'
    }
    if (id) {
      await p.goto(base + '#/sql/' + id)
      await p
        .locator('.sq h1')
        .filter({ hasText: catalog.find((l) => l.id === id).title })
        .waitFor()
      if (!activity.reading)
        await p
          .locator('.monaco-editor')
          .first()
          .waitFor()
          .catch(async (e) => {
            console.log(id, await p.locator('.sqResults').innerText())
            throw e
          })
    }
    for (const width of [320, 390, 480, 690, 768, 1024, 1366]) {
      await p.setViewportSize({ width, height: 845 })
      const excess = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      if (excess > 0) errors.push([id, width, excess])
      if (
        process.env.SQL_SCREEN &&
        [390, 1366].includes(width) &&
        ['', 'S06.3', 'B01.1', 'B02.1', 'A03.3'].includes(id)
      )
        await p.screenshot({ path: '../sq' + id + width + '.png' })
    }
    if (id === 'B01.1') {
      await click('Next step →')
      await click('30 rupees')
      await p.getByText(/Try again/).waitFor()
      await click('30 minutes')
      await p.reload()
      await p.getByText(/✓ Completed/).waitFor()
    }
    if (id === 'S06.3') {
      await p.locator('.sqLabDemo summary').click()
      await click('FULL')
      await click('Next pair →')
      assert.equal(await p.locator('.sqLabDemo table').last().locator('tbody tr').count(), 5)
      await click('CROSS')
      assert.equal(await p.locator('.sqLabDemo table').last().locator('tbody tr').count(), 12)
    }
    if (id === 'S05.1') {
      await p.locator('.sqLabDemo summary').click()
      await click('Add North · 4')
      await click('HAVING')
      assert.equal(await p.locator('.sqBucket').count(), 3)
    }
    if (id === 'A04.1') {
      await p.locator('.sqLabDemo summary').click()
      await p.getByLabel('Search key').press('ArrowRight')
      await p.getByText(/no matching key/).waitFor()
    }
    if (['S01.1', 'S01.2', 'S01.3', 'S06.3'].includes(id)) {
      await click('Show rows')
      await click('Next step →')
      await click('Tables')
      await p.locator('.sqReader table').first().waitFor()
      await click('Lesson')
      await edit('SELECT 1')
      await click('▷ Run')
      await p.getByText(/0\/1 ·/).waitFor()
      await edit(catalog.find((l) => l.id === id).solution)
      await click('Submit')
      await p.getByText(/4\/4 ·/).waitFor()
      await p.reload()
      await p.getByText(/✓ independent/).waitFor()
    }
  }
  for (const q of exams.S15.quiz) await click(q.choices[q.correct])
  await click('No')
  await edit(catalog.at(-1).solution)
  await click('Submit')
  await p.getByText(/4\/4 ·/).waitFor()
  await p.goto(base + '#/sql/S01.2')
  await p.locator('.monaco-editor').first().waitFor()
  await p.setViewportSize({ width: 390, height: 844 })
  await click('Tables')
  await click('Editor')
  await click('Full screen')
  await click('Exit full screen')
  await click('Results')
  await click('Lesson')
  await p.goto(base + '#/sql/S02.1')
  await p.locator('.monaco-editor').first().waitFor()
  await click('Hint 1')
  await edit(catalog.find((l) => l.id === 'S02.1').solution)
  await click('Submit')
  await p.getByText(/✓ guided/).waitFor()
  await click('Start fresh without hints')
  await click('Confirm')
  await edit(catalog.find((l) => l.id === 'S02.1').solution)
  await click('Submit')
  await p.getByText(/✓ independent/).waitFor()
  await p.goto(base + '#/sql')
  await p.getByText('1 / 30 module checks').waitFor()
  await click('Settings')
  await p.getByText('Progress backup', { exact: true }).click()
  const dl = p.waitForEvent('download')
  await click('Export progress')
  const path = await (await dl).path()
  await p.getByLabel('Import backup').setInputFiles(path)
  await p.evaluate(() => localStorage.removeItem('bytetrail.sql.1.S15.check'))
  await Promise.all([p.waitForEvent('load'), click('Restore and reload')])
  await p.getByText('1 / 30 module checks').waitFor()
  await p.evaluate(() => {
    localStorage.setItem(
      'bytetrail.sql.1.B01.check',
      JSON.stringify({ pass: 'independent', quiz: true }),
    )
  })
  await p.goto(base + '#/sql/B01.check')
  await p.getByText('Answer both review questions correctly.').waitFor()
  assert.equal(await p.getByText('✓ Completed').count(), 0)
  const progress = catalog.map(({ id, check, unit }) => ({
    id,
    answers: check ? exams[unit.id].quiz.map((q) => q.correct) : null,
  }))
  await p.evaluate((entries) => {
    for (const { id, answers } of entries) {
      const key = 'bytetrail.sql.1.' + id
      localStorage.setItem(key, JSON.stringify({ pass: 'independent', quiz: id !== 'B01.check' }))
      if (answers) localStorage.setItem(key + '.exam', JSON.stringify(answers))
    }
  }, progress)
  await p.reload()
  await p.getByText('Answer the main question correctly.').waitFor()
  assert.equal(await p.getByText('✓ Completed').count(), 0)
  await p.evaluate(() => {
    localStorage.setItem(
      'bytetrail.sql.1.B01.check',
      JSON.stringify({ pass: 'independent', quiz: true }),
    )
  })
  await p.goto(base + '#/sql')
  await p.getByRole('link', { name: /Course complete/ }).waitFor()
  assert.equal(await p.getByRole('link', { name: /Resume ·/ }).count(), 0)
  assert.deepEqual(errors, [])
  console.log(catalog.length, 'workspaces passed at seven widths')
} finally {
  await browser.close()
  app.close()
}
