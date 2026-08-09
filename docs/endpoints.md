Poniżej masz kompletną propozycję **REST API v1** dla MVP (React + Go + MariaDB + sync), z opisem **co robi**, **wymagane uprawnienia**, oraz **specyfikacją techniczną** (URL, metoda, body, odpowiedzi, kody, uwagi o walidacji/invariantach).

Założenia wspólne dla wszystkich endpointów:

* Base URL: `/api/v1`
* Auth: **JWT Bearer** w `Authorization: Bearer <token>`
* Czas: wszystkie `*_at` w **UTC** (`RFC3339` z millis, np. `2025-12-24T22:15:03.123Z`)
* ID: `ULID` jako `string`
* Soft delete: taski z `deletedAt != null` **nie są zwracane** w listach (MVP)
* Konkurencja/sync: MVP **Last Write Wins** (LWW) + `version` na encjach (serwer inkrementuje)
* Paginacja list: `?limit=50&cursor=...` (cursor jako opaque string)

---

# 0) Typy wspólne (używane w specyfikacji)

### Error (standard)

```json
{
  "error": {
    "code": "VALIDATION_ERROR|UNAUTHORIZED|FORBIDDEN|NOT_FOUND|CONFLICT|RATE_LIMITED|NOT_IMPLEMENTED",
    "message": "Human readable",
    "details": [{ "field": "title", "reason": "required" }]
  }
}
```

### EntityMeta

* `version: number` (BIGINT)
* `createdAt`, `updatedAt`

---

# 1) Auth

## POST `/auth/register`

**Co robi:** tworzy użytkownika (email+password), ustawia `user_settings` default, tworzy pierwszy workspace (opcjonalnie).
**Auth:** public.

> **MVP:** warstwa workspace nie jest jeszcze zaimplementowana. `createDefaultWorkspace: true` jest **odrzucane** kodem `501 NOT_IMPLEMENTED` (zamiast być cicho ignorowane) — na razie pomiń pole lub ustaw `false`.

**Request**

```json
{
  "email": "a@b.com",
  "password": "string",
  "displayName": "Daro",
  "createDefaultWorkspace": true,
  "defaultWorkspaceName": "Personal"
}
```

**Response 201**

```json
{
  "user": { "id":"...", "email":"...", "displayName":"..." },
  "tokens": { "accessToken":"...", "refreshToken":"..." }
}
```

**Kody:** 400, 409 (email zajęty), 501 (`createDefaultWorkspace` niewspierane w MVP)

---

## POST `/auth/login`

**Co robi:** logowanie email+pass.
**Auth:** public.

**Request**

```json
{ "email": "a@b.com", "password": "string" }
```

**Response 200**

```json
{ "tokens": { "accessToken":"...", "refreshToken":"..." }, "user": { ... } }
```

**Kody:** 401

---

## POST `/auth/google`

**Co robi:** logowanie/zakładanie konta przez Google (w MVP: przyjmujesz token/id_token z frontu).
**Auth:** public.

**Request**

```json
{ "idToken": "google_id_token" }
```

**Response 200/201**

```json
{ "tokens": { ... }, "user": { ... } }
```

**Kody:** 401/400

---

## POST `/auth/refresh`

**Co robi:** odświeżenie access tokena.
**Auth:** public (refresh token).

**Request**

```json
{ "refreshToken": "..." }
```

**Response 200**

```json
{ "accessToken":"...", "refreshToken":"..." }
```

---

## POST `/auth/logout`

**Co robi:** unieważnia refresh token (serwerowa lista lub rotacja).
**Auth:** Bearer.

**Response 204**

---

# 2) User + Settings

## GET `/me`

**Co robi:** zwraca profil bieżącego usera.
**Auth:** Bearer.

**Response 200**

```json
{ "id":"...", "email":"...", "displayName":"...", "createdAt":"...", "updatedAt":"...", "version":0 }
```

---

## PATCH `/me`

**Co robi:** zmiana `displayName` (i ewentualnie email później).
**Auth:** Bearer.

**Request**

```json
{ "displayName": "New Name", "expectedVersion": 3 }
```

**Response 200** (z nową wersją)

**Kody:** 409 (version mismatch) – opcjonalnie w MVP możesz LWW bez 409, ale wersje i tak zwracaj.

---

## GET `/me/settings`

