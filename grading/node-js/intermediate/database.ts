import { check as c, request as r, define } from './spec.ts'

function query(sql: string, args: string) {
  return (
    'export default (input,{db})=>({status:200,body:db.prepare(' +
    JSON.stringify(sql) +
    ').all(' +
    args +
    ')})'
  )
}
const parts =
  "CREATE TABLE parts(id INTEGER PRIMARY KEY,name TEXT);CREATE TABLE usage(ticket INTEGER,part INTEGER REFERENCES parts(id),qty INTEGER,PRIMARY KEY(ticket,part));INSERT INTO parts VALUES(1,'Belt'),(2,'Bolt'),(9,'Seal'); INSERT INTO usage VALUES(10,9,1),(10,1,2),(11,1,7),(12,2,3),(12,9,4)"
const part = (id: number, name: string, qty: number) => ({ id, name, qty })
define(
  'I01D.1',
  query(
    'SELECT p.id,p.name,u.qty FROM usage u JOIN parts p ON p.id=u.part WHERE u.ticket=? ORDER BY p.id',
    'input.ticket',
  ),
  query(
    'SELECT part AS id,(SELECT name FROM parts WHERE id=part) AS name,qty FROM usage WHERE ticket=? ORDER BY part',
    'input.ticket',
  ),
  [
    [part(1, 'Belt', 2), part(9, 'Seal', 1)],
    [],
    [part(1, 'Belt', 7)],
    [part(2, 'Bolt', 3), part(9, 'Seal', 4)],
  ].map((rows, i) =>
    c(
      ['Two parts', 'No parts', 'Shared part', 'Different pair'][i],
      'Select just the requested ticket and order by part ID.',
      r({ ticket: [10, 99, 11, 12][i] }, 200, rows),
    ),
  ),
  parts,
)

const queue =
  "CREATE TABLE machines(id INTEGER PRIMARY KEY,site TEXT); CREATE TABLE work(id INTEGER PRIMARY KEY,machine INTEGER REFERENCES machines(id),status TEXT,cents INTEGER); INSERT INTO machines VALUES(1,'north'),(2,'north'),(3,'west'),(4,'west'),(5,'west'),(6,'west'); INSERT INTO work VALUES(1,1,'open',30),(2,1,'open',20),(3,1,'closed',900),(4,2,'closed',80),(5,3,'open',50),(6,4,'open',40),(7,4,'open',10),(8,5,'open',75)"
