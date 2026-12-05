# Dedukcja naturalna — aplikacja

Statyczna aplikacja bez budowania: `index.html`, `css/app.css` i skrypty w `js/`.
Na stronie jest osadzona w ramce w `../dedukcja.html`.

Pięć działów (zakładki pod nagłówkiem):

- **Rachunek zdań** — dedukcja naturalna z rozdz. 2.9 skryptu, uzupełniona o regułę (wś) — prawo wyłączonego środka α ∨ ¬α bez przesłanek (w tabeli reguł obok „założenia”; dostępna też w rachunku kwantyfikatorów, ale dowodzący i podpowiedzi z niej nie korzystają) (link `#d=…`),
- **Rachunek kwantyfikatorów** — dedukcja naturalna z rozdz. 3.3: termy z funkcjami (także stałe liczbowe 0, 42),
  relacje pisane między argumentami (=, <, >, ≤, ≥, ≠ jako skrót ¬(x = y)), symbole relacyjne p–t, P–S, φ, ψ
  (φ, ψ, χ to schematy: przy wpisywaniu podaje się w nawiasie ich zmienne wolne — `φ(x)`, `φ(x, y)`, a `φ()`
  bez zmiennych wolnych (na ekranie: φ); samo `φ`, `φ(a)` czy `φ(x, x)` to błąd; podstawienie daje φ[x/a],
  nie φ(a), i tak się je wpisuje: `φ[x/a]`, `φ(x, y)[y/a]`; linki i zapisane dowody czytają też starszy zapis),
  reguły (∀i), (∀e), (∃i), (∃e), okna ze świeżymi zmiennymi, dowód słowny ze strukturą 𝔄 i wartościowaniami
  (link `#q=…`); aplikacja zakłada, że dowodzone formuły są tautologiami (bez kontrprzykładów),
- **Rezolucja** — rezolucyjne dowody sprzeczności dla rachunku zdań z rozdz. 2.7 (link `#r=…`):
  albo wyprowadzenie klauzuli pustej ⊥, albo wartościowanie spełniające wszystkie klauzule,
- **Typowanie** — zadania jak na kolokwium nr 3 i egzaminach (link `#t=…`): dane są funkcje (`f : (A × B)^C → (A × C)^B`)
  i elementy, a obok wyrażeń wpisuje się ich typ (`(A x C)^B` albo `B -> A x C`) albo „NIE”; także budowanie wyrażenia
  o zadanym typie (kolokwium nr 2, 2018). Typy są równe tylko jako napisy (zbiory A, B, C są dowolne), a zbiory liczb
  zawierają się w sobie jak w matematyce ({0, 1} ⊆ ℕ ⊆ ℤ ⊆ ℚ ⊆ ℝ; liczbę sprawdza się po wartości: 1 ∈ {0, 1});
  A × B × C to trójki (Def. 82), a nie pary par. Rozwiązanie: drzewo wyprowadzenia typu i opis kroków,
- **Unifikacja** — zadania jak na egzaminach (rozdz. 12.2, link `#u=…`): obok par termów wpisuje się najogólniejszy
  unifikator (`[x/a, y/g(a)]`) albo „NIE”; dobry jest każdy najogólniejszy unifikator w sensie Def. 185 (także
  przemianowanie, np. `[y/x]` zamiast `[x/y]`). Termy i ich unifikację widać jako drzewa (SVG) — poddrzewa wstawione
  za zmienne w kolorze zmiennej; rozwiązanie pokazuje przebieg algorytmu z rysunku 13.

W typowaniu i unifikacji zadania są z menu „Przykłady” (z kolokwiów, egzaminów i zad. 645 ze skryptu; w polu
`official` — odpowiedzi z opublikowanych rozwiązań, a tam, gdzie ich nie ma, policzone — do testów), losowane (trzy poziomy, ziarno w opisie zadania) albo
wpisane przez użytkownika. Rozwiązanie z wyjaśnieniem można otworzyć po pierwszym sprawdzeniu odpowiedzi; link
udostępnia samo zadanie, bez odpowiedzi.

Każdy dział ma osobny zapis w localStorage i osobną historię. Podpowiedzi działają tylko w zadaniach przykładowych —
w każdym dziale to 5–10 zadań z kolokwiów i egzaminów, do których opublikowano rozwiązania (pierwsza grupa menu
„Przykłady”); pozostałe zadania z kolokwiów i egzaminów oraz zadania ze skryptu rozwiązuje się samodzielnie.

## Struktura

Rdzeń bez DOM-u (`js/`, działa też w Node):

- `formula.js` — formuły: parser z limitami, wypisywanie (tekst, HTML, LaTeX — kwantyfikator, po którym coś stoi,
  w nawiasach, bo na kolokwiach zasięg sięga do nawiasu), semantyka i kontrprzykłady,
