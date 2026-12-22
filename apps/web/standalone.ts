import type { Files } from '../../packages/contracts/index.ts'

// These files are downloaded as text. The browser never imports a learner's modules.
const serverTemplate = `import { createServer } from 'node:http'
import { once } from 'node:events'
import { openDatabase } from './database.js'
import { route } from './routes.js'

async function readJSON(req) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
    throw Object.assign(Error('Expected JSON'), { status: 415 })
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes > 16384) throw Object.assign(Error('Body too large'), { status: 413 })
    chunks.push(chunk)
  }
  try {
    const input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (input && typeof input === 'object' && !Array.isArray(input)) return input
  } catch { /* invalid JSON */ }
  throw Object.assign(Error('Expected a JSON object'), { status: 400 })
}

export async function start({ port = 3000, file, provider } = {}) {
  const db = openDatabase(file)
  const state = {}
  // Serialize the lessons' stateful operations on one SQLite connection.
  let tail = Promise.resolve()
  const server = createServer(async (req, res) => {
    const send = (status, body) => {
      const data = JSON.stringify(body)
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(data)
    }
    try {
      const origin = 'http://127.0.0.1:' + server.address().port
      if (req.headers.host !== origin.slice(7) || (req.headers.origin && req.headers.origin !== origin))
        return send(403, null)
      const path = req.url.split('?')[0]
      if (req.method === 'GET' && path === '/health') return send(200, { ready: true })
      const body = req.method === 'POST' ? await readJSON(req) : {}
      const task = tail.then(async () => {
        try {
          return await route(req.method, path, body, { db, state, call: provider })
        } finally {
          if (db.isTransaction) db.exec('ROLLBACK')
        }
      })
      tail = task.catch(() => {})
      const result = await task
      send(result.status, result.body)
    } catch (error) {
      const status = [400, 413, 415].includes(error.status) ? error.status : 500
      if (status === 500) console.error(error)
      if (!res.headersSent) send(status, { error: status === 500 ? 'Request failed' : error.message })
    }
  })
  try {
    server.listen(port, '127.0.0.1')
    await once(server, 'listening')
  } catch (error) {
    db.close()
    throw error
  }
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    async close() {
      await new Promise(resolve => server.close(resolve))
      await tail
      db.close()
    }
  }
}
`

const dbTemplate = `import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export function openDatabase(file) {
  if (!file) {
    mkdirSync(new URL('../data/', import.meta.url), { recursive: true })
    file = fileURLToPath(new URL('../data/workshop.sqlite', import.meta.url))
  }
  const db = new DatabaseSync(file)
  try {
    db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
    return db
  } catch (error) {
    db.close()
    throw error
  }
}
`

const startTemplate = `import { start } from './app.js'

const port = Number(process.env.PORT ?? 3000)
if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Invalid PORT')
const app = await start({ port })
console.log('Local API listening at ' + app.origin)
console.log('Check ' + app.origin + '/health')
process.once('SIGINT', () => app.close())
process.once('SIGTERM', () => app.close())
`

