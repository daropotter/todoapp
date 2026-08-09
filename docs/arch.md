# Architektura implementacji: ToDo / Task Platform (MVP)

**Data:** 2025-12-31
**Status:** Approved

---

## 1. Stack technologiczny

### Backend (Go 1.23+)

| Komponent | Technologia | Uzasadnienie |
|-----------|-------------|--------------|
| Go Version | **1.23+** | Najnowsza stabilna, brak potrzeby kompatybilności wstecznej |
| HTTP Router | **Chi** | Lekki, idiomatyczny, kompatybilny z net/http |
| Database Layer | **sqlc** | Type-safe SQL, generowanie kodu z zapytań |
| Database | **MariaDB 10.11+** | Zgodne ze schematem w `dbschema.sql` |
| Migracje | **golang-migrate** | Standardowe narzędzie, integracja z sqlc |
| JWT | **golang-jwt/jwt/v5** | Najpopularniejsza biblioteka JWT dla Go |
| Walidacja | **go-playground/validator/v10** | Struct validation z tagami |
| ULID | **oklog/ulid** | Sortowalne, unikalne identyfikatory |
| Hasła | **golang.org/x/crypto/bcrypt** | Bezpieczne hashowanie |
| Konfiguracja | **caarlos0/env** | Parsowanie zmiennych środowiskowych |
| Logi | **log/slog** (stdlib Go 1.21+) | Structured logging, zero dependencies |

### Frontend (React + TypeScript)

| Komponent | Technologia | Uzasadnienie |
|-----------|-------------|--------------|
| Build Tool | **Vite** | Szybki dev server, ESBuild |
| UI Framework | **Mantine v7** | Nowoczesna, elastyczna biblioteka komponentów |
| Icons | **Tabler Icons** | Idealnie pasują do Mantine |
| State/Sync | **TanStack Query v5** | Cache, background sync, optimistic updates |
| Routing | **React Router v7** | Standard dla React SPA |
| Forms | **React Hook Form + Zod** | Walidacja z type inference |
| Local Storage | **Dexie.js + dexie-react-hooks** | Offline persistence z reaktywnymi hookami |
| Drag & Drop | **@dnd-kit/core + @dnd-kit/sortable** | Nowoczesna, modułowa, accessibility-first |
| Date/Time | **date-fns** | Lekka, tree-shakeable |

### Infrastruktura

| Komponent | Technologia |
|-----------|-------------|
| Konteneryzacja | Docker + docker-compose |
| Dev DB | MariaDB w kontenerze |
| Reverse Proxy (prod) | Caddy lub nginx |
| Dev ports | Frontend: 5173, Backend: 8080 |

---

## 2. Struktura projektu

