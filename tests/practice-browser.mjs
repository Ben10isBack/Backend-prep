import { groupsSuite } from '../grading/practice/groups.ts'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createApp } from '../apps/api/server.ts'
import { once } from 'node:events'
const server = createApp().listen(0, '127.0.0.1')
await once(server, 'listening')
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const base = 'http://127.0.0.1:' + server.address().port
  await page.goto(base)
  await page.locator('a[href="#/practice"]').click()
  const rows = page.locator('button.prRow')
  await rows.first().waitFor()
  for (const width of [1280, 940, 768, 681, 480, 390, 320]) {
    await page.setViewportSize({ width, height: 850 })
    if (process.env.PRACTICE_SCREEN && [1280, 390].includes(width))
      await page.screenshot({ path: '../pr' + width + '.png' })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'overflow ' + width,
    )
  }
  const button = (name) => page.getByRole('button', { name, exact: true })
  const select = (name, value) => page.getByLabel(name, { exact: true }).selectOption(value)
  assert.equal(await rows.count(), 10)
  await button('Next page').click()
  assert.match(await rows.first().innerText(), /011/)
  await select('Difficulty', 'Hard')
  await select('Add topic', 'Data integrity')
  assert.equal(await rows.count(), 2)
  await select('Add topic', 'Queues & jobs')
  assert.equal(await rows.count(), 3)
  await select('Format', 'Build API')
  assert.equal(await rows.count(), 1)
  await button('Random unsolved').click()
  assert.match(await page.locator('.ws h1').innerText(), /034/)
  await page.locator('.wsTop a').click()
  await select('Status', 'Solved')
  assert.equal(await rows.count(), 0)
  assert.ok(await button('Random unsolved').isDisabled())
  await button('Reset').click()
  await select('Sort by', 'Difficulty')
  assert.equal(await page.locator('button.prRow .Easy').count(), 10)
  await page.getByLabel('Hide tags').check()
  assert.equal(await rows.locator('.prName small').count(), 0)
  await page.getByLabel('Search problems').fill('#034')
  await rows.first().click()
  await page.locator('.wsLearn[href^="#/module/"]').click()
  await page.waitForURL('**/#/module/I02')
  await page.locator('a[href="#/practice"]').click()
  await rows.first().waitFor()
  await page.reload()
  await rows.first().waitFor()
  assert.equal(await page.getByLabel('Search problems').inputValue(), '#034')
  await button('Reset').click()
  await page.evaluate(() =>
    localStorage.setItem(
      'bytetrail.practice.1.001@1',
      JSON.stringify({ solved: true, submissions: 1 }),
    ),
  )
  await page.reload()
  await rows.first().waitFor()
  await select('Status', 'Solved')
  assert.equal(await rows.count(), 1)
  assert.match(await page.locator('.prHero').innerText(), /1 \/ 50/)
  const go = async (id) => {
    await page.goto(base + '/#/practice/' + id)
    await page.locator('.ws h1').filter({ hasText: id }).waitFor()
    await page.locator('.monaco-editor').first().waitFor()
  }
  await button('Settings').click()
  await page.getByText('Progress backup', { exact: true }).click()
  const download = page.waitForEvent('download')
  await button('Export progress').click()
  await page.getByLabel('Import backup').setInputFiles(await (await download).path())
  await page.evaluate(() => localStorage.removeItem('bytetrail.practice.1.001@1'))
  await Promise.all([page.waitForEvent('load'), button('Restore and reload').click()])
  await rows.first().waitFor()
  assert.match(await rows.first().innerText(), /001/)
  await go('001')
  assert.ok(await button('Submit').isEnabled())
  assert.ok(await button('Run').isEnabled())
  await select('Sample', '1')
  assert.match(await page.locator('.wsOutput').innerText(), /Invalid party/)
  for (const width of [320, 390, 768, 850, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    if (process.env.PRACTICE_SCREEN && [1280, 390].includes(width))
      await page.screenshot({ path: '../ws' + width + '.png', fullPage: true })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'workspace overflow ' + width,
    )
  }
  const divider = page.getByRole('separator', { name: 'Problem pane width' })
  const old = await divider.getAttribute('aria-valuenow')
  await divider.press('ArrowRight')
  assert.notEqual(await divider.getAttribute('aria-valuenow'), old)
  await button('Full screen').click()
  await button('Exit full screen').waitFor()
  await page.keyboard.press('Escape')
  await button('Full screen').waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  for (const name of ['Editor', 'Results', 'Problem'])
    await page.locator('.wsJump').getByText(name, { exact: true }).click()
  assert.equal(await page.getByLabel('Sample', { exact: true }).inputValue(), '1')
  await page.setViewportSize({ width: 1280, height: 850 })
  await page.locator('.wsPrompt summary').first().click()
  assert.equal(await page.getByLabel('Sample', { exact: true }).inputValue(), '0')
  await go('008')
  assert.ok(await button('Submit').isEnabled())
  assert.ok(await button('Run').isEnabled())
  async function edit(code) {
    await page.locator('.monaco-editor').first().click()
    await page.keyboard.press('Control+a')
    await page.evaluate((text) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/plain', text)
      document.activeElement.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
      )
    }, code)
    await page.getByText('Saved locally', { exact: true }).waitFor()
  }
  await edit('firstDraft')
  await button('articles.js').click()
  await edit('secondDraft')
  await page.reload()
  await page.getByText('Draft restored').waitFor()
  const code = page.locator('.view-lines')
  await code.filter({ hasText: 'firstDraft' }).first().waitFor()
  await button('articles.js').click()
  await code.filter({ hasText: 'secondDraft' }).first().waitFor()
  await button('Reset code').click()
  await button('Cancel').click()
  await code.filter({ hasText: 'secondDraft' }).first().waitFor()
  await button('Reset code').click()
  await button('Reset all files').click()
  await page.reload()
  await code.filter({ hasText: 'register' }).first().waitFor()
  await button('articles.js').click()
  await code.filter({ hasText: 'http' }).first().waitFor()
  await go('002')
  assert.ok(await button('solution.js').isVisible())
  await page.evaluate(() => localStorage.removeItem('bytetrail.practice.1.001@1'))
  await page.locator('.wsTop a').click()
  assert.equal(await page.getByLabel('Runnable only').count(), 0)
  await button('Reset').click()
  await rows.filter({ hasText: '001' }).click()
  await button('Run').click()
  await page.getByText(/Sample failed/).waitFor()
  await edit(groupsSuite.reference['handler.js'])
  await button('Run').click()
  await page
    .getByText(/Sample passed/)
    .waitFor()
    .catch(async (e) => {
      console.log(await page.locator('.wsOutput').innerText())
      throw e
    })
  await page.locator('.wsTop a').click()
  await select('Status', 'In progress')
  await rows.filter({ hasText: '001' }).click()
  await button('Submit').click()
  await page.getByText(/Submission passed/).waitFor()
  await page.locator('.wsTop a').click()
  await page.reload()
  await select('Status', 'Solved')
  await rows.filter({ hasText: '001' }).waitFor()
  await rows.filter({ hasText: '001' }).click()
  await page.getByText('Hint 1', { exact: true }).click()
  await page.getByText('Solution & interview follow-up', { exact: true }).click()
  await button('Reveal solution').click()
  await page.getByText('Interview follow-up', { exact: true }).waitFor()
  await button('Hide solution').click()
  await button('☆ Bookmark').click()
  await page.locator('summary').filter({ hasText: 'My notes' }).click()
  await page.getByRole('textbox', { name: 'My notes' }).fill('Review validation')
  await edit('replaceThis')
  await page.locator('summary').filter({ hasText: 'Submission history' }).click()
  await page.locator('summary').filter({ hasText: '9/9' }).click()
  await button('Restore submission').click()
  await button('Replace draft').click()
  await button('Interview mode').click()
  await button('Start interview').click()
  await page.getByRole('timer').waitFor()
  assert.equal(await page.getByText('Hint 1', { exact: true }).count(), 0)
  await page.reload()
  await page.getByRole('timer').waitFor()
  await page.route(
    '**/api/practice/attempt',
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900))
      await route.continue()
    },
    { times: 1 },
  )
  await button('Submit').click()
  await button('Finish interview').click()
  await page.getByText('Grading final submission').waitFor()
  await page.getByText(/1 submission/).waitFor()
  await button('Return to practice').click()
  await button('Interview mode').click()
  await button('Start interview').click()
  await page.getByRole('timer').waitFor()
  await page.evaluate(() => {
    const key = 'bytetrail.interview.001@1'
    const round = JSON.parse(sessionStorage.getItem(key))
    sessionStorage.setItem(key, JSON.stringify({ ...round, end: Date.now() + 2300 }))
  })
  await page.reload()
  await page.getByRole('timer').waitFor()
  await page.route(
    '**/api/practice/attempt',
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3200))
      await route.continue()
    },
    { times: 1 },
  )
  await button('Submit').click()
  await page.getByText('Grading final submission').waitFor()
  await page.getByText('Time expired').waitFor()
  await page.getByText(/1 submission/).waitFor()
  await button('Return to practice').click()
  await button('Interview mode').click()
  await button('Start interview').click()
  await page.getByRole('timer').waitFor()
  await page.evaluate(() => {
    const key = 'bytetrail.interview.001@1'
    const round = JSON.parse(sessionStorage.getItem(key))
    sessionStorage.setItem(
      key,
      JSON.stringify({ ...round, start: Date.now() - 600001, end: Date.now() - 1 }),
    )
  })
  await page.reload()
  await page.getByText('Time expired').waitFor()
  await button('Return to practice').click()
  await button('Interview mode').click()
  await button('Start interview').click()
  await page.getByRole('timer').waitFor()
  await page.route('**/api/practice/attempt', (route) => route.abort(), { times: 1 })
  await button('Submit').click()
  await button('Finish interview').click()
  await page.getByText(/Last submission ungraded/).waitFor()
  await page.getByText(/0 submissions/).waitFor()
  await button('Return to practice').click()
  await button('Run').click()
  await page.getByText(/Sample passed/).waitFor()
  await page.locator('summary').filter({ hasText: 'My notes' }).click()
  assert.equal(
    await page.getByRole('textbox', { name: 'My notes' }).inputValue(),
    'Review validation',
  )
  await page.locator('.wsTop a').click()
  await page.getByLabel('Bookmarks').check()
  assert.equal(await rows.count(), 1)
  await rows.first().click()
  await page.locator('.wsLearn').first().click()
  await page.getByText(/Practice these skills/).click()
  await page.locator('a[href="#/practice/001"]').click()
  await page.locator('.ws h1').waitFor()
  assert.deepEqual(errors, [])
  console.log('Practice browser checks passed')
} finally {
  await browser?.close()
  server.close()
}
