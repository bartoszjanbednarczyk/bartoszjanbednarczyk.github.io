/* =====================================================================
   Przykłady działów: dedukcja naturalna w rachunku zdań i w rachunku kwantyfikatorów, zbiory klauzul
   do rezolucji ({ GROUPS, LIST, isSample }) oraz zadania z typowania i unifikacji ({ GROUPS, LIST }).
   Podpowiedzi działają tylko w zadaniach przykładowych (pierwsza grupa każdego działu, isSample):
   to kilka zadań z kolokwiów i egzaminów, do których opublikowano rozwiązania (wybrane_rozwiazania).
   Pozostałe zadania z kolokwiów i egzaminów oraz zadania ze skryptu rozwiązuje się samodzielnie.
   Zadanie identyczne z zadaniem przykładowym występuje w menu raz — przy zadaniu przykładowym
   (np. „też przykład 57 ze skryptu”), bo podpowiedzi zależą od formuły, a nie od pozycji w menu.
   Wymaga modułów formula.js i proof.js (resolution.js — dopiero przy sprawdzaniu zbiorów klauzul,
   więc testy bez rezolucji mogą wczytać ten moduł).
   ===================================================================== */
(function (ND) {
  'use strict';
  const { V, NOT, AND, OR, IMP, BOT } = ND.F;
  const { node, box } = ND.Proof;

  /* =====================================================================
     Rachunek zdań (rozdz. 2.9)
     ===================================================================== */

  const GROUPS = Object.freeze([
    { id: 'przyk', title: 'Przykładowe zadania — z podpowiedziami' },
    { id: 's29', title: 'Rozdział 2.9' },
    { id: 'z41', title: 'Zadanie 41 — tautologie' },
    { id: 'kol', title: 'Kolokwia (sprawdzian nr 1)' },
    { id: 'egz', title: 'Egzaminy' },
    { id: 'demo', title: 'Gotowe dowody ze skryptu' },
  ]);

  /** Przykład 48 ze skryptu: ¬(p ∨ q) ⇒ ¬p ∧ ¬q. */
  function demo48() {
    const p = V('p'), q = V('q'), pq = OR(p, q), h = NOT(pq);
    const side = (x, rule) => node(NOT(x), 'notI', [box(x, node(BOT, 'notE', [node(pq, rule, [node(x, 'hyp')]), node(h, 'hyp')]))]);
    return node(IMP(h, AND(NOT(p), NOT(q))), 'impI', [box(h, node(AND(NOT(p), NOT(q)), 'andI', [side(p, 'orI1'), side(q, 'orI2')]))]);
  }

  /** Przykład 49 ze skryptu: p ∨ ¬p (schemat dowodu prawa wyłączonego środka). */
  function demo49() {
    const p = V('p'), lem = OR(p, NOT(p)), h = NOT(lem);
    const notP = node(NOT(p), 'notI', [box(p, node(BOT, 'notE', [node(lem, 'orI1', [node(p, 'hyp')]), node(h, 'hyp')]))]);
    return node(lem, 'nnE', [node(NOT(h), 'notI', [box(h, node(BOT, 'notE', [node(lem, 'orI2', [notP]), node(h, 'hyp')]))])]);
  }

  /**
   * proof — funkcja budująca gotowy dowód (tylko w grupie „demo”).
   * Grupa „przyk” (od najłatwiejszego): wszystkie zadania z dedukcji naturalnej w rachunku zdań,
   * których rozwiązania opublikowano — tylko w nich działają podpowiedzi.
   */
  const LIST = Object.freeze([
    { group: 'przyk', title: 'Kolokwium 1, 2024 (A)', formula: '((p -> q) | r) & ~r -> (p -> q)', note: 'zad. 2' },
    { group: 'przyk', title: 'Kolokwium 1, 2023 (D)', formula: 'p & (q | r) -> (p & q) | (p & r)', note: 'zad. 2 · rozdzielność' },
    { group: 'przyk', title: 'Kolokwium 1, 2023 (A)', formula: 'p | (q & r) -> (p | q) & (p | r)', note: 'zad. 4 · rozdzielność · też zadanie 146 (1) ze skryptu' },
    { group: 'przyk', title: 'Kolokwium 1, 2024 (D)', formula: '((p -> q) -> (q -> p)) -> (q -> p)', note: 'zad. 1' },
    { group: 'przyk', title: 'Kolokwium 1, 2011 (C)', formula: '(~p -> F) -> p', note: 'zad. 2 · reguła dowodu nie wprost' },

    { group: 's29', title: 'Przykład 48', formula: '~(p|q) -> ~p & ~q', note: 'prawo De Morgana' },
    { group: 's29', title: 'Przykład 49', formula: 'p | ~p', note: 'prawo wyłączonego środka' },
    { group: 's29', title: 'Zadanie 141', formula: '~(p&q) -> ~p | ~q', note: 'wymaga (¬¬e)' },
    { group: 's29', title: 'Zadanie 143', formula: '((p->q)->p)->p', note: 'prawo Peirce’a' },
    { group: 's29', title: 'Zadanie 144', formula: '(~q -> ~p) -> (p -> q)', note: 'kontrapozycja' },
    { group: 's29', title: 'Zadanie 145', formula: '(p->q) & (q->r) & ~r & (p|s) & (s->t) -> t', note: 'okulary pana Hilarego' },
    { group: 's29', title: 'Zadanie 146 (2)', formula: '(p | q) & (p | r) -> p | (q & r)', note: 'rozdzielność · zadanie 146 (1) — wśród przykładowych' },
    { group: 's29', title: 'Str. 52', formula: 'p -> (p -> q) -> q', note: 'przykład w notacji sekwentowej' },

    { group: 'z41', title: '41.1', formula: '(p -> q) & p -> q', note: 'modus ponens' },
    { group: 'z41', title: '41.2', formula: '(p -> q) & ~q -> ~p', note: 'modus tollens' },
    { group: 'z41', title: '41.3', formula: '(p | q -> r) -> p -> r', note: 'prawo kompozycji · też egz. połówkowy 2011 i poprawka 2013' },
    { group: 'z41', title: '41.4', formula: '(p | q -> r) -> q -> r', note: 'prawo kompozycji' },
    { group: 'z41', title: '41.5', formula: 'p & q -> p', note: 'prawo symplifikacji' },
    { group: 'z41', title: '41.6', formula: 'q -> p | q', note: 'prawo symplifikacji' },
    { group: 'z41', title: '41.7', formula: 'p -> q -> p', note: 'prawo symplifikacji' },
    { group: 'z41', title: '41.8', formula: '~p -> p -> q', note: 'prawo Dunsa Szkota' },
    { group: 'z41', title: '41.9', formula: '(p -> r) & (q -> r) & (p | q) -> r', note: 'prawo dylematu konstrukcyjnego' },
    { group: 'z41', title: '41.10', formula: '(p & q -> r) -> p -> q -> r', note: 'prawo eksportacji · też kol. 2012 i 2022' },
    { group: 'z41', title: '41.11', formula: '(p -> q -> r) -> p & q -> r', note: 'prawo importacji · też kol. 2022' },
    { group: 'z41', title: '41.12', formula: '(p -> ~p) -> ~p', note: 'prawo redukcji do absurdu' },
    { group: 'z41', title: '41.13', formula: '~(p & ~p)', note: 'prawo sprzeczności' },
    { group: 'z41', title: '41.14', formula: 'p | ~p', note: 'prawo wyłączonego środka' },
    { group: 'z41', title: '41.15', formula: '(p -> q) -> (q -> r) -> p -> r', note: 'prawo sylogizmu hipotetycznego' },
    { group: 'z41', title: '41.16', formula: '((p -> q) -> p) -> p', note: 'prawo Peirce’a' },
    { group: 'z41', title: '41.17', formula: '(~p -> p) -> p', note: 'prawo Claviusa' },
    { group: 'z41', title: '41.18', formula: '(p -> p) & (p -> p)', note: 'prawo tożsamości: p ⇔ p jako skrót' },

    { group: 'kol', title: 'Kolokwium 1, 2011 (A)', formula: '(p -> q) -> (~q -> ~p)', note: 'zad. 2 · kontrapozycja' },
    { group: 'kol', title: 'Kolokwium 1, 2013 (A)', formula: 'p & ~q -> ~(p -> q)', note: 'zad. 4' },
    { group: 'kol', title: 'Kolokwium 1, 2013 (D)', formula: '(p -> q & r) -> (p -> q) & (p -> r)', note: 'zad. 3 · też egzamin 2014, zad. 4' },
    { group: 'kol', title: 'Kolokwium 1, 2014 (A)', formula: '(p -> r) & (q -> r) -> (p | q -> r)', note: 'zad. 4' },
    { group: 'kol', title: 'Kolokwium 1, 2014 (C)', formula: '(p -> q) & (p -> r) -> (p -> q & r)', note: 'zad. 4' },
    { group: 'kol', title: 'Kolokwium 1, 2016 (A)', formula: '~p & ~q -> ~(p | q)', note: 'zad. 5 · prawo De Morgana' },
    { group: 'kol', title: 'Kolokwium 1, 2016 (D)', formula: '~p | ~q -> ~(p & q)', note: 'zad. 4 · prawo De Morgana' },

    { group: 'egz', title: 'Poprawka 2015', formula: '(p -> q) | (p -> r) -> (p -> q | r)', note: 'zad. 3' },
    { group: 'egz', title: 'Egzamin 2016', formula: '(a & b) | (~a & ~b) -> (a -> b)', note: 'zad. 6 · też poprawka 2023, zad. 5' },
    { group: 'egz', title: 'Poprawka 2016', formula: '(p -> q) & (p -> r) -> (p -> q | r)', note: 'zad. 3' },
    { group: 'egz', title: 'Egzamin 2017', formula: '~a & (b -> a) -> ~b', note: 'zad. 6 · modus tollens' },
    { group: 'egz', title: 'Poprawka 2017', formula: '(p -> q) & (q -> r) -> (p | q -> r)', note: 'zad. 3' },
    { group: 'egz', title: 'Egzamin 2018', formula: 'p -> (q & r) | p', note: 'zad. 6' },
    { group: 'egz', title: 'Poprawka 2018', formula: 'p & q -> (~p -> q)', note: 'zad. 5' },
    { group: 'egz', title: 'Egzamin 2020', formula: '(p -> ~q) -> (q -> ~p)', note: 'zad. 6' },
    { group: 'egz', title: 'Poprawka 2022', formula: 'p & (q -> r) -> (p & q -> p & r)', note: 'zad. 3' },
    { group: 'egz', title: 'Egzamin 2023', formula: '(a -> b) & (b -> a) -> (a & b) | (~a & ~b)', note: 'zad. 3 · wskazówka: a ∨ ¬a' },

    { group: 'demo', title: 'Przykład 48', formula: '~(p|q) -> ~p & ~q', note: 'gotowy dowód', proof: demo48 },
    { group: 'demo', title: 'Przykład 49', formula: 'p | ~p', note: 'gotowy dowód', proof: demo49 },
  ].map(Object.freeze));

  /** Formuły zadań przykładowych — tylko dla nich działają podpowiedzi. */
  const SAMPLES = Object.freeze(LIST.filter(e => e.group === 'przyk').map(e => ND.F.parse(e.formula)));

  /** Czy formuła (korzeń dowodu) jest zadaniem przykładowym. */
  const isSample = f => SAMPLES.some(g => ND.F.eq(f, g));

  /* =====================================================================
     Rachunek kwantyfikatorów (rozdz. 3.3): zadania z kolokwiów i egzaminów oraz przykłady i zadania
     ze skryptu — same prawa rachunku kwantyfikatorów. Schematy φ, ψ zapisujemy jak przy wpisywaniu,
     z ich zmiennymi wolnymi w nawiasie: φ(x), ψ(x) — formuły, w których x może występować wolno,
     φ() — formuła bez zmiennych wolnych (na ekranie: φ, jak w skrypcie).
     Na kolokwiach i egzaminach zasięg kwantyfikatora sięga do nawiasu zamykającego
     („(∀x p(x) ⇒ q(x))” to ∀x (p(x) ⇒ q(x))) — tu zapisujemy to nawiasami (składnia aplikacji).
     ===================================================================== */

  const FO_GROUPS = Object.freeze([
    { id: 'qprzyk', title: 'Przykładowe zadania — z podpowiedziami' },
    { id: 'qkol', title: 'Kolokwia (sprawdzian nr 2)' },
    { id: 'qegz', title: 'Egzaminy' },
    { id: 'q33', title: 'Rozdział 3.3 — przykłady' },
    { id: 'q149', title: 'Zadania 149–169' },
    { id: 'q170', title: 'Zadania 170–179 (x nie występuje wolno w φ)' },
    { id: 'q53', title: 'Prawa z przykładów 53–55' },
    { id: 'qterm', title: 'Z termami i stałymi' },
  ]);

  const FO_LIST = Object.freeze([
    { group: 'qprzyk', title: 'Kolokwium 2, 2011 (C)', formula: '(Ex (φ(x) & ψ(x))) -> Ex φ(x)', note: 'zad. 2' },
    { group: 'qprzyk', title: 'Kolokwium 2, 2011 (A)', formula: '(Ex φ(x)) -> Ex (φ(x) | ψ(x))', note: 'zad. 2' },
    { group: 'qprzyk', title: 'Poprawka 2019', formula: '(Ex p(x)) -> ~Ax ~p(x)', note: 'zad. 8 · też przykład 57 ze skryptu' },
    { group: 'qprzyk', title: 'Kolokwium 2, 2023 (A)', formula: '(Ex f(x) = y) -> ~Az ~(f(z) = y)', note: 'zad. 4 · relacja =' },
    { group: 'qprzyk', title: 'Kolokwium 2, 2023 (D)', formula: '(Ax ~(f(x) = y)) -> ~Ez f(z) = y', note: 'zad. 2 · relacja =' },
    { group: 'qprzyk', title: 'Kolokwium 2, 2022 (A)', formula: '(Ax (φ(x) & ψ(x))) -> (Ex φ(x)) | (Ex ψ(x))', note: 'zad. 1 · luki uzupełnione jak w rozwiązaniu' },
    { group: 'qprzyk', title: 'Kolokwium 2, 2022 (D)', formula: '(Ax (φ(x) | ψ(x))) -> (Ex φ(x)) | (Ex ψ(x))', note: 'zad. 4 · luki uzupełnione jak w rozwiązaniu' },
    { group: 'qprzyk', title: 'Egzamin 2025', formula: '(Ax (f(x) > 0 -> g(x) > 0)) -> (Ey f(y) > 0) -> Ez g(z) > 0', note: 'zad. 6 · relacja > i stała 0' },

    { group: 'qkol', title: 'Kolokwium 2, 2017 (A)', formula: '(Ex (p(x) -> q(x))) -> (Ax p(x)) -> Ex q(x)', note: 'zad. 1' },
    { group: 'qkol', title: 'Kolokwium 2, 2017 (D)', formula: '(Ex p(x)) -> (Ax (p(x) -> q(x))) -> Ex q(x)', note: 'zad. 3 · na kartce (∀x p(x) ⇒ q(x)) — zasięg ∀x do nawiasu' },
    { group: 'qkol', title: 'Kolokwium 2, 2018 (A)', formula: '(Ax (p(x) -> ~q(x))) -> Ax (q(x) -> ~p(x))', note: 'zad. 4' },
    { group: 'qkol', title: 'Kolokwium 2, 2018 (D)', formula: '(Ax (~p(x) -> q(x))) -> Ax (~q(x) -> p(x))', note: 'zad. 5 · wymaga (¬¬e)' },
    { group: 'qkol', title: 'Kolokwium 2, 2019 (A)', formula: '(Ax (p(x) -> q)) -> (Ex p(x)) -> q', note: 'zad. 1 · q — symbol bez argumentów' },
    { group: 'qkol', title: 'Kolokwium 2, 2019 (D)', formula: '((Ex p(x)) -> q) -> Ax (p(x) -> q)', note: 'zad. 3 · q — symbol bez argumentów' },

    { group: 'qegz', title: 'Egzamin 2013', formula: '(Ax (φ(x) & ψ(x))) -> Ax ψ(x)', note: 'zad. 8 · na kartce (∀x φ ∧ ψ) ⇒ (∀x ψ) — zasięg ∀x do nawiasu' },
    { group: 'qegz', title: 'Poprawka 2014', formula: '(Ax (p(x) -> q(x))) -> (Ax p(x)) -> Ex q(x)', note: 'zad. 5' },
    { group: 'qegz', title: 'Egzamin 2015', formula: '(Ax (φ(x) & ψ(x))) -> Ax φ(x)', note: 'zad. 7 · na kartce (∀x φ(x) ∧ ψ(x)) ⇒ ∀x φ(x)' },
    { group: 'qegz', title: 'Egzamin 2022', formula: '(Ax Ay p(x, y)) -> Ax Ey p(x, y)', note: 'zad. 9' },
    { group: 'qegz', title: 'Poprawka 2025', formula: '(Ex (R(x, x) -> S(x))) -> (Ay R(y, y)) -> Ez S(z)', note: 'zad. 5 · symbole relacyjne R, S' },

    { group: 'q33', title: 'Przykład 56', formula: 'Ax (φ(x) & ψ(x)) -> (Ax φ(x)) & (Ax ψ(x))', note: 'też zadanie 154' },
    { group: 'q33', title: 'Prawo De Morgana', formula: '~(Ex φ(x)) -> Ax ~φ(x)', note: 'schemat dowodu ze str. 58' },

    { group: 'q149', title: 'Zadanie 149', formula: '(Ax ~φ(x)) -> ~Ex φ(x)', note: 'druga implikacja prawa De Morgana' },
    { group: 'q149', title: 'Zadanie 150', formula: '(Ex ~φ(x)) -> ~Ax φ(x)', note: 'prawo De Morgana' },
    { group: 'q149', title: 'Zadanie 151', formula: '~(Ax φ(x)) -> Ex ~φ(x)', note: 'wymaga (¬¬e)' },
    { group: 'q149', title: 'Zadanie 153', formula: '(Ax φ(x)) | (Ax ψ(x)) -> Ax (φ(x) | ψ(x))', note: 'prawo' },
    { group: 'q149', title: 'Zadanie 157', formula: '((Ex φ(x)) -> Ax ψ(x)) -> Ax (φ(x) -> ψ(x))', note: 'prawo' },
    { group: 'q149', title: 'Zadanie 159', formula: '(Ex (φ(x) & ψ(x))) -> (Ex φ(x)) & (Ex ψ(x))', note: 'prawo' },
    { group: 'q149', title: 'Zadanie 160', formula: '((Ex φ(x)) -> Ex ψ(x)) -> Ex (φ(x) -> ψ(x))', note: 'prawo · wymaga (¬¬e)' },
    { group: 'q149', title: 'Zadanie 162', formula: '(Ax φ(x)) -> (Ex ψ(x)) -> Ex (φ(x) -> ψ(x))', note: 'prawo' },
    { group: 'q149', title: 'Zadanie 163', formula: '(Ex (φ(x) -> ψ(x))) -> (Ax φ(x)) -> Ex ψ(x)', note: 'prawo · też poprawka 2024, zad. 5' },
    { group: 'q149', title: 'Zadanie 166', formula: '(Ax φ(x)) -> Ex φ(x)', note: 'uniwersum jest niepuste' },
    { group: 'q149', title: 'Zadanie 169', formula: '(Ey Ax φ(x, y)) -> Ax Ey φ(x, y)', note: 'prawo; implikacja odwrotna (zad. 168) nie jest prawem' },

    { group: 'q170', title: 'Zadanie 170 (⇒)', formula: '(Ax (φ() -> ψ(x))) -> (φ() -> Ax ψ(x))', note: 'formuły są równoważne' },
    { group: 'q170', title: 'Zadanie 170 (⇐)', formula: '(φ() -> Ax ψ(x)) -> Ax (φ() -> ψ(x))', note: 'formuły są równoważne' },
    { group: 'q170', title: 'Zadanie 171', formula: '(Ax (φ() -> ψ(x))) -> (φ() -> Ex ψ(x))', note: 'tylko w tę stronę' },
    { group: 'q170', title: 'Zadanie 172', formula: '(Ax (ψ(x) -> φ())) -> ((Ax ψ(x)) -> φ())', note: 'tylko w tę stronę' },
    { group: 'q170', title: 'Zadanie 173 (⇒)', formula: '(Ax (ψ(x) -> φ())) -> ((Ex ψ(x)) -> φ())', note: 'formuły są równoważne' },
    { group: 'q170', title: 'Zadanie 173 (⇐)', formula: '((Ex ψ(x)) -> φ()) -> Ax (ψ(x) -> φ())', note: 'formuły są równoważne' },
    { group: 'q170', title: 'Zadanie 176 (⇒)', formula: '(Ex (φ() -> ψ(x))) -> (φ() -> Ex ψ(x))', note: 'formuły są równoważne' },
    { group: 'q170', title: 'Zadanie 176 (⇐)', formula: '(φ() -> Ex ψ(x)) -> Ex (φ() -> ψ(x))', note: 'formuły są równoważne · wymaga (¬¬e)' },
    { group: 'q170', title: 'Zadanie 177', formula: '(φ() -> Ax ψ(x)) -> Ex (φ() -> ψ(x))', note: 'tylko w tę stronę' },
    { group: 'q170', title: 'Zadanie 178', formula: '((Ex ψ(x)) -> φ()) -> Ex (ψ(x) -> φ())', note: 'tylko w tę stronę' },
    { group: 'q170', title: 'Zadanie 179 (⇒)', formula: '(Ex (ψ(x) -> φ())) -> ((Ax ψ(x)) -> φ())', note: 'formuły są równoważne' },
    { group: 'q170', title: 'Zadanie 179 (⇐)', formula: '((Ax ψ(x)) -> φ()) -> Ex (ψ(x) -> φ())', note: 'formuły są równoważne · wymaga (¬¬e)' },

    { group: 'q53', title: 'Przykład 54 (∀, ⇐)', formula: '(Ax φ(x)) & (Ax ψ(x)) -> Ax (φ(x) & ψ(x))', note: 'rozdzielność ∀ względem ∧' },
    { group: 'q53', title: 'Przykład 54 (∃, ⇒)', formula: '(Ex (φ(x) | ψ(x))) -> (Ex φ(x)) | (Ex ψ(x))', note: 'rozdzielność ∃ względem ∨' },
    { group: 'q53', title: 'Przykład 54 (∃, ⇐)', formula: '(Ex φ(x)) | (Ex ψ(x)) -> Ex (φ(x) | ψ(x))', note: 'rozdzielność ∃ względem ∨' },
    { group: 'q53', title: 'Przykład 55 (∀, ∨)', formula: '(Ax (φ() | ψ(x))) -> φ() | Ax ψ(x)', note: 'wymaga (¬¬e)' },
    { group: 'q53', title: 'Przykład 55 (∀, ∨, ⇐)', formula: 'φ() | (Ax ψ(x)) -> Ax (φ() | ψ(x))', note: 'wyłączanie φ spod kwantyfikatora' },
    { group: 'q53', title: 'Przykład 55 (∀, ∧)', formula: '(Ax (φ() & ψ(x))) -> φ() & Ax ψ(x)', note: 'wyłączanie φ spod kwantyfikatora' },
    { group: 'q53', title: 'Przykład 55 (∃, ∧)', formula: '(Ex (φ() & ψ(x))) -> φ() & Ex ψ(x)', note: 'wyłączanie φ spod kwantyfikatora' },
    { group: 'q53', title: 'Przykład 55 (∃, ∧, ⇐)', formula: 'φ() & (Ex ψ(x)) -> Ex (φ() & ψ(x))', note: 'wyłączanie φ spod kwantyfikatora' },
    { group: 'q53', title: 'Przykład 55 (∃, ∨)', formula: '(Ex (φ() | ψ(x))) -> φ() | Ex ψ(x)', note: 'wyłączanie φ spod kwantyfikatora' },

    { group: 'qterm', title: 'Sokrates', formula: '(Ax (p(x) -> q(x))) & p(c) -> q(c)', note: 'każdy człowiek jest śmiertelny…' },
    { group: 'qterm', title: 'Podstawienie termu', formula: '(Ax p(x)) -> p(f(a))', note: 'reguła (∀e) z termem f(a)' },
    { group: 'qterm', title: 'Świadek z funkcji', formula: '(Ax (p(x) -> q(f(x)))) & p(a) -> Ey q(y)', note: 'świadkiem jest f(a)' },
    { group: 'qterm', title: 'Zamiana kwantyfikatorów', formula: '(Ax Ay r(x, y)) -> Ay Ax r(x, y)', note: 'dwa okna ze świeżymi zmiennymi' },
    { group: 'qterm', title: 'Monotoniczność ∀', formula: '(Ax (p(x) -> q(x))) -> (Ax p(x)) -> Ax q(x)', note: 'jedno okno ze świeżą zmienną' },
    { group: 'qterm', title: 'Monotoniczność ∃', formula: '(Ax (p(x) -> q(x))) -> (Ex p(x)) -> Ex q(x)', note: '(∀e) dla świadka z (∃e)' },
    { group: 'qterm', title: 'Paradoks pijaka', formula: 'Ex (p(x) -> Ay p(y))', note: 'trudne · wymaga (¬¬e)' },
  ].map(Object.freeze));

  /** Formuły zadań przykładowych rachunku kwantyfikatorów — tylko dla nich działają podpowiedzi. */
  const FO_SAMPLES = Object.freeze(FO_LIST.filter(e => e.group === 'qprzyk').map(e => ND.F.parse(e.formula, { logic: 'fo' })));
  const isFoSample = f => FO_SAMPLES.some(g => ND.F.eq(f, g));

  /* =====================================================================
     Rezolucja (rozdz. 2.7): zbiory klauzul z kolokwiów i egzaminów (zapis jak na kartce) oraz ze skryptu.
     Zbiór pojawiający się w kilku zadaniach występuje raz (z dopiskiem „też …”).
     ===================================================================== */

  const RES_GROUPS = Object.freeze([
    { id: 'rprzyk', title: 'Przykładowe zbiory — z podpowiedziami' },
    { id: 'rkol', title: 'Kolokwia (sprawdzian nr 1)' },
    { id: 'regz', title: 'Egzaminy' },
    { id: 'rskr', title: 'Ze skryptu' },
    { id: 'rinne', title: 'Inne zbiory klauzul' },
  ]);

  const RES_LIST = Object.freeze([
    { group: 'rprzyk', title: 'Egzamin 2017', clauses: '{¬p ∨ r, ¬r ∨ s, p ∨ ¬s, ¬r}', note: 'zad. 7' },
    { group: 'rprzyk', title: 'Poprawka 2020', clauses: '{r ∨ p, ¬p ∨ ¬q, ¬r ∨ q, ¬r}', note: 'zad. 7' },
    { group: 'rprzyk', title: 'Egzamin 2020', clauses: '{r ∨ p, ¬q, ¬p ∨ q, ¬r ∨ q, r ∨ p}', note: 'zad. 7 · klauzula r ∨ p jest na kartce dwa razy' },
    { group: 'rprzyk', title: 'Kolokwium 1, 2014 (A)', clauses: '{¬p ∨ r, ¬q ∨ p, s ∨ q, ¬r ∨ ¬p, ¬s ∨ q}', note: 'zad. 3' },
    { group: 'rprzyk', title: 'Egzamin 2011', clauses: '{¬s ∨ r, ¬q ∨ s, p ∨ q, ¬r ∨ ¬s, ¬p ∨ q}', note: 'zad. 11' },
    { group: 'rprzyk', title: 'Poprawka 2011', clauses: '{s ∨ r, ¬q ∨ s, p ∨ q, ¬r ∨ ¬s, ¬p ∨ q}', note: 'zad. 19 · jeden literał inaczej niż na egzaminie' },
    { group: 'rprzyk', title: 'Egzamin 2023', clauses: '{¬p ∨ ¬q ∨ r, ¬p ∨ q, ¬r ∨ ¬s, ¬r ∨ s}', note: 'zad. 2 · też egzamin 2010, zad. 12' },
    { group: 'rprzyk', title: 'Poprawka 2023', clauses: '{¬p ∨ ¬q ∨ r, ¬p ∨ q, ¬r ∨ ¬s, ¬r ∨ s, p}', note: 'zad. 2 · zbiór z egzaminu i klauzula p' },

    { group: 'rkol', title: 'Kolokwium 1, 2014 (C)', clauses: '{s ∨ q, ¬r ∨ s, p ∨ r, ¬q ∨ ¬s, ¬p ∨ r}', note: 'zad. 2' },
    { group: 'rkol', title: 'Kolokwium 1, 2015 (A)', clauses: '{¬q ∨ p, s ∨ q, ¬r ∨ ¬p, ¬s ∨ q}', note: 'zad. 3' },
    { group: 'rkol', title: 'Kolokwium 1, 2015 (D)', clauses: '{¬p ∨ q, ¬r ∨ s, ¬q ∨ ¬s, ¬p ∨ r}', note: 'zad. 4' },
    { group: 'rkol', title: 'Kolokwium 1, 2017 (A)', clauses: '{¬p ∨ q, ¬q ∨ ¬r, p ∨ s, s ∨ r, ¬s ∨ p}', note: 'zad. 1' },
    { group: 'rkol', title: 'Kolokwium 1, 2017 (D)', clauses: '{¬p ∨ r, ¬q ∨ r, p ∨ q, ¬s ∨ ¬r, ¬r ∨ s}', note: 'zad. 3 · też egzamin 2009, zad. 17' },
    { group: 'rkol', title: 'Kolokwium 1, 2018 (A)', clauses: '{¬p ∨ q, p ∨ ¬q, q ∨ r, ¬r, ¬q}', note: 'zad. 1' },
    { group: 'rkol', title: 'Kolokwium 1, 2018 (D)', clauses: '{¬p ∨ ¬r, ¬p ∨ q, q, ¬q ∨ ¬r}', note: 'zad. 3' },
    { group: 'rkol', title: 'Kolokwium 1, 2019 (A)', clauses: '{¬q, ¬r ∨ ¬s, q ∨ s, r ∨ q}', note: 'zad. 3 (a) · też egzamin 2007, zad. 8 (a)' },
    { group: 'rkol', title: 'Kolokwium 1, 2019 (A)', clauses: '{q, ¬r ∨ ¬s, q ∨ s, r ∨ q}', note: 'zad. 3 (b) · też egzamin 2007, zad. 8 (b)' },
    { group: 'rkol', title: 'Kolokwium 1, 2019 (D)', clauses: '{¬p ∨ r, r ∨ ¬q, q ∨ r, r ∨ p}', note: 'zad. 5 (a)' },
    { group: 'rkol', title: 'Kolokwium 1, 2019 (D)', clauses: '{¬p ∨ r, ¬r ∨ ¬q, q ∨ ¬r, r ∨ p}', note: 'zad. 5 (b) · też kolokwium 2021 (D), zad. 5 (b)' },
    { group: 'rkol', title: 'Kolokwium 1, 2021 (A)', clauses: '{¬q ∨ r, ¬r ∨ ¬s, q ∨ s, r ∨ q, s ∨ ¬q}', note: 'zad. 5 (a)' },
    { group: 'rkol', title: 'Kolokwium 1, 2021 (A)', clauses: '{q ∨ ¬s, ¬r ∨ ¬q, q ∨ s, r ∨ q}', note: 'zad. 5 (b)' },
    { group: 'rkol', title: 'Kolokwium 1, 2021 (D)', clauses: '{¬p ∨ r, ¬r ∨ ¬q, q ∨ r, r ∨ p}', note: 'zad. 5 (a)' },
    { group: 'rkol', title: 'Kolokwium 1, 2022 (A)', clauses: '{p ∨ q ∨ r, ¬p ∨ ¬q, q ∨ ¬r, p ∨ ¬q, ¬p ∨ q}', note: 'zad. 5 (a)' },
    { group: 'rkol', title: 'Kolokwium 1, 2022 (A)', clauses: '{p ∨ q ∨ r, ¬p ∨ ¬q, ¬q ∨ ¬r, p ∨ ¬q, ¬p ∨ q}', note: 'zad. 5 (b)' },
    { group: 'rkol', title: 'Kolokwium 1, 2022 (D)', clauses: '{p ∨ q ∨ r, ¬q ∨ ¬r, ¬r ∨ ¬p, q ∨ ¬r, ¬q ∨ r}', note: 'zad. 5 (a)' },
    { group: 'rkol', title: 'Kolokwium 1, 2022 (D)', clauses: '{p ∨ q ∨ r, ¬q ∨ ¬r, r ∨ ¬p, q ∨ ¬r, ¬q ∨ r}', note: 'zad. 5 (b)' },
    { group: 'rkol', title: 'Kolokwium 1, 2023 (A)', clauses: '{p ∨ q ∨ r, p ∨ ¬q ∨ r, p ∨ ¬r, ¬p ∨ r, ¬p ∨ ¬r}', note: 'zad. 5 (a)' },
    { group: 'rkol', title: 'Kolokwium 1, 2023 (A)', clauses: '{p ∨ q ∨ r, p ∨ ¬q ∨ r, p ∨ ¬q, ¬p ∨ r, ¬p ∨ ¬r}', note: 'zad. 5 (b)' },
    { group: 'rkol', title: 'Kolokwium 1, 2023 (D)', clauses: '{p ∨ q ∨ r, q ∨ ¬r, ¬p ∨ q ∨ r, ¬p ∨ r, ¬q ∨ ¬r}', note: 'zad. 5 (a)' },
    { group: 'rkol', title: 'Kolokwium 1, 2023 (D)', clauses: '{p ∨ q ∨ r, q ∨ ¬r, ¬p ∨ q ∨ r, ¬q ∨ r, ¬q ∨ ¬r}', note: 'zad. 5 (b)' },
    { group: 'rkol', title: 'Kolokwium 1, 2024 (A)', clauses: '{p ∨ q, r ∨ s, ¬p ∨ ¬q ∨ r, ¬s, ¬p ∨ ¬r ∨ ¬q}', note: 'zad. 1' },
    { group: 'rkol', title: 'Kolokwium 1, 2024 (D)', clauses: '{p ∨ ¬q, ¬r ∨ s, ¬p ∨ q ∨ ¬r, ¬p ∨ q ∨ r, ¬s}', note: 'zad. 3' },

    { group: 'regz', title: 'Egzamin 2008', clauses: '{¬p ∨ ¬q ∨ r, ¬s ∨ q, s, ¬r}', note: 'zad. 7 (a)' },
    { group: 'regz', title: 'Poprawka 2008', clauses: '{¬p ∨ ¬q ∨ r, ¬s ∨ q, s, ¬r, p}', note: 'zad. 7 (a)' },
    { group: 'regz', title: 'Poprawka 2009', clauses: '{¬p ∨ ¬q ∨ r, ¬p ∨ ¬q ∨ s, ¬p ∨ q, p, ¬r ∨ ¬s}', note: 'zad. 17' },
    { group: 'regz', title: 'Egzamin 2010', clauses: '{¬s ∨ r, ¬q ∨ r, s ∨ q, ¬r ∨ ¬p, ¬r ∨ p}', note: 'zad. 11' },
    { group: 'regz', title: 'Poprawka 2010', clauses: '{¬q ∨ p, ¬r ∨ ¬s, q ∨ s, r ∨ q, ¬q ∨ ¬p}', note: 'zad. 17' },
    { group: 'regz', title: 'Egzamin 2013', clauses: '{¬p ∨ q, ¬q ∨ r, p, ¬r ∨ ¬p}', note: 'zad. 3 · też poprawka 2025, zad. 3' },
    { group: 'regz', title: 'Poprawka 2013', clauses: '{¬s ∨ ¬q, ¬q ∨ s, p ∨ q, ¬r ∨ ¬s, ¬p ∨ q}', note: 'zad. 3' },
    { group: 'regz', title: 'Egzamin 2014', clauses: '{p, ¬q ∨ ¬r, ¬p ∨ q, ¬p ∨ r}', note: 'zad. 5 · też poprawka 2016, zad. 7' },
    { group: 'regz', title: 'Poprawka 2014', clauses: '{¬p ∨ q, ¬p ∨ r, p ∨ s, ¬q ∨ s, ¬r ∨ ¬s ∨ t, ¬s ∨ p}', note: 'zad. 7' },
    { group: 'regz', title: 'Egzamin 2015', clauses: '{¬p ∨ q, ¬q ∨ ¬r, p ∨ q, p ∨ r, ¬p ∨ ¬q}', note: 'zad. 8' },
    { group: 'regz', title: 'Poprawka 2015', clauses: '{¬p ∨ q ∨ ¬r, p ∨ ¬r, q ∨ r, ¬q}', note: 'zad. 7' },
    { group: 'regz', title: 'Egzamin 2016', clauses: '{¬p ∨ r, ¬q ∨ r, p ∨ q, ¬r}', note: 'zad. 7 · dylemat konstrukcyjny (zadanie 41.9) z zaprzeczonym wnioskiem' },
    { group: 'regz', title: 'Poprawka 2017', clauses: '{¬p ∨ q, ¬q ∨ r, p ∨ q, ¬q ∨ ¬r}', note: 'zad. 7' },
    { group: 'regz', title: 'Poprawka 2018', clauses: '{¬a ∨ ¬d, ¬c ∨ d, ¬c ∨ a, d ∨ c, ¬d ∨ c}', note: 'zad. 3' },
    { group: 'regz', title: 'Egzamin 2022', clauses: '{p ∨ ¬q, q ∨ r, p ∨ ¬r, ¬p ∨ q, ¬q ∨ ¬p}', note: 'zad. 6' },
    { group: 'regz', title: 'Poprawka 2022', clauses: '{q ∨ ¬r, r ∨ p, q ∨ ¬p, ¬q ∨ r, ¬r ∨ ¬q}', note: 'zad. 6' },

    { group: 'rskr', title: 'Przykład ze str. 43', clauses: '{p ∨ q, ¬p ∨ q, p ∨ ¬q, ¬p ∨ ¬q}', note: 'dowód sprzeczności narysowany w skrypcie' },
    { group: 'rskr', title: 'Okulary pana Hilarego', clauses: '{¬p ∨ q, ¬q ∨ r, ¬r, p ∨ s, ¬s ∨ t, ¬t}', note: 'zadanie 145 jako zbiór klauzul (z zaprzeczonym wnioskiem)' },
    { group: 'rskr', title: 'Zadanie 133.1', clauses: '{¬p ∨ q, ¬p ∨ ¬r ∨ s, ¬q ∨ r, p, ¬s}', note: 'sprzeczny?' },
    { group: 'rskr', title: 'Zadanie 133.2', clauses: '{p ∨ r, ¬r ∨ ¬s, q ∨ s, q ∨ r, ¬p ∨ ¬q, s ∨ p}', note: 'sprzeczny?' },
    { group: 'rskr', title: 'Zadanie 133.3', clauses: '{p ∨ q ∨ r, ¬r ∨ ¬q ∨ ¬p, ¬q ∨ r, ¬r ∨ p}', note: 'sprzeczny?' },

    { group: 'rinne', title: 'Zbiór spełnialny', clauses: '{p ∨ q, ¬p ∨ r, ¬q ∨ ¬r, q ∨ r}', note: 'wskaż wartościowanie' },
    { group: 'rinne', title: 'Modus ponens', clauses: '{p, ¬p ∨ q, ¬q}', note: 'p, p ⇒ q i zaprzeczenie q' },
    { group: 'rinne', title: 'Trzy zmienne', clauses: '{p ∨ q ∨ r, ¬p ∨ q, ¬q ∨ r, ¬r ∨ p, ¬p ∨ ¬q ∨ ¬r}', note: 'sprzeczny?' },
    { group: 'rinne', title: 'Cztery klauzule', clauses: '{p ∨ ¬q, q ∨ ¬r, r ∨ ¬p, p ∨ q ∨ r}', note: 'sprzeczny?' },
  ].map(Object.freeze));

  let resSamples = null;   // klucze zbiorów z podpowiedziami — liczone przy pierwszym użyciu
  /** Czy zbiór klauzul (w dowolnej kolejności) jest zbiorem przykładowym z podpowiedziami. */
  const isResSample = clauses => {
    resSamples ||= RES_LIST.filter(e => e.group === 'rprzyk').map(e => ND.Res.setKey(ND.Res.parseClauses(e.clauses)));
    return resSamples.includes(ND.Res.setKey(clauses));
  };

  /* =====================================================================
     Typowanie (kolokwium nr 3, egzaminy; budowanie wyrażeń — kolokwium nr 2, 2018).
     Pozycje oznaczone given to przykłady z treści zadania: od 2017 r. (kolokwia) i od 2018 r.
     (egzaminy) — prostokąty wypełnione na kartce, wcześniej — przykład z tekstu („Np. wyrażenie
     f(a) nie jest poprawne…”). Pole official to odpowiedzi z opublikowanych rozwiązań (do testów;
     aplikacja liczy rozwiązania sama); przy TAK/NIE i wartościach — przełożone na typy, a tam,
     gdzie rozwiązań nie opublikowano, policzone (zaznaczone komentarzem). W egzaminach 2006–2013
     i na kolokwiach 2014–2016 wpisywało się tylko TAK/NIE, a w zadaniach z funkcjami zadanymi
     wzorami (2024–2025) — obliczoną wartość; tu w obu przypadkach wpisuje się typ albo „NIE”.
     ===================================================================== */

  const ABC = ['a ∈ A', 'b ∈ B', 'c ∈ C'];
  const F2016 = ['f : (A × B)^C → (A × C)^B', 'g : C → A × B', 'h : A × B → (A × C)^B', ...ABC];
  const F2018 = ['F : A^C × B^C → (A × B)^C', 'h : A × B → (A × C)^B', 'g_A : C → A', 'g_B : C → B', ...ABC];
  const F2020 = ['f : C → B^A', 'g : A × B → C', ...ABC];

  const TYP_GROUPS = Object.freeze([
    { id: 'tkol', title: 'Kolokwia (sprawdzian nr 3)' },
    { id: 'tegz', title: 'Egzaminy' },
    { id: 'twzor', title: 'Funkcje zadane wzorami' },
    { id: 'tbud', title: 'Budowanie wyrażeń (sprawdzian nr 2)' },
  ]);

  const TYP_LIST = Object.freeze([
    { group: 'tkol', title: 'Kolokwium 3, 2023 (A)', note: 'zad. 2', decls: ['app : B^A × A → B', 'curry : B^(B^A × A) → (B^A)^(B^A)', 'f : A → B', 'a ∈ A'],
      items: [{ e: 'f(a)', given: true }, { e: 'app(a)', given: true }, 'curry(app)', '(curry(app))(f(a))', '(curry(app))(f, a)', '((curry(app))(f))(a)'],
      official: ['B', 'NIE', '(B^A)^(B^A)', 'NIE', 'NIE', 'B'] },
    { group: 'tkol', title: 'Kolokwium 3, 2023 (C)', note: 'zad. 2', decls: ['flip : A × B → B × A', 'unflip : B × A → A × B', 'curry : (B × A)^(A × B) → ((B × A)^B)^A', 'f : A → B', 'a ∈ A'],
      items: [{ e: 'f(a)', given: true }, { e: 'flip(a)', given: true }, 'curry(flip)', 'curry ∘ flip', '((curry(flip))(a))(f(a))', 'unflip ∘ ((curry(flip))(a))'],
      official: ['B', 'NIE', '((B × A)^B)^A', 'NIE', 'B × A', '(A × B)^B'] },
    { group: 'tkol', title: 'Kolokwium 3, 2022 (A)', note: 'zad. 5', decls: ['f : A → B', 'g : A^B → B^A', 'h : B → A', 'a ∈ A', 'b ∈ B'],
      items: [{ e: 'f(a)', given: true }, { e: 'f(b)', given: true }, 'h ∘ f', 'g(h) ∘ f', '(g(h))(a)', 'g(h) ∘ h'],
      official: ['B', 'NIE', 'A^A', 'NIE', 'B', 'B^B'] },
    // w opublikowanym rozwiązaniu przy (g(f))(b) jest B — pomyłka: g(f) ∈ A^B, więc (g(f))(b) ∈ A
    { group: 'tkol', title: 'Kolokwium 3, 2022 (D)', note: 'zad. 4', decls: ['f : A → B', 'g : B^A → A^B', 'h : B → A', 'a ∈ A', 'b ∈ B'],
      items: [{ e: 'f(a)', given: true }, { e: 'f(b)', given: true }, 'f ∘ h', 'g(h) ∘ f', '(g(f))(b)', 'g(h) ∘ h'],
      official: ['B', 'NIE', 'B^B', 'NIE', 'A', 'NIE'] },
    { group: 'tkol', title: 'Kolokwium 3, 2020 (A)', note: 'zad. 5', decls: ['f : A → B', 'g : B → C', 'h : B^A → C^B', ...ABC],
      items: [{ e: 'f(a)', given: true }, { e: 'f(b)', given: true }, 'g ∘ f', 'h ∘ f', 'h(f)', '(h(f))(b)'],
      official: ['B', 'NIE', 'C^A', 'NIE', 'C^B', 'C'] },
    { group: 'tkol', title: 'Kolokwium 3, 2020 (D)', note: 'zad. 4', decls: ['f : C → B', 'g : B → A', 'h : B^C → A^B', ...ABC],
      items: [{ e: 'f(c)', given: true }, { e: 'f(b)', given: true }, 'g ∘ f', 'h ∘ f', 'h(g)', '(h(f))(b)'],
      official: ['B', 'NIE', 'A^C', 'NIE', 'NIE', 'A'] },
    { group: 'tkol', title: 'Kolokwium 3, 2018 (A)', note: 'zad. 5 · złożenie zapisane kropką: h · F(g_A, g_B)', decls: F2018,
      items: [{ e: 'g_A(c)', given: true }, { e: 'g_A(b)', given: true }, 'F(g_A, g_B)', '(h · F(g_A, g_B))(c)', '(h(a, b))(b)', 'h(g_A(c), g_B(c))'],
      official: ['A', 'NIE', '(A × B)^C', '(A × C)^B', 'A × C', '(A × C)^B'] },
    { group: 'tkol', title: 'Kolokwium 3, 2018 (D)', note: 'zad. 4 · złożenie zapisane kropką: h(a, b) · g_B', decls: F2018,
      items: [{ e: 'g_A(c)', given: true }, { e: 'g_A(b)', given: true }, '(F(g_A, g_B))(c)', 'h((F(g_A, g_B))(c))', '(h(a, b))(g_B(c))', 'h(a, b) · g_B'],
      official: ['A', 'NIE', 'A × B', '(A × C)^B', 'A × C', '(A × C)^C'] },
    { group: 'tkol', title: 'Kolokwium 3, 2017 (A)', note: 'zad. 2', decls: F2016,
      items: [{ e: 'h(a, b)', given: true }, { e: 'f(a)', given: true }, 'g(c)', 'h(g(c))', '(h(g(c)))(b)', '(f(g))(h)'],
      official: ['(A × C)^B', 'NIE', 'A × B', '(A × C)^B', 'A × C', 'NIE'] },
    { group: 'tkol', title: 'Kolokwium 3, 2017 (D)', note: 'zad. 1', decls: F2016,
      items: [{ e: 'h(a, b)', given: true }, { e: 'f(a)', given: true }, 'f(g)', 'h(g)', '(h(a, b))(b)', '(f(g))(b)'],
      official: ['(A × C)^B', 'NIE', '(A × C)^B', 'NIE', 'A × C', 'A × C'] },
    { group: 'tkol', title: 'Kolokwium 3, 2016 (B)', note: 'zad. 5 · na kolokwium: TAK/NIE', decls: F2016,
      items: [{ e: 'f(a)', given: true }, '(f(g))(b)', 'h(f(c))', '(h(g(c)))(b)', '(f(g))(a, b)'],
      official: ['NIE', 'A × C', 'NIE', 'A × C', 'NIE'] },
    { group: 'tkol', title: 'Kolokwium 3, 2016 (C)', note: 'zad. 3 · na kolokwium: TAK/NIE', decls: ['f : A^(B × C) → (A × B)^C', 'g : B × C → A', 'h : A × B → (A × B)^C', ...ABC],
      items: [{ e: 'f(a)', given: true }, '(f(g))(c)', 'h(f(g))', 'h(g(b, c), b)', '(h(g(b, c), b))(c)'],
      official: ['NIE', 'A × B', 'NIE', '(A × B)^C', 'A × B'] },
    { group: 'tkol', title: 'Kolokwium 3, 2015 (A)', note: 'zad. 3 · na kolokwium: TAK/NIE', decls: ['f : A^C × B^C → (A × B)^C', 'g1 : C → A', 'g2 : C → B', 'h : A × B → C', ...ABC],
      items: [{ e: 'f(a)', given: true }, '(f(g1, g2))(c)', 'f(g1(c), g2(c))', '⟨h(a), h(b)⟩', 'g1(h(a, b))'],
      official: ['NIE', 'A × B', 'NIE', 'NIE', 'A'] },
    { group: 'tkol', title: 'Kolokwium 3, 2015 (B)', note: 'zad. 3 · na kolokwium: TAK/NIE', decls: ['f : A^C × B^C → C^(A × B)', 'g1 : C → A', 'g2 : C → B', 'h : A × B → C', ...ABC],
      items: [{ e: 'f(a)', given: true }, 'f(h(a, b))', 'h(g1(h(a, b)), g2(h(a, b)))', '(f(g1, g2))(a, b)', '(f(h))(c)'],
      official: ['NIE', 'NIE', 'C', 'C', 'NIE'] },
    { group: 'tkol', title: 'Kolokwium 3, 2014 (A)', note: 'zad. 5 · na kolokwium: TAK/NIE · też zadanie 309 ze skryptu', decls: ['f : (A × B)^C → A^(B × C)', 'g : B × C → A', 'h : C → A × B', ...ABC],
      items: [{ e: 'f(a)', given: true }, 'g(f(h))', '(f(g))(a)', 'f(h(c))', '(f(h))(b, c)'],
      official: ['NIE', 'NIE', 'NIE', 'NIE', 'A'] },
    { group: 'tkol', title: 'Kolokwium 3, 2014 (B)', note: 'zad. 5 · na kolokwium: TAK/NIE · też zadanie 310 ze skryptu', decls: ['f : (A × B)^C → C^(A × B)', 'g : A × B → C', 'h : C → A × B', ...ABC],
      items: [{ e: 'f(a)', given: true }, '(f(h))(a, b)', '(f(c))(a, b)', '(f(h))(h(c))', 'g(f(h))'],
      official: ['NIE', 'C', 'NIE', 'C', 'NIE'] },

    { group: 'tegz', title: 'Poprawka 2023', note: 'zad. 14', decls: F2020,
      items: [{ e: 'g(a, b)', given: true }, { e: 'f(b)', given: true }, '(f(c))(a)', 'g(a, (f(c))(a))', 'f(g(a, b))', '((f ∘ g)(a, b))(a)'],
      official: ['C', 'NIE', 'B', 'C', 'B^A', 'B'] },
    { group: 'tegz', title: 'Poprawka 2020', note: 'zad. 18', decls: F2020,
      items: [{ e: 'g(a, b)', given: true }, { e: 'f(b)', given: true }, '(g(a, b))(c)', '(f(c))(a)', '(f ∘ g)(a, b)', '((f ∘ g)(a, b))(b)'],
      official: ['C', 'NIE', 'NIE', 'B', 'B^A', 'NIE'] },
    { group: 'tegz', title: 'Egzamin 2019', note: 'zad. 17', decls: ['f : A × B → C', 'g : C → B^A', ...ABC],
      items: [{ e: 'f(a, b)', given: true }, { e: 'g(b)', given: true }, 'g(f(a, b))(c)', '(g(c))(b)', '(g ∘ f)(a, b)', '((g ∘ f)(a, b))(a)'],
      official: ['C', 'NIE', 'NIE', 'NIE', 'B^A', 'B'] },
    { group: 'tegz', title: 'Poprawka 2018', note: 'zad. 12', decls: ['F : A^(B × C) → (A^B)^C', 'f : B × C → A', 'g : C → A^B', 'h : A^B → C', ...ABC],
      items: [{ e: 'g(c)', given: true }, { e: 'g(b)', given: true }, '(F(f))(c)', 'F(f(b, c))', '((F(f)) ∘ h)(b)', '(F(f)) ∘ g'],
      official: ['A^B', 'NIE', 'A^B', 'NIE', 'NIE', 'NIE'] },
    { group: 'tegz', title: 'Egzamin 2018', note: 'zad. 12', decls: F2018,
      items: [{ e: 'g_A(c)', given: true }, { e: 'g_A(b)', given: true }, 'h(g_A(c), g_B(c))', '(h(g_A(c), g_B(c))) ∘ g_B', '(h(a, g_B(c)))(b)', '(h(a, b) ∘ g_B)(c)'],
      official: ['A', 'NIE', '(A × C)^B', '(A × C)^C', 'A × C', 'A × C'] },
    { group: 'tegz', title: 'Egzamin 2017', note: 'zad. 12', decls: ['F : A^B × A^C → A^(B × C)', 'G : A^(B × C) → B^A', 'f1 : B → A', 'f2 : C → A', ...ABC],
      items: [{ e: 'f1(b)', given: true }, { e: 'F(a)', given: true }, 'F(f1, f2)', '(F(f1, f2))(b, c)', 'G(F(f1, f2)(a))', 'G(F(f1, f2))(a)'],
      official: ['A', 'NIE', 'A^(B × C)', 'A', 'NIE', 'B'] },
    { group: 'tegz', title: 'Egzamin 2016', note: 'zad. 12', decls: F2016,
      items: [{ e: 'h(a, b)', given: true }, { e: 'f(a)', given: true }, '(f(g))(b)', 'h(g(c))', '(h(a, b))(b)', '(f(g))(a, c)'],
      official: ['(A × C)^B', 'NIE', 'A × C', '(A × C)^B', 'A × C', 'NIE'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'tegz', title: 'Poprawka 2013', note: 'zad. 14 · na egzaminie: TAK/NIE', decls: ['f : A^(B × C) → A^C', 'g : B × C → A', 'h : A → A^C', ...ABC],
      items: ['(f(g))(c)', 'h((h(a))(c))', 'h((f(g))(b, c))', '(h(g(b, c)))(c)'],
      official: ['A', 'A^C', 'NIE', 'A'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'tegz', title: 'Egzamin 2013', note: 'zad. 13 · na egzaminie: TAK/NIE', decls: ['f : A^(B × C) → A^B', 'g : B × C → A', 'h : A → B^C', ...ABC],
      items: ['(f(g))(b, c)', '(h(a))(c)', 'h((f(g))(b))', '(h(g(b, c)))(c)'],
      official: ['NIE', 'B', 'B^C', 'B'] },
    { group: 'tegz', title: 'Poprawka 2012', note: 'zad. 15 · na egzaminie: TAK/NIE', decls: ['f : A^B × A^C → A^(B × C)', 'g : C → A^B', 'h : B → A^C', ...ABC],
      items: ['(f(g, h))(b, c)', '(f(g(a), h(a)))(b, c)', '(f(g(c), h(b)))(b, c)', 'f(g(b), h(c))'],
      official: ['NIE', 'NIE', 'A', 'NIE'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'tegz', title: 'Egzamin 2012', note: 'zad. 16 · na egzaminie: TAK/NIE', decls: ['f : A^(B × C) → (A × B)^C', 'g : C → A × B', 'h : B × C → A', ...ABC],
      items: ['(f(h))(c)', '(f(g))(b, c)', 'f(h(b, c), b)', 'g(f(h))'],
      official: ['A × B', 'NIE', 'NIE', 'NIE'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'tegz', title: 'Egzamin 2006', note: 'zad. 5.1 · na egzaminie: „TAK” obok poprawnych', decls: ['f : (A × B)^C → A^(B × C)', 'g : C → A × B', 'h : B × C → A', ...ABC],
      items: ['(f(h))(c)', '(f(g))(b, c)', 'f(h(b, c), b)', 'h(f(c), b)'],
      official: ['NIE', 'A', 'NIE', 'NIE'] },

    { group: 'twzor', title: 'Kolokwium 3, 2025 (A)', note: 'zad. 3 · na kolokwium: obliczona wartość albo „NIE”', decls: ['map : ℕ^ℕ → 𝒫(ℕ)^𝒫(ℕ)', 'inc : ℕ → ℕ'],
      defs: ['(map(f))(X) = {f(n) | n ∈ X}', 'inc(n) = n + 1'],
      items: [{ e: 'map(42)', given: true }, { e: 'inc(42)', given: true }, 'map(inc(42))', 'map(inc({42}))', 'map(inc)', '(map(inc))({42})'],
      official: ['NIE', 'ℕ', 'NIE', 'NIE', '𝒫(ℕ)^𝒫(ℕ)', '𝒫(ℕ)'] },
    { group: 'twzor', title: 'Kolokwium 3, 2025 (D)', note: 'zad. 4 · na kolokwium: obliczona wartość albo „NIE”', decls: ['filter : {0, 1}^ℕ → 𝒫(ℕ)^𝒫(ℕ)', 'odd : ℕ → {0, 1}'],
      defs: ['(filter(f))(X) = {n ∈ X | f(n) = 1}', 'odd(n) = 1, gdy n jest nieparzyste, a 0 wpp.'],
      items: [{ e: 'filter(42)', given: true }, { e: 'odd(42)', given: true }, 'filter(odd(42))', 'filter(odd({42}))', '(filter(odd))({42, 43})', 'filter(odd)'],
      official: ['NIE', '{0, 1}', 'NIE', 'NIE', '𝒫(ℕ)', '𝒫(ℕ)^𝒫(ℕ)'] },
    { group: 'twzor', title: 'Poprawka 2025', note: 'zad. 18 · na egzaminie: obliczona wartość albo „NIE”', decls: ['map : ℕ^ℕ → 𝒫(ℕ)^𝒫(ℕ)', 'exp : ℕ → ℕ^ℕ'],
      defs: ['(map(f))(X) = {f(n) | n ∈ X}', '(exp(n))(m) = n^m'],
      items: [{ e: 'map(42)', given: true }, { e: '(exp(2))(3)', given: true }, '(map(exp(2)))(3)', '(map(exp(2)))({1, 2, 3})', '(map(exp))(2)', 'exp(5)'],
      official: ['NIE', 'ℕ', 'NIE', '𝒫(ℕ)', 'NIE', 'ℕ^ℕ'] },
    { group: 'twzor', title: 'Kolokwium 3, 2024 (A)', note: 'zad. 1 · na kolokwium: liczba, „PARA”, „FUNKCJA” albo „NIE”', decls: ['apply : ℕ^ℕ × ℕ → ℕ', 'curry : ℕ^(ℕ^ℕ × ℕ) → (ℕ^ℕ)^(ℕ^ℕ)', 'inc : ℕ → ℕ'],
      defs: ['apply(f, n) = f(n)', 'inc(n) = n + 1', '((curry(f))(g))(n) = f(g, n)'],
      items: [{ e: 'inc', given: true }, { e: 'inc(42)', given: true }, { e: '⟨inc, 42⟩', given: true }, { e: 'apply(42)', given: true },
        'apply(inc, 42)', 'curry(apply)', '(curry(apply))(inc(42))', '((curry(apply))(inc))(42)'],
      official: ['ℕ^ℕ', 'ℕ', 'ℕ^ℕ × ℕ', 'NIE', 'ℕ', '(ℕ^ℕ)^(ℕ^ℕ)', 'NIE', 'ℕ'] },
    { group: 'twzor', title: 'Kolokwium 3, 2024 (D)', note: 'zad. 3 · na kolokwium: liczba, „PARA”, „FUNKCJA” albo „NIE”', decls: ['flip : ℕ × ℕ → ℕ × ℕ', 'first : ℕ × ℕ → ℕ', 'curry : (ℕ × ℕ)^(ℕ × ℕ) → ((ℕ × ℕ)^ℕ)^ℕ'],
      defs: ['flip(m, n) = ⟨n, m⟩', 'first(m, n) = m', '((curry(f))(m))(n) = f(m, n)'],
      items: [{ e: 'first', given: true }, { e: 'first(42, 43)', given: true }, { e: '⟨42, 43⟩', given: true }, { e: 'curry(42)', given: true },
        'first(flip(42, 43))', 'curry(flip)', 'first((curry(flip))(42, 43))', '((curry(flip))(42))(43)'],
      official: ['ℕ^(ℕ × ℕ)', 'ℕ', 'ℕ × ℕ', 'NIE', 'ℕ', '((ℕ × ℕ)^ℕ)^ℕ', 'NIE', 'ℕ × ℕ'] },

    { group: 'tbud', title: 'Kolokwium 2, 2018 (A)', note: 'zad. 3', decls: ['f : ℕ → ℕ', 'g : ℕ^ℕ × ℕ^ℕ → ℕ', 'h : ℕ × ℕ → ℕ^ℕ'],
      items: [{ build: true, goal: 'ℕ', use: ['f', 'g', 'h'], sample: 'g(h(g(f, f), g(f, f)), f)' }] },
    { group: 'tbud', title: 'Kolokwium 2, 2018 (D)', note: 'zad. 2', decls: ['f : ℕ → ℕ', 'g : (ℕ × ℕ)^ℕ → ℕ', 'h : ℕ → ℕ × ℕ'],
      items: [{ build: true, goal: 'ℕ', use: ['f', 'g', 'h'], sample: 'g(h ∘ f)' }] },
  ].map(Object.freeze));

  /* =====================================================================
     Unifikacja (rozdz. 12.2): pary termów z egzaminów (od 2015 r. zwykle cztery w zadaniu, w latach
     2006–2014 i w poprawce 2025 — dwie, w zadaniach o dowolny unifikator z lat 2008–2011 — jedna; zestaw,
     który się powtórzył, jest raz — z dopiskiem „też …”) i zadanie 645 ze skryptu. Pole official —
     odpowiedzi z opublikowanych rozwiązań (do testów; każdy najogólniejszy unifikator jest dobry, np. [x/y]
     i [y/x]); tam, gdzie rozwiązań nie opublikowano — policzone (zaznaczone komentarzem).
     ===================================================================== */

  const UNI_GROUPS = Object.freeze([
    { id: 'uegz', title: 'Egzaminy' },
    { id: 'upopr', title: 'Egzaminy poprawkowe' },
    { id: 'uskr', title: 'Ze skryptu (zadanie 645)' },
    { id: 'uinne', title: 'Dowolny unifikator (egzaminy 2008–2011)' },
  ]);

  const UNI_LIST = Object.freeze([
    { group: 'uegz', title: 'Egzamin 2025', note: 'zad. 20 · też poprawka 2017, zad. 20', pairs: ['f(y, g(z), x) =? f(a, x, z)', 'f(x, g(x), a) =? f(x, y, z)', 'f(g(y), a, g(z)) =? f(x, y, g(z))', 'f(x, g(y), x) =? f(a, x, x)'],
      official: ['NIE', '[y/g(x), z/a]', '[x/g(a), y/a]', 'NIE'] },
    { group: 'uegz', title: 'Egzamin 2024', note: 'zad. 20 · też egzamin 2015, zad. 19', pairs: ['f(x, g(y), a) =? f(z, g(y), x)', 'f(x, g(x), z) =? f(z, z, z)', 'f(x, g(y), a) =? f(z, z, z)', 'f(x, g(y), z) =? f(z, z, z)'],
      official: ['[x/a, z/a]', 'NIE', 'NIE', '[x/g(y), z/g(y)]'] },
    { group: 'uegz', title: 'Egzamin 2023', note: 'zad. 20', pairs: ['f(u, u) =? f(g(y), g(y))', 'h(x, g(y), z) =? h(z, z, z)', 'h(x, g(x), a) =? h(u, u, v)', 'h(g(y), a, z) =? h(x, y, f(y, y))'],
      official: ['[u/g(y)]', '[x/g(y), z/g(y)]', 'NIE', '[x/g(a), y/a, z/f(a, a)]'] },
    { group: 'uegz', title: 'Egzamin 2022', note: 'zad. 24 · dwie pary jak w egzaminie 2020', pairs: ['f(x, a) =? f(f(y, a), z)', 'f(g(x, x), x) =? f(y, a)', 'f(z, g(x, x)) =? f(a, a)', 'f(x, g(x, y)) =? f(f(x, x), y)'],
      official: ['[x/f(y, a), z/a]', '[x/a, y/g(a, a)]', 'NIE', 'NIE'] },
    { group: 'uegz', title: 'Egzamin 2020', note: 'zad. 20', pairs: ['f(f(x, x), z) =? f(a, a)', 'f(g(x, x), x) =? f(y, a)', 'f(f(x, a), z) =? f(y, a)', 'f(x, g(x, y)) =? f(f(x, x), y)'],
      official: ['NIE', '[x/a, y/g(a, a)]', '[y/f(x, a), z/a]', 'NIE'] },
    { group: 'uegz', title: 'Egzamin 2019', note: 'zad. 20', pairs: ['f(g(x, y), z) =? f(u, a)', 'f(g(x, x), x) =? f(y, a)', 'g(x, f(z, u)) =? g(y, a)', 'f(f(x, b), y) =? f(x, f(z, b))'],
      official: ['[u/g(x, y), z/a]', '[x/a, y/g(a, a)]', 'NIE', 'NIE'] },
    { group: 'uegz', title: 'Egzamin 2018', note: 'zad. 20', pairs: ['f(u, u) =? f(g(y), g(y))', 'f(u, u) =? f(x, g(y))', 'f(u, u) =? f(a, g(y))', 'f(u, u) =? f(y, g(y))'],
      official: ['[u/g(y)]', '[u/g(y), x/g(y)]', 'NIE', 'NIE'] },
    { group: 'uegz', title: 'Egzamin 2017', note: 'zad. 20', pairs: ['f(x, g(y), a) =? f(u, u, v)', 'f(x, g(x), a) =? f(u, u, v)', 'f(x, g(y), a) =? f(u, v, v)', 'f(x, g(y), a) =? f(u, g(u), v)'],
      official: ['[u/g(y), x/g(y), v/a]', 'NIE', 'NIE', '[x/u, y/u, v/a]'] },
    { group: 'uegz', title: 'Egzamin 2016', note: 'zad. 20', pairs: ['f(g(x, y), a) =? f(z, z)', 'f(g(x, y), z) =? f(z, z)', 'f(g(x, y), a) =? f(g(z, y), x)', 'f(x, g(y, z)) =? f(z, z)'],
      official: ['NIE', '[z/g(x, y)]', '[x/a, z/a]', 'NIE'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'uegz', title: 'Egzamin 2014', note: 'zad. 20 · para (b) też w poprawce 2016', pairs: ['f(g(y), x, z) =? f(x, y, z)', 'f(g(y), a, z) =? f(x, y, z)'],
      official: ['NIE', '[x/g(a), y/a]'] },

    { group: 'upopr', title: 'Poprawka 2025', note: 'zad. 20 · też egzamin 2013, zad. 20', pairs: ['f(f(x, y), z) =? f(z, x)', 'f(f(x, y), y) =? f(z, x)'],
      official: ['NIE', '[z/f(x, x), y/x]'] },
    { group: 'upopr', title: 'Poprawka 2024', note: 'zad. 20 · też poprawka 2022, zad. 23', pairs: ['f(x, y) =? f(y, g(x))', 'f(g(x), x) =? f(y, a)', 'f(z, g(x)) =? f(a, a)', 'f(x, a) =? f(f(y, a), z)'],
      official: ['NIE', '[x/a, y/g(a)]', 'NIE', '[x/f(y, a), z/a]'] },
    { group: 'upopr', title: 'Poprawka 2023', note: 'zad. 18', pairs: ['f(u, a) =? f(b, v)', 'f(x, g(x)) =? f(z, z)', 'f(u, a) =? f(b, u)', 'f(x, g(y)) =? f(z, z)'],
      official: ['[u/b, v/a]', 'NIE', 'NIE', '[x/g(y), z/g(y)]'] },
    { group: 'upopr', title: 'Poprawka 2020', note: 'zad. 20', pairs: ['f(f(x, x), z) =? f(y, b)', 'g(y, f(y, x)) =? g(g(y, a), x)', 'f(g(x, a), y) =? f(y, g(x, b))', 'g(f(f(x, x), x), x) =? g(y, a)'],
      official: ['[y/f(x, x), z/b]', 'NIE', 'NIE', '[x/a, y/f(f(a, a), a)]'] },
    { group: 'upopr', title: 'Poprawka 2019', note: 'zad. 20', pairs: ['f(g(x, y), z) =? f(y, a)', 'f(g(x, x), g(y, y)) =? f(y, a)', 'g(z, f(z, u)) =? g(a, x)', 'f(f(a, b), y) =? f(x, f(z, b))'],
      official: ['NIE', 'NIE', '[x/f(a, u), z/a]', '[x/f(a, b), y/f(z, b)]'] },
    { group: 'upopr', title: 'Poprawka 2018', note: 'zad. 20', pairs: ['f(u) =? f(g(y, u))', 'f(g(a, y)) =? f(g(y, a))', 'g(a, f(y)) =? g(f(y), a)', 'g(u, u) =? g(y, f(x))'],
      official: ['NIE', '[y/a]', 'NIE', '[u/f(x), y/f(x)]'] },
    { group: 'upopr', title: 'Poprawka 2016', note: 'zad. 20', pairs: ['f(g(y), a, z) =? f(x, y, z)', 'f(a, g(y), g(x)) =? f(x, y, z)', 'f(y, z, x) =? f(x, y, z)', 'f(x, g(x), a) =? f(x, y, z)'],
      official: ['[x/g(a), y/a]', 'NIE', '[x/y, z/y]', '[y/g(x), z/a]'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'upopr', title: 'Poprawka 2015', note: 'zad. 20', pairs: ['f(g(y), a) =? f(z, z)', 'f(g(y), g(x)) =? f(z, z)', 'f(x, g(y)) =? f(z, z)', 'f(x, g(x)) =? f(z, z)'],
      official: ['NIE', '[z/g(y), x/y]', '[x/g(y), z/g(y)]', 'NIE'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'upopr', title: 'Poprawka 2014', note: 'zad. 20', pairs: ['f(f(y, a), z) =? f(f(x, y), z)', 'f(f(g(y), a), g(z)) =? f(f(x, y), z)'],
      official: ['[x/a, y/a]', 'NIE'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'upopr', title: 'Poprawka 2013', note: 'zad. 20', pairs: ['f(g(y), y, z) =? f(g(z), x, a)', 'f(g(y), y, z) =? f(z, x, a)'],
      official: ['[x/a, y/a, z/a]', 'NIE'] },
    // poprawka 2008: g raz jednoargumentowy, raz dwuargumentowy — dwa osobne zadania (stała liczba argumentów, Def. 181)
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'upopr', title: 'Poprawka 2008 (a)', note: 'zad. 5 (a)', pairs: ['p(x, y) =? p(g(y), f(x))'],
      official: ['NIE'] },
    { group: 'upopr', title: 'Poprawka 2008 (b)', note: 'zad. 5 (b)', pairs: ['g(f(g(x, a)), b) =? g(f(y), x)'],
      official: ['[x/b, y/g(b, a)]'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'upopr', title: 'Poprawka 2007', note: 'zad. 9 · para (a) to zadanie 645.7', pairs: ['p(z, h(w), g(z)) =? p(v, u, v)', 'p(a, h(w), f(g(y))) =? p(z, x, f(w))'],
      official: ['NIE', '[z/a, x/h(g(y)), w/g(y)]'] },

    { group: 'uskr', title: 'Zadanie 645.1', note: 'Σ = {a, c, d, f, g, h, p}', pairs: ['f(x, f(x, c, g(z)), f(g(g(z)), x, g(c))) =? f(f(u, v, v), y, y)'] },
    { group: 'uskr', title: 'Zadanie 645.2', note: '', pairs: ['f(f(d, y), f(z, x)) =? f(f(y, z), f(x, c))'] },
    { group: 'uskr', title: 'Zadanie 645.3', note: '', pairs: ['f(f(x, y), f(z, u)) =? f(f(f(f(u, u), f(u, u)), f(f(x, x), f(x, x))), f(f(f(y, y), f(y, y)), f(f(u, u), f(u, u))))'] },
    { group: 'uskr', title: 'Zadanie 645.4', note: 'dla n = 4', pairs: ['{f(x1, x1) =? x2, f(x2, x2) =? x3, f(x3, x3) =? x4}'] },
    { group: 'uskr', title: 'Zadanie 645.5–7', note: 'trzy instancje z symbolem p · 5 i 6 też egzamin 2006, zad. 10; 7 też poprawka 2007, zad. 9 (a)', pairs: ['p(f(y), w, g(z)) =? p(v, u, v)', 'p(a, x, f(g(y))) =? p(z, h(w), f(w))', 'p(z, h(w), g(z)) =? p(v, u, v)'] },

    { group: 'uinne', title: 'Egzamin 2011', note: 'zad. 10 · unifikator inny niż podany', pairs: [{ eq: 'f(h(z), x) =? f(y, g(y))', mode: 'other', given: '[y/h(z), x/g(h(z))]' }],
      official: ['[y/h(y), x/g(h(y)), z/y]'] },
    { group: 'uinne', title: 'Poprawka 2011', note: 'zad. 18 · dowolny unifikator', pairs: [{ eq: 'f(y, g(y), z) =? f(g(z), x, a)', mode: 'any' }],
      official: ['[y/g(a), x/g(g(a)), z/a]'] },
    // rozwiązanie opublikowano w angielskiej wersji egzaminu (koncowy10-rozw.pdf)
    { group: 'uinne', title: 'Egzamin 2010', note: 'zad. 9 i 10 · dowolny unifikator', pairs: [{ eq: 'f(h(z), x) =? f(y, g(y))', mode: 'any' }, { eq: 'f(h(x), x) =? f(y, g(y))', mode: 'any' }],
      official: ['[x/g(h(z)), y/h(z)]', 'NIE'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'uinne', title: 'Egzamin 2009', note: 'zad. 18 i 19 · dowolny unifikator', pairs: [{ eq: 'f(x, g(x)) =? f(f(y, z), z)', mode: 'any' }, { eq: 'f(x, z) =? f(f(y, z), y)', mode: 'any' }],
      official: ['NIE', '[x/f(y, y), z/y]'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone
    { group: 'uinne', title: 'Poprawka 2009', note: 'zad. 19 · dowolny unifikator', pairs: [{ eq: 'f(x, z) =? f(f(y, z), g(y))', mode: 'any' }],
      official: ['[x/f(y, g(y)), z/g(y)]'] },
    // brak opublikowanych rozwiązań — odpowiedzi policzone; na kartce z nie jest wymienione wśród zmiennych
    { group: 'uinne', title: 'Egzamin 2008', note: 'zad. 7 (b) · dowolny unifikator', pairs: [{ eq: 'f(a, f(x, g(y))) =? f(z, f(h(w), w))', mode: 'any' }],
      official: ['[z/a, x/h(g(y)), w/g(y)]'] },
  ].map(Object.freeze));

  const PROP = Object.freeze({ GROUPS, LIST, SAMPLES, isSample });
  const FO = Object.freeze({ GROUPS: FO_GROUPS, LIST: FO_LIST, SAMPLES: FO_SAMPLES, isSample: isFoSample });
  const RES = Object.freeze({ GROUPS: RES_GROUPS, LIST: RES_LIST, isSample: isResSample });

  /** Przykłady dedukcji naturalnej dla rachunku ('prop' | 'fo'). */
  const forLogic = logic => (logic === 'fo' ? FO : PROP);

  const TYP = Object.freeze({ GROUPS: TYP_GROUPS, LIST: TYP_LIST });
  const UNI = Object.freeze({ GROUPS: UNI_GROUPS, LIST: UNI_LIST });

  ND.Examples = Object.freeze({ PROP, FO, RES, TYP, UNI, forLogic });
})(globalThis.ND ||= {});