**Co robi:** pobiera ustawienia usera (tz, domyślny snooze).
**Response 200**

```json
{
  "timezone": "Europe/Warsaw",
  "inboxDefaultSnoozeTime": "09:00:00",
  "inboxSpoiledAfterDays": 30,
  "version": 2
}
```

---

## PATCH `/me/settings`

**Co robi:** zmienia ustawienia.
**Request**

```json
{
  "timezone": "Europe/Warsaw",
  "inboxDefaultSnoozeTime": "08:30:00",
  "inboxSpoiledAfterDays": 21,
  "expectedVersion": 2
}
```

**Response 200**

---

# 3) Workspaces + Members

## GET `/workspaces`

**Co robi:** lista workspace, do których user należy (w MVP zwykle 1).
**Response 200**

```json
{ "items": [ { "id":"...", "name":"...", "role":"owner", "createdAt":"...", "updatedAt":"...", "version":0 } ] }
```

---

## POST `/workspaces`

**Co robi:** tworzy workspace, automatycznie dodaje ownera do `workspace_members`.
**Request**

```json
{ "name":"Work", "createDefaultTemplate": true }
```

**Response 201** `{ "id":"..." ... }`

---

## GET `/workspaces/{workspaceId}`

**Co robi:** szczegóły workspace.
**Kody:** 403 jeśli brak membership.

---

## PATCH `/workspaces/{workspaceId}`

**Co robi:** zmiana nazwy (owner).
**Request** `{ "name":"...", "expectedVersion": 1 }`

---

## GET `/workspaces/{workspaceId}/members`

**Co robi:** lista członków (MVP: 1).
**Response 200**

```json
{ "items": [ { "userId":"...", "role":"owner", "createdAt":"...", "updatedAt":"..." } ] }
```

---

## POST `/workspaces/{workspaceId}/members`

**Co robi:** (po MVP) zaproszenie/dodanie member.
**MVP:** możesz zwrócić 501 Not Implemented albo ukryć endpoint.

---

## PATCH `/workspaces/{workspaceId}/members/{userId}`

**Co robi:** zmiana roli (owner/member). (po MVP)

---

## DELETE `/workspaces/{workspaceId}/members/{userId}`

**Co robi:** usunięcie członka (po MVP)

---

# 4) Workspace Templates (kopiowane do projektów)

## GET `/workspaces/{workspaceId}/templates`

**Co robi:** lista template w workspace.
**Response:** `items[]`

---

## POST `/workspaces/{workspaceId}/templates`

**Co robi:** tworzy template.
**Request**

```json
{ "name":"Software Dev Default" }
```

**Response 201**

---

## GET `/workspaces/{workspaceId}/templates/{templateId}`

**Co robi:** pobiera template + definicje (opcjonalnie rozbite na osobne endpointy poniżej).

---

### Statusy template (opcjonalnie: jeśli chcesz edytować template)

W MVP możesz też pominąć edycję template i tworzyć template tylko raz.

* GET `/workspaces/{workspaceId}/templates/{templateId}/status-presets`
* POST `/.../status-presets`
* PATCH `/.../status-presets/{presetId}`
* DELETE `/.../status-presets/{presetId}`

Analogicznie dla field-presets.

*(Jeśli chcesz minimalizm: zamiast tych endpointów, edytujesz template tylko przez UI “skopiuj z projektu” w przyszłości.)*

---

# 5) Projects

## GET `/workspaces/{workspaceId}/projects`

**Co robi:** lista projektów w workspace.
**Query:** `?limit&cursor`
**Response 200** `{ items:[{id,name,color,templateId,...}] }`

---

## POST `/workspaces/{workspaceId}/projects`

**Co robi:** tworzy projekt i kopiuje statusy + pola z template (snapshot).
**Request**

```json
{
  "name": "Backend",
  "color": "#3b82f6",
  "templateId": "optional-ulid"
}
```

**Behavior:**

* Kopiuje `project_statuses`, `project_fields`, `project_field_options`, `project_field_requirements` (jeśli chcesz)
* Ustawia `isDefaultActive` na pierwszym ACTIVE (albo z template)

**Response 201** `{ project: {...}, copied: { statuses: n, fields: n } }`

---

## GET `/projects/{projectId}`

**Co robi:** szczegóły projektu (membership via workspace).

---

