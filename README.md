# ByteTrail · JavaScript and Node.js backend development

[Open the learning path](http://127.0.0.1:5173) · [Beginner results](BEGINNER_REPORT.md) · [Intermediate results](INTERMEDIATE_REPORT.md) · [Advanced results](ADVANCED_REPORT.md) · [Milestone checklist](CHECKLIST.md) · [Local validation](VALIDATION.md)

Build a workshop ticket API in 25 lessons across eight modules. Start with HTTP, add Express routes and validation, then test a persistent repair workflow across a restart. Continue with [Intermediate](http://127.0.0.1:5173/#/node-js/intermediate) for 36 more lessons across ten modules, including [Relational queries and reporting](http://127.0.0.1:5173/#/module/I01D) and [Authentication and sessions](http://127.0.0.1:5173/#/module/I02A), culminating in a parts reservation service. [Advanced](http://127.0.0.1:5173/#/node-js/advanced) adds 27 exercises across eight modules, starts with [System design foundations](http://127.0.0.1:5173/#/module/A00) and ends with a regional dispatch service.

## Startup

The repository targets the Node version in `.nvmrc`. The pinned Node 26.15.0 runtime and the locally installed Node 25.8.0 runtime have both been used for Windows validation. On a clean machine with npm registry access, run these commands in the repository root.

```sh
npm ci
npm run build
npm start
```

The default setup needs one service. The API accepts loopback hostnames and checks browser requests against the origin serving the app. Express listens at `http://127.0.0.1:5173` and serves the compiled frontend, course API and execution API. Leave `BYTETRAIL_TOKEN` unset for local development. Use `PORT` to change the port. The browser saves progress separately for each origin and port.

- `npm run dev` watches the client and rebuilds it. Refresh after rebuilding. Restart the server after content, API or runner edits.
- `npm run lint` checks source and tests with Oxlint and fails on warnings.
- `npm run build` type-checks TypeScript and bundles the frontend with Vite.
- `npm test` runs the API, sandbox, native fixture, progress and browser-free React tests. The negative tests intentionally run bounded loops. Allow a few minutes.
- `npm run test:load` runs an optional two-minute test against a new loopback server. It checks two simultaneous attempts per lesson and times course reads during execution. Leave `BYTETRAIL_TOKEN` unset.
- `npm run test:ui` is a separate Playwright smoke test requiring Chrome and permission to launch it. It covers desktop and mobile lesson controls, checks, downloads and labs.
- `node tests/audit.mjs` checks all level, module, module-check and lesson routes at 320, 390, 768 and 1366 pixels in Chrome.

If an older tab still shows Check draft or an offline banner, restart the project server after building and refresh that tab. For a configured native worker that is down, fix the worker connection or remove the optional token and restart the local API. The API refuses a configured but unavailable worker.

## Interactive labs

Try the [event loop simulator](http://127.0.0.1:5173/#/module/02), [middleware debugger](http://127.0.0.1:5173/#/module/05), [joined tables](http://127.0.0.1:5173/#/module/06) and [cache simulator](http://127.0.0.1:5173/#/module/I06) below the lesson lists. Each lab is also available in the corresponding lesson. These local models reset when you leave and do not affect submissions or drafts.

## Learning workflow

Use **Find a lesson** on the course page to search the three levels by title, ID or concept. Links to module checks end in `/check` and open the questions directly. Partial answers persist per lesson revision in this browser. Retrying a check resets the current answers while leaving revision reminders in place until answered correctly. Checks never grant exercise credit.

Choose Beginner, Intermediate or Advanced on the learning path. Direct links work at every level. Each level remembers its own last visit. Open any module and lesson. Inspect the starter, run a sample and compare the input with the observed output. **Run in scratchpad** uses a temporary editable experiment. Some experiments illustrate a failure. Switch to **Exercise** to work on the saved draft. **Run** executes one sample. **Submit** runs every case. Only a successful full exercise submission grants completion.

Monaco supports file tabs, two-space indentation, syntax highlighting, reset with confirmation, Prettier and Ctrl/Cmd + Enter to run. Press Escape to move focus to the sample selector. Drafts are saved by lesson and revision. Scratchpad edits last only while the lesson is open. The homepage resumes the last unfinished visit or selects the next unfinished lesson. Clearing site data removes local progress. A storage warning indicates that changes may only survive in memory. From scratchpad results, choose **Return to exercise** to resume your saved draft. On narrow screens the Results pane also offers **Cancel run** while a request is pending.

Intermediate and Advanced lessons pass JSON to `handler(input, { db, state, call })`. The handler returns `{ status, body, headers? }`. The fixture supplies SQLite for database lessons, state for one case and ordered simulated provider replies for `await call(payload)`. A timeout reply rejects. A new case starts fresh. For the Intermediate capstone, reuse your functions from I08.1 and I08.2. For the Advanced capstone, reuse the ledger and relay from A07.1 and A07.2. You can also implement each from scratch. Earlier drafts stay independent.

## Capstone projects

Complete all three stages of [Repair Desk](http://127.0.0.1:5173/#/module/08), [Parts Reservations](http://127.0.0.1:5173/#/module/I08) or [Regional Dispatch](http://127.0.0.1:5173/#/module/A07) in the same browser. Open the capstone workspace and select **Download project (.tar)**. Older passes may need a fresh successful submission to capture the code.

Extract into a separate empty folder. Review the source before running it because Node executes it directly outside the course sandbox. With Node 24+ and npm, run `npm test`, then `npm start`. From another terminal in the same folder run `npm run demo`. The server listens at http://127.0.0.1:3000 and initializes its SQLite file on startup. No package installation or ByteTrail server is needed. Provider delivery is simulated locally. The exported README describes the routes, active lesson files and retry examples.

**Download sandbox replay (.tar)** retains the original course workflow. Only that archive requires the ByteTrail grading API. Neither export includes private grading cases or solutions from the server.

## Execution profiles

**Default JS sandbox.** A disposable Node worker runs each attempt. Submitted modules execute in [QuickJS WebAssembly](https://github.com/justjake/quickjs-emscripten). The host runs the trusted Node HTTP and Express driver on job-specific loopback ports. A restricted adapter exchanges request snapshots and response operations through JSON. The test client can request only workshop paths. Learner code has no general host filesystem, networking, process or package access. Relative lesson imports and selected built-ins are supplied explicitly.

SQL executes in SQLite WebAssembly using a disposable virtual filesystem. Reopen tests close the connection and open the same database inside the job. File reads, dependency outages, environment settings and the test API use controlled fixtures or compatible shims. A restart recreates the relevant fixture or connection. Some valid Node programs require APIs outside this teaching profile.

The API accepts uncompressed JSON up to 104 KiB including escaped characters. It limits decoded source to 16 KiB, output to 32 KiB, concurrency to two attempts and request rate to 60 per minute per client. Each QuickJS context has a 12 MiB heap budget and 384 KiB stack limit. The interrupt deadline is 600 ms per case within a 2.7 second execution budget. The parent terminates a worker after four seconds, including startup. SQLite limits statement length, rows, memory, actions and instruction count. Worker threads share the host process. Treat this as a local learning tool pending independent review for public deployment.

**Optional native Node.** See [Linux worker setup](services/runner/README.md) for Docker, gVisor, staging checks and startup commands. That profile is unverified here. Automated parity tests run only fixed repository-owned programs in native Node. They never pass learner submissions to an unrestricted Node process.

## Project map

- `apps/web` contains the React interface, Monaco integration and progress adapter. `apps/api` validates attempts and serves the public course projection.
- `content/node-js/` contains all three levels. `grading/node-js/` contains the public projection, private scenarios and alternate solutions. `/api/catalog` lists all three levels. `/api/course` retains the Beginner view.
- `services/runner/sandbox` owns local execution. `services/runner/driver.mjs` supplies the HTTP and database fixtures. `packages/contracts` defines shared types and input checks.
- `archive/pre-module-scope` preserves earlier prototype materials. The active app serves only the built client and API.
