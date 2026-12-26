import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { request } from 'node:http'
import { once } from 'node:events'
import { createApp } from '../apps/api/server.ts'

test('Hosted preview requires HTTPS and server settings and accepts only the configured site', async (t) => {
  const site = 'https://preview.example'
  const original = process.env
  process.env = { ...original, SUPABASE_URL: '', SUPABASE_PUBLISHABLE_KEY: '' }
  t.after(() => {
    process.env = original
  })
  assert.throws(() => createApp(true, site), /Supabase/)
  assert.throws(() => createApp(false, 'http://preview.example'), /HTTPS/)
  assert.throws(() => createApp(false, site + '/path'), /HTTPS/)
  process.env.SUPABASE_URL = 'https://previewtest.supabase.co'
  process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test'
  delete process.env.PREVIEW_PASSWORD
  assert.throws(() => createApp(false, site), /PREVIEW_PASSWORD/)
  const password = randomBytes(32).toString('hex')
  process.env.PREVIEW_PASSWORD = password
  const server = createApp(true, site).listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
  })
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const check = (
    path: string,
    options: {
      host?: string
      origin?: string
      cookie?: string
      password?: string
      post?: boolean
    } = {},
  ) =>
    new Promise<{ status: number; cookie: string; body: string }>((resolve, reject) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          port: address.port,
          path,
          method: options.post || options.password ? 'POST' : 'GET',
          headers: {
            host: options.host ?? 'preview.example',
            origin: options.origin ?? site,
            cookie: options.cookie ?? '',
            'content-type': 'application/x-www-form-urlencoded',
          },
        },
        (res) => {
          let body = ''
          res.on('data', (chunk) => (body += chunk))
          res.on('end', () =>
            resolve({
              status: res.statusCode!,
              cookie: res.headers['set-cookie']?.[0] || '',
              body,
            }),
          )
        },
      )
      req.on('error', reject)
      req.end(options.password ? 'password=' + options.password : '')
    })
  assert.equal((await check('/healthz')).status, 200)
  for (const path of [
    '/',
    '/index.html',
    '/assets/example.js',
    '/api/catalog',
    '/api/accounts/auth/v1/authorize',
  ]) {
    const r = await check(path)
    assert.equal(r.status, 401)
    assert.ok(!r.body.includes(password))
  }
  for (const path of ['/api/attempt', '/api/practice/attempt', '/api/sql/attempt'])
    assert.equal((await check(path, { post: true })).status, 401)
  assert.equal((await check('/_preview', { password: 'wrong' })).status, 401)
  assert.equal(
    (await check('/_preview', { password, origin: 'https://other.example' })).status,
    403,
  )
  const login = await check('/_preview', { password })
  assert.equal(login.status, 303)
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/'])
    assert.ok(login.cookie.includes(flag))
  assert.ok(!login.cookie.includes(password))
  const cookie = login.cookie.split(';')[0]
  assert.equal((await check('/api/catalog', { cookie })).status, 200)
  assert.equal(
    (await check('/api/catalog', { cookie, origin: 'https://other.example' })).status,
    403,
  )
  assert.equal((await check('/api/catalog', { cookie, host: 'other.example' })).status, 403)
})