## PATCH `/projects/{projectId}`

**Co robi:** zmiana nazwy/koloru.
**Request** `{ "name":"...", "color":"#...", "expectedVersion": 3 }`

---

# 6) Project Statuses (dynamiczne)

## GET `/projects/{projectId}/statuses`

**Co robi:** lista statusów w projekcie (ACTIVE i DONE).
**Response**

```json
{ "items": [ { "id":"...", "name":"To do", "stage":"ACTIVE", "sortOrder":0, "isDefaultActive":true, ... } ] }
```

---

## POST `/projects/{projectId}/statuses`

**Co robi:** tworzy status w projekcie (stage ACTIVE albo DONE).
**Request**

```json
{ "name":"In review", "stage":"ACTIVE", "sortOrder": 20 }
```

**Response 201**

---

## PATCH `/projects/{projectId}/statuses/{statusId}`

**Co robi:** zmiana nazwy, kolejności, stage (uwaga: migracja z ACTIVE→DONE oznacza ustawianie `doneAt` dla tasków przeniesionych).
**Request**

```json
{ "name":"Archived", "sortOrder": 90, "isDefaultActive": false, "expectedVersion": 4 }
```

**Behavior:**

* Jeśli `isDefaultActive=true`, wyłącza poprzedni default (1 per projekt)

---

## DELETE `/projects/{projectId}/statuses/{statusId}`

**Co robi:** usuwa status (MVP: dozwolone tylko jeśli brak tasków albo wymusza “migrateToStatusId”).
**Proponuję MVP:** wymaga `migrateToStatusId`.

**Request**

```json
{ "migrateToStatusId":"..." }
```

---

# 7) Project Fields + Options + Requirements

## GET `/projects/{projectId}/fields`

**Co robi:** lista definicji pól.

---

## POST `/projects/{projectId}/fields`

**Co robi:** dodaje pole.
**Request**

```json
{
  "name":"Story points",
  "fieldType":"number",
  "isRequired": false,
  "default": { "kind":"static", "value": 1 },
  "sortOrder": 10
}
```

---

## PATCH `/projects/{projectId}/fields/{fieldId}`

**Co robi:** edycja pola (w tym wymagane/default).
**Kluczowa walidacja (Twoja decyzja):**

* jeśli `isRequired=true` → pole musi mieć default (albo zawsze będzie dostarczone na accept przez proposal; MVP: wymagaj defaultu)

---

## DELETE `/projects/{projectId}/fields/{fieldId}`

**Co robi:** usuwa pole (MVP: dozwolone, ale usuwa też wartości z tasków i proposals).

---

### Options dla select

## GET `/projects/{projectId}/fields/{fieldId}/options`

## POST `/projects/{projectId}/fields/{fieldId}/options`

## PATCH `/projects/{projectId}/fields/{fieldId}/options/{optionId}`

## DELETE `/projects/{projectId}/fields/{fieldId}/options/{optionId}`

**Behavior:** przy delete option: wymaga migracji albo ustawia wartości na null.

---

### Requirements overrides

## GET `/projects/{projectId}/field-requirements`

**Co robi:** zwraca override’y per stage/status.

## PUT `/projects/{projectId}/field-requirements`

**Co robi:** zastępuje komplet override’ów (łatwiejsze dla UI).
**Request**

```json
{
  "items": [
    { "fieldId":"...", "stage":"DONE", "statusId": null, "isRequired": true },
    { "fieldId":"...", "stage":"ACTIVE", "statusId":"status-ulid", "isRequired": true }
  ]
}
```

---

# 8) Tasks (core CRUD + query)

## GET `/tasks`

**Co robi:** wyszukuje taski w scope użytkownika (po workspace’ach).
**Query (MVP minimal):**

* `workspaceId` (opcjonalnie)
* `projectId` (opcjonalnie)
* `stage` (opcjonalnie: INBOX/ACTIVE/DONE)
* `statusId` (opcjonalnie)
* `deadlineFrom`, `deadlineTo` (DATE)
* `updatedSince` (dla sync-lite)
* `limit`, `cursor`

**Response 200**

```json
{ "items":[ /* Task DTO */ ], "nextCursor":"..." }
```

**Task DTO (MVP)**