- `text.js` — tekst z formułami jako segmenty, niezależny od formatu wyjściowego,
- `proof.js` — drzewa dowodów z oknami (i wnioskami wyciągniętymi w oknach z założeń), zapis i ścisły odczyt (limity rozmiaru),
- `rules.js` — reguły (każda opisana jednym rekordem) i weryfikacja dowodu,
- `prover.js` — automatyczny dowodzący, z którego korzystają podpowiedzi,
- `prover-fo.js` — heurystyczny dowodzący dla rachunku kwantyfikatorów (ograniczony budżet; źródło podpowiedzi),
- `explain.js` — opisy kroków, podpowiedzi i dowód w języku naturalnym (semantyczny: wartościowanie σ, okna jako przypadki),
- `render.js` — HTML/tekst/LaTeX z segmentów oraz rysunek dowodu,
- `export.js` — kod LaTeX, układ obrazka, SVG i PNG,
- `resolution.js` — klauzule, rezolwenty (Def. 47), spełnialność (DPLL), szukanie dowodu sprzeczności, podpowiedzi, praca nad zadaniem (usuwanie rezolwent, drzewo dowodu), zapis i ścisły odczyt,
- `random.js` — powtarzalne losowanie (ziarno) dla losowych zadań z typowania i unifikacji,
- `typing.js` — typy (zbiory: A, ℕ, 𝒫(…), {0, 1}, ×, potęga/strzałka) i wyrażenia (zastosowanie, złożenie ∘, pary): parsery z limitami,
  wypisywanie, wyprowadzenie typu z miejscem błędu, wyjaśnienia jako segmenty, ocena odpowiedzi, losowe zadania (ziarno),
- `unify.js` — termy, podstawienia (Def. 183), algorytm z rysunku 13 z zapisem kroków, najogólniejszy unifikator (Def. 185:
  dopasowanie σ = ρσ′), ocena odpowiedzi, układ drzew termów, losowe zadania (ziarno),
- `examples.js` — przykłady każdego działu jako `{ GROUPS, LIST, isSample }`: `Examples.PROP`, `Examples.FO` i `Examples.RES`
  (zadania przykładowe z podpowiedziami w grupach `przyk`, `qprzyk`, `rprzyk`; dalej kolokwia, egzaminy i skrypt)
  oraz `{ GROUPS, LIST }` dla typowania i unifikacji: `Examples.TYP`, `Examples.UNI`.
  Zadanie z kolokwium lub egzaminu, które powtarza się w innym źródle, jest w menu raz (z dopiskiem „też …”).

Interfejs (`js/ui/`):

- `kit.js` — narzędzia (ikony, komunikaty, schowek, okna modalne, bezpieczny localStorage, historia cofnij/ponów, kodowanie linków),
- `store.js` — stan, historia, zapis i linki; każda zmiana dowodu przechodzi przez `commit()`, który pilnuje limitów
  (także tego, by zapis dał się odczytać: limity parsera, stała liczba argumentów symboli) i w razie problemu cofa zmianę,
- `actions.js` — akcje użytkownika (reguły w obu trybach, edycja drzewa — m.in. cofanie kroku i całego poddrzewa, przykłady),
- `workspace.js` — widok obszaru roboczego, tabeli reguł i paska akcji,
- `ask.js`, `hints.js`, `exporter.js`, `present.js`, `tutorial.js`, `fireworks.js` — kreator formuł, podpowiedzi, eksport, prezentacja, samouczek, fajerwerki,
- `res.js` — widok działu „Rezolucja” (lista klauzul, wartościowanie, podpowiedzi, drzewo dowodu, własna historia, zapis i link),
- `quizwork.js` — praca nad zadaniem w działach z prostokątami na odpowiedzi, bez DOM: odpowiedzi, oceny, zapis
  (z wersją formatu), historia (krok na zmianę odpowiedzi i na każde działanie), dane linku,
- `quiz.js` — wspólny widok tych działów: zadanie, pola, sprawdzanie (Enter i „Sprawdź”), rozwiązania, link,
  paleta symboli na dolnym pasku,
- `typ.js`, `uni.js` — widoki działów „Typowanie” i „Unifikacja” (treść zadania, podgląd odpowiedzi, wyjaśnienia,
  drzewo wyprowadzenia typu, drzewa termów w SVG, kroki algorytmu unifikacji, okna własnych zadań),
- `main.js` — start aplikacji, zakładki działów, motyw, ustawienia, wspólny pasek akcji i skróty klawiszowe (przekazywane do bieżącego działu;
  działy z własnym widokiem — rezolucja, typowanie, unifikacja — mają wspólny zestaw funkcji: `VIEWS`).

Skrypty to zwykłe pliki (bez modułów ES), które dzielą przestrzeń nazw `ND`,
więc kolejność znaczników `<script>` w `index.html` ma znaczenie.

## Testy

```
node dedukcja/tests/core.test.js
node dedukcja/tests/store.test.js
node dedukcja/tests/actions.test.js
node dedukcja/tests/hints.test.js
node dedukcja/tests/facts.test.js
node dedukcja/tests/fo.test.js
node dedukcja/tests/res.test.js
node dedukcja/tests/typing.test.js
node dedukcja/tests/unify.test.js
node dedukcja/tests/quiz.test.js
```

## Po każdej zmianie

Podbij parametr `?v=…` przy plikach w `index.html` oraz przy ramce w `../dedukcja.html`
(dwa miejsca) — inaczej przeglądarki mogą długo trzymać stare wersje plików.
