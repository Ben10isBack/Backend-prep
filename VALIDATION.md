# Beginner usability and sandbox validation

**17 December 2026 · Local automated checks**

The initial production build passed. The initial suite passed 61 Node tests and one React integration test with no failures. The course API returned 8 modules and 25 lessons. All [100 lesson scenarios](BEGINNER_REPORT.md) remained covered. This review concerns the default local WebAssembly execution profile.

## Learning flow

- Running a sample on a narrow screen opens Results. Cancel previously remained inside the hidden Code pane. Results now has its own Cancel run control, and cancelling returns to Code. The React test confirms that an obsolete response cannot replace the current state.
- Scratchpad output explains that an experiment leaves the exercise and progress unchanged. Return to exercise restores the saved draft directly. Each of the 25 lessons passed this round trip.
- Passing one sample now explains when to use Submit. The test confirms that a sample grants no completion. Syntax and formatting failures preserve the text for correction.
- Lesson panes, samples, files and work modes expose their selected state to assistive technology. Hint controls expose whether hints are visible. Actual assistive technology behavior still needs device testing.

## Local execution controls

The loopback API checks the Host header and, when supplied, the browser Origin header. It disables caching for API responses and accepts uncompressed JSON up to 104 KiB while preserving the 16 KiB source limit. Busy and quota responses include Retry-After. Each worker holds its execution slot until termination finishes, including after cancellation.

| Check | Observed outcome |
| --- | --- |
| Unrelated browser origin | API refused the attempt with 403 |
| Oversized JSON request | API rejected the body with 413 |
| Minute quota | The first 60 attempts entered validation, the next received 429 and the next minute accepted work |
| Two jobs plus a third attempt | Third received 429 with a retry interval while the course endpoint remained responsive |
| Cancel both active jobs | Two fresh attempts completed successfully after cancellation |
| Ten pairs of HTTP samples | All 20 returned their own response body and log marker |
| Two concurrent SQLite submissions | Persistence and atomic-close suites both passed |
| Guest memory, output and capability checks | Oversized allocations, excessive output, forbidden imports and restricted SQL were rejected |

### Timing

Local Windows test run with Node 25.8.0, npm 11.11.0, loopback HTTP and two concurrent jobs per pair. The test measured elapsed time from sending an attempt through reading the JSON reply. Each attempt creates a disposable worker. The marker samples intentionally produce different bodies from the lesson answer so their outputs can be distinguished.

| Workload | Observations |
| --- | --- |
| 20 HTTP samples in ten pairs | Median 279 ms, 95th percentile 298 ms, maximum 299 ms |
| Two full SQLite submissions | 453 ms and 440 ms |

These are small local samples. They do not predict performance on a shared public server. Run `node --test --test-isolation=none tests/validation.test.ts` to repeat this group or `npm test` for the entire suite.

### Containment boundary

The implementation uses [QuickJS runtime controls](https://github.com/justjake/quickjs-emscripten) for guest memory and interruption. SQLite applies [statement authorization](https://sqlite.org/c3ref/set_authorizer.html) and [runtime limits](https://sqlite.org/c3ref/limit.html). Node [worker resource limits](https://nodejs.org/api/worker_threads.html#workerresourcelimits) concern the JavaScript engine inside the worker. The application and workers still share an OS process. Workload checks alone cannot establish safe exposure to arbitrary public traffic.

## Installation and remaining work

A separate directory received a fresh dependency installation from the local npm cache with `npm ci --offline --ignore-scripts`. npm installed 120 packages. The production build and both 08.3 checks passed there using the alternative solution. The local preview was restarted and returned the expected failure for the unchanged first starter. Installation on a different machine and a registry-only install remain untested. The follow-up below covers Node 26.

No browser or computer UI was used. The React harness substitutes a text control for the Monaco rendering surface. Real-device layout, keyboard behavior, assistive technology and human comprehension remain unverified. The [facilitated beginner pilot](BEGINNER_PILOT.md) is ready for participants. No participants were contacted. Docker and runsc were unavailable, so the optional Linux deployment and independent security assessment remain open. Keep the preview local pending those checks.

## Follow-up release checks

### Pinned runtime

The Windows x64 Node 26.15.0 executable was checked against the [published SHA-256 list](https://nodejs.org/dist/v26.15.0/SHASUMS256.txt) before use. This runtime passed TypeScript checks, Vite production build, 65 Node tests and one React integration test. The two test groups took approximately 56 and 7 seconds respectively. The locally installed Node version was unchanged. The existing loopback preview served the updated HTML, JavaScript and stylesheet with HTTP 200.

### Paired workload

Run `npm run test:load` on the local WebAssembly profile. The test starts its own loopback service, executes a reference solution and an incorrect starter in parallel for each lesson, then pairs a sample run with an alternate submission. Each pair includes a separate course read. Starts are spaced at least 2.5 seconds apart to stay within the normal quota.

The Windows run on Node 25.8.0 completed in 123 seconds. All 50 reference and alternate submissions succeeded, all 25 incorrect starters were rejected and all 25 sample runs succeeded without awarding completion. All 50 course reads returned the full catalog.

| Request | Count | Median | 95th percentile | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Run | 25 | 263 ms | 349 ms | 360 ms |
| Submit | 75 | 300 ms | 378 ms | 406 ms |
| Course read | 50 | 3 ms | 5 ms | 39 ms |

These measurements cover short paired traffic on the local machine. They cannot predict sustained capacity or isolation on a public host.

### Keyboard and readability

Escape previously targeted Submit, which can be disabled in Scratchpad and absent during execution. Escape now requests focus on the persistent sample selector. The accessible editor label and Quick guide describe that action. The React harness uses a focus spy, so browser event delivery and focus visibility still need a physical keyboard check. See the [W3C explanation of keyboard traps](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html).

The original line-number gray measured 4.35 to 1 against the highlighted line color under the declared-color calculation. The updated theme sets explicit gutter and active-line colors. Regression tests calculate the [W3C minimum contrast threshold](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) for selected foregrounds on the base surfaces, including editor token colors. These checks do not cover gradients, zoom, browser overrides or the actual rendered interface.

### Native runner

The optional Linux supervisor now compares the inspected image ID with the pinned ID, verifies host and controller metadata, and reports unavailable when the readiness checks fail. The native trial includes both valid solutions for each exercise. Synthetic metadata and launch-argument tests check the configuration only. WSL is not installed, and Docker and runsc were unavailable. A Windows trial invocation correctly refused to start before any Docker operations. The Linux host trial is still pending.
