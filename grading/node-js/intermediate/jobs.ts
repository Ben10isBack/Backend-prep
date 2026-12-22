import { define, request as r, check as c } from './spec.ts'
define(
  'I05.1',
  `export default async ({id},{call})=>{for(let n=0;n<3;n++){try{const v=await call({id});if(v.status!==503)return v}catch{}}return {status:504,body:null}}`,
  `export default async ({id},{call})=>{let remaining=3;while(remaining--){const response=await call({id}).catch(()=>null);if(response&&response.status!==503)return {status:response.status,body:response.body}}return {status:504,body:null}}`,
  [['timeout', 200], [400, 200], [503, 'timeout', 503], [200], [503, 404]].map((values, i) => {
    const ix = values.findIndex((v) => typeof v === 'number' && v !== 503)
    const replies = values.map((x) => (x === 'timeout' ? x : { status: x, body: 'reply ' + x }))
    return c(
      'Partner ' + (i + 1),
      'Retry only timeouts or 503. Stop on the first final response.',
      r({ id: i }, ix < 0 ? 504 : Number(values[ix]), ix < 0 ? null : 'reply ' + values[ix], {
        replies,
        calls: Array(ix < 0 ? 3 : ix + 1).fill({ id: i }),
      }),
    )
  }),
)
const book = (key: string, part: string, status: number, ref: string | null, first = false) =>
  r({ key, part }, status, ref ? { ref } : null, {
    replies: first ? [ref ?? 'timeout'] : [],
    calls: first ? [{ part }] : [],
  })
define(
  'I05.2',
  `export default async ({key,part},{state,call})=>{if(state[key])return state[key].part===part?{status:200,body:{ref:state[key].ref}}:{status:409,body:null};try{const ref=await call({part});state[key]={part,ref};return {status:201,body:{ref}}}catch{return {status:503,body:null}}}`,
  `export default async (x,{state,call})=>{const map=state.saved??=new Map();const prev=map.get(x.key);if(prev){if(prev.part!==x.part)return {status:409,body:null};return {status:200,body:prev.body}}const ref=await call({part:x.part}).catch(()=>null);if(ref===null)return {status:503,body:null};const body={ref};map.set(x.key,{part:x.part,body});return {status:201,body}}`,
  [
    c(
      'Same request',
      'Replay without a second booking.',
      book('k', 'Fan', 201, 'a', true),
      book('k', 'Fan', 200, 'a'),
    ),
    c(
      'Conflict',
      'Reject reuse with a changed part.',
      book('k', 'Fan', 201, 'a', true),
      book('k', 'Saw', 409, null),
    ),
    c(
      'Retry failure',
      'Persist only successful bookings.',
      book('m', 'Drill', 503, null, true),
      book('m', 'Drill', 201, 'd', true),
    ),
    c(
      'Different keys',
      'Key the receipt by request.',
      book('a', 'Fan', 201, 'x', true),
      book('b', 'Fan', 201, 'y', true),
    ),
  ],
)
const event = (id: string, v: number, current: number) => r({ id, v }, 200, { current })
define(
  'I05.3',
  `export default ({id,v},{state})=>{state[id]=Math.max(state[id]??0,v);return {status:200,body:{current:state[id]}}}`,
  `export default ({id,v},{state})=>{state.seen??=new Map();const old=state.seen.get(id)??0;if(v>old)state.seen.set(id,v);return {status:200,body:{current:state.seen.get(id)??0}}}`,
  [
    c('Out of order', 'Never overwrite a newer version.', event('p', 3, 3), event('p', 1, 3)),
    c('Duplicate', 'Applying a duplicate must be harmless.', event('p', 4, 4), event('p', 4, 4)),
    c(
      'Interleaved',
      'Keep separate watermarks.',
      event('x', 6, 6),
      event('y', 1, 1),
      event('x', 3, 6),
    ),
    c('Gap', 'Monotonic versions may skip numbers.', event('a', 2, 2), event('a', 9, 9)),
  ],
)
const read = (key: string, t: number, value: number, miss: boolean) =>
  r(
    { key, t, op: 'get' },
    200,
    { value },
    { replies: miss ? [value] : [], calls: miss ? [key] : [] },
  )
define(
  'I06.1',
  `export default async ({key,t,op},{state,call})=>{if(op==="invalidate"){delete state[key];return {status:200,body:null}}if(!state[key]||t>=state[key].until)state[key]={value:await call(key),until:t+10};return {status:200,body:{value:state[key].value}}}`,
  `export default async (x,{state,call})=>{const cache=state.cache??=new Map();if(x.op==="invalidate"){cache.delete(x.key);return {status:200,body:null}}let item=cache.get(x.key);if(!item||x.t-item.t>=10){item={t:x.t,value:await call(x.key)};cache.set(x.key,item)}return {status:200,body:{value:item.value}}}`,
  [
    c(
      'Cache hit',
      'A hit should make zero provider calls.',
      read('a', 0, 0, true),
      read('a', 9, 0, false),
    ),
    c(
      'Expiration',
      'Hits cannot extend the original TTL.',
      read('a', 0, 4, true),
      read('a', 8, 4, false),
      read('a', 10, 7, true),
    ),
    c(
      'Invalidate',
      'Discard the entry on a write.',
      read('p', 3, 7, true),
      r({ op: 'invalidate', key: 'p', t: 4 }, 200, null),
      read('p', 5, 9, true),
    ),
    c(
      'Distinct keys',
      'Cache by part.',
      read('x', 3, 4, true),
      read('y', 4, 5, true),
      read('x', 5, 4, false),
    ),
  ],
)
define(
  'I06.2',
  `export default async ({id,attempt,now},{call})=>{try{await call(id);return {status:200,body:{action:"ack"}}}catch{return {status:200,body:attempt>=3?{action:"dead"}:{action:"retry",at:now+2**attempt}}}}`,
  `export default async (x,{call})=>{let action="ack";const body={};try{await call(x.id)}catch{action=x.attempt<3?"retry":"dead";if(action==="retry")body.at=x.now+Math.pow(2,x.attempt)}return {body:{action,...body},status:200}}`,
  [1, 3, 2, 3].map((attempt, i) =>
    c(
      'Job ' + (i + 1),
      'Acknowledge success, bound retries and stop after the third failed attempt.',
      r(
        { id: i, attempt, now: 20 },
        200,
        i === 3
          ? { action: 'ack' }
          : attempt === 3
            ? { action: 'dead' }
            : { action: 'retry', at: 20 + 2 ** attempt },
        { replies: [i === 3 ? true : 'timeout'], calls: [i] },
      ),
    ),
  ),
)
define(
  'I06.3',
  `export default async ({ids},{call})=>{if(!ids.length)return {status:200,body:[]};const data=await call([...new Set(ids)]);return {status:200,body:ids.map(k=>data[k]??null)}}`,
  `export default async ({ids},{call})=>{const unique=ids.filter((x,i)=>ids.indexOf(x)===i);const rows=unique.length?await call(unique):{};const body=[];for(const id of ids)body.push(rows[id]??null);return {status:200,body}}`,
  [[2, 1, 2], [], [4, 1, 6], [3, 3, 3]].map((ids, i) => {
    const data: Record<number, number> = { 1: 0, 2: 5, 3: 7 }
    return c(
      'Batch ' + (i + 1),
      'Make one ordered, deduplicated call. Restore duplicates and missing values.',
      r(
        { ids },
        200,
        ids.map((k) => data[k] ?? null),
        { calls: ids.length ? [[...new Set(ids)]] : [], replies: ids.length ? [data] : [] },
      ),
    )
  }),
)
