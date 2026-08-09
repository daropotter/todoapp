# TodoApp - Task Platform MVP

A task management platform with multiple views, custom fields, Inbox workflow, and local-first sync.

## Stack

**Backend:** Go 1.23+, Chi router, sqlc, MariaDB 10.11
**Frontend:** React 18, TypeScript, Vite, Mantine v7, TanStack Query, Dexie.js
**Infrastructure:** Docker Compose, MariaDB in container

## Quick Start

### Prerequisites
- Node.js 18+
- Go 1.23+
- Docker & Docker Compose

### Frontend (dev)
```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

### Database
```bash
docker-compose up -d db
# MariaDB available on localhost:3306
```

### Backend (dev)
```bash
cd backend
go mod tidy
go run ./cmd/server
# API available on http://localhost:8080
```

## Tooling

- `make test-backend` runs the Go test harness
- `cd frontend && npm run lint` runs the frontend ESLint checks
- `cd frontend && npm run test -- --run` runs the Vitest suite
- `cd frontend && npm run build` builds the staging frontend bundle

## CI/CD

> **Not yet configured.** There is no `.github/workflows/` directory yet. The plan
> below is the intended setup, tracked as follow-up work:
>
> - `ci.yml` — run backend tests plus frontend lint, test, and build on pushes and
>   pull requests (and wire it as a required status check on `master`).
> - `staging.yml` — deploy the frontend bundle to GitHub Pages on `master`, copying
>   `index.html` to `404.html` so SPA routes keep working.

## Project Structure

```
todoapp/
├── docs/               # Product spec, architecture, ADRs, API docs
├── backend/
│   ├── cmd/server/     # Entry point
│   ├── internal/       # Config, auth, middleware, handlers, services, repository
│   └── sql/            # Migrations and sqlc queries
├── frontend/
│   └── src/
│       ├── components/ # Reusable UI (layout, common)
│       ├── features/   # Feature modules (auth, inbox, views, settings)
│       ├── types/      # TypeScript types (from DTO spec)
│       ├── utils/      # Helpers (mock data, dates)
│       ├── theme/      # Mantine theme config
│       └── sync/       # Local-first sync (Dexie + TanStack Query)
├── docker-compose.yml
└── Makefile
```

## Current Status

- [x] Email/password authentication wired end to end
- [x] Workflow builder MVP (trigger + action + save + run)
- [x] Project structure and documentation
- [x] Docker Compose with MariaDB
- [x] Backend skeleton (Go, Chi router, all routes stubbed)
- [x] DB schema and migrations
- [x] Frontend with Mantine UI
- [x] Sidebar navigation with views and projects
- [x] Inbox view with accept/snooze/reject + undo
- [x] List view with search, filters, project grouping
- [x] Board view (Kanban columns by status)
- [x] Schedule view (deadline buckets)
- [x] Table view with search and filters
- [x] Auth pages (Login, Register)
- [x] Settings page
- [ ] Backend implementation (remaining CRUD and business logic)
- [ ] Local-first sync (Dexie + push/pull)
- [ ] Drag & drop (dnd-kit)
- [ ] Inbox rules engine
- [ ] Google OAuth
- [ ] E2E tests

## Slopco MVP Core Loop

The current MVP focus is the automation builder flow:

1. User signs up or signs in.
2. User creates a workflow with one trigger and one action step.
3. User saves the workflow.
4. User runs it manually and gets a completed execution result.