```
todoapp/
├── docs/                      # Dokumentacja
│   ├── spec.md
│   ├── adr.md
│   ├── endpoints.md
│   └── arch.md
│
├── backend/
│   ├── cmd/
│   │   └── server/
│   │       └── main.go        # Entry point
│   │
│   ├── internal/
│   │   ├── config/            # Konfiguracja (env parsing)
│   │   │   └── config.go
│   │   │
│   │   ├── auth/              # JWT, password hashing, Google OAuth
│   │   │   ├── jwt.go
│   │   │   ├── password.go
│   │   │   └── google.go
│   │   │
│   │   ├── middleware/        # Chi middleware
│   │   │   ├── auth.go        # JWT validation
│   │   │   ├── workspace.go   # Workspace membership check
│   │   │   ├── logging.go
│   │   │   └── recovery.go
│   │   │
│   │   ├── handler/           # HTTP handlers (per domain)
│   │   │   ├── auth.go
│   │   │   ├── user.go
│   │   │   ├── workspace.go
│   │   │   ├── project.go
│   │   │   ├── task.go
│   │   │   ├── inbox.go
│   │   │   ├── view.go
│   │   │   ├── rule.go
│   │   │   └── sync.go
│   │   │
│   │   ├── service/           # Business logic
│   │   │   ├── auth.go
│   │   │   ├── user.go
│   │   │   ├── workspace.go
│   │   │   ├── project.go
│   │   │   ├── task.go
│   │   │   ├── inbox.go
│   │   │   ├── view.go
│   │   │   ├── rule.go
│   │   │   └── sync.go
│   │   │
│   │   ├── repository/        # sqlc generated + custom queries
│   │   │   ├── db.go          # sqlc DBTX interface
│   │   │   ├── models.go      # sqlc generated structs
│   │   │   ├── queries.sql.go # sqlc generated
│   │   │   └── tx.go          # Transaction helper
│   │   │
│   │   └── dto/               # Request/Response DTOs
│   │       └── dto.go         # (przeniesione z root)
│   │
│   ├── sql/
│   │   ├── migrations/        # golang-migrate migrations
│   │   │   ├── 001_init.up.sql
│   │   │   └── 001_init.down.sql
│   │   │
│   │   └── queries/           # sqlc query files
│   │       ├── users.sql
│   │       ├── workspaces.sql
│   │       ├── projects.sql
│   │       ├── tasks.sql
│   │       ├── views.sql
│   │       └── rules.sql
│   │
│   ├── sqlc.yaml              # sqlc configuration
│   ├── go.mod
│   └── go.sum
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx           # Entry point
│   │   ├── App.tsx            # Router setup
│   │   │
│   │   ├── api/               # API client + TanStack Query hooks
│   │   │   ├── client.ts      # Fetch wrapper z auth
│   │   │   ├── queries/       # useQuery hooks per domain
│   │   │   │   ├── auth.ts
│   │   │   │   ├── workspaces.ts
│   │   │   │   ├── projects.ts
│   │   │   │   ├── tasks.ts
│   │   │   │   └── views.ts
│   │   │   └── mutations/     # useMutation hooks
│   │   │       └── ...
│   │   │
│   │   ├── sync/              # Local-first sync logic
│   │   │   ├── db.ts          # Dexie schema
│   │   │   ├── syncEngine.ts  # Pull/push orchestration
│   │   │   └── offlineQueue.ts
│   │   │
│   │   ├── components/        # Reusable UI components
│   │   │   ├── layout/
│   │   │   ├── forms/
│   │   │   └── common/
│   │   │
│   │   ├── features/          # Feature modules
│   │   │   ├── auth/
│   │   │   ├── inbox/
│   │   │   ├── tasks/
│   │   │   ├── projects/
│   │   │   ├── views/
│   │   │   │   ├── ListView/
│   │   │   │   ├── BoardView/
│   │   │   │   ├── ScheduleView/
│   │   │   │   └── TableView/
│   │   │   └── settings/
│   │   │
│   │   ├── hooks/             # Custom React hooks
│   │   ├── utils/             # Helpers
│   │   ├── types/             # TypeScript types (z dto.ts)
│   │   └── theme/             # Mantine theme customization
│   │
│   ├── public/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── docker-compose.yml         # Dev environment
├── Makefile                   # Common commands
└── README.md
```

---

## 3. Architektura backendu

### 3.1 Warstwy

```
┌─────────────────────────────────────────────────┐
│                   HTTP Layer                     │
│  Chi Router → Middleware → Handler               │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│                 Service Layer                    │
│  Business logic, validation, orchestration       │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│               Repository Layer                   │
│  sqlc generated queries, transactions            │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│                   MariaDB                        │
└─────────────────────────────────────────────────┘
```

### 3.2 Middleware chain (Chi)

```go
r := chi.NewRouter()

// Global middleware
r.Use(middleware.RequestID)
r.Use(middleware.RealIP)
r.Use(middleware.Logger)      // lub slog-chi
r.Use(middleware.Recoverer)
r.Use(middleware.Timeout(30 * time.Second))
r.Use(cors.Handler(corsOptions))

// Public routes
r.Group(func(r chi.Router) {
    r.Post("/api/v1/auth/register", h.Register)
    r.Post("/api/v1/auth/login", h.Login)
    r.Post("/api/v1/auth/google", h.GoogleAuth)
    r.Post("/api/v1/auth/refresh", h.Refresh)
    r.Get("/health", h.Health)
})

// Protected routes
r.Group(func(r chi.Router) {
    r.Use(authMiddleware.Authenticate) // JWT validation
    
    r.Route("/api/v1", func(r chi.Router) {
        r.Get("/me", h.GetMe)
        r.Patch("/me", h.PatchMe)
        // ...
        
        // Workspace-scoped routes
        r.Route("/workspaces/{workspaceId}", func(r chi.Router) {
            r.Use(workspaceMiddleware.RequireMembership)
            r.Get("/", h.GetWorkspace)
            // ...
        })
    })
})
```

