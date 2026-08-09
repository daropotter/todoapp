# Scaffold Report

## Delivered

- Added repo hygiene with `.gitignore`.
- Added backend containerization in `backend/Dockerfile`.
- Added frontend test configuration with Vitest.
- Added a minimal frontend regression test in `frontend/src/features/inbox/InboxPage.test.tsx`.
- Updated `README.md` with local tooling notes.

## Planned (not yet delivered)

- **ESLint config** for the frontend — `package.json` has a `lint` script and the
  `eslint` devDependency, but no `.eslintrc.*` / `eslint.config.js` yet, so
  `npm run lint` does not run.
- **GitHub Actions workflows** for CI (`ci.yml`) and staging deployment
  (`staging.yml`) in `.github/workflows/` — not created yet.

## Verification

- `go test ./...` in `backend`
- `npm run test -- --run` in `frontend`
- `npm run build` in `frontend`
- `npm run lint` — once the ESLint config lands (see Planned).
