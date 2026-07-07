# Real QA Scenario — Full-Stack E2E Testing Project

A three-tier user management application with a complete, realistic QA flow: a React frontend, a Node.js REST API, a PostgreSQL database, Playwright end-to-end tests, everything containerized with Docker Compose, and a GitHub Actions pipeline that runs the E2E tests automatically on every push and pull request.

The original assignment brief is included at [`docs/assignment.pdf`](docs/assignment.pdf). For a guided tour through every layer, see [Following the project step by step](#following-the-project-step-by-step).

## What the QA flow verifies

- The frontend renders and reacts to user input correctly
- The backend API responds and validates data
- The database stores and returns data
- The E2E test passes across the whole stack (browser → frontend → backend → database)
- The CI pipeline runs the tests automatically on every change

## Architecture

```
 ┌───────────┐      ┌────────────┐      ┌────────────┐      ┌──────────────┐
 │  Browser  │ ───► │  Frontend  │ ───► │  Backend   │ ───► │   Database   │
 │(Playwright)│      │ React+Vite │      │ Node/Expr. │      │  PostgreSQL  │
 └───────────┘      │  port 5173 │      │  port 3000 │      │  port 5432   │
                    └────────────┘      └────────────┘      └──────────────┘
```

The frontend calls `/api/users`; the Vite dev server proxies those requests to the backend, which reads and writes the `users` table in PostgreSQL. Playwright drives a real browser against the frontend, so a passing test proves the entire chain works.

## Project structure

```
real-qa-scenario/
├── backend/                # Node.js + Express REST API
│   ├── server.js           # Endpoints, validation, DB retry logic
│   ├── package.json
│   └── Dockerfile
├── frontend/               # React 18 + Vite single-page app
│   ├── src/
│   │   ├── App.jsx         # Users list, input field, add button
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js      # Dev server + /api proxy to the backend
│   ├── package.json
│   └── Dockerfile
├── tests/                  # Playwright end-to-end tests
│   ├── e2e.spec.js         # Positive and negative scenarios
│   ├── playwright.config.js
│   ├── package.json
│   └── Dockerfile
├── .github/workflows/
│   └── e2e.yml             # CI pipeline (GitHub Actions)
├── docker-compose.yml      # Orchestrates db, backend, frontend, tests
├── .env                    # Database configuration
└── README.md
```

## Tech stack

| Layer     | Technology                  |
| --------- | --------------------------- |
| Frontend  | React 18, Vite              |
| Backend   | Node.js, Express 4, pg 8    |
| Database  | PostgreSQL 16               |
| E2E tests | Playwright                  |
| Infra     | Docker, Docker Compose      |
| CI        | GitHub Actions              |

## API

| Method | Endpoint  | Description                                | Responses                       |
| ------ | --------- | ------------------------------------------ | ------------------------------- |
| GET    | `/users`  | Returns all users, ordered by id           | `200` JSON array                |
| POST   | `/users`  | Creates a user; body: `{ "name": "..." }`  | `201` created, `400` empty name |
| GET    | `/health` | Liveness check incl. database connectivity | `200` ok, `503` DB unavailable  |

## Running the whole stack

Prerequisite: Docker Desktop (or any Docker Engine with the Compose plugin).

```bash
# Start database, backend and frontend
docker compose up -d --build db backend frontend

# Open the app
# http://localhost:5173
```

### Running the E2E tests

```bash
docker compose run --rm tests
```

The tests service is behind a Compose profile so that `docker compose up` starts only the application; tests run on demand. Results are printed to the terminal, and the detailed HTML report is written to `tests/playwright-report/` — open `tests/playwright-report/index.html` in a browser to inspect every test step and replay traces of failed runs.

### Stopping everything

```bash
docker compose down -v
```

## Running locally without Docker

You need Node.js 20+ and a local PostgreSQL, or just the database from Compose:

```bash
docker compose up -d db          # database only
cd backend  && npm install && DB_HOST=localhost npm start
cd frontend && npm install && npm start
cd tests    && npm install && npx playwright install chromium
BASE_URL=http://localhost:5173 npx playwright test
```

(On Windows PowerShell set variables with `$env:DB_HOST="localhost"` / `$env:BASE_URL="http://localhost:5173"` before the command.)

### Watching the tests in a real browser (headed mode)

By default Playwright runs headless. To actually watch the browser type the name, click the button and verify the list — useful for demos — keep the Docker stack running and execute the tests locally in headed mode:

```powershell
cd tests
npm install
npx playwright install chromium
$env:BASE_URL="http://localhost:5173"
npx playwright test --headed
```

A Chromium window opens and performs every test step visibly. Add `--debug` instead of `--headed` to step through the test one action at a time with the Playwright inspector.

## Troubleshooting

**`npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system`** — Windows PowerShell blocks the `npm`/`npx` launcher scripts under its default execution policy. Allow locally-created scripts once for your user account:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Alternatively, call `npm.cmd` / `npx.cmd` instead of `npm` / `npx` to bypass the PowerShell launchers entirely.

**Frontend answers with `403 Forbidden` inside the Docker network** — Vite only accepts known `Host` headers. The service name is already whitelisted via `allowedHosts: ["frontend"]` in `frontend/vite.config.js`; if you rename the Compose service, update that list to match.

**Tests fail immediately after `docker compose up`** — the stack gates startup order with healthchecks (database → backend → frontend), so give the first start a few extra seconds or re-run `docker compose run --rm tests`; the suite also retries each failed test once on its own.

## Following the project step by step

Each layer can be started and verified on its own, in the same order the system was built. All commands run from the project root; on Windows PowerShell use `curl.exe` instead of `curl`.

### Step 1 — Database (PostgreSQL)

```bash
docker compose up -d db
```

Compose reads `.env` and provisions the `usersdb` database with the `app` user. Verify it is accepting connections:

```bash
docker compose exec db pg_isready -U app -d usersdb
```

The `users` table does not exist yet — the backend creates it on startup, which is exactly what the next step verifies.

### Step 2 — Backend (Node.js + Express)

```bash
docker compose up -d --build backend
```

`backend/server.js` connects to the database using the `DB_*` variables from `.env`, creates the `users` table if missing (retrying while PostgreSQL boots), and exposes the API. Verify each endpoint:

```bash
curl http://localhost:3000/health
# {"status":"ok"}

curl -X POST http://localhost:3000/users -H "content-type: application/json" -d '{"name":"Marko"}'
# {"id":1,"name":"Marko"}

curl http://localhost:3000/users
# [{"id":1,"name":"Marko"}]

curl -X POST http://localhost:3000/users -H "content-type: application/json" -d '{"name":""}'
# {"error":"Name is required"}  (HTTP 400 — the negative scenario)
```

### Step 3 — Frontend (React + Vite)

```bash
docker compose up -d --build frontend
```

`frontend/src/App.jsx` keeps the users list and the input value in `useState`, loads existing users on mount with `useEffect`, and sends new ones with `fetch("/api/users")`; the Vite dev server proxies `/api/*` to the backend. Verify by hand: open <http://localhost:5173>, add a name, then reload the page — the name must come back from the database, not from component state.

### Step 4 — End-to-end tests (Playwright)

```bash
docker compose run --rm tests
```

`tests/e2e.spec.js` does exactly what a human tester would: open the page, type a name, click the button, and assert the name appears in the list — plus the negative scenario (empty input) and a persistence check across reload. A passing run proves the whole chain: browser → frontend → backend → database.

### Step 5 — CI pipeline (GitHub Actions)

Push any commit (or open a pull request):

```bash
git commit -am "Some change" && git push
```

GitHub Actions picks it up automatically, builds the identical containers on a clean runner, and executes the same test suite. The result is visible in the repository's **Actions** tab — green means every layer still works together.

### The complete QA flow

1. A developer implements a feature
2. The change is pushed / a pull request is opened
3. The CI pipeline starts automatically
4. Docker Compose builds the entire system from scratch
5. Playwright simulates a real user against the running system
6. The result gates the change: green = safe to merge, red = a report with traces explains what broke

## Test scenarios

### Positive

| Test       | Steps                                        | Expected result                    |
| ---------- | -------------------------------------------- | ---------------------------------- |
| Add user   | Open page → type a name → click **Add user** | The name appears in the users list |
| Persistence| Add a user → reload the page                 | The user is still listed (comes back from the database, not from React state) |

### Negative

| Test        | Steps                                | Expected result                                    |
| ----------- | ------------------------------------ | -------------------------------------------------- |
| Empty input | Click **Add user** with empty input  | API returns `400`, UI shows "Name is required", no list item is added |

Other failure modes covered by the design rather than by a dedicated test:

- **Slow backend** — Compose healthchecks gate startup order (`depends_on: condition: service_healthy`), and Playwright's auto-waiting assertions plus one retry absorb slow responses.
- **Database error** — the backend catches query failures and returns `500` with a JSON error instead of crashing; `/health` reports `503` while the DB is unreachable.

## Test stability

Real E2E suites fail most often for environmental reasons, so several guards are built in:

1. **Healthchecks** — `db` must pass `pg_isready`, `backend` must answer `/health`, and `frontend` must serve the page before the next service starts.
2. **Connection retry** — the backend retries its initial database connection (15 attempts, 2 s apart) instead of crashing if PostgreSQL is still booting.
3. **Playwright retries + tracing** — each test gets one retry, and a trace is recorded on the first retry for debugging.
4. **Unique test data** — every test generates a unique name, so runs never collide with data from previous runs.

## CI pipeline

`.github/workflows/e2e.yml` runs on every **push** and **pull request**:

1. **Checkout code**
2. **Start the application stack** — `docker compose up -d --build db backend frontend`
3. **Run end-to-end tests** — `docker compose run --rm tests`
4. **Upload test report** — the Playwright HTML report is stored as a build artifact when tests fail
5. **Stop containers** — `docker compose down -v`, always, even after a failure

This gives automatic verification of every change, fast feedback on broken builds, a consistent environment identical to local Docker runs, and a shared quality gate for team collaboration.

## Possible upgrades

- **Features**: login form, deleting users, editing users
- **Tests**: more scenarios, parallel execution, richer reporting
- **CI/CD**: report artifacts on every run, failure notifications, security scanning
