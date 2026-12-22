import type { Files, Lesson, Module } from '../../../packages/contracts/index.ts'
export const modules: Module[] = [
  {
    id: 'A00',
    title: 'System design foundations',
    intro:
      'A repair desk is expanding across workshops. Route traffic, place data and keep dispatch moving during a peak.',
    outcome:
      'Compare capacity, resilience, freshness, completion time and cost before choosing a design.',
  },
  {
    id: 'A01',
    title: 'Performance engineering',
    intro: 'A national repair fleet is saturating its intake workers.',
    outcome: 'Size capacity from traffic, bound buffering and protect the event loop.',
  },
  {
    id: 'A02',
    title: 'Service boundaries',
    intro: 'Separate dispatch from the parts API without breaking consumers.',
    outcome: 'Translate evolving messages, carry deadlines and recover a live feed.',
  },
  {
    id: 'A03',
    title: 'Distributed data',
    intro: 'Workshops now read inventory from several regions.',
    outcome: 'Select consistent replicas, place shard copies and fence stale writers.',
  },
  {
    id: 'A04',
    title: 'Event-driven workflows',
    intro: 'Events can repeat, arrive late or describe a failed operation.',
    outcome: 'Build a persistent inbox, reorder events and compensate partial success.',
  },
  {
    id: 'A05',
    title: 'Resilience and recovery',
    intro: 'The upstream dispatch service is running intermittently.',
    outcome: 'Shape traffic, stop cascading failures and select a viable restore point.',
  },
  {
    id: 'A06',
    title: 'Operating at scale',
    intro: 'The team must keep releases safe under cost and privacy constraints.',
    outcome: 'Evaluate SLO burn, plan a rollout and build a privacy-aware incident summary.',
  },
  {
    id: 'A07',
    title: 'Capstone · Regional dispatch',
    intro: 'Two regions share a durable dispatch ledger and an unreliable transport.',
    outcome:
      'Combine ordered acceptance, replay, bounded delivery and recovery across three files.',
  },
]
export const units: Omit<Lesson, 'samples' | 'requests'>[] = []
function lab(
  id: string,
  title: string,
  minutes: number,
  intro: string,
  concept: string,
  task: string,
  example: string,
  mistake: string,
  hints: [string, string],
  insight: string,
  experiment: string,
  starter: string | Files,
  context?: string,
) {
  const wrap = (
    body: string,
  ) => `export default async function handler(input, { db, state, call }) {
  ${body.replaceAll('\n', '\n  ')}
}
`
  const files = typeof starter === 'string' ? { 'handler.js': wrap(starter) } : starter
  units.push({
    id,
    moduleId: id.split('.')[0],
    revision: 1,
    title,
    minutes,
    intro,
    concept,
    task,
    example,
    mistake,
    hints,
    insight,
    files,
    demo: { ...files, 'handler.js': wrap(experiment) },
    context,
  })
}
lab(
  'A00.1',
  'Route traffic around an outage',
  14,
  'Three API instances serve the same dispatch endpoint. One fails a health check during the morning rush.',
  'A load balancer chooses a destination for each request. Round robin cycles through healthy instances in order. Stateless handlers can serve a request on any instance because durable state lives elsewhere. Here health stays fixed during one batch, and requests have equal cost.',
  'Given nodes in order as {id,healthy} and a nonnegative request count n, start at the first healthy node and cycle through healthy IDs. Return 200 with {targets} in request order. For positive demand with no healthy node return 503 with null. For no requests return 200 with {targets:[]}.',
  'With A and C healthy and B down, five requests go to A, C, A, C, A.',
  'Cycling over the original array and skipping failures drops requests.',
  [
    'Build the eligible list before assigning positions.',
    'For request i, use the remainder of i divided by the healthy count. Handle zero first.',
  ],
  'Even request counts do not guarantee even processing time. A slow report may cost more than a status check.',
  'return {status:200,body:input.nodes.filter(n=>n.healthy).map(n=>n.id)}',
  'const {nodes,n}=input\nreturn {status:200,body:{targets:nodes.map(node=>node.id)}}',
)
lab(
  'A00.2',
  'Size a fleet for one failure',
  15,
  'A workshop promises that its API can survive the loss of one machine during peak traffic.',
  'Vertical scaling raises the capacity of an instance. Horizontal scaling adds instances. If any one instance may fail, the remaining fleet must still cover the peak. This model assumes equal, independent instances and perfect balancing. Shared storage can still limit the real service.',
  'For positive integers peak (requests/s), rate (requests/s per server) and nonnegative budget (maximum server count), find the smallest fleet that still handles peak after losing one server. Return 200 with {servers,remaining} where remaining is total capacity after that failure. Return 503 with null if the fleet exceeds budget.',
  'At 120 requests/s and 60 per instance, two serve demand and a third covers one failure. Remaining capacity is 120.',
  'Adding one request to the peak provides much less protection than adding a whole instance.',
  [
    'How many servers must stay online after one drops out?',
    'Round the required live count up, add one spare, then check the budget.',
  ],
  'A spare protects against one independent failure. A shared dependency or regional outage can disable several instances at once.',
  'return {status:200,body:{capacity:input.budget*input.rate,afterLoss:Math.max(0,input.budget-1)*input.rate}}',
  'const {peak,rate,budget}=input\nreturn {status:200,body:{servers:Math.ceil(peak/rate),remaining:0}}',
)
lab(
  'A00.3',
  'Budget reads behind a cache',
  16,
  'A product catalog is cheap to cache. Inventory confirmations must always reach the source of truth in this model.',
  'Cache-aside checks a cache before fetching a value from storage. Here only catalog reads are eligible. Each hit avoids one database read. A cold cache produces a burst of misses, so estimate the origin load separately from total traffic.',
  'Given nonnegative integer counts catalog and fresh, integer hitPct from 0 to 100 and database read limit limit, round catalog hits down. Every fresh request and each miss costs one read. Return 200 with {hits,reads,over}, where over counts reads beyond the limit and never goes below zero.',
  'For 7 catalog reads at 50% hits and 2 fresh reads, 3 hit and 6 reach storage.',
  'Applying the hit rate to every request understates load when some data must always be fresh.',
  [
    'Which traffic can bypass the database?',
    'Floor the hit count once. Subtract it from total requests, then compare with the limit.',
  ],
  'When a cache empties, database load can rise even though incoming traffic is unchanged. Admission limits and request coalescing can reduce the impact.',
  'return {status:200,body:{coldReads:input.catalog+input.fresh,minimumReads:input.fresh}}',
  'const {catalog,fresh,hitPct,limit}=input\nreturn {status:200,body:{hits:0,reads:catalog+fresh,over:0}}',
)
lab(
  'A00.4',
  'Place shards and their replicas',
  20,
  'Regional inventory is too large for one machine. Each record must have a stable home and a second copy.',
  'Sharding splits distinct keys across owners. Replication stores more copies of the same key. This toy placement uses key modulo node count, then copies the record to the next node in a ring. Adjacent nodes here are separate machines. Real placement must also consider shared failure domains.',
  'Given nonnegative integer keys and an ordered array nodes of unique IDs, return 200 with {placements}, one {key,primary,replica} per input key in original order. Use key % nodes.length for the primary index and the next index with wraparound for the replica. For fewer than two nodes return 503 with null, even for an empty batch.',
  'With nodes A, B, C, key 5 belongs to C and its replica wraps to A.',
  'Using the same machine for both copies leaves a single point of failure.',
  [
    'Choose the primary index before looking up either ID.',
    'Wrap the second index with (primaryIndex+1) % nodes.length.',
  ],
  'Changing the node count can move many keys under modulo placement. Later lessons explore a ring that limits remapping and accounts for zones.',
  'return {status:200,body:input.keys.map(key=>({key,slot:input.nodes.length?key%input.nodes.length:null}))}',
  'const {keys,nodes}=input\nreturn {status:200,body:{placements:[]}}',
)
lab(
  'A00.5',
  'Drain a message queue',
  20,
  'A burst of labels arrives faster than printers can process them. Operations needs the queue depth after each interval.',
  'A producer enqueues work and consumers acknowledge completed jobs. A queue absorbs short bursts by increasing wait time. It cannot keep up forever when arrivals exceed processing capacity. Here arrivals join at the start of each second, and unused processing capacity expires each second.',
  'Given nonnegative integers initial, workers and rate plus an array arrivals of nonnegative counts per second, return 200 with {depths,done}. At each second add arrivals, then complete up to workers × rate jobs. Record the remaining depth after each second and the total completed across all seconds. Empty arrivals means no time passes.',
  'Starting empty, arrivals [5,0,1] with capacity 2 per second leave depths [3,1,0] and 6 completions.',
  'Subtracting spare capacity in a quiet interval from future demand invents workers that were never available.',
  [
    'Carry only unfinished jobs into the next second.',
    'Use the smaller of available jobs and capacity for each interval. Accumulate completions and append the remaining depth.',
  ],
  'Queue depth can fall while work is still arriving. Compare arrival rate with processing rate and monitor the oldest waiting job too.',
  'return {status:200,body:{perSecond:input.workers*input.rate,incoming:input.arrivals.reduce((a,b)=>a+b,0)}}',
  'const {initial,workers,rate,arrivals}=input\nreturn {status:200,body:{depths:[],done:0}}',
)
lab(
  'A00.6',
  'Choose a dispatch architecture',
  25,
  'The team can ship one of several designs. A cheap option misses the response deadline, while the fastest exceeds budget.',
  'Start with requirements before choosing components. A modular monolith can avoid a network hop. Independent workers can scale background tasks separately, but accepting a job is different from completing it. Compare plans against the same completion deadline, peak demand and failure policy. Costs and measured capacities are supplied by the exercise.',
  'Given plans of {id,cost,capacity,finishMs,survives} and requirements {budget,peak,deadlineMs,requireFailover} in input, keep plans within budget and completion deadline that cover peak and survive one failure when required. Return 200 with {id} for the lowest cost, then lowest finishMs, then smallest numeric ID. If none qualify return 503 with null. All quantities are nonnegative.',
  'A queued design that acknowledges in 5 ms but finishes in 800 ms misses a 200 ms completion deadline.',
  'Sorting candidates by cost before checking constraints can select a plan that cannot serve the workload.',
  [
    'List all four acceptance checks before ranking survivors.',
    'Apply inclusive bounds. A plan can skip failover support only when the requirement is false. Sort a filtered copy.',
  ],
  'The winner depends on the requirements. If the user needs only a receipt, measure acknowledgment separately and agree on a later delivery objective.',
  'return {status:200,body:input.plans.map(p=>({id:p.id,headroom:p.capacity-input.peak,slack:input.deadlineMs-p.finishMs}))}',
  'const {plans,budget,peak,deadlineMs,requireFailover}=input\nreturn {status:503,body:null}',
)
lab(
  'A01.1',
  'Size the worker pool',
  28,
  'The dispatch team wants a replica count for its busiest minute.',
  'An open load model specifies arrivals independently of responses. Multiply arrivals per second by mean service time in seconds to estimate busy slots. Reserve headroom for variation. Memory can limit parallelism before the configured slot count does.',
  'For each class in traffic, sum rps × ms. Each replica has slots and memory MiB. Each slot needs heap MiB. Cap usable slots by both limits and target 75% occupancy. Return 200 with {workers} giving the smallest whole replica count covering that load. Zero traffic needs zero workers. If traffic exists but no slot fits return 503 with null.',
  '20 requests/s at 150 ms use three slots on average. A replica with four usable slots meets the target exactly.',
  'Rounding each traffic class separately inflates capacity.',
  [
    'Sum slot-milliseconds first.',
    'A usable slot supplies 750 slot-milliseconds each second. Round down the memory limit and round up the worker count.',
  ],
  'Separate the capacity calculation from the workload. The estimate gives a starting point for load tests. It cannot predict tail latency under bursts.',
  'const busy=input.traffic.map(t=>t.rps*t.ms/1000)\nreturn {status:200,body:{busy}}',
  'const {traffic,slots}=input\nconst work=traffic.reduce((sum,t)=>sum+t.ms*t.rps,0)\nreturn {status:200,body:{workers:Math.ceil(work/(1000*slots))}}',
)
lab(
  'A01.2',
  'Respect stream backpressure',
  32,
  'An export buffers entire batches while a slow sink is full.',
  'A writable stream can accept a chunk and signal that its buffer is full. The producer must pause until drain before continuing. This exercise models the stream protocol with asynchronous replies and a final flush.',
  'For each string in chunks await call({write:chunk}). A false reply means accepted but full. Await call("drain") before any further operation, even after the last write. Finish once with call("end"). Return 200 with {written} counting accepted chunks. On any rejection stop immediately and return 503 with {written}.',
  'A false write followed by a drain timeout counts as one accepted chunk and no end call.',
  'Resending the chunk after drain duplicates data.',
  [
    'Track acceptance separately from readiness.',
    'Increment after the write resolves. Include drain and end in the same error boundary.',
  ],
  'The drain barrier bounds outstanding data and propagates sink failure to the producer. In Node a stream pipeline can coordinate error handling and cleanup.',
  'const first=input.chunks[0]\nreturn {status:200,body:{first:first??null}}',
  'for(const write of input.chunks) await call({write})\nawait call("end")\nreturn {status:200,body:{written:input.chunks.length}}',
)
lab(
  'A01.3',
  'Slice event-loop work',
  35,
  'A CPU-heavy document queue delays unrelated HTTP handlers.',
  'Split cooperative work into turns with a fixed budget. Offload indivisible, expensive work to a bounded worker pool. The fixture records scheduled units, so you can reason about ordering without measuring a real timer.',
  'Process jobs of {id,ms} in order with positive budget milliseconds. Pack consecutive jobs into one call({turn:[ids]}) while their total fits. Before a job larger than budget flush the turn, then await call({worker:id}) for that job. Flush at the end. Return 200 with {turns,offloaded} counting each kind of call. Replies always succeed.',
  'Costs 3,2,6,1 with budget 5 produce one full turn, a worker call, then a final turn.',
  'An oversized job must not overtake buffered work.',
  [
    'Keep a running cost and list of IDs.',
    'Use a flush helper that ignores empty lists and resets both accumulators.',
  ],
  'Each group bounds cooperative work between yields. Worker overhead makes offloading every tiny task wasteful. Production latency must still be measured.',
  'const large=input.jobs.filter(j=>j.ms>input.budget)\nreturn {status:200,body:large}',
  'const turn=input.jobs.map(job=>job.id)\nawait call({turn})\nreturn {status:200,body:{turns:1,offloaded:0}}',
)
lab(
  'A02.1',
  'Translate a rolling RPC upgrade',
  30,
  'Old and new dispatch clients send different units to a shared quote service.',
  'A boundary adapter lets one internal model serve multiple wire formats. Validate before sending the internal request. Match explicit versions and project only fields covered by the public contract.',
  'In adapter.js implement normalize(input). Numeric v=1 sends a positive integer seconds field and v=2 sends positive integer ms. Convert to milliseconds. For an unknown version return 426, for invalid duration 422, both null without calls. Otherwise await call({op:"quote",id,ms}) once and return 200 with only {cents} from the reply.',
  'Two seconds in v1 and 2000 milliseconds in v2 must produce identical internal calls.',
  'Checking the presence of a field before the version can silently accept an incompatible client.',
  [
    'Select the field by version.',
    'Validate the raw unit before multiplication and strip private provider fields.',
  ],
  'A small translator isolates compatibility rules from dispatch. A stable provider contract reduces the number of services that must change together.',
  'return {status:200,body:{version:input.v,fields:Object.keys(input)}}',
  {
    'handler.js': `import { normalize } from './adapter.js'
export default async function handler(input,{call}) {
  const ms=normalize(input)
  const body=await call({op:'quote',id:input.id,ms})
  return {status:200,body}
}`,
    'adapter.js': 'export function normalize(input) { return input.ms }',
  },
)
lab(
  'A02.2',
  'Propagate a request deadline',
  28,
  'A gateway must choose between a synchronous dispatch request and a queued command.',
  'A deadline is an absolute time. Every downstream call consumes part of the same budget. Leave time to serialize a response. When an RPC outcome is uncertain, a blind fallback can duplicate a write.',
  'Compute remaining = deadline − now − 10 in milliseconds. At zero or below return 504 null without calling. With at least 40 left await call({rpc:id,timeout:remaining}) and return 200 with {result} from that reply. Otherwise await call({enqueue:id}) and return 202 with {job} from its reply. On either rejection return 503 null without another call.',
  'With 50 ms until the deadline, exactly 40 remain after the reserve. Choose RPC.',
  'Starting the full timeout again at each hop defeats the original budget.',
  [
    'Reserve overhead before branching.',
    'Choose the path once. A rejection must never switch paths.',
  ],
  'A deterministic boundary separates synchronous completion from asynchronous acceptance. A timed-out write needs reconciliation before a retry.',
  'return {status:200,body:{remaining:input.deadline-input.now}}',
  'const result=await call({rpc:input.id,timeout:input.deadline})\nreturn {status:200,body:{result}}',
)
lab(
  'A02.3',
  'Reconnect a live dispatch feed',
  30,
  'A disconnected screen supplies its last received event ID.',
  'A live stream needs a replay contract. Once retention discards an event, a client behind the retention floor must reconcile against a snapshot before consuming new deltas.',
  'Given last, high and a retained contiguous suffix events of {seq,value} ending at high, return 200 with {events} containing only entries after last in order. For last ahead of high return 409 null. If the next needed event has expired, await call({snapshot:high}) exactly once and return 200 with {cursor:high,snapshot} using the reply. A caught-up client needs no snapshot.',
  'With events 5 and 6 still present, last 4 can resume directly. Last 3 needs a snapshot.',
  'An empty retained suffix may mean the client missed everything.',
  [
    'Check the high watermark before the first retained ID.',
    'If there are no events, use high + 1 as the first available sequence.',
  ],
  'The snapshot and cursor must describe the same version. A resume from that cursor then avoids both gaps and duplicates.',
  'return {status:200,body:{missing:input.high-input.last}}',
  'const events=input.events.filter(e=>e.seq>input.last)\nreturn {status:200,body:{events}}',
)
lab(
  'A03.1',
  'Route a read after a write',
  30,
  'A technician updates stock in one region and immediately reads it from another.',
  'A session can carry the minimum committed log position that its next read must observe. A nearby asynchronous replica may lag behind. Filter by consistency before optimizing latency.',
  'Given min and replicas with {id,position,ms,healthy}, choose the healthy replica at or above min with lowest ms. Break ties by ascending lowercase ID. Await call({read:id,min}) for its value and return 200 with {id,value}. When none qualify return 503 null with no call.',
  'A 4 ms replica at position 9 cannot serve a client requiring 10. A 30 ms replica at 10 can.',
  'The fastest node can return an older version than the caller just wrote.',
  [
    'Identify eligible nodes before sorting.',
    'Order by latency first and then use a strict string comparison on id.',
  ],
  'A minimum position gives the caller read-your-writes behavior for this log. If every copy lags, the service sacrifices availability to uphold that promise.',
  'return {status:200,body:input.replicas.map(r=>({id:r.id,lag:input.min-r.position}))}',
  'const {id}=input.replicas[0]\nreturn {status:200,body:{id,value:await call({read:id,min:input.min})}}',
)
lab(
  'A03.2',
  'Place replicas on a ring',
  35,
  'Two replicas landed on the same physical site during a capacity change.',
  'A hash ring assigns a partition to the first token clockwise from its hash. Replicas on distinct failure domains can survive a single site outage. The input already supplies hashes and unique token positions.',
  'Given hash, copies and unsorted nodes of {token,id,zone}, start at the first token ≥ hash, wrap once and take the first node from each new zone until copies IDs are selected. Return 200 with {ids} in selection order. If there are too few zones return 503 null. Tokens and hashes are integers from 0 to 99. Copies is positive.',
  'For tokens 12,40,80 and hash 81, the traversal starts at 12.',
  'Counting tokens instead of zones exaggerates redundancy.',
  ['Order by clockwise distance.', 'A Set can track zones already selected during one pass.'],
  'Failure-domain diversity costs some placement flexibility. A bounded traversal always terminates, even when the requested redundancy is impossible.',
  'const distances=input.nodes.map(n=>(n.token-input.hash+100)%100)\nreturn {status:200,body:distances}',
  'return {status:200,body:{ids:input.nodes.slice(0,input.copies).map(n=>n.id)}}',
)
lab(
  'A03.3',
  'Fence an expired writer',
  36,
  'A paused owner resumes with an old lease and attempts to overwrite a newer price.',
  'A coordinator assigns an increasing fencing token with every lease. The storage layer must reject writes carrying an older token. This exercise accepts one write per token and permits identical replays.',
  'For {token,price}, update the singleton quote only when token is newer. Return 200 with {price} for an accepted write or identical replay of the current token and price. Return 409 null on a stale token or changed replay. Enforce freshness in SQL and preserve the accepted row after reopening.',
  'After token 8 writes 40, a late write from 7 must leave the price at 40.',
  'A lease timeout at the caller cannot stop a delayed write already in flight.',
  [
    'Try a conditional UPDATE with a bound token.',
    'When changes is zero, check whether the current pair exactly matches the request.',
  ],
  'The database is the final authority on the highest accepted token. Combining the comparison and update avoids a race between a separate read and write.',
  'return {status:200,body:db.prepare("SELECT * FROM quote").get()}',
  'db.prepare("UPDATE quote SET token=?,price=?").run(input.token,input.price)\nreturn {status:200,body:{price:input.price}}',
  'quote(token INTEGER, price INTEGER) · one row (5,30)',
)
lab(
  'A04.1',
  'Deduplicate a durable inbox',
  38,
  'A broker redelivers stock adjustments after a consumer restart.',
  'At-least-once delivery permits duplicate messages. A unique event key in a relational inbox can protect a projection if both records commit together. The same key with a new payload is a conflict.',
  'Process {id,delta} with integer delta. For a new id store the event and increase balance.total by delta in one SQLite transaction. Return 201 with {total}. For a matching replay return 200 with the current {total}. For changed content return 409 null. Never apply an event twice, including after reopening.',
  'After +4 and −1, replaying the +4 event reports the current balance of 3.',
  'Sending an acknowledgment between the two database writes can lose an adjustment permanently.',
  [
    'Let a unique key distinguish first delivery.',
    'Insert with conflict handling and check changes before updating the projection.',
  ],
  'Keeping the inbox and balance in one commit closes the gap between deduplication and application. Inbox retention must cover the upstream replay window.',
  'return {status:200,body:db.prepare("SELECT total FROM balance").get()}',
  'db.prepare("UPDATE balance SET total=total+?").run(input.delta)\nreturn {status:201,body:db.prepare("SELECT total FROM balance").get()}',
  'inbox(id TEXT PRIMARY KEY, delta INTEGER) · empty\nbalance(total INTEGER) · one row starting at 0',
)
lab(
  'A04.2',
  'Close gaps in an event log',
  38,
  'Stock deltas for several workshops arrive out of order.',
  'A snapshot can replace earlier state, but every delta contributes to a running total. Keep a contiguous applied prefix plus a buffer of future events. Each workshop advances independently.',
  'For {site,seq,delta}, start each site at through=0 and total=0 in state. Buffer future sequence numbers. Apply every now-contiguous delta in order starting at through+1. Ignore applied or buffered duplicates, preserving the first value. Return 200 with {through,total,waiting} where waiting counts buffered events for this site.',
  'Receiving 3, 2 and 1 should apply all three when 1 arrives.',
  'Advancing directly to the largest observed sequence discards missing deltas.',
  [
    'Use a Map per site for buffered sequence numbers.',
    'Drain the buffer in a loop while the next sequence exists. A delta of zero is a valid entry.',
  ],
  'The contiguous prefix makes replay safe. Real consumers also need a limit on buffered gaps and a way to request missing history.',
  'return {status:200,body:{site:input.site,seq:input.seq}}',
  'state.total=(state.total??0)+input.delta\nreturn {status:200,body:{through:input.seq,total:state.total,waiting:0}}',
)
lab(
  'A04.3',
  'Compensate a failed workflow',
  38,
  'Dispatch needs both a part allocation and a carrier booking.',
  'A saga coordinates local operations across independent services. Compensation is another business operation that can fail. An uncertain remote result must be reconciled before issuing an opposing command.',
  'Await call({reserve:id}). A false reply returns 409 null. On true await call({book:id}). True means 201 with {state:"booked"}. A definite false booking requires call({release:id}). A successful release returns 409 with {state:"released"}. Any timeout or false release returns 202 with {state:"reconcile"} and no further calls.',
  'On booking timeout the supplier might have booked the shipment. Do not release the allocation yet.',
  'Treating an ambiguous timeout as a definite refusal can leave a live shipment with no inventory.',
  [
    'Separate a rejected promise from a resolved false.',
    'Use the same reconciliation response for any unknown outcome.',
  ],
  'Reverse a known failed step only when its outcome is certain. A production coordinator would persist the saga position and retry compensation using stable keys.',
  'const allocated=await call({reserve:input.id}).catch(()=>null)\nreturn {status:200,body:{allocated}}',
  'const id=input.id\nawait call({reserve:id})\nawait call({book:id})\nreturn {status:201,body:{state:"booked"}}',
)
lab(
  'A05.1',
  'Enforce a token bucket',
  32,
  'An expensive sync endpoint needs burst capacity without an unlimited sustained rate.',
  'A token bucket earns credits over time up to a fixed capacity. Each accepted request pays a cost. Keep a separate balance and refill timestamp for each site. Here the supplied clock only moves forward.',
  'For {site,now,cost}, use now in seconds. Start each site at 6 tokens. Add 2 per elapsed integer second up to 6. If cost fits, deduct it and return 200 with {left}. Otherwise return 429 with {left} and header retry-after as a string with the smallest whole seconds needed. Cost is an integer from 1 through 6. Persist the updated balance even on rejection.',
  'A site with one token requesting four must wait two seconds. A request by another site can still proceed.',
  'Advancing the timestamp without saving accrued tokens loses credit on rejected requests.',
  [
    'Compute the capped balance before admission.',
    'A rejection spends nothing. Round up the deficit divided by the refill rate.',
  ],
  'The capacity controls burst size and the refill rate controls long-run traffic. With multiple replicas the update must be atomic in shared storage.',
  'return {status:200,body:{initialCapacity:6,cost:input.cost}}',
  'const left=(state[input.site]??6)-input.cost\nstate[input.site]=left\nreturn {status:200,body:{left}}',
)
lab(
  'A05.2',
  'Probe a circuit breaker',
  40,
  'An outage in one carrier must not exhaust every outbound connection.',
  'A closed circuit forwards work. An open circuit refuses it for a cooldown. A half-open circuit probes recovery. This serial fixture has one request at a time, so no simultaneous probe lock is needed.',
  'Given {carrier,now} in seconds, keep state per carrier. Await call({carrier}) once when allowed. Success returns 200 with {value} and clears failures. A timeout returns 503 null. After two consecutive timeouts block calls until now + 10 seconds, returning 503 null. At or after that boundary probe once. A failed probe opens for another 10 seconds immediately.',
  'Timeouts at 0 and 1 block until 11. A probe failing at 11 blocks until 21.',
  'Clearing the failure counter on entering half-open can send a second probe immediately.',
  [
    'Track the next permitted time and failure count independently per carrier.',
    'Keep the failure count at or above the threshold until a success.',
  ],
  'The cooldown sheds traffic during an outage. A successful probe resets the failure history so a later isolated timeout does not reopen the circuit.',
  'return {status:200,body:{carrier:input.carrier,clock:input.now}}',
  'const value=await call({carrier:input.carrier})\nreturn {status:200,body:{value}}',
)
lab(
  'A05.3',
  'Choose a disaster recovery point',
  32,
  'A region is down. Operators need the freshest restore that meets both recovery objectives.',
  'The recovery point objective (RPO) bounds lost history. The recovery time objective (RTO) bounds elapsed downtime, including time already spent responding. A failed integrity check disqualifies a backup.',
  'Given now, downSince, rpo, rto and backups of {id,at,restore,verified}, consider only verified backups from at or before now. Require age ≤ rpo and downtime so far plus restore ≤ rto. Return 200 with {id,lost,readyAt} for the newest valid backup, breaking ties by shorter restore then smaller numeric id. Use seconds throughout. If none qualify return 503 null.',
  'At second 100 with downtime starting at 92 and RTO 15, at most seven seconds remain to restore.',
  'The newest copy may take too long to restore.',
  [
    'Filter for safety and both objectives before ranking.',
    'Use now − at for lost and now + restore for readyAt.',
  ],
  'A verified older backup may be the only viable option. Restore estimates need repeated drills under conditions close to an outage.',
  'return {status:200,body:{remaining:input.rto-(input.now-input.downSince)}}',
  'const first=input.backups[0]\nreturn {status:200,body:{id:first?.id}}',
)
lab(
  'A06.1',
  'Page on sustained error-budget burn',
  32,
  'A brief burst and a sustained outage should trigger different responses.',
  'A service-level objective (SLO) of 99.9% success permits one failure per thousand requests. Burn rate is observed failure fraction divided by 0.001. Combining short and long windows helps detect a continuing incident.',
  'For short and long windows of {bad,total}, return 200 with {action}. If either total is zero use "unknown". Page when both windows burn at least 14 times the allowed rate. Otherwise use "ticket" when the long window burns at least 2 times, and "observe" in every other case.',
  '14 failures in 1000 requests meet the page threshold exactly. A quiet short window can reduce the action to ticket.',
  'Rounding the observed percentage before comparing loses boundary precision.',
  [
    'Convert the burn threshold to a fraction of requests.',
    'For threshold k compare bad × 1000 against k × total.',
  ],
  'The longer window establishes impact. The shorter window confirms the issue is still active. Check missing traffic first so division by zero never drives a page.',
  'const {bad,total}=input.short\nreturn {status:200,body:{rate:total?bad/total:null}}',
  'const action=input.short.bad?"page":"observe"\nreturn {status:200,body:{action}}',
)
lab(
  'A06.2',
  'Plan a safe rollout wave',
  37,
  'An orchestrator must replace older pods with limited surge capacity.',
  'A rollout spends both budget and availability. Newly started pods take time to become ready. Assume all existing pods are healthy and replacements started in this wave cannot serve until the next wave.',
  'Given old, fresh, floor, maxPods, budget and unitCost, compute the largest number start of new pods that fit alongside existing pods under both limits. Cap start at old. Then remove as many old pods as possible without dropping existing healthy pods below floor, capped at start. Return 200 with {start,remove}. If old remains and start is zero return 409 null. Completed rollouts return zero counts.',
  'With 4 old pods, 1 fresh, floor 5 and room for 2 new pods, start 2 and remove 0.',
  'Counting an unready replacement as healthy can break the minimum availability guarantee.',
  [
    'Translate the budget into a total pod limit at the given positive unitCost.',
    'Compute removal capacity from old + fresh before adding the new pods. Clamp negative capacity to zero.',
  ],
  'The wave honors two independent constraints. A real controller must observe readiness again before planning the next wave.',
  'return {status:200,body:{running:input.old+input.fresh}}',
  'const start=input.maxPods-input.old-input.fresh\nreturn {status:200,body:{start,remove:start}}',
)
lab(
  'A06.3',
  'Build a private incident digest',
  35,
  'An on-call engineer needs incident counts without request data appearing in the report.',
  'Model the reporting boundary as a potential disclosure point. Allow only known service names and aggregate counts. Suppress small groups so a single failure cannot appear in the exported digest.',
  'Use policy.js to classify rows from input.logs. Count only status ≥ 500 for services "parts" and "dispatch". Deduplicate by trace within each service after filtering. Export only services with at least two distinct failures. Return 200 and an array of {service,count} sorted by descending count then ascending service. Never include raw rows or traces.',
  'A successful trace followed by its first error counts as one failure. The same trace can fail in both services.',
  'Grouping by an arbitrary client-supplied label can leak private text into the report.',
  [
    'Allowlist the label before grouping.',
    'Use sets of traces internally and project only counts after suppression.',
  ],
  'The allowlist keeps unexpected labels out of the output. Suppression is a workshop policy and cannot guarantee anonymity under repeated queries.',
  'return {status:200,body:{received:input.logs.length}}',
  {
    'handler.js': `import { include } from './policy.js'
export default ({logs}) => ({status:200,body:{failures:logs.filter(include).length}})`,
    'policy.js': 'export const include = row => row.status >= 500',
  },
)
const table =
  'ledger(region TEXT, seq INTEGER, item TEXT, sent INTEGER DEFAULT 0, PRIMARY KEY(region,seq))'
