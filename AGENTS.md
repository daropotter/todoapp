# AGENTS.md

Shared context for AI agents (and humans) working on **TodoApp**. Keep it short;
detail lives in [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`docs/`](docs/). This
file records the invariants and the way we work, so any contributor starts with
the same context.

TodoApp is a task-management platform with multiple views (List, Board, Table,
Schedule), custom fields, an Inbox workflow, and local-first sync. Read
[`docs/spec.md`](docs/spec.md) and [`docs/arch.md`](docs/arch.md) for the product
and system model before changing behavior.

## Stack

- **Backend:** Go 1.23+, Chi router, sqlc, MariaDB 10.11 (`backend/`).
- **Frontend:** React 18, TypeScript, Vite, Mantine v7, TanStack Query, Dexie.js
  (`frontend/`).
- **Infra:** Docker Compose (MariaDB in a container).

## Docs are the target architecture — do not downgrade them

[`docs/`](docs/) describes where the system is going, not only where it is today.
The current backend is an in-memory MVP; the docs already specify the sqlc +
MariaDB target and the full endpoint surface. **We move the code toward the docs,
never the docs down to the code.** When you close a gap, update both. Prefer
additive edits to `spec.md` / `arch.md` / `adr.md`; do not replace strategic docs
wholesale unless asked.

- [`docs/spec.md`](docs/spec.md) — product spec.
- [`docs/arch.md`](docs/arch.md) — system architecture.
- [`docs/adr.md`](docs/adr.md) — architecture decision records.
- [`docs/endpoints.md`](docs/endpoints.md) — REST API contract.
- [`docs/dto.ts`](docs/dto.ts) — shared DTO shapes.

## Invariants (do not violate)

- **Keep contracts synchronized.** A change to schema or API behavior updates every
  impacted layer in the same PR: DB migrations, backend DTOs/handlers, the endpoint
  docs, and the frontend API client (`frontend/src/api/`) and types.
- **Keep `cmd/server/main.go` thin.** Business logic belongs under
  `backend/internal/` (`auth`, `config`, `handler`, `middleware`, `repository`,
  `service`), not in the entrypoint.
- **Auth is required on protected routes.** Every non-public endpoint enforces the
  bearer-token middleware; return consistent HTTP errors (`400/401/403/404/409/422/500/501`).
- **Nothing is created silently.** A missing entity is a fast, precise error, not an
  implicit insert.
- **API base path is `/api/v1`.** The frontend reads it from `VITE_API_URL`.

## How we work

- **Small steps, one logical change per pull request.** Define the outcome, write or
  update tests, implement until green.
- **Never commit directly to `master`.** Branch (`<type>/<slug>`), open a PR; the PR
  description carries the meaning. Every change lands through a PR. While this is a
  solo repo, self-merge without an approving review is fine; once there is a second
  maintainer we require one approving review before merge.
- **Conventional Commits** for commit messages and PR titles (`feat:`, `fix:`,
  `docs:`, `refactor:`, `test:`, `build:`, `chore:` …).
- **English** for code and code comments. Product docs and specs (`docs/`, SQL
  migration comments) may be written in **Polish** — it is the working language of
  this project and the source-of-truth docs are already Polish.
- **CI must be green** before merge (backend `go test`, frontend lint + test + build).

Full workflow and the PR description template: [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Verification before hand-off

Run the smallest relevant check first; run the full set before a PR-ready hand-off:

```bash
make test-backend      # cd backend && go test ./...
make test-frontend     # cd frontend && npm test
make build-backend     # cd backend && go build -o bin/server ./cmd/server
make build-frontend    # cd frontend && npm run build
make lint-backend      # golangci-lint run
make lint-frontend     # npm run lint
```

If anything cannot be run, say so explicitly in the PR and explain why.

## Where things are

- [`docs/`](docs/) — product spec and target architecture.
- [`backend/`](backend/) — Go API (`cmd/server` thin, logic in `internal/`, SQL in
  `sql/`).
- [`frontend/`](frontend/) — React app (`features/`, `components/`, `api/`).