```json
{
  "id":"...",
  "workspaceId":"...",
  "projectId":null,
  "statusId":null,
  "stage":"INBOX",
  "title":"...",
  "notes":null,
  "createdBy":"...",
  "assignedTo":null,
  "createdAt":"...",
  "updatedAt":"...",
  "version":12,
  "inboxEnteredAt":"...",
  "snoozedUntil":null,
  "doneAt":null,
  "deadlineDate":"2025-12-30"
}
```

*(Wartości custom fields pobieraj osobno lub przez include — patrz niżej.)*

---

## POST `/tasks`

**Co robi:** tworzy task.
**MVP:**

* tworzenie manualne może iść od razu do projektu (ACTIVE) albo do INBOX (Twoja decyzja UX; najczęściej do projektu).

**Request** (tworzenie w projekcie)

```json
{
  "workspaceId":"...",
  "projectId":"...",
  "statusId":"...",          // domyślny ACTIVE jeśli brak
  "title":"...",
  "notes":"...",
  "deadlineDate":"2025-12-30",
  "assignedTo": null,
  "fieldValues": [
    { "fieldId":"...", "kind":"number", "value": 3 }
  ]
}
```

**Response 201** `{ task: ..., fieldValues: ... }`

**Behavior:**

* backend wymusza spójność `status.stage` → `task.stage`
* ustawia `doneAt` jeśli status jest DONE

---

## GET `/tasks/{taskId}`

**Co robi:** zwraca task.

---

## PATCH `/tasks/{taskId}`

**Co robi:** aktualizuje pola core (title, notes, deadlineDate, assignedTo, statusId).
**Request**

```json
{
  "title":"New",
  "notes":"...",
  "deadlineDate":"2025-12-31",
  "statusId":"...",          // może zmienić stage
  "assignedTo":"...",
  "expectedVersion": 12
}
```

**Behavior:**

* zmiana statusId może zmienić `stage` (ACTIVE↔DONE)
* gdy przechodzi do DONE → ustawia `doneAt=now`
* gdy wraca z DONE do ACTIVE → `doneAt=NULL` (lub zachowujesz history; MVP: NULL)

---

## DELETE `/tasks/{taskId}`

**Co robi:** “usuń” = ustawia `deletedAt/deletedBy`.
**Response 204**

---

### Custom field values CRUD

## GET `/tasks/{taskId}/fields`

**Co robi:** zwraca wszystkie wartości custom fields dla taska.
**Response**

```json
{
  "items":[
    { "fieldId":"...", "kind":"text", "value":"abc", "version":1, "updatedAt":"..." }
  ]
}
```

## PUT `/tasks/{taskId}/fields`

**Co robi:** upsert wielu wartości naraz (wygodne dla edycji task detail).
**Request**

```json
{
  "items": [
    { "fieldId":"...", "kind":"select", "optionId":"..." },
    { "fieldId":"...", "kind":"number", "value":5 }
  ]
}
```

**Behavior:** walidacja typu zgodnie z `project_fields.field_type`.

## DELETE `/tasks/{taskId}/fields/{fieldId}`

**Co robi:** usuwa wartość (ustawia NULL/usuwa rekord).

---

# 9) Inbox (flow)

## GET `/inbox`

**Co robi:** lista tasków w INBOX (stage=INBOX, nieusunięte) w scope workspace lub all.
**Query:**

* `workspaceId` (opcjonalnie)
* `includeSnoozed` (bool; domyślnie false)
* `sort=newest|oldest`
* `limit`, `cursor`

**Behavior:**

* domyślnie pokazuje tylko te, które nie są snoozed albo `snoozedUntil <= now`

---

## POST `/inbox/{taskId}/accept`

**Co robi:** przenosi z INBOX do projektu.
**Request**

```json
{
  "projectId":"...",
  "statusId":"optional",        // jeśli brak -> defaultActiveStatus w projekcie
  "deadlineDate":"2025-12-30",
  "assignedTo": null,
  "fieldValues": [
    { "fieldId":"...", "kind":"text", "value":"..." }
  ]
}
```

**Behavior:**

* waliduje wymagane pola projektu (bazowe + override’y)
* jeżeli wymagane pole nie ma wartości w request ani defaultu → 400
* kopiuje/proponuje proposals? (MVP: proposals służą UI, nie musisz ich automatycznie aplikować)
* ustawia: `projectId`, `statusId`, `stage`, czyści `snoozedUntil`, ustawia `inboxEnteredAt` (zostaje do historii lub NULL)