const repairRoutes = `import validateClose from '../08.1/handler.js'
import writeClose from '../08.2/handler.js'

// Translate the first lesson's Express-style response into a decision.
// Work on a copy. Only the second lesson may commit the change to SQLite.
async function decide(id, body, tickets) {
  let status = 200
  let result
  const res = {
    status(code) { status = code; return res },
    get statusCode() { return status },
    set statusCode(code) { status = code },
    sendStatus(code) { status = code; return res.end() },
    json(value) { result = { status, body: value }; return res },
    send(value) { return res.json(value) },
    end(value) {
      if (status === 200 && typeof value === 'string') value = JSON.parse(value)
      return res.json(value ?? null)
    },
    set() { return res },
    setHeader() { return res },
    type() { return res }
  }
  await validateClose({ params: { id }, body }, res, tickets)
  if (!result) throw Error('The close handler did not respond')
  return result
}

export async function route(method, path, body, { db }) {
  const find = id => db.prepare('SELECT * FROM tickets WHERE id=?').get(id)
  const missing = { status: 404, body: null }
  if (path === '/tickets' && method === 'GET')
    return { status: 200, body: db.prepare('SELECT * FROM tickets ORDER BY id').all() }
  if (path === '/tickets' && method === 'POST') {
    if (typeof body.title !== 'string' || !body.title.trim()) return { status: 400, body: null }
    const created = db.prepare("INSERT INTO tickets(title,status) VALUES(?,'open')").run(body.title.trim())
    return { status: 201, body: find(created.lastInsertRowid) }
  }
  const match = /^\\/tickets\\/(\\d+)(\\/close)?$/.exec(path)
  if (!match) return missing
  const id = Number(match[1])
  const row = find(id)
  if (method === 'GET' && !match[2]) return row ? { status: 200, body: row } : missing
  if (method !== 'POST' || !match[2]) return missing
  const decision = await decide(match[1], body, row ? [{ ...row }] : [])
  if (decision.status !== 200) return decision
  if (!row) return missing
  const count = await writeClose(db, id, decision.body.resolution)
  return count ? { status: 200, body: find(id) } : { status: 409, body: null }
}
`

const testClient = `import { after } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { start } from '../src/app.js'

const dir = mkdtempSync(join(tmpdir(), 'workshop-test-'))
const file = join(dir, 'test.sqlite')
const deliveries = []
let offline = false
async function provider(payload) {
  deliveries.push(payload)
  if (offline) throw Error('timeout')
  return true
}
const open = () => start({ port: 0, file, provider })
let server = await open()
export { deliveries }
export function outage(value) { offline = value }
export async function restart() {
  await server.close()
  server = await open()
}
export async function request(method, path, body) {
  if (!path.startsWith('/') || path.startsWith('//')) throw Error('Expected local path')
  const response = await fetch(server.origin + path, {
    method, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), redirect: 'error'
  })
  return { status: response.status, body: await response.json() }
}
after(async () => {
  await server.close()
  rmSync(dir, { recursive: true, force: true })
})
`

const repairTest = `import { request, restart } from './client.js'
import '../08.3/service.test.js'

test('only an open ticket can be closed', async () => {
  const created = await request('POST', '/tickets', { title: 'Repair a drill' })
  assert.equal(created.status, 201)
  const path = '/tickets/' + created.body.id
  const close = resolution => request('POST', path + '/close', { resolution })
  assert.equal((await close(' ')).status, 400)
  assert.equal((await close(' Bearing ')).status, 200)
  await restart()
  assert.equal((await close('New motor')).status, 409)
  assert.equal((await request('GET', path)).body.resolution, 'Bearing')
})
`

const partsTest = `import { request, restart, deliveries, outage } from './client.js'
const reserve = fields => request('POST', '/reservations', { k: 'order-A', n: 2, role: 'lead', ...fields })

test('reserve once and finish delivery after reopening', async () => {
  assert.equal((await reserve({ role: 'tech' })).status, 403)
  assert.equal((await reserve({ n: 0 })).status, 400)
  outage(true)
  assert.deepEqual(await reserve(), { status: 202, body: { key: 'order-A', pending: true } })
  await restart()
  outage(false)
  assert.deepEqual(await reserve(), { status: 200, body: { key: 'order-A', pending: false } })
  assert.equal((await reserve()).status, 200)
  assert.equal((await reserve({ n: 1 })).status, 409)
  assert.deepEqual(deliveries, Array(2).fill({ key: 'order-A', quantity: 2 }))
  assert.equal((await reserve({ k: 'order-B', n: 3 })).status, 201)
  assert.equal((await reserve({ k: 'order-C', n: 1 })).status, 409)
})
`

