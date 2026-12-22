import { define, check as c, request as r, code } from '../intermediate/spec.ts'
type Item = ReturnType<typeof r>
function cases(rule: string, ...items: [string, Item][]) {
  return items.map(([name, item]) => c(name, rule, item))
}
const capacity = (traffic: number[][], slots: number, memory: number, workers: number | null) =>
  r(
    { traffic: traffic.map(([rps, ms]) => ({ rps, ms })), slots, memory, heap: 100 },
    workers === null ? 503 : 200,
    workers === null ? null : { workers },
  )
define(
  'A01.1',
  `export default ({traffic,slots,memory,heap})=>{
 const load=traffic.reduce((n,x)=>n+x.rps*x.ms,0)
 const cap=750*Math.min(slots,Math.floor(memory/heap))
 if(load&&!cap)return {status:503,body:null}
 return {status:200,body:{workers:load?Math.ceil(load/cap):0}}
}`,
  `export default i=>{
 let total=0;for(const t of i.traffic)total+=t.rps*t.ms
 const slots=Math.min(i.slots,Math.trunc(i.memory/i.heap))
 if(!slots&&total>0)return {body:null,status:503}
 return {body:{workers:Math.ceil(total/(slots*750||1))},status:200}
}`,
  cases(
    'Apply headroom to the smaller capacity and round only once.',
    ['Exact occupancy', capacity([[20, 150]], 4, 400, 1)],
    [
      'Memory bound',
      capacity(
        [
          [20, 150],
          [1, 1],
        ],
        8,
        299,
        3,
      ),
    ],
    ['Idle', capacity([], 3, 0, 0)],
    ['No fit', capacity([[1, 10]], 5, 99, null)],
    [
      'Shared headroom',
      capacity(
        [
          [3, 120],
          [3, 130],
        ],
        1,
        1000,
        1,
      ),
    ],
  ),
)
const stream = (chunks: string[], calls: unknown[], replies: unknown[], written: number) =>
  r({ chunks }, replies.includes('timeout') ? 503 : 200, { written }, { calls, replies })
define(
  'A01.2',
  `export default async({chunks},{call})=>{
 let written=0;try{for(const write of chunks){const ready=await call({write});written++;if(!ready)await call('drain')}
 await call('end');return {status:200,body:{written}}}catch{return {status:503,body:{written}}}
}`,
  `export default async(i,{call})=>{
 const body={written:0};let status=200
 try{while(body.written<i.chunks.length){
 const full=(await call({write:i.chunks[body.written]}))===false
 body.written+=1;if(full)await call('drain')
 }await call('end')}catch{status=503}
 return {body,status}
}`,
  cases(
    'Count each accepted write once and stop after any failure.',
    [
      'Pause and resume',
      stream(
        ['a', 'b'],
        [{ write: 'a' }, 'drain', { write: 'b' }, 'end'],
        [false, true, true, true],
        2,
      ),
    ],
    ['Drain failure', stream(['x', 'y'], [{ write: 'x' }, 'drain'], [false, 'timeout'], 1)],
    ['No chunks', stream([], ['end'], [true], 0)],
    ['First failure', stream(['a'], [{ write: 'a' }], ['timeout'], 0)],
    ['Final drain', stream(['z'], [{ write: 'z' }, 'drain', 'end'], [false, true, 'timeout'], 1)],
  ),
)
const schedule = (
  ms: number[],
  budget: number,
  calls: ({ turn: number[] } | { worker: number })[],
) => {
  const turns = calls.filter((x) => 'turn' in x).length
  return r(
    { jobs: ms.map((ms, id) => ({ id, ms })), budget },
    200,
    { turns, offloaded: calls.length - turns },
    { calls, replies: calls.map(() => true) },
  )
}
define(
  'A01.3',
  `export default async({jobs,budget},{call})=>{
 let turn=[],ms=0,turns=0,offloaded=0
 async function flush(){if(turn.length){await call({turn});turns++;turn=[];ms=0}}
 for(const j of jobs){if(ms+j.ms>budget)await flush()
 if(j.ms>budget){await call({worker:j.id});offloaded++}else{turn.push(j.id);ms+=j.ms}}
 await flush();return {status:200,body:{turns,offloaded}}
}`,
  `export default async(i,{call})=>{
 const body={turns:0,offloaded:0}
 let p=0
 while(p<i.jobs.length){
 let left=i.budget;const turn=[]
 while(i.jobs[p]?.ms<=left){left-=i.jobs[p].ms;turn.push(i.jobs[p++].id)}
 if(turn.length){body.turns++;await call({turn})}else{body.offloaded++;await call({worker:i.jobs[p++].id})}
 }return {body,status:200}
}`,
  cases(
    'Preserve order and flush only nonempty turns.',
    ['Mixed load', schedule([3, 2, 6, 1], 5, [{ turn: [0, 1] }, { worker: 2 }, { turn: [3] }])],
    ['Repeated overflow', schedule([4, 2, 4], 5, [{ turn: [0] }, { turn: [1] }, { turn: [2] }])],
    ['Idle', schedule([], 1, [])],
    ['Workers only', schedule([2, 3], 1, [{ worker: 0 }, { worker: 1 }])],
    ['Exact fill', schedule([1, 1, 1], 3, [{ turn: [0, 1, 2] }])],
  ),
)
const quote = (input: object, status: number, ms?: number) =>
  r(
    { id: 'q', ...input },
    status,
    ms ? { cents: ms / 10 } : null,
    ms
      ? { calls: [{ op: 'quote', id: 'q', ms }], replies: [{ cents: ms / 10, host: 'internal' }] }
      : {},
  )
