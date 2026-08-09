Pewnie — poniżej wersja w formacie **ADR** (Architecture / Product Decision Records). Każdy ADR opisuje jedną decyzję w sposób krótki i “repo-friendly”. Język jest możliwie prosty, a treść skupia się na ustaleniach (bez DB/API/DTO).

---

# ADR Index

* ADR-0001: Zakres MVP
* ADR-0002: Workspaces i projekty
* ADR-0003: Meta-stany (stage) i statusy per projekt
* ADR-0004: Inbox jako poczekalnia + gnicie + listy systemowe
* ADR-0005: Snooze i domyślna godzina per user
* ADR-0006: Rejected i Undo/Reguła
* ADR-0007: Usuwanie: soft delete i brak kosza w MVP
* ADR-0008: Custom fields (typy MVP) + wymagane pola + defaulty
* ADR-0009: Widoki: typy, scope, instancje
* ADR-0010: Sortowanie: manualne per widok + multi-sort
* ADR-0011: GroupBy: pojedyncze, schedule buckety, board po select
* ADR-0012: Deadline jako data i interpretacja “do końca dnia usera”
* ADR-0013: Reguły Inbox (auto-triage) per workspace
* ADR-0014: Multi-user w MVP bez współdzielenia workspace (przygotowane na przyszłość)
* ADR-0015: Stack techniczny dla MVP buildera automatyzacji

---

## ADR-0001: Zakres MVP

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

MVP będzie szerokie funkcjonalnie:

* multi-user i multi-workspace
* logowanie: email+hasło oraz Google
* widoki: Inbox, List, Schedule, Board, Table

MVP nie zawiera:

* canvas / mapy myśli
* diagramu przejść
* zewnętrznych integracji
* współdzielenia workspace (docelowo później)
* kosza/restore dla usuniętych

### Uzasadnienie

Chcemy szybko dowieźć „core experience”: wiele widoków + elastyczne cechy + Inbox.

### Konsekwencje

Projektujemy model pod przyszłe integracje i współdzielenie, ale bez implementacji tych funkcji w MVP.

---

## ADR-0002: Workspaces i projekty

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* Użytkownik może mieć wiele workspace.
* Widoki są widoczne per workspace, ale użytkownik może przeglądać wszystkie workspace razem (z porządkiem w menu).
* Zadanie po akceptacji z Inboxa **zawsze** należy do projektu.

### Uzasadnienie

Oddzielamy konteksty (np. prywatny/służbowy), ale unikamy “gubienia” zadań przez ciągłe przełączanie.

### Konsekwencje

Musimy wspierać widoki agregujące (cross-workspace) bez mieszania “organizacji” projektów.

---

## ADR-0003: Meta-stany (stage) i statusy per projekt

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

System ma stałe meta-stany:

* INBOX, ACTIVE, DONE

Statusy:

* są dynamiczne i per projekt
* każdy status ma przypisany stage: ACTIVE lub DONE
* INBOX nie używa statusu projektu

DONE oznacza archiwum/zakończenie i może mieć wiele statusów (np. done, archived, abandoned).

### Uzasadnienie

Użytkownik ma pełną kontrolę nad workflow, a system ma prostą logikę “co jest w inboxie / w toku / zakończone”.

### Konsekwencje

Widoki i filtry mogą działać w oparciu o stage, nawet jeśli statusy różnią się między projektami.

---

## ADR-0004: Inbox jako poczekalnia + “gnicie” + listy systemowe

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

Inbox to poczekalnia na zadania wymagające decyzji (szczególnie pod przyszłe integracje).

Inbox ma:

* sygnał „gnicia” dla zadań długo leżących
* domyślne sortowanie: najnowsze na górze
* widok “Spoiled” jako filtr: elementy starsze niż N dni (konfigurowalne)

Systemowe listy związane z Inbox:

* Inbox (aktywny)
* Snoozed
* Rejected
* Spoiled

### Uzasadnienie

Inbox ma redukować stres i chaos, zamiast od razu wrzucać wszystko do “to do”.

### Konsekwencje

Musimy wspierać stan “snoozed” i “rejected” niezależnie od workflow projektów.

---

## ADR-0005: Snooze i domyślna godzina per user

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* Snooze domyślnie odkłada do jutra.
* Po kliknięciu użytkownik może wybrać datę.
* Domyślna godzina snooze jest ustawieniem **per user**.

### Uzasadnienie

Każdy użytkownik ma inną “poranną godzinę startu”, więc ustawienie per workspace byłoby niejednoznaczne.

### Konsekwencje

Ustawienia użytkownika muszą uwzględniać domyślną godzinę snooze.

---

## ADR-0006: Rejected i Undo/Reguła

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* Odrzucenie elementu w Inboxie przenosi go do listy Rejected.
* Po akcji (accept/snooze/reject) pojawia się popup:

  * Cofnij (undo) 10 sekund, tylko ostatnia akcja
  * Reguła — tworzenie reguły na bazie elementu (wstępnie wypełnione warunki)
* Zmiana widoku “commit’uje” akcję i zamyka popup.

### Uzasadnienie

Szybka obsługa Inboxa, z możliwością uczenia systemu reguł bez ręcznego klikania w ustawienia.

### Konsekwencje

UI i logika muszą wspierać krótkie okno undo oraz generator reguł z kontekstu elementu.

---

## ADR-0007: Usuwanie: soft delete i brak kosza w MVP

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* Nie ma hard delete.
* “Usuń zadanie” powoduje zniknięcie ze wszystkich widoków.
* W MVP brak widoku kosza/restore (może być później).
* Użytkownik może stworzyć status typu “deleted” jako element workflow (to nie to samo co usunięcie).

### Uzasadnienie

