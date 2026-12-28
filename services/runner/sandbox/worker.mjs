import { parentPort, workerData } from 'node:worker_threads'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core'
import variant from '@jitl/quickjs-wasmfile-release-sync'
import express from 'express'
import { scenario } from '../driver.mjs'

const { id, files, cases } = workerData
const source = readFileSync(new URL('./guest.js', import.meta.url), 'utf8')
const Q = await newQuickJSWASMModuleFromVariant(variant)
// Prevent SQLite diagnostic logging of user SQL in API logs.
console.warn = console.error = () => {}
const Database =
  cases.some((c) => c.schema) || [15, 16, 17, 22, 23].includes(id)
    ? await (await import('./sqlite.mjs')).openEngine(id)
    : undefined
// Keep per-case and aggregate execution budgets independent of host contention.
// The parent also terminates the whole worker on a fixed wall-clock deadline.
function elapsed() {
  if (!workerData.hosted || typeof process.threadCpuUsage !== 'function') return performance.now()
  const { user, system } = process.threadCpuUsage()
  return (user + system) / 1000
}
const end = elapsed() + 2700
const timeout = 'Time limit reached. Check loops and unresolved promises.'
function bounded(s, max = 32768) {
  if (typeof s !== 'string' || Buffer.byteLength(s) > max)
    throw Error('Output limit reached. Shorten responses or logs.')
  return s
}
const builtin = {
  'node:test': 'export default __kit.test;export const test=__kit.test',
  'node:assert/strict':
    'export default __kit.assert;export const {equal,deepEqual,strictEqual,deepStrictEqual,ok}=__kit.assert',
  'node:assert': 'export default __kit.assert; export const strict=__kit.assert',
  'node:url': 'export const {URL,URLSearchParams}=globalThis',
  'client.js': 'export const {request,restart}=__kit',
  'node:fs':
    'export function readFileSync(){throw Error("Synchronous reads block other requests. Use the supplied readFile promise.")}',
}
function bridge(ctx, logs, state) {
  let remaining = 250,
    logBytes = 0
  const op = (kind, a, b, args) => {
    if (--remaining < 0) throw Error('Too many helper calls.')
    if (kind === 'log') {
      if ((logBytes += bounded(a, 4096).length) > 4096) throw Error('Log limit reached.')
      logs.push(a)
    } else if (kind === 'params') return Array.from(new URLSearchParams(String(a)))
    else if (kind === 'url') {
      const u = new URL(String(a), b == null ? undefined : String(b))
      return {
        pathname: u.pathname,
        search: u.search,
        href: u.href,
        origin: u.origin,
        host: u.host,
        pairs: Array.from(u.searchParams),
      }
    } else if (kind === 'sql' && state.db) {
      bounded(b, 4096)
      if (
        !Array.isArray(args) ||
        args.length > 64 ||
        !args.every((v) => v === null || ['number', 'string'].includes(typeof v))
      )
        throw Error('Bind scalar values only.')
      if (a === 'exec') {
        state.db.exec(b)
        return
      }
      if (['all', 'get', 'run'].includes(a)) return state.db.prepare(b)[a](...args)
      throw Error('Unknown statement method.')
    } else throw Error('Unavailable helper.')
  }
  const f = ctx.newFunction('__bridge', (value) => {
    try {
      if (!value || ctx.typeof(value) !== 'string') throw Error('Expected JSON.')
      const args = JSON.parse(bounded(ctx.getString(value), 16384))
      if (!Array.isArray(args) || args.length > 4) throw Error('Invalid call.')
      return ctx.newString(bounded(JSON.stringify({ value: op(...args) })))
    } catch (e) {
      return ctx.newString(JSON.stringify({ error: String(e.message).slice(0, 160) }))
    }
  })
  ctx.setProp(ctx.global, '__bridge', f)
  f.dispose()
}
function engine(ctx, entry, logs) {
  const state = {}
  const rt = ctx.runtime
  const until = Math.min(end, elapsed() + 600)
  rt.setMemoryLimit(12 * 1024 * 1024)
  rt.setMaxStackSize(384 * 1024)
  rt.setInterruptHandler(() => elapsed() >= until)
  rt.setModuleLoader((name) => {
    if (Object.hasOwn(files, name)) return files[name]
    if (Object.hasOwn(builtin, name)) return builtin[name]
    throw Error('Unavailable import ' + name + '. Check the file name and named exports.')
  })
  function check(result, read = false) {
    if (result.error) {
      const err = result.error
      let msg
      try {
        msg = ctx.getProp(err, 'message').consume((v) => ctx.getString(v))
        const name = ctx.getProp(err, 'name').consume((v) => ctx.getString(v))
        if (name === 'SyntaxError') msg = 'Syntax error · ' + msg
      } finally {
        err.dispose()
      }
      throw Error(elapsed() >= until || msg === 'interrupted' ? timeout : msg)
    }
    if (typeof result.value === 'number') return result.value
    return result.value.consume((h) =>
      read && ctx.typeof(h) === 'string' ? bounded(ctx.getString(h)) : undefined,
    )
  }
  const evaluate = (src, read = false) =>
    check(ctx.evalCode(src, 'work.js', { type: 'global' }), read)
  function flush() {
    do {
      if (elapsed() >= until) throw Error(timeout)
    } while (check(rt.executePendingJobs(64)) === 64)
  }
  bridge(ctx, logs, state)
  evaluate(source)
  if (typeof id === 'string') {
    const helper = readFileSync(new URL('../service.mjs', import.meta.url), 'utf8')
    check(
      ctx.evalCode(helper + '\nglobalThis.__service=invokeService', 'service.mjs', {
        type: 'module',
      }),
    )
  }
  const main =
    files['handler.js'] !== undefined
      ? 'import handler from "./handler.js";globalThis.__handler=handler'
      : 'import "./service.test.js"'
  check(ctx.evalCode(main, 'main.js', { type: 'module' }))
  flush()
  const adapter = { Database, loopbackMs: workerData.hosted ? 6000 : undefined, nonce: randomUUID(), error: null }
  const run = (kind, data, db) => {
    state.db = db
    evaluate('__work(' + JSON.stringify({ kind, data, option: entry.option, id }) + ')')
    flush()
    return result()
  }
  function result() {
    const error = evaluate('__err', true)
    if (error !== undefined) throw Error(error || 'Handler threw an error.')
    const out = evaluate('__out', true)
    if (out !== undefined) return JSON.parse(out)
  }
  const sync = (kind, data, db) => {
    const output = run(kind, data, db)
    if (!output) throw Error('The operation did not finish. Check your promises.')
    return output.value
  }
  adapter.test = async (origin) => {
    let output = run('test')
    for (let n = 0; n < 20 && !output; n++) {
      const args = JSON.parse(evaluate('__pop()', true))
      if (!Array.isArray(args)) throw Error('Unresolved promise in test.')
      const [method, url, data] = args
      if (
        !['GET', 'POST', 'PATCH', 'DELETE'].includes(method) ||
        typeof url !== 'string' ||
        !/^\/(?:tickets(?:\/\d+(?:\/close)?)?|restart)$/.test(url)
      )
        throw Error('Use a workshop ticket path.')
      const response = await fetch(origin + url, {
        method,
        headers: { 'content-type': 'application/json', 'x-trail-job': adapter.nonce },
        redirect: 'error',
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(adapter.loopbackMs ?? 500),
      })
      const value = { status: response.status, body: await response.json().catch(() => null) }
      evaluate('__resolve(' + JSON.stringify(value) + ')')
      flush()
      output = result()
    }
    if (!output) throw Error('Test request limit reached.')
    return output.value
  }
  function respond(req, res, tickets = [], next, index) {
    try {
      const data = {
        req: {
          method: req.method,
          url: req.url,
          path: req.path,
          params: req.params,
          query: req.query,
          body: req.body,
          id: req.id,
          headers: req.headers,
          type: req.headers['content-type']?.split(';')[0],
        },
        tickets,
        index,
      }
      const out = sync(index === undefined ? 'request' : 'callback', data)
      if (!Array.isArray(out.tickets) || out.tickets.length > 100)
        throw Error('Invalid ticket collection.')
      tickets.splice(0, tickets.length, ...out.tickets)
      if (!Number.isInteger(out.status) || out.status < 200 || out.status > 599)
        throw Error('Choose a valid final HTTP status.')
      res.statusCode = out.status
      if (!Array.isArray(out.operations) || out.operations.length > 64)
        throw Error('Too many response operations.')
      const methods = [
        'status',
        'sendStatus',
        'writeHead',
        'write',
        'end',
        'setHeader',
        'set',
        'header',
        'json',
        'send',
        'location',
        'type',
      ]
      const header = (key, value) => {
        if (
          typeof key !== 'string' ||
          !/^(?:content-type|location|allow|x-[\w-]+|cache-control)$/i.test(key) ||
          typeof value !== 'string'
        )
          throw Error('Use a supported response header and string value.')
        res.setHeader(key, value)
      }
      let finished = false
      for (const [method, a, b, c] of out.operations) {
        if (!methods.includes(method)) throw Error('Unsupported response method.')
        if (finished) throw Error('Response already ended. Return after sending it.')
        if (['setHeader', 'set', 'header'].includes(method)) {
          if (a && typeof a === 'object') {
            for (const [k, v] of Object.entries(a)) header(k, v)
          } else header(a, b)
        } else if (method === 'writeHead') {
          const headers = typeof b === 'string' ? c : b
          if (headers) for (const [k, v] of Object.entries(headers)) header(k, v)
          res.writeHead(a)
        } else {
          if (method === 'write' || method === 'end') {
            if (a != null && typeof a !== 'string') throw Error('Send text or use JSON.stringify.')
            res[method](a)
          } else res[method](a)
          if (['end', 'send', 'sendStatus', 'json'].includes(method)) finished = true
        }
      }
      if (out.advance && next && !finished) return next()
      if (!finished)
        throw Error('Response still open. Call res.end(), send a response or call next().')
      if (id === 4) adapter.asyncRead = out.asyncRead
    } catch (e) {
      adapter.error = e
      if (!res.writableEnded) res.destroy()
      throw e
    }
  }
  function register(app, tickets) {
    if (!Array.isArray(tickets)) tickets = adapter.tickets
    const routes = sync('register', { tickets })
    if (!Array.isArray(routes) || routes.length > 16) throw Error('Too many routes.')
    for (const { method, path, handlers } of routes) {
      if (
        !['use', 'get', 'post', 'put', 'patch', 'delete', 'all'].includes(method) ||
        !Array.isArray(handlers) ||
        handlers.length > 8
      )
        throw Error('Invalid route.')
      if (path !== null && (typeof path !== 'string' || !/^\/[a-z0-9_:/-]{0,80}$/i.test(path)))
        throw Error('Use a simple route path.')
      const middleware = handlers.map(({ limit, index }) => {
        if (Number.isInteger(index))
          return (req, res, next) => respond(req, res, tickets, next, index)
        if (
          (typeof limit === 'string' && /^\d{1,4}(?:kb|mb|b)?$/i.test(limit)) ||
          Number.isInteger(limit)
        )
          return express.json({ limit })
        throw Error('Use json({limit:"1kb"}) or a handler.')
      })
      app[method](...(path === null ? [] : [path]), ...middleware)
    }
  }
  if (typeof id === 'string')
    adapter.fn = (input, db, replies) => sync('service', { input, replies }, db)
  else if ([6, 9, 12, 19, 20].includes(id)) adapter.fn = register
  else if (id === 13) adapter.fn = (err, req, res, next) => respond(req, res, [], next)
  else if (id === 15) adapter.fn = (db) => sync('query', null, db)
  else if (id === 16)
    adapter.fn = (db) => {
      sync('schema', null, db)
      return { all: () => sync('joined', null, db) }
    }
  else if (id === 17)
    adapter.fn = (db) =>
      Object.fromEntries(
        ['create', 'edit', 'remove'].map((method) => [
          method,
          (...args) => sync('repo', { method, args }, db),
        ]),
      )
  else if (id === 18) adapter.fn = (env) => sync('config', env)
  else if (id === 22) adapter.fn = (db, ...args) => sync('close', args, db)
  else adapter.fn = (req, res, tickets) => respond(req, res, id < 6 ? adapter.tickets : tickets)
  return adapter
}
const results = []
for (const [n, entry] of cases.entries()) {
  let ctx = Q.newContext()
  try {
    const logs = []
    const adapter = engine(ctx, entry, logs)
    if (typeof id === 'string' && id.startsWith('practice/'))
      adapter.reload = () => {
        const old = ctx
        ctx = Q.newContext()
        old.dispose()
        return engine(ctx, entry, logs).fn
      }
    const actual = await scenario(id, adapter.fn, entry, 'case' + n, logs, adapter)
    if (adapter.error) throw adapter.error
    if (id === 4) for (const item of actual) item.asyncRead = adapter.asyncRead
    results.push(actual)
  } catch (e) {
    const msg = String(e.message || 'Execution failed. Check your handler.').slice(0, 240)
    if (
      /time limit|interrupt|syntax error|out of memory|output limit/i.test(msg) ||
      elapsed() >= end
    ) {
      parentPort.postMessage({
        error:
          elapsed() >= end || /interrupt/i.test(msg)
            ? timeout
            : /out of memory/i.test(msg)
              ? 'Out of memory. Reduce large arrays or strings.'
              : msg,
      })
      break
    }
    results.push([{ error: msg }])
  } finally {
    ctx.dispose()
  }
}
if (results.length === cases.length) {
  if (Buffer.byteLength(JSON.stringify(results)) > 32768)
    parentPort.postMessage({ error: 'Output limit reached.' })
  else parentPort.postMessage({ results })
}