define(
  'A02.1',
  code(
    `import {normalize} from './adapter.js'
export default async(i,{call})=>{
 if(![1,2].includes(i.v))return {status:426,body:null}
 const ms=normalize(i);if(!ms)return {status:422,body:null}
 const {cents}=await call({op:'quote',ms,id:i.id});return {status:200,body:{cents}}
}`,
    {
      'adapter.js': `export function normalize(i){const n=i.v===1?i.seconds:i.ms;return Number.isInteger(n)&&n>0?n*(i.v===1?1000:1):null}`,
    },
  ),
  code(
    `import * as adapter from './adapter.js'
export default async(input,io)=>{
 const data=adapter.normalize(input)
 if(data.status)return {status:data.status,body:null}
 const reply=await io.call(data);return {body:{cents:reply.cents},status:200}
}`,
    {
      'adapter.js': `export function normalize({v,id,seconds,ms}){let n;switch(v){case 1:n=seconds;break;case 2:n=ms;break;default:return {status:426}}
 if(!Number.isInteger(n)||n<=0)return {status:422};return {op:'quote',id,ms:v===2?n:n*1000}}`,
    },
  ),
  cases(
    'Check version and original unit before making the RPC.',
    ['Legacy client', quote({ v: 1, seconds: 2 }, 200, 2000)],
    ['New client', quote({ v: 2, ms: 900 }, 200, 900)],
    ['Unknown', quote({ v: '1', seconds: 1 }, 426)],
    ['Fraction', quote({ v: 1, seconds: 1.5 }, 422)],
    ['Missing', quote({ v: 2, seconds: 2 }, 422)],
    ['Zero', quote({ v: 2, ms: 0 }, 422)],
  ),
)
const budget = (left: number, status: number, reply?: string) =>
  r(
    { id: 'p', now: 100, deadline: 110 + left },
    status,
    status === 200 ? { result: reply } : status === 202 ? { job: reply } : null,
    reply
      ? { replies: [reply], calls: [left >= 40 ? { rpc: 'p', timeout: left } : { enqueue: 'p' }] }
      : {},
  )
define(
  'A02.2',
  `export default async({deadline,now,id},{call})=>{
 const timeout=deadline-now-10;if(timeout<=0)return {status:504,body:null}
 try{if(timeout>=40)return {status:200,body:{result:await call({rpc:id,timeout})}}
 return {status:202,body:{job:await call({enqueue:id})}}}catch{return {status:503,body:null}}
}`,
  `export default async(i,{call})=>{
 const t=i.deadline-10-i.now
 if(t<=0)return {status:504,body:null}
 const sync=t>=40
 return call(sync?{rpc:i.id,timeout:t}:{enqueue:i.id}).then(x=>({status:sync?200:202,body:sync?{result:x}:{job:x}}),()=>({status:503,body:null}))
}`,
  cases(
    'Subtract the reserve and use one path only.',
    ['Boundary RPC', budget(40, 200, 'done')],
    ['Queue', budget(39, 202, 'q')],
    ['Expired', budget(0, 504)],
    ['RPC outage', budget(77, 503, 'timeout')],
    ['Queue outage', budget(1, 503, 'timeout')],
  ),
)
const feed = (last: number, seq: number[], status: number, want?: number[]) => {
  const event = (seq: number) => ({ seq, value: 'v' + seq })
  return r(
    { last, high: 6, events: seq.map(event) },
    status,
    status === 409 ? null : want ? { events: want.map(event) } : { cursor: 6, snapshot: 'copy' },
    !want && status === 200 ? { calls: [{ snapshot: 6 }], replies: ['copy'] } : {},
  )
}
define(
  'A02.3',
  `export default async({last,high,events},{call})=>{
 if(last>high)return {status:409,body:null}
 if((events[0]?.seq??high+1)>last+1)return {status:200,body:{cursor:high,snapshot:await call({snapshot:high})}}
 return {status:200,body:{events:events.filter(e=>e.seq>last)}}
}`,
  `export default async(i,{call})=>{
 const gap=i.high-i.last
 if(gap<0)return {body:null,status:409}
 const body=gap<=i.events.length?{events:i.events.slice(i.events.length-gap)}:{snapshot:await call({snapshot:i.high}),cursor:i.high}
 return {body,status:200}
}`,
  cases(
    'Use a snapshot only when the retained suffix cannot fill the gap.',
    ['Resume at floor', feed(4, [5, 6], 200, [5, 6])],
    ['Lost event', feed(3, [5, 6], 200)],
    ['Ahead', feed(7, [6], 409)],
    ['Caught up', feed(6, [], 200, [])],
    ['Expired history', feed(1, [], 200)],
    ['Overlap', feed(5, [4, 5, 6], 200, [6])],
  ),
)
const replica = (min: number, id?: string) =>
  r(
    {
      min,
      replicas: [
        { id: 'z', position: 7, ms: 8, healthy: true },
        { id: 'a', position: 6, ms: 8, healthy: true },
        { id: 'b', position: 9, ms: 11, healthy: true },
        { id: 'x', position: 22, ms: 1, healthy: false },
        { id: 'm', position: 2, ms: 3, healthy: true },
      ],
    },
    id ? 200 : 503,
    id ? { id, value: min } : null,
    id ? { calls: [{ read: id, min }], replies: [min] } : {},
  )