const dispatchTest = `import { request, restart, deliveries, outage } from './client.js'
const dispatch = fields => request('POST', '/dispatch', { region: 'west', seq: 1, item: 'Belt', limit: 1, ...fields })

test('recover a blocked region without replaying completed deliveries', async () => {
  assert.equal((await dispatch({ seq: 2 })).status, 409)
  assert.equal((await dispatch({ limit: 0 })).status, 400)
  outage(true)
  assert.deepEqual(await dispatch(), { status: 202, body: { delivered: 0, remaining: 1, blocked: true } })
  await restart()
  outage(false)
  assert.equal((await dispatch({ region: 'east' })).status, 201)
  assert.equal((await dispatch({ item: 'Motor' })).status, 409)
  assert.equal((await dispatch({ seq: 2, item: 'Gear' })).status, 202)
  assert.equal((await dispatch({ seq: 2, item: 'Gear' })).status, 200)
  assert.equal((await dispatch()).status, 200)
  assert.deepEqual(deliveries.map(d => [d.region, d.seq]), [['west',1],['east',1],['west',1],['west',2]])
})
`

const serviceRoutes = `import handler from '../STAGE/handler.js'

// This local provider acknowledges delivery without contacting any external service.
async function deliver(payload) {
  console.log('Simulated delivery', payload)
  if (process.env.PROVIDER === 'timeout') throw Error('timeout')
  return true
}

export async function route(method, path, input, { db, state, call }) {
  if (method !== 'POST' || !['ENDPOINT', '/service'].includes(path))
    return { status: 404, body: null }
  if (INVALID) return { status: 400, body: null }
  return handler(input, { db, state, call: call ?? deliver })
}
`

