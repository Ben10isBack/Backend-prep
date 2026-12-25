# ByteTrail Practice · Launch curriculum

Task 15 · 50 independent JavaScript / Node.js problems · 35 practical scenarios and 15 interview exercises. This is the authoring plan. The problems will be playable after implementation.

## How to use the catalog

Start with 001 for request handling, 008 for debugging or 013 for async JavaScript. The three-digit IDs are permanent. Difficulty filters provide a progression even when new IDs are added. Each problem starts with fresh fixtures and can be attempted without completing Learn.

- Easy · 10–20 minutes. Apply one main rule and handle its boundaries.
- Medium · 20–40 minutes. Coordinate rules across steps or layers, including failures.
- Hard · 40–75 minutes. Maintain an invariant across concurrent work, restarts or resource limits. Supply infrastructure as fixtures so the task stays focused.
- Files counts editable files only. Learn points to the closest module in [the course](CURRICULUM.md). Numeric references are Beginner modules. Explain any new concepts in the problem.
- Interview exercises emphasize a focused coding skill. Optional timed Interview mode will work across all 50. It hides tags, hints and solutions during the attempt. In regular practice, solutions are available behind a spoiler warning at any time. Save progress locally.

## Coverage

| Area | Easy | Medium | Hard | Total |
|---|---:|---:|---:|---:|
| Build API | 8 | 5 | 1 | 14 |
| Debug | 5 | 4 | 1 | 10 |
| Complete feature | 4 | 4 | 2 | 10 |
| Optimize | 2 | 3 | 2 | 7 |
| Write tests | 1 | 2 | 1 | 4 |
| Implement design | 0 | 2 | 3 | 5 |

| Area | Easy | Medium | Hard | Total |
|---|---:|---:|---:|---:|
| HTTP & REST | 5 | 2 | 0 | 7 |
| Node & async | 3 | 2 | 1 | 6 |
| Express middleware | 3 | 2 | 0 | 5 |
| Data integrity | 3 | 4 | 2 | 9 |
| Authentication & authorization | 2 | 2 | 1 | 5 |
| Caching | 1 | 2 | 1 | 4 |
| Queues & jobs | 0 | 2 | 1 | 3 |
| Reliability & errors | 2 | 2 | 1 | 5 |
| System design | 0 | 1 | 3 | 4 |
| Testing & debugging | 1 | 1 | 0 | 2 |

## Catalog

### 001 · Find an open study group

**Easy** · HTTP & REST · filters, query strings  
Build API · Practical · Single file · Learn 03

Return groups with enough free seats in name order. An omitted party size means one, while zero is invalid.

### 002 · Browse a changing activity feed

**Medium** · HTTP & REST · cursors, pagination  
Build API · Practical · Single file · Learn I01

Page by descending timestamp and ID. Insert a newer event between pages and return each older tie exactly once.

### 003 · Publish a reading list

**Easy** · HTTP & REST · creation, validation  
Build API · Practical · Single file · Learn 04

Create a list from distinct book IDs. Reject duplicates before writing and return Location on success.

### 004 · Merge live event streams

**Hard** · Node & async · streams, backpressure  
Optimize · Interview · Single file · Learn A01

Merge sorted async sources by timestamp then source ID with one buffered head each. Close remaining iterators when the consumer stops early.

### 005 · Apply a merge patch

**Medium** · HTTP & REST · JSON, recursion  
Complete feature · Interview · Single file · Learn I01

Merge objects recursively, remove null keys and replace arrays. Leave the original object unchanged.

### 006 · Preview a calendar invite

**Easy** · HTTP & REST · validation, intervals  
Build API · Practical · Single file · Learn 03

Report all invalid fields in a fixed order. Equal start and end times fail even when capacity is valid.

### 007 · Limit parallel lookups

**Medium** · Node & async · concurrency, promises  
Optimize · Interview · Single file · Learn A01

Keep up to k tasks active, fill freed slots immediately and preserve input order even when a task rejects.

### 008 · The missing featured article

**Easy** · HTTP & REST · routing, precedence  
Debug · Practical · Multiple files · Learn 03