### 3.3 Dependency Injection

Używamy constructor injection (bez frameworka DI):

```go
// main.go
func main() {
    cfg := config.Load()
    db := database.Connect(cfg.DatabaseURL)
    
    // Repositories
    queries := repository.New(db)
    
    // Services
    authSvc := service.NewAuthService(queries, cfg.JWTSecret)
    userSvc := service.NewUserService(queries)
    workspaceSvc := service.NewWorkspaceService(queries)
    // ...
    
    // Handlers
    authHandler := handler.NewAuthHandler(authSvc)
    userHandler := handler.NewUserHandler(userSvc)
    // ...
    
    // Router setup
    r := setupRouter(authHandler, userHandler, ...)
    
    http.ListenAndServe(":8080", r)
}
```

### 3.4 Error handling

Standardowy format błędów (zgodny z `endpoints.md`):

```go
type AppError struct {
    Code       string            `json:"code"`
    Message    string            `json:"message"`
    Details    []ValidationError `json:"details,omitempty"`
    HTTPStatus int               `json:"-"`
}

// Predefiniowane błędy
var (
    ErrUnauthorized = &AppError{Code: "UNAUTHORIZED", HTTPStatus: 401}
    ErrForbidden    = &AppError{Code: "FORBIDDEN", HTTPStatus: 403}
    ErrNotFound     = &AppError{Code: "NOT_FOUND", HTTPStatus: 404}
    ErrConflict     = &AppError{Code: "CONFLICT", HTTPStatus: 409}
    ErrValidation   = &AppError{Code: "VALIDATION_ERROR", HTTPStatus: 400}
)
```

---

## 4. Architektura frontendu

### 4.1 TanStack Query + Sync Strategy

```
┌──────────────────────────────────────────────────────────────────┐
│                          React App                                │
│                                                                   │
│  ┌─────────────────┐    ┌───────────────────────────────────┐    │
│  │   Components    │◄───│   useLiveQuery (dexie-react-hooks)│    │
│  │   (UI Layer)    │    │   Reaktywne dane z IndexedDB       │    │
│  └─────────────────┘    └───────────────────────────────────┘    │
│          │                              ▲                         │
│          │ mutacje                      │ auto-update             │
│          ▼                              │                         │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │                    IndexedDB (Dexie.js)                  │     │
│  │   tasks | projects | views | offlineQueue | syncMeta     │     │
│  └─────────────────────────────────────────────────────────┘     │
│          ▲                              │                         │
│          │ apply changes                │ pending mutations       │
│          │                              ▼                         │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │              Sync Engine (TanStack Query)                │     │
│  │   useSyncPull() ←─── background refetch co 30s           │     │
│  │   useSyncPush() ←─── po każdej mutacji / gdy online      │     │
│  └─────────────────────────────────────────────────────────┘     │
│                              │                                    │
└──────────────────────────────┼────────────────────────────────────┘
                               ▼
                    ┌─────────────────┐
                    │   Backend API   │
                    │  /sync/pull     │
                    │  /sync/push     │
                    └─────────────────┘
```

### 4.2 Strategia Local-first (podsumowanie)

| Aspekt | Implementacja |
|--------|---------------|
| **Źródło prawdy UI** | IndexedDB (Dexie.js) |
| **Reaktywność** | `useLiveQuery` z dexie-react-hooks |
| **Sync z serwerem** | TanStack Query (`useSyncPull`, `useSyncPush`) |
| **Background sync** | `refetchInterval: 30_000` w useSyncPull |
| **Offline mutations** | Zapis do `offlineQueue` w IndexedDB |
| **Conflict resolution** | Last Write Wins (LWW) na poziomie encji |
| **Optimistic updates** | Mutacje najpierw do IndexedDB, potem push |

**Flow danych:**

1. Użytkownik widzi dane z IndexedDB (natychmiast)
2. W tle działa `useSyncPull()` - pobiera zmiany z serwera co 30s
3. Mutacje zapisywane są lokalnie + do `offlineQueue`
4. `useSyncPush()` wysyła pending mutations gdy online
5. Po pushu - serwer zwraca nowe wersje, lokalne encje są aktualizowane

### 4.3 Dexie React Hooks (local-first queries)

Dane lokalne (z IndexedDB) są dostępne przez reaktywne hooki z `dexie-react-hooks`:

