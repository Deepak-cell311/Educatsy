# AarohLearn standalone practice assessment — 1 January 2027

## Need and scope
The previous standalone showcase provided individual knowledge checks but no cross-track diagnostic assessment. This change adds six original applied scenarios (two each for Linux/DevOps, web development, and SQL/data). It is deliberately optional to avoid crowding the mobile lesson and assistant. Source IDs resolve to six existing lessons without changing their IDs, answer keys, or account records.

The Check assessment action is disabled until all six have a selection. Once checked, the result shows the actual score, selected/correct answers and authored rationales. Missed concepts offer an internal Review lesson button, retaining assessment results while selecting and focusing the relevant lesson. Try again clears just the practice responses; Reset demo or reload clears the entire temporary demo. A perfect score never marks a lesson complete. No external AI, backend API, storage, certification, account data, or payment interaction. The existing CSP is unchanged.

## Verification
Base: `2b8a0fe25a5c52a8f391d987589010c17d4173d3`.

- Baseline: 23 frontend Vitest checks and ESLint passed.
- Added two independent tests: incomplete submission, 5/6 result and lesson review, credit unchanged, retry/reset/reload; six unique known source IDs, two per track, valid answer options, 6/6 result and no false review/credit.
- During optional-start UX revision, the reset test held a detached React region after remount. Corrected the test to query the current DOM; the live browser reset/reload also verifies the behavior.
- Frontend: 25 Vitest tests, lint, production Vite build and npm audit (zero known findings at run time).
- Real local Chromium at 390×844 and 1440×900: optional start, incomplete gate, six choices, 5/6 result, source selection and keyboard focus, independent retry, full reset and reload, no horizontal overflow or page/console errors. Existing three labs, completion, assistant and storage/network canary checks pass too. No external network or account API attempts; ten allowed static requests per browser run.
- Prior main-app guest behavior (home, catalog, filters, quiz, local completion/reload, study planner, labs, assistant) rechecked against built frontend. Backend code, data model and deployment configuration unchanged; backend CI is separate and must pass on exact remote SHA.

## Reproduce
```sh
cd Frontend
npm ci --ignore-scripts
npm test
npm run lint
npm run build
npm audit
python scripts/qa-starter-demo-local.py --build-dir build --chromium /path/to/chromium --screenshots /tmp/aaroh-demo-qa
python scripts/qa-browser-local.py --build-dir build --chromium /path/to/chromium --screenshots /tmp/aaroh-guest-qa
```
Python Playwright and compatible Chromium are required for the browser scripts. Test only on local static servers. The preview's main app still rewrites API paths to the existing live Render backend, so never submit real/preview account forms before isolated staging is verified. The standalone static assessment never calls any API. Production recovery/config/HTTPS staging and backend-first rollout remain open; this is not a deployed customer LMS or proof of mastery.
