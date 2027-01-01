# Targeted practice — 1 January 2027
Base: f743e75c77c88d55bc615a2be63f2d345854100d; tree 94f1d047dc9b285578609e3aa691566a8616d5cd.

## Problem and fix
The original quiz only said to reread the lesson after a wrong answer. That did not give a learner a concrete next exercise. The optional practice panel uses a stable lesson ID to select an independently authored hint, a scenario question, three choices and a worked explanation. All 12 existing lessons are covered, with no changes to lesson order or the server's original answer keys. The rule is deterministic, not a trained or generative model. No external API, saved mistake history, or new database field. The original correct answer is still required for Mark complete; practice never calls the progress endpoint. A lesson switch or route/account change resets practice state. This is not a high-stakes exam.

## Verification
- Original baseline: 17 frontend tests. New test coverage: all 12 authored scenarios have valid unique choices; wrong practice answer gives retry hint, correct practice still cannot mark progress; switching lessons resets practice.
- First local test run exposed ambiguous accessible option text (pwd) and brittle menu selector. Made the practice labels distinct for that lesson and scoped the scenario selector; reran 20/20 Vitest tests.
- Visual inspection at 390px found the question inherited an excessively small root-relative size. Set an explicit 16px question size and added computed-style assertion to the real account browser script.
- Real local disposable MongoDB 7.0.24 archive SHA256 verified; 8 account unit, 13 real HTTP/database, 1 actual production startup/outage/recovery, and 20 frontend tests = 42 tests. Both dependency audits found zero known vulnerabilities at check time. ESLint and Vite production build passed.
- Mobile 390x844 and desktop 1440x900 production-build Chromium tests use only loopback and fictional data. The original guest/account scenarios remain in the scripts. Wrong-answer practice, retry and correct response are verified without database progress changes; the original quiz then saves actual account progress. External media were blocked; this does not prove playback.
- Reproduce from repo root using documented local environment and isolated Mongo setup in aarohlearn-deployment-readiness-qa.md; run Frontend npm test/lint/build, Backend npm test, the two disposable integration suites, and Frontend/scripts/qa-account-browser-local.py + qa-browser-local.py. No production writes.

## Release gate
Candidate is still for draft PR3. Current live Render /healthz returned 200 with an empty HTML body rather than the expected readiness JSON; current production and recovery configuration, isolated hosted HTTPS API/database and backend-first rollout remain unverified. Do not promote this release until those checks pass; preview rewrites currently target the existing live backend and are not isolated.