define(
  'A03.1',
  `export default async({min,replicas},{call})=>{
 const [x]=replicas.filter(r=>r.healthy&&r.position>=min).sort((a,b)=>a.ms-b.ms||(a.id<b.id?-1:1))
 if(!x)return {status:503,body:null}
 const id=x.id;return {status:200,body:{id,value:await call({read:id,min})}}
}`,
  `export default async(i,{call})=>{
 let best
 for(const r of i.replicas){if(!r.healthy||r.position<i.min)continue
 if(!best||best.ms>r.ms||best.ms===r.ms&&best.id>r.id)best=r}
 if(best){const value=await call({read:best.id,min:i.min});return {body:{value,id:best.id},status:200}}
 return {status:503,body:null}
}`,
  cases(
    'Apply health and minimum position before comparing latency and ID.',
    ['Equal latency', replica(6, 'a')],
    ['Lagging region', replica(8, 'b')],
    ['Unavailable', replica(10)],
    ['Exact position', replica(7, 'z')],
    ['Zero value', replica(0, 'm')],
  ),
)
const ring = (hash: number, copies: number, ids?: string[]) =>
  r(
    {
      hash,
      copies,
      nodes: [
        { token: 80, id: 'c', zone: 'west' },
        { token: 12, id: 'a', zone: 'north' },
        { token: 60, id: 'd', zone: 'east' },
        { token: 40, id: 'b', zone: 'north' },
      ],
    },
    ids ? 200 : 503,
    ids ? { ids } : null,
  )
define(
  'A03.2',
  `export default ({hash,nodes,copies})=>{
 const distance=x=>(x.token+100-hash)%100
 const ids=[],zones=new Set()
 for(const n of nodes.sort((a,b)=>distance(a)-distance(b))){
 if(zones.has(n.zone))continue;zones.add(n.zone);ids.push(n.id)
 if(ids.length===copies)return {status:200,body:{ids}}
 }return {status:503,body:null}
}`,
  `export default i=>{
 const ordered=i.nodes.sort((a,b)=>a.token-b.token)
 const candidates=ordered.filter(n=>n.token>=i.hash).concat(ordered.filter(n=>n.token<i.hash))
 const ids=candidates.filter((n,k)=>candidates.findIndex(m=>m.zone===n.zone)===k).slice(0,i.copies).map(n=>n.id)
 return ids.length<i.copies?{status:503,body:null}:{status:200,body:{ids}}
}`,
  cases(
    'Walk clockwise from the hash and skip zones you already selected.',
    ['Wrap', ring(81, 2, ['a', 'd'])],
    ['Exact token', ring(40, 3, ['b', 'd', 'c'])],
    ['Shortage', ring(12, 4)],
    ['After midpoint', ring(70, 3, ['c', 'a', 'd'])],
    ['One zone', ring(13, 1, ['b'])],
  ),
)
const fence = (token: number, price: number, at = token, value = price, restart = false) => {
  const ok = token === at && value === price
  return r({ token, price }, ok ? 200 : 409, ok ? { price } : null, {
    inspect: 'SELECT * FROM quote',
    rows: [{ token: at, price: value }],
    restart,
  })
}
define(
  'A03.3',
  `export default ({token,price},{db})=>{
 db.prepare("UPDATE quote SET token=?,price=? WHERE token<?").run(token,price,token)
 const row=db.prepare("SELECT * FROM quote").get()
 return row.token===token&&row.price===price?{status:200,body:{price}}:{status:409,body:null}
}`,
  `export default (i,{db})=>{
 const result=db.prepare("UPDATE quote SET price=?,token=? WHERE token < ? OR (token=? AND price=?)").run(i.price,i.token,i.token,i.token,i.price)
 return result.changes?{status:200,body:{price:i.price}}:{status:409,body:null}
}`,
  [
    c('New owner', 'Advance both fields.', fence(8, 40)),
    c('Stale owner', 'Persist the highest token.', fence(8, 40), fence(7, 99, 8, 40, true)),
    c('Changed replay', 'Bind price to token.', fence(5, 99, 5, 30)),
    c('Replay', 'An identical pair is safe.', fence(6, 20), fence(6, 20)),
    c('Lower price', 'Compare tokens before changing prices.', fence(2, 100, 5, 30), fence(9, 0)),
  ],
  'CREATE TABLE quote(token INTEGER,price INTEGER); INSERT INTO quote VALUES(5,30)',
)
const inbox = (
  id: string,
  delta: number,
  status: number,
  entries: Record<string, number>,
  restart = false,
) => {
  const total = Object.values(entries).reduce((a, b) => a + b, 0)
  return r({ id, delta }, status, status === 409 ? null : { total }, {
    restart,
    inspect: 'SELECT id,delta,total FROM inbox CROSS JOIN balance ORDER BY id',
    rows: Object.keys(entries)
      .sort()
      .map((id) => ({ id, delta: entries[id], total })),
  })
}
define(
  'A04.1',
  `export default ({id,delta},{db})=>{
 db.exec("BEGIN")
 const fresh=db.prepare("INSERT OR IGNORE INTO inbox VALUES(?,?)").run(id,delta).changes
 if(fresh)db.prepare("UPDATE balance SET total=total+?").run(delta)
 const saved=db.prepare("SELECT delta FROM inbox WHERE id=?").get(id)
 db.exec("COMMIT")
 if(delta!==saved.delta)return {status:409,body:null}
 return {status:fresh?201:200,body:db.prepare("SELECT total FROM balance").get()}
}`,
  `export default (i,{db})=>{
 db.exec('BEGIN IMMEDIATE')
 const old=db.prepare('SELECT delta FROM inbox WHERE id=?').get(i.id)
 if(!old){db.prepare('UPDATE balance SET total=total+?').run(i.delta);db.prepare('INSERT INTO inbox VALUES(?,?)').run(i.id,i.delta)}
 const body=db.prepare('SELECT total FROM balance').get()
 db.exec('COMMIT')
 if(old&&old.delta!==i.delta)return {status:409,body:null}
 return {status:old?200:201,body}
}`,
  [
    c('First delivery', 'Insert and apply together.', inbox('a', 4, 201, { a: 4 })),
    c(
      'Redelivery',
      'Use durable message IDs.',
      inbox('a', 4, 201, { a: 4 }),
      inbox('a', 4, 200, { a: 4 }, true),
    ),
    c(
      'Collision',
      'Keep the original event payload.',
      inbox('b', 0, 201, { b: 0 }),
      inbox('b', 5, 409, { b: 0 }),
    ),
    c(
      'Latest balance',
      'A replay returns the current projection.',
      inbox('a', 4, 201, { a: 4 }),
      inbox('b', -1, 201, { a: 4, b: -1 }),
      inbox('a', 4, 200, { a: 4, b: -1 }, true),
    ),
  ],
  'CREATE TABLE inbox(id TEXT PRIMARY KEY,delta INTEGER); CREATE TABLE balance(total INTEGER); INSERT INTO balance VALUES(0)',
)
const delta = (
  seq: number,
  delta: number,
  through: number,
  total: number,
  waiting: number,
  site = 'A',
) => r({ site, seq, delta }, 200, { through, total, waiting })
define(
  'A04.2',
  `export default ({site,seq,delta},{state})=>{
 const p=state[site]??={through:0,total:0,q:new Map()}
 if(seq>p.through&&!p.q.has(seq))p.q.set(seq,delta)
 while(p.q.has(p.through+1)){p.through++;p.total+=p.q.get(p.through);p.q.delete(p.through)}
 return {status:200,body:{through:p.through,total:p.total,waiting:p.q.size}}
}`,
  `export default (i,{state})=>{
 const x=state[i.site]??={through:0,total:0,queue:{}}
 if(i.seq>x.through)x.queue[i.seq]??=i.delta
 for(const key of Object.keys(x.queue).map(Number).sort((a,b)=>a-b)){
 if(key!==x.through+1)break;x.through=key;x.total+=x.queue[key];delete x.queue[key]}
 return {status:200,body:{through:x.through,total:x.total,waiting:Object.keys(x.queue).length}}
}`,
  [
    c(
      'Gap closes',
      'Drain all contiguous events.',
      delta(3, 1, 0, 0, 1),
      delta(2, 2, 0, 0, 2),
      delta(1, 4, 3, 7, 0),
    ),
    c(
      'Duplicate',
      'Applied IDs never change the total twice.',
      delta(1, 4, 1, 4, 0),
      delta(1, 9, 1, 4, 0),
    ),
    c(
      'Buffered duplicate',
      'The earliest buffered value wins, including zero.',
      delta(2, 0, 0, 0, 1),
      delta(2, 8, 0, 0, 1),
      delta(1, -2, 2, -2, 0),
    ),
    c(
      'Independent sites',
      'Sites need independent buffers.',
      delta(2, 3, 0, 0, 1),
      delta(1, 7, 1, 7, 0, 'B'),
      delta(1, 2, 2, 5, 0),
    ),
  ],
)
const saga = (replies: unknown[], status: number, state?: string) =>
  r({ id: 's' }, status, state ? { state } : null, {
    calls: [{ reserve: 's' }, { book: 's' }, { release: 's' }].slice(0, replies.length),
    replies,
  })