**Response 200** `{ task: ... }`

---

## POST `/inbox/{taskId}/snooze`

**Co robi:** ustawia `snoozedUntil`.
**Request**

```json
{ "untilUtc":"2025-12-25T08:00:00.000Z" }
```

**Response 200**

---

## POST `/inbox/{taskId}/reject`

**Co robi:** oznacza item jako “Rejected” (zniknie z Inbox).
**Implementacja w schema:** w obecnym DDL nie ma pola na disposition — masz 2 opcje:

* **Opcja A (polecam):** dodać do `tasks` kolumnę `inbox_disposition ENUM('NONE','REJECTED')` (i opcjonalnie `rejectedAt`)
* **Opcja B:** przenieść do DONE ze statusem “Rejected” w specjalnym projekcie — nie chcesz tego.

**Request:** `{ "reason":"optional" }`
**Response 200/204**

> Jeśli trzymamy Rejected jako listę systemową w MVP, to **dopiszmy** `tasks.inbox_disposition` i `tasks.rejected_at`. To jest najczystsze.

---

## GET `/inbox/{taskId}/proposals`

**Co robi:** zwraca proposals dla accept-dialog i rule-builder.
**Response**

```json
{
  "items":[
    { "fieldId":"...", "kind":"date", "value":"2025-12-30", "source":"parser", "confidence":0.7 }
  ]
}
```

---

## PUT `/inbox/{taskId}/proposals`

**Co robi:** (opcjonalne w MVP) pozwala UI zapisać propozycje/edytować confidence; możesz pominąć.

---

# 10) Views (per user) + manual rank

## GET `/views`

**Co robi:** lista widoków usera.
**Query:** `scope=WORKSPACE|GLOBAL|ALL`, `workspaceId?`

---

## POST `/views`

**Co robi:** tworzy widok.
**Request**

```json
{
  "name":"Today",
  "viewType":"SCHEDULE",
  "scopeType":"GLOBAL",
  "workspaceId": null,
  "workspaceIds": ["...","..."],     // dla global
  "settings": {
    "filters": { "and": [/* ... */] },
    "sort": [/* ... */],
    "groupBy": { "type":"deadlineBucket" },
    "hideDoneAfter": "PT2H",
    "defaultSort": "newest"
  }
}
```

**Response 201** `{ view: ... }`

---

## GET `/views/{viewId}`

## PATCH `/views/{viewId}`

## DELETE `/views/{viewId}`

**PATCH**: zmienia `name`, `settings`, `workspace binding`.
**Behavior:** view należy do usera (owner_user_id).

---

### Manual order (LexoRank)

## GET `/views/{viewId}/rank`

**Co robi:** zwraca ranki dla tasków (tylko jeśli sort=manual).
**Query:** `?projectId?&limit&cursor` (opcjonalnie zawężasz)

## PUT `/views/{viewId}/rank`

**Co robi:** ustawia/aktualizuje rank dla tasków.
**Request**

```json
{
  "items": [
    { "taskId":"...", "rank":"0|hzzzz:" },
    { "taskId":"...", "rank":"0|i0000:" }
  ]
}
```

**Behavior:** per `(viewId,userId,taskId)`.

---

# 11) Inbox Rules (per workspace)

## GET `/workspaces/{workspaceId}/inbox-rules`

**Co robi:** lista reguł.

## POST `/workspaces/{workspaceId}/inbox-rules`

**Co robi:** tworzy regułę.
**Request (MVP, prosto):**

```json
{
  "name":"Auto accept Jira",
  "priority": 10,
  "isEnabled": true,
  "conditions": {
    "and": [
      { "type":"sourceTypeEquals", "value":"jira" },
      { "type":"titleContains", "value":"[Backend]" }
    ]
  },
  "action": {
    "type":"autoAccept",
    "projectId":"...",
    "applyDefaults": true
  }
}
```

## PATCH `/workspaces/{workspaceId}/inbox-rules/{ruleId}`

**Co robi:** edycja warunków/akcji, enable/disable, priority.

## DELETE `/workspaces/{workspaceId}/inbox-rules/{ruleId}`

## POST `/workspaces/{workspaceId}/inbox-rules/{ruleId}/test`

