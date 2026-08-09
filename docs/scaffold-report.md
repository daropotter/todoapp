# Scaffold Report

## Delivered

- Added repo hygiene with `.gitignore`.
- Added backend containerization in `backend/Dockerfile`.
- Added frontend lint and test configuration with ESLint and Vitest.
- Added a minimal frontend regression test in `frontend/src/features/inbox/InboxPage.test.tsx`.
- Added GitHub Actions workflows for CI and staging deployment in `.github/workflows/`.
- Updated `README.md` with local tooling and CI/CD notes.

## Verification

- `go test ./...` in `backend`
- `npm run lint` in `frontend`
- `npm run test -- --run` in `frontend`
- `npm run build` in `frontend`

## Staging Path

- `staging.yml` deploys the built frontend to GitHub Pages from `main`.
- The workflow sets `VITE_BASE_PATH` for a project-pages path and copies `index.html` to `404.html` for SPA routing.
