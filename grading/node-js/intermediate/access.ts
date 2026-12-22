import { check as c, request as r, code, define } from './spec.ts'
const tech = { site: 'north', role: 'tech', id: 4 }
const row = { site: 'north', id: 71, title: 'Press', note: 'private' }
define(
  'I03.1',
  `export default ({actor,record})=>!record||record.site!==actor.site?{status:404,body:null}:{status:200,body:{id:record.id,title:record.title}}`,
  `export default input=>{if(input.record?.site===input.actor.site){const {id,title}=input.record;return {status:200,body:{title,id}}}return {status:404,body:null}}`,
  [row, { ...row, site: 'south' }, null, { ...row, id: 52, title: 'Gear' }].map((record, i) =>
    c(
      ['Local', 'Other site', 'Missing', 'New asset'][i],
      'Scope by actor.site. Omit internal fields.',
      r(
        { actor: tech, record, site: record?.site },
        record?.site === tech.site ? 200 : 404,
        record?.site === tech.site ? { id: record.id, title: record.title } : null,
      ),
    ),
  ),
)
define(
  'I03.2',
  code(
    `import {allowed} from "./policy.js"
export default ({actor,job})=>({status:allowed(actor,job)?200:403,body:null})`,
    {
      'policy.js': `export const allowed=(a,j)=>a.site===j.site&&(a.role==="lead"||(a.role==="tech"&&a.id===j.assignee))`,
    },
  ),
  code(
    `import * as p from "./policy.js"
export default x=>{if(p.allowed(x.actor,x.job))return {status:200,body:null};return {status:403,body:null}}`,
    {
      'policy.js': `export function allowed(a,j){if(j.site!==a.site)return false;switch(a.role){case "lead":return true;case "tech":return j.assignee===a.id;default:return false}}`,
    },
  ),
  [
    tech,
    { ...tech, id: 9 },
    { ...tech, role: 'lead', id: 8 },
    { ...tech, site: 'south', role: 'lead' },
    { ...tech, role: 'visitor' },
  ].map((actor, i) =>
    c(
      'Policy ' + (i + 1),
      'Check site before role. Deny any role outside the policy.',
      r({ actor, job: { site: 'north', assignee: 4 } }, [0, 2].includes(i) ? 200 : 403, null),
    ),
  ),
)
define(
  'I03.3',
  `export default async ({requestId,actor,id,allowed},{call})=>{try{await call({requestId,actorId:actor.id,id,decision:allowed?"allow":"deny"})}catch{return {status:503,body:null}}return {status:allowed?200:403,body:null}}`,
  `export default async (i,{call})=>{const status=i.allowed?200:403;const entry={decision:status===200?"allow":"deny",actorId:i.actor.id,id:i.id,requestId:i.requestId};return call(entry).then(()=>({status,body:null}),()=>({status:503,body:null}))}`,
  [true, false, true, false].map((allowed, i) =>
    c(
      ['Approved', 'Denied', 'Audit outage', 'Denied during outage'][i],
      'Send one minimal audit event. An unavailable audit sink blocks the operation.',
      r(
        {
          requestId: 't' + i,
          actor: { ...tech, email: 'private@example.test' },
          id: i,
          allowed,
          note: 'private',
        },
        i >= 2 ? 503 : allowed ? 200 : 403,
        null,
        {
          replies: [i >= 2 ? 'timeout' : true],
          calls: [{ requestId: 't' + i, actorId: 4, id: i, decision: allowed ? 'allow' : 'deny' }],
        },
      ),
    ),
  ),
)
const origin = 'https://desk.example'
define(
  'I04.1',
  `export default ({origin})=>{const ok=['https://desk.example','https://ops.example'].includes(origin);const headers={vary:'Origin'};if(ok){headers['access-control-allow-origin']=origin;headers['access-control-allow-credentials']='true'}return {status:ok?200:403,body:null,headers}}`,
  `export default input=>{const vary='Origin';if(!new Set(["https://ops.example","https://desk.example"]).has(input.origin))return {status:403,body:null,headers:{vary}};return {status:200,body:null,headers:{vary,"access-control-allow-credentials":"true","access-control-allow-origin":input.origin}}}`,
  [
    origin,
    'https://unlisted.example',
    'https://ops.example',
    null,
    'http://desk.example',
    'https://desk.example:444',
  ].map((origin, i) =>
    c(
      'Origin ' + (i + 1),
      'Match complete origins and always vary by Origin.',
      r({ origin }, i === 0 || i === 2 ? 200 : 403, null, {
        headers:
          i === 0 || i === 2
            ? {
                'access-control-allow-origin': origin!,
                'access-control-allow-credentials': 'true',
                vary: 'Origin',
              }
            : { vary: 'Origin' },
      }),
    ),
  ),
)
define(
  'I04.2',
  `export default ({origin,expected,submitted})=>({status:origin==='https://desk.example'&&typeof expected==='string'&&expected.length>0&&submitted===expected?200:403,body:null})`,
  `export default x=>{if(typeof x.submitted!=="string"||!x.submitted||x.origin!=="https://desk.example"||x.submitted!==x.expected)return {status:403,body:null};return {status:200,body:null}}`,
  [
    [origin, 'p', 'p'],
    [origin, 'p', 'q'],
    [null, 'p', 'p'],
    [origin, null, null],
    [origin, '', ''],
    ['https://ops.example', 'p', 'p'],
  ].map(([origin, expected, submitted], i) =>
    c(
      'Write ' + (i + 1),
      'This simulated write needs a trusted origin and a matching nonempty token.',
      r({ origin, expected, submitted }, i === 0 ? 200 : 403, null),
    ),
  ),
)
const hit = (site: string, now: number, wait?: string) =>
  r({ site, now }, wait ? 429 : 200, null, wait ? { headers: { 'retry-after': wait } } : {})