const schemas = [
  `CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open','closed')),
  resolution TEXT
);
`,
  `CREATE TABLE IF NOT EXISTS stock (
  id INTEGER PRIMARY KEY,
  qty INTEGER NOT NULL CHECK (qty >= 0)
);
INSERT OR IGNORE INTO stock(id, qty) VALUES(1, 5);
CREATE TABLE IF NOT EXISTS outbox (
  k TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  sent INTEGER NOT NULL DEFAULT 0
);
`,
  `CREATE TABLE IF NOT EXISTS ledger (
  region TEXT NOT NULL,
  seq INTEGER NOT NULL,
  item TEXT NOT NULL,
  sent INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(region, seq)
);
`,
]
const projects = {
  '08': {
    name: 'repair-desk',
    title: 'Repair Desk',
    schema: schemas[0],
    test: repairTest,
    example: `const created = await post('/tickets', { title: 'Bench drill' })
const path = '/tickets/' + created.id
await post(path + '/close', { resolution: 'Replace belt' })
await post(path + '/close', { resolution: 'Try again' })
console.log(await (await fetch(base + path)).json())`,
    guide: `POST /tickets creates an open ticket from a title. GET /tickets lists records. GET /tickets/:id reads one record. POST /tickets/:id/close accepts a resolution. The example creates a ticket, closes it, then retries with a different repair. Expect 201, 200 and 409. The stored resolution stays unchanged.

The route adapter in src/routes.js calls your 08.1 handler on a copy of the target ticket. On success your 08.2 conditional update commits the resolution. The included test client runs your 08.3 regression test alongside a second integration test. The adapter supports the response methods used in this lesson, not every Express extension.`,
  },
  I08: {
    name: 'parts-reservations',
    title: 'Parts Reservations',
    schema: schemas[1],
    test: partsTest,
    example: `const order = { role: 'lead', k: 'demo-1', n: 2 }
await post('/reservations', order)
await post('/reservations', order)
await post('/reservations', { ...order, n: 3 })`,
    guide: `POST /reservations accepts a role, a nonempty order key k and a positive integer quantity n. Stock starts at five. On a new database the example returns 201 for the order, 200 for an identical replay and 409 for a quantity change. Check the terminal for one delivery.

Your I08.3 handler and its own store and sender files run as submitted. I08.1 and I08.2 remain independent snapshots. The role is a classroom input, not an authenticated identity.`,
  },
  A07: {
    name: 'regional-dispatch',
    title: 'Regional Dispatch',
    schema: schemas[2],
    test: dispatchTest,
    example: `const event = { region: 'west', seq: 1, item: 'Belt', limit: 1 }
await post('/dispatch', event)
await post('/dispatch', event)
await post('/dispatch', { ...event, item: 'Gear' })`,
    guide: `POST /dispatch accepts region and item as nonempty strings, a positive seq and a batch limit from 1 to 3. Each region begins at sequence 1. On a new database the example returns 201 for the first event, 200 for its replay and 409 for the changed item.

Your A07.3 handler, ledger and relay run together. A07.1 and A07.2 remain independent snapshots. A blocked batch resumes on a later request for the same region.`,
  },
}
export function standalone(id: string): Files {
  if (id !== '08' && id !== 'I08' && id !== 'A07') throw Error('Unknown project')
  const p = projects[id]
  const parts = id === 'I08'
  const files: Files = {
    'package.json':
      JSON.stringify(
        {
          name: p.name,
          version: '1.0.0',
          private: true,
          type: 'module',
          engines: { node: '>=24.0.0' },
          scripts: {
            start: 'node src/server.js',
            test: 'node --test test/api.test.js',
            demo: 'node examples/demo.js',
          },
          dependencies: {},
        },
        null,
        2,
      ) + '\n',
    '.gitignore': 'data/\nnode_modules/\n.env\n',
    'src/app.js': serverTemplate,
    'src/server.js': startTemplate,
    'src/database.js': dbTemplate,
    'db/schema.sql': p.schema,
    'src/routes.js':
      id === '08'
        ? repairRoutes
        : serviceRoutes
            .replace('STAGE', id + '.3')
            .replace('ENDPOINT', parts ? '/reservations' : '/dispatch')
            .replace(
              'INVALID',
              parts
                ? "typeof input.k !== 'string' || !input.k.trim()"
                : "typeof input.region !== 'string' || !input.region.trim() || typeof input.item !== 'string' || !input.item.trim()",
            ),
    'test/client.js': testClient,
    'test/api.test.js':
      "import test from 'node:test'\nimport assert from 'node:assert/strict'\n" + p.test,
    'examples/demo.js':
      `const base = 'http://127.0.0.1:' + (process.env.PORT ?? 3000)
async function post(path, body) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  const value = await res.json()
  console.log(path, res.status, value)
  return value
}

` +
      p.example +
      '\n',
    'README.md':
      [
        '# ' + p.title,
        'A local Node.js API built from your three passing ByteTrail submissions. Review all source files before running them. These commands execute your JavaScript directly on your computer, outside the ByteTrail sandbox. Use fictional data and keep the server local.',
        '## Run the project',
        'Extract the archive into an empty folder and open a terminal there. Use Node.js 24 or newer with npm. HTTP, SQLite and the test runner are built in. No package download or ByteTrail installation is needed.',
        '1. Run `npm test` to check the API against an isolated temporary database.\n2. Run `npm start` and open http://127.0.0.1:3000/health to check readiness.\n3. In another terminal in the same folder, run `npm run demo`. This writes sample data.\n4. Stop the server with Ctrl+C. Run `npm start` again to reuse the stored records.',
        'If port 3000 is busy, set PORT in both terminals. In PowerShell use `$env:PORT = "3100"`.',
        '## Try the API',
        p.guide,
        ...(id === '08'
          ? []
          : [
              'POST /service is also accepted. Delivery is simulated and logged locally. To simulate an outage in PowerShell, set `$env:PROVIDER = "timeout"` before starting the server. Run the demo with a fresh key or region. Stop the server, run `Remove-Item Env:PROVIDER` in the same terminal, restart and retry the same payload to finish pending work.',
            ]),
        '## Project layout',
        'The src folder contains the server, route adapter and database setup. The db/schema.sql script initializes data/workshop.sqlite automatically. To start fresh, stop the server and move the entire data folder to a backup location. The numbered folders hold the saved lesson files. Edit the active files described above, restart the server and rerun the tests.',
        'This teaching server processes operations sequentially on one connection and listens on the loopback address. The included tests exercise local behavior. They do not reproduce every private grading case.',
      ].join('\n\n') + '\n',
  }
  if (id === '08')
    files['08.3/client.js'] = "export { request, restart } from '../test/client.js'\n"
  return files
}
