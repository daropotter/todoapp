# Scaffold Report

## Delivered

- Added repo hygiene with `.gitignore`.
- Added backend containerization in `backend/Dockerfile`.
- Added frontend test configuration with Vitest.
- Added frontend ESLint config (`.eslintrc.cjs`, ESLint 8) with `@typescript-eslint`
  and `react-hooks`, so `npm run lint` runs clean.
- Added a minimal frontend regression test in `frontend/src/features/inbox/InboxPage.test.tsx`.
- Updated `README.md` with local tooling notes.

## Planned (not yet delivered)

- **GitHub Actions workflows** for CI (`ci.yml`) and staging deployment
  (`staging.yml`) in `.github/workflows/` — not created yet.

## Verification

- `go test ./...` in `backend`
- `npm run lint` in `frontend`
- `npm run test -- --run` in `frontend`
- `npm run build` in `frontend`
