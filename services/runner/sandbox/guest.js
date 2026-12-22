// Executed entirely inside QuickJS. Values crossing the boundary are JSON strings.
const rpc = (...args) => {
  const result = JSON.parse(__bridge(JSON.stringify(args)))
  if (result.error) throw Error(result.error)
  return result.value
}
globalThis.console = {
  log: (...items) =>
    rpc('log', items.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ')),
}
globalThis.URLSearchParams = class {
  constructor(input = '') {
    this.pairs = Array.isArray(input) ? input : rpc('params', String(input))
  }
  get(key) {
    return this.pairs.find(([k]) => k === key)?.[1] ?? null
  }
  has(key) {
    return this.pairs.some(([k]) => k === key)
  }
  getAll(key) {
    return this.pairs.filter(([k]) => k === key).map((x) => x[1])
  }
  entries() {
    return this.pairs.values()
  }
  [Symbol.iterator]() {
    return this.entries()
  }
}
globalThis.URL = class {
  constructor(url, base) {
    const { pairs, ...fields } = rpc('url', String(url), base)
    Object.assign(this, fields)
    this.searchParams = new URLSearchParams(pairs)
  }
}
const jobs = [],
  tests = [],
  callbacks = [],
  routes = [],
  tickets = []
const request = (...args) => new Promise((resolve) => jobs.push({ args, resolve }))
const restart = () => request('POST', '/restart')
function equal(a, b) {
  if (Object.is(a, b)) return true
  if (
    !a ||
    !b ||
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]))
  )
}
function assert(pass, message = 'Assertion failed') {
  if (!pass) throw Object.assign(Error(message), { code: 'ERR_ASSERTION' })
}
assert.ok = assert
assert.strictEqual = assert.equal = (a, b, m) =>
  assert(Object.is(a, b), m ?? 'Expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a))
assert.deepStrictEqual = assert.deepEqual = (a, b, m) => assert(equal(a, b), m ?? 'Objects differ')
const test = (name, fn) => tests.push(fn)
const db = {
  exec: (sql) => rpc('sql', 'exec', sql, []),
  prepare: (sql) =>
    Object.fromEntries(
      ['all', 'get', 'run'].map((key) => [key, (...args) => rpc('sql', key, sql, args)]),
    ),
}
const json = ({ limit = '100kb' } = {}) => ({ limit })
const app = {}
for (const method of ['use', 'get', 'post', 'patch', 'delete', 'put', 'all']) {
  app[method] = (...args) => {
    const path = typeof args[0] === 'string' ? args.shift() : null
    routes.push({
      method,
      path,
      handlers: args.map((f) => (typeof f === 'function' ? { index: callbacks.push(f) - 1 } : f)),
    })
    return app
  }
}

const serviceState = Object.create(null)
let repo
function dispatch({ kind, id, data, option }) {
  const fn = globalThis.__handler
  if (kind === 'service')
    return globalThis.__service(fn, data.input, db, serviceState, data.replies)
  if (kind === 'query') return fn(db, option)
  if (kind === 'schema') {
    repo = fn(db)
    return true
  }
  if (kind === 'joined') return repo.all()
  if (kind === 'repo') return fn(db)[data.method](...data.args)
  if (kind === 'close') return fn(db, ...data)
  if (kind === 'config') return fn(data)
  if (kind === 'test')
    return (async () => {
      if (!tests.length) throw Error('Register a test with test(name, callback).')
      try {
        for (const run of tests) await run()
        return { passed: true, assertion: false }
      } catch (e) {
        if (e.code !== 'ERR_ASSERTION') throw e
        return { passed: false, assertion: true, reason: e.message }
      }
    })()
  tickets.splice(0, tickets.length, ...data.tickets)
  if (kind === 'register') {
    routes.length = 0
    const ping = async () => {
      if (option === 'offline') throw Error('offline')
    }
    fn(
      app,
      id === 12
        ? json
        : id === 19
          ? ping
          : id === 20
            ? (key) => tickets.find((t) => t.id === key)
            : tickets,
      { json, nextId: () => tickets.length + 1 },
    )
    return routes
  }
  return (async () => {
    const req = data.req
    req.is = (type) => (req.type === type ? type : false)
    req.get = (key) => req.headers[key.toLowerCase()]
    req.header = req.get
    const operations = []
    const res = { statusCode: 200 }
    for (const method of [
      'setHeader',
      'writeHead',
      'write',
      'end',
      'status',
      'sendStatus',
      'json',
      'send',
      'location',
      'type',
      'set',
      'header',
    ]) {
      res[method] = (...args) => {
        if (method === 'status' || method === 'writeHead') res.statusCode = args[0]
        operations.push([method, ...args])
        return res
      }
    }
    let advance = false,
      asyncRead = false
    const next = () => {
      advance = true
    }
    const extra = {
      file: 'data.txt',
      readFile: async (file) => {
        if (file !== 'data.txt') throw Error('Use the provided file.')
        await Promise.resolve()
        asyncRead = true
        return option
      },
      lookup: async (path) => {
        if (path === '/offline') throw Error('offline')
        return tickets.find((t) => path === '/tickets/' + t.id)
      },
    }
    if (kind === 'callback') await callbacks[data.index](req, res, next)
    else if (id === 13) {
      if (fn.length !== 4) throw Error('Use all four error middleware parameters.')
      await fn(Error('private storage details'), req, res, next)
    } else await fn(req, res, id < 6 ? extra : tickets)
    return { tickets, operations, status: res.statusCode, advance, asyncRead }
  })()
}
globalThis.__kit = { test, assert, request, restart }
globalThis.__work = (input) => {
  globalThis.__out = undefined
  globalThis.__err = undefined
  Promise.resolve()
    .then(() => dispatch(input))
    .then(
      (value) => {
        globalThis.__out = JSON.stringify({ value })
      },
      (e) => {
        globalThis.__err = String(e.message ?? e)
      },
    )
}
globalThis.__pop = () => JSON.stringify(jobs[0]?.args ?? null)
globalThis.__resolve = (value) => jobs.shift().resolve(value)
