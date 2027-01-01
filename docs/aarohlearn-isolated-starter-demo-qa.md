# Independent interactive starter demonstration — 1 January 2027

## Problem and design decision

The existing LMS preview forwards account/API routes to the current hosted backend. The production recovery and backend-first rollout have not been confirmed; a general guest route still initializes the account provider and checks a session. A showcase should not depend on that service or accidentally send real account requests.

A separate Vite entry, `Frontend/starter-demo.html`, builds a React demo without importing the main App, router, auth provider, account service, or progress/storage modules. It reuses existing authored catalog, knowledge checks, three bounded browser-only simulations, targeted practice and local TF-IDF lesson retrieval. Displayed progress is React memory; reset and reload clear it. Account/payment/contact queries show the demo boundary, not a main-app link. Unknown questions abstain. There are no authentication forms or real transactions. A document-specific CSP disallows fetch/XHR/WebSocket connections and form navigation. No external fonts or scripts are loaded. This is an additional demonstration entry, not a broad change to account auth or an assertion that hosted account operations work.

## Files
- `Frontend/starter-demo.html`, `src/starter-demo.jsx`: independent entry, CSP and mount
- `src/learning/StarterDemo.jsx`, `starter-demo.css`: course/lesson navigation, temporary progress, coaching and local assistant, responsive layout
- `src/learning/StarterDemo.test.jsx`: three component regression tests
- `vite.config.mjs`: dual HTML entry output
- `scripts/qa-starter-demo-local.py`: real browser test, static-only loopback server, deny any non-static request, instrument fetch/XHR/beacon, local storage canaries
- CI verifies that both entry documents build and that demo CSP persists.

## Verified local tests
- 23/23 frontend Vitest tests (20 prior, 3 new), lint, Vite build, npm production audit zero.
- Actual Chromium at 390 × 844 and 1440 × 900: all three paths and lab controls, wrong/correct quiz, targeted practice, completed count, reset/reload, assistant source navigation, account question boundary; no page errors or overflow.
- Each browser run: 10 permitted static asset/document requests; zero prohibited requests, zero calls to instrumented fetch/XHR/beacon, original localStorage canaries unchanged. No account API route was available in the test server.
- Existing guest browser regression also passed at 390 and 1440 pixels (home, mobile menu, lessons, progress, plan, labs and support); its previous external CDN resources were blocked as before.
- First browser executable was not usable (system Chromium wrapper had no binary); used a compatible isolated Chromium executable. No production service tested or written to by the new demo. Existing backend source unchanged.
- Use the exact commands in README for reproduction. Original account tests remain in CI; their previous 22 tests (8 model-double, 13 disposable Mongo HTTP, 1 startup) are independent of this frontend-only change. Hosted preview/CI must be checked on this exact commit before claiming pass.

## Release boundary
Existing hosted frontend and backend unchanged pending production recovery/config verification and safe coordinated rollout. Do not submit real login/contact/payment operations in the preview. Demo is designed to be independent, but its preview may require project-owner access until release. No part of the demo connects to MongoDB or invokes the backend.