**Co robi:** (świetne nawet w MVP) zwraca ile itemów z inboxa spełnia warunki.
**Response**

```json
{ "matches": 12, "sampleTaskIds": ["...","..."] }
```

---

# 12) Sync (local-first) — MVP-friendly

Możesz iść dwoma drogami:

* klasyczne CRUD + polling `updatedSince` (szybciej do zrobienia)
* albo od razu “push/pull” (lepsze dla offline)

Ponieważ mówisz local-first, proponuję **push/pull** od razu:

## POST `/sync/pull`

**Co robi:** pobiera zmiany od `sinceToken` (opaque).
**Request**

```json
{
  "sinceToken": "opaque-or-null",
  "limit": 200,
  "workspaceIds": ["...","..."]
}
```

**Response 200**

```json
{
  "nextToken": "opaque",
  "entities": {
    "workspaces": { "upserts":[...], "deletes":[] },
    "projects":   { "upserts":[...], "deletes":[] },
    "statuses":   { "upserts":[...], "deletes":[] },
    "fields":     { "upserts":[...], "deletes":[] },
    "fieldOptions": { "upserts":[...], "deletes":[] },
    "tasks":      { "upserts":[...], "deletes":[{"id":"...","deletedAt":"..."}] },
    "taskFieldValues": { "upserts":[...], "deletes":[...] },
    "views":      { "upserts":[...], "deletes":[...] },
    "viewTaskRank": { "upserts":[...], "deletes":[...] },
    "inboxRules": { "upserts":[...], "deletes":[...] }
  }
}
```

**Behavior:**

* w MVP “deletes” mogą być tylko soft-delete markerami; dla tasks w MVP i tak nie pokazujesz deleted.

## POST `/sync/push`

**Co robi:** klient wysyła lokalne mutacje (offline queue).
**Request**

```json
{
  "mutations": [
    { "type":"task.update", "id":"...", "patch": { "title":"..." }, "baseVersion": 12, "clientMutationId":"..." },
    { "type":"view.rank.set", "viewId":"...", "taskId":"...", "rank":"...", "baseVersion": 3, "clientMutationId":"..." }
  ]
}
```

**Response 200**

```json
{
  "results": [
    { "clientMutationId":"...", "status":"applied", "newVersion": 13 },
    { "clientMutationId":"...", "status":"conflict", "serverEntity": { ... } }
  ]
}
```

**Behavior (MVP):**

* LWW: możesz przyjmować bez konfliktów (zawsze applied), ale trzymanie `baseVersion` pozwoli Ci później dołożyć real conflict resolution.

---

# 13) “Meta” / Health

## GET `/health`

**Co robi:** zdrowie serwisu (bez auth).
**Response 200** `{ "ok": true }`

---

# Najważniejsza uwaga: Rejected/Snoozed/Spoiled jako “listy systemowe”

W DDL mamy Snooze i Spoiled (spoiled = view logic). Rejected wymaga jednego pola, bo w MVP ma zniknąć z inboxa, ale nie ma iść do DONE ani być deleted.

### Minimalna poprawka do DB pod Twoje listy:

Dodaj do `tasks`:

* `inbox_disposition ENUM('NONE','REJECTED') NOT NULL DEFAULT 'NONE'`
* `rejected_at DATETIME(3) NULL`

I wtedy:

* Inbox list: `stage=INBOX AND inbox_disposition='NONE'`
* Rejected list: `stage=INBOX AND inbox_disposition='REJECTED'`

Endpoint `/inbox/{taskId}/reject` po prostu ustawia te pola.

---

# Proponowany następny krok (konkretny)

1. Potwierdzamy tę jedną zmianę (`inbox_disposition`, `rejected_at`) i aktualizujemy DDL.
2. Tworzę Ci **DTO** (Go structs + TS types) dla wszystkich encji i payloadów powyżej.
3. Rysujemy “happy path” flow:

   * login → list workspaces → list views → inbox list → accept dialog → task detail → board/table/list queries
4. Dopiero potem zaczynasz implementację backendu: auth → workspace/membership middleware → projekty/statusy/pola → tasks → inbox actions → views → sync.

Jeśli chcesz, w kolejnym kroku mogę od razu wygenerować “OpenAPI-like” spec w JSON/YAML dla tych endpointów (bez narzucania frameworka), żebyś mógł to wkleić do narzędzi i generować klienta.
