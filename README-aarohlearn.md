# AarohLearn — professional learning beta (formerly Educatsy)

This prepared beta is built on the exact existing security PR
`f51c22baa57e63c15a2f5c31cfd034262715cabf`. The original repository and current live
hostnames are preserved; no production configuration or account data is changed.
The original account-security PR must be safely coordinated with its backend before
this follow-up can be released. New branding is a working product name, not a claim
of trademark clearance.

## Start locally

Node 24.x (tested 24.24.0), npm and the existing React frontend:
```bash
cd Frontend
npm ci --ignore-scripts
npm start
```
Open localhost:3000. Guest lessons and assistant work without external AI. For real account-backed starter progress, first start the disposable backend below. The CRA proxy points to local port 5000 rather than the hosted database. Legacy contact/video components may still call their existing remote service; avoid real personal data and use isolated fixtures. Keep the older account-safety notes in README.md.

### New starter experience
- Responsive home, course library with title/category search, and My learning view.
- 3 original beginner paths, 12 short lessons and 12 knowledge checks, including 3 interactive simulations on Linux/DevOps,
  web development and SQL. No copied commercial course content or fabricated reviews.
- Mark a lesson complete only after a correct check; a browser-local record
  survives refresh for guests. Signed-in learners save completion to MongoDB through a server-issued session. Guest completion is separate and is not imported automatically.
- Aaroh Assist: local information retrieval using tokenization, term-frequency and
  inverse-document-frequency weighting, cosine similarities, threshold and ambiguity
  abstention. Index contains five authored FAQ entries and twelve lesson passages.
  It returns exact source content and a link. It does not train on user questions,
  call any AI API, access accounts, send messages, or generate unsupported responses.
  The assistant is not an LLM. Chat history is only component memory; no transcript
  persisted. Never enter secrets or payment information.
- New SVG brand mark/title/manifest, with route rewrites proposed for Vercel.
  Legacy video/contact routes are retained; sign-in/signup use the redesigned account flow.

## Technical map

| File | Responsibility |
|---|---|
| Frontend/src/learning/catalog.js | Original deterministic teaching content |
| Frontend/src/learning/assistant.js | TF-IDF retrieval and abstention |
| Frontend/src/learning/progress.js | Browser-local guest completion |
| Frontend/src/learning/studyPlan.js | Deterministic goal/time/progress ranking and truthful counts |
| Frontend/src/learning/PracticeLab.jsx | Three constrained fictional browser simulations |
| Backend/lib/session.js, routes/learningRoutes.js | Server session, per-user Mongo progress and server-checked starter quiz |
| Frontend/src/context/authprovider.js, services/account.js | Cookie-backed account state and same-origin API |
| Frontend/src/learning/LearningApp.jsx | Homepage, catalog, lessons, support and progress views |
| Frontend/src/learning/learning.css | Scoped responsive visual design |
| Frontend/src/learning/learning.test.jsx | UI and retrieval tests |
| Frontend/vercel.json | Explicit SPA deep-link routes (hosting verification pending) |

Run tests and build:
```bash
cd Frontend
CI=true npm test -- --watchAll=false --runInBand
CI=true GENERATE_SOURCEMAP=false npm run build
```
Do not commit regenerated tracked historical build assets; deploy from source
using a verified build. The existing CRA stack has known maintenance/dependency
limitations; plan a tested Vite migration and audit independently.

## Next releases (targets, not completed)
1. Account-backed starter learning: implemented and locally tested as below. Coordinated hosted deployment, legacy video authorization, distributed protection and live recovery verification remain open.
2. Study tools: implemented in the next local beta slice below. Expand original content and add richer practice assessment later. No fake stats/certificates, unsafe code execution or copied content.
3. Instructor/course administration with authorization, content provenance and
   support tickets visible to the proper user/agents. Payment and live classes
   remain out of scope until a real safe integration is approved.
4. Test/release documentation, CI and optional free hosting verification. Real
   paid enterprise readiness is not claimed for this beta.

Optional local browser QA (Python Playwright and a compatible Chromium binary
installed separately; no real account data):
```bash
cd Frontend
CI=true GENERATE_SOURCEMAP=false BUILD_PATH=/tmp/aaroh-build npm run build
python scripts/qa-browser-local.py --build-dir /tmp/aaroh-build \
  --chromium /path/to/chromium --screenshots /tmp/aaroh-screenshots
```
The test starts a disposable loopback-only static server with the same known
SPA paths, blocks external network requests, verifies desktop/mobile workflows,
and saves synthetic screenshots. This tests the actual browser bundle, not
the Vercel routing service or the existing backend.

