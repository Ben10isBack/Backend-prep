export const traces: Record<
  string,
  { title: string; body: string; code: string; paths: { label: string; steps: string[] }[] }
> = {
  '01': {
    title: 'Follow a request',
    body: 'DNS resolves a hostname to an address. A port selects the listening service. For HTTPS the connection also protects traffic with TLS. The browser sends a method, path and headers. The server returns a status, headers and optional body. A reused connection can skip setup.',
    code: 'GET /health HTTP/1.1\nHost: desk.example\n\nHTTP/1.1 200 OK\nContent-Type: application/json\n\n{"state":"ready"}',
    paths: [
      {
        label: 'GET /health',
        steps: ['DNS', 'address', 'port 443', 'TLS', 'GET /health', 'health route', 'HTTP 200'],
      },
      {
        label: 'POST /health',
        steps: [
          'DNS',
          'address',
          'port 443',
          'TLS',
          'POST /health',
          'method rejected',
          'HTTP 405 · Allow GET',
        ],
      },
      {
        label: 'GET /bad',
        steps: ['DNS', 'address', 'port 443', 'TLS', 'GET /bad', 'no route', 'HTTP 404'],
      },
      {
        label: 'GET /health?probe=1',
        steps: ['DNS', 'address', 'port 443', 'TLS', 'GET /health', 'query probe=1', 'HTTP 200'],
      },
    ],
  },
  '02': {
    title: 'Trace two requests',
    body: 'npm start runs the start script in package.json. The entry module loads dependencies before listening. Imagine request A starts a 40 ms read. Request B arrives at 5 ms and needs almost no work. Watch when B gets a turn. Times here are illustrative.',
    code: "import { readFile } from 'node:fs/promises'\nasync function load(path) {\n  const text = await readFile(path, 'utf8')\n  return text.trim()\n}",
    paths: [
      {
        label: 'Async read',
        steps: ['0 ms · A starts read', '5 ms · B responds', '40 ms · A resumes'],
      },
      {
        label: 'Sync read',
        steps: ['0 ms · A holds thread', '5 ms · B waits', '40 ms · A finishes', 'B runs'],
      },
      {
        label: 'CPU loop',
        steps: ['0 ms · A computes', '5 ms · B waits', '40 ms · A yields', 'B runs'],
      },
    ],
  },
  '03': {
    title: 'Trace an Express router',
    body: 'A router groups related paths. Mounting a router at /tickets removes that prefix inside the router. Each middleware either ends the response or passes control on. Route parameters are text even when they contain digits.',
    code: "const router = express.Router()\nrouter.get('/:id', validateId, showTicket)\napp.use('/tickets', router)",
    paths: [
      {
        label: '/tickets/2',
        steps: ['Router', 'id "2"', 'Validate', 'lookup', '200'],
      },
      {
        label: '/tickets/0',
        steps: ['Router', 'id "0"', 'Validation stops', '400'],
      },
      {
        label: '/tickets/9',
        steps: ['Router', 'id "9"', 'Valid', 'missing', '404'],
      },
    ],
  },
  '04': {
    title: 'Follow a resource change',
    body: 'POST creates a child in a collection. PUT describes a replacement at a known address. PATCH changes selected fields. Agree on the error shape across routes so clients can reliably identify a bad field. Start with ticket 7, title Pump, status open.',
    code: 'PATCH /tickets/7\nContent-Type: application/json\n\n{"title":"Belt"}',
    paths: [
      {
        label: 'PATCH title',
        steps: ['Pump · open', 'Edit title', 'Belt · open'],
      },
      {
        label: 'PUT full row',
        steps: ['Pump · open', 'Replace', 'Belt · closed'],
      },
      {
        label: 'PATCH invalid',
        steps: ['Pump · open', 'Reject blank title', '400', 'Pump · open'],
      },
    ],
  },
  '05': {
    title: 'Inspect the middleware chain',
    body: 'A unit test can call a validator directly. An integration test sends a request through the parser, route and storage. Change the input below to see why the order matters. The error handler comes after the routes so it can receive forwarded errors.',
    code: "app.post('/tickets', requireJson, express.json({limit:'1kb'}), create)\napp.use((err, req, res, next) => {\n  res.status(err.status ?? 500).end()\n})",
    paths: [
      {
        label: 'Valid JSON',
        steps: ['Type', 'parser', 'route', 'Store', '201'],
      },
      {
        label: 'Wrong type',
        steps: ['Type', '415', 'Parser skipped'],
      },
      {
        label: 'Malformed',
        steps: ['Type', 'parser error', 'Error handler', '400'],
      },
      {
        label: 'Store fails',
        steps: ['Type', 'parser', 'route', 'Storage error', 'log ID', '500'],
      },
    ],
  },
  '06': {
    title: 'Join tickets to machines',
    body: 'Equipment has rows 1 Pump and 2 Lathe. Tickets A and B reference machine 2. A primary key identifies a row. A foreign key ties many tickets to one machine. An inner join emits matching pairs. A left join starting at equipment also keeps machines with no tickets.',
    code: 'SELECT e.name, COUNT(t.id) AS jobs\nFROM equipment e\nLEFT JOIN tickets t ON t.equipment_id = e.id\nGROUP BY e.id, e.name',
    paths: [
      {
        label: 'Match IDs',
        steps: ['A', '2 Lathe', 'B', '2 Lathe', '2 matched rows'],
      },
      {
        label: 'All pairs',
        steps: ['A', 'Pump + Lathe', 'B', 'Pump + Lathe', '4 rows · wrong matches'],
      },
      {
        label: 'Group counts',
        steps: ['Group by machine ID', '2 Lathe', 'COUNT(*) = 2'],
      },
      {
        label: 'Left join',
        steps: ['1 Pump', 'NULL', '2 Lathe', 'A', '2 Lathe', 'B'],
      },
    ],
  },
  '07': {
    title: 'Start and stop a service',
    body: 'A local app reads configuration before listening. Route files map URLs to controllers. Controllers translate HTTP into calls to a service that owns business rules. A repository handles storage. During shutdown stop admitting new work, drain active requests and close connections.',
    code: 'src/server.js\nsrc/routes/tickets.js\nsrc/controllers/tickets.js\nsrc/services/repairs.js\nsrc/repositories/tickets.js',
    paths: [
      {
        label: 'Startup',
        steps: ['npm start', 'server.js', 'Read env', 'connect', 'listen'],
      },
      {
        label: 'Read ticket',
        steps: ['Route', 'controller', 'Service', 'repository', 'SQLite', 'Row', 'JSON'],
      },
      {
        label: 'Bad config',
        steps: ['Read env', 'invalid port', 'Exit before listening'],
      },
      {
        label: 'Shutdown',
        steps: ['Unready', 'stop accepting', 'Finish active work', 'close DB'],
      },
    ],
  },
  '08': {
    title: 'Inspect durable state',
    body: 'Two callers can both read an open repair before either writes. Restricting the write itself to open rows protects the transition. Compare that guard to an unconditional update. Each trace starts with one open ticket.',
    code: "UPDATE tickets SET status = 'closed', resolution = ?\nWHERE id = ? AND status = 'open'",
    paths: [
      {
        label: 'Guarded',
        steps: ['Belt', '1 changed', 'Wire', '0 changed', 'Stored Belt'],
      },
      {
        label: 'Unguarded',
        steps: ['Belt', '1 changed', 'Wire', '1 changed', 'Stored Wire · lost history'],
      },
      {
        label: 'Restart',
        steps: ['Belt', 'commit', 'restart', 'Read closed', 'retry 409', 'Stored Belt'],
      },
    ],
  },
  I01: {
    title: 'Evolve a public API',
    body: 'An OpenAPI document names paths, inputs, responses and examples. Consumers may rely on fields you want to rename. Serve two explicit representations during migration and measure remaining old clients before retiring one. For writes, compare a revision at the storage boundary.',
    code: "paths:\n  /tickets/{id}:\n    get:\n      responses:\n        '200':\n          description: Ticket representation",
    paths: [
      {
        label: 'Version 1',
        steps: ['Read ticket 4', 'project v1', 'id 4 · title Pump'],
      },
      {
        label: 'Version 2',
        steps: ['Read ticket 4', 'project v2', 'id 4 · summary Pump'],
      },
      {
        label: 'Stale edit',
        steps: ['If-Match 3', 'stored 4', '412', 'fetch fresh copy'],
      },
    ],
  },
  I01D: {
    title: 'Build a dashboard row by row',
    body: 'Machines 1 and 2 belong to north. Machine 1 has two open repairs worth 30 and 20 cents. Machine 2 has only closed work. Follow the same data through different queries.',
    code: "SELECT m.id, COUNT(w.id) AS jobs\nFROM machines m LEFT JOIN work w\n  ON w.machine=m.id AND w.status='open'\nWHERE m.site=?\nGROUP BY m.id ORDER BY m.id",
    paths: [
      {
        label: 'Inner join',
        steps: [
          'Start with machines 1 and 2',
          'Match open jobs → (1,30), (1,20)',
          'Group → machine 1 has 2 jobs',
          'Machine 2 disappears',
        ],
      },
      {
        label: 'Left join',
        steps: [
          'Keep machines 1 and 2',
          'Matches → (1,30), (1,20), (2,NULL)',
          'COUNT(w.id) → 1 has 2, 2 has 0',
        ],
      },
      {
        label: 'Cost threshold',
        steps: [
          'Keep open jobs → 30 and 20',
          'SUM by machine → 1 has 50',
          'HAVING total ≥ 50 → include 1',
        ],
      },
      {
        label: 'Batch lookup',
        steps: [
          'Page → IDs [2,1]',
          'One lookup → both jobs belong to 1',
          'Return 2 with [] first, then 1 with both jobs',
        ],
      },
    ],
  },
  I02: {
    title: 'Roll back a movement',
    body: 'A transaction commits related writes together. Isolation controls what concurrent transactions observe. Two writers can contend for a row. If each holds a lock the other needs, the database may abort one to break a deadlock. Retrying must repeat the whole transaction safely. Compare a duplicate reference with and without rollback.',
    code: "BEGIN;\nUPDATE stock SET qty=qty-2 WHERE id=1 AND qty>=2;\n-- Check affected rows before inserting\nINSERT INTO moves(ref,n) VALUES ('M1',2);\nCOMMIT;",
    paths: [
      {
        label: 'Success',
        steps: [
          'Stock 5',
          'BEGIN',
          'subtract 2',
          'Insert movement',
          'COMMIT',
          'Stock 3 · 1 new move',
        ],
      },
      {
        label: 'Duplicate',
        steps: ['Stock 5', 'BEGIN', 'subtract 2', 'Duplicate', 'ROLLBACK', 'Stock 5 · 0 new moves'],
      },
      {
        label: 'No transaction',
        steps: ['Stock 5', 'subtract 2', 'Duplicate', 'failed insert', 'Stock 3 · 0 new moves'],
      },
    ],
  },
  I02A: {
    title: 'Follow a sign-in across devices',
    body: 'A browser session uses a cookie to carry an opaque ID while the server owns the session record. An API can instead accept a bearer token and validate it with a trusted library or provider. Whether a token can be revoked immediately depends on how it is validated. These examples model server-side sessions. Use fictional inputs only.',
    code: 'Browser → session cookie → session store\nStore → check expiry and revocation → actor\nActor + ticket → authorization policy',
    paths: [
      {
        label: 'New sign-in',
        steps: [
          'Verify identity',
          'Create fresh session D',
          'Set cookie D',
          'GET /me → technician 4',
        ],
      },
      {
        label: 'Expired',
        steps: ['Cookie D received', 'Expiry 30 · clock 30', '401 · sign in again'],
      },
      {
        label: 'Desk logout',
        steps: [
          'Desk D and tablet T → technician 4',
          'Revoke D and clear its cookie',
          'Desk D → 401',
          'Tablet T → 200',
        ],
      },
      {
        label: 'Wrong workshop',
        steps: [
          'Session T valid',
          'Actor 4 · north',
          'Request edit in south',
          '403 · policy denied',
        ],
      },
    ],
  },
  I03: {
    title: 'From sign-in to permissions',
    body: 'Authentication establishes identity. Registration stores a password hash through a maintained library. On login the server verifies the supplied password and creates a session. A browser can carry an opaque session identifier in a cookie. A token-based API validates a token before building its actor. Authorization then evaluates that actor against the resource. OAuth concerns delegated access. The runner starts at the trusted actor step.',
    code: 'Browser → session middleware → actor\nActor + job → policy decision\nDecision → response + audit event',
    paths: [
      {
        label: 'Valid session',
        steps: ['Session', 'actor Kim', 'Site north', 'allowed role', '200'],
      },
      {
        label: 'Expired',
        steps: ['Session expired', 'no actor', 'Sign in again'],
      },
      {
        label: 'Wrong site',
        steps: ['Actor Kim', 'site mismatch', 'Deny access'],
      },
      {
        label: 'Logout',
        steps: ['Invalidate session', 'clear cookie', 'Next request', 'no actor'],
      },
    ],
  },
  I04: {
    title: 'Trace a browser request',
    body: 'Browser origin checks, protection against unintended writes and resource permissions answer different questions. Passing one check cannot prove the others. Here an origin policy runs first, then a write guard, then the resource policy.',
    code: 'Request → origin policy → write guard\n        → resource policy → handler',
    paths: [
      {
        label: 'Trusted write',
        steps: ['Origin allowed', 'proof matches', 'Role allowed', 'store'],
      },
      {
        label: 'Missing proof',
        steps: ['Origin allowed', 'proof absent', '403', 'no write'],
      },
      {
        label: 'Denied site',
        steps: ['Origin allowed', 'proof matches', 'Scope denied', 'no write'],
      },
    ],
  },
  I05: {
    title: 'Handle uncertain delivery',
    body: 'A network timeout tells you the caller stopped waiting. It does not tell you whether the supplier committed. A stable operation key lets a cooperating supplier return the original receipt. A local receipt cache alone cannot resolve a lost first reply.',
    code: 'Order K → supplier receipts[K] → ref 81\nRetry K → supplier receipts[K] → ref 81',
    paths: [
      {
        label: 'Success',
        steps: ['Send K', 'supplier commits', 'Receipt saved'],
      },
      {
        label: 'Reply lost',
        steps: [
          'Send K',
          'supplier commits',
          'Timeout',
          'retry K',
          'Supplier returns same receipt',
        ],
      },
      {
        label: 'Rejected',
        steps: ['Send K', '404', 'Stop', 'no retry'],
      },
    ],
  },
  I06: {
    title: 'Trace cache and queue events',
    body: 'Cache-aside reads a shared store such as Redis before querying the database. Expiration bounds staleness. Invalidate after a committed write. Concurrent misses can overwhelm storage, so coalesce identical in-flight reads. For deferred work a producer enqueues a job and a consumer acknowledges it after success.',
    code: 'const cached = await cache.get(key)\nif (cached !== null) return cached\nconst value = await load(key)\nawait cache.set(key, value, {EX:10})\nreturn value',
    paths: [
      {
        label: 'Hit',
        steps: ['t=7 · fetch zero', 't=16 · cached zero'],
      },
      {
        label: 'Expired',
        steps: ['t=7 · fetch zero', 't=17 · reload'],
      },
      {
        label: 'Many misses',
        steps: ['20 readers', 'one fetch', 'Share result', 'fill cache'],
      },
      {
        label: 'Worker failure',
        steps: ['Queue', 'consumer', 'retry', 'Budget exhausted', 'dead-letter queue'],
      },
    ],
  },
  I07: {
    title: 'Trace a release',
    body: 'Continuous integration builds and tests every candidate. Package it in a versioned container image and send a small traffic share through a reverse proxy. Metrics show whether errors increased, a trace shows which dependency was slow and structured logs record individual events.',
    code: '{"requestId":"r7","route":"/ready","status":503,"ms":610}',
    paths: [
      {
        label: 'Healthy',
        steps: ['Build', 'test', 'canary', '200 samples · p95 210 ms · 0 errors', 'Promote'],
      },
      {
        label: 'Slow',
        steps: ['Canary', 'p95 620 ms', 'Trace', 'slow DB', 'roll back'],
      },
      {
        label: 'Low volume',
        steps: ['20 samples · 0 errors', 'Hold', 'collect more data'],
      },
    ],
  },
  I08: {
    title: 'Trace a reservation',
    body: 'An outbox stores delivery intent with the reservation. A separate sender can retry after the database commits. Make the provider recognize the same key because a crash can occur between acknowledgment and recording sent.',
    code: 'Transaction [stock change + pending K]\nCommit → provider(K) → mark K sent',
    paths: [
      {
        label: 'Acknowledged',
        steps: ['5 units', 'reserve 2', '3', 'Send K', 'sent', '201'],
      },
      {
        label: 'Timeout',
        steps: ['3 left · K pending', '202', 'Restart', 'send K', '200', '3 left · K sent'],
      },
      {
        label: 'Crash',
        steps: [
          'Send K',
          'acknowledged',
          'crash',
          'K pending',
          'retry same key',
          'Provider deduplicates',
        ],
      },
    ],
  },
  A00: {
    title: 'Trace one dispatch request',
    body: 'Start with a user goal and a measurable target. The API needs a catalog record and a label. The client can receive a tracking ID as soon as the label job is durably queued. Printing finishes later.',
    code: 'Client → healthy API → catalog cache\nMiss → data shard → fill cache\nQueue → worker → delivery receipt',
    paths: [
      {
        label: 'Cache hit',
        steps: [
          'Route to API 1',
          'Catalog record in cache',
          'Enqueue label',
          'Return tracking ID',
          'Worker prints label',
        ],
      },
      {
        label: 'Cache miss',
        steps: [
          'Route to API 2',
          'Cache empty',
          'Read owning shard',
          'Fill cache and enqueue label',
          'Return tracking ID',
        ],
      },
      {
        label: 'Worker offline',
        steps: [
          'Accept job into durable queue',
          'Return tracking ID',
          'Backlog grows while workers are offline',
          'Resume worker and drain pending jobs',
        ],
      },
      {
        label: 'Immediate result',
        steps: [
          'Client requires printed confirmation',
          'Wait for worker acknowledgment',
          'Include queue delay in completion time',
        ],
      },
    ],
  },
  A01: {
    title: 'Size and route traffic',
    body: 'Start a system design by estimating peak demand. Vertical scaling gives one machine more resources. Horizontal scaling adds replicas behind a load balancer. Keeping request state outside each server makes rerouting easier. If every replica depends on one store, that store can still be a single point of failure.',
    code: 'busy = requestsPerSecond × meanSeconds\nusable = min(slots, floor(memory / heap))\nreplicas = ceil(busy / (usable × 0.75))',
    paths: [
      {
        label: 'Steady',
        steps: ['20/s × 0.15 s', '3 busy slots', '1 replica × 4 slots at 75%'],
      },
      {
        label: 'Burst',
        steps: ['40/s × 0.15 s', '6 busy slots', 'Balancer', '2 replicas'],
      },
      {
        label: 'Replica down',
        steps: ['2 replicas', '1 healthy', 'Capacity falls', 'shed excess work'],
      },
    ],
  },
  A02: {
    title: 'Choose a service boundary',
    body: 'A modular monolith can run an operation in one process. Independent services can scale separately but introduce network failures. A synchronous call returns an immediate answer. A durable queue decouples workers when clients can accept delayed completion.',
    code: 'deadline = 150 ms\nnow = 100 ms\nreserve = 10 ms\navailable = 40 ms',
    paths: [
      {
        label: 'Local',
        steps: ['Handler', 'local module', 'result'],
      },
      {
        label: 'Remote',
        steps: ['Handler', 'RPC', 'reply', 'Budget consumed by network'],
      },
      {
        label: 'Queued',
        steps: ['Handler', 'durable queue', '202', 'Worker', 'result', 'poll'],
      },
    ],
  },
  A03: {
    title: 'Read your own write',
    body: 'Partitioning assigns different keys to different shards. Replication keeps multiple copies of a shard. An asynchronous replica may still show old data after a write. When a required version is unreachable, this policy refuses the read. An eventually consistent feed might serve stale data instead.',
    code: 'Write → position 10\nSession → minimum 10\nReplica B → position 10 → eligible',
    paths: [
      {
        label: 'Minimum 9',
        steps: ['A at 9 · B at 10', 'A', '4 ms'],
      },
      {
        label: 'Minimum 10',
        steps: ['A at 9 · B at 10', 'B', '30 ms'],
      },
      {
        label: 'Minimum 11',
        steps: ['A at 9 · B at 10', 'No eligible replica', '503'],
      },
    ],
  },
  A04: {
    title: 'Replay an event stream',
    body: 'A snapshot describes the complete state at a version. A delta describes one change. Skipping a delta corrupts a total even when the newest event arrives. Save an event key and its effect in one transaction so a retry can recognize committed work.',
    code: 'Applied through 1 · waiting [3]\nReceive 2 → applied through 3 · waiting []',
    paths: [
      {
        label: 'Snapshots',
        steps: ['Version 1', 'version 3', 'Replace state at 3'],
      },
      {
        label: 'Deltas',
        steps: ['Seq 1', 'buffer 3', 'Seq 2 arrives', 'apply 2 then 3'],
      },
      {
        label: 'Replay',
        steps: ['Key K', 'commit +4', 'Key K repeats', 'unchanged'],
      },
    ],
  },
  A05: {
    title: 'Probe an unhealthy carrier',
    body: 'Rate limits protect a finite capacity. A circuit breaker protects callers from spending that capacity on a failing dependency. After a cooldown, a limited probe checks recovery. A production system with simultaneous clients must also coordinate probes.',
    code: 'Closed → repeated failures → Open\nOpen → cooldown → Half-open\nHalf-open → success → Closed',
    paths: [
      {
        label: 'Recover',
        steps: ['Timeout 0', 'timeout 1', 'open', 'Probe 11 succeeds', 'closed'],
      },
      {
        label: 'Still down',
        steps: ['Open until 11', 'Probe 11 fails', 'open until 21'],
      },
      {
        label: 'Other carrier',
        steps: ['A open', 'A blocked', 'B closed', 'B allowed'],
      },
    ],
  },
  A06: {
    title: 'Investigate an error budget',
    body: 'A 99.9% success target permits one error per thousand. Fourteen errors per thousand consume that allowance fourteen times as fast. Two windows separate a continuing incident from one already resolving. Keep raw traces in the diagnostic system and aggregate the public summary.',
    code: 'burn = (bad / total) / 0.001\n14 / 1000 → 14×',
    paths: [
      {
        label: 'Ongoing',
        steps: ['Short 15× · long 14×', 'Page'],
      },
      {
        label: 'Recovering',
        steps: ['Short 1× · long 14×', 'Ticket'],
      },
      {
        label: 'Quiet',
        steps: ['Short 0 requests', 'Unknown'],
      },
    ],
  },
  A07: {
    title: 'Isolate regional failures',
    body: 'Each region owns an ordered sequence. A timeout stops that region’s batch to preserve order. Other regions can drain independently. A durable ledger proves local acceptance. Provider deduplication by region and sequence handles uncertain remote effects.',
    code: 'Command (west,1) → ledger\nRelay → provider(west,1) → acknowledgment',
    paths: [
      {
        label: 'Gap',
        steps: ['West 1', 'west 3', 'Missing 2', '409'],
      },
      {
        label: 'Timeout',
        steps: ['West 1', 'timeout', 'pending', 'East 1', 'delivered'],
      },
      {
        label: 'Replay',
        steps: ['West 1', 'replay same item', 'Drain pending', '200'],
      },
    ],
  },
}
