# AarohLearn — professional learning beta (formerly Educatsy)

This is a local candidate built on the exact existing security PR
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
Open localhost:3000. The new starter library and assistant work without a backend
or external AI service; existing account, contact and legacy video course screens
still use the older service, so **do not test those with real personal data**.
Use a separate disposable backend when validating account flows. Keep the old
security PR tests and rollout instructions in README.md.

### New starter experience
- Responsive home, course library with title/category search, and My learning view.
- 3 original beginner paths, 9 short lessons and 9 knowledge checks on Linux/DevOps,
  web development and SQL. No copied commercial course content or fabricated reviews.
- Mark a lesson complete only after a correct check; a browser-local record
  survives refresh. This is guest convenience state, not authenticated student data.
- Aaroh Assist: local information retrieval using tokenization, term-frequency and
  inverse-document-frequency weighting, cosine similarities, threshold and ambiguity
  abstention. Index contains five authored FAQ entries and nine lesson passages.
  It returns exact source content and a link. It does not train on user questions,
  call any AI API, access accounts, send messages, or generate unsupported responses.
  The assistant is not an LLM. Chat history is only component memory; no transcript
  persisted. Never enter secrets or payment information.
- New SVG brand mark/title/manifest, with route rewrites proposed for Vercel.
  Legacy React routes and account-safety changes remain, not rebranded end-to-end yet.

## Technical map

| File | Responsibility |
|---|---|
| Frontend/src/learning/catalog.js | Original deterministic teaching content |
| Frontend/src/learning/assistant.js | TF-IDF retrieval and abstention |
| Frontend/src/learning/progress.js | Browser-local lesson completion |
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
1. Account-backed learning: real server-issued session, scoped course/progress
   storage, CORS/CSRF/rate limit, validation, backend readiness, disposable DB tests,
   and coordinated Render/Vercel preview after the existing account security gate.
2. Study tools: personalized path ranking against explicit goals and practice
   gaps; more original labs, quizzes with server-validated scoring, actual progress
   dashboard. No fake stats/certificates, unsafe code execution or copied content.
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
The starter UI uses navy, cobalt, white and warm amber rather than green. Existing legacy account screens are not part of this scoped redesign yet.
The redesigned top navigation has an explicit Home/Explore/My learning/AI Assist/video courses structure, route-aware active state, and a mobile menu including account actions. Escape and route selection close the mobile menu; keyboard focus is preserved on Escape.
### Course-first learning home
The home now uses a compact LMS layout: featured/continue learning card (based on actual local progress), the next incomplete lesson, real code sample thumbnails, a factual completion counter and course catalog immediately below. Support stays available with a direct link and local assistant. Resume links carry a validated lesson number. Original code examples are illustrative, not fabricated video or rating metadata.
