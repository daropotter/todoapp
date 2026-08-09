# Plan refactoru backendu (`main.go` → warstwy)

**Data:** 2026-08-09
**Status:** Proposed
**Kontekst:** [`docs/arch.md`](../arch.md) §2–3 (docelowy layout warstwowy i DI),
[`docs/endpoints.md`](../endpoints.md) (kontrakt API).

---

## 1. Cel i zasada

Obecny backend to jeden plik `backend/cmd/server/main.go` (~1350 linii, całość w
`package main`): router, handlery, „store" in-memory, mapowania DTO, walidacja i
kryptografia w jednym miejscu. Katalogi `internal/{config,auth,middleware,handler,
service,repository}` są puste.

**Zasada refactoru: zachowujemy zachowanie, wprowadzamy szwy.** Rozbijamy `main.go`
na warstwy z `arch.md` §2, a store in-memory chowamy za interfejsem
`repository.Store`. Dzięki temu późniejsze wejście na MariaDB/sqlc = podmiana
jednej implementacji repozytorium, bez dotykania handlerów i serwisów.

Docsy pozostają celem — **kod idzie do docsów, nie docsy do kodu.**

---

## 2. Diagnoza

### Strukturalne (naprawia je czysty refactor)

1. **Wszystko w `package main`** — brak podziału na warstwy; `internal/*` puste.
2. **Mylące nazwy**: `authStore` / `authState` / `app` trzymają userów, workflowy
   *i* taski — to nie jest „auth".
3. **Boilerplate ×12**: każdy handler powtarza
   `user, ok := r.Context().Value(userContextKey).(*userRecord); if !ok {...}`.
   Prosi się o helper `userFromContext(r)`.
4. **`errConflict = "email already exists"`** użyty jednocześnie do kolizji e-maila
   i do version-mismatch tasków/workflowów → mylący komunikat.
5. **Ad-hoc błędy** (`writeError` + surowe stringi) zamiast typu `AppError`
   z predefiniowanymi błędami (`arch.md` §3.4).
6. **Konfiguracja hardcoded** (CORS `localhost:5173`, tylko `PORT` z env) — docs
   chcą `internal/config` (caarlos0/env).
7. Brak **graceful shutdown** serwera HTTP.

### Realne bugi / bezpieczeństwo (osobne PR-y — zmieniają zachowanie)

8. 🔴 **Hasła = goły SHA-256** (`hashSecret`), bez soli. Docelowo **bcrypt**
   (`arch.md` §1). Realna dziura bezpieczeństwa.
9. 🔴 **Access token trzymany plaintextem** w tabeli refresh-tokenów i skanowany
   liniowo (`userByAccessToken`). Docelowo **JWT** (golang-jwt), walidacja
   bezstanowa.
10. 🟠 **Bug w `createTask`**: `FieldValues` doklejane są do lokalnej kopii taska
    *po* `append` do state i *po* `persistLocked` — do store'a nigdy nie trafiają.
    `POST /tasks` zwróci pola, ale `GET /tasks/{id}/fields` odda puste. Własny mały
    PR z testem regresji.
11. 🟠 „ULID" to `id_%x` z randomu — niesortowalny. Docelowo `oklog/ulid`.

---

## 3. Docelowy layout (z `arch.md` §2)

```
backend/
├── cmd/server/main.go        # cienkie wiring (DI) + graceful shutdown
└── internal/
    ├── config/               # env parsing (caarlos0/env)
    ├── httpx/                # AppError, writeJSON/writeError, decodeJSON
    ├── auth/                 # hashowanie haseł, JWT (docelowo)
    ├── middleware/           # auth middleware + userFromContext
    ├── handler/              # thin HTTP handlery per domena (DI)
    ├── service/              # logika biznesowa + walidacja
    ├── repository/           # Store (interfejs) + impl. (in-memory → sqlc)
    └── dto/                  # DTO request/response (już istnieje)
```

---

## 4. Sekwencja PR-ów (małe, „one logical change")

| PR | Zakres | Ryzyko | Zmiana zachowania |
|----|--------|--------|-------------------|
| **1** | `internal/httpx` (`AppError` + `writeJSON`/`writeError`/`decodeJSON`) + `internal/config` (env) | niskie | nie |
| **2** | `repository.Store` (interfejs) + impl. in-memory przeniesiona do `internal/repository`, podzielona per domena (users/tokens/tasks/workflows) | średnie | nie |
| **3** | `internal/service` — `AuthService`, `TaskService`, `WorkflowService` (logika + walidacja) | średnie | nie |
| **4** | `internal/handler` (thin, DI) + `internal/middleware` (auth + `userFromContext`); `cmd/server/main.go` → cienkie wiring + graceful shutdown | średnie | nie |
| **5** | 🟠 fix bug `createTask` field-values + test regresji | niskie | tak (fix) |
| **6** | ✅ 🔴 bcrypt zamiast SHA-256 + rate limit logowania — **zrobione** (PR #3, przyspieszone przed refactorem, bo krytyczne). **Bez migracji formatu hasha**: brak danych produkcyjnych, więc stare hashe SHA-256 nie są konwertowane (login je odrzuca) — decyzja udokumentowana w PR #3. | niskie | tak |
| **7** | 🔴 JWT access token (golang-jwt), stateless middleware | średnie | tak |
| **8** | `oklog/ulid` + `go-playground/validator` | niskie | częściowo |

Po PR 1–4 `main.go` schodzi z ~1350 linii do cienkiego entrypointu; każdy krok
trzyma `go test ./...` na zielono. PR 5–8 domykają backend do specu — osobno, bo
świadomie zmieniają zachowanie i wymagają własnego review.

**Kolejność / zależności:** refactor startuje po zmerdżowaniu inicjalnego PR
(kod na `master`). Branche: `refactor/backend-layering-01-httpx`, `-02-repository`,
itd., każdy od `master`, każdy przez review (branch protection na `master`).

---

## 5. Definicja ukończenia (dla PR-ów 1–4)

- `main.go` zawiera wyłącznie: wczytanie configu, złożenie zależności (DI), setup
  routera, start + graceful shutdown.
- Logika biznesowa w `internal/service`, dostęp do danych za `repository.Store`.
- Zero zmian w kontrakcie API (`endpoints.md`) — te same ścieżki, kody i odpowiedzi.
- `go test ./...`, `go vet ./...`, `make build-backend` zielone.