define(
  'A04.3',
  `export default async({id},{call})=>{
 try{if(!await call({reserve:id}))return {status:409,body:null}
 if(await call({book:id}))return {status:201,body:{state:'booked'}}
 if(await call({release:id}))return {status:409,body:{state:'released'}}}catch{}
 return {status:202,body:{state:'reconcile'}}
}`,
  `export default async({id},{call})=>{
 const pending={status:202,body:{state:'reconcile'}}
 const run=op=>call({[op]:id}).catch(()=>null)
 const a=await run('reserve');if(a===null)return pending;if(!a)return {status:409,body:null}
 const b=await run('book');if(b===null)return pending
 if(b)return {status:201,body:{state:'booked'}}
 return await run('release')?{status:409,body:{state:'released'}}:pending
}`,
  cases(
    'Compensate a confirmed refusal. Escalate an ambiguous outcome without further calls.',
    ['Complete', saga([true, true], 201, 'booked')],
    ['Compensated', saga([true, false, true], 409, 'released')],
    ['No stock', saga([false], 409)],
    ['Uncertain booking', saga([true, 'timeout'], 202, 'reconcile')],
    ['Rejected release', saga([true, false, false], 202, 'reconcile')],
    ['Uncertain release', saga([true, false, 'timeout'], 202, 'reconcile')],
    ['Uncertain reserve', saga(['timeout'], 202, 'reconcile')],
  ),
)
const hit = (now: number, cost: number, left: number, wait = 0, site = 'a') =>
  r(
    { site, now, cost },
    wait ? 429 : 200,
    { left },
    wait ? { headers: { 'retry-after': String(wait) } } : {},
  )