```typescript
// features/tasks/TaskList.tsx
import { useLiveQuery } from 'dexie-react-hooks';
import { Stack, Loader } from '@mantine/core';
import { db } from '../../sync/db';

export function TaskList({ workspaceId, stage }: Props) {
  // Reaktywne zapytanie do IndexedDB - automatycznie się aktualizuje
  const tasks = useLiveQuery(
    () => db.tasks
      .where({ workspaceId, stage })
      .sortBy('createdAt'),
    [workspaceId, stage]
  );

  if (!tasks) return <Loader />;
  
  return (
    <Stack>
      {tasks.map(task => <TaskItem key={task.id} task={task} />)}
    </Stack>
  );
}

// Przykład z filtrowaniem
export function useInboxTasks(workspaceId: string) {
  return useLiveQuery(
    () => db.tasks
      .where('[workspaceId+stage]')
      .equals([workspaceId, 'INBOX'])
      .filter(t => t.inboxDisposition === 'NONE' && !t.snoozedUntil)
      .toArray(),
    [workspaceId]
  );
}
```

### 4.4 TanStack Query (API sync)

TanStack Query służy do synchronizacji z serwerem, nie do wyświetlania danych:

```typescript
// sync/useSyncEngine.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Pull - pobieranie zmian z serwera
export function useSyncPull(workspaceIds: string[]) {
  return useQuery({
    queryKey: ['sync', 'pull', workspaceIds],
    queryFn: async () => {
      const token = await db.syncMeta.get('lastSyncToken');
      const response = await api.syncPull({
        sinceToken: token?.value ?? null,
        limit: 500,
        workspaceIds,
      });
      
      // Zapisz do IndexedDB
      await applyPullResponse(response);
      await db.syncMeta.put({ key: 'lastSyncToken', value: response.nextToken });
      
      return response;
    },
    refetchInterval: 30_000, // Background sync co 30s
    staleTime: 10_000,
  });
}

// Push - wysyłanie lokalnych zmian
export function useSyncPush() {
  return useMutation({
    mutationFn: async () => {
      const pending = await db.offlineQueue.toArray();
      if (pending.length === 0) return { results: [] };
      
      const response = await api.syncPush({ mutations: pending });
      
      // Obsłuż wyniki
      for (const result of response.results) {
        if (result.status === 'applied' || result.status === 'conflict') {
          await db.offlineQueue.delete(result.clientMutationId);
        }
        if (result.status === 'conflict' && result.serverEntity) {
          await applyServerEntity(result.serverEntity);
        }
      }
      
      return response;
    },
  });
}
```

### 4.5 Lokalne mutacje z offline queue

```typescript
// sync/mutations.ts
import { db } from './db';
import { generateULID } from '../utils/ulid';

export async function createTaskLocally(data: CreateTaskRequest): Promise<TaskDTO> {
  const now = new Date().toISOString();
  const task: TaskDTO = {
    id: generateULID(),
    ...data,
    stage: data.projectId ? 'ACTIVE' : 'INBOX',
    createdAt: now,
    updatedAt: now,
    version: 0,
    inboxDisposition: 'NONE',
    createdBy: getCurrentUserId(),
  };
  
  // Zapisz do IndexedDB
  await db.tasks.add(task);
  
  // Dodaj do offline queue
  await db.offlineQueue.add({
    clientMutationId: generateULID(),
    type: 'task.create',
    payload: data,
    createdAt: now,
  });
  
  return task;
}

// Hook do użycia w komponencie
export function useCreateTaskLocal() {
  const syncPush = useSyncPush();
  
  return {
    createTask: async (data: CreateTaskRequest) => {
      const task = await createTaskLocally(data);
      // Próba natychmiastowego pusha (jeśli online)
      if (navigator.onLine) {
        syncPush.mutate();
      }
      return task;
    },
  };
}
```

### 4.6 Mantine + Tabler Icons setup

```typescript
// main.tsx
import { MantineProvider, createTheme } from '@mantine/core';
import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';

const theme = createTheme({
  primaryColor: 'blue',
  fontFamily: 'Inter, system-ui, sans-serif',
  defaultRadius: 'md',
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <MantineProvider theme={theme}>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </MantineProvider>
);
```

