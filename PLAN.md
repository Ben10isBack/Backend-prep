# ByteTrail · Backend learning plan

**Current milestone · Advanced JavaScript and Node.js.** Explicit approval moved the course directly into Advanced. [Beginner](BEGINNER_REPORT.md), [Intermediate](INTERMEDIATE_REPORT.md) and [Advanced](ADVANCED_REPORT.md) contain 73 exercises in 23 modules. See the [checklist](CHECKLIST.md) for verification and limitations.

[Research and trade-offs](RESEARCH.md) · [Curriculum and outcomes](CURRICULUM.md) · [Implementation checklist](CHECKLIST.md)

## Product decision

Open directly into a learning path for developers who already know JavaScript. Beginner starts with an HTTP endpoint. Across eight modules and 25 lessons, learners develop a repair-ticket API, learn to interpret failing requests and finish with a persistent, tested state change. Every lesson includes a short explanation, editable demo, exercise, automated checks, progressive hints and a reason for the expected behavior.

Learners can switch levels in the course outline and open any lesson workspace. Completion and drafts live on the same device and browser profile. There is no independent practice bank, weekly generator, authentication, OAuth, account dashboard, activity heatmap, rating system, additional language or content beyond Advanced. A separate decision is required before any later phase.

## Visual direction

All six PNGs in `theme/` were inspected. Their shared language is a compact terminal with a slim dark title bar, generous black space, monospaced text, square edges, fine separators, amber prompts and occasional bright green highlights. The following are proposed adaptations.

| Screenshot suffix | Visual observation | Learning use |
| --- | --- | --- |
| 175644 | Left-aligned command, small green label, oversized pixel figure | Course name and current module number, with one clear Resume action |
| 175652 | Short labels, aligned counts and segmented bars | Completed lessons per module with a readable fraction |
| 175658 | Thin outlined tags, amber active outline and dashed dividers | Request method, lesson sections and selected output tab |
| 175704 | Small repeated blocks and restrained green shades | Ordered lesson markers with text states and a visible focus indicator |
| 175713 | Strong amber emphasis and open space around a key result | One concise completion message and the next lesson |
| 175720 | Fine green borders and aligned subregions | Lesson, editor and results grouped in a consistent frame |

Use near-black surfaces, off-white text, legible muted gray, amber actions, green passes and red errors. Start with 24–32 px outer spacing on desktop and 16 px on narrow screens. Use pixel type sparingly for large figures. Keep scanlines subtle and confined to decorative surfaces. Exclude reference-specific logos, photos, music, trophies, contest data and social features.

**Desktop** — A back link and course position sit in the title bar. Instructions, examples and hints occupy the left pane. The editor sits above request and test output on the right. Keep Run and Submit visible while reading code. The result links to the relevant check or source location when available.

**Narrow screens** — Switch between Lesson, Code and Results without losing the draft or scroll position. Keep actions reachable with the software keyboard open. Show state in text and icons, announce results, support keyboard navigation and focus escape from the editor, and respect reduced motion. Check contrast, zoom, focus order and overflow.

**Code editor** — Use LeetCode as a reference only for editing and output. Start with JetBrains Mono at 15–16 px, a system monospace fallback, an even charcoal background, clear line numbers, high-contrast token colors, bracket matching, two-space auto-indentation and undoable formatting. Avoid scanlines over code. Offer reset with confirmation, an explicit Format command, keyboard shortcuts and a visible route back to the lesson. A formatting error must preserve the draft.

## Architecture

| Boundary | Current choice | Responsibility |
| --- | --- | --- |
| Web app | React, TypeScript and Vite | Reusable outline, lesson reader, hints, editor, request inspector, test results and navigation. TypeScript is internal tooling. Learners edit JavaScript. |
| Editor | Monaco and lazy-loaded Prettier standalone | Load only JavaScript support. Run formatting separately from execution with a fixed parser and plugins. Maintain an editor interface independent of the course. |
| Content | Typed lesson catalog, teaching notes and starters | Keep explanations, demos, public cases and prerequisites editable without changing UI logic. Render trusted content with raw HTML disabled. |
| API | Node.js 26 LTS, Express 5 and TypeScript | Serve a public course projection, validate requests, select approved lesson revisions, enforce quotas and map results into a small shared contract. |
| Execution | QuickJS and SQLite WebAssembly in a disposable worker | Run submitted JavaScript, use trusted Node and Express request drivers, and limit access to supplied capabilities. The native Linux worker remains optional and unverified. |
| Progress | Versioned browser local storage behind a small adapter | Save drafts, last lesson and passed revisions. Warn if storage is unavailable. No platform database required for this milestone. |
| Verification | Node test runner, native fixtures and React component tests | Check every lesson and every grade. Browser checks and the Linux sandbox trial remain separate. |

