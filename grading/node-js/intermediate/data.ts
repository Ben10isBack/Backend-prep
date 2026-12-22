import { check as c, request as r, code, define } from './spec.ts'
const ticket = { id: 7, title: 'Lathe', note: 'internal', owner: 'sam' }
define(
  'I01.1',
  code(
    `import {present} from "./view.js"
export default ({version,ticket})=>version===1||version===2?{status:200,body:present(ticket,version)}:{status:406,body:null}`,
    {
      'view.js': `export function present({id,title},version){return version===1?{id,title}:{id,summary:title}}`,
    },
  ),
  code(
    `import * as view from "./view.js"
export default input=>{const body=view.present(input.ticket,input.version);return {status:body?200:406,body}}`,
    {
      'view.js': `export const present=(row,v)=>{switch(v){case 1:return {id:row.id,title:row.title};case 2:return {id:row.id,summary:row.title};default:return null}}`,
    },
  ),
  [1, 2, 3, '1']
    .map((v) =>
      c(
        'Version ' + JSON.stringify(v),
        'Expose only the two agreed fields and reject unknown versions.',
        r(
          { version: v, ticket },
          typeof v === 'number' && v < 3 ? 200 : 406,
          v === 1 ? { id: 7, title: 'Lathe' } : v === 2 ? { id: 7, summary: 'Lathe' } : null,
        ),
      ),
    )
    .concat(
      c(
        'Another ticket',
        'Project values from the current record.',
        r({ version: 2, ticket: { id: 1, title: 'Desk', cost: 3 } }, 200, {
          id: 1,
          summary: 'Desk',
        }),
      ),
    ),
)
const ids = [12, 2, 8, 5]
define(
  'I01.2',
  `export default ({ids,after,limit})=>{if(!Number.isInteger(limit)||limit<1||limit>3)return {status:400,body:null};const rows=ids.filter(x=>x>after).sort((a,b)=>a-b);const items=rows.slice(0,limit);return {status:200,body:{items,next:rows.length>limit?items.at(-1):null}}}`,
  `export default ({ids,after,limit})=>{if(![1,2,3].includes(limit))return {status:400,body:null};const items=[];let next=null;for(const n of ids.sort((a,b)=>a-b)){if(n<=after)continue;if(items.length===limit){next=items[limit-1];break}items.push(n)}return {status:200,body:{items,next}}}`,
  [
    c(
      'First page',
      'Sort numerically before taking a page.',
      r({ ids, after: 0, limit: 2 }, 200, { items: [2, 5], next: 5 }),
    ),
    c(
      'Last full page',
      'Look ahead before issuing the next cursor.',
      r({ ids, after: 5, limit: 2 }, 200, { items: [8, 12], next: null }),
    ),
    c(
      'Deleted cursor',
      'Compare IDs even when the cursor row has gone.',
      r({ ids, after: 6, limit: 1 }, 200, { items: [8], next: 8 }),
    ),
    c(
      'End of feed',
      'Keep the empty page shape.',
      r({ ids, after: 12, limit: 2 }, 200, { items: [], next: null }),
    ),
    ...[0, 4, 1.5].map((limit) =>
      c(
        'Limit ' + limit,
        'Accept integer limits from one through three.',
        r({ ids, after: 0, limit }, 400, null),
      ),
    ),
  ],
)
define(
  'I01.3',
  `export default ({version,match,title})=>{if(match==null)return {status:428,body:null};if(match!==version)return {status:412,body:null};return {status:200,headers:{etag:'"'+(version+1)+'"'},body:{title,version:version+1}}}`,
  `export default input=>{const v=input.version+1;if(input.version===input.match)return {body:{version:v,title:input.title},headers:{etag:JSON.stringify(String(v))},status:200};return {status:input.match==null?428:412,body:null}}`,
  [2, 1, null, '2', 0, 18].map((match, i) => {
    const version = i === 5 ? 18 : 2
    return c(
      'Edit ' + (i + 1),
      'Check the precondition before incrementing the version.',
      r(
        { version, match, title: 'Press' },
        match === version ? 200 : match === null ? 428 : 412,
        match === version ? { version: version + 1, title: 'Press' } : null,
        match === version ? { headers: { etag: '"' + (version + 1) + '"' } } : {},
      ),
    )
  }),
)
const migration =
  "CREATE TABLE jobs(id INTEGER PRIMARY KEY,title TEXT);INSERT INTO jobs VALUES(1,'Bench'),(2,'Drill');"
