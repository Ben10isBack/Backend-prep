// Installed only in the isolated image. Test tooling imports this with repository-owned fixtures.
import http from 'node:http'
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
function database(path, extended = false) {
  const db = new DatabaseSync(path)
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
function wire(app, id, fn, tickets, option, state) {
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
  app.use((err, req, res, next) => res.sendStatus(err.status || 500))
}
function sqlExercise(id, fn, option) {
  const db = id === 15 ? database(':memory:') : new DatabaseSync(':memory:')
  try {
    if (id === 15) {
      db.prepare("INSERT INTO tickets(title,status) VALUES(?,'open'),(?,'open')").run(
        "Sam's fan",
        'Fan',
      )
      return fn(db, option)
    }
    db.exec(
      "PRAGMA foreign_keys=ON; CREATE TABLE equipment(id INTEGER PRIMARY KEY,name TEXT); INSERT INTO equipment VALUES(1,'Fan'),(2,'Lathe')",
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
async function scenario(id, fn, { steps, option }, dir, logs) {
  if (id === 15 || id === 16) return [sqlExercise(id, fn, option)]
  if (id === 18) {
    try {
      return [fn(option ? { PAGE_LIMIT: option } : {})]
    } catch (e) {
      return [e.message]
    }
  }
  const tickets = option === 'empty' ? [] : seed(),
    file = join(dir, 'data.txt'),
    path = join(dir, 'data.sqlite')
  if (id === 4) await writeFile(file, option)
  const state = {}
  if ([17, 22, 23].includes(id)) state.db = database(path, id !== 17)
  const reopen = () => {
    if (state.db) {
      state.db.close()
      state.db = new DatabaseSync(path)
    }
  }
  let server,
    origin,
    asyncRead = false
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
                return readFile(...args)
              },
              lookup: async (path) => {
                if (path === '/offline') throw Error('offline')
                return tickets.find((t) => path === '/tickets/' + t.id)
              },
            }),
          )
          .catch(() => res.destroy())
      })
    else {
      const app = express()
      wire(app, id, fn, tickets, option, state)
      if (id === 23)
        app.post('/restart', (req, res) => {
          reopen()
          res.json({})
        })
      server = http.createServer(app)
    }
    origin = await listen(server)
  }
  try {
    await start()
    if (id === 14 || id === 23) {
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
      if (s.restart) {
        server.close()
        server.closeAllConnections()
        reopen()
        await start()
      }
      const response = await fetch(origin + s.url, {
        method: s.method,
        redirect: 'manual',
        signal: AbortSignal.timeout(1500),
        headers: s.body !== undefined ? { 'content-type': s.type || 'application/json' } : {},
        body: typeof s.body === 'string' ? s.body : JSON.stringify(s.body),
      })
      const json = response.headers.get('content-type')?.includes('application/json')
      const text = await response.text()
      const data = { status: response.status, body: json && text ? JSON.parse(text) : text }
      if (json) data.json = true
      for (const h of ['allow', 'location'])
        if (response.headers.has(h)) data[h] = response.headers.get(h)
      if (id === 4) data.asyncRead = asyncRead
      if (logs.length) data.log = logs.splice(0).join('\n')
      results.push(data)
    }
    return results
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
