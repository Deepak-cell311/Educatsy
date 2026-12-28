
# Educatsy(LMS)

Educatsy is a powerful learning management system (LMS) web application built using the MERN stack (MongoDB, Express, React, Node.js). It provides a dynamic and intuitive platform for learners and tutors to connect, collaborate, and explore a wide range of courses.

## Authors

   **Training Project (DAMS 4th Semester)**

- **Aashcharya Kumar Gupta**
  <!-- - Roll Number: 22015002225 -->
- **Desh Deepak Bajpai**
  <!-- - Roll Number: 22015002269 -->
 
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

- **Backend:** Node, Express, Axios, Bcrypt, Bcryptjs, Cors, Dotenv, Express-async-handler, Jsonwebtoken, Mongoose, Swagger-jsdoc, Swagger-ui-express, Concurrently, Nodemon, Yarn.


## Installation

To run Educatsy locally, follow these steps:
- Prerequisites:
```bash
- Node.js
- npm or yarn
- MongoDB
- Express
```
- Clone the repository: git clone 
```bash 
https://github.com/aashcharyakrgupta/Educatsy
                    OR
https://github.com/Deepak-cell311/Educatsy
```
- Install dependencies: 
``` bash
cd server && npm install
           &&
cd client && npm install
```
- Start: 
```bash
cd client
npm start
   &&
cd server
npm start
```
- Open the application in your browser: 
```bash 
https://localhost:3000
```
## API Documentation

- For API documentation Open url:

```bash
https://educatsy.onrender.com/api-docs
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
- Local checks: `cd Backend && npm ci && npm test`, then `cd ../Frontend && npm ci && CI=true npm test -- --watchAll=false --runInBand && CI=true npm run build`. Backend tests mount the actual Express user router with a model double and real bcrypt. Frontend route/component tests use mocked network responses. Neither is evidence of a deployed fix.
- Remaining limitations: no verified email recovery, no backend-issued session/token or server-side course access, no rate-limit policy, no real production MongoDB tests. Browser local storage is convenience UI state only, not authorization. Treat this as a portfolio application, not a hardened production authentication service.
