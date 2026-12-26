# ByteTrail · Backend development and SQL

[Seven-phase roadmap](ROADMAP.md) · [Phase 1 findings](PHASE_1_AUDIT.md)

Study 88 backend lessons and 120 SQL lessons with 30 SQL module checks. Each practice track has 50 problems.

[Backend practice](http://127.0.0.1:5173/#/practice) · [Learn SQL](http://127.0.0.1:5173/#/sql) · [SQL practice](http://127.0.0.1:5173/#/sql/practice)

[Open the learning path](http://127.0.0.1:5173) · [Beginner results](BEGINNER_REPORT.md) · [Intermediate results](INTERMEDIATE_REPORT.md) · [Advanced results](ADVANCED_REPORT.md) · [Milestone checklist](CHECKLIST.md) · [Local validation](VALIDATION.md)

Build a workshop ticket API in 25 lessons across eight modules. Start with HTTP, add Express routes and validation, then test a persistent repair workflow across a restart. Continue with [Intermediate](http://127.0.0.1:5173/#/node-js/intermediate) for 36 more lessons across ten modules, including [Relational queries and reporting](http://127.0.0.1:5173/#/module/I01D) and [Authentication and sessions](http://127.0.0.1:5173/#/module/I02A), culminating in a parts reservation service. [Advanced](http://127.0.0.1:5173/#/node-js/advanced) adds 27 exercises across eight modules, starts with [System design foundations](http://127.0.0.1:5173/#/module/A00) and ends with a regional dispatch service.

## Accounts and cloud progress

Guest mode needs no credentials. To enable accounts locally, use a dedicated [Supabase project](https://supabase.com/dashboard).

1. Run [supabase/progress.sql](supabase/progress.sql) in the project's SQL Editor. It creates the progress table and restricts rows to their owner. Test with two separate users before sharing the site.
2. Keep configuration outside the repository. Use the format in [.env.example](.env.example) in `~/.bytetrail/accounts.env` under your private user profile, or set server environment variables. Use the project URL without a trailing slash and the **publishable** key from Connect. The server adds the key to requests to Supabase. The browser receives an enabled flag and uses the same-origin account routes. Sign-in redirects and session tokens can identify the project. Never commit real settings or put secrets in frontend code.
3. In Authentication → URL Configuration set the local site URL to `http://127.0.0.1:5173`. Allow both [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) below. Use the same browser and origin for sign-up and recovery.

   - `http://127.0.0.1:5173/?account=welcome`
   - `http://127.0.0.1:5173/?account=reset`

4. Enable email and password with email confirmation. For [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) and [GitHub](https://supabase.com/docs/guides/auth/social-login/auth-github), register the callback shown by Supabase in each provider console. Enter each client ID and secret directly in the corresponding Supabase provider settings. Set up email delivery before public use.
5. Restart ByteTrail, then check sign-up, confirmation, recovery and both social providers. Verify sync with two separate browser profiles and confirm another account cannot read the first account's progress.

**Progress behavior** — Guest records stay separate. In Account → Review guest progress, preview the merge and choose which side wins on matching records. Backend lesson completions are combined. Settings → Progress backup exports the active workspace. Save copies before resolving conflicting drafts. Sign-out keeps a device cache per account. On shared computers use a private browser session and close it when finished.

The app syncs after local saves and checks for newer copies on focus, on reconnect and once per minute while visible. Open Account to review conflicts. Pending changes can survive a temporary network outage in an open session. The site still requires the ByteTrail server to load.

Run `node --test tests/accounts.test.ts` and, after building, `node tests/accounts-browser.mjs` with Chrome installed. The browser test uses simulated provider and database responses.

## Hosted preview

Use [Render Blueprints](https://dashboard.render.com/blueprints) with the repository's [render.yaml](render.yaml) on master. The blueprint selects a free web service and disables automatic deployments. Enter the two Supabase settings and a unique random `PREVIEW_PASSWORD` of at least 24 characters as private runtime values. Never use a learner password or an API key as the preview password. Render supplies the HTTPS origin automatically through `RENDER_EXTERNAL_URL`. Avoid setting `PUBLIC_ORIGIN` unless overriding it with a custom domain.

The hostname is publicly reachable. A password gate protects the frontend, accounts, static assets and execution endpoints. Only `/healthz` is available without a preview session. The preview cookie expires after eight hours or when the service restarts. An idle free instance can restart, requiring another unlock. Use a private browser window on shared devices and sign out before closing it.

Use a Node web service that runs the API and frontend together. Build with `npm ci && npm run build` using the Node version in `.nvmrc`. Start with `npm start`. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` privately in the host's runtime environment. Leave Google and GitHub client secrets in Supabase.

On other hosts, set `PUBLIC_ORIGIN` to the exact HTTPS site origin without a trailing slash. Hosted mode switches the listener from loopback to all interfaces and requires the hosting proxy to preserve the Host header and terminate HTTPS. Use the host-provided `PORT`. Without a hosted origin the app stays local. Hosted mode never reads the developer's local credentials file.

In Supabase, set the site URL and add the hosted origin followed by `/?account=welcome` and `/?account=reset` to the redirect list. Keep the Supabase callback registered with Google and GitHub. Start with a private preview pending the runner review and load checks in the roadmap.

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
- `content/practice` contains the problem catalog. `grading/practice` contains the scenarios and reference solutions.