define(
  'A05.1',
  `export default ({site,now,cost},{state})=>{
 const row=state[site]??={left:6,now}
 row.left=Math.min(6,row.left+2*(now-row.now));row.now=now
 if(row.left<cost)return {status:429,body:{left:row.left},headers:{'retry-after':String(Math.ceil((cost-row.left)/2))}}
 row.left-=cost;return {status:200,body:{left:row.left}}
}`,
  `export default (i,{state})=>{
 const prev=state[i.site]
 const free=prev?Math.min(prev.n+2*(i.now-prev.t),6):6
 const ok=i.cost<=free,left=ok?free-i.cost:free
 state[i.site]={t:i.now,n:left}
 return {status:ok?200:429,body:{left},headers:ok?{}:{'retry-after':String(Math.ceil((i.cost-free)*0.5))}}
}`,
  [
    c('Burst', 'Reject without deducting.', hit(0, 5, 1), hit(0, 4, 1, 2), hit(0, 1, 0)),
    c(
      'Refill',
      'Keep credit earned before a rejected attempt.',
      hit(1, 6, 0),
      hit(2, 5, 2, 2),
      hit(4, 6, 0),
    ),
    c('Idle cap', 'Cap saved tokens at six.', hit(4, 3, 3), hit(200, 1, 5), hit(200, 6, 5, 1)),
    c(
      'Independent sites',
      'Keep separate balances.',
      hit(5, 6, 0),
      hit(5, 6, 0, 0, 'b'),
      hit(6, 3, 2, 1),
    ),
  ],
)
const probe = (now: number, v?: number | 'timeout', carrier = 'a') =>
  r(
    { carrier, now },
    typeof v === 'number' ? 200 : 503,
    typeof v === 'number' ? { value: v } : null,
    v === undefined ? {} : { calls: [{ carrier }], replies: [v] },
  )
define(
  'A05.2',
  `export default async({carrier,now},{call,state})=>{
 const x=state[carrier]??={fails:0,until:0}
 if(now>=x.until){try{const value=await call({carrier});delete state[carrier];return {status:200,body:{value}}}catch{if(++x.fails>=2)x.until=now+10}}
 return {status:503,body:null}
}`,
  `export default async(i,{state,call})=>{
 const key=i.carrier,old=state[key]||{count:0}
 const failed={status:503,body:null}
 if(old.count>1&&i.now-old.time<10)return failed
 return call({carrier:key}).then(value=>{state[key]=null;return {status:200,body:{value}}},()=>{state[key]={time:i.now,count:old.count+1};return failed})
}`,
  [
    c(
      'Cooldown',
      'Refuse calls until the boundary.',
      probe(0, 'timeout'),
      probe(1, 'timeout'),
      probe(10),
      probe(11, 0),
    ),
    c(
      'Failed probe',
      'Reopen immediately when the probe fails.',
      probe(0, 'timeout'),
      probe(1, 'timeout'),
      probe(11, 'timeout'),
      probe(20),
      probe(21, 3),
    ),
    c(
      'Success resets',
      'Only consecutive failures should open the circuit.',
      probe(1, 'timeout'),
      probe(2, 1),
      probe(3, 'timeout'),
      probe(4, 2),
    ),
    c(
      'Separate carriers',
      'Isolate failures by carrier.',
      probe(0, 'timeout'),
      probe(1, 'timeout'),
      probe(2, 4, 'b'),
      probe(3),
    ),
    c(
      'Recovery',
      'A successful probe resets the circuit.',
      probe(1, 'timeout'),
      probe(2, 'timeout'),
      probe(12, 2),
      probe(13, 'timeout'),
      probe(14, 1),
    ),
  ],
)
const backup = (values: number[][], winner?: number[]) =>
  r(
    {
      now: 100,
      downSince: 92,
      rpo: 10,
      rto: 15,
      backups: values.map(([id, at, restore, bad]) => ({ id, at, restore, verified: !bad })),
    },
    winner ? 200 : 503,
    winner ? { id: winner[0], lost: winner[1], readyAt: winner[2] } : null,
  )
define(
  'A05.3',
  `export default ({now,downSince,rpo,rto,backups})=>{
 const [x]=backups.filter(b=>b.verified&&b.at<=now&&now-b.at<=rpo&&now-downSince+b.restore<=rto)
 .sort((a,b)=>b.at-a.at||a.restore-b.restore||a.id-b.id)
 return x?{status:200,body:{id:x.id,lost:now-x.at,readyAt:now+x.restore}}:{status:503,body:null}
}`,
  `export default i=>{
 let best
 for(const x of i.backups){
 if(!x.verified||x.at>i.now||x.at<i.now-i.rpo||x.restore>i.downSince+i.rto-i.now)continue
 if(!best||x.at>best.at||x.at===best.at&&(x.restore<best.restore||x.restore===best.restore&&x.id<best.id))best=x}
 if(!best)return {status:503,body:null}
 return {body:{id:best.id,lost:i.now-best.at,readyAt:i.now+best.restore},status:200}
}`,
  cases(
    'Enforce verification, age and total downtime before choosing the freshest backup.',
    [
      'Budget boundary',
      backup(
        [
          [1, 99, 8],
          [2, 90, 7],
        ],
        [2, 10, 107],
      ),
    ],
    [
      'No viable copy',
      backup([
        [1, 101, 1],
        [3, 98, 2, 1],
        [2, 89, 1],
      ]),
    ],
    [
      'Tie breaker',
      backup(
        [
          [4, 96, 6],
          [3, 96, 3],
          [2, 96, 3],
        ],
        [2, 4, 103],
      ),
    ],
    [
      'Freshness first',
      backup(
        [
          [1, 91, 1],
          [2, 92, 5],
        ],
        [2, 8, 105],
      ),
    ],
    ['Empty', backup([])],
  ),
)
const burn = (bad: number, total: number, l: number, t: number, action: string) =>
  r({ short: { bad, total }, long: { bad: l, total: t } }, 200, { action })
