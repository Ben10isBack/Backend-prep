import { code, define, request as r, check as c } from './spec.ts'
define(
  'I07.1',
  `export default ({spans})=>{const ms=spans.map(s=>s.ms).sort((a,b)=>a-b);return {status:200,body:{count:ms.length,errors:spans.filter(s=>s.status>=500).length,p95:ms[Math.ceil(ms.length*.95)-1]??null}}}`,
  `export default ({spans})=>{let errors=0;const count=spans.length;for(const s of spans)if(s.status>=500)errors++;const ranked=[...spans].sort((a,b)=>b.ms-a.ms);return {status:200,body:{count,errors,p95:ranked[Math.floor(count/20)]?.ms??null}}}`,
  [[7, 11, 3], [], [55], Array.from({ length: 20 }, (_, i) => 20 - i)].map((numbers, i) => {
    const spans = numbers.map((ms, n) => ({ ms, status: [200, 404, 503, 500][n % 4] }))
    return c(
      'Window ' + (i + 1),
      'Use nearest rank and count only 5xx failures.',
      r({ spans }, 200, {
        count: spans.length,
        errors: [1, 0, 0, 10][i],
        p95: [11, null, 55, 19][i],
      }),
    )
  }),
)
define(
  'I07.2',
  `export default ({samples,failures,p95})=>{const action=samples<100?"hold":failures/samples>0.02||p95>400?"rollback":"promote";return {status:200,body:{action}}}`,
  `export default x=>{let action="hold";if(x.samples>=100)action=x.failures*50<=x.samples&&x.p95<=400?"promote":"rollback";return {status:200,body:{action}}}`,
  [
    [99, 30, 600],
    [100, 2, 400],
    [100, 3, 50],
    [200, 0, 401],
    [700, 14, 54],
  ].map(([samples, failures, p95], i) =>
    c(
      'Canary ' + (i + 1),
      'Enforce minimum volume first. Exact thresholds are acceptable.',
      r({ samples, failures, p95 }, 200, {
        action: ['hold', 'promote', 'rollback', 'rollback', 'promote'][i],
      }),
    ),
  ),
)
define(
  'I07.3',
  code(
    `import {valid} from "./contract.js"
export default async ({trace},{call})=>{const headers={"x-request-id":trace};try{const v=await call({path:"/ready",trace});if(!valid(v))throw Error();return {status:200,body:{ready:true},headers}}catch{return {status:503,body:null,headers}}}`,
    { 'contract.js': `export function valid(v){return v?.status===200&&v.body?.ready===true}` },
  ),
  code(
    `import * as contract from "./contract.js"
export default async (x,{call})=>{const trace=x.trace;const ok=contract.valid(await call({trace,path:'/ready'}).catch(()=>null));return {headers:{'x-request-id':trace},status:ok?200:503,body:ok?{ready:true}:null}}`,
    {
      'contract.js': `export const valid=value=>Boolean(value&&value.status===200&&value.body&&value.body.ready===true)`,
    },
  ),
  [
    { status: 200, body: { ready: true, host: 'private' } },
    'timeout',
    { status: 503, body: { ready: true } },
    { status: 200, body: { ready: 1 } },
    { status: 200 },
  ].map((reply, i) => {
    const trace = 'tr-' + i
    return c(
      'Probe ' + i,
      'Propagate the trace on both paths. Require a literal boolean.',
      r({ trace }, i === 0 ? 200 : 503, i === 0 ? { ready: true } : null, {
        headers: { 'x-request-id': trace },
        replies: [reply],
        calls: [{ path: '/ready', trace }],
      }),
    )
  }),
)
const schema =
  'CREATE TABLE stock(id INTEGER PRIMARY KEY,qty INTEGER);INSERT INTO stock VALUES(1,5);CREATE TABLE outbox(k TEXT PRIMARY KEY,n INTEGER,sent INTEGER DEFAULT 0)'
