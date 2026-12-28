import { test } from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { once } from 'node:events'
import { createApp } from '../apps/api/server.ts'

test('Hosted site requires HTTPS and server settings and accepts only the configured site', async (t) => {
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
      post?: boolean
    } = {},
  ) =>
    new Promise<{ status: number; cookie: string; body: string }>((resolve, reject) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          port: address.port,
          path,
          method: options.post ? 'POST' : 'GET',
          headers: {
            host: options.host ?? 'preview.example',
            origin: options.origin ?? site,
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
      req.end()
    })
  assert.equal((await check('/healthz')).status, 200)
  const catalog = await check('/api/catalog')
  assert.equal(catalog.status, 200)
  assert.ok(JSON.parse(catalog.body).courses.length)
  assert.equal(catalog.cookie, '')
  assert.equal((await check('/api/practice')).status, 200)
  assert.equal((await check('/_preview', { post: true })).status, 404)
  assert.equal((await check('/', { host: 'other.example' })).status, 403)
  assert.equal((await check('/api/catalog', { origin: 'https://other.example' })).status, 403)
  assert.equal((await check('/api/catalog', { host: 'other.example' })).status, 403)
})
