import { chromium } from 'playwright'
import { createApp } from '../apps/api/server.ts'
import { once } from 'node:events'
import assert from 'node:assert/strict'
process.env.SUPABASE_URL = 'https://phase2test.supabase.co'
process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mock'
const app = createApp().listen(0, '127.0.0.1')
await once(app, 'listening')
const base = 'http://127.0.0.1:' + app.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const rows = new Map()
const profiles = new Map()
const locks = new Map()
const resets = new Map()
const errors = []
let offline = false
let failProfile = false
let loseResponse = false
const note = 'bytetrail.practice.1.001@1.note'
const who = (id) => ({ id, email: id + '@example.com', aud: 'authenticated', user_metadata: {} })
async function device() {
  const p = await browser.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(6500)
  globalThis.fetch = async (target, options) => {
    assert.equal(target.origin, process.env.SUPABASE_URL)
    assert.equal(options.headers.get('apikey'), process.env.SUPABASE_PUBLISHABLE_KEY)
    const route = {
      request: () => ({
        url: () => target.href,
        postDataJSON: () => (options.body ? JSON.parse(options.body.toString()) : {}),
        headers: () => Object.fromEntries(options.headers),
        method: () => options.method,
      }),
      fulfill: ({ status, json, headers }) =>
        new Response(JSON.stringify(json), { status, headers }),
    }
    const req = route.request(),
      url = new URL(req.url()),
      body = req.postDataJSON() ?? {}
    const id =
      body.auth_code ??
      body.email?.split('@')[0] ??
      req.headers().authorization?.replace('Bearer token-', '')
    const send = (json, status = 200) =>
      route.fulfill({ status, json, headers: { 'Access-Control-Allow-Origin': '*' } })
    if (url.pathname.endsWith('/recover')) return send({})
    if (url.pathname.endsWith('/signup')) return send(who(id))
    if (url.pathname.endsWith('/authorize')) {
      const callback = new URL(url.searchParams.get('redirect_to'))
      assert.equal(callback.origin, new URL(base).origin)
      assert.ok(url.searchParams.get('code_challenge'))
      callback.searchParams.set('code', url.searchParams.get('provider'))
      return route.fulfill({
        status: 302,
        headers: {
          Location: 'https://provider.invalid/?target=' + encodeURIComponent(callback.href),
        },
      })
    }
    if (url.pathname.endsWith('/token'))
      return send({
        user: who(id),
        access_token: 'token-' + id,
        refresh_token: 'test',
        expires_in: 3600,
        token_type: 'bearer',
      })
    if (url.pathname.endsWith('/logout')) return send({})
    if (url.pathname.endsWith('/user')) return send({ ...who(id), user_metadata: body.data || {} })
    if (url.pathname.endsWith('/rpc/switch_learner_theme')) {
      assert.equal(req.method(), 'POST')
      assert.deepEqual(Object.keys(body).sort(), ['expected_theme', 'new_theme'])
      const now = new Date()
      if (
        body.expected_theme !== locks.get(id) ||
        body.new_theme === body.expected_theme ||
        Date.parse(resets.get(id)) > now.getTime()
      )
        return send([])
      const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString()
      resets.set(id, next)
      locks.set(id, body.new_theme)
      return send([{ theme: body.new_theme, next_change_at: next }])
    }
    if (url.pathname.endsWith('/learner_themes')) {
      const theme = locks.get(id)
      if (req.method() === 'GET')
        return send(theme ? [{ theme, next_change_at: resets.get(id) ?? null }] : [])
      assert.equal(req.method(), 'POST')
      assert.equal(body.user_id, id)
      if (theme) return send({ code: '23505' }, 409)
      locks.set(id, body.theme)
      return send({ theme: body.theme, next_change_at: null }, 201)
    }
    if (url.pathname.endsWith('/learner_profiles')) {
      if (failProfile && req.method() === 'GET') {
        failProfile = false
        return send({ message: 'temporarily unavailable' }, 408)
      }
      const profile = profiles.get(id)
      if (req.method() === 'GET') return send(profile ? [profile] : [])
      if (req.method() === 'POST') assert.equal(body.user_id, id)
      else assert.equal(url.searchParams.get('username'), 'eq.' + profile.username)
      const username = body.username ?? 'learner_' + id
      if ([...profiles.values()].some((p) => p.username === username))
        return send({ code: '23505', message: 'duplicate' }, 409)
      profiles.set(id, { username })
      return send({ username })
    }
    if (url.pathname.endsWith('/learner_progress')) {
      if (offline) return send({ message: 'offline' }, 403)
      const row = rows.get(id)
      if (req.method() === 'GET') return send(row ? [row] : [])
      if (
        req.method() === 'POST' ? !!row : url.searchParams.get('revision') !== 'eq.' + row?.revision
      )
        return send({}, 409)
      rows.set(id, body)
      if (loseResponse) {
        loseResponse = false
        return send({ message: 'response lost' }, 408)
      }
      return send({ revision: body.revision })
    }
    errors.push(url.pathname)
    return send({}, 400)
  }
  await p.route('**/api/accounts/auth/v1/authorize**', async (route) => {
    const result = await route.fetch({ maxRedirects: 0 })
    assert.equal(result.status(), 302)
    const location = new URL(result.headers().location).searchParams.get('target')
    await route.fulfill({ status: 302, headers: { location } })
  })
  await p.goto(base)
  const catalog = await p.request.get(base + 'api/catalog')
  assert.equal((await catalog.json()).account, true)
  assert.ok(!(await catalog.text()).includes(process.env.SUPABASE_PUBLISHABLE_KEY))
  assert.ok(!JSON.stringify(catalog.headers()).includes(process.env.SUPABASE_URL))
  return p
}
const click = (p, name) => p.getByRole('button', { name, exact: true }).click()
async function login(p, id) {
  await click(p, 'Sign in')
  await p.getByLabel('Email', { exact: true }).fill(id + '@example.com')
  await p.getByLabel('Password', { exact: true }).fill('test-password')
  await p.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click()
  await p.locator('.accountButton[aria-label="Account and sync"]').waitFor()
}
async function tour(p, pick) {
  const chooser = p.getByRole('dialog', { name: 'Choose your theme' })
  await chooser.waitFor()
  assert.equal(await chooser.locator('.starterGrid button').count(), 6)
  await p.keyboard.press('Escape')
  assert.ok(await chooser.isVisible())
  assert.ok(await chooser.getByRole('button', { name: /^Choose / }).isDisabled())
  for (const theme of ['Grass', 'Fire', 'Ghost', 'Water', 'Electric', 'Eevee']) {
    await click(p, theme)
    assert.equal(await p.locator('html').getAttribute('data-theme'), theme.toLowerCase())
  }
  await click(p, pick)
  await click(p, 'Choose ' + pick)
  await p.getByText(/once per calendar month/).waitFor()
}
async function choose(p, pick) {
  await tour(p, pick)
  await click(p, 'Confirm ' + pick)
  await p.locator('.welcomeTheme').waitFor({ state: 'detached' })
}
async function checkRace() {
  const p = await device(),
    q = await device()
  const uid = 'season'
  rows.set(uid, {
    revision: 1,
    user_id: uid,
    records: {
      'bytetrail.node.1.pet.settings': JSON.stringify({
        theme: 'fire',
        choices: { fire: 'Charizard', water: 'Blastoise' },
      }),
    },
  })
  await login(p, uid)
  await login(q, uid)
  await tour(p, 'Water')
  await tour(q, 'Ghost')
  assert.equal(locks.has(uid), false)
  await click(p, 'Back to themes')
  await click(p, 'Choose Water')
  await click(p, 'Confirm Water')
  await p.locator('.welcomeTheme').waitFor({ state: 'detached' })
  await click(q, 'Confirm Ghost')
  await q.getByText(/already has Water/).waitFor()
  await click(q, 'Continue')
  assert.equal(locks.get(uid), 'water')
  await click(q, 'Pet settings')
  await q.locator('iframe[title="Squirtle companion"]').waitFor()
  assert.equal(await q.locator('.themeTiles, .petChoices, .petChoiceTitle').count(), 0)
  await p.close()
  await q.close()
}
async function checkPersonalization() {
  const one = await device()
  const name = 'maple'
  await login(one, name)
  await choose(one, 'Fire')
  await click(one, 'Pet settings')
  assert.equal(await one.locator('.themeTiles, .petChoices').count(), 0)
  await click(one, 'Small')
  await one.getByRole('switch', { name: 'Animations' }).click()
  await click(one, 'Close dialog')
  await click(one, 'Account and sync')
  const input = one.getByLabel('Choose profile picture')
  await input.setInputFiles({
    name: 'large.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(2 * 1024 * 1024 + 1),
  })
  await one.getByText(/2 MB or smaller/).waitFor()
  await input.setInputFiles('public/scenes/grass.png')
  await click(one, 'Save picture')
  const picture = await one.locator('.navPicture').getAttribute('src')
  assert.match(picture, /^data:image\/(webp|jpeg);base64,/)
  await click(one, 'Sync now')
  await one.getByText('Up to date', { exact: true }).waitFor()
  const two = await device()
  await login(two, name)
  await two.locator('.navPicture').waitFor()
  assert.equal(await two.locator('.navPicture').getAttribute('src'), picture)
  assert.equal(await two.locator('html').getAttribute('data-theme'), 'fire')
  assert.equal(await two.locator('.welcomeTheme').count(), 0)
  await click(two, 'Pet settings')
  assert.equal(
    await two.evaluate(() => JSON.parse(localStorage.getItem('bytetrail.account.maple')).dirty),
    false,
    'Loading a synced copy must not create a conflicting edit',
  )
  assert.equal(
    await two.getByRole('button', { name: 'Small', exact: true }).getAttribute('aria-pressed'),
    'true',
  )
  assert.equal(await two.locator('.evolutionLine [aria-current]').innerText(), 'Charmander')
  assert.equal(
    await two.getByRole('switch', { name: 'Animations' }).getAttribute('aria-checked'),
    'false',
  )
  await two.getByRole('switch', { name: 'Show pet in editor' }).click()
  await click(two, 'Close dialog')
  await click(two, 'Account and sync')
  await click(two, 'Remove')
  await click(two, 'Remove picture')
  await click(two, 'Sync now')
  await two.getByText('Up to date', { exact: true }).waitFor()
  await one.reload()
  await click(one, 'Pet settings')
  assert.equal(
    await one.getByRole('switch', { name: 'Show pet in editor' }).getAttribute('aria-checked'),
    'false',
  )
  assert.equal(await one.locator('.navPicture').count(), 0)
  await one.getByRole('switch', { name: 'Show pet in editor' }).click()
  assert.equal(await one.locator('.petChoices').count(), 0)
  await click(one, 'Close dialog')
  await click(one, 'Account and sync')
  await click(one, 'Sync now')
  await one.getByText('Up to date', { exact: true }).waitFor()
  const { courses } = await (await one.request.get(base + 'api/catalog')).json()
  const row = rows.get(name)
  const key = 'bytetrail.node.1.progress'
  const passed = []
  row.records['bytetrail.practice.1.001@1'] = JSON.stringify({
    submissions: 1,
    solved: true,
    started: true,
  })
  for (const [index, target] of ['Charmeleon', 'Charizard'].entries()) {
    passed.push(...courses[index].lessons.map((l) => l.id + '@' + l.revision))
    row.revision++
    row.records[key] = JSON.stringify({ ...JSON.parse(row.records[key]), passed })
    await one.reload()
    await click(one, 'Pet settings')
    await one.locator('.petPreview iframe[title="' + target + ' companion"]').waitFor()
    const progress = one.getByRole('progressbar', { name: 'Intermediate evolution progress' })
    assert.equal(await progress.getAttribute('value'), String(index * courses[1].lessons.length))
    await click(one, 'Close dialog')
  }
  await one.setViewportSize({ width: 320, height: 720 })
  await click(one, 'Pet settings')
  const xp = await one.locator('.petXP b').allTextContents()
  assert.deepEqual(xp, [String(passed.length * 10), '25'])
  await click(one, 'Change theme')
  assert.ok(await one.getByRole('button', { name: 'Choose Fire' }).isDisabled())
  await click(one, 'Eevee')
  await one.locator('iframe[title="Umbreon companion"]').waitFor()
  await click(one, 'Cancel')
  await one.locator('html[data-theme="fire"]').waitFor()
  assert.ok(!resets.has(name))
  await two.reload()
  await click(two, 'Pet settings')
  await click(two, 'Change theme')
  await click(two, 'Ghost')
  await click(two, 'Choose Ghost')
  await click(one, 'Change theme')
  await click(one, 'Water')
  assert.ok(await one.locator('dialog[open]').evaluate((e) => e.scrollWidth <= e.clientWidth))
  await click(one, 'Choose Water')
  await one.getByText(/with Blastoise/).waitFor()
  await click(one, 'Switch to Water')
  await one.locator('.monthlyTheme time').waitFor()
  assert.equal(await one.locator('.monthlyTheme time').getAttribute('datetime'), resets.get(name))
  assert.equal(await one.locator('.evolutionLine [aria-current]').innerText(), 'Blastoise')
  assert.deepEqual(await one.locator('.petXP b').allTextContents(), xp)
  assert.ok(await one.getByRole('button', { name: 'Change theme' }).isDisabled())
  await click(two, 'Switch to Ghost')
  await two.getByText(/already has Water/).waitFor()
  await click(two, 'Continue')
  await two.locator('.monthlyTheme time').waitFor()
  assert.ok(await two.getByRole('button', { name: 'Change theme' }).isDisabled())
  assert.equal(locks.get(name), 'water')
  await one.reload()
  await click(one, 'Pet settings')
  assert.ok(await one.getByRole('button', { name: 'Change theme' }).isDisabled())
  resets.set(name, '2000-01-01T00:00:00Z')
  await one.reload()
  await click(one, 'Pet settings')
  await click(one, 'Change theme')
  await click(one, 'Electric')
  await click(one, 'Choose Electric')
  await click(one, 'Switch to Electric')
  await one.getByText(/Pikachu stays Pikachu at every level/).waitFor()
  assert.deepEqual(await one.locator('.petXP b').allTextContents(), xp)
  await one.close()
  await two.close()
  console.log(
    'Two-device theme, automatic form, size, motion, visibility and profile picture sync passed',
  )
}
try {
  await checkRace()
  await checkPersonalization()
  const p = await device()
  for (const width of [320, 360, 390, 480, 600, 768, 950, 1024, 1366]) {
    await p.setViewportSize({ width, height: 800 })
    await p.getByRole('button', { name: 'Sign in' }).waitFor()
    assert.ok(
      await p.evaluate(() => document.querySelector('nav').scrollWidth <= innerWidth),
      String(width),
    )
  }
  await p.evaluate((k) => localStorage.setItem(k, JSON.stringify('guest work')), note)
  await p.evaluate(() =>
    localStorage.setItem('bytetrail.sql.1.Q01', JSON.stringify({ pass: 'guided' })),
  )
  await click(p, 'Sign in')
  await click(p, 'Guest progress +')
  await p.getByText('1 / 50', { exact: true }).waitFor()
  await click(p, 'Close dialog')
  await login(p, 'alice')
  await p.getByText(/Guest work found/).waitFor()
  await click(p, 'Review guest progress')
  await Promise.all([p.waitForEvent('load'), click(p, 'Import · prefer account')])
  await choose(p, 'Grass')
  await click(p, 'Account and sync')
  await click(p, 'Sync now')
  await p.getByText('Up to date', { exact: true }).waitFor()
  assert.equal(rows.get('alice').records[note], '"guest work"')
  await click(p, 'Edit username')
  await p.getByLabel('Username', { exact: true }).fill('12!')
  await click(p, 'Save username')
  await p.getByText('Choose a valid username.').waitFor()
  await p.getByLabel('Username', { exact: true }).fill('Alice_123')
  await click(p, 'Save username')
  await p.getByText('@alice_123').waitFor()
  await p.getByLabel('Display name').fill('Alice')
  await click(p, 'Save profile')
  await p.getByText('Profile saved.').waitFor()
  const q = await device()
  failProfile = true
  await login(q, 'alice')
  const cached = (p, id) =>
    p.evaluate((id) => JSON.parse(localStorage.getItem('bytetrail.account.' + id)), id)
  assert.equal((await cached(q, 'alice')).records[note], '"guest work"')
  await click(q, 'Account and sync')
  await q.getByText('@alice_123').waitFor({ timeout: 10000 })
  assert.equal(failProfile, false)
  offline = true
  await click(q, 'Close dialog')
  await q.getByRole('link', { name: 'Dashboard' }).click()
  await q.getByRole('heading', { name: '@alice_123' }).waitFor()
  await q.getByRole('button', { name: 'Notes (1)', exact: true }).click()
  await q.getByText('guest work', { exact: true }).waitFor()
  await click(q, 'Edit profile')
  await click(q, 'Close dialog')
  await q.getByRole('link', { name: 'ByteTrail home' }).click()
  await click(q, 'Account and sync')
  await click(q, 'My progress +')
  await q.getByText('1 / 50', { exact: true }).waitFor()
  await click(q, 'Sync now')
  await q.getByText(/Sync unavailable/).waitFor()
  offline = false
  await q.evaluate((k) => {
    const key = 'bytetrail.account.alice'
    const current = JSON.parse(localStorage.getItem(key))
    current.dirty = true
    current.records[k] = '"local"'
    localStorage.setItem(key, JSON.stringify(current))
  }, note)
  rows.get('alice').revision++
  rows.get('alice').records[note] = '"remote"'
  await click(q, 'Sync now')
  await q.getByText('Choose which edits to keep').waitFor()
  await Promise.all([q.waitForEvent('load'), click(q, 'Prefer this device')])
  await click(q, 'Account and sync')
  await q.getByText('Up to date', { exact: true }).waitFor()
  assert.equal(rows.get('alice').records[note], '"local"')
  const before = rows.get('alice').revision
  await q.evaluate((k) => {
    const key = 'bytetrail.account.alice'
    const current = JSON.parse(localStorage.getItem(key))
    current.dirty = true
    current.records[k] = '"saved despite disconnect"'
    localStorage.setItem(key, JSON.stringify(current))
  }, note)
  loseResponse = true
  await click(q, 'Sync now')
  await q.getByText(/Sync unavailable/).waitFor()
  await q.getByText('Up to date', { exact: true }).waitFor({ timeout: 12000 })
  assert.equal(rows.get('alice').revision, before + 1)
  assert.equal((await cached(q, 'alice')).dirty, false)
  await click(q, 'Sign out')
  await login(q, 'bob')
  await choose(q, 'Eevee')
  await click(q, 'Account and sync')
  await click(q, 'Edit username')
  await q.getByLabel('Username', { exact: true }).fill('ALICE_123')
  await click(q, 'Save username')
  await q.getByText(/username is taken/).waitFor()
  await q.getByText('@learner_bob').waitFor()
  assert.equal((await cached(q, 'bob')).records[note], undefined)
  const reset = await device()
  await click(reset, 'Sign in')
  await click(reset, 'Create account')
  await reset.getByLabel('Email', { exact: true }).fill('reset@example.com')
  await reset.getByLabel('Password', { exact: true }).fill('test-password')
  await click(reset, 'Create account')
  await reset.getByText(/Check your email/).waitFor()
  await click(reset, 'Back to sign in')
  await click(reset, 'Forgot password?')
  await reset.getByLabel('Email', { exact: true }).fill('reset@example.com')
  await click(reset, 'Send reset link')
  await reset.getByText(/If this account exists/).waitFor()
  await reset.goto(base + '?account=reset&code=reset')
  await reset.getByLabel('New password').fill('test-password-updated')
  await click(reset, 'Update password')
  await reset.getByText('Password updated.').waitFor()
  for (const provider of ['Google', 'GitHub']) {
    const oauth = await device()
    await click(oauth, 'Sign in')
    await click(oauth, 'Continue with ' + provider)
    await oauth.getByText(provider.toLowerCase() + '@example.com').waitFor()
  }
  assert.deepEqual(errors, [])
  console.log('Account browser checks passed')
} finally {
  await browser.close()
  app.close()
}
