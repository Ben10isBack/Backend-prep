import { define, request, check } from '../intermediate/spec.ts'

// Expected outputs are hand-calculated independently of the two solutions.
function scenario(label: string, rule: string, input: object, body: object | null) {
  return check(label, rule, request(input, body === null ? 503 : 200, body))
}
function route(label: string, healthy: boolean[], n: number, targets: string[] | null) {
  const nodes = healthy.map((ok, i) => ({ id: ['A', 'B', 'C', 'D'][i], healthy: ok }))
  return scenario(
    label,
    'Cycle over healthy nodes only and keep every requested position.',
    { nodes, n },
    targets === null ? null : { targets },
  )
}
define(
  'A00.1',
  `export default ({nodes,n})=>{
 const pool=nodes.filter(x=>x.healthy)
 if(n&&!pool.length)return {status:503,body:null}
 return {status:200,body:{targets:Array.from({length:n},(_,i)=>pool[i%pool.length].id)}}
}`,
  `export default data=>{
 const targets=[]
 while(targets.length<data.n){
 const count=targets.length
 for(const node of data.nodes)if(node.healthy&&targets.length<data.n)targets.push(node.id)
 if(count===targets.length)return {status:503,body:null}
 }
 return {status:200,body:{targets}}
}`,
  [
    route('Middle outage', [true, false, true], 5, ['A', 'C', 'A', 'C', 'A']),
    route('No healthy nodes', [false, false], 1, null),
    route('No demand', [], 0, []),
    route('Only one', [false, true], 3, ['B', 'B', 'B']),
    route('Partial cycle', [true, true, true, true], 2, ['A', 'B']),
  ],
)

function fleet(
  label: string,
  peak: number,
  rate: number,
  budget: number,
  servers: number | null,
  remaining = 0,
) {
  return scenario(
    label,
    'Budget the spare and report capacity after one failure.',
    { peak, rate, budget },
    servers === null ? null : { servers, remaining },
  )
}
define(
  'A00.2',
  `export default ({peak,rate,budget})=>{
 const servers=Math.ceil(peak/rate)+1
 return servers>budget?{status:503,body:null}:{status:200,body:{servers,remaining:(servers-1)*rate}}
}`,
  `export default data=>{
 const live=1+Math.floor((data.peak-1)/data.rate)
 if(live>=data.budget)return {status:503,body:null}
 return {status:200,body:{servers:live+1,remaining:live*data.rate}}
}`,
  [
    fleet('Exact fit', 120, 60, 3, 3, 120),
    fleet('No spare', 120, 60, 2, null),
    fleet('One extra request', 121, 60, 7, 4, 180),
    fleet('Small peak', 1, 100, 9, 2, 100),
    fleet('Zero budget', 1, 5, 0, null),
  ],
)

function cache(
  label: string,
  catalog: number,
  fresh: number,
  hitPct: number,
  limit: number,
  hits: number,
  reads: number,
  over: number,
) {
  return scenario(
    label,
    'Only catalog reads can hit. Floor hits and report nonnegative excess.',
    { catalog, fresh, hitPct, limit },
    { hits, reads, over },
  )
}
define(
  'A00.3',
  `export default ({catalog,fresh,hitPct,limit})=>{
 const hits=Math.floor(catalog*hitPct/100),reads=fresh+catalog-hits
 return {status:200,body:{hits,reads,over:Math.max(0,reads-limit)}}
}`,
  `export default q=>{
 const misses=Math.ceil((100-q.hitPct)*q.catalog/100)
 const reads=misses+q.fresh
 return {status:200,body:{hits:q.catalog-misses,reads,over:reads>q.limit?reads-q.limit:0}}
}`,
  [
    cache('Mixed reads', 7, 2, 50, 4, 3, 6, 2),
    cache('Cold cache', 10, 0, 0, 10, 0, 10, 0),
    cache('Fresh only', 0, 7, 100, 3, 0, 7, 4),
    cache('Warm cache', 12, 2, 100, 8, 12, 2, 0),
    cache('Fractional hits', 3, 1, 60, 1, 1, 3, 2),
  ],
)

