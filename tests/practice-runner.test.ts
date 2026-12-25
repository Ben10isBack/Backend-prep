import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { createApp } from '../apps/api/server.ts'
import { groupsSuite } from '../grading/practice/groups.ts'
import { executePractice } from '../grading/practice/execute.ts'
import { request, check } from '../grading/node-js/intermediate/spec.ts'

test('practice HTTP endpoint isolates examples, grades submissions and conceals hidden data', async (t) => {
  const server = createApp().listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/practice/'
  const problem = await (await fetch(base + '001')).json()
  assert.equal(problem.examples.length, 3)
  assert.doesNotMatch(JSON.stringify(problem), /Zulu|reference|cases/)
  async function send(
    mode: string,
    source = groupsSuite.reference['handler.js'],
    extra = {},
    status = 200,
  ) {
    const response = await fetch(base + 'attempt', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: '001',
        revision: 1,
        sample: 0,
        mode,
        files: { 'handler.js': source },
        ...extra,
      }),
    })
    const body = await response.json()
    assert.equal(response.status, status, JSON.stringify(body).slice(0, 200))
    return body
  }
  await send('run', undefined, { revision: 9 }, 400)
  await send('submit', undefined, { id: '002' }, 400)
  await send('submit', undefined, { files: {} }, 400)
  const run = await send('run', undefined, { sample: 1 })
  assert.equal(run.results.length, 1)
  assert.equal(run.results[0].ok, true)
  assert.equal(run.passed, false)
  const pass = await send('submit', undefined, { cases: [] })
  assert.equal(pass.results.length, 9)
  assert.equal(pass.passed, true, JSON.stringify(pass.results))
  const wrong = await send(
    'submit',
    groupsSuite.reference['handler.js'].replace(
      'return {status:200',
      'if(groups.some(g=>g.name==="Zulu"))throw Error("Zulu"); return {status:200',
    ),
  )
  assert.equal(wrong.passed, false)
  assert.ok(wrong.results.slice(0, 3).every((r: { ok: boolean }) => r.ok))
  for (const r of wrong.results.slice(3))
    assert.deepEqual(Object.keys(r).sort(), ['detail', 'label', 'ok'])
  assert.doesNotMatch(JSON.stringify(wrong), /Zulu/)
  const loop = await send('run', 'export function listGroups(){while(true){}}', {}, 422)
  assert.match(loop.message, /time limit/i)
  const invalid = await send('run', 'export function (', {}, 422)
  assert.match(invalid.message, /syntax/i)
  assert.equal((await send('run')).results[0].ok, true)
})
test('practice checks persistent rows, headers and calls across multiple requests', async () => {
  const step = request(
    {},
    201,
    { ok: true },
    {
      inspect: 'SELECT id FROM items',
      rows: [{ id: 1 }],
      headers: { etag: 'v1' },
      calls: [{ id: 1 }],
      replies: [{}],
    },
  )
  const next = request(
    {},
    200,
    { ok: true },
    { inspect: 'SELECT id FROM items', rows: [{ id: 1 }] },
  )
  const cases = [
    {
      ...check('Save', 'Check storage.', step, next),
      sample: true,
      schema: 'CREATE TABLE items(id INTEGER PRIMARY KEY)',
    },
  ]
  const good = `import {write} from './db.js'
 export default async function(input,{db,call,state}){
 if(state.done)return {status:200,body:{ok:true}}
 await call({id:1})
 write(db)
 state.done=true
 return {status:201,headers:{etag:'v1'},body:{ok:true}}
 }`
  async function run(code: string) {
    const files = {
      'handler.js': code,
      'db.js': "export function write(db){db.exec('INSERT INTO items VALUES(1)')}",
    }
    const [r] = await executePractice({
      cases,
      attempt: { id: 'fixture', revision: 1, mode: 'run', files, sample: 0 },
    })
    return r
  }
  const pass = await run(good)
  assert.ok(pass.ok, JSON.stringify(pass))
  assert.match((await run(good.replace('write(db)', ''))).detail, /stored records/i)
  assert.equal((await run(good.replace("etag:'v1'", "etag:'v2'"))).ok, false)
  assert.equal((await run(good.replace('await call({id:1})', ''))).ok, false)
})
