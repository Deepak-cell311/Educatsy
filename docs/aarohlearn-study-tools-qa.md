# AarohLearn study planner and lab verification — 30 Dec 2026

Scope: add three original interactive browser simulations and factual study planner to stacked PR #2; existing nine lesson indices, MongoDB account/guest separation, existing session rules and live deployment are preserved. Source parent: `bb975170f3afa8a741767bca9f7f94064ce0c24d`.

## Executed (local, fictional fixture data only)

| Check | Result |
|---|---|
| Node 24.24.0 / npm 11.21.3 frozen install | Both dependency trees installed from tracked lockfiles |
| Legacy Express/bcrypt HTTP-model tests | 8/8 passed |
| Real loopback HTTP and MongoDB 7.0.24 | 10/10 passed (9 subtests plus parent) |
| Frontend Jest | 16/16 passed, four suites |
| Strict CRA production build | Passed, existing CRA/Browserslist notices; no ESLint warning suppressed |
| Guest production-bundle Chromium 390×844 and 1440×900 | Both passed: home/navigation/search/filter, quiz/reload/resume, actual study plan, all 3 simulations, assistant known answer/abstention, no horizontal viewport overflow or page error |
| Account production-bundle Chromium, same two sizes, real local MongoDB/API | Both passed: forged localStorage denied, fictional guest/account separation, signup/login, appended SQL lab quiz saves, reload/new context persists, planner counts and excludes finished lab, old token revoked, logout revoked, no page error |

The real Mongo integration verifies wrong/new unknown quiz indices rejected, all three new correct answer indices persist only under the current server-authenticated user, original completion keys retained, atomic repeated saves, password change/expiry/logout and throttle. The unit tests verify unique authored IDs, stable original quiz answers, actual count, goal/time constraints, incomplete prerequisites, full-completion/invalid/too-short behavior, and simulation controls/results. Simulations are practice fixtures only: no arbitrary shell/SQL execution and no claim that completion proves mastery.

An initial strict build caught a loop-closure lint warning; use a per-iteration immutable available-time value and the final strict build passed. Browser harness initially had an ambiguous select label and course text after the planner added related text; explicit accessible select names and exact course-title links resolved them. Final guest and account runs passed on both dimensions after the final layout adjustment.

## Release gate

No current prod database access, data migration, secure hosted session verification or production promotion. The current Vercel preview configuration forwards both account paths to the existing Render origin; do not submit QA accounts there. Separate dedicated preview API+DB and exact HTTPS origin/rewrite, recovery proof, PR #1 → #2 backend-first rollout and rollback are still required. Legacy video API is public. No full dependency audit, paid features, instructor CMS or certification claimed.
