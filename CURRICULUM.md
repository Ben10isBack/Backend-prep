# ByteTrail curriculum

**Current milestone** · [Beginner](BEGINNER_REPORT.md), [Intermediate](INTERMEDIATE_REPORT.md) and [Advanced](ADVANCED_REPORT.md) are available. The course contains 26 modules, 88 lessons and 88 exercises.

**Entry skills** — Read and edit JavaScript functions, arrays, objects, modules and basic promises. Explain server-specific behavior as it arises. Skip general syntax drills.

**Beginner outcome** — Given an unfamiliar request, trace it through a Node service, make a change to an Express API backed by SQLite, and prove that successful and failed requests leave the expected state.

## Beginner · Repair Desk

A community workshop tracks broken equipment. Volunteers need to open, find, update and close repair tickets. The course follows this service from its first health check to a tested workflow. It uses fictional data and requires no accounts, external services or local installs.

The Beginner course has eight modules. Routing has four lessons and the other modules have three each. Follow the listed order on a first visit. Each lesson supplies a working checkpoint for prior material, so one broken edit never blocks the next lesson. Checkpoints preserve the story while drafts stay separate. Each row specifies the main change and a representative check. The full suite must cover applicable normal, boundary and failure cases.

| ID | Learner task | Evidence of understanding |
| --- | --- | --- |
| **01** | **Follow an HTTP request** | **Read the exchange from both sides** |
| 01.1 | Trace client → URL → host and port → handler. Edit the handler and observe a real local HTTP response. | A client receives 200, JSON and the expected service state. |
| 01.2 | Read the method and path from the request. Separate the known path from unknown routes and unsupported methods. | A missing path returns 404. A disallowed method on a known path returns 405 with Allow. |
| 01.3 | Read a query parameter with the URL API and finish the response once. | Encoded input decodes correctly and a missing value uses the specified default. |
| **02** | **Work inside a Node service** | **Locate a fault outside the route** |
| 02.1 | Follow a supplied npm start script and ESM imports. Repair the link to a ticket lookup module using the file diff and stack trace. | The module loads and serves fixture data. Explain where dependencies and their pinned versions come from. |
| 02.2 | Replace a blocking file read in a handler with an awaited asynchronous read. Trace what happens while I/O is pending. | A controlled delayed read resolves before the response. Review the difference between a pending read and blocking the event loop. |
| 02.3 | Handle a rejected lookup and distinguish missing data from a failed dependency. | An absent ticket returns 404. A simulated dependency outage returns a safe 503 and the next request still works. |
| **03** | **Route requests with Express** | **Build the read side of the API** |
| 03.1 | Use the supplied app factory and Express router to expose the ticket collection. Compare a raw handler with framework routing. | GET /tickets returns an array, including when the collection is empty. |
| 03.2 | Parse a route parameter and look up one ticket. | Invalid IDs, missing IDs and known IDs yield 400, 404 and 200 respectively. |
| 03.3 | Filter by status and cap the result count using query values. | The limit applies after filtering, order is stable and unsupported filters yield 400. |
| 03.4 | Receive a parsed JSON delivery form. Separate syntax from validation, then return the normalized recipient and box count. | Blank names, missing fields, fractional, zero and string counts fail. A valid delivery returns JSON. |
| **04** | **Change state safely** | **Complete an in-memory CRUD contract** |
| 04.1 | Enable size-limited JSON parsing and create a ticket with a server-assigned ID. | POST returns 201 and a Location header. A subsequent GET finds the new ticket. |
| 04.2 | Validate a partial update and allow only editable fields. | PATCH preserves omitted values and rejects an ID change without mutating data. |
| 04.3 | Delete a ticket and inspect the effect of a repeated request. | DELETE returns an empty 204, then 404. Other tickets survive both requests. |
| **05** | **Handle errors and test behavior** | **Protect the public contract** |
| 05.1 | Order middleware so malformed, oversized and unsupported request bodies stop before a write. | The relevant cases return 400, 413 and 415 with no new records. |
| 05.2 | Map unexpected failures to a consistent error shape and log a request ID with method, path and status. | A failed write yields a generic 500. The ID links the response to a log without exposing the raw body or stack. |
| 05.3 | Write a regression test with the Node test runner for a rejected edit. | The learner's test passes on the correct implementation and fails on a supplied version that silently changes state. |
| **06** | **Keep data across restarts** | **Move from arrays to relational storage** |
| 06.1 | Restart the in-memory app, observe the loss, then bind a filter value in a query against seeded SQLite rows. | A quoted value is handled as data and the selected rows have deterministic order. |
| 06.2 | Connect tickets to equipment using keys and a join. Complete the required status and reference constraints. | A ticket shows the matching equipment name. The database rejects invalid references and states. |
| 06.3 | Implement parameterized writes behind a repository interface and run the existing HTTP checks again. | Creates, updates and deletes survive reopening the same temporary database within the job. A new run starts clean. |
| **07** | **Prepare a service for operation** | **Diagnose a problem from outside the app** |
| 07.1 | Read a supplied environment setting for the page limit and validate it at startup. | Missing configuration uses a documented default. Invalid values stop startup with a useful message. |
| 07.2 | Separate a process health check from a storage readiness check. | During simulated database downtime the process is alive and readiness returns 503. |
| 07.3 | Read a Git diff, a failing smoke test and a request log from a simulated release. Fix a route registration regression. | Both the health endpoint and a representative ticket lookup work after a local restart. No public deployment is required. |
| **08** | **Capstone · Close a repair** | **Deliver a feature across layers with fewer prompts** |
| 08.1 | Add a close action that requires a resolution and an open ticket. | Missing resolution, missing ticket and already-closed ticket yield 400, 404 and 409. A valid close returns the updated ticket. |
| 08.2 | Persist the resolution and status together in one conditional update. | A reopened connection sees both values. A repeated close preserves the original resolution. |
| 08.3 | Write a regression test and demonstrate the full workflow against fresh fixtures. | Create → find → close → restart → read → retry succeeds as specified. A faulty overwrite implementation fails the learner's test. |