define(
  'I04.3',
  `export default ({site,now},{state})=>{const k=site+':'+Math.floor(now/60);state[k]=(state[k]??0)+1;if(state[k]>2)return {status:429,body:null,headers:{'retry-after':String(60-now%60)}};return {status:200,body:null}}`,
  `export default ({site,now},{state})=>{const start=now-now%60;state.buckets??=new Map();const map=state.buckets;if(map.get(site)?.start!==start)map.set(site,{start,left:2});return map.get(site).left-->0?{status:200,body:null}:{status:429,body:null,headers:{"retry-after":String(start+60-now)}}}`,
  [
    c(
      'Burst',
      'Block the third call until the next minute.',
      hit('A', 0),
      hit('A', 1),
      hit('A', 10, '50'),
    ),
    c(
      'New window',
      'Reset at second 60.',
      hit('A', 57),
      hit('A', 58),
      hit('A', 59, '1'),
      hit('A', 60),
    ),
    c(
      'Separate sites',
      'Do not share counters.',
      hit('A', 11),
      hit('A', 12),
      hit('B', 13),
      hit('A', 14, '46'),
    ),
    c(
      'Later burst',
      'Use the next boundary relative to now.',
      hit('C', 130),
      hit('C', 130),
      hit('C', 131, '49'),
    ),
  ],
)
define(
  'I04.4',
  `export default ({bytes,detected,claimed,id})=>{if(!Number.isInteger(bytes)||bytes<1||bytes>1024)return {status:413,body:null};const ext=detected==='image/png'?'png':detected==='image/jpeg'?'jpg':null;if(!ext||claimed!==detected)return {status:415,body:null};return {status:201,body:{key:'assets/'+id+'.'+ext}}}`,
  `export default input=>{const {bytes,claimed,detected,id}=input;const ext=new Map([['image/jpeg','jpg'],['image/png','png']]).get(claimed);if(!(bytes>0&&bytes<=1024&&Number.isInteger(bytes)))return {status:413,body:null};return claimed===detected&&ext?{status:201,body:{key:['assets',id+'.'+ext].join('/')}}:{status:415,body:null}}`,
  [1024, 1025, 0, 4, 24, 60].map((bytes, i) => {
    const detected = i === 3 ? 'image/jpeg' : i === 4 ? 'text/plain' : 'image/png'
    return c(
      'Upload ' + (i + 1),
      'Prioritize size, then compare detected and declared media types.',
      r(
        {
          id: 20 + i,
          bytes,
          claimed: i === 5 ? 'image/jpeg' : detected,
          detected,
          name: 'scan.bin',
        },
        [201, 413, 413, 201, 415, 415][i],
        i === 0 || i === 3 ? { key: 'assets/' + (20 + i) + (i ? '.jpg' : '.png') } : null,
      ),
    )
  }),
)