const migrate = {
  inspect: 'SELECT * FROM jobs ORDER BY id',
  rows: [
    { id: 1, title: 'Bench', priority: 0 },
    { id: 2, title: 'Drill', priority: 0 },
  ],
}
define(
  'I02.1',
  `export default (_, {db})=>{db.exec("CREATE TABLE IF NOT EXISTS versions(v INTEGER PRIMARY KEY)");if(!db.prepare("SELECT v FROM versions WHERE v=2").get()){db.exec("BEGIN; ALTER TABLE jobs ADD COLUMN priority INTEGER NOT NULL DEFAULT 0; INSERT INTO versions VALUES(2); COMMIT")}return {status:200,body:{version:2}}}`,
  `export default (_, {db})=>{const sql=db.prepare("SELECT sql FROM sqlite_master WHERE name='jobs'").get().sql;if(!sql.includes("priority"))db.exec("ALTER TABLE jobs ADD COLUMN priority INTEGER NOT NULL DEFAULT 0");return {status:200,body:{version:2}}}`,
  [
    c('Upgrade', 'An upgrade must preserve both jobs.', r({}, 200, { version: 2 }, migrate)),
    c(
      'Repeated deploy',
      'A second execution must be safe.',
      r({}, 200, { version: 2 }, migrate),
      r({}, 200, { version: 2 }, migrate),
    ),
    c(
      'Reopen database',
      'Persist the schema guard across a reopened connection.',
      r({}, 200, { version: 2 }, migrate),
      r({}, 200, { version: 2 }, { ...migrate, restart: true }),
    ),
    c(
      'Original titles',
      'Keep titles as stored.',
      r(
        {},
        200,
        { version: 2 },
        {
          inspect: 'SELECT title FROM jobs ORDER BY id',
          rows: [{ title: 'Bench' }, { title: 'Drill' }],
        },
      ),
    ),
  ],
  migration,
)
const jobs =
  "CREATE TABLE jobs(id INTEGER PRIMARY KEY, site TEXT, cost INTEGER); INSERT INTO jobs VALUES(1,'A',40),(2,'B',12),(3,'A',10),(4,'A',12),(5,'A',12)"
const plan = "EXPLAIN QUERY PLAN SELECT id FROM jobs WHERE site='A' ORDER BY cost,id"
define(
  'I02.2',
  `export default ({site},{db})=>{db.exec("CREATE INDEX IF NOT EXISTS feed ON jobs(site,cost,id)");return {status:200,body:db.prepare("SELECT id FROM jobs WHERE site=? ORDER BY cost,id").all(site)}}`,
  `export default (q,{db})=>{db.exec("CREATE INDEX IF NOT EXISTS sorted ON jobs(site,cost)");const rows=db.prepare("SELECT id,cost FROM jobs WHERE site=? ORDER BY cost ASC,id ASC").all(q.site);return {body:rows.map(({id})=>({id})),status:200}}`,
  ['A', 'B', 'C', 'a'].map((site) =>
    c(
      'Site ' + site,
      'Use an index with the equality key before the sort key.',
      r(
        { site },
        200,
        (site === 'A' ? [3, 4, 5, 1] : site === 'B' ? [2] : []).map((id) => ({ id })),
        { inspect: plan, indexed: true },
      ),
    ),
  ),
  jobs,
)
const stock =
  'CREATE TABLE stock(id INTEGER PRIMARY KEY,qty INTEGER);INSERT INTO stock VALUES(1,5);CREATE TABLE moves(ref TEXT UNIQUE,qty INTEGER);'
const take = (ref: string, n: number, status: number, qty: number, stored: string | null) =>
  r({ ref, n }, status, null, {
    inspect: 'SELECT stock.qty,moves.ref,moves.qty AS moved FROM stock LEFT JOIN moves ON 1',
    rows: [{ qty, ref: stored, moved: stored === null ? null : 5 - qty }],
  })
