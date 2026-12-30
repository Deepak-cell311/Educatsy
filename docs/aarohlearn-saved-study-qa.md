# Saved study settings and lesson bookmarks

## User story and implementation
As a learner, I want my goal and available minutes to persist across sign-ins, and want to bookmark a lesson for later. Guest users may keep these choices in their own browser without importing them into an account.

- My learning: select a supported goal and 5/10/20/30 minutes, save explicitly; suggestions are deterministic and recalculated from actual completion keys.
- Lesson: Save lesson / Remove saved lesson; My learning shows links to saved lessons. Only 12 known starter lessons are accepted; repeated saves/removals are safe desired-state updates.
- Backend: `POST /api/learning/preferences` sets the goal and minutes together; `POST /api/learning/bookmarks` uses atomic MongoDB add-to-set/pull. Both require the current opaque session (digest, expiry and current account checked in one atomic update), JSON and an allowlisted origin; no supplied user ID is accepted.
- Session read/login includes safe preferences and bookmarks. Additive schema fields default to Any skill/20 minutes/empty; older accounts need no destructive migration. Guest state uses a separate versioned local browser key. No external AI API or new trained model; existing retrieval assistant is unchanged.
- Client serializes concurrent updates to the same settings field, preserves confirmed guest/account separation, and displays failed requests rather than a false save. A response lost after writing should be checked by refreshing; automatic retry is not used. Cross-tab live synchronization is not provided.

## Verification, 30 December 2026
Tested on Node 24.24.0/npm 11.21.3; disposable MongoDB 7.0.24 archive verified SHA-256. No production database or live account was used.

| Check | Result |
|---|---|
| Express legacy credential tests (real bcrypt, model double) | 8 passed |
| Real loopback API + disposable MongoDB session and study settings integration (10 subtests + parent) | 11 passed |
| Frontend Jest suites | 17 passed |
| Strict CRA production build | Passed; existing CRA/Babel dependency maintenance warning |
| Actual Chromium 390×844 and 1440×900 | Both passed |
| YAML and embedded shell syntax for new CI workflow | Passed locally; GitHub run must be checked against exact commit |

Real integration explicitly checks unauthenticated, forged, duplicate, expired and rotated tokens; origin and MIME; malformed goal/time, unknown lesson and non-boolean save, spoofed account field, wrong answers, concurrent duplicate bookmarks and completion, two-account isolation, login rotation/password-change, logout and shared credential throttling. Actual browser test exercises distinct guest goal/bookmark and account settings, correct quiz and SQL lab, reload, new browser context, old cookie invalidation, bookmark removal, mobile overflow and no page errors. Initial mobile test caught the legacy global CSS hiding all unordered lists; explicitly scoped the saved-list display and reran both viewports successfully.

Run `cd Backend && npm ci --ignore-scripts && npm test`; in Frontend, run `npm ci --ignore-scripts`, `CI=true npm test -- --watchAll=false --runInBand` and `CI=true GENERATE_SOURCEMAP=false npm run build`. The new CI workflow provides exact disposable MongoDB commands. For real browser verification, start the fixture backend at 127.0.0.1:5000 as in the workflow, then run `AAROH_DISPOSABLE_TEST=yes QA_CHROMIUM_PATH=/path/to/chromium QA_SCREENSHOTS=/tmp/existing-output-directory python scripts/qa-account-browser-local.py` from Frontend with Python Playwright installed. Test server and browser relay are loopback only; external browser requests are blocked. Do not run against a live account or production database.

## Deployment and remaining gates
The live site and previous account-safety PR remain unchanged pending verified recovery, exact Render configuration, dedicated preview backend/database and coordinated deployment. Vercel preview rewrites currently point to the live Render backend, so a successful preview build is not hosted functional QA. Never submit fixture credentials or study writes to that preview. Validate rollback, compatibility, and HTTPS account cookies in isolated staging. Legacy video endpoints remain public read-only and need a deliberate migration; frontend course-detail gating alone is not server authorization. Legacy contact and video controllers also need log/validation hardening; no paid video entitlement, human support ticket workflow, verified recovery, or distributed rate limiting exists yet.
