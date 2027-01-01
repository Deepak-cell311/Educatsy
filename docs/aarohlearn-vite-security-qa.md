# AarohLearn frontend toolchain migration QA — 31 December 2026

Base: `6e5392668e682ff4d983f17c58aab82351a5cfef` (stacked beta PR #2).
This is a locally exercised build candidate, not a production deployment or claim of comprehensive security.

## Why
Actual fresh npm audit on the preceding frontend lock reported 47 known findings (1 critical, 22 high, 14 moderate, 10 low). The CRA/webpack/Jest dependency chain was the source of many advisories. Vite 8.4.6, React plugin 6.4.0 and Vitest 5.1.2 replace CRA; the existing React 18, React Router 7, Axios and learner UI are preserved. The first migration audit still found four moderate findings through Tailwind's Sucrase/Glob chain. Updating the frozen Sucrase resolution to 3.35.1 (uses tinyglobby instead of Glob) passed audit and full regression; no forced incompatible audit fix. Removed unused declared frontend packages, obsolete generated CRA output and an unreachable broken Resources component; generated build is now ignored.

## Reproducible setup
Node 24.24.0. In Frontend: `npm ci --ignore-scripts`, `npm test`, `npm run lint`, `npm audit --audit-level=moderate`, `npm run build`. For local backend configuration follow the root README. `npm start` binds only 127.0.0.1:3000, proxies /api to 127.0.0.1:5000, and fails if port is occupied. Vite HTML entry is Frontend/index.html. Production output remains build/; Vercel config explicitly sets build command, framework and output directory, preserving prior explicit API/SPA rewrites. No Vite environment prefixes are exposed; the browser needs no secret. The original external stylesheet/font links remain; no new external service.

## Actual results
| Check | Result |
|---|---|
| Frozen frontend dependency audit (all and omit-dev) | 0 known findings; predecessor 47, first migration 4 |
| Frozen backend dependency audit | 0 known findings |
| ESLint | PASS, no errors or warnings |
| Vitest jsdom | 17/17, four files |
| Node backend tests with model double | 8/8 |
| Real HTTP + disposable MongoDB 7.0.24 | 13/13 |
| Real production-mode startup, DB stop/restart, graceful stop | 1/1 |
| Build | PASS; 247.90 kB JS (80.39 kB gzip), 51.37 kB CSS |
| Synthetic unrelated VITE_ and payment environment canaries | absent in built output |
| Actual Vite dev server | /explore HTML, GET /api/learning/session 401, GET /api/catalog 200 |
| Real local Chromium 390x844 and 1440x900, full built guest/account | PASS |

Total 39 tests before browser checks. Mongo archive SHA-256 verified against pinned value in the workflow. Browser suite uses a disposable local DB: guest progress, signup/login, server progress, settings, bookmarks, new lessons/lab, video gate/search, stored contact, reload/new browser context, prior token revocation and logout. Guest suite checks navigation/focus/route selection, filters, quiz/progress/reload, planner, three labs, assistant retrieval and abstention. Both widths had no browser page error or horizontal overflow. External origin requests blocked, so external video playback and fonts/CDN availability were not validated.

## Release boundaries
The hosted preview still routes API requests to the existing Render backend. Do not run signup/contact or account changes on it. A READY preview verifies build only; actual isolated HTTPS backend/database, live recovery plan and backend-first compatible rollout still need verification. Old public video references remain historically public until coordinated migration. No paid-content entitlement, email recovery, distributed limiter or real payment claimed. Keep existing production URL and stacked PRs until release gates pass; never use stale tracked build as deployment evidence.
