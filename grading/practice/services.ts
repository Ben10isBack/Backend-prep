import type { Suite } from './registry.ts'
import type { Scenario } from '../../packages/contracts/index.ts'
import { request } from '../node-js/intermediate/spec.ts'

function rows(c: Scenario) {
  return (c.steps[0].body as { args: unknown[] }).args
}
function replace(c: Scenario, schema: string, records: ReturnType<typeof request>[]) {
  c.schema = schema
  c.steps = records.map((r) => r.step)
  c.expected = records.map((r) => r.expected)
}
function examples(s: Suite) {
  s.cases
    .filter((c) => c.sample)
    .forEach((c, i) => {
      s.starter.examples[i].input = c.steps
        .map(
          (x) =>
            (x.restart ? 'Restart → ' : '') + x.method + ' ' + x.url + ' ' + JSON.stringify(x.body),
        )
        .join('\n')
      s.starter.examples[i].output = c.expected
        .map((v) => {
          const r = v as { status: number; body: unknown; location?: string }
          return (
            r.status + (r.location ? ' Location ' + r.location : '') + ' ' + JSON.stringify(r.body)
          )
        })
        .join('\n')
    })
}
function web(s: Suite) {
  const lists = s.id === '003'
  const sql = lists
    ? 'CREATE TABLE lists(id INTEGER PRIMARY KEY, books TEXT NOT NULL)'
    : 'CREATE TABLE favorites(id INTEGER PRIMARY KEY, user INTEGER, article INTEGER, UNIQUE(user,article))'
  s.revision = 2
  s.starter.instructions = lists
    ? 'Handle POST /lists. Accept {books} containing a nonempty array of distinct positive integers. Store the compact JSON array in lists.books, preserving order. Return {status:201,headers:{location:"/lists/1"},body:{id:1}} with the assigned ID. On invalid input return {status:400,body:{error:"Invalid books"}} without a Location header or a write.'
    : 'Handle POST /favorites with {user,article}. Insert a new pair or retrieve the existing one. Return {status:200,body:{id}}. A restart discards all JavaScript state and reopens the same database.'
  s.starter.constraints = [
    sql,
    'Export default function handle(input, {db}). Use db.prepare(sql).run(...values) for writes and .get(...values) for one row. Bind values with ? placeholders. IDs begin at 1. Tables start empty for each example.',
    lists
      ? 'run returns lastInsertRowid. Rejections consume no IDs.'
      : 'User and article IDs are positive integers. Do not change previous IDs.',
  ]
  s.starter.files = {
    'handler.js':
      'export default function handle(input, {db}) {\n  // Return {status, body, headers?}.\n}\n',
  }
  s.reference = {
    'handler.js': lists
      ? `export default function handle({books}, {db}) {
  if (!Array.isArray(books) || !books.length ||
      !books.every(n => Number.isInteger(n) && n > 0) ||
      new Set(books).size !== books.length)
    return { status: 400, body: {error: 'Invalid books'} }
  const result = db.prepare('INSERT INTO lists(books) VALUES (?)')
    .run(JSON.stringify(books))
  const id = result.lastInsertRowid
  return { status: 201, headers: {location: '/lists/' + id}, body: {id} }
}`
      : `export default function handle({user, article}, {db}) {
  db.prepare('INSERT OR IGNORE INTO favorites(user,article) VALUES (?,?)')
    .run(user,article)
  const row = db.prepare('SELECT id FROM favorites WHERE user=? AND article=?')
    .get(user,article)
  return {status:200, body:row}
}`,
  }
  delete s.adapt
  for (const c of s.cases) {
    const inputs = [...(rows(c)[0] as (number[] | null)[])]
    const records: ReturnType<typeof request>[] = []
    const saved: { id: number; books?: string; user?: number; article?: number }[] = []
    let restart = false
    if (!inputs.some((x) => x !== null))
      inputs.push(...(lists ? [[9], [9, 9]] : [[5, 8], null, [5, 8]]))
    for (const item of inputs) {
      if (!lists && !item) {
        restart = true
        continue
      }
      const input = lists ? { books: item } : { user: item![0], article: item![1] }
      let status = 200,
        location: string | null = null,
        body: object
      if (lists) {
        if (
          !item?.length ||
          new Set(item).size !== item.length ||
          item.some((n) => !Number.isInteger(n) || n <= 0)
        ) {
          status = 400
          body = { error: 'Invalid books' }
        } else {
          const id = saved.length + 1
          saved.push({ id, books: JSON.stringify(item) })
          status = 201
          body = { id }
          location = '/lists/' + id
        }
      } else {
        const [user, article] = item!
        let record = saved.find((r) => r.user === user && r.article === article)
        if (!record) {
          record = { id: saved.length + 1, user, article }
          saved.push(record)
        }
        body = { id: record.id }
      }
      const r = request(input, status, body, {
        inspect: 'SELECT * FROM ' + (lists ? 'lists' : 'favorites') + ' ORDER BY id',
        rows: [...saved],
        restart,
      })
      r.step.url = lists ? '/lists' : '/favorites'
      if (lists) Object.assign(r.expected, { location })
      records.push(r)
      restart = false
    }
    replace(c, sql, records)
  }
  examples(s)
}