function counts(site: string, status: string, values: number[][]) {
  return r(
    { site, status },
    200,
    values.map(([id, jobs]) => ({ id, jobs })),
  )
}
define(
  'I01D.2',
  query(
    'SELECT m.id,COUNT(w.id) AS jobs FROM machines m LEFT JOIN work w ON w.machine=m.id AND w.status=? WHERE m.site=? GROUP BY m.id ORDER BY m.id',
    'input.status,input.site',
  ),
  query(
    'SELECT m.id,(SELECT COUNT(*) FROM work WHERE machine=m.id AND status=?) AS jobs FROM machines m WHERE site=? ORDER BY id',
    'input.status,input.site',
  ),
  [
    c(
      'Open queues',
      'Keep the zero for the second machine.',
      counts('north', 'open', [
        [1, 2],
        [2, 0],
      ]),
    ),
    c(
      'Closed queues',
      'Bind the requested status.',
      counts('north', 'closed', [
        [1, 1],
        [2, 1],
      ]),
    ),
    c(
      'No matching work',
      'Keep every machine even when no jobs match.',
      counts('west', 'closed', [
        [3, 0],
        [4, 0],
        [5, 0],
        [6, 0],
      ]),
    ),
    c('No machines', 'Respect the site filter.', counts('east', 'open', [])),
    c(
      'Idle machine',
      'Count work IDs rather than joined rows.',
      counts('west', 'open', [
        [3, 1],
        [4, 2],
        [5, 1],
        [6, 0],
      ]),
    ),
  ],
  queue,
)
function totals(site: string, min: number, values: number[][]) {
  return r(
    { site, min },
    200,
    values.map(([id, total]) => ({ id, total })),
  )
}
define(
  'I01D.3',
  query(
    "SELECT m.id,SUM(w.cents) AS total FROM machines m JOIN work w ON m.id=w.machine WHERE m.site=? AND w.status='open' GROUP BY m.id HAVING SUM(w.cents)>=? ORDER BY total DESC,m.id",
    'input.site,input.min',
  ),
  query(
    "SELECT * FROM (SELECT machine AS id,SUM(cents) AS total FROM work WHERE status='open' AND machine IN (SELECT id FROM machines WHERE site=?) GROUP BY machine) WHERE total>=? ORDER BY total DESC,id",
    'input.site,input.min',
  ),
  [
    c('Small jobs add up', 'Filter after summing.', totals('north', 50, [[1, 50]])),
    c(
      'Equal totals',
      'Sort highest first and break ties by ID.',
      totals('west', 50, [
        [5, 75],
        [3, 50],
        [4, 50],
      ]),
    ),
    c('No closed costs', 'Exclude closed jobs before grouping.', totals('north', 51, [])),
    c('One match', 'Apply the threshold to every group.', totals('west', 70, [[5, 75]])),
    c('Zero threshold', 'Only machines with open work qualify.', totals('north', 0, [[1, 50]])),
  ],
  queue,
)
function page(ids: number[], rows: number[][] | 'timeout', jobs: number[][]) {
  const replies = rows === 'timeout' ? [rows] : [rows.map(([machine, job]) => ({ machine, job }))]
  return r(
    { ids },
    rows === 'timeout' ? 503 : 200,
    rows === 'timeout' ? null : ids.map((id, i) => ({ id, jobs: jobs[i] })),
    ids.length ? { calls: [{ machines: ids }], replies } : {},
  )
}
define(
  'I01D.4',
  `export default async ({ids},{call})=>{
 const groups=new Map(ids.map(id=>[id,[]]))
 try{
 if(ids.length)for(const {machine,job} of await call({machines:ids}))groups.get(machine).push(job)
 return {status:200,body:ids.map(id=>({id,jobs:groups.get(id).sort((a,b)=>a-b)}))}
 }catch{return {status:503,body:null}}
 }`,
  `export default async({ids},{call})=>{
 try{
 const rows=ids.length?await call({machines:ids}):[]
 const groups=Object.create(null)
 for(const {machine,job} of rows.sort((a,b)=>a.job-b.job))(groups[machine]??=[]).push(job)
 return {status:200,body:ids.map(id=>({id,jobs:groups[id]??[]}))}
 }catch{return {status:503,body:null}}
 }`,
  [
    c('One idle machine', 'Preserve the original page order.', page([4, 1], [[1, 8]], [[], [8]])),
    c(
      'Mixed rows',
      'Group before returning sorted IDs.',
      page(
        [1, 3],
        [
          [3, 12],
          [1, 2],
          [3, 3],
        ],
        [[2], [3, 12]],
      ),
    ),
    c('Empty page', 'Avoid work for an empty page.', page([], [], [])),
    c('Unavailable', 'Return 503 if the batch fails.', page([6], 'timeout', [])),
    c(
      'Idle page',
      'One batch suffices even when it returns nothing.',
      page([8, 6, 4], [], [[], [], []]),
    ),
  ],
)
const estimates =
  'CREATE TABLE estimates(id INTEGER PRIMARY KEY,version INTEGER,cents INTEGER);INSERT INTO estimates VALUES(1,2,50),(2,0,70)'
const row = (id: number, version: number, cents: number) => ({ id, version, cents })
const a = row(1, 2, 50),
  b = row(2, 0, 70),
  updated = row(1, 3, 80)
function edit(input: typeof a, status: number, rows: (typeof a)[], restart = false) {
  return r(input, status, status === 200 ? rows.find((x) => x.id === input.id) : null, {
    inspect: 'SELECT * FROM estimates ORDER BY id',
    rows,
    restart,
  })
}
define(
  'I02.6',
  `export default ({id,version,cents},{db})=>{
 const n=db.prepare('UPDATE estimates SET cents=?,version=version+1 WHERE id=? AND version=?').run(cents,id,version).changes
 const current=db.prepare('SELECT * FROM estimates WHERE id=?').get(id)
 return {status:n?200:current?409:404,body:n?current:null}
 }`,
  `export default ({id,version,cents},{db})=>{
 const done=db.prepare('UPDATE estimates SET version=version+1,cents=? WHERE version=? AND id=?').run(cents,version,id)
 if(done.changes)return {status:200,body:{id,cents,version:version+1}}
 const exists=db.prepare('SELECT id FROM estimates WHERE id=?').get(id)
 return {status:exists?409:404,body:null}
 }`,
  [
    c(
      'Current version',
      'Increment the version and leave neighbors intact.',
      edit(row(1, 2, 80), 200, [updated, b]),
    ),
    c(
      'Two editors',
      'The second writer still has the old version.',
      edit(row(1, 2, 80), 200, [updated, b]),
      edit(row(1, 2, 90), 409, [updated, b]),
    ),
    c('Missing estimate', 'Do not insert a new estimate.', edit(row(7, 0, 60), 404, [a, b])),
    c(
      'Zero values',
      'Zero is a valid version and amount.',
      edit(row(2, 0, 0), 200, [a, row(2, 1, 0)]),
    ),
    c(
      'Reopen and refresh',
      'Preserve the winner across restart and accept a refreshed edit.',
      edit(row(1, 2, 80), 200, [updated, b]),
      edit(row(1, 2, 90), 409, [updated, b], true),
      edit(row(1, 3, 90), 200, [row(1, 4, 90), b]),
    ),
    c('Future version', 'Only equality authorizes an edit.', edit(row(1, 4, 99), 409, [a, b])),
  ],
  estimates,
)