Repair a router where /featured is captured by /:slug. Preserve ordinary slug lookups and the JSON 404.

### 009 · A circuit breaker stuck open

**Hard** · Reliability & errors · recovery, concurrency  
Debug · Practical · Multiple files · Learn A05

Repair cooldown and allow one probe under simultaneous demand. Ignore late completions from the previous generation and reopen on probe failure.

### 010 · Decode split log records

**Medium** · Node & async · streams, parsing  
Complete feature · Interview · Single file · Learn 02

Consume text chunks and emit complete JSON lines. Handle split CRLF, a final unterminated record and precise error line numbers.

### 011 · Test a download endpoint

**Easy** · HTTP & REST · headers, HEAD  
Write tests · Interview · Single file · Learn 05

Write checks for GET and HEAD. Catch a missing content length and a HEAD response carrying bytes.

### 012 · One error, one response

**Medium** · Express middleware · errors, middleware  
Debug · Practical · Multiple files · Learn 05

Repair the async wrapper and error mapper. Forward a rejection once and avoid a second write after headers are sent.

### 013 · Collect lookup outcomes

**Easy** · Node & async · promises, ordering  
Complete feature · Interview · Single file · Learn 02

Return one success or failure per input ID in input order. Repeated IDs keep their positions.

### 014 · Reschedule overlapping bookings

**Hard** · Data integrity · intervals, transactions  
Complete feature · Practical · Multiple files · Learn I02

Move multiple reservations as one unit. Permit swaps and touching intervals, reject overlaps with untouched bookings and roll back the whole batch on conflict.

### 015 · Test the origin policy

**Medium** · Express middleware · CORS, preflight  
Write tests · Practical · Multiple files · Learn I04

Write tests distinguishing allowed origins, misleading suffixes and absent origins. Confirm preflight skips the handler.

### 016 · Fetch each avatar once

**Easy** · Node & async · batching, maps  
Optimize · Interview · Single file · Learn 02

Resolve each distinct author once per request and restore the original comment order. Missing avatars use a fallback.

### 017 · Move a folder safely

**Medium** · Data integrity · transactions, trees  
Build API · Practical · Multiple files · Learn I02

Reject moving a folder under its descendant. A failed audit insert must roll back a valid move.

### 018 · The early import receipt

**Easy** · Node & async · promises, errors  
Debug · Practical · Single file · Learn 02

Fix a receipt sent before all rows finish saving. Include late failures in the final counts.

### 019 · Prove workspace isolation

**Hard** · Authentication & authorization · permissions, revocation  
Write tests · Practical · Multiple files · Learn I03

Write tests for list, detail and export handlers. Catch stale grants after revocation and foreign rows leaking through pagination totals or nested data.

### 020 · A stale profile overwrites edits

**Medium** · Data integrity · versions, concurrency  
Debug · Practical · Multiple files · Learn I02

Repair conditional updates so two writers on one version yield one success and one conflict without losing the winner.

### 021 · Stop after maintenance mode

**Easy** · Express middleware · middleware, control flow  
Debug · Practical · Multiple files · Learn 05

Block writes during maintenance while reads still work. A rejected write must never reach the repository.

### 022 · Remove repeated author reads

**Medium** · Data integrity · batching, query budget  
Optimize · Practical · Single file · Learn I01D

Assemble a page with one post read and at most one author batch. Preserve posts whose author has been removed.

### 023 · Return a request ID

**Easy** · Express middleware · headers, tracing  
Build API · Practical · Single file · Learn 07

Reuse a valid incoming ID or call the supplied generator once. Echo the same ID in logs and responses.

### 024 · Fit a cache into a byte budget

**Hard** · Caching · LRU, TTL  
Optimize · Interview · Single file · Learn A01

Implement weighted LRU with expiry. Reclaim expired entries before live eviction, account for replacements and skip oversized inserts without scanning all keys on each hit.

### 025 · Test a roster import

**Medium** · Data integrity · rollback, uniqueness  
Write tests · Practical · Multiple files · Learn I02

Write tests that catch partial commits, duplicate member IDs within a batch and failures that erase existing members.

### 026 · Choose a parser