const schema = 'CREATE TABLE checkpoint(id INTEGER PRIMARY KEY, data TEXT NOT NULL);'
function checkpoint(s: Suite) {
  const order = s.id === '034'
  if (!order) {
    s.revision = 2
    s.starter.instructions =
      'Process one chunk of [entity, version, delta] events per POST. Export solve(events, states). Mutate the supplied states object so a JSON checkpoint can restore it after each restart. Return [entity,currentVersion,total] for each event. Start at version 0 and total 0. Ignore duplicates, buffer gaps and apply consecutive versions in order.'
    s.starter.constraints = [
      'The first states object is empty. Use JSON-compatible values for both totals and pending deltas.',
      'Entity IDs are single lowercase letters. The first occurrence of each version wins. The helper expects {v,total,wait} per entity.',
    ]
    s.starter.files['solution.js'] =
      "import {helper} from './helpers.js'\nexport default function solve(events, states) {\n  // Update states and return one result per event.\n}"
    s.reference['solution.js'] = s.reference['solution.js']
      .replace('solve(events)', 'solve(events, states)')
      .replace('let states = {}', '')
      .replace(/if \(!e\) \{[^}]*\}/, '')
  } else {
    s.starter.instructions =
      'Handle a batch of POST /orders requests using createOrder(db,request). The adapter queues synchronous transaction callbacks and persists state to SQLite. Return the original ID on replay. Store {buyer,key,quantity,id} in creation order. Examples show each batch and its resulting state.'
    s.starter.constraints.push(
      'Each request is [buyer,key,quantity] in the example and a named object in createOrder. Use one transaction per request. Return {error:"Conflict"} in the body on 409.',
    )
  }
  s.adapt = (files) => ({
    ...files,
    'handler.js': order
      ? `import {createOrder} from './orders.js'
 export default async function({requests},{db}){
 let queue=Promise.resolve(),writes=0
 const read=()=>JSON.parse(db.prepare('SELECT data FROM checkpoint WHERE id=1').get().data)
 const ledger={transaction(fn){
 const run=queue.then(()=>{db.exec('BEGIN');try{
 const state=read(),result=fn(state)
 if(result?.then)throw Error('Use a synchronous callback')
 db.prepare('UPDATE checkpoint SET data=? WHERE id=1').run(JSON.stringify(state))
 db.exec('COMMIT');writes++;return result
 }catch(e){db.exec('ROLLBACK');throw e}})
 queue=run.catch(()=>{});return run}}
 const results=await Promise.all(requests.map(([buyer,key,quantity])=>createOrder(ledger,{buyer,key,quantity})))
 if(writes!==requests.length)throw Error('Use one transaction per request.')
 return {status:200,body:{results,...read()}}
 }`
      : `import solve from './solution.js'
 export default async function({events},{db}){
 const states=JSON.parse(db.prepare('SELECT data FROM checkpoint WHERE id=1').get().data)
 const body=await solve(events,states)
 db.prepare('UPDATE checkpoint SET data=? WHERE id=1').run(JSON.stringify(states))
 return {status:200,body}
 }`,
  })
  for (const c of s.cases) {
    const args = rows(c)
    const records: ReturnType<typeof request>[] = []
    if (order) {
      const [stock, requests, split] = args as [number, [number, string, number][], number?]
      let left = stock
      const orders: { id: number; buyer: number; key: string; quantity: number }[] = []
      const results = (c.expected[0] as { body: { results: { status: number }[] } }).body.results
      const groups = split ? [requests.slice(0, split), requests.slice(split)] : [requests]
      let offset = 0
      for (const group of groups) {
        const batch = results.slice(offset, offset + group.length)
        group.forEach(([buyer, key, quantity], j) => {
          if (batch[j].status === 201) {
            left -= quantity
            orders.push({ buyer, key, quantity, id: orders.length + 1 })
          }
        })
        const r = request(
          { requests: group },
          200,
          { results: batch, orders: [...orders], stock: left },
          { restart: offset > 0 },
        )
        r.step.url = '/orders'
        records.push(r)
        offset += group.length
      }
      replace(
        c,
        schema + "INSERT INTO checkpoint VALUES(1,'" + JSON.stringify({ stock, orders: [] }) + "')",
        records,
      )
      c.rule += ' Verify persisted stock and replayed order IDs.'
    } else {
      const expected = (c.expected[0] as { body: unknown[] }).body
      let chunk: unknown[] = [],
        output: unknown[] = []
      function flush() {
        if (!chunk.length) return
        records.push(request({ events: chunk }, 200, output, { restart: records.length > 0 }))
        chunk = []
        output = []
      }
      ;(args[0] as unknown[]).forEach((event, i) => {
        if (event === null) flush()
        else {
          chunk.push(event)
          output.push(expected[i])
        }
      })
      flush()
      replace(c, schema + "INSERT INTO checkpoint VALUES(1,'{}')", records)
    }
  }
  examples(s)
  if (order)
    s.starter.examples.forEach((x, i) => {
      x.input =
        'Initial stock ' + JSON.parse(s.cases[i].schema!.split("'")[1]).stock + '\n' + x.input
    })
}
export function upgrade(s: Suite) {
  if (['003', '028'].includes(s.id)) web(s)
  if (['034', '039'].includes(s.id)) checkpoint(s)
}
