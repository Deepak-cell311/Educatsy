# AarohLearn – backend launch readiness and dependency audit

Date: 2026-12-30 · candidate based on a811ba00780e67598212e6e99e0820e13b2eb933 · no live writes

## Corrective changes

- The old server waited for its initial Mongo connection, but its root endpoint was a static success message rather than proof that Mongo was available. The beta now validates the environment, disables Mongoose operation buffering, establishes the database connection and checks existing collection/index initialization before binding the port. It uses bounded selection, connect, socket and readiness-ping timeouts, a bounded pool, generic non-PII startup errors, liveness and database readiness checks, and graceful SIGTERM/SIGINT shutdown. A failure after a mutation is sent is still an uncertain outcome; do not infer that a response timeout means nothing was stored.
- The backend frozen npm dependency graph had 25 known advisories (6 critical, 12 high, 4 moderate, 3 low). Remove unused axios, native bcrypt (active code uses bcryptjs), express-async-handler, JWT, concurrently/nodemon and dead legacy auth/db modules plus the stale Yarn lock. Update Express to 4.22.3 and Mongoose to 9.14.1 with MongoDB driver 7.10.1, regenerate compatible transitive lock versions. Actual npm audit returned 0 known findings for the candidate backend on this date. This is not a guarantee against all vulnerabilities.
- Frontend dependency graph initially had 80 known findings (5 critical, 44 high, 19 moderate, 12 low). Compatible lock updates (including axios) and migration from React Router DOM 6 to React Router 7.18.8 address direct findings. CRA's legacy build/dev dependency chain still has advisories; no forced downgrade/upgrade to the audit-suggested incompatible react-scripts version. Final measured frontend audit: 43 findings (1 critical, 21 high, 12 moderate, 9 low); the remaining direct affected dependency is react-scripts, including a critical transitive websocket-driver advisory. Do not expose CRA's development server to the public.
- The backend Dockerfile freezes Node 24 and the dependency graph, runs as the node user and probes /healthz. The .dockerignore excludes environment files and local dependencies. Image execution was not verified here; a separate Docker test is required.
- Swagger is relative to the serving origin rather than pointing a local test browser at production.

## Reproduce locally

From Backend, with Node 24 and npm:

```sh
npm ci --ignore-scripts
npm test
npm audit --audit-level=high
# Use the verified official MongoDB 7.0.24 binary installed in a disposable location:
AAROH_DISPOSABLE_TEST=yes AAROH_QA_MONGOD=/path/to/mongod node --test tests/production-startup.integration.js
```

The last command creates temporary filesystem data, binds only loopback, and uses ports 27039 and 5019. It does not access a production database. It checks invalid/missing configuration, unavailable initial database, readiness, liveness, exact HTTPS origin CORS, Secure host-only session cookie issued in production mode, actual DB restart/recovery without an API restart, rejection of unavailable writes, no unexpected account record, no secret logging, and clean SIGTERM. The existing full integration suite (README) uses a distinct 27029 database and local API on 5000. CI runs both.

## Production promotion checklist (all are separate gates)

1. Verify live MongoDB backup/recovery and a successful isolated restore; confirm required unique account indexes on the restored data, never test mutation against real learners.
2. Provision authorized free isolated staging MongoDB and HTTPS API with its own configuration; set staging-only frontend origin and separate preview API rewrites. No synthetic account/contact requests through the current preview's production-directed rewrites.
3. Verify the exact candidate CI, build, hosted API health and account/session/cookie/catalog/support workflows from the staged frontend over HTTPS. Confirm legacy client routes remain compatible during backend-first rollout; validate effective Render runtime/version/environment/healthcheck config and rollback.
4. Resolve remaining frontend toolchain security findings, assess legacy public video endpoint compatibility/retirement and rotate any historical credentials. Only then promote with a verified rollback/recovery path, monitor health, validate the live version and record actual evidence.

No production release, no hosted end-to-end test, no paid subscriptions, no confidential media entitlement claim.

## Verified local results

- Node 24.24.0, npm 11.21.3; official disposable MongoDB 7.0.24 archive SHA-256 5ca152e055704619fdc6dc693b003b416570bead3a990df09870e3ce00b3b981.
- 8 existing backend account/router tests, 13 real loopback HTTP/Mongo integration tests, one real production startup/recovery test, 17 frontend Jest tests: 39 total passed.
- Strict CRA build passed. Real Chromium at 390 x 844 and 1440 x 900 passed guest and account signup/login, independent guest progress, saved preferences/bookmarks, quiz/lab persistence after reload and new context, catalog and session-gated video metadata, intentional embedded-video UI (external playback blocked), saved contact record, old-token revocation and logout. Separate guest browser run passed all three labs, study planning, support retrieval and abstention. No page errors or viewport overflow in the exercised flows; no synthetic account email/password in captured application output.
- Initial startup test exposed implicit collection creation before an active Mongo connection after disabling buffering. Fixed by disabling implicit creation/indexing and explicitly initializing the known models after connection; complete production outage, restart and regression test passed. Initial Router 7 DOM compatibility issue in the older Jest resolver was fixed using the package's real React Router exports and test-only Node encoding globals, not mock routing.
- Backend audit 25 -> 0; frontend 80 -> 43. The remaining CRA findings, including 1 critical, are an unresolved release gate. Historical tracked frontend build output was intentionally not updated or published as source in this change.
