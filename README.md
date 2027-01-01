
# Educatsy(LMS)

Educatsy is a powerful learning management system (LMS) web application built using the MERN stack (MongoDB, Express, React, Node.js). It provides a dynamic and intuitive platform for learners and tutors to connect, collaborate, and explore a wide range of courses.

## Authors

   **Training Project (DAMS 4th Semester)**

- **Aashcharya Kumar Gupta**
- **Desh Deepak Bajpai**
 
## Deployement

```bash
https://educatsy.vercel.app/
```

## Screenshots

![educatsy vercel app_](https://github.com/user-attachments/assets/24a3474e-ced1-4244-9417-5bdecd5d2d2e)


## Features

- Intuitive Course Creation: Easily create and upload courses using our user-friendly course creation tools.
- Global Reach: Connect with learners from around the world and make a positive impact on their learning journey.
- Robust Analytics: Track course performance with detailed analytics to optimize your teaching and learning outcomes.
- Dedicated Support: Our dedicated support team is available to assist you at every step of your journey.

## Usage

- Sign up as a tutor to create and manage your courses.
- Explore the course categories to find courses of interest.
- Enroll in courses, track your progress, and engage with other learners.
- Stay updated with newsletters, latest course releases, and announcements.


## Tech Stack

- **Frontend:** React, Axios, React-dom, React-hook-form, React-hot-toast, React-router-dom, React-scripts, React-toastify, React-youtube, Web-vitals.

- **Backend:** Node.js 24, Express 4, bcryptjs, CORS, dotenv, Mongoose 9 / MongoDB driver 7, Swagger, npm.


## AarohLearn beta: run locally

The original Educatsy academic project is being extended as AarohLearn. This branch contains the learning hub, original free starter lessons, local retrieval assistant, practice simulations, lesson-specific targeted practice, secure account-backed progress, study preferences and saved lessons. The current production site is a separate release; this branch is not production-certified.

Prerequisites: Node.js 24, npm, and a disposable local MongoDB 7 instance. Do not point development at an existing customer database. Clone your repository and switch to the beta branch:

```bash
git clone https://github.com/Deepak-cell311/Educatsy.git
cd Educatsy
git switch feat/aarohlearn-beta
cd Backend
npm ci --ignore-scripts
```

In a terminal with MongoDB running on loopback port 27017, start the backend:

```bash
MONGO_URI=mongodb://127.0.0.1:27017/aaroh_local HOST=127.0.0.1 PORT=5000 NODE_ENV=development AAROH_DEV_COOKIE=1 FRONTEND_ORIGINS=http://127.0.0.1:3000 npm start
```

Open another terminal at the repository root:

```bash
cd Frontend
npm ci --ignore-scripts
npm start
```

Visit http://127.0.0.1:3000. The loopback-only Vite development proxy forwards account endpoints locally. Use fictional test details. Sign up, sign in, complete a lesson, save a learning goal/time on My learning, and bookmark a lesson. Sign out and sign in again to see your account data. Guest mode never imports saved progress, preferences or bookmarks into accounts.

The development cookie flag is only accepted on a non-production server bound to loopback. Production uses a Secure, HttpOnly, SameSite=Strict host-only cookie, requires HTTPS and explicit allowed frontend origins, and must use a separately configured database.

If a knowledge check is answered incorrectly, the learner receives a hint and a separate optional scenario question for that specific lesson. All 12 original lessons include rule-based coaching. Practice is local and does not award progress, call AI services, or store attempts. See [targeted practice QA](docs/aarohlearn-targeted-practice-qa.md).

See [study tools QA](docs/aarohlearn-study-tools-qa.md) and [saved study settings QA](docs/aarohlearn-saved-study-qa.md) for the test scripts, result scope and remaining deployment gates.

## API Documentation

- For API documentation Open url:

```bash
http://127.0.0.1:5000/api-docs
```

![Screenshot 2024-06-30 135602](https://github.com/aashcharyakrgupta/Educatsy/assets/174197287/d0459726-f8e6-4894-8cd5-dc77bdd7c231)


## Structure of server

```bash
|--controllers\   
|--models\       
|--public\     
|--routes\         
|--db.js           
|--package-lock.json   
|--package.json     
|--server.js         
|--yarn.lock       

```

## Structure of client

```bash
|--build\           
|--public\
|--src\
|--.gitnore
|--package-lock.json
|--package.json
|--README.md
```

## Contributing

Contributions to Educatsy are welcome!

If you have any bug reports, feature requests, or suggestions, please open an issue or submit a pull request.


## Account password safety (security update)

- The old `POST /api/user/reset-password` endpoint is retired and returns HTTP 410 without updating an account.
- `POST /api/user/change-password` requires `email`, `currentPassword` and `newPassword`. The current bcrypt hash is verified before an atomic conditional update; missing/incorrect credentials cannot change a password. The old `/forgetPassword` frontend URL now explicitly shows a change-password form, **not** forgotten-password recovery.
- New passwords require at least 12 characters and at most 72 UTF-8 bytes (bcrypt limit). Existing shorter passwords can still sign in; longer-than-72-byte legacy passwords are rejected rather than truncated. Signup/login return only account ID, username and email, never the password hash. Case-sensitive email lookup remains unchanged.
- Deploy backend first, then rebuild frontend from source; never deploy the historical tracked `Frontend/build` directory as updated security evidence. Verify HTTP 410 on the old route and run fictional-account tests on a disposable/staging database before serving the new frontend. Do not probe real accounts. Review genuine previously exposed credentials for rotation, and prior signup response hash exposure for account remediation.
- Local checks: `cd Backend && npm ci && npm test`, then `cd ../Frontend && npm ci && npm test && npm run lint && npm run build`. Backend tests mount the actual Express user router with a model double and real bcrypt. Frontend route/component tests use mocked network responses. Neither is evidence of a deployed fix.
- Remaining limitations: no verified email recovery, no distributed rate limiter, no verified production MongoDB recovery, and the legacy video API is still a public read-only catalogue rather than a paid-content access system. Actual isolated MongoDB integration tests cover the new opaque account session, progress and settings. Browser local storage is guest convenience state only, not authorization. Treat this as a portfolio beta, not a hardened production authentication service.

### Video library and contact support (candidate)
The existing video-course library now has truthful searchable metadata, a signed-in same-origin player route and intentional external playback. The demo contact form validates input, limits submissions and stores support messages without exposing PII in logs. No human response, payment or private media entitlement is promised. [API boundaries, test evidence, migration and rollout limits](docs/aarohlearn-video-support-qa.md).

### Backend readiness and deployment (beta branch)

The backend starts only after MongoDB connects and the existing schemas' collections/indexes are initialized. It exits non-zero on invalid configuration or failed startup. With a connected database, GET / retains the legacy success response. Use GET /livez for process liveness and GET /healthz for a real MongoDB ping (HTTP 200 ready or 503 unavailable, no-store). API calls during disconnection return a generic 503; database queries are not buffered for later replay. SIGTERM/SIGINT drains the server and disconnects MongoDB.

Production configuration: set NODE_ENV=production, MONGO_URI as a secret, PORT from the host, HOST=0.0.0.0 and comma-separated exact HTTPS origins in FRONTEND_ORIGINS. Do not use the dev cookie flag in production. Never commit connection strings. The existing production origin remains allowed for backward compatibility. Do not reuse a live database for preview testing. See [deployment-readiness QA](docs/aarohlearn-deployment-readiness-qa.md) for security audit numbers, reproducible outage test, and the remaining launch gates.

A non-root Node 24 backend Dockerfile is provided; use isolated test MongoDB and supply its URI at runtime (not during build). The Docker image has not been built or deployed in this check. The Vite frontend produces a fresh ignored build/ directory; npm audit reports known advisories only, not comprehensive security assurance.

### Frontend toolchain

The beta now uses Vite + Vitest instead of Create React App. The source HTML is `Frontend/index.html`; `npm run build` generates ignored `Frontend/build/` from source. The Vercel rewrites and port 3000 local start are preserved. See [toolchain migration and regression QA](docs/aarohlearn-vite-security-qa.md).

- **Interactive starter demo:** the AarohLearn candidate includes `/starter-demo.html`, an independent frontend-only showcase with original learning paths and fictional labs; see [local setup and limitations](README-aarohlearn.md#standalone-interactive-starter-demonstration). It does not access or change learner accounts or production data.
