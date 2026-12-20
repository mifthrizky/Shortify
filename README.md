# Shortify

Shortify turns long URLs into shareable short links and shows how they perform. Guests can shorten a link without signing in; an account unlocks link management and click analytics.

## Screenshots

The screenshots use fictional demo data rendered in the app. They contain no real visitor information.

### Landing page

![Shortify landing page](docs/screenshots/landing.png)

### Link dashboard

![Shortify link dashboard](docs/screenshots/dashboard.png)

### Click analytics

![Shortify click analytics](docs/screenshots/analytics.png)

## Features

- Create public short links, with optional custom aliases.
- Manage, search, activate, and delete links from an account dashboard.
- View daily clicks, referrers, recent activity, and estimated unique visitors.
- Redirect with HTTP 302 and record clicks in the background.
- No tracking cookies; raw visitor IP addresses are not stored.

## Tech stack

| Area               | Technologies                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------- |
| Frontend           | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Recharts, Lucide |
| Backend            | Node.js, Express 5, TypeScript, Zod, JWT, bcryptjs                                          |
| Database           | PostgreSQL, Drizzle ORM, Drizzle Kit                                                        |
| Quality            | Vitest, Supertest, ESLint, Prettier, GitHub Actions                                         |
| Screenshot capture | Playwright (development dependency)                                                         |

In development, Vite serves the frontend on port `5173` and proxies `/api` calls to Express on `3000`. In production, Express serves the built frontend, REST API, and short-link redirects from one service.

## Setup

### Requirements

- Node.js 20 or newer and npm
- PostgreSQL 15 or newer, local or hosted

### 1. Install dependencies

```bash
npm ci
```

### 2. Create databases

Create a PostgreSQL database named `shortify_dev`. Create a separate `shortify_test` database if you plan to run integration tests.

### 3. Configure environment

Copy `.env.example` to `.env` in the project root (`Copy-Item .env.example .env` in PowerShell, or `cp .env.example .env` on macOS/Linux). Set your database URL and secrets. The required settings are:

- `NODE_ENV=development`
- `DATABASE_URL` — PostgreSQL connection string for `shortify_dev`
- `JWT_SECRET` — at least 32 characters
- `IP_HASH_SECRET` — at least 16 characters
- `BASE_URL=http://localhost:3000`

For tests, set `TEST_DATABASE_URL` to the separate test database. The test setup can fall back to `DATABASE_URL` if it is omitted, so do not run tests against a development or production database. `PORT` defaults to `3000`, and `CLIENT_ORIGIN` defaults to `http://localhost:5173`.

### 4. Migrate and optionally add demo data

```bash
npm run db:migrate
npm run db:seed
```

The seed creates `demo@shortify.local` with password `password123`, plus fictional links and click events. Use it only with a local or dedicated demo database—never production.

### 5. Start the app

```bash
npm run dev
```

- Frontend: <http://localhost:5173>
- API and redirects: <http://localhost:3000>
- Health check: <http://localhost:3000/api/health>

### Production build

```bash
npm run build
npm start
```

`npm start` applies pending migrations and launches the Express service, which serves `client/dist`, `/api/*`, and `/:code` redirects.

## API overview

| Method             | Endpoint                                | Purpose                                        |
| ------------------ | --------------------------------------- | ---------------------------------------------- |
| `POST`             | `/api/auth/register`, `/api/auth/login` | Create an account or receive a JWT             |
| `GET`              | `/api/auth/me`                          | Get the signed-in user                         |
| `POST`             | `/api/links`                            | Create a short link (guest or signed in)       |
| `GET`              | `/api/links`                            | List and search the signed-in user's links     |
| `PATCH` / `DELETE` | `/api/links/:id`                        | Update or remove an owned link                 |
| `GET`              | `/api/links/:id/analytics?days=7`       | Get click analytics for an owned link          |
| `GET`              | `/:code`                                | Redirect to the destination and record a click |

API responses use a `{ "data": ... }` success envelope. Deleting a link also deletes its click events.

## Tests and checks

```bash
npm test                 # Vitest and Supertest; configure TEST_DATABASE_URL
npm run typecheck        # TypeScript checks for server and client
npm run lint             # ESLint
npm run build            # Production build
npm run format:check     # Prettier validation
```

## Privacy and deployment notes

- Visitor IPs are HMAC-SHA256 hashed for unique-visitor estimates; raw IPs are not retained.
- Click events are deleted when their link is deleted. For long-running deployments, consider pruning events older than 90 days.
- For a single-service deployment, use a PostgreSQL provider such as Neon or Supabase and a Node host such as Render or Koyeb. Configure `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `IP_HASH_SECRET`, and the public `BASE_URL`; expose `/api/health` as the health check.
- Keep production secrets private and do not use the demo seed account in a public deployment.