const accept = `export function accept(db, region, seq, item) {
  return 409
}`
const flush = `export async function flush(db, region, limit, call) {
  return { delivered: 0, remaining: 0, blocked: false }
}`
lab(
  'A07.1',
  'Commit a regional sequence',
  42,
  'Each regional producer has its own monotonically increasing dispatch sequence. The ledger is also the durable delivery queue.',
  'An ordered log uses a composite key so two regions can use the same number independently. Keep delivered rows for replay detection. Serialize admission with a transaction or one guarded insert.',
  'Implement accept(db,region,seq,item) in ledger.js. The first seq in a region is 1. Append only the next contiguous integer with sent=0 and return 201. An existing pair (region,seq) with identical item returns 200 even if newer entries exist. A changed replay or gap returns 409. Return null bodies. Inputs are positive integers and nonempty strings.',
  'West 1, east 1 and west 2 are all new. West 1 can then be retried with its original item.',
  'A global maximum wrongly forces a new region to start at another region’s offset.',
  [
    'Look for the existing pair before testing the next position.',
    'A missing maximum can be treated as zero. Bind region in every lookup.',
  ],
  'The ledger makes the ordering decision durable. Under concurrency the range check and insert must be a single decision. A unique key alone prevents duplicates but cannot reject gaps.',
  'return {status:200,body:db.prepare("SELECT region, max(seq) AS last FROM ledger GROUP BY region").all()}',
  {
    'handler.js': `import { accept } from './ledger.js'
export default ({region,seq,item},{db}) => ({
  status:accept(db,region,seq,item), body:null
})`,
    'ledger.js': accept,
  },
  table + ' · initially empty',
)
lab(
  'A07.2',
  'Drain an ordered batch',
  45,
  'Implement the worker that drains a regional queue while a carrier is unstable.',
  'A batch limit caps work per invocation. Mark each successful event before moving forward. A timeout leaves its remote outcome uncertain. Stop at the first failure and use the same region and sequence when retrying.',
  'Implement flush(db,region,limit,call) in relay.js. Visit at most limit pending rows of this region by ascending seq. Await call({region,seq,item}) per row. True marks only that row sent=1. A timeout stops the batch. Return 200 with {delivered,remaining,blocked}. Count acknowledgments this request and all still pending in this region. blocked is true only for a timeout. Limit is positive.',
  'If the second call fails after the first succeeds, the next batch starts at the second row.',
  'A single transaction around the entire remote batch can replay successful calls after a later timeout.',
  [
    'Query only pending rows. Record each acknowledgment separately.',
    'Count remaining after delivery. A limit reached without an error is not blocked.',
  ],
  'Per-row checkpoints preserve progress across restarts. The pair (region,seq) doubles as a downstream deduplication key for the window between acceptance and local acknowledgment.',
  'return {status:200,body:db.prepare("SELECT * FROM ledger WHERE region=? ORDER BY seq").all(input.region)}',
  {
    'handler.js': `import { flush } from './relay.js'
export default async ({region,limit},{db,call}) => ({
  status:200, body:await flush(db,region,limit,call)
})`,
    'relay.js': flush,
  },
  table + '\nwest has 1/A sent, 2/B and 3/C pending. east has 1/D pending.',
)
lab(
  'A07.3',
  'Ship regional dispatch',
  55,
  'Join the ledger and relay in a three-file endpoint. Bring your previous modules into this workspace or implement them here.',
  'Separate durable acceptance from external delivery. Replays must advance pending work without duplicating a command. A small batch bounds per-request work. Regional failure should leave other queues available.',
  'Handle {region,seq,item,limit} with nonempty region and item. Require positive integer seq and integer limit from 1 to 3 or return 400 null. Apply the regional sequence rules from A07.1. Gaps and changed replays return 409 null. Errors never write or call. For both new and identical commands, drain this region as in A07.2. Return {delivered,remaining,blocked}. If any remain use 202, otherwise use 201 for new or 200 for replay.',
  'After west 1 times out, west 2 with limit 1 delivers only 1 and returns 202. Replaying 2 can finish the queue with 200.',
  'Selecting just the incoming sequence can deliver it before an older pending command.',
  [
    'Validate before accessing the ledger. Stop immediately on conflict.',
    'Use remaining to choose the final status. blocked distinguishes a timeout from a healthy bounded batch.',
  ],
  'A durable regional prefix protects ordering. Incremental acknowledgments limit duplicate sends and bounded batches prevent a busy region monopolizing a request. A production deployment also needs coordinated consumers and independent scheduling when no client retries.',
  'return {status:200,body:db.prepare("SELECT region,seq,sent FROM ledger ORDER BY region,seq").all()}',
  {
    'handler.js': `import { accept } from './ledger.js'
import { flush } from './relay.js'

export default async function handler(input, {db, call}) {
  const {region,seq,item,limit}=input
  return {status:accept(db,region,seq,item),body:null}
}`,
    'ledger.js': accept,
    'relay.js': flush,
  },
  table +
    ' · initially empty\nAppend starts at 1 per region. Retain sent rows. Drain the oldest pending entries in sequence. Await call({region,seq,item}) for each, mark sent on true and stop on timeout.',
)
