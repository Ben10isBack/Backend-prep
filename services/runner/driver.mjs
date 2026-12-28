// Shared fixtures for trusted Node controls and sandboxed JavaScript callbacks.
import http from 'node:http'
import { invokeService } from './service.mjs'
import { DatabaseSync } from 'node:sqlite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { once } from 'node:events'
import { Worker } from 'node:worker_threads'
import express from 'express'

const seed = () => [
  { id: 1, title: 'Fan', status: 'open' },
  { id: 2, title: 'Lamp', status: 'closed' },
  { id: 3, title: 'Iron', status: 'open' },
]
function database(path, extended = false, DB = DatabaseSync) {
  const db = new DB(path)
  const fields = extended ? ', resolution TEXT' : ''
  db.exec('CREATE TABLE tickets(id INTEGER PRIMARY KEY,title TEXT,status TEXT' + fields + ')')
  for (const row of seed())
    db.prepare('INSERT INTO tickets(id,title,status) VALUES(?,?,?)').run(...Object.values(row))
  return db
}

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return 'http://127.0.0.1:' + server.address().port
}
function wire(app, id, fn, tickets, option, state, adapter) {
  const row = (id) => tickets.find((t) => t.id === id)
  const route = (req, res) => fn(req, res, tickets)
  const url = '/tickets/:id'
  if (id === 6) fn(app, tickets)
  if (id === 7) app.get(url, route)
  if (id === 8) app.get('/tickets', route)
  if (id === 9) fn(app, tickets, { json: express.json, nextId: () => tickets.length + 1 })
  if (id === 12) {
    fn(app, express.json)
    app.post('/tickets', (req, res) => {
      tickets.push(req.body)
      res.sendStatus(201)
    })
  }
  if (id === 13) {
    app.post('/tickets', (req, res, next) => {
      req.id = option
      next(Error('private storage details'))
    })
    app.use(fn)
  }
  if (id === 19)
    fn(app, async () => {
      if (option === 'offline') throw Error('offline')
    })
  if (id === 20) fn(app, row)
  app.use(express.json({ limit: '1kb' }))
  if (id === 24) app.post('/deliveries', route)
  if (id === 10) app.patch(url, route)
  if (id === 11) app.delete(url, route)
  if (id === 21) app.post(url + '/close', route)
  if ([17, 22, 23].includes(id)) {
    const db = () => state.db
    const repo = () => fn(db())
    const lookup = (id) => db().prepare('SELECT * FROM tickets WHERE id=?').get(id)
    app.post('/tickets', (req, res) => {
      const info =
        id === 17
          ? repo().create(req.body.title)
          : db().prepare("INSERT INTO tickets(title,status) VALUES(?,'open')").run(req.body.title)
      res.status(201).json(lookup(info.lastInsertRowid))
    })
    app.patch(url, (req, res) => {
      repo().edit(Number(req.params.id), req.body.title)
      res.json(lookup(req.params.id))
    })
    app.delete(url, (req, res) => {
      repo().remove(Number(req.params.id))
      res.status(204).end()
    })
    app.post(url + '/close', (req, res) => {
      const key = Number(req.params.id),
        text = req.body.resolution
      const changed =
        id === 22
          ? fn(db(), key, text)
          : db()
              .prepare(
                "UPDATE tickets SET status='closed',resolution=? WHERE id=? AND status='open'",
              )
              .run(text, key).changes
      if (!changed && option === 'bad')
        db().prepare('UPDATE tickets SET resolution=? WHERE id=?').run(text, key)
      const ticket = lookup(key)
      if (ticket?.resolution === null) delete ticket.resolution
      res.status(!ticket ? 404 : changed ? 200 : 409).json(ticket)
    })
    app.get('/tickets', (req, res) =>
      res.json(db().prepare('SELECT * FROM tickets ORDER BY id').all()),
    )
    app.get(url, (req, res) => res.json(lookup(req.params.id)))
  } else if ([9, 10, 11, 12, 14, 21].includes(id)) {
    if (id === 14)
      app.patch(url, (req, res) => {
        if (option === 'bad') row(1).title = req.body.title
        res.sendStatus(400)
      })
    app.get('/tickets', (req, res) => res.json(tickets))
    app.get(url, (req, res) => res.json(row(Number(req.params.id))))
  }
  app.use((req, res) => res.sendStatus(404))
  app.use((err, req, res, _next) => {
    if (adapter && !err.status) adapter.error = err
    if (!res.destroyed && !res.headersSent) res.sendStatus(err.status || 500)
  })
}
function sqlExercise(id, fn, option, DB) {
  const db = id === 15 ? database(':memory:', false, DB) : new DB(':memory:')
  try {
    if (id === 15) {
      db.prepare("INSERT INTO tickets(title,status) VALUES(?,'open'),(?,'open')").run(
        "Sam's fan",
        'Fan',
      )
      return fn(db, option)
    }
    db.exec(
      (DB === DatabaseSync ? 'PRAGMA foreign_keys=ON; ' : '') +
        "CREATE TABLE equipment(id INTEGER PRIMARY KEY,name TEXT); INSERT INTO equipment VALUES(1,'Fan'),(2,'Lathe')",
    )
    const q = fn(db)
    db.exec("INSERT INTO tickets VALUES(1,2,'open')")
    if (option === 'join') return q.all()
    try {
      db.exec(
        option === 'key'
          ? "INSERT INTO tickets VALUES(2,9,'open')"
          : "INSERT INTO tickets VALUES(2,1,'lost')",
      )
      return false
    } catch (e) {
      return e.message.includes(option === 'key' ? 'FOREIGN KEY' : 'CHECK')
    }
  } finally {
    db.close()
  }
}
export async function scenario(id, fn, { steps, option, schema }, dir, logs, adapter) {
  const DB = adapter?.Database ?? DatabaseSync
  if (id === 15 || id === 16) return [sqlExercise(id, fn, option, DB)]
  if (id === 18) {
    try {
      const value = fn(option ? { PAGE_LIMIT: option } : {})
      if (typeof value === 'object') throw Error('Return a numeric page limit or throw an error.')
      return [value]
    } catch (e) {
      if (e.message !== 'Invalid PAGE_LIMIT') throw e
      return [{ throws: e.message }]
    }
  }
  const tickets = option === 'empty' ? [] : seed(),
    file = join(dir, 'data.txt'),
    path = join(dir, 'data.sqlite')
  const intermediate = typeof id === 'string'
  const serviceState = Object.create(null)
  let currentStep, calls
  if (id === 4 && !adapter) await writeFile(file, option)
  if (adapter) adapter.tickets = tickets
  const state = {}
  if (schema) {
    state.db = new DB(path)
    state.db.exec(schema)
  }
  if ([17, 22, 23].includes(id)) state.db = database(path, id !== 17, DB)
  const reopen = () => {
    if (state.db) {
      state.db.close()
      state.db = new DB(path)
    }
  }
  let server,
    origin,
    asyncRead = false
  let fault
  async function start() {
    if (id < 6)
      server = http.createServer((req, res) => {
        Promise.resolve()
          .then(() =>
            fn(req, res, {
              file,
              readFile: async (...args) => {
                await new Promise((r) => setTimeout(r, 10))
                asyncRead = true
                return adapter ? option : readFile(...args)
              },
              lookup: async (path) => {
                if (path === '/offline') throw Error('offline')
                return tickets.find((t) => path === '/tickets/' + t.id)
              },
            }),
          )
          .catch((e) => {
            fault = e
            res.destroy()
          })
      })
    else {
      const app = express()
      if (id === 23)
        app.post('/restart', (req, res) => {
          reopen()
          res.json({})
        })
      if (intermediate) {
        app.disable('etag')
        app.use(express.json({ limit: '16kb' }))
        app.post(/.*/, async (req, res) => {
          try {
            const result = adapter
              ? await fn(req.body, state.db, currentStep.replies ?? [])
              : await invokeService(fn, req.body, state.db, serviceState, currentStep.replies ?? [])
            if (
              !result ||
              !Array.isArray(result.calls) ||
              !Number.isInteger(result.response?.status) ||
              result.response.status < 200 ||
              result.response.status > 599
            )
              throw Error('Invalid service response.')
            calls = result.calls
            const { status, body, headers } = result.response
            for (const [k, v] of Object.entries(headers ?? {})) {
              if (
                !/^(?:location|etag|retry-after|access-control-allow-origin|access-control-allow-credentials|vary|cache-control|x-request-id)$/i.test(
                  k,
                ) ||
                typeof v !== 'string'
              )
                throw Error('Unsupported header. Use the specified header with a string value.')
              res.setHeader(k, v)
            }
            res.status(status).json(body)
          } catch (error) {
            fault = error
            res.destroy()
          }
        })
      } else wire(app, id, fn, tickets, option, state, adapter)
      server = http.createServer(app)
    }
    if (adapter) {
      const handler = server.listeners('request')[0]
      server.removeAllListeners('request')
      server.on('request', (req, res) => {
        if (req.headers['x-trail-job'] !== adapter.nonce) return res.writeHead(403).end()
        delete req.headers['x-trail-job']
        handler(req, res)
      })
    }
    origin = await listen(server)
  }
  try {
    await start()
    if (id === 14 || id === 23) {
      if (adapter) return [await adapter.test(origin)]
      const client = `export async function request(method,url,data){
    const r=await fetch("${origin}"+url,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})
    return {status:r.status,body:await r.json().catch(()=>null)}
   }
   export const restart=()=>request("POST","/restart")`
      await writeFile(join(dir, 'client.js'), client)
      const worker = new Worker(new URL('./regression.mjs', import.meta.url), {
        workerData: join(dir, 'service.test.js'),
      })
      try {
        return [await once(worker, 'message').then(([result]) => result)]
      } finally {
        await worker.terminate()
      }
    }
    const results = []
    for (const s of steps) {
      currentStep = s
      if (s.restart) {
        server.close()
        server.closeAllConnections()
        reopen()
        if (adapter?.reload) fn = adapter.reload()
        await start()
      }
      const response = await fetch(origin + s.url, {
        method: s.method,
        redirect: 'manual',
        signal: AbortSignal.timeout(adapter?.loopbackMs ?? 1500),
        headers: {
          ...(adapter ? { 'x-trail-job': adapter.nonce } : {}),
          ...(s.body !== undefined ? { 'content-type': s.type || 'application/json' } : {}),
        },
        body: typeof s.body === 'string' ? s.body : JSON.stringify(s.body),
      })
      if (adapter?.error) throw adapter.error
      const type = response.headers.get('content-type')
      const json = /^application\/json(?:\s*;|$)/i.test(type || '')
      const text = await response.text()
      const data = { status: response.status, body: json && text ? JSON.parse(text) : text }
      if (type) data.contentType = type
      if (json) data.json = true
      for (const h of ['allow', 'location'])
        if (response.headers.has(h)) data[h] = response.headers.get(h)
      if (intermediate) {
        if (id === 'practice/003') data.location = response.headers.get('location')
        const headers = {}
        for (const h of [
          'etag',
          'retry-after',
          'access-control-allow-origin',
          'access-control-allow-credentials',
          'vary',
          'cache-control',
          'x-request-id',
        ])
          if (response.headers.has(h)) headers[h] = response.headers.get(h)
        data.headers = headers
        data.calls = calls
        if (s.inspect) {
          const rows = state.db.prepare(s.inspect).all()
          if (s.inspect.startsWith('EXPLAIN QUERY PLAN'))
            data.indexed =
              rows.some((r) => /SEARCH .*INDEX/.test(r.detail)) &&
              !rows.some((r) => /TEMP B-TREE/.test(r.detail))
          else data.rows = rows
        }
      }
      if (id === 4) data.asyncRead = asyncRead
      if (logs.length) data.log = logs.splice(0).join('\n')
      results.push(data)
    }
    return results
  } catch (e) {
    throw fault ?? adapter?.error ?? e
  } finally {
    server?.close()
    server?.closeAllConnections()
    state.db?.close()
  }
}
export async function exercise({ id, files, cases }, root) {
  const output = []
  for (const [n, entry] of cases.entries()) {
    const dir = join(root, String(n))
    await mkdir(dir)
    await writeFile(join(dir, 'package.json'), '{"type":"module"}')
    for (const [name, source] of Object.entries(files)) await writeFile(join(dir, name), source)
    const log = console.log,
      logs = []
    console.log = (...args) => logs.push(args.join(' '))
    try {
      const fn = files['handler.js']
        ? (await import(pathToFileURL(join(dir, 'handler.js')).href)).default
        : null
      output.push(await scenario(id, fn, entry, dir, logs))
    } catch (e) {
      output.push([
        { error: String(e.message).slice(0, 240).replaceAll(dir, 'lesson').replaceAll('\\', '/') },
      ])
    } finally {
      console.log = log
    }
  }
  return output
}
