import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import express from 'express'
import { chromium } from 'playwright'
import { privatePreview } from '../apps/api/preview.ts'

const password = randomBytes(32).toString('hex')
process.env.PREVIEW_PASSWORD = password
const app = express()
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const site = new URL('http://127.0.0.1:' + server.address().port)
const origins = []
app.post('/_preview', (req, _res, next) => {
  origins.push(req.get('origin'))
  next()
})
app.use(privatePreview(site))
app.get('/', (_req, res) => res.send('Unlocked'))
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto(site.href)
  for (const entry of ['wrong', password]) {
    await page.getByLabel('Preview password').fill(entry)
    const response = page.waitForResponse(r => r.url() === site.origin + '/_preview')
    await page.getByRole('button', { name: 'Open ByteTrail' }).click()
    const status = (await response).status()
    console.log('Form submission', origins.at(-1), status)
    assert.equal(origins.at(-1), site.origin)
    assert.equal(status, entry === password ? 303 : 401)
  }
  await page.getByText('Unlocked', { exact: true }).waitFor({ timeout: 4000 })
  console.log('Preview unlocked')
} finally {
  await browser.close()
  server.close()
}
