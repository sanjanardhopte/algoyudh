# AlgoYudh

[![ci](https://github.com/sanjanardhopte/algoyudh/actions/workflows/ci.yml/badge.svg)](https://github.com/sanjanardhopte/algoyudh/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Code. Quiz. Compete.** A real-time multiplayer platform where up to four players race on coding problems or battle through live quizzes. Submitted code runs inside isolated Docker containers.

**Live demo:** https://algoyudh.onrender.com

Code execution is turned off in the live demo, so Run and Submit work only when you run the project locally with Docker. The demo runs on a free instance, so the first visit can take about a minute to load.

![Home page, dark theme](docs/screenshots/home-dark.png)

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Testing](#testing)
- [Security](#security)
- [Project structure](#project-structure)
- [Limitations and roadmap](#limitations-and-roadmap)

## Features

### Coding Arena
- Up to four players get the same random problem after a synchronized countdown.
- Solutions in Python, C++ or Java, with separate **Run samples** and **Submit** actions.
- The earliest correct submission wins. Runtime and complexity never decide the result.
- Leaderboard and individual code analysis after each round.

### Quiz Arena
- Server-paced questions: multiple choice, true/false, predict the output, fill in the blank, fix the code and arrange in order.
- A correct answer scores `1000 - 10 x whole seconds taken`. Wrong or missing answers score 0.
- A reveal after every question and a detailed review at the end.

### Platform
- Public and private rooms, joined by link or six-character code, with host approval.
- Accounts with profiles, activity history, streaks and achievements.
- Community chat, plus room chat in the Coding Arena.
- Dark and Light themes.

## Screenshots

### Home, light theme
![Home page, light theme](docs/screenshots/home-light.png)

### Multiplayer lobby
![Multiplayer lobby](docs/screenshots/multiplayer-room.png)

### Coding race
![Coding arena](docs/screenshots/coding-arena.png)

### Submission results
![Code submission](docs/screenshots/code-submission.png)

### Room chat
![Chat in the coding arena](docs/screenshots/chat-coding-arena.png)

### Quiz Arena
![Quiz arena](docs/screenshots/quiz-arena.png)

### Quiz leaderboard
![Quiz leaderboard](docs/screenshots/leaderboard-quiz-arena.png)

### Leaderboard and community chat
![Leaderboard and community chat](docs/screenshots/leaderboard-community-chat.png)

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, Monaco Editor |
| Backend | Node.js, Express 5, Socket.IO |
| Database | MongoDB with Mongoose |
| Code execution | Docker |
| Authentication | JWT, rotating refresh sessions, scrypt, Cloudflare Turnstile |
| CI | GitHub Actions, Dependabot |

## Architecture

```mermaid
flowchart LR
  B["React client"] -- "REST" --> S["Express server"]
  B <-- "Socket.IO" --> S
  S --> DB[("MongoDB")]
  S --> D["Docker runner"]
```

The server is authoritative: it decides player identity, timers, scores and winners. The client only displays them.

## Getting started

### Prerequisites

- Node.js 22
- Docker (on Windows, Docker Desktop with WSL2)
- A MongoDB database, local or Atlas

### Installation

```bash
git clone https://github.com/sanjanardhopte/algoyudh.git
cd algoyudh

docker pull python:3.12-alpine
docker pull gcc:14
docker pull eclipse-temurin:21-jdk
```

Start the server:

```bash
cd server
npm ci
cp .env.example .env   # then edit it
npm run seed           # sample coding problems
npm run seed:quiz      # sample quizzes
npm run dev
```

Start the client in a second terminal:

```bash
cd client
npm ci
cp .env.example .env
npm run dev
```

Open http://localhost:5173. To try a multiplayer game on one computer, use a normal window and a private window with different accounts.

## Configuration

| File | Variable | Purpose |
| --- | --- | --- |
| server/.env | `MONGODB_URI` | Database connection string |
| server/.env | `JWT_SECRET` | Random string of at least 32 characters |
| server/.env | `ALLOWED_ORIGINS` | Frontend origin, `http://localhost:5173` locally |
| server/.env | `PORT` | Backend port, `4000` by default |
| server/.env | `RUNNER` | `docker` (default) or `off` |
| server/.env | `DOCKER_CONCURRENCY` | Submissions judged at once, `2` by default |
| server/.env | `TURNSTILE_SECRET` | CAPTCHA secret, optional in development |
| server/.env | `TRUST_PROXY` | Only needed behind a reverse proxy |
| client/.env | `VITE_API_URL` | Backend URL |
| client/.env | `VITE_TURNSTILE_SITE_KEY` | CAPTCHA site key, optional in development |

## Testing

```bash
cd server
npm test
```

The suite has 34 tests covering authentication, quiz scoring and answer secrecy, content validation and the Docker sandbox. Docker tests need Docker running. Content tests need the private question bank, so they are skipped in a public clone and in CI. The frontend has no automated tests yet; CI checks that it builds.

### Question bank

The full bank of problems and questions is not included, because it contains hidden tests and reference solutions. The seed scripts load a small sample set. `npm run import:content` and `npm run validate:content` need the private JSON files.

## Security

**Code execution.** Each run happens in a container with no network, a read-only filesystem, a non-root user, all capabilities dropped, `no-new-privileges`, and CPU, memory, process, time and output limits.

**Application.** Hashed passwords and refresh tokens, session rotation, login lockout, API and socket rate limits, security headers, origin checks and Turnstile CAPTCHA. Hidden test cases are never sent to players.

The project has not had an independent security review. Access to Docker is equivalent to root access on the host, so do not expose it publicly on a machine that holds anything else.

## Project structure

```text
algoyudh/
├── client/src/
│   ├── components/   # arena, quiz, results and layout UI
│   ├── context/      # authentication state
│   ├── hooks/        # sockets, timers, theme
│   └── pages/
├── server/
│   ├── auth/         # passwords, tokens, CAPTCHA
│   ├── models/       # Mongoose schemas
│   ├── quiz/         # quiz engine and scoring
│   ├── routes/       # REST API
│   ├── services/     # match and room logic
│   ├── sockets/      # real-time events
│   └── runner.docker.js
└── .github/          # CI and Dependabot
```

## Limitations and roadmap

- Email verification
- Frontend automated tests
- Room chat inside quiz lobbies
- Peak memory measurement in Docker mode (not measured today)
- Code analysis and complexity figures are estimates from static checks
- Code execution in the live demo, which needs a separate judge service on a host with Docker

## License

Released under the [MIT License](LICENSE).