**Easy** · Express middleware · middleware, content types  
Complete feature · Interview · Single file · Learn 05

Dispatch JSON and plain text after stripping media parameters. Unsupported input invokes neither parser.

### 027 · Delegate document access

**Medium** · Authentication & authorization · roles, expiry  
Build API · Practical · Multiple files · Learn I03

Only owners can grant access within their workspace. At expiry the grant stops working without affecting ownership.

### 028 · Save a favorite

**Easy** · Data integrity · uniqueness, persistence  
Build API · Practical · Single file · Learn 06

Store a user and article pair once. A repeat returns the existing record after a restart.

### 029 · Recover abandoned exports

**Hard** · Queues & jobs · leases, fencing  
Complete feature · Practical · Multiple files · Learn A04

Reassign an expired lease and reject a late result from the original worker. Restart between claim and completion and publish one final artifact.

### 030 · Resolve inherited permissions

**Medium** · Authentication & authorization · trees, policies  
Complete feature · Interview · Single file · Learn I03

Choose the nearest explicit rule on a resource path. Deny wins ties at that level and no match means deny.

### 031 · Archive a notebook

**Easy** · Data integrity · soft delete, filtering  
Build API · Practical · Single file · Learn 06

Hide archived notebooks from the active list while retaining their pages. Repeating archive leaves the timestamp unchanged.

### 032 · Collapse simultaneous misses

**Medium** · Caching · promises, coalescing  
Optimize · Practical · Single file · Learn I06

Share one in-flight load per key. All waiters observe a failure and a later request can try again.

### 033 · Count unread threads

**Easy** · Data integrity · grouping, aggregation  
Optimize · Interview · Single file · Learn I01D

Count distinct threads per reader from one pass over a message feed. Include readers with zero unread threads.

### 034 · Prevent duplicate orders

**Hard** · Data integrity · idempotency, transactions  
Build API · Practical · Multiple files · Learn I02

Scope keys to the buyer and bind them to the payload. Concurrent duplicates and retries after a lost response must produce one order and one stock change. Reject a changed payload.

### 035 · Mixed-language product cards

**Medium** · Caching · invalidation, cache keys  
Debug · Practical · Multiple files · Learn I06

Isolate language and workspace variants. Editing a product must invalidate all its translations in only that workspace.

### 036 · Read a private draft

**Easy** · Authentication & authorization · ownership, permissions  
Build API · Practical · Single file · Learn I03

Return the draft only to its owner. Unknown and inaccessible drafts produce identical responses.

### 037 · Schedule a digest

**Medium** · Queues & jobs · scheduling, cancellation  
Build API · Practical · Multiple files · Learn I06

Return a job ID and allow cancellation before dispatch. A cancelled job never sends, even on repeated scheduler ticks.

### 038 · Logout on one device

**Easy** · Authentication & authorization · sessions, revocation  
Debug · Practical · Multiple files · Learn I02A

Revoke only the current session. A second device must remain signed in and repeated logout must be safe.

### 039 · Rebuild a versioned projection

**Hard** · System design · events, ordering  
Implement design · Practical · Multiple files · Learn A03

Buffer gaps per entity, ignore duplicate versions and apply consecutive deltas when the missing event arrives. Resume from a checkpoint after restart.

### 040 · Dispatch queues fairly

**Medium** · Queues & jobs · round robin, scheduling  
Implement design · Interview · Single file · Learn A04

Implement a dispatcher taking one job per active tenant per round. Preserve FIFO and rejoin newly active tenants at the tail.

### 041 · Expire a cached answer

**Easy** · Caching · TTL, clock  
Complete feature · Interview · Single file · Learn I06

Implement a lookup with a supplied clock. A value of false is a hit until the exact expiry instant.

### 042 · Serve a partial dashboard

**Medium** · Reliability & errors · timeouts, fallback  
Build API · Practical · Multiple files · Learn I05

Combine mandatory and optional dependencies under one deadline. Flag missing optional panels and return 503 if the mandatory panel fails.

### 043 · Can this worker accept traffic?

**Easy** · Reliability & errors · readiness, dependencies  
Build API · Practical · Single file · Learn 07