### How a lesson feels

For 03.2, a volunteer reports that an unknown ticket opens an empty page. A short demo shows a valid ticket in the request inspector. The learner changes the path to an absent ID, predicts the result and sees the actual response. They edit the handler and run it again.

- **Run** shows method, path, status, selected headers, body and logs for the chosen example. It never awards completion.
- **Submit** checks several IDs against fresh fixtures. A useful failure reads “GET /tickets/83 returned 200 with an empty body. The client needs 404 to show ‘ticket missing’.” Extra cases report the failed rule without exposing private fixtures.
- **Hint 1** asks which value the lookup returns when a valid ID is absent. **Hint 2** points to the branch that must finish before the success response. A short explanation after success contrasts an invalid ID with an absent record.
- **Next** opens filtering with a clean checkpoint. Revisiting the prior lesson restores the learner's own draft. A completed lesson remains available for review.

**Exit criteria** — All 25 lesson submissions pass, including the capstone's state checks and learner-authored regression test. The final explanation connects a 409 response with the stored resolution after a retry. Completion is local to the current browser.

## Intermediate · Parts service

[Open Intermediate](http://127.0.0.1:5173/#/node-js/intermediate). Start here if you can already build and test a single-service API. You can open any lesson directly.

Repair Desk now serves several workshops. Keep older clients working, protect inventory and permissions, manage supplier outages and make release decisions. Early labs provide working but incomplete handlers. Later labs ask you to design a policy, choose state and handle partial failures with less scaffolding. Each lesson includes an editable experiment, a separate graded task, two progressive hints, a common pitfall and a solution explanation.

| Module | Topic | Exercises | Cases | Lessons in order |
| --- | --- | ---: | ---: | --- |
| I01 | [Evolving an API](http://127.0.0.1:5173/#/module/I01) | 3 | 18 | Keep two response contracts · Page through a moving list · Reject stale edits |
| I01D | [Relational queries and reporting](http://127.0.0.1:5173/#/module/I01D) | 4 | 19 | Follow a many-to-many relationship · Count repairs including empty queues · Filter totals with HAVING · Remove an N+1 lookup |
| I02 | [Data integrity under load](http://127.0.0.1:5173/#/module/I02) | 6 | 28 | Run a migration twice · Remove a temporary sort · Make a stock movement atomic · Return a borrowed connection · Rehearse a restore · Prevent a lost update |
| I02A | [Authentication and sessions](http://127.0.0.1:5173/#/module/I02A) | 4 | 21 | Register a workshop member · Issue a session after sign-in · Resolve an active session · Sign out one device |
| I03 | [Workshop access policies](http://127.0.0.1:5173/#/module/I03) | 3 | 13 | Scope a ticket read · Separate policy from transport · Record a decision safely |
| I04 | [Web request safeguards](http://127.0.0.1:5173/#/module/I04) | 4 | 22 | Set an origin policy · Guard a browser write · Limit bursts by workshop · Choose a safe asset key |
| I05 | [Unreliable integrations](http://127.0.0.1:5173/#/module/I05) | 3 | 13 | Bound supplier retries · Reuse a successful receipt · Process events out of order |
| I06 | [Caches and background jobs](http://127.0.0.1:5173/#/module/I06) | 3 | 12 | Expire cached stock · Schedule a failed job · Batch the supplier lookup |
| I07 | [Releasing a service](http://127.0.0.1:5173/#/module/I07) | 3 | 14 | Read a latency window · Gate a canary release · Verify readiness through a proxy |
| I08 | [Capstone · Parts reservations](http://127.0.0.1:5173/#/module/I08) | 3 | 18 | Reserve and enqueue together · Deliver pending work · Ship the reservation endpoint |

The capstone spans three independent drafts. Write a transaction in I08.1, implement delivery in I08.2 and reuse those functions in I08.3. A retry after a timeout must leave inventory unchanged and deliver only pending work. The grader checks the resulting database rows, HTTP response and supplier calls.

### Implementation boundaries and reading

- I01D uses SQLite for joins and grouped reports. Its last exercise uses an injected repository to count batch calls. Grading checks results and observable calls, so equivalent implementations may pass.
- I02 runs SQLite. The index scratchpad compares two [SQLite query plans](https://www.sqlite.org/eqp.html). The isolation lab models two transactions separately from the sequential grader. Compare [SQLite snapshot isolation in WAL mode](https://www.sqlite.org/isolation.html) with [PostgreSQL Read Committed](https://www.postgresql.org/docs/current/transaction-iso.html). Pool checkout is simulated.
- I02A models an identity provider, a server clock and a session store with fictional data. Use only the provided labels. See the OWASP guides to [authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- I03 uses supplied actors and policy decisions. The [OWASP authorization guide](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) provides background for the record and role guards. I02A introduces the sign-in flow that precedes these decisions.
- I04 tests response headers and policy decisions against fixtures. See [MDN on CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) for browser enforcement.
- I05 and I06 use deterministic replies and timestamps. The [AWS guide to timeouts and retries](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) discusses what changes with real network delays.
- I07 uses synthetic release signals. [Google SRE on monitoring](https://sre.google/sre-book/monitoring-distributed-systems/) gives context for traffic, latency and error metrics.
- I08 pairs a SQLite transaction with a simulated supplier. See the [transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) for delivery guarantees and duplicate handling.

## Advanced · Regional dispatch

[Open Advanced](http://127.0.0.1:5173/#/node-js/advanced). You can start anywhere. The exercises assume you can test an HTTP service, use SQL transactions, work with asynchronous dependencies and reason about a failed request.

The parts service now serves several regions. A fast response can be stale, a successful write can be replayed and a timeout can leave a delivery uncertain. Decide which guarantees to preserve when the system comes under pressure. The seven roadmap topics lead to a three-part project. Each lesson has a runnable experiment, an independent graded exercise and two hints.

| Module | Lessons in order | Scenarios |
| --- | --- | ---: |
| [A00 · System design foundations](http://127.0.0.1:5173/#/module/A00) | [Route traffic around an outage](http://127.0.0.1:5173/#/lesson/A00.1) · [Size a fleet for one failure](http://127.0.0.1:5173/#/lesson/A00.2) · [Budget reads behind a cache](http://127.0.0.1:5173/#/lesson/A00.3) · [Place shards and their replicas](http://127.0.0.1:5173/#/lesson/A00.4) · [Drain a message queue](http://127.0.0.1:5173/#/lesson/A00.5) · [Choose a dispatch architecture](http://127.0.0.1:5173/#/lesson/A00.6) | 31 |
| [A01 · Performance engineering](http://127.0.0.1:5173/#/module/A01) | [Size the worker pool](http://127.0.0.1:5173/#/lesson/A01.1) · [Respect stream backpressure](http://127.0.0.1:5173/#/lesson/A01.2) · [Slice event-loop work](http://127.0.0.1:5173/#/lesson/A01.3) | 15 |
| [A02 · Service boundaries](http://127.0.0.1:5173/#/module/A02) | [Translate a rolling RPC upgrade](http://127.0.0.1:5173/#/lesson/A02.1) · [Propagate a request deadline](http://127.0.0.1:5173/#/lesson/A02.2) · [Reconnect a live dispatch feed](http://127.0.0.1:5173/#/lesson/A02.3) | 17 |
| [A03 · Distributed data](http://127.0.0.1:5173/#/module/A03) | [Route a read after a write](http://127.0.0.1:5173/#/lesson/A03.1) · [Place replicas on a ring](http://127.0.0.1:5173/#/lesson/A03.2) · [Fence an expired writer](http://127.0.0.1:5173/#/lesson/A03.3) | 15 |
| [A04 · Event-driven workflows](http://127.0.0.1:5173/#/module/A04) | [Deduplicate a durable inbox](http://127.0.0.1:5173/#/lesson/A04.1) · [Close gaps in an event log](http://127.0.0.1:5173/#/lesson/A04.2) · [Compensate a failed workflow](http://127.0.0.1:5173/#/lesson/A04.3) | 15 |
| [A05 · Resilience and recovery](http://127.0.0.1:5173/#/module/A05) | [Enforce a token bucket](http://127.0.0.1:5173/#/lesson/A05.1) · [Probe a circuit breaker](http://127.0.0.1:5173/#/lesson/A05.2) · [Choose a disaster recovery point](http://127.0.0.1:5173/#/lesson/A05.3) | 14 |
| [A06 · Operating at scale](http://127.0.0.1:5173/#/module/A06) | [Page on sustained error-budget burn](http://127.0.0.1:5173/#/lesson/A06.1) · [Plan a safe rollout wave](http://127.0.0.1:5173/#/lesson/A06.2) · [Build a private incident digest](http://127.0.0.1:5173/#/lesson/A06.3) | 17 |
| [A07 · Capstone · Regional dispatch](http://127.0.0.1:5173/#/module/A07) | [Commit a regional sequence](http://127.0.0.1:5173/#/lesson/A07.1) · [Drain an ordered batch](http://127.0.0.1:5173/#/lesson/A07.2) · [Ship regional dispatch](http://127.0.0.1:5173/#/lesson/A07.3) | 18 |

### Decisions to explain after each module

0. **System design.** Try the cold-cache and outage presets. Explain why more shard copies leave read capacity unchanged in this primary-only model. Increase throughput until 160 requests per second finish with no backlog. Which changes keep the system working when one API server fails?
1. **Performance.** Compare the memory limit with the slot limit. Which resource would you increase first to handle a larger burst? Explain when the producer must pause and when a large task belongs on a worker.
2. **Boundaries.** Identify the point at which a timed-out synchronous request becomes unsafe to send through a queue. Explain which replay cursor requires a snapshot.
3. **Distributed data.** Decide when to refuse a read for lack of a sufficiently recent replica. Explain why a lease without a storage-side check can permit stale writes.
4. **Events.** Contrast a missing snapshot with a missing delta. Describe the durable evidence needed to distinguish a duplicate from a changed replay.
5. **Resilience.** Identify the first safe probe after an outage. Compute how much useful restore time remains once incident response has started.
6. **Operations.** Explain the effect of a traffic gap on an SLO alert. Identify which pods can carry traffic during a rollout and which incident fields must stay private.
7. **Capstone.** Trace a partial batch failure in one region alongside successful delivery in another. Identify the crash window in which the provider could receive a duplicate.

### Capstone handoff

A07.1 builds `accept` in `ledger.js`. A07.2 builds `flush` in `relay.js`. Both are editable alongside `handler.js` in A07.3. Copy your implementations into that lesson or start again from the supplied interfaces. Drafts remain separate so changes to the integration cannot overwrite the earlier exercises.

The runner verifies observable responses, call sequences and SQLite contents. Performance and distributed-system scenarios use explicit clocks, load data and simulated replies. They teach decisions under stated assumptions. They do not measure the learner’s machine or provision a cluster.