Uproszczenie UX w MVP i spójność: “usuń” ma być jednoznaczne.

### Konsekwencje

Nie ma “ratunku” z poziomu UI w MVP — cofnięcie tylko przez Undo (jeśli dotyczy) lub brak.

---

## ADR-0008: Custom fields (MVP) + wymagane pola + defaulty

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

Custom fields per projekt, typy w MVP:

* text, number, date (dzień), select, bool

Wymagalność:

* ustawiana per projekt
* stage/status jako override na projekt (opcjonalny poziom)
* jeśli pole jest wymagane, musi mieć domyślną wartość (lub dać się sensownie uzupełnić w akceptacji)

Defaulty:

* wspieramy defaulty statyczne
* dla dat wspieramy defaulty dynamiczne (np. today/tomorrow)

### Uzasadnienie

Elastyczność + przewidywalność: użytkownik nie powinien “utknąć” przy akceptacji.

### Konsekwencje

Akceptacja z Inboxa może wymagać uzupełnienia pól, ale wymagane pola muszą być możliwe do wypełnienia.

---

## ADR-0009: Widoki: typy, scope, instancje

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* Typy widoków MVP: Inbox/List/Schedule/Board/Table
* Widoki są instancjami konfigurowalnymi (filtry, sortowanie, grupowanie, ustawienia)
* Widoki mogą być:

  * per workspace
  * globalne (obejmujące wiele workspace)
* Globalne widoki są osobnym bytem, nie tylko “trybem” UI.

### Uzasadnienie

Użytkownik chce wielu wariantów tego samego widoku (np. Board po statusie i Board po priorytecie).

### Konsekwencje

Musimy przechowywać konfigurację widoku i umieć ją edytować.

---

## ADR-0010: Sortowanie: manualne per widok + multi-sort

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* Widoki wspierają multi-sort automatyczny.
* Ręczne sortowanie jest osobnym trybem:

  * zapisywane per widok i per user
  * przełączenie na auto-sort nie niszczy ręcznej kolejności (wraca po powrocie)

### Uzasadnienie

Użytkownicy mają różne strategie: jedni “priorytetują ręcznie”, inni wolą reguły.

### Konsekwencje

Manual order musi być niezależny od sortów automatycznych.

---

## ADR-0011: GroupBy: pojedyncze, schedule buckety, board po select

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

MVP groupBy tylko po jednym wymiarze.

Schedule:

* buckety: Today / Tomorrow / This Week / Later / No date

Board:

* groupBy po polu select (w tym status) — każda wartość = kolumna

### Uzasadnienie

Minimalna złożoność przy zachowaniu dużej użyteczności.

### Konsekwencje

Zaawansowane mapowania (wiele wartości do jednej kolumny, custom buckety) są po MVP.

---

## ADR-0012: Deadline jako data i interpretacja “do końca dnia usera”

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* Deadline jest datą (dzień), bez godzin.
* Interpretacja: “do końca dnia użytkownika”.
* Schedule pokazuje zadania z deadline=dzisiaj jako “Dzisiaj”.

### Uzasadnienie

Prostszy UX i mniejsze ryzyko problemów z czasem.

### Konsekwencje

Jeśli kiedyś dodamy godziny, będzie to nowe pole/rozszerzenie, nie zmiana znaczenia.

---

## ADR-0013: Reguły Inbox (auto-triage) per workspace

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* Reguły są per workspace.
* Domyślnie brak reguł.
* Użytkownik może tworzyć reguły ręcznie albo “z elementu” (przycisk Reguła po akcji).
* Auto-accept działa tylko, jeśli da się spełnić wymagane pola projektu (z defaultami).

### Uzasadnienie

Użytkownik kontroluje automatyzację jak w mailu: nic nie dzieje się “po cichu” bez jego decyzji.

### Konsekwencje

Musimy zapewnić bezpieczne i przewidywalne działanie reguł oraz łatwe ich tworzenie.

---

## ADR-0014: Multi-user w MVP bez współdzielenia workspace

**Status:** Accepted
**Data:** 2025-12-24

### Decyzja

* System wspiera wielu użytkowników.
* W MVP workspace nie jest współdzielony (jeden użytkownik na workspace), ale model i architektura są gotowe na przyszłe współdzielenie.

### Uzasadnienie

Chcemy mieć prosty produkt w MVP, ale bez blokowania rozwoju.

### Konsekwencje

Wszystkie funkcje muszą działać w oparciu o kontekst workspace, nawet jeśli w MVP jest “zawsze jeden członek”.

---

## ADR-0015: Stack techniczny dla MVP buildera automatyzacji

**Status:** Accepted
**Data:** 2026-07-01

### Decyzja

Pierwszy działający MVP buildera automatyzacji budujemy w obecnym stacku:

* frontend: React + TypeScript + Vite + Mantine
* backend: Go + Chi
* persistence na start: lokalny store JSON w backendzie
* hosting/deploy: pojedynczy frontend + API za prostym reverse proxy lub na jednym VPS

### Uzasadnienie

Najważniejsze jest dowiezienie pętli: logowanie -> konfiguracja workflow -> zapis -> run. Obecny stack jest już częściowo gotowy, szybki w developmentcie i tani operacyjnie. JSON store wystarcza do walidacji produktu bez dokładania migracji i dodatkowej warstwy danych przed pierwszym użyciem.

### Konsekwencje

Po walidacji buildera workflow execution i konfiguracje przenosimy do właściwej bazy danych, ale bez zmiany kontraktu HTTP ani UI buildera.

---

Jeśli chcesz, mogę Ci to od razu spakować w strukturę repo:

* `docs/adr/ADR-0001-...md` itd.
* plus `docs/adr/README.md` z krótką instrukcją dodawania kolejnych ADR.
