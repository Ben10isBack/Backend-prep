# ByteTrail · Beginner implementation checklist

The Beginner app is available in guided mode. Checked implementation items describe code and local fixture coverage. Live execution still requires Linux verification. See [the verification notes](README.md#verification-in-this-workspace). The numbered sections correspond to the [roadmap](PLAN.md#implementation-roadmap-after-approval). Lesson IDs refer to the [curriculum](CURRICULUM.md).

## Planning and approval

- [x] Read the project brief and inventory the existing workspace.
- [x] Inspect all six reference screenshots and record visual decisions.
- [x] Compare roadmaps, courses, practice formats and technical sources in [RESEARCH.md](RESEARCH.md).
- [x] Propose the three-level sequence and map Beginner exercises to checks.
- [x] Document stack, architecture, security assumptions and delivery order.
- [x] Receive explicit approval before writing code, installing dependencies or provisioning infrastructure.

## 1. Prove execution

- [x] Pin Node 26 LTS and dependencies, establish npm workspaces and document Windows and Linux requirements.
- [x] Define versioned schemas for lesson metadata, editable files, execution requests, results and error categories.
- [x] Write a threat model covering untrusted source, output, files, network, resource exhaustion and private grading data.
- [ ] Verify a dedicated Linux host can enforce the intended gVisor profile and host resource controls.
- [ ] Build a pinned runtime image containing only required runtime dependencies and the Node driver.
- [x] Restrict privileges, filesystem access, writable scratch space and connectivity to isolated loopback.
- [x] Implement authenticated private worker communication and reject arbitrary commands, paths, URLs and image choices.
- [x] Add bounded scheduling, request quotas and explicit busy responses.
- [x] Enforce time, CPU, memory, task, input, scratch and output limits outside learner code.
- [x] Implement cancellation, cleanup on all exit paths and orphan recovery.
- [x] Implement independent expected-result comparisons and bounded observation parsing.
- [x] Verify raw HTTP, Express, delayed reads and rejected dependency calls with known fixtures.
- [x] Verify SQLite persists across a controlled restart and disappears after the job.
- [x] Verify a learner test distinguishes correct and faulty service variants.
- [ ] Exercise timeout, excess output, memory pressure, prohibited access, malformed messages and simultaneous jobs in a controlled test environment.
- [x] Verify unavailable isolation disables execution and leaves no local execution fallback.
- [ ] Record effective limits, cleanup evidence and any compatibility gaps before enabling submissions.

## 2. Build one complete lesson

- [x] Define the Node track manifest and validate unique IDs, prerequisites, revisions and references.
- [x] Separate client-safe content from private grading data and inspect the built client for leakage.
- [x] Implement the course outline, direct lesson links, module counts and Resume.
- [x] Apply the terminal palette, typography, spacing, focus states and responsive pane layout.
- [x] Build the lesson reader, editable demo, independent exercise draft, two hints and outcome explanation.
- [x] Add reusable Monaco editing with syntax colors, line numbers, indentation, bracket matching and keyboard escape.
- [x] Add undoable formatting, useful parse errors, reset confirmation and shortcut labels.
- [x] Connect Run to sample selection and the request, response and log inspector.
- [x] Connect Submit to the full suite and show per-case feedback with private details removed.
- [x] Handle cancellation, stale responses, worker errors, transport failures and retries without losing work.
- [x] Save draft and completion revisions locally and handle missing, corrupt, full or disabled storage.
- [x] Build 01.1 with a working checkpoint, reference submission and plausible incorrect submissions.
- [ ] Verify edit → fail → hint → pass → reload → resume at desktop and phone widths.

## 3. Complete the HTTP path

- [x] Add named file tabs, read-only setup context and independent drafts for each exercise.
- [x] Add 01.2–01.3 with method, route and encoded query cases.
- [x] Add 02.1–02.3 with import diagnostics, delayed I/O and dependency failures.
- [x] Add 03.1–03.3 with collection, ID, ordering, filter and limit checks.
- [x] Add 04.1–04.3 with create, update and delete sequences including invalid edits and retries.
- [ ] Check all first 12 lessons from a clean start and through sequential navigation.
- [ ] Verify demo changes, reset and navigation never overwrite another lesson's draft.

## 4. Complete the data path and capstone

- [x] Add 05.1–05.2 with input limits, error mapping, safe logs and request correlation.
- [x] Add 05.3 with a learner-written regression test against both service variants.
- [x] Add 06.1–06.2 with seeded relational data, parameter binding, joins and enforced constraints.
- [x] Add 06.3 with repository writes, a restart within the job and reuse of the HTTP checks.
- [x] Add 07.1–07.3 with configuration, readiness, a simulated release diff and smoke tests.
- [x] Add 08.1 with resolution validation, missing tickets and conflicts.
- [x] Add 08.2 with durable conditional updates and repeated-close checks.
- [x] Add 08.3 with a learner regression test and the full create-to-retry sequence.
- [x] Verify completion requires every current lesson to pass and remains correct across refreshes and revisions.

## 5. Validate Beginner

- [x] For each of 24 lessons, review the objective, explanation, demonstration, starter, hints, tests and after-pass explanation.
- [x] Run reference solutions, equivalent valid alternatives and targeted incorrect answers against every suite.
- [ ] Check deterministic outcomes across repeated runs, parallel jobs and fresh starts.
- [ ] Test keyboard-only navigation, result announcements, contrast, zoom, reduced motion and mobile keyboard behavior.
- [x] Compare desktop and narrow screenshots against the visual decisions in the plan.
- [ ] Verify storage recovery, blocked requests, timeouts, restarts and safe rendering of untrusted output end to end.
- [ ] Measure warm and cold Run and Submit latency under a recorded load and adjust budgets with evidence.
- [ ] Observe beginners attempting the first edit and the capstone, then address recurring misunderstandings.
- [x] Document setup, lesson authoring, runtime updates, isolation checks and worker recovery.
- [x] Audit the delivered surface against every scope exclusion and report remaining issues.
- [ ] Stop after Beginner validation and obtain separate approval for any later phase.