type Order = [key: string, quantity: number, sent: number]
function observe(qty: number, orders: Order[]) {
  return {
    inspect: 'SELECT qty,k,n,sent FROM stock LEFT JOIN outbox ON 1 ORDER BY k',
    rows: orders.length
      ? orders.map(([k, n, sent]) => ({ qty, k, n, sent }))
      : [{ qty, k: null, n: null, sent: null }],
  }
}
const reserve = `export function reserve(db,k,n){
  const existing=db.prepare("SELECT n FROM outbox WHERE k=?").get(k)
  if(existing)return existing.n===n?200:409
  db.exec("BEGIN IMMEDIATE")
  try{
    if(!db.prepare("UPDATE stock SET qty=qty-? WHERE qty>=?").run(n,n).changes)throw Error()
    db.prepare("INSERT INTO outbox(k,n) VALUES(?,?)").run(k,n)
    db.exec("COMMIT")
    return 201
  }catch{db.exec("ROLLBACK");return 409}
}`
const reserve2 = `export function reserve(db,k,n){
  db.exec("BEGIN")
  const row=db.prepare("SELECT n FROM outbox WHERE k=?").get(k)
  if(row){db.exec("ROLLBACK");return n===row.n?200:409}
  try{
    db.prepare("INSERT INTO outbox(n,k) VALUES(?,?)").run(n,k)
    const count=db.prepare("UPDATE stock SET qty=qty-? WHERE qty>=?").run(n,n).changes
    db.exec(count?"COMMIT":"ROLLBACK")
    return count?201:409
  }catch{db.exec("ROLLBACK");return 409}
}`
const entry = `import {reserve} from "./store.js"
export default (input,{db})=>({status:reserve(db,input.k,input.n),body:null})`
const store = (
  k: string,
  n: number,
  status: number,
  qty: number,
  orders: Order[],
  restart = false,
) => r({ k, n }, status, null, { ...observe(qty, orders), restart })
define(
  'I08.1',
  code(entry, { 'store.js': reserve }),
  code(entry, { 'store.js': reserve2 }),
  [
    c(
      'First order',
      'Record the movement and outbox entry together.',
      store('a', 3, 201, 2, [['a', 3, 0]]),
    ),
    c(
      'Replay after restart',
      'Persist the request key and quantity.',
      store('a', 2, 201, 3, [['a', 2, 0]]),
      store('a', 2, 200, 3, [['a', 2, 0]], true),
    ),
    c(
      'Changed payload',
      'Do not reuse a key with a different quantity.',
      store('b', 1, 201, 4, [['b', 1, 0]]),
      store('b', 2, 409, 4, [['b', 1, 0]]),
    ),
    c(
      'Insufficient stock',
      'An unsuccessful reservation cannot enqueue work.',
      store('x', 6, 409, 5, []),
    ),
    c(
      'Two orders',
      'Accept a final order consuming exactly the available stock.',
      store('a', 1, 201, 4, [['a', 1, 0]]),
      store('b', 4, 201, 0, [
        ['a', 1, 0],
        ['b', 4, 0],
      ]),
    ),
  ],
  schema,
)
const deliver = `export async function deliver(db,k,call){
 const row=db.prepare("SELECT * FROM outbox WHERE k=?").get(k)
 if(!row)return 404
 if(row.sent)return 200
 try{await call({key:k,quantity:row.n})}catch{return 503}
 db.prepare("UPDATE outbox SET sent=1 WHERE k=?").run(k)
 return 200
}`
const deliver2 = `export async function deliver(db,k,call){
 const stmt=db.prepare("SELECT n,sent FROM outbox WHERE k=?"),job=stmt.get(k)
 if(!job)return 404
 if(!job.sent){
   const ok=await call({quantity:job.n,key:k}).then(()=>true,()=>false)
   if(!ok)return 503
   db.prepare("UPDATE outbox SET sent=1 WHERE k=? AND sent=0").run(k)
 }
 return 200
}`
const dispatch = `import {deliver} from "./send.js"
export default async ({k},{db,call})=>({status:await deliver(db,k,call),body:null})`
const send = (k: string, status: number, sent: number, attempt: boolean, restart = false) =>
  r({ k }, status, null, {
    ...observe(2, [
      ['a', 2, sent - 1],
      ['b', 1, 1],
    ]),
    calls: attempt ? [{ key: k, quantity: 2 }] : [],
    replies: attempt ? [status === 503 ? 'timeout' : true] : [],
    restart,
  })
