import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createApp } from '../apps/api/server.ts'
import { once } from 'node:events'
import { solutions } from '../grading/node-js/beginner/scenarios.ts'
const server = createApp().listen(0, '127.0.0.1')
await once(server, 'listening')
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  for (const width of [390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } })
    const error = []
    page.on('pageerror', (e) => error.push(e.message))
    page.setDefaultTimeout(12000)
    const button = (name) => page.getByRole('button', { name, exact: true })
    const tab = async (name) => {
      if (width === 390) await button(name).click()
    }
    await page.goto('http://127.0.0.1:' + server.address().port)
    await page.getByRole('link', { name: 'Module overview' }).click()
    await page.locator('.modulePage').waitFor()
    assert.equal(await page.locator('.lessons a').count(), 3)
    await page.locator('.review summary').first().click()
    await button('Route traffic now').click()
    await page.getByText('Answer · Wait for ready').waitFor()
    await page.getByText('Your first HTTP response', { exact: true }).click()
    await button('POST /health').click()
    await button('Show all').click()
    await page.locator('.trace li').filter({ hasText: 'HTTP 405' }).waitFor()
    await page.getByText('Interview corner', { exact: true }).click()
    await page.getByText('Compare your reasoning', { exact: true }).click()
    await button('Run in scratchpad').click()
    await page.getByText('Experiment output', { exact: true }).waitFor()
    assert.equal(await page.getByText('Sample failed').count(), 0)
    await button('Return to exercise').click()
    await tab('Lesson')
    await button('Show hint 1').click()
    await tab('Code')
    await button('Run').click()
    await page.getByText('Sample failed').waitFor()
    await tab('Code')
    const editor = page.locator('.monaco-editor').first()
    async function pasteSolution(source) {
      await editor.click()
      await page.keyboard.press('Control+a')
      // Exercise an actual paste event without touching the system clipboard.
      await page.evaluate((code) => {
        const clipboardData = new DataTransfer()
        clipboardData.setData('text/plain', code)
        document.activeElement.dispatchEvent(
          new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
        )
      }, source)
    }
    await pasteSolution(solutions[0].alternative['handler.js'])

    await button('Format code').click()
    await page
      .locator('.view-line')
      .filter({ hasText: 'export default (request, response)' })
      .first()
      .waitFor()

    await button('Submit').click()
    await page.getByText('Lesson complete').waitFor()
    await page.reload()
    await page.getByText('✓ Passed').waitFor({ state: 'attached' })
    await tab('Code')
    await button('Run').click()
    await page.getByText('Sample passed').waitFor()
    await page.getByLabel('Next lesson', { exact: true }).click()
    await page.getByText('Methods, paths and status codes').waitFor()
    await page.getByLabel('Previous lesson', { exact: true }).click()
    await page.getByText('Your first HTTP response', { exact: true }).waitFor()
    await page.getByRole('link', { name: 'Course modules', exact: true }).first().click()
    await page.getByText('Resume learning').waitFor()
    await page.locator('.log summary').click()
    await page.getByText('Needs revision', { exact: true }).waitFor()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.goto('http://127.0.0.1:' + server.address().port + '/#/module/I02A')
    await page.getByRole('heading', { name: 'Authentication and sessions' }).waitFor()
    assert.equal(await page.locator('.lessons a').count(), 4)
    await page.getByText('Sign out one device', { exact: true }).click()
    await page.getByText('Follow a sign-in across devices', { exact: true }).click()
    await button('Desk logout').click()
    await button('Show all').click()
    await page.getByText('Tablet T → 200', { exact: true }).waitFor()
    await button('Run in scratchpad').click()
    await page.getByText('Experiment output', { exact: true }).waitFor()
    await page.getByLabel('Next lesson', { exact: true }).click()
    await page.getByRole('heading', { name: 'Scope a ticket read' }).waitFor()
    const go = (hash) => page.goto('http://127.0.0.1:' + server.address().port + '/#/' + hash)
    await go('module/I01D')
    await page.getByRole('heading', { name: 'Relational queries and reporting' }).waitFor()
    assert.equal(await page.locator('.lessons a').count(), 4)
    await page.getByText('Count repairs including empty queues', { exact: true }).click()
    await page.getByText('Build a dashboard row by row', { exact: true }).click()
    await button('Left join').click()
    await button('Show all').click()
    await page.getByText('COUNT(w.id) → 1 has 2, 2 has 0', { exact: true }).waitFor()
    await go('lesson/I02.2')
    await page.getByRole('heading', { name: 'Remove a temporary sort' }).waitFor()
    await button('Run in scratchpad').click()
    await page.locator('.case pre').filter({ hasText: 'siteOnly' }).waitFor()
    await go('lesson/I02.6')
    await page.getByText('Isolation lab · two readers and writers', { exact: true }).click()
    await button('B writes').click()
    await button('B commits').click()
    await button('A reads again').click()
    await page.getByText('A reads again · 80 cents', { exact: true }).waitFor()
    await button('Snapshot').click()
    await page.getByText('A reads again · 50 cents', { exact: true }).waitFor()
    await button('Reset timeline').click()
    await go('module/A00')
    await page.getByRole('heading', { name: 'System design foundations' }).waitFor()
    assert.equal(await page.locator('.lessons a').count(), 6)
    const output = page.locator('.designResult strong')
    assert(
      await page
        .locator('.network .designNode')
        .evaluateAll(
          (nodes) =>
            nodes.length === 9 &&
            nodes.every(
              (node) =>
                Number(getComputedStyle(node).zIndex || 0) >= 0 ||
                getComputedStyle(node).zIndex === 'auto',
            ),
        ),
    )
    await button('Cold cache').click()
    assert.equal(await output.innerText(), '80 served/s · 0 labels waiting')
    await button('Queue burst').click()
    assert.equal(await output.innerText(), '160 served/s · 1100 labels waiting')
    await page.getByRole('slider', { name: 'Workers', exact: true }).press('End')
    assert.equal(await output.innerText(), '160 served/s · 0 labels waiting')
    await button('Server outage').click()
    await page.locator('.network .down').filter({ hasText: 'Offline' }).waitFor()
    await page.getByRole('checkbox', { name: 'Take one API server offline' }).uncheck()
    assert.equal(await output.innerText(), '160 served/s · 600 labels waiting')
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.getByText('Choose a dispatch architecture', { exact: true }).click()
    await page.getByText('Interactive lab · dispatch under load', { exact: true }).click()
    await button('Steady traffic').click()
    assert.equal(await output.innerText(), '100 served/s · 0 labels waiting')
    await button('Run in scratchpad').click()
    await page.getByText('Experiment output', { exact: true }).waitFor()
    await page.getByLabel('Next lesson', { exact: true }).click()
    await page.getByRole('heading', { name: 'Size the worker pool' }).waitFor()
    const lab = page.locator('.visualLab')
    const labButton = (name) => lab.getByRole('button', { name, exact: true })
    const openLab = async (id, title) => {
      await go('lesson/' + id)
      await lab.getByText(title, { exact: true }).click()
      assert(await lab.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    }
    await openLab('02.2', 'Event loop simulator')
    await labButton('Finish').click()
    await lab.getByText('B → A', { exact: true }).waitFor()
    await labButton('Sync read').click()
    await labButton('Finish').click()
    await lab.getByText('A → B', { exact: true }).waitFor()
    await openLab('05.1', 'Middleware debugger')
    await labButton('Too large').click()
    await labButton('Finish').click()
    assert.match(await lab.locator('.labResult').innerText(), /413/)
    await lab.getByRole('combobox').selectOption('2048')
    await labButton('Finish').click()
    assert.match(await lab.locator('.labResult').innerText(), /201/)
    await lab.getByRole('checkbox').check()
    assert.match(await lab.locator('.labResult').innerText(), /Waiting/)
    await openLab('06.2', 'Explore joined tables')
    await labButton('Drill').click()
    assert.match(await lab.locator('.labResult').innerText(), /COUNT\(t.id\) = 0/)
    await lab.getByLabel('Ticket 1 equipment').selectOption('3')
    assert.match(await lab.locator('.labResult').innerText(), /COUNT\(t.id\) = 1/)
    await labButton('ON 1=1').click()
    await lab.getByText('Joined rows · 9', { exact: true }).waitFor()
    await openLab('I06.1', 'Cache simulator')
    for (const action of ['Read', 'Update stock', 'Read']) await labButton(action).click()
    assert.match(await lab.locator('.labResult').innerText(), /stale/)
    await labButton('+10s').click()
    await labButton('Read').click()
    assert.match(await lab.locator('.labResult').innerText(), /expired → fetched 1/)
    await go('module/I06')
    await labButton('Read').waitFor()
    await go('module/08')
    await page.getByText('Capstone workspace · 0 / 3 saved').click()
    assert(await button('Download project (.tar)').isDisabled())
    for (const [i, stage] of solutions.slice(-3).entries()) {
      await go('lesson/08.' + (i + 1))
      await page.getByText('LESSON 08.' + (i + 1), { exact: true }).waitFor()
      await tab('Code')
      await pasteSolution(Object.values(stage.reference)[0])
      await button('Submit').click()
      await page.getByText('Lesson complete', { exact: true }).waitFor()
    }
    await go('module/08')
    await page.locator('.modulePage').waitFor()
    await page.getByText('Capstone workspace · 3 / 3 saved').click()
    for (const [name, entry] of [
      ['Download project (.tar)', 'src/server.js'],
      ['Download sandbox replay (.tar)', 'replay.mjs'],
    ]) {
      const received = page.waitForEvent('download')
      await button(name).click()
      const file = await received
      const text = await readFile(await file.path(), 'utf8')
      assert(text.includes(entry))
      assert(text.includes(solutions.at(-1).reference['service.test.js'].trim()))
      await file.delete()
    }
    assert.deepEqual(error, [])
    await page.close()
  }
} finally {
  await browser?.close()
  server.close()
}