### Visual identity update
The starter UI uses navy, cobalt, white and warm amber rather than green. Sign-in and signup now share the navy/cobalt visual system; some legacy video/contact screens still need redesign.
The redesigned top navigation has an explicit Home/Explore/My learning/AI Assist/video courses structure, route-aware active state, and a mobile menu including account actions. Escape and route selection close the mobile menu; keyboard focus is preserved on Escape.
### Course-first learning home
The home now uses a compact LMS layout: featured/continue learning card (based on actual guest or account progress), the next incomplete lesson, real code sample thumbnails, a factual completion counter and course catalog immediately below. Support stays available with a direct link and local assistant. Resume links carry a validated lesson number. Original code examples are illustrative, not fabricated video or rating metadata.


## Server-backed learner beta (30 December 2026)

The signup endpoint creates an account with bcrypt password hashing, then the learner signs in. The new `/api/learning/session` authenticates the existing password and generates a 256-bit random opaque cookie value, never placed in localStorage or returned in JSON. MongoDB stores only SHA-256 of the token and an eight-hour expiry. It uses a sparse unique digest index, not a TTL index on the user collection (which would delete user records). There is one active session per learner; signing in on a second device revokes the first, and password change or logout invalidates the old token. Guest lessons remain available separately. No password recovery email is configured.

`POST /api/learning/progress` validates the known course, zero-based lesson index and choice against server-owned starter quiz answers. The user's session digest and expiry are part of the atomic MongoDB update (no client-supplied user ID). `$addToSet` makes concurrent or repeated completions monotonic. The practice quizzes are not proctored exams; answers are part of public authored learning content. No paid course access claims. Legacy video course API is still public and does not prove enrollment or paywall security.

### Local setup (fictional data only)

Start a separate disposable MongoDB 7 instance bound to loopback; the QA port/database below are intentionally distinct from production. Do not copy real connection strings or database contents. From the repo root:

```bash
cd Backend
npm ci --ignore-scripts
HOST=127.0.0.1 PORT=5000 NODE_ENV=development AAROH_DEV_COOKIE=1 \
  MONGO_URI=mongodb://127.0.0.1:27029/aaroh_disposable_qa \
  FRONTEND_ORIGINS=http://127.0.0.1:3000 npm start
```

In another terminal run the frontend commands above. CRA proxies relative account requests to 127.0.0.1:5000. The development cookie is accepted only with the explicit non-production loopback binding. Production defaults to a host-only Secure, HttpOnly, SameSite=Strict cookie with the __Host- prefix. The frontend uses same-origin `/api/user/*` and `/api/learning/*` Vercel rewrites to the existing Render origin; the hosted rewrite/cookie behavior is **not yet verified**. Exact frontend origin allowlist and JSON checks apply to credential/account writes, not just CORS. The lightweight bounded process-local email/global throttle shares limits across credential endpoints; it is not distributed, and a denied account can be temporarily rate limited. Use actual edge/distributed abuse controls for public production. Never add a wildcard preview origin.

### Verification

Run the legacy eight HTTP/model-double tests (`cd Backend && npm test`) and the separate actual database integration (only when starting the disposable local database and API above):
```bash
cd Backend
AAROH_DISPOSABLE_TEST=yes MONGO_URI=mongodb://127.0.0.1:27029/aaroh_disposable_qa \
  node --test tests/learning-real-mongo.integration.js
```

Actual MongoDB 7.0.24 test: eight subtests plus parent (9/9), including signup/forged session denial, exact Origin/JSON, token digest only, wrong quiz/forged account ID denial, atomic repeated/concurrent completion, account isolation, rotated/expired session rejection, current-password revocation, logout and shared throttle. Separate loopback production-mode HTTP test confirmed host-only Secure/HttpOnly/Strict cookie attributes without claiming deployed HTTPS. On desktop 1440×900 and mobile 390×844, actual production CRA bundle + same-origin local test proxy + real API/Mongo completed fictional guest separation, signup/login, server-backed progress, reload and fresh browser context, old token revocation and logout; no page error. Browser test `Frontend/scripts/qa-account-browser-local.py` requires `AAROH_DISPOSABLE_TEST=yes QA_CHROMIUM_PATH=/path/to/chromium` and a fresh production build in Frontend/build, starts local port 3000 itself, and requires the isolated API on 5000. Never run against the live service.

