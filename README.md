# AlgoYudh

A multiplayer coding race and live quiz platform for up to four players per room.

This is a portfolio project that runs locally. It is not deployed.

## Features

- **Coding Arena:** players get the same problem, and the earliest correct submission wins. Python, C++ and Java.
- **Quiz Arena:** server-paced questions. A correct answer scores 1000 minus 10 for each whole second taken.
- **Rooms:** public or private, joined by link or six-character code, with host approval.
- **Accounts:** profiles, activity history, statistics and achievements.
- **Chat:** community chat and in-room chat in the coding arena.
- **Themes:** Dark and Light.

## Tech stack

React 19, Vite 8, React Router 7, Monaco Editor, Node.js, Express 5, Socket.IO, MongoDB (Mongoose) and Docker.

## Run it locally

You need Node.js 22, Docker and a MongoDB database. On Windows, use WSL2.

```bash
docker pull python:3.12-alpine
docker pull gcc:14
docker pull eclipse-temurin:21-jdk

cd server
npm ci
cp .env.example .env   # then edit it
npm run seed           # sample coding problems
npm run seed:quiz      # sample quizzes
npm run dev
```

In a second terminal:

```bash
cd client
npm ci
cp .env.example .env
npm run dev
```

Open http://localhost:5173.

## Configuration

| File | Variable | Purpose |
| --- | --- | --- |
| server/.env | `MONGODB_URI` | Database connection string |
| server/.env | `JWT_SECRET` | Random string of at least 32 characters |
| server/.env | `ALLOWED_ORIGINS` | Frontend origin, `http://localhost:5173` locally |
| server/.env | `PORT` | Backend port, `4000` by default |
| server/.env | `RUNNER` | `docker` (default) or `off` |
| server/.env | `TURNSTILE_SECRET` | CAPTCHA secret, optional in development |
| client/.env | `VITE_API_URL` | Backend URL |
| client/.env | `VITE_TURNSTILE_SITE_KEY` | CAPTCHA site key, optional in development |

## Content

The full problem and question bank is not in this repository, because it contains hidden tests and reference solutions. The seed scripts load a small sample set. `npm run import:content` and `npm run validate:content` need the private JSON files.

## Tests

```bash
cd server
npm test
```

Docker tests are skipped if Docker is not running, and content tests are skipped without the private JSON files. The frontend has no automated tests yet.

## Security

- Submitted code runs in containers with no network, a read-only filesystem, dropped capabilities, and CPU, memory, process, time and output limits.
- Hidden test cases and reference solutions are not sent to players.
- Hashed passwords, rotating refresh sessions, login lockout, rate limits, security headers and Turnstile CAPTCHA.

The project has not had an independent security review. A user who can run Docker has root-level access to the host, so do not host it publicly on a machine that holds anything else.

## Limitations

- No email verification.
- Peak memory is not measured in Docker mode.
- Code analysis and complexity figures are estimates from static checks.