Report 503 when storage is unavailable. A failed optional metrics service leaves the worker ready but degraded.

### 044 · Share a request budget

**Hard** · System design · rate limiting, quotas  
Implement design · Practical · Multiple files · Learn A05

Enforce user and tenant sliding windows together. A rejected request consumes neither quota and the retry delay must satisfy both limits.

### 045 · Retries past the deadline

**Medium** · Reliability & errors · retries, clock  
Debug · Practical · Single file · Learn I05

Repair backoff scheduling so permanent failures stop immediately and no attempt starts at or after the deadline.

### 046 · Missing or unavailable?

**Easy** · Reliability & errors · errors, upstream  
Debug · Practical · Single file · Learn I05

Preserve a directory miss as 404 and map an outage to 503. Neither response may leak a provider message.

### 047 · Choose a healthy replica

**Medium** · System design · load balancing, weights  
Implement design · Interview · Single file · Learn A00

Implement weighted least-connections routing with stable ID ties. Skip draining nodes and report no capacity when all are full.

### 048 · Complete a regression fixture

**Easy** · Testing & debugging · fixtures, isolation  
Complete feature · Practical · Multiple files · Learn 05

Finish the fixture factory so edits to one test’s nested profile never affect a later test or its defaults.

### 049 · Recover a failed enrollment

**Hard** · System design · workflows, compensation  
Implement design · Practical · Multiple files · Learn A04

Coordinate a seat hold and account enrollment using supplied idempotent operations. Resume after interruption, release on permanent rejection and ignore duplicate callbacks.

### 050 · Compare two API traces

**Medium** · Testing & debugging · regression, normalization  
Complete feature · Interview · Single file · Learn I07

Finish a comparator that ignores specified volatile paths while preserving array order. Return the first mismatching path including missing versus null.

## First five to implement

| ID | What the pilot should prove |
|---|---|
| 001 | Build an endpoint. Run a visible request and submit against fresh boundary cases. |
| 008 | Debug across files. Confirm both named and parameterized routes still work. |
| 007 | Optimize concurrent work. Use a controlled scheduler to measure slot usage and completion order. |
| 025 | Grade learner tests against a correct implementation and several deliberately faulty versions. |
| 034 | Verify storage and replay after an interrupted response with controlled interleavings. |

## Authoring and grading

Each row specifies a minimum observable check. Expand each into a contract with inputs, expected outputs, examples, constraints, starter code, visible tests, private tests, hints, editorial and interview follow-up. State tie breakers and resource limits publicly. Keep private fixtures and reference solutions on the server. Target 2–3 visible and 4–7 private cases for Easy, 3–4 and 7–12 for Medium, 3–5 and 12–20 for Hard.

Use fixture clocks, scripted failures, operation counts and deterministic schedules. Distinguish simulated interleavings from real parallel execution. For 024, instrument key visits against a declared bound. For test-writing questions, require the suite to pass on correct variants and fail on the specified faulty behaviors. For design tasks, grade observable decisions and state transitions. Discuss tradeoffs in the editorial.

### Worked example · 034

Start with three units of item A. Buyer 7 sends key K for two units. The server commits order O1 but the client loses the response. Retry the same request after restarting the handler. Return O1 and leave one unit in stock. Reusing K for a different quantity returns 409 without changing stock. Buyer 8 can independently use K for the remaining unit. Also schedule two matching requests before the first commit and verify only one order is created for that buyer and key.

## Research notes

[APIRun](https://apiirun.vercel.app/) emphasizes HTTP behavior, duplicate delivery, and failure cases. Apply this to response and state checks in 009, 029 and 034. [Staffcoder’s Node.js track](https://www.staffcoder.com/paths/nodejs) uses test-graded starter projects with routing and validation tasks. Adapt that structure to JavaScript in 006, 008 and 012. [Amazon’s interview preparation guide](https://www.amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics) covers coding and system design. Include bounded implementation tasks such as 039 and 047 with tradeoff follow-ups. These are original prompts without company attribution.

Separate SQL practice, larger machine-coding projects and weekly automation are deferred.
