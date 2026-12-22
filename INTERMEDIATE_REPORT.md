# Intermediate backend development · Instruction 4

[Open Intermediate](http://127.0.0.1:5173/#/node-js/intermediate) · [Lesson sequence and reading](CURRICULUM.md#intermediate--parts-service) · [Local startup](README.md)

The new level adds **27 lessons and 27 graded JavaScript exercises** across eight modules. Each has a runnable scratchpad example, a separate draft, two progressive hints, a common mistake, a post-pass explanation and two visible sample cases. Six exercises use multiple files. The combined course has 52 lessons and 232 behavioral scenarios.

| Module | Exercises | Scenarios |
| --- | ---: | ---: |
| [I01 · Evolving an API](http://127.0.0.1:5173/#/module/I01) | 3 | 18 |
| [I02 · Data integrity under load](http://127.0.0.1:5173/#/module/I02) | 5 | 22 |
| [I03 · Workshop access policies](http://127.0.0.1:5173/#/module/I03) | 3 | 13 |
| [I04 · Web request safeguards](http://127.0.0.1:5173/#/module/I04) | 4 | 22 |
| [I05 · Unreliable integrations](http://127.0.0.1:5173/#/module/I05) | 3 | 13 |
| [I06 · Caches and background jobs](http://127.0.0.1:5173/#/module/I06) | 3 | 12 |
| [I07 · Releasing a service](http://127.0.0.1:5173/#/module/I07) | 3 | 14 |
| [I08 · Capstone · Parts reservations](http://127.0.0.1:5173/#/module/I08) | 3 | 18 |
| **Intermediate total** | **27** | **132** |

## What learners build

The Beginner repair API becomes a service for several workshops. Learners evolve response contracts, protect inventory and site boundaries, handle browser requests, retry supplier calls and use telemetry to decide whether to release a change. The [capstone](http://127.0.0.1:5173/#/lesson/I08.3) combines a handler, reservation store and delivery worker. If a supplier times out, the API returns 202 with pending work. A retry after reopening the database must complete delivery without reserving inventory twice.

## Architecture

- `/api/catalog` supplies both levels. `/api/course` retains the Beginner view. Stable IDs select exercises and server-side grading scenarios. The client receives public examples, while reference programs and grading expectations stay on the server.
- The learning path uses level metadata and the existing React and Monaco components. Level links show completed counts. Module and lesson links support direct entry. Beginner retains its original revision keys and last visit. Intermediate has its own resume position and draft keys in the same browser store.
- Each local Run or Submit uses a disposable worker and a fresh QuickJS WebAssembly context per scenario. Trusted Node and Express code makes loopback requests. The service adapter supplies case-local state, optional SQLite and ordered provider fixtures. The external grader compares status, JSON, selected headers, calls, stored rows or an indexed query plan as appropriate. It accepts different implementations.
- Database checks use SQLite WebAssembly and include reopened connections. The SQL authorizer allows schema alteration in the migration exercise and index rebuilding in the query-plan exercise. The result viewer shows observed calls, headers and database evidence for sample requests. Private checks give rule-level feedback.

## Verification on Windows · Node 25.8.0


| Check | Result |
| --- | --- |
| `npm test` | 121 passed, zero failed or skipped. The Node suite passed 119 checks and the React component suite passed two broader workflow checks. |
| Exercise validation | All 27 Intermediate and 25 Beginner exercises accepted the reference and an alternative, rejected the incorrect starter, and matched trusted native verdicts per scenario. All 52 exercises also passed syntax, exception and timeout checks. |
| Intermediate samples | An additional API sweep executed all 54 lesson and sample combinations using the supplied scratchpad code. All returned valid responses with no completion credit. Demonstrations may intentionally differ from the target output. |
| Learning workflow | The Node component harness checked level links, progress, legacy saved data, separate resume targets, module links, file drafts, hints, scratchpad return and a passing multi-file submission. |
| `npm run lint` and `npm run build` | Oxlint passed with warnings denied. TypeScript passed without emitting files. Vite produced the production bundle. |
| Local preview | The app, JavaScript and CSS responded on port 5173. The catalog contained both levels. The old course endpoint returned 25 lessons. The capstone starter failed its sample as expected and the alternative passed all nine checks. |

The initial validation identified a migration probe that assumed a new column already existed and a denied SQLite operation during index construction. The probe now reads complete rows, and the query-plan exercise permits the required action. Both focused reruns and the full suite passed. React printed its existing test-renderer deprecation warning.

## Limits and recommended next milestone

- The tests ran without Computer Use, browser automation or GUI agents. The React harness substitutes an editor surface. Actual Monaco rendering, keyboard focus, mobile overflow, visual contrast in the browser and assistive technology remain unverified.
- SQLite is real within the isolated job. The exercises discuss PostgreSQL, while pool leases, external calls, browser request inputs, queue timing and release signals use deterministic fixtures. Reopening a database exercises persistence within one job. It does not simulate a whole machine failure or concurrent delivery workers.
- The local profile executes JavaScript in QuickJS with trusted Node adapters. Native comparisons use repository-owned fixtures only. The optional Docker and gVisor profile still needs a dedicated Linux trial. This milestone did not validate public hosting, external services or a fresh installation on another machine.
- Progress and drafts remain local to one browser profile and origin. Access exercises use supplied identities. There is no login or account sync.

**Recommendation** · Review the Intermediate capstone with learners and verify the live editor and mobile layout in a separately approved browser pass. Advanced backend development remains unstarted and requires explicit approval.