define(
  'A06.1',
  `export default ({short,long})=>{
 const over=(w,k)=>w.bad*1000>=k*w.total
 let action='observe'
 if(!short.total||!long.total)action='unknown'
 else if(over(short,14)&&over(long,14))action='page'
 else if(over(long,2))action='ticket'
 return {status:200,body:{action}}
}`,
  `export default x=>{
 const rates=[x.short,x.long].map(w=>w.total?1000*w.bad/w.total:null)
 const action=rates.includes(null)?'unknown':Math.min(...rates)>=14?'page':rates[1]>=2?'ticket':'observe'
 return {body:{action},status:200}
}`,
  cases(
    'Check missing data and compare both unrounded windows.',
    ['Sustained', burn(7, 500, 140, 10000, 'page')],
    ['Recovered', burn(0, 100, 15, 1000, 'ticket')],
    ['No data', burn(0, 0, 2, 1000, 'unknown')],
    ['Near threshold', burn(20, 1000, 139, 10000, 'ticket')],
    ['Low impact', burn(2, 100, 19, 10000, 'observe')],
    ['Ticket boundary', burn(0, 100, 2, 1000, 'ticket')],
  ),
)
const wave = (
  old: number,
  fresh: number,
  floor: number,
  maxPods: number,
  budget: number,
  start?: number,
  remove?: number,
) =>
  r(
    { old, fresh, floor, maxPods, budget, unitCost: 3 },
    start === undefined ? 409 : 200,
    start === undefined ? null : { start, remove },
  )
define(
  'A06.2',
  `export default ({old,fresh,floor,maxPods,budget,unitCost})=>{
 const live=old+fresh,cap=Math.min(maxPods,Math.floor(budget/unitCost))
 const start=Math.min(old,Math.max(0,cap-live))
 if(!start&&old)return {status:409,body:null}
 return {status:200,body:{start,remove:Math.min(start,Math.max(0,live-floor))}}
}`,
  `export default i=>{
 const running=i.old+i.fresh
 let start=0,remove=0
 while(start<i.old&&running+start<i.maxPods&&(running+start+1)*i.unitCost<=i.budget)start++
 while(remove<start&&running-remove>i.floor)remove++
 return start||!i.old?{status:200,body:{start,remove}}:{status:409,body:null}
}`,
  cases(
    'Count existing pods against both caps and exclude pending starts from readiness.',
    ['Surge', wave(4, 1, 5, 7, 30, 2, 0)],
    ['Spend limit', wave(6, 0, 5, 10, 26, 2, 1)],
    ['Blocked', wave(2, 3, 4, 5, 60)],
    ['Complete', wave(0, 5, 4, 5, 15, 0, 0)],
    ['Final pod', wave(1, 6, 5, 10, 40, 1, 1)],
    ['Below floor', wave(2, 1, 5, 5, 30, 2, 0)],
  ),
)
const digest = (logs: [string, string, number?][], groups: [string, number][]) =>
  r(
    {
      logs: logs.map(([service, trace, status = 500]) => ({
        service,
        trace,
        status,
        note: 'internal',
      })),
    },
    200,
    groups.map(([service, count]) => ({ service, count })),
  )
define(
  'A06.3',
  code(
    `import {include} from './policy.js'
export default ({logs})=>{
 const groups=new Map()
 for(const row of logs.filter(include)){
 if(!groups.has(row.service))groups.set(row.service,new Set())
 groups.get(row.service).add(row.trace)}
 const body=Array.from(groups,([service,set])=>({service,count:set.size})).filter(g=>g.count>=2).sort((a,b)=>b.count-a.count||(a.service<b.service?-1:1))
 return {body,status:200}
}`,
    {
      'policy.js': `export const include=x=>x.status>=500&&['parts','dispatch'].includes(x.service)`,
    },
  ),
  code(
    `import {count} from './policy.js'
export default i=>{
 const body=['dispatch','parts'].map(service=>({service,count:count(service,i.logs)})).filter(x=>x.count>1)
 return {body:body.sort((a,b)=>b.count-a.count),status:200}
}`,
    {
      'policy.js': `export function count(s,rows){const unique=[];for(const r of rows)if(r.service===s&&r.status>499&&!unique.includes(r.trace))unique.push(r.trace);return unique.length}`,
    },
  ),
  cases(
    'Filter before deduplication, suppress singletons and return counts only.',
    [
      'Repeats',
      digest(
        [
          ['parts', 'a'],
          ['parts', 'a'],
          ['dispatch', 'x'],
          ['parts', 'b', 503],
        ],
        [['parts', 2]],
      ),
    ],
    [
      'Suppressed',
      digest(
        [
          ['private', 'a'],
          ['private', 'b'],
          ['parts', 'a'],
          ['parts', 'b', 404],
        ],
        [],
      ),
    ],
    [
      'Tied groups',
      digest(
        [
          ['parts', 'x'],
          ['dispatch', 'x'],
          ['parts', 'y'],
          ['dispatch', 'y'],
        ],
        [
          ['dispatch', 2],
          ['parts', 2],
        ],
      ),
    ],
    [
      'Severity order',
      digest(
        [
          ['parts', 'a', 200],
          ['parts', 'a'],
          ['parts', 'b'],
          ['parts', 'c'],
          ['dispatch', 'z'],
          ['dispatch', 'x'],
        ],
        [
          ['parts', 3],
          ['dispatch', 2],
        ],
      ),
    ],
    ['Empty', digest([], [])],
  ),
)
const ledger =
  'CREATE TABLE ledger(region TEXT, seq INTEGER, item TEXT, sent INTEGER DEFAULT 0, PRIMARY KEY(region,seq));'
