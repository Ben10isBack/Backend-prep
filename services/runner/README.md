# Optional native Node worker operations

The default [local execution profile](../../README.md#execution-profiles) runs JavaScript in QuickJS WebAssembly in a disposable worker. It works without Docker, a token or a second service. The limits and commands below apply to the separate native Linux profile.

**Status — unverified.** This is a proposed execution boundary for the Beginner course. Keep this service private and the native profile disabled until it passes host-specific validation. The current Windows workspace has no configured Docker and gVisor worker.

## Boundaries and risks

- Treat source, uploaded filenames, test code, logs, stdout, errors and responses as untrusted. The API validates file names, total source size, lesson revision and mode. The worker reconstructs the allowed job from the same release and checks the input before starting Docker. No request chooses a command, runtime, image, host mount or external URL.
- Isolate the Docker supervisor on a dedicated Linux machine. Access to Docker gives the supervisor substantial host privileges. Keep the public API off that host, restrict access to the local daemon and never mount its socket inside a job.
- Each job uses a fresh gVisor container, an unprivileged user, no capabilities, no external network, an immutable root and temporary storage. The driver uses loopback. The worker token and grade expectations stay outside the job. The image contains the Node runtime, entry point, production dependencies, regression helper and HTTP driver. It must contain no credentials or private course files.
- Proposed ceilings are 16 KiB of source, 32 KiB of combined output, 16 MiB of temporary storage, 256 MiB of memory, one CPU, 64 tasks and 128 open file descriptors. The supervisor allows two jobs at a time and rejects excess requests. Run has five seconds and Submit has ten seconds including container startup. The local API permits 60 attempts per minute per client address. Measure effective enforcement on the actual host.
- The grader compares observations against expectations outside the sandbox. A printed pass flag alone cannot grant completion. Learner code and the observation driver share a sandbox and some cases share a process. A determined learner may fabricate observations, inspect the current case or interfere with subsequent observations. Browser progress is also editable. Treat this as formative feedback only. Independent observation and tamper-resistant grading require additional work before any high-integrity use.
- Logs and response bodies may include learner text. Render them as plain text. Do not persist job contents in infrastructure logs. Use timing, resource usage and coarse error categories for diagnosis.

## Configuration checks

`node --test --test-isolation=none tests/profile.test.ts` checks the supervisor policy against synthetic Docker metadata and generated arguments. The supervisor checks for Linux, cgroup v2, required controllers, quota support, a registered runsc runtime and an exact match between configured and inspected image IDs. The readiness endpoint returns 503 when verification fails. Passing the policy checks cannot establish actual host isolation.

## Trial on a dedicated Linux worker

1. Install a patched Node 26 environment, Docker and gVisor. Register the isolated runtime as `runsc`. Verify the actual runtime path and flags, cgroup v2 controllers for CPU, memory and PIDs, swap accounting and the absence of host networking. Review the [security sources](../../RESEARCH.md#technical-cross-checks).
2. Install locked project packages. From the repository root build with `docker build -f services/runner/Dockerfile -t bytetrail-node .`. Review the base image provenance and update its version together with `.nvmrc` as security patches become available. Inspect the built image and set `BYTETRAIL_IMAGE` to its full local immutable image ID including the sha256 prefix.
3. Stop any other ByteTrail supervisor on this host. The worker and trial clean up old containers bearing the dedicated label `bytetrail.worker=isolated` at startup. Use a single supervisor per host. Run `npm run trial`. This checks a starter, reference and alternate implementation for all 73 lessons across three levels, prints elapsed times and checks for remaining containers. It never opens the worker port.
4. In a controlled staging environment verify the effective runtime, dropped privileges, read-only paths, lack of external routes, scratch isolation, CPU/memory/PID limits, output cap, timeouts, cancellation, malformed messages, simultaneous requests, worker restart and cleanup. Inspect active job settings from the host. Confirm tests cannot access another job's data. Validate cold and warm latency. The fixture trial alone does not establish isolation.
5. After those checks pass, supply a strong random secret of at least 32 characters as `BYTETRAIL_TOKEN` to the supervisor and API through private process configuration. Keep secrets out of source and browser variables. Set `BYTETRAIL_VERIFIED=yes` only on the verified worker. Run `npm run worker`. Two startup controls must pass before it listens on 127.0.0.1 port 4877. Use an authenticated encrypted private tunnel to make that loopback endpoint available to the API at the same address and port. Never expose port 4877 publicly.
6. Restart the API with the shared token, then reload the course. Check that Run tests a sample without granting completion. Confirm Submit accepts correct variants, rejects wrong ones and handles service loss. Remove the token from the API and restart to return to the local WebAssembly profile.

## Recovery

If Docker, runsc, limits or cleanup become unreliable, take the worker offline and remove its verified setting. Stop the supervisor before investigating orphaned jobs. Inspect only containers with its dedicated label. Confirm no work is active before restarting. Rebuild after runtime changes, rerun the trial and repeat the host checks. Rotate any exposed worker credential before reconnecting. Never substitute an unrestricted Node process for the worker.