define(
  'I02.3',
  `export default ({ref,n},{db})=>{db.exec("BEGIN");try{if(!db.prepare("UPDATE stock SET qty=qty-? WHERE id=1 AND qty>=?").run(n,n).changes)throw Error();db.prepare("INSERT INTO moves VALUES(?,?)").run(ref,n);db.exec("COMMIT");return {status:201,body:null}}catch{db.exec("ROLLBACK");return {status:409,body:null}}}`,
  `export default ({ref,n},{db})=>{db.exec("BEGIN IMMEDIATE");let ok=false;try{db.prepare("INSERT INTO moves VALUES(?,?)").run(ref,n);ok=db.prepare("UPDATE stock SET qty=qty-? WHERE qty>=?").run(n,n).changes===1}catch{}db.exec(ok?"COMMIT":"ROLLBACK");return {status:ok?201:409,body:null}}`,
  [
    c('Reserve two', 'Record one movement per success.', take('A', 2, 201, 3, 'A')),
    c(
      'Duplicate reference',
      'A failed insert must roll back the decrement.',
      take('a', 2, 201, 3, 'a'),
      take('a', 2, 409, 3, 'a'),
    ),
    c('Out of stock', 'Leave both tables untouched.', take('x', 6, 409, 5, null)),
    c(
      'Last unit',
      'Accept the exact balance and reject the next move.',
      take('z', 5, 201, 0, 'z'),
      take('q', 1, 409, 0, 'z'),
    ),
  ],
  stock,
)
define(
  'I02.4',
  `export default async({site},{call})=>{let id;try{id=await call('acquire');const count=await call({id,site});return {status:200,body:{count}}}catch{return {status:503,body:null}}finally{if(id!=null)await call({release:id})}}`,
  `export default async(i,{call})=>{const fail={status:503,body:null};let id;try{id=await call("acquire")}catch{return fail}const result=await call({site:i.site,id}).then(count=>({status:200,body:{count}}),()=>fail);await call({release:id});return result}`,
  [4, 'timeout', 0, 12]
    .map((n, i) =>
      c(
        'Lease ' + i,
        'Release an acquired lease once even after a failed query.',
        r({ site: 'B' }, n === 'timeout' ? 503 : 200, n === 'timeout' ? null : { count: n }, {
          replies: [i, n, true],
          calls: ['acquire', { id: i, site: 'B' }, { release: i }],
        }),
      ),
    )
    .concat(
      c(
        'No free lease',
        'Never release a lease that was not acquired.',
        r({ site: 'A' }, 503, null, { replies: ['timeout'], calls: ['acquire'] }),
      ),
    ),
)
const restore =
  "CREATE TABLE saved(id INTEGER PRIMARY KEY,title TEXT NOT NULL);INSERT INTO saved VALUES(9,'Old')"
const prev = [{ id: 9, title: 'Old' }],
  fresh = [
    { id: 1, title: 'Fan' },
    { id: 2, title: 'Saw' },
  ]
define(
  'I02.5',
  `export default ({rows,total},{db})=>{if(!rows.length||rows.length!==total)return {status:422,body:null};db.exec("BEGIN");try{db.exec("DELETE FROM saved");for(const row of rows)db.prepare("INSERT INTO saved VALUES(?,?)").run(row.id,row.title);db.exec("COMMIT");return {status:200,body:null}}catch{db.exec("ROLLBACK");return {status:422,body:null}}}`,
  `export default ({rows,total},{db})=>{const bad={status:422,body:null};if(!total||total!==rows.length||new Set(rows.map(r=>r.id)).size!==total||rows.some(r=>r.title==null))return bad;db.exec("BEGIN IMMEDIATE; DELETE FROM saved");const insert=db.prepare("INSERT INTO saved(title,id) VALUES(?,?)");rows.forEach(x=>insert.run(x.title,x.id));db.exec("COMMIT");return {status:200,body:null}}`,
  [fresh, [fresh[0], fresh[0]], [], [fresh[0]], [fresh[0], { id: 2, title: null }]].map((rows, i) =>
    c(
      ['Replace', 'Duplicate', 'Empty', 'Truncated', 'Missing title'][i],
      'Invalid snapshots must preserve the previous rows.',
      r({ rows, total: i === 2 ? 0 : 2 }, i ? 422 : 200, null, {
        inspect: 'SELECT * FROM saved ORDER BY id',
        rows: i ? prev : fresh,
      }),
    ),
  ),
  restore,
)