define(
  'I08.2',
  code(dispatch, { 'send.js': deliver }),
  code(dispatch, { 'send.js': deliver2 }),
  [
    c(
      'Timeout then retry',
      'A failed delivery must stay pending.',
      send('a', 503, 1, true),
      send('a', 200, 2, true, true),
    ),
    c('Already sent', 'Never call the provider twice for a marked row.', send('b', 200, 1, false)),
    c(
      'Missing key',
      'Reject an unknown job without contacting the provider.',
      send('z', 404, 1, false),
    ),
    c(
      'Replay',
      'Persist the sent flag across restarts.',
      send('a', 200, 2, true),
      send('a', 200, 2, false, true),
    ),
  ],
  schema + ";UPDATE stock SET qty=2;INSERT INTO outbox VALUES('a',2,0),('b',1,1)",
)
const api = `import {reserve} from "./store.js"
import {deliver} from "./send.js"
export default async ({role,k,n},{db,call})=>{
 if(role!=="lead")return {status:403,body:null}
 if(!Number.isInteger(n)||n<1)return {status:400,body:null}
 const result=reserve(db,k,n)
 if(result===409)return {status:409,body:null}
 const sent=await deliver(db,k,call)
 return {status:sent===503?202:result,body:{key:k,pending:sent===503}}
}`
const api2 = `import * as stock from "./store.js"
import * as queue from "./send.js"
export default async (x,io)=>{
 const stop=status=>({status,body:null})
 if(x.role!=='lead')return stop(403)
 if(!(x.n>0&&Number.isInteger(x.n)))return stop(400)
 const status=stock.reserve(io.db,x.k,x.n)
 if(status>299)return stop(status)
 const pending=503===await queue.deliver(io.db,x.k,io.call)
 return {body:{pending,key:x.k},status:pending?202:status}
}`
const order = (
  k: string,
  n: number,
  status: number,
  qty: number,
  orders: Order[],
  restart = false,
) => {
  const attempt = status === 201 || status === 202 || (status === 200 && restart)
  return r(
    { k, n, role: status === 403 ? 'tech' : 'lead' },
    status,
    status >= 400 ? null : { key: k, pending: status === 202 },
    {
      ...observe(qty, orders),
      restart,
      replies: attempt ? [status === 202 ? 'timeout' : true] : [],
      calls: attempt ? [{ key: k, quantity: n }] : [],
    },
  )
}
define(
  'I08.3',
  code(api, { 'store.js': reserve, 'send.js': deliver }),
  code(api2, { 'store.js': reserve2, 'send.js': deliver2 }),
  [
    c(
      'Order and replay',
      'A delivered order must not be booked or sent twice.',
      order('a', 2, 201, 3, [['a', 2, 1]]),
      order('a', 2, 200, 3, [['a', 2, 1]]),
    ),
    c(
      'Provider recovery',
      'Commit before delivery. Retry pending work with the original key.',
      order('a', 3, 202, 2, [['a', 3, 0]]),
      order('a', 3, 200, 2, [['a', 3, 1]], true),
      order('a', 3, 200, 2, [['a', 3, 1]]),
    ),
    c('Role guard', 'Check permission before validating or writing.', order('x', 0, 403, 5, [])),
    c('Validation', 'Reject fractional quantities.', order('x', 1.5, 400, 5, [])),
    c('No inventory', 'Reject overbooking without scheduling work.', order('x', 6, 409, 5, [])),
    c(
      'Key conflict',
      'A replay cannot change the original quantity.',
      order('a', 2, 201, 3, [['a', 2, 1]]),
      order('a', 1, 409, 3, [['a', 2, 1]]),
    ),
    c(
      'Independent orders',
      'Preserve both orders and both acknowledgements.',
      order('a', 3, 201, 2, [['a', 3, 1]]),
      order(
        'b',
        2,
        201,
        0,
        [
          ['a', 3, 1],
          ['b', 2, 1],
        ],
        true,
      ),
    ),
    c(
      'Negative quantity',
      'Reject negative stock changes before making any calls.',
      order('x', -1, 400, 5, []),
    ),
    c('Zero', 'Require a positive quantity.', order('k', 0, 400, 5, [])),
  ],
  schema,
)
