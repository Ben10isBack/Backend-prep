# ByteTrail Practice • Tasks 20–28

[Open the catalog](http://127.0.0.1:5173/#/practice) with the local server running. The initial release has 20 Easy, 20 Medium and 10 Hard JavaScript problems. All 50 accept submissions. Their 512 scenarios include 150 visible examples and 362 hidden checks.

## Review route

1. Try [#008](http://127.0.0.1:5173/#/practice/008) to debug routing across two files. Select a sample, run it, edit the router and submit.
2. Try [#007](http://127.0.0.1:5173/#/practice/007) for asynchronous work and [#025](http://127.0.0.1:5173/#/practice/025) to write assertions against correct and faulty services.
3. Try [#034](http://127.0.0.1:5173/#/practice/034) for retries and transaction ordering. Start Interview mode to use a separate timed draft.
4. Open a problem’s Learn link. Expand Practice these skills on the module page to see matching exercises.

## Milestones

- **20** • Five pilot suites cover API behavior, debugging, optimization, writing tests and transaction logic.
- **21–23** • All remaining Easy, Medium and Hard suites have editable starter files, requirements, examples, private cases and reference implementations.
- **24** • Hints and optional solution explanations accompany every problem. The browser requests the solution on reveal. This is a self-study feature, not a secure exam.
- **25** • Bookmarks, notes, drafts, progress and the last five submitted snapshots per revision are browser-local. Clearing site data removes them. A storage warning means changes may survive only in memory.
- **26** • 20 Learn modules have directly matched questions. Problems link back and recommend related work.
- **27** • Interview mode uses a separate tab-local draft and wall clock. It hides study aids and reports completed runs, submissions and the best score. Expiry never auto-submits. Closing the summary discards unsubmitted timed edits.
- **28** • Checked starter failures and reference passes for every suite. Verified navigation, filters, file edits, draft restoration, revealed solutions, study records, timed sessions and responsive layouts with Chrome.

## Engineering notes

The local API uses QuickJS in disposable workers. Most exercises model services with deterministic inputs, event sequences and simulated dependencies. Restarts, traffic, transactions and leases in these models do not launch distributed infrastructure. Passing finite tests does not prove production correctness or asymptotic complexity. The service runner also has independent checks for SQLite state, headers and provider calls.

Catalog entries live in content/practice. Suites and study material live in grading/practice. Preserve IDs and bump revisions when changing the file contract. For a new suite, register the definition in grading/practice/index.ts, provide independent examples and boundary checks and verify both controls. Future publishing automation, separate SQL and larger projects remain deferred.

Run from the project root with dependencies installed.

```powershell
npm.cmd run lint
npm.cmd run build
node --test --test-isolation=none tests/practice*.test.ts tests/progress.test.ts tests/validation.test.ts
node tests/practice-browser.mjs
npm.cmd start
```