```typescript
// Przykład użycia Tabler Icons
import { ActionIcon, Menu, Text, Group } from '@mantine/core';
import { 
  IconInbox, 
  IconCheck, 
  IconClock, 
  IconX,
  IconDotsVertical 
} from '@tabler/icons-react';

function InboxItemActions({ task }: { task: TaskDTO }) {
  return (
    <Group gap="xs">
      <ActionIcon variant="light" color="green" onClick={() => handleAccept(task)}>
        <IconCheck size={18} />
      </ActionIcon>
      <ActionIcon variant="light" color="yellow" onClick={() => handleSnooze(task)}>
        <IconClock size={18} />
      </ActionIcon>
      <ActionIcon variant="light" color="red" onClick={() => handleReject(task)}>
        <IconX size={18} />
      </ActionIcon>
    </Group>
  );
}
```

### 4.7 Routing

```typescript
// App.tsx
const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <Navigate to="/inbox" /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      {
        element: <AuthenticatedLayout />,
        children: [
          { path: 'inbox', element: <InboxPage /> },
          { path: 'views/:viewId', element: <ViewPage /> },
          { path: 'projects/:projectId', element: <ProjectPage /> },
          { path: 'settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
]);
```

---

## 5. Decyzje techniczne

### 5.1 Autentykacja

| Aspekt | Decyzja |
|--------|---------|
| Refresh tokens storage | MariaDB (tabela `refresh_tokens`) |
| Google OAuth | Własna integracja (google.golang.org/api) |
| Access token storage | localStorage (krótki TTL) |
| Refresh token storage | httpOnly cookie |
| Access token TTL | 15 minut (standard) |
| Refresh token TTL | 7 dni (standard) |
| Hashowanie haseł | **bcrypt** (salt + adaptacyjny koszt); SHA-256 tylko dla wysokoentropijnych tokenów |
| Rate limit logowania | `POST /auth/login`: 10 prób / minutę na IP, odpowiedź 429 + `Retry-After` |

> **Zaufanie do IP klienta (rate limit):** limiter kluczuje po IP z `RemoteAddr`,
> który middleware `RealIP` ustawia na podstawie nagłówków `X-Forwarded-For` /
> `X-Real-IP` / `Forwarded`. Nagłówki te są zaufane **tylko** za poprawnie
> skonfigurowanym reverse proxy (prod: Caddy/nginx), które je nadpisuje/usuwa. Gdy
> backend jest osiągalny bezpośrednio (dev, brak proxy), klient może je sfałszować
> i ominąć limit — deployment produkcyjny **musi** stać za takim proxy. Docelowo:
> allowlista zaufanych proxy (TODO).

### 5.2 Widoki i settings_json

Format `settings_json` dla widoków (propozycja):

```typescript
interface ViewSettings {
  // Filtry - w MVP tylko AND (wszystkie warunki muszą być spełnione)
  filters?: FilterCondition[];  // implicit AND
  
  // Sortowanie - zawsze lista (nawet dla 1 pola, gotowe na multi-sort)
  sort?: SortItem[];
  
  // Grupowanie
  groupBy?: {
    type: "status" | "deadlineBucket" | "field";
    fieldId?: string;    // gdy type === "field"
  };
  
  // Specyficzne dla typu widoku
  hideDoneAfter?: string;  // ISO duration, np. "PT2H"
  showSubtasks?: boolean;
  columnWidth?: number;    // dla Board
}

interface SortItem {
  field: string;           // "title" | "deadline" | "createdAt" | fieldId
  direction: "asc" | "desc";
}

interface FilterCondition {
  field: string;           // "stage" | "project" | "status" | fieldId
  operator: "eq" | "neq" | "gt" | "lt" | "contains" | "in";
  value: unknown;
}
```

> **MVP**: Filtry łączymy tylko przez AND. Rozszerzenie o OR/grupowanie warunków - ewentualnie po MVP.

### 5.3 Domyślny template workspace

Przy tworzeniu workspace z `createDefaultTemplate: true` tworzymy predefiniowane statusy i pola.

**Domyślne statusy:**

| Nazwa | Stage | Kolejność |
|-------|-------|-----------|
| To Do | ACTIVE | 0 |
| In Progress | ACTIVE | 10 |
| Done | DONE | 0 |

**Domyślne pola (custom fields):**

| Nazwa | Typ | Konfiguracja |
|-------|-----|--------------|
| Priority | select | Opcje: High, Medium, Low |
| Story Points | number | - |
| Description | text | - |
| Internal Deadline | date | - |
| Ready | bool | - |

