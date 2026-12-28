# ByteTrail roadmap

**Current milestone — Phase 3 — Personal dashboard**
[Review findings and test results](PHASE_1_AUDIT.md) · [Setup](README.md)

Check a box only after verifying the result. Keep partial work open. The remaining Phase 1 items are tracked below.

## Existing foundation

- [x] Backend learning — 88 lessons in 26 modules across three levels
- [x] SQL learning — 120 lessons in 30 modules plus 30 module checks
- [x] Backend and SQL practice — 50 problems each, each set split into 20 easy, 20 medium and 10 hard
- [x] Interactive workspaces, local progress and JSON backup / restore

## Phase 1 — Website review and polish · In progress

- [x] Check core navigation and learning flows, including returning to a completed SQL course.
- [x] Run automated mobile, tablet and desktop layout checks.
- [x] Check backend lesson structure and consistency across levels.
- [x] Check backend practice coverage and sample grading flows.
- [x] Check SQL learning, practice and grading. Fix incorrect completion messages and Q03 grading.
- [x] Review code organization, run lint and build, and consolidate SQL completion logic.
- [x] Review bundle sizes, execution boundaries and deployment requirements.
- [x] Publish a [prioritized first review](PHASE_1_AUDIT.md).
- [ ] Finish the manual beginner walkthrough and keyboard / real phone checks.
- [ ] Complete the lesson-by-lesson editorial and grading review. Log remaining issues by lesson or problem ID.
- [ ] Confirm progress can be migrated without losing local work. Review open findings before starting accounts.

## Phase 2 — Accounts and progress sync · In progress

- [x] Implement Google, GitHub and email/password sign-in, recovery and sign-out.
- [x] Add learner profiles and separate local caches for guest and signed-in work.
- [x] Preview and merge existing local progress on first sign-in. Preserve downloadable backups.
- [x] Test sync, conflicting edits, offline changes and account switching with simulated cloud responses.
- [x] Connect Supabase and confirm email sign-in is enabled.
- [x] Create the progress table and verify owner-only access, guest restrictions and test cleanup in the live database.
- [x] Configure local confirmation and recovery redirects. Verify email signup is enabled and confirmation is required.
- [x] Enable GitHub and verify the local sign-in redirect and Supabase callback.
- [x] Configure Google OAuth in testing mode and verify the local redirect and Supabase callback. See [setup instructions](README.md#accounts-and-cloud-progress).
- [ ] Confirm real email delivery, complete Google and GitHub sign-ins and verify cross-device sync with two test accounts.

## Private preview — Before Phase 3

- [x] Add a password gate for hosted pages, static assets, accounts and exercise APIs.
- [x] Configure Render Free with manual deployments and server-only settings.
- [x] Deploy on Render Free and verify the live health check, password page and signed-out catalog restriction.
- [x] Register the hosted confirmation and recovery callbacks in Supabase.
- [ ] Check hosted sign-in and progress sync.
- [ ] Check hosted editor execution and resource limits before expanding access.

## Phase 3 — Personal dashboard

Build one view across both tracks, reusing the progress and practice tools already present.

- [x] Show progress by track and solved counts by difficulty.
- [x] Add resume links, recommended next steps and weak-topic review.
- [x] Add submission history, bookmarks and personal notes across tracks.
- [x] Show daily goals, current and longest streaks, activity heatmap and statistics.

## Phase 4 — Interview preparation

- [ ] Add a daily challenge and mixed backend / SQL timed mock interviews.
- [ ] Expand random unsolved selection and timed practice across both tracks.
- [ ] Build revision sheets and a queue for missed problems.
- [ ] Show readiness by topic with links to supporting results.

## Phase 5 — Weekly question pipeline

- [ ] Accept community submissions and editorial drafts with source and permission details.
- [ ] Detect duplicates and validate prompts, reference answers and counterexamples automatically.
- [ ] Require admin approval before publication.
- [ ] Schedule four approved problems per week — one easy, two medium and one hard. Flag shortages for review.

## Phase 6 — Additional learning tracks

- [ ] Start with System Design (low-level and high-level design) and DBMS interview preparation.
- [ ] Expand Redis and caching, Docker and DevOps into dedicated paths.
- [ ] Add computer networks, operating systems and MongoDB.
- [ ] Revisit larger machine-coding challenges after the core tracks.

## Phase 7 — Public launch

- [ ] Verify execution isolation, resource limits, production load and recovery before opening public code execution.
- [ ] Configure production hosting, custom domain, HTTPS and SEO.
- [ ] Add privacy-conscious analytics, feedback and bug reporting.
- [ ] Add an admin dashboard for content and reports.
- [ ] Configure monitoring, alerts and backups. Rehearse restore and rollback before launch.