Use one repository with npm workspaces and a lockfile. The folders have distinct owners.

- `apps/web/` owns learner views, editor bindings and local progress.
- `apps/api/` owns public endpoints, validation, rate limits and worker requests.
- `services/runner/` owns the supervisor, sandbox profile, Node adapter and request driver.
- `packages/contracts/` owns shared request, result and course schemas with runtime validation.
- `content/node-js/` owns ordered modules, lesson text, starter snapshots, editable files, hints and scratchpad examples. Paired starter and solution fragments are projected into separate public and private values.
- `grading/node-js/` holds server-only fixtures, expected behavior and alternative submissions for quality checks. Exclude these from the client build and sandbox image.
- `tests/` holds cross-boundary workflow and isolation checks. Keep unit tests beside the relevant package.

### Content, execution and progress

1. **Load.** A track specifies a stable ID, runtime profile, editor language and ordered module IDs. A lesson declares its ID, revision, prerequisites, objective, demo, editable file list, starter, cases, hints and explanation. Verify unique IDs, links, fixture references and prerequisite order at build time. Select a runtime adapter by the approved track profile. Use the same JavaScript track for both execution profiles.
2. **Edit.** Separate temporary demo edits from exercise drafts. Support named JavaScript files for modular lessons. Display supplied setup files read-only. Save edits by track, lesson and revision. If a starter changes, offer the old draft for recovery and mark revised work for review.
3. **Run.** Send the lesson ID, revision, allowed source files, mode and sample selection. The API reconstructs the trusted starter and checks filenames, sizes and case IDs. The worker dispatches preset requests to a server on sandbox loopback. Display status, selected headers, body, logs, time and diagnostics as escaped text. No arbitrary destination URLs or commands.
4. **Submit.** Use a fresh job with server-selected cases. Reset fixtures between independent cases and preserve them within sequences. A restart test reopens the same temporary SQLite file inside one job. The external grader compares observed behavior with expectations and owns the verdict. For learner-authored tests, verify both a known-good and a deliberately faulty service. Keep variant implementations outside the learner sandbox where practical, passing only bounded request and response data across the boundary.
5. **Respond.** Distinguish incorrect results, syntax errors, exceptions, timeouts, limit breaches, stale revisions, busy workers and platform failures. Provide an actionable next step. Never trust a printed pass message. Do not expose hidden expected values, internal paths or stack traces from infrastructure. Match each response to the submitted source snapshot. Ignore stale results after edits or navigation.
6. **Resume.** Only a successful full submission for the current revision records completion. Run, reset, hints and failed attempts never revoke an existing pass. Derive counts from completed lesson IDs, remember the last lesson and support previous, next and direct links. Explain that clearing site data removes progress. No account sync or tamper-proof credentials are implied.

### Execution safeguards and feasibility

