Poniżej masz dokument zebranych ustaleń „biznesowych” dla MVP (bez modeli danych, DB i technikaliów). Możesz go wkleić do repo jako `PRODUCT_DECISIONS.md` albo `SPEC.md`.

---

# Ustalenia produktu: ToDo / Task Platform (MVP)

## 1. Cel produktu

Aplikacja do zarządzania zadaniami, która:

* ma **wiele widoków** dopasowanych do potrzeb użytkownika,
* wspiera **dowolne cechy (custom fields)** do opisywania zadań,
* ma **Inbox** jako “poczekalnię” dla zadań (szczególnie pod przyszłe integracje),
* pozwala budować osobiste workflow (statusy, widoki, reguły).

## 2. Zakres MVP

### MVP zawiera

* Multi-user oraz multi-workspace.
* Logowanie: e-mail + hasło oraz Google.
* Widoki: **Inbox**, **List**, **Schedule**, **Board**, **Table**.
* Możliwość tworzenia projektów i statusów per projekt.
* Custom fields per projekt: text, number, date, select, bool.
* Ręczne sortowanie per widok (osobne od sortowania automatycznego).
* Reguły automatyczne dla Inboxa (auto-accept/snooze/reject) definiowane przez użytkownika.

### MVP nie zawiera

* Widoku „karteczek/canvas”.
* Widoku „diagram przejść”.
* Integracji zewnętrznych (mail/Jira/kalendarz/Zapier itp.).
* Rozbudowanego zarządzania użytkownikami w polach typu „autor/odbiorca” itp.
  (poza podstawowym `assignedTo` jako cechą systemową – mało użyteczne w MVP).
* Współdzielenia workspace między użytkownikami (docelowo tak, ale nie w MVP).
* Widoku/ekranu “Kosz” do przywracania usuniętych elementów.

## 3. Workspaces, projekty i widoki

### Workspace

* Użytkownik może mieć wiele workspace (np. prywatny i służbowy).
* W MVP workspace nie jest współdzielony, ale produkt ma być gotowy na to w przyszłości.
* Użytkownik ma role w workspace: **owner** i **member** (w MVP realnie owner).

### Projekt

* Zadania (po zaakceptowaniu z Inboxa) **zawsze należą do projektu**.
* Jeśli użytkownik nie wie gdzie przypisać zadanie – tworzy nowy projekt.
* Projekty mogą mieć własny kolor (do rozróżniania w widokach).

### Widoki

* Widoki należą do użytkownika i są konfigurowalne (filtry/sort/grupowanie/ustawienia).
* Widoki są bytami niezależnymi (można mieć wiele instancji tego samego typu widoku).
* Widoki są przypisane do workspace, ale można też mieć widoki obejmujące **wiele workspace naraz**.
* Przy wyświetlaniu „wszystkich workspace” widoki mogą być pogrupowane w menu według workspace.

## 4. Meta-stany (stage) i statusy (workflow)

### Meta-stany (stage)

System ma stałe meta-stany:

* **INBOX**
* **ACTIVE**
* **DONE**

Zasady:

* `INBOX` dopuszcza zadanie bez projektu i bez statusu.
* `ACTIVE` i `DONE` zawsze oznaczają zadanie przypisane do projektu oraz do konkretnego statusu projektu.
* Meta-stan jest podstawą dla logiki widoków (np. domyślne ukrywanie DONE).

### Statusy

* Statusy są **dynamiczne** i tworzone per projekt.
* Status zawsze należy do jednego z meta-stanów: `ACTIVE` albo `DONE`.
* Przykłady:

  * `ACTIVE`: To do, In progress, In review, In rollout…
  * `DONE`: Done, Archived, Abandoned… (dowolne wg użytkownika)

### DONE jako archiwum

* DONE oznacza zakończenie/archiwum.
* Domyślnie elementy DONE są ukryte w większości widoków (poza boardem i wyjątkami opisanymi niżej).
* Widoki mogą mieć ustawienie: **“pokazuj DONE jeszcze przez X czasu”** (minuty/godziny/dni), żeby zakończone nie znikały natychmiast.
* Po wyłączeniu ukrywania DONE, w widokach:

  * na liście zadanie DONE jest przekreślone,
  * w harmonogramie DONE trafia do sekcji „Zrobione”.

### Inbox a status

* Zadania w Inboxie nie mają statusu projektu (status jest nieustalony do czasu akceptacji).
* Akceptacja zadania z Inboxa przenosi je do projektu oraz nadaje mu status domyślny lub wybrany przez użytkownika.

## 5. Inbox (poczekalnia)

### Rola Inboxa

Inbox jest miejscem, gdzie trafiają zadania wymagające wstępnego “oswojenia” i decyzji:

* czy zaakceptować,
* do którego projektu przypisać,
* jakie wartości pól ustawić.

Inbox nie ma zasypywać użytkownika pracą bez kontekstu.

### Prezentacja i “gnicie”

* Inbox jest listą.
* Domyślne sortowanie Inboxa: **od najnowszych** (nowe na górze).
* Zadania, które “leżą” w Inboxie długo, mają sygnał wizualny „gnicia” (minimalistycznie na MVP).
* “Spoiled” to widok/filtr: elementy w Inboxie starsze niż N dni (N konfigurowalne w ustawieniach użytkownika, domyślnie np. 30).

### Snooze

* Inbox ma funkcję **Snooze**:

  * domyślnie do jutra,
  * po kliknięciu użytkownik może wybrać datę (kalendarz).