const accept = `export function accept(db,region,seq,item){
 db.exec('BEGIN IMMEDIATE')
 const row=db.prepare('SELECT item FROM ledger WHERE region=? AND seq=?').get(region,seq)
 const head=db.prepare('SELECT coalesce(max(seq),0) AS n FROM ledger WHERE region=?').get(region)
 let status=409
 if(row)status=row.item===item?200:409
 else if(seq===head.n+1){db.prepare('INSERT INTO ledger(region,seq,item) VALUES(?,?,?)').run(region,seq,item);status=201}
 db.exec('COMMIT');return status
}`
const acceptAlt = `export function accept(db,region,seq,item){
 const added=db.prepare('INSERT OR IGNORE INTO ledger(region,seq,item) SELECT ?,?,? WHERE ?=(SELECT count(*)+1 FROM ledger WHERE region=?)').run(region,seq,item,seq,region)
 if(added.changes)return 201
 return db.prepare('SELECT 1 FROM ledger WHERE region=? AND seq=? AND item=?').get(region,seq,item)?200:409
}`
const flush = `export async function flush(db,region,limit,call){
 const pending=db.prepare('SELECT region,seq,item FROM ledger WHERE region=? AND sent=0 ORDER BY seq LIMIT ?').all(region,limit)
 let delivered=0,blocked=false
 for(const row of pending){
   try{await call(row)}catch{blocked=true;break}
   db.prepare('UPDATE ledger SET sent=1 WHERE region=? AND seq=?').run(region,row.seq)
   delivered++
 }
 const {remaining}=db.prepare('SELECT count(*) AS remaining FROM ledger WHERE region=? AND sent=0').get(region)
 return {delivered,remaining,blocked}
}`
const flushAlt = `export async function flush(db,region,limit,call){
 const rows=db.prepare('SELECT seq,item FROM ledger WHERE sent=0 AND region=? ORDER BY seq').all(region)
 let delivered=0
 while(delivered<Math.min(limit,rows.length)){
  const {seq,item}=rows[delivered]
  const ok=await call({region,item,seq}).catch(()=>false)
  if(!ok)return {delivered,remaining:rows.length-delivered,blocked:true}
  db.prepare('UPDATE ledger SET sent=1 WHERE seq=? AND region=?').run(seq,region);delivered++
 }
 return {delivered,remaining:rows.length-delivered,blocked:false}
}`
// Each letter denotes its item at a one-based sequence. Capitals are acknowledged.
function snapshot(west: string, east: string, restart = false) {
  const records = (region: string, items: string) =>
    [...items].map((v, i) => ({
      region,
      seq: i + 1,
      item: v.toUpperCase(),
      sent: Number(v === v.toUpperCase()),
    }))
  return {
    inspect: 'SELECT * FROM ledger ORDER BY region,seq',
    rows: [...records('east', east), ...records('west', west)],
    restart,
  }
}
const put = (
  seq: number,
  item: string,
  status: number,
  west: string,
  east = '',
  region = 'west',
  restart = false,
) => r({ region, seq, item }, status, null, snapshot(west, east, restart))
const ledgerEntry = `import {accept} from './ledger.js'
export default ({region,seq,item},{db})=>({status:accept(db,region,seq,item),body:null})`
define(
  'A07.1',
  code(ledgerEntry, { 'ledger.js': accept }),
  code(ledgerEntry, { 'ledger.js': acceptAlt }),
  [
    c('Append', 'Insert a pending regional row.', put(1, 'A', 201, 'a'), put(2, 'B', 201, 'ab')),
    c(
      'Reopened replay',
      'Inspect the original key even after a later append.',
      put(1, 'A', 201, 'a'),
      put(2, 'B', 201, 'ab'),
      put(1, 'A', 200, 'ab', '', 'west', true),
    ),
    c(
      'Gap',
      'Require the next contiguous sequence.',
      put(2, 'B', 409, ''),
      put(1, 'A', 201, 'a'),
      put(3, 'C', 409, 'a'),
    ),
    c('Collision', 'Retain the initial payload.', put(1, 'Q', 201, 'q'), put(1, 'R', 409, 'q')),
    c(
      'Regional isolation',
      'Compute a separate high watermark per region.',
      put(1, 'A', 201, 'a'),
      put(1, 'D', 201, 'a', 'd', 'east'),
      put(2, 'E', 201, 'a', 'de', 'east'),
    ),
  ],
  ledger,
)
const relayEntry = `import {flush} from './relay.js'
export default async({region,limit},{db,call})=>({status:200,body:await flush(db,region,limit,call)})`
const delivery = (region: string, seq: number, item: string) => ({ region, seq, item })
const a = delivery('west', 1, 'A'),
  b = delivery('west', 2, 'B'),
  d = delivery('east', 1, 'D'),
  third = delivery('west', 3, 'C')