Te pola pozwalają na testowanie wszystkich typów od samego początku.

### 5.4 LexoRank

| Pytanie | Opcje | Rekomendacja |
|---------|-------|--------------|
| Implementacja LexoRank | a) Własna (proste mid-string) <br> b) Biblioteka (lexorank-ts) | **a) Własna** - dla MVP wystarczy prosty algorytm |

Prosty algorytm:
```typescript
function midRank(before: string | null, after: string | null): string {
  const a = before ?? 'A';
  const b = after ?? 'z';
  // Znajdź środkowy string leksykograficznie
  // Fallback: append character jeśli brak miejsca
}
```

### 5.5 Testy

**Strategia testowania MVP:**

| Warstwa | Narzędzie | Zakres |
|---------|-----------|--------|
| Backend unit | Go testing + testify | Service layer |
| Backend integration | testcontainers-go + MariaDB | Handler + DB |
| Frontend unit | Vitest + Testing Library | Hooks, utils |
| Frontend component | Vitest + Testing Library | Kluczowe komponenty |
| E2E | Playwright | Happy paths (auth, inbox, create task) |

---

## 6. Plan implementacji

Podejście: **Frontend-first** - najpierw budujemy UI z danymi mock, potem podpinamy backend.

### Faza 1: Inicjalizacja projektu

1. **Repozytorium Git**: Utworzenie repo, pierwszy commit z dokumentacją
2. **Struktura katalogów**: Utworzenie `backend/`, `frontend/`, `docs/` zgodnie z sekcją 2
3. **Środowisko Docker**: docker-compose z MariaDB, konfiguracja dla dev
4. **GitHub CI/CD pipelines**:
   - Linter (Go: golangci-lint, TS: eslint)
   - Testy bezpieczeństwa (gosec, npm audit)
   - Build (Go binary, Vite build)
   - Testy jednostkowe
   - Testy integracyjne
   - (rozbudowywane wraz z dodawaniem kodu)

### Faza 2: Frontend - widoki z mock data

5. **Vite + Mantine setup**: Inicjalizacja projektu, theme, routing
6. **Layout**: Sidebar, header, nawigacja między widokami
7. **Inbox View**: Lista elementów inbox, akcje (accept/snooze/reject), undo popup
8. **Accept Dialog**: Modal z wyborem projektu, statusu, wypełnianiem pól
9. **List View**: Lista tasków z sortowaniem, filtrami
10. **Board View**: Kolumny (grupowanie po status/select), drag & drop
11. **Schedule View**: Buckety czasowe (Today/Tomorrow/This Week/Later/No date)
12. **Table View**: Tabela z edycją inline, kolumny custom fields
13. **Task Detail**: Panel/modal ze szczegółami taska
14. **Settings**: Ustawienia użytkownika, workspace
15. **Auth pages**: Login, Register (UI only)

> **Przy każdym widoku**: dopracowanie układu, kolorów, spójne UI/UX

16. **Weryfikacja struktur**: Przegląd czy `dto.ts` i `dbschema.sql` odzwierciedlają potrzeby UI

### Faza 3: Struktury danych i mock backend

17. **TypeScript types**: Finalizacja typów w `dto.ts` po weryfikacji z UI
18. **Mock data w strukturach**: Dane testowe jako obiekty TS (nie hardcoded w JSX)
19. **Backend skeleton**: Chi router, health endpoint, CORS
20. **Mock API endpoints**: Backend zwraca statyczne dane JSON
21. **Podpięcie frontend → backend**: Fetch zamiast lokalnych mocków

### Faza 4: Baza danych i persistence

22. **Migracje DB**: golang-migrate setup, `dbschema.sql` jako migracje
23. **sqlc setup**: Konfiguracja, generowanie kodu z queries
24. **Repository layer**: Implementacja queries dla wszystkich encji
25. **Integracja DB → Service**: Backend czyta z bazy zamiast mocków
26. **Mutacje backend**: POST/PATCH/DELETE endpoints z persystencją
27. **Auth backend**: Register, Login, JWT, middleware

### Faza 5: Local-first i sync

28. **IndexedDB schema**: Dexie setup, tabele dla offline
29. **Sync pull**: Endpoint + logika pobierania zmian
30. **Sync push**: Endpoint + offline queue
31. **useLiveQuery integration**: Komponenty czytają z IndexedDB
32. **Optimistic updates**: Mutacje lokalne + background sync