* Zadanie po snooze znika z aktywnego Inboxa i wraca później.
* Użytkownik ma osobną listę/widok **Snoozed**.
* Użytkownik może ustawić **domyślną godzinę snooze** (per user).

### Rejected

* Użytkownik może odrzucić element w Inboxie.
* Odrzucone trafiają do listy/widoku **Rejected** (do ewentualnego przywrócenia w przyszłości).
* Odrzucenie nie jest tym samym co usunięcie.

### Undo + „Reguła”

Po wykonaniu akcji na Inbox itemie (np. accept/reject/snooze) UI pokazuje popup:

* **Cofnij** (undo) – działa 10 sekund na ostatnią akcję.
* **Reguła** – otwiera tworzenie reguły na bazie tego elementu, z wstępnie uzupełnionymi warunkami.

Zmiana widoku „commit’uje” (zamyka) możliwość undo.

## 6. Wymagane pola i akceptacja z Inboxa

### Custom fields

* Zadania mają zestaw cech “custom fields” per projekt.
* Typy pól w MVP: text, number, date (dzień), select (lista wartości w projekcie), bool.

### Wymagalność pól

* Wymagane pola są ustawiane per projekt.
* Projekt może mieć różne wymagania zależnie od etapu:

  * bazowo per projekt,
  * per stage/status jako override (bardziej zaawansowane, ale obsługiwane).
* Dla uproszczenia UX: użytkownik zarządza głównie wymaganiami „na poziomie projektu”, a override’y są opcjonalne.

### Default values i zasada bezpieczeństwa

* Pola mogą mieć wartości domyślne.
* Domyślne wartości mogą być dynamiczne dla dat (np. today, tomorrow).
* Przyjmujemy zasadę:

  * jeśli pole jest wymagane, musi dać się automatycznie uzupełnić (default lub propozycja),
  * lub inaczej: nie można uczynić pola wymaganym, jeśli nie da się go sensownie zdefaultować (MVP).

### Accept dialog

* Akceptacja z Inboxa może wymagać uzupełnienia wymaganych pól projektu.
* UI akceptacji:

  * wymagane pola na górze,
  * wartości wstępnie uzupełnione, jeśli są dostępne (defaulty/propozycje).

## 7. Widoki: sortowanie, grupowanie, ręczne kolejności

### Sortowanie

* Widoki mogą mieć sortowanie automatyczne po dowolnych cechach (multi-sort).
* Ręczne sortowanie jest osobnym trybem:

  * jest zapisywane per widok,
  * nie miesza się z auto-sort,
  * przełączenie na auto-sort “zamraża” ręczną kolejność, a powrót przywraca ją.

### GroupBy

* GroupBy w MVP jest tylko po jednym polu.
* Schedule:

  * grupowanie na bucketach deadlinów: Today / Tomorrow / This Week / Later / No date.
* Board:

  * grupowanie po polu typu select (np. status lub inny select), każda wartość = kolumna.
* W przyszłości: możliwość mapowania wielu wartości do jednej kolumny / custom bucketów w schedule.

## 8. Czas i deadline

* Deadline jest **datą** (dzień), nie godziną.
* Deadline jest interpretowany jako “do końca dnia użytkownika”.
* Schedule pokazuje „Dzisiaj” dla zadań z deadline=dzisiaj niezależnie od godziny (bo jej nie ma).

(Osobne timestampy do historii i zdarzeń są niezależne od deadline i są traktowane jako obiektywny moment w czasie, a renderowane w strefie użytkownika.)

## 9. Usuwanie (soft delete)

* Nie ma hard delete.
* “Usuń zadanie” oznacza ukrycie go z całej aplikacji (z list, boardów i wszystkich widoków).
* W MVP nie ma ekranu „Kosz” do odzyskiwania, ale może zostać dodany później.
* Użytkownik może stworzyć własny status o nazwie np. “deleted” i używać go w workflow – ale to nie jest to samo co akcja “usuń”.
  W takim statusie zadanie może pozostać widoczne (np. przekreślone) zależnie od widoku.

## 10. Reguły Inbox (auto-triage)

* Reguły są definiowane przez użytkownika, per workspace.
* Domyślnie brak reguł.
* Reguły mogą automatycznie:

  * zaakceptować,
  * odroczyć (snooze),
  * odrzucić.
* Auto-accept działa tylko, jeśli da się spełnić wymagania projektu (w tym domyślne wartości pól).

## 11. Integracje (po MVP)

* MVP nie ma integracji zewnętrznych.
* Produkt jest projektowany z myślą o integracjach w przyszłości:

  * zadania mogą mieć “źródło”,
  * w Inboxie mogą pojawić się propozycje wartości pól wyciągnięte z danych źródłowych.
* Plan na przyszłość:

  * w Inboxie integracje mogą działać jak “mirror” (odświeżanie),
  * po akceptacji zadanie staje się “snapshot”, żeby nie psuć edycji użytkownika,
  * możliwy link do oryginału.

---

## Załączniki / artefakty techniczne

* Specyfikacja API, DTO, schemat DB oraz pozostałe elementy techniczne znajdują się w osobnych materiałach (już wygenerowane w rozmowie).

---

Jeśli chcesz, mogę to też przepisać do krótszej wersji „one-pager” (maks 1–2 strony) albo do formatu ADR (Decision Records), ale ten dokument jest już dobry jako wspólne źródło prawdy pod implementację MVP.