type Command = ReturnType<typeof delivery>
function relay(
  input: { region: string; limit: number },
  status: number,
  west: string,
  east: string,
  calls: Command[],
  blocked = false,
  restart = false,
) {
  const remaining = [...(input.region === 'west' ? west : east)].filter(
    (x) => x === x.toLowerCase(),
  ).length
  const delivered = calls.length - Number(blocked)
  const body = status >= 400 ? null : { delivered, remaining, blocked }
  return r(input, status, body, {
    ...snapshot(west, east, restart),
    calls,
    replies: calls.map((_, i) => (i < delivered ? true : 'timeout')),
  })
}
const drain = (
  limit: number,
  west: string,
  calls: Command[],
  blocked = false,
  restart = false,
  east = 'd',
  region = 'west',
) => relay({ region, limit }, 200, west, east, calls, blocked, restart)
define(
  'A07.2',
  code(relayEntry, { 'relay.js': flush }),
  code(relayEntry, { 'relay.js': flushAlt }),
  [
    c('Small batch', 'Respect the limit and skip sent rows.', drain(1, 'ABc', [b])),
    c(
      'Partial progress',
      'Persist earlier acknowledgments on timeout.',
      drain(3, 'ABc', [b, third], true),
      drain(3, 'ABC', [third], false, true),
    ),
    c('First call blocked', 'Stop at the first rejection.', drain(3, 'Abc', [b], true)),
    c(
      'No pending rows',
      'Do not deliver acknowledged rows twice.',
      drain(2, 'ABC', [b, third]),
      drain(3, 'ABC', []),
    ),
    c(
      'Regional isolation',
      'Use both region and sequence in each acknowledgment.',
      drain(2, 'Abc', [d], false, false, 'D', 'east'),
      drain(2, 'ABC', [b, third], false, true, 'D'),
    ),
  ],
  ledger +
    "INSERT INTO ledger VALUES('west',1,'A',1),('west',2,'B',0),('west',3,'C',0),('east',1,'D',0)",
)
const dispatch = `import {accept} from './ledger.js'
import {flush} from './relay.js'
export default async({region,seq,item,limit},{db,call})=>{
 if(!Number.isInteger(seq)||seq<1||!Number.isInteger(limit)||limit<1||limit>3)return {status:400,body:null}
 const status=accept(db,region,seq,item)
 if(status===409)return {status,body:null}
 const body=await flush(db,region,limit,call)
 return {status:body.remaining?202:status,body}
}`
const dispatchAlt = `import * as ledger from './ledger.js'
import * as relay from './relay.js'
export default async (input,io)=>{
 const {seq,item,region,limit}=input
 const valid=Number.isInteger(seq)&&seq>0&&[1,2,3].includes(limit)
 const result=valid?ledger.accept(io.db,region,seq,item):400
 if(result>=400)return {body:null,status:result}
 const stats=await relay.flush(io.db,region,limit,io.call)
 return {body:stats,status:stats.remaining===0?result:202}
}`
const ship = (
  cmd: Command,
  limit: number,
  status: number,
  west: string,
  calls: Command[],
  blocked = false,
  restart = false,
  east = '',
) => relay({ ...cmd, limit }, status, west, east, calls, blocked, restart)
define(
  'A07.3',
  code(dispatch, { 'ledger.js': accept, 'relay.js': flush }),
  code(dispatchAlt, { 'ledger.js': acceptAlt, 'relay.js': flushAlt }),
  [
    c(
      'Acknowledged replay',
      'Never redeliver an acknowledged command.',
      ship(a, 1, 201, 'A', [a]),
      ship(a, 1, 200, 'A', [], false, true),
    ),
    c(
      'Backlog',
      'Resume the oldest pending command before newer arrivals.',
      ship(a, 2, 202, 'a', [a], true),
      ship(b, 1, 202, 'Ab', [a], false, true),
      ship(b, 3, 200, 'AB', [b]),
    ),
    c(
      'Changed replay',
      'Reject conflicts without flushing pending rows.',
      ship(a, 1, 202, 'a', [a], true),
      ship({ ...a, item: 'Z' }, 1, 409, 'a', []),
    ),
    c('Gap', 'A gap cannot trigger delivery.', ship(b, 2, 409, '', [])),
    c(
      'Other region',
      'A carrier outage must stay local to its region.',
      ship(a, 1, 202, 'a', [a], true),
      ship(d, 1, 201, 'a', [d], false, false, 'D'),
      ship(a, 1, 200, 'A', [a], false, true, 'D'),
    ),
    c(
      'Validation',
      'Validate the limit before any database writes.',
      ship(a, 0, 400, '', []),
      ship(a, 4, 400, '', []),
      ship(a, 1.5, 400, '', []),
    ),
    c(
      'Invalid sequence',
      'Require a positive integer sequence.',
      ship({ ...a, seq: 0 }, 1, 400, '', []),
      ship({ ...a, seq: 1.2 }, 1, 400, '', []),
    ),
    c(
      'Partial timeout',
      'Keep earlier acknowledgments and retry only the blocked tail.',
      ship(a, 2, 202, 'a', [a], true),
      ship(b, 2, 202, 'Ab', [a, b], true),
      ship(third, 3, 201, 'ABC', [b, third], false, true),
    ),
  ],
  ledger,
)