Before release: confirm verified usable database backup/recovery and current Render configuration, verify actual deployment with secure same-site rewrite and exact allowlisted HTTPS origin, run disposable hosted preview signup/session/progress/logout with fictional accounts, then coordinate backend-first/frontend promotion and rollback. The old insecure password-reset route remains retired. Historical credential-shaped comments in server source have been removed; rotate genuine historical credentials rather than assuming removal from current source revokes them. No production rollout, live real customer data, full dependency audit, billing, verified email ownership or multi-session session manager is claimed.

## Study planner and practical labs (30 December 2026)

Open **My learning** (`/explore?view=progress`) to see the actual completed lesson count,
started paths and fully completed paths. Select an explicit goal and 5, 10, 20 or 30
minutes. The deterministic planner considers only each relevant path's first
unfinished lesson, prefers resuming an unfinished course, then uses catalog order.
It never selects a completed lesson, exceeds the budget or invents a recommendation
based on an inferred ability. Estimated minutes are content estimates, not measured
study time. Choosing a goal/time is temporary UI state, not stored in the account.
Guest and signed-in completion remain separate. This is rules-based personalization,
not a trained recommendation model; Aaroh Assist still uses local TF-IDF retrieval.

Each path retains its original three zero-based lesson indices and appends a fourth
lesson with a stable authored ID, estimated duration and practical interaction:

| Path | Lesson 4 | Simulation |
|---|---|---|
| Linux & DevOps | Fix a service health check | Resolve a fixed log path from two fictional working directories |
| Web development | Fit a responsive course grid | Adjust container width and compare fixed/adaptive columns |
| SQL & data | Filter a learner table | Filter five fictional rows by status/score and sort the actual result |

No arbitrary shell or SQL is executed; the three simulations use only predefined
browser controls, fixed fixtures and CSS. The knowledge check, rather than simulation
state, marks lesson completion. The public answer choices are checked on the backend.
For this beta, completion does not prove practical mastery or professional certification.
No schema migration is needed: existing completion keys preserve course ID and index,
and the server accepts only the newly appended known quiz keys. The client lesson
catalog and server answer arrays must stay aligned when adding further lessons.
Aaroh Assist now deep-links directly to the relevant lesson.

The Vercel preview is **build-only** for account verification while both relative
API paths still point to the existing live Render server. Do not sign up or submit
progress from that preview. A separate verified backend, disposable DB and exact
HTTPS origin/rewrite are required before hosted integration testing.

Latest verified study tools checks: 8/8 legacy HTTP, 10/10 real HTTP/MongoDB,
16/16 frontend Jest (34 total), strict production build, desktop/mobile guest and
account browser flows all passed. See [study tools QA](docs/aarohlearn-study-tools-qa.md)
for the exact scope, limitations and observed regression checks.

### Standalone interactive starter demonstration

Open `/starter-demo.html` from the built frontend (e.g. `cd Frontend && npm ci && npm run build && python -m http.server 3000 --bind 127.0.0.1 --directory build`, then `http://127.0.0.1:3000/starter-demo.html`). It includes all 3 original paths, 12 lessons, 3 simulated labs, targeted practice, an optional six-scenario cross-track assessment with worked explanations and missed-lesson review, and local retrieval. No login or backend is required. Completion, assessment responses/scores and assistant replies are temporary in-memory state, cleared on reload/reset; no guest/account progress is imported or modified. The assistant links only to internal lesson selections. This is an isolated showcase, not a replacement for signed-in LMS workflows. The existing PR preview is separate from the live site; deployment remains subject to the coordinated backend release gate.

Run `cd Frontend && npm test && npm run lint && npm run build`. For browser isolation QA, use `python scripts/qa-starter-demo-local.py --build-dir build --chromium /path/to/chromium --screenshots /tmp/aaroh-demo-qa` (Python Playwright and compatible Chromium required). See [test details](docs/aarohlearn-isolated-starter-demo-qa.md).

The practice assessment starts only when selected. All six questions must be answered before checking; the result shows each answer, reasoning and a lesson-review button for missed concepts. It never awards lesson credit or writes to an account. See [assessment QA](docs/aarohlearn-demo-assessment-qa.md).
