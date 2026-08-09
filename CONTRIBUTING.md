# Contributing to TodoApp

TodoApp is in active implementation. This guide describes how we build it, so
changes stay small, tested, and consistent. For the product model and target
architecture, read [`docs/`](docs/). For the invariants and repo map, read
[`AGENTS.md`](AGENTS.md).

## Prerequisites

- **Go 1.23+**, **Node.js 18+**, **Docker & Docker Compose**.

Common commands (see the [`Makefile`](Makefile)):

```bash
make dev             # db + backend + frontend
make test-backend    # cd backend && go test ./...
make test-frontend   # cd frontend && npm test
make build-backend   # build backend binary into bin/
make build-frontend  # build frontend
make migrate-up      # apply DB migrations
```

## The loop: small, tested steps

Every change is a small, self-contained increment:

1. **Outcome** — decide what should observably work.
2. **Tests** — add or update tests for the change; run them.
3. **Implementation** — write code until the tests are green.
4. **Pull request** — one increment per PR; review happens on the PR.

Keep `cmd/server/main.go` thin — put logic under `backend/internal/`. When a
change touches schema or API behavior, update every layer in the same PR (DB
migration, backend DTO/handler, `docs/endpoints.md`, and the frontend API client
and types).

## Pull requests

- **Never commit to `master`.** Branch first. Branch names are low-significance
  (`<type>/<slug>`, e.g. `feat/tasks-db-persistence`, `fix/auth-refresh-race`);
  the meaning lives in the PR description.
- **Every change lands through a PR.** No direct pushes to `master`. While this is a
  solo repo, self-merge without an approving review is fine; once there is a second
  maintainer we require one approving review before merge. Green CI is required once
  CI exists.
- **Conventional Commits** for commit messages and PR titles (`feat:`, `fix:`,
  `docs:`, `refactor:`, `test:`, `build:`, `chore:` …).
- **English** for code and code comments; product docs and specs (`docs/`) may be
  in Polish (see [`AGENTS.md`](AGENTS.md)).
- **CI must be green** before merge (backend `go test`; frontend lint + test +
  build).

### PR description template

```markdown
## Goal

<Which change this is and the outcome it targets — the observable behaviour that
should work after merge. Reference the relevant docs/spec section.>

## What changed

<Bullet list of concrete changes, grouped by layer (backend / frontend / docs /
db) when it helps.>

## Verification

<How a reviewer can confirm it works: commands run, tests added, manual steps.>

## Risks

<What could go wrong, migrations involved, follow-ups deferred.>

## Model Used

<AI model that produced or assisted with the change (provider, exact model ID,
context window). Write "None — human-authored" if no AI was used.>
```

## Style

- Match the surrounding code — its naming, comment density, and idioms.
- Keep contracts synchronized across `docs/`, backend, and frontend.
- Do not downgrade the docs to match a partial implementation — move the code
  toward the docs and update both (see [`AGENTS.md`](AGENTS.md)).
