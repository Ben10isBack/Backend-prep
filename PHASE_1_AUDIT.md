# Phase 1 review · ByteTrail

[Back to the roadmap](ROADMAP.md) · First local review against 83130d4 and the fixes below

**Decision — keep Phase 1 open.** The core workflows passed automated checks. The next priority is to verify the learning experience and document progress migration before adding accounts.

## Fixed and retested

| Issue | Learner impact | Verification |
| --- | --- | --- |
| SQL practice Q03 accepted any four-letter name | A query could pass without filtering for names starting with A. | Added a four-letter name starting with K to grading data. Both length-only and prefix-only queries fail. The reference solution passes. |
| SQL reading checks could show completion too soon | A saved pass could disagree with the course outline after an incorrect or unanswered review. | The outline and reading view now use the same completion rule. Browser tests cover both missing review answers and an incorrect main answer. |
| Finishing SQL offered the first lesson again | Learners who finished every check saw a misleading Resume link. | With all 150 activities complete, the primary action opens SQL practice. |

## Local evidence

- **298 targeted tests passed**, zero failures or skips. Coverage includes backend practice controls, learning structure, review, progress, database, SQL lessons and practice, and API validation. This was a targeted run, not the entire repository suite.
- **Backend** — 143 learning pages and 50 practice workspaces at 320, 390, 768 and 1366 pixels. No layout issues reported. Learning and practice browser flow tests passed. The practice layout sweep used a separate local review script.
- **SQL** — 150 learning activities at seven widths from 320 to 1366 pixels and 50 practice workspaces at five widths. Browser checks passed for filters, submissions, progress separation, backup restore and course completion. Completion edge cases used synthetic progress in a disposable browser profile.
- **Build** — lint, TypeScript and production build passed. The editor JavaScript chunk measured about 719 kB gzip in the test build. Measure actual first editor load on a slower device before deciding whether to split more code.
- **Runtime** — local paired requests returned separate learner results. The automated checks exercised busy responses and cancellation. This measures local behavior only.
- **Local timing** — 50 pairs over 124 seconds on Node 25.8.0. Median / 95th percentile times were 618 / 787 ms for 25 runs, 749 / 957 ms for 75 submissions and 5 / 9 ms for 50 course reads. All 25 intentionally incomplete starter submissions failed as expected.

## Remaining work in priority order

1. **Before accounts — protect existing progress.** Inventory the backend, SQL and practice storage keys and backup formats. Test a partially solved course, guided pass, unsaved draft and conflicting edits. Require an export and restore round trip with no lost records. Keep guest mode usable.
2. **Before leaving Phase 1 — usability and accuracy.** Complete one beginner journey per track with keyboard alone and on a physical phone. Check editor focus, hints, error recovery and returning after reload. Review each lesson for unexplained prerequisites and each problem for valid alternatives and plausible incorrect answers. Record IDs and retest fixes. Automated layout checks cannot establish teaching quality.
3. **Before public code execution — deployment gate.** The default API listens locally and uses disposable QuickJS workers. The optional [native runner](services/runner/README.md) remains unverified. Keep it disabled pending isolated host validation. Test production resource limits, recovery and concurrent use in a separate environment before public rollout.
4. **Before scored interviews — assessment integrity.** The public project includes grading data and solutions. Keep current results for self-study. If verified scores are needed later, use fresh unpublished cases and server-side assessment.
5. **Before launch — performance.** Measure first visit, first editor interaction and submission time on a throttled mobile connection. Compare against local timings and set deployment targets.

## Repeatable checks

Run from the project root with dependencies and Chrome installed. The browser checks use the built site. Run the browser suites individually.

```sh
npm run lint
npm run build
node --test --test-isolation=none tests/sql.test.ts tests/sheet.test.ts tests/review.test.ts tests/learning.test.ts tests/practice*.test.ts tests/progress.test.ts tests/database.test.ts tests/validation.test.ts
node tests/audit.mjs
node tests/browser.mjs
node tests/practice-browser.mjs
node tests/sql-browser.mjs
node tests/sheet-browser.mjs
node tests/load.mjs
```
