# ByteTrail Beginner validation report

**17 December 2026 · 8 modules · 25 lessons · 100 scenarios**

This report records milestone 3. The [follow-up report](VALIDATION.md) covers subsequent controls, installation and concurrent tests.

[Open ByteTrail](http://127.0.0.1:5173) · [Startup](README.md) · [Checklist](CHECKLIST.md)

## Findings and fixes

| Finding | Change | Evidence |
| --- | --- | --- |
| The reviewed build required a Linux worker for Run and Submit. Its fallback compared source structure. The active project had since been reduced to a three-lesson interpreter. | Restored the full Beginner sequence from the preserved prototype, replaced the interpreter with a local JavaScript engine and removed the dependency on a running Linux service for normal use. | The local server returned eight modules and 25 lessons. Live API requests exercised HTTP, JSON forms, SQLite and a regression test. |
| Correct implementations could be rejected for different syntax. | The grader compares observed status, selected headers, bodies, state changes, SQL rows, logs, errors and test outcomes. Only a full successful submission earns credit. | Two implementations per lesson passed. Every incorrect starter failed at least one check. |
| The transition from routing to writes assumed knowledge of JSON parsing and input validation. | Added 03.4, a courier delivery form with seven checks. Separated parser behavior from field validation and normalization. | Tested missing, blank, fractional, zero, string and valid values. |
| Startup, middleware, persistence and retries needed more context. | Added short explanations, practical experiments, two hints, common mistakes and post-pass explanations. Reduced starter guidance for deletion, configuration and the final state transition, SQL write and workflow test. | Catalog assertions and one scratchpad run per lesson passed. Teaching quality still needs learner feedback. |
| The first comparison found missing fixture rows in lookup and smoke tests, a blocked schema setup command and a zero-parameter SQLite binding error. | Shared the correct ticket seed, configured foreign keys before applying SQL restrictions, and skipped empty bindings. Moved the restart route ahead of the catch-all handler. | Node and sandbox grading outcomes agreed for each submitted fixture across all 100 cases. |
| HTTP-only feedback did not fit database rows, configuration or test outcomes. | Displayed case inputs beside actual and expected results, including request bodies, status, content type, Allow, Location, logs and structured non-HTTP values. Added explicit scratchpad state and indentation rules. | React controls and the production build passed. Physical layout and keyboard input were outside this verification pass. |

## Curriculum review

The [earlier research](RESEARCH.md) compares roadmap.sh with MDN, Node HTTP, Odin, Full Stack Open and CS50 SQL. The Beginner path keeps JavaScript as the prerequisite. It introduces client and server roles before routing, package resolution before asynchronous I/O, and request parsing before mutations. After CRUD, learners distinguish a bad request from a server failure, write a regression test, then move from a table and a bound query to relationships and durable writes. The closing exercise combines readiness, deployment checks, state transitions and retry safety.

The repair workshop supplies continuity. A courier form, a technician queue, a dependency outage and a deployment regression ask learners to apply the same ideas in different situations. Later starters give learners a function signature or test setup and leave more logic to write.

## Execution and isolation

1. The API validates the lesson, revision, file set, size, mode and sample selection. It selects cases server-side. Run uses one sample and Submit uses the whole suite.
2. A disposable worker runs submitted JavaScript modules in QuickJS WebAssembly. The trusted driver exercises real Node HTTP and Express routes on job-specific loopback servers. A capability adapter exchanges bounded data. Supported lesson files and built-ins are explicit.
3. SQLite executes within WebAssembly with temporary storage, restricted actions and query budgets. Storage tests reopen the database. File reads, outages and the test helper interface use controlled simulations. Tests are run against both healthy and deliberately faulty services.
4. The API grades observations separately. Browser storage records drafts and passed revisions. Scratchpad runs, samples and legacy reviewed flags do not grant completion.

The [execution notes](README.md#execution-profiles) list the limits. QuickJS has a 12 MiB heap budget per case, a 600 ms interruption deadline and a four-second outer job deadline. The worker has no direct guest access to host Node APIs. It shares the host process. The optional native Node profile requires a separately verified Linux sandbox.

## Automated results

`npm run build` passed. `npm test` passed 58 Node checks and one React component integration test, with zero failures. `npm ls --depth=0` and an offline `npm ci --dry-run` also passed. Registry packages missing from the local npm cache were installed from integrity-checked npm tarballs. A separate offline installation was subsequently verified in the [follow-up validation](VALIDATION.md).

Each row compares the starter, reference and a separately written solution through the application API with the same trusted fixtures executed in native Node. The comparison checks the verdict for each case. **Rejected** means the starter failed the complete suite. A starter can pass an individual example. **Errors** covers malformed syntax, an explicit exception and interruption of a nonterminating loop for that lesson.

| ID | Lesson | Cases | Reference | Alternate | Starter | Errors |
| --- | --- | ---: | --- | --- | --- | --- |
| [01.1](http://127.0.0.1:5173/#/lesson/01.1) | Your first HTTP response | 3 | Passed | Passed | Rejected | 3/3 |
| [01.2](http://127.0.0.1:5173/#/lesson/01.2) | Methods, paths and status codes | 6 | Passed | Passed | Rejected | 3/3 |
| [01.3](http://127.0.0.1:5173/#/lesson/01.3) | Reading query parameters | 6 | Passed | Passed | Rejected | 3/3 |
| [02.1](http://127.0.0.1:5173/#/lesson/02.1) | Trace a broken import | 3 | Passed | Passed | Rejected | 3/3 |
| [02.2](http://127.0.0.1:5173/#/lesson/02.2) | Wait for a file without blocking | 2 | Passed | Passed | Rejected | 3/3 |
| [02.3](http://127.0.0.1:5173/#/lesson/02.3) | Recover from a failed lookup | 3 | Passed | Passed | Rejected | 3/3 |
| [03.1](http://127.0.0.1:5173/#/lesson/03.1) | Register a collection route | 3 | Passed | Passed | Rejected | 3/3 |
| [03.2](http://127.0.0.1:5173/#/lesson/03.2) | Find a ticket by ID | 6 | Passed | Passed | Rejected | 3/3 |
| [03.3](http://127.0.0.1:5173/#/lesson/03.3) | Filter and limit a queue | 8 | Passed | Passed | Rejected | 3/3 |
| [03.4](http://127.0.0.1:5173/#/lesson/03.4) | Read a JSON delivery form | 7 | Passed | Passed | Rejected | 3/3 |
| [04.1](http://127.0.0.1:5173/#/lesson/04.1) | Create a repair ticket | 3 | Passed | Passed | Rejected | 3/3 |
| [04.2](http://127.0.0.1:5173/#/lesson/04.2) | Validate a partial update | 5 | Passed | Passed | Rejected | 3/3 |
| [04.3](http://127.0.0.1:5173/#/lesson/04.3) | Delete without losing neighbors | 3 | Passed | Passed | Rejected | 3/3 |
| [05.1](http://127.0.0.1:5173/#/lesson/05.1) | Guard the request body | 4 | Passed | Passed | Rejected | 3/3 |
| [05.2](http://127.0.0.1:5173/#/lesson/05.2) | Trace an unexpected failure | 2 | Passed | Passed | Rejected | 3/3 |
| [05.3](http://127.0.0.1:5173/#/lesson/05.3) | Catch a silent mutation | 2 | Passed | Passed | Rejected | 3/3 |
| [06.1](http://127.0.0.1:5173/#/lesson/06.1) | Query the repair database | 4 | Passed | Passed | Rejected | 3/3 |
| [06.2](http://127.0.0.1:5173/#/lesson/06.2) | Connect tickets to equipment | 3 | Passed | Passed | Rejected | 3/3 |
| [06.3](http://127.0.0.1:5173/#/lesson/06.3) | Persist changes across a restart | 3 | Passed | Passed | Rejected | 3/3 |
| [07.1](http://127.0.0.1:5173/#/lesson/07.1) | Validate startup configuration | 8 | Passed | Passed | Rejected | 3/3 |
| [07.2](http://127.0.0.1:5173/#/lesson/07.2) | Liveness and readiness | 3 | Passed | Passed | Rejected | 3/3 |
| [07.3](http://127.0.0.1:5173/#/lesson/07.3) | Diagnose a release regression | 3 | Passed | Passed | Rejected | 3/3 |
| [08.1](http://127.0.0.1:5173/#/lesson/08.1) | Close a repair ticket | 5 | Passed | Passed | Rejected | 3/3 |
| [08.2](http://127.0.0.1:5173/#/lesson/08.2) | Make closing atomic | 3 | Passed | Passed | Rejected | 3/3 |
| [08.3](http://127.0.0.1:5173/#/lesson/08.3) | Prove a retry is safe | 2 | Passed | Passed | Rejected | 3/3 |

Additional checks covered unsupported host imports, memory pressure, output limits, cancellation, rejected promises, restricted database commands, invalid requests, duplicate responses, storage failures, old draft recovery and legacy review flags. The React test followed every previous and next link, expanded hints, ran scratchpad examples, edited drafts, switched files, cancelled resets and verified a successful reset, formatting, failure feedback, a passing submission and resume behavior.

## Remaining limits and recommendation

- The React integration uses a substitute for the Monaco rendering surface. Actual typing, cursor behavior, mobile layout, keyboard shortcuts and visual rendering were not tested in a browser at the user's request. The React test renderer also emits a deprecation warning.
- Real JavaScript runs through a restricted set of backend adapters. Arbitrary packages, direct host file access and general network access are unavailable. Some correct programs using unsupported Node APIs can fail. The optional Docker and gVisor worker was not available for a deployment trial.
- Behavioral tests can miss hardcoded solutions. Browser progress is editable. This is a local learning system. Independent review of containment, concurrency and resource controls is recommended before public exposure.

**Follow-up** — Local concurrency was tested after this report. The [facilitated pilot](BEGINNER_PILOT.md) still needs actual learners and devices.