### Faza 6: Dopieszczanie i release

33. **Inbox rules**: CRUD + matching engine
34. **Manual rank**: LexoRank dla ręcznego sortowania
35. **Google OAuth**: Integracja logowania przez Google
36. **E2E tests**: Playwright - happy paths
37. **Performance**: Optymalizacja queries, lazy loading
38. **Polish**: Animacje, loading states, error handling

---

## 7. Decyzje (zatwierdzone)

| Decyzja | Status |
|---------|--------|
| Refresh tokens w MariaDB (nie Redis) | ✅ Zatwierdzone |
| Format settings_json jak w sekcji 5.2 | ✅ Zatwierdzone |
| Domyślne statusy + pola w template | ✅ Zatwierdzone |
| Własna implementacja LexoRank | ✅ Zatwierdzone |
| Strategia testowania (sekcja 5.5) | ✅ Zatwierdzone |

---

## 8. Załączniki

### 8.1 Konfiguracja sqlc (sqlc.yaml)

```yaml
version: "2"
sql:
  - engine: "mysql"
    queries: "sql/queries/"
    schema: "sql/migrations/"
    gen:
      go:
        package: "repository"
        out: "internal/repository"
        emit_json_tags: true
        emit_prepared_queries: false
        emit_interface: true
        emit_exact_table_names: false
```

### 8.2 Docker Compose (dev)

```yaml
version: '3.8'

services:
  db:
    image: mariadb:10.11
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: todoapp
      MYSQL_USER: todoapp
      MYSQL_PASSWORD: todoapp
    ports:
      - "3306:3306"
    volumes:
      - mariadb_data:/var/lib/mysql

  backend:
    build: ./backend
    ports:
      - "8080:8080"
    environment:
      DATABASE_URL: "todoapp:todoapp@tcp(db:3306)/todoapp?parseTime=true"
      JWT_SECRET: "dev-secret-change-in-prod"
    depends_on:
      - db

volumes:
  mariadb_data:
```

### 8.3 Frontend dependencies (package.json)

```json
{
  "dependencies": {
    "@mantine/core": "^7.x",
    "@mantine/hooks": "^7.x",
    "@mantine/dates": "^7.x",
    "@mantine/form": "^7.x",
    "@mantine/notifications": "^7.x",
    "@tabler/icons-react": "^3.x",
    "@tanstack/react-query": "^5.x",
    "react": "^18.x",
    "react-dom": "^18.x",
    "react-router-dom": "^7.x",
    "react-hook-form": "^7.x",
    "@hookform/resolvers": "^3.x",
    "zod": "^3.x",
    "dexie": "^4.x",
    "dexie-react-hooks": "^1.x",
    "date-fns": "^3.x",
    "@dnd-kit/core": "^6.x",
    "@dnd-kit/sortable": "^8.x",
    "@dnd-kit/utilities": "^3.x"
  },
  "devDependencies": {
    "@types/react": "^18.x",
    "@types/react-dom": "^18.x",
    "@vitejs/plugin-react": "^4.x",
    "typescript": "^5.x",
    "vite": "^5.x",
    "vitest": "^2.x",
    "@testing-library/react": "^14.x",
    "postcss": "^8.x",
    "postcss-preset-mantine": "^1.x"
  }
}
```

### 8.4 Dexie schema (frontend)

```typescript
// sync/db.ts
import Dexie, { Table } from 'dexie';
import type { TaskDTO, ProjectDTO, ... } from '../types';

export class TodoDatabase extends Dexie {
  tasks!: Table<TaskDTO>;
  projects!: Table<ProjectDTO>;
  statuses!: Table<ProjectStatusDTO>;
  fields!: Table<ProjectFieldDTO>;
  views!: Table<ViewDTO>;
  offlineQueue!: Table<OfflineMutation>;
  syncMeta!: Table<{ key: string; value: string }>;

  constructor() {
    super('todoapp');
    this.version(1).stores({
      tasks: 'id, workspaceId, projectId, stage, [workspaceId+stage]',
      projects: 'id, workspaceId',
      statuses: 'id, projectId',
      fields: 'id, projectId',
      views: 'id, ownerUserId',
      offlineQueue: 'clientMutationId, createdAt',
      syncMeta: 'key',
    });
  }
}

export const db = new TodoDatabase();
```