function place(label: string, nodes: string[], keys: number[], pairs: string[] | null) {
  return scenario(
    label,
    'Keep input order and wrap the replica to a different machine.',
    { nodes, keys },
    pairs
      ? {
          placements: pairs.map((pair, i) => ({
            key: keys[i],
            primary: pair[0],
            replica: pair[1],
          })),
        }
      : null,
  )
}
define(
  'A00.4',
  `export default ({keys,nodes})=>{
 const n=nodes.length
 if(n<2)return {status:503,body:null}
 return {status:200,body:{placements:keys.map(key=>({key,primary:nodes[key%n],replica:nodes[(key%n+1)%n]}))}}
}`,
  `export default q=>{
 if(q.nodes.length<=1)return {status:503,body:null}
 const placements=[]
 for(const key of q.keys){
 const i=key%q.nodes.length
 placements.push({key,primary:q.nodes[i],replica:q.nodes[i+1]??q.nodes[0]})
 }
 return {status:200,body:{placements}}
}`,
  [
    place('Wraparound', ['A', 'B', 'C'], [5, 0, 1], ['CA', 'AB', 'BC']),
    place('Single machine', ['A'], [1], null),
    place('Duplicate keys', ['Z', 'A'], [1, 1, 0], ['AZ', 'AZ', 'ZA']),
    place('Empty batch', ['B', 'C'], [], []),
    place('No machines', [], [], null),
  ],
)

function queue(
  label: string,
  initial: number,
  workers: number,
  rate: number,
  arrivals: number[],
  depths: number[],
  done: number,
) {
  return scenario(
    label,
    'Process one second at a time. Never carry unused capacity forward.',
    { initial, workers, rate, arrivals },
    { depths, done },
  )
}
define(
  'A00.5',
  `export default ({initial,workers,rate,arrivals})=>{
 let left=initial,done=0
 const depths=[]
 for(const n of arrivals){
 left+=n
 const finished=Math.min(left,workers*rate)
 done+=finished
 left-=finished
 depths.push(left)
 }
 return {status:200,body:{depths,done}}
}`,
  `export default q=>{
 let depth=q.initial
 const depths=q.arrivals.map(n=>depth=Math.max(0,depth+n-q.rate*q.workers))
 const total=q.arrivals.reduce((s,x)=>s+x,q.initial)
 return {status:200,body:{depths,done:total-depth}}
}`,
  [
    queue('Burst', 0, 1, 2, [5, 0, 1], [3, 1, 0], 6),
    queue('Quiet then busy', 0, 1, 3, [0, 5], [0, 2], 3),
    queue('Offline', 2, 0, 3, [1, 0, 2], [3, 3, 5], 0),
    queue('No elapsed time', 4, 2, 1, [], [], 0),
    queue('Drain old work', 9, 2, 2, [0, 1, 0], [5, 2, 0], 10),
  ],
)

function plan(id: number, cost: number, capacity: number, finishMs: number, survives = true) {
  return { id, cost, capacity, finishMs, survives }
}
function choose(
  label: string,
  plans: ReturnType<typeof plan>[],
  id: number | null,
  requireFailover = true,
) {
  return scenario(
    label,
    'Filter on all requirements before comparing cost, completion time and numeric ID.',
    { plans, budget: 60, deadlineMs: 200, peak: 100, requireFailover },
    id === null ? null : { id },
  )
}
define(
  'A00.6',
  `export default ({plans,budget,deadlineMs,peak,requireFailover})=>{
 const eligible=plans.filter(p=>p.cost<=budget&&p.capacity>=peak&&p.finishMs<=deadlineMs&&(!requireFailover||p.survives))
 eligible.sort((a,b)=>a.cost-b.cost||a.finishMs-b.finishMs||a.id-b.id)
 return eligible.length?{status:200,body:{id:eligible[0].id}}:{status:503,body:null}
}`,
  `export default q=>{
 let best
 for(const p of q.plans){
 if(p.cost>q.budget||p.capacity<q.peak||p.finishMs>q.deadlineMs||(q.requireFailover&&!p.survives))continue
 if(!best||p.cost<best.cost||(p.cost===best.cost&&(p.finishMs<best.finishMs||(p.finishMs===best.finishMs&&p.id<best.id))))best=p
 }
 if(!best)return {status:503,body:null}
 return {status:200,body:{id:best.id}}
}`,
  [
    choose('Completion deadline', [plan(1, 10, 300, 800), plan(2, 60, 100, 200)], 2),
    choose('No viable design', [plan(1, 61, 120, 100), plan(2, 10, 99, 30)], null),
    choose('Required redundancy', [plan(1, 10, 200, 10, false), plan(2, 35, 120, 100)], 2),
    choose('Optional redundancy', [plan(1, 10, 200, 180, false), plan(2, 35, 120, 100)], 1, false),
    choose('Tied costs', [plan(1, 40, 200, 190), plan(11, 40, 100, 120), plan(2, 40, 100, 120)], 2),
    choose('No plans', [], null),
  ],
)
