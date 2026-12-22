# Advanced backend development · Regional dispatch

[Open Advanced](http://127.0.0.1:5173/#/node-js/advanced) · [Curriculum](CURRICULUM.md#advanced--regional-dispatch) · [Local setup](README.md)

The new JavaScript and Node.js level contains **21 lessons and 21 graded exercises**. Six modules cover performance, service boundaries, distributed data, event processing, resilience and operations. A seventh module integrates these decisions in a regional dispatch project. The level includes five multi-file exercises, 42 visible scenarios and 69 private checks. The complete course has 73 exercises across 23 modules and 343 behavioral scenarios.

## What learners build

A regional producer sends commands in sequence. The learner writes a durable SQLite ledger, a worker that relays a bounded batch and a handler that coordinates the two. A timeout in one region must leave the other region usable. The service must distinguish a gap, an identical replay and a changed command. A successful retry advances the pending queue without sending acknowledged commands again.

A concrete recovery sequence illustrates the API contract.

| Request | Observed outcome | Stored state for west |
| --- | --- | --- |
| West 1 arrives and the provider times out | HTTP 202 with blocked true | 1 pending |
| West 2 arrives after reopening, with a limit of one | HTTP 202 with blocked false | 1 sent, 2 pending |
| West 2 is replayed with a larger limit | HTTP 200 with one delivery | 1 and 2 sent |

## Lesson coverage

| Exercise | Files | Cases | Selected checks |
| --- | ---: | ---: | --- |
| [A01.1 · Size the worker pool](http://127.0.0.1:5173/#/lesson/A01.1) | 1 | 5 | Exact capacity, memory pressure and empty traffic |
| [A01.2 · Respect stream backpressure](http://127.0.0.1:5173/#/lesson/A01.2) | 1 | 5 | Drain failure and final flush |
| [A01.3 · Slice event-loop work](http://127.0.0.1:5173/#/lesson/A01.3) | 1 | 5 | Full turns and oversized jobs |
| [A02.1 · Translate a rolling RPC upgrade](http://127.0.0.1:5173/#/lesson/A02.1) | 2 | 6 | Unit mismatches and unsupported clients |
| [A02.2 · Propagate a request deadline](http://127.0.0.1:5173/#/lesson/A02.2) | 1 | 5 | Timeout without duplicate fallback |
| [A02.3 · Reconnect a live dispatch feed](http://127.0.0.1:5173/#/lesson/A02.3) | 1 | 6 | Expired history and a future cursor |
| [A03.1 · Route a read after a write](http://127.0.0.1:5173/#/lesson/A03.1) | 1 | 5 | Lag, ties and unhealthy replicas |
| [A03.2 · Place replicas on a ring](http://127.0.0.1:5173/#/lesson/A03.2) | 1 | 5 | Wraparound and missing failure domains |
| [A03.3 · Fence an expired writer](http://127.0.0.1:5173/#/lesson/A03.3) | 1 | 5 | Expired owners and changed replays |
| [A04.1 · Deduplicate a durable inbox](http://127.0.0.1:5173/#/lesson/A04.1) | 1 | 4 | Duplicate delivery after reopening |
| [A04.2 · Close gaps in an event log](http://127.0.0.1:5173/#/lesson/A04.2) | 1 | 4 | Buffered zero deltas and interleaved sites |
| [A04.3 · Compensate a failed workflow](http://127.0.0.1:5173/#/lesson/A04.3) | 1 | 7 | Ambiguous booking versus confirmed refusal |
| [A05.1 · Enforce a token bucket](http://127.0.0.1:5173/#/lesson/A05.1) | 1 | 4 | Refill on rejection and site isolation |
| [A05.2 · Probe a circuit breaker](http://127.0.0.1:5173/#/lesson/A05.2) | 1 | 5 | Failed probe and successful reset |
| [A05.3 · Choose a disaster recovery point](http://127.0.0.1:5173/#/lesson/A05.3) | 1 | 5 | Elapsed downtime and failed verification |
| [A06.1 · Page on sustained error-budget burn](http://127.0.0.1:5173/#/lesson/A06.1) | 1 | 6 | Missing data and exact alert boundaries |
| [A06.2 · Plan a safe rollout wave](http://127.0.0.1:5173/#/lesson/A06.2) | 1 | 6 | Insufficient budget and unready surge pods |
| [A06.3 · Build a private incident digest](http://127.0.0.1:5173/#/lesson/A06.3) | 2 | 5 | Repeated traces, small groups and untrusted labels |
| [A07.1 · Commit a regional sequence](http://127.0.0.1:5173/#/lesson/A07.1) | 2 | 5 | Regional gaps and durable replay |
| [A07.2 · Drain an ordered batch](http://127.0.0.1:5173/#/lesson/A07.2) | 2 | 5 | Partial batches and previous acknowledgments |
| [A07.3 · Ship regional dispatch](http://127.0.0.1:5173/#/lesson/A07.3) | 3 | 8 | Backlog, validation and cross-region recovery |

## Implementation

- `content/node-js/advanced/catalog.ts` holds teaching notes, examples, starter files, two hints per lesson and post-pass explanations. `grading/node-js/advanced/` holds the fixtures, reference programs and independent alternatives.
- Intermediate and Advanced share service lesson assembly. `/api/catalog` lists all three levels and `/api/course` preserves the original Beginner endpoint. Existing lesson and progress keys remain in place. Advanced IDs begin with A.
- The new lessons reuse the editor, sandbox, service contract and results panel. No new host capability is needed. A fresh worker executes each submission. Node and Express exercise local requests, SQLite runs in WebAssembly, and controlled replies model dependencies. Grading compares observed behavior with expectations held outside the submitted program.
- Progress is saved per browser profile and origin. Each level keeps a resume position. The three capstone exercises have independent drafts so prior implementations remain available for reuse.

## Verification

**171 tests passed across two runs.** The full regression run passed 161 Node tests and three React workflow tests with zero failures or skips. Seven added fault tests ran separately and are included in future runs of `npm test`. React emitted its test-renderer deprecation warning.

The component tests checked direct navigation, per-level progress and resumes, preserved Beginner data, independent drafts across the file tabs, hint controls, scratchpad return and a passing Advanced submission. The documented module and lesson links matched the live catalog.

- All 21 Advanced reference implementations and alternatives passed. All incorrect starters failed at least one case. The sandbox verdicts matched the trusted native Node fixture verdicts. The targeted runs also covered syntax errors, exceptions and timeouts in every new lesson.
- Seven additional fault tests each preserve the first visible sample and introduce a specific bug. The full grader caught a memory-capacity rounding error, missing snapshot recovery, a stale write, a buffered duplicate, a failed breaker probe, an SLO boundary error and a cross-region acknowledgment.
- Local HTTP checks verified both catalog endpoints and the built page’s main JS and CSS assets. All 42 Advanced scratchpad samples returned valid responses without completion credit. On the final capstone, the starter passed one of eight checks. Both complete implementations passed eight of eight.
- Oxlint, TypeScript and the Vite production build passed on Windows with Node 25.8.0.

## Limits and next milestone

The exercises use deterministic load measurements, clocks, region metadata and provider replies. They model stream backpressure, scheduling and failures without deploying a distributed cluster. SQLite reopen cases test persistence inside one job. They do not provide a simultaneous-writer stress test or prove exactly-once delivery across a network. A crash after a provider accepts a message and before the local acknowledgment can cause a retry.

Verification used HTTP and Node tests without a browser. The component harness substitutes a text area for Monaco. Live editor rendering, keyboard focus, touch layouts, screen readers and real browser storage remain unverified. The optional Docker and gVisor execution profile remains untested on Linux.

The recommended next milestone is a separate deployment and performance validation pass using a dedicated worker host, a reproducible load test and a real client. The learning app remains local.
