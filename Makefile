.PHONY: dev dev-db dev-backend dev-frontend build test lint migrate

# Development
dev: dev-db dev-backend dev-frontend

dev-db:
	docker-compose up -d db

dev-backend:
	cd backend && go run ./cmd/server

dev-frontend:
	cd frontend && npm run dev

# Build
build-backend:
	cd backend && go build -o bin/server ./cmd/server

build-frontend:
	cd frontend && npm run build

# Test
test-backend:
	cd backend && go test ./...

test-frontend:
	cd frontend && npm test

# Lint
lint-backend:
	cd backend && golangci-lint run

lint-frontend:
	cd frontend && npm run lint

# Database
migrate-up:
	cd backend && go run ./cmd/migrate up

migrate-down:
	cd backend && go run ./cmd/migrate down