The local app runs JavaScript with [QuickJS WebAssembly](https://github.com/justjake/quickjs-emscripten) in a fresh worker per Run or Submit. Each scenario has a fresh context, a 12 MiB guest heap limit and a 600 ms interrupt deadline. The outer worker deadline is four seconds. The API checks actual observations. SQL uses a separate SQLite WebAssembly engine with [SQLite limits](https://sqlite.org/c3ref/limit.html), a statement budget, restricted actions and a disposable database. The file reader, external dependencies and test helpers are simulated. The local profile uses the same host process and has no independent security certification.

The controls below apply to the optional native Linux runner. Validate on a dedicated host before enabling it. Configured native execution fails closed when the worker is unavailable.

- Treat every edit, test, log and sandbox message as untrusted. Use a dedicated worker host, private authenticated API-to-worker transport, fixed runtime images, an unprivileged user, read-only root, no host mounts, credentials, runtime socket, added privileges or outbound network. Keep only isolated loopback for HTTP exercises. No runtime package installation.
- Bound the job queue, concurrency and anonymous request rate. Start trials with 16 KiB of editable source per job, one CPU core, 256 MiB memory, 64 tasks, 16 MiB scratch space, 32 KiB combined output and wall-clock ceilings of 5 seconds for Run and 10 seconds for Submit. These are proposed budgets. Measure the full sandbox including startup and test overhead before settling them.
- Have an external supervisor enforce deadlines, validate bounded messages, terminate the whole job on cancellation or overrun, and remove scratch state on every exit. Recover orphaned jobs after worker failure. Retain only minimal timing and failure metadata by default.
- Keep expected outputs and grading logic outside the sandbox. Pass the current input only through a narrow channel. Treat runner responses as untrusted observations. Check them against independent fixtures and reject malformed frames. Verify that arbitrary console output cannot become a verdict. Educational checks cannot certify authorship or prevent all hardcoded answers.
- Validate runtime isolation and resource enforcement before allowing user code. Fail closed when the profile or limits cannot be verified. Keep native execution out of the browser, API process, Node VM and unrestricted local child processes. See the [technical sources](RESEARCH.md#technical-cross-checks).

## Advanced milestone

1. Extend the workshop service into regional dispatch using the six topics in the [approved curriculum](CURRICULUM.md#advanced--regional-dispatch). Pair each topic with three exercises and add a three-stage capstone.
2. Use explicit load, timing, topology and failure fixtures. Run learner JavaScript in the existing sandbox. Exercise storage guarantees with actual SQLite reads and writes, including reopened connections.
3. Use shared service lesson assembly and keep the public catalog separate from server-only controls. Keep the existing editor, navigation, level progress, draft keys and original Beginner endpoint.
4. Test alternate implementations and incorrect drafts, including near-correct ones. Exercise browser-free component workflows, verify the production build and record the local preview checks. Leave other product features outside this milestone.

## Intermediate milestone

1. Extend the repair API to several workshops. Teach compatible contracts, data integrity, authorization with supplied actors, browser request policies, external dependencies, background jobs and release decisions.
2. Finish with a three-part parts reservation project that combines permission checks, validation, transactions, retry handling and an outbox. Keep each lesson independently accessible.
3. Serve a catalog of levels, retain the original Beginner endpoint and revision keys, and store the last active level and separate resume positions. Keep Monaco and the existing workspace controls.
4. Execute learner services using the existing isolated worker. Check HTTP responses, simulated dependency calls, persistent rows and query plans. Compare two correct implementations and an incorrect one per lesson with trusted Node fixtures.
5. Verify with Node tests, lint, type checking and a production build. Instruction 4 excludes browser and GUI testing. Document unverified behavior in the [milestone report](INTERMEDIATE_REPORT.md).
6. The Intermediate checkpoint ended when the user approved starting Advanced directly.

## Beginner review and release sequence

1. **Restore coverage.** Keep stable lesson IDs, recover earlier drafts and preserve local passes for unchanged revisions. Add a JSON request exercise before writes. Keep all eight modules freely accessible.
2. **Prove execution.** Compare the result of every starter, reference and separate solution against trusted Node fixtures. Test syntax errors, exceptions, timeouts, missing capabilities, cancellation and resource limits. Run local examples without awarding credit.
3. **Check the learning loop.** Verify navigation, repeated hints, independent drafts, multi-file editing, formatting, reset and scratchpad state in React. Document the limits of testing without a browser.
4. **Validate local concurrency.** Check paired HTTP and SQLite attempts, the busy response, cancellation, slot recovery, request limits and independent output. Rebuild with a fresh dependency installation.
5. **Check release readiness locally.** Build with the version in `.nvmrc`. Exercise every lesson under paired traffic. Check editor focus handoff and declared text contrast, then test the optional native configuration against synthetic host metadata. Record local evidence separately from live-device and host validation.
6. **Stop for review.** Keep [facilitated learner sessions](BEGINNER_PILOT.md), real device checks, independent security assessment and a dedicated Linux worker trial distinct from automated checks. Wait for approval before changing curriculum scope.

**Performance target** — Show an immediate running state. Aim for 95% of warm, single-request sample runs to return within two seconds under a documented pilot load. Measure cold starts and full submissions separately during validation.
